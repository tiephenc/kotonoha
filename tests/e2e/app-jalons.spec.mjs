// Jalons de maîtrise : scène du renard (carte non modale, une seule fois), bilan recalculé dans Progrès, « Revoir la scène »,
// mouvement réduit sans animation, réglages. Le journal éligible est construit par des opérations enregistrées à des jours
// successifs (l'horloge de la page est fixée pour chaque étape) : leçon 1 étudiée, ses questions réussies à trois jours espacés
// (état M3), révision de la leçon à J+1 puis 21 jours plus tard.
import { test, expect } from '@playwright/test';
import { ouvrir, surveillerConsole, axe } from '../lib/app-aide.mjs';

const jour = (j) => new Date(2027, 0, 10 + j, 12, 0, 0);

const pref = (page, sujet) => page.evaluate(async (s) => { const { ctx } = await window.kxApp; return ctx.prefs()[s]?.v ?? null; }, sujet);
const reglage = (page, sujet, v) => page.evaluate(async ([s, x]) => { const { journal } = await window.kxApp; await journal.record('pref', s, { v: x }); }, [sujet, v]);

/** Questions de la leçon 1 réussies au jour donné. */
const repondreLecon = (page) => page.evaluate(async () => {
  const { ctx, journal } = await window.kxApp;
  const { questionsDuParcours } = await import('/src/ui/app/revision-banque.js');
  const items = questionsDuParcours(ctx).filter((i) => i.lecon === 1 && i.element && i.facette);
  for (const it of items) await journal.record('answer', `kf:${it.element}#${it.facette}`, { ok: true, ctx: 'pratique', fmt: 'qcm', item: `kc:${it.element}`, prv: 3 });
  return items.length;
});
const reviser = (page) => page.evaluate(async () => { const { journal } = await window.kxApp; await journal.record('answer', 'kc:revlecon.1', { ok: true, ctx: 'verification', fmt: 'revision-lecon', prv: 4, fresh: true }); });
const aller = async (page, j) => { await page.clock.setFixedTime(jour(j)); };
/** Scène entièrement dessinée (contenu inséré après la région) et animation d'entrée terminée : les mesures de contraste sont stables. */
async function sceneComplete(page) {
  await expect(page.locator('.jalon-scene .kit .tete')).toHaveCount(1, { timeout: 15_000 });
  await page.locator('.jalon-scene').evaluate((c) => Promise.all(c.getAnimations({ subtree: true }).filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))));
}

/** Ouvre l'application, étudie la leçon 1 et attend la première détection (qui n'a encore rien à montrer). */
async function preparer(page) {
  await aller(page, 0);
  await ouvrir(page, {}, '#/lecon/1');
  await page.getByRole('button', { name: 'Marquer toute la leçon comme étudiée' }).click();
  expect(await repondreLecon(page)).toBeGreaterThan(4);
  await expect.poll(() => pref(page, 'jalon.init'), { timeout: 15_000 }).toBe(true);
}
/** Rend la leçon 1 « retenue » : révisions espacées de 21 jours, questions retenues dans la durée. */
async function rendreRetenue(page) {
  await aller(page, 1); await reviser(page);
  await aller(page, 3); await repondreLecon(page);
  await aller(page, 10); await repondreLecon(page);
  await aller(page, 22); await reviser(page);
}

