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
 * - **Unghiul (felia 10.4↑z-9):** forma laturii a doua (punctul al treilea, și al patrulea la două laturi, pe aceeași
 *   instanță) se rotește în jurul vârfului unghiului, cât unghiul de la latura întâi spre a doua să ajungă la valoarea
 *   scrisă, cu același sens (orar sau trigonometric) și pe aceleași semidrepte (`s1`, `s2`). Valoarea: în (0°, 180°).
 *   Latura întâi nu se mișcă, deci forma laturii a doua trebuie să fie alta decât a ei (`aceeasi`). Rotirea e a instanței
 *   (`document.transforma`, `rotire`), deci o piesă pusă de mai multe ori nu se schimbă pentru celelalte instanțe.
 * - **Lungimea (felia 10.4↑z-10):** forma se scalează uniform, deci latura (linie, arc, cubică) sau conturul întreg ajunge
 *   exact la valoare și își păstrează felul: la o latură, din capătul ei întâi; la contur, din centrul cutiei formei. E
 *   scalarea mânerelor (`document.transforma`), deci o piesă pusă de mai multe ori se schimbă pentru toate instanțele ei.
 *
 * Valoarea se dă în mm (la unghi, în grade); textul din câmp se citește în unitatea cifrelor cu `valoareScrisa`, iar
 * unghiul cu `valoareGrade`.
 */
import type { Punct } from '../geom/conturBaza.ts';
import type { Cota } from './document.ts';
import type { PunctCota } from './cote.ts';
import { lungimeCota, punctLoc, valoareCota } from './cote.ts';
import { cutieElement } from './forme.ts';
import { idLume } from './lume.ts';
import { laturiUnghi } from './desenCota.ts';
import type { ElementLume } from './lume.ts';
import type { Transformare } from './transformare.ts';

export type MotivConducere =
  /** Un fel care nu schimbă desenul (poziția), ori o cotă cu alt număr de puncte. */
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
  | 'cerc'
  /** Unghiul scris nu e în (0°, 180°). */
  | 'unghi'
  /** Latura a doua a unghiului e pe forma laturii întâi, sau pe două forme: nu se știe ce să se rotească. */
  | 'aceeasi';

export type Conducere =
  | { readonly fel: 'nimic' }
  | { readonly fel: 'muta'; readonly id: string; readonly dx: number; readonly dy: number }
  | { readonly fel: 'transforma'; readonly id: string; readonly t: Extract<Transformare, { readonly fel: 'scalare' | 'rotire' }> }
  | { readonly fel: 'refuz'; readonly motiv: MotivConducere };

/** Cât de aproape e valoarea de cea de acum ca să nu se schimbe nimic (mm). */
const ACEEASI = 1e-9;

const refuz = (motiv: MotivConducere): Conducere => ({ fel: 'refuz', motiv });

