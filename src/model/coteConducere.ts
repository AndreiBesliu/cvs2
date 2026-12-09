/**
 * Cota conducătoare (ADR 0331 §1, felia 10.4↑r), pură: dintr-o cotă legată și o valoare scrisă, ce se schimbă pe foaie ca
 * cota să ajungă la valoare. Cota rămâne o cotă obișnuită, legată: după schimbare, nu ține desenul la valoare (nu e o
 * constrângere ținută).
 *
 * - **Liniară sau aliniată, cu capetele pe instanțe diferite:** instanța capătului al doilea se mută pe axa cotei (răspunsul
 *   1a al owner-ului); capătul întâi rămâne pe loc. Ca săgețile: `document.muta-instantele`.
 * - **Cu ambele capete pe aceeași instanță (o lățime):** instanța se întinde pe axa cotei, cu capătul întâi fix (ancora), ca
 *   la un mâner: `document.transforma` (scalarea, cu refuzurile ei). Aliniata merge doar pe o axă a foii (altfel `oblica`).
 * - **Raza și diametrul:** cercul (forma `cerc`, singurul element al instanței) crește uniform, cu centrul pe loc.
 * - **Unghiul și lungimea:** mai târziu (`fel`).
 *
 * Valoarea se dă în mm; textul din câmp se citește în unitatea cifrelor cu `valoareScrisa`.
 */
import type { Punct } from '../geom/conturBaza.ts';
import type { Cota } from './document.ts';
import type { PunctCota } from './cote.ts';
import { valoareCota } from './cote.ts';
import type { ElementLume } from './lume.ts';
import type { Transformare } from './transformare.ts';

export type MotivConducere =
  /** Unghiul și lungimea: nu încă. */
  | 'fel'
  /** Un capăt nu e legat de o formă. */
  | 'libera'
  /** Un capăt a fost legat, dar forma lui s-a dus sau s-a schimbat. */
  | 'dezlegata'
  /** Valoarea nu e un număr mai mare decât zero. */
  | 'valoare'
  /** Capetele sunt în același loc: nu se știe încotro. */
  | 'zero'
  /** Aliniata oblică, pe aceeași formă: întinderea merge doar pe axele foii. */
  | 'oblica'
  /** Raza sau diametrul pe altceva decât un cerc singur în piesa lui (un arc dintr-o cale, un cerc lângă alte forme). */
  | 'cerc';

export type Conducere =
  | { readonly fel: 'nimic' }
  | { readonly fel: 'muta'; readonly id: string; readonly dx: number; readonly dy: number }
  | { readonly fel: 'transforma'; readonly id: string; readonly t: Extract<Transformare, { readonly fel: 'scalare' }> }
  | { readonly fel: 'refuz'; readonly motiv: MotivConducere };

/** Cât de aproape e valoarea de cea de acum ca să nu se schimbe nimic (mm). */
const ACEEASI = 1e-9;

const refuz = (motiv: MotivConducere): Conducere => ({ fel: 'refuz', motiv });

