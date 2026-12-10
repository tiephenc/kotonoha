// OUVERTURE ANIMÉE (ouverture.js, ouverture/*.js) : porte quand le son est actif (scène vide et arrêtée, particules de la saison,
// un seul bouton ensō « Entrer » ; le geste lance image et musique), quatre scènes de 6,4 s, une par saison, aux couleurs du thème,
// passable (bouton, Échap, clic), disparition d'elle-même, bouton « Couper le son », mouvement réduit, réglages par appareil (sans
// son : pas de porte ; choix de la scène), « Revoir l'ouverture » ; absente en navigation pilotée sans « ?ouverture ».
import { test, expect } from '@playwright/test';
import { ouvrir, axe, surveillerConsole } from '../lib/app-aide.mjs';

const rideau = (page) => page.locator('.ouv');
const passer = (page) => page.getByRole('button', { name: 'Passer', exact: true });
const commencer = (page) => page.locator('.ouv-commencer');
// animations de la scène qui tournent (la porte les pose à l'arrêt ; les particules de la saison n'en font pas partie)
const animationsScene = (page) => page.evaluate(() => document.getAnimations()
  .filter((a) => a.playState === 'running' && a.effect?.target?.closest?.('.ouv-svg') && !a.effect.target.closest('.ouv-ambiance')).length);
const particules = (page) => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.target?.closest?.('.ouv-ambiance')).length);

test('absente par défaut en navigation pilotée (tests)', async ({ page }) => {
  await ouvrir(page, null, '#/');
  await expect(rideau(page)).toHaveCount(0);
  await expect(page.locator('html')).not.toHaveAttribute('data-ouverture', /.*/);
});

test('se joue au moins 5 s puis disparaît d’elle-même ; la page est prête dessous', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await page.goto('/index.html?ouverture#/');
  await expect(rideau(page)).toHaveAttribute('data-ouverture', 'porte');
  await expect(commencer(page)).toBeVisible();
  await expect(commencer(page)).toBeFocused();
  await expect(commencer(page)).toHaveAccessibleName('Entrer');
  expect((await commencer(page).boundingBox()).height).toBeGreaterThanOrEqual(44);
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1'); // la page se prépare pendant l'attente
  await expect(page.locator('.ouv-carton')).toHaveCount(0); // plus de carton : le bouton seul
  await page.waitForTimeout(700);
  expect(await animationsScene(page)).toBe(0); // rien ne joue avant le geste…
  expect(await particules(page)).toBeGreaterThan(10); // …sauf les particules de la saison
  expect(await axe(page)).toEqual([]);
  await commencer(page).click();
  const debut = Date.now(); // chronomètre dès le geste
  await expect(commencer(page)).toHaveCount(0);
  await expect(page.locator('.ouv-lettre')).toHaveCount(8);
  expect(await page.evaluate(() => document.getAnimations().filter((a) => a.effect?.target?.closest?.('.ouv')).length)).toBeGreaterThan(20);
  for (const b of await page.locator('.ouv-btn').all()) expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await page.waitForTimeout(1200); // boutons entièrement apparus
  expect(await axe(page)).toEqual([]);
  await expect(rideau(page)).toHaveCount(0, { timeout: 10_000 });
  expect(Date.now() - debut).toBeGreaterThanOrEqual(5000);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  expect(await page.evaluate(() => sessionStorage.getItem('kotonoha2.ouverture-vue'))).toBe('1');
  expect(erreurs).toEqual([]);
});

test('son : le toucher lance la musique, le bouton la coupe (réglage mémorisé)', async ({ page }) => {
  await ouvrir(page, null, '?ouverture#/');
  const btn = page.locator('.ouv-btn-son');
  await expect(btn).toBeHidden(); // pendant la porte
  await page.keyboard.press('Enter'); // le clavier vaut un toucher
  await expect(rideau(page)).toHaveAttribute('data-ouverture', 'son');
  await expect(btn).toHaveText('Couper le son');
  await btn.click();
  await expect(rideau(page)).toHaveAttribute('data-ouverture', 'muette');
  expect(await page.evaluate(() => localStorage.getItem('kotonoha2.ouverture-son'))).toBe('non');
  await passer(page).click();
  await expect(rideau(page)).toHaveCount(0, { timeout: 1500 });
});

