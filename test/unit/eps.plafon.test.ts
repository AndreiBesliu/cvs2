/**
 * Plafoanele cititorului EPS (felia 3.Bx): un fișier fără bucle, cu proceduri sau cu operații pe tablouri mari, se oprește cu
 * refuz în loc să ocupe toată memoria sau să țină fila; sub plafon se citește ca înainte.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { citesteEps } from '../../src/io/eps.ts';

const eps = (corp: string): Uint8Array => Uint8Array.from(
  `%!PS-Adobe-3.0 EPSF-3.0\n%%BoundingBox: 0 0 100 100\n%%EndComments\n${corp}\nshowpage\n%%EOF\n`, (c) => c.charCodeAt(0));
const PATRAT = '0 0 moveto 10 0 lineto 10 10 lineto closepath stroke';

function verdict(corp: string): string {
  const t = performance.now();
  const r = citesteEps(eps(corp));
  // O margine de timp largă, pentru o mașină încărcată: plafoanele sunt pe unități, nu pe ceas.
  assert.ok(performance.now() - t < 60_000);
  return r.ok ? 'ok' : `${r.cod} ${r.detaliu ?? ''}`.trim();
}
const repeta = (s: string, n: number): string => `${s} `.repeat(n);
const PEST = 'plafon operatii';

test('tablouri și șiruri mari făcute unul după altul: refuz; sub plafon, desenul se citește', () => {
  assert.equal(verdict(`/a { 100000 string pop 100000 array pop } def ${repeta('a', 40)} ${PATRAT}`), 'ok');
  assert.equal(verdict(`/a { 1000000 string pop } def ${repeta('a', 25)} ${PATRAT}`), PEST);
  assert.equal(verdict(`/a { 1000000 array pop } def ${repeta('a', 25)} ${PATRAT}`), PEST);
});

test('operațiile liniare pe stiva și tablouri mari se numără la elemente', () => {
  const stiva = '500000 array aload pop';
  assert.equal(verdict(`${stiva} 500000 1 roll clear ${PATRAT}`), 'ok');
  assert.equal(verdict(`${stiva} /r { 500000 1 roll } def ${repeta('r', 40)}`), PEST);
  assert.equal(verdict(`[ ${stiva} ] /a exch def ${repeta('a 0 500000 getinterval pop', 40)}`), PEST);
  assert.equal(verdict(`mark ${stiva} /c { counttomark pop } def ${repeta('c', 40)}`), PEST);
  assert.equal(verdict(`/p 500000 array def /t { p aload astore pop } def ${repeta('t', 30)}`), PEST);
  assert.equal(verdict(`/p [ 300000 array aload pop ] def /t { p p copy pop } def ${repeta('t', 70)}`), PEST);
  assert.equal(verdict(`/p { ${repeta('x', 200_000)}} def /b { /p load bind pop } def ${repeta('b', 120)}`), PEST);
  assert.equal(verdict(`/k { 400000 array aload pop 400000 copy clear } def ${repeta('k', 20)}`), PEST);
  assert.equal(verdict(`/s 1000000 string def /e { s s eq pop } def ${repeta('e', 11)}`), PEST);
  assert.equal(verdict(`/s 1000000 string def /e { s s gt pop } def ${repeta('e', 11)}`), PEST);
  assert.equal(verdict(`/s 1000000 string def /e { s cvn pop } def ${repeta('e', 21)}`), PEST);
  assert.equal(verdict(`/s 1000000 string def /t 1000000 string def /e { s t cvs pop } def ${repeta('e', 21)}`), PEST);
  assert.equal(verdict(`/s 1000000 string def /e { s 0 s putinterval } def ${repeta('e', 21)}`), PEST);
  assert.equal(verdict(`/f { /x filter } def currentfile ${repeta('f', 7000)} pop`), PEST);
});

test('dicționarele deschise au plafon', () => {
  assert.equal(verdict(`/x { userdict begin } def ${repeta('x', 90)} ${PATRAT}`), 'ok');
  assert.equal(verdict(`/x { userdict begin } def ${repeta('x', 101)} ${PATRAT}`), 'ps limitcheck: dictstack');
});

test('subcăile unei căi au plafon (și cele goale), iar copiile ei la gsave se numără', () => {
  const m = '/m { 0 0 moveto } def /h { closepath } def';
  assert.equal(verdict(`${m} ${repeta('m', 100_000)} newpath ${PATRAT}`), 'ok');
  assert.equal(verdict(`${m} ${repeta('m', 1_000_001)}`), 'ps limitcheck: cale');
  assert.equal(verdict(`${m} 0 0 moveto ${repeta('h', 1_000_001)}`), 'ps limitcheck: cale');
  assert.equal(verdict(`${m} ${repeta('m', 100_000)} ${repeta('gsave', 300)}`), PEST);
  assert.equal(verdict(`${m} ${repeta('m', 100_000)} ${repeta('clip', 250)}`), PEST);
});

test('literalele din proceduri și căutările prin multe dicționare se numără', () => {
  // 100 000 de numere într-o procedură, chemată de 2^8 ori: 25 de milioane de elemente fără niciun operator numărat.
  const proc = (k: number, niveluri: number): string => `/p0 { ${repeta('1', k)}clear } def ` + Array.from({ length: niveluri },
    (_, i) => `/p${i + 1} { p${i} p${i} } def `).join('') + `p${niveluri}`;
  assert.equal(verdict(`${proc(100_000, 8)} ${PATRAT}`), PEST);
  assert.equal(verdict(`${proc(1000, 3)} ${PATRAT}`), 'ok');
  // Cu 90 de dicționare deschise, `pop` (din cel de sistem) se caută prin toate: 2^19 chemări sunt peste plafon.
  const adanc = (d: number): string => `${repeta('1 dict begin', d)} /p0 { 0 pop } def `
    + Array.from({ length: 19 }, (_, i) => `/p${i + 1} { p${i} p${i} } def `).join('') + 'p19';
  const t = performance.now();
  assert.equal(verdict(`${adanc(90)} ${PATRAT}`), PEST);
  assert.ok(performance.now() - t < 5000);
  assert.equal(verdict(`${adanc(0)} ${PATRAT}`), 'ok');
});

test('gsave copiază calea curentă: copiile au greutatea lor în plafon', () => {
  // 100 000 de subcăi goale, apoi copii: fiecare subcale copiată ține un obiect și un tablou.
  const cale = repeta('1 1 moveto', 100_000);
  const copii = (n: number): string => `${cale} ${repeta('gsave grestore', n)}${PATRAT}`;
  assert.equal(verdict(copii(5)), 'ok');
  assert.equal(verdict(copii(20)), PEST);
});

test('gsave: vârfurile copiate cântăresc și ele', () => {
  // 100 000 de vârfuri copiate de 4 ori = 400 000 de operații; restul bugetului, umplut până aproape de prag.
  const corp = (umplutura: number): string =>
    `/a { 1000000 array pop } def /b { 1000 array pop } def ${repeta('a', 19)}${repeta('b', umplutura)}`
    + `0 0 moveto ${repeta('1 1 lineto 0 0 lineto', 50_000)}${repeta('gsave', 4)}newpath ${PATRAT}`;
  assert.equal(verdict(corp(400)), 'ok');
  assert.equal(verdict(corp(700)), PEST);
});
