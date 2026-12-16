/**
 * Placa feliilor (placa 21; `docs/etape/placa-21.md`, felia 21.C↑d-2, ADR 0394): fiecare cotă a fișei, prezisă de oracolul
 * independent al simulării (`test/oracles/simulare.ts`) pe exportul de acum, față de valoarea pe hârtie. Modelul e cupola din
 * generator (un elipsoid de rotație cu raza bazei 20 și înălțimea 54), tăiată în trei felii de 18 pe MDF 18; pe fiecare foaie,
 * T1 (degroșarea, plata Ø6), T2 (finisarea, bila Ø6), apoi T1 (găurile de centrare și conturul feliei, prin foaie, cu urechi).
 * Pe hârtie (z(d) = 54 · √(1 − (d / 20)²)):
 * - felia k ține z ∈ [18(k − 1), 18k], cu fața plăcii la 18k: platoul ei de la față are raza r(18k) (18,856 la felia 1, 14,907
 *   la felia 2; felia 3 se termină în vârf), iar fundul ei, raza r(18(k − 1)) (20; 18,856; 14,907): fundul feliei de deasupra
 *   e platoul celei de dedesubt;
 * - CAM-ul lucrează pe câmpul conservativ al rețelei, la celula de 0,25 (ADR 0350 §4): nu intră niciodată sub model, iar pe
 *   pantele mari lasă lemn peste el; de aceea platoul iese ceva mai lat decât pe hârtie, iar fundul feliei de deasupra (conturul
 *   ei, din urma pe aceeași grilă) încape pe el, cu o treaptă de câteva zecimi pe fiecare parte;
 * - pielea: degroșarea și finisarea merg până la 17,5 (0,5 mm de lemn sub fund), conturul și găurile, prin foaie (18).
 * Nimic din fișă nu se poate dovedi fără mașină: lemnul de pe pereți, treptele de la lipituri, alinierea pe dibluri, timpul.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROFIL_GRBL_11H } from '../../src/ir/masini/grbl11h.ts';
import { estimeazaTimp } from '../../src/sim/timp.ts';
import { judeca, type GrilaOracol, type SculaOracol } from '../oracles/simulare.ts';
import { clExact, coborariRepeziO, IndexO, materialSecventaO, pasiDinGcodeO } from '../oracles/relief3d.ts';
import './limbi.ts';
import { CUPOLA, documentPlaca21, FOAIA, fisierePlaca21, inaltime, retea } from '../placi/placa-21/genereaza.ts';

// Pe exportul proaspăt, ca la plăcile 11 și 18: o schimbare în generator sau în CAM cade pe cote, nu doar pe octeți (fișierele
// de aur le judecă `placa21.aur.test.ts`).
const F = await fisierePlaca21();
/** Pe felie: degroșarea (T1), finisarea (T2), găurile și conturul (T1). */
const FELII = [1, 2, 3].map((k) => F.filter((f) => f.felia === k).map((f) => f.text) as [string, string, string]);
const PLATA: SculaOracol = { tip: 'plata', diametru: 6 };
const BILA: SculaOracol = { tip: 'bila', diametru: 6 };
const T = 18, PIELE = 0.5, H = CUPOLA.inaltime, R0 = CUPOLA.raza;
const CX = CUPOLA.x + R0, CY = CUPOLA.y + R0;
/** Raza la care cupola are înălțimea z, pe hârtie. */
const raza = (z: number): number => R0 * Math.sqrt(1 - (z / H) ** 2);
/** Rețeaua, pe foaie (centrul în (CX, CY)), și înălțimea ei exactă sub un punct. */
const RETEA = new IndexO(Float64Array.from(retea(), (v, i) => (i % 3 === 2 ? v : v + (i % 3 === 0 ? CUPOLA.x : CUPOLA.y))), 2);
const PUNCT = { fel: 'plata' as const, R: 1e-6 };
const hRetea = (x: number, y: number): number => Math.max(0, clExact(RETEA, PUNCT, x, y));
/** Modelul feliei k (1…3) în coordonatele foii ei: Z sub fața plăcii, cu fundul cel mult cât adâncimea (pielea). */
const modelFelie = (k: number, h: number): number => Math.max(Math.min(Math.max(h, T * (k - 1)), T * k) - T * k, -(T - PIELE));

