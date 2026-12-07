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
import { judecaAnvelopa, medieYOracol } from '../oracles/anvelopa.ts';
import { esantioane, formeInstanta, type FormaOracol } from '../oracles/taiere.ts';
import type { FormaDoc, VarfDoc } from '../../src/model/document.ts';
import { aplica, cale, documentDin, ghidAleator, pune, type Pusa } from './ajutor-anvelopa.ts';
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

test('oracolul: media lui y pe lungime, pe hârtie (polilinia cu laturi inegale)', () => {
  // (0, 0) → (90, 0) → (100, 10): 90 · 0 + √200 · 5, împărțit la 90 + √200 ≈ 0,679 (media simplă a eșantioanelor ar da 2,5).
  const f = formeInstanta(documentDin([pune('g', cale([[0, 0], [90, 0], [100, 10]]))]), 'g')[0] as FormaOracol;
  const asteptat = (Math.SQRT2 * 10 * 5) / (90 + Math.SQRT2 * 10);
  assert.ok(Math.abs(medieYOracol(f) - asteptat) <= 1e-6, String(medieYOracol(f)));
});

/**
 * Ghidul de jos cu segmente de lungimi foarte diferite: câteva laturi scurte sus, la stânga, și una lungă care coboară (o
 * polilinie), sau o cubică cu mânerele la început (parametrul merge încet acolo); deasupra, o linie înclinată, aproape.
 * Media simplă a eșantioanelor l-ar pune pe el sus; pe lungime rămâne jos.
 */
function josInegal(r: () => number, Lx: number): FormaDoc {
  const y0 = intre(r, 13, 15);
  if (r() < 0.5) {
    const n = 4 + Math.floor(r() * 8), x1 = Lx * intre(r, 0.06, 0.12);
    const v: VarfDoc[] = Array.from({ length: n + 1 }, (_, i): VarfDoc => ({ p: { x: (x1 * i) / n, y: y0 }, s: { tip: 'L' } }));
    v.push({ p: { x: Lx, y: intre(r, -2, 2) }, s: { tip: 'L' } });
    return { tip: 'cale', inchis: false, varfuri: v };
  }
  return { tip: 'cale', inchis: false, varfuri: [
    { p: { x: 0, y: y0 }, s: { tip: 'C', c1: { x: Lx * intre(r, 0, 0.03), y: y0 }, c2: { x: Lx * intre(r, 0.03, 0.08), y: y0 + intre(r, 0, 1) } } },
    { p: { x: Lx, y: intre(r, -2, 2) }, s: { tip: 'L' } },
  ] };
}

test('ghiduri apropiate, de feluri diferite (o linie și o curbă), unde media simplă și media pe lungime nu se potrivesc', () => {
  let cazuri = 0, dezacord = 0;
  for (let k = 0; k < 12; k++) {
    const r = aleator(184_500 + k);
    const Lx = 200;
    const forme: Pusa[] = [formaCorpus(r, 'f0', 300, 300)];
    const jos = josInegal(r, Lx), sus = cale([[0, intre(r, 16, 20)], [Lx, intre(r, 3, 6)]]);
    const j = pune('j', jos), s = pune('s', sus);
    const ghiduri = r() < 0.5 ? [j, s] : [s, j];
    const tol = 0.01;
    const puse = [...forme, ...ghiduri];
    const d = documentDin(puse);
    const gj = formeInstanta(d, 'j')[0] as FormaOracol, gs = formeInstanta(d, 's')[0] as FormaOracol;
    assert.ok(medieYOracol(gj) < medieYOracol(gs), `cazul ${String(k)}: pe lungime, ghidul inegal e jos`);
    const simpla = (f: FormaOracol): number => { const q = esantioane(f, 4096); return q.reduce((a, p) => a + p.y, 0) / q.length; };
    if (simpla(gj) > simpla(gs)) dezacord++;
    const rez = converteste(d, { fel: 'anvelopa', alese: puse.map((p) => p.instanta.id), toleranta: tol, ghidare: 'lungime' });
    assert.ok(rez.ok, `cazul ${String(k)}: refuzat (${rez.ok ? '' : rez.motiv})`);
    const dupa = aplica(d, rez.piese, `cazul ${String(k)}`);
    const jud = judecaAnvelopa({
      inainte: formeInstanta(d, 'f0'), dupa: formeInstanta(dupa, 'f0'), ghiduri: [gj, gs], ghidare: 'lungime', toleranta: tol,
    });
    assert.deepEqual(jud.rau, [], `cazul ${String(k)}`);
    cazuri++;
  }
  assert.equal(cazuri, 12);
  assert.ok(dezacord >= 4, `media simplă chiar ar alege celălalt ghid (în ${String(dezacord)} din 12 cazuri)`);
});
