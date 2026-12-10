// Lot 2 : C-LNK, C-CHK, C-NOTE, C-SYNC, C-PROG (06 §4.2, §4.4, §4.14 à §4.16, §5.1, §5.2, §8.2, §9).
// axe-core WCAG 2.2 A/AA jour et nuit, clavier, focus adapté à la surface réelle, cibles, noms et descriptions,
// 320 px, mouvement réduit ; C-SYNC : huit états à formes distinctes, annonces différées de 2 s.
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { pathToFileURL, fileURLToPath } from 'node:url';
const URL_DEMO = pathToFileURL(fileURLToPath(new URL('../../demo/composants-2.html', import.meta.url))).href;
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22a', 'wcag22aa'];
const lum = (rgb) => rgb.map((c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const rgb = (s) => s.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number);
const open = async (page, theme) => { await page.goto(URL_DEMO); if (theme) await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme); };
const ETATS = [['ET-20', 'Sur cet appareil'], ['ET-21', 'Mise à jour…'], ['ET-22', 'Synchronisé 9:12'], ['ET-23', 'Hors ligne'], ['ET-24', '3 en attente'], ['ET-25', 'Reconnexion requise'], ['ET-26', 'Mise à jour requise'], ['ET-27', 'Erreur d’envoi']];
const echap = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const nomSync = (lib) => new RegExp(`^Synchronisation\\s:\\s${echap(lib)}$`);
const etat = (page, code) => page.selectOption('#sync-simule', code);

// Parcours au clavier depuis le haut de la page : une ancre temporaire (tabindex=-1) fixe le point de départ de la
// tabulation (Firefox repart sinon de l'élément quitté et ne revient pas en haut). WebKit : Option+Tab, comme Safari,
// dont la touche Tab seule saute les liens par défaut.
async function tabJusqua(page, sel, max = 60) {
  const tab = page.context().browser().browserType().name() === 'webkit' ? 'Alt+Tab' : 'Tab';
  if (!(await page.$eval(sel, (el) => el === document.activeElement).catch(() => false))) {
    await page.evaluate(() => { const a = document.createElement('span'); a.id = 'ancre-tab'; a.tabIndex = -1; document.body.prepend(a); a.focus(); });
    await page.keyboard.press(tab); await page.evaluate(() => document.getElementById('ancre-tab').remove());
  }
  // WebKit sous Playwright saute toujours les liens (préférence Safari « tabuler vers les liens » inaccessible) : focus
  // par script juste après une frappe clavier, ce qui suffit à :focus-visible. Limite documentée dans le LISEZMOI.
  if (tab === 'Alt+Tab' && (await page.$eval(sel, (el) => el.tagName === 'A'))) { await page.keyboard.press('Shift'); await page.$eval(sel, (el) => el.focus()); return; }
  for (let k = 0; k < max; k++) { if (await page.$eval(sel, (el) => el === document.activeElement).catch(() => false)) return; await page.keyboard.press(tab); }
  throw new Error('focus jamais atteint au clavier : ' + sel);
}
// Anneau porté par l'élément (« soi ») ou par la boîte visible qui suit l'élément natif transparent (« boite »),
// comparé au premier fond opaque sous l'anneau.
const anneau = (page, sel, mode) => page.$eval(sel, (el, m) => {
  const c = m === 'boite' ? el.nextElementSibling : el, cs = getComputedStyle(c);
  let bg = 'rgb(255, 255, 255)';
  for (let n = c.parentElement; n; n = n.parentElement) { const v = getComputedStyle(n).backgroundColor, a = v.match(/[\d.]+/g); if (a && (a.length < 4 || Number(a[3]) > 0)) { bg = v; break; } }
  return { fv: el.matches(':focus-visible'), w: cs.outlineWidth, o: cs.outlineOffset, st: cs.outlineStyle, col: cs.outlineColor, bg };
}, mode);
const verifierAnneau = async (page, sel, mode = 'soi') => {
  const s = await anneau(page, sel, mode);
  expect(s.fv, sel + ' :focus-visible').toBe(true);
  expect([s.w, s.o, s.st], sel).toEqual(['2px', '2px', 'solid']);
  expect(ratio(rgb(s.col), rgb(s.bg)), `${sel} : ${s.col} sur ${s.bg}`).toBeGreaterThanOrEqual(3);
  return s;
};
const toutOuvrir = async (page) => {
  await page.click('#n-toast'); await page.click('#n-toast-action');
  await page.check('#ex-l-2'); await page.click('#ex-verifier');
  await etat(page, 'ET-27'); await page.click('#sync');
  await expect(page.locator('#sync-panneau')).toBeVisible();
};

