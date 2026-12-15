/** Ajutoarele probelor feliilor (ADR 0394): mișcările programului pe sculă și suprafața lăsată de ele. */
import type { Program } from '../../src/ir/ir.ts';
import { miscariPeRand } from '../../src/ir/blocuri.ts';
import { urcareO, type FrezaO, type PasO } from '../oracles/relief3d.ts';

/** Mișcările programului, pe sculă: liniile și arcele (în coarde de cel mult 0,1 mm), cu rapidele; blocurile de tăieri (ADR 0324), desfăcute. */
export function pePeScula(p: Program): Map<number, { readonly freza: FrezaO; readonly pasi: PasO[] }> {
  const rez = new Map<number, { readonly freza: FrezaO; readonly pasi: PasO[] }>();
  const freza = (s: Program['scula']): FrezaO => (s.forma?.tip === 'bila' ? { fel: 'bila', R: s.diametru / 2 } : { fel: 'plata', R: s.diametru / 2 });
  let s = p.scula, x = 0, y = 0, z = p.zSigur;
  const lista = (): PasO[] => {
    if (!rez.has(s.numar)) rez.set(s.numar, { freza: freza(s), pasi: [] });
    return rez.get(s.numar)!.pasi;
  };
  for (const m of miscariPeRand(p.miscari)) {
    if (m.tip === 'schimba-scula') { s = m.scula; continue; }
    if (m.tip === 'rapida' || m.tip === 'taiere') {
      x = m.la.X ?? x; y = m.la.Y ?? y; z = m.la.Z ?? z;
      lista().push({ x, y, z, rapida: m.tip === 'rapida' });
    } else if (m.tip === 'arc') {
      const x1 = m.la.X ?? x, y1 = m.la.Y ?? y, z1 = m.la.Z ?? z, cx = m.centru.x, cy = m.centru.y;
      const r = Math.hypot(x - cx, y - cy);
      let a0 = Math.atan2(y - cy, x - cx), a1 = Math.atan2(y1 - cy, x1 - cx);
      if (m.sens === 'trigonometric') { while (a1 <= a0) a1 += 2 * Math.PI; } else { while (a1 >= a0) a1 -= 2 * Math.PI; }
      const n = Math.max(1, Math.ceil((Math.abs(a1 - a0) * r) / 0.1));
      for (let q = 1; q <= n; q++) {
        const a = a0 + ((a1 - a0) * q) / n;
        lista().push({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a), z: z + ((z1 - z) * q) / n, rapida: false });
      }
      x = x1; y = y1; z = z1;
    }
  }
  return rez;
}

/** Suprafața lăsată de mișcările de tăiere ale unei freze, pe o grilă de puncte (cu un index pe celule de 1 mm). */
export function suprafata(pasi: readonly PasO[], f: FrezaO): (x: number, y: number) => number {
  const celule = new Map<string, { x: number; y: number; z: number }[]>();
  for (let k = 0; k + 1 < pasi.length; k++) {
    const a = pasi[k]!, b = pasi[k + 1]!;
    if (b.rapida) continue;
    const L = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.ceil(L / 0.1));
    for (let q = 0; q <= n; q++) {
      const u = q / n, p = { x: a.x + u * (b.x - a.x), y: a.y + u * (b.y - a.y), z: a.z + u * (b.z - a.z) };
      const c = `${Math.floor(p.x)},${Math.floor(p.y)}`;
      (celule.get(c) ?? celule.set(c, []).get(c)!).push(p);
    }
  }
  const r = Math.ceil(f.R);
  return (x, y) => {
    let z = Infinity;
    for (let i = Math.floor(x) - r; i <= Math.floor(x) + r; i++) {
      for (let j = Math.floor(y) - r; j <= Math.floor(y) + r; j++) {
        for (const p of celule.get(`${i},${j}`) ?? []) {
          const d = Math.hypot(x - p.x, y - p.y);
          if (d <= f.R) z = Math.min(z, p.z + urcareO(f, d));
        }
      }
    }
    return z;
  };
}
