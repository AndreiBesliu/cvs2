/**
 * Ajutoarele probelor canalului cât freza (ADR 0153 §5): cazurile pe foaie, exportul cu oracolul buzunarului, refuzul, locul din
 * avertisment și lemnul rămas, citit din G-code (mutate din `buzunar.canale.general.test.ts` în felia 3.Bt-14, comune cu probele
 * malurilor și ale șanțului cât freza).
 */
import assert from 'node:assert/strict';
import { programDinDocument } from '../../src/cam/job.ts';
import { calculeazaExportul } from '../../src/jobs/calculCam.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { textProgram } from '../../src/post/octeti.ts';
import { judecaBuzunarele, type DocumentOracol } from '../oracles/buzunar.ts';
import { docCaz, type Caz, type Liber, type Varfuri } from './ajutor-buzunar-legare.ts';

export const L: Liber = { tip: 'L' };
/** Elementul stă la (E, F) pe foaie: locurile din avertismente sunt pe foaie. */
export const E = 20, F = 20;
export const P = (pts: ReadonlyArray<readonly [number, number]>): Varfuri => pts.map(([x, y]) => [x, y, L] as const);
export const dr = (x0: number, y0: number, x1: number, y1: number): Varfuri => P([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
export const caz = (nume: string, varfuri: Varfuri, insule: readonly Varfuri[] = [], foaie: readonly [number, number] = [200, 150]): Caz =>
  ({ nume, varfuri, insule, cercuri: [], e: E, f: F, foaie, elice: 3 });

/** Două camere de 30 × 30, legate de un canal lat de w, lung de `lung`, la y 15. */
export function camere(w: number, lung = 10): Varfuri {
  const y0 = 15 - w / 2, y1 = 15 + w / 2, a = 30, b = 30 + lung;
  return P([[0, 0], [a, 0], [a, y0], [b, y0], [b, 0], [b + 30, 0], [b + 30, 30], [b, 30], [b, y1], [a, y1], [a, 30], [0, 30]]);
}

export const PLONJARE: Liber = { fel: 'plonjare' };
export const RAMPA: Liber = { fel: 'rampa', unghi: 3 };
export const F3 = { numar: 2, nume: 'freza plata', diametru: 3 };

/** `diametru`: freza buzunarului (cu pasul lateral 0,4·D, adâncimea 1 mm în pași de 0,5; oracolul, cu celula D / 20). */
export type Optiuni = { readonly rest?: boolean | number; readonly paralel?: number; readonly diametru?: number };

/** Avertismentele canalului din exportul cazului și dacă oracolul buzunarului vede lemn netăiat. */
export async function exporta(c: Caz, coborare: Liber, o: Optiuni = {}): Promise<{ readonly canale: readonly string[]; readonly acoperire: boolean; readonly program: string }> {
  const doc = docCaz(c, 0, coborare) as { piese: Array<{ operatii: Liber[] }> };
  const op = doc.piese[0]!.operatii[0]!;
  if (o.rest) op['rest'] = [{ scula: typeof o.rest === 'number' ? { numar: 2, nume: 'r', diametru: o.rest } : F3, pasLateral: 1.2 }];
  if (o.paralel !== undefined) op['strategie'] = { fel: 'paralel', unghi: o.paralel };
  if (o.diametru !== undefined) Object.assign(op, { scula: { numar: 1, nume: 'f', diametru: o.diametru }, pasLateral: 0.4 * o.diametru, adancime: 1, pas: 0.5 });
  const r = incarca(doc);
  if (!r.ok) assert.fail(r.motiv);
  const j = programDinDocument(r.doc);
  if (!j.ok) assert.fail(`${c.nume}: ${j.motiv}`);
  const canale = j.avertismente.filter((a) => /canal/.test(a));
  const e = await calculeazaExportul(r.doc, { origine: 'stanga-jos', z0: 'sus' });
  if (!e.ok) assert.fail(e.motiv);
  const v = judecaBuzunarele({
    document: r.doc as unknown as DocumentOracol, program: textProgram(e.program), montaj: { origine: 'stanga-jos', z0: 'sus' },
    ...(o.diametru !== undefined ? { celulaAcoperire: o.diametru / 20 } : {}),
  });
  assert.deepEqual(v.refuz, []);
  return { canale, acoperire: v.probleme.some((p) => p.fel === 'acoperire'), program: textProgram(e.program) };
}

/**
 * Rămâne lemn în p? Citit din G-code, fără codul lucrării: nicio mutare de tăiere (G1, G2, G3) a adâncimii finale (cea mai joasă Z)
 * nu trece la cel mult raza frezei de p (felia 3.Bt-14: proba lanțului cere lemn în fiecare canal, nu oriunde).
 */
export function lemnLa(program: string, p: { readonly x: number; readonly y: number }, raza: number): boolean {
  type M = { readonly a: readonly [number, number]; readonly b: readonly [number, number]; readonly z: number; readonly c?: readonly [number, number]; readonly trig?: boolean };
  const mutari: M[] = [];
  let x = 0, y = 0, z = 5;
  for (const l of program.split('\n')) {
    const g = /^G0?([0-3])\b/.exec(l);
    if (!g) continue;
    const v = (k: string): number | undefined => { const m = new RegExp(`${k}(-?[\\d.]+)`).exec(l); return m ? Number(m[1]) : undefined; };
    const nx = v('X') ?? x, ny = v('Y') ?? y, nz = v('Z') ?? z;
    if (g[1] === '1') mutari.push({ a: [x, y], b: [nx, ny], z: Math.max(z, nz) });
    else if (g[1] === '2' || g[1] === '3') mutari.push({ a: [x, y], b: [nx, ny], z: Math.max(z, nz), c: [x + (v('I') ?? 0), y + (v('J') ?? 0)], trig: g[1] === '3' });
    x = nx; y = ny; z = nz;
  }
  const zmin = Math.min(...mutari.map((m) => m.z));
  const laSeg = (a: readonly [number, number], b: readonly [number, number]): number => {
    const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
    const t = l2 > 0 ? Math.max(0, Math.min(1, ((p.x - a[0]) * dx + (p.y - a[1]) * dy) / l2)) : 0;
    return Math.hypot(p.x - a[0] - t * dx, p.y - a[1] - t * dy);
  };
  const laArc = (m: M): number => {
    const c = m.c!, r = Math.hypot(m.a[0] - c[0], m.a[1] - c[1]), tura = 2 * Math.PI;
    const u = (q: readonly [number, number]): number => Math.atan2(q[1] - c[1], q[0] - c[0]);
    const ina = (w: number): number => ((((m.trig ? w - u(m.a) : u(m.a) - w) % tura) + tura) % tura);
    const total = Math.hypot(m.a[0] - m.b[0], m.a[1] - m.b[1]) < 1e-9 ? tura : ina(u(m.b));
    if (ina(u([p.x, p.y])) <= total) return Math.abs(Math.hypot(p.x - c[0], p.y - c[1]) - r);
    return Math.min(Math.hypot(p.x - m.a[0], p.y - m.a[1]), Math.hypot(p.x - m.b[0], p.y - m.b[1]));
  };
  assert.ok(mutari.length > 0, 'programul are mutări');
  return mutari.every((m) => m.z > zmin + 1e-6 || (m.c ? laArc(m) : laSeg(m.a, m.b)) > raza + 1e-6);
}

/** Refuzul lucrării pentru caz (programul nu iese). */
export function refuzul(c: Caz, coborare: Liber, o: Optiuni = {}): string {
  const doc = docCaz(c, 0, coborare) as { piese: Array<{ operatii: Liber[] }> };
  const op = doc.piese[0]!.operatii[0]!;
  if (o.paralel !== undefined) op['strategie'] = { fel: 'paralel', unghi: o.paralel };
  if (o.diametru !== undefined) Object.assign(op, { scula: { numar: 1, nume: 'f', diametru: o.diametru }, pasLateral: 0.4 * o.diametru });
  const r = incarca(doc);
  if (!r.ok) assert.fail(r.motiv);
  const j = programDinDocument(r.doc);
  assert.ok(!j.ok, `${c.nume}: programul a ieșit`);
  return j.ok ? '' : j.motiv;
}

/** Locul din avertisment, citit din „(x, y)”. */
export function locul(a: string): { readonly x: number; readonly y: number } {
  const m = /canalul de lângă \((-?\d+\.\d{3}), (-?\d+\.\d{3})\)/.exec(a);
  assert.ok(m, a);
  return { x: Number(m[1]), y: Number(m[2]) };
}
export const aproape = (q: { readonly x: number; readonly y: number }, x: number, y: number, tol = 0.0005): boolean =>
  Math.abs(q.x - x) <= tol && Math.abs(q.y - y) <= tol;


/** Două camere de 20 × 20 legate de N canale late de w, lungi de a, despărțite de lărgiri late de wb, lungi de b (y = 10). */
export function lant(N: number, a: number, b: number, wb: number, w: number): Varfuri {
  const y = 10, sus: Array<readonly [number, number]> = [], jos: Array<readonly [number, number]> = [];
  let x = 20;
  for (let i = 0; i < N; i++) {
    sus.push([x, y + w / 2], [x + a, y + w / 2]); jos.push([x, y - w / 2], [x + a, y - w / 2]);
    x += a;
    if (i < N - 1) { sus.push([x, y + wb / 2], [x + b, y + wb / 2]); jos.push([x, y - wb / 2], [x + b, y - wb / 2]); x += b; }
  }
  return P([[0, 0], [20, 0], ...jos, [x, 0], [x + 20, 0], [x + 20, 20], [x, 20], ...sus.reverse(), [20, 20], [0, 20]]);
}