for (const theme of [null, 'nuit']) {
  const nom = theme || 'jour';
  test(`axe-core WCAG 2.2 A/AA : aucune violation, au chargement et tout ouvert (${nom})`, async ({ page }) => {
    await open(page, theme);
    const v = async () => (await new AxeBuilder({ page }).withTags(TAGS).analyze()).violations.map((x) => x.id + ' : ' + x.nodes.map((n) => n.target).join(', '));
    expect(await v()).toEqual([]);
    await toutOuvrir(page);
    expect(await v()).toEqual([]);
  });
  test(`focus : anneau 2 px décalé de 2 px, adapté à la surface réelle, au moins 3:1 (${nom})`, async ({ page }) => {
    await page.clock.install(); await open(page, theme);
    await page.click('#n-toast-action'); await etat(page, 'ET-27');
    await page.evaluate(() => document.activeElement && document.activeElement.blur());
    for (const [sel, mode] of [['#sync', 'soi'], ['#bannieres .note-fermer', 'soi'], ['#l-interne', 'soi'], ['#l-source', 'soi'], ['#c-furi', 'boite'], ['#r-regulier', 'boite'], ['#sw-sons', 'soi'], ['.note-toast .btn', 'soi']]) {
      await tabJusqua(page, sel);
      const s = await verifierAnneau(page, sel, mode);
      if (sel === '#sync') { // bande d'en-tête teinte : l'anneau prend la couleur de réserve, pas l'encre
        const attendu = await page.$eval('.entete', (h) => { const p = document.createElement('i'); p.style.color = 'var(--color-focus-on-dye)'; h.append(p); const c = getComputedStyle(p).color; p.remove(); return c; });
        expect(rgb(s.col)).toEqual(rgb(attendu));
      }
    }
    // panneau de détail (surface claire posée sur la teinture) : l'anneau redevient celui des surfaces claires
    await page.focus('#sync'); await page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
    await verifierAnneau(page, '#sync-panneau .btn');
  });
}

