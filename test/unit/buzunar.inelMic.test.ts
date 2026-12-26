/**
 * Coborârea în buzunar pe un inel prea scurt (auditul din 21.12, constatarea 9; felia 3.Bt, ADR 0153): rampa și zigzagul se
 * făceau pe inelul cel mai dinăuntru, oricât de scurt ar fi fost. Pe un cerc de rază 12,601 cu freza Ø6 și pasul lateral 2,4,
 * inelul de la 12,6 mm de margine are raza 0,001 mm: rampa de 57 mm (3 mm la 3°) se înfășura pe el de ~9 000 de ori.
 *
 * Pe hârtie: inelele la 3, 5,4, 7,8, 10,2 și 12,6 mm de margine, cu razele 9,601, 7,201, 4,801, 2,401 și 0,001. O buclă
 * mai scurtă decât π mm (cercul celei mai mici elice primite, 2π · 0,5) nu poartă coborârea: aceasta se face pe primul inel
 * destul de lung (cel de rază 2,401, la 10,2 mm), iar bucla scurtă se taie după, la adâncime, legată de el (de unde a rămas
 * freza sau mergând pe bucla tăiată, felia 3.Bt-5). O buclă scurtă la care nu se ajunge legat de pe nicio buclă tăiată (o gaură
 * abia mai mare decât freza, lobul mic de după un canal prea îngust) se refuză, cu motivul (decizia owner-ului din 24.12): pe
 * ea, coborârea ar fi o plonjare.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { programDinDocument } from '../../src/cam/job.ts';
import { ineleBuzunar, ordineInele, traseuBuzunar } from '../../src/cam/buzunar.ts';
import { cerculArcului, type Contur } from '../../src/geom/contur.ts';
import type { Miscare } from '../../src/ir/ir.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { VERSIUNE_SCHEMA } from '../../src/model/document.ts';
import { calculeazaExportul } from '../../src/jobs/calculCam.ts';
import { textProgram } from '../../src/post/octeti.ts';
import { judecaBuzunarele, type DocumentOracol } from '../oracles/buzunar.ts';
import { judeca } from '../oracles/simulare.ts';

const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
type Liber = Record<string, unknown>;
/** Un buzunar rotund de rază `raza`, cu centrul în (50, 50), pe o foaie 100 × 100 × 18; Ø6, pasul lateral 2,4, 6 mm în 2 treceri. */
function doc(raza: number, coborare?: Liber): Liber {
  return {
    schema: VERSIUNE_SCHEMA, rev: 0,
    piese: [{
      id: 'p', radacina: { tip: 'element', id: 'e', matrice: { ...I, e: 50, f: 50 }, forma: { tip: 'cerc', raza } },
      operatii: [{
        id: 'b', tip: 'buzunar', pasLateral: 2.4, noduri: ['e'], scula: { numar: 1, nume: 'freza plata', diametru: 6 }, latura: 'interior',
        sens: 'urcare', adancime: 6, pas: 3, urechi: null, rampa: null, intrari: null, colturi: null, ...(coborare ? { coborare } : {}),
      }],
    }],
    foi: [{ id: 'f1', stoc: { latime: 100, inaltime: 100, grosime: 18 }, instante: [{ id: 'i', piesa: 'p', x: 0, y: 0, rotire: 0 }] }],
  };
}
const deschis = (d: Liber) => {
  const r = incarca(d);
  if (!r.ok) assert.fail(r.motiv);
  return r.doc;
};
function program(d: Liber) {
  const j = programDinDocument(deschis(d));
  if (!j.ok) assert.fail(j.motiv);
  return j;
}
const RAMPA = { fel: 'rampa', unghi: 3 }, ZIGZAG = { fel: 'zigzag', unghi: 3, lungime: 20 };
const REFUZ_PREFIX = 'i/e: ';
/**
 * Refuzul buclei scurte la care nu se ajunge (felia 3.Bt-5): bucla, lungimea ei, plonjarea sau o freză mai mică; din 3.Bt-6, și
 * locul ei (mijlocul cutiei buclei, în coordonatele foii), iar freza nu ajunge la ea de pe niciun inel tăiat.
 */