test('première leçon retenue : scène une seule fois, fermée par Échap, bilan et scène à revoir dans Progrès', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await preparer(page);
  expect(await page.evaluate(async () => Object.keys((await window.kxApp).ctx.prefs()).filter((s) => s.startsWith('jalon.') && s !== 'jalon.init'))).toEqual([]);
  await page.locator('#btn-recherche').focus(); // le focus d'avant la scène lui est rendu à la fermeture
  await rendreRetenue(page);

  const scene = page.locator('.jalon-scene');
  await expect(scene).toHaveAttribute('data-jalon', 'premiere', { timeout: 15_000 });
  await sceneComplete(page);
  await expect(scene).toHaveAttribute('role', 'status');
  await expect(scene.getByRole('heading', { name: 'Une première leçon retenue' })).toBeVisible();
  await expect(scene).toContainText('plusieurs semaines');
  await expect(scene.locator('.jalon-sr')).toHaveText('Le renard de KOTONOHA se réjouit avec vous.');
  await expect(scene.locator('svg.kit')).toHaveAttribute('aria-hidden', 'true');
  expect(await scene.evaluate((el) => el.getAttribute('style'))).toBeNull();
  // carte non modale : la page reste utilisable, rien ne la recouvre en entier
  const boite = await scene.boundingBox(), vue = page.viewportSize();
  expect(boite.width).toBeLessThan(vue.width);
  expect(boite.height).toBeLessThan(vue.height / 2);
  await expect(page.locator('#contenu')).toBeVisible();
  expect(await axe(page)).toEqual([]);

  // marqueurs écrits une seule fois : J1 (sans scène) et J2 (scène montrée)
  await expect.poll(() => pref(page, 'jalon.vu.premiere')).toBe(true);
  const jourObtention = await pref(page, 'jalon.premiere');
  expect(Number.isInteger(jourObtention)).toBe(true);
  expect(await pref(page, 'jalon.lecon.1')).toBe(jourObtention);
  expect(await pref(page, 'jalon.vu.lecon.1')).toBeNull();

  // Échap ferme la scène et rend le focus
  await scene.getByRole('link', { name: 'Voir mes jalons' }).focus();
  await page.keyboard.press('Escape');
  await expect(scene).toHaveCount(0);
  await expect(page.locator('#btn-recherche')).toBeFocused();

  // la scène ne revient pas d'elle-même
  await page.waitForTimeout(2500);
  await expect(page.locator('.jalon-scene')).toHaveCount(0);
  const ecritures = await page.evaluate(async () => (await window.kxApp).journal.ops.filter((o) => o.type === 'pref' && o.subject.startsWith('jalon.') && o.subject !== 'jalon.scene.jour').map((o) => o.subject).sort());
  expect(new Set(ecritures).size).toBe(ecritures.length);

  // Progrès : liste, bilan en quatre blocs, scène à revoir
  await page.goto('/index.html#/progres');
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  const section = page.locator('section.jalons');
  await expect(section.getByRole('heading', { name: 'Jalons' })).toBeVisible();
  await expect(section.locator('li[data-jalon="lecon.1"]')).toContainText('Leçon 1 retenue');
  await expect(section.locator('li[data-jalon="premiere"]')).toContainText('obtenu le');
  await expect(section.locator('li[data-jalon="lecon.1"]').getByRole('button', { name: /Revoir la scène/ })).toHaveCount(0);
  await section.getByRole('button', { name: /^Revoir le bilan : Première leçon retenue/ }).click();
  const bilan = section.locator('.jalon-bilan');
  await expect(bilan.getByRole('heading', { name: /^Bilan : Première leçon retenue/ })).toBeFocused();
  await expect(bilan).toContainText('État actuel au');
  for (const t of ['Ce qui est maîtrisé', 'Ce qui reste fragile', 'La suite conseillée', 'Pour consolider']) await expect(bilan.getByRole('heading', { name: t })).toBeVisible();
  await expect(bilan).toContainText('Questions retenues sur questions travaillées');
  await expect(bilan).toContainText('seule la part des questions est mesurée');
  await expect(bilan).toContainText('Ce bilan décrit ce que vous avez réussi dans KOTONOHA ; ce n’est pas un niveau JLPT.');
  expect(await axe(page)).toEqual([]);
  await section.getByRole('button', { name: /^Revoir la scène : Première leçon retenue/ }).click();
  await expect(page.locator('.jalon-scene')).toHaveAttribute('data-jalon', 'premiere');
  await page.locator('.jalon-scene').getByRole('button', { name: 'Fermer' }).click();
  await expect(page.locator('.jalon-scene')).toHaveCount(0);
  expect(erreurs).toEqual([]);
});

