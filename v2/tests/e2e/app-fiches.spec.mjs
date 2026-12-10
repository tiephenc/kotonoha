// Espace Fiches (#/fiches) de bout en bout, dans l'application réelle : tableau du jour et compteurs (comparés au domaine), révision à
// quatre notes avec l'intervalle prévu sous chaque bouton et l'échéance obtenue vérifiée contre le moteur (core/planif `prevoir`),
// persistance après rechargement, raccourcis clavier, annulation, actions sur la fiche (drapeau, enfouir, suspendre, oublier),
// séance personnalisée, recherche (syntaxe d'Anki) et détail, statistiques, options (fiches.opt), carte Anki importée (paquet
// SYNTHÉTIQUE, rendu par son gabarit), accessibilité axe-core jour et nuit, 320 px, cibles tactiles, captures d'écran.
import { test, expect } from '@playwright/test';
import { writeFileSync, mkdirSync, mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { ouvrir, axe, surveillerConsole, sansDefilementHorizontal } from '../lib/app-aide.mjs';
import { chargerSqlJs, collectionAnki, jeuEtude, zip, zstd } from '../lib/anki-synthetique.mjs';

const nbsp = (t) => t.replace(/[  ]/g, ' ');
const nuit = (page) => page.evaluate(() => { document.documentElement.dataset.theme = 'nuit'; });
const jour = (page) => page.evaluate(() => { delete document.documentElement.dataset.theme; });
// Firefox signale l'abandon d'un téléchargement de police quand on change de page pendant le chargement : bruit sans effet.
const sansBruit = (l) => l.filter((e) => !/downloadable font: download failed/.test(e));
// Capture après la fin des animations d'entrée (sinon la page est saisie à mi-fondu).
const capture = async (page, nom, o = {}) => {
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity));
  return page.screenshot({ path: join(test.info().outputDir, `${nom}.png`), fullPage: true, ...o });
};

let APKG = null, GROS = null;
test.beforeAll(async ({}, info) => {
  // Dossier PROPRE à ce processus : les paquets dépendent de l'heure ; un dossier commun était réécrit par un autre processus
  // pendant le test (réimport vu comme une « nouvelle version », échec intermittent sous charge).
  const d = mkdtempSync(join(tmpdir(), 'kx-fiches-e2e-'));
  const SQL = await chargerSqlJs();
  const j = jeuEtude({ maintenant: Date.now() });
  APKG = join(d, 'Essai.apkg');
  writeFileSync(APKG, zip([{ nom: 'collection.anki21b', data: zstd(collectionAnki(SQL, j)), methode: 0 }]));
  // Gros paquet (façon Core 2k/6k) : 1 200 notes, découpées en tranches de 500
  GROS = join(d, 'Core.apkg');
  writeFileSync(GROS, zip([{ nom: 'collection.anki21b', data: zstd(collectionAnki(SQL, jeuEtude({ maintenant: Date.now(), n: 1200, prefixe: 'core', nomPaquet: 'Core 2k' }))), methode: 0 }]));
});

/** Ouvre une adresse de l'espace et attend qu'il soit prêt. */
async function aller(page, hash) {
  await page.goto(`/v2/index.html${hash}`);
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1', { timeout: 60_000 });
  await expect(page.locator('.vue-fiches .chargement')).toHaveCount(0, { timeout: 60_000 });
}

/** Compteurs du jour d'un paquet calculés par le domaine (core/fiches), à comparer à l'affichage. */
const compteursDomaine = (page, paquet) => page.evaluate(async (paquet) => {
  const { ctx } = await window.kxApp;
  const F = await import('/v2/src/core/fiches/index.js');
  const { ankiDe } = await import('/v2/src/ui/app/anki-etat.js');
  const d = ctx.journal.derived, reglages = F.reglagesDepuisJournal(d);
  const A = ankiDe(ctx), anki = (await A.vide()) ? [] : F.cartesAnki((await A.corpus()).items, { reglages });
  const cartes = [...anki, ...F.cartesNatives(ctx._fichesNatives.fiches, d, { fuseau: F.fuseauLocal })];
  return F.fileDuJour(cartes, { maintenant: ctx.maintenant(), ...F.reglagesGeneraux(reglages, F.fuseauLocal), paquet }).compteurs;
}, paquet);

const compteursAffiches = async (page, paquet) => {
  const li = page.locator(`li.fi-paquet[data-paquet="${paquet}"]`);
  const n = async (g) => Number(nbsp(await li.locator(`.fi-compteur[data-genre="${g}"] strong`).innerText()).replace(/\s/g, ''));
  return { nouvelles: await n('nouvelle'), apprentissage: await n('apprentissage'), aRevoir: await n('revision') };
};

/**
 * Dernière réponse du journal : l'échéance que la carte a obtenue (état dérivé du journal complet) est celle que le moteur prévoit
 * pour cette note, à cet instant, depuis l'état d'avant (journal sans cette réponse). Fiches natives et cartes Anki.
 */
