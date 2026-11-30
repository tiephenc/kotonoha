// PH-4, écrans : chaque nouvel écran et chaque état (vide, chargement, erreur, sécurité) : axe-core WCAG 2.2 A/AA, sans défilement horizontal à
// 390 et 320 px, en thème jour et en thème nuit. Ne prouve pas l'accessibilité : mesure l'absence de violation détectable automatiquement.
import { test, expect } from '@playwright/test';
import { ouvrir, ouvrirSansEtudePerso, axe, sansDefilementHorizontal, repondre, cocherBonne, relier, ORIGINE } from '../lib/app-aide.mjs';
import { fakeServer } from '../lib/serveur-factice.mjs';

const h2 = (page, nom) => expect(page.getByRole('heading', { level: 2, name: nom })).toBeVisible();

async function revisionsDues(page, essai = {}) {
  await ouvrir(page, { demo: true }, '#/lecon/1');
  const sec = page.locator('#s-quiz');
  await sec.getByRole('button', { name: 'Commencer la série' }).click();
  await repondre(page, sec, 3);
  await page.goto('about:blank');
  const { sansEtudePerso, ...reste } = essai;
  if (sansEtudePerso) await ouvrirSansEtudePerso(page, { demo: true, avance: 60, ...reste }, '#/revision');
  else await ouvrir(page, { demo: true, avance: 60, ...reste }, '#/revision');
}

const ETATS = {
  'révision : vide (application réelle)': async (page) => { await ouvrir(page, null, '#/revision'); await h2(page, 'Rien à réviser pour l’instant.'); },
  'révision : séance proposée': async (page) => { await revisionsDues(page); await h2(page, /^Révisions, environ \d+ min$/); },
  'révision : question': async (page) => { await revisionsDues(page); await page.getByRole('button', { name: 'Commencer la séance' }).click(); await expect(page.getByRole('radio').first()).toBeVisible(); },
  'révision : retour expliqué': async (page) => { await revisionsDues(page); const z = page.locator('.revision'); await z.getByRole('button', { name: 'Commencer la séance' }).click(); await z.getByRole('radio').first().check(); await z.getByRole('button', { name: 'Vérifier' }).click(); await expect(z.locator('.ex-explication')).toBeVisible(); },
  'révision : fin de séance': async (page) => { await revisionsDues(page); const z = page.locator('.revision'); await z.getByRole('button', { name: 'Commencer la séance' }).click(); await z.getByRole('radio').first().check(); await z.getByRole('button', { name: 'Vérifier' }).click(); await z.getByRole('button', { name: 'Arrêter ici' }).click(); await h2(page, 'Séance arrêtée'); },
  'révision : éléments dus sans contenu admis (Q-12)': async (page) => { await revisionsDues(page, { statutRevision: 'estime-v1', sansEtudePerso: true }); await expect(page.locator('.revision')).toContainText('aucun contenu de révision n’est disponible'); },
  'révision : erreur de calcul': async (page) => {
    await ouvrir(page, {}, '#/parcours');
    await page.evaluate(async () => { const { journal } = await window.kxApp; Object.defineProperty(journal, 'derived', { configurable: true, get() { throw new Error('panne simulée'); } }); });
    await page.getByRole('navigation', { name: 'Navigation principale' }).getByRole('link', { name: 'Pratiquer' }).click(); // onglet des révisions
    await expect(page.locator('#revision-detail')).toBeVisible();
  },
  'positionnement : test indisponible (étude personnelle désactivée)': async (page) => { await ouvrirSansEtudePerso(page, null, '#/positionnement'); await expect(page.locator('.positionnement')).toContainText('n’est pas disponible'); },
  'positionnement adaptatif : introduction (application réelle)': async (page) => { await ouvrir(page, null, '#/positionnement'); await expect(page.locator('.positionnement')).toContainText('Ce test parcourt les niveaux'); },
  'positionnement adaptatif : question': async (page) => { await ouvrir(page, null, '#/positionnement'); await page.getByRole('button', { name: 'Commencer le test' }).click(); await expect(page.getByRole('radio', { name: 'Je ne sais pas' })).toBeVisible(); },
  'positionnement : introduction du test': async (page) => { await ouvrir(page, { demo: true }, '#/positionnement'); await expect(page.getByRole('button', { name: 'Commencer le test' })).toBeVisible(); },
  'positionnement : question': async (page) => { await ouvrir(page, { demo: true }, '#/positionnement'); await page.getByRole('button', { name: 'Commencer le test' }).click(); await expect(page.getByRole('radio', { name: 'Je ne sais pas' })).toBeVisible(); },
  'positionnement : résultat': async (page) => {
    await ouvrir(page, { demo: true }, '#/positionnement');
    const z = page.locator('.positionnement'); await z.getByRole('button', { name: 'Commencer le test' }).click();
    for (let i = 1; i <= 9; i++) { await z.getByRole('radio', { name: i % 2 ? 'Je ne sais pas' : 'Option A' }).check(); await z.getByRole('button', { name: i < 9 ? 'Valider et continuer' : 'Voir le résultat' }).click(); }
    await h2(page, 'Résultat par compétence');
  },
  'compte : sur cet appareil': async (page) => { await ouvrir(page, null, '#/compte'); await expect(page.locator('#compte-etat')).toHaveText('Sur cet appareil uniquement'); },
  'compte : avec module de synchronisation': async (page) => {
    const uid = 'etat-' + Date.now(); await relier(page, fakeServer(), uid);
    await ouvrir(page, { remote: true, account: `ecrans-${uid}` }, '#/compte'); await expect(page.locator('#compte-etat')).toContainText('Synchronisé');
  },
  'leçon : bilan de module (6)': async (page) => { await ouvrir(page, null, '#/lecon/6'); await h2(page, 'Bilan du module'); },
  'leçon : textes d’entraînement (52)': async (page) => { await ouvrir(page, null, '#/lecon/52'); await h2(page, 'Textes d’entraînement'); },
  'leçon : écoutes d’entraînement (53)': async (page) => { await ouvrir(page, null, '#/lecon/53'); await h2(page, 'Écoutes d’entraînement'); },
  'leçon : examen blanc (54)': async (page) => { await ouvrir(page, null, '#/lecon/54'); await h2(page, 'Examen blanc'); },
  'leçon : bilan par compétence (55)': async (page) => { await ouvrir(page, null, '#/lecon/55'); await h2(page, 'Bilan par compétence'); },
  'exercice : phrase à ordonner': async (page) => { await ouvrir(page, { verifie: 'ordonner' }, '#/lecon/1'); await page.getByRole('button', { name: 'Commencer la série' }).click(); await expect(page.locator('button.segment').first()).toBeVisible(); },
  'exercice : question de contenu V1 réel (japonais, furigana)': async (page) => { await ouvrir(page, { verifie: 'quiz' }, '#/lecon/7'); await page.getByRole('button', { name: 'Commencer la série' }).click(); await expect(page.locator('legend.question ruby').first()).toBeVisible(); },
  'sécurité : catalogue altéré, étude personnelle désactivée, les révisions restent utilisables': async (page) => {
    await page.route('**/v2/donnees/catalogue-v1/v1-unites.json', async (r) => { const rep = await r.fetch(); await r.fulfill({ response: rep, body: (await rep.text()).replace('Les verbes', 'Les verbez') }); });
    await ouvrirSansEtudePerso(page, null, '#/lecon/6'); await expect(page.getByRole('heading', { level: 1, name: 'Contenu indisponible' })).toBeVisible();
    await page.getByRole('navigation', { name: 'Navigation principale' }).getByRole('link', { name: 'Pratiquer' }).click(); await h2(page, 'Rien à réviser pour l’instant.'); // onglet des révisions
  },
};

