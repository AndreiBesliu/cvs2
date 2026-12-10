/**
 * Cifrele care s-ar suprapune (ADR 0331 §3, al patrulea punct; răspunsul 5a: pe pânză și în export), pure: în ordinea
 * cotelor, cifra unei cote liniare care s-ar suprapune peste una pusă deja (cutiile cifrelor, cu un mic gol în jur, se ating)
 * se mută pe linia ei, în sensul citirii, cât mai puțin, cu pași de o jumătate de înălțime de cifră, cel mult cu jumătate din
 * lungimea liniei plus lățimea cifrei. Cele care nu se pot muta (raza, diametrul, unghiul, lungimea) sau nu au loc rămân.
 * Doar desenul se schimbă (`desenCota(…, mutare)`): documentul, nu.
 */
import { latimeText, type DesenCota } from './desenCota.ts';

type Punct = { readonly x: number; readonly y: number };
/** O cotă desenată: id-ul, dacă e liniară (doar acelea se mută), desenul și cifra scrisă. */
export type CifraDesenata = { readonly id: string; readonly liniara: boolean; readonly dc: DesenCota | null; readonly text: string };

const PASI = 40;

/** Felurile ale căror cifre se pot muta pe linie: orizontala, verticala, aliniata. */
export const cotaLiniara = (fel: string): boolean => fel === 'orizontala' || fel === 'verticala' || fel === 'aliniata';

/** Colțurile cutiei cifrei (baza la `p`, în sensul `unghi`), mărită cu `gol` de jur împrejur, mutată cu `dx`, `dy`. */
function cutie(t: DesenCota['text'], latime: number, gol: number, dx: number, dy: number): Punct[] {
  const r = (t.unghi * Math.PI) / 180, c = { x: Math.cos(r), y: Math.sin(r) }, s = { x: -Math.sin(r), y: Math.cos(r) };
  const p = { x: t.p.x + dx, y: t.p.y + dy }, w = latime / 2 + gol;
  const la = (a: number, b: number): Punct => ({ x: p.x + c.x * a + s.x * b, y: p.y + c.y * a + s.y * b });
  return [la(-w, -gol), la(w, -gol), la(w, t.inaltime + gol), la(-w, t.inaltime + gol)];
}

/** Două dreptunghiuri (colțurile în ordine) se suprapun: nicio axă a laturilor lor nu le desparte. */
function seSuprapun(a: readonly Punct[], b: readonly Punct[]): boolean {
  for (const poli of [a, b]) {
    for (let i = 0; i < 2; i++) {
      const p = poli[i]!, q = poli[i + 1]!;
      const ax = { x: -(q.y - p.y), y: q.x - p.x };
      const pr = (v: readonly Punct[]): [number, number] => {
        let mn = Infinity, mx = -Infinity;
        for (const x of v) { const d = x.x * ax.x + x.y * ax.y; mn = Math.min(mn, d); mx = Math.max(mx, d); }
        return [mn, mx];
      };
      const [a0, a1] = pr(a), [b0, b1] = pr(b);
      if (a1 <= b0 || b1 <= a0) return false;
    }
  }
  return true;
}

/** Mutările cifrelor (mm, în sensul citirii), după id; o cifră care rămâne pe loc nu apare. */
export function mutariCifre(cifre: readonly CifraDesenata[]): ReadonlyMap<string, number> {
  const mutari = new Map<string, number>();
  const puse: Punct[][] = [];
  for (const c of cifre) {
    const dc = c.dc;
    if (!dc || c.text === '') continue;
    const h = dc.text.inaltime, gol = 0.15 * h, w = latimeText(c.text, h);
    const acasa = cutie(dc.text, w, gol, 0, 0);
    if (!c.liniara || !puse.some((x) => seSuprapun(acasa, x))) {
      puse.push(acasa);
      continue;
    }
    // Sensul citirii al liniei (unghiul în (−90°, 90°], ca la cifră) și cât se poate merge pe ea.
    const [l0, l1] = dc.linie;
    const lung = Math.hypot(l1.x - l0.x, l1.y - l0.y);
    let u = lung > 1e-12 ? { x: (l1.x - l0.x) / lung, y: (l1.y - l0.y) / lung } : { x: 1, y: 0 };
    if (u.x < -1e-12 || (Math.abs(u.x) <= 1e-12 && u.y < 0)) u = { x: -u.x, y: -u.y };
    const max = lung / 2 + w, pas = h / 2;
    let gasit: { readonly s: number; readonly k: Punct[] } | null = null;
    for (let k = 1; k <= PASI && !gasit && k * pas <= max + 1e-9; k++) {
      for (const s of [k * pas, -k * pas]) {
        const kk = cutie(dc.text, w, gol, u.x * s, u.y * s);
        if (!puse.some((x) => seSuprapun(kk, x))) { gasit = { s, k: kk }; break; }
      }
    }
    if (gasit) {
      mutari.set(c.id, gasit.s);
      puse.push(gasit.k);
    } else {
      puse.push(acasa);
    }
  }
  return mutari;
}
