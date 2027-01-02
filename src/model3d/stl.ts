/**
 * Cititorul STL (ADR 0351 §1): binar dacă mărimea fișierului e exact 84 + 50 · n, cu n citit la octetul 80 (chiar dacă
 * începe cu „solid”); altfel ASCII, dacă începe cu „solid” și rândurile `vertex x y z` sunt un multiplu de 3. Normalele și
 * atributul nu se citesc. ASCII-ul se parcurge pe octeți, rând cu rând, fără un text cât fișierul.
 */
import { CUVANT_MAXIM, OCTETI_MAXIMI, strange, TRIUNGHIURI_MAXIME, type Retea } from './retea.ts';

export type MotivStl = 'format' | 'prea-mare' | 'prea-repetat' | 'prea-complex' | 'fara-triunghiuri';

/**
 * Un model citit (STL; din felia 20.1↑e și OBJ, 3MF): rețeaua canonică, triunghiurile scoase (nefinite, degenerate), felul;
 * `sarite`: ce s-a sărit, numărat (liniile și punctele unui OBJ, obiectele de suport ale unui 3MF); `unitate`: unitatea
 * scrisă în fișier (3MF), deja aplicată (rețeaua e atunci în mm).
 */
export type ModelCitit =
  | {
    readonly ok: true; readonly T: Retea; readonly scoase: number; readonly fel: 'binar' | 'ascii' | 'obj' | '3mf' | '3ds' | 'vrml' | 'dxf';
    readonly sarite?: number; readonly unitate?: string;
  }
  | { readonly ok: false; readonly motiv: MotivStl; readonly triunghiuri?: number };
export type StlCitit = ModelCitit;

export type PlafoaneModel = { readonly triunghiuriMaxime?: number; readonly octetiMaximi?: number; readonly lucruMaxim?: number; readonly noduriMaxime?: number; readonly campuriMaxime?: number; readonly bugetMaxim?: number; readonly varfuriMaxime?: number };
export type PlafoaneStl = PlafoaneModel;

const SPATIU = (b: number): boolean => b === 0x20 || (b >= 0x09 && b <= 0x0d);
const CUVANT = (b: number): boolean => (b >= 0x30 && b <= 0x39) || (b >= 0x41 && b <= 0x5a) || (b >= 0x61 && b <= 0x7a) || b === 0x5f;
const VERTEX = [0x76, 0x65, 0x72, 0x74, 0x65, 0x78], SOLID = [0x73, 0x6f, 0x6c, 0x69, 0x64];

function incepe(o: Uint8Array, i: number, cuvant: readonly number[]): boolean {
  for (let k = 0; k < cuvant.length; k++) if (o[i + k] !== cuvant[k]) return false;
  return true;
}

function gata(T: Float32Array, n: number, fel: 'binar' | 'ascii'): StlCitit {
  const m = strange(T, n);
  if (m === 0) return { ok: false, motiv: 'fara-triunghiuri' };
  return { ok: true, T: (m === n && T.length === 9 * n ? T : T.slice(0, 9 * m)) as Retea, scoase: n - m, fel };
}

