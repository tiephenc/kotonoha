// Salle lofi (#/detente) : aucun son sans geste, mélange d'ambiances, boucle Web Audio, compositions enregistrées (relues après
// rechargement, renommées, mises à la corbeille, restaurées, conflit résolu), arrêt à la sortie, axe jour et nuit, 320 px.
import { test, expect } from '@playwright/test';
import { ouvrir, axe, surveillerConsole, sansDefilementHorizontal } from '../lib/app-aide.mjs';

const SHIM = () => {
  window.__ac = 0; window.__media = [];
  const C = window.AudioContext;
  if (C) window.AudioContext = class extends C { constructor(...a) { super(...a); window.__ac++; } };
  const p = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () { window.__media.push(this); return p.call(this); };
};
const sons = (page) => page.locator('.vue-detente').getAttribute('data-sons');
const nuit = (page) => page.evaluate(() => { document.documentElement.dataset.theme = 'nuit'; });

test('aucun son ni contexte audio à l’ouverture ; la page est complète', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await page.addInitScript(SHIM);
  await ouvrir(page, {}, '#/detente');
  await expect(page.getByRole('heading', { level: 1, name: 'Salle lofi' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Atelier de composition' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Ambiances' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Mes compositions' })).toBeVisible();
  await page.waitForTimeout(600);
  expect(await sons(page)).toBe('0');
  expect(await page.evaluate(() => window.__ac)).toBe(0);
  expect(await page.evaluate(() => window.__media.length)).toBe(0);
  await expect(page.locator('.sd-amb')).toHaveCount(9);
  await expect(page.getByText('Crédits des sons')).toBeVisible();
  expect(erreurs).toEqual([]);
});

test('ambiances : mélange de plusieurs pistes, lecteur en pause et reprise, tout s’arrête en quittant', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await page.addInitScript(SHIM);
  await ouvrir(page, {}, '#/detente');
  await page.getByRole('button', { name: /^Pluie/ }).click();
  await page.getByRole('button', { name: /^Vent/ }).click();
  await expect(page.getByRole('button', { name: /^Pluie/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: /^Vent/ })).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => sons(page)).toBe('2');
  await page.getByRole('slider', { name: 'Volume : Pluie' }).fill('0.2');
  expect(await page.evaluate(() => window.__media.some((a) => a.src.endsWith('rain.mp3') && a.volume <= 0.2))).toBe(true);
  await page.getByRole('button', { name: 'Tout mettre en pause' }).click();
  await expect.poll(() => sons(page)).toBe('0');
  await page.getByRole('button', { name: 'Reprendre' }).click();
  await expect.poll(() => sons(page)).toBe('2');
  await page.locator('#sd-minuterie').selectOption('15');
  await expect(page.locator('.sd-etat')).toContainText('arrêt dans');
  await page.locator('#sd-minuterie').selectOption('0');
  await page.goto('/v2/index.html#/jeux');
  await expect(page.getByRole('heading', { level: 1, name: 'Jeux pour passer le temps' })).toBeVisible();
  expect(await page.evaluate(() => window.__media.length > 0 && window.__media.every((a) => a.paused))).toBe(true);
  expect(erreurs).toEqual([]);
});

test('boucle : le contexte audio naît au geste, la lecture s’arrête en quittant la salle', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await page.addInitScript(SHIM);
  await ouvrir(page, {}, '#/detente');
  expect(await page.evaluate(() => window.__ac)).toBe(0);
  await page.getByRole('button', { name: 'Écouter la boucle' }).click();
  await expect(page.locator('.vue-detente')).toHaveAttribute('data-boucle', '1');
  expect(await page.evaluate(() => window.__ac)).toBe(1);
  await expect(page.locator('.sd-pas-now').first()).toBeVisible({ timeout: 5000 });
  await page.getByRole('button', { name: 'Arrêter la boucle' }).click();
  await expect(page.locator('.vue-detente')).toHaveAttribute('data-boucle', '0');
  await page.getByRole('button', { name: 'Écouter la boucle' }).click();
  await expect(page.locator('.vue-detente')).toHaveAttribute('data-boucle', '1');
  await page.evaluate(() => { location.hash = '#/jeux'; });
  await expect(page.getByRole('heading', { level: 1, name: 'Jeux pour passer le temps' })).toBeVisible();
  await page.waitForTimeout(400);
  const ouverts = await page.evaluate(() => window.__ac);
  expect(ouverts).toBe(1); // jamais un second contexte, et le premier est fermé par fin()
  expect(erreurs).toEqual([]);
});

