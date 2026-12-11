// Présentation de premier lancement (Kitsune dans la forêt, src/ui/app/tuto*.js) : ouverture au premier lancement seulement, navigation
// (boutons, clavier, balayage), questions qui écrivent les mêmes préférences que l'ancien écran « Bienvenue », « Passer », « Revoir la
// présentation » des Réglages, mouvement réduit, mobile / tablette / paysage sans défilement horizontal, axe-core, aucune erreur console.
import { test, expect } from '@playwright/test';
import { ouvrir, axe, surveillerConsole, sansDefilementHorizontal } from '../lib/app-aide.mjs';

const prefs = (page) => page.evaluate(async () => { const { journal } = await window.kxApp; return Object.fromEntries(Object.entries(journal.view.prefs).map(([k, v]) => [k, v.v])); });
const NB_ETAPES = 15;
const dlg = (page) => page.locator('#tuto');
const ouvrirTuto = async (page, hash = '#/') => { await ouvrir(page, { tuto: true }, hash); await expect(dlg(page)).toBeVisible(); };
const etape = (page) => dlg(page).getAttribute('data-etape');
const ORDRE = ['bonjour', 'but', 'apprendre', 'pratiquer', 'explorer', 'secrets', 'conseils', 'session', 'depart', 'rythme', 'perso', 'compte', 'regles', 'createur', 'fin'];
/** Va à l'étape demandée avec les boutons « Suivant » ou « Précédent ». */
async function aller(page, id) {
  for (let k = 0; k < 2 * NB_ETAPES; k++) {
    const ici = ORDRE.indexOf(await etape(page)), but = ORDRE.indexOf(id);
    if (ici === but) return;
    await page.locator(ici < but ? '#tuto-suivant' : '#tuto-precedent').click();
  }
  await expect(dlg(page)).toHaveAttribute('data-etape', id);
}
const ecrit = (page) => page.locator('.tuto-parole').evaluate((el) => !!el.dataset.fini);

test('premier lancement : la présentation s’ouvre d’elle-même, première étape, progression, texte complet pour les lecteurs d’écran', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrirTuto(page);
  await expect(dlg(page)).toHaveAttribute('aria-label', 'Présentation de KOTONOHA');
  await expect(dlg(page).getByRole('heading', { level: 2, name: 'Bonjour !' })).toBeVisible();
  await expect(page.locator('.tuto-prog')).toHaveText(`1 sur ${NB_ETAPES}`);
  await expect(page.locator('.tuto-nom')).toHaveText('Kitsune');
  await expect(page.locator('.tuto-renard svg.rp')).toHaveCount(1);
  await expect(page.locator('.film-scene')).not.toHaveCount(0);
  await expect(dlg(page)).toHaveAttribute('data-scene', 'bonjour');
  // la région vocale porte le texte entier dès le début ; l'effet machine à écrire est seulement visuel
  const vivant = dlg(page).locator('[role="status"]');
  await expect(vivant).toContainText(`Étape 1 sur ${NB_ETAPES}`);
  await expect(vivant).toContainText('Je m’appelle Kitsune');
  await expect(vivant).toContainText('Passer');  // consigne d’usage dans le premier paragraphe
  await expect(page.locator('.tuto-parole')).toHaveAttribute('aria-hidden', 'true');
  expect(await ecrit(page)).toBe(false);          // le texte s'écrit encore (le renard marche)
  expect(await page.locator('.tuto-parole .tc').first().textContent()).toContain('Je m’appelle');
  // salutation japonaise avec furigana
  await expect(page.locator('.tuto-ja ruby')).toHaveCount(1);
  expect(erreurs).toEqual([]);
});

