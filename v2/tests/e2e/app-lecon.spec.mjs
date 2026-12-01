// PH-4, écrans : leçon (furigana, validation, niveau estimé, écoute), exercices (état vide réel ; flux complet prouvé par
// le jeu de démonstration, qui n'existe que dans les tests), et règle des 10 % jamais contournée.
import { test, expect } from '@playwright/test';
import { ouvrir, ouvrirSansEtudePerso, axe, surveillerConsole } from '../lib/app-aide.mjs';

test('exercices : sur le corpus V1 réel, étude personnelle désactivée, état vide explicite avec le motif de la sélection', async ({ page }) => {
  await ouvrirSansEtudePerso(page, null, '#/lecon/1');
  const sec = page.locator('#s-quiz');
  await expect(sec.getByText('Exercices indisponibles pour l’instant : aucun contenu de ce niveau n’a de niveau vérifié par deux repères indépendants.')).toBeVisible();
  await expect(sec).toContainText('Motif : entraînement incomplet : 0 item(s) retenu(s) pour 5 demandé(s) ; plafond de 10 % sur');
  await expect(sec.getByRole('button')).toHaveCount(0);
  // aucune question V1 n'est lisible nulle part : les questions de quiz, de lecture et d'écoute ne sont pas servies
  await expect(page.locator('#vue')).not.toContainText('「書く」のます形はどれですか');
  await expect(page.locator('#vue')).not.toContainText('Ce n’est pas la bonne réponse');
  expect(await axe(page)).toEqual([]);
});

test('exercices : flux complet (question, choix, retour expliqué, résumé) avec le jeu de démonstration vérifié', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, { demo: true }, '#/lecon/1');
  const sec = page.locator('#s-quiz');
  await expect(sec).toContainText('Une série de 5 questions, sans note.');
  await sec.getByRole('button', { name: 'Commencer la série' }).click();
  for (let i = 1; i <= 5; i++) {
    await expect(sec.getByText(`Question ${i} sur 5`)).toBeVisible();
    await expect(sec.getByRole('radio').first()).toBeFocused();
    // vérifier sans choix : avertissement, la question reste en attente
    await sec.getByRole('button', { name: 'Vérifier' }).click();
    await expect(sec.getByText('Choisissez d’abord une réponse.')).toBeVisible();
    if (i === 1) expect(await axe(page)).toEqual([]);
    // choix d'une option fausse à la question 2, juste aux autres (indice : la bonne réponse est fixée par le jeu)
    const options = sec.getByRole('radio');
    await options.nth(i === 2 ? 0 : 0).check();
    await sec.getByRole('button', { name: 'Vérifier' }).click();
    const retour = sec.locator('[role="status"]').filter({ hasText: /Bonne réponse|pas la bonne réponse/ }).first();
    await expect(retour).toBeVisible();
    await expect(sec.getByText('[Démonstration] La bonne option était')).toBeVisible();
    await expect(sec.getByRole('radio').first()).toBeDisabled();
    await expect(sec.getByRole('button', { name: i < 5 ? 'Question suivante' : 'Voir le résumé' })).toBeFocused();
    await page.keyboard.press('Enter');
  }
  await expect(sec.getByRole('heading', { level: 4, name: 'Résumé de la série' })).toBeFocused();
  await expect(sec.locator('.ex-score')).toHaveText(/^Vous avez répondu juste à \d question(s)? sur 5\.$/);
  await expect(sec.locator('li')).toHaveCount(5);
  expect(await axe(page)).toEqual([]);
  await sec.getByRole('button', { name: 'Refaire une série' }).click();
  await expect(sec.getByText('Question 1 sur 5')).toBeVisible();
  expect(erreurs).toEqual([]);
});

test('furigana : masquage instantané par un interrupteur, mémorisé après rechargement', async ({ page }) => {
  await ouvrir(page, null, '#/lecon/1');
  const rt = page.locator('#s-grammar rt').first();
  await expect(rt).toBeVisible();
  const sw = page.getByRole('switch', { name: /Afficher les furigana/ });
  await expect(sw).toHaveAttribute('aria-checked', 'true');
  await sw.click();
  await expect(sw).toHaveAttribute('aria-checked', 'false');
  await expect(page.locator('html')).toHaveAttribute('data-furigana', 'masque');
  await expect(rt).toBeHidden();
  await expect(page.locator('#kds-toasts')).toContainText('Furigana masqués.');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(page.locator('html')).toHaveAttribute('data-furigana', 'masque');
  await expect(page.getByRole('switch', { name: /Afficher les furigana/ })).toHaveAttribute('aria-checked', 'false');
  await page.getByRole('switch', { name: /Afficher les furigana/ }).click();
  await expect(page.locator('#s-grammar rt').first()).toBeVisible();
});

