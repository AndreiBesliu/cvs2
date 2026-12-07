/**
 * ORACOLUL COLIZIUNII CU MANDRINA ȘI CU MOTORUL (ADR 0392, felia 21.A↑a): unde atinge lemnul ansamblul de deasupra frezei (coada,
 * mandrina, motorul) cât rulează un program G-code, judecat brut, pe o grilă densă. Scris doar din ADR 0392, înaintea judecății
 * aplicației (`src/sim/coliziune.ts`): ZERO importuri din `src/`. Din oracolul simulării (`simulare.ts`, independent de nucleul
 * aplicației) ia doar cititorul de G-code și silueta sculei; tăierea lemnului și judecata ansamblului sunt ale lui, scrise altfel:
 * eșantioane dese pe fiecare mutare, iar pe fiecare eșantion întâi judecata (pe lemnul de atunci), apoi ștampila sculei.
 *
 * Ce modelează (ADR 0392 §1–§2):
 * 1. Lemnul: placa e plină până la fața ei (`sus`, implicit 0) pe toată grila; o celulă ține Z-ul cel mai de jos atins de suprafața
 *    sculei deasupra centrului ei. Ștampila: celulele la cel mult R de axă coboară la min(z, vârful + h(d)).
 * 2. Ansamblul, pe verticală, de la vârf în sus (h = înălțimea deasupra vârfului):
 *    - coada: cilindru de rază `coada` / 2 (implicit, diametrul frezei), pe [tăiș, L], doar cu tăișul știut și L > tăiș;
 *    - mandrina: cilindru (diametrul, înălțimea H) sau con (diametrul de jos, de sus, înălțimea H), pe [L, L + H];
 *    - motorul: cilindru, pe [L + H, ∞).
 * 3. Atingerea: o celulă cu Z-ul v, la distanța orizontală d de axă, atinge partea p când v > z + h_jos(p) − m și d ≤ r + m + c·√2/2,
 *    cu r raza cea mai mare a părții pe înălțimile [h_jos, min(v − z, h_sus)] (la con, la unul din capete; m = marja, c = celula).
 *    Cât lipsește: v − (z + h_jos − m).
 * 4. Filtrul: lemnul nu trece de `sus`, deci o parte cu h_jos poate atinge doar sub z < sus − (h_jos − m); eșantioanele de deasupra
 *    nu se judecă (e o consecință exactă, nu o aproximare).
 * Ce NU modelează: mutările rapide nu se deosebesc de tăieri (G0 sub față e tot o mutare a sculei); prinderile; axa a 4-a.
 *
 * Eșantionarea lasă lemn în plus între eșantioane (cel mult cât pasul pe pantă), deci oracolul e prudent: poate vedea o atingere de
 * câțiva micrometri unde exactul nu vede. Cazurile pe hârtie stau departe de prag (cel puțin 0,5 mm).
 */
import { citesteGcode, dimensiuni, silueta, unghiArc, type GrilaOracol, type MutareOracol, type P3, type SculaOracol } from './simulare.ts';

export type MandrinaO =
  | { readonly fel: 'cilindru'; readonly diametru: number; readonly inaltime: number }
  | { readonly fel: 'con'; readonly jos: number; readonly sus: number; readonly inaltime: number };

/** Mașina: mandrina, diametrul motorului și marja (ADR 0392 §1). */
export type MasinaO = { readonly mandrina: MandrinaO; readonly motor: number; readonly marja: number };

/** O freză cu lungimea liberă: silueta ei (pentru ștampilă), tăișul, lungimea liberă L și diametrul cozii. */
export type AnsambluO = {
  readonly scula: SculaOracol;
  readonly tais?: number;
  readonly lungime: number;
  readonly coada?: number;
};

/** Un program (al unei freze) în ordinea în care rulează; `deplasare` se adună la coordonatele lui (ca la `citesteGcode`). */
export type ProgramO = { readonly text: string; readonly ansamblu: AnsambluO; readonly deplasare?: P3 };

export type ParteO = 'coada' | 'mandrina' | 'motorul';