/** Lemnul după toate fișierele unei felii (minimul celor trei), pe o fereastră. */
function lemn(k: number, g: GrilaOracol, div = 2): { readonly z: Float64Array; readonly nx: number; readonly ny: number; readonly marja: number } {
  const [t1, t2, t3] = FELII[k - 1]!;
  const a = judeca(t1, g, PLATA, { div }), b = judeca(t2, g, BILA, { div }), c = judeca(t3, g, PLATA, { div });
  return { z: a.z.map((v, i) => Math.min(v, b.z[i]!, c.z[i]!)), nx: a.nx, ny: a.ny, marja: Math.max(a.marja, b.marja, c.marja) };
}
/** Profilul pe un rând (pe X, prin centru) sau pe o coloană (pe Y), la 0,05 mm. */
function profil(k: number, peX: boolean): { readonly z: Float64Array; readonly x0: number } {
  const g: GrilaOracol = peX
    ? { x0: CX - 30, y0: CY - 0.025, latime: 60, inaltime: 0.05, celula: 0.05 }
    : { x0: CX - 0.025, y0: CY - 30, latime: 0.05, inaltime: 60, celula: 0.05 };
  return { z: lemn(k, g, 1).z, x0: -30 };
}
/** Lățimea în jurul centrului (indicele din mijloc) unde lemnul îndeplinește condiția, pe profil. */
function latime(p: { readonly z: Float64Array }, cond: (z: number) => boolean): number {
  const m = Math.floor(p.z.length / 2);
  let a = m, b = m;
  while (a > 0 && cond(p.z[a - 1]!)) a--;
  while (b < p.z.length - 1 && cond(p.z[b + 1]!)) b++;
  return (b - a + 1) * 0.05;
}
const PLATOU = (z: number): boolean => z > -0.005;
const PIESA = (z: number): boolean => z > -T + 0.01;

/** Ce spune fișa: platoul de la față și fundul (conturul), pe X și pe Y, prezise de oracol (mm). */
export const COTE_21 = [
  { felia: 1, platou: [38.5, 38.0], fund: [40.0, 40.0] },
  { felia: 2, platou: [30.6, 30.0], fund: [37.9, 37.9] },
  { felia: 3, platou: null, fund: [30.1, 30.1] },
] as const;

test('pe hârtie: trei felii de 18 pe MDF 18; razele platourilor 18,856 și 14,907; documentul le are în ordine', async () => {
  assert.ok(Math.abs(raza(18) - 18.856) < 5e-4 && Math.abs(raza(36) - 14.907) < 5e-4);
  const { doc, foi } = await documentPlaca21();
  assert.equal(foi.length, 3);
  for (const [k, id] of foi.entries()) {
    const f = doc.foi.find((q) => q.id === id)!;
    assert.deepEqual(f.stoc, { latime: FOAIA.latime, inaltime: FOAIA.inaltime, grosime: T });
    const p = doc.piese.find((q) => q.id === f.instante[0]!.piesa)!;
    const m = p.radacina.tip === 'grup' ? p.radacina.copii.find((e) => e.tip === 'element' && e.forma.tip === 'model') : undefined;
    assert.ok(m && m.tip === 'element' && m.forma.tip === 'model');
    assert.deepEqual(m.forma.felie, { jos: T * k, sus: T * (k + 1) });
  }
});

for (const c of COTE_21) {
  test(`felia ${c.felia}: ${c.platou ? `platoul de la față Ø${c.platou[0]}, ` : ''}fundul (conturul) Ø${c.fund[0]}, pe X și pe Y; niciunul mai mic decât pe hârtie`, () => {
    for (const [q, peX] of [[0, true], [1, false]] as const) {
      const p = profil(c.felia, peX);
      const fund = latime(p, PIESA);
      assert.ok(Math.abs(fund - c.fund[q]) < 0.06, `felia ${c.felia}, ${peX ? 'X' : 'Y'}: fundul Ø${fund.toFixed(2)}`);
      assert.ok(fund >= 2 * raza(T * (c.felia - 1)) - 0.06, `fundul sub hârtie: Ø${fund}`);
      if (c.platou) {
        const pl = latime(p, PLATOU);
        assert.ok(Math.abs(pl - c.platou[q]) < 0.06, `felia ${c.felia}, ${peX ? 'X' : 'Y'}: platoul Ø${pl.toFixed(2)}`);
        assert.ok(pl >= 2 * raza(T * c.felia), `platoul sub hârtie: Ø${pl}`);
      }
    }
  });
}

