// Lot C « Pratiquer » : examen (formats, mode strict, repère informatif), entraînement par compétence (test chronométré, séance
// ciblée, analyse), défi sur la compétence fragile, fiches difficiles, signalement d'une question, choix de la voix.
import { test, expect } from '@playwright/test';
import { ouvrir, axe, surveillerConsole, sansDefilementHorizontal } from '../lib/app-aide.mjs';

const premiereOption = async (zone) => { await zone.locator('input[type="radio"]').first().check(); };

test('examen : format complet et mode strict mémorisés, minuteur, fin de temps sans compter les questions non abordées, axe', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await page.clock.install();
  await ouvrir(page, {}, '#/examen/N5');
  await expect(page.getByRole('group', { name: 'Options' })).toBeVisible();
  expect(await axe(page)).toEqual([]);
  await page.getByLabel(/Format complet/).check();
  await expect(page.getByLabel(/Format complet/)).toBeChecked();
  await page.getByLabel(/Mode strict/).check();
  await expect(page.getByLabel(/Mode strict/)).toBeChecked();
  await expect(page.getByText(/Mode strict\s:\schaque partie a un temps imparti/)).toBeVisible();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(page.getByLabel(/Format complet/)).toBeChecked();
  await expect(page.getByLabel(/Mode strict/)).toBeChecked();
  await page.getByRole('button', { name: 'Commencer l’examen' }).click();
  await page.getByRole('button', { name: 'Commencer la partie' }).click();
  await expect(page.getByRole('timer')).toContainText('Temps restant');
  const zone = page.locator('.examen');
  await premiereOption(zone);
  await zone.getByRole('button', { name: /^Valider/ }).click();
  await expect(zone.locator('.ex-position')).toContainText('question 2');
  await page.clock.fastForward(31 * 60_000);
  await expect(page.getByText(/Temps écoulé pour «\sVocabulaire, kanji et grammaire\s»\s:\s\d+ questions? non abordées?, non comptées?\./)).toBeVisible();
  await page.getByRole('button', { name: 'Arrêter l’examen' }).click();
  await expect(page.getByRole('heading', { name: 'Résultat' })).toBeVisible();
  await expect(page.locator('.ex-score')).toContainText(/sur 1 \(/);
  await expect(page.locator('#exam-repere')).toContainText('aucune équivalence de score JLPT');
  await expect(page.getByText(/Format complet, mode strict\. Résultat indicatif, pas une note JLPT\./)).toBeVisible();
  await expect(page.locator('body')).not.toContainText(/\/\s?180/);
  expect(await axe(page)).toEqual([]);
  expect(erreurs).toEqual([]);
});

test('test chronométré par compétence : minuteur, arrêt au bout du temps, non abordées non comptées ; signalement local exportable', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await page.clock.install();
  await ouvrir(page, {}, '#/examens');
  await expect(page.getByRole('heading', { name: 'S’entraîner par compétence' })).toBeVisible();
  await expect(page.getByText(/Pas encore assez de réponses pour une analyse \(0 sur au moins 20\)/)).toBeVisible();
  await page.getByLabel('Compétence', { exact: true }).selectOption('kanji');
  await page.getByLabel('Niveau', { exact: true }).selectOption('N5');
  await page.getByRole('button', { name: 'Test chronométré' }).click();
  const zone = page.locator('.exe-zone');
  await expect(zone.getByRole('timer')).toContainText('Temps restant');
  await premiereOption(zone);
  await zone.getByRole('button', { name: 'Vérifier' }).click();
  await zone.getByText('Signaler cette question').click();
  await zone.getByLabel('Problème constaté').selectOption('texte');
  await zone.getByRole('button', { name: 'Enregistrer le signalement' }).click();
  await expect(zone.getByText(/Signalement enregistré sur cet appareil/)).toBeVisible();
  await page.clock.fastForward(10 * 25_000 + 2_000);
  await expect(zone.getByRole('heading', { name: 'Temps écoulé' })).toBeVisible();
  await expect(zone.locator('.ex-score')).toContainText(/sur 1 \(/);
  await expect(zone.getByText(/9 questions non abordées\s:\selles ne sont pas comptées/)).toBeVisible();
  expect(await axe(page)).toEqual([]);
  await page.setViewportSize({ width: 320, height: 700 });
  expect(await sansDefilementHorizontal(page)).toBe(true);
  // séance ciblée : une seule réponse au journal ; si elle était fausse, la séance part du carnet d'erreurs, sinon rien n'est inventé
  await page.getByRole('button', { name: 'Séance ciblée', exact: true }).click();
  await expect(page.locator('#exe-serie-t', { hasText: 'Séance ciblée' }).or(page.locator('#exe-etat', { hasText: 'Pas encore de point fragile' }))).toBeVisible();

  await page.goto('/v2/index.html#/erreurs');
  await expect(page.getByRole('heading', { name: 'Mes signalements' })).toBeVisible();
  await expect(page.locator('#sig-total')).toContainText('1 signalement');
  await expect(page.locator('.liste-signalements li')).toContainText('Faute dans la question ou les choix');
  const dl = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exporter les signalements' }).click();
  expect((await dl).suggestedFilename()).toBe('kotonoha2-signalements.json');
  expect(await axe(page)).toEqual([]);
  await page.getByRole('button', { name: 'Tout effacer…' }).click();
  await page.getByRole('button', { name: 'Effacer les signalements' }).click();
  await expect(page.getByText(/Aucune question signalée/)).toBeVisible();
  expect(erreurs).toEqual([]);
});

test('défi : pas de compétence « fragile » sans assez de données ; fiches difficiles : page dédiée accessible', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/defi');
  await expect(page.getByRole('heading', { name: 'Défi sur la compétence la plus fragile' })).toBeVisible();
  await expect(page.locator('#df-fragile-etat')).toContainText('Pas encore assez de données');
  expect(await axe(page)).toEqual([]);
  await page.goto('/v2/index.html#/fiches/difficiles');
  await expect(page.getByRole('heading', { name: 'Fiches difficiles', level: 2 })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Fiches difficiles' })).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('#fi-dif-vide, #fi-dif-total').first()).toBeVisible();
  expect(await axe(page)).toEqual([]);
  await page.setViewportSize({ width: 320, height: 700 });
  expect(await sansDefilementHorizontal(page)).toBe(true);
  expect(erreurs).toEqual([]);
});

test('écoute : choix de la voix japonaise quand plusieurs sont installées, mémorisé sur l’appareil', async ({ page }) => {
  await page.addInitScript(() => {
    const voices = [{ name: 'Voix A', lang: 'ja-JP' }, { name: 'Voix B', lang: 'ja-JP' }, { name: 'English', lang: 'en-US' }];
    Object.defineProperty(window, 'speechSynthesis', { value: { getVoices: () => voices, speaking: false, cancel() {}, speak(u) { setTimeout(() => u.onend && u.onend({}), 10); }, addEventListener() {}, removeEventListener() {} }, configurable: true });
  });
  await ouvrir(page, {}, '#/ecoute');
  const choix = page.getByLabel('Voix de synthèse');
  await expect(choix).toBeVisible();
  await expect(choix.locator('option')).toHaveCount(2);
  await choix.selectOption('Voix B');
  expect(await page.evaluate(() => localStorage.getItem('kotonoha2.voix'))).toBe('Voix B');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(page.getByLabel('Voix de synthèse')).toHaveValue('Voix B');
  expect(await axe(page)).toEqual([]);
});