function ascii(o: Uint8Array, maxim: number): StlCitit {
  let i = o[0] === 0xef && o[1] === 0xbb && o[2] === 0xbf ? 3 : 0;
  while (i < o.length && SPATIU(o[i]!)) i++;
  if (!incepe(o, i, SOLID) || (i + 5 < o.length && CUVANT(o[i + 5]!))) return { ok: false, motiv: 'format' };
  let T = new Float32Array(9 * 1024), numere = 0;
  const cap: number[] = [0, 0, 0], coada: number[] = [0, 0, 0];
  while (i < o.length) {
    // Un rând: până la LF sau CR.
    let sf = i;
    while (sf < o.length && o[sf] !== 0x0a && o[sf] !== 0x0d) sf++;
    let p = i;
    while (p < sf && SPATIU(o[p]!)) p++;
    if (incepe(o, p, VERTEX) && p + 6 < sf && SPATIU(o[p + 6]!)) {
      p += 6;
      let cate = 0;
      for (;;) {
        while (p < sf && SPATIU(o[p]!)) p++;
        if (p >= sf) break;
        const de = p;
        while (p < sf && !SPATIU(o[p]!)) p++;
        if (cate < 3) { cap[cate] = de; coada[cate] = p; }
        cate++;
      }
      if (cate === 3) {
        if (numere + 3 > T.length) {
          if (numere / 9 >= maxim) return { ok: false, motiv: 'prea-mare' };
          const mare = new Float32Array(Math.min(2 * T.length, 9 * (maxim + 1)));
          mare.set(T);
          T = mare;
        }
        for (let q = 0; q < 3; q++) {
          if (coada[q]! - cap[q]! > CUVANT_MAXIM) return { ok: false, motiv: 'format' };
          let s = '';
          for (let k = cap[q]!; k < coada[q]!; k++) s += String.fromCharCode(o[k]!);
          T[numere++] = Number(s);
        }
      }
    }
    i = sf + 1;
  }
  if (numere === 0 || numere % 9 !== 0) return { ok: false, motiv: 'format' };
  if (numere / 9 > maxim) return { ok: false, motiv: 'prea-mare' };
  return gata(T, numere / 9, 'ascii');
}

/** Rețeaua canonică a unui fișier STL, sau motivul refuzului. */
export function citesteStl(octeti: Uint8Array, plafoane: PlafoaneStl = {}): StlCitit {
  const maxim = plafoane.triunghiuriMaxime ?? TRIUNGHIURI_MAXIME;
  if (octeti.length > (plafoane.octetiMaximi ?? OCTETI_MAXIMI)) return { ok: false, motiv: 'prea-mare' };
  if (octeti.length >= 84) {
    const d = new DataView(octeti.buffer, octeti.byteOffset, octeti.byteLength), n = d.getUint32(80, true);
    if (84 + 50 * n === octeti.length) {
      if (n > maxim) return { ok: false, motiv: 'prea-mare', triunghiuri: n };
      const T = new Float32Array(9 * n);
      for (let k = 0; k < n; k++) {
        const de = 84 + 50 * k + 12;
        for (let q = 0; q < 9; q++) T[9 * k + q] = d.getFloat32(de + 4 * q, true);
      }
      return gata(T, n, 'binar');
    }
  }
  return ascii(octeti, maxim);
}

/**
 * STL-ul binar al unei plase (felia 3.Cu-2: piesele Easy 3Draw care nu intră în feliatorul de azi pleacă la OrcaSlicer):
 * antetul (cel mult 80 de octeți ASCII, completat cu zero), numărul triunghiurilor, apoi pe fiecare normala (din ordinea
 * vârfurilor; 0 la un triunghi degenerat), cele trei vârfuri în Float32 și doi octeți de atribute, zero.
 */
export function scrieStlBinar(T: Float32Array | Float64Array, antet = 'cvs2'): Uint8Array<ArrayBuffer> {
  const n = Math.floor(T.length / 9), o = new Uint8Array(84 + 50 * n), d = new DataView(o.buffer);
  for (let i = 0; i < Math.min(80, antet.length); i++) o[i] = antet.charCodeAt(i) & 0x7f;
  d.setUint32(80, n, true);
  for (let t = 0; t < n; t++) {
    const b = 9 * t, ux = T[b + 3]! - T[b]!, uy = T[b + 4]! - T[b + 1]!, uz = T[b + 5]! - T[b + 2]!;
    const vx = T[b + 6]! - T[b]!, vy = T[b + 7]! - T[b + 1]!, vz = T[b + 8]! - T[b + 2]!;
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz);
    if (l > 0) { nx /= l; ny /= l; nz /= l; } else { nx = 0; ny = 0; nz = 0; }
    const p = 84 + 50 * t;
    d.setFloat32(p, nx, true); d.setFloat32(p + 4, ny, true); d.setFloat32(p + 8, nz, true);
    for (let q = 0; q < 9; q++) d.setFloat32(p + 12 + 4 * q, T[b + q]!, true);
  }
  return o;
}
