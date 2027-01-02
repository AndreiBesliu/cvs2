/**
 * Judecata urechilor decupării 3D pe drumul frezei (felia 20.2↑a-3, ADR 0352 §3, `src/cam/urechiDecupare.ts`), singură: pe un
 * fund al foii tot cu lemn legat (deci fără paza lemnului legat, ca să se vadă doar judecata punții), pe drumuri scrise aici.
 *
 * - Drumul unui U cu fanta de 8 mm, freza Ø6: în fantă, axele celor două treceri stau la 2 mm, deci puntea unei urechi de acolo
 *   n-are peretele dinspre deșeu (trecerea cealaltă îl taie) și iese sub aria cerută. Nicio ureche în fantă, oricâte se cer.
 * - Două urechi nu-și unesc puntea: dacă palierele lor stau în plan la mai puțin de 2R, drumul de pe buclă dintre ele e cel drept
 *   (pe o latură, drumul de jos dintre ele le desparte); la gura fantei, nu.
 * - Golul pe buclă dintre două urechi vecine e cel puțin W / 0,9 (refuzul lucrării la locuri alese, `urecheCareNuIncape`).
 * - Un cerc din două arce (drumul în jurul unui disc): locurile la distanțe egale, toate.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { urechiDecupareBucla } from '../../src/cam/urechiDecupare.ts';
import { arc, LINIE, type Contur } from '../../src/geom/conturBaza.ts';

const R = 3, D = 6, W = 8, CEL = 0.25;

/** Fundul foii 200 × 200 mm, tot lemn legat de marginea ei. */
function fundTotLegat(): { readonly s: Uint8Array; readonly nx: number; readonly ny: number; readonly celula: number } {
  const nx = Math.ceil(200 / CEL), ny = nx;
  return { s: new Uint8Array(nx * ny).fill(2), nx, ny, celula: CEL };
}

const poligon = (p: ReadonlyArray<readonly [number, number]>): Contur => ({ inchis: true, varfuri: p.map(([x, y]) => ({ p: { x, y }, s: LINIE })) });

/**
 * Axa frezei (raza 3) în jurul U-ului [0, 24] × [0, 22] cu fanta [8, 16] × [5, 22], mutat cu (50, 50), în sensul orar (urcare,
 * cu piesa la dreapta): colțurile convexe ca vârfuri (drumul adevărat le ocolește cu un arc; aici nu contează). Fanta, pe axe:
 * x ∈ [61, 63], y ∈ [58, 75].
 */
const U: Contur = poligon([
  [47, 47], [47, 75], [61, 75], [61, 58], [63, 58], [63, 75], [77, 75], [77, 47],
]);

/** Punctele buclei la lungimea s (pe segmente drepte), ca să judecăm locurile date de lucrare. */
function punct(c: Contur, s: number): { readonly x: number; readonly y: number } {
  const v = c.varfuri, n = v.length;
  const L = v.map((a, i) => Math.hypot(v[(i + 1) % n]!.p.x - a.p.x, v[(i + 1) % n]!.p.y - a.p.y));
  const P = L.reduce((a, b) => a + b, 0);
  let r = ((s % P) + P) % P;
  for (let i = 0; i < n; i++) {
    if (r <= L[i]! || i === n - 1) {
      const a = v[i]!.p, b = v[(i + 1) % n]!.p, f = L[i]! > 0 ? Math.min(1, r / L[i]!) : 0;
      return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
    }
    r -= L[i]!;
  }
  return v[0]!.p;
}
const lungime = (c: Contur): number => c.varfuri.reduce((t, a, i, v) => t + Math.hypot(v[(i + 1) % v.length]!.p.x - a.p.x, v[(i + 1) % v.length]!.p.y - a.p.y), 0);
const palier = (c: Contur, s: number): Array<{ readonly x: number; readonly y: number }> => Array.from({ length: 33 }, (_, k) => punct(c, s - W / 2 + (W * k) / 32));
const inFanta = (q: { readonly x: number; readonly y: number }): boolean => q.x > 61 - 1e-6 && q.x < 63 + 1e-6 && q.y < 75 - 1e-6;