const verifierDerniere = (page) => page.evaluate(async () => {
  const { ctx, journal } = await window.kxApp;
  const F = await import('/v2/src/core/fiches/index.js'), P = await import('/v2/src/core/planif/index.js');
  const { derive } = await import('/v2/src/core/derive.js'), { assemblerCorpus } = await import('/v2/src/core/anki.js');
  const { ankiDe } = await import('/v2/src/ui/app/anki-etat.js');
  const op = journal.ops.filter((o) => o.type === 'answer').sort((a, b) => a.t - b.t).at(-1);
  const sans = derive(journal.ops.filter((o) => o.op !== op.op));
  const cartes = async (d) => {
    if (op.subject.startsWith('kf:')) return F.cartesNatives(ctx._fichesNatives.fiches, d, { fuseau: F.fuseauLocal });
    return F.cartesAnki(assemblerCorpus(await ankiDe(ctx).brut(), d).items, { reglages: F.reglagesDepuisJournal(d) });
  };
  const avant = (await cartes(sans)).find((c) => c.sujet === op.subject), apres = (await cartes(journal.derived)).find((c) => c.sujet === op.subject);
  const p = P.prevoir(avant.etat, op.t, avant.options)[op.payload.g];
  return { sujet: op.subject, g: op.payload.g, ok: op.payload.ok, attendu: p.echeance, obtenu: apres.echeance, libelle: p.intervalle.libelle, type: apres.etat.type };
});

const ops = (page, type) => page.evaluate(async (type) => { const { journal } = await window.kxApp; const neu = new Set(journal.derived.neutralized); return journal.ops.filter((o) => o.type === type).map((o) => ({ s: o.subject, p: o.payload, op: o.op, actif: !neu.has(o.op) })); }, type);

async function reveler(page) {
  await expect(page.locator('.fi-afficher')).toBeVisible();
  await page.locator('#fi-seance-titre').focus();
  await page.keyboard.press('Space');
  await expect(page.locator('.fi-notes')).toBeVisible();
}

