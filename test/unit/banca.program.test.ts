/**
 * Programul băncii de burghie, cap-coadă (ADR 0309 §3–§6, felia 17.C↑d): un document cu un șir de cinci găuri Ø5 la 32 mm și o
 * gaură Ø8, găurite cu freza plată Ø5 (T1); cu o bancă de cinci burghie Ø5 la 32 mm pornită, cele cinci se fac cu banca, într-o
 * singură coborâre, întâi, iar Ø8 rămâne frezei (în elice, ca până acum). Programul (grblHAL) e judecat de oracolul independent
 * al băncii, pe text: fiecare gaură o dată, în centrul ei, la adâncimea ei, cu pasul ei; niciun burghiu în material în afara
 * găurilor; capul deasupra feței. Simularea exportului taie conul fiecărui burghiu la locul lui. Banca oprită: programul de
 * dinainte, aceleași mișcări. GRBL 1.1 o refuză, cu motiv; o bancă cu greșeli, la fel.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { programDinDocument, REGIM_IMPLICIT } from '../../src/cam/job.ts';
import { despacheteaza, impacheteaza, transferabileProgram } from '../../src/jobs/impachetare.ts';
import type { BancaBurghie } from '../../src/model/bancaBurghie.ts';
import { VERSIUNE_SCHEMA } from '../../src/model/document.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { GRBL_11 } from '../../src/post/contracte/grbl11.ts';
import { GRBLHAL } from '../../src/post/contracte/grblhal.ts';
import { posteaza } from '../../src/post/post.ts';
import { campNou, compacteaza, valoare } from '../../src/sim/camp.ts';
import { ruleaza } from '../../src/sim/nucleu.ts';
import { pregatesteProgram } from '../../src/sim/program.ts';
import { judecaProgramBanca } from '../oracles/banca.ts';
import { textProgram } from '../../src/post/octeti.ts';

const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const XS = [50, 82, 114, 146, 178];
const PLATA = { numar: 1, nume: 'plata', diametru: 5 };
function doc(): unknown {
  const cercuri = [...XS.map((x, k) => ({ id: `c${k}`, x, y: 100, raza: 2.5 })), { id: 'mare', x: 50, y: 40, raza: 4 }];
  return {
    schema: VERSIUNE_SCHEMA, rev: 0,
    piese: [{
      id: 'p',
      radacina: {
        tip: 'grup', id: 'r', matrice: { ...I },
        copii: cercuri.map((c) => ({ tip: 'element', id: c.id, matrice: { ...I, e: c.x, f: c.y }, forma: { tip: 'cerc', raza: c.raza } })),
      },
      operatii: [{
        id: 'g', tip: 'gaurire', noduri: cercuri.map((c) => c.id), scula: PLATA, latura: 'interior', sens: 'urcare', adancime: 12, pas: 6,
        urechi: null, rampa: null, intrari: null, colturi: null,
      }],
    }],
    foi: [{ id: 'f1', stoc: { latime: 300, inaltime: 200, grosime: 18 }, instante: [{ id: 'i', piesa: 'p', x: 0, y: 0, rotire: 0 }] }],
  };
}
const deschis = () => {
  const r = incarca(doc());
  if (!r.ok) assert.fail(r.motiv);
  return r.doc;
};
const BANCA: BancaBurghie = {
  pornita: true, pauza: 0.5, pornire: 'M10', oprire: 'M11',
  burghie: [1, 2, 3, 4, 5].map((n) => ({
    numar: n, dx: 32 * (n - 1), dy: 0, dz: -30, diametru: 5, unghi: 118, coboara: `M64 P${n}`, ridica: `M65 P${n}`,
  })),
};
const MONTAJ = { foaie: { latime: 300, inaltime: 200, grosime: 18 }, origine: 'stanga-jos' as const, z0: 'sus' as const };
const GAURI = XS.map((x) => ({ x, y: 100, diametru: 5, adancime: 12, pas: 6 }));

test('cinci găuri la 32 cu o bancă de cinci: o coborâre, întâi; gaura Ø8 rămâne frezei; oracolul pe G-code nu găsește nimic', () => {
  const r = programDinDocument(deschis(), { ...REGIM_IMPLICIT, banca: BANCA });
  assert.ok(r.ok, r.ok ? '' : r.motiv);
  if (!r.ok) return;
  const m = r.program.miscari;
  assert.deepEqual(m[0], { tip: 'banca', pornita: true });
  assert.deepEqual(m.filter((x) => x.tip === 'burghie').map((x) => (x.tip === 'burghie' ? x.jos : [])), [[1, 2, 3, 4, 5], []]);
  assert.deepEqual(m.flatMap((x) => (x.tip === 'eticheta' ? [x.text] : [])), ['banca: coborârea 1, B1 B2 B3 B4 B5, 12 mm', 'i/mare: cerc, găurire în elice, 12 mm']);
  assert.ok(r.program.banca);
  const t = posteaza(r.program, MONTAJ, GRBLHAL, { asteptareAx: 3 });
  assert.ok(t.ok, t.ok ? '' : t.motiv);
  if (!t.ok) return;
  assert.equal(judecaProgramBanca(textProgram(t), BANCA.burghie, GAURI, BANCA.pauza), null);
  // Axul pornește abia după bancă, înaintea frezei.
  const linii = textProgram(t).split('\n');
  assert.ok(linii.indexOf('M11') < linii.indexOf('M3 S18000') && linii.indexOf('M3 S18000') > linii.lastIndexOf('M65 P5'));
});

test('simularea programului: vârful fiecărui burghiu la −12 în centrul găurii lui, conul de 118°; între găuri, neatins', () => {
  const r = programDinDocument(deschis(), { ...REGIM_IMPLICIT, banca: BANCA });
  if (!r.ok) assert.fail(r.motiv);
  const s = pregatesteProgram(r.program, 0);
  if (!s.ok) assert.fail(s.motiv);
  const celula = 0.1;
  const F = campNou({ x0: 0, y0: 0, latime: 300, inaltime: 200, celula, sus: 0 });
  ruleaza(F, s.scula, s.mutari);
  for (const g of s.apoi ?? []) ruleaza(F, g.scula, g.mutari);
  compacteaza(F);
  const z = (x: number, y: number): number => valoare(F, Math.round(x / celula - 0.5), Math.round(y / celula - 0.5));
  const k = 1 / Math.tan((59 * Math.PI) / 180);
  for (const x of XS) {
    assert.ok(Math.abs(z(x, 100) - (-12 + 0.05 * Math.SQRT2 * k)) < 1e-4, `centrul ${x}: ${z(x, 100)}`);
    assert.equal(z(x + 3, 100), 0);
    assert.equal(z(x + 16, 100), 0);
  }
});

test('banca oprită sau lipsă: aceleași mișcări ca înainte; GRBL 1.1 o refuză; o bancă cu greșeli se refuză, cu motiv', () => {
  const fara = programDinDocument(deschis());
  const oprita = programDinDocument(deschis(), { ...REGIM_IMPLICIT, banca: { ...BANCA, pornita: false } });
  assert.ok(fara.ok && oprita.ok);
  if (fara.ok && oprita.ok) {
    assert.deepEqual(oprita.program, fara.program);
    assert.equal(fara.program.banca, undefined);
  }
  const cu = programDinDocument(deschis(), { ...REGIM_IMPLICIT, banca: BANCA });
  if (!cu.ok) assert.fail(cu.motiv);
  const g11 = posteaza(cu.program, MONTAJ, GRBL_11, { asteptareAx: 3 });
  assert.equal(g11.ok, false);
  const gresita = programDinDocument(deschis(), { ...REGIM_IMPLICIT, banca: { ...BANCA, pornire: 'M30' } });
  assert.equal(gresita.ok ? '' : gresita.motiv, 'banca de burghie are o greșeală (Setări › Banca de burghie)');
  // Burghiele de alt diametru: nimic la bancă, programul de dinainte (fără motorul ei).
  const alta = programDinDocument(deschis(), { ...REGIM_IMPLICIT, banca: { ...BANCA, burghie: BANCA.burghie.map((b) => ({ ...b, diametru: 6 })) } });
  assert.ok(alta.ok && fara.ok);
  if (alta.ok && fara.ok) assert.deepEqual(alta.program, fara.program);
});

test('oracolul băncii prinde ce trebuie (martorii): fără G4 P0, mutare cu burghiele jos, gaura ratată, pasul peste', () => {
  const r = programDinDocument(deschis(), { ...REGIM_IMPLICIT, banca: BANCA });
  if (!r.ok) assert.fail(r.motiv);
  const t = posteaza(r.program, MONTAJ, GRBLHAL, { asteptareAx: 3 });
  if (!t.ok) assert.fail(t.motiv);
  const bun = textProgram(t);
  const judeca = (text: string): string | null => judecaProgramBanca(text, BANCA.burghie, GAURI, BANCA.pauza);
  assert.match(judeca(bun.replace('G4 P0.000\nM64 P1', 'M64 P1')) ?? '', /fără G4 P0/);
  assert.match(judeca(bun.replace('M64 P1\n', 'M64 P1\nG0 X51.000\n')) ?? '', /XY cu burghiele jos/);
  assert.match(judeca(bun.replace('G4 P0.500', 'G4 P0.100')) ?? '', /pauza pistonului/);
  assert.match(judecaProgramBanca(bun, BANCA.burghie, GAURI.map((g) => ({ ...g, pas: 3 })), BANCA.pauza) ?? '', /pasul/);
  assert.match(judecaProgramBanca(bun, BANCA.burghie, GAURI.slice(1), BANCA.pauza) ?? '', /nicio gaură/);
});

test('doar găurirea în centru merge la bancă: gaura Ø8, în elice cu freza Ø5, rămâne frezei și cu un burghiu Ø8 în bancă (§3)', () => {
  const cu8: BancaBurghie = {
    ...BANCA, burghie: [...BANCA.burghie, { numar: 6, dx: 0, dy: 60, dz: -30, diametru: 8, unghi: 118, coboara: 'M64 P6', ridica: 'M65 P6' }],
  };
  const r = programDinDocument(deschis(), { ...REGIM_IMPLICIT, banca: cu8 });
  if (!r.ok) assert.fail(r.motiv);
  const m = r.program.miscari;
  assert.deepEqual(m.flatMap((x) => (x.tip === 'eticheta' ? [x.text] : [])), ['banca: coborârea 1, B1 B2 B3 B4 B5, 12 mm', 'i/mare: cerc, găurire în elice, 12 mm']);
  assert.deepEqual(m.filter((x) => x.tip === 'burghie').map((x) => (x.tip === 'burghie' ? x.jos : [])), [[1, 2, 3, 4, 5], []]);
});

test('programul cu bancă trece granița workerului exact (pornirea și oprirea băncii, burghiele, banca programului)', () => {
  const r = programDinDocument(deschis(), { ...REGIM_IMPLICIT, banca: BANCA });
  if (!r.ok) assert.fail(r.motiv);
  const pk = impacheteaza(r.program);
  const d = despacheteaza(structuredClone(pk, { transfer: transferabileProgram(pk) }));
  assert.deepStrictEqual(d, r.program);
  assert.equal(JSON.stringify(d), JSON.stringify(r.program));
  assert.deepEqual(d.miscari.filter((x) => x.tip === 'banca'), [{ tip: 'banca', pornita: true }, { tip: 'banca', pornita: false }]);
});