const refuzScurta = (d: string, l: string, unde = '(50.000; 50.000)'): string => `${REFUZ_PREFIX}bucla de la ${d} mm de contur, lângă ${unde}, are ${l} mm, `
  + 'mai puțin de 3.142 mm (cât cea mai mică elice): pe ea, coborârea ar fi o plonjare, iar freza nu ajunge la ea de pe niciun inel tăiat; '
  + 'alege plonjarea sau o freză mai mică';

type P3 = { x: number; y: number; z: number };
/** Capetele mutărilor de tăiere (linii și arce), în ordine, cu poziția de dinainte. */
function capete(miscari: readonly Miscare[]): Array<{ readonly a: P3; readonly b: P3; readonly tip: string }> {
  const rez: Array<{ readonly a: P3; readonly b: P3; readonly tip: string }> = [];
  let p: P3 = { x: 0, y: 0, z: 0 };
  for (const m of miscari) {
    if (m.tip !== 'rapida' && m.tip !== 'taiere' && m.tip !== 'arc') continue;
    const q = { x: m.la.X ?? p.x, y: m.la.Y ?? p.y, z: m.la.Z ?? p.z };
    rez.push({ a: p, b: q, tip: m.tip });
    p = q;
  }
  return rez;
}
const raza = (q: P3): number => Math.hypot(q.x - 50, q.y - 50);

for (const [nume, cob] of [['rampa', RAMPA], ['zigzagul', ZIGZAG]] as const) {
  test(`pe hârtie, cu ${nume}: cercul de rază 12,601 coboară pe inelul de rază 2,401, iar bucla de 0,001 se taie după, la adâncime`, () => {
    const j = program(doc(12.601, cob));
    // Azi: 36 481–36 491 de mutări (bucla de 0,006 mm, de ~9 000 de ori pe trecere). Cu reparația, câteva sute.
    assert.ok(j.program.miscari.length < 1000, `${j.program.miscari.length} mutări`);
    const c = capete(j.program.miscari);
    // Coborârile în material: tăieri care coboară sub fundul trecerii de dinainte (0, apoi −3), mișcându-se și în plan.
    const coboara = c.filter((x) => x.tip !== 'rapida' && x.b.z < x.a.z - 1e-9 && Math.hypot(x.b.x - x.a.x, x.b.y - x.a.y) > 1e-9);
    assert.ok(coboara.length > 0, 'are coborâri');
    for (const x of coboara) {
      for (const q of [x.a, x.b]) assert.ok(Math.abs(raza(q) - 2.401) < 1e-6, `coboară pe raza ${raza(q)}, nu pe 2,401`);
    }
    // Bucla de 0,001 e tăiată la fiecare adâncime (−3, −6), în centru.
    for (const z of [-3, -6]) {
      assert.ok(c.some((x) => x.tip !== 'rapida' && Math.abs(x.b.z - z) < 1e-9 && Math.abs(x.a.z - z) < 1e-9 && raza(x.b) < 0.0011),
        `bucla mică la Z ${z}`);
    }
    assert.deepEqual(j.avertismente.length, 1, JSON.stringify(j.avertismente));
    assert.match(j.avertismente[0]!, /^i\/e: bucla de la 12\.600 mm de contur are 0\.006 mm, mai puțin de 3\.142 mm: coborârea se face pe inelul de la 10\.200 mm, iar bucla se taie după, la adâncime$/);
  });
}

test('pe hârtie: la raza 12,6001 (bucla de 0,0001 mm; azi 364 471 de mutări) programul are tot câteva sute', () => {
  const j = program(doc(12.6001, RAMPA));
  assert.ok(j.program.miscari.length < 1000, `${j.program.miscari.length} mutări`);
});

