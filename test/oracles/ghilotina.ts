/**
 * Oracolul independent al ghilotinei (ADR 0308 §3), scris din ADR, fără niciun import din `src/`: o așezare de cutii
 * (dreptunghiuri paralele cu axele) se desparte cu ghilotina dacă bucata curentă se poate tăia cu o linie dreaptă de la o margine
 * la alta, care nu intră în nicio cutie (o poate atinge), și așa mai departe pe fiecare bucată, până rămâne câte o cutie pe bucată.
 * Nu citește benzile planului: caută singur tăieturile.
 *
 * Căutarea e lacomă și e corectă: o tăietură posibilă lasă de fiecare parte o submulțime a cutiilor, iar o submulțime a unei
 * așezări care se desparte cu ghilotina se desparte și ea (aceleași tăieturi). Treptele sunt câte schimbări de direcție cere
 * despărțirea, cel mai puțin: o bandă de piese pe un rând cere 1, benzile cu piese cer 2.
 */

export type CutieG = { readonly x0: number; readonly y0: number; readonly x1: number; readonly y1: number };

const EPS = 1e-6;

/** Grupurile despărțite de toate tăieturile posibile pe axa `a` (în ordine); una singură dacă nu există nicio tăietură. */
function grupe(cutii: readonly CutieG[], a: 'x' | 'y'): CutieG[][] {
  const lo = (c: CutieG): number => (a === 'x' ? c.x0 : c.y0);
  const hi = (c: CutieG): number => (a === 'x' ? c.x1 : c.y1);
  const s = [...cutii].sort((p, q) => lo(p) - lo(q));
  const out: CutieG[][] = [];
  let g: CutieG[] = [], capat = -Infinity;
  for (const c of s) {
    if (g.length > 0 && lo(c) >= capat - EPS) {
      out.push(g);
      g = [];
    }
    g.push(c);
    capat = g.length === 1 ? hi(c) : Math.max(capat, hi(c));
  }
  if (g.length > 0) out.push(g);
  return out;
}

/** Se desparte cu ghilotina (orice număr de trepte). */
export function separabila(cutii: readonly CutieG[]): boolean {
  if (cutii.length <= 1) return true;
  for (const a of ['x', 'y'] as const) {
    const g = grupe(cutii, a);
    if (g.length > 1) return g.every(separabila);
  }
  return false;
}

function trepteDupa(cutii: readonly CutieG[], a: 'x' | 'y'): number {
  if (cutii.length <= 1) return 0;
  const g = grupe(cutii, a);
  if (g.length < 2) return Infinity;
  const b = a === 'x' ? 'y' : 'x';
  return 1 + Math.max(...g.map((x) => (x.length <= 1 ? 0 : trepteDupa(x, b))));
}

/** Cele mai puține trepte (schimbări de direcție a tăieturilor), sau Infinity dacă nu se desparte cu ghilotina. */
export function trepte(cutii: readonly CutieG[]): number {
  if (cutii.length <= 1) return 0;
  return Math.min(trepteDupa(cutii, 'x'), trepteDupa(cutii, 'y'));
}

/** Prima pereche de cutii care se suprapun sau stau mai aproape decât distanța pe X și pe Y (nici pe X, nici pe Y destul de departe). */
export function preaAproape(cutii: readonly CutieG[], dx: number, dy: number): [number, number] | null {
  for (let i = 0; i < cutii.length; i++) {
    for (let j = i + 1; j < cutii.length; j++) {
      const p = cutii[i]!, q = cutii[j]!;
      const gx = Math.max(q.x0 - p.x1, p.x0 - q.x1), gy = Math.max(q.y0 - p.y1, p.y0 - q.y1);
      if (gx < dx - EPS && gy < dy - EPS) return [i, j];
    }
  }
  return null;
}