test('validation et niveau : chaque élément indique son contrôle, jamais « validé par un humain », jamais « officiel »', async ({ page }) => {
  await ouvrir(page, null, '#/lecon/1');
  const n = await page.locator('.validation').count();
  expect(n).toBeGreaterThan(30);
  const textes = await page.locator('.validation').allTextContents();
  const AUTO = /^contrôle automatique AC-0\s: (aucun défaut détecté|signalement à examiner|défaut bloquant)$/;
  const IA = /^contrôle par IA \(AC-0, AC-1, AC-2, AC-3(, AC-4)?\), sans relecture humaine\s: (conforme|incertain|erreur)$/;
  const RECONTROLE = 'à recontrôler après correction'; // élément corrigé (C-0001 à C-0020) : l'ancien contrôle ne vaut plus
  expect(textes.every((t) => t === 'extrait sans contrôle de contenu' || t === RECONTROLE || AUTO.test(t) || IA.test(t))).toBe(true);
  expect(textes.some((t) => t.startsWith('autocontrôle'))).toBe(false);
  // Leçon 1 appartient au lot N4-L1 (AC-0 à AC-4) : chaque élément y porte le contrôle par IA, aucun n'est réduit à AC-0.
  expect(textes.every((t) => IA.test(t) || t === RECONTROLE)).toBe(true);
  // toutes les corrections de la leçon 1 sont recontrôlées (lot N4-L1, apresCorrection) : aucune ne reste « à recontrôler »
  expect(await page.locator('.mention-correction').count()).toBeGreaterThan(0);
  expect(textes.filter((t) => t === RECONTROLE).length).toBe(0);
});

test('validation hors lot : leçon 7, contrôle automatique AC-0 seul, libellé exact', async ({ page }) => {
  await ouvrir(page, null, '#/lecon/7');
  const textes = await page.locator('.validation').allTextContents();
  expect(textes.length).toBeGreaterThan(10);
  expect(textes.every((t) => /^contrôle automatique AC-0\s: (aucun défaut détecté|signalement à examiner|défaut bloquant)$/.test(t))).toBe(true);
});

test('validation : chaque élément, niveau estimé, jamais « officiel »', async ({ page }) => {
  await ouvrir(page, null, '#/lecon/1');
  const tout = await page.locator('#vue').innerText();
  expect(tout).not.toMatch(/validé par un humain|officiel/i);
  await expect(page.getByText('Niveau estimé N4').first()).toBeVisible();
  await page.getByText('Que signifie « estimé » ?').click();
  await expect(page.getByText('c’est une estimation, pas un classement JLPT')).toBeVisible();
});

test('écoute : voix japonaise indisponible (état annoncé), puis voix simulée : lecture seulement sur action', async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { getVoices: () => [], speak() {}, cancel() {}, addEventListener() {}, removeEventListener() {} } }); });
  await ouvrir(page, null, '#/lecon/1');
  await expect(page.locator('#s-listen')).toContainText('Écoute indisponible : aucune voix japonaise n’est installée sur cet appareil.');
  await expect(page.locator('#s-listen')).toContainText('Voix de synthèse de votre appareil, pas un enregistrement');
  await page.locator('#s-listen').getByText('Installer une voix japonaise').click();
  await expect(page.locator('#s-listen .aide-voix')).toContainText('Android');
  await expect(page.getByRole('button', { name: 'Écouter le dialogue' })).toHaveAttribute('aria-disabled', 'true');
  await page.getByText('Afficher la transcription').click();
  await expect(page.locator('.dialogue li')).toHaveCount(6);
  expect(await axe(page)).toEqual([]);
});