test('buzunarul cât freza (raza 3,0005: un singur inel, de 0,003 mm): rampa, zigzagul și elicea se refuză, cu motivul; plonjarea merge', () => {
  for (const cob of [RAMPA, ZIGZAG, { fel: 'elice', unghi: 3, raza: 0.5 }]) {
    const r = programDinDocument(deschis(doc(3.0005, cob)));
    assert.equal(r.ok, false, JSON.stringify(cob));
    if (!r.ok) {
      // Pe hârtie: P = 2π · 0,0005 = 0,0031416 mm, sub π mm; buzunarul n-are alt inel, deci nicio legătură.
      assert.equal(r.motiv, REFUZ_PREFIX + 'bucla de la 3.000 mm de contur, lângă (50.000; 50.000), are 0.003 mm, mai puțin de 3.142 mm (cât cea '
        + 'mai mică elice): pe ea, coborârea ar fi o plonjare, iar freza nu ajunge la ea de pe niciun inel tăiat; alege plonjarea sau o freză mai mică',
      JSON.stringify(cob));
    }
  }
  const p = program(doc(3.0005, { fel: 'plonjare' }));
  assert.ok(p.program.miscari.length < 100, `${p.program.miscari.length} mutări`);
});

/** Același document, cu alt pas pe trecere (adâncimea rămâne 6 mm). */
function cuPas(d: Liber, pas: number): Liber {
  const c = structuredClone(d) as { piese: Array<{ operatii: Array<Liber> }> };
  c.piese[0]!.operatii[0]!.pas = pas;
  return c as unknown as Liber;
}
/** Același document, cu altă adâncime a buzunarului, pe o foaie de `grosime` mm (implicit 25, ca 18 mm să nu treacă prin ea). */
function cuAdancime(d: Liber, adancime: number, grosime = 25): Liber {
  const c = structuredClone(d) as { piese: Array<{ operatii: Array<Liber> }>; foi: Array<{ stoc: Liber }> };
  c.piese[0]!.operatii[0]!.adancime = adancime;
  c.foi[0]!.stoc = { ...c.foi[0]!.stoc, grosime };
  return c as unknown as Liber;
}

// Până în 3.Bt-4, o buclă scurtă la care nu se ajunge primea coborârea pe ea, după un prag numeric (pe trecere, pe mutări, apoi
// după cât coboară freza la o tură); fiecare prag avea cazuri de ambele părți. De la 3.Bt-5, o asemenea buclă se refuză, oricare
// ar fi pasul, adâncimea sau unghiul: pe o buclă mai scurtă decât cea mai mică elice, coborârea e o plonjare deghizată. Pe hârtie,
// buclele: R 3,001 → 2π · 0,001 = 0,00628 mm; R 3,0005 → 0,00314; R 3,002 → 0,01257; R 3,0062 → 0,03896; R 3,4 → 2,51327.
test('o gaură abia mai mare decât freza (bucla sub π mm, fără alt inel) se refuză, oricare ar fi pasul, adâncimea sau unghiul', () => {
  for (const [r, pas, adancime, bucla] of [[3.001, 3, 6, '0.006'], [3.0005, 1, 6, '0.003'], [3.0005, 0.5, 6, '0.003'], [3.002, 3, 6, '0.013'],
    [3.002, 3, 3, '0.013'], [3.002, 1, 6, '0.013'], [3.0062, 3, 6, '0.039'], [3.4, 3, 6, '2.513']] as const) {
    for (const cob of [RAMPA, ZIGZAG, { fel: 'rampa', unghi: 45 }, { fel: 'zigzag', unghi: 45, lungime: 1 }, { fel: 'elice', unghi: 45, raza: 0.5 }]) {
      const j = programDinDocument(deschis(cuAdancime(cuPas(doc(r, cob), pas), adancime)));
      assert.equal(j.ok, false, `raza ${r}, pasul ${pas}, ${adancime} mm, ${JSON.stringify(cob)}: ${j.ok ? j.avertismente.join(' | ') : ''}`);
      if (!j.ok) assert.equal(j.motiv, refuzScurta('3.000', bucla), `raza ${r}, ${JSON.stringify(cob)}`);
    }
    const pl = programDinDocument(deschis(cuAdancime(cuPas(doc(r, { fel: 'plonjare' }), pas), adancime)));
    assert.ok(pl.ok, `raza ${r}, plonjarea: ${pl.ok ? '' : pl.motiv}`);
  }
});

