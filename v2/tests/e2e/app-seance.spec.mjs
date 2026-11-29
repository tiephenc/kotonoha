// Séance quotidienne réglable : durée visée et charge dans Réglages, séance du jour à l'accueil (durée totale, raison des
// blocs), jour de repos (rien n'est proposé, révision possible quand même), réglages gardés après rechargement.
import { test, expect } from '@playwright/test';
import { ouvrir, surveillerConsole, axe } from '../lib/app-aide.mjs';

test('durée visée, charge et jour de repos : réglés, mémorisés et appliqués à l’accueil et aux révisions', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, null, '#/');
  await expect(page.locator('#acc-jour-duree')).toContainText('sur les 15 visées');
  await expect(page.locator('#acc-jour-lecon .raison')).toContainText('Avancer dans le parcours');
  await page.evaluate(() => { location.hash = '#/reglages'; });
  const sec = page.getByRole('region', { name: 'Séance quotidienne' });
  await sec.getByLabel('Durée visée par jour').selectOption('30');
  await expect(page.getByText('Séance visée : 30 minutes.')).toBeVisible();
  await sec.getByRole('radio', { name: /^Soutenue/ }).check();
  expect(await axe(page)).toEqual([]);
  await page.evaluate(() => { location.hash = '#/'; });
  await expect(page.locator('#acc-jour-duree')).toContainText('sur les 30 visées');
  // aujourd'hui devient un jour de repos
  const aujourdhui = await page.evaluate(() => ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'][new Date().getDay()]);
  await page.evaluate(() => { location.hash = '#/reglages'; });
  await page.getByRole('checkbox', { name: aujourdhui[0].toUpperCase() + aujourdhui.slice(1), exact: true }).check();
  await expect(page.getByText(`Jours de repos : ${aujourdhui}.`)).toBeVisible();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(page.getByLabel('Durée visée par jour')).toHaveValue('30');
  await expect(page.getByRole('radio', { name: /^Soutenue/ })).toBeChecked();
  await expect(page.getByRole('checkbox', { name: aujourdhui[0].toUpperCase() + aujourdhui.slice(1), exact: true })).toBeChecked();
  await page.evaluate(() => { location.hash = '#/'; });
  const repos = page.locator('#acc-jour-repos');
  await expect(repos).toContainText('Jour de repos');
  await expect(repos).toContainText('Rien n’est prévu aujourd’hui');
  await expect(page.locator('#acc-jour-lecon')).toHaveCount(0);
  await expect(repos.getByRole('link', { name: 'réviser' })).toBeVisible();
  expect(await axe(page)).toEqual([]);
  // au moins un jour d'étude reste : cocher les sept jours est refusé
  await page.evaluate(() => { location.hash = '#/reglages'; });
  const cases = page.getByRole('group', { name: 'Jours de repos' }).getByRole('checkbox');
  for (let k = 0; k < 7; k++) if (!(await cases.nth(k).isChecked())) { await cases.nth(k).click(); await page.waitForTimeout(150); }
  await expect(page.getByText('Au moins un jour d’étude doit rester dans la semaine.')).toBeVisible();
  await expect(page.locator('#reg-repos input:checked')).toHaveCount(6);
  expect(erreurs).toEqual([]);
});