test('séquenceur : instruments, notes au clavier, gamme et tempo', async ({ page }) => {
  await ouvrir(page, {}, '#/detente');
  const premier = page.locator('.sd-grille .sd-pas[tabindex="0"]');
  await expect(premier).toHaveCount(1);
  await premier.focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowDown');
  const cible = page.locator('.sd-grille .sd-pas:focus');
  const avant = await cible.getAttribute('aria-pressed');
  await page.keyboard.press('Space');
  await expect(cible).toHaveAttribute('aria-pressed', avant === 'true' ? 'false' : 'true');
  await page.getByRole('button', { name: 'Flûte' }).click();
  await expect(page.locator('.sd-grille .sd-ligne')).toHaveCount(5);
  await page.getByRole('button', { name: 'Percussions' }).click();
  await expect(page.locator('.sd-grille .sd-ligne')).toHaveCount(3);
  await page.locator('#sd-gamme').selectOption('in');
  await page.locator('#sd-tempo').fill('100');
  await expect(page.locator('output[for="sd-tempo"]')).toHaveText('100');
});

test('compositions : enregistrée, relue après rechargement, renommée, corbeille, restaurée', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/detente');
  await expect(page.getByText('Aucune composition enregistrée')).toBeVisible();
  await page.getByRole('button', { name: 'Nouvelle boucle vierge' }).click();
  await page.locator('#sd-nom').fill('Pluie sur le toit');
  await page.getByRole('button', { name: 'Tambour doux' }).count(); // (étiquettes de ligne masquées aux lecteurs d’écran)
  await page.getByRole('button', { name: 'Percussions' }).click();
  const cellule = page.locator('.sd-grille .sd-pas').first();
  await cellule.click();
  await expect(cellule).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Fenêtre sur la pluie' }).click();
  await page.locator('#sd-tempo').fill('90');
  await expect(page.locator('.sd-sauve')).toContainText('Pas encore enregistrée');
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
  await expect(page.locator('.sd-comp').first()).toContainText('Pluie sur le toit');
  await expect(page.locator('.sd-sauve')).toContainText('Composition enregistrée');
  const docs = await page.evaluate(async () => (await (await window.kxApp).ctx.docs.lister('composition')).map((d) => d.data));
  expect(docs).toHaveLength(1);
  expect(docs[0].nom).toBe('Pluie sur le toit'); expect(docs[0].tempo).toBe(90); expect(docs[0].scene).toBe('fenetre');
  expect(docs[0].pistes.perc.some((s) => s.includes('1'))).toBe(true);

  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  const ligne = page.locator('.sd-comp', { hasText: 'Pluie sur le toit' });
  await expect(ligne).toBeVisible();
  await expect(ligne).toContainText('90 bpm');
  await ligne.getByRole('button', { name: /^Ouvrir/ }).click();
  await expect(page.locator('#sd-nom')).toHaveValue('Pluie sur le toit');
  await expect(page.locator('output[for="sd-tempo"]')).toHaveText('90');
  await expect(page.locator('.vue-detente')).toHaveAttribute('data-scene', 'fenetre');
  await page.getByRole('button', { name: 'Percussions' }).click();
  await expect(page.locator('.sd-grille .sd-pas').first()).toHaveAttribute('aria-pressed', 'true');

  await ligne.getByRole('button', { name: /^Renommer/ }).click();
  await page.getByLabel('Nouveau nom de la composition').fill('Ma pluie');
  await page.getByRole('button', { name: 'Valider' }).click();
  await expect(page.locator('.sd-comp', { hasText: 'Ma pluie' })).toBeVisible();

  await page.locator('.sd-comp', { hasText: 'Ma pluie' }).getByRole('button', { name: /^Mettre à la corbeille/ }).click();
  await expect(page.getByText('Aucune composition enregistrée')).toBeVisible();
  await page.getByText('Corbeille', { exact: true }).click();
  await page.getByRole('button', { name: /^Restaurer/ }).click();
  await expect(page.locator('.sd-comps .sd-comp', { hasText: 'Ma pluie' })).toBeVisible();
  expect(erreurs).toEqual([]);
});