test('clavier : Espace sur la case, flèches entre boutons radio, Espace et Entrée sur l’interrupteur, Entrée sur le lien', async ({ page }) => {
  await open(page);
  await tabJusqua(page, '#c-furi');
  await page.keyboard.press('Space'); await expect(page.locator('#c-furi')).not.toBeChecked();
  await page.keyboard.press('Space'); await expect(page.locator('#c-furi')).toBeChecked();
  await tabJusqua(page, '#r-regulier');
  await page.keyboard.press('ArrowDown'); await expect(page.locator('#r-soutenu')).toBeChecked(); await expect(page.locator('#r-soutenu')).toBeFocused();
  await page.keyboard.press('ArrowUp'); await page.keyboard.press('ArrowUp'); await expect(page.locator('#r-leger')).toBeChecked();
  await page.keyboard.press('ArrowRight'); await expect(page.locator('#r-regulier')).toBeChecked();
  await tabJusqua(page, '#sw-sons');
  const sw = page.getByRole('switch', { name: 'Sons d’ambiance' });
  await page.keyboard.press('Space'); await expect(sw).toBeChecked(); await expect(page.locator('#sw-sons-sortie')).toHaveText('activés');
  await page.keyboard.press('Enter'); await expect(sw).not.toBeChecked(); await expect(page.locator('#sw-sons-sortie')).toHaveText('désactivés');
  await page.evaluate(() => document.activeElement.blur());
  await tabJusqua(page, '#l-interne'); await page.keyboard.press('Enter'); await expect(page).toHaveURL(/#sources$/);
});

test('clavier : l’indicateur de synchronisation ouvre son panneau (Entrée, Espace) et Échap le ferme en rendant le focus', async ({ page }) => {
  await open(page);
  await tabJusqua(page, '#sync');
  const b = page.locator('#sync');
  await expect(b).toHaveAttribute('aria-expanded', 'false'); await expect(b).toHaveAttribute('aria-controls', 'sync-panneau');
  await page.keyboard.press('Enter'); await expect(b).toHaveAttribute('aria-expanded', 'true'); await expect(page.locator('#sync-panneau')).toBeVisible();
  await page.keyboard.press('Escape'); await expect(page.locator('#sync-panneau')).toBeHidden(); await expect(b).toBeFocused(); await expect(b).toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press('Space'); await expect(page.locator('#sync-panneau')).toBeVisible();
});

test('cibles : au moins 24 × 24 px, 44 au toucher ; outil de fermeture à 44', async ({ page, isMobile }) => {
  await page.clock.install(); await open(page);
  await page.click('#n-toast-action'); await etat(page, 'ET-27');
  const min = (isMobile ? 44 : 24) - 0.05; // 0,05 : arrondi sous-pixel de Firefox
  for (const sel of ['#l-source', '#sw-sons', '#sync', '.chk >> nth=0', '.chk >> nth=2', '.note-toast .btn']) {
    const r = await page.locator(sel).boundingBox();
    expect(r.height, sel).toBeGreaterThanOrEqual(min); expect(r.width, sel).toBeGreaterThanOrEqual(min);
  }
  for (const r of await page.locator('.chk-input').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON()))) { expect(r.width).toBeGreaterThanOrEqual(23.95); expect(r.height).toBeGreaterThanOrEqual(23.95); }
  const f = await page.locator('#bannieres .note-fermer').boundingBox();
  expect([Math.round(f.width), Math.round(f.height)]).toEqual([44, 44]);
});

test('C-LNK : soulignement 1 px décalé de 0,18 em jamais retiré ; lien externe nommé avec « (nouvel onglet) » ; lien de source', async ({ page }) => {
  await open(page);
  for (const sel of ['#l-jmdict', '#l-interne', '#l-source']) {
    const s = await page.$eval(sel, (el) => { const c = getComputedStyle(el); return [c.textDecorationLine, c.textDecorationThickness, c.textUnderlineOffset, parseFloat(c.fontSize)]; });
    expect(s[0], sel).toContain('underline'); expect(s[1], sel).toBe('1px');
    const off = s[2].endsWith('em') ? parseFloat(s[2]) : parseFloat(s[2]) / s[3];
    expect(off, sel).toBeCloseTo(0.18, 2);
  }
  await page.hover('#l-interne');
  expect(await page.$eval('#l-interne', (el) => [getComputedStyle(el).textDecorationLine, getComputedStyle(el).textDecorationThickness])).toEqual(['underline', '2px']);
  const ext = page.locator('#l-jmdict');
  await expect(ext).toHaveAccessibleName('JMdict (nouvel onglet)');
  await expect(ext).toHaveAttribute('target', '_blank');
  expect((await ext.getAttribute('rel')).split(' ').sort()).toEqual(['noopener', 'noreferrer']);
  await expect(ext.locator('svg[aria-hidden="true"]')).toHaveCount(1);
  await expect(page.locator('#l-source')).toHaveAccessibleName('source du motif kikyō');
  await expect(page.locator('#l-interne')).toHaveAccessibleName('les mentions de sources');
});

