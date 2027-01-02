/**
 * Modul pânzei al sculpturii (ADR 0381 §4–§5, felia 22.A↑c), partea pură:
 * - peticul tușei văzute e chiar desenul de pe planșă: pe toată grila, pixel cu pixel, ce dă workerul (compusul, redus cu
 *   `factorReducere`, umbrit), și cu reducerea 2 (peste 2048 de celule), pe o felie și cu stratul ales din tușă;
 * - un petic mic, pus peste desenul de dinainte, dă desenul de după, pixel cu pixel (blocurile vecine își refac panta);
 * - compusul tușei: stratul ales la locul lui printre cele vizibile, cel nou deasupra, care adună;
 * - forma după tușă: stratul copt (fără rețetă și fără `conservativ`), stratul nou „Sculptură”, harta schimbată între timp,
 *   plafonul straturilor;
 * - octeții doar ai dalelor citite; ștergerea spre dedesubt cere compusul de sub strat doar pe modurile care nu adună;
 * - evenimentul ferestrei, același în panou și în editare.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STRATURI_RELIEF_MAXIM, type FormaRelief, type StratRelief } from '../../src/model/document.ts';
import { compune } from '../../src/relief/compunere.ts';
import { valoriDala } from '../../src/relief/dala.ts';
import { dale as numarDale } from '../../src/relief/grila.ts';
import { aplicaTusa, type TusaDate } from '../../src/relief/sculptura.ts';
import { stratDinGrila } from '../../src/relief/strat.ts';
import { factorReducere, reduce, umbreste } from '../../src/relief/umbrire.ts';
import { zFelie } from '../../src/model/fereastraFelie.ts';
import { aplicaTusa as aplicaInWorker, cereSub, compusTusa, formaDupaTusa, octetiPentru, stratLucru, type StratLucru } from '../../src/app/reliefSculptura.ts';
import { compusCelula, marimeImagine, petic, type StratVazut } from '../../src/app/sculpturaDesen.ts';

type G = { readonly nx: number; readonly ny: number; readonly celula: number };
/** Dalele unei grile, citite o dată fiecare (ca `citireDale`, pe care o folosește modul). */
const sursa = (v: ArrayLike<number>, g: G) => {
  const { tx } = numarDale(g.nx, g.ny), cache = new Map<number, Float32Array>();
  return (k: number): Float32Array => {
    let d = cache.get(k);
    if (!d) { d = valoriDala(v, g.nx, g.ny, k % tx, Math.floor(k / tx)); cache.set(k, d); }
    return d;
  };
};

/** Desenul workerului (ca `desen` din `calculRelief.ts`): compusul, fereastra feliei, redus și umbrit. */
function desenWorker(g: G, straturi: ReadonlyArray<{ readonly mod: StratVazut['mod']; readonly v: Float32Array }>, felie?: { readonly jos: number; readonly sus: number }) {
  const compus = compune(g.nx * g.ny, straturi.map((s) => ({ mod: s.mod, vizibil: true, valori: s.v })));
  if (felie) for (let k = 0; k < compus.length; k++) compus[k] = zFelie(compus[k]!, felie);
  const k = factorReducere(g.nx, g.ny), r = reduce(compus, g.nx, g.ny, k);
  return umbreste(r.valori, r.nx, r.ny, g.celula * k);
}

function grila(g: G, z: (i: number, j: number) => number): Float32Array {
  const v = new Float32Array(g.nx * g.ny);
  for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++) v[j * g.nx + i] = z(i, j);
  return v;
}