test('un inel scurt dar de cel puțin π mm (raza 0,6, la cercul de 12,6 − 2,4 + 0,6 = 3,6 + …) rămâne cum era: coborârea pe el', () => {
  // Cercul de rază 10,8 cu Ø6, s 2,4: inelele la 3, 5,4, 7,8 (razele 7,8, 5,4, 3,0) și 10,2 (raza 0,6, perimetrul 3,77 ≥ π).
  const j = program(doc(10.8, RAMPA));
  assert.deepEqual(j.avertismente, []);
  const c = capete(j.program.miscari);
  const coboara = c.filter((x) => x.tip !== 'rapida' && x.b.z < x.a.z - 1e-9 && Math.hypot(x.b.x - x.a.x, x.b.y - x.a.y) > 1e-9);
  for (const x of coboara) for (const q of [x.a, x.b]) assert.ok(Math.abs(raza(q) - 0.6) < 1e-6, `coboară pe raza ${raza(q)}`);
});

// Pe G-code, bucla de 0,001 mm a cercului de 12,601 e sub rezoluția postului (3 zecimale): arcele ei rotunjite n-au un sens de
// citit (oracolul buzunarului îl găsea „greșit” și pe codul de dinainte). Proba pe G-code ia bucla de rază 0,3 (perimetrul
// 1,885 < π): cercul de 12,9, cu inelele de razele 9,9, 7,5, 5,1, 2,7 și 0,3; coborârea pe cel de 2,7.
test('oracolele independente pe G-code-ul exportat (12,9, cu rampa): buzunarul (inelele, pantele, sensul) e curat, iar simularea îl scoate tot', async () => {
  const j = program(doc(12.9, RAMPA));
  assert.match(j.avertismente[0] ?? '', /bucla de la 12\.600 mm de contur are 1\.885 mm, .*pe inelul de la 10\.200 mm/);
  const d = deschis(doc(12.9, RAMPA));
  const r = await calculeazaExportul(d, { origine: 'stanga-jos', z0: 'sus' });
  if (!r.ok) assert.fail(r.motiv);
  const text = textProgram(r.program);
  const v = judecaBuzunarele({ document: d as unknown as DocumentOracol, program: text, montaj: { origine: 'stanga-jos', z0: 'sus' } });
  assert.deepEqual(v.refuz, []);
  assert.deepEqual(v.probleme.map((p) => `${p.fel} ${p.buzunar}: ${p.mesaj}`), []);
  // Simularea: discul de rază 12,9 scos la −6 (fără o fâșie de 0,05 la margine), în afara lui nimic.
  const g = { x0: 35, y0: 35, latime: 30, inaltime: 30, celula: 0.25 };
  const o = judeca(text, g, { tip: 'plata', diametru: 6 });
  let gresite = 0, prima = '';
  for (let jj = 0; jj < o.ny; jj++) {
    for (let i = 0; i < o.nx; i++) {
      const x = g.x0 + (i + 0.5) * g.celula, y = g.y0 + (jj + 0.5) * g.celula, rr = Math.hypot(x - 50, y - 50);
      if (Math.abs(rr - 12.9) < 0.05) continue;
      const z = rr < 12.9 ? -6 : 0, zs = o.z[jj * o.nx + i] ?? Number.NaN;
      if (Math.abs(zs - z) > 1e-6) { gresite++; if (!prima) prima = `(${x}, ${y}): ${zs} în loc de ${z}`; }
    }
  }
  assert.equal(gresite, 0, prima);
});

