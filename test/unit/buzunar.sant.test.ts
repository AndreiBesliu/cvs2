/**
 * Șanțul lat exact cât freza (ADR 0153 §5; recenziile lui 3.Bt-13, felia 3.Bt-14): o coroană de 6,000 mm cu Ø6 dă la R o regiune
 * de grosime zero, pe care offsetul o refuză; refuzul spune acum șanțul și ce e de făcut, pe inele și pe liniile paralele. Din 3.Bt-15
 * (recenziile lui 3.Bt-14): lățimea spusă, ramura în care regiunea iese la R + 0,001, garda regiunii de la R, „nu încape” pe linii,
 * a doua încercare la R + 0,001 și sfatul fără cifră în afara buzunarului desenat (fundul plat al unui V-carve).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { refuzLaRaza } from '../../src/cam/buzunar.ts';
import { programDinDocument } from '../../src/cam/job.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { caz, dr, E, exporta, F, PLONJARE, refuzul } from './ajutor-canale.ts';
import { docCaz, geometrieCaz, type Caz, type Varfuri } from './ajutor-buzunar-legare.ts';

test('inelul lat exact cât freza (R20 / R14 cu Ø6, R20 / R17 cu Ø3): refuzul spune șanțul și ce e de făcut, pe inele și pe linii', () => {
  // Recenziile lui 3.Bt-13: refuzul era al offsetului („inelul la 3.000 mm … se atinge singur (și la a doua încercare)”).
  const A = { tip: 'A', bulge: 1 };
  const cerc = (r: number): Varfuri => [[25 + r, 25, A], [25 - r, 25, A]];
  for (const [re, ri, d] of [[20, 14, 6], [20, 17, 3]] as const) {
    const c: Caz = { nume: `inel ${re} / ${ri}`, varfuri: cerc(re), insule: [], cercuri: [[25, 25, ri]], e: E, f: F, foaie: [300, 300], elice: 3 };
    for (const o of [{ diametru: d }, { diametru: d, paralel: 0 }]) {
      const m = refuzul(c, PLONJARE, o);
      assert.match(m, new RegExp(`lat exact cât freza \\(Ø${d}\\)`), m);
      assert.match(m, /lărgește-l în desen/, m);
      assert.match(m, /freză mai mică/, m);
      assert.doesNotMatch(m, /se atinge singur/, m);
      // Lățimea de la care se taie: 2R + 0,001 (ca la avertismentul canalelor), nu 2R.
      assert.match(m, new RegExp(`la cel puțin ${(d + 0.001).toFixed(3).replace('.', '\\.')} mm`), m);
    }
  }
});

/** Dreptunghiul de 200 × 40 cu două insule de 0,3 mm, cap la cap (golul dintre ele, `gol`), la 6,000 mm de peretele de jos. */
const insuleCapLaCap = (gol: number): Caz => caz(`insule cap la cap, golul ${gol}`, dr(0, 0, 200, 40), [dr(20, 6, 75.2789, 6.3), dr(75.2789 + gol, 6, 180, 6.3)], [300, 300]);

test('canalul deschis de 6,000 mm, sub două insule cap la cap (golul de 0,05): refuzul șanțului, pe inele și pe liniile la 0° și 37°', () => {
  // Recenziile lui 3.Bt-14: ramura în care regiunea iese la R + 0,001 (aici iese; la coroană, freza nu mai încape) n-avea probă.
  // Regiunea de la R e o linie de grosime zero de-a lungul canalului, atinsă prin gol de regiunea de deasupra insulelor.
  for (const o of [{}, { paralel: 0 }, { paralel: 37 }]) {
    const m = refuzul(insuleCapLaCap(0.05), PLONJARE, o);
    assert.match(m, /^i\/e: un șanț al buzunarului e lat exact cât freza \(Ø6\): nu se poate tăia; lărgește-l în desen la cel puțin 6\.001 mm sau alege o freză mai mică$/, m);
  }
});

test('cu golul de 0,01, inelele se refuză la al doilea inel (5,4 mm): refuzul rămâne al offsetului, nu spune fals „șanț”', () => {
  // La R (k = 0) regiunea iese; la 5,4 mm se atinge singură. Doar regiunea de la R întreabă de șanț: mai departe, R + 0,001 ar
  // ieși și el, iar refuzul ar vorbi de un șanț lat cât freza unde nu e.
  const m = refuzul(insuleCapLaCap(0.01), PLONJARE);
  assert.match(m, /inelul la 5\.400 mm de contur: offsetul/, m);
  assert.doesNotMatch(m, /șanț/, m);
});

test('a doua încercare e la R + 0,001: cu un canal de 6,000 și unul de 7,000 (la R + 0,5 se atinge din nou), refuzul spune șanțul', () => {
  // Insulele cap la cap la 6,000 mm de peretele de jos și la 7,000 mm de cel de sus: la R regiunea se atinge singură (canalul de
  // 6,000), la R + 0,001 iese, la R + 0,5 se atinge din nou (canalul de 7,000).
  const c = caz('6,000 și 7,000', dr(0, 0, 200, 40), [dr(20, 6, 75.2789, 6.3), dr(75.3289, 6, 180, 6.3), dr(20, 32.7, 75.2789, 33), dr(75.3289, 32.7, 180, 33)], [300, 300]);
  assert.match(refuzul(c, PLONJARE), /un șanț al buzunarului e lat exact cât freza \(Ø6\)/);
});