/** Ce se schimbă ca `c`, cu punctele `puncte` (ale lui `punctAncora`), să ajungă la `v` (mm). */
export function conducere(c: Cota, puncte: readonly PunctCota[], v: number, lume: ReadonlyMap<string, ElementLume>): Conducere {
  if (c.fel === 'unghi') return conducereUnghi(c, puncte, v);
  if (c.fel === 'lungime') return conducereLungime(c, puncte, v, lume);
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

/** Lungimea (felia 10.4↑z-10): scalarea uniformă a formei, din capătul întâi al laturii sau din centrul cutiei. */
function conducereLungime(c: Cota, puncte: readonly PunctCota[], v: number, lume: ReadonlyMap<string, ElementLume>): Conducere {
  if (!Number.isFinite(v) || v <= 0) return refuz('valoare');
  const [p] = puncte, l = c.puncte?.[0]?.legatura;
  if (puncte.length !== 1 || !p) return refuz('fel');
  if (p.stare === 'libera' || !l || l.loc.fel !== 'mijloc') return refuz('libera');
  if (p.stare === 'dezlegata') return refuz('dezlegata');
  const e = lume.get(idLume(l.instanta, l.nod)), v0 = lungimeCota(c, lume)?.l;
  if (!e || v0 === undefined) return refuz('dezlegata');
  if (Math.abs(v - v0) <= ACEEASI) return { fel: 'nimic' };
  if (v0 <= ACEEASI) return refuz('zero');
  let ancora: Punct;
  if (c['pe'] === 'contur') {
    const b = cutieElement(e);
    ancora = { x: (b.minX + b.maxX) / 2, y: (b.minY + b.maxY) / 2 };
  } else {
    const a = punctLoc(e, { fel: 'varf', k: l.loc.k }, l.n);
    if (a === 'noduri') return refuz('dezlegata');
    ancora = a;
  }
  const s = v / v0;
  return { fel: 'transforma', id: l.instanta, t: { fel: 'scalare', sx: s, sy: s, ancora } };
}

/** Unghiul (felia 10.4↑z-9): rotirea formei laturii a doua în jurul vârfului. `v` e în grade. */
function conducereUnghi(c: Cota, puncte: readonly PunctCota[], v: number): Conducere {
  if (puncte.length !== 3 && puncte.length !== 4) return refuz('fel');
  if (!Number.isFinite(v) || v <= 0 || v >= 180) return refuz('unghi');
  const leg = (c.puncte ?? []).map((p) => p.legatura);
  if (puncte.some((p) => p.stare === 'libera') || leg.length !== puncte.length || leg.some((l) => !l)) return refuz('libera');
  if (puncte.some((p) => p.stare === 'dezlegata')) return refuz('dezlegata');
  const l = laturiUnghi(puncte.map((p) => p.p));
  if (!l) return refuz('zero');
  const s1 = c.linie?.s1 === -1 ? -1 : 1, s2 = c.linie?.s2 === -1 ? -1 : 1;
  const u = { x: s1 * l.e1.x, y: s1 * l.e1.y }, w = { x: s2 * l.e2.x, y: s2 * l.e2.y };
  const phi = (Math.atan2(u.x * w.y - u.y * w.x, u.x * w.x + u.y * w.y) * 180) / Math.PI;
  if (Math.abs(Math.abs(phi) - v) <= 1e-9) return { fel: 'nimic' };
  if (Math.abs(phi) <= 1e-9) return refuz('zero');
  // Forma laturii a doua: punctul al treilea (și al patrulea). Latura întâi: punctul al doilea (și vârful, la patru puncte).
  const rot = leg[2]?.instanta;
  if (!rot || (leg[3] && leg[3].instanta !== rot)) return refuz('aceeasi');
  const intai = puncte.length === 4 ? [leg[0], leg[1]] : [leg[1]];
  if (intai.some((x) => x?.instanta === rot)) return refuz('aceeasi');
  const unghi = (phi < 0 ? -v : v) - phi;
  return { fel: 'transforma', id: rot, t: { fel: 'rotire', unghi, centru: { x: l.v.x, y: l.v.y } } };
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

/**
 * Unghiul scris în câmpul cotei conducătoare (felia 10.4↑z-9), în grade; null dacă nu e un unghi. Grade zecimale, cu virgula
 * sau punctul, cu „°” la capăt sau fără, ori grade-minute-secunde: „30°15'”, „30° 15' 20,5"” (minutele și secundele sub 60).
 */
export function valoareGrade(text: string): number | null {
  const s = text.trim().replace(/\s+/g, ' ');
  const z = /^([+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+))\s*°?$/.exec(s);
  if (z?.[1]) {
    const n = Number(z[1].replace(',', '.'));
    return Number.isFinite(n) ? n : null;
  }
  const g = /^(\d+)\s*°\s*(?:(\d+)\s*['′]\s*)?(?:(\d+(?:[.,]\d*)?)\s*(?:"|″|'')\s*)?$/.exec(s);
  if (!g?.[1] || (g[2] === undefined && g[3] === undefined)) return null;
  const m = Number(g[2] ?? 0), sec = Number((g[3] ?? '0').replace(',', '.'));
  if (!(m < 60) || !(sec < 60)) return null;
  return Number(g[1]) + m / 60 + sec / 3600;
}
