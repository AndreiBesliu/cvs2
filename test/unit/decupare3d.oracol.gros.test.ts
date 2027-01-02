/**
 * Felia 20.2↑a-4, oracolul decupării cu placa gros legată (`test/oracles/decupare3d.ts`, recenzia lui 20.2↑a-3): placa e doar
 * lemnul de la fund legat de marginea ferestrei prin lemn gros cel puțin cât freza. Proba: programul exportat pentru inelul cu
 * gura de 13 mm (3 urechi, toate pe dinafară), cu încă o ureche pusă de mână pe trecerea de jos, în cavitate: ea leagă piesa
 * de insula din cavitate, care ajunge la placă doar printr-o fâșie de 0,5 mm din gura inelului. Oracolul n-o numără ureche (nu
 * ține de placă), ci bucată deoparte; cu placa de dinainte (orice lemn legat), ar fi fost a patra ureche.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { textProgram } from '../../src/post/octeti.ts';
import { judecaDecuparea } from '../oracles/decupare3d.ts';
import { cazul, decupare, exportaCu, GROSIME_URECHE, inel } from './ajutor-decupare3d-urechi.ts';

/**
 * Pe trecerea de jos, drumul din cavitate de la (82,75; 82,75) la (67,25; 82,75), pus cu o ureche de 8 mm la mijloc (rampele
 * de 3 mm, vârful la Z = −15, ca urechile programului).
 */
function cuUrecheInCavitate(text: string): string {
  const linii = text.split('\n'), tinta = 'G1 X67.250 Y82.750';
  const k = linii.lastIndexOf(tinta);
  assert.ok(k > 0 && linii[k - 1] === 'G1 X82.750 Y82.750', 'drumul din cavitate, pe trecerea de jos');
  linii.splice(k, 1, 'G1 X81.750 Y82.750', 'G1 X78.750 Y82.750 Z-15.000', 'G1 X71.250 Y82.750', 'G1 X68.250 Y82.750 Z-18.000', tinta);
  return linii.join('\n');
}

test('o ureche pusă în cavitatea inelului (gura de 13 mm) nu e ureche pentru oracol: insula nu e placă', async () => {
  const e = await exportaCu(inel(13), decupare({ urechi: { numar: 3, latime: 8, grosime: GROSIME_URECHE } }));
  if (!e.ok) assert.fail(e.motiv);
  const text = textProgram(e.program), caz = cazul(inel(13), 0, false, 3);
  const bun = judecaDecuparea(text, caz);
  assert.deepEqual(bun.incalcari.slice(0, 4), [], JSON.stringify(bun.masuri));
  assert.equal(bun.masuri.urechi, 3);
  const rau = judecaDecuparea(cuUrecheInCavitate(text), caz);
  assert.equal(rau.masuri.urechi, 3, `urechea din cavitate numărată: ${JSON.stringify(rau.masuri)}`);
  assert.ok(rau.masuri.fragmente > bun.masuri.fragmente, `urechea din cavitate, nenumărată deoparte: ${rau.masuri.fragmente} față de ${bun.masuri.fragmente}`);
  assert.ok(rau.masuri.tinuta, 'piesa rămâne ținută de urechile de pe dinafară');
});
