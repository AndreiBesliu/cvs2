/**
 * Sursele extensiilor fără tipuri, la fel pe orice Node (felia 3.Bi). `stripTypeScriptTypes` (experimental) golește
 * comentariile din interiorul tipurilor păstrând pozițiile, dar nu la fel: Node 26.13 pune U+00A0 în locul unei litere de doi
 * octeți (ă, î, ș), Node 26.14 pune un spațiu. Amprenta pachetului Easy 3Draw (`js/atelier.js`) ieșea deci alta pe 26.14, iar
 * garda versiunilor bibliotecii cădea. `faraTipuri` scrie fiecare gol ca spațiu, deci aceeași ieșire pe oricare.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { faraTipuri, golurileCaSpatii } from '../../scripts/faraTipuri.ts';
import { scripturi } from '../../scripts/construieste-trenulet.ts';

const SURSA = 'type T = {\n  /** vălul și conturul */\n  a?: number };\nconst s = "vălul";\n';
// golurile cum le scrie fiecare Node: aceleași poziții (unități UTF-16), alt caracter în locul literelor de doi octeți
const gol = (litera: string): string => SURSA.slice(0, SURSA.indexOf('const')).replace(/[^\n]/g, (c) => (/[ăș]/.test(c) ? litera : ' '));
const IESIRE_2613 = gol('\u00a0') + SURSA.slice(SURSA.indexOf('const'));
const IESIRE_2614 = gol(' ') + SURSA.slice(SURSA.indexOf('const'));

test('golurile ies spații, oricare ar fi caracterul pus de Node: ieșirea lui 26.13 și a lui 26.14 devin aceeași', () => {
  assert.notEqual(IESIRE_2613, IESIRE_2614, 'martorul: cele două ieșiri diferă înainte');
  const a = golurileCaSpatii(SURSA, IESIRE_2613);
  assert.equal(a, golurileCaSpatii(SURSA, IESIRE_2614));
  assert.equal(a, IESIRE_2614);
  assert.equal(a.length, SURSA.length, 'pozițiile rămân ale sursei');
});

test('ce n-a fost golit rămâne neatins, și un U+00A0 dintr-un text', () => {
  const sursa = 'type U = number;\nconst t = "1\u00a0000";\n';
  const iesire = ' '.repeat(16) + sursa.slice(16);
  assert.equal(golurileCaSpatii(sursa, iesire), iesire);
});

test('o ieșire care nu doar golește e refuzată: altă lungime, sau alt caracter decât un gol', () => {
  assert.throws(() => golurileCaSpatii(SURSA, IESIRE_2614.slice(1)), /lungime/);
  assert.throws(() => golurileCaSpatii(SURSA, IESIRE_2614.replace('const', 'konst')), /gol/);
});

test('pe Node-ul de acum, faraTipuri dă ieșirea canonică: doar spații în locul tipurilor', () => {
  assert.equal(faraTipuri(SURSA), IESIRE_2614);
});

test('pachetul Easy 3Draw: niciun script construit nu are U+00A0 (sursele n-au, deci ar fi pus de golirea tipurilor)', () => {
  const s = scripturi();
  assert.ok(s.some((x) => x.nume === 'atelier.js'), 'atelierul e printre scripturi');
  for (const x of s) assert.ok(!x.text.includes('\u00a0'), x.nume);
});

test('sursele extensiilor n-au spații în afară de cel obișnuit (un U+00A0 golit nu s-ar putea deosebi de unul păstrat)', () => {
  const rau: string[] = [];
  const umbla = (d: string): void => {
    for (const n of readdirSync(d)) {
      const p = join(d, n);
      if (statSync(p).isDirectory()) { if (n !== 'vendor' && n !== 'node_modules') umbla(p); continue; }
      if (!/\.(ts|js)$/.test(n)) continue;
      if (/[\u00a0\u1680\u2000-\u200a\u202f\u205f\u3000]/.test(readFileSync(p, 'utf8'))) rau.push(p);
    }
  };
  umbla('extensii');
  assert.deepEqual(rau, [], 'scrie-le ca \\u00a0 în text');
});
