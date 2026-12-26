/**
 * Drumul cel mai scurt prin piesele unui rând (ADR 0297, S1, felia 28.9↑s-1): o permutare a pieselor, fiecare cu pornirea
 * (unde coboară freza) și capătul ei (de unde pleacă), de unde a rămas freza. Întâi cel mai apropiat următor, apoi o
 * îmbunătățire: 2-opt cât toate piesele încep unde se termină (bucle, găuri), apoi mutarea câte unei piese în alt loc (Or-opt),
 * care merge și cu căile deschise (ele nu se întorc). Pașii sunt numărați, nu cronometrați, iar distanțele sunt doar cu
 * + − × ÷ √ (fără `Math.hypot`), deci ordinea e aceeași pe orice mașină. O ordine care nu e mai scurtă decât a desenului lasă
 * ordinea desenului, exact.
 */

export type PunctDrum = { readonly x: number; readonly y: number };
export type PiesaDrum = { readonly start: PunctDrum; readonly capat: PunctDrum };

/** Câte perechi cercetează îmbunătățirea, cel mult, la o chemare (pe 3 000 de piese, câteva treceri întregi). */
export const PASI_DRUM = 24_000_000;

/** O îmbunătățire se ia doar peste acest prag, ca rotunjirile să nu învârtă două ordini egale una în alta. */
const PRAG = 1e-9;

const dist = (a: PunctDrum, b: PunctDrum): number => {
  const dx = a.x - b.x, dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
};

/** Lungimea rapidelor în XY: de la `de` la prima pornire (fără `de`, nimic), apoi de la fiecare capăt la pornirea următoare. */
export function lungimeDrum(piese: readonly PiesaDrum[], ordine: readonly number[], de: PunctDrum | null): number {
  let s = 0;
  let aici = de;
  for (const i of ordine) {
    const p = piese[i] as PiesaDrum;
    if (aici !== null) s += dist(aici, p.start);
    aici = p.capat;
  }
  return s;
}

/** Cel mai apropiat următor; fără `de`, prima piesă a desenului rămâne prima. Pe distanțe egale, cea de dinainte în desen. */
function apropiat(piese: readonly PiesaDrum[], de: PunctDrum | null): number[] {
  const n = piese.length;
  const luat = new Uint8Array(n);
  const rez: number[] = [];
  let aici = de;
  if (aici === null) { rez.push(0); luat[0] = 1; aici = (piese[0] as PiesaDrum).capat; }
  while (rez.length < n) {
    let best = -1, bd = Infinity;
    for (let i = 0; i < n; i++) {
      if (luat[i]) continue;
      const v = dist(aici, (piese[i] as PiesaDrum).start);
      if (v < bd) { bd = v; best = i; }
    }
    rez.push(best);
    luat[best] = 1;
    aici = (piese[best] as PiesaDrum).capat;
  }
  return rez;
}

/** Bugetul comun al îmbunătățirilor: câte perechi mai pot fi cercetate. */
type Buget = { ramase: number };

/**
 * 2-opt pe bucle (pornirea = capătul): întoarce o bucată a ordinii când asta scurtează drumul. Capătul drumului e liber; locul
 * de pornire (`de`, sau prima piesă, când `de` lipsește) rămâne.
 */
function doiOpt(piese: readonly PiesaDrum[], o: number[], de: PunctDrum | null, buget: Buget): void {
  const n = o.length;
  const q = (k: number): PunctDrum => (piese[o[k] as number] as PiesaDrum).start;
  const prim = de === null ? 1 : 0;
  let schimbat = true;
  while (schimbat && buget.ramase > 0) {
    schimbat = false;
    for (let i = prim; i < n - 1 && buget.ramase > 0; i++) {
      const a = i === 0 ? (de as PunctDrum) : q(i - 1);
      const b = q(i);
      const ab = dist(a, b);
      for (let j = i + 1; j < n; j++) {
        buget.ramase--;
        const c = q(j);
        const delta = j === n - 1 ? dist(a, c) - ab : dist(a, c) + dist(b, q(j + 1)) - ab - dist(c, q(j + 1));
        if (delta < -PRAG) {
          for (let x = i, y = j; x < y; x++, y--) { const t = o[x] as number; o[x] = o[y] as number; o[y] = t; }
          schimbat = true;
          break;
        }
      }
    }
  }
}

/**
 * Or-opt: mută câte o piesă în alt loc al ordinii când asta scurtează drumul. Merge și cu căile deschise (pornirea și capătul
 * diferite), fiindcă nu întoarce nimic. Locul de pornire rămâne, ca la 2-opt.
 */
function orOpt(piese: readonly PiesaDrum[], o: number[], de: PunctDrum | null, buget: Buget): void {
  const n = o.length;
  const P = (k: number): PiesaDrum => piese[o[k] as number] as PiesaDrum;
  /** Rapida de la locul k (−1: de unde a rămas freza) la piesa x; fără loc de pornire, 0. */
  const intra = (k: number, x: PiesaDrum): number => (k < 0 ? (de === null ? 0 : dist(de, x.start)) : dist(P(k).capat, x.start));
  const prim = de === null ? 1 : 0;
  let schimbat = true;
  while (schimbat && buget.ramase > 0) {
    schimbat = false;
    for (let i = prim; i < n && buget.ramase > 0; i++) {
      const x = P(i);
      // Ce se câștigă scoțând piesa i: rapida spre ea și cea de după ea, înlocuite cu una peste ea.
      const scoate = intra(i - 1, x) + (i + 1 < n ? dist(x.capat, P(i + 1).start) : 0) - (i + 1 < n ? intra(i - 1, P(i + 1)) : 0);
      for (let j = prim - 1; j < n; j++) {
        // Pusă după locul j (−1: chiar la început); j = i și j = i − 1 o lasă unde e.
        if (j === i || j === i - 1) continue;
        buget.ramase--;
        const urm = j + 1 === i ? j + 2 : j + 1;
        const pune = intra(j, x) + (urm < n ? dist(x.capat, P(urm).start) : 0) - (urm < n ? intra(j, P(urm)) : 0);
        if (pune - scoate < -PRAG) {
          const [m] = o.splice(i, 1);
          o.splice(j < i ? j + 1 : j, 0, m as number);
          schimbat = true;
          break;
        }
      }
      if (schimbat) break;
    }
  }
}

/**
 * Ordinea pieselor pe drumul cel mai scurt, ca permutare a indicilor lor. `de`: unde a rămas freza (null la începutul
 * programului: atunci prima piesă a desenului rămâne prima). Nu mai lungă decât ordinea desenului: altfel, chiar ea.
 */
export function ordineDrumScurt(piese: readonly PiesaDrum[], de: PunctDrum | null): number[] {
  const n = piese.length;
  const desen = Array.from({ length: n }, (_, i) => i);
  if (n < 2) return desen;
  const o = apropiat(piese, de);
  const buget: Buget = { ramase: PASI_DRUM };
  if (piese.every((p) => p.start.x === p.capat.x && p.start.y === p.capat.y)) doiOpt(piese, o, de, buget);
  orOpt(piese, o, de, buget);
  return lungimeDrum(piese, o, de) < lungimeDrum(piese, desen, de) - PRAG ? o : desen;
}
