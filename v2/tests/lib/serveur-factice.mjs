// KOTONOHA 2 · SERVEUR FACTICE pour les tests automatisés de MOD-11. Il imite les règles prévues
// (création seule, horodatage serveur, isolement par compte) et injecte des pannes. C'est une
// SIMULATION : un test qui l'utilise ne valide jamais PH-2 (V-REG-01 à 07 sur un projet réel).
import { canonical, clone } from '../../src/core/canon.js';
import { D_MS, M_MS, N_LOT } from '../../src/infra/effacement-etat.js';

const err = (code, msg) => Object.assign(new Error(msg || code), { code });

/**
 * @param {{clock?: () => number}} [o] horloge du serveur (ms)
 */
export function fakeServer({ clock } = {}) {
  let t = 1_794_000_000_000;
  const now = clock || (() => (t += 7));
  const data = new Map(); // uid → {lots: Map, obj: Map}
  const tokens = new Map(); // jeton → uid
  const faults = { offline: false, loseReply: 0, failWrites: 0, delayVisible: 0, denyAll: false, reauth: false, loseAuthReply: 0 };
  const authDeleted = new Set(), owners = new Map(); // comptes d'authentification supprimés ; jeton → compte (jamais effacé)
  const space = (uid) => { if (!data.has(uid)) data.set(uid, { lots: new Map(), obj: new Map(), eraseLots: new Map(), erased: new Map(), unerase: new Map(), deletion: null }); return data.get(uid); };
  const calls = [];

  function client(token) {
    const auth = (op) => {
      calls.push(op);
      if (faults.offline) throw err('offline', 'réseau indisponible');
      const uid = tokens.get(token);
      if (!uid) throw err('auth', 'jeton refusé');
      if (faults.denyAll) throw err('denied', 'règle');
      return space(uid);
    };
    // Gel (08 §19.11) : à partir du terme de la suppression du compte, toute création ou modification est refusée.
    const frozen = (s) => !!s.deletion && now() >= s.deletion.requestedAt + D_MS;
    const purgeOpen = (s) => !!s.deletion && now() >= s.deletion.requestedAt + D_MS + M_MS;
    const reply = (v) => { if (faults.loseReply > 0) { faults.loseReply--; throw err('offline', 'réponse perdue après écriture'); } return v; };
    const visible = (d) => d.visibleAt <= now();
    return {
      async createLot(lot) {
        const s = auth('createLot');
        if (frozen(s)) throw err('denied', 'compte gelé : suppression du compte arrivée à son terme');
        const keys = Object.keys(lot).sort().join(',');
        if (keys !== 'body,dev,id,n,schema,sha256') throw err('denied', `champs refusés : ${keys}`);
        if (faults.failWrites > 0) { faults.failWrites--; throw err('offline', 'coupure avant l’écriture'); }
        if (s.lots.has(lot.id)) throw err('exists');
        const receivedAt = now();
        s.lots.set(lot.id, { ...clone(lot), receivedAt, visibleAt: receivedAt + faults.delayVisible });
        return reply({ receivedAt });
      },
      async getLot(id) { const s = auth('getLot'); const d = s.lots.get(id); return d ? strip(d) : null; },
      async listLots({ since }) { const s = auth('listLots'); return [...s.lots.values()].filter((d) => d.receivedAt >= since && visible(d)).sort((a, b) => a.receivedAt - b.receivedAt).map(strip); },
      async listLotIds() { const s = auth('listLotIds'); return [...s.lots.values()].filter(visible).map((d) => d.id).sort(); },
      async createObj(obj) {
        const s = auth('createObj');
        if (frozen(s)) throw err('denied', 'compte gelé : suppression du compte arrivée à son terme');
        if (s.obj.has(obj.id)) throw err('exists');
        if (faults.failWrites > 0) { faults.failWrites--; throw err('offline', 'coupure avant l’écriture'); }
        // Règle obj/{id} : un objet effacé ne peut pas être recréé, sauf si son effacement a été annulé (08 §19.16).
        const mk = s.erased.get(obj.id);
        if (mk && !s.unerase.has(mk.eraseId)) throw err('denied', 'objet effacé');
        const receivedAt = now();
        s.obj.set(obj.id, { ...clone(obj), receivedAt });
        return reply({ receivedAt });
      },
      async getObj(id) { const s = auth('getObj'); const d = s.obj.get(id); return d ? clone(d) : null; },

      // ——— Registre des effacements (08 §19.16) ; règles de firebase/firestore.rules, imitées ———
      async serverTime() { auth('serverTime'); return now(); },
      async createEraseLot({ id, objIds }) {
        const s = auth('createEraseLot');
        if (frozen(s)) throw err('denied', 'compte gelé : suppression du compte arrivée à son terme');
        if (faults.failWrites > 0) { faults.failWrites--; throw err('offline', 'coupure avant l’écriture'); }
        if (!Array.isArray(objIds) || objIds.length < 1 || objIds.length > N_LOT) throw err('denied', 'liste d’objets refusée');
        if (s.unerase.has(id)) throw err('denied', 'effacement annulé');
        if (s.eraseLots.has(id)) throw err('exists');
        const createdAt = now();
        s.eraseLots.set(id, { id, objIds: [...objIds], createdAt });
        return reply({ createdAt });
      },
      async getEraseLot(id) { const s = auth('getEraseLot'); const d = s.eraseLots.get(id); return d ? clone(d) : null; },
      async listEraseLots() { const s = auth('listEraseLots'); return [...s.eraseLots.values()].map(clone).sort((a, b) => a.createdAt - b.createdAt); },
      async createUnerase(id) {
        const s = auth('createUnerase');
        if (frozen(s)) throw err('denied', 'compte gelé : suppression du compte arrivée à son terme');
        if (faults.failWrites > 0) { faults.failWrites--; throw err('offline', 'coupure avant l’écriture'); }
        if (s.unerase.has(id)) throw err('exists');
        const lot = s.eraseLots.get(id), t = now();
        if (lot && t >= lot.createdAt + D_MS) throw err('denied', 'terme atteint : effacement définitif');
        s.unerase.set(id, { id, createdAt: t });
        return reply({ createdAt: t });
      },
      async listUnerase() { const s = auth('listUnerase'); return [...s.unerase.keys()].sort(); },
      async createErased(objId, eraseId) {
        const s = auth('createErased');
        if (frozen(s)) throw err('denied', 'compte gelé : suppression du compte arrivée à son terme');
        if (faults.failWrites > 0) { faults.failWrites--; throw err('offline', 'coupure avant l’écriture'); }
        if (s.erased.has(objId)) throw err('exists');
        const lot = s.eraseLots.get(eraseId);
        if (!lot || !lot.objIds.includes(objId) || s.unerase.has(eraseId)) throw err('denied', 'marqueur refusé');
        s.erased.set(objId, { id: objId, eraseId });
        return reply({});
      },
      async replaceErased(objId, eraseId) {
        const s = auth('replaceErased');
        if (frozen(s)) throw err('denied', 'compte gelé : suppression du compte arrivée à son terme');
        if (faults.failWrites > 0) { faults.failWrites--; throw err('offline', 'coupure avant l’écriture'); }
        const old = s.erased.get(objId), lot = s.eraseLots.get(eraseId);
        if (!old || !s.unerase.has(old.eraseId) || !lot || !lot.objIds.includes(objId) || s.unerase.has(eraseId)) throw err('denied', 'remplacement refusé');
        s.erased.set(objId, { id: objId, eraseId });
        return reply({});
      },
      async getErased(objId) { const s = auth('getErased'); const d = s.erased.get(objId); return d ? clone(d) : null; },
      async listErased() { const s = auth('listErased'); return [...s.erased.values()].map(clone).sort((a, b) => (a.id < b.id ? -1 : 1)); },
      // ——— Suppression différée du compte (08 §19.11) ———
      async createDeletion() {
        const s = auth('createDeletion');
        if (s.deletion) throw err('exists');
        s.deletion = { requestedAt: now() };
        return reply({ requestedAt: s.deletion.requestedAt });
      },
      async getDeletion() { const s = auth('getDeletion'); return s.deletion ? { ...s.deletion } : null; },
      async deleteDeletion() {
        const s = auth('deleteDeletion');
        if (!s.deletion || now() >= s.deletion.requestedAt + D_MS) throw err('denied', 'annulation impossible : terme atteint');
        s.deletion = null;
        return reply({});
      },
      async listDocIds(coll) { const s = auth('listDocIds'); const m = { lots: s.lots, obj: s.obj, 'erase-lot': s.eraseLots, erased: s.erased, unerase: s.unerase }[coll]; if (!m) throw err('invalid', coll); return [...m.keys()].sort(); },
      async purgeDelete(coll, id) {
        const s = auth('purgeDelete');
        if (!purgeOpen(s)) throw err('denied', 'suppression refusée : terme + marge non atteints');
        const m = { lots: s.lots, obj: s.obj, 'erase-lot': s.eraseLots, erased: s.erased, unerase: s.unerase }[coll]; if (!m) throw err('invalid', coll);
        m.delete(id);
        return reply({});
      },
      // Suppression du compte d'authentification (REST accounts:delete). Simulation : aucune règle de Firestore n'est en cause ;
      // `faults.reauth` imite « connexion récente requise » (V-AUTH-02). Les jetons du compte sont révoqués ; un second appel
      // avec un jeton révoqué revient en 'auth' (l'adaptateur réel traduit USER_NOT_FOUND en succès).
      async supprimerCompteAuth() {
        const uid = tokens.get(token);
        calls.push('supprimerCompteAuth');
        if (faults.offline) throw err('offline', 'réseau indisponible');
        if (!uid) { if (authDeleted.has(owners.get(token))) return { deja: true }; throw err('auth', 'jeton refusé'); }
        if (faults.reauth) throw err('reauth', 'connexion récente requise');
        authDeleted.add(uid);
        for (const [k, u] of [...tokens]) if (u === uid) tokens.delete(k);
        if (faults.loseAuthReply > 0) { faults.loseAuthReply--; throw err('offline', 'réponse perdue après suppression'); }
        return { deja: false };
      },
      async deleteObj(id) {
        const s = auth('deleteObj');
        if (faults.failWrites > 0) { faults.failWrites--; throw err('offline', 'coupure avant l’écriture'); }
        const mk = s.erased.get(id), lot = mk && s.eraseLots.get(mk.eraseId);
        if (!mk || !lot || s.unerase.has(mk.eraseId) || now() < lot.createdAt + D_MS + M_MS) throw err('denied', 'suppression refusée');
        s.obj.delete(id);
        return reply({});
      },
    };
  }
  const strip = ({ visibleAt, ...d }) => clone(d);

  return {
    faults, calls,
    /** Avance l'horloge du serveur (ms) : les tests de terme (T, T + M) n'attendent jamais. */
    advance(ms) { t += ms; },
    time: () => now(),
    /** Ouvre une session : retourne un port distant lié à un jeton du compte. */
    login(uid) { const token = `jeton-${uid}-${owners.size}`; tokens.set(token, uid); owners.set(token, uid); return { token, remote: client(token) }; },
    /** Révoque un jeton (expiration de session). */
    revoke(token) { tokens.delete(token); },
    /** Accès d'administration du test (incident du fournisseur) : jamais permis à un client. */
    admin: {
      authDeleted: (uid) => authDeleted.has(uid),
      lots: (uid) => space(uid).lots,
      deletion: (uid) => space(uid).deletion,
      objs: (uid) => space(uid).obj,
      eraseLots: (uid) => space(uid).eraseLots,
      erased: (uid) => space(uid).erased,
      unerase: (uid) => space(uid).unerase,
      tamper(uid, id, f) { const d = space(uid).lots.get(id); f(d); },
      sameContent: (a, b) => canonical(a) === canonical(b),
    },
  };
}
