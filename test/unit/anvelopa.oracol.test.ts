/**
 * Anvelopa (ADR 0184, felia 10.6↑a), judecată de oracolul independent (`test/oracles/anvelopa.ts`) pe un corpus din sămânță:
 * formele corpusurilor tăierii (dreptunghiuri rotunjite, cercuri, elipse, poligoane, căi cu arce și cubice, inele), cu
 * instanțele rotite, câte una până la trei, între ghiduri din sămânță (linii, cubice, arce, polilinii; uneori scrise de la
 * dreapta la stânga, iar ordinea alegerii lor amestecată), pe lungime și pe X, la mai multe toleranțe. Fiecare caz: aceleași
 * forme, cu aceeași închidere, la cel mult toleranța de imaginea lor prin hartă, în ambele sensuri; documentul de după trece
 * de ușă.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { converteste } from '../../src/model/conversie.ts';
import { judecaAnvelopa } from '../oracles/anvelopa.ts';
import { formeInstanta, type FormaOracol } from '../oracles/taiere.ts';
import { aplica, documentDin, ghidAleator, pune, type Pusa } from './ajutor-anvelopa.ts';
import { aleator, formaCorpus, intre } from './ajutor-taiere.ts';

const TOLERANTE = [0.005, 0.01, 0.05] as const;
/** Câte cazuri: sub un minut în CI (o probă pe corpus mai lungă se împarte pe părți). */
const CAZURI = 36;

test('corpusul din sămânță: fiecare formă, la cel mult toleranța de imaginea ei prin hartă', () => {
  let cazuri = 0, curbe = 0, maxRel = 0;
  for (let k = 0; k < CAZURI; k++) {
    const r = aleator(184_000 + k);
    const forme: Pusa[] = Array.from({ length: 1 + Math.floor(r() * 3) }, (_, i) => formaCorpus(r, `f${String(i)}`, 500 + 180 * i, 500 + intre(r, -60, 60)));
    const Lx = 1200;
    const j = pune('j', ghidAleator(r, intre(r, 0, 60), Lx)), s = pune('s', ghidAleator(r, intre(r, 180, 260), Lx));
    const ghiduri = r() < 0.5 ? [j, s] : [s, j];
    const ghidare = r() < 0.5 ? 'lungime' as const : 'x' as const;
    const tol = TOLERANTE[k % TOLERANTE.length] as number;
    const puse = [...forme, ...ghiduri];
    const d = documentDin(puse);
    const rez = converteste(d, { fel: 'anvelopa', alese: puse.map((p) => p.instanta.id), toleranta: tol, ghidare });
    const mesaj = `cazul ${String(k)} (${ghidare}, toleranța ${String(tol)})`;
    assert.ok(rez.ok, `${mesaj}: refuzat (${rez.ok ? '' : rez.motiv})`);
    const dupa = aplica(d, rez.piese, mesaj);
    const inainte: FormaOracol[] = [], noi: FormaOracol[] = [];
    for (const f of forme) { inainte.push(...formeInstanta(d, f.instanta.id)); noi.push(...formeInstanta(dupa, f.instanta.id)); }
    const g: [FormaOracol, FormaOracol] = [formeInstanta(d, 'j')[0] as FormaOracol, formeInstanta(d, 's')[0] as FormaOracol];
    assert.deepEqual(formeInstanta(dupa, 'j'), formeInstanta(d, 'j'), `${mesaj}: ghidul de jos, neschimbat`);
    assert.deepEqual(formeInstanta(dupa, 's'), formeInstanta(d, 's'), `${mesaj}: ghidul de sus, neschimbat`);
    const jud = judecaAnvelopa({ inainte, dupa: noi, ghiduri: g, ghidare, toleranta: tol });
    assert.deepEqual(jud.rau, [], mesaj);
    maxRel = Math.max(maxRel, jud.maxim / tol);
    cazuri++;
    curbe += rez.curbe;
  }
  assert.equal(cazuri, CAZURI);
  assert.ok(curbe > 100, 'anvelopa chiar face curbe');
  assert.ok(maxRel > 0.05, `abaterea chiar se apropie de toleranță (cel mult ${maxRel.toFixed(3)} din ea)`);
});