test('C-CHK : noms, descriptions et états exposés ; bordure de champ ; état montré par la forme', async ({ page }) => {
  await open(page);
  const furi = page.getByRole('checkbox', { name: 'Afficher les furigana' });
  await expect(furi).toBeChecked(); await expect(furi).toHaveAccessibleDescription('Lectures en petits kana au-dessus des kanji.');
  const sons = page.getByRole('checkbox', { name: 'Télécharger les sons' });
  await expect(sons).toBeDisabled(); await expect(sons).toHaveAccessibleDescription('Indisponible hors ligne.');
  const groupe = page.getByRole('group', { name: 'Rythme des révisions' });
  await expect(groupe.getByRole('radio')).toHaveCount(3);
  await expect(groupe.getByRole('radio', { name: 'Régulier, 20 minutes' })).toBeChecked();
  const bord = await page.evaluate(() => { const p = document.createElement('i'); p.style.color = 'var(--color-field-border)'; document.body.append(p); const c = getComputedStyle(p).color; p.remove(); return c; });
  const boite = (id) => page.$eval(`#${id} + .chk-boite`, (b) => [getComputedStyle(b).borderTopColor, getComputedStyle(b, '::after').opacity, getComputedStyle(b).borderTopWidth]);
  expect(rgb((await boite('r-leger'))[0])).toEqual(rgb(bord));
  const largeur = await page.evaluate(() => { const p = document.createElement('i'); p.style.cssText = 'display:block;border-top:var(--border-field) solid'; document.body.append(p); const w = getComputedStyle(p).borderTopWidth; p.remove(); return w; });
  expect((await boite('r-leger'))[2]).toBe(largeur); // --border-field (1,5 px, arrondi par Chromium selon la densité)
  expect((await boite('r-leger'))[1]).toBe('0'); expect((await boite('r-regulier'))[1]).toBe('1'); // point central du choix
  expect((await boite('c-furi'))[1]).toBe('1'); // coche
  await page.click('#c-furi'); expect((await boite('c-furi'))[1]).toBe('0');
});

test('C-CHK : interrupteur nommé, état par la position ET par le signe (coche, « Activé ») ; sans nom, refusé', async ({ page }) => {
  await open(page);
  const sw = page.getByRole('switch', { name: 'Sons d’ambiance' });
  await expect(sw).toHaveAttribute('aria-checked', 'false');
  const lire = () => page.$eval('#sw-sons', (b) => ({ x: b.querySelector('.sw-curseur').getBoundingClientRect().x, signe: b.querySelector('.sw-etat').textContent, coche: getComputedStyle(b.querySelector('.sw-curseur'), '::after').opacity }));
  const a = await lire(); expect(a.signe).toBe('Désactivé'); expect(a.coche).toBe('0');
  await sw.click();
  await expect(sw).toBeChecked();
  await expect.poll(async () => (await lire()).x - a.x).toBeGreaterThanOrEqual(15);
  const b = await lire(); expect(b.signe).toBe('Activé'); expect(b.coche).toBe('1');
  await expect(sw).toHaveAccessibleName('Sons d’ambiance'); // le signe est masqué aux TA : le nom ne change pas
  const r = await page.evaluate(() => {
    const essai = (html) => { const d = document.createElement('div'); d.innerHTML = html; document.body.append(d); try { KDS.interrupteur(d.firstElementChild); return 'accepté'; } catch (e) { return e.message; } finally { d.remove(); } };
    return [essai('<button type="button" role="switch"><span class="sw-piste" aria-hidden="true"></span><span class="sw-etat" aria-hidden="true"></span></button>'), essai('<button type="button" role="switch" aria-label="Rappels"></button>')];
  });
  expect(r[0]).toMatch(/sans nom accessible/); expect(r[1]).toBe('accepté');
});

test('C-NOTE : quatre types, chacun avec une icône de forme propre, nommée, visible, en plus de la couleur', async ({ page }) => {
  await open(page);
  const n = await page.$$eval('#n-types .note', (els) => els.map((e) => { const i = e.querySelector('.note-icone'), r = i ? i.getBoundingClientRect() : { width: 0, height: 0 }; return { type: e.dataset.type, label: i && i.getAttribute('role') === 'img' ? i.getAttribute('aria-label') : null, d: i && i.querySelector('path') ? i.querySelector('path').getAttribute('d') : null, w: r.width, h: r.height, vis: i ? getComputedStyle(i).visibility + getComputedStyle(i).display : '', texte: e.querySelector('.note-texte').textContent, filet: getComputedStyle(e).borderLeftWidth }; }));
  expect(n.map((x) => x.type)).toEqual(['info', 'succes', 'avertissement', 'erreur']);
  expect(n.map((x) => x.label)).toEqual(['Information', 'Succès', 'Attention', 'Erreur']);
  expect(new Set(n.map((x) => x.d)).size).toBe(4);
  for (const x of n) { expect(x.w, x.type).toBeGreaterThanOrEqual(16); expect(x.h).toBeGreaterThanOrEqual(16); expect(x.vis).not.toMatch(/hidden|none/); expect(x.texte.length).toBeGreaterThan(5); expect(x.filet).toBe('3px'); }
});

