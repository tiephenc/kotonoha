// Vocabulaire et kanji dans les révisions : série de rappel dans la leçon (éléments jamais travaillés d'abord), réussites
// entrées en consolidation puis servies par l'écran Révisions quelques jours plus tard ; kanji idem.
import { test, expect } from '@playwright/test';
import { ouvrir, surveillerConsole, axe } from '../lib/app-aide.mjs';

const section = (page, titre) => page.locator('.section').filter({ has: page.getByRole('heading', { level: 2, name: titre, exact: true }) });

/** Répond juste à une question de rappel d'après la liste affichée dans la section (mot, lecture, sens ; kanji, sens). */
async function repondreJuste(page, sec, n) {
  const fiches = await sec.evaluate((s) => [...s.querySelectorAll('.vocab li')].map((li) => ({ mot: li.querySelector('[lang="ja"]').textContent, lecture: li.querySelector('.lecture').textContent, sens: li.querySelector('.sens').textContent }))
    .concat([...s.querySelectorAll('.kanjis li')].map((li) => ({ mot: li.querySelector('.kanji-car').textContent, sens: li.querySelector('dd').textContent }))));
  const vues = [];
  for (let i = 1; i <= n; i++) {
    await expect(sec.getByText(`Question ${i} sur ${n}`)).toBeVisible();
    const q = await sec.locator('legend.question').textContent();
    vues.push(q);
    const mot = /«\s*([^»]+?)\s*»/.exec(q)[1];
    const f = fiches.find((x) => x.mot === mot);
    await sec.getByRole('radio', { name: q.startsWith('Comment se lit') ? f.lecture : f.sens, exact: true }).check();
    await sec.getByRole('button', { name: 'Vérifier' }).click();
    await expect(sec.getByText('Bonne réponse.')).toBeVisible();
    await sec.getByRole('button', { name: i < n ? 'Question suivante' : 'Voir le résumé' }).click();
  }
  await expect(sec.getByText(`Vous avez répondu juste à ${n} questions sur ${n}.`)).toBeVisible();
  return vues;
}

test('leçon 1 : séries de rappel du vocabulaire et des kanji, puis ces éléments reviennent en révision', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, null, '#/lecon/1');
  const voc = section(page, 'Vocabulaire');
  await expect(voc.getByText('Les questions encore jamais travaillées passent en premier')).toBeVisible();
  await voc.getByRole('button', { name: 'S’exercer sur le vocabulaire' }).click();
  const premiere = await repondreJuste(page, voc, 8);
  expect(await axe(page)).toEqual([]);
  // la série suivante commence par des éléments encore jamais travaillés : aucune question de la première ne revient d'emblée
  await voc.getByRole('button', { name: 'Refaire une série' }).click();
  await expect(voc.getByText('Question 1 sur 8')).toBeVisible();
  expect(premiere).not.toContain(await voc.locator('legend.question').textContent());
  const kan = section(page, 'Kanji');
  await kan.getByRole('button', { name: 'S’exercer sur les kanji' }).click();
  await repondreJuste(page, kan, 5);
  // quelques jours plus tard : l'écran Révisions sert ces mots et ces kanji
  await page.goto('about:blank'); // même adresse à l’ancre près : sans cela l’application ne redémarre pas avec l’horloge avancée
  await ouvrir(page, { avance: 12 }, '#/revision');
  await expect(page.locator('#vue')).toContainText(/révision/i);
  await page.getByRole('button', { name: /Commencer/ }).first().click();
  const questions = [];
  for (let i = 0; i < 6; i++) {
    const q = page.locator('legend.question').first();
    await expect(q).toBeVisible();
    questions.push(await q.textContent());
    const r = page.getByRole('radio'); await r.first().check();
    await page.getByRole('button', { name: 'Vérifier' }).click();
    const suite = page.getByRole('button', { name: /Question suivante|Voir le résumé/ });
    if ((await suite.textContent()).includes('résumé')) break;
    await suite.click();
  }
  expect(questions.some((q) => /Que signifie|Comment se lit|sens du kanji/.test(q)), questions.join(' | ')).toBe(true);
  expect(erreurs).toEqual([]);
});
