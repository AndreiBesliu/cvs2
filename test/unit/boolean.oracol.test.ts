/**
 * Booleanul pe oricâte forme (ADR 0186), judecat de oracolul independent (`test/oracles/boolean.ts`) pe un corpus din sămânță:
 * 2–5 forme închise (dreptunghiuri, și rotunjite, cercuri, poligoane, forme din cubice, contururi cu arce), puse aproape una de
 * alta, la rotiri oarecare, alese într-o ordine oarecare, cu toate cele trei operații. Fiecare rezultat: punct cu punct, ce
 * cere ADR-ul; fiecare refuz „disjuncte”, „nimic comun”, „gol”: adevărat pe rețea; refuzurile `complicat` și `esuat`: rare.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { booleanSelectie, type FormaBoolean } from '../../src/model/boolean.ts';
import { formeInstanta } from '../oracles/taiere.ts';
import { judecaBooleanul, judecaRefuzul, regiune, type OperatieOracol } from '../oracles/boolean.ts';
import { docDin, ID } from './ajutor-document.ts';
import { aleator, GENERATORI, intre, stoc, type Gen } from './ajutor-taiere.ts';

const INCHISE = ['dreptunghi', 'cerc', 'poligon', 'cubice', 'arce'];
const OPERATII: readonly OperatieOracol[] = ['reuniune', 'diferenta', 'intersectie'];

/** Regiunea unei forme noi: exteriorul și găurile, citite ca instanțe ale unui document cu ele. */
function regiuneNoua(f: FormaBoolean) {
  const piese = [f.forma, ...f.gauri].map((forma, k) => ({ id: `n${k}`, forma, matrice: { ...ID, e: f.x, f: f.y } }));
  const d = docDin(stoc, ...piese);
  return regiune(piese.flatMap((p) => formeInstanta(d, p.id)));
}

test('corpusul din sămânță: fiecare boolean trece de oracol (punct cu punct), fiecare refuz e adevărat', () => {
  const r = aleator(0x10_7a);
  let reusite = 0, refuzuri = 0, rare = 0;
  const pe: Record<string, number> = {};
  for (let caz = 0; caz < 150; caz++) {
    const n = 2 + Math.floor(r() * 4);
    const forme = Array.from({ length: n }, (_, k) => {
      const fel = INCHISE[Math.floor(r() * INCHISE.length)] as string;
      return { id: `f${k}`, forma: (GENERATORI[fel] as Gen)(r), matrice: { ...ID, e: intre(r, 450, 550), f: intre(r, 450, 550) } };
    });
    const d0 = docDin(stoc, ...forme);
    const foaie = d0.foi[0]!;
    const d = { ...d0, foi: [{ ...foaie, instante: foaie.instante.map((i) => ({ ...i, rotire: [0, 90, 180, 270][Math.floor(r() * 4)] as number })) }] };
    const ordine = forme.map((f) => f.id).sort(() => r() - 0.5);
    const op = OPERATII[Math.floor(r() * 3)] as OperatieOracol;
    const alese = ordine.map((id) => regiune(formeInstanta(d, id)));
    const rez = booleanSelectie(d, 0, ordine, op);
    if (typeof rez === 'string') {
      if (rez === 'complicat' || rez === 'esuat') { rare++; continue; }
      refuzuri++;
      const ab = judecaRefuzul({ alese, op, motiv: rez, pe: 30, margine: 0.01 });
      assert.equal(ab, null, `cazul ${caz} (${op}, ${ordine.join()}): refuzul ${rez}: ${ab}`);
      continue;
    }
    reusite++;
    pe[op] = (pe[op] ?? 0) + 1;
    const ramase = ordine.filter((id) => !rez.sterse.includes(id)).map((id) => regiune(formeInstanta(d, id)));
    if (op !== 'reuniune') assert.ok(rez.sterse[0] === ordine[0] || op === 'intersectie', `cazul ${caz}: piesa se șterge`);
    const ab = judecaBooleanul({ alese, dupa: rez.forme.map(regiuneNoua), ramase, op, pe: 30, margine: 0.01 });
    assert.deepEqual(ab, [], `cazul ${caz} (${op}, ${ordine.join()})`);
  }
  assert.ok(reusite >= 90, `reușite ${reusite}`);
  for (const op of OPERATII) assert.ok((pe[op] ?? 0) >= 15, `${op}: ${pe[op] ?? 0}`);
  assert.ok(rare <= 6, `refuzuri rare (complicat, esuat): ${rare}`);
  assert.ok(refuzuri >= 3, `refuzuri judecate: ${refuzuri}`);
});