test('elicea de rază 9,7 pe cercul de 12,601: nu încape nici pe bucla scurtă, nici pe inelul de 10,2; coboară pe acela, iar bucla scurtă se taie după', () => {
  // Pe hârtie: la inelul de 10,2 (raza 2,401), locul elicei e cel mult 2,401 + (10,2 − 3) = 9,601 < 9,7; pe bucla scurtă, ~9,6.
  // Avertismentele: elicea care nu încape, la 10,200 (unde coboară pe inel), și bucla amânată; nu și elicea la 12,600.
  const j = program(doc(12.601, { fel: 'elice', unghi: 3, raza: 9.7 }));
  assert.equal(j.avertismente.length, 2, JSON.stringify(j.avertismente));
  assert.match(j.avertismente[0]!, /elicea de rază 9\.7 mm nu încape în bucata de la 10\.200 mm de contur/);
  assert.match(j.avertismente[1]!, /bucla de la 12\.600 mm de contur are 0\.006 mm, .*pe inelul de la 10\.200 mm/);
  assert.ok(j.program.miscari.length < 1000, `${j.program.miscari.length} mutări`);
});

test('doi lobi legați printr-un canal mai îngust decât freza: la bucla scurtă din lobul mic nu se ajunge, deci programul se refuză; cu plonjarea, peretele dintre lobi rămâne', async () => {
  // Lobul mic, 6,002 × 6,002 (Ø6 abia încape: bucla lui are 0,351 mm); canalul de 2 mm (freza nu trece); lobul mare, 40 × 40. Un
  // drum drept de pe inelele lobului mare până la bucla mică ar trece prin perete: legătura nu e liberă, de nicăieri. Până în
  // 3.Bt-4, coborârea se făcea pe bucla mică (164 de ture pe trecere); de la 3.Bt-5, programul se refuză (o plonjare deghizată),
  // cu ce se poate face. Cu plonjarea, oracolul buzunarului vede peretele dintre lobi neatins.
  const v = [[0, 0], [6.002, 0], [6.002, 2.001], [16, 2.001], [16, -17], [56, -17], [56, 23], [16, 23], [16, 4.001], [6.002, 4.001], [6.002, 6.002], [0, 6.002]];
  const forma = { tip: 'cale', inchis: true, varfuri: v.map(([x, y]) => ({ p: { x, y }, s: { tip: 'L' } })) };
  const lobi = (cob: Liber): Liber => {
    const d = doc(10, cob) as { piese: Array<{ radacina: Liber }> };
    d.piese[0]!.radacina = { tip: 'element', id: 'e', matrice: { ...I, e: 10, f: 40 }, forma };
    return d as unknown as Liber;
  };
  for (const cob of [RAMPA, ZIGZAG, { fel: 'rampa', unghi: 45 }, { fel: 'elice', unghi: 3, raza: 3 }]) {
    const j = programDinDocument(deschis(lobi(cob)));
    assert.equal(j.ok, false, JSON.stringify(cob));
    if (!j.ok) assert.equal(j.motiv, refuzScurta('3.000', '0.351', '(13.087; 43.001)'), JSON.stringify(cob));
  }
  const dd = deschis(lobi({ fel: 'plonjare' }));
  const r = await calculeazaExportul(dd, { origine: 'stanga-jos', z0: 'sus' });
  if (!r.ok) assert.fail(r.motiv);
  const o = judecaBuzunarele({ document: dd as unknown as DocumentOracol, program: textProgram(r.program), montaj: { origine: 'stanga-jos', z0: 'sus' } });
  assert.deepEqual(o.refuz, []);
  assert.deepEqual(o.probleme.map((p) => `${p.fel} ${p.buzunar}: ${p.mesaj}`), []);
});

/** Avertismentul unei bucle scurte legate de pe inelul de la 3 mm (de unde a rămas freza sau mergând pe el). */
const LEGATA_3 = 'coborârea se face pe inelul de la 3.000 mm, iar bucla se taie după, la adâncime';