test('passable : « Passer » et Échap dès la porte ; clic n’importe où pendant l’image', async ({ page }) => {
  await ouvrir(page, null, '?ouverture#/');
  await passer(page).click();
  await expect(rideau(page)).toHaveCount(0, { timeout: 1500 });
  await page.reload();
  await expect(commencer(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(rideau(page)).toHaveCount(0, { timeout: 1500 });
  await page.reload();
  await page.mouse.click(200, 200); // hors du bouton : commence aussi
  await expect(commencer(page)).toHaveCount(0);
  expect(await animationsScene(page)).toBeGreaterThan(20);
  await page.mouse.click(200, 200); // puis passe
  await expect(rideau(page)).toHaveCount(0, { timeout: 1500 });
});

test('sans le son : pas de porte, l’image part seule', async ({ page }) => {
  await ouvrir(page, null, '#/');
  await page.evaluate(() => localStorage.setItem('kotonoha2.ouverture-son', 'non'));
  await page.goto('/index.html?ouverture#/');
  await expect(rideau(page)).toHaveAttribute('data-ouverture', 'muette');
  await expect(commencer(page)).toHaveCount(0);
  expect(await animationsScene(page)).toBeGreaterThan(20);
  await passer(page).click();
  await expect(rideau(page)).toHaveCount(0, { timeout: 1500 });
});

test('mouvement réduit : version brève, scène fixe', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await ouvrir(page, null, '?ouverture#/');
  await expect(rideau(page)).toHaveClass(/ouv-reduite/);
  await commencer(page).click();
  expect(await page.evaluate(() => document.getAnimations().filter((a) => a.effect?.target?.closest?.('.ouv-svg g')).length)).toBe(0);
  const debut = Date.now();
  await expect(rideau(page)).toHaveCount(0, { timeout: 4000 });
  expect(Date.now() - debut).toBeLessThan(2500);
});

test('Réglages : ouverture et son désactivables par appareil, « Revoir l’ouverture »', async ({ page }) => {
  await ouvrir(page, null, '#/reglages');
  const sw = page.getByRole('switch', { name: 'Ouverture animée au lancement' });
  const swSon = page.getByRole('switch', { name: 'Son de l’ouverture' });
  await expect(sw).toBeChecked();
  await expect(swSon).toBeChecked();
  await sw.click();
  await expect(sw).not.toBeChecked();
  expect(await page.evaluate(() => localStorage.getItem('kotonoha2.ouverture'))).toBe('non');
  await swSon.click();
  await expect(swSon).not.toBeChecked();
  expect(await page.evaluate(() => localStorage.getItem('kotonoha2.ouverture-son'))).toBe('non');
  await page.getByRole('button', { name: 'Revoir l’ouverture' }).click();
  await expect(rideau(page)).toBeVisible();
  await expect(rideau(page)).toHaveAttribute('data-ouverture', 'muette'); // son désactivé : aucune tentative
  await passer(page).click();
  await expect(rideau(page)).toHaveCount(0, { timeout: 1500 });
  await sw.click();
  await swSon.click();
  await expect(sw).toBeChecked();
  await expect(swSon).toBeChecked();
  expect(await page.evaluate(() => [localStorage.getItem('kotonoha2.ouverture'), localStorage.getItem('kotonoha2.ouverture-son')])).toEqual([null, null]);
});

test('Réglages : choix de l’animation (une saison fixe, ou selon la saison du site)', async ({ page }) => {
  await ouvrir(page, null, '#/reglages');
  const groupe = page.getByRole('group', { name: 'Animation d’ouverture' });
  await expect(groupe.getByRole('radio')).toHaveCount(6);
  await expect(groupe.getByRole('radio', { name: /^Selon la saison du site/ })).toBeChecked();
  await groupe.getByText('Été', { exact: false }).click();
  await expect(groupe.getByRole('radio', { name: /^Été/ })).toBeChecked();
  expect(await page.evaluate(() => localStorage.getItem('kotonoha2.ouverture-choix'))).toBe('ete');
  await page.evaluate(() => localStorage.setItem('kotonoha2.ouverture-son', 'non'));
  await page.getByRole('button', { name: 'Revoir l’ouverture' }).click();
  await expect(page.locator('.ouv-svg.ouv-ete')).toHaveCount(1);
  await passer(page).click();
  await expect(rideau(page)).toHaveCount(0, { timeout: 1500 });
  await page.goto('/index.html?ouverture#/');
  await expect(page.locator('.ouv-svg.ouv-ete')).toHaveCount(1); // au lancement aussi
  await passer(page).click();
  await page.goto('/index.html#/reglages');
  await page.getByRole('group', { name: 'Animation d’ouverture' }).getByText(/^Selon la saison du site/).click();
  expect(await page.evaluate(() => localStorage.getItem('kotonoha2.ouverture-choix'))).toBeNull();
});

test('quatre scènes : ?ouverture=<saison> force la saison ; les couleurs suivent le thème jour ou nuit', async ({ page }) => {
  await ouvrir(page, null, '#/');
  await page.evaluate(() => localStorage.setItem('kotonoha2.ouverture-son', 'non'));
  // propriété de la première lettre et jeton du thème attendu, chacun résolu en rgb()
  const ATTENDU = { printemps: ['fill', '--color-on-action'], ete: ['stroke', '--color-action'], automne: ['fill', '--color-text'], hiver: ['stroke', '--color-text'] };
  const couleurs = async ([prop, jeton]) => page.evaluate(([prop, jeton]) => {
    const l = document.querySelector('.ouv-lettre'), r = getComputedStyle(document.documentElement);
    const sonde = Object.assign(document.createElement('span'), { className: 'kds-masque' });
    sonde.style.setProperty('color', r.getPropertyValue(jeton)); document.body.append(sonde);
    const attendu = getComputedStyle(sonde).color; sonde.remove();
    return { lettre: getComputedStyle(l)[prop], attendu, fond: getComputedStyle(document.querySelector('.ouv')).backgroundColor };
  }, [prop, jeton]);
  const formes = new Set();
  for (const saison of ['printemps', 'ete', 'automne', 'hiver']) {
    await page.goto(`/index.html?ouverture=${saison}#/`);
    await expect(page.locator(`.ouv-svg.ouv-${saison}`)).toHaveCount(1);
    await expect(page.locator('.ouv-lettre')).toHaveCount(8);
    formes.add(await page.evaluate(() => document.querySelector('.ouv-lettre').getAttribute('class')));
    await page.evaluate(() => { delete document.documentElement.dataset.theme; }); // le thème peut suivre l'heure : on fixe le jour
    const c = await couleurs(ATTENDU[saison]);
    expect(c.lettre).toBe(c.attendu);
    await page.evaluate(() => { document.documentElement.dataset.theme = 'nuit'; });
    const n = await couleurs(ATTENDU[saison]);
    expect(n.lettre).toBe(n.attendu);
    expect(n.fond).not.toBe(c.fond); // fond du thème nuit
    await passer(page).click();
    await expect(rideau(page)).toHaveCount(0, { timeout: 1500 });
  }
  expect(formes.size).toBe(4); // un lettrage différent par saison
});

test('Réglages : « Au hasard », volume de la musique, aperçu de chaque saison', async ({ page }) => {
  await ouvrir(page, null, '#/reglages');
  await page.evaluate(() => localStorage.setItem('kotonoha2.ouverture-son', 'non'));
  const groupe = page.getByRole('group', { name: 'Animation d’ouverture' });
  await groupe.getByText(/^Au hasard/).click();
  expect(await page.evaluate(() => localStorage.getItem('kotonoha2.ouverture-choix'))).toBe('hasard');
  const vol = page.getByRole('slider', { name: 'Volume de la musique d’ouverture' });
  await expect(vol).toHaveValue('100');
  await vol.fill('40');
  await expect(page.locator('#reg-ouverture-volume-val')).toHaveText(/^40\u00A0%$/);
  expect(await page.evaluate(() => localStorage.getItem('kotonoha2.ouverture-volume'))).toBe('40');
  for (const [saison, nom] of [['printemps', 'du printemps'], ['ete', 'de l’été'], ['automne', 'de l’automne'], ['hiver', 'de l’hiver']]) {
    await page.getByRole('button', { name: `Voir l’ouverture ${nom}` }).click();
    await expect(page.locator(`.ouv-svg.ouv-${saison}`)).toHaveCount(1);
    await passer(page).click();
    await expect(rideau(page)).toHaveCount(0, { timeout: 1500 });
  }
  expect(await page.evaluate(() => localStorage.getItem('kotonoha2.ouverture-choix'))).toBe('hasard'); // l'aperçu ne change pas le choix
  await vol.fill('100');
  expect(await page.evaluate(() => localStorage.getItem('kotonoha2.ouverture-volume'))).toBeNull();
});

test('jours de fête : décor posé sur la scène de leur saison (?fete=…)', async ({ page }) => {
  await ouvrir(page, null, '#/');
  await page.evaluate(() => localStorage.setItem('kotonoha2.ouverture-son', 'non'));
  for (const [fete, saison, ja] of [['nouvel-an', 'hiver', '謹賀新年'], ['tanabata', 'ete', '七夕'], ['obon', 'ete', 'お盆']]) {
    await page.goto(`/index.html?ouverture=${saison}&fete=${fete}#/`);
    await expect(page.locator(`.ouv-svg.ouv-${saison}`)).toHaveAttribute('data-fete', fete);
    expect(await page.locator('.ouv-fete-nom').textContent()).toBe(ja);
    await passer(page).click();
    await expect(rideau(page)).toHaveCount(0, { timeout: 1500 });
  }
  await page.goto('/index.html?ouverture=printemps&fete=tanabata#/'); // pas la saison de la fête : pas de décor
  await expect(page.locator('.ouv-svg.ouv-printemps')).not.toHaveAttribute('data-fete', /.*/);
});

test('accueil : frise aux motifs de la saison du site, décorative', async ({ page }) => {
  await ouvrir(page, null, '#/');
  const frise = page.locator('.accueil-tete .frise-saison');
  await expect(frise).toHaveCount(1);
  await expect(frise).toHaveAttribute('aria-hidden', 'true');
  const saison = await page.evaluate(() => document.documentElement.dataset.saison);
  if (['printemps', 'ete', 'automne', 'hiver'].includes(saison)) await expect(frise).toHaveAttribute('data-saison', saison);
});

test('réglages de l’ouverture gardés dans le journal (ils suivent le compte) et recopiés pour le lancement', async ({ page }) => {
  await ouvrir(page, null, '#/reglages');
  await page.getByRole('group', { name: 'Animation d’ouverture' }).getByText(/^Hiver/).click();
  await page.getByRole('switch', { name: 'Son de l’ouverture' }).click();
  await expect(page.getByRole('switch', { name: 'Son de l’ouverture' })).not.toBeChecked();
  // un autre appareil : stockage local vierge, même journal → les réglages reviennent du journal
  await page.evaluate(() => { localStorage.removeItem('kotonoha2.ouverture-choix'); localStorage.removeItem('kotonoha2.ouverture-son'); });
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect.poll(() => page.evaluate(() => [localStorage.getItem('kotonoha2.ouverture-choix'), localStorage.getItem('kotonoha2.ouverture-son')])).toEqual(['hiver', 'non']);
});