test('lipite: fundul fiecărei felii stă pe platoul celei de dedesubt, cu o treaptă de cel mult 0,3 mm pe o parte', () => {
  for (const k of [1, 2]) {
    const jos = COTE_21[k - 1]!.platou!, sus = COTE_21[k]!.fund;
    for (const q of [0, 1]) {
      const treapta = (jos[q]! - sus[q]!) / 2;
      // Pe Y, felia 3 iese cu 0,05 peste platoul feliei 2 (o celulă a profilului): sub el, peretele feliei 2 coboară spre în afară.
      assert.ok(treapta >= -0.06 && treapta <= 0.31, `între felia ${k} și ${k + 1}: ${treapta}`);
    }
  }
});

/** Punctele de măsurat pe cupolă, pe rândul prin centru (Y = 45): adâncimea sub față, prezisă și pe hârtie. */
export const PUNCTE_21 = [
  { felia: 2, x: 29, prezis: -1.82 }, { felia: 3, x: 35, prezis: -6.47 }, { felia: 3, x: 40, prezis: -1.37 }, { felia: 3, x: 45, prezis: 0 },
] as const;

test('pe cupolă: adâncimile de măsurat (pe rândul prin centru), niciuna sub model; lemnul peste model, cât spune fișa', () => {
  for (const p of PUNCTE_21) {
    const g: GrilaOracol = { x0: p.x - 0.025, y0: CY - 0.025, latime: 0.05, inaltime: 0.05, celula: 0.05 };
    const z = lemn(p.felia, g, 1).z[0]!;
    assert.ok(Math.abs(z - p.prezis) < 0.015, `felia ${p.felia}, x ${p.x}: ${z}`);
    const m = modelFelie(p.felia, hRetea(p.x, CY));
    assert.ok(z >= m - 0.002, `felia ${p.felia}, x ${p.x}: ${z} sub model (${m})`);
    // Pe hârtie (elipsoidul neted), cu fațetele rețelei.
    const hartie = modelFelie(p.felia, inaltime(Math.abs(p.x - CX)));
    assert.ok(Math.abs(m - hartie) < 0.02, `rețeaua față de hârtie: ${m} / ${hartie}`);
  }
});

