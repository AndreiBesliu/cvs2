/**
 * Oracolul booleanului pe oricâte forme (ADR 0186), scris separat de aplicație: citește formele cu cititorul oracolului tăierii
 * (`./taiere.ts`, fără nimic din `src/`), le face poligoane dese (512 puncte pe segment) și judecă rezultatul după definiția
 * din ADR, punct cu punct, pe o rețea care acoperă toate formele (`pe` × `pe` puncte în cutia lor):
 * - **unirea:** un punct e în rezultat (formele noi și formele lăsate neatinse) dacă și numai dacă e într-o formă aleasă;
 * - **scăderea:** în rezultat dacă și numai dacă e în prima formă aleasă și în nicio alta;
 * - **intersecția:** în rezultat dacă și numai dacă e în toate formele alese;
 * - **o regiune nouă:** conturul exterior și găurile ei, par-impar (o gaură scoate punctele din exterior);
 * - **refuzurile:** „disjuncte” la unire (niciun punct în două forme), la scădere (niciun punct în prima și în alta),
 *   „nimic comun” (niciun punct în toate), „gol” (niciun punct rămas);
 * - **marginea:** punctele la mai puțin de `margine` de un contur (al intrării sau al rezultatului) nu se judecă: acolo
 *   biarcele și poligonul des diferă cu mai puțin de atât.
 */
import { distantaLaForme, esantioane, type FormaOracol } from './taiere.ts';

type P = { readonly x: number; readonly y: number };
export type OperatieOracol = 'reuniune' | 'diferenta' | 'intersectie';

function poligon(f: FormaOracol): P[] {
  const p = esantioane(f, 512);
  return p.filter((q, i) => i === 0 || Math.hypot(q.x - (p[i - 1] as P).x, q.y - (p[i - 1] as P).y) > 0);
}

/** Punctul e în poligon (par-impar, raza spre +x)? */
function inPoligon(q: P, p: readonly P[]): boolean {
  let in_ = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const a = p[i] as P, b = p[j] as P;
    if ((a.y > q.y) !== (b.y > q.y) && q.x < ((b.x - a.x) * (q.y - a.y)) / (b.y - a.y) + a.x) in_ = !in_;
  }
  return in_;
}

/** O formă ca regiune par-impar a contururilor ei (o formă aleasă are un singur contur; una nouă, exteriorul și găurile). */
type RegiuneOracol = { readonly poligoane: readonly P[][]; readonly forme: readonly FormaOracol[] };

export function regiune(forme: readonly FormaOracol[]): RegiuneOracol {
  return { poligoane: forme.filter((f) => f.inchis).map(poligon), forme };
}

const inRegiune = (q: P, r: RegiuneOracol): boolean => r.poligoane.reduce((n, p) => (inPoligon(q, p) ? n + 1 : n), 0) % 2 === 1;

function asteptat(q: P, alese: readonly RegiuneOracol[], op: OperatieOracol): boolean {
  if (op === 'reuniune') return alese.some((r) => inRegiune(q, r));
  if (op === 'intersectie') return alese.every((r) => inRegiune(q, r));
  return inRegiune(q, alese[0] as RegiuneOracol) && !alese.slice(1).some((r) => inRegiune(q, r));
}

/** Punctele rețelei (`pe` × `pe` în cutia formelor alese, decalată cu o fracție irațională), departe de orice contur. */
function retea(alese: readonly RegiuneOracol[], dupa: readonly RegiuneOracol[], pe: number, margine: number): P[] {
  const toate = alese.flatMap((r) => r.poligoane.flat());
  const xs = toate.map((q) => q.x), ys = toate.map((q) => q.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const pas = Math.max(maxX - minX, maxY - minY) / pe;
  const contururi = [...alese, ...dupa].flatMap((r) => r.forme);
  const rez: P[] = [];
  for (let y = minY + pas * 0.381966; y < maxY; y += pas) {
    for (let x = minX + pas * 0.618034; x < maxX; x += pas) {
      const q = { x, y };
      if (distantaLaForme(q, contururi) >= margine) rez.push(q);
    }
  }
  return rez;
}

/**
 * Judecata unui boolean reușit: `alese` în ordinea alegerii, `dupa` regiunile noi, iar la unire și `ramase` (formele alese pe
 * care booleanul le-a lăsat neatinse, ele rămân în desen). Întoarce abaterile (goală = bun).
 */
export function judecaBooleanul(o: {
  readonly alese: readonly RegiuneOracol[]; readonly dupa: readonly RegiuneOracol[]; readonly ramase: readonly RegiuneOracol[];
  readonly op: OperatieOracol; readonly pe: number; readonly margine: number;
}): string[] {
  const abateri: string[] = [];
  const rezultat = o.op === 'reuniune' ? [...o.dupa, ...o.ramase] : o.dupa;
  for (const q of retea(o.alese, o.dupa, o.pe, o.margine)) {
    const vrea = asteptat(q, o.alese, o.op), are = rezultat.some((r) => inRegiune(q, r));
    if (vrea !== are) abateri.push(`(${q.x.toFixed(3)}, ${q.y.toFixed(3)}): ${vrea ? 'lipsește' : 'în plus'}`);
    if (abateri.length >= 5) break;
  }
  // Regiunile noi nu se suprapun între ele (fiecare punct, cel mult într-una).
  if (abateri.length === 0) {
    for (const q of retea(o.alese, o.dupa, o.pe, o.margine)) {
      if (o.dupa.filter((r) => inRegiune(q, r)).length > 1) { abateri.push(`(${q.x.toFixed(3)}, ${q.y.toFixed(3)}): în două regiuni noi`); break; }
    }
  }
  return abateri;
}

/** Un refuz e adevărat: întoarce abaterea, dacă rețeaua arată altceva decât spune motivul. */
export function judecaRefuzul(o: { readonly alese: readonly RegiuneOracol[]; readonly op: OperatieOracol; readonly motiv: string; readonly pe: number; readonly margine: number }): string | null {
  const puncte = retea(o.alese, [], o.pe, o.margine);
  const nr = (q: P) => o.alese.filter((r) => inRegiune(q, r)).length;
  if (o.motiv === 'nimic-comun') return puncte.some((q) => nr(q) === o.alese.length) ? 'un punct e în toate formele' : null;
  if (o.motiv === 'gol') return puncte.some((q) => asteptat(q, o.alese, 'diferenta')) ? 'din prima formă rămâne un punct' : null;
  if (o.motiv === 'disjuncte') {
    if (o.op === 'reuniune') return puncte.some((q) => nr(q) >= 2) ? 'un punct e în două forme' : null;
    const prima = o.alese[0] as RegiuneOracol;
    return puncte.some((q) => inRegiune(q, prima) && o.alese.slice(1).some((r) => inRegiune(q, r))) ? 'prima formă se atinge cu alta' : null;
  }
  return `motivul ${o.motiv} nu se judecă aici`;
}
