/**
 * Cititorul DXF 3D (ADR 0350 §5, felia 20.1↑i-3): perechile cod / valoare ale unui DXF ASCII, din secțiunea ENTITIES.
 * `3DFACE` (patru colțuri; al patrulea, egal cu al treilea, face un triunghi), `POLYLINE` polyface (steagul 64: vârfurile cu
 * steagul 128 + 64, apoi fețele cu steagul 128, indicii 71–74 de la 1, negativi pentru o muchie ascunsă) și `POLYLINE` mesh
 * (steagul 16: M × N vârfuri, închise pe M cu steagul 1, pe N cu 32; punctele de control ale unei suprafețe netezite se
 * sar). Toate sunt în coordonatele lumii. `MESH`, solidele, suprafețele și blocurile inserate (`INSERT`) se sar, numărate;
 * restul (liniile, arcele, textul) se ignoră. Unitatea, din `$INSUNITS` (țol, picior, mm, cm, m), se aplică; fără ea, se alege
 * în fereastră. Un DXF binar se refuză: primul lui rând nu e un cod.
 */
import { CUVANT_MAXIM, numarZecimal, OCTETI_MAXIMI, strange, TRIUNGHIURI_MAXIME } from './retea.ts';
import type { ModelCitit, PlafoaneModel } from './stl.ts';

const UNITATI: Readonly<Record<number, readonly [string, number]>> = { 1: ['inch', 25.4], 2: ['foot', 304.8], 4: ['millimeter', 1], 5: ['centimeter', 10], 6: ['meter', 1000] };
const SARITE = new Set(['MESH', '3DSOLID', 'BODY', 'REGION', 'SURFACE', 'PLANESURFACE', 'EXTRUDEDSURFACE', 'LOFTEDSURFACE', 'REVOLVEDSURFACE',
  'SWEPTSURFACE', 'NURBSURFACE', 'INSERT']);

class Stricat extends Error {}