test('pielea, găurile, urechile: 0,5 mm sub fund dincolo de fantă; găurile Ø6 prin foaie, la (14, 14) și (76, 76); patru urechi de 2 mm, legate de foaie', () => {
  let pieleJudecata = 0;
  for (const k of [1, 2, 3]) {
    const g: GrilaOracol = { x0: 0, y0: 0, latime: FOAIA.latime, inaltime: FOAIA.inaltime, celula: 0.25 };
    const l = lemn(k, g);
    const la = (x: number, y: number): number => l.z[Math.floor(y / 0.25) * l.nx + Math.floor(x / 0.25)]!;
    // Culoarele urechilor (felia 21.C↑e): urechile stau pe diagonale, deci colțurile cutiei modelului, în afara conturului și a
    // fantei lui, sunt pe culoarul care leagă urechea de foaia întreagă: lemnul e la vârful urechii (−16), nu la piele.
    for (const [x, y] of [[25.2, 25.2], [64.8, 25.2], [25.2, 64.8], [64.8, 64.8]] as const) {
      const v = la(x, y);
      assert.ok(v >= -T + 2 - 0.002 && v <= -T + 2 + 0.12, `felia ${k}, colțul (${x}, ${y}): ${v}`);
    }
    // Pielea: pe axe, chiar dincolo de fanta conturului, unde degroșarea și finisarea mai trec (cutia plus raza frezei, deci
    // doar la felia 3, cea îngustă).
    const rp = COTE_21[k - 1]!.fund[0] / 2 + 6.5;
    if (rp < 22) {
      for (const [x, y] of [[CX + rp, CY], [CX - rp, CY], [CX, CY + rp], [CX, CY - rp]] as const) {
        const v = la(x, y);
        assert.ok(v >= -T + PIELE - 0.002 && v <= -T + PIELE + 0.12, `felia ${k}, pielea la (${x}, ${y}): ${v}`);
      }
      pieleJudecata++;
    }
    // Găurile: prin foaie până la 2,9 de centru, fața la 3,2.
    for (const [x, y] of [[14, 14], [76, 76]] as const) {
      for (let a = 0; a < 360; a += 30) {
        const u = (a * Math.PI) / 180;
        assert.ok(la(x + 2.8 * Math.cos(u), y + 2.8 * Math.sin(u)) <= -T + 1e-9, `felia ${k}, gaura (${x}, ${y}), unghiul ${a}`);
        assert.equal(la(x + 3.3 * Math.cos(u), y + 3.3 * Math.sin(u)), 0, `felia ${k}, lângă gaura (${x}, ${y})`);
      }
    }
    // Urechile: pe cercul din mijlocul fantei conturului (fundul feliei + 3), patru arce rămase, restul prin foaie. Degroșarea și
    // finisarea feliei nu ating locurile urechilor (ADR 0394, întrebarea 7, a; felia 21.C↑e), deci fiecare ureche are cei 2 mm ai
    // conturului (vârful la −16), nu doar pielea (0,5): pe miezul fiecăreia (mijlocul arcului), lemnul stă la −16.
    const rf = COTE_21[k - 1]!.fund[0] / 2 + 3;
    const arce: { a0: number; a1: number; sus: number }[] = [];
    let prev = false;
    for (let a = 0; a <= 360; a += 0.25) {
      const u = (a * Math.PI) / 180, v = la(CX + rf * Math.cos(u), CY + rf * Math.sin(u));
      const e = v > -T + 0.01;
      if (e && !prev) arce.push({ a0: a, a1: a, sus: v });
      if (e) { const x = arce[arce.length - 1]!; x.a1 = a; x.sus = Math.max(x.sus, v); }
      prev = e;
    }
    // Un arc tăiat de 0° e același cu cel de la 360°.
    if (arce.length > 1 && arce[0]!.a0 === 0 && arce[arce.length - 1]!.a1 === 360) {
      const u = arce.pop()!;
      arce[0] = { a0: u.a0 - 360, a1: arce[0]!.a1, sus: Math.max(u.sus, arce[0]!.sus) };
    }
    assert.equal(arce.length, 4, `felia ${k}: ${arce.length} urechi`);
    for (const x of arce) {
      assert.ok(Math.abs(x.sus - (-T + 2)) < 0.002, `felia ${k}: urechea de la ${x.a0}°, cel mai sus la ${x.sus}`);
      const m = ((x.a0 + x.a1) / 2 * Math.PI) / 180, v = la(CX + rf * Math.cos(m), CY + rf * Math.sin(m));
      assert.ok(Math.abs(v - (-T + 2)) < 0.002, `felia ${k}: miezul urechii de la ${x.a0}° la ${v}`);
      // Puntea pe toată lățimea fantei (6 mm): nimic sub vârful urechii, nici pe marginile ei, nu doar în miez (spre piesă,
      // peretele cupolei poate sta mai sus). Pe drumul conturului, palierul are 8 mm, dar freza de pe flancuri îi roade capetele cu
      // raza ei (ADR 0028), deci vârful plat al urechii are 8 − 6 = 2 mm în lung: acolo se judecă, la ±0,5.
      for (const lung of [-0.5, 0, 0.5]) {
        for (const lat of [-2.9, 0, 2.9]) {
          const a = m + lung / rf, r = rf + lat, w = la(CX + r * Math.cos(a), CY + r * Math.sin(a));
          assert.ok(w >= -T + 2 - 0.002, `felia ${k}: puntea urechii de la ${x.a0}°, la ${lung} în lung și ${lat} în lat: ${w}`);
        }
      }
    }
    // Nimic sub fundul plăcii (fără supracursă).
    let min = 0;
    for (const v of l.z) min = Math.min(min, v);
    assert.ok(min >= -T - 1e-9, `felia ${k}: sub fundul plăcii, ${min}`);
  }
  assert.ok(pieleJudecata > 0, 'pielea nu s-a judecat pe nicio felie');
});

