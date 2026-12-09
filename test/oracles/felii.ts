/**
 * Oracolul independent al feliilor (ADR 0394 §1, §5, felia 21.C↑a), fără importuri din `src/`: scris din ADR, nu din cod.
 *
 * - **Planul:** după grosimea t, feliile [k·t, min((k + 1)·t, vârf)], k = 0…⌈vârf / t⌉ − 1 (ultima cât rămâne); după numărul n,
 *   n felii egale, cu ultima până la vârf exact.
 * - **Fereastra:** pe fiecare celulă, z′ = clamp(z, jos, sus) − jos; o celulă fără model (NaN) e 0.
 * - **Stiva:** feliile lipite una peste alta dau clamp(z, 0, vârf); o felie are lemn într-o celulă doar dacă toate cele de sub ea
 *   sunt pline acolo (nimic nu plutește).
 * - **Conturul:** conține (par-impar) exact centrele cu z ≥ jos + ε (ε = 1 µm: „mai sus decât fundul feliei”).
 */

export type FelieO = { readonly jos: number; readonly sus: number };
export type CerereO = { readonly fel: 'grosime'; readonly grosime: number } | { readonly fel: 'numar'; readonly numar: number };

/** Pragul conturului deasupra fundului feliei (mm). */
export const EPS_CONTUR = 1e-6;

/** Planul feliilor unui model cu vârful `varf` (mm), ori `null` pentru o cerere fără sens. */
export function planO(varf: number, c: CerereO): FelieO[] | null {
  if (!(varf > 0) || !Number.isFinite(varf)) return null;
  if (c.fel === 'grosime') {
    if (!(c.grosime > 0) || !Number.isFinite(c.grosime)) return null;
    const r: FelieO[] = [];
    for (let k = 0; k * c.grosime < varf - 1e-9; k++) r.push({ jos: k * c.grosime, sus: Math.min((k + 1) * c.grosime, varf) });
    return r;
  }
  if (!Number.isInteger(c.numar) || c.numar < 1) return null;
  const t = varf / c.numar;
  return Array.from({ length: c.numar }, (_, k) => ({ jos: k * t, sus: k === c.numar - 1 ? varf : (k + 1) * t }));
}

/** z′ al unei celule. */
export function fereastraO(z: number, f: FelieO): number {
  if (!(z === z)) return 0;
  return Math.min(Math.max(z, f.jos), f.sus) - f.jos;
}

/** Punctul (x, y) e în contururi, par-impar (o rază spre +x). */
export function inauntruO(contururi: readonly (readonly (readonly [number, number])[])[], x: number, y: number): boolean {
  let in_ = false;
  for (const c of contururi) {
    for (let a = 0, b = c.length - 1; a < c.length; b = a++) {
      const [xa, ya] = c[a]!, [xb, yb] = c[b]!;
      if ((ya > y) !== (yb > y) && x < xa + ((y - ya) * (xb - xa)) / (yb - ya)) in_ = !in_;
    }
  }
  return in_;
}

/** Aria contururilor, cu semn (trigonometric pozitiv), însumată: aria regiunii par-impar când găurile sunt orare. */
export function ariaO(contururi: readonly (readonly (readonly [number, number])[])[]): number {
  let s = 0;
  for (const c of contururi) {
    for (let a = 0, b = c.length - 1; a < c.length; b = a++) s += c[b]![0] * c[a]![1] - c[a]![0] * c[b]![1];
  }
  return s / 2;
}

/** Judecata unei feliuiri a grilei z (nx × ny): lista abaterilor, goală dacă totul e ca pe hârtie. */
export function judecaFelii(
  z: ArrayLike<number>, nx: number, ny: number, felii: readonly FelieO[], ferestre: readonly ArrayLike<number>[],
): string[] {
  const rele: string[] = [];
  const varf = felii.length > 0 ? felii[felii.length - 1]!.sus : 0;
  for (let k = 0; k < felii.length; k++) {
    if (k > 0 && felii[k]!.jos !== felii[k - 1]!.sus) rele.push(`felia ${k + 1} nu pornește unde se oprește cea de sub ea`);
    if (ferestre[k]!.length !== nx * ny) rele.push(`felia ${k + 1} are altă mărime decât grila`);
  }
  if (felii.length > 0 && felii[0]!.jos !== 0) rele.push('prima felie nu pornește de la baza modelului');
  for (let c = 0; c < nx * ny; c++) {
    let stiva = 0;
    for (let k = 0; k < felii.length; k++) {
      const f = felii[k]!, v = ferestre[k]![c]!, astept = fereastraO(z[c]!, f);
      if (Math.abs(v - astept) > 1e-9) { rele.push(`celula ${c}, felia ${k + 1}: z′ ${v}, pe hârtie ${astept}`); break; }
      if (v > 0) for (let j = 0; j < k; j++) {
        const t = felii[j]!.sus - felii[j]!.jos;
        if (Math.abs(ferestre[j]![c]! - t) > 1e-9) rele.push(`celula ${c}: felia ${k + 1} are lemn peste felia ${j + 1}, care nu e plină`);
      }
      stiva += v;
    }
    const astept = z[c]! === z[c]! ? Math.min(Math.max(z[c]!, 0), varf) : 0;
    if (Math.abs(stiva - astept) > 1e-9) rele.push(`celula ${c}: stiva ${stiva}, pe hârtie ${astept}`);
    if (rele.length > 20) break;
  }
  return rele;
}