test('peticul pe toată grila e desenul workerului, pixel cu pixel (reducerea 1 și 2, o felie, stratul ales din tușă)', () => {
  for (const [g, felie] of [[{ nx: 90, ny: 70, celula: 0.4 }, undefined], [{ nx: 2100, ny: 30, celula: 0.1 }, undefined],
    [{ nx: 80, ny: 60, celula: 0.5 }, { jos: 0.5, sus: 2 }]] as const) {
    const a = grila(g, (i, j) => 0.02 * i + 0.5 * Math.sin(j / 7)), b = grila(g, (i, j) => ((i + j) % 9 === 0 ? NaN : 1 + 0.1 * Math.cos(i / 5)));
    const date: TusaDate = { pensula: { fel: 'adauga', raza: 3, taria: 1, inaltime: 1.2, cadere: 'neteda', spre: 'dedesubt' }, mod: 'inalt', puncte: [2, 3, 6, 9] };
    const t = aplicaTusa(g, date, { strat: sursa(b, g) });
    const dupa = Float32Array.from(b), { tx } = numarDale(g.nx, g.ny);
    for (const [k, nou] of t.dale()) {
      const ti = k % tx, tj = Math.floor(k / tx);
      for (let q = 0; q < 65_536; q++) {
        const i = ti * 256 + (q % 256), j = tj * 256 + Math.floor(q / 256);
        if (i < g.nx && j < g.ny) dupa[j * g.nx + i] = nou[q]!;
      }
    }
    const asteptat = desenWorker(g, [{ mod: 'aduna', v: a }, { mod: 'inalt', v: dupa }], felie);
    const c = { ...g, straturi: [{ mod: 'aduna' as const, dala: sursa(a, g) }, { mod: 'inalt' as const, dala: sursa(b, g) }], tinta: 1, valoare: t.valoare, ...(felie ? { felie } : {}) };
    const p = petic(c, { i0: 0, j0: 0, i1: g.nx - 1, j1: g.ny - 1 }), m = marimeImagine(g.nx, g.ny);
    assert.deepEqual([p.x, p.y, p.latime, p.inaltime], [0, 0, m.latime, m.inaltime], JSON.stringify(g));
    assert.deepEqual([asteptat.latime, asteptat.inaltime], [m.latime, m.inaltime]);
    let diferite = 0;
    for (let q = 0; q < p.rgba.length; q++) if (p.rgba[q] !== asteptat.rgba[q]) diferite++;
    assert.equal(diferite, 0, `${JSON.stringify(g)}: ${diferite} octeți diferiți`);
  }
});

test('un petic mic, pus peste desenul de dinainte, dă desenul de după, pixel cu pixel', () => {
  const g: G = { nx: 120, ny: 80, celula: 0.5 }, v = grila(g, (i, j) => 0.03 * i + 0.01 * j);
  const date: TusaDate = { pensula: { fel: 'scoate', raza: 4, taria: 0.8, inaltime: 2, cadere: 'sferica', spre: 'dedesubt' }, mod: 'aduna', puncte: [20, 20, 30, 24] };
  const t = aplicaTusa(g, date, { strat: sursa(v, g) });
  const inainte = desenWorker(g, [{ mod: 'aduna', v }]);
  const dupa = Float32Array.from(v);
  for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++) dupa[j * g.nx + i] = t.valoare(i, j);
  const asteptat = desenWorker(g, [{ mod: 'aduna', v: dupa }]);
  // Cutia celulelor schimbate (cea dată de segmente), apoi peticul ei, lipit în desenul de dinainte.
  let i0 = Infinity, j0 = Infinity, i1 = -Infinity, j1 = -Infinity;
  for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++) if (dupa[j * g.nx + i] !== v[j * g.nx + i]) { i0 = Math.min(i0, i); i1 = Math.max(i1, i); j0 = Math.min(j0, j); j1 = Math.max(j1, j); }
  const p = petic({ ...g, straturi: [{ mod: 'aduna', dala: sursa(v, g) }], tinta: 0, valoare: t.valoare }, { i0, j0, i1, j1 });
  assert.ok(p.latime < g.nx && p.inaltime < g.ny, 'un petic, nu tot desenul');
  const lipit = Uint8ClampedArray.from(inainte.rgba);
  for (let y = 0; y < p.inaltime; y++) for (let x = 0; x < p.latime; x++) {
    for (let c = 0; c < 4; c++) lipit[4 * ((p.y + y) * g.nx + p.x + x) + c] = p.rgba[4 * (y * p.latime + x) + c]!;
  }
  let diferite = 0;
  for (let q = 0; q < lipit.length; q++) if (lipit[q] !== asteptat.rgba[q]) diferite++;
  assert.equal(diferite, 0, `${diferite} octeți diferiți`);
});

