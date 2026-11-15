// KOTONOHA 2.0 · exécute AC-0 sur un lot du catalogue V1 et écrit le résultat brut (JSON), sans rien modifier.
//   node v2/tools/catalogue/ac0.mjs <lot> <première leçon> <dernière leçon> <sortie.json>
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { chargerCatalogue } from '../../src/core/catalogue.js';
import { ac0, lecturesJmv, QC } from '../../src/core/controle-ac0.js';

const [lot, de, a, sortie] = process.argv.slice(2);
if (!lot || !de || !a || !sortie) throw new Error('usage : node ac0.mjs <lot> <de> <à> <sortie.json>');
const dossier = new URL('../../donnees/catalogue-v1/', import.meta.url);
const lire = (n) => readFile(new URL(n, dossier), 'utf8');
const c = await chargerCatalogue(lire);
const lecons = []; for (let n = Number(de); n <= Number(a); n++) lecons.push(c.lecon(n));
const r = ac0(lecons, lecturesJmv(JSON.parse(await lire('v1-jmv.json'))));
const out = { lot, lecons: lecons.map((l) => l.numero), controles: QC, ...r };
const texte = JSON.stringify(out, null, 1) + '\n';
await writeFile(sortie, texte);
console.log(`${lot} : ${r.denominateur} éléments ; bloquants ${r.totaux.bloquants} ; avec signalement ${r.totaux.signalements} ; sha256 ${createHash('sha256').update(texte).digest('hex')}`);
process.exitCode = r.totaux.bloquants ? 1 : 0;
