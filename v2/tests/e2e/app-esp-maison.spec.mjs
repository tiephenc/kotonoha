// LA MAISON et les échoppes du voyage : monnaie dérivée de l'XP, achat à Tokyo, objet rangé dans la maison, avatar, lectures,
// pièces (salon, chambre, jardin, toit), point & clic, objets posés et déplacés, compagnons, récompenses des trophées,
// persistance après rechargement, axe de jour et de nuit, 320 px sans défilement horizontal.
import { test, expect } from '@playwright/test';
import { ouvrir, axe, surveillerConsole } from '../lib/app-aide.mjs';

const CAPTURES = process.env.KX_CAPTURES || '';
/** Firefox signale les polices dont le chargement est interrompu par un rechargement : ce n'est pas une erreur de la page. */
const sansBruit = (l) => l.filter((e) => !/downloadable font: download failed/.test(e));
/** Termine les leçons 1 à n du cursus (XP de leçon, donc des pièces). */
const terminer = (page, n) => page.evaluate(async (n) => { const { journal } = await window.kxApp; for (let i = 1; i <= n; i++) await journal.record('pref', `etude.l${i}`, { v: true }); }, n);
const recharger = async (page, hash) => { await page.goto('/v2/index.html' + hash); await page.reload(); await expect(page.locator('html')).toHaveAttribute('data-pret', '1'); };
const solde = async (zone) => Number((await zone.locator('.mon-bourse .mon-n').textContent()).replace(/\D/g, ''));
const prefs = (page) => page.evaluate(async () => { const { journal } = await window.kxApp; return Object.fromEntries(Object.entries(journal.view.prefs).filter(([k]) => /^(boutique|maison)\./.test(k)).map(([k, v]) => [k, v.v])); });


/** L'interface du jeu, posée sur l'image : la fenêtre, ses onglets, « Autour de vous ». */
const fenetre = (page) => page.locator('dialog.mai-fenetre');
const fermer = async (page) => { if (await fenetre(page).isVisible()) { await page.locator('[data-action="fermer"]').click(); await expect(fenetre(page)).toBeHidden(); } };
const sac = async (page, onglet = null) => {
  await fermer(page);
  await page.locator('[data-jeu="sac"]').click();
  await expect(fenetre(page)).toBeVisible();
  if (onglet) await page.locator(`.mai-onglet[data-coin="${onglet}"]`).click();
};
/** L'avatar va jusqu'à un meuble (ou un passage) de la pièce et s'en sert, par la liste « Autour de vous ». */
const utiliser = async (page, id) => {
  await fermer(page);
  await expect(page.locator('canvas.mai-toile')).not.toHaveAttribute('data-en-transition', '1', { timeout: 10000 });
  await page.locator('[data-jeu="autour"]').click();
  await page.locator(`[data-meuble="${id}"]`).click();
};
const lieu = (page) => page.locator('[data-jeu="lieu"] .mai-lieu-nom');

test('maison : pièce, interface du jeu, objets fournis, avatar qui change et persiste', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/maison');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('La maison');
  await expect(page.locator('canvas.mai-toile')).toBeVisible();
  // ni liste de lieux ni liste de coins autour de l'image : tout passe par l'interface du jeu
  await expect(page.locator('.mai-pieces, .mai-coins, .mai-piece-lien')).toHaveCount(0);
  await expect(fenetre(page)).toBeHidden();
  await expect(lieu(page)).toHaveText('Le salon');
  await expect(page.locator('[data-jeu="carnet"]')).toBeHidden();
  await sac(page);
  await expect(page).toHaveURL(/#\/maison\/salon\/garde-robe$/);
  await expect(page.locator('.mai-onglet[aria-pressed="true"]')).toHaveText('Tenues');
  // objets fournis : kimono de lin, trois coiffures ; le reste s'achète en voyage, sans être nommé d'avance
  await expect(page.getByRole('radio', { name: 'Kimono de lin' })).toBeChecked();
  await expect(page.locator('.mai-a-trouver').first()).toContainText('à découvrir en voyage');
  await expect(page.locator('.mai-panneau')).not.toContainText('Happi');
  // toutes les teintes s'enregistrent (les anciennes valeurs étaient refusées par le journal)
  for (const t of ['Foncée', 'Mate', 'Roux', 'Gris']) { await page.getByRole('radio', { name: t, exact: true }).check(); await expect(page.getByRole('radio', { name: t, exact: true })).toBeChecked(); }
  for (const c of ['Chignon', 'Cheveux longs', 'Chignon']) { await page.getByRole('radio', { name: c }).check(); await expect(page.getByRole('radio', { name: c })).toBeFocused(); }
  // compagnons : le chat vit au salon ; on peut le mettre ailleurs ou nulle part
  await page.locator('.mai-onglet[data-coin="compagnons"]').click();
  const chat = page.locator('fieldset', { hasText: 'Chat roux de la maison' });
  await expect(chat.getByRole('radio', { name: 'Le salon' })).toBeChecked();
  await chat.getByRole('radio', { name: 'Nulle part' }).check();
  // on peut lui donner un nom ; il le garde
  await chat.getByLabel('Son nom').fill('  Mochi  ');
  await chat.getByRole('button', { name: 'Nommer' }).click();
  await expect(page.locator('fieldset legend', { hasText: 'Mochi (chat roux de la maison)' })).toBeVisible();
  await expect(page.getByLabel('Son nom')).toHaveValue('Mochi');
  // l'ancienne adresse #/maison/<coin> ouvre le salon et la fenêtre du coin
  await recharger(page, '#/maison/garde-robe');
  await expect(fenetre(page)).toBeVisible();
  await expect(page.getByRole('radio', { name: 'Chignon' })).toBeChecked();
  await expect(page.getByRole('radio', { name: 'Mate' })).toBeChecked();
  await expect(page.getByRole('radio', { name: 'Gris' })).toBeChecked();
  expect(await prefs(page)).toEqual({ 'maison.avatar.coiffure': 'coiffure-chignon', 'maison.avatar.peau': 'mate', 'maison.avatar.cheveux': 'gris', 'maison.compagnon.compagnon-chat': 'aucun' });
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('kotonoha.maison.noms')))).toEqual({ 'compagnon-chat': 'Mochi' });
  await page.keyboard.press('Escape');
  await expect(fenetre(page)).toBeHidden();
  await expect(page).toHaveURL(/#\/maison\/salon$/);
  // un meuble, depuis « Autour de vous » : l'avatar y va et l'ouvre
  await utiliser(page, 'etagere');
  await expect(page.locator('.mai-titre')).toHaveText('Étagère aux souvenirs', { timeout: 8000 });
  await expect(page).toHaveURL(/#\/maison\/salon\/etagere$/);
  await expect(page).toHaveTitle(/^Étagère aux souvenirs · Le salon · La maison/);
  await expect(page.locator('.mai-vide')).toContainText('L’étagère est encore vide');
  expect(sansBruit(erreurs)).toEqual([]);
});