/** O atingere: al câtelea program, partea, cât lipsește și unde era vârful. */
export type AtingereO = { readonly program: number; readonly parte: ParteO; readonly lipsa: number; readonly la: P3 };

export type RezultatColiziuneO = {
  /** Prima atingere a fiecărei perechi (program, parte), în ordinea programelor și a pieselor. */
  readonly prime: readonly AtingereO[];
  /** Atingerea cu lipsa cea mai mare a fiecărei perechi (program, parte), în aceeași ordine. */
  readonly maxime: readonly AtingereO[];
  /** Câte eșantioane s-au judecat (sub filtru). */
  readonly judecate: number;
};

type Parte = { readonly parte: ParteO; readonly jos: number; readonly sus: number; readonly raza: (h: number) => number };

/** Părțile ansamblului, de jos în sus (ADR 0392 §1). */
export function parti(a: AnsambluO, m: MasinaO): readonly Parte[] {
  const L = a.lungime;
  if (!(L > 0)) throw new Error(`lungimea liberă ${L} nu e pozitivă`);
  const out: Parte[] = [];
  if (a.tais !== undefined && L > a.tais) {
    const rc = (a.coada ?? a.scula.diametru) / 2;
    out.push({ parte: 'coada', jos: a.tais, sus: L, raza: () => rc });
  }
  const md = m.mandrina, H = md.inaltime;
  if (md.fel === 'cilindru') out.push({ parte: 'mandrina', jos: L, sus: L + H, raza: () => md.diametru / 2 });
  else out.push({ parte: 'mandrina', jos: L, sus: L + H, raza: (h) => md.jos / 2 + ((md.sus - md.jos) / 2) * ((h - L) / H) });
  const rm = m.motor / 2;
  out.push({ parte: 'motorul', jos: L + H, sus: Infinity, raza: () => rm });
  return out;
}

/** Punctul mutării la parametrul t ∈ [0, 1]: pe linie, interpolarea; pe arc, unghiul și raza liniare în t, Z liniar. */
function punct(m: MutareOracol, t: number): P3 {
  const [ax, ay, az] = m.a, [bx, by, bz] = m.b;
  if (m.tip === 'linie') return [ax + (bx - ax) * t, ay + (by - ay) * t, az + (bz - az) * t];
  const [cx, cy] = m.centru;
  const r0 = Math.hypot(ax - cx, ay - cy), r1 = Math.hypot(bx - cx, by - cy);
  const u0 = Math.atan2(ay - cy, ax - cx), u = u0 + unghiArc(m) * t, r = r0 + (r1 - r0) * t;
  return [cx + r * Math.cos(u), cy + r * Math.sin(u), az + (bz - az) * t];
}

function lungime(m: MutareOracol): number {
  const [ax, ay, az] = m.a, [bx, by, bz] = m.b;
  if (m.tip === 'linie') return Math.hypot(bx - ax, by - ay, bz - az);
  const [cx, cy] = m.centru;
  const r = Math.max(Math.hypot(ax - cx, ay - cy), Math.hypot(bx - cx, by - cy));
  return Math.hypot(Math.abs(unghiArc(m)) * r, bz - az);
}

/**
 * Judecata (ADR 0392 §2), pe programele în ordine, pe aceeași placă. `div`: eșantioane pe celulă (pasul = celula / div).
 */