test('navigation : boutons, clavier (Entrée termine la ligne puis avance, flèches), progression, Précédent grisé au début, dernier bouton « Commencer »', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrirTuto(page);
  await expect(page.locator('#tuto-precedent')).toBeDisabled();
  // Entrée : une première fois termine la ligne, une seconde avance
  await page.keyboard.press('Enter');
  expect(await ecrit(page)).toBe(true);
  expect(await etape(page)).toBe('bonjour');
  await page.keyboard.press('Enter');
  await expect(dlg(page)).toHaveAttribute('data-etape', 'but');
  await expect(page.locator('.tuto-prog')).toHaveText(`2 sur ${NB_ETAPES}`);
  await page.keyboard.press('ArrowRight');
  await expect(dlg(page)).toHaveAttribute('data-etape', 'apprendre');
  await page.keyboard.press('ArrowLeft');
  await expect(dlg(page)).toHaveAttribute('data-etape', 'but');
  await page.locator('#tuto-precedent').click();
  await expect(dlg(page)).toHaveAttribute('data-etape', 'bonjour');
  await expect(page.locator('#tuto-suivant')).toBeFocused();   // le focus reste sur le bouton quand « Précédent » se grise
  await aller(page, 'fin');
  await expect(page.locator('#tuto-suivant')).toHaveText(/^Commencer/);
  await expect(dlg(page).getByRole('heading', { level: 2 })).toContainText('C’est parti');
  expect(erreurs).toEqual([]);
});

test('toucher : un toucher sur le texte termine la ligne, le suivant avance ; un balayage change d’étape', async ({ page }) => {
  await ouvrirTuto(page);
  await page.locator('.tuto-parole').click();                  // termine la ligne
  expect(await ecrit(page)).toBe(true);
  expect(await etape(page)).toBe('bonjour');
  await page.locator('.tuto-parole').click();                  // avance
  await expect(dlg(page)).toHaveAttribute('data-etape', 'but');
  const balayer = (dx) => page.evaluate((d) => {
    const el = document.querySelector('#tuto'), mk = (type, x) => new PointerEvent(type, { pointerType: 'touch', isPrimary: true, clientX: x, clientY: 300, bubbles: true });
    el.dispatchEvent(mk('pointerdown', 200)); el.dispatchEvent(mk('pointerup', 200 + d));
  }, dx);
  await balayer(-120);
  await expect(dlg(page)).toHaveAttribute('data-etape', 'apprendre');
  await balayer(120);
  await expect(dlg(page)).toHaveAttribute('data-etape', 'but');
  await balayer(-20);                                          // trop court : rien
  await expect(dlg(page)).toHaveAttribute('data-etape', 'but');
});

test('réponses aux questions : mêmes préférences que l’ancien écran, présentation fermée, ne revient plus', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrirTuto(page);
  await aller(page, 'session');
  const session = dlg(page).getByRole('group', { name: 'Session visée' }).getByRole('radio');
  await expect(session).toHaveCount(4);
  const iso = await session.first().getAttribute('value');
  await session.first().check();
  await page.locator('#tuto-suivant').click();
  await expect(dlg(page)).toHaveAttribute('data-etape', 'depart');
  await expect(dlg(page).getByRole('radio', { name: /^Faire le test de positionnement/ })).toBeChecked();
  await dlg(page).getByRole('radio', { name: /^N4 · / }).check();
  await page.locator('#tuto-suivant').click();
  await expect(dlg(page).getByRole('radio', { name: /^Régulier/ })).toBeChecked();
  await dlg(page).getByRole('radio', { name: /^Intensif/ }).check();
  await aller(page, 'fin');
  await page.locator('#tuto-suivant').click();
  await expect(dlg(page)).toHaveCount(0);
  await expect(page.locator('#kds-toasts')).toContainText('C’est parti');
  expect(await prefs(page)).toMatchObject({ 'profil.examen': iso, 'profil.depart': 'n4', 'seance.duree': 60, 'profil.bienvenue': true, 'tuto.vu': true });
  // la suite est proposée à l'accueil, le titre reprend le focus
  await expect(page.getByRole('link', { name: 'Commencer la leçon 1', exact: true })).toBeVisible();
  await expect(page.locator('#acc-faits [data-fait="seance"] dd')).toContainText('1 h 00');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(page.locator('#acc-faits')).toBeVisible();
  await page.waitForTimeout(1200);
  await expect(dlg(page)).toHaveCount(0);
  expect(erreurs).toEqual([]);
});