test('mouvement réduit : pose statique, aucune animation (style calculé) ; sinon une animation courte, sans boucle', async ({ page }) => {
  await preparer(page);
  await rendreRetenue(page);
  const scene = page.locator('.jalon-scene');
  await expect(scene).toHaveAttribute('data-jalon', 'premiere', { timeout: 15_000 });
  await expect(page.locator('.jalon-scene .kit .tete')).toHaveCount(1);
  const anim = () => page.evaluate(() => {
    const c = document.querySelector('.jalon-scene'), s = getComputedStyle(c), tete = getComputedStyle(c.querySelector('.kit .tete')), et = getComputedStyle(c.querySelector('.kit .o-etincelles .et'));
    return { carte: [s.animationName, s.animationIterationCount], tete: tete.animationName, etincelle: [et.animationName, et.animationIterationCount, et.animationDuration] };
  });
  const normal = await anim();
  expect(normal.carte).toEqual(['jalon-entree', '1']);
  expect(normal.tete).toBe('jalon-saut');
  expect(normal.etincelle[0]).toBe('jalon-etincelle');
  expect(normal.etincelle[1]).toBe('1');
  expect(parseFloat(normal.etincelle[2])).toBeLessThanOrEqual(4);
  // préférence du système
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await anim()).toEqual({ carte: ['none', '1'], tete: 'none', etincelle: ['none', '1', '0s'] });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  expect((await anim()).carte[0]).toBe('jalon-entree');
  // préférence du site « Réduire les animations »
  await reglage(page, 'mouvement.reduit', true);
  await expect(page.locator('html')).toHaveAttribute('data-mouvement', 'reduit');
  const reduit = await anim();
  expect(reduit.carte[0]).toBe('none');
  expect(reduit.tete).toBe('none');
  expect(reduit.etincelle[0]).toBe('none');
});

test('réglages : scènes masquées, la liste de Progrès reste ; jalons désactivés, rien n’est marqué', async ({ page }) => {
  await preparer(page);
  await page.goto('/index.html#/reglages');
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  const jalons = page.getByRole('switch', { name: 'Afficher les jalons' }), scenes = page.getByRole('switch', { name: 'Afficher les scènes de jalons' });
  await expect(jalons).toBeChecked();
  await expect(scenes).toBeChecked();
  await scenes.click();
  await expect(scenes).not.toBeChecked();
  await expect.poll(() => pref(page, 'jalon.scene')).toBe(false);
  await rendreRetenue(page);
  // marqueurs écrits, mais aucune scène
  await expect.poll(() => pref(page, 'jalon.premiere'), { timeout: 15_000 }).not.toBeNull();
  await page.waitForTimeout(2500);
  await expect(page.locator('.jalon-scene')).toHaveCount(0);
  expect(await pref(page, 'jalon.vu.premiere')).toBeNull();
  await page.goto('/index.html#/progres');
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(page.locator('section.jalons li[data-jalon="premiere"]')).toBeVisible();
  // jalons désactivés : plus rien d'automatique, la section reste consultable
  await page.goto('/index.html#/reglages');
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await page.getByRole('switch', { name: 'Afficher les jalons' }).click();
  await expect.poll(() => pref(page, 'jalon.actif')).toBe(false);
  await page.goto('/index.html#/progres');
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(page.locator('#jalons-desactives')).toBeVisible();
  await expect(page.locator('section.jalons li[data-jalon="premiere"]')).toBeVisible();
  await expect(page.locator('.jalon-scene')).toHaveCount(0);
});

test('rattrapage : une maîtrise déjà acquise avant la mise en service est marquée sans scène', async ({ page }) => {
  await aller(page, 0);
  await ouvrir(page, {}, '#/lecon/1');
  await page.getByRole('button', { name: 'Marquer toute la leçon comme étudiée' }).click();
  await repondreLecon(page);
  await rendreRetenue(page);
  await expect.poll(() => pref(page, 'jalon.premiere'), { timeout: 15_000 }).not.toBeNull();
  await page.waitForTimeout(2000);
  await expect(page.locator('.jalon-scene')).toHaveCount(0);
  expect(await pref(page, 'jalon.vu.premiere')).toBe(true);
  expect(await pref(page, 'jalon.vu.lecon.1')).toBe(true);
});