test('C-NOTE, toast : région role="status" présente au chargement ; 5 s, 10 s avec action ; pause au survol et au focus ; Échap', async ({ page }) => {
  await page.clock.install(); await open(page);
  const pile = page.locator('#kds-toasts'), t = pile.locator('.note-toast');
  await expect(pile).toHaveAttribute('role', 'status'); await expect(pile).toBeEmpty();
  await page.click('#n-toast');
  await expect(t).toHaveCount(1); await expect(t.locator('.note-icone')).toHaveAttribute('aria-label', 'Succès'); await expect(t).toContainText('Mot ajouté à vos révisions.');
  await page.clock.runFor(4900); await expect(t).toHaveCount(1);
  await page.clock.runFor(200); await expect(t).toHaveCount(0);
  await page.click('#n-toast-action'); await page.mouse.move(0, 0);
  await page.clock.runFor(9900); await expect(t).toHaveCount(1);
  await page.clock.runFor(200); await expect(t).toHaveCount(0);
  // survol
  await page.click('#n-toast'); await t.hover();
  await page.clock.runFor(8000); await expect(t).toHaveCount(1);
  await page.mouse.move(0, 0); await page.clock.runFor(5100); await expect(t).toHaveCount(0);
  // focus : l'action reste disponible tant qu'elle a le focus ; Entrée l'exécute et rend le focus
  await page.click('#n-toast-action'); await page.focus('#n-toast-action'); await page.mouse.move(0, 0);
  await t.getByRole('button', { name: 'Annuler' }).focus();
  await page.clock.runFor(30000); await expect(t).toHaveCount(1);
  await page.keyboard.press('Enter');
  await expect(t).toHaveCount(0); await expect(page.locator('#n-journal')).toHaveText('Suppression annulée'); await expect(page.locator('#n-toast-action')).toBeFocused();
  await page.click('#n-toast-action'); await page.focus('#n-toast-action'); await t.getByRole('button', { name: 'Annuler' }).focus();
  await page.keyboard.press('Escape'); // Échap ferme le toast sans exécuter l'action et rend le focus
  await expect(t).toHaveCount(0); await expect(page.locator('#n-journal')).toHaveText('Suppression annulée'); await expect(page.locator('#n-toast-action')).toBeFocused();
  for (let k = 0; k < 4; k++) await page.click('#n-toast');
  expect(await t.count()).toBeLessThanOrEqual(3);
});

