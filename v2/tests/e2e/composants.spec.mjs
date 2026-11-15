// C-BTN et C-FLD (06 §4.1, §4.3, §5.1, §5.2) : accessibilité (axe), tailles, focus adapté à la surface,
// désactivé, chargement sans double déclenchement, saisie japonaise (IME), erreur liée, 320 px, mouvement réduit.
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { pathToFileURL, fileURLToPath } from 'node:url';
const URL_DEMO = pathToFileURL(fileURLToPath(new URL('../../demo/composants.html', import.meta.url))).href;
const lum = (rgb) => rgb.map((c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const rgb = (s) => s.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number);
const open = async (page, theme) => { await page.goto(URL_DEMO); if (theme) await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme); };

for (const theme of [null, 'nuit']) {
  const nom = theme || 'jour';
  test(`axe-core : aucune violation (${nom})`, async ({ page }) => {
    await open(page, theme);
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(r.violations.map((v) => v.id + ' : ' + v.nodes.map((n) => n.target).join(', '))).toEqual([]);
  });
  test(`focus : anneau 2 px décalé de 2 px, couleur adaptée à la surface, au moins 3:1 (${nom})`, async ({ page }) => {
    await open(page, theme);
    for (const [id, cont] of [['#b-principal', 'body'], ['#b-outil', 'body'], ['#b-teinte', '.surface-teinte'], ['#reponse', 'body']]) {
      await page.evaluate(() => document.activeElement && document.activeElement.blur());
      for (let k = 0; k < 20 && !(await page.$eval(id, (el) => el === document.activeElement)); k++) await page.keyboard.press('Tab');
      const s = await page.$eval(id, (el, c) => { const cs = getComputedStyle(el); const bg = getComputedStyle(c === 'body' ? document.body : el.closest(c)).backgroundColor; return { fv: el.matches(':focus-visible'), w: cs.outlineWidth, o: cs.outlineOffset, st: cs.outlineStyle, col: cs.outlineColor, bg }; }, cont);
      expect(s.fv, id).toBe(true); expect(s.w).toBe('2px'); expect(s.o).toBe('2px'); expect(s.st).toBe('solid');
      expect(ratio(rgb(s.col), rgb(s.bg)), id + ' ' + s.col + ' sur ' + s.bg).toBeGreaterThanOrEqual(3);
    }
  });
}
test('tailles : 44 px au toucher ou sous 640 px, 40 px sinon ; cible d’au moins 24 px', async ({ page, isMobile }) => {
  await open(page);
  for (const id of ['#b-principal', '#b-secondaire', '#b-discret', '#b-desactive']) {
    const b = await page.locator(id).boundingBox();
    expect(b.height, id).toBeGreaterThanOrEqual((isMobile ? 44 : 40) - 0.05); // 0,05 : arrondi sous-pixel de Firefox
    expect(b.width, id).toBeGreaterThanOrEqual(24);
  }
});
test('outil rond : zone interactive de 44 × 44 px partout, cercle visible de 38 px, nom accessible, cible réelle', async ({ page }) => {
  await open(page);
  const o = await page.locator('#b-outil').boundingBox();
  expect([Math.round(o.width), Math.round(o.height)]).toEqual([44, 44]);
  const v = await page.$eval('#b-outil', (el) => { const s = getComputedStyle(el, '::after'); return [s.width, s.height, s.borderTopStyle, s.pointerEvents, getComputedStyle(el).backgroundColor, getComputedStyle(el).borderTopWidth]; });
  expect(v.slice(0, 4)).toEqual(['38px', '38px', 'solid', 'none']);
  expect(v[4]).toMatch(/^(rgba\(0, 0, 0, 0\)|transparent)$/); expect(v[5]).toBe('0px'); // zone transparente : seul le cercle se voit
  await expect(page.getByRole('button', { name: 'Écouter la phrase' })).toBeVisible();
  // un clic dans la couronne (entre le cercle de 38 px et le bord de la zone) atteint bien le bouton
  const hit = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.id, { x: o.x + 1.5, y: o.y + o.height / 2 });
  expect(hit).toBe('b-outil');
});
test('désactivé : opacité, curseur, aria-disabled et raison en texte ; aucune action', async ({ page }) => {
  await open(page);
  const s = await page.$eval('#b-desactive', (el) => ({ op: getComputedStyle(el).opacity, cur: getComputedStyle(el).cursor }));
  expect(s).toEqual({ op: '0.55', cur: 'not-allowed' });
  await expect(page.getByRole('button', { name: 'Envoyer' })).toHaveAccessibleDescription('Répondez d’abord à la question.');
  await page.click('#b-desactive', { force: true }); await page.waitForTimeout(400); // force : Playwright refuse sinon un élément aria-disabled
  await expect(page.locator('#compteur')).toHaveText('0');
});
test('chargement : libellé conservé, aria-busy, aucun double déclenchement (clics et Entrée)', async ({ page }) => {
  await open(page);
  await page.click('#b-principal'); await page.click('#b-principal', { force: true });
  await expect(page.locator('#b-principal')).toHaveAttribute('aria-busy', 'true');
  await expect(page.locator('#b-principal')).toHaveText('Commencer la séance');
  await page.focus('#b-principal'); await page.keyboard.press('Enter');
  await expect(page.locator('#compteur')).toHaveText('1');
  await expect(page.locator('#b-principal')).not.toHaveAttribute('aria-busy', 'true');
  await page.keyboard.press('Space'); await expect(page.locator('#compteur')).toHaveText('2');
});
test('saisie japonaise : Entrée pendant une composition IME ne soumet pas ; après compositionend, oui', async ({ page }) => {
  await open(page);
  await expect(page.locator('#reponse')).toHaveAttribute('lang', 'ja');
  await expect(page.locator('#reponse')).toHaveAttribute('autocomplete', 'off');
  await page.fill('#reponse', 'じゅんび');
  await page.$eval('#reponse', (el) => {
    el.dispatchEvent(new CompositionEvent('compositionstart'));
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true, cancelable: true }));
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 229, bubbles: true, cancelable: true }));
  });
  await expect(page.locator('#soumis')).toHaveText('—');
  await page.$eval('#reponse', (el) => el.dispatchEvent(new CompositionEvent('compositionend')));
  await page.press('#reponse', 'Enter');
  await expect(page.locator('#soumis')).toHaveText('じゅんび');
});
test('erreur : bordure, icône et message qui dit comment corriger, liés par aria-describedby ; effacée ensuite', async ({ page }) => {
  await open(page);
  await page.fill('#reponse', 'junbi'); await page.press('#reponse', 'Enter');
  const f = page.locator('#reponse');
  await expect(f).toHaveAttribute('aria-invalid', 'true');
  await expect(f).toHaveAccessibleDescription('Écrivez la lecture de 準備. Écrivez la lecture en kana, par exemple じゅんび.'); // l'icône ✗ n'y figure pas
  const c = await page.evaluate(() => [getComputedStyle(document.getElementById('reponse')).borderTopColor, document.querySelector('#reponse-erreur .fld-erreur-icone[aria-hidden="true"]').textContent]);
  expect(rgb(c[0])).toEqual([0x92, 0x27, 0x1f]); expect(c[1]).toBe('✗');
  await page.fill('#reponse', 'じゅんび'); await page.press('#reponse', 'Enter');
  await expect(f).not.toHaveAttribute('aria-invalid', 'true'); await expect(page.locator('#reponse-erreur')).toBeHidden();
  await expect(f).toHaveAccessibleDescription('Écrivez la lecture de 準備.');
});
test('320 px : aucun défilement horizontal ; barre d’actions en pleine largeur', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 }); await open(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= 320)).toBe(true);
  const b = await page.locator('#b-principal').boundingBox(); expect(b.width).toBeGreaterThan(250);
});
test('mouvement réduit : transitions et indicateur de chargement sans animation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await open(page);
  await page.click('#b-principal');
  const s = await page.$eval('#b-principal', (el) => [getComputedStyle(el).transitionDuration, getComputedStyle(el, '::before').animationName]);
  expect(s[0].split(',').every((d) => parseFloat(d) === 0)).toBe(true); expect(s[1]).toBe('none');
});