const strat = (id: string, p: Partial<StratRelief> = {}): StratRelief => ({ id, mod: 'aduna', vizibil: true, dale: 'a'.repeat(64), ...p });
const forma = (straturi: StratRelief[]): FormaRelief => ({ tip: 'relief', nx: 10, ny: 10, celula: 1, straturi });

test('compusul unei celule e cel al lui `compune`, bit cu bit (fiecare pas în Float32), pe toate modurile', () => {
  // Valori în Float32 pe care suma în dublă precizie nu le dă la fel (0,1 + 0,2 + 0,7…): otrava M01 a scăpat pe desen.
  const moduri: ReadonlyArray<StratVazut['mod']> = ['aduna', 'aduna', 'scade', 'inmulteste', 'aduna', 'inalt', 'jos', 'aduna'];
  const valori = [0.1, 0.2, 0.7, 1.3, 0.3, 0.05, 9, 0.1].map((x) => new Float32Array(65_536).fill(x));
  const c = { nx: 4, ny: 4, celula: 1, straturi: moduri.map((mod, s) => ({ mod, dala: () => valori[s]! })), tinta: -1, valoare: () => NaN };
  const asteptat = compune(65_536, moduri.map((mod, s) => ({ mod, vizibil: true, valori: valori[s]! })))[0]!;
  assert.ok(Object.is(compusCelula(c, 1, 1), asteptat), `${compusCelula(c, 1, 1)} față de ${asteptat}`);
  for (let n = 1; n <= moduri.length; n++) {
    const cn = { ...c, straturi: c.straturi.slice(0, n) };
    assert.ok(Object.is(compusCelula(cn, 2, 3), compune(65_536, moduri.slice(0, n).map((mod, s) => ({ mod, vizibil: true, valori: valori[s]! })))[0]!), `${n} straturi`);
  }
});

test('compusul tușei: stratul ales la locul lui printre cele vizibile; cel nou, deasupra, care adună', () => {
  const f = forma([strat('s1'), strat('s2', { vizibil: false }), strat('s3', { mod: 'jos' })]);
  const gol = new Map<string, StratLucru>(), v = (): number => 7;
  const c = compusTusa(f, gol, 's3', v);
  assert.deepEqual([c.straturi.map((s) => s.mod), c.tinta], [['aduna', 'jos'], 1]);
  const n = compusTusa(f, gol, null, v);
  assert.deepEqual([n.straturi.map((s) => s.mod), n.tinta], [['aduna', 'jos', 'aduna'], 2]);
  assert.equal(compusTusa(f, gol, 's2', v).tinta, -1, 'un strat ascuns nu se vede');
});

test('forma după tușă: stratul copt; stratul nou „Sculptură”; harta schimbată între timp; plafonul straturilor', () => {
  const f = forma([strat('s1', { dale: 'b'.repeat(64), conservativ: true }), strat('s2', { dale: 'c'.repeat(64), nume: 'Cupolă', reteta: { v: 1 } as unknown as NonNullable<StratRelief['reteta']> })]);
  const copt = formaDupaTusa(f, 's2', 'c'.repeat(64), 'd'.repeat(64), 'Sculptură');
  assert.deepEqual(copt?.forma.straturi[1], { id: 's2', mod: 'aduna', vizibil: true, dale: 'd'.repeat(64), nume: 'Cupolă' });
  assert.equal(copt?.id, 's2');
  const conservativ = formaDupaTusa(f, 's1', 'b'.repeat(64), 'e'.repeat(64), 'Sculptură');
  assert.ok(conservativ && !('conservativ' in conservativ.forma.straturi[0]!), 'conservativul pleacă');
  assert.equal(formaDupaTusa(f, 's2', 'x'.repeat(64), 'd'.repeat(64), 'Sculptură'), null, 'harta schimbată între timp');
  const nou = formaDupaTusa(f, null, null, 'f'.repeat(64), 'Sculptură');
  assert.deepEqual([nou?.id, nou?.forma.straturi.at(-1)], ['s3', { id: 's3', nume: 'Sculptură', mod: 'aduna', vizibil: true, dale: 'f'.repeat(64) }]);
  const plin = forma(Array.from({ length: STRATURI_RELIEF_MAXIM }, (_, k) => strat(`s${k + 1}`)));
  assert.equal(formaDupaTusa(plin, null, null, 'f'.repeat(64), 'Sculptură'), null);
});

