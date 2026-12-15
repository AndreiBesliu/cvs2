/**
 * Proba urechilor la export (ADR 0210, felia 11.3↑c) pe o felie (ADR 0394, felia 21.C↑k; linia 3D). O singură felie de 10: o
 * cupolă de rază 10 și, în jurul ei, un inel plat (înalt de 1,5) de la raza `rInel` la 50, ca în probele urechilor feliei
 * (`felii.urechi.test.ts`). Golul inelului se taie prin foaie pe dinăuntru, fără urechi (`comenziFelii`): tot ce e în el cade,
 * deci și cupola, ale cărei urechi o țin doar de lemnul din gol. Exportul o spune (`desprinse`), la orice rază a inelului: pe
 * inelele măsurate în ADR 0394 (22, 26, 27, 32) și pe unul departe de urechi (40). Martorul, fără inel: cupola ține de foaie,
 * nimic desprins. Doar proba; programul nu se schimbă.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './limbi.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { executa, istoricNou } from '../../src/model/jurnal.ts';
import { comenziFelii } from '../../src/cam/feliiPiese.ts';
import { partiCuUrechi, type ParteCuUrechi } from '../../src/cam/partiUrechi.ts';
import { doarFoaia } from '../../src/model/foi.ts';
import { stratDinGrila } from '../../src/relief/strat.ts';
import { calculeazaExportul } from '../../src/jobs/calculCam.ts';
import type { ParteDesprinsa } from '../../src/jobs/protocolCam.ts';

const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const CM = 0.5;
const R_EXT = 50;
const PLATA_10 = { numar: 1, nume: 'plata 10', diametru: 10 };
const BILA_6 = { numar: 2, nume: 'freza bila', diametru: 6, forma: { tip: 'bila' } };
const OPERATII = [
  {
    id: 'deg', tip: 'degrosare', noduri: ['m'], scula: PLATA_10, latura: 'pe-linie', sens: 'urcare', adancime: 18, pas: 4, pasLateral: 2.4,
    degrosare: { adaos: 0.5, unghi: 0 }, urechi: null, rampa: null, intrari: null, colturi: null,
  },
  {
    id: 'fin', tip: 'finisare', noduri: ['m'], scula: BILA_6, latura: 'pe-linie', sens: 'urcare', adancime: 18, pas: 4, pasLateral: 1.5,
    finisare: { unghi: 0 }, urechi: null, rampa: null, intrari: null, colturi: null,
  },
];

/**
 * Felia cupolei cu inelul de la `rInel` (fără inel, cu `null`), pe foaia f1 (300 × 200 × 10) la (40, 40): părțile tăiate prin
 * foaie de un profil exterior cu urechi, piesele desprinse spuse de export și centrul cupolei în lume.
 */
async function felia(rInel: number | null): Promise<{ parti: ParteCuUrechi[]; desprinse: readonly ParteDesprinsa[]; X: number; Y: number }> {
  const n = 2 * Math.round(R_EXT + 2) / CM, c = n * CM / 2, v = new Float64Array(n * n).fill(NaN);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const r = Math.hypot((i + 0.5) * CM - c, (j + 0.5) * CM - c);
      if (r <= 10) v[j * n + i] = 10 * Math.sqrt(1 - (r / 10) ** 2);
      else if (rInel !== null && r >= rInel && r <= R_EXT) v[j * n + i] = 1.5;
    }
  }
  const st = await stratDinGrila(v, n, n);
  const forma = { tip: 'relief', nx: n, ny: n, celula: CM, straturi: [{ id: 's', mod: 'aduna', vizibil: true, dale: st.amprenta }] };
  const r = incarca({
    schema: 47, rev: 0,
    piese: [{
      id: 'p', nume: 'Relief', operatii: OPERATII,
      radacina: { tip: 'grup', id: 'g', matrice: { ...I }, copii: [{ tip: 'element', id: 'm', forma, matrice: { ...I } }] },
    }],
    foi: [{ id: 'f1', stoc: { latime: 300, inaltime: 200, grosime: 10 }, material: 'MDF', instante: [{ id: 'i', piesa: 'p', x: 40, y: 40, rotire: 0 }] }],
  });
  if (!r.ok) assert.fail(r.motiv);
  const f = comenziFelii(r.doc, 'f1', 'i', 'm', { nx: n, ny: n, celula: CM, z: v }, { cerere: { fel: 'grosime', grosime: 10 } });
  if (!f.ok) assert.fail(f.motiv);
  assert.equal(f.felii.length, 1);
  const df = doarFoaia(executa(istoricNou(r.doc), f.comanda).doc, f.foi[0]!);
  const rs = { [st.amprenta]: { text: st.text, octeti: Object.fromEntries(st.octeti) } };
  const e = await calculeazaExportul(df, { origine: 'stanga-jos', z0: 'sus', strategieScula: 'fisiere-separate' }, rs);
  if (!e.ok) assert.fail(e.motiv);
  return { parti: partiCuUrechi(df), desprinse: e.desprinse, X: 40 + c, Y: 40 + c };
}

/** Cea mai mare distanță de la (X, Y) la un vârf al poligonului părții. */
const razaParte = (p: ParteCuUrechi, X: number, Y: number): number => {
  let m = 0;
  for (let k = 0; k + 1 < p.poligon.length; k += 2) m = Math.max(m, Math.hypot(p.poligon[k]! - X, p.poligon[k + 1]! - Y));
  return m;
};

for (const rInel of [22, 26, 27, 32, 40]) {
  test(`21.C↑k: cu inelul de la ${rInel}, golul lui cade prin foaie cu tot cu cupola, iar exportul o spune`, async () => {
    const o = await felia(rInel);
    // Două părți tăiate prin foaie de profilul exterior cu urechi: conturul cupolei, în golul inelului, și conturul de afară
    // al inelului. Cupola e cea din gol (toate vârfurile sub raza inelului); inelul, cealaltă.
    assert.equal(o.parti.length, 2, JSON.stringify(o.parti.map((p) => p.element)));
    const cupola = o.parti.filter((p) => razaParte(p, o.X, o.Y) < rInel);
    assert.equal(cupola.length, 1, `părțile din golul inelului: ${o.parti.map((p) => razaParte(p, o.X, o.Y).toFixed(2)).join(', ')}`);
    // Desprinsă e doar cupola, la centrul ei; inelul ține de foaie prin urechile conturului lui de afară.
    assert.deepEqual(o.desprinse.map((d) => d.element), [cupola[0]!.element]);
    assert.ok(Math.abs(o.desprinse[0]!.x - o.X) < 0.01 && Math.abs(o.desprinse[0]!.y - o.Y) < 0.01, JSON.stringify(o.desprinse[0]));
  });
}

test('21.C↑k: martorul fără inel: cupola ține de foaie prin urechile ei, nimic desprins', async () => {
  const o = await felia(null);
  assert.equal(o.parti.length, 1);
  assert.ok(razaParte(o.parti[0]!, o.X, o.Y) < 22);
  assert.deepEqual(o.desprinse, []);
});