// Pe fundul tot legat, fiecare loc din fantă se judecă pe grilă (pe o decupare adevărată, lemnul tăiat din fantă le scoate
// dinainte): câte un caz pe număr, cu și fără locurile egale, ca proba să rămână scurtă.
for (const [n, cuEgale] of [[2, true], [4, false], [5, true], [6, false]] as const) {
  test(`U-ul cu fanta de 8 mm, ${n} urechi${cuEgale ? '' : ' (cu intrări)'}: nicio punte în fantă, niciuna unită cu alta, golurile cel puțin W / 0,9`, () => {
    const r = urechiDecupareBucla(U, 'urcare', fundTotLegat(), D, R, W, n, CEL, cuEgale);
    const P = lungime(U);
    assert.ok(r.cate >= 1, 'măcar o ureche');
    const c = [...r.centre].sort((a, b) => a - b);
    for (const s of c) assert.ok(!palier(U, s).some(inFanta), `urechea de la ${s.toFixed(2)} are palierul în fantă`);
    // Golul pe buclă, între centrele vecine (de jur împrejur).
    for (let k = 0; k < c.length && c.length > 1; k++) {
      const g = k === c.length - 1 ? c[0]! + P - c[k]! : c[k + 1]! - c[k]!;
      assert.ok(W <= 0.9 * g + 1e-9, `golul ${g.toFixed(3)} dintre urechile ${k} și ${(k + 1) % c.length} e sub W / 0,9`);
    }
    // Palierele apropiate în plan sunt vecine pe o latură dreaptă: drumul dintre ele, cât distanța lor.
    for (let a = 0; a < c.length; a++) {
      for (let b = a + 1; b < c.length; b++) {
        const pa = palier(U, c[a]!), pb = palier(U, c[b]!);
        let d = Infinity;
        for (const p of pa) for (const q of pb) d = Math.min(d, Math.hypot(p.x - q.x, p.y - q.y));
        if (d >= 2 * R) continue;
        const g = Math.min(Math.abs(c[b]! - c[a]!), P - Math.abs(c[b]! - c[a]!)) - W;
        assert.ok(g <= d + 0.5, `urechile de la ${c[a]!.toFixed(2)} și ${c[b]!.toFixed(2)}: la ${d.toFixed(2)} mm în plan, dar ${g.toFixed(2)} mm pe drum (unite)`);
      }
    }
  });
}

test('U-ul, 2 urechi la distanțe egale pornite în fantă: locurile egale se judecă (una cade în fantă), deci altele', () => {
  // Bucla pornită la intrarea în fantă: (k + ½)·P / 2 cade în fantă pentru k = 0.
  const v = U.varfuri, i = v.findIndex((a) => a.p.x === 61 && a.p.y === 75);
  const pornita: Contur = { inchis: true, varfuri: [...v.slice(i), ...v.slice(0, i)] };
  const P = lungime(pornita);
  assert.ok(palier(pornita, P / 4).some(inFanta) || palier(pornita, (3 * P) / 4).some(inFanta), 'proba: un loc egal cade în fantă');
  const r = urechiDecupareBucla(pornita, 'urcare', fundTotLegat(), D, R, W, 2, CEL, true);
  assert.equal(r.egale, false);
  assert.equal(r.cate, 2);
  for (const s of r.centre) assert.ok(!palier(pornita, s).some(inFanta), `urechea de la ${s.toFixed(2)} are palierul în fantă`);
});

test('un cerc din două arce (drumul în jurul unui disc Ø14): locurile la distanțe egale, toate', () => {
  const cerc: Contur = { inchis: true, varfuri: [{ p: { x: 110, y: 100 }, s: arc(-1) }, { p: { x: 90, y: 100 }, s: arc(-1) }] };
  for (const n of [2, 3, 4, 6]) {
    const r = urechiDecupareBucla(cerc, 'urcare', fundTotLegat(), D, R, W, n, CEL, true);
    assert.equal(r.cate, n, `${n} urechi`);
    assert.equal(r.egale, true, `${n} urechi, la distanțe egale`);
  }
});