test('octeții doar ai dalelor citite; ștergerea spre dedesubt cere compusul de sub strat doar pe modurile care nu adună', async () => {
  const g: G = { nx: 600, ny: 300, celula: 1 }, v = grila(g, (i, j) => 0.01 * i + 0.002 * j);
  const s = await stratDinGrila(v, g.nx, g.ny), l = stratLucru('s1', 'aduna', s.text, s.amprenta, Object.fromEntries(s.octeti));
  if (!l) assert.fail('stratul');
  const o = octetiPentru(l, new Set([0, 4]));
  assert.deepEqual(Object.keys(o).sort(), [s.harta.dale[0], s.harta.dale[4]].sort());
  const p = { fel: 'sterge', raza: 2, taria: 1, inaltime: 1, cadere: 'neteda', spre: 'dedesubt' } as const;
  assert.deepEqual(['aduna', 'scade', 'inmulteste', 'inlocuieste', 'inalt', 'jos'].map((mod) => cereSub({ pensula: p, mod: mod as TusaDate['mod'], puncte: [] })),
    [false, false, false, true, true, true]);
  assert.equal(cereSub({ pensula: { ...p, spre: 'zero' }, mod: 'inlocuieste', puncte: [] }), false);
  assert.equal(cereSub({ pensula: { ...p, fel: 'netezeste' }, mod: 'inlocuieste', puncte: [] }), false);
});

test('o tușă sub pasul cuantizării nu schimbă nimic: fără strat nou, fără scriere în bază (nu „s-a schimbat între timp”)', async () => {
  // Recenzia lui 22.A↑a–c: Adaugă cu h = 10⁻⁶ mm pe un relief neted schimbă valorile în Float32, dar dala cuantizată iese
  // aceeași; workerul întorcea `schimbate` nevid cu harta veche, iar modul spunea „s-a schimbat între timp” și arunca tușele.
  // Fără schimbare, nicio scriere în bază (aici nu e IndexedDB: o scriere ar arunca).
  const g: G = { nx: 200, ny: 200, celula: 0.5 }, v = grila(g, (i, j) => Math.fround(5 * Math.sin(i * 0.05) + 5 * Math.cos(j * 0.04)));
  const s = await stratDinGrila(v, g.nx, g.ny), l = stratLucru('s1', 'inlocuieste', s.text, s.amprenta, Object.fromEntries(s.octeti));
  if (!l) assert.fail('stratul');
  const f: FormaRelief = { ...forma([strat('s1', { mod: 'inlocuieste', dale: s.amprenta })]), nx: g.nx, ny: g.ny, celula: g.celula };
  for (const [fel, inaltime, taria] of [['adauga', 1e-6, 1], ['netezeste', 1, 0.0001]] as const) {
    const d: TusaDate = { pensula: { fel, raza: 5, taria, inaltime, cadere: 'neteda', spre: 'dedesubt' }, mod: 'inlocuieste', puncte: [50, 50, 60, 55] };
    const t = aplicaTusa(g, d, { strat: l.dala });
    assert.ok([...t.dale().values()].some((x, n) => x.some((y, q) => y !== l.dala([...t.dale().keys()][n]!)[q])), `${fel}: valorile se schimbă în Float32`);
    const r = await aplicaInWorker(f, new Map([['s1', l]]), 's1', d, t.citite(), t.cititeSub());
    assert.deepEqual(r, { ok: true, strat: null }, fel);
  }
});

test('evenimentul care pornește modul e același în panou și în editare', () => {
  const nume = (cale: string): string | undefined => /const EVENIMENT_SCULPTURA = '([^']+)'/.exec(readFileSync(new URL(`../../${cale}`, import.meta.url), 'utf8'))?.[1];
  const p = nume('src/app/PanouProprietati.tsx'), e = nume('src/app/Editare.tsx');
  assert.ok(p !== undefined && p === e, `${p} față de ${e}`);
});
