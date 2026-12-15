/**
 * Măsurătoarea modelului 3D mare (ADR 0350, felia 20.1↑j): o rețea sintetică de ~N triunghiuri (o suprafață ondulată de
 * L × L mm, 0 … 20 mm), cu timpul și memoria fiecărei piese grele, pe drumul aplicației, într-un singur proces Node:
 * STL-ul binar, citirea și amprenta (cererea `citeste` a workerului modelului), câmpul conservativ pe benzi de
 * `RANDURI_BANDA` rânduri (cererea `camp`, câte o bandă pe rând, cum le face fiecare worker), câmpul în CAM
 * (`reliefDinModel`) și finisarea (bilă Ø6). Celula e cea aleasă singură la import (`celulaAutomata`).
 *
 * Rulare: `node --expose-gc scripts/masura-model.ts [N] [L] [pasulLateral]` (implicit 5 000 000, 200 mm și 1,5). Memoria:
 * RSS-ul după fiecare pas și vârful procesului (`maxRSS`). Un fir: în aplicație, benzile merg pe câteva workere deodată.
 */
import { performance } from 'node:perf_hooks';
import { raspundeModel } from '../src/jobs/calculModel.ts';
import { RANDURI_BANDA } from '../src/app/campuriModel.ts';
import { celulaAutomata, grilaModel } from '../src/model3d/camp.ts';
import { cutieAsezata, pregateste } from '../src/model3d/asezare.ts';
import { scrieStlBinar } from '../src/model3d/stl.ts';
import { reliefDinModel } from '../src/cam/modelCam.ts';
import { finisareRelief } from '../src/cam/reliefFinisare.ts';

const N = Number(process.argv[2] ?? 5_000_000), L = Number(process.argv[3] ?? 200), S = Number(process.argv[4] ?? 1.5);
const mb = (): number => Math.round(process.memoryUsage().rss / 1048576);
const varfProces = (): number => Math.round(process.resourceUsage().maxRSS / 1024);
async function pas<T>(nume: string, f: () => T | Promise<T>): Promise<T> {
  (globalThis as { gc?: () => void }).gc?.();
  const t0 = performance.now(), r = await f(), t = performance.now() - t0;
  console.log(`${nume.padEnd(44)} ${(t / 1000).toFixed(2).padStart(8)} s   RSS ${String(mb()).padStart(6)} MB   vârful ${String(varfProces()).padStart(6)} MB`);
  return r;
}

