/**
 * Coborârea în buzunar pe un inel prea scurt (auditul din 21.12, constatarea 9; felia 3.Bt, ADR 0153): rampa și zigzagul se
 * făceau pe inelul cel mai dinăuntru, oricât de scurt ar fi fost. Pe un cerc de rază 12,601 cu freza Ø6 și pasul lateral 2,4,
 * inelul de la 12,6 mm de margine are raza 0,001 mm: rampa de 57 mm (3 mm la 3°) se înfășura pe el de ~9 000 de ori.
 *
 * Pe hârtie: inelele la 3, 5,4, 7,8, 10,2 și 12,6 mm de margine, cu razele 9,601, 7,201, 4,801, 2,401 și 0,001. O buclă
 * mai scurtă decât π mm (cercul celei mai mici elice primite, 2π · 0,5) nu poartă coborârea: aceasta se face pe primul inel
 * destul de lung (cel de rază 2,401, la 10,2 mm), iar bucla scurtă se taie după, la adâncime, legată de el. Unde nu se poate
 * ajunge la bucla scurtă de pe un inel lung (buzunarul cât freza), lucrarea refuză, cu motivul.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { programDinDocument } from '../../src/cam/job.ts';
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
      assert.equal(r.motiv, 'i/e: bucla de la 3.000 mm de contur are 0.003 mm, mai puțin de 3.142 mm: coborârea nu se poate face pe ea, '
        + 'iar de pe un inel mai lung nu se ajunge la ea; alege plonjarea sau o freză mai mică', JSON.stringify(cob));
    }
  }
  const p = program(doc(3.0005, { fel: 'plonjare' }));
  assert.ok(p.program.miscari.length < 100, `${p.program.miscari.length} mutări`);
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

test('doi lobi legați printr-un canal mai îngust decât freza: bucla scurtă din lobul mic nu se leagă prin perete, deci rampa se refuză', () => {
  // Lobul mic, 6,002 × 6,002 (Ø6 abia încape: bucla lui are sub 1 mm); canalul de 2 mm (freza nu trece); lobul mare, 40 × 40. Un
  // drum drept de pe inelele lobului mare până la bucla mică ar trece prin perete: legătura nu e liberă, deci bucla rămâne
  // amânată și lucrarea refuză (altfel freza ar tăia peretele dintre lobi).
  const v = [[0, 0], [6.002, 0], [6.002, 2.001], [16, 2.001], [16, -17], [56, -17], [56, 23], [16, 23], [16, 4.001], [6.002, 4.001], [6.002, 6.002], [0, 6.002]];
  const forma = { tip: 'cale', inchis: true, varfuri: v.map(([x, y]) => ({ p: { x, y }, s: { tip: 'L' } })) };
  const d = doc(10, RAMPA) as { piese: Array<{ radacina: Liber }> };
  d.piese[0]!.radacina = { tip: 'element', id: 'e', matrice: { ...I, e: 10, f: 40 }, forma };
  const r = programDinDocument(deschis(d as unknown as Liber));
  assert.equal(r.ok, false);
  if (!r.ok) assert.match(r.motiv, /^i\/e: bucla de la 3\.000 mm de contur are 0\.\d{3} mm, mai puțin de 3\.142 mm: coborârea nu se poate face pe ea, iar de pe un inel mai lung nu se ajunge la ea/);
  // Cu plonjarea, merge.
  const d2 = structuredClone(d) as unknown as { piese: Array<{ operatii: Liber[] }> };
  d2.piese[0]!.operatii[0]!['coborare'] = { fel: 'plonjare' };
  assert.ok(programDinDocument(deschis(d2 as unknown as Liber)).ok);
});