/** Ce se schimbă ca `c`, cu punctele `puncte` (ale lui `punctAncora`), să ajungă la `v` (mm). */
export function conducere(c: Cota, puncte: readonly PunctCota[], v: number, lume: ReadonlyMap<string, ElementLume>): Conducere {
  const liniara = c.fel === 'orizontala' || c.fel === 'verticala' || c.fel === 'aliniata';
  if (!liniara && c.fel !== 'raza' && c.fel !== 'diametru') return refuz('fel');
  if (!Number.isFinite(v) || v <= 0) return refuz('valoare');
  const [pa, pb] = puncte;
  const [la, lb] = [c.puncte?.[0]?.legatura, c.puncte?.[1]?.legatura];
  if (puncte.length !== 2 || !pa || !pb) return refuz('fel');
  if (pa.stare === 'libera' || pb.stare === 'libera' || !la || !lb) return refuz('libera');
  if (pa.stare === 'dezlegata' || pb.stare === 'dezlegata') return refuz('dezlegata');
  const a = pa.p, b = pb.p;
  const v0 = valoareCota(c, [a, b]);
  if (v0 === null) return refuz('fel');
  if (Math.abs(v - v0) <= ACEEASI) return { fel: 'nimic' };
  if (v0 <= ACEEASI) return refuz('zero');

  if (!liniara) {
    // Raza sau diametrul: capătul întâi e centrul, al doilea pe cerc; amândouă pe același cerc, singur în instanța lui.
    if (la.instanta !== lb.instanta || la.nod !== lb.nod) return refuz('cerc');
    const elemente = [...lume.values()].filter((e) => e.instanta === la.instanta);
    if (elemente.length !== 1 || elemente[0]?.forma.tip !== 'cerc') return refuz('cerc');
    const s = v / v0;
    return { fel: 'transforma', id: la.instanta, t: { fel: 'scalare', sx: s, sy: s, ancora: a } };
  }

  if (la.instanta !== lb.instanta) {
    const d = v - v0;
    if (c.fel === 'orizontala') return { fel: 'muta', id: lb.instanta, dx: (Math.sign(b.x - a.x) || 1) * d, dy: 0 };
    if (c.fel === 'verticala') return { fel: 'muta', id: lb.instanta, dx: 0, dy: (Math.sign(b.y - a.y) || 1) * d };
    return { fel: 'muta', id: lb.instanta, dx: ((b.x - a.x) / v0) * d, dy: ((b.y - a.y) / v0) * d };
  }

  // Aceeași instanță: întinderea pe axa cotei, din capătul întâi.
  const s = v / v0;
  const ancora: Punct = { x: a.x, y: a.y };
  const peX = c.fel === 'orizontala' || (c.fel === 'aliniata' && Math.abs(b.y - a.y) <= 1e-9 * v0);
  const peY = c.fel === 'verticala' || (c.fel === 'aliniata' && Math.abs(b.x - a.x) <= 1e-9 * v0);
  if (!peX && !peY) return refuz('oblica');
  return { fel: 'transforma', id: la.instanta, t: { fel: 'scalare', sx: peX ? s : 1, sy: peX ? 1 : s, ancora } };
}

/** mm pe unitatea cifrelor cotelor (`fractii` e tot inch). */
const MM: Readonly<Record<'mm' | 'cm' | 'inch' | 'fractii', number>> = { mm: 1, cm: 10, inch: 25.4, fractii: 25.4 };

/**
 * Textul scris în câmpul valorii, în unitatea cifrelor, ca mm; null dacă nu e un număr. Virgula și punctul sunt amândouă
 * zecimale; în inch (și în fracții) se citesc și „1 1/2”, „3/4”, „1-1/2”. Unitatea scrisă la capăt („mm”, „in”, `"`) se
 * sare, dacă e a unității cotelor.
 */
export function valoareScrisa(text: string, unitate: 'mm' | 'cm' | 'inch' | 'fractii'): number | null {
  let s = text.trim().replace(/\s+/g, ' ');
  const inch = unitate === 'inch' || unitate === 'fractii';
  const sufix = inch ? /\s*(in|″|")$/i : unitate === 'cm' ? /\s*cm$/i : /\s*mm$/i;
  s = s.replace(sufix, '');
  if (inch) {
    const f = /^(?:(\d+)[ -])?(\d+)\/(\d+)$/.exec(s);
    if (f) {
      const intreg = Number(f[1] ?? 0), sus = Number(f[2]), jos = Number(f[3]);
      if (jos === 0) return null;
      return ((intreg * jos + sus) * MM[unitate]) / jos;
    }
  }
  if (!/^[+-]?(\d+([.,]\d*)?|[.,]\d+)$/.test(s)) return null;
  const n = Number(s.replace(',', '.'));
  return Number.isFinite(n) ? n * MM[unitate] : null;
}