test('échoppe : acheter à Tokyo avec les pièces gagnées, retrouver l’objet dans la maison', async ({ page }) => {
  await ouvrir(page, {}, '#/voyage/tokyo');
  const ech = page.locator('[data-echoppe="tokyo"]');
  await expect(ech.getByRole('heading', { name: 'L’échoppe de Tokyo' })).toBeVisible();
  const avant = await solde(ech);
  await terminer(page, 4);
  await recharger(page, '#/voyage/tokyo');
  const apres = await solde(ech);
  expect(apres).toBeGreaterThanOrEqual(avant + 30);
  const carte = ech.locator('[data-objet="manekineko"]');
  await expect(carte).toContainText('30');
  await carte.getByRole('button', { name: 'Acheter' }).click();
  await expect(carte.locator('.ech-possede')).toContainText('Dans votre maison');
  await expect(carte.locator('.ech-possede')).toBeFocused();
  expect(await solde(ech)).toBe(apres - 30);
  // un objet trop cher est annoncé, pas achetable
  const cher = ech.locator('.ech-acheter[disabled]');
  if (await cher.count()) await expect(cher.first()).toContainText('Il manque');
  await recharger(page, '#/maison/etagere');
  const souv = page.locator('.mai-souvenir', { hasText: 'Maneki-neko' });
  await expect(souv).toBeVisible();
  await souv.locator('summary').click();
  await expect(souv.locator('.mai-lecture')).toContainText('le chat qui invite');
  await expect(souv.locator('.mai-lecture [lang="ja"]').first()).toBeVisible();
  expect((await prefs(page))['boutique.manekineko']).toBe(30);
  // le coffre compte le trésor
  await sac(page, 'coffre');
  await expect(page.locator('.mai-panneau')).toContainText('1 trésor trouvé');
  if (CAPTURES) { await page.goto('/v2/index.html#/voyage/tokyo'); await page.waitForTimeout(300); await page.screenshot({ path: `${CAPTURES}/echoppe-tokyo.png`, fullPage: true }); }
});