test('C-NOTE, bannière : role="alert" à l’apparition puis statique ; persistante (ET-25, ET-26) ou fermable (ET-27, ET-23)', async ({ page }) => {
  await page.clock.install(); await open(page);
  const b = page.locator('#bannieres .note-banniere');
  await etat(page, 'ET-25');
  await expect(b).toHaveCount(1); await expect(b).toHaveAttribute('role', 'alert'); await expect(b).toContainText('Reconnectez-vous pour envoyer vos 3 actions.');
  await expect(b.locator('.note-fermer')).toHaveCount(0); await expect(b.locator('.note-icone')).toHaveAttribute('aria-label', 'Attention');
  await page.clock.runFor(1100); await expect(b).not.toHaveAttribute('role', /./); await expect(b).toBeVisible();
  await etat(page, 'ET-26'); await expect(b).toHaveCount(1); await expect(b).toContainText('version plus récente'); await expect(b.locator('.note-fermer')).toHaveCount(0);
  await etat(page, 'ET-27');
  await expect(b).toHaveAttribute('role', 'alert'); await expect(b.locator('.note-icone')).toHaveAttribute('aria-label', 'Erreur');
  await expect(b.getByRole('button', { name: 'Exporter maintenant' })).toBeVisible(); await expect(b.getByRole('button', { name: 'Réessayer' })).toBeVisible();
  const fermer = b.getByRole('button', { name: 'Fermer l’avis' });
  await fermer.focus(); await page.keyboard.press('Enter');
  await expect(b).toHaveCount(0);
  await expect(page.locator('#sync')).toHaveAttribute('data-etat', 'ET-27'); await expect(page.locator('#sync')).toBeVisible(); // l'indicateur reste
  await expect(page.locator('#sync')).toBeFocused();
  await etat(page, 'ET-23'); await expect(b).toHaveCount(1); await expect(b.locator('.note-fermer')).toHaveCount(1); // première fois dans la session
  await etat(page, 'ET-22'); await expect(b).toHaveCount(0);
  await etat(page, 'ET-23'); await expect(b).toHaveCount(0);
});

test('C-NOTE, message en ligne : zone role="status", lié à l’exercice par aria-describedby, un seul message à la fois', async ({ page }) => {
  await open(page);
  const fs = page.getByRole('group', { name: 'Lecture de 準備' }), zone = page.locator('#ex-lecture-retour');
  await expect(zone).toHaveAttribute('role', 'status');
  await page.click('#ex-verifier'); await expect(zone.locator('.note')).toHaveAttribute('data-type', 'avertissement');
  await page.check('#ex-l-2'); await page.click('#ex-verifier');
  await expect(zone.locator('.note')).toHaveCount(1); await expect(zone.locator('.note-icone')).toHaveAttribute('aria-label', 'Erreur');
  await expect(fs).toHaveAccessibleDescription(/^Erreur\s+Ce n’est pas la bonne lecture\s:\sil fallait じゅんび\.$/);
  await page.check('#ex-l-1'); await page.click('#ex-verifier');
  await expect(zone.locator('.note')).toHaveCount(1);
  await expect(fs).toHaveAccessibleDescription(/^Succès\s+Bonne réponse\s:\sじゅんび\.$/);
  await expect(zone.locator('[lang="ja"]')).toHaveText('じゅんび');
});

test('C-SYNC : huit états, chacun avec son libellé dans le nom accessible et une icône de forme différente', async ({ page }) => {
  await open(page);
  const b = page.locator('#sync');
  await expect(b).toHaveAttribute('data-etat', 'ET-20'); await expect(b).toHaveAccessibleName(nomSync('Sur cet appareil'));
  const formes = [], images = [];
  for (const [code, lib] of ETATS) {
    await etat(page, code);
    await expect(b).toHaveAttribute('data-etat', code);
    await expect(b).toHaveAccessibleName(nomSync(lib));
    await expect(b.locator('.sync-libelle')).toHaveText(lib);
    const ico = b.locator('svg.sync-icone');
    await expect(ico).toHaveCount(1); await expect(ico).toHaveAttribute('aria-hidden', 'true');
    const r = await ico.boundingBox(); expect(r.width).toBeGreaterThanOrEqual(16);
    formes.push(await ico.locator('path').getAttribute('d'));
    images.push((await ico.screenshot()).toString('base64')); // sur la teinture, couleur unique : seule la forme diffère
    await b.click(); const p = page.locator('#sync-panneau');
    await expect(p).toBeVisible(); await expect(p.locator('.sync-panneau-etat')).toHaveText(lib);
    await expect(p.locator('.sync-panneau-detail')).not.toBeEmpty();
    await expect(p.getByRole('button')).toHaveCount(code === 'ET-27' ? 2 : 0);
    await page.keyboard.press('Escape'); await expect(p).toBeHidden();
  }
  expect(new Set(formes).size, 'tracés distincts').toBe(8);
  expect(new Set(images).size, 'rendus distincts').toBe(8);
  expect(await page.evaluate(() => KDS.SYNC_ETATS['ET-22'].libelle({ verifie: false }))).toBe('Envoyé · vérification en attente');
});