test('conflit entre deux versions : montré, aucune version perdue, fusion des notes', async ({ page }) => {
  await ouvrir(page, {}, '#/detente');
  await page.evaluate(async () => {
    const { ctx } = await window.kxApp;
    const vide = () => ({ koto: Array(6).fill('0'.repeat(16)), flute: Array(5).fill('0'.repeat(16)), perc: Array(3).fill('0'.repeat(16)) });
    const a = vide(), b = vide(); a.koto[0] = '1' + '0'.repeat(15); b.perc[1] = '0'.repeat(15) + '1';
    const r = await ctx.docs.creer('composition', { nom: 'Base', pistes: vide() });
    await ctx.docs.modifier(r.id, { nom: 'Appareil A', pistes: a }, { depuis: r.obj });
    await ctx.docs.modifier(r.id, { nom: 'Appareil B', pistes: b }, { depuis: r.obj });
  });
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  const bloc = page.getByRole('group', { name: 'Conflit entre deux versions' });
  await expect(bloc).toBeVisible();
  await expect(bloc).toContainText('Aucune version n’a été écartée');
  await expect(bloc.locator('li')).toHaveCount(2);
  expect(await axe(page)).toEqual([]);
  await bloc.getByRole('button', { name: /^Fusionner/ }).click();
  await expect(page.getByRole('group', { name: 'Conflit entre deux versions' })).toHaveCount(0);
  const d = await page.evaluate(async () => (await (await window.kxApp).ctx.docs.lister('composition'))[0]);
  expect(d.conflits).toHaveLength(0);
  expect(d.data.pistes.koto[0][0]).toBe('1'); expect(d.data.pistes.perc[1][15]).toBe('1');
});

test('axe jour et nuit, quatre pièces, 320 px sans défilement horizontal', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/detente');
  expect(await axe(page)).toEqual([]);
  for (const nom of ['Fenêtre sur la pluie', 'Lanterne', 'Tatami', 'Pièce du soir']) {
    await page.getByRole('button', { name: nom, exact: true }).click();
    await expect(page.getByRole('button', { name: nom, exact: true })).toHaveAttribute('aria-pressed', 'true');
  }
  await nuit(page);
  expect(await axe(page)).toEqual([]);
  await page.getByRole('button', { name: /^Pluie/ }).click();
  expect(await axe(page)).toEqual([]);
  await page.setViewportSize({ width: 320, height: 700 });
  await page.evaluate(() => window.scrollTo(0, 0));
  expect(await sansDefilementHorizontal(page)).toBe(true);
  expect(erreurs).toEqual([]);
});

test('mouvement réduit : la pluie du décor ne s’anime pas', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await ouvrir(page, {}, '#/detente');
  await page.getByRole('button', { name: 'Fenêtre sur la pluie' }).click();
  const anim = await page.locator('.sd-goutte').first().evaluate((e) => getComputedStyle(e).animationName);
  expect(anim).toBe('none');
});

test('captures de contrôle', async ({ page }, info) => {
  test.skip(!process.env.KX_CAPTURES, 'captures facultatives (KX_CAPTURES=dossier)');
  await ouvrir(page, {}, '#/detente');
  const dir = process.env.KX_CAPTURES;
  await page.screenshot({ path: `${dir}/lofi-${info.project.name}-jour.png`, fullPage: true });
  await nuit(page);
  await page.screenshot({ path: `${dir}/lofi-${info.project.name}-nuit.png`, fullPage: true });
});