test('tableau du jour, quatre notes et échéance contre le moteur, raccourcis, persistance', async ({ page }) => {
  test.setTimeout(240_000);
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/fiches/jour');
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1', { timeout: 60_000 });
  await expect(page.getByRole('heading', { level: 1, name: 'Fiches' })).toBeVisible();
  await expect(page).toHaveTitle('Fiches · KOTONOHA');
  // Rubrique « Fiches » de l'onglet Apprendre, juste après le parcours ; « Paquets Anki » accessible d'ici.
  await expect(page.locator('#sous-nav a[aria-current="page"]')).toHaveText('Fiches');
  await expect(page.locator('#nav-principale a[aria-current="page"]')).toContainText('Apprendre');
  await expect(page.locator('#sous-nav li > a').nth(1)).toHaveText('Fiches');
  await expect(page.getByRole('link', { name: 'Importer vos fiches Anki' })).toHaveAttribute('href', '#/anki');
  for (const p of ['fiches', 'fiches.vocabulaire', 'fiches.kanji', 'fiches.grammaire']) expect(await compteursAffiches(page, p)).toEqual(await compteursDomaine(page, p));
  expect(await compteursAffiches(page, 'fiches.vocabulaire')).toEqual({ nouvelles: 20, apprentissage: 0, aRevoir: 0 });
  await capture(page, 'pc-jour-tableau');

  await page.locator('button[data-paquet="fiches.vocabulaire"]').click();
  await expect(page.getByRole('heading', { name: 'Étude : Vocabulaire' })).toBeFocused();
  await expect(page.locator('.fi-compteur[data-genre="nouvelle"] strong')).toHaveText('20');
  await expect(page.locator('.fi-carte')).toContainText('Que signifie ce mot');
  await capture(page, 'pc-jour-recto');
  // Clavier : Tab mène au bouton « Afficher la réponse », focus visible.
  await page.keyboard.press('Tab');
  const focus = await page.evaluate(() => { const e = document.activeElement; const s = getComputedStyle(e); return { cls: e.className, outline: s.outlineStyle, w: parseFloat(s.outlineWidth) }; });
  if (focus.cls.includes('fi-afficher')) { expect(focus.outline).not.toBe('none'); expect(focus.w).toBeGreaterThan(0); }
  // Quatre notes : 1 et 2 au clavier, 3 et 4 à la souris ; chaque intervalle affiché est celui que le moteur prévoit.
  const sujets = [];
  for (const g of [1, 2, 3, 4]) {
    await reveler(page);
    if (g === 1) {
      // Verso en parties visibles : l’essentiel d’abord, les repères (leçon d’origine) à part, chaque partie titrée
      await expect(page.locator('.fi-verso .fi-partie[data-partie="essentiel"] h3')).toHaveText('L’essentiel');
      await expect(page.locator('.fi-verso .fi-partie[data-partie="reperes"]')).toContainText('Leçon d’origine');
      // Format commun des fiches : On’yomi, Kun’yomi et Traduction ouvrent toujours le verso
      await expect(page.locator('.fi-verso dt.fi-std')).toHaveText(['On’yomi', 'Kun’yomi', 'Traduction']);
      await expect(page.locator('.fi-verso .fi-partie[data-partie="essentiel"] dt').first()).toHaveText('On’yomi');
      await capture(page, 'pc-jour-verso');
    }
    const sujet = await page.locator('.fi-carte').getAttribute('data-sujet');
    const libelle = nbsp(await page.locator(`.fi-note[data-note="${g}"] .fi-note-ivl`).innerText());
    await expect(page.locator('.fi-note[data-note="3"]')).toBeFocused();
    if (g <= 2) await page.keyboard.press(String(g)); else await page.locator(`.fi-note[data-note="${g}"]`).click();
    await expect.poll(async () => (await ops(page, 'answer')).length).toBe(g);
    const v = await verifierDerniere(page);
    expect(v.sujet).toBe(sujet); expect(v.g).toBe(g); expect(v.ok).toBe(g > 1);
    expect(v.obtenu).toBe(v.attendu);
    expect(nbsp(v.libelle)).toBe(libelle);
    sujets.push(sujet);
  }
  expect(new Set(sujets).size).toBe(4);
  // Après « À revoir », « Difficile », « Correct » : trois fiches en apprentissage (minutes) ; « Facile » : révision dans quelques jours.
  await expect(page.locator('.fi-compteur[data-genre="apprentissage"] strong')).toHaveText('3');
  await expect(page.locator('.fi-compteur[data-genre="nouvelle"] strong')).toHaveText('16');
  // Arrêter, puis persistance : mêmes compteurs après rechargement, égaux à ceux du domaine.
  await page.locator('#fi-arreter').click();
  await expect(page.locator('li.fi-paquet[data-paquet="fiches.vocabulaire"]')).toBeVisible();
  const avant = await compteursAffiches(page, 'fiches.vocabulaire');
  expect(avant).toEqual({ nouvelles: 16, apprentissage: 3, aRevoir: 0 });
  await page.reload(); await aller(page, '#/fiches/jour');
  expect(await compteursAffiches(page, 'fiches.vocabulaire')).toEqual(avant);
  expect(await compteursAffiches(page, 'fiches.vocabulaire')).toEqual(await compteursDomaine(page, 'fiches.vocabulaire'));
  // Les réponses alimentent la même facette que l'espace Vocabulaire (aucune progression en double).
  expect((await ops(page, 'answer')).every((o) => o.s.startsWith('kf:vocab:') && /#V-(SEN|LEC|FOR)$/.test(o.s))).toBe(true);
  expect(sansBruit(erreurs)).toEqual([]);
});

test('annuler la dernière réponse ; drapeau, enfouir, suspendre, oublier (avec confirmation) ; réactiver depuis le navigateur', async ({ page }) => {
  test.setTimeout(240_000);
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/fiches/jour');
  await aller(page, '#/fiches/jour');
  await page.locator('button[data-paquet="fiches.kanji"]').click();
  await reveler(page);
  const premier = await page.locator('.fi-carte').getAttribute('data-sujet');
  await page.keyboard.press('3');
  await expect.poll(async () => (await ops(page, 'answer')).length).toBe(1);
  await expect(page.locator('.fi-carte')).not.toHaveAttribute('data-sujet', premier);
  // Annuler (Ctrl+Z) : la réponse est neutralisée par une coupure, la fiche revient, nouvelle.
  await expect(page.locator('#fi-annuler')).toHaveText('Annuler la dernière réponse');
  await page.locator('#fi-seance-titre').focus();
  await page.keyboard.press('Control+z');
  await expect(page.locator('.fi-carte')).toHaveAttribute('data-sujet', premier);
  await expect(page.locator('.fi-meta')).toContainText('Nouvelle fiche');
  expect((await ops(page, 'answer'))[0].actif).toBe(false);
  await expect(page.locator('#fi-annuler')).toBeHidden();
  await expect(page.locator('.fi-compteur[data-genre="nouvelle"] strong')).toHaveText('20');

  // Drapeau rouge sur la fiche courante.
  await page.locator('.fi-actions > summary').click();
  await page.locator('.fi-puce-drapeau[data-drapeau="1"]').click();
  await expect(page.locator('.fi-puce-drapeau[data-drapeau="1"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.fi-meta')).toContainText('drapeau rouge');
  await expect.poll(async () => (await ops(page, 'card.flag')).map((o) => [o.s, o.p.f])).toEqual([[premier, 1]]);
  // Enfouir : la fiche quitte la séance jusqu'à demain (jour Anki courant).
  await page.getByRole('button', { name: 'Enfouir jusqu’à demain' }).click();
  await expect(page.locator('.fi-carte')).not.toHaveAttribute('data-sujet', premier);
  const bury = await ops(page, 'card.bury');
  expect(bury).toHaveLength(1); expect(bury[0].s).toBe(premier); expect(bury[0].p.on).toBe(true);
  const j = await page.evaluate(async () => { const { ctx } = await window.kxApp; const P = await import('/v2/src/core/planif/index.js'); const F = await import('/v2/src/core/fiches/index.js'); return P.contexteJour(ctx.maintenant(), F.reglagesGeneraux(F.reglagesDepuisJournal(ctx.journal.derived), F.fuseauLocal).jour).jour; });
  expect(bury[0].p.j).toBe(j);
  // Suspendre la suivante.
  const deuxieme = await page.locator('.fi-carte').getAttribute('data-sujet');
  await page.locator('.fi-actions > summary').click();
  await page.getByRole('button', { name: 'Suspendre', exact: true }).click();
  await expect(page.locator('.fi-carte')).not.toHaveAttribute('data-sujet', deuxieme);
  expect((await ops(page, 'card.suspend')).map((o) => [o.s, o.p.on])).toEqual([[deuxieme, true]]);
  // Oublier : une confirmation, « Ne pas oublier » n'écrit rien ; confirmé, l'opération est écrite.
  await reveler(page);
  await page.keyboard.press('4');
  await expect.poll(async () => (await ops(page, 'answer')).length).toBe(2);
  const facile = (await ops(page, 'answer'))[1].s;
  await page.locator('#fi-arreter').click();
  await aller(page, '#/fiches/parcourir');
  await page.locator('#fi-recherche').fill('rated:1:4');
  await page.locator('.fi-recherche button[type="submit"]').click();
  await expect(page.locator('#fi-recherche-statut')).toHaveText('1 fiche trouvée.');
  await page.locator(`li[data-sujet="${facile}"] .fi-trouve-detail`).click();
  await expect(page.getByRole('heading', { name: 'Détail de la fiche' })).toBeFocused();
  await expect(page.locator('.fi-proprietes')).toContainText('En révision');
  await expect(page.locator('.fi-historique tbody tr')).toHaveCount(1);
  await expect(page.locator('.fi-historique')).toContainText('Facile');
  await page.locator('#fi-detail-oublier-btn').click();
  await expect(page.locator('#fi-detail-oublier')).toBeVisible();
  await page.getByRole('button', { name: 'Ne pas oublier' }).click();
  expect(await ops(page, 'card.forget')).toHaveLength(0);
  await page.locator('#fi-detail-oublier-btn').click();
  await page.getByRole('button', { name: 'Oublier la fiche' }).click();
  await expect.poll(async () => (await ops(page, 'card.forget')).map((o) => o.s)).toEqual([facile]);
  await expect(page.locator('.fi-proprietes')).toContainText('Nouvelle');
  await expect(page.locator('.fi-historique tbody tr')).toHaveCount(1); // l'historique reste
  // Navigateur : la fiche suspendue se retrouve par is:suspended et se réactive par une action groupée.
  await page.locator('#fi-recherche').fill('is:suspended');
  await page.locator('.fi-recherche button[type="submit"]').click();
  await expect(page.locator('#fi-recherche-statut')).toHaveText('1 fiche trouvée.');
  await page.locator(`li[data-sujet="${deuxieme}"] .chk`).click();
  await expect(page.locator('#fi-selection')).toHaveText('1 fiche sélectionnée.');
  await page.locator('.fi-groupe').getByRole('button', { name: 'Réactiver' }).click();
  await expect(page.locator('#fi-recherche-statut')).toHaveText('Aucune fiche trouvée.');
  expect((await ops(page, 'card.suspend')).map((o) => [o.s, o.p.on])).toEqual([[deuxieme, true], [deuxieme, false]]);
  // Persistance : drapeau et enfouissement relus après rechargement.
  await page.reload(); await aller(page, '#/fiches/parcourir');
  await page.locator('#fi-recherche').fill('flag:1 is:buried');
  await page.locator('.fi-recherche button[type="submit"]').click();
  await expect(page.locator('#fi-recherche-statut')).toHaveText('1 fiche trouvée.');
  await expect(page.locator(`li[data-sujet="${premier}"]`)).toContainText('drapeau rouge');
  expect(sansBruit(erreurs)).toEqual([]);
});

test('séance personnalisée (nouvelles, facette, niveau, nombre) puis recherche et options', async ({ page }) => {
  test.setTimeout(240_000);
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/fiches/personnalisee');
  await aller(page, '#/fiches/personnalisee');
  await page.locator('label[for="fi-mode-nouvelles"]').click();
  await page.locator('#fi-perso-facette').selectOption('K-SEN');
  await page.locator('#fi-perso-niveau').selectOption('N4');
  await page.locator('#fi-perso-nombre').fill('3');
  await page.getByRole('button', { name: 'Compter les fiches' }).click();
  await expect(page.locator('#fi-perso-etat-form')).toContainText('répondent à ces critères ; la séance en prendra 3');
  await page.getByRole('button', { name: 'Commencer la séance' }).click();
  await expect(page.getByRole('heading', { name: 'Séance personnalisée : 3 fiches' })).toBeVisible();
  for (let i = 0; i < 3; i++) { await reveler(page); await page.keyboard.press('4'); await expect.poll(async () => (await ops(page, 'answer')).length).toBe(i + 1); expect((await verifierDerniere(page)).obtenu).toBe((await verifierDerniere(page)).attendu); }
  await expect(page.getByRole('heading', { name: 'Séance personnalisée terminée' })).toBeFocused();
  await expect(page.locator('.fi-bilan')).toContainText('3 fiches revues pendant cette séance : Facile 3');
  expect((await ops(page, 'answer')).every((o) => o.s.endsWith('#K-SEN') && o.p.g === 4)).toBe(true);
  // Mode « oubliées » sans réponse « À revoir » : rien ne correspond.
  await page.getByRole('button', { name: 'Retour au tableau' }).click();
  await page.locator('label[for="fi-mode-oubliees"]').click();
  await page.getByRole('button', { name: 'Commencer la séance' }).click();
  await expect(page.locator('#fi-perso-etat-form')).toHaveText('Aucune fiche ne correspond à ces critères.');

  // Recherche avec la syntaxe d'Anki, pagination.
  await aller(page, '#/fiches/parcourir');
  await page.locator('#fi-recherche').fill('facette:K-SEN rated:1');
  await page.locator('.fi-recherche button[type="submit"]').click();
  await expect(page.locator('#fi-recherche-statut')).toHaveText('3 fiches trouvées.');
  await page.locator('#fi-recherche').fill('type:kanji -facette:K-SEN');
  await page.locator('.fi-recherche button[type="submit"]').click();
  await expect(page.locator('#fi-recherche-statut')).toContainText('fiches trouvées ; page 1 sur');
  await expect(page.locator('.fi-trouve')).toHaveCount(50);
  await page.getByRole('button', { name: 'Page suivante' }).click();
  await expect(page.locator('#fi-recherche-statut')).toContainText('page 2 sur');
  await page.locator('.fi-aide > summary').click();
  await expect(page.locator('.fi-aide')).toContainText('prop:ivl>30');

  // Statistiques : trois révisions aujourd'hui, prévision, rétention, états, temps.
  await aller(page, '#/fiches/statistiques');
  await expect(page.locator('#fi-gr-revisions figcaption')).toContainText('3 révisions sur 30 jours, 1 jour d’étude.');
  await expect(page.locator('#fi-gr-prevision figcaption')).toContainText('3 fiches à revoir dans les 30 prochains jours');
  await expect(page.locator('#fi-table-retention')).toContainText('Ensemble');
  await expect(page.locator('#fi-gr-etats')).toContainText('Nouvelles');
  await expect(page.locator('#fi-temps')).toContainText('3 révisions chronométrées');
  await page.locator('#fi-gr-prevision .fi-valeurs > summary').click();
  await expect(page.locator('#fi-gr-prevision table tbody tr')).toHaveCount(30);
  await page.locator('#fi-stats-paquet').selectOption('fiches.grammaire');
  await expect(page.locator('#fi-gr-revisions figcaption')).toContainText('Aucune révision sur la période.');

  // Options : valeur invalide refusée sans rien écrire ; limite générale enregistrée et appliquée ; retour à la valeur par défaut.
  await aller(page, '#/fiches/options');
  await page.locator('#fi-opt-fiches-retention').fill('50');
  await page.locator('#fi-opt-fiches-nouvellesJour').fill('5');
  await page.locator('form[aria-labelledby="fi-opt-fiches-titre"] button[type="submit"]').click();
  await expect(page.locator('#fi-opt-fiches-retention-err')).toBeVisible();
  await expect(page.locator('#fi-opt-fiches-statut')).toHaveText('Corrigez les valeurs signalées : rien n’a été enregistré.');
  expect(await ops(page, 'fiches.opt')).toHaveLength(0);
  await page.locator('#fi-opt-fiches-retention').fill('90');
  await page.locator('form[aria-labelledby="fi-opt-fiches-titre"] button[type="submit"]').click();
  await expect.poll(async () => (await ops(page, 'fiches.opt')).map((o) => [o.s, o.p])).toEqual([['fiches', { k: 'nouvellesJour', v: 5 }]]);
  await expect(page.locator('#fi-opt-fiches-nouvellesJour-aide')).toContainText('Votre réglage. Par défaut : 20.');
  // Étapes d'une famille : saisie avec unités.
  await page.locator('details[data-portee="fiches.grammaire"] > summary').click();
  await page.locator('#fi-opt-fiches-grammaire-etapes').fill('2 15m 1h');
  await page.locator('form[aria-labelledby="fi-opt-fiches-grammaire-titre"] button[type="submit"]').click();
  await expect.poll(async () => (await ops(page, 'fiches.opt')).at(-1)?.p).toEqual({ k: 'etapes', v: [2, 15, 60] });
  await aller(page, '#/fiches/jour');
  // Limite générale de 5 nouvelles par jour, dont 3 déjà introduites aujourd'hui (séance personnalisée) : il en reste 2.
  await expect(page.locator('li.fi-paquet[data-paquet="fiches"] .fi-compteur[data-genre="nouvelle"] strong')).toHaveText('2');
  expect(await compteursAffiches(page, 'fiches')).toEqual(await compteursDomaine(page, 'fiches'));
  expect(await compteursAffiches(page, 'fiches.grammaire')).toEqual(await compteursDomaine(page, 'fiches.grammaire'));
  await aller(page, '#/fiches/options');
  await page.getByRole('button', { name: 'Revenir aux valeurs par défaut' }).first().click();
  await expect.poll(async () => (await ops(page, 'fiches.opt')).at(-1)?.p).toEqual({ k: 'nouvellesJour', v: null });
  await expect(page.locator('#fi-opt-fiches-nouvellesJour')).toHaveValue('20');
  expect(sansBruit(erreurs)).toEqual([]);
});

test('carte Anki importée : compteurs du paquet, rendu par le gabarit, quatre notes contre le moteur, options importées', async ({ page }) => {
  test.setTimeout(240_000);
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/anki');
  await page.locator('#anki-fichier').setInputFiles(APKG);
  await expect(page.getByRole('heading', { name: 'Résumé avant import' })).toBeVisible({ timeout: 60_000 });
  await page.getByRole('button', { name: 'Importer ces fiches' }).click();
  await expect(page.getByRole('heading', { name: 'Import terminé et vérifié' })).toBeVisible({ timeout: 60_000 });
  // « Paquets Anki » rattaché à la rubrique Fiches ; l'état du jour renvoie à l'étude.
  await expect(page.locator('#sous-nav a[aria-current="page"]')).toHaveText('Fiches');
  await expect(page.locator('#anki-a-revoir')).toContainText('2 fiches à revoir aujourd’hui, 7 nouvelles proposées');
  await page.getByRole('link', { name: 'Étudier dans « Fiches »' }).click();
  await aller(page, '#/fiches/jour');
  const li = page.locator('li.fi-paquet', { hasText: 'Essai::Vocabulaire' });
  const id = await li.getAttribute('data-paquet');
  expect(id).toMatch(/^anki:.+#1780928975152$/);
  expect(await compteursAffiches(page, id)).toEqual({ nouvelles: 7, apprentissage: 1, aRevoir: 1 });
  expect(await compteursAffiches(page, id)).toEqual(await compteursDomaine(page, id));
  await expect(page.locator('li.fi-paquet-tout')).toBeVisible(); // « Toutes les fiches » : KOTONOHA + Anki
  await li.getByRole('button').click();
  // Première carte : celle en apprentissage, due (file 1 d'Anki) ; recto par le gabarit {{Recto}}, verso {{Verso}} {{Champ 3}}.
  await expect(page.locator('.fi-meta')).toContainText('Essai::Vocabulaire · En apprentissage');
  await expect(page.locator('.fi-recto')).toHaveText('sens 3');
  await reveler(page);
  await expect(page.locator('.fi-verso')).toContainText('語3');
  await expect(page.locator('.fi-verso')).toContainText('ご3');
  // Format commun (On’yomi et Kun’yomi tirés du corpus pour 語, Traduction = premier champ sans japonais), puis chaque autre champ
  // Anki du verso sous son nom (nom du champ du paquet)
  await expect(page.locator('.fi-verso dt')).toHaveText(['On’yomi', 'Kun’yomi', 'Traduction', 'Verso', 'Champ 3']);
  await expect(page.locator('.fi-verso dd').nth(0)).toHaveText('ゴ');
  await expect(page.locator('.fi-verso dd').nth(2)).toHaveText('sens 3');
  await capture(page, 'pc-jour-anki-verso');
  for (const g of [3, 1, 2, 4]) {
    if (g !== 3) await reveler(page);
    const libelle = nbsp(await page.locator(`.fi-note[data-note="${g}"] .fi-note-ivl`).innerText());
    await page.keyboard.press(String(g));
    await expect.poll(async () => (await ops(page, 'answer')).length).toBe([3, 1, 2, 4].indexOf(g) + 1);
    const v = await verifierDerniere(page);
    expect(v.sujet).toMatch(/^anki:/); expect(v.g).toBe(g);
    expect(v.obtenu).toBe(v.attendu); expect(nbsp(v.libelle)).toBe(libelle);
  }
  // Options du paquet : valeurs importées affichées comme telles (paquet sans préréglage : défauts d'Anki, SM-2).
  await page.locator('#fi-arreter').click();
  await aller(page, '#/fiches/options');
  const bloc = page.locator(`details[data-portee="${id}"]`);
  await expect(bloc.locator('summary')).toContainText('valeurs d’Anki');
  await bloc.locator('summary').click();
  await expect(bloc).toContainText('Planificateur SM-2');
  await expect(bloc).toContainText('Valeur d’Anki : 20.');
  await expect(bloc.locator('[data-cle="retention"]')).toHaveCount(0);
  expect(sansBruit(erreurs)).toEqual([]);
});

test('mes paquets (présentation de la V1) : corpus, quatre compteurs, page du paquet et ses étapes, séances de révision', async ({ page }) => {
  test.setTimeout(240_000);
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/anki');
  await page.locator('#anki-fichier').setInputFiles(APKG);
  await expect(page.getByRole('heading', { name: 'Résumé avant import' })).toBeVisible({ timeout: 60_000 });
  await page.getByRole('button', { name: 'Importer ces fiches' }).click();
  await expect(page.getByRole('heading', { name: 'Import terminé et vérifié' })).toBeVisible({ timeout: 60_000 });
  await aller(page, '#/fiches');
  // Une grande carte par paquet racine (Anki d'abord), puis les fiches KOTONOHA.
  const cartes = page.locator('.pq-corpus');
  await expect(cartes).toHaveCount(2);
  await expect(cartes.nth(0).locator('.pq-titre')).toHaveText('Essai');
  await expect(cartes.nth(1).locator('.pq-titre')).toHaveText('Fiches KOTONOHA');
  // Essai::Vocabulaire : 12 cartes dont une suspendue ; 7 nouvelles, 1 mûre (30 j), 3 en cours ; dues : 1 révision + 1 apprentissage.
  const nombres = async (c) => (await c.locator('.pq-c b').allInnerTexts()).map((t) => Number(nbsp(t).replace(/\s/g, '')));
  expect(await nombres(cartes.nth(0))).toEqual([7, 3, 1, 2]);
  await expect(cartes.nth(0).locator('.pq-pct')).toContainText('9 % maîtrisés · 11 cartes');
  // « Réviser » du tableau : toutes les cartes dues de la file du jour (paquets Anki et fiches KOTONOHA).
  const dues = await page.evaluate(async () => {
    const { ctx } = await window.kxApp; const F = await import('/v2/src/core/fiches/index.js'); const { charger } = await import('/v2/src/ui/app/espaces/fiches/donnees.js');
    const D = await charger(ctx); return F.fileDuJour(D.cartes, { maintenant: ctx.maintenant(), ...D.generaux }).file.filter((e) => e.genre !== 'nouvelle').length;
  });
  await expect(page.locator('.pq-actions-tete .btn-principal')).toHaveText(`Réviser ${dues} carte${dues > 1 ? 's' : ''}`);
  expect(await axe(page)).toEqual([]);
  // Page du paquet : fil d'Ariane, résumé, sous-paquet en étape.
  await cartes.nth(0).click();
  await expect(page).toHaveURL(/#\/fiches\/paquet\/p[0-9a-z]+$/);
  await expect(page.locator('.pq-tete-titre')).toHaveText('Essai');
  await expect(page.locator('.pq-fil')).toContainText('Mes paquets / Essai');
  expect(await nombres(page.locator('.pq-resume'))).toEqual([7, 3, 1, 2]);
  await expect(page.locator('.pq-resume .pq-pct')).toContainText('réussite');
  await expect(page.locator('.pq-etape')).toHaveCount(1);
  await expect(page.locator('.pq-etape')).toContainText('Vocabulaire');
  await expect(page.getByRole('button', { name: 'Apprendre la suite · Vocabulaire' })).toBeEnabled();
  expect(await axe(page)).toEqual([]);
  await nuit(page); expect(await axe(page)).toEqual([]); await jour(page);
  // « Réviser 2 » : séance sur les deux cartes dues du paquet ; une réponse est écrite au journal.
  await page.getByRole('button', { name: 'Réviser 2' }).click();
  await expect(page.locator('#fi-seance-titre')).toHaveText('Révision · Essai : 2 fiches');
  await reveler(page);
  await page.keyboard.press('3');
  await expect.poll(async () => (await ops(page, 'answer')).length).toBe(1);
  await page.locator('#fi-arreter').click();
  await expect(page.locator('.pq-resume')).toBeVisible();
  // Étape : sa propre page, avec l'apprentissage des nouvelles (pas d'enfant).
  await page.locator('.pq-etape').click();
  await expect(page.locator('.pq-tete-titre')).toHaveText('Vocabulaire');
  await expect(page.locator('.pq-fil')).toContainText('Mes paquets / Essai / Vocabulaire');
  await expect(page.getByRole('button', { name: /^Apprendre 7 nouvelles cartes$/ })).toBeEnabled();
  // Parcourir : la recherche du paquet est préremplie.
  await page.getByRole('button', { name: 'Parcourir les cartes' }).click();
  await expect(page.locator('#fi-recherche')).toHaveValue('deck:"Essai::Vocabulaire"');
  // Paquet inconnu : message, pas d'erreur.
  await aller(page, '#/fiches/paquet/pzzzz');
  await expect(page.getByText('Ce paquet n’existe pas, ou plus, sur cet appareil.')).toBeVisible();
  expect(sansBruit(erreurs)).toEqual([]);
});

test('accessibilité jour et nuit (axe-core WCAG 2.2 AA), 320 et 390 px sans défilement horizontal, cibles tactiles', async ({ page }, info) => {
  test.setTimeout(300_000);
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/fiches/jour');
  await aller(page, '#/fiches/jour');
  const verifier = async (nom) => {
    expect(await axe(page), `${nom} (jour)`).toEqual([]);
    await nuit(page);
    expect(await axe(page), `${nom} (nuit)`).toEqual([]);
    if (nom === 'tableau' || nom === 'verso') await capture(page, `${info.project.name}-nuit-${nom}`);
    await jour(page);
    expect(await sansDefilementHorizontal(page), nom).toBe(true);
  };
  await verifier('tableau');
  await page.locator('button[data-paquet="fiches.grammaire"]').click();
  await expect(page.locator('.fi-afficher')).toBeVisible();
  await verifier('recto');
  await reveler(page);
  await page.locator('.fi-actions > summary').click();
  // Aide des raccourcis : masquée sur écran tactile (pointeur grossier), dépliée ailleurs.
  const grossier = await page.evaluate(() => matchMedia('(pointer: coarse)').matches);
  if (grossier) await expect(page.locator('.fi-raccourcis')).toBeHidden();
  else await page.locator('.fi-raccourcis > summary').click();
  await verifier('verso');
  await page.locator('#fi-arreter').click();
  for (const v of ['personnalisee', 'parcourir', 'statistiques', 'options']) {
    await aller(page, `#/fiches/${v}`);
    if (v === 'parcourir') { await page.locator('.fi-trouve-detail').first().click(); await page.locator('.fi-aide > summary').click(); }
    if (v === 'statistiques') for (const s of await page.locator('.fi-valeurs > summary').all()) await s.click();
    if (v === 'options') await page.locator('details.fi-bloc-repli > summary').first().click();
    await verifier(v);
  }
  // Téléphone : 320 px et 390 px (iPhone), cibles d'au moins 44 px.
  for (const largeur of [320, 390]) {
    await page.setViewportSize({ width: largeur, height: 800 });
    await aller(page, '#/fiches/jour');
    expect(await sansDefilementHorizontal(page), `tableau ${largeur}`).toBe(true);
    if (largeur === 390) await capture(page, `${info.project.name}-iphone-tableau`);
    await page.locator('button[data-paquet="fiches.vocabulaire"]').click();
    await reveler(page);
    await page.locator('.fi-actions > summary').click();
    expect(await sansDefilementHorizontal(page), `séance ${largeur}`).toBe(true);
    const petites = await page.evaluate(() => [...document.querySelectorAll('.vue-fiches button, .vue-fiches summary, .vue-fiches .fi-nav a')].filter((e) => e.offsetParent && !e.classList.contains('fi-sr')).map((e) => ({ t: e.textContent.trim().slice(0, 30), h: e.getBoundingClientRect().height, w: e.getBoundingClientRect().width })).filter((r) => r.h < 44 || r.w < 44));
    expect(petites, `cibles ${largeur}`).toEqual([]);
    if (largeur === 390) { await capture(page, `${info.project.name}-iphone-verso`); await nuit(page); await capture(page, `${info.project.name}-iphone-nuit-verso`); await jour(page); }
    for (const v of ['personnalisee', 'parcourir', 'statistiques', 'options']) { await aller(page, `#/fiches/${v}`); expect(await sansDefilementHorizontal(page), `${v} ${largeur}`).toBe(true); }
  }
  expect(sansBruit(erreurs)).toEqual([]);
});

test('gros paquet Anki : tranches de 500 notes visibles sous le paquet, chacune étudiable seule', async ({ page }) => {
  test.setTimeout(240_000);
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/anki');
  await page.locator('#anki-fichier').setInputFiles(GROS);
  await expect(page.getByRole('heading', { name: 'Résumé avant import' })).toBeVisible({ timeout: 60_000 });
  await page.getByRole('button', { name: 'Importer ces fiches' }).click();
  await expect(page.getByRole('heading', { name: 'Import terminé et vérifié' })).toBeVisible({ timeout: 60_000 });
  await aller(page, '#/fiches/jour');
  const tranches = page.locator('li.fi-paquet-tranche .fi-paquet-nom');
  await expect(tranches).toHaveCount(3);
  expect((await tranches.allInnerTexts()).map((t) => t.replace(/\s/g, ' ').replace(/^└\s*/, ''))).toEqual(['1 – 500', '501 – 1 000', '1 001 – 1 200']);
  // Compteurs : la tranche 1 garde les cartes déjà étudiées (les premières notes du paquet)
  const t1 = page.locator('li.fi-paquet-tranche').first();
  await expect(t1.locator('.fi-compteur[data-genre="apprentissage"] strong')).toHaveText('1');
  await expect(page.locator('li.fi-paquet-tranche').nth(1).locator('.fi-compteur[data-genre="apprentissage"] strong')).toHaveText('0');
  if (process.env.KX_CAPTURES) await page.screenshot({ path: join(process.env.KX_CAPTURES, 'fiches-tranches.png'), fullPage: true });
  expect(await axe(page)).toEqual([]);
  await t1.getByRole('button').click();
  await expect(page.getByRole('heading', { name: /^Étude.: Core 2k · 1.–.500$/ })).toBeVisible();
  await expect(page.locator('.fi-recto')).toHaveText('sens 3');
  // « Mes paquets » : la page du paquet présente ses tranches comme des étapes, chacune avec sa propre page
  await page.getByRole('button', { name: 'Arrêter' }).click();
  await aller(page, '#/fiches');
  await page.locator('a', { hasText: 'Core 2k' }).first().click();
  await expect(page.locator('.pq-tete-titre')).toHaveText('Core 2k');
  await expect(page.locator('#pq-etapes-t')).toHaveText('Étapes');
  await expect(page.locator('.pq-etape-t b')).toHaveText([/^1.–.500$/, /^501.–.1.000$/, /^1.001.–.1.200$/]);
  if (process.env.KX_CAPTURES) await page.screenshot({ path: join(process.env.KX_CAPTURES, 'paquet-etapes.png'), fullPage: true });
  await page.locator('.pq-etape').nth(1).click();
  await expect(page.locator('.pq-tete-titre')).toHaveText(/^501.–.1.000$/);
  await expect(page.locator('.pq-fil')).toContainText('Core 2k');
  await expect(page.locator('.pq-tete').locator('..')).toContainText(/500.cartes/);
  expect(sansBruit(erreurs)).toEqual([]);
});

test('vocalisation des fiches : Écouter dit la lecture en kana, lecture automatique en option ; l’accueil met les fiches en avant', async ({ page }) => {
  test.setTimeout(180_000);
  const erreurs = surveillerConsole(page);
  // Synthèse vocale simulée (le navigateur de test n'a pas de voix japonaise) : on garde ce qui est dit.
  await page.addInitScript(() => {
    window.__dits = [];
    const voix = [{ name: 'Essai', lang: 'ja-JP' }];
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: {
      getVoices: () => voix, cancel() {}, addEventListener() {}, removeEventListener() {},
      speak(u) { window.__dits.push({ texte: u.text, vitesse: u.rate }); setTimeout(() => u.onend?.(), 0); },
    } });
    window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
  });
  // Accueil : les fiches de révision sont une étape du jour, avec leur bouton
  await ouvrir(page, {}, '#/');
  const etape = page.locator('#acc-jour-anki');
  await expect(etape.locator('h3')).toHaveText('Fiches de révision');
  await expect(etape).toContainText('nouvelles à découvrir', { timeout: 60_000 });
  await etape.getByRole('link', { name: 'Découvrir de nouvelles fiches' }).click();
  await expect(page).toHaveURL(/#\/fiches$/);
  await aller(page, '#/fiches/jour');
  await page.locator('button[data-paquet="fiches.vocabulaire"]').click();
  await reveler(page);
  const sujet = await page.locator('.fi-carte').getAttribute('data-sujet');
  const lecture = await page.evaluate(async (s) => {
    const { ctx } = await window.kxApp; const D = await (await import('/v2/src/ui/app/espaces/fiches/donnees.js')).charger(ctx);
    const c = D.parSujet.get(s); return c.fiches[(c.etat.repetitions || 0) % c.fiches.length].donnees.lecture;
  }, sujet);
  await page.getByRole('button', { name: 'Écouter en japonais' }).click();
  await expect.poll(() => page.evaluate(() => window.__dits.map((d) => d.texte)[0])).toBe(lecture);
  await page.getByRole('button', { name: 'Plus lentement' }).click();
  await expect.poll(() => page.evaluate(() => window.__dits.at(-1).vitesse)).toBeLessThan(1);
  // Option : lire à voix haute en affichant la réponse (mémorisée sur l'appareil)
  await page.getByLabel('Lire à voix haute en affichant la réponse').check();
  const avant = await page.evaluate(() => window.__dits.length);
  await page.locator('.fi-note[data-note="3"]').click();
  await expect.poll(async () => (await ops(page, 'answer')).length).toBe(1);
  await reveler(page);
  await expect.poll(() => page.evaluate(() => window.__dits.length)).toBeGreaterThan(avant);
  expect(await page.evaluate(() => localStorage.getItem('kotonoha2.fiches.voixAuto'))).toBe('1');
  // Raccourci V
  const n = await page.evaluate(() => window.__dits.length);
  await page.locator('.fi-note[data-note="3"]').focus();
  await page.keyboard.press('v');
  await expect.poll(() => page.evaluate(() => window.__dits.length)).toBeGreaterThan(n);
  expect(erreurs).toEqual([]);
});
