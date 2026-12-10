// Corrigé de l'examen d'entraînement façon manuel : questions manquées d'abord avec leur support, règle en jeu, fiche d'erreurs,
// série de reprise, renvoi vers une section de leçon (`#/lecon/<n>/<clé>`), accessibilité et mobile 375 px.
import { test, expect } from '@playwright/test';
import { ouvrir, axe, surveillerConsole, sansDefilementHorizontal, reponsesJournal } from '../lib/app-aide.mjs';

/** Répond à la question affichée (première option ; segments dans l'ordre affiché) et valide. */
async function repondre(zone) {
  if (await zone.getByRole('button', { name: 'Retirer le dernier élément' }).count()) {
    const segs = zone.locator('button.segment');
    for (let k = 0, n = await segs.count(); k < n; k++) await segs.nth(k).click();
  } else await zone.getByRole('radio').first().check();
  await zone.getByRole('button', { name: /^Valider/ }).click();
}

/** Déroule toutes les parties jusqu'au résultat. */
async function parcourir(zone) {
  const resultat = zone.getByRole('heading', { name: 'Résultat', level: 2 });
  for (;;) {
    const debut = zone.getByRole('button', { name: 'Commencer la partie' });
    await expect(debut.or(resultat)).toBeVisible();
    if (await resultat.count()) return;
    await debut.click();
    for (let i = 1; ; i++) {
      const position = zone.locator('.ex-position');
      await expect(position).toHaveText(new RegExp(`question ${i} sur \\d+$`));
      const total = Number((await position.textContent()).trim().split(' ').pop());
      await repondre(zone);
      if (i === total) break;
    }
  }
}

async function passerExamenN5(page) {
  await ouvrir(page, {}, '#/examen/N5'); // essai vide : expose `window.kxApp` (journal) sans changer le contenu
  const zone = page.locator('.examen');
  await zone.getByRole('button', { name: 'Commencer l’examen' }).click();
  await parcourir(zone);
  await expect(zone.getByRole('heading', { name: 'Corrigé' })).toBeVisible();
  return zone;
}

test('corrigé N5 : manquées avant justes, support, règle en jeu, fiche d’erreurs, section de leçon, axe, mobile 375 px', async ({ page }) => {
  test.setTimeout(240_000);
  const erreurs = surveillerConsole(page);
  await page.setViewportSize({ width: 375, height: 800 });
  const zone = await passerExamenN5(page);
  const corrige = zone.locator('.examen-corrige');
  // les justes sont repliées ; chaque partie liste ses questions manquées avant ses réponses justes mais lentes
  for (const j of await corrige.locator('.corrige-justes').all()) expect(await j.evaluate((e) => e.open)).toBe(false);
  for (const liste of await corrige.locator('.corrige-partie > ol.corrige-liste').all()) {
    const classes = await liste.locator(':scope > li.corrige-q').evaluateAll((l) => l.map((e) => (e.classList.contains('corrige-faux') ? 0 : 1)));
    expect(classes).toEqual([...classes].sort((a, b) => a - b));
  }
  // texte d'une question de lecture manquée : visible, en japonais
  const lecture = corrige.locator('li.corrige-faux .support-question:has(.lecture-texte)').first();
  await expect(lecture).toBeVisible();
  await expect(lecture.locator('.lecture-texte').first()).toBeVisible();
  // phrase à ordonner manquée : ordre donné, ordre juste, élément mal placé signalé aussi hors couleur
  const ordre = corrige.locator('li.corrige-faux:has(.corrige-ordre)').first();
  await expect(ordre.getByText('Ordre donné')).toBeVisible();
  await expect(ordre.getByText('Ordre juste')).toBeVisible();
  await expect(ordre.locator('.corrige-seg-mal .corrige-sr').first()).toHaveText(/mal placé/);
  await expect(ordre.getByText('La règle en jeu')).toBeVisible();
  await expect(ordre.getByText('Exemples de la leçon')).toBeVisible();
  // QCM manqué : le point n'est pas deviné, la leçon est résumée par ses points (repliés) ; choix et mention
  const qcm = corrige.locator('li.corrige-faux:not(:has(.corrige-ordre)):has(.corrige-choix)').first();
  await expect(qcm.getByText('Votre choix')).toBeVisible();
  await expect(qcm.getByText(/évoque ce choix|Une explication propre à ce choix n’a pas encore été rédigée\./)).toBeVisible();
  await expect(qcm.getByText('La règle en jeu')).toHaveCount(0);
  // fiche d'erreurs : un seul bouton de reprise
  await expect(corrige.getByRole('heading', { name: 'Fiche d’erreurs' }).first()).toBeVisible();
  await expect(corrige.getByRole('button', { name: 'Rejouer ces questions' })).toHaveCount(1);
  await expect(corrige).not.toContainText(/échec|raté|réussi|échoué/i);
  expect(await sansDefilementHorizontal(page)).toBe(true);
  expect(await axe(page)).toEqual([]);
  // renvoi vers la section de la leçon : l'adresse porte la section, le titre de la section a le focus
  const renvoi = corrige.locator('.corrige-renvoi a').first();
  const href = await renvoi.getAttribute('href');
  expect(href).toMatch(/^#\/lecon\/\d+\/(grammar|reading|listen|quiz)$/);
  const cle = href.split('/').pop();
  await renvoi.click();
  await expect(page).toHaveURL(new RegExp(`${href.replace(/\//g, '\\/')}$`));
  await expect(page.locator(`#t-${cle}`)).toBeFocused();
  await expect(page.locator(`#s-${cle}`)).toBeInViewport();
  expect(erreurs).toEqual([]);
});

test('corrigé N5 : « Rejouer ces questions » reprend 10 questions manquées au plus et les enregistre comme toute réponse', async ({ page }) => {
  test.setTimeout(240_000);
  const zone = await passerExamenN5(page);
  const avant = (await reponsesJournal(page)).length;
  const manquees = await zone.locator('.corrige-liste li.corrige-faux').count();
  expect(manquees).toBeGreaterThan(0);
  await zone.getByRole('button', { name: 'Rejouer ces questions' }).click();
  await expect(zone.getByRole('heading', { level: 2 })).toContainText('Partie 1 sur');
  await parcourir(zone);
  await expect(zone.locator('.ex-score')).toHaveText(/bonnes? réponses? sur \d+/);
  await expect(zone).toContainText('Reprise des questions manquées');
  const ajoutees = (await reponsesJournal(page)).length - avant;
  expect(ajoutees).toBe(Math.min(manquees, 10));
});

test('adresse de leçon avec section : défilement vers la section et focus sur son titre ; adresses sans section inchangées', async ({ page }) => {
  await ouvrir(page, null, '#/lecon/1/grammar');
  await expect(page.locator('#t-grammar')).toBeFocused();
  await expect(page.locator('#s-grammar')).toBeInViewport();
  await page.goto('/index.html#/lecon/1');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Leçon 1');
  await expect(page.locator('#s-grammar')).toBeAttached();
  // clé inconnue de la leçon : la leçon s'ouvre en haut ; clé mal formée : page introuvable
  await page.goto('/index.html#/lecon/1/inconnue');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Leçon 1');
  await page.goto('/index.html#/lecon/1/Mal%20forme');
  await expect(page.getByRole('heading', { level: 1 })).not.toContainText('Leçon 1');
});
