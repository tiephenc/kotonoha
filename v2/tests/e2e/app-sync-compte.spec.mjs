// Compte, synchronisation et sauvegardes en ligne, dans le navigateur. Le service de comptes est configuré en production (projet
// `kotonoha-v2-sync`) ; ici, AUCUNE requête ne part vers lui : les requêtes externes sont refusées par `ouvrir`, et le seul envoi
// éprouvé (courriel de réinitialisation) est intercepté. Les sauvegardes en ligne passent par un port factice en création seule
// (Node), branché sur le SERVEUR FACTICE de la synchronisation. La preuve contre le projet réel est tools/essai-sync-reel.mjs.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { ouvrir, axe, surveillerConsole, sansDefilementHorizontal, ORIGINE } from '../lib/app-aide.mjs';
import { fakeServer } from '../lib/serveur-factice.mjs';

const INDEX = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
const AMORCE = '<script type="module" src="src/ui/app/amorce.js"></script>';
const METHODES = ['createLot', 'getLot', 'listLots', 'listLotIds', 'createObj', 'getObj', 'createSauvegarde', 'listSauvegardes', 'getSauvegardeMorceau'];

/** Port de sauvegardes en ligne factice : création seule (une tête ou un morceau existant n'est jamais remplacé). */
function portSauvegardes(remote) {
  const tetes = new Map(), morceaux = new Map();
  let horloge = 1_794_000_000_000;
  return {
    tetes, morceaux,
    ...remote,
    async createSauvegarde(tete, ms) {
      for (const m of ms) if (!morceaux.has(m.id)) morceaux.set(m.id, { ...m });
      if (!tetes.has(tete.id)) tetes.set(tete.id, { ...tete, receivedAt: (horloge += 10) });
      return {};
    },
    async listSauvegardes() { return [...tetes.values()]; },
    async getSauvegardeMorceau(id) { return morceaux.has(id) ? { ...morceaux.get(id) } : null; },
  };
}

/** Application réelle (coquille) avec le port factice, plus la planification des sauvegardes en ligne comme dans amorce.js. */
async function ouvrirAvecCompte(page, port, hash) {
  await page.route((u) => !u.toString().startsWith(ORIGINE + '/'), (r) => r.abort());
  await page.exposeFunction('kxRemote', async (m, args) => { try { return { v: await port[m](...args) }; } catch (e) { return { e: { code: e.code, message: e.message } }; } });
  const corps = `
    import { demarrer } from './src/ui/app/coquille.js';
    import { planifierSauvegardeDistante } from './src/app/sauvegarde-distante.js';
    const appel = (m) => async (...a) => { const r = await window.kxRemote(m, a); if (r.e) throw Object.assign(new Error(r.e.message), { code: r.e.code }); return r.v; };
    const remote = Object.fromEntries(${JSON.stringify(METHODES)}.map((m) => [m, appel(m)]));
    window.kxApp = demarrer({ remote, account: 'ue2e', retryAuto: false }).then((app) => {
      app.ctx.planSauvegardeDistante = planifierSauvegardeDistante({ journal: app.ctx.journal, remote, now: app.ctx.maintenant, delaiMs: 3600000,
        rapport: (r) => { app.ctx.sauvegardeDistante = r; window.dispatchEvent(new CustomEvent('kx:sauvegarde-distante', { detail: r })); } });
      return app;
    });
    window.kxApp.catch((e) => { document.documentElement.dataset.pret = 'erreur'; console.error(e); });`;
  await page.route(ORIGINE + '/v2/essai-compte.js', (r) => r.fulfill({ status: 200, contentType: 'text/javascript; charset=utf-8', body: corps }));
  await page.route(ORIGINE + '/v2/index.html', (r) => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: INDEX.replace(AMORCE, '<script type="module" src="essai-compte.js"></script>') }));
  await page.goto('/v2/index.html' + hash);
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
}
const etudier = (page, n, tag) => page.evaluate(async ({ n, tag }) => {
  const { enregistrerReponse } = await import('/v2/src/app/reponses.js');
  const { journal } = await window.kxApp;
  for (let i = 0; i < n; i++) await enregistrerReponse(journal, { id: `vocab:e2e-${tag}-${i}`, source: 'demo' }, { ok: true });
  return journal.ops.length;
}, { n, tag });

