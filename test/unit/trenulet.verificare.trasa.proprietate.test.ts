/**
 * Căderea trasă (ADR 0415; felia 3.Cg-16), pe scene din sămânță: turnuri de cutii fără prindere (un stâlp pe masă, uneori
 * cu o consolă, o placă pe el, una sau două sarcini pe placă), uneori cu plăcile întinse peste doi stâlpi, uneori cu o piesă
 * cu talpă îngustă și braț, aplecată peste un turn, cu o sarcină pe ea (din 3.Cg-17: uneori grea, adusă pe talpă, deci
 * stă fără să se mai aplece, deși singură se sprijinea de turn). Proba nu socotește ea fizica: judecă verdictele motorului față de
 * scena fără piesele căzute, judecată tot de motor, și față de contactele pe care le dă el (`staPe`), în ambele sensuri:
 *
 * 1. **Nicio piesă care stă nu stă doar pe piese care cad** (`staPe`): o piesă care nu e pe masă stă pe cel puțin o piesă
 *    care stă.
 * 2. **Închiderea:** scena fără toate piesele care cad (cu un cub mic, departe, pe masă, ca masa să rămână la z = 0) lasă în
 *    picioare toate piesele care stăteau: verificarea nu tace despre una care, fără ce cade, nu mai stă.
 * 3. **Geamănul:** scena fără piesele care cad singure (fără `trasa`), judecată de motor, din care se scot apoi, din nou și
 *    din nou, piesele rămase fără sprijin spre masă (plutesc acolo, deși în scena întreagă nu), dă exact piesele trase:
 *    cad acolo (sau rămân fără sprijin) cele cu `trasa`, cu același fel și cu aceeași cauză, și doar ele (o piesă care stă
 *    și fără ele nu e trasă). Geamănul face pașii motorului, deci prinde verdictele copiate greșit, nu o fizică greșită: aceea
 *    o judecă proprietatea 5, pe altă scenă.
 * 4. **Cauza:** o piesă trasă are o cauză a ei (greutatea de deasupra, a pieselor sprijinite, vecina care nu ține) sau
 *    piesele cu care cade (`odataCu`), fiecare căzută și lângă ea: pe care stă sau, pentru o vecină de care s-a sprijinit
 *    aplecată, cu cutiile la cel mult 10 mm (o aplecare de cel mult 15° coboară capătul unei piese de până la 30 mm cu mai
 *    puțin de 8 mm); niciuna care stă pe ea (o sarcină nu ține o piesă: piesa se judecă întâi singură, ADR 0347); una care
 *    nu e trasă nu are `odataCu`.
 * 5. **Nevoia (din 3.Cg-17):** o piesă trasă fără o cauză a ei nu stă nici în scena doar cu ea și cu piesele care stau sub
 *    ea (`staPe`, din nou și din nou, până la masă): fără vecinele și fără sarcinile ei (o sarcină nu ține o piesă, ADR 0347;
 *    o vecină care stă scoasă doar o lasă cu mai puțin sprijin).
 *
 * Pazele cer ca scenele să ajungă la toate felurile: piese trase destule, unele trase de o piesă de care se sprijineau
 * (nu pe care stăteau), lanțuri (trase de una trasă) și piese care ating una care cade, dar stau.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { L, type P3, type Tri } from './ajutor-plasa-lego.ts';

type Prindere = { fel: string; p: number[]; d: number[]; lung: number };
type Transf = { m: number[]; t: number[] };
type DeVerificat = { T: Transf; tri: readonly Tri[]; prinderi: readonly Prindere[]; cheie?: string };
type Verdict = { cade: boolean; rastoarna: boolean; greutate: boolean; sprijinita: boolean; vecinaCade: boolean; trasa?: boolean; odataCu?: number[]; pluteste: boolean; staPe: number[] };
const Lm = L as unknown as { verificaModel(piese: readonly DeVerificat[]): { piese: Verdict[]; bucati: number } };

function cutie(a: P3, b: P3): Tri[] {
  const v = (k: number): P3 => [k & 1 ? b[0] : a[0], k & 2 ? b[1] : a[1], k & 4 ? b[2] : a[2]];
  const fete = [[0, 2, 3, 1], [4, 5, 7, 6], [0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5]];
  const tri: Tri[] = [];
  for (const [p, q, r, s] of fete) tri.push([v(p!), v(q!), v(r!)], [v(p!), v(r!), v(s!)]);
  return tri;
}
type Desen = { cutii: [P3, P3][] };
const dinDesen = (d: Desen, k: number): DeVerificat => ({
  T: { m: [1, 0, 0, 0, 1, 0, 0, 0, 1], t: [0, 0, 0] }, tri: d.cutii.flatMap(([a, b]) => cutie(a, b)), prinderi: [],
  cheie: `p${k}|${JSON.stringify(d.cutii)}`,
});
/** Cubul mic de pe masă, departe de tot: ține masa la z = 0 când piesele de pe ea sunt scoase. */
const ANCORA: DeVerificat = { T: { m: [1, 0, 0, 0, 1, 0, 0, 0, 1], t: [0, 0, 0] }, tri: cutie([-1000, 0, 0], [-999.9, 0.1, 0.1]), prinderi: [], cheie: 'ancora' };

