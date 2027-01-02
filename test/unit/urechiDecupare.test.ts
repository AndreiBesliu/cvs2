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
 * - Un U cu fanta de 12,1 mm (felia 20.2↑a-4): benzile pereților se ating fără să se suprapună, deci urechile nu stau față în față.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { urechiDecupareBucla } from '../../src/cam/urechiDecupare.ts';
import { arc, LINIE, type Contur } from '../../src/geom/conturBaza.ts';
import { offsetInchis } from '../../src/geom/offset.ts';
import { punctLa } from '../../src/cam/parcurgere.ts';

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

/**
 * Drumul frezei în jurul unui U cu doi dinți de 5 mm, lungi `lung`, și fanta de 12,1 mm între ei (baza de 4 mm), mutat cu
 * (150, 150): în fantă, axele celor două treceri stau la 6,1 mm, deci benzile lor (R de o parte și de alta) nu se suprapun, dar
 * se ating pe grilă (golul de 0,1 mm e sub o celulă). Lemnul a două urechi față în față, pe pereții fantei, se unește prin
 * benzile alăturate (recenzia lui 20.2↑a-3: unirea căutată doar prin banda urechii nu vede două benzi alăturate care nu se
 * suprapun). Palierele a două urechi de pe pereți diferiți nu stau față în față: |Δy| ≥ W + 2 (cu câte un milimetru de flanc).
 */
function uFanta121(lung: number): Contur {
  const w = 12.1;
  const piesa = poligon(([[0, 0], [10 + w, 0], [10 + w, lung], [5 + w, lung], [5 + w, 4], [5, 4], [5, lung], [0, lung]] as const).map(([x, y]) => [150 + x, 150 + y] as const));
  const o = offsetInchis(piesa, R);
  if (!o.ok) assert.fail(o.motiv);
  return o.contururi[0]!;
}
for (const lung of [24, 40]) {
  for (const n of [6, 8, 10]) {
    test(`U-ul cu fanta de 12,1 mm, dinții de ${lung} mm, ${n} urechi: nicio pereche față în față pe pereții fantei`, () => {
      const c = uFanta121(lung);
      const r = urechiDecupareBucla(c, 'urcare', fundTotLegat300(), D, R, W, n, CEL, false);
      const xSt = 158, xDr = 150 + 5 + 12.1 - 3, st: number[] = [], dr: number[] = [];
      for (const s of r.centre) {
        const q = punctLa(c, s)?.p;
        if (!q || q.y <= 157.5) continue;
        if (Math.abs(q.x - xSt) < 0.01) st.push(q.y);
        if (Math.abs(q.x - xDr) < 0.01) dr.push(q.y);
      }
      for (const a of st) for (const b of dr) assert.ok(Math.abs(a - b) >= W + 2, `urechi față în față în fantă: y ${a.toFixed(2)} și ${b.toFixed(2)}`);
    });
  }
}

/** Fundul foii 300 × 300 mm, tot lemn legat (piesele de la (150, 150)). */
function fundTotLegat300(): { readonly s: Uint8Array; readonly nx: number; readonly ny: number; readonly celula: number } {
  const nx = Math.ceil(300 / CEL), ny = nx;
  return { s: new Uint8Array(nx * ny).fill(2), nx, ny, celula: CEL };
}