test('maison : porter une tenue achetée, lire une fiche, regarder un carnet', async ({ page }) => {
  await ouvrir(page, {}, '#/voyage/tokyo');
  await terminer(page, 12);
  await recharger(page, '#/voyage/tokyo');
  const ech = page.locator('[data-echoppe="tokyo"]');
  for (const id of ['happi', 'fiche-train', 'recos-films', 'furin']) {
    await ech.locator(`[data-objet="${id}"]`).getByRole('button', { name: 'Acheter' }).click();
    await expect(ech.locator(`[data-objet="${id}"] .ech-possede`)).toBeVisible();
  }
  await recharger(page, '#/maison/garde-robe');
  await page.getByRole('radio', { name: 'Happi' }).check();
  await expect(page.getByRole('radio', { name: 'Happi' })).toBeChecked();
  // un objet acheté arrive rangé ; on le pose dans le salon, puis on le déplace au clavier
  await page.locator('.mai-onglet[data-coin="amenager"]').click();
  const furin = page.locator('.mai-objet[data-cle="furin"]');
  await furin.getByRole('button', { name: 'Poser ici' }).click();
  await expect(furin.getByRole('button', { name: 'Ranger' })).toBeFocused();
  expect((await prefs(page))['maison.pose.furin']).toMatch(/^salon\.\d+\.10$/);
  const x0 = Number((await prefs(page))['maison.pose.furin'].split('.')[1]);
  await furin.getByRole('button', { name: 'Vers la droite : Fūrin' }).click();
  await expect.poll(async () => (await prefs(page))['maison.pose.furin']).toBe(`salon.${x0 + 8}.10`);
  await expect(furin.getByRole('button', { name: 'Vers le haut : Fūrin' })).toBeDisabled(); // suspendu au plafond
  // le carnet fait entrer ses clins d'œil dans la maison
  await expect(page.locator('.mai-objet[data-cle="parapluie"]')).toContainText('Mon voisin Totoro');
  await recharger(page, '#/maison/bibliotheque/bibliotheque');
  const livre = page.locator('[data-livre="fiche-train"]');
  await livre.locator('summary').click();
  await expect(livre).toContainText('dernier train');
  // le livre : Échap ferme le livre, pas la fenêtre
  await page.locator('[data-action="b3-fiche-train"]').click();
  const voile = page.locator('.b3-voile');
  // le livre se lit dedans : la couverture s'ouvre, les pages se tournent (bouton, flèches)
  await expect(voile.locator('.lv-livre')).toBeFocused();
  await expect(voile.locator('.lv-folio')).toHaveText('Couverture');
  await page.keyboard.press('ArrowRight');
  await expect(voile.locator('.lv-folio')).toHaveText('Page de titre');
  await voile.locator('[data-action="lv-suiv"]').click();
  await expect(voile.locator('.lv-folio')).toContainText('Page');
  await expect(voile.locator('.lv-cote .lv-p').first()).toBeVisible();
  await voile.locator('[data-action="lv-prec"]').click();
  await expect(voile.locator('.lv-folio')).toHaveText('Page de titre');
  await voile.locator('.lv-livre').focus();
  await page.keyboard.press('Escape');
  await expect(voile).toHaveCount(0);
  await expect(page.locator('dialog.mai-fenetre')).toBeVisible();
  await expect(page.locator('[data-action="b3-fiche-train"]')).toBeFocused();
  await recharger(page, '#/maison/cinema/cinema');
  await expect(page.locator('[data-carnet="recos-films"] .mai-reco')).toHaveCount(4);
  await expect(page.locator('[data-carnet="recos-films"]')).toContainText('Ozu Yasujirō');
  // le DVD en 3D : on ouvre le boîtier, on touche le disque, le lecteur lance la bande-annonce (YouTube simulé : aucun réseau)
  await page.route(/youtube-nocookie\.com/, (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>lecteur</title>' }));
  await page.locator('[data-action="b3-recos-films-0"]').click();
  const dvd = page.locator('.b3-voile');
  await expect(dvd.getByRole('heading', { name: /Mon voisin Totoro/ })).toBeVisible();
  await dvd.locator('[data-action="b3-ouvrir"]').click();
  await dvd.locator('[data-action="b3-disque"]').click();
  await expect(dvd.locator('iframe')).toHaveAttribute('src', /^https:\/\/www\.youtube-nocookie\.com\/embed\/92a7Hj0ijLs\?/);
  await expect(dvd.locator('.b3-resume')).toContainText('Satsuki');
  await expect(dvd.getByRole('link', { name: 'Le résumé complet sur Wikipédia' })).toHaveAttribute('href', 'https://fr.wikipedia.org/wiki/Mon_voisin_Totoro');
  await dvd.locator('[data-action="b3-fermer"]').click();
  await expect(dvd).toHaveCount(0);
  if (CAPTURES) { await page.setViewportSize({ width: 1440, height: 900 }); await recharger(page, '#/maison/salon/garde-robe'); await page.waitForTimeout(200); await page.screenshot({ path: `${CAPTURES}/maison-jour.png`, fullPage: true }); }
});

/** Clique un point de la pièce, en pixels du canvas 384 × 216. */
const cliquer = async (page, x, y) => {
  const cv = page.locator('canvas.mai-toile');
  await cv.evaluate((e) => e.scrollIntoView({ block: 'center' }));
  const b = await cv.boundingBox();
  await page.mouse.click(b.x + (x * b.width) / 384, b.y + (y * b.height) / 216);
};

test('maison : pièces, point & clic, clavier, télescope du toit, récompense d’un trophée', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/maison/chambre');
  await expect(lieu(page)).toHaveText('La chambre du Fuji');
  // point & clic : l'avatar marche jusqu'au point touché
  const cv = page.locator('canvas.mai-toile');
  const depart = await cv.getAttribute('data-avatar');
  await cliquer(page, 90, 200);
  await expect(cv).not.toHaveAttribute('data-avatar', depart, { timeout: 8000 });
  await expect(cv).toHaveAttribute('data-avatar', '90,200', { timeout: 8000 });
  // un meuble : l'avatar y va, puis sa fenêtre s'ouvre (la platine ouvre la musique)
  await cliquer(page, 40, 150);
  await expect(page.locator('.mai-titre')).toHaveText('Musique', { timeout: 8000 });
  await expect(page).toHaveURL(/#\/maison\/chambre\/musique$/);
  // au clavier : Échap ferme la fenêtre, les flèches font marcher
  await page.keyboard.press('Escape');
  await expect(fenetre(page)).toBeHidden();
  await cv.focus();
  const avant = await cv.getAttribute('data-avatar');
  await page.keyboard.press('ArrowRight');
  await expect(cv).not.toHaveAttribute('data-avatar', avant, { timeout: 4000 });
  // on change de pièce par l'escalier, sans recharger la vue ; l'adresse suit
  await utiliser(page, 'escalier-bas');
  await expect(page).toHaveURL(/#\/maison\/salon$/, { timeout: 10000 });
  await expect(page.locator('.mai-annonce')).toHaveText('Le salon.');
  // le toit s'ouvre avec sa clé ; le télescope montre la lune
  await page.evaluate(async () => { const { journal } = await window.kxApp; await journal.record('pref', 'boutique.cle-toit', { v: 60 }); });
  await recharger(page, '#/maison/toit/telescope');
  await expect(lieu(page)).toHaveText('Le toit');
  await expect(page.locator('canvas.mai-oculaire')).toBeVisible();
  await page.getByRole('radio', { name: 'La lune' }).check();
  await expect(page.locator('.mai-tel-legende')).toContainText('lapin');
  await fermer(page);
  await cliquer(page, 346, 130); // le distributeur
  await expect(page.locator('.mai-annonce')).toContainText('distributeur', { timeout: 8000 });
  // une leçon terminée : le trophée « Première leçon » fait entrer le daruma, rangé dans le coffre
  await terminer(page, 1);
  await recharger(page, '#/maison/salon/amenager');
  const daruma = page.locator('.mai-objet[data-cle="daruma"]');
  await expect(daruma).toContainText('On peint un œil');
  await daruma.getByRole('button', { name: 'Poser ici' }).click();
  await expect.poll(async () => (await prefs(page))['maison.pose.daruma']).toMatch(/^salon\.\d+\.\d+$/);
  expect(sansBruit(erreurs)).toEqual([]);
});

test('maison : dormir dans le futon sauvegarde la maison, puis la nuit passe jusqu’à l’accueil', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/maison/chambre');
  await expect(lieu(page)).toHaveText('La chambre du Fuji');
  await cliquer(page, 320, 188); // le futon
  await page.locator('[data-action="futon-rester"]').click({ timeout: 8000 });
  await terminer(page, 1); // une leçon faite : il y a de quoi sauvegarder
  const points = () => page.evaluate(async () => { const { journal } = await window.kxApp; return (await journal.store.listBackups()).length; });
  const avant = await points();
  await expect(page.locator('[data-action="futon-dormir"]')).toHaveCount(0);
  await expect(page).toHaveURL(/#\/maison\/chambre$/);
  await cliquer(page, 320, 188);
  await page.locator('[data-action="futon-dormir"]').click({ timeout: 8000 });
  const voile = page.locator('.mai-sommeil');
  await expect(voile).toContainText('おやすみなさい');
  await expect(voile).toContainText('La maison est sauvegardée.');
  await expect(page).toHaveURL(/#\/$/, { timeout: 10000 });
  await expect(voile).toHaveCount(0, { timeout: 10000 });
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  expect(await points()).toBeGreaterThan(avant);
  expect(sansBruit(erreurs)).toEqual([]);
});

test('maison : on change de pièce dans la scène (escalier, échelle, porte) ; une porte fermée dit où trouver la clé', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/maison/chambre');
  await cliquer(page, 277, 140); // l'escalier qui descend
  await expect(page).toHaveURL(/#\/maison\/salon$/, { timeout: 10000 });
  await expect(page.locator('.mai-annonce')).toHaveText('Le salon.');
  await expect(lieu(page)).toHaveText('Le salon');
  await expect.poll(() => page.locator('canvas.mai-toile').getAttribute('data-avatar'), { timeout: 8000 }).toBe('104,166');
  await cliquer(page, 360, 90); // la porte du jardin, encore fermée
  await expect(page.locator('.mai-annonce')).toContainText('fermé à clé', { timeout: 8000 });
  await expect(page.locator('.mai-annonce')).toContainText('clé du jardin');
  await expect(page).toHaveURL(/#\/maison\/salon$/);
  await cliquer(page, 50, 60); // l'escalier qui monte
  await expect(page).toHaveURL(/#\/maison\/chambre$/, { timeout: 10000 });
  expect(sansBruit(erreurs)).toEqual([]);
});

test('maison : le toboggan du toit descend au jardin, une porte dérobée du jardin donne sur la rue', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/');
  await page.evaluate(async () => { const { journal } = await window.kxApp; for (const k of ['cle-toit', 'cle-jardin']) await journal.record('pref', `boutique.${k}`, { v: 60 }); });
  await recharger(page, '#/maison/toit');
  const cv = page.locator('canvas.mai-toile');
  await utiliser(page, 'toboggan');
  await expect(page).toHaveURL(/#\/maison\/jardin$/, { timeout: 10000 });
  await expect(cv).toHaveAttribute('data-transition', 'bas');
  await expect(lieu(page)).toHaveText(/jardin/i);
  await utiliser(page, 'portillon');
  await expect(page).toHaveURL(/#\/maison\/rue$/, { timeout: 10000 });
  await expect.poll(() => cv.getAttribute('data-avatar'), { timeout: 8000 }).toBe('30,166'); // ressorti devant la maison
  expect(sansBruit(erreurs)).toEqual([]);
});

test('maison : déplacer un objet à la main, et le mouvement réduit', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await ouvrir(page, {}, '#/maison/salon/amenager');
  await expect(fenetre(page)).toBeVisible();
  await fermer(page);
  // mouvement réduit : l'avatar va directement où l'on clique
  await cliquer(page, 250, 200);
  await expect(page.locator('canvas.mai-toile')).toHaveAttribute('data-avatar', '250,200');
  // la table basse, fournie, se fait glisser : la fenêtre se ferme, un bandeau rappelle comment terminer
  await sac(page, 'amenager');
  await page.getByRole('button', { name: 'Déplacer les objets à la main' }).click();
  await expect(fenetre(page)).toBeHidden();
  await expect(page.locator('[data-action="main-fin"]')).toBeVisible();
  const cv = page.locator('canvas.mai-toile');
  await cv.evaluate((e) => e.scrollIntoView({ block: 'center' }));
  const b = await cv.boundingBox(), px = (x, y) => [b.x + (x * b.width) / 384, b.y + (y * b.height) / 216];
  await page.mouse.move(...px(138, 196)); await page.mouse.down(); await page.mouse.move(...px(230, 200), { steps: 6 }); await page.mouse.up();
  await expect.poll(async () => (await prefs(page))['maison.pose.deco-table'] ?? '').toMatch(/^salon\.\d+\.\d+$/);
  const [, x, y] = (await prefs(page))['maison.pose.deco-table'].split('.').map(Number);
  expect(Math.abs(x - 230)).toBeLessThanOrEqual(3); expect(y).toBeGreaterThanOrEqual(204); // glissée vers la droite, posée au sol
  await page.locator('[data-jeu="sac"]').click();
  await expect(page.locator('.mai-objet-choisi')).toContainText('Table basse');
  await fermer(page);
  await page.locator('[data-action="main-fin"]').click();
  await expect(page.locator('[data-action="main-fin"]')).toBeHidden();
  await recharger(page, '#/maison/salon/amenager');
  await expect(page.locator('.mai-objet[data-cle="deco-table"]')).toBeVisible();
  await page.getByRole('button', { name: 'Ranger' }).first().click();
  await expect.poll(async () => (await prefs(page))['maison.pose.deco-table']).toBe('aucun');
  await expect(page.locator('.mai-objet[data-cle="deco-table"]').getByRole('button', { name: 'Poser ici' })).toBeVisible();
});

test('maison et échoppe : axe de jour et de nuit, 320 px sans défilement horizontal', async ({ page }) => {
  test.setTimeout(150_000);
  await ouvrir(page, {}, '#/');
  await terminer(page, 4);
  for (const theme of ['jour', 'nuit']) {
    await page.evaluate(async (t) => { const { journal } = await window.kxApp; await journal.record('pref', 'affichage.theme', { v: t }); }, theme);
    for (const h of ['#/maison', '#/maison/coffre', '#/maison/chambre/amenager', '#/maison/salon/compagnons', '#/maison/rue/options', '#/maison/salon/autour', '#/voyage/tokyo']) {
      await page.goto('about:blank');
      await ouvrir(page, {}, h);
      if (theme === 'nuit') await expect(page.locator('html')).toHaveAttribute('data-theme', 'nuit');
      await page.waitForTimeout(300);
      expect(await axe(page), `${theme} ${h}`).toEqual([]);
    }
    if (CAPTURES && theme === 'nuit') { await page.setViewportSize({ width: 1440, height: 900 }); await ouvrir(page, {}, '#/maison'); await page.screenshot({ path: `${CAPTURES}/maison-nuit.png`, fullPage: true }); await page.setViewportSize({ width: 1280, height: 720 }); }
  }
  await page.setViewportSize({ width: 320, height: 800 });
  for (const h of ['#/maison', '#/maison/salon/amenager', '#/voyage/tokyo']) {
    await ouvrir(page, {}, h);
    await page.waitForTimeout(200);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), h).toBeLessThanOrEqual(320);
  }
  if (CAPTURES) await page.screenshot({ path: `${CAPTURES}/echoppe-320.png`, fullPage: true });
});

test('quartier : la porte d’entrée, le cinéma, le taxi de la boîte de nuit, la gare et la navette de l’aéroport, le plein écran', async ({ page }) => {
  test.setTimeout(90_000);
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/maison/salon');
  const cv = page.locator('canvas.mai-toile');
  await cliquer(page, 322, 90); // la porte d'entrée
  await expect(page).toHaveURL(/#\/maison\/rue$/, { timeout: 10000 });
  await expect(lieu(page)).toHaveText('La rue du quartier');
  await expect.poll(() => cv.getAttribute('data-avatar'), { timeout: 8000 }).toBe('30,166'); // arrivé devant la maison
  await expect(cv).not.toHaveAttribute('data-en-transition', '1', { timeout: 8000 });
  await cliquer(page, 106, 120); // la porte du cinéma
  await expect(page).toHaveURL(/#\/maison\/cinema$/, { timeout: 10000 });
  await utiliser(page, 'dvd');
  await expect(page.locator('.mai-titre')).toHaveText('Cinéma', { timeout: 8000 });
  await expect(page.locator('.mai-vide')).toContainText('premier carnet de films');
  // retour dans la rue, puis le taxi pour la boîte de nuit
  await utiliser(page, 'porte-rue');
  await expect(page).toHaveURL(/#\/maison\/rue$/, { timeout: 10000 });
  await utiliser(page, 'taxi');
  await expect(page).toHaveURL(/#\/maison\/club$/, { timeout: 10000 });
  await expect(cv).toHaveAttribute('data-transition', 'taxi');
  await utiliser(page, 'taxi-retour');
  await expect(page).toHaveURL(/#\/maison\/rue$/, { timeout: 10000 });
  // la gare : le tableau des départs ; rien d'atteint sans progression ; la navette mène à l'aéroport en train
  await utiliser(page, 'escalier-gare');
  await expect(page).toHaveURL(/#\/maison\/gare$/, { timeout: 10000 });
  await utiliser(page, 'panneau');
  await expect(page).toHaveURL(/#\/maison\/gare\/departs$/, { timeout: 8000 });
  await expect(page.getByRole('button', { name: 'Kamakura' })).toBeDisabled();
  await page.getByRole('button', { name: 'Navette de l’aéroport' }).click();
  await expect(page).toHaveURL(/#\/maison\/aeroport$/, { timeout: 10000 });
  // on ne pose pas d'objets hors de la maison
  await sac(page, 'amenager');
  await expect(page.locator('.mai-vide')).toContainText('hors de la maison');
  await fermer(page);
  // plein écran, et retour
  const plein = page.locator('[data-action="plein-ecran"]');
  await plein.click();
  await expect(plein).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement || !!document.querySelector('.mai-piece.mai-plein'))).toBe(true);
  await plein.click();
  await expect(plein).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement || !!document.querySelector('.mai-piece.mai-plein'))).toBe(false);
  expect(sansBruit(erreurs)).toEqual([]);
});

test('excursions : le bus du temple et de l’onsen, le vélo du cap, les sons d’ambiance', async ({ page }) => {
  test.setTimeout(90_000);
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/maison/rue');
  const cv = page.locator('canvas.mai-toile'), sons = page.locator('[data-action="sons-ambiance"]');
  await utiliser(page, 'arret-bus');
  await expect(page).toHaveURL(/#\/maison\/foret$/, { timeout: 10000 });
  await expect(cv).toHaveAttribute('data-transition', 'bus');
  await expect(lieu(page)).toHaveText('Le temple de la forêt');
  await page.locator('[data-jeu="options"]').click();
  await expect(sons).toBeVisible();
  await sons.click();
  await expect(sons).toHaveAttribute('aria-pressed', 'false');
  await sons.click();
  await expect(sons).toHaveAttribute('aria-pressed', 'true');
  await utiliser(page, 'sentier-onsen');
  await expect(page).toHaveURL(/#\/maison\/onsen$/, { timeout: 10000 });
  await utiliser(page, 'sentier-temple');
  await expect(page).toHaveURL(/#\/maison\/foret$/, { timeout: 10000 });
  await utiliser(page, 'bus-retour');
  await expect(page).toHaveURL(/#\/maison\/rue$/, { timeout: 10000 });
  await utiliser(page, 'velo');
  await expect(page).toHaveURL(/#\/maison\/port$/, { timeout: 10000 });
  await expect(cv).toHaveAttribute('data-transition', 'velo');
  await utiliser(page, 'velo-retour');
  await expect(page).toHaveURL(/#\/maison\/rue$/, { timeout: 10000 });
  await fermer(page);
  await page.locator('[data-jeu="options"]').click();
  await expect(sons).toBeVisible();
  await expect(page.locator('[data-action="volume-ambiance"]')).toBeVisible();
  expect(sansBruit(erreurs)).toEqual([]);
});

test('maison : une vieille trouvaille du décor ouvre le carnet, et s’enregistre', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/maison/rue');
  const carnet = page.locator('[data-jeu="carnet"]');
  await expect(carnet).toBeHidden();
  await cliquer(page, 64, 152);
  await expect(carnet).toBeVisible({ timeout: 10000 });
  await expect.poll(async () => (await prefs(page))['maison.archive.i']).toBe(1);
  expect((await prefs(page))['maison.archive.v']).toBe(2);
  await carnet.click();
  await expect(page.locator('.mai-panneau details[data-cle="note-0"]')).toHaveCount(1);
  await expect(page.locator('[data-action="conclure"]')).toHaveCount(0);
  // le tableau ne montre que ce qu'on a trouvé : un seul lieu, aucun total, aucune punaise vide
  await expect(page.locator('.arch-lieu')).toHaveCount(1);
  await expect(page.locator('.arch-punaise')).toHaveCount(0);
  await expect(page.locator('.arch-tableau')).not.toContainText(' sur ');
  expect(sansBruit(erreurs)).toEqual([]);
});

/** Prépare le carnet des archives (notes trouvées, rendez-vous vécus : { index: choix 1 à 3 }) et la nuit tombée. */
async function archives(page, notes, ev = {}) {
  let bas = 0, haut = 0; for (const n of notes) { if (n < 30) bas |= 1 << n; else haut |= 1 << (n - 30); }
  const c = Object.entries(ev).reduce((t, [i, k]) => t + k * 4 ** Number(i), 0);
  await page.evaluate(async ([bas, haut, c]) => {
    const { journal } = await window.kxApp;
    for (const [k, v] of [['maison.archive.v', 2], ['maison.archive.i', bas], ['maison.archive.j', haut], ['maison.archive.c', c], ['affichage.theme', 'nuit']]) await journal.record('pref', k, { v });
  }, [bas, haut, c]);
}

test('maison : le rendez-vous de vingt-trois heures a lieu dans la rue ; regarder le film emmène au cinéma', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/maison/salon');
  await archives(page, [0]);
  await recharger(page, '#/maison/salon');
  await page.waitForTimeout(4000);
  await expect(page.locator('.mai-evt')).toBeHidden(); // pas au salon : dans la rue
  await recharger(page, '#/maison/rue');
  const evt = page.locator('.mai-evt');
  await expect(evt).toBeVisible({ timeout: 15000 });
  await expect(evt).toContainText('Vingt-trois heures');
  await expect(evt.locator('[data-action="nuit-1-0"]')).toBeFocused();
  await evt.locator('[data-action="nuit-1-0"]').click();
  await expect(page).toHaveURL(/#\/maison\/cinema$/, { timeout: 10000 });
  await expect(page.locator('.mai-annonce')).toHaveText('La salle est vide.', { timeout: 10000 });
  await expect.poll(async () => (await prefs(page))['maison.archive.c']).toBe(4);
  expect((await prefs(page))['maison.archive.i']).toBe(1 + (1 << 8));
  expect(sansBruit(erreurs)).toEqual([]);
});

test('maison : un rendez-vous qu’on laisse passer n’est pas perdu ; le carnet le pressent sans rien dévoiler', async ({ page }) => {
  await ouvrir(page, {}, '#/maison/rue');
  await archives(page, [0]);
  await recharger(page, '#/maison/rue');
  await expect(page.locator('.mai-evt')).toBeVisible({ timeout: 15000 });
  await recharger(page, '#/maison/rue'); // on s'en va : rien n'est noté
  expect((await prefs(page))['maison.archive.c']).toBe(0);
  await page.locator('[data-jeu="carnet"]').click();
  const rdv = page.locator('.arch-nuit-avenir');
  await expect(rdv).toHaveCount(1);
  await expect(rdv).toContainText('Un pressentiment');
  await expect(rdv).not.toContainText('Vingt-trois heures');
});

test('maison : le téléphone sonne où qu’on soit, et le papier gagné se lit sur place', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/maison/salon');
  await archives(page, [0, 1, 2, 3, 4, 10], { 0: 1, 1: 2 });
  await recharger(page, '#/maison/salon');
  const evt = page.locator('.mai-evt.mai-evt-telephone');
  await expect(evt).toBeVisible({ timeout: 15000 });
  await expect(evt).toContainText('Numéro inconnu');
  await evt.locator('[data-action="nuit-2-0"]').click();
  const papier = page.locator('.mai-evt.mai-evt-papier');
  await expect(papier).toBeVisible({ timeout: 10000 });
  await papier.locator('[data-action="papier-ranger"]').click();
  await expect(papier).toBeHidden();
  await expect.poll(async () => (await prefs(page))['maison.archive.c']).toBe(1 + 2 * 4 + 1 * 16);
  expect((await prefs(page))['maison.archive.i'] & (1 << 17)).toBeTruthy();
  expect(sansBruit(erreurs)).toEqual([]);
});

test('jeux de la maison : l’enquête se joue et se reprend, le quiz et la pêche aux poissons rouges', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/maison/salon/jouer');
  const f = fenetre(page);
  await expect(f.getByRole('heading', { name: 'Jouer' })).toBeVisible();
  await f.locator('[data-action="jeu-enquete"]').click();
  await expect(f.locator('.mj-bulle')).toContainText('Fin juillet');
  for (let i = 0; i < 4; i++) await f.locator('[data-action="vn-suite"]').click();
  await f.locator('[data-action="vn-choix-remise"]').click();
  await expect(page.locator('.mai-annonce')).toContainText('Nouvel indice');
  await f.locator('[data-action="vn-carnet"]').click();
  await expect(f.locator('.mj-carnet')).toContainText('Une serrure intacte');
  expect(await axe(page)).toEqual([]);
  // la partie est gardée : on la retrouve après rechargement
  await page.reload();
  await page.locator('dialog.mai-fenetre [data-action="jeu-enquete"]').click();
  await expect(f.locator('.mj-titre-jeu')).toContainText('2 indices');
  // le quiz
  await f.locator('[data-action="jeux-menu"]').click();
  await f.locator('[data-action="jeu-quiz"]').click();
  await f.locator('[data-action="quiz-jouer"]').click();
  await expect(f.locator('.mj-question')).toContainText('Question 1 sur 10');
  await f.locator('[data-action="quiz-joker"]').click();
  await expect(f.locator('.mj-reponses button[disabled]')).toHaveCount(2);
  await f.locator('.mj-reponses button:not([disabled])').first().click();
  await expect(f.locator('.mj-bulle')).toContainText(/Bonne réponse|Dommage/);
  // la pêche, au clavier
  await f.locator('[data-action="jeux-menu"]').click();
  await f.locator('[data-action="jeu-kingyo"]').click();
  await f.locator('[data-action="kg-jouer"]').click();
  const bac = f.locator('canvas.mj-kingyo');
  await expect(bac).toBeFocused();
  await page.keyboard.press('Space');
  await expect(f.locator('[data-action="kg-plonger"]')).toHaveText('Relever la poi');
  await page.keyboard.press('Space');
  await expect(f.locator('#mj-kg-etat')).toContainText('poi restantes');
  expect(sansBruit(erreurs)).toEqual([]);
});

test('maison : recommencer l’histoire efface l’enquête sans toucher à la maison ni aux achats', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/maison');
  await page.evaluate(async () => { const { journal } = await window.kxApp; for (const [k, v] of [['maison.archive.v', 2], ['maison.archive.i', 7], ['maison.archive.c', 3], ['maison.archive.f', true], ['boutique.furin', 40]]) await journal.record('pref', k, { v }); });
  await recharger(page, '#/maison');
  await page.locator('[data-jeu="options"]').click();
  await page.locator('[data-action="histoire-demander"]').click();
  await expect(page.locator('[data-action="histoire-annuler"]')).toBeFocused();
  await page.locator('[data-action="histoire-confirmer"]').click();
  await expect(page.locator('[data-action="histoire-demander"]')).toBeFocused();
  const p = await prefs(page);
  expect([p['maison.archive.i'], p['maison.archive.c'], p['maison.archive.f']]).toEqual([0, 0, false]);
  expect(p['boutique.furin']).toBe(40);
  expect(sansBruit(erreurs)).toEqual([]);
});

test('maison : recommencer la maison rembourse les achats et efface objets et archives, sans toucher à l’apprentissage', async ({ page }) => {
  await ouvrir(page, {}, '#/voyage/tokyo');
  await terminer(page, 4);
  await recharger(page, '#/voyage/tokyo');
  const ech = page.locator('[data-echoppe="tokyo"]');
  const avant = await solde(ech);
  await ech.locator('[data-objet="manekineko"]').getByRole('button', { name: 'Acheter' }).click();
  await expect(ech.locator('[data-objet="manekineko"] .ech-possede')).toBeVisible();
  await page.evaluate(async () => { const { journal } = await window.kxApp; await journal.record('pref', 'maison.archive.i', { v: 1 }); localStorage.setItem('kotonoha.maison.quiz', '{"record":7}'); });
  await recharger(page, '#/maison');
  await page.locator('[data-jeu="options"]').click();
  await page.locator('[data-action="raz-demander"]').click();
  await expect(page.locator('[data-action="raz-annuler"]')).toBeFocused();
  await page.locator('[data-action="raz-annuler"]').click();
  await expect(page.locator('[data-action="raz-demander"]')).toBeFocused();
  await page.locator('[data-action="raz-demander"]').click();
  await page.locator('[data-action="raz-confirmer"]').click();
  await expect(page.locator('[data-action="raz-demander"]')).toBeFocused();
  const p = await prefs(page);
  expect(p['boutique.manekineko']).toBe(0);
  expect(p['maison.archive.i']).toBeNull();
  expect(p['maison.remise']).toBeUndefined();
  expect(await page.evaluate(() => localStorage.getItem('kotonoha.maison.quiz'))).toBeNull();
  // l'apprentissage reste : les leçons sont toujours terminées
  expect(await page.evaluate(async () => { const { journal } = await window.kxApp; return journal.view.prefs['etude.l1']?.v; })).toBe(true);
  await fermer(page);
  await recharger(page, '#/voyage/tokyo');
  expect(await solde(ech)).toBe(avant); // achat remboursé
  await expect(ech.locator('[data-objet="manekineko"]').getByRole('button', { name: 'Acheter' })).toBeVisible();
});