/** Rețeaua canonică a unui DXF 3D, sau motivul refuzului. */
export function citesteDxf3d(octeti: Uint8Array, plafoane: PlafoaneModel = {}): ModelCitit {
  const maxim = plafoane.triunghiuriMaxime ?? TRIUNGHIURI_MAXIME;
  if (octeti.length > (plafoane.octetiMaximi ?? OCTETI_MAXIMI)) return { ok: false, motiv: 'prea-mare' };
  const o = octeti;
  let i = o[0] === 0xef && o[1] === 0xbb && o[2] === 0xbf ? 3 : 0;

  let preaLung = false;
  /** Un rând, fără spațiile de la capete (doar ASCII contează: codurile, numele, numerele). */
  const rand = (): string | null => {
    if (i >= o.length) return null;
    let sf = i;
    while (sf < o.length && o[sf] !== 0x0a) sf++;
    let a = i, b = sf;
    i = sf + 1;
    while (a < b && o[a]! <= 0x20) a++;
    while (b > a && o[b - 1]! <= 0x20) b--;
    if (b - a > CUVANT_MAXIM) { preaLung = true; return null; }
    let s = '';
    for (let k = a; k < b; k++) s += String.fromCharCode(o[k]!);
    return s;
  };
  // Perechile, citite toate o dată: codul și valoarea (textul ei); un cod care nu e număr întreg e un fișier stricat.
  const cod: number[] = [], val: string[] = [];
  for (;;) {
    const c = rand();
    if (preaLung) return { ok: false, motiv: 'format' };
    if (c === null) break;
    const v = rand();
    const n = Number(c);
    if (v === null || c === '' || !Number.isInteger(n)) return { ok: false, motiv: 'format' };
    cod.push(n); val.push(v);
  }

  let T = new Float32Array(9 * 1024), n = 0, sarite = 0, preaMare = false, unitate: readonly [string, number] | undefined;
  // Unitatea, din antet (`9 $INSUNITS`, apoi `70 <n>`), aplicată înaintea rotunjirii la Float32, ca la 3MF.
  for (let k = 0; k + 1 < cod.length; k++) {
    if (cod[k] === 9 && val[k] === '$INSUNITS' && cod[k + 1] === 70) { unitate = UNITATI[Number(val[k + 1])]; break; }
  }
  const u = unitate?.[1] ?? 1;
  const nr = (s: string): number => { const x = numarZecimal(s); if (Number.isNaN(x)) throw new Stricat(); return x; };
  const tri = (a: readonly number[], b: readonly number[], c: readonly number[]): void => {
    if (n >= maxim) { preaMare = true; throw new Stricat(); }
    if (9 * (n + 1) > T.length) { const mare = new Float32Array(Math.min(2 * T.length, 9 * (maxim + 1))); mare.set(T); T = mare; }
    T.set([a[0]! * u, a[1]! * u, a[2]! * u, b[0]! * u, b[1]! * u, b[2]! * u, c[0]! * u, c[1]! * u, c[2]! * u], 9 * n++);
  };
  /** Grupurile entității care începe la perechea `p` (fără codul 0), ca hartă cod → valoare; `q`, perechea de după ea. */
  const entitate = (p: number): { readonly g: Map<number, string>; readonly q: number } => {
    const g = new Map<number, string>();
    let q = p + 1;
    for (; q < cod.length && cod[q] !== 0; q++) if (!g.has(cod[q]!)) g.set(cod[q]!, val[q]!);
    return { g, q };
  };
  const punct = (g: Map<number, string>, k: number): number[] => [nr(g.get(10 + k) ?? '0'), nr(g.get(20 + k) ?? '0'), nr(g.get(30 + k) ?? '0')];
  const steag = (g: Map<number, string>, c: number): number => { const x = nr(g.get(c) ?? '0'); if (!Number.isInteger(x)) throw new Stricat(); return x; };

  try {
    let sectiune = '', p = 0;
    while (p < cod.length) {
      if (cod[p] !== 0) { p++; continue; }
      const tip = val[p]!;
      if (tip === 'SECTION') { sectiune = cod[p + 1] === 2 ? val[p + 1]! : ''; p += 2; continue; }
      if (tip === 'ENDSEC') { sectiune = ''; p++; continue; }
      if (tip === 'EOF') break;
      if (sectiune === 'HEADER') { p++; continue; }
      const { g, q } = entitate(p);
      if (sectiune !== 'ENTITIES') { p = q; continue; }
      if (tip === '3DFACE') {
        const c = [0, 1, 2, 3].map((k) => punct(g, k));
        tri(c[0]!, c[1]!, c[2]!);
        if (c[3]!.some((x, k) => x !== c[2]![k])) tri(c[0]!, c[2]!, c[3]!);
        p = q;
      } else if (tip === 'POLYLINE') {
        const fl = steag(g, 70);
        // Vârfurile, până la SEQEND.
        const V: { g: Map<number, string>; f: number }[] = [];
        let r = q;
        while (r < cod.length && val[r] === 'VERTEX') { const e = entitate(r); V.push({ g: e.g, f: steag(e.g, 70) }); r = e.q; }
        if (val[r] !== 'SEQEND') throw new Stricat();
        p = entitate(r).q;
        if (fl & 64) {
          const P = V.filter((v) => (v.f & 192) === 192).map((v) => punct(v.g, 0));
          for (const v of V) {
            if ((v.f & 192) !== 128) continue;
            const ix = [71, 72, 73, 74].map((c) => Math.abs(steag(v.g, c))).filter((x) => x !== 0);
            if (ix.length < 3 || ix.some((x) => x > P.length)) throw new Stricat();
            tri(P[ix[0]! - 1]!, P[ix[1]! - 1]!, P[ix[2]! - 1]!);
            if (ix.length === 4) tri(P[ix[0]! - 1]!, P[ix[2]! - 1]!, P[ix[3]! - 1]!);
          }
        } else if (fl & 16) {
          const M = steag(g, 71), N = steag(g, 72);
          const P = V.filter((v) => (v.f & 16) === 0).map((v) => punct(v.g, 0));
          if (M < 2 || N < 2 || P.length !== M * N) throw new Stricat();
          const m1 = fl & 1 ? M : M - 1, n1 = fl & 32 ? N : N - 1;
          for (let a = 0; a < m1; a++) {
            for (let b = 0; b < n1; b++) {
              const v = (x: number, y: number): number[] => P[(x % M) * N + (y % N)]!;
              tri(v(a, b), v(a + 1, b), v(a + 1, b + 1));
              tri(v(a, b), v(a + 1, b + 1), v(a, b + 1));
            }
          }
        }
      } else {
        if (SARITE.has(tip)) sarite++;
        p = q;
      }
    }
  } catch (e) {
    if (!(e instanceof Stricat)) throw e;
    return { ok: false, motiv: preaMare ? 'prea-mare' : 'format' };
  }
  const m = strange(T, n);
  if (m === 0) return { ok: false, motiv: 'fara-triunghiuri' };
  return {
    ok: true, T: T.slice(0, 9 * m), scoase: n - m, fel: 'dxf', ...(sarite > 0 ? { sarite } : {}), ...(unitate ? { unitate: unitate[0] } : {}),
  };
}
