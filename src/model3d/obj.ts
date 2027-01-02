/**
 * Cititorul OBJ (ADR 0350 §5, ADR 0351 §1; felia 20.1↑e): rândurile `v x y z [w]` dau vârfurile, iar `f a b c …` fețele, cu
 * indicii de la 1 (negativi: față de ultimul vârf scris până acolo) și forma `v/vt/vn` (doar `v` se citește). O față cu mai
 * mult de trei vârfuri se împarte în evantai din primul vârf: (a, b, c), (a, c, d), … Liniile (`l`) și punctele (`p`) se sar,
 * numărate; restul (`vt`, `vn`, `o`, `g`, `s`, `usemtl`, `mtllib`, comentariile) se ignoră. Fișierul se parcurge pe octeți,
 * rând cu rând, ca STL-ul text. Un OBJ n-are unitate: se alege în fereastră. Cuvintele și vârfurile au plafon (ADR 0158).
 */
import { CUVANT_MAXIM, numarZecimal, OCTETI_MAXIMI, strange, TRIUNGHIURI_MAXIME } from './retea.ts';
import type { ModelCitit, PlafoaneModel } from './stl.ts';

const SPATIU = (b: number): boolean => b === 0x20 || b === 0x09 || b === 0x0b || b === 0x0c;

/** Vârfurile ținute (Float64, deci ~360 MB la plafon): 5 milioane de triunghiuri fără vârfuri comune. */
export const VARFURI_MAXIME = 15_000_000;

/** Un cuvânt de pe rând, ca text (doar ASCII, cel mult `CUVANT_MAXIM` caractere: apelantul verifică). */
function cuvant(o: Uint8Array, de: number, la: number): string {
  let s = '';
  for (let k = de; k < la; k++) s += String.fromCharCode(o[k]!);
  return s;
}

/** Rețeaua canonică a unui fișier OBJ, sau motivul refuzului. */
export function citesteObj(octeti: Uint8Array, plafoane: PlafoaneModel = {}): ModelCitit {
  const maxim = plafoane.triunghiuriMaxime ?? TRIUNGHIURI_MAXIME;
  if (octeti.length > (plafoane.octetiMaximi ?? OCTETI_MAXIMI)) return { ok: false, motiv: 'prea-mare' };
  const o = octeti, varfuriMaxime = plafoane.varfuriMaxime ?? VARFURI_MAXIME;
  let V = new Float64Array(3 * 1024), nv = 0, T = new Float32Array(9 * 1024), n = 0, sarite = 0, fete = 0;
  const idx: number[] = [];
  let i = o[0] === 0xef && o[1] === 0xbb && o[2] === 0xbf ? 3 : 0;
  while (i < o.length) {
    let sf = i;
    while (sf < o.length && o[sf] !== 0x0a && o[sf] !== 0x0d) sf++;
    let p = i;
    while (p < sf && SPATIU(o[p]!)) p++;
    const de = p;
    while (p < sf && !SPATIU(o[p]!)) p++;
    const k0 = o[de], lung = p - de;
    if (lung === 1 && k0 === 0x76) {
      // `v x y z [w]`: primele trei numere.
      if (nv >= 3 * varfuriMaxime) return { ok: false, motiv: 'prea-mare' };
      if (nv + 3 > V.length) { const mare = new Float64Array(Math.min(2 * V.length, 3 * varfuriMaxime)); mare.set(V); V = mare; }
      let cate = 0;
      while (cate < 3) {
        while (p < sf && SPATIU(o[p]!)) p++;
        if (p >= sf) break;
        const a = p;
        while (p < sf && !SPATIU(o[p]!)) p++;
        if (p - a > CUVANT_MAXIM) return { ok: false, motiv: 'format' };
        const x = numarZecimal(cuvant(o, a, p));
        // Un număr stricat (`abc`, `NaN`, `Infinity`, `0x10`) refuză fișierul (ADR 0351 §1), nu doar triunghiul lui.
        if (Number.isNaN(x)) return { ok: false, motiv: 'format' };
        V[nv + cate++] = x;
      }
      if (cate < 3) return { ok: false, motiv: 'format' };
      nv += 3;
    } else if (lung === 1 && k0 === 0x66) {
      // `f a b c …`: indicele vârfului e numărul de dinaintea primului „/”.
      idx.length = 0;
      for (;;) {
        while (p < sf && SPATIU(o[p]!)) p++;
        if (p >= sf) break;
        const a = p;
        while (p < sf && !SPATIU(o[p]!) && o[p] !== 0x2f) p++;
        if (p - a > CUVANT_MAXIM) return { ok: false, motiv: 'format' };
        const x = Number(cuvant(o, a, p)), cate = nv / 3;
        const j = x < 0 ? cate + x : x - 1;
        if (!Number.isInteger(x) || x === 0 || j < 0 || j >= cate) return { ok: false, motiv: 'format' };
        // O față cu k vârfuri dă k − 2 triunghiuri.
        if (idx.length >= maxim + 2) return { ok: false, motiv: 'prea-mare' };
        idx.push(j);
        while (p < sf && !SPATIU(o[p]!)) p++;
      }
      if (idx.length < 3) return { ok: false, motiv: 'format' };
      fete++;
      for (let k = 1; k + 1 < idx.length; k++) {
        if (n >= maxim) return { ok: false, motiv: 'prea-mare' };
        if (9 * (n + 1) > T.length) { const mare = new Float32Array(Math.min(2 * T.length, 9 * (maxim + 1))); mare.set(T); T = mare; }
        const b = 9 * n++;
        for (const [q, v] of [[0, idx[0]!], [3, idx[k]!], [6, idx[k + 1]!]] as const) {
          T[b + q] = V[3 * v]!; T[b + q + 1] = V[3 * v + 1]!; T[b + q + 2] = V[3 * v + 2]!;
        }
      }
    } else if (lung === 1 && (k0 === 0x6c || k0 === 0x70)) {
      sarite++;
    }
    i = sf + 1;
  }
  if (nv === 0 && fete === 0) return { ok: false, motiv: 'format' };
  const m = strange(T, n);
  if (m === 0) return { ok: false, motiv: 'fara-triunghiuri' };
  return { ok: true, T: T.slice(0, 9 * m), scoase: n - m, fel: 'obj', sarite };
}