// Recenzia lui 3.Bt, la cercetarea ei: pe un buzunar stelat cu 7 colțuri (găsit printre 200 de stele la întâmplare; două erau
// refuzate), bucla de 1,101 mm de la 10,2 mm de contur nu se vede în linie dreaptă din punctul în care rămâne freza după rampă.
// Pe `main`, rampa se înfășura pe ea (645 de mutări pe tot programul); în 3.Bt-2…3.Bt-4, coborârea se făcea pe ea (52 de ture pe
// trecere). De la 3.Bt-5, freza merge pe inelul tăiat până la un punct de unde bucla se vede și o leagă de acolo.
const STEA = [[174.9577, 100], [121.3497, 110.2815], [148.9861, 161.4266], [101.8786, 108.2305], [83.1458, 173.8431], [88.1169, 114.9009],
  [30.9001, 133.2768], [85.6113, 100], [29.5882, 66.0915], [85.8382, 82.2416], [82.5027, 23.3393], [101.846, 91.9121], [135.4707, 55.5212],
  [122.4701, 89.179]];
function stea(cob: Liber): Liber {
  const d = doc(10, cob) as { piese: Array<{ radacina: Liber }>; foi: Array<{ stoc: Liber }> };
  const forma = { tip: 'cale', inchis: true, varfuri: STEA.map(([x, y]) => ({ p: { x, y }, s: { tip: 'L' } })) };
  d.piese[0]!.radacina = { tip: 'element', id: 'e', matrice: I, forma };
  d.foi[0]!.stoc = { latime: 200, inaltime: 200, grosime: 18 };
  return d as unknown as Liber;
}
for (const [nume, cob] of [['rampa', RAMPA], ['zigzagul', ZIGZAG]] as const) {
  test(`steaua cu bucla de 1,101 mm (${nume}): bucla se leagă de pe un inel tăiat, fără coborâre pe ea; oracolul, curat`, async () => {
    const j = program(stea(cob));
    assert.ok(j.program.miscari.length < 2000, `${j.program.miscari.length} mutări`);
    // Cu rampa, bucla e amânată, apoi legată mergând pe inelul tăiat; cu zigzagul, freza rămâne în alt loc după intrare, iar
    // bucla se vede de acolo: nu e amânată, deci nici avertismentul.
    assert.deepEqual(j.avertismente.filter((x) => /1\.101 mm/.test(x)), cob === RAMPA ? [`i/e: bucla de la 10.200 mm de contur are 1.101 mm, `
      + 'mai puțin de 3.142 mm: coborârea se face pe inelul de la 12.600 mm, iar bucla se taie după, la adâncime'] : [], JSON.stringify(j.avertismente));
    const d = deschis(stea(cob));
    const r = await calculeazaExportul(d, { origine: 'stanga-jos', z0: 'sus' });
    if (!r.ok) assert.fail(r.motiv);
    const v = judecaBuzunarele({ document: d as unknown as DocumentOracol, program: textProgram(r.program), montaj: { origine: 'stanga-jos', z0: 'sus' } });
    assert.deepEqual(v.refuz, []);
    assert.deepEqual(v.probleme.map((p) => `${p.fel} ${p.buzunar}: ${p.mesaj}`), []);
  });
}

