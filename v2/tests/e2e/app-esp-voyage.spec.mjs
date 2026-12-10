// VOYAGE : carte, carnet, déblocage dérivé du journal, points d'intérêt, persistance, axe jour/nuit, 320 px.
import { test, expect } from '@playwright/test';
import { ouvrir, axe, surveillerConsole, sansDefilementHorizontal } from '../lib/app-aide.mjs';

const SHOTS = process.env.KX_CAPTURES || '';
const capt = async (page, nom) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${nom}.png`, fullPage: true }); };
/** Ajoute `n` réponses au journal (opérations `answer` réelles). */
const repondre = (page, n, prefixe = 'vocab:voyage-test-') => page.evaluate(async ([n, p]) => {
  const { journal } = await window.kxApp;
  const { enregistrerReponse } = await import('/v2/src/app/reponses.js');
  for (let i = 0; i < n; i++) await enregistrerReponse(journal, { id: p + Date.now() + '-' + i }, { ok: true });
}, [n, prefixe]);
/** Termine les leçons 1 à n du cursus (le voyage avance aussi avec le cursus : Kamakura en demande 4). */
const terminer = (page, n = 4) => page.evaluate(async (n) => { const { journal } = await window.kxApp; for (let i = 1; i <= n; i++) await journal.record('pref', `etude.l${i}`, { v: true }); }, n);
const pts = async (page) => Number((await page.locator('#vy-points').textContent()).replace(/[\s  ]/g, ''));
const recharger = async (page, hash) => { await page.goto('/v2/index.html' + hash); await page.reload(); await expect(page.locator('html')).toHaveAttribute('data-pret', '1'); };

test('voyage : carte, 14 étapes, Tokyo atteinte, le reste annoncé', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/voyage');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Voyage au Japon');
  await expect(page.locator('svg.carte-japon')).toBeVisible();
  await expect(page.locator('.cj-pastille')).toHaveCount(14);
  await expect(page.locator('.vy-etape')).toHaveCount(14);
  await expect(page.locator('#vy-nb-etapes')).toHaveText('1');
  await expect(page.getByText(/ne mesurent pas votre niveau de japonais/)).toBeVisible();
  await expect(page.locator('.vy-prochaine')).toContainText('Kamakura');
  await expect(page.locator('.vy-prochaine')).toContainText('80 points');
  await capt(page, 'voyage-accueil');
  expect(erreurs).toEqual([]);
});

test('voyage : le déblocage est dérivé du journal et persiste après rechargement', async ({ page }) => {
  await ouvrir(page, {}, '#/voyage');
  await repondre(page, 100);
  await recharger(page, '#/voyage');
  expect(await pts(page)).toBeGreaterThanOrEqual(100);
  // Points suffisants mais aucune leçon : Kamakura attend sa part du cursus
  await expect(page.locator('#vy-nb-etapes')).toHaveText('1');
  await expect(page.locator('.vy-prochaine')).toContainText('4 leçons du parcours à terminer');
  await terminer(page);
  await recharger(page, '#/voyage');
  await expect(page.locator('#vy-nb-etapes')).toHaveText('2');   // Tokyo + Kamakura (80 points et 4 leçons)
  await expect(page.locator('[data-etape="kamakura"]')).toContainText('Vous êtes ici');   // par défaut, la lanterne est à la dernière étape atteinte
  await expect(page.locator('[data-etape="nikko"]')).toContainText('Prochaine étape');
  // aucun compteur n'est stocké : le journal ne contient que des réponses et les leçons terminées
  const stock = await page.evaluate(async () => { const { journal } = await window.kxApp; return { types: [...new Set(journal.ops.map((o) => o.type))], prefs: Object.keys(journal.view.prefs) }; });
  expect(stock.types).toEqual(['answer', 'pref']); expect(stock.prefs.sort()).toEqual(['etude.l1', 'etude.l2', 'etude.l3', 'etude.l4']);
});

test('voyage : page de destination, points d’intérêt, lanterne, persistance', async ({ page }) => {
  await ouvrir(page, {}, '#/voyage');
  await repondre(page, 100);
  await terminer(page);
  await recharger(page, '#/voyage/kamakura');
  const dest = page.locator('[data-dest="kamakura"]');
  await expect(dest.getByRole('heading', { level: 2 })).toContainText('Kamakura');
  await expect(dest).toContainText('Minamoto no Yoritomo');
  await expect(dest).toContainText('Kōtoku-in');
  await expect(dest.locator('a[href^="https://ja.wikipedia.org"]').first()).toBeVisible();
  await capt(page, 'voyage-kamakura');
  const b = dest.locator('[data-poi="0"]');
  await expect(b).toHaveAttribute('aria-pressed', 'false');
  await b.click();
  await expect(dest.locator('[data-poi="0"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(dest.getByRole('link', { name: /En savoir plus sur Kōtoku-in/ })).toBeVisible();
  await expect(page.locator('.vy-ici')).toBeVisible();
  await page.goto('/v2/index.html#/voyage/tokyo');
  await page.getByRole('button', { name: /Poser ma lanterne à Tokyo/ }).click();
  await expect(page.locator('.vy-ici')).toBeVisible();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await page.goto('/v2/index.html#/voyage/kamakura');
  await expect(page.locator('[data-dest="kamakura"] [data-poi="0"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-dest="kamakura"] .vy-aller')).toBeVisible();   // la lanterne est maintenant à Tokyo
  const prefs = await page.evaluate(async () => { const { journal } = await window.kxApp; return Object.fromEntries(Object.entries(journal.view.prefs).map(([k, v]) => [k, v.v])); });
  expect(prefs['voyage.poi.kamakura.0']).toBe(true); expect(prefs['voyage.ici']).toBe('tokyo');
  // une destination non atteinte reste dans la brume
  await page.goto('/v2/index.html#/voyage/sapporo');
  await expect(page.locator('[data-dest="sapporo"]')).toContainText('dans la brume');
  await expect(page.locator('[data-dest="sapporo"]')).not.toContainText('Tour de l’horloge');
  // une adresse inconnue retombe sur le carnet
  await page.goto('/v2/index.html#/voyage/inconnue');
  await expect(page.locator('.vy-itineraire')).toBeVisible();
});

test('voyage : le journal fait foi (leçons et étapes marquées)', async ({ page }) => {
  await ouvrir(page, {}, '#/voyage');
  await page.evaluate(async () => { const { journal } = await window.kxApp; const { marquerEtude } = await import('/v2/src/app/etude.js'); for (let n = 1; n <= 4; n++) { await marquerEtude(journal, n, null, true); await marquerEtude(journal, n, 'intro', true); } });
  await recharger(page, '#/voyage');
  expect(await pts(page)).toBe(4 * 25 + 4 * 5);   // 120 : Kamakura (80 points et 4 leçons) atteinte
  await expect(page.locator('#vy-nb-etapes')).toHaveText('2');
  await page.getByText('D’où viennent ces points ?').click();
  await expect(page.locator('.vy-table')).toContainText('Leçons marquées comme étudiées');
});

for (const theme of ['jour', 'nuit']) {
  test(`voyage : axe sans violation (${theme}), 320 px sans défilement horizontal`, async ({ page }) => {
    await ouvrir(page, {}, '#/voyage');
    await repondre(page, 120);
    await terminer(page);
    await recharger(page, '#/voyage');
    if (theme === 'nuit') await page.evaluate(() => { document.documentElement.dataset.theme = 'nuit'; });
    await expect(page.locator('.cj-pastille')).toHaveCount(14);
    expect(await axe(page)).toEqual([]);
    await capt(page, `voyage-${theme}`);
    await page.goto('/v2/index.html#/voyage/kamakura');
    if (theme === 'nuit') await page.evaluate(() => { document.documentElement.dataset.theme = 'nuit'; });
    expect(await axe(page)).toEqual([]);
    await capt(page, `voyage-kamakura-${theme}`);
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto('/v2/index.html#/voyage');
    expect(await sansDefilementHorizontal(page)).toBe(true);
    await capt(page, `voyage-320-${theme}`);
  });
}

test('voyage : clavier (liens de l’itinéraire) et mouvement réduit', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await ouvrir(page, {}, '#/voyage');
  await page.locator('[data-etape="tokyo"] a').focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#\/voyage\/tokyo$/);
  await expect(page.locator('[data-dest="tokyo"]')).toContainText('Sensō-ji');
  await page.getByRole('button', { name: /S’arrêter ici/ }).first().focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-poi="0"]')).toHaveAttribute('aria-pressed', 'true');
});