test('pe liniile paralele, o coroană mai îngustă decât freza rămâne „nu încape”, nu „șanț”', () => {
  const A = { tip: 'A', bulge: 1 };
  const c: Caz = { nume: 'inel 20 / 14,5', varfuri: [[45, 25, A], [5, 25, A]], insule: [], cercuri: [[25, 25, 14.5]], e: E, f: F, foaie: [300, 300], elice: 3 };
  assert.equal(refuzul(c, PLONJARE, { paralel: 0 }), 'i/e: freza (Ø6) nu încape în buzunar');
});

test('fundul plat al unui V-carve pe o coroană desenată lată 10,004 mm (V90 Ø20, fundul Ø6): refuzul, fără „al buzunarului” și fără o lățime', () => {
  // Recenziile lui 3.Bt-14: regiunea fundului plat e desenul decalat, deci „lărgește-l în desen la cel puțin 6,001 mm” era fals
  // (pragul adevărat în desen e ~10,0045), iar „al buzunarului” nu era al unui V-carve. Sfatul cu cifră rămâne doar pe buzunarul
  // desenat (`job.ts`).
  const A = { tip: 'A', bulge: 1 };
  const doc = docCaz({ nume: 'vc', varfuri: [[55, 30, A], [5, 30, A]], insule: [], cercuri: [[30, 30, 25 - 10.004]], e: E, f: F, foaie: [300, 300], elice: 3 }, 0, PLONJARE) as
    { piese: Array<{ operatii: Array<Record<string, unknown>> }> };
  const o = doc.piese[0]!.operatii[0]!;
  doc.piese[0]!.operatii[0] = { id: o['id'], tip: 'vcarve', noduri: o['noduri'], latura: 'interior', sens: 'urcare', adancime: 4, pas: 2,
    scula: { numar: 1, nume: 'v', diametru: 20, forma: { tip: 'v', unghi: 90 } }, urechi: null, rampa: null, intrari: null, colturi: null,
    fundPlat: { scula: { numar: 2, nume: 'f', diametru: 6 }, pasLateral: 2.4 } };
  const r = incarca(doc);
  if (!r.ok) assert.fail(r.motiv);
  const j = programDinDocument(r.doc);
  assert.ok(!j.ok, 'programul a ieșit');
  if (j.ok) return;
  assert.match(j.motiv, /fundul plat la 2\.002 mm de contur: un șanț lat exact cât freza \(Ø6\) nu se poate tăia: lărgește-l în desen sau alege o freză mai mică$/, j.motiv);
  assert.doesNotMatch(j.motiv, /al buzunarului|cel puțin/, j.motiv);
});

test('fără șanț, nimic schimbat: insulele cap la cap cu golul de 0,01, pe liniile paralele, programul iese cu avertismentul canalului', async () => {
  const r = await exporta(insuleCapLaCap(0.01), PLONJARE, { paralel: 0 });
  assert.equal(r.canale.length, 1, JSON.stringify(r.canale));
});

test('sfatul refuzului după desen: lățimea din desen a nivelului mutat, numele lui; fără desen, fără cifră', () => {
  // Coroana R20 / R14 cu Ø6 (regiunea de la R, de grosime zero). Un nivel mutat cu delta (ca `NivelCanal`): în desen, șanțul e
  // lat de w − 2·delta, deci lățimea cerută e 2R + 0,001 − 2·delta (cel puțin 0,001).
  const A = { tip: 'A', bulge: 1 };
  const { contur: ext, insule: ins } = geometrieCaz({ nume: 'inel', varfuri: [[45, 25, A], [5, 25, A]], insule: [], cercuri: [[25, 25, 14]], e: E, f: F, foaie: [300, 300], elice: 3 }, 0);
  const m = 'motivul offsetului';
  assert.equal(refuzLaRaza(ext, ins, 3, m, { delta: 0 }),
    'un șanț al buzunarului e lat exact cât freza (Ø6): nu se poate tăia; lărgește-l în desen la cel puțin 6.001 mm sau alege o freză mai mică');
  assert.equal(refuzLaRaza(ext, ins, 3, m, { delta: -3, unde: 'în deschiderea de sub umăr (desenul micșorat cu 3 mm)' }),
    'un șanț al buzunarului în deschiderea de sub umăr (desenul micșorat cu 3 mm) e lat exact cât freza (Ø6): nu se poate tăia; lărgește-l în desen la cel puțin 12.001 mm sau alege o freză mai mică');
  assert.match(refuzLaRaza(ext, ins, 3, m, { delta: 3.5 }), /la cel puțin 0\.001 mm/);
  assert.equal(refuzLaRaza(ext, ins, 3, m), 'un șanț lat exact cât freza (Ø6) nu se poate tăia: lărgește-l în desen sau alege o freză mai mică');
});
