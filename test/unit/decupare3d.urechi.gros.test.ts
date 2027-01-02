/**
 * Felia 20.2↑a-4, probele lemnului gros (ADR 0352 §3, recenzia lui 20.2↑a-3): pe decuparea 3D, o ureche ține doar de lemn legat
 * de placă prin lemn gros cel puțin cât freza. În gura unui inel de 12,75–14 mm, cele două treceri lasă între ele o fâșie de
 * 0,5–1,6 mm, iar insula din cavitate nu ține nimic: nicio ureche în cavitate, la nicio rotire, iar oracolul decupării (cu
 * placa gros legată) găsește toate urechile punți între piesă și placă, cu piesa ținută. Înaintea feliei, la n = 3, una din
 * cele trei urechi cădea în cavitate (12,75 / 13 / 13,5 mm, la toate rotirile).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { textProgram } from '../../src/post/octeti.ts';
import { judecaDecuparea } from '../oracles/decupare3d.ts';
import { cazul, centreUrechiGcode, decupare, exportaCu, GROSIME_URECHE, inel } from './ajutor-decupare3d-urechi.ts';

/** Punctul din lume în coordonatele piesei așezate la (60, 60), rotită cu `r` grade. */
function inPiesa(x: number, y: number, r: number): readonly [number, number] {
  const t = (r * Math.PI) / 180, dx = x - 60, dy = y - 60;
  return [Math.cos(-t) * dx - Math.sin(-t) * dy, Math.sin(-t) * dx + Math.cos(-t) * dy];
}

for (const w of [12.5, 12.75, 13.5, 14]) {
  test(`inelul cu gura de ${w} mm, 3 urechi: niciuna în cavitate, la 0°, 90°, 180°, 270°`, async () => {
    for (const r of [0, 90, 180, 270]) {
      const e = await exportaCu(inel(w), decupare({ urechi: { numar: 3, latime: 8, grosime: GROSIME_URECHE } }), { rotire: r });
      if (!e.ok) assert.fail(e.motiv);
      const text = textProgram(e.program), centre = centreUrechiGcode(text, 18, GROSIME_URECHE);
      assert.equal(centre.length, 3, `${r}°: ${centre.length} urechi în G-code`);
      for (const [x, y] of centre) {
        const [u, v] = inPiesa(x, y, r);
        assert.ok(!(u > 4 && u < 26 && v > 4 && v < 26), `${r}°: ureche în cavitate, la (${u.toFixed(2)}, ${v.toFixed(2)}) în piesă`);
      }
      const j = judecaDecuparea(text, cazul(inel(w), r, false, 3));
      assert.deepEqual(j.incalcari.slice(0, 4), [], `${r}°: ${JSON.stringify(j.masuri)}`);
      assert.equal(j.masuri.urechi, 3);
      assert.ok(j.masuri.tinuta, `${r}°: piesa nu e ținută`);
      assert.deepEqual((e.avertismente ?? []).filter((a) => /urechi/.test(a)), [], `${r}°: nicio ureche lipsă`);
    }
  });
}