test('test de positionnement choisi (défaut) : il s’ouvre juste après la présentation, sans profil.depart', async ({ page }) => {
  await ouvrirTuto(page);
  await aller(page, 'fin');
  await expect(page.locator('#tuto-suivant')).toHaveText('Commencer le test');
  await page.locator('#tuto-suivant').click();
  await expect(page).toHaveURL(/#\/positionnement$/);
  await expect(page.getByRole('heading', { name: 'Faire le point sur mon niveau' })).toBeVisible();
  const p = await prefs(page);
  expect(p['profil.bienvenue']).toBe(true); expect(p['tuto.vu']).toBe(true); expect(p['profil.depart']).toBeUndefined();
});

test('Passer : confirmation légère (Échap la referme), puis la présentation ne se rouvre plus', async ({ page }) => {
  await ouvrirTuto(page);
  await page.locator('.tuto-passer').click();
  await expect(page.locator('.tuto-confirm-titre')).toBeVisible();
  await page.locator('#tuto-passer-non').click();
  await expect(page.locator('.tuto-confirm-titre')).toBeHidden();
  await page.keyboard.press('Escape');                          // Échap = Passer, avec confirmation
  await expect(page.locator('.tuto-confirm-titre')).toBeVisible();
  await page.keyboard.press('Escape');                          // et referme la confirmation
  await expect(page.locator('.tuto-confirm-titre')).toBeHidden();
  await expect(dlg(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await page.locator('#tuto-passer-oui').click();
  await expect(dlg(page)).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  const p = await prefs(page);
  expect(p['profil.bienvenue']).toBe('plus-tard'); expect(p['tuto.vu']).toBe(true);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(page.locator('#acc-faits')).toBeVisible();
  await page.waitForTimeout(1200);
  await expect(dlg(page)).toHaveCount(0);
});

test('appareil déjà utilisé (étude commencée, réglages) : la présentation ne s’ouvre jamais d’elle-même', async ({ page }) => {
  await ouvrir(page, { tuto: true }, '#/reglages');
  await page.getByRole('switch', { name: 'Étude personnelle' }).click();
  await page.waitForTimeout(300);
  await page.evaluate(() => { location.hash = '#/'; });
  await expect(page.locator('#acc-faits')).toBeVisible();
  await page.waitForTimeout(1500);
  await expect(dlg(page)).toHaveCount(0);
});

test('Réglages : « Revoir la présentation » la rouvre avec les valeurs actuelles ; rien n’est écrit sans changement', async ({ page }) => {
  await ouvrir(page, {}, '#/reglages');
  await page.evaluate(async () => { const { journal } = await window.kxApp; await journal.record('pref', 'seance.duree', { v: 60 }); await journal.record('pref', 'profil.depart', { v: 'n3' }); });
  const avant = await prefs(page);
  await page.locator('#reg-revoir-tuto').click();
  await expect(dlg(page)).toBeVisible();
  await aller(page, 'depart');
  await expect(dlg(page).getByRole('radio', { name: /^N3 · / })).toBeChecked();
  await page.locator('#tuto-suivant').click();
  await expect(dlg(page).getByRole('radio', { name: /^Intensif/ })).toBeChecked();
  await dlg(page).getByRole('radio', { name: /^Léger/ }).check();
  await aller(page, 'fin');
  await page.locator('#tuto-suivant').click();
  await expect(dlg(page)).toHaveCount(0);
  await expect(page).toHaveURL(/#\/reglages$/);
  const p = await prefs(page);
  expect(p['seance.duree']).toBe(15); expect(p['profil.depart']).toBe('n3');
  expect(p['profil.examen']).toEqual(avant['profil.examen']);
  // « Passer » en relecture n'écrit rien
  const n = await page.evaluate(async () => (await window.kxApp).journal.ops.length);
  await page.locator('#reg-revoir-tuto').click();
  await page.locator('.tuto-passer').click();
  await page.locator('#tuto-passer-oui').click();
  await expect(dlg(page)).toHaveCount(0);
  expect(await page.evaluate(async () => (await window.kxApp).journal.ops.length)).toBe(n);
});

test('réglages d’affichage de la présentation : mêmes préférences que les Réglages, appliqués tout de suite', async ({ page }) => {
  await ouvrirTuto(page);
  await aller(page, 'perso');
  await dlg(page).getByRole('radio', { name: 'Nuit' }).check();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'nuit');
  await dlg(page).getByRole('radio', { name: 'Aucun' }).check();
  await dlg(page).getByRole('checkbox', { name: 'Réduire les animations' }).check();
  await expect(page.locator('html')).toHaveAttribute('data-mouvement', 'reduit');
  await expect.poll(async () => { const p = await prefs(page); return [p['affichage.theme'], p['affichage.furigana'], p['mouvement.reduit']]; }).toEqual(['nuit', false, true]);
  expect(await axe(page)).toEqual([]);
  // ces réglages d'affichage seuls ne comptent pas comme un appareil déjà utilisé : la présentation reviendrait au rechargement
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(dlg(page)).toBeVisible();
});

test('compte : étape honnête, « Créer un compte » mène à #/compte après avoir enregistré les réponses', async ({ page }) => {
  await ouvrirTuto(page);
  await aller(page, 'compte');
  await expect(dlg(page)).toContainText('Google Firebase');
  await expect(dlg(page)).toContainText('facultatif');
  await page.locator('#tuto-compte-plus-tard').click();
  await expect(dlg(page)).toHaveAttribute('data-etape', 'regles');
  await page.locator('#tuto-precedent').click();
  await page.locator('#tuto-compte-creer').click();
  await expect(page).toHaveURL(/#\/compte$/);
  await expect(dlg(page)).toHaveCount(0);
  const p = await prefs(page);
  expect(p['profil.bienvenue']).toBe(true); expect(p['tuto.vu']).toBe(true);
});

test('contenu : étapes demandées (but, fonctionnalités, secrets, conseils, règles, créateur), vouvoiement, typographie française', async ({ page }) => {
  await ouvrirTuto(page);
  const textes = [];
  for (let k = 0; k < NB_ETAPES; k++) {
    textes.push(await dlg(page).locator('[role="status"]').textContent());
    if (k < NB_ETAPES - 1) await page.locator('#tuto-suivant').click();
  }
  const tout = textes.join('\n');
  for (const mot of ['Kitsune', 'N5 au N1', 'sans publicité ni traceur', 'Histoire du Japon', 'radio', 'jalon', 'Ctrl + K', 'positionnement', 'Japan Foundation', 'JEES', 'JMdict', 'KanjiVG',
    'Titi (Tiéphen Chauvin)', 'Aix-Marseille Université', 'Ko-fi', 'Revoir la présentation']) expect(tout, mot).toContain(mot);
  expect(tout).not.toMatch(/ [:;?!]/);        // espace insécable avant la ponctuation haute, jamais une espace ordinaire
  expect(tout).not.toMatch(/\bXP\b/);
  expect(tout).not.toMatch(/\b(tu|toi|ton|ta|tes)\b/i);
});

test('mouvement réduit : le texte s’affiche d’un coup, le renard ne marche pas, aucune animation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await ouvrirTuto(page);
  expect(await ecrit(page)).toBe(true);
  expect(await page.locator('.tuto-parole .tc').first().textContent()).toBe('');
  await expect(page.locator('.tuto-renard')).not.toHaveClass(/entre/);
  const anim = await page.locator('.tuto-renard .rp-corps').evaluate((el) => getComputedStyle(el).animationName);
  expect(anim).toBe('none');
});

test('mouvement réduit choisi dans le site (data-mouvement) : texte d’un coup', async ({ page }) => {
  await ouvrir(page, { tuto: true }, '#/reglages');
  await page.getByRole('switch', { name: 'Réduire les animations' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-mouvement', 'reduit');
  await page.locator('#reg-revoir-tuto').click();
  await expect(dlg(page)).toBeVisible();
  expect(await ecrit(page)).toBe(true);
  expect(await page.locator('.tuto-renard .rp-corps').evaluate((el) => getComputedStyle(el).animationName)).toBe('none');
});

const VUES = [['téléphone 375', 375, 667], ['petit téléphone 320', 320, 568], ['grand téléphone 430', 430, 932], ['tablette 820', 820, 1180], ['tablette paysage 1024', 1024, 768], ['téléphone paysage 844', 844, 390], ['ordinateur 1440', 1440, 900]];
for (const [nom, w, hh] of VUES) {
  test(`mise en page ${nom} : plein écran, boîte dans l’écran, aucun défilement horizontal, cibles de 44 px, étapes à questions`, async ({ page }) => {
    const erreurs = surveillerConsole(page);
    await page.setViewportSize({ width: w, height: hh });
    await ouvrirTuto(page);
    for (const id of ['bonjour', 'session', 'depart', 'perso', 'compte', 'fin']) {
      await aller(page, id);
      expect(await sansDefilementHorizontal(page), id).toBe(true);
      const d = await dlg(page).boundingBox(), b = await page.locator('.tuto-boite').boundingBox();
      expect(Math.round(d.width), id).toBe(w); expect(Math.round(d.height), id).toBe(hh);
      expect(b.x, id).toBeGreaterThanOrEqual(0); expect(b.x + b.width, id).toBeLessThanOrEqual(w + 0.5);
      expect(b.y + b.height, id).toBeLessThanOrEqual(hh + 0.5);
      expect(b.y, id).toBeGreaterThanOrEqual(0);
      if (w < 700 && w < hh) expect(b.y + b.height, `${id} : boîte en bas`).toBeGreaterThan(hh - 24);
      const suiv = await page.locator('#tuto-suivant').boundingBox();
      expect(suiv.height, id).toBeGreaterThanOrEqual(43.5); expect(suiv.width, id).toBeGreaterThanOrEqual(43.5);
      expect(suiv.y + suiv.height, id).toBeLessThanOrEqual(hh);
      // le renard est visible, au-dessus de la boîte (portrait) ou à côté (paysage)
      await expect(page.locator('.tuto-renard svg.rp'), id).toHaveCount(1);       // transition finie
      // cadre du sprite (80 × 48) : la boîte englobante du SVG inclurait les images voisines de la planche, rognées à l'écran
      const r = await page.locator('.tuto-renard svg.rp').last().evaluate((el) => { const m = el.getScreenCTM(); return { x: m.e, y: m.f, width: 80 * m.a }; });
      expect(r.width, id).toBeGreaterThan(40); expect(r.x + r.width, id).toBeLessThanOrEqual(w + 0.5); expect(r.y, id).toBeGreaterThanOrEqual(0);
    }
    // questions : chaque carte atteint 44 px de haut
    await aller(page, 'depart');
    for (const o of await page.locator('.tuto-opt').all()) expect((await o.boundingBox()).height).toBeGreaterThanOrEqual(43.5);
    expect(erreurs).toEqual([]);
  });
}

test('accessibilité (axe, WCAG 2.2 AA) : étapes de texte, questions, réglages, compte, fin ; jour et nuit ; téléphone et ordinateur', async ({ page }) => {
  await ouvrirTuto(page);
  await page.keyboard.press('Enter');                           // texte entier affiché
  for (const id of ['bonjour', 'secrets', 'session', 'depart', 'rythme', 'perso', 'compte', 'regles', 'fin']) {
    await aller(page, id);
    expect(await axe(page), `jour · ${id}`).toEqual([]);
  }
  await page.evaluate(() => { document.documentElement.dataset.theme = 'nuit'; });
  for (const id of ['fin', 'compte', 'perso', 'session', 'bonjour']) {
    for (let k = 0; k < NB_ETAPES && (await etape(page)) !== id; k++) await page.locator('#tuto-precedent').click();
    expect(await axe(page), `nuit · ${id}`).toEqual([]);
  }
  await page.locator('.tuto-passer').click();
  expect(await axe(page), 'confirmation').toEqual([]);
  await page.setViewportSize({ width: 375, height: 667 });
  expect(await axe(page), 'mobile · confirmation').toEqual([]);
  await page.locator('#tuto-passer-non').click();
  for (const id of ['depart', 'perso']) { await aller(page, id); expect(await axe(page), `mobile · ${id}`).toEqual([]); }
});

test('focus : la boîte est modale, le focus reste dans la présentation, la page derrière n’est jamais atteinte au clavier', async ({ page }) => {
  await ouvrirTuto(page);
  await expect(page.getByRole('heading', { level: 2, name: /Bonjour/ })).toBeFocused();
  for (let k = 0; k < 8; k++) {
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => { const a = document.activeElement; return !a || a === document.body || !!a.closest('#tuto'); })).toBe(true);   // jamais sur la page derrière
  }
});

test('film : chaque étape montre sa scène (data-scene), soignée, avec un nombre raisonnable de noeuds', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrirTuto(page);
  for (const id of ORDRE) {
    await aller(page, id);
    await expect(dlg(page)).toHaveAttribute('data-scene', id);
    await expect(page.locator('.tuto-renard svg.rp')).toHaveCount(1);   // la transition est finie : une seule scène
    const n = await page.locator('#tuto .tuto-scene *').count();
    expect(n, id).toBeGreaterThan(40); expect(n, id).toBeLessThan(8000);   // scène courante + suivante au plus
  }
  expect(erreurs).toEqual([]);
});

test('mouvement réduit : aucune animation ni transition dans le film', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await ouvrirTuto(page);
  for (const id of ['bonjour', 'but', 'apprendre', 'fin']) {
    await aller(page, id);
    const anime = await page.locator('#tuto .tuto-scene *').evaluateAll((els) => els.filter((el) => { const c = getComputedStyle(el); return (c.animationName !== 'none' && c.animationDuration !== '0s') || (c.transitionDuration !== '0s' && c.transitionProperty !== 'none'); }).length);
    expect(anime, id).toBe(0);
  }
});

/** Compte les contextes audio créés : aucun avant un geste. */
const espionAudio = (page) => page.addInitScript(() => {
  window.__ctx = [];
  const A = window.AudioContext;
  if (!A) return;
  window.AudioContext = class extends A { constructor(...a) { super(...a); window.__ctx.push(this); } };
});

test('musique : aucun contexte audio avant un geste, bouton « Musique » qui bascule, arrêt à la fermeture', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await espionAudio(page);
  await ouvrirTuto(page);
  const bouton = page.locator('.tuto-musique');
  await expect(bouton).toBeVisible();
  await expect(bouton).toHaveAttribute('aria-pressed', 'true');
  await expect(bouton).toContainText('activée');
  expect((await bouton.boundingBox()).height).toBeGreaterThanOrEqual(43.5);
  await page.waitForTimeout(600);
  expect(await page.evaluate(() => window.__ctx.length)).toBe(0);
  await bouton.click();
  await expect(bouton).toHaveAttribute('aria-pressed', 'false');
  await expect(bouton).toContainText('coupée');
  await bouton.click();
  await expect(bouton).toHaveAttribute('aria-pressed', 'true');
  // un geste dans la présentation lance la musique (un seul contexte), « Passer » l'arrête et le ferme
  await page.locator('#tuto-suivant').click();
  await expect.poll(() => page.evaluate(() => window.__ctx.length)).toBe(1);
  await page.locator('.tuto-passer').click();
  await page.locator('#tuto-passer-oui').click();
  await expect(dlg(page)).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => window.__ctx.every((c) => c.state === 'closed')), { timeout: 4000 }).toBe(true);
  expect(erreurs).toEqual([]);
});

test('musique : coupée dès le départ si le son de l’ouverture est désactivé', async ({ page }) => {
  await espionAudio(page);
  await ouvrir(page, { tuto: true }, '#/reglages');
  await page.evaluate(() => localStorage.setItem('kotonoha2.ouverture-son', 'non'));
  await page.locator('#reg-revoir-tuto').click();
  await expect(dlg(page)).toBeVisible();
  await expect(page.locator('.tuto-musique')).toHaveAttribute('aria-pressed', 'false');
  await page.locator('#tuto-suivant').click();
  await page.waitForTimeout(600);
  expect(await page.evaluate(() => window.__ctx.length)).toBe(0);
});
