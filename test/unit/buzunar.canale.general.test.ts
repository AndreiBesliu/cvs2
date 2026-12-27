/**
 * Avertismentul canalului cât freza, regula generală (felia 3.Bt-11, ADR 0153 §5; recenzia lui 3.Bt-10). Pe 3.Bt-10, canalul se
 * căuta doar între două rădăcini diferite, deci tăcea când cele două capete ale lui dau în aceeași rădăcină: o insulă la exact
 * 6,000 mm de perete, două insule la 6,000 mm una de alta, o fantă oarbă; tăcea și la un canal lat exact cât freza de rest. Pe o
 * grilă de insule, costul creștea cu pătratul rădăcinilor (12 × 12: 25 s), iar avertismentele ieșeau câte unul pe canal (159).
 *
 * Acum: punctele marginii de la R − ε depărtate de toate rădăcinile se adună pe bucăți ale marginii, oricâte rădăcini ar fi; o
 * bucată mai lungă de 0,3 mm e un canal, cu locul în punctul ei cel mai depărtat; se caută la raza fiecărei freze a operației
 * (și a celor de rest), și se spune doar dacă frezele nu-l scot. Probele, pe programul exportat și pe oracolul buzunarului.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { discTaiat, numaratoareCanale, taieriFrezelor } from '../../src/cam/canale.ts';
import type { Miscare } from '../../src/ir/ir.ts';
import { programDinDocument } from '../../src/cam/job.ts';
import { booleanContururi } from '../../src/geom/offset.ts';
import { calculeazaExportul } from '../../src/jobs/calculCam.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { textProgram } from '../../src/post/octeti.ts';
import { judecaBuzunarele, type DocumentOracol } from '../oracles/buzunar.ts';
import { docCaz, type Caz, type Liber, type Varfuri } from './ajutor-buzunar-legare.ts';

const L: Liber = { tip: 'L' };
/** Elementul stă la (E, F) pe foaie: locurile din avertismente sunt pe foaie. */
const E = 20, F = 20;
const P = (pts: ReadonlyArray<readonly [number, number]>): Varfuri => pts.map(([x, y]) => [x, y, L] as const);
const dr = (x0: number, y0: number, x1: number, y1: number): Varfuri => P([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
const caz = (nume: string, varfuri: Varfuri, insule: readonly Varfuri[] = [], foaie: readonly [number, number] = [200, 150]): Caz =>
  ({ nume, varfuri, insule, cercuri: [], e: E, f: F, foaie, elice: 3 });

/** Două camere de 30 × 30, legate de un canal lat de w, lung de `lung`, la y 15. */
function camere(w: number, lung = 10): Varfuri {
  const y0 = 15 - w / 2, y1 = 15 + w / 2, a = 30, b = 30 + lung;
  return P([[0, 0], [a, 0], [a, y0], [b, y0], [b, 0], [b + 30, 0], [b + 30, 30], [b, 30], [b, y1], [a, y1], [a, 30], [0, 30]]);
}

const PLONJARE: Liber = { fel: 'plonjare' };
const RAMPA: Liber = { fel: 'rampa', unghi: 3 };
const F3 = { numar: 2, nume: 'freza plata', diametru: 3 };

/** `diametru`: freza buzunarului (cu pasul lateral 0,4·D, adâncimea 1 mm în pași de 0,5; oracolul, cu celula D / 20). */
type Optiuni = { readonly rest?: boolean; readonly paralel?: number; readonly diametru?: number };

/** Avertismentele canalului din exportul cazului și dacă oracolul buzunarului vede lemn netăiat. */
async function exporta(c: Caz, coborare: Liber, o: Optiuni = {}): Promise<{ readonly canale: readonly string[]; readonly acoperire: boolean }> {
  const doc = docCaz(c, 0, coborare) as { piese: Array<{ operatii: Liber[] }> };
  const op = doc.piese[0]!.operatii[0]!;
  if (o.rest) op['rest'] = [{ scula: F3, pasLateral: 1.2 }];
  if (o.paralel !== undefined) op['strategie'] = { fel: 'paralel', unghi: o.paralel };
  if (o.diametru !== undefined) Object.assign(op, { scula: { numar: 1, nume: 'f', diametru: o.diametru }, pasLateral: 0.4 * o.diametru, adancime: 1, pas: 0.5 });
  const r = incarca(doc);
  if (!r.ok) assert.fail(r.motiv);
  const j = programDinDocument(r.doc);
  if (!j.ok) assert.fail(`${c.nume}: ${j.motiv}`);
  const canale = j.avertismente.filter((a) => /canal/.test(a));
  const e = await calculeazaExportul(r.doc, { origine: 'stanga-jos', z0: 'sus' });
  if (!e.ok) assert.fail(e.motiv);
  const v = judecaBuzunarele({
    document: r.doc as unknown as DocumentOracol, program: textProgram(e.program), montaj: { origine: 'stanga-jos', z0: 'sus' },
    ...(o.diametru !== undefined ? { celulaAcoperire: o.diametru / 20 } : {}),
  });
  assert.deepEqual(v.refuz, []);
  return { canale, acoperire: v.probleme.some((p) => p.fel === 'acoperire') };
}

/** Locul din avertisment, citit din „(x, y)”. */
function locul(a: string): { readonly x: number; readonly y: number } {
  const m = /canalul de lângă \((-?\d+\.\d{3}), (-?\d+\.\d{3})\)/.exec(a);
  assert.ok(m, a);
  return { x: Number(m[1]), y: Number(m[2]) };
}
const aproape = (q: { readonly x: number; readonly y: number }, x: number, y: number, tol = 0.0005): boolean =>
  Math.abs(q.x - x) <= tol && Math.abs(q.y - y) <= tol;

test('canalele cu ambele capete în aceeași rădăcină: insula la 6,000 mm de perete, două insule la 6,000 mm, o insulă cu 6,000 sus și 7 jos', async () => {
  const cazuri: ReadonlyArray<readonly [Caz, number, number]> = [
    // Dreptunghiul 80 × 40, insula [20; 60] × [6; 25]: canalul de jos, y ∈ [0; 6], x ∈ [20; 60].
    [caz('insula la 6,000 de perete', dr(0, 0, 80, 40), [dr(20, 6, 60, 25)]), 40, 3],
    // Două insule la 6,000 mm una de alta: canalul x ∈ [47; 53], y ∈ [20; 40].
    [caz('două insule la 6,000', dr(0, 0, 100, 60), [dr(20, 20, 47, 40), dr(53, 20, 80, 40)]), 50, 30],
    // Insula [30; 40] × [7; 24] în 70 × 30: sus 6,000 (canalul y ∈ [24; 30]), jos 7 (se taie).
    [caz('insula cu 6,000 sus și 7 jos', dr(0, 0, 70, 30), [dr(30, 7, 40, 24)]), 35, 27],
  ];
  for (const [c, x, y] of cazuri) {
    for (const cob of [PLONJARE, RAMPA]) {
      const v = await exporta(c, cob);
      assert.equal(v.canale.length, 1, `${c.nume}, ${JSON.stringify(cob)}: ${JSON.stringify(v.canale)}`);
      assert.ok(v.acoperire, `${c.nume}: oracolul trebuia să vadă canalul netăiat`);
      assert.match(v.canale[0]!, /^i\/e: canalul de lângă \(\d+\.\d{3}, \d+\.\d{3}\) e cât freza \(Ø6\) sau mai îngust: nu se taie; lărgește-l în desen la cel puțin 6\.001 mm sau alege o freză mai mică$/);
      const q = locul(v.canale[0]!);
      assert.ok(aproape(q, E + x, F + y), `${c.nume}: locul ${JSON.stringify(q)}, pe hârtie (${E + x}, ${F + y})`);
    }
  }
});

test('fanta oarbă de 6,000 × 15 mm: avertismentul, cu locul în fantă, spre capătul ei', async () => {
  const fanta = P([[0, 0], [30, 0], [30, 12], [45, 12], [45, 18], [30, 18], [30, 30], [0, 30]]);
  for (const cob of [PLONJARE, RAMPA]) {
    const v = await exporta(caz('fanta oarbă', fanta), cob);
    assert.equal(v.canale.length, 1, `${JSON.stringify(cob)}: ${JSON.stringify(v.canale)}`);
    assert.ok(v.acoperire);
    const q = locul(v.canale[0]!);
    // În fantă, la capătul ei de la R − ε (x = 45 − 2,995): pe culoarul de 2ε din jurul axei (y = 15 ± 0,005).
    assert.ok(Math.abs(q.y - (F + 15)) <= 0.0055 && Math.abs(q.x - (E + 45 - 2.995)) <= 0.01, JSON.stringify(q));
  }
});

test('canalul lat exact cât freza de rest (3,000 mm, cu restul Ø3): avertismentul spune freza de rest; la 3,0001 mm, nimic', async () => {
  for (const cob of [PLONJARE, RAMPA]) {
    const v = await exporta(caz('camere 3,000, restul Ø3', camere(3)), cob, { rest: true });
    assert.equal(v.canale.length, 1, `${JSON.stringify(cob)}: ${JSON.stringify(v.canale)}`);
    assert.ok(v.acoperire);
    assert.match(v.canale[0]!, /^i\/e: canalul de lângă \(55\.000, 35\.000\) e cât freza \(Ø3\) sau mai îngust: nu se taie; lărgește-l în desen la cel puțin 3\.001 mm sau alege o freză mai mică$/);
    const w = await exporta(caz('camere 3,0001, restul Ø3', camere(3.0001)), cob, { rest: true });
    assert.deepEqual(w.canale, [], JSON.stringify(cob));
    assert.equal(w.acoperire, false, JSON.stringify(cob));
  }
});

test('strategia paralelă: canalul de 6,000 mm dintre camere, netăiat, are și el avertismentul', async () => {
  for (const unghi of [0, 90]) {
    const v = await exporta(caz('camere 6,000, paralel', camere(6)), PLONJARE, { paralel: unghi });
    assert.equal(v.canale.length, 1, `${unghi}°: ${JSON.stringify(v.canale)}`);
    assert.ok(v.acoperire, `${unghi}°`);
    assert.ok(aproape(locul(v.canale[0]!), E + 35, F + 15), v.canale[0]!);
  }
});

test('grila de 12 × 12 insule la 6,000 mm: cel mult cinci locuri, apoi câte mai sunt, iar costul nu crește cu pătratul rădăcinilor', async () => {
  const N = 12, g = 6, S = 15, W = N * (S + g) + g;
  const insule: Varfuri[] = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) insule.push(dr(g + i * (S + g), g + j * (S + g), g + i * (S + g) + S, g + j * (S + g) + S));
  const doc = docCaz({ ...caz('grila 12 × 12', dr(0, 0, W, W), insule, [300, 300]), e: 10, f: 10 }, 0, PLONJARE);
  const r = incarca(doc);
  if (!r.ok) assert.fail(r.motiv);
  numaratoareCanale.distante = 0;
  const j = programDinDocument(r.doc);
  if (!j.ok) assert.fail(j.motiv);
  const canale = j.avertismente.filter((a) => /canal/.test(a));
  assert.equal(canale.filter((a) => /canalul de lângă/.test(a)).length, 5, JSON.stringify(canale.slice(0, 7)));
  const inca = canale.filter((a) => /^i\/e: încă \d+ (de )?canale cât freza sau mai înguste nu se taie/.test(a));
  assert.equal(inca.length, 1, JSON.stringify(canale.slice(5)));
  assert.equal(canale.length, 6);
  // 13 × 12 canale pe fiecare direcție (312; rădăcinile sunt doar locurile dintre colțurile insulelor), dintre care 153 le scot
  // legăturile dintre rădăcini (pe axa canalului, ε): rămân 159 netăiate, 5 spuse cu locul lor și încă 154.
  assert.match(inca[0]!, /^i\/e: încă 154 de canale/);
  // Pe 3.Bt-10, fiecare eșantion parcurgea toate segmentele tuturor celor 169 de rădăcini (~10⁸ distanțe); acum, un index.
  assert.ok(numaratoareCanale.distante < 2_000_000, `${numaratoareCanale.distante} distanțe socotite`);
});

test('incrustația în trepte spre interior: canalul deschiderii (desenul micșorat cu 3 mm) spune lățimea cerută în desen, 12,001 mm', () => {
  const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
  const avertismente = (w: number): readonly string[] => {
    const pol = camere(w).map(([x, y]) => [x + 20, y + 20] as const);
    const doc = {
      schema: 26, rev: 0,
      piese: [{
        id: 'p', radacina: { tip: 'element', id: 'a0', matrice: { ...I }, forma: { tip: 'cale', inchis: true, varfuri: pol.map(([x, y]) => ({ p: { x, y }, s: { tip: 'L' } })) } },
        operatii: [{
          id: 'inc', tip: 'buzunar', noduri: ['a0'], latura: 'interior', sens: 'urcare', adancime: 9, pas: 3, scula: { numar: 1, nume: 'f', diametru: 6 },
          pasLateral: 2.4, urechi: null, rampa: null, intrari: null, colturi: null, coborare: { fel: 'rampa', unghi: 3 },
          incrustatie: { fel: 'drept', jocLateral: 0.1, dop: 'ridicat', sprijin: 'umar', joc: 0.5, fierastrau: 2, margine: 5, treapta: { adancime: 3, latime: 3 } },
        }],
      }],
      foi: [{ id: 'f1', stoc: { latime: 200, inaltime: 120, grosime: 18 }, instante: [{ id: 'i', piesa: 'p', x: 0, y: 0, rotire: 0 }] }],
    };
    const d = incarca(doc);
    if (!d.ok) assert.fail(d.motiv);
    const j = programDinDocument(d.doc);
    if (!j.ok) assert.fail(j.motiv);
    return j.avertismente.filter((a) => /canal/.test(a));
  };
  const a = avertismente(12);
  assert.equal(a.length, 1, JSON.stringify(a));
  assert.match(a[0]!, /^i\/a0: canalul de lângă \(55\.000, 35\.000\) e cât freza \(Ø6\) sau mai îngust în deschiderea de sub umăr \(desenul micșorat cu 3 mm\): nu se taie; lărgește-l în desen la cel puțin 12\.001 mm sau alege o freză mai mică$/);
  assert.deepEqual(avertismente(12.0005), []);
});

test('un colț ascuțit (5°), fără canal: vârful marginii de la R − ε e departe de rădăcini doar pe o bucată scurtă, deci nimic', async () => {
  // Săgeata: vârful de 5° în (0, 0), deschis spre dreapta până la x = 100, apoi o cameră de 40 × 40.
  const t = 100 * Math.tan((2.5 * Math.PI) / 180);
  const sageata = P([[0, 0], [100, -t], [100, -20], [140, -20], [140, 20], [100, 20], [100, t]]);
  for (const cob of [PLONJARE, RAMPA]) {
    const doc = docCaz({ ...caz('săgeata de 5°', sageata, [], [200, 100]), e: 20, f: 50 }, 0, cob);
    const r = incarca(doc);
    if (!r.ok) assert.fail(r.motiv);
    const j = programDinDocument(r.doc);
    if (!j.ok) assert.fail(j.motiv);
    assert.deepEqual(j.avertismente.filter((a) => /canal/.test(a)), [], JSON.stringify(cob));
  }
});

test('discul din jurul locului: tăierile care-l scot vin din index cu cutia lor întreagă, lărgită cu raza (o linie departe de centru, un arc cu capetele departe)', () => {
  const p = { x: 0, y: 0 }, rho = 2.9;
  const rapida = (X: number, Y: number): Miscare => ({ tip: 'rapida', la: { X, Y, Z: 5 } });
  const taie = (la: { X?: number; Y?: number; Z?: number }): Miscare => ({ tip: 'taiere', la, avans: 1000 });
  const linie = (x0: number, y0: number, x1: number, y1: number): Miscare[] => [rapida(x0, y0), taie({ Z: -3 }), taie({ X: x1, Y: y1 }), rapida(x1, y1)];
  // Linia de la x = −1 scoate x ∈ [−4; 2]; cea de la x = 4,5 (cutia ei, lărgită cu 3, nu-l cuprinde pe p) scoate x ∈ [1,5; 7,5].
  const stanga = linie(-1, -10, -1, 10), dreapta = linie(4.5, -10, 4.5, 10);
  assert.equal(discTaiat(p, rho, taieriFrezelor([{ miscari: stanga, raza: 3 }])), false);
  assert.equal(discTaiat(p, rho, taieriFrezelor([{ miscari: [...stanga, ...dreapta], raza: 3 }])), true);
  // Linia de la y = −2 scoate y ≤ 1; arcul de la (−10, 5) la (10, 5), prin (0, 2), centrul (0, 121/6): capetele lui stau departe
  // de disc, dar el îi scoate partea de sus.
  const jos = linie(-10, -2, 10, -2);
  const arc: Miscare[] = [rapida(-10, 5), taie({ Z: -3 }), { tip: 'arc', la: { X: 10, Y: 5 }, centru: { x: 0, y: 121 / 6 }, sens: 'trigonometric', avans: 1000 }, rapida(10, 5)];
  assert.equal(discTaiat(p, rho, taieriFrezelor([{ miscari: jos, raza: 3 }])), false);
  assert.equal(discTaiat(p, rho, taieriFrezelor([{ miscari: [...jos, ...arc], raza: 3 }])), true);
});

test('discul e scos doar de tăierile care trec la cel mult raza frezei de fiecare punct al lui (toleranța e doar a rotunjirii)', () => {
  // Linia verticală de la x = c scoate x ≤ c + 3; discul de rază 1 din origine ajunge la x = 1. La c = −2, punctul (1, 0) e la
  // exact 3 mm (scos); la c = −2,005 sau −2,01, la 3,005 sau 3,01 mm: rămâne, deci discul nu e scos.
  const rapida = (X: number, Y: number): Miscare => ({ tip: 'rapida', la: { X, Y, Z: 5 } });
  const taie = (la: { X?: number; Y?: number; Z?: number }): Miscare => ({ tip: 'taiere', la, avans: 1000 });
  const linie = (c: number): Miscare[] => [rapida(c, -10), taie({ Z: -3 }), taie({ X: c, Y: 10 }), rapida(c, 10)];
  const p = { x: 0, y: 0 };
  assert.equal(discTaiat(p, 1, taieriFrezelor([{ miscari: linie(-2), raza: 3 }])), true);
  for (const c of [-2.005, -2.01, -2.03]) assert.equal(discTaiat(p, 1, taieriFrezelor([{ miscari: linie(c), raza: 3 }])), false, `c = ${c}`);
  // Punctele date în plus (marginea cea mai apropiată de un perete) se judecă la fel: cu raza 0, doar centrul și punctul dat; (1, 0)
  // e la 3 mm de linie (scos), (1,004, 0) la 3,004 mm (nu).
  assert.equal(discTaiat(p, 0, taieriFrezelor([{ miscari: linie(-2), raza: 3 }]), [{ x: 1, y: 0 }]), true);
  assert.equal(discTaiat(p, 0, taieriFrezelor([{ miscari: linie(-2), raza: 3 }]), [{ x: 1.004, y: 0 }]), false);
});

test('discul se judecă și între axe: crucea a două tăieri (|x| ≤ 0,6 sau |y| ≤ 0,6) lasă marginea de la 45° a discului de rază 1', () => {
  // Fiecare punct al discului pe axe (pe margine, la jumătatea razei, centrul) e scos; (0,707, 0,707), nu: discul nu e scos. Pe
  // 3.Bt-11, otrava X03 (discul judecat doar pe axe) scăpa de pe canale, după punctele cele mai apropiate de pereți din 3.Bt-12.
  const rapida = (X: number, Y: number): Miscare => ({ tip: 'rapida', la: { X, Y, Z: 5 } });
  const taie = (la: { X?: number; Y?: number; Z?: number }): Miscare => ({ tip: 'taiere', la, avans: 1000 });
  const linie = (x0: number, y0: number, x1: number, y1: number): Miscare[] => [rapida(x0, y0), taie({ Z: -3 }), taie({ X: x1, Y: y1 }), rapida(x1, y1)];
  const cruce = taieriFrezelor([{ miscari: [...linie(-1.2, 0, 1.2, 0), ...linie(0, -1.2, 0, 1.2)], raza: 0.6 }]);
  assert.equal(discTaiat({ x: 0, y: 0 }, 1, cruce), false);
  assert.equal(discTaiat({ x: 0, y: 0 }, 0.8, cruce), true);
});

test('inelul în jurul unei insule cu golul de 6,000 mm pe două părți: fiecare canal netăiat are avertismentul lui', async () => {
  // Dreptunghiul 60 × 40, insula [10; 50] × [6; 34]: canalele y ∈ [0; 6] și y ∈ [34; 40]. Cu rampa, niciunul nu se taie: două
  // avertismente. Cu plonjarea, o legătură dintre rădăcini străbate canalul de jos pe axa lui (îl scoate): doar cel de sus.
  const inel = caz('inel cu două goluri de 6,000', dr(0, 0, 60, 40), [dr(10, 6, 50, 34)]);
  const r = await exporta(inel, RAMPA);
  assert.equal(r.canale.length, 2, JSON.stringify(r.canale));
  assert.ok(r.acoperire);
  const locuri = r.canale.map(locul).sort((a, b) => a.y - b.y);
  assert.ok(aproape(locuri[0]!, E + 30, F + 3) && aproape(locuri[1]!, E + 30, F + 37), JSON.stringify(locuri));
  const p = await exporta(inel, PLONJARE);
  assert.equal(p.canale.length, 1, JSON.stringify(p.canale));
  assert.ok(p.acoperire);
  assert.ok(aproape(locul(p.canale[0]!), E + 30, F + 37), p.canale[0]!);
});

test('două insule de 6 × 6 la 6,000 mm de perete și una de alta: trei avertismente, la 8,5 mm unul de altul (netăiatele se unesc doar la cel mult raza frezei)', async () => {
  // Dreptunghiul 40 × 30, insulele [10; 16] × [6; 12] și [22; 28] × [6; 12]: canalele de sub ele, cu locurile la (13, 3) și (25, 3),
  // și cel dintre ele, la (19, 9); fiecare la 8,5 mm de cel dintre insule (peste raza frezei, 3, sub 10). Niciunul nu se taie.
  const doua = caz('două insule mici la 6,000 mm', dr(0, 0, 40, 30), [dr(10, 6, 16, 12), dr(22, 6, 28, 12)]);
  for (const cob of [RAMPA, PLONJARE]) {
    const r = await exporta(doua, cob);
    assert.equal(r.canale.length, 3, JSON.stringify(r.canale));
    assert.ok(r.acoperire);
    const locuri = r.canale.map(locul).sort((a, b) => a.y - b.y || a.x - b.x);
    assert.ok(aproape(locuri[0]!, E + 13, F + 3) && aproape(locuri[1]!, E + 25, F + 3) && aproape(locuri[2]!, E + 19, F + 9), JSON.stringify(locuri));
  }
});

test('canalul scurt (1,5 mm), drept și oblic (30°): avertismentul, fiindcă pe perete rămâne o fâșie de 0,09 mm; cu restul Ø3, nimic', async () => {
  // Între capetele rădăcinilor unui canal lung de l, fără legătură, pe perete rămâne √((l/2)² + R²) − R (la l = 1,5: 0,092 mm),
  // peste `PERETE_LIBER`; pe canalul oblic, fâșia stă la 120° de axa x, deci discul se judecă și pe alte direcții decât axele.
  const rot = (v: Varfuri, u: number, cx: number, cy: number): Varfuri =>
    v.map(([x, y, sg]) => [cx + (x - cx) * Math.cos(u) - (y - cy) * Math.sin(u), cy + (x - cx) * Math.sin(u) + (y - cy) * Math.cos(u), sg] as const);
  for (const grade of [0, 30]) {
    const c = caz(`canal de 6,000 × 1,5 la ${grade}°`, rot(camere(6, 1.5), (grade * Math.PI) / 180, 30.75, 15));
    for (const cob of [PLONJARE, RAMPA]) {
      const v = await exporta(c, cob);
      assert.equal(v.canale.length, 1, `${c.nume}, ${JSON.stringify(cob)}: ${JSON.stringify(v.canale)}`);
      assert.ok(v.acoperire, c.nume);
      assert.ok(aproape(locul(v.canale[0]!), E + 30.75, F + 15), `${c.nume}: ${v.canale[0]}`);
      const w = await exporta(c, cob, { rest: true });
      assert.deepEqual(w.canale, [], `${c.nume}, cu restul Ø3`);
      assert.equal(w.acoperire, false, `${c.nume}, cu restul Ø3`);
    }
  }
});

test('canalul dintre două insule, scos de restul Ø3: nimic (peretele e cel mai apropiat dintre contur și insule)', async () => {
  // Discul din jurul locului (50, 30) ajunge până la insule (la 3 mm), nu până la contur (la 30 mm): scos tot de restul Ø3.
  const c = caz('două insule la 6,000, cu restul Ø3', dr(0, 0, 100, 60), [dr(20, 20, 47, 40), dr(53, 20, 80, 40)]);
  for (const cob of [PLONJARE, RAMPA]) {
    const v = await exporta(c, cob, { rest: true });
    assert.deepEqual(v.canale, [], JSON.stringify(cob));
    assert.equal(v.acoperire, false, JSON.stringify(cob));
  }
});

test('coroana de 6,000 mm din jurul unei insule rotunde: netăiată, avertismentul; scoasă de restul Ø3, pe arce, nimic', async () => {
  // Cercul de rază 23 din (40, 40), unit cu camera [60; 100] × [30; 50]; insula, cercul de rază 17: coroana lată de 6 e un canal
  // cu o singură rădăcină (camera), cel mai departe de ea în stânga, pe axa coroanei (raza 20). Restul Ø3 o scoate pe inele
  // rotunde (arce G2 / G3), deci discul locului e scos de arce.
  const A = (bulge: number): Liber => ({ tip: 'A', bulge });
  const cerc = { inchis: true, varfuri: [{ p: { x: 17, y: 40 }, s: A(1) }, { p: { x: 63, y: 40 }, s: A(1) }] };
  const camera = { inchis: true, varfuri: [[60, 30], [100, 30], [100, 50], [60, 50]].map(([x, y]) => ({ p: { x: x!, y: y! }, s: L })) };
  const u = booleanContururi(cerc as never, camera as never, 'reuniune');
  if (!u.ok || u.regiuni.length !== 1) assert.fail('reuniunea cercului cu camera');
  const varfuri: Varfuri = u.regiuni[0]!.exterior.varfuri.map((v) => [v.p.x, v.p.y, v.s as unknown as Liber] as const);
  const c = caz('coroana de 6,000', varfuri, [[[23, 40, A(1)], [57, 40, A(1)]]]);
  for (const cob of [PLONJARE, RAMPA]) {
    const v = await exporta(c, cob);
    assert.equal(v.canale.length, 1, `${JSON.stringify(cob)}: ${JSON.stringify(v.canale)}`);
    assert.ok(v.acoperire);
    assert.ok(aproape(locul(v.canale[0]!), E + 20, F + 40, 0.002), v.canale[0]!);
    const w = await exporta(c, cob, { rest: true });
    assert.deepEqual(w.canale, [], `${JSON.stringify(cob)}, cu restul Ø3`);
    assert.equal(w.acoperire, false, `${JSON.stringify(cob)}, cu restul Ø3`);
  }
});

/** Unghiurile canalelor oblice: nu multipli de 15° (punctele discului, din 15° în 15°), plus trei din sămânță. */
function unghiuriOblice(): number[] {
  let x = 20261226;
  const rnd = (): number => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
  return [7.5, 22.5, 37.5, ...Array.from({ length: 3 }, () => Math.round(rnd() * 900) / 10)];
}

test('canalul scurt (1,8 mm) rotit cu un unghi care nu e multiplu de 15°: avertismentul (punctul discului cel mai apropiat de fiecare perete, exact)', async () => {
  // Recenzia lui 3.Bt-11 (Opus): discul se judeca pe 24 de puncte, din 15° în 15°; la 7,5°, cel mai apropiat punct de normala
  // peretelui cădea pe partea scoasă, deci fâșia de pe perete (0,14 mm) rămânea fără avertisment.
  const rot = (v: Varfuri, u: number, cx: number, cy: number): Varfuri =>
    v.map(([x, y, sg]) => [cx + (x - cx) * Math.cos(u) - (y - cy) * Math.sin(u), cy + (x - cx) * Math.sin(u) + (y - cy) * Math.cos(u), sg] as const);
  for (const grade of unghiuriOblice()) {
    const c = caz(`canal de 6,000 × 1,8 la ${grade}°`, rot(camere(6, 1.8), (grade * Math.PI) / 180, 30.9, 15));
    for (const cob of [PLONJARE, RAMPA]) {
      const v = await exporta(c, cob);
      assert.equal(v.canale.length, 1, `${c.nume}, ${JSON.stringify(cob)}: ${JSON.stringify(v.canale)}`);
      assert.ok(v.acoperire, c.nume);
      assert.ok(aproape(locul(v.canale[0]!), E + 30.9, F + 15, 0.002), `${c.nume}: ${v.canale[0]}`);
    }
  }
});

/** Două camere de 20 × 20 legate de N canale late de w, lungi de a, despărțite de lărgiri late de wb, lungi de b (y = 10). */
function lant(N: number, a: number, b: number, wb: number, w: number): Varfuri {
  const y = 10, sus: Array<readonly [number, number]> = [], jos: Array<readonly [number, number]> = [];
  let x = 20;
  for (let i = 0; i < N; i++) {
    sus.push([x, y + w / 2], [x + a, y + w / 2]); jos.push([x, y - w / 2], [x + a, y - w / 2]);
    x += a;
    if (i < N - 1) { sus.push([x, y + wb / 2], [x + b, y + wb / 2]); jos.push([x, y - wb / 2], [x + b, y - wb / 2]); x += b; }
  }
  return P([[0, 0], [20, 0], ...jos, [x, 0], [x + 20, 0], [x + 20, 20], [x, 20], ...sus.reverse(), [20, 20], [0, 20]]);
}

test('canale scurte apropiate, cu freze mici (Ø1, Ø3, Ø0,4): fiecare loc e judecat înainte să se unească, deci avertismentul', async () => {
  // Recenzia lui 3.Bt-11: locurile la cel mult 1 mm se uneau pe lanț, iar discul se judeca doar în media lor; două canale de
  // 0,8 mm despărțite de o lărgire de 0,1 mm lăsau lemn pe pereți fără avertisment (Ø1: 28 de celule, Ø0,4: 403).
  const cazuri: ReadonlyArray<readonly [number, number, number, number, number]> = [[2, 0.8, 0.1, 1.004, 1], [2, 0.85, 0.1, 3.004, 3], [2, 0.8, 0.05, 0.42, 0.4]];
  for (const [N, a, b, wb, d] of cazuri) {
    for (const cob of [PLONJARE, RAMPA]) {
      const v = await exporta(caz(`lanț Ø${d}`, lant(N, a, b, wb, d), [], [200, 100]), cob, { diametru: d });
      assert.ok(v.acoperire, `Ø${d}, ${JSON.stringify(cob)}: oracolul vede lemn`);
      // Al doilea canal îl scoate legătura dintre lărgire și camera din dreapta; primul rămâne, cu avertismentul în mijlocul lui.
      assert.equal(v.canale.length, 1, `Ø${d}, ${JSON.stringify(cob)}: ${JSON.stringify(v.canale)}`);
      assert.ok(new RegExp(`\\(Ø${d}\\)`).test(v.canale[0]!), v.canale[0]!);
      assert.ok(aproape(locul(v.canale[0]!), E + 20 + a / 2, F + 10, 0.002), `Ø${d}: ${v.canale[0]}`);
    }
  }
});

test('canalul de 0,8 mm cu Ø1: fâșia de pe perete (0,14 mm) cere avertismentul, deși mijlocul lui stă la doar 0,4 mm de rădăcini', async () => {
  // Pragurile căutării (depărtarea de rădăcini, bucata minimă, pasul eșantioanelor) prind și canalele scurte ale frezelor mici:
  // între capetele rădăcinilor unui canal lung de l rămâne pe perete √((l/2)² + R²) − R (Ø1, l = 0,8: 0,14 mm).
  for (const cob of [PLONJARE, RAMPA]) {
    const v = await exporta(caz('canal de 1,000 × 0,8 cu Ø1', lant(1, 0.8, 0, 0, 1), [], [200, 100]), cob, { diametru: 1 });
    assert.ok(v.acoperire, JSON.stringify(cob));
    assert.equal(v.canale.length, 1, `${JSON.stringify(cob)}: ${JSON.stringify(v.canale)}`);
    assert.ok(aproape(locul(v.canale[0]!), E + 20.4, F + 10, 0.002), v.canale[0]!);
  }
});

test('lanțul de canale netăiate, cu lărgiri între ele: un avertisment pe fiecare canal, în mijlocul lui (nu unite pe lanț)', async () => {
  // Recenziile lui 3.Bt-12: netăiatele se uneau pe lanț la cel mult raza frezei, deci canalele la 2 mm unul de altul ieșeau un
  // singur avertisment, în media lor, pe o lărgire tăiată. Strategia paralelă la 0°, cu plonjarea: niciun canal nu se taie. Cu
  // Ø0,4, canalele stau la 0,75 mm unul de altul (sub raza Ø6, peste pragul malurilor, 0,1 mm).
  const cazuri: ReadonlyArray<readonly [number, number, number, number, number]> = [
    [6, 1.5, 0.5, 6.004, 6], [5, 2, 0.5, 6.5, 6], [2, 2, 0.5, 6.5, 6], [3, 0.65, 0.1, 0.5, 0.4],
  ];
  for (const [N, a, b, wb, d] of cazuri) {
    const v = await exporta(caz(`lanț de ${N} canale de ${d} × ${a}`, lant(N, a, b, wb, d), [], [200, 100]), PLONJARE, { paralel: 0, diametru: d });
    assert.ok(v.acoperire, `${N} × ${a}: oracolul vede lemn`);
    // Cel mult cinci locuri, apoi „încă un canal” (șase canale: cinci locuri și unul numărat).
    assert.equal(v.canale.length, N, `${N} × ${a}: ${JSON.stringify(v.canale)}`);
    const spuse = v.canale.filter((c) => /canalul de lângă/.test(c));
    assert.equal(spuse.length, Math.min(N, 5), `${N} × ${a}: ${JSON.stringify(v.canale)}`);
    if (N > 5) assert.match(v.canale[5]!, /^i\/e: încă un canal cât freza sau mai îngust nu se taie/);
    const centre = Array.from({ length: N }, (_, i) => E + 20 + a / 2 + i * (a + b));
    const gasite = new Set(spuse.map(locul).map((q) => centre.findIndex((x) => aproape(q, x, F + 10, 0.002))));
    assert.ok(!gasite.has(-1) && gasite.size === spuse.length, `${N} × ${a}: fiecare loc în mijlocul altui canal: ${JSON.stringify(spuse.map(locul))}`);
  }
});
