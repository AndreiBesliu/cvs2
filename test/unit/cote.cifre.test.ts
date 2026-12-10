import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mutariCifre, type CifraDesenata } from '../../src/model/cifreSuprapuse.ts';
import { desenCota, latimeText, STIL_IMPLICIT, type DesenCota } from '../../src/model/desenCota.ts';
import type { Cota } from '../../src/model/document.ts';

/**
 * Cifrele care s-ar suprapune (ADR 0331 §3, felia 10.4↑v), pe hârtie, cu stilul implicit (cifra de 3,5 mm, deasupra
 * liniei, baza la 0,3 × 3,5 = 1,05 mm). Cifra „20” are 2 × 0,6 × 3,5 = 4,2 mm; cutia ei, cu golul de 0,15 × 3,5 = 0,525 mm
 * de jur împrejur, are 5,25 mm. Pasul căutării e jumătate de înălțime, 1,75 mm.
 */
const S = STIL_IMPLICIT;
const liniara = (id: string, fel: string, a: [number, number], b: [number, number], d: number, text = '20', stil = S): CifraDesenata => {
  const c: Cota = { id, fel, puncte: [{ x: a[0], y: a[1] }, { x: b[0], y: b[1] }], linie: { d } };
  return { id, liniara: true, dc: desenCota(c, [{ x: a[0], y: a[1] }, { x: b[0], y: b[1] }], stil, text), text };
};
const aproape = (a: number, b: number, tol = 1e-9): boolean => Math.abs(a - b) <= tol;

test('desenCota cu mutare: cifra se mută pe linie, în sensul citirii; în linie, întreruperea o urmează', () => {
  const c: Cota = { id: 'c', fel: 'orizontala', puncte: [], linie: { d: -5 } };
  const p = [{ x: 0, y: 0 }, { x: 40, y: 0 }];
  const a = desenCota(c, p, S, '40')!, b = desenCota(c, p, S, '40', false, 6)!;
  assert.ok(aproape(b.text.p.x - a.text.p.x, 6) && aproape(b.text.p.y, a.text.p.y));
  const sIn = { ...S, loc: 'in-linie' as const };
  const ai = desenCota(c, p, sIn, '40')!, bi = desenCota(c, p, sIn, '40', false, 6)!;
  // Golul din linie: înainte între 20 ∓ (2,1 + 1,05); după, mutat cu 6.
  const gol = (d: DesenCota): [number, number] => [d.bucati[0]![1].x, d.bucati[1]![0].x];
  assert.deepEqual(gol(bi).map((x, k) => Math.round((x - gol(ai)[k]!) * 1e9) / 1e9), [6, 6]);
  // O verticală (în sus, citită de jos în sus): mutarea e pe y.
  const v: Cota = { id: 'v', fel: 'verticala', puncte: [], linie: { d: 5 } };
  const q = [{ x: 0, y: 0 }, { x: 0, y: 40 }];
  assert.ok(aproape(desenCota(v, q, S, '40', false, 6)!.text.p.y - desenCota(v, q, S, '40')!.text.p.y, 6));
});

test('cifrele care nu se ating rămân pe loc', () => {
  const m = mutariCifre([liniara('a', 'orizontala', [0, 0], [20, 0], -5), liniara('b', 'orizontala', [50, 0], [70, 0], -5)]);
  assert.equal(m.size, 0);
});

test('aceeași cifră de două ori: prima rămâne, a doua se mută cât să nu se mai atingă (cutia de 5,25 mm, în pași de 1,75)', () => {
  const m = mutariCifre([liniara('a', 'orizontala', [0, 0], [20, 0], -5), liniara('b', 'orizontala', [0, 0], [20, 0], -5)]);
  assert.equal(m.has('a'), false);
  const s = m.get('b')!;
  assert.ok(s >= 5.25 - 1e-9 && s <= 5.25 + 1.75 + 1e-9, String(s));
  assert.ok(Math.abs((s / 1.75) - Math.round(s / 1.75)) < 1e-9, 'un multiplu al pasului');
});

