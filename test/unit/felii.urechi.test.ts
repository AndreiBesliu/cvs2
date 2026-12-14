/**
 * Urechile conturului feliilor (ADR 0394, „Taie în felii…”), după recenzia lotului: feliile ies la export și cu o freză a
 * conturului mai groasă decât urechea de pornire (21.C↑f), pe o buclă prea scurtă pentru patru urechi (21.C↑g), iar culoarul
 * unei urechi nu lasă lemn peste altă insulă a aceleiași felii (21.C↑h).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { incarca } from '../../src/model/incarcare.ts';
import { executa, istoricNou } from '../../src/model/jurnal.ts';
import { comenziFelii } from '../../src/cam/feliiPiese.ts';
import { programDinDocument, REGIM_IMPLICIT } from '../../src/cam/job.ts';
import { doarFoaia } from '../../src/model/foi.ts';
import { stratDinGrila } from '../../src/relief/strat.ts';
import type { ResurseRelief } from '../../src/relief/resurse.ts';
import type { Document, Operatie } from '../../src/model/document.ts';

type Liber = Record<string, unknown>;
const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const CM = 0.5;

const plata = (diametru: number): Liber => ({ numar: 1, nume: `plata ${diametru}`, diametru });
const bila = { numar: 2, nume: 'freza bila', diametru: 6, forma: { tip: 'bila' } };
const operatii = (deg: Liber): Liber[] => [
  {
    id: 'deg', tip: 'degrosare', noduri: ['m'], scula: deg, latura: 'pe-linie', sens: 'urcare', adancime: 18, pas: 4, pasLateral: 2.4,
    degrosare: { adaos: 0.5, unghi: 0 }, urechi: null, rampa: null, intrari: null, colturi: null,
  },
  {
    id: 'fin', tip: 'finisare', noduri: ['m'], scula: bila, latura: 'pe-linie', sens: 'urcare', adancime: 18, pas: 4, pasLateral: 1.5,
    finisare: { unghi: 0 }, urechi: null, rampa: null, intrari: null, colturi: null,
  },
];

/** Un relief pe grila dată (în mm, NaN = fără model), pus pe foaia f1 (300 × 200) la (40, 40), cu degroșarea și finisarea. */
async function reliefPe(v: Float64Array, nx: number, ny: number, deg: Liber, grosime: number): Promise<{ doc: Document; rs: ResurseRelief }> {
  const st = await stratDinGrila(v, nx, ny);
  const forma = { tip: 'relief', nx, ny, celula: CM, straturi: [{ id: 's', mod: 'aduna', vizibil: true, dale: st.amprenta }] };
  const r = incarca({
    schema: 43, rev: 0,
    piese: [{
      id: 'p', nume: 'Relief', operatii: operatii(deg),
      radacina: { tip: 'grup', id: 'g', matrice: { ...I }, copii: [{ tip: 'element', id: 'm', forma, matrice: { ...I } }] },
    }],
    foi: [{ id: 'f1', stoc: { latime: 300, inaltime: 200, grosime }, material: 'MDF', instante: [{ id: 'i', piesa: 'p', x: 40, y: 40, rotire: 0 }] }],
  });
  if (!r.ok) assert.fail(r.motiv);
  return { doc: r.doc, rs: { [st.amprenta]: { text: st.text, octeti: Object.fromEntries(st.octeti) } } };
}

/** Semisfera de rază R, centrată pe o grilă de (2R + 4) / CM celule pe latură (NaN în afara ei). */
function semisfera(R: number): { v: Float64Array; n: number } {
  const n = Math.round((2 * R + 4) / CM), c = n * CM / 2, v = new Float64Array(n * n).fill(NaN);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const r = Math.hypot((i + 0.5) * CM - c, (j + 0.5) * CM - c);
      if (r <= R) v[j * n + i] = Math.sqrt(R * R - r * r);
    }
  }
  return { v, n };
}

const profilulFeliei = (d: Document, idFoaie: string): Operatie => {
  const f = d.foi.find((x) => x.id === idFoaie)!;
  return d.piese.find((p) => p.id === f.instante[0]!.piesa)!.operatii.find((o) => o.tip === 'profil' && o.latura === 'exterior')!;
};

test('21.C↑f: cu o plată Ø10 a degroșării, urechile conturului au cel puțin Ø + 2 (12 mm), iar fiecare felie iese la export', async () => {
  const { v, n } = semisfera(20);
  const { doc, rs } = await reliefPe(v, n, n, plata(10), 8);
  const r = comenziFelii(doc, 'f1', 'i', 'm', { nx: n, ny: n, celula: CM, z: v }, { cerere: { fel: 'grosime', grosime: 8 } });
  if (!r.ok) assert.fail(r.motiv);
  assert.equal(r.felii.length, 3);
  const d = executa(istoricNou(doc), r.comanda).doc;
  for (const [k, idF] of r.foi.entries()) {
    const pr = programDinDocument(doarFoaia(d, idF), REGIM_IMPLICIT, 0, false, undefined, rs);
    assert.ok(pr.ok, `felia ${k + 1}: ${pr.ok ? '' : pr.motiv}`);
    const prof = profilulFeliei(d, idF);
    assert.equal(prof.scula.diametru, 10, `felia ${k + 1}: freza conturului e plata degroșării`);
    assert.equal(prof.urechi?.latime, 12, `felia ${k + 1}: urechea, Ø + 2`);
  }
});

test('21.C↑f: cu freza Ø6 (sau mai subțire), urechea rămâne de 8 mm, ca până acum', async () => {
  const { v, n } = semisfera(20);
  for (const D of [3, 6]) {
    const { doc } = await reliefPe(v, n, n, plata(D), 8);
    const r = comenziFelii(doc, 'f1', 'i', 'm', { nx: n, ny: n, celula: CM, z: v }, { cerere: { fel: 'grosime', grosime: 8 } });
    if (!r.ok) assert.fail(r.motiv);
    const d = executa(istoricNou(doc), r.comanda).doc;
    for (const idF of r.foi) assert.equal(profilulFeliei(d, idF).urechi?.latime, 8, `Ø${D}`);
  }
});
