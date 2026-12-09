/**
 * Oracolul independent al feliilor (ADR 0394 §1, §5, felia 21.C↑a), fără importuri din `src/`: scris din ADR, nu din cod.
 *
 * - **Planul** (`judecaPlan`), judecat pe proprietăți, nu refăcut: prima felie de la 0, feliile lipite, ultima până la vârf exact
 *   (sus_K = vârf: stiva cuprinde modelul, fără o placă goală peste el), fiecare cu lemn (fundul ei la cel puțin ε sub vârf); după
 *   grosimea t, ⌈vârf / t⌉ felii, toate de t afară de ultima, cât rămâne (cu o felie mai puțin când ultimei i-ar rămâne sub ε:
 *   n-ar avea lemn, deci felia de sub ea urcă până la vârf); după numărul n, n felii egale.
 * - **Fereastra:** pe fiecare celulă, z′ = clamp(z, jos, sus) − jos; o celulă fără model (NaN) e 0.
 * - **Stiva** (`judecaFelii`), cu vârful luat din model (cea mai înaltă celulă), nu din felii: feliile lipite una peste alta dau
 *   clamp(z, 0, vârf), deci sus_K ≥ vârf; o felie are lemn într-o celulă doar dacă toate cele de sub ea sunt pline acolo (nimic
 *   nu plutește).
 * - **Conturul:** conține (par-impar) exact centrele cu z ≥ jos + ε (ε = 1 µm: „mai sus decât fundul feliei”).
 */

export type FelieO = { readonly jos: number; readonly sus: number };
export type CerereO = { readonly fel: 'grosime'; readonly grosime: number } | { readonly fel: 'numar'; readonly numar: number };

/** Pragul conturului deasupra fundului feliei (mm). */
export const EPS_CONTUR = 1e-6;

/** Cât se poate abate o grosime de cea cerută din rotunjirea calculului (mm). */
const TOL = 1e-9;

/** Judecata unui plan de felii pentru un model cu vârful `varf` (mm): lista abaterilor, goală dacă e ca pe hârtie. */
export function judecaPlan(varf: number, c: CerereO, felii: readonly FelieO[]): string[] {
  const rele: string[] = [];
  const K = felii.length;
  if (K === 0) return ['planul n-are nicio felie'];
  if (felii[0]!.jos !== 0) rele.push(`prima felie pornește de la ${felii[0]!.jos}, nu de la baza modelului`);
  for (let k = 1; k < K; k++) if (felii[k]!.jos !== felii[k - 1]!.sus) rele.push(`felia ${k + 1} nu pornește unde se oprește cea de sub ea`);
  if (felii[K - 1]!.sus !== varf) rele.push(`ultima felie se oprește la ${felii[K - 1]!.sus}, nu la vârful ${varf}`);
  for (const [k, f] of felii.entries()) {
    if (!(f.jos + EPS_CONTUR <= varf)) rele.push(`felia ${k + 1} (de la ${f.jos}) n-ar avea lemn: vârful e ${varf}`);
  }
  if (c.fel === 'grosime') {
    const t = c.grosime, n = Math.ceil(varf / t);
    // Ultimei i-ar rămâne vârf − (n − 1)·t: sub ε, n-ar avea lemn, deci nu se face.
    const asteptat = n > 1 && varf - (n - 1) * t < EPS_CONTUR ? n - 1 : n;
    if (K !== asteptat) rele.push(`${K} felii, pe hârtie ⌈${varf} / ${t}⌉ = ${asteptat}`);
    for (let k = 0; k < K - 1; k++) {
      const g = felii[k]!.sus - felii[k]!.jos;
      if (Math.abs(g - t) > TOL * Math.max(1, varf)) rele.push(`felia ${k + 1} are ${g}, nu grosimea ${t}`);
    }
    const ultima = felii[K - 1]!.sus - felii[K - 1]!.jos;
    if (!(ultima > 0) || ultima > t + EPS_CONTUR) rele.push(`ultima felie are ${ultima}: cât rămâne, cel mult ${t}`);
  } else {
    if (K !== c.numar) rele.push(`${K} felii, nu ${c.numar}`);
    for (const [k, f] of felii.entries()) {
      if (Math.abs(f.sus - f.jos - varf / c.numar) > TOL * Math.max(1, varf)) rele.push(`felia ${k + 1} are ${f.sus - f.jos}, nu ${varf / c.numar}`);
    }
  }
  return rele;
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
  // Vârful, din model (cea mai înaltă celulă), nu din felii: un plan care se oprește sub el trebuie să cadă.
  let varf = 0;
  for (let c = 0; c < nx * ny; c++) if (z[c]! > varf) varf = z[c]!;
  if (felii.length > 0 && felii[felii.length - 1]!.sus < varf) rele.push(`ultima felie se oprește la ${felii[felii.length - 1]!.sus}, sub vârful modelului ${varf}`);
  for (let k = 0; k < felii.length; k++) {
    if (k > 0 && felii[k]!.jos !== felii[k - 1]!.sus) rele.push(`felia ${k + 1} nu pornește unde se oprește cea de sub ea`);
    if (ferestre[k]!.length !== nx * ny) rele.push(`felia ${k + 1} are altă mărime decât grila`);
    if (!(felii[k]!.jos + EPS_CONTUR <= varf)) rele.push(`felia ${k + 1} (de la ${felii[k]!.jos}) n-are lemn: vârful modelului e ${varf}`);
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