function aleator(samanta: number) {
  let s = samanta >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** Pe zecimi de milimetru, ca fețele să se atingă exact. */
const z10 = (x: number) => Math.round(x * 10) / 10;

function scena(samanta: number): Desen[] {
  const r = aleator(samanta), intre = (a: number, b: number) => z10(a + (b - a) * r());
  const desene: Desen[] = [];
  const nT = 1 + Math.floor(r() * 3), hComun = intre(10, 22), pas = intre(16, 34);
  const varfuri: { x0: number; x1: number; z: number }[] = [];
  for (let t = 0; t < nT; t++) {
    const x0 = z10(t * pas), w = intre(2, 9), h = r() < 0.4 ? hComun : intre(10, 22);
    const stalp: [P3, P3][] = [[[x0, 0, 0], [x0 + w, 10, h]]];
    // consola, uneori: spre dreapta sau spre stânga, la vârful stâlpului (un stâlp cu consola grea se răstoarnă singur)
    if (r() < 0.5) {
      const c = intre(2, 12), g = intre(2, 4);
      stalp.push(r() < 0.5 ? [[x0 + w, 0, z10(h - g)], [z10(x0 + w + c), 10, h]] : [[z10(x0 - c), 0, z10(h - g)], [x0, 10, h]]);
    }
    desene.push({ cutii: stalp });
    // placa pe stâlp, uneori întinsă departe (cade singură sau, cu o sarcină, sub greutatea ei)
    if (r() < 0.85) {
      const a = intre(-8, 4), lp = intre(6, 28), gr = intre(2, 3), xa = z10(x0 + a), xb = z10(xa + lp), zt = z10(h + gr);
      desene.push({ cutii: [[[xa, 0, h], [xb, 10, zt]]] });
      varfuri.push({ x0: xa, x1: xb, z: zt });
      let jos = { x0: xa, x1: xb, z: zt };
      for (let k = 0; k < 2 && r() < 0.65; k++) {
        const ws = intre(2, 6), xs = intre(jos.x0 - 1, jos.x1 - ws + 1), hs = intre(3, 8), zs = z10(jos.z + hs);
        desene.push({ cutii: [[[xs, 0, jos.z], [z10(xs + ws), 10, zs]]] });
        jos = { x0: xs, x1: z10(xs + ws), z: zs };
      }
    } else varfuri.push({ x0, x1: z10(x0 + w), z: h });
  }
  // piesa aplecată: talpa îngustă la dreapta unui vârf, brațul spre stânga, deasupra lui, cu 0 … 1,5 mm mai sus
  if (r() < 0.45 && varfuri.length) {
    const v = varfuri[Math.floor(r() * varfuri.length)]!, xt = z10(v.x1 + intre(0.5, 6)), wt = intre(1.5, 3);
    const zb = z10(v.z + intre(0, 1.5)), g = intre(3, 5), lb = intre(6, 14), y0 = r() < 0.3 ? intre(-3, 3) : 0;
    desene.push({ cutii: [[[xt, y0, 0], [z10(xt + wt), y0 + 10, z10(zb + g)]], [[z10(xt - lb), y0, zb], [xt, y0 + 10, z10(zb + g)]]] });
    // din 3.Cg-17: o sarcină pe piesa aplecată, uneori grea și deasupra tălpii (o aduce înapoi pe talpă: stă fără să se
    // mai aplece), alteori oriunde pe ea
    if (r() < 0.6) {
      // grea: centrul chiar în talpă, lângă muchia ei din dreapta, iese în consolă spre dreapta (îngustă și deasupra
      // tălpii, n-ar ajunge: brațul trage centrul piesei cu câțiva mm spre stânga)
      const greu = r() < 0.6, ws = greu ? intre(3, 6) : intre(2, 6), zs = z10(zb + g);
      const xs = greu ? z10(xt + wt - intre(0.3, wt * 0.6) - ws / 2) : intre(z10(xt - lb - 1), z10(xt + wt - ws + 1));
      desene.push({ cutii: [[[xs, y0, zs], [z10(xs + ws), y0 + 10, z10(zs + (greu ? intre(10, 20) : intre(3, 8)))]]] });
    }
  }
  return desene;
}

const cazut = (v: Verdict) => v.cade || v.rastoarna;
const sta = (v: Verdict) => !cazut(v) && !v.pluteste;
function cutieDesen(d: Desen): [P3, P3] {
  const a: P3 = [Infinity, Infinity, Infinity], b: P3 = [-Infinity, -Infinity, -Infinity];
  for (const [p, q] of d.cutii) for (let k = 0; k < 3; k++) { a[k] = Math.min(a[k]!, p[k]!, q[k]!); b[k] = Math.max(b[k]!, p[k]!, q[k]!); }
  return [a, b];
}
const langa = (A: Desen, B: Desen, d: number) => { const [a0, a1] = cutieDesen(A), [b0, b1] = cutieDesen(B); return [0, 1, 2].every((k) => a0[k]! <= b1[k]! + d && b0[k]! <= a1[k]! + d); };

test('3.Cg-16, pe 300 de scene din sămânță: piesele care se țin de cele care cad cad și ele, doar ele, cu cauza spusă', () => {
  const nr = { trase: 0, sprijin: 0, lant: 0, cuCauza: 0, ating: 0, nevoie: 0 };
  const rele: string[] = [];
  for (let s = 1; s <= 300; s++) {
    const desene = scena(s * 7919), piese = desene.map(dinDesen), V = Lm.verificaModel(piese).piese;
    const rau = (m: string) => { if (rele.length < 20) rele.push(`scena ${s}: ${m}`); };
    V.forEach((v, i) => {
      // 1. nicio piesă care stă nu stă doar pe piese care cad
      if (sta(v) && v.staPe.length && !v.staPe.some((j) => sta(V[j]!))) rau(`piesa ${i} stă doar pe piese care cad sau plutesc (${v.staPe})`);
      if (sta(v) && V.some((w, j) => j !== i && cazut(w) && langa(desene[i]!, desene[j]!, 0.3))) nr.ating++;
      // 4. cauza
      if (v.trasa) {
        nr.trase++;
        if (!cazut(v)) rau(`piesa ${i} e trasă, dar nu cade`);
        const proprie = v.greutate || v.sprijinita || v.vecinaCade;
        if (proprie) nr.cuCauza++;
        if (!proprie && !v.odataCu?.length) rau(`piesa ${i} e trasă fără cauză`);
        for (const j of v.odataCu ?? []) {
          if (!cazut(V[j]!)) rau(`piesa ${i} cade odată cu ${j}, care nu cade`);
          const peEa = v.staPe.includes(j);
          if (V[j]!.staPe.includes(i)) rau(`piesa ${i} cade odată cu ${j}, care stă pe ea`);
          if (!peEa && !langa(desene[i]!, desene[j]!, 10)) rau(`piesa ${i} cade odată cu ${j}, care nu e lângă ea`);
          if (peEa && !langa(desene[i]!, desene[j]!, 0.3)) rau(`piesa ${i} stă pe ${j}, dar cutiile lor nu se ating`);
          if (V[j]!.trasa) nr.lant++;
          if (!peEa) nr.sprijin++;
        }
      } else if (v.odataCu?.length) rau(`piesa ${i} are odataCu fără să fie trasă`);
      // 5. nevoia: doar cu ea și cu ce stă sub ea, o piesă trasă fără o cauză a ei nu stă
      if (v.trasa && !(v.greutate || v.sprijinita || v.vecinaCade)) {
        const sub = new Set<number>(), stiva = [i];
        while (stiva.length) for (const j of V[stiva.pop()!]!.staPe) if (sta(V[j]!) && !sub.has(j)) { sub.add(j); stiva.push(j); }
        const D = Lm.verificaModel([piese[i]!, ...[...sub].map((j) => piese[j]!), ANCORA]).piese;
        nr.nevoie++;
        if (sta(D[0]!)) rau(`piesa ${i} e trasă, dar stă doar cu piesele de sub ea (${[...sub]})`);
      }
    });
    // 2. închiderea: fără tot ce cade, ce stătea stă
    const ramase = V.map((_, i) => i).filter((i) => !cazut(V[i]!));
    const R = Lm.verificaModel([...ramase.map((i) => piese[i]!), ANCORA]).piese;
    ramase.forEach((i, k) => { if (sta(V[i]!) && !sta(R[k]!)) rau(`piesa ${i} stă, dar fără piesele care cad nu mai stă`); });
    // 3. geamănul: fără piesele care cad singure (și, din nou și din nou, fără cele rămase fără sprijin), cad exact cele trase
    const scoase = new Set(V.map((_, i) => i).filter((i) => cazut(V[i]!) && !V[i]!.trasa)), plutitoare = new Set<number>();
    let fara: number[], G: Verdict[];
    for (;;) {
      fara = V.map((_, i) => i).filter((i) => !scoase.has(i));
      G = Lm.verificaModel([...fara.map((i) => piese[i]!), ANCORA]).piese;
      const noi = fara.filter((i, k) => !V[i]!.pluteste && G[k]!.pluteste);
      noi.forEach((i) => { scoase.add(i); plutitoare.add(i); });
      if (!noi.length) break;
    }
    plutitoare.forEach((i) => {
      const v = V[i]!;
      if (!v.trasa || !v.cade || v.rastoarna) rau(`piesa ${i} rămâne fără sprijin fără piesele care cad, dar nu e trasă (cade)`);
    });
    fara.forEach((i, k) => {
      const v = V[i]!, g = G[k]!;
      if (v.pluteste) return;
      if (!!v.trasa !== cazut(g)) rau(`piesa ${i}: trasă ${!!v.trasa}, dar fără piesele care cad singure ${cazut(g) ? 'cade' : 'stă'}`);
      if (v.trasa && cazut(g) && (g.rastoarna !== v.rastoarna || g.cade !== v.cade)) rau(`piesa ${i}: alt fel decât fără piesele care cad singure`);
      if (v.trasa && (g.greutate !== v.greutate || g.sprijinita !== v.sprijinita || g.vecinaCade !== v.vecinaCade)) rau(`piesa ${i}: altă cauză decât fără piesele care cad singure`);
    });
  }
  assert.deepEqual(rele, []);
  assert.ok(nr.trase >= 60, `piese trase: ${nr.trase}`);
  assert.ok(nr.sprijin >= 5, `trase de o piesă de care se sprijineau: ${nr.sprijin}`);
  assert.ok(nr.lant >= 10, `trase de una trasă: ${nr.lant}`);
  assert.ok(nr.ating >= 20, `piese care ating una care cade și stau: ${nr.ating}`);
  assert.ok(nr.nevoie >= 60, `piese trase fără o cauză a lor, judecate doar cu ce stă sub ele: ${nr.nevoie}`);
  console.log(`trase ${nr.trase}, de sprijin ${nr.sprijin}, în lanț ${nr.lant}, cu o cauză a lor ${nr.cuCauza}, care ating una care cade și stau ${nr.ating}, judecate doar cu ce stă sub ele ${nr.nevoie}`);
});
