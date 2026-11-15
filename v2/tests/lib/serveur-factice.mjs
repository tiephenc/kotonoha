// KOTONOHA 2 · SERVEUR FACTICE pour les tests automatisés de MOD-11. Il imite les règles prévues
// (création seule, horodatage serveur, isolement par compte) et injecte des pannes. C'est une
// SIMULATION : un test qui l'utilise ne valide jamais PH-2 (V-REG-01 à 07 sur un projet réel).
import { canonical, clone } from '../../src/core/canon.js';

const err = (code, msg) => Object.assign(new Error(msg || code), { code });

/**
 * @param {{clock?: () => number}} [o] horloge du serveur (ms)
 */
export function fakeServer({ clock } = {}) {
  let t = 1_794_000_000_000;
  const now = clock || (() => (t += 7));
  const data = new Map(); // uid → {lots: Map, obj: Map}
  const tokens = new Map(); // jeton → uid
  const faults = { offline: false, loseReply: 0, failWrites: 0, delayVisible: 0, denyAll: false };
  const space = (uid) => { if (!data.has(uid)) data.set(uid, { lots: new Map(), obj: new Map() }); return data.get(uid); };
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
    const reply = (v) => { if (faults.loseReply > 0) { faults.loseReply--; throw err('offline', 'réponse perdue après écriture'); } return v; };
    const visible = (d) => d.visibleAt <= now();
    return {
      async createLot(lot) {
        const s = auth('createLot');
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
        if (s.obj.has(obj.id)) throw err('exists');
        const receivedAt = now();
        s.obj.set(obj.id, { ...clone(obj), receivedAt });
        return reply({ receivedAt });
      },
      async getObj(id) { const s = auth('getObj'); const d = s.obj.get(id); return d ? clone(d) : null; },
    };
  }
  const strip = ({ visibleAt, ...d }) => clone(d);

  return {
    faults, calls,
    /** Ouvre une session : retourne un port distant lié à un jeton du compte. */
    login(uid) { const token = `jeton-${uid}-${tokens.size}`; tokens.set(token, uid); return { token, remote: client(token) }; },
    /** Révoque un jeton (expiration de session). */
    revoke(token) { tokens.delete(token); },
    /** Accès d'administration du test (incident du fournisseur) : jamais permis à un client. */
    admin: {
      lots: (uid) => space(uid).lots,
      objs: (uid) => space(uid).obj,
      tamper(uid, id, f) { const d = space(uid).lots.get(id); f(d); },
      sameContent: (a, b) => canonical(a) === canonical(b),
    },
  };
}
