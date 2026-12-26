/**
 * Îmbinările reliefului pe mașină (ADR 0382, „Probele”): un platou de 3 mm, decupat după un cerc de pe foaie, cu marginea
 * teșită la 30°, pe un relief rotit, finisat cu bila Ø4 și judecat de oracolul 3D: nicio scobitură în model, nimic sub planul
 * zero (fundul ultimei treceri), iar pe material, pasul pe trecere (2 mm) și rapidele în aer. CAM-ul nu se schimbă: compusul nou
 * se taie pe drumul de azi.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reliefInBazin } from '../../src/jobs/bazinRelief.ts';
import { conturCerc } from '../../src/geom/conturBaza.ts';
import { contururiPeGrila } from '../../src/relief/formaPeGrila.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { elementeFoaie } from '../../src/model/lume.ts';
import { VERSIUNE_SCHEMA, type Document } from '../../src/model/document.ts';
import { programDinDocument, REGIM_IMPLICIT } from '../../src/cam/job.ts';
import { IndexO, judecaTraseul, materialO } from '../oracles/relief3d.ts';
import { concat, pasi, rama, triunghiuriLume } from './ajutor-relief-finisare.ts';
import { aplica, strat, valori } from './ajutor-imbinari.ts';

/** Documentul cu relieful rotit, cu stratul dat, finisat cu bila Ø4. */
function doc(dale: string): Document {
  const d = {
    schema: VERSIUNE_SCHEMA, rev: 0,
    piese: [{
      id: 'p',
      radacina: { tip: 'grup', id: 'g', matrice: { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }, copii: [
        { tip: 'element', id: 'r', forma: { tip: 'relief', nx: 48, ny: 48, celula: 0.5, straturi: [{ id: 's1', mod: 'aduna', vizibil: true, dale }] },
          matrice: { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 } },
      ] },
      operatii: [{
        id: 'f', tip: 'finisare', noduri: ['r'], scula: { numar: 2, nume: 'freza bila', diametru: 4, forma: { tip: 'bila' } }, latura: 'pe-linie',
        sens: 'urcare', adancime: 10, pas: 2, pasLateral: 1, finisare: { unghi: 0 }, urechi: null, rampa: null, intrari: null, colturi: null,
      }],
    }],
    foi: [{ id: 'f1', stoc: { latime: 200, inaltime: 150, grosime: 18 }, instante: [{ id: 'i', piesa: 'p', x: 50, y: 30, rotire: 15 }] }],
  };
  const r = incarca(d);
  if (!r.ok) assert.fail(r.motiv);
  return r.doc;
}

test('decuparea teșită la 30°, tăiată: platoul de 3 mm în cercul de rază 10, finisat, judecat de oracolul 3D', async () => {
  const nx = 48, ny = 48, c = 0.5, plin = await strat(new Float64Array(nx * ny).fill(3), nx, ny);
  const el = elementeFoaie(doc(plin.amprenta), 0).find((e) => e.nod === 'r');
  if (!el) assert.fail('relieful');
  const m = el.matrice, [cx, cy] = aplica(m, 12, 12), R = 10;
  const g = contururiPeGrila([conturCerc(cx, cy, R)], m);
  if (!g.ok) assert.fail('cercul');
  const r = await reliefInBazin({
    tip: 'imbinare', nx, ny, celula: c, celulaFoaie: c * g.scara, strat: { mod: 'aduna', vizibil: true, harta: plin.harta, octeti: { ...plin.octeti } },
    imbinare: { fel: 'decupare', contururi: g.contururi, margine: 'tesita', unghi: 30 },
  });
  const nou = valori(r, nx, ny);
  // Pe hârtie: în cerc, min(3, (10 − r) tan 30°); vârful e platoul (3), marginea urcă de la 0.
  let max = -Infinity;
  for (const x of nou.v) if (x === x && x > max) max = x;
  assert.ok(Math.abs(max - 3) < 1e-3, `vârful ${max}`);
  const p = programDinDocument(doc(nou.amprenta), REGIM_IMPLICIT, 0, false, undefined, { [nou.amprenta]: { text: nou.harta, octeti: nou.octeti } });
  if (!p.ok) assert.fail(p.motiv);
  // Compusul: golul e planul zero (ADR 0311 §7); cotele, cu vârful la fața plăcii.
  const z = Float64Array.from(nou.v, (x) => (x === x ? x : 0) - max);
  const rc = { nx, ny, celula: c, z, m };
  const f = { fel: 'bila' as const, R: 2 };
  const traseu = pasi(p.program.miscari, 0, 0);
  assert.ok(traseu.filter((q) => !q.rapida && q.z < -1e-9).length > 100, 'finisarea taie');
  // Fundul ultimei treceri e planul zero (golul decupării): nimic nu coboară sub el, nici între eșantioane.
  const probleme = judecaTraseul(new IndexO(concat(triunghiuriLume(rc), rama(rc, f.R + 2)), 2), f, traseu, { podea: -10, fundTrecere: -max, tol: 1e-6, sub: 8 });
  assert.deepEqual(probleme.slice(0, 3), [], `scobituri sau sub fundul trecerii (${probleme.length})`);
  const jos = Math.min(...traseu.map((q) => q.z));
  assert.ok(jos >= -max - 1e-6, `sub planul zero (${-max}): ${jos}`);
  // Pasul pe trecere, pe material: nicio mutare nu intră în lemn mai mult decât pasul (2 mm), iar rapidele nu-l ating.
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const q of traseu) { x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x); y1 = Math.max(y1, q.y); }
  const mat = materialO(traseu, f, { x0: x0 - f.R - 1, y0: y0 - f.R - 1, x1: x1 + f.R + 1, y1: y1 + f.R + 1 }, 0.2, 0, 0.04);
  assert.ok(mat.taiere > 1, `finisarea taie în lemn (${mat.taiere} mm)`);
  assert.ok(mat.taiere <= 2 + 0.03, `o mutare intră ${mat.taiere} mm în lemn (pasul 2) la ${JSON.stringify(mat.unde)}`);
  assert.equal(mat.rapida, 0, `o rapidă atinge lemnul (${mat.rapida} mm)`);
});
