/**
 * Rețeaua canonică a unui model 3D (ADR 0351 §1): triunghiurile în ordinea din fișier, câte 9 numere Float32, cu −0 făcut
 * 0, fără cele nefinite sau degenerate; octeții ei („CVM1”, numărul triunghiurilor, numerele, little-endian) și amprenta
 * SHA-256, cheia rețelei în baza din browser. Fără normale, fără contopirea vârfurilor, fără reparații.
 */

/** Rețeaua canonică: 9 numere pe triunghi (x, y, z de trei ori), în unitățile fișierului. */
export type Retea = Float32Array<ArrayBuffer>;

/** Plafoanele importului (ADR 0350 §3): triunghiurile unei rețele și octeții fișierului. */
export const TRIUNGHIURI_MAXIME = 5_000_000;
export const OCTETI_MAXIMI = 300 * 1024 * 1024;

/**
 * Strânge pe loc primele `n` triunghiuri din `T` (deja Float32): −0 devine 0, cele nefinite sau degenerate (produsul
 * vectorial exact 0, în dublă precizie) se scot. Întoarce câte au rămas.
 */
export function strange(T: Float32Array, n: number): number {
  let m = 0;
  for (let k = 0; k < n; k++) {
    const o = 9 * k;
    let bun = true;
    for (let q = 0; q < 9; q++) {
      const v = T[o + q]!;
      if (v !== v || v === Infinity || v === -Infinity) { bun = false; break; }
    }
    if (!bun) continue;
    const ax = T[o]!, ay = T[o + 1]!, az = T[o + 2]!;
    const ux = T[o + 3]! - ax, uy = T[o + 4]! - ay, uz = T[o + 5]! - az, wx = T[o + 6]! - ax, wy = T[o + 7]! - ay, wz = T[o + 8]! - az;
    if (uy * wz - uz * wy === 0 && uz * wx - ux * wz === 0 && ux * wy - uy * wx === 0) continue;
    const d = 9 * m++;
    for (let q = 0; q < 9; q++) T[d + q] = T[o + q]! + 0;
  }
  return m;
}

/** Rețeaua canonică dintr-o listă brută de numere, cu numărul triunghiurilor scoase. */
export function canonic(brut: ArrayLike<number>): { readonly T: Retea; readonly scoase: number } {
  const n = Math.floor(brut.length / 9), T = new Float32Array(9 * n);
  for (let k = 0; k < 9 * n; k++) T[k] = brut[k]!;
  const m = strange(T, n);
  return { T: m === n ? T : T.slice(0, 9 * m), scoase: n - m };
}

/** Octeții rețelei canonice: „CVM1”, numărul triunghiurilor (Uint32), apoi numerele (Float32), little-endian. */
export function octetiRetea(T: Float32Array): Uint8Array<ArrayBuffer> {
  const o = new Uint8Array(8 + 4 * T.length), d = new DataView(o.buffer);
  o[0] = 0x43; o[1] = 0x56; o[2] = 0x4d; o[3] = 0x31;
  d.setUint32(4, T.length / 9, true);
  for (let k = 0; k < T.length; k++) d.setFloat32(8 + 4 * k, T[k]!, true);
  return o;
}

/** Amprenta rețelei: SHA-256 a octeților ei, în hexazecimal mic. */
export async function amprentaRetea(T: Float32Array): Promise<string> {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', octetiRetea(T)));
  let s = '';
  for (const b of h) s += b.toString(16).padStart(2, '0');
  return s;
}

/** Cutia rețelei, în unitățile fișierului (o rețea goală: infinit întors). */
export function cutieRetea(T: Float32Array): { readonly min: [number, number, number]; readonly max: [number, number, number] } {
  const min: [number, number, number] = [Infinity, Infinity, Infinity], max: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  for (let k = 0; k < T.length; k += 3) {
    for (let q = 0; q < 3; q++) {
      const v = T[k + q]!;
      if (v < min[q]!) min[q] = v;
      if (v > max[q]!) max[q] = v;
    }
  }
  return { min, max };
}

/**
 * Rețeaua din octeții ei canonici (inversa lui `octetiRetea`), ori null dacă nu sunt octeții unei rețele: alt antet, o
 * lungime care nu se potrivește cu numărul triunghiurilor, peste plafon. Un număr care nu e finit tot null.
 */
export function reteaDinOcteti(o: Uint8Array): Retea | null {
  if (o.length < 8 || o[0] !== 0x43 || o[1] !== 0x56 || o[2] !== 0x4d || o[3] !== 0x31) return null;
  const d = new DataView(o.buffer, o.byteOffset, o.byteLength), n = d.getUint32(4, true);
  if (n > TRIUNGHIURI_MAXIME || o.length !== 8 + 36 * n) return null;
  const T = new Float32Array(9 * n);
  for (let k = 0; k < T.length; k++) {
    const v = d.getFloat32(8 + 4 * k, true);
    if (!Number.isFinite(v)) return null;
    T[k] = v;
  }
  return T;
}

/**
 * Cel mai lung cuvânt (nume, număr, rând) citit dintr-un model, în caractere (ADR 0158). Sub 16 384: peste, V8 dă șirurilor un
 * hash făcut doar din lungime, deci un `Map` cu nume de aceeași lungime devine o listă, iar timpul, pătratic.
 */
export const CUVANT_MAXIM = 4096;

// Fără `\d+\.?\d*`: cele două șiruri de cifre se pot împărți în mai multe feluri, deci un cuvânt stricat costa pătratic.
const ZECIMAL = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;

/**
 * Un număr scris zecimal (semn, cifre, punct, exponent) și finit, altfel NaN: fără 0x / 0b / 0o, `Infinity`, `1e999` sau
 * text gol, pe care `Number` le-ar primi (cititoarele OBJ și 3MF, felia 20.1↑e-3).
 */
export function numarZecimal(t: string): number {
  if (!ZECIMAL.test(t)) return Number.NaN;
  const x = Number(t);
  return Number.isFinite(x) ? x : Number.NaN;
}
