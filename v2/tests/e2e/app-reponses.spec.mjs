// PH-4, écrans : enregistrement des réponses aux exercices (réponse -> opération `answer` -> rechargement -> état conservé),
// tampon d'échec (ET-08). Le jeu de démonstration n'existe que dans les tests.
import { test, expect } from '@playwright/test';
import { ouvrir, surveillerConsole } from '../lib/app-aide.mjs';

const reponses = (page) => page.evaluate(async () => {
  const { journal } = await window.kxApp;
  return { ops: journal.ops.filter((o) => o.type === 'answer').map((o) => ({ s: o.subject, ok: o.payload.ok, fmt: o.payload.fmt, prv: o.payload.prv, ctx: o.payload.ctx })), learn: journal.view.learn };
});

async function repondre(sec, page, n) {
  for (let i = 1; i <= n; i++) {
    await expect(sec.getByText(`Question ${i} sur 5`)).toBeVisible();
    await sec.getByRole('radio').first().check();
    await sec.getByRole('button', { name: 'Vérifier' }).click();
    await expect(sec.getByRole('button', { name: 'Question suivante' })).toBeFocused();
    await page.keyboard.press('Enter');
  }
}

test('réponses : chaque réponse est une opération du journal, conservée au rechargement', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, { demo: true }, '#/lecon/1');
  const sec = page.locator('#s-quiz');
  await sec.getByRole('button', { name: 'Commencer la série' }).click();
  expect((await reponses(page)).ops).toEqual([]);
  await repondre(sec, page, 2);
  const avant = await reponses(page);
  expect(avant.ops).toHaveLength(2);
  for (const o of avant.ops) { expect(o.s).toMatch(/^kc:demo:1:\d$/); expect(o).toMatchObject({ fmt: 'qcm', prv: 2, ctx: 'pratique' }); expect(typeof o.ok).toBe('boolean'); }
  expect(Object.keys(avant.learn)).toHaveLength(2);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  const apres = await reponses(page);
  expect(apres.ops).toEqual(avant.ops);
  expect(apres.learn).toEqual(avant.learn);
  expect(erreurs).toEqual([]);
});

test('réponses : échec d’écriture, le retour visuel est retenu, le tampon garde la réponse, rien ne continue avant réessai (ET-08)', async ({ page }) => {
  await ouvrir(page, { demo: true }, '#/lecon/1');
  const sec = page.locator('#s-quiz');
  await sec.getByRole('button', { name: 'Commencer la série' }).click();
  await page.evaluate(async () => {
    const { journal } = await window.kxApp;
    window.__ecrire = journal.store.appendOps;
    journal.store.appendOps = async () => { throw Object.assign(new Error('quota dépassé'), { code: 'quota' }); };
  });
  await sec.getByRole('radio').first().check();
  await sec.getByRole('button', { name: 'Vérifier' }).click();
  await expect(page.locator('#banniere-journal')).toContainText('L’enregistrement sur cet appareil a échoué');
  await expect(sec).toContainText('Votre réponse n’est pas encore enregistrée sur cet appareil.');
  await expect(sec.getByText(/Bonne réponse|pas la bonne réponse/)).toHaveCount(0);
  await expect(sec.getByRole('button', { name: 'Question suivante' })).toBeHidden();
  expect((await reponses(page)).ops).toHaveLength(0);
  const tampon = await page.evaluate(async () => (await window.kxApp).journal.status.buffer);
  expect(tampon).toBe(1);
  // réessai tant que la panne dure : toujours bloqué
  await sec.getByRole('button', { name: 'Réessayer l’enregistrement' }).click();
  await expect(sec.getByText(/Bonne réponse|pas la bonne réponse/)).toHaveCount(0);
  // fin de la panne : la réponse est écrite, puis le retour visuel apparaît
  await page.evaluate(async () => { const { journal } = await window.kxApp; journal.store.appendOps = window.__ecrire; });
  await sec.getByRole('button', { name: 'Réessayer l’enregistrement' }).click();
  await expect(sec.locator('[role="status"]').filter({ hasText: /Bonne réponse|pas la bonne réponse/ }).first()).toBeVisible();
  await expect(sec.getByRole('button', { name: 'Question suivante' })).toBeVisible();
  await expect(page.locator('#banniere-journal')).toHaveCount(0);
  expect((await reponses(page)).ops).toHaveLength(1);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  expect((await reponses(page)).ops).toHaveLength(1);
});