for (const [nom, preparer] of Object.entries(ETATS)) {
  test(`état « ${nom} » : axe-core jour et nuit, sans défilement horizontal à 390 et 320 px`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 390, height: 800 });
    await preparer(page);
    expect(await sansDefilementHorizontal(page), '390 px').toBe(true);
    expect(await axe(page), 'jour 390').toEqual([]);
    await page.setViewportSize({ width: 320, height: 700 });
    expect(await sansDefilementHorizontal(page), '320 px').toBe(true);
    expect(await axe(page), 'jour 320').toEqual([]);
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'nuit'));
    expect(await axe(page), 'nuit').toEqual([]);
    expect(await sansDefilementHorizontal(page), 'nuit 320').toBe(true);
  });
}

test('état « sécurité : contexte non sécurisé » sur les nouvelles adresses : message clair, rien de lu ni écrit', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'isSecureContext', { value: false }));
  await page.route((u) => !u.toString().startsWith(ORIGINE + '/'), (r) => r.abort());
  for (const hash of ['#/revision', '#/positionnement', '#/compte', '#/lecon/6']) {
    await page.goto('/v2/index.html' + hash);
    await expect(page.locator('html')).toHaveAttribute('data-pret', 'non-securise');
    await expect(page.getByText('Rien n’a été lu ni écrit.')).toBeVisible();
    expect(await axe(page)).toEqual([]);
    await page.goto('about:blank');
  }
});