test('a treia, peste amândouă: merge în partea cealaltă (−), unde e loc mai aproape', () => {
  const trei = [0, 1, 2].map((k) => liniara(`c${k}`, 'orizontala', [0, 0], [20, 0], -5));
  const m = mutariCifre(trei);
  assert.ok(m.get('c1')! > 0);
  assert.ok(m.get('c2')! < 0);
  assert.ok(aproape(-m.get('c2')!, m.get('c1')!));
});

test('raza, diametrul, unghiul și lungimea nu se mută, dar țin locul pentru celelalte', () => {
  const raza = { ...liniara('r', 'orizontala', [0, 0], [20, 0], -5), liniara: false };
  const m = mutariCifre([liniara('a', 'orizontala', [0, 0], [20, 0], -5), raza]);
  assert.equal(m.size, 0);
  const m2 = mutariCifre([raza, liniara('a', 'orizontala', [0, 0], [20, 0], -5)]);
  assert.ok(m2.get('a')! > 0);
});

test('o verticală se mută pe y (în sus, sensul citirii)', () => {
  const m = mutariCifre([liniara('a', 'verticala', [0, 0], [0, 30], 5), liniara('b', 'verticala', [0, 0], [0, 30], 5)]);
  const s = m.get('b')!;
  assert.ok(s > 0);
  const c: Cota = { id: 'b', fel: 'verticala', puncte: [], linie: { d: 5 } };
  const pe = [{ x: 0, y: 0 }, { x: 0, y: 30 }];
  assert.ok(aproape(desenCota(c, pe, S, '20', false, s)!.text.p.y - desenCota(c, pe, S, '20')!.text.p.y, s));
});

test('fără loc pe linie (cel mult jumătate din lungime plus lățimea cifrei): rămâne pe loc', () => {
  // Linia de 2 mm, cu punctele la capete (săgețile de afară ar lungi linia): cel mult 1 + 4,2 = 5,2 mm, sub cei 5,25 ceruți.
  const p = { ...S, capete: 'punct' as const };
  const m = mutariCifre([liniara('a', 'orizontala', [0, 0], [2, 0], -5, '20', p), liniara('b', 'orizontala', [0, 0], [2, 0], -5, '20', p)]);
  assert.equal(m.has('b'), false);
  assert.ok(latimeText('20', 3.5) / 2 + 1 < 5.25);
});

test('o verticală desenată de sus în jos: cifra se mută în sensul citirii (în sus), iar locul ținut e cel desenat', () => {
  // A și B pe aceeași verticală, de la (0, 30) la (0, 0); R, o rază, ține locul cifrei lui A mutate în sus cu 5,25 mm.
  const a = liniara('a', 'verticala', [0, 30], [0, 0], 5), b = liniara('b', 'verticala', [0, 30], [0, 0], 5);
  const r = { ...liniara('r', 'verticala', [0, 35.25], [0, 5.25], 5), liniara: false };
  const m = mutariCifre([a, r, b]);
  // În sus e ocupat de R: B merge în jos.
  assert.ok(m.get('b')! < 0, String(m.get('b')));
});

test('o cifră fără loc rămâne și ține locul: cea de alături, care o atinge doar pe ea, se mută', () => {
  // A la x = 0 (linia −1…1), B la x = 1,5 (linia 0,5…2,5, fără loc: atinge A și nu poate ieși), C la x = 6,5 (linie lungă),
  // care o atinge doar pe B (cutiile: A −2,625…2,625, B −1,125…4,125, C 3,875…9,125).
  const p = { ...S, capete: 'punct' as const };
  const m = mutariCifre([
    liniara('a', 'orizontala', [-1, 0], [1, 0], -5, '20', p),
    liniara('b', 'orizontala', [0.5, 0], [2.5, 0], -5, '20', p),
    liniara('c', 'orizontala', [-13.5, 0], [26.5, 0], -5, '20', p),
  ]);
  assert.equal(m.has('b'), false);
  assert.ok(m.has('c'));
});