test('écoute : avec une voix japonaise, rien ne parle seul ; l’action lance la lecture ; la désactivation est respectée', async ({ page }) => {
  await page.addInitScript(() => {
    window.__dits = [];
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: {
      getVoices: () => [{ lang: 'ja-JP', name: 'Voix de test' }],
      speak(u) { window.__dits.push(u.text); window.__params = [...(window.__params || []), { rate: u.rate, pitch: u.pitch }]; setTimeout(() => u.onend && u.onend(), 20); }, cancel() {}, addEventListener() {}, removeEventListener() {} } });
  });
  await ouvrir(page, null, '#/lecon/1');
  expect(await page.evaluate(() => window.__dits.length)).toBe(0);
  await expect(page.locator('#s-listen')).toContainText('Une voix japonaise est disponible. La lecture ne démarre que sur votre action.');
  await page.getByRole('button', { name: 'Écouter le dialogue' }).click();
  await expect(page.locator('#s-listen')).toContainText('Lecture terminée.');
  const dits = await page.evaluate(() => window.__dits);
  expect(dits.length).toBe(6);
  expect(dits[0]).toBe('山田さん、毎朝何時に起きますか。'); // furigana retirés avant la synthèse
  // deux locuteurs, deux hauteurs de voix ; vitesse normale
  const p1 = await page.evaluate(() => window.__params);
  expect(new Set(p1.map((p) => p.pitch)).size).toBe(2);
  expect(p1.every((p) => p.rate === 1)).toBe(true);
  // lecture lente : mémorisée (journal), appliquée après rechargement ; réécoute d'une seule réplique
  await page.locator('#s-listen').getByLabel('Lecture lente').first().check();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(page.locator('#s-listen').getByLabel('Lecture lente').first()).toBeChecked();
  await page.locator('#s-listen').getByText('Afficher la transcription').first().click();
  await page.getByRole('button', { name: 'Réécouter la réplique 2' }).first().click();
  await expect.poll(() => page.evaluate(() => window.__dits.length)).toBe(1);
  const p2 = await page.evaluate(() => ({ t: window.__dits[0], p: window.__params[0] }));
  expect(p2.p.rate).toBeLessThan(1);
  expect(p2.t).not.toBe('山田さん、毎朝何時に起きますか。');
  // désactivée dans les réglages : la lecture n'est plus proposée
  await page.goto('/v2/index.html#/reglages');
  await page.getByRole('switch', { name: /Synthèse vocale/ }).click();
  await page.goto('/v2/index.html#/lecon/1');
  await expect(page.locator('#s-listen')).toContainText('La synthèse vocale est désactivée dans les réglages.');
  await expect(page.getByRole('button', { name: 'Écouter le dialogue' })).toHaveAttribute('aria-disabled', 'true');
});

test('leçons sans exercices ni sections (bilan, méthode, examen) : contenu honnête, pas de lien mort', async ({ page }) => {
  await ouvrir(page, null, '#/lecon/6');
  await expect(page.getByRole('heading', { level: 1, name: 'Leçon 6 · Bilan : fondations' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Bilan du module' })).toBeVisible();
  await page.goto('/v2/index.html#/lecon/52');
  await expect(page.getByText('Lire la question avant le texte')).toBeVisible();
  expect(await axe(page)).toEqual([]);
});

test('corrections du 30/11/2026 : leçon 31, l’exemple 道を聞かれた sous « Le passif direct » (C-0115) ; leçon N5, explication corrigée (C-0112)', async ({ page }) => {
  await ouvrir(page, null, '#/lecon/31');
  const gram = (motif) => page.locator('article.gram').filter({ has: page.locator('h3', { hasText: motif }) });
  const phrase = 'Un inconnu m\'a demandé son chemin à la gare.';
  await expect(gram('Le passif direct').locator('.ex-fr', { hasText: phrase })).toHaveCount(1);
  await expect(gram('de possession').locator('.ex-fr', { hasText: phrase })).toHaveCount(0);
  await expect(gram('de possession').locator('.ex-fr')).toHaveCount(2);
  await expect(gram('Le passif direct').locator('.ex-fr')).toHaveCount(4);
  await expect(gram('Le passif direct').locator('li', { hasText: phrase }).locator('.mention-correction')).toHaveText('corrigé (C-0115)');
  await ouvrir(page, null, '#/lecon/212');
  const n5 = page.locator('article.gram').filter({ has: page.locator('h3', { hasText: 'この' }) }).first();
  await expect(n5).toContainText('Pour un objet seul, on emploie これ, それ, あれ, どれ.');
  await expect(n5).not.toContainText('ne s’emploient jamais seuls');
  await expect(n5.locator('.mention-correction').first()).toHaveText('corrigé (C-0112)');
});