export function judecaColiziunea(
  grila: GrilaOracol,
  programe: readonly ProgramO[],
  masina: MasinaO,
  optiuni: { readonly div?: number } = {},
): RezultatColiziuneO {
  const div = optiuni.div ?? 4;
  const { nx, ny } = dimensiuni(grila);
  const c = grila.celula, x0 = grila.x0, y0 = grila.y0, sus = grila.sus ?? 0;
  const z = new Float64Array(nx * ny).fill(sus);
  const m = masina.marja, pad = (c * Math.SQRT2) / 2;
  const prime = new Map<string, AtingereO>(), maxime = new Map<string, AtingereO>();
  let judecate = 0;

  programe.forEach((prog, k) => {
    const P = parti(prog.ansamblu, masina);
    const S = silueta(prog.ansamblu.scula), R = S.raza;
    const hMin = Math.min(...P.map((p) => p.jos));
    const prag = sus - (hMin - m);
    /** Raza cea mai mare a unei părți (pe con, cel mai lat capăt), plus marja și jumătatea diagonalei. */
    const razaParte = (p: Parte): number => Math.max(p.raza(p.jos), Number.isFinite(p.sus) ? p.raza(p.sus) : p.raza(p.jos)) + m + pad;

    const judeca = (px: number, py: number, pz: number): void => {
      judecate++;
      // Doar părțile care pot coborî sub fața plăcii (filtrul, pe fiecare parte): fereastra e raza celei mai late dintre ele.
      let rMax = 0;
      for (const p of P) if (pz < sus - (p.jos - m)) rMax = Math.max(rMax, razaParte(p));
      const i0 = Math.max(0, Math.floor((px - rMax - x0) / c)), i1 = Math.min(nx - 1, Math.ceil((px + rMax - x0) / c));
      const j0 = Math.max(0, Math.floor((py - rMax - y0) / c)), j1 = Math.min(ny - 1, Math.ceil((py + rMax - y0) / c));
      const prag2 = pz + hMin - m;
      for (let j = j0; j <= j1; j++) {
        const cy = y0 + (j + 0.5) * c, dy = cy - py;
        for (let i = i0; i <= i1; i++) {
          const v = z[j * nx + i]!;
          if (!(v > prag2)) continue;
          const cx = x0 + (i + 0.5) * c, d = Math.hypot(cx - px, dy);
          for (const p of P) {
            if (!(v > pz + p.jos - m)) continue;
            const hTop = Math.min(Math.max(v - pz, p.jos), p.sus);
            const r = Math.max(p.raza(p.jos), p.raza(hTop)) + m + pad;
            if (!(d <= r)) continue;
            const lipsa = v - (pz + p.jos - m), cheie = `${k}/${p.parte}`;
            const a: AtingereO = { program: k, parte: p.parte, lipsa, la: [px, py, pz] };
            if (!prime.has(cheie)) prime.set(cheie, a);
            const x = maxime.get(cheie);
            if (!x || lipsa > x.lipsa) maxime.set(cheie, a);
          }
        }
      }
    };

    const stampila = (px: number, py: number, pz: number): void => {
      if (!(pz < sus)) return;
      const i0 = Math.max(0, Math.floor((px - R - x0) / c)), i1 = Math.min(nx - 1, Math.ceil((px + R - x0) / c));
      const j0 = Math.max(0, Math.floor((py - R - y0) / c)), j1 = Math.min(ny - 1, Math.ceil((py + R - y0) / c));
      for (let j = j0; j <= j1; j++) {
        const cy = y0 + (j + 0.5) * c, dy = cy - py;
        for (let i = i0; i <= i1; i++) {
          const cx = x0 + (i + 0.5) * c, d = Math.hypot(cx - px, dy);
          if (d > R) continue;
          const zt = pz + S.h(d), idx = j * nx + i;
          if (zt < z[idx]!) z[idx] = zt;
        }
      }
    };

    const pas = c / div;
    for (const mut of citesteGcode(prog.text, prog.deplasare, sus)) {
      if (Math.min(mut.a[2], mut.b[2]) >= sus) continue;
      const n = Math.max(1, Math.ceil(lungime(mut) / pas));
      for (let s = 0; s <= n; s++) {
        const [px, py, pz] = punct(mut, s / n);
        if (pz < prag) judeca(px, py, pz);
        stampila(px, py, pz);
      }
    }
  });

  const ordine = (a: AtingereO, b: AtingereO): number => a.program - b.program || ORDINE[a.parte] - ORDINE[b.parte];
  return { prime: [...prime.values()].sort(ordine), maxime: [...maxime.values()].sort(ordine), judecate };
}

const ORDINE: Record<ParteO, number> = { coada: 0, mandrina: 1, motorul: 2 };
