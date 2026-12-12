/**
 * Construcțiile omului printre cele gata (ADR 0346 §4; felia 3.Yd), pe funcțiile pure ale motorului Easy 3Draw:
 * - `sablonNou(lista, nume, piese, idNou)`: construcția aleasă devine un șablon, `{ id, nume, fisier }`, cu `fisier` chiar
 *   textul fișierului din ADR 0344 (`constructieInFisier`); numele e primul liber printre ale șabloanelor („Macara 2”); se
 *   refuză o construcție fără piese (`gol`), al 25-lea șablon (`multe`, cel mult `SABLOANE_MAX`) și unul care ar trece
 *   șabloanele de `SABLOANE_OCTETI_MAX` caractere (`mare`); lista primită nu se schimbă;
 * - `curataSabloane(x, idNou)`: șabloanele din stocare, doar cele care se pot citi (un obiect cu `fisier` text, nevid, cel
 *   mult cât un fișier de construcție), în ordine, cu id-urile unice și numele libere, cel mult `SABLOANE_MAX` și
 *   `SABLOANE_OCTETI_MAX` caractere în tot. Fișierul nu se citește aici: un șablon dintr-o versiune mai nouă rămâne, iar
 *   „Fă construcția” spune de ce nu se poate face.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { L } from './ajutor-plasa-lego.ts';

type Def = Record<string, unknown> & { tip: string };
type Piesa = { id: string; def: Def; x: number; y: number; z: number; rot: number; culoare: string;
  prins?: { de: string; a: number; b: number; unghi: number; alunec: number }; liber?: { m: number[]; t: number[] } };
type Sablon = { id: string; nume: string; fisier: string };
type Nou = { ok: true; lista: Sablon[]; sablon: Sablon } | { ok: false; motiv: string };
type Citita = { ok: true; nume: string; piese: Piesa[]; sarite: number } | { ok: false; motiv: string };
const Lm = L as unknown as {
  SABLOANE_MAX: number; SABLOANE_OCTETI_MAX: number; FISIER_CONSTRUCTIE_MAX: number;
  sablonNou(lista: readonly Sablon[], nume: string, piese: readonly Piesa[], idNou: () => string): Nou;
  curataSabloane(x: unknown, idNou: () => string): Sablon[];
  constructieInFisier(nume: string, piese: readonly Piesa[]): string;
  constructieDinFisier(text: string, idNou: () => string): Citita;
};
// motorul rulează în alt context (vm): copiile lui se compară după ce trec prin JSON
const copie = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
/** Id-uri noi, pe rând: s1, s2, … */
function iduri(): () => string { let n = 0; return () => `s${++n}`; }

const CARAMIDA: Def = { tip: 'caramida', celule: [[0, 0], [1, 0], [0, 1], [1, 1]], placi: 3, stifturi: true, fund: 'tuburi' };
const PLACA: Def = { tip: 'caramida', celule: [[0, 0], [1, 0]], placi: 1, stifturi: true, fund: 'tuburi' };
const PIESE: Piesa[] = [
  { id: 'c1', def: CARAMIDA, x: 0, y: 0, z: 0, rot: 0, culoare: '#c8322b' },
  { id: 'p1', def: PLACA, x: 2, y: 1, z: 3, rot: 1, culoare: '#1f5fbf', prins: { de: 'c1', a: 0, b: 4, unghi: 90, alunec: 0 } },
];
/** Un șablon oarecare, cu `n` caractere de fișier. */
const umplut = (id: string, n: number): Sablon => ({ id, nume: id, fisier: 'x'.repeat(n) });

test('sablonNou: construcția aleasă devine un șablon, cu fișierul din ADR 0344; înapoi, aceleași piese', () => {
  const r = Lm.sablonNou([], 'Macara', PIESE, iduri());
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.deepEqual(copie(r.sablon), { id: 's1', nume: 'Macara', fisier: Lm.constructieInFisier('Macara', PIESE) });
  assert.deepEqual(copie(r.lista), [copie(r.sablon)]);
  const c = Lm.constructieDinFisier(r.sablon.fisier, iduri());
  assert.equal(c.ok, true);
  if (c.ok) assert.deepEqual(copie(c.piese), PIESE);
});

