/**
 * Cititorul 3DS (ADR 0350 §5, felia 20.1↑i-1): fișierul e un arbore de bucăți, fiecare cu id-ul pe 2 octeți și lungimea pe
 * 4 (cu tot cu antetul de 6), little-endian. Se citește doar drumul spre plase: bucata principală (0x4D4D), editorul
 * (0x3D3D), obiectele (0x4000, cu numele terminat în 0), plasa (0x4100), vârfurile (0x4110: numărul pe 2 octeți, apoi câte
 * trei Float32) și fețele (0x4120: numărul pe 2 octeți, apoi câte trei indici și steagul, câte 2 octeți). Vârfurile sunt deja
 * în coordonatele scenei, deci matricea locală (0x4160) nu se aplică. Luminile (0x4600) și camerele (0x4700) se sar,
 * numărate; restul (materialele, cadrul de animație) se ignoră. Un 3DS n-are unitate: se alege în fereastră.
 */
import { OCTETI_MAXIMI, strange, TRIUNGHIURI_MAXIME } from './retea.ts';
import type { ModelCitit, PlafoaneModel } from './stl.ts';

/** Rețeaua canonică a unui fișier 3DS, sau motivul refuzului. */
export function citeste3ds(octeti: Uint8Array, plafoane: PlafoaneModel = {}): ModelCitit {
  const maxim = plafoane.triunghiuriMaxime ?? TRIUNGHIURI_MAXIME;
  if (octeti.length > (plafoane.octetiMaximi ?? OCTETI_MAXIMI)) return { ok: false, motiv: 'prea-mare' };
  const d = new DataView(octeti.buffer, octeti.byteOffset, octeti.byteLength);
  if (octeti.length < 6 || d.getUint16(0, true) !== 0x4d4d) return { ok: false, motiv: 'format' };
  const lung = d.getUint32(2, true);
  if (lung < 6 || lung > octeti.length) return { ok: false, motiv: 'format' };
  let T = new Float32Array(9 * 1024), n = 0, sarite = 0, preaMare = false;

  /** Bucățile dintre `de` și `la`, pe rând; `false` la prima stricată (sau când `f` spune `false`). */
  const bucati = (de: number, la: number, f: (id: number, a: number, b: number) => boolean): boolean => {
    for (let p = de; p < la;) {
      if (la - p < 6) return false;
      const id = d.getUint16(p, true), L = d.getUint32(p + 2, true);
      if (L < 6 || L > la - p || !f(id, p + 6, p + L)) return false;
      p += L;
    }
    return true;
  };

  const plasa = (de: number, la: number): boolean => {
    let V: Float32Array | null = null;
    return bucati(de, la, (id, a, b) => {
      if (id === 0x4110) {
        if (b - a < 2) return false;
        const nv = d.getUint16(a, true);
        if (2 + 12 * nv > b - a) return false;
        V = new Float32Array(3 * nv);
        for (let k = 0; k < 3 * nv; k++) V[k] = d.getFloat32(a + 2 + 4 * k, true);
      } else if (id === 0x4120) {
        if (V === null || b - a < 2) return false;
        const nf = d.getUint16(a, true), nv = V.length / 3;
        if (2 + 8 * nf > b - a) return false;
        for (let f = 0; f < nf; f++) {
          if (n >= maxim) { preaMare = true; return false; }
          if (9 * (n + 1) > T.length) { const mare = new Float32Array(Math.min(2 * T.length, 9 * (maxim + 1))); mare.set(T); T = mare; }
          const o = 9 * n++;
          for (let q = 0; q < 3; q++) {
            const v = d.getUint16(a + 2 + 8 * f + 2 * q, true);
            if (v >= nv) return false;
            T[o + 3 * q] = V[3 * v]!; T[o + 3 * q + 1] = V[3 * v + 1]!; T[o + 3 * q + 2] = V[3 * v + 2]!;
          }
        }
      }
      return true;
    });
  };

  const obiect = (de: number, la: number): boolean => {
    let p = de;
    while (p < la && octeti[p] !== 0) p++;
    if (p >= la) return false;
    return bucati(p + 1, la, (id, a, b) => {
      if (id === 0x4100) return plasa(a, b);
      if (id === 0x4600 || id === 0x4700) sarite++;
      return true;
    });
  };

  const bun = bucati(6, lung, (id, a, b) => id !== 0x3d3d || bucati(a, b, (id2, a2, b2) => id2 !== 0x4000 || obiect(a2, b2)));
  if (preaMare) return { ok: false, motiv: 'prea-mare' };
  if (!bun) return { ok: false, motiv: 'format' };
  const m = strange(T, n);
  if (m === 0) return { ok: false, motiv: 'fara-triunghiuri' };
  return { ok: true, T: T.slice(0, 9 * m), scoase: n - m, fel: '3ds', ...(sarite > 0 ? { sarite } : {}) };
}
