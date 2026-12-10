// Lecture seule de index.html (copie LF de 0ff01aa) : même méthode que tools/data-integrity.mjs.
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
export function charger(file) {
  const html = readFileSync(file, 'utf8');
  const between = (a, b) => { const i = html.indexOf(a); if (i < 0) throw new Error(a); const j = html.indexOf(b, i); if (j < 0) throw new Error(b); return html.slice(i, j); };
  const lineOf = (a) => { const i = html.indexOf(a); if (i < 0) throw new Error(a); return html.slice(i, html.indexOf('\n', i)); };
  const zone = between('const START = ', 'const $ = (s,el');
  const names = ['LEVELS', 'PHASES', 'MODULES', 'N3', 'N4', 'N2', 'SYL', 'UNITS', 'ANKI', 'KDECK', 'SORT', 'GLOSES'];
  const ctx = runInNewContext(`${zone}\n;({${names.join(',')}})`, { Date, Math, JSON, Set, Map, Object, Array, String, Number }, { timeout: 10000 });
  const ev = (line, name) => runInNewContext(`${line.replace(/^window\./, 'var ')}\n;${name}`, {}, { timeout: 10000 });
  return { ...ctx, JMV: ev(lineOf('window.JMV='), 'JMV'), ANKID: ev(lineOf('const ANKID='), 'ANKID'), KVG: ev(lineOf('const KVG='), 'KVG') };
}