test('C-SYNC : région aria-live="polite" séparée ; aucune annonce d’un état qui dure moins de 2 s', async ({ page }) => {
  await page.clock.install(); await open(page);
  const r = page.locator('#sync-annonce');
  await expect(r).toHaveAttribute('aria-live', 'polite'); await expect(r).toBeEmpty();
  expect(await page.evaluate(() => { const r = document.getElementById('sync-annonce'); return [document.getElementById('sync').contains(r), document.getElementById('sync-panneau').contains(r)]; })).toEqual([false, false]);
  await page.evaluate(() => { window.__annonces = []; const r = document.getElementById('sync-annonce'); new MutationObserver(() => window.__annonces.push(r.textContent)).observe(r, { childList: true, characterData: true, subtree: true }); });
  const annonces = () => page.evaluate(() => window.__annonces.filter(Boolean));
  await etat(page, 'ET-23');
  await page.clock.runFor(1900); expect(await annonces()).toEqual([]);
  await page.clock.runFor(200); expect(await annonces()).toEqual([expect.stringMatching(nomSync('Hors ligne'))]);
  await etat(page, 'ET-21'); await page.clock.runFor(1000); await etat(page, 'ET-22'); await page.clock.runFor(2100);
  const a = await annonces();
  expect(a).toHaveLength(2); expect(a[1]).toMatch(nomSync('Synchronisé 9:12')); expect(a.some((t) => t.includes('Mise à jour'))).toBe(false);
  await etat(page, 'ET-21'); await page.clock.runFor(500); await etat(page, 'ET-22'); await page.clock.runFor(3000);
  expect(await annonces()).toHaveLength(2); // aller-retour bref vers l'état déjà annoncé : rien de neuf
});

test('C-SYNC : visible à toutes les largeurs ; sous 400 px icône seule, libellé dans le nom accessible et le panneau', async ({ page }) => {
  for (const w of [320, 399, 400]) {
    await page.setViewportSize({ width: w, height: 700 }); await open(page); await etat(page, 'ET-23');
    const b = page.locator('#sync');
    await expect(b).toBeVisible();
    const r = await b.boundingBox(); expect(r.x).toBeGreaterThanOrEqual(0); expect(r.x + r.width).toBeLessThanOrEqual(w);
    await expect(b).toHaveAccessibleName(nomSync('Hors ligne'));
    const lw = await b.locator('.sync-libelle').evaluate((e) => e.getBoundingClientRect().width);
    if (w < 400) expect(lw, `${w} px`).toBeLessThanOrEqual(1); else expect(lw, `${w} px`).toBeGreaterThan(20);
    await b.click();
    await expect(page.locator('#sync-panneau .sync-panneau-etat')).toHaveText('Hors ligne');
    const p = await page.locator('#sync-panneau').boundingBox(); expect(p.x).toBeGreaterThanOrEqual(0); expect(p.x + p.width).toBeLessThanOrEqual(w);
  }
});

