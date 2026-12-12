/**
 * Măsura citirii blocurilor de tăieri (ADR 0324, felia 18.1↑h-13): pe un program sintetic mare, cu tăierile în blocuri, memoria
 * și timpul simulării (`pregatesteProgram`) și ale traseului (`siruriDinProgram`), întâi pe programul desfăcut (ce făceau înainte),
 * apoi pe blocuri, citite pe rând; din felia 18.1↑h-14, și postul (GRBL 1.1), pe un program sub plafonul liniilor (cel mult
 * 1,5 milioane de tăieri), iar din 18.1↑h-15, estimarea cu timpii pe mișcare (o limită pe mișcare, ca animația); din 18.1↑h-16, încărcarea
 * senderului, cea de dinainte (textul întreg, un obiect pe linie) și cea pe octeți. Rulare: `node --expose-gc scripts/masura-blocuri.ts [milioane de tăieri, implicit 3]`.
 */
import { performance } from 'node:perf_hooks';
import { desfa, numarMiscari } from '../src/ir/blocuri.ts';
import type { Miscare, Program } from '../src/ir/ir.ts';
import { pregatesteProgram } from '../src/sim/program.ts';
import { siruriDinProgram } from '../src/app/traseuDesen.ts';
import { CONTRACTE } from '../src/post/contracte/index.ts';
import { posteaza } from '../src/post/post.ts';
import { PROFIL_GRBL_11H } from '../src/ir/masini/grbl11h.ts';
import { estimeazaTimp } from '../src/sim/timp.ts';
import { incarcaProgram } from '../src/machine/program.ts';
import { incarcaProgramVechi } from '../test/unit/ajutor-sender-vechi.ts';

const gc = (globalThis as { gc?: () => void }).gc;
if (!gc) throw new Error('rulează cu node --expose-gc');
const milioane = Number(process.argv[2] ?? 3), N = Math.round(milioane * 1e6), PE_LINIE = 1000;

// Un relief în linii de câte 1 000 de puncte: coborârea, apoi blocul, apoi urcarea.
function relief(N: number): Miscare[] {
const miscari: Miscare[] = [{ tip: 'rapida', la: { Z: 5 } }];
for (let l = 0; l * PE_LINIE < N; l++) {
  const y = l * 0.5, n = Math.min(PE_LINIE, N - l * PE_LINIE);
  miscari.push({ tip: 'rapida', la: { X: 0, Y: y } }, { tip: 'taiere', la: { Z: -1 }, avans: 300 });
  const puncte = new Float64Array(3 * n), avansuri = new Float64Array(n).fill(1000);
  for (let k = 0; k < n; k++) { puncte[3 * k] = (k + 1) * 0.1; puncte[3 * k + 1] = y; puncte[3 * k + 2] = -1 - 0.5 * Math.sin(k * 0.01); }
  miscari.push({ tip: 'taieri', puncte, avansuri }, { tip: 'rapida', la: { Z: 5 } });
}
return miscari;
}
const miscari = relief(N);
const program: Program = { axe: ['X', 'Y', 'Z'], scula: { numar: 1, nume: 'bila', diametru: 6, forma: { tip: 'bila' } }, turatie: 18000, zSigur: 5, miscari };
console.log(`Programul: ${numarMiscari(miscari)} de mișcări în ${miscari.length} de obiecte.`);

// Memoria: obiectele (heap) plus tablourile tipizate, care stau în afara lui (`arrayBuffers`): mutările simulării sunt un tablou.
const memorie = (): number => { const m = process.memoryUsage(); return m.heapUsed + m.arrayBuffers; };

function masoara(nume: string, f: () => unknown): void {
  gc!(); gc!();
  const h0 = memorie(), t0 = performance.now();
  const r = f();
  const t = performance.now() - t0, h1 = memorie();
  void r;
  console.log(`  ${nume}: ${Math.round(t)} ms, memoria la capăt, înaintea curățării, +${Math.round((h1 - h0) / 2 ** 20)} MiB (cu rezultatul)`);
}

async function masoaraAsinc(nume: string, f: () => Promise<unknown>): Promise<void> {
  gc!(); gc!();
  const h0 = memorie(), t0 = performance.now();
  const r = await f();
  const t = performance.now() - t0;
  gc!();
  const h1 = memorie();
  void r;
  console.log(`  ${nume}: ${Math.round(t)} ms, memoria ținută de rezultat +${Math.round((h1 - h0) / 2 ** 20)} MiB`);
}

for (const [nume, f] of [
  ['simularea (pregatesteProgram)', (p: Program) => pregatesteProgram(p, 0)],
  ['traseul (siruriDinProgram)', (p: Program) => siruriDinProgram(p.miscari, 0.01)],
] as const) {
  console.log(nume);
  masoara('pe programul desfăcut (înainte)', () => f(desfa(program)));
  masoara('pe blocuri, citite pe rând (acum)', () => f(program));
}

// Postul (felia 18.1↑h-14): pe un program sub plafonul liniilor; rezultatul ținut, ca la export.
const programPost: Program = { ...program, miscari: relief(Math.min(N, 1.5e6)) };
console.log(`postul (posteaza, GRBL 1.1), ${numarMiscari(programPost.miscari)} de mișcări`);
const posteazaPost = () => {
  const r = posteaza(programPost, { foaie: { latime: 200, inaltime: 800, grosime: 18 }, origine: 'stanga-jos', z0: 'sus' }, CONTRACTE['grbl-11'], { asteptareAx: 2 });
  if (!r.ok) throw new Error(r.motiv);
  return r;
};
masoara('pe blocuri', posteazaPost);

// Estimarea (felia 18.1↑h-15): timpii pe mișcare, pe programul scris.
const rp = posteazaPost();
console.log(`estimarea (GRBL 1.1h, o limită pe mișcare), ${rp.linii} de linii`);
masoara('pe programul scris', () => estimeazaTimp(rp.octeti, PROFIL_GRBL_11H, rp.liniiMiscari));

// Încărcarea senderului (felia 18.1↑h-16): pe același program scris; memoria e cea ținută cât programul stă încărcat.
console.log(`încărcarea senderului (incarcaProgram), ${rp.linii} de linii, ${Math.round(rp.octeti.length / 2 ** 20)} MiB de octeți`);
await masoaraAsinc('textul întreg și un obiect pe linie (înainte)', () => incarcaProgramVechi(rp.octeti, { sursa: 'export' }));
await masoaraAsinc('pe octeți (acum)', () => incarcaProgram(rp.octeti, { sursa: 'export' }));
