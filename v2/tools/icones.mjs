// KOTONOHA 2 · génère les icônes PNG depuis icones/icone.svg (Chromium de Playwright) : node v2/tools/icones.mjs [--apercu <fichier.png>]
// - icone-32 et icone-192/512 (« any ») : le carré arrondi du SVG, fond transparent autour ;
// - icone-180 (Apple) et icone-masquable-512 : fond plein jusqu'aux bords (le système découpe lui-même la forme), feuille réduite
//   dans la zone sûre des icônes masquables (cercle de 80 %).
import { chromium } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ICONES = join(dirname(fileURLToPath(import.meta.url)), '..', 'icones');
const svg = readFileSync(join(ICONES, 'icone.svg'), 'utf8');
// Variante pleine : rectangle sans arrondi, feuille ramenée à 78 % autour du centre.
const plein = svg.replace(/rx="116"/, 'rx="0"').replace('<g id="feuille">', '<g id="feuille" transform="translate(256 256) scale(.78) translate(-256 -256)">');
const SORTIES = [['icone-32.png', 32, svg], ['icone-192.png', 192, svg], ['icone-512.png', 512, svg], ['icone-180.png', 180, plein], ['icone-masquable-512.png', 512, plein]];

const navigateur = await chromium.launch();
const page = await navigateur.newPage();
const rendre = async (source, taille) => {
  await page.setViewportSize({ width: taille, height: taille });
  await page.setContent(`<!doctype html><style>html,body{margin:0;background:transparent}svg{display:block;width:${taille}px;height:${taille}px}</style>${source}`);
  return page.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: taille, height: taille } });
};
const i = process.argv.indexOf('--apercu');
if (i > 0) {
  // Planche de contrôle : tailles réelles 16, 32, 48 et 180, sur fond clair et sur fond sombre.
  const img = (t, s) => `<img width="${t}" height="${t}" src="data:image/svg+xml;base64,${Buffer.from(s).toString('base64')}">`;
  const ligne = (fond) => `<div style="background:${fond};padding:16px;display:flex;gap:20px;align-items:end">${[16, 32, 48, 96, 180].map((t) => img(t, svg)).join('')}${img(180, plein)}</div>`;
  await page.setViewportSize({ width: 820, height: 460 });
  await page.setContent(`<!doctype html><body style="margin:0">${ligne('#F7F0E0')}${ligne('#1B2640')}</body>`);
  writeFileSync(process.argv[i + 1], await page.screenshot({ fullPage: true }));
} else {
  for (const [nom, taille, source] of SORTIES) writeFileSync(join(ICONES, nom), await rendre(source, taille));
  console.log(`${SORTIES.length} icônes écrites dans ${ICONES}`);
}
await navigateur.close();
