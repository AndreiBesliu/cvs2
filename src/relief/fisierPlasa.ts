/**
 * Fișierele plasei reliefului (ADR 0296, felia 24.1↑a), în `src/relief` (le scrie workerul reliefului, care nu importă ușile):
 *
 * - **STL binar:** antetul de 80 de octeți („cncvs2 relief, mm”, niciodată „solid”, ca să nu fie citit ca text), numărul
 *   fețelor, apoi fiecare față: normala (unitară, din sensul vârfurilor), cele trei vârfuri, Float32, little-endian, și doi
 *   octeți nuli;
 * - **OBJ:** un comentariu de cap (și numele reliefului, pe un rând), fiecare vârf o dată (`v`, în ordinea primei folosiri,
 *   la 0,0001 mm), apoi fețele (`f`, indicii de la 1). Scris în bucăți, ca un relief mare să nu ceară un singur text uriaș.
 *
 * Unitatea e milimetrul (ADR 0296 §4: sistemul reliefului, Z = 0 la planul zero).
 */
import { varfPlasa, type PlasaRelief } from './plasa.ts';

const ANTET_STL = 'cncvs2 relief, mm';

/** STL-ul binar al plasei. */
export function stl(p: PlasaRelief): Uint8Array<ArrayBuffer> {
  const f = p.fete.length / 3, b = new Uint8Array(84 + 50 * f), dv = new DataView(b.buffer);
  b.fill(0x20, 0, 80);
  for (let k = 0; k < ANTET_STL.length; k++) b[k] = ANTET_STL.charCodeAt(k);
  dv.setUint32(80, f, true);
  const a = new Float64Array(3), c = new Float64Array(3), d = new Float64Array(3);
  for (let t = 0; t < f; t++) {
    varfPlasa(p, p.fete[3 * t]!, a);
    varfPlasa(p, p.fete[3 * t + 1]!, c);
    varfPlasa(p, p.fete[3 * t + 2]!, d);
    const ux = c[0]! - a[0]!, uy = c[1]! - a[1]!, uz = c[2]! - a[2]!, vx = d[0]! - a[0]!, vy = d[1]! - a[1]!, vz = d[2]! - a[2]!;
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.sqrt(nx * nx + ny * ny + nz * nz);
    if (l > 0) { nx /= l; ny /= l; nz /= l; }
    const o = 84 + 50 * t;
    dv.setFloat32(o, nx, true); dv.setFloat32(o + 4, ny, true); dv.setFloat32(o + 8, nz, true);
    for (const [q, v] of [[0, a], [1, c], [2, d]] as const) {
      for (let k = 0; k < 3; k++) dv.setFloat32(o + 12 + 12 * q + 4 * k, v[k]!, true);
    }
  }
  return b;
}

/** Un număr la 0,0001 mm, fără zerourile de la coadă (și fără „-0”). */
function numar(x: number): string {
  const s = x.toFixed(4).replace(/\.?0+$/, '');
  return s === '-0' ? '0' : s;
}

/** OBJ-ul plasei, în bucăți de text UTF-8. */
export function obj(p: PlasaRelief, nume?: string): Array<Uint8Array<ArrayBuffer>> {
  const enc = new TextEncoder(), parti: Array<Uint8Array<ArrayBuffer>> = [];
  let bucata: string[] = [];
  const scrie = (linie: string): void => {
    bucata.push(linie);
    if (bucata.length >= 50_000) { parti.push(enc.encode(bucata.join(''))); bucata = []; }
  };
  scrie(`# ${ANTET_STL}\n`);
  if (nume !== undefined && nume.trim() !== '') scrie(`# ${nume.replace(/[\r\n]+/g, ' ').trim()}\n`);
  const indice = new Map<number, number>(), v = new Float64Array(3);
  for (const k of p.fete) {
    if (indice.has(k)) continue;
    indice.set(k, indice.size + 1);
    varfPlasa(p, k, v);
    scrie(`v ${numar(v[0]!)} ${numar(v[1]!)} ${numar(v[2]!)}\n`);
  }
  for (let t = 0; t < p.fete.length; t += 3) {
    scrie(`f ${indice.get(p.fete[t]!)!} ${indice.get(p.fete[t + 1]!)!} ${indice.get(p.fete[t + 2]!)!}\n`);
  }
  if (bucata.length > 0) parti.push(enc.encode(bucata.join('')));
  return parti;
}
