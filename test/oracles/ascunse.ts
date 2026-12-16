/**
 * Oracolul ascunsului (ADR 0393 §1–§2, felia 21.B↑a), scris doar din ADR, fără importuri din `src/`.
 *
 * Pe fiecare celulă, o rază verticală, coborâtă de sus, prin centrul celulei deplasat cu o fracțiune mică și irațională a celulei
 * (așa nu cade pe nicio muchie a rețelelor din probe), cu Möller–Trumbore în 3D. Semnul unei treceri vine din componenta Z a
 * normalei (produsul vectorial al muchiilor), nu din proiecția pe XY. Plinul e unde numărul de înfășurare (suma semnelor
 * trecerilor de deasupra) e pozitiv; aerul, unde e zero, de la cea mai înaltă trecere până la baza modelului (Z = 0). O coloană
 * al cărei număr de înfășurare e negativ undeva sau nu revine la 0 sub toate trecerile se judecă și cu semnele întoarse; dacă nici
 * așa nu iese, e nejudecată.
 *
 * Rețeaua vine deja așezată, în mm, cu colțul de jos al cutiei în (0, 0, 0) (probele o așează cu `asazaO`, din oracolul
 * modelelor, nu cu codul aplicației).
 *
 * **Pe o felie** (ADR 0394 §4, felia 21.C↑c-4): placa feliei ține doar Z din [jos, sus], deci aerul ascuns al coloanei e doar cel
 * din fereastră: lungimea părții din [jos, sus] în care înfășurarea e 0, sub cea mai înaltă trecere. Coloanele fără trecere și
 * cele nejudecate rămân la fel.
 */

/** Ce dă oracolul pe o coloană: fără trecere (`null`), nejudecată, sau aerul și plinul ei (mm). */
export type ColoanaO = null | 'nejudecat' | { readonly aer: number; readonly plin: number };

/** Deplasarea razei, ca fracție din celulă (irațională, mică). */
const DX = 1.1e-9 * Math.SQRT2, DY = 0.7e-9 * Math.sqrt(3);

/** Trecerile razei verticale prin (x, y): cota și semnul (+1 normala în sus, −1 în jos). */
function treceri(T: ArrayLike<number>, x: number, y: number): Array<{ z: number; s: number }> {
  const rez: Array<{ z: number; s: number }> = [];
  for (let o = 0; o + 8 < T.length; o += 9) {
    const ax = T[o]!, ay = T[o + 1]!, az = T[o + 2]!;
    const e1x = T[o + 3]! - ax, e1y = T[o + 4]! - ay, e1z = T[o + 5]! - az;
    const e2x = T[o + 6]! - ax, e2y = T[o + 7]! - ay, e2z = T[o + 8]! - az;
    // Direcția (0, 0, −1): p = D × e2 = (e2y, −e2x, 0).
    const px = e2y, py = -e2x;
    const det = e1x * px + e1y * py;
    if (det === 0) continue;
    const inv = 1 / det;
    const tx = x - ax, ty = y - ay;
    const u = (tx * px + ty * py) * inv;
    if (u < 0 || u > 1) continue;
    // q = t × e1, cu t = (tx, ty, tz); v = D · q · inv = −q.z · inv.
    const qz = tx * e1y - ty * e1x;
    const v = -qz * inv;
    if (v < 0 || u + v > 1) continue;
    const z = az + u * e1z + v * e2z;
    const nz = e1x * e2y - e1y * e2x;
    rez.push({ z, s: nz > 0 ? 1 : -1 });
  }
  return rez;
}

/** Fereastra unei felii: Z de la `jos` la `sus` (mm, ca rețeaua așezată). */
export type FereastraO = { readonly jos: number; readonly sus: number };

/** Cât din intervalul [a, b] cade în fereastră (fără fereastră, tot). */
function inFereastra(a: number, b: number, f: FereastraO | undefined): number {
  return f ? Math.max(0, Math.min(b, f.sus) - Math.max(a, f.jos)) : Math.max(0, b - a);
}

/**
 * Aerul și plinul unei coloane, cu semnele date; `null` dacă înfășurarea iese negativă sau nu revine la 0. Cu fereastra unei felii,
 * aerul e doar cel din ea (plinul rămâne al coloanei întregi).
 */
function masoara(tr: ReadonlyArray<{ z: number; s: number }>, semn: number, f?: FereastraO): { aer: number; plin: number } | null {
  // Nivelurile distincte, de sus în jos; pe fiecare interval, înfășurarea = suma semnelor trecerilor de deasupra lui.
  const niveluri = [...new Set(tr.map((t) => t.z))].sort((a, b) => b - a);
  let aer = 0, plin = 0;
  for (let k = 0; k < niveluri.length; k++) {
    const sus = niveluri[k]!, jos = k + 1 < niveluri.length ? niveluri[k + 1]! : 0;
    let w = 0;
    for (const t of tr) if (t.z >= sus) w += semn * t.s;
    if (w < 0) return null;
    const l = Math.max(0, sus - Math.max(0, jos));
    if (k + 1 === niveluri.length) {
      if (w !== 0) return null;
      aer += inFereastra(0, sus, f);
    } else if (w === 0) aer += inFereastra(Math.max(0, jos), sus, f);
    else plin += l;
  }
  return { aer, plin };
}

/** Coloana prin (x, y); cu fereastra unei felii, aerul din ea. */
export function coloanaO(T: ArrayLike<number>, x: number, y: number, f?: FereastraO): ColoanaO {
  const tr = treceri(T, x, y);
  if (tr.length === 0) return null;
  return masoara(tr, 1, f) ?? masoara(tr, -1, f) ?? 'nejudecat';
}

/** Toate celulele unei grile nx × ny de celulă c: coloana prin centrul fiecăreia (deplasat cu DX, DY din celulă). */
export function ascunseO(T: ArrayLike<number>, c: number, nx: number, ny: number, f?: FereastraO): ColoanaO[] {
  const rez: ColoanaO[] = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) rez.push(coloanaO(T, (i + 0.5 + DX) * c, (j + 0.5 + DY) * c, f));
  return rez;
}