// G × G vârfuri, 2 · (G − 1)² triunghiuri.
const G = Math.max(2, Math.round(Math.sqrt(N / 2)) + 1), T0 = 2 * (G - 1) ** 2;
console.log(`Rețeaua: ${T0} triunghiuri (${G}² vârfuri), ${L} × ${L} mm; finisarea cu bila Ø6, pasul lateral ${S} mm.`);
const octeti = await pas('STL-ul binar', () => {
  const T = new Float32Array(T0 * 9), h = (i: number, j: number): number => {
    const x = i / (G - 1), y = j / (G - 1);
    return 10 + 6 * Math.sin(7 * x) * Math.cos(5 * y) + 3 * Math.sin(40 * x * y);
  };
  let o = 0;
  const v = (i: number, j: number): void => { T[o++] = (i / (G - 1)) * L; T[o++] = (j / (G - 1)) * L; T[o++] = h(i, j); };
  for (let j = 0; j < G - 1; j++) for (let i = 0; i < G - 1; i++) { v(i, j); v(i + 1, j); v(i + 1, j + 1); v(i, j); v(i + 1, j + 1); v(i, j + 1); }
  return scrieStlBinar(T);
});
console.log(`  ${(octeti.byteLength / 1048576).toFixed(0)} MB`);
const citit = await pas('citirea și amprenta (cererea „citeste”)', () => raspundeModel({ tip: 'citeste', format: 'stl', fisier: octeti }));
if (citit.raspuns.tip !== 'citeste' || !citit.raspuns.ok) throw new Error('citirea a refuzat');
const retea = citit.raspuns.retea;
const cutie = cutieAsezata(retea, pregateste({})), c = celulaAutomata(cutie.marime), g = grilaModel(cutie.marime, c);
console.log(`  celula ${c} mm, grila ${g.nx} × ${g.ny}, ${Math.ceil(g.ny / RANDURI_BANDA)} benzi de ${RANDURI_BANDA} rânduri`);
const v = new Float32Array(g.nx * g.ny);
let maxBanda = 0;
await pas('câmpul, bandă cu bandă, cu toată rețeaua (cum era înainte de 20.1↑j)', async () => {
  for (let j0 = 0; j0 < g.ny; j0 += RANDURI_BANDA) {
    const t0 = performance.now(), j1 = Math.min(g.ny, j0 + RANDURI_BANDA);
    const r = await raspundeModel({ tip: 'camp', retea, asezare: {}, celula: c, j0, j1 });
    if (r.raspuns.tip !== 'camp' || !r.raspuns.ok) throw new Error('banda a refuzat');
    v.set(r.raspuns.v, g.nx * j0);
    maxBanda = Math.max(maxBanda, performance.now() - t0);
  }
});
console.log(`  banda cea mai lungă: ${(maxBanda / 1000).toFixed(2)} s`);
// Drumul aplicației din 20.1↑j: întâi rețeaua împărțită pe benzi, apoi fiecare bandă doar cu triunghiurile ei.
const w = new Float32Array(g.nx * g.ny);
let maxBucata = 0, maxBanda2 = 0;
const imp = await pas('împărțirea rețelei pe benzi (cererea „imparte”)', () =>
  raspundeModel({ tip: 'imparte', retea: retea.slice(), asezare: {}, celula: c, banda: RANDURI_BANDA }));
if (imp.raspuns.tip !== 'imparte' || !imp.raspuns.ok) throw new Error('împărțirea a refuzat');
const { benzi, min, marime } = imp.raspuns;
const total = benzi.reduce((s, b) => s + b.length, 0);
for (const b of benzi) maxBucata = Math.max(maxBucata, b.byteLength);
console.log(`  bucățile: ${(total * 4 / 1048576).toFixed(0)} MB în total (rețeaua: ${(retea.byteLength / 1048576).toFixed(0)} MB), cea mai mare ${(maxBucata / 1048576).toFixed(1)} MB`);
await pas('câmpul pe bucăți, bandă cu bandă', async () => {
  for (let k = 0, j0 = 0; j0 < g.ny; k++, j0 += RANDURI_BANDA) {
    const t0 = performance.now(), j1 = Math.min(g.ny, j0 + RANDURI_BANDA);
    const r = await raspundeModel({ tip: 'camp', retea: benzi[k]!, asezare: {}, celula: c, j0, j1, cutie: { min, marime } });
    if (r.raspuns.tip !== 'camp' || !r.raspuns.ok) throw new Error('banda a refuzat');
    w.set(r.raspuns.v, g.nx * j0);
    maxBanda2 = Math.max(maxBanda2, performance.now() - t0);
  }
});
console.log(`  banda cea mai lungă: ${(maxBanda2 / 1000).toFixed(2)} s`);
for (let i = 0; i < v.length; i++) if (!Object.is(v[i], w[i])) throw new Error(`câmpul pe bucăți diferă la celula ${i}`);
console.log('  același câmp, celulă cu celulă');
const relief = await pas('câmpul în CAM (reliefDinModel)', () => reliefDinModel({ nx: g.nx, ny: g.ny, v }, c, { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }));
const f = await pas(`finisarea (bilă Ø6, pasul lateral ${S})`, () => finisareRelief({
  reliefuri: [relief], freza: { fel: 'bila', raza: 3 }, unghi: 0, nealiniat: false, margine: 'perete',
  pasLateral: S, pas: 30, adancime: 25, zSigur: 5, avans: 1000, avansPlonjare: 300,
}));
console.log(`  ${f.ok ? `${f.miscari.length} mișcări, ${f.linii} linii, ${f.treceri} treceri` : f.motiv}`);
console.log(`Vârful procesului: ${varfProces()} MB.`);