test('C-PROG : barre de séquence, segments de leçon, frise horaire et niveau de confiance', async ({ page }) => {
  await open(page);
  const pb = page.getByRole('progressbar', { name: 'Séance du jour' });
  await expect(pb).toHaveAttribute('aria-valuenow', '4'); await expect(pb).toHaveAttribute('aria-valuemin', '0'); await expect(pb).toHaveAttribute('aria-valuemax', '7'); await expect(pb).toHaveAttribute('aria-valuetext', 'Activité 4 sur 7');
  await expect(page.locator('#pb-texte')).toHaveText('Activité 4 sur 7');
  const part = () => page.$eval('#pb-seance', (b) => b.querySelector('.prog-rempli').getBoundingClientRect().width / b.clientWidth);
  await expect.poll(part).toBeCloseTo(4 / 7, 1);
  await page.click('#pb-suivante'); await expect(pb).toHaveAttribute('aria-valuenow', '5'); await expect(page.locator('#pb-texte')).toHaveText('Activité 5 sur 7');
  for (let k = 0; k < 3; k++) await page.click('#pb-suivante');
  await expect(pb).toHaveAttribute('aria-valuetext', 'Activité 7 sur 7'); await expect.poll(part).toBeCloseTo(1, 1);
  await expect(page.getByRole('progressbar')).toHaveCount(1); // pas de jauge de maîtrise (D-22)
  // segments : l'état est en texte, la pastille change de forme
  const seg = await page.$$eval('#segments > li', (els) => els.map((li) => { const p = li.querySelector('.prog-pastille'), c = getComputedStyle(p); return { etat: li.dataset.etat, texte: li.querySelector('.prog-etat').textContent, courant: li.getAttribute('aria-current'), apres: getComputedStyle(p, '::after').content, fond: c.backgroundColor + c.backgroundImage }; }));
  expect(seg.map((s) => s.texte)).toEqual(['terminée', 'en cours', 'à venir']);
  expect(seg.map((s) => s.courant)).toEqual([null, 'step', null]);
  expect(seg[0].apres).not.toBe('none'); expect(seg[2].apres).toBe('none');
  expect(seg[1].fond).toContain('linear-gradient'); expect(new Set(seg.map((s) => s.fond)).size).toBe(3);
  // frise : un libellé et une durée par segment, pauses en hachures, total en Anton égal à la somme
  const fr = await page.$$eval('#frise > li', (els) => els.map((li) => ({ lib: li.querySelector('.prog-frise-lib').textContent, motif: getComputedStyle(li.querySelector('.prog-frise-trait')).backgroundImage, pause: li.classList.contains('pause') })));
  expect(fr).toHaveLength(4);
  for (const s of fr) { expect(s.lib).toMatch(/\S+ \d+ min/); expect(s.motif.includes('repeating-linear-gradient')).toBe(s.pause); }
  const somme = fr.reduce((t, s) => t + Number(s.lib.match(/(\d+) min/)[1]), 0);
  await expect(page.locator('#frise-total')).toHaveText(`${somme} min`);
  expect(await page.$eval('#frise-total', (e) => getComputedStyle(e).fontFamily)).toContain('Anton');
  // confiance : trois points, autant de pleins que le niveau, et le texte
  for (const [id, k, t] of [['conf-1', 3, 'Nombreuses preuves'], ['conf-2', 2, 'Quelques preuves'], ['conf-3', 1, 'Peu de preuves']]) {
    const c = await page.$eval('#' + id, (e) => ({ pleins: [...e.querySelectorAll('.prog-points > i')].filter((i) => !/rgba\(0, 0, 0, 0\)|transparent/.test(getComputedStyle(i).backgroundColor)).length, n: e.querySelectorAll('.prog-points > i').length, texte: e.textContent }));
    expect(c).toEqual({ pleins: k, n: 3, texte: t });
  }
});

test('320 px : aucun défilement horizontal, tout ouvert ; le texte des notes n’est pas écrasé par leurs actions', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 }); await open(page);
  await toutOuvrir(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  for (const w of await page.locator('.note-texte').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().width))) expect(w).toBeGreaterThanOrEqual(150); // 10 em (165 px) moins les arrondis : la base de flex-basis protège le texte
});

test('mouvement réduit : interrupteur, toast et barre sans durée ; aucune animation en boucle, même sans réduction', async ({ page }) => {
  await open(page); await toutOuvrir(page); await page.click('#sw-sons');
  expect(await page.evaluate(() => document.getAnimations().filter((a) => a.effect && a.effect.getTiming().iterations === Infinity).length)).toBe(0);
  await page.emulateMedia({ reducedMotion: 'reduce' }); await open(page);
  await page.click('#sw-sons'); await page.click('#n-toast');
  const s = await page.evaluate(() => [getComputedStyle(document.querySelector('.sw-curseur')).transitionDuration, getComputedStyle(document.querySelector('.note-toast')).animationDuration, getComputedStyle(document.querySelector('.prog-rempli')).transitionDuration]);
  for (const d of s) expect(d.split(',').every((x) => parseFloat(x) === 0), s.join(' | ')).toBe(true);
});