test('nicăieri sub model, pe fiecare felie (la 0,25 mm, în piesă); lipite, nicăieri sub cupolă', () => {
  const g: GrilaOracol = { x0: CX - R0, y0: CY - R0, latime: 2 * R0, inaltime: 2 * R0, celula: 0.25 };
  const L = [1, 2, 3].map((k) => lemn(k, g));
  let judecate = 0, sub = 0, unde = '';
  for (let j = 0; j < L[0]!.ny; j++) {
    for (let i = 0; i < L[0]!.nx; i++) {
      const x = g.x0 + (i + 0.5) * 0.25, y = g.y0 + (j + 0.5) * 0.25, h = hRetea(x, y);
      if (!(h > 0)) continue;
      for (const [q, l] of L.entries()) {
        const k = q + 1;
        // În piesă: unde modelul trece de fundul feliei (urma ei).
        if (!(h > T * (k - 1) + 1e-6)) continue;
        const d = l.z[j * l.nx + i]! - modelFelie(k, h);
        if (d < -(l.marja + 0.002)) { sub++; unde ||= `felia ${k}, (${x}, ${y}): ${d}`; }
      }
      // Stiva: felia în care stă suprafața; cele de sub ea, întregi (platoul la față).
      const k = Math.min(3, Math.floor(h / T) + 1);
      for (let q = 0; q < k - 1; q++) assert.ok(L[q]!.z[j * L[q]!.nx + i]! > -0.002, `(${x}, ${y}): felia ${q + 1}, sub felia ${k}`);
      const s = T * (k - 1) + T + L[k - 1]!.z[j * L[k - 1]!.nx + i]!;
      if (s < Math.min(h, T * 3) - (L[k - 1]!.marja + 0.002) && h - T * (k - 1) > PIELE) { sub++; unde ||= `stiva (${x}, ${y}): ${s} / ${h}`; }
      judecate++;
    }
  }
  assert.ok(judecate > 15_000, `${judecate} puncte`);
  assert.equal(sub, 0, unde);
});

test('pasul pe material: pe fiecare foaie, T1, T2, apoi T1 (găurile și conturul) nu intră nicăieri mai adânc de 3; nicio rapidă în lemn', () => {
  const zona = { x0: 5, y0: 5, x1: 85, y1: 85 };
  for (const [k, [t1, t2, t3]] of FELII.entries()) {
    const m = materialSecventaO([
      { pasi: pasiDinGcodeO(t1), f: { fel: 'plata', R: 3 } }, { pasi: pasiDinGcodeO(t2), f: { fel: 'bila', R: 3 } },
      { pasi: pasiDinGcodeO(t3), f: { fel: 'plata', R: 3 } },
    ], zona, 0.25, 0, 0.05);
    for (const [q, b] of m.blocuri.entries()) {
      assert.ok(b.taiere <= 3 + 0.06, `felia ${k + 1}, fișierul ${q + 1}: ${b.taiere} în lemn, la ${b.unde?.x}, ${b.unde?.y}`);
      assert.equal(b.rapida, 0, `felia ${k + 1}, fișierul ${q + 1}: o rapidă în lemn`);
    }
  }
});

test('coborârea: nicio mutare a celor nouă fișiere nu coboară mai repede decât avansul de plonjare (300)', () => {
  for (const f of F) assert.deepEqual(coborariRepeziO(pasiDinGcodeO(f.text), 300, 0.01, 0.001).slice(0, 3), [], f.nume);
});

test('timpul fiecărui fișier, estimat pe GRBL 1.1h din fabrică: îl compară cronometrul (±10 %)', () => {
  for (const f of F) {
    const e = estimeazaTimp(f.text, PROFIL_GRBL_11H);
    assert.ok(e.ok && e.total.secunde > 60, f.nume);
  }
});
