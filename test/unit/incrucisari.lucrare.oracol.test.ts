/**
 * Lucrarea încrucișărilor împletite (felia 16.B↑c) judecată de oracolul independent (`test/oracles/incrucisari.ts`, scris de
 * o sesiune nouă doar din ADR 0306 §2, fără `src/`): fiecare caz pe hârtie din `incrucisari.cazuri.ts` devine un document
 * (căile ca elemente ale unei piese, mutate cu (100, 100) pe o foaie mare), iar programul exportat de aplicație trece prin
 * `judecaProgramul`: inelul din jurul canelurilor de deasupra, adâncimea pe liniile căilor, freza sub hârtie, pasul pe
 * trecere. Un caz pe care hârtia îl refuză trebuie refuzat și de lucrare.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { incarca } from '../../src/model/incarcare.ts';
import { programDinDocument, REGIM_IMPLICIT } from '../../src/cam/job.ts';
import { calculeazaExport } from '../../src/ui/actiuniExportCalcul.ts';
import { VERSIUNE_SCHEMA, type Document } from '../../src/model/document.ts';
import { CAZURI } from '../oracles/incrucisari.cazuri.ts';
import { judecaProgramul, peHartie, type Cale, type Freza, type OperatieIncrucisari, type Pct } from '../oracles/incrucisari.ts';
import { textProgram } from '../../src/post/octeti.ts';

type Liber = Record<string, unknown>;
const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const DX = 100, DY = 100;
const FOAIE = { latime: 400, inaltime: 400, grosime: 18 };

const muta = (p: Pct): Pct => ({ x: p.x + DX, y: p.y + DY });
function mutata(op: OperatieIncrucisari): OperatieIncrucisari {
  return {
    ...op,
    cai: op.cai.map((c) => ({ inchis: c.inchis, varfuri: c.varfuri.map((v) => ({ p: muta(v.p), s: v.s })) })),
    incrucisari: { ...op.incrucisari, ...(op.incrucisari.inversate ? { inversate: op.incrucisari.inversate.map(muta) } : {}) },
  };
}
function sculaDoc(f: Freza): Liber {
  const baza = { numar: 1, nume: `freza ${f.tip}`, diametru: f.diametru };
  if (f.tip === 'plata') return baza;
  if (f.tip === 'v') return { ...baza, forma: { tip: 'v', unghi: f.unghi, ...(f.varf !== undefined ? { varf: f.varf } : {}) } };
  if (f.tip === 'bila') return { ...baza, forma: { tip: 'bila' } };
  if (f.tip === 'toroidala') return { ...baza, forma: { tip: 'toroidala', raza: f.raza } };
  return { ...baza, forma: { tip: 'profil', puncte: f.puncte.map(([r, h]) => [r, h]) } };
}
const formaCale = (c: Cale): Liber => ({ tip: 'cale', inchis: c.inchis, varfuri: c.varfuri.map((v) => ({ p: { x: v.p.x, y: v.p.y }, s: v.s })) });
function documentDin(op: OperatieIncrucisari): Document {
  const inc = op.incrucisari;
  const o: Liber = {
    id: 'o', tip: 'profil', noduri: op.cai.map((_, k) => `e${k}`), scula: sculaDoc(op.freza), latura: 'pe-linie', sens: 'urcare',
    adancime: op.adancime, pas: op.pas, urechi: null, rampa: null, intrari: null, colturi: null,
    incrucisari: { joc: inc.joc, lungimeRampa: inc.lungimeRampa, ...(inc.forma ? { forma: inc.forma } : {}), ...(inc.inversate ? { inversate: inc.inversate.map((p) => ({ x: p.x, y: p.y })) } : {}) },
    ...(op.canelura ? { canelura: op.canelura } : {}), ...(op.directieInversa ? { directie: 'invers' } : {}),
  };
  const r = incarca({
    schema: VERSIUNE_SCHEMA, rev: 0,
    piese: [{ id: 'p', operatii: [o], radacina: { tip: 'grup', id: 'g', matrice: { ...I }, copii: op.cai.map((c, k) => ({ tip: 'element', id: `e${k}`, forma: formaCale(c), matrice: { ...I } })) } }],
    foi: [{ id: 'f1', stoc: FOAIE, instante: [{ id: 'i', piesa: 'p', x: 0, y: 0, rotire: 0 }] }],
  });
  if (!r.ok) assert.fail(r.motiv);
  return r.doc;
}
/** Fereastra simulării: cutia căilor, lărgită cu raza opririi, rampa și diametrul. */
function grila(op: OperatieIncrucisari): { x0: number; y0: number; latime: number; inaltime: number; celula: number } {
  const xs = op.cai.flatMap((c) => c.varfuri.map((v) => v.p.x)), ys = op.cai.flatMap((c) => c.varfuri.map((v) => v.p.y));
  // Arcele pot ieși din cutia vârfurilor cu cel mult raza lor; cazurile au arce sub 25 mm.
  const m = op.freza.diametru * 2 + op.incrucisari.joc + op.incrucisari.lungimeRampa + 25;
  const x0 = Math.min(...xs) - m, y0 = Math.min(...ys) - m;
  return { x0, y0, latime: Math.max(...xs) + m - x0, inaltime: Math.max(...ys) + m - y0, celula: 0.1 };
}

for (const caz of CAZURI) {
  test(`oracolul independent: ${caz.nume}`, async () => {
    const op = mutata(caz.op);
    const hartie = peHartie(op);
    const doc = documentDin(op);
    const r = programDinDocument(doc, REGIM_IMPLICIT);
    if (hartie.refuzuri.length > 0) {
      assert.equal(r.ok, false, `hârtia refuză (${hartie.refuzuri.map((x) => x.motiv).join(', ')}), lucrarea nu`);
      return;
    }
    if (!r.ok) assert.fail(`hârtia primește, lucrarea refuză: ${r.motiv}`);
    const e = await calculeazaExport(doc, { origine: 'stanga-jos', z0: 'sus' });
    if (!e.ok) assert.fail(e.motiv);
    const j = judecaProgramul({ op, text: textProgram(e.program), grila: grila(op), foaie: FOAIE });
    assert.deepEqual(j.incalcari.map((i) => `[${i.fel}] ${i.mesaj}`), []);
    assert.ok(j.masuri.celuleLinie > 0, 'nicio celulă de pe linii judecată');
  });
}