// Recenzia lui 3.Bt (Opus 5.6): un canal în L, lat de 8 mm, cu brațe de ~60 mm și câte un cap rotund de R 5,5 la fiecare capăt.
// La 5,4 mm de contur ies două bucle de 0,680 mm, câte una în fiecare cap; din punctul în care rămâne freza pe inelul lung (la
// 3 mm) se ajunge drept la una singură, iar de la ea la cealaltă dreapta trece prin colțul L-ului. Prima formă a lui 3.Bt refuza
// buzunarul; în 3.Bt-2…3.Bt-4, pe a doua coborea freza (85 de ture pe trecere). De la 3.Bt-5, freza se întoarce pe legătura pe
// care a venit, merge pe inel până lângă al doilea cap și leagă și a doua buclă: amândouă legate (avertismentul, o dată), cu
// rampa, cu zigzagul și cu elicea care nu încape (raza 3).
const AL = Math.sqrt(5.5 ** 2 - 16);
const BULGE_L = -Math.tan(((360 - (2 * Math.atan2(4, AL) * 180) / Math.PI) / 4) * (Math.PI / 180));
function canalL(cob: Liber): Liber {
  const L = { tip: 'L' }, A = { tip: 'A', bulge: BULGE_L };
  const v = [[AL, 4, L], [56, 4, L], [56, 60 - AL, A], [64, 60 - AL, L], [64, -4, L], [AL, -4, A]] as const;
  const d = doc(10, cob) as { piese: Array<{ radacina: Liber }> };
  d.piese[0]!.radacina = { tip: 'element', id: 'e', matrice: { ...I, e: 20, f: 20 }, forma: { tip: 'cale', inchis: true, varfuri: v.map(([x, y, s]) => ({ p: { x, y }, s })) } };
  return d as unknown as Liber;
}
for (const [nume, cob] of [['rampa', RAMPA], ['zigzagul', ZIGZAG], ['elicea de rază 3', { fel: 'elice', unghi: 3, raza: 3 }]] as const) {
  test(`canalul în L cu capetele rotunde (${nume}): amândouă buclele scurte se leagă de pe inelul lung; oracolul buzunarului, curat`, async () => {
    const j = program(canalL(cob));
    const scurte = j.avertismente.filter((a) => /^i\/e: bucla de la 5\.400 mm de contur are 0\.680 mm/.test(a));
    assert.deepEqual(scurte, [`i/e: bucla de la 5.400 mm de contur are 0.680 mm, mai puțin de 3.142 mm: ${LEGATA_3}`], JSON.stringify(j.avertismente));
    const d = deschis(canalL(cob));
    const r = await calculeazaExportul(d, { origine: 'stanga-jos', z0: 'sus' });
    if (!r.ok) assert.fail(r.motiv);
    const o = judecaBuzunarele({ document: d as unknown as DocumentOracol, program: textProgram(r.program), montaj: { origine: 'stanga-jos', z0: 'sus' } });
    assert.deepEqual(o.refuz, []);
    assert.deepEqual(o.probleme.map((p) => `${p.fel} ${p.buzunar}: ${p.mesaj}`), []);
  });
}

// Recenzia lui 3.Bt-3: același canal, cu arcele capetelor desenate ca poligoane (un import DXF / SVG aplatizat). Bucla e tot de
// ~0,66 mm, dar are 64 sau 130 de segmente: plafonul pe mutări refuza canalul din 64 de laturi la 12 mm și pe cel din 128 la 6 mm.
// De la 3.Bt-5, buclele capetelor se leagă de pe inelul lung, oricâte segmente ar avea și oricât de adânc ar fi buzunarul; la fel
// capetele de R 5,8 (bucla de 2,677 mm) cu zigzagul de 1 mm, pe 18 mm.
function arcPoligon(a: { x: number; y: number }, b: { x: number; y: number }, bulge: number, n: number) {
  const c = cerculArcului(a, b, bulge);
  return Array.from({ length: n }, (_, k) => {
    const u = c.start + (c.baleiaj * k) / n;
    return { x: c.centru.x + c.raza * Math.cos(u), y: c.centru.y + c.raza * Math.sin(u) };
  });
}
function canalPoligon(n: number, cob: Liber, adancime: number, rCap = 5.5): Liber {
  const al = Math.sqrt(rCap ** 2 - 16);
  const bulge = -Math.tan(((360 - (2 * Math.atan2(4, al) * 180) / Math.PI) / 4) * (Math.PI / 180));
  const v = [{ x: al, y: 4 }, { x: 56, y: 4 }, ...arcPoligon({ x: 56, y: 60 - al }, { x: 64, y: 60 - al }, bulge, n), { x: 64, y: 60 - al },
    { x: 64, y: -4 }, ...arcPoligon({ x: al, y: -4 }, { x: al, y: 4 }, bulge, n)];
  const u = v.filter((p, i) => i === 0 || Math.hypot(p.x - v[i - 1]!.x, p.y - v[i - 1]!.y) > 1e-9);
  const d = cuAdancime(doc(10, cob), adancime) as { piese: Array<{ radacina: Liber }> };
  d.piese[0]!.radacina = { tip: 'element', id: 'e', matrice: { ...I, e: 20, f: 20 }, forma: { tip: 'cale', inchis: true, varfuri: u.map((p) => ({ p, s: { tip: 'L' } })) } };
  return d as unknown as Liber;
}
for (const [n, adancime, cob, bucla, rCap] of [[64, 12, RAMPA, '0.661', 5.5], [64, 15, RAMPA, '0.661', 5.5], [128, 6, RAMPA, '0.675', 5.5],
  [64, 18, { fel: 'zigzag', unghi: 3, lungime: 1 }, '2.677', 5.8]] as const) {
  test(`canalul cu capetele din ${n} de laturi (R ${rCap}), ${adancime} mm, ${cob.fel}: bucla de ${bucla} mm se leagă de pe inelul lung`, () => {
    const j = program(canalPoligon(n, cob, adancime, rCap));
    assert.deepEqual(j.avertismente.filter((a) => /bucla de la 5\.400/.test(a)), [`i/e: bucla de la 5.400 mm de contur are ${bucla} mm, mai puțin de 3.142 mm: ${LEGATA_3}`],
      JSON.stringify(j.avertismente));
  });
}