test('sans compte : écran Compte, formulaires à la demande, contrôle local du mot de passe, mot de passe oublié, axe-core', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, null, '#/compte');
  const externes = [];
  page.on('request', (r) => { if (!r.url().startsWith(ORIGINE + '/')) externes.push(r.url()); });
  await expect(page.locator('#compte-etat')).toHaveText('Sur cet appareil uniquement');
  expect(await page.locator('input[type="password"]').count()).toBe(0);
  expect(await axe(page)).toEqual([]);
  // création : mot de passe trop court refusé sur l'appareil, rien n'est envoyé
  await page.getByRole('button', { name: 'Créer un compte' }).click();
  await expect(page.getByRole('heading', { name: 'Créer un compte' })).toBeFocused();
  await page.getByLabel('Adresse électronique').fill('apprenant@example.com');
  await page.getByLabel('Mot de passe', { exact: true }).fill('court');
  await page.getByLabel('Confirmer le mot de passe').fill('court');
  await page.getByRole('button', { name: 'Créer le compte' }).click();
  await expect(page.locator('#compte-erreur')).toContainText('15');
  expect(externes).toEqual([]);
  expect(await axe(page)).toEqual([]);
  // mot de passe oublié : un seul envoi, intercepté ; la réponse ne dit pas si le compte existe
  await page.getByRole('button', { name: 'Annuler' }).click();
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await page.getByLabel('Adresse électronique').fill('apprenant@example.com');
  let envoi = null;
  await page.route('https://identitytoolkit.googleapis.com/**', (r) => { envoi = { url: r.request().url(), corps: r.request().postDataJSON() }; return r.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ error: { message: 'EMAIL_NOT_FOUND' } }) }); });
  await page.getByRole('button', { name: 'Mot de passe oublié ?' }).click();
  await expect(page.getByLabel('Adresse du compte')).toHaveValue('apprenant@example.com');
  await page.getByRole('button', { name: 'Envoyer le courriel' }).click();
  await expect(page.locator('#compte-message')).toContainText('Si un compte existe pour cette adresse');
  expect(envoi.url).toContain('accounts:sendOobCode');
  expect(envoi.corps).toEqual({ requestType: 'PASSWORD_RESET', email: 'apprenant@example.com' });
  expect(await sansDefilementHorizontal(page)).toBe(true);
  expect(erreurs.filter((e) => !/Failed to load resource|ERR_FAILED/.test(e))).toEqual([]);
});

test('réglages sans compte : sauvegardes en ligne expliquées, dossier local selon le navigateur', async ({ page }) => {
  await ouvrir(page, null, '#/reglages');
  await expect(page.locator('#reg-sauvd-etat')).toContainText('Avec un compte KOTONOHA 2');
  const fsa = await page.evaluate(() => typeof window.showDirectoryPicker === 'function');
  if (fsa) {
    await expect(page.locator('#reg-dossier-etat')).toContainText('Aucun dossier choisi');
    await expect(page.getByRole('button', { name: 'Choisir un dossier…' })).toBeVisible();
  } else await expect(page.locator('#reg-dossier-etat')).toContainText('ne permet pas d’écrire automatiquement dans un dossier');
  expect(await axe(page)).toEqual([]);
});