test('sablonNou: numele e primul liber printre șabloane; cel gol sau numai spații e refuzat', () => {
  const unu = Lm.sablonNou([], '  Macara  ', PIESE, iduri());
  assert.ok(unu.ok);
  if (!unu.ok) return;
  assert.equal(unu.sablon.nume, 'Macara');
  const doi = Lm.sablonNou(unu.lista, 'macara', PIESE, () => 'b');
  assert.ok(doi.ok);
  if (!doi.ok) return;
  assert.deepEqual(copie(doi.lista.map((s) => s.nume)), ['Macara', 'macara 2']);
  // lista primită rămâne cum era
  assert.equal(unu.lista.length, 1);
  // un id nou care e deja al unui șablon e cerut din nou
  const q = ['b', 'c'], trei = Lm.sablonNou(doi.lista, 'Pod', PIESE, () => q.shift()!);
  assert.ok(trei.ok);
  if (trei.ok) assert.deepEqual(copie(trei.lista.map((x) => x.id)), ['s1', 'b', 'c']);
  assert.deepEqual(copie(Lm.sablonNou([], '   ', PIESE, iduri())), { ok: false, motiv: 'nume' });
});

test('sablonNou: refuză o construcție fără piese, al 25-lea șablon și unul care trece de margine', () => {
  assert.equal(Lm.SABLOANE_MAX, 24);
  assert.equal(Lm.SABLOANE_OCTETI_MAX, 2 * 1024 * 1024);
  assert.deepEqual(copie(Lm.sablonNou([], 'Gol', [], iduri())), { ok: false, motiv: 'gol' });
  const plina = Array.from({ length: 24 }, (_, k) => umplut(`t${k}`, 10));
  assert.deepEqual(copie(Lm.sablonNou(plina, 'Încă unul', PIESE, iduri())), { ok: false, motiv: 'multe' });
  assert.ok(Lm.sablonNou(plina.slice(1), 'Încă unul', PIESE, iduri()).ok);
  // aproape plin: fișierul nou nu mai încape (margina e pe toate șabloanele, împreună)
  const fisier = Lm.constructieInFisier('Încă unul', PIESE).length;
  const aproape = [umplut('mare', Lm.SABLOANE_OCTETI_MAX - fisier + 1)];
  assert.deepEqual(copie(Lm.sablonNou(aproape, 'Încă unul', PIESE, iduri())), { ok: false, motiv: 'mare' });
  assert.ok(Lm.sablonNou([umplut('mare', Lm.SABLOANE_OCTETI_MAX - fisier)], 'Încă unul', PIESE, iduri()).ok);
});

test('curataSabloane: din stocare, doar ce se poate citi, în ordine, cu id-urile unice și numele libere', () => {
  assert.deepEqual(copie(Lm.curataSabloane(undefined, iduri())), []);
  assert.deepEqual(copie(Lm.curataSabloane({ sabloane: [] }, iduri())), []);
  const f = Lm.constructieInFisier('A', PIESE);
  const stocat = [
    { id: 'a', nume: 'Macara', fisier: f },
    { id: 'lung', nume: 'Lung', fisier: 'x'.repeat(Lm.FISIER_CONSTRUCTIE_MAX + 1) },
    null, 7, 'text', { id: 'fara', nume: 'Fără fișier' }, { id: 'gol', nume: 'Gol', fisier: '' }, { id: 'nr', nume: 'Număr', fisier: 12 },
    { id: 'a', nume: 'Macara', fisier: f },
    { nume: '  Pod   cu  arce ', fisier: f },
    { id: 'x'.repeat(65), nume: 7, fisier: f },
  ];
  assert.deepEqual(copie(Lm.curataSabloane(stocat, iduri())), [
    { id: 'a', nume: 'Macara', fisier: f },
    { id: 's1', nume: 'Macara 2', fisier: f },
    { id: 's2', nume: 'Pod cu arce', fisier: f },
    // fără nume: „Construcția”, cum îl dă atelierul unei construcții fără nume
    { id: 's3', nume: 'Construcția', fisier: f },
  ]);
  // un fișier pe care motorul nu-l poate citi (alt format, altă versiune) rămâne: „Fă construcția” spune de ce nu se face
  assert.deepEqual(copie(Lm.curataSabloane([{ id: 'v9', nume: 'Din viitor', fisier: '{"format":"easy3draw-constructie","v":9}' }], iduri())).map((s) => s.id), ['v9']);
});

test('curataSabloane: cel mult 24 și cel mult 2 MB în tot; ce trece de ele rămâne afară, de la capăt', () => {
  const multe = Array.from({ length: 30 }, (_, k) => umplut(`t${k}`, 10));
  assert.deepEqual(copie(Lm.curataSabloane(multe, iduri()).map((s) => s.id)), multe.slice(0, 24).map((s) => s.id));
  const jumate = Lm.SABLOANE_OCTETI_MAX / 2;
  // c nu mai încape; d ar încăpea, dar rămâne și el afară (de la primul care nu încape)
  const grele = [umplut('a', jumate), umplut('b', jumate - 10), umplut('c', 20), umplut('d', 5)];
  assert.deepEqual(copie(Lm.curataSabloane(grele, iduri()).map((s) => s.id)), ['a', 'b']);
});