// Recenzia lui 3.Bt-3: cu trecerile inegale (deschiderea de sub umărul incrustației în trepte primește 12, 15, 18), avertismentul
// spunea turele trecerii, deci aceeași buclă ieșea de două ori. De la 3.Bt-5, buclele se leagă pe fiecare trecere, iar
// avertismentul iese o singură dată.
test('trecerile inegale: buclele scurte se leagă pe fiecare trecere, cu un singur avertisment', () => {
  const L = { tip: 'L' as const }, A = { tip: 'A' as const, bulge: BULGE_L };
  const contur: Contur = { inchis: true, varfuri: ([[AL, 4, L], [56, 4, L], [56, 60 - AL, A], [64, 60 - AL, L], [64, -4, L], [AL, -4, A]] as const).map(([x, y, s]) => ({ p: { x, y }, s })) };
  const ib = ineleBuzunar(contur, 3, 2.4, []);
  if (!ib.ok) assert.fail(ib.motiv);
  const t = traseuBuzunar(contur, ordineInele(ib.radacini), { zSigur: 5, avans: 1000, avansPlonjare: 300, sens: 'urcare', raza: 3, adancimi: [12, 15, 18], coborare: RAMPA as never });
  if (!t.ok) assert.fail(t.motiv);
  assert.deepEqual(t.avertismente, [`bucla de la 5.400 mm de contur are 0.680 mm, mai puțin de 3.142 mm: ${LEGATA_3}`], JSON.stringify(t.avertismente));
});

test('elicea care încape (raza 2, pe cercul de 12,601) coboară în centru, pe bucla scurtă, fără amânare: n-are nevoie de lungimea buclei', () => {
  // Recenzia lui 3.Bt (Opus 5.6): nicio probă nu păzea elicea care încape pe o buclă sub π mm. Pe hârtie: în bucata de la 12,6 mm
  // (raza ei, 0,001), locul elicei e ~9,6 mm; raza 2 încape, deci coborârea e elicea din centru, iar bucla se taie apoi din ea.
  const j = program(doc(12.601, { fel: 'elice', unghi: 3, raza: 2 }));
  assert.deepEqual(j.avertismente, []);
  const c = capete(j.program.miscari);
  const coboara = c.filter((x) => x.tip !== 'rapida' && x.b.z < x.a.z - 1e-9 && Math.hypot(x.b.x - x.a.x, x.b.y - x.a.y) > 1e-9);
  assert.ok(coboara.length > 0, 'are coborâri');
  for (const x of coboara) for (const q of [x.a, x.b]) assert.ok(raza(q) < 2 + 1e-6, `coboară la raza ${raza(q)}, în afara elicei de 2`);
  assert.ok(j.program.miscari.length < 1000, `${j.program.miscari.length} mutări`);
});