test('compte (serveur factice) : sauvegardes en ligne faites, listées, restaurées par union ; morceau altéré refusé', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  const server = fakeServer();
  const port = portSauvegardes(server.login('ue2e').remote);
  await ouvrirAvecCompte(page, port, '#/reglages');
  await etudier(page, 3, 'a');
  await page.getByRole('button', { name: 'Sauvegarder en ligne maintenant' }).click();
  await expect(page.locator('#reg-sauvd-etat')).toContainText('Dernière sauvegarde en ligne');
  await etudier(page, 2, 'b');
  await page.getByRole('button', { name: 'Sauvegarder en ligne maintenant' }).click();
  await expect.poll(() => port.tetes.size).toBe(2);
  expect([...port.tetes.values()].map((t) => t.seq).sort()).toEqual([0, 1]);
  // liste puis restauration du point le plus ancien : tout est déjà là, rien n'est retiré
  await page.getByRole('button', { name: 'Afficher les sauvegardes en ligne' }).click();
  await expect(page.locator('#reg-sauvd-points li')).toHaveCount(2);
  const avant = await page.evaluate(async () => (await window.kxApp).journal.ops.length);
  await page.locator('#reg-sauvd-points li').last().getByRole('button', { name: /Restaurer la sauvegarde en ligne/ }).click();
  await expect(page.getByRole('heading', { name: 'Confirmer la restauration' })).toBeFocused();
  await expect(page.locator('#reg-apercu-titre + p')).toContainText('0 opérations à ajouter');
  expect(await axe(page)).toEqual([]);
  await page.getByRole('button', { name: 'Ajouter ces données' }).click();
  await expect(page.getByText(/Restauration faite/)).toBeVisible();
  const apres = await page.evaluate(async () => (await window.kxApp).journal.ops.length);
  expect(apres).toBe(avant + 1); // seule l'opération qui trace la restauration s'ajoute
  // intégrité : un morceau altéré sur le serveur → point refusé, rien n'est modifié
  const [premier] = [...port.morceaux.keys()].sort();
  port.morceaux.get(premier).data = `x${port.morceaux.get(premier).data.slice(1)}`;
  await page.getByRole('button', { name: 'Afficher les sauvegardes en ligne' }).click();
  await expect(page.locator('#reg-sauvd-points li')).toHaveCount(2);
  await page.locator('#reg-sauvd-points li').first().getByRole('button', { name: /Restaurer la sauvegarde en ligne/ }).click();
  await expect(page.getByText(/non restaurable.*altéré/).first()).toBeVisible();
  expect(await page.evaluate(async () => (await window.kxApp).journal.ops.length)).toBe(apres);
  await page.setViewportSize({ width: 320, height: 700 });
  expect(await sansDefilementHorizontal(page)).toBe(true);
  expect(erreurs.filter((e) => !/Failed to load resource/.test(e))).toEqual([]);
});

test('rattachement à la connexion : le travail fait sans compte est ajouté au compte par union, la base sans compte reste intacte', async ({ page }) => {
  const server = fakeServer();
  const port = portSauvegardes(server.login('ue2e').remote);
  await ouvrirAvecCompte(page, port, '#/reglages');
  const r = await page.evaluate(async () => {
    const { openLocal } = await import('/v2/src/app/open.js');
    const { rattacherTravailLocal } = await import('/v2/src/app/sync-rattachement.js');
    const local = await openLocal({ account: null });
    for (let i = 0; i < 4; i++) await local.record('answer', `kc:item:local-${i}`, { ok: true });
    const idsLocaux = local.ops.map((o) => o.op);
    local.close();
    const { journal } = await window.kxApp;
    const avant = journal.ops.length;
    const res = await rattacherTravailLocal({ journal });
    const relu = await openLocal({ account: null }); const resteLocal = relu.ops.length; relu.close();
    return { res, avant, apres: journal.ops.length, tous: idsLocaux.every((id) => journal.ops.some((o) => o.op === id)), resteLocal, nLocal: idsLocaux.length };
  });
  expect(r.res.etat).toBe('fait');
  expect(r.tous).toBe(true);
  expect(r.apres).toBe(r.avant + r.nLocal + 1); // + l'opération qui trace la restauration
  expect(r.resteLocal).toBe(r.nLocal);
  // une seconde fois : rien de nouveau n'est ajouté (identifiants d'opérations déjà présents)
  const again = await page.evaluate(async () => { const { rattacherTravailLocal } = await import('/v2/src/app/sync-rattachement.js'); const { journal } = await window.kxApp; const n = journal.ops.length; const x = await rattacherTravailLocal({ journal }); return { x, delta: journal.ops.length - n }; });
  expect(again.delta).toBeLessThanOrEqual(1);
});
