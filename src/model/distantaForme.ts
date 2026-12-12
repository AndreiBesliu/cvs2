/**
 * Distanța cea mai mică dintre două forme (ADR 0332 §3, felia 10.4↑z-3), pură: între contururile a două instanțe ale foii,
 * cu punctele în care se atinge, și freza care trebuie să încapă între ele (profilul exterior al vreuneia, cea mai mare).
 *
 * Calculul: pe fiecare contur al uneia, eșantioane la cel mult 0,5 mm (64–4 000), distanța exactă până la contururile celeilalte
 * (`distantaLaContur`); în jurul celui mai bun, secțiunea de aur pe lungimea curbei; la fel invers, și se ține cea mai mică.
 * Punctul de pe cealaltă formă e cel mai apropiat de pe conturul ei (`pozitiePeCurba`). Două contururi care se taie dau 0.
 */
import type { Contur, Punct } from '../geom/conturBaza.ts';
import { distantaLaContur } from '../geom/distanta.ts';
import { parcurgere, pozitiePeCurba } from './curba.ts';
import type { Document, Scula } from './document.ts';
import { conturElement, esteContur } from './forme.ts';
import { elementeFoaie } from './lume.ts';
import { masuraForma } from './masuraForma.ts';

export type DistantaForme = { readonly d: number; readonly a: Punct; readonly b: Punct };

const PAS_MAXIM = 0.5, MIN_ESANTIOANE = 64, MAX_ESANTIOANE = 4000, PASI_AUR = 60;
const PHI = (Math.sqrt(5) - 1) / 2;

/** Contururile unei instanțe de pe foaie, în lume. */
export function contururiInstanta(doc: Document, indexFoaie: number, instanta: string): Contur[] {
  return elementeFoaie(doc, indexFoaie).filter((e) => e.instanta === instanta).filter(esteContur).map((e) => conturElement(e));
}

const laContururi = (p: Punct, cs: readonly Contur[]): number => cs.reduce((m, c) => Math.min(m, distantaLaContur(p, c)), Infinity);

/** Cel mai apropiat punct al lui `a` de contururile `b`: eșantioane, apoi secțiunea de aur pe lungimea curbei. */
function celMaiApropiat(a: readonly Contur[], b: readonly Contur[]): { d: number; p: Punct } | null {
  let best: { d: number; p: Punct } | null = null;
  for (const c of a) {
    const parc = parcurgere(c);
    if (!parc) continue;
    const n = Math.min(MAX_ESANTIOANE, Math.max(MIN_ESANTIOANE, Math.ceil(parc.lungime / PAS_MAXIM)));
    const pas = parc.lungime / n;
    let sBun = 0, dBun = Infinity;
    for (let k = 0; k <= n; k++) {
      const s = Math.min(k * pas, parc.lungime);
      const d = laContururi(parc.la(s).p, b);
      if (d < dBun) { dBun = d; sBun = s; }
    }
    // Secțiunea de aur în [s − pas, s + pas]: o curbă deschisă se ține între capete.
    let lo = c.inchis ? sBun - pas : Math.max(0, sBun - pas), hi = c.inchis ? sBun + pas : Math.min(parc.lungime, sBun + pas);
    const f = (s: number): number => laContururi(parc.la(s).p, b);
    let x1 = hi - PHI * (hi - lo), x2 = lo + PHI * (hi - lo), f1 = f(x1), f2 = f(x2);
    for (let i = 0; i < PASI_AUR; i++) {
      if (f1 <= f2) { hi = x2; x2 = x1; f2 = f1; x1 = hi - PHI * (hi - lo); f1 = f(x1); }
      else { lo = x1; x1 = x2; f1 = f2; x2 = lo + PHI * (hi - lo); f2 = f(x2); }
    }
    const sAur = f1 <= f2 ? x1 : x2, dAur = Math.min(f1, f2);
    const [s, d] = dAur < dBun ? [sAur, dAur] : [sBun, dBun];
    if (!best || d < best.d) best = { d, p: parc.la(s).p };
  }
  return best;
}

/** Punctul contururilor `cs` cel mai apropiat de `p`. */
function punctPe(cs: readonly Contur[], p: Punct): Punct {
  let best = p, dBun = Infinity;
  for (const c of cs) {
    const s = pozitiePeCurba(c, p), parc = parcurgere(c);
    if (s === null || !parc) continue;
    const q = parc.la(s).p, d = Math.hypot(q.x - p.x, q.y - p.y);
    if (d < dBun) { dBun = d; best = q; }
  }
  return best;
}

/** Distanța cea mai mică dintre contururile `a` și `b`, cu punctele ei (pe `a`, apoi pe `b`); null fără contururi cu lungime. */
export function distantaContururi(a: readonly Contur[], b: readonly Contur[]): DistantaForme | null {
  const ab = celMaiApropiat(a, b), ba = celMaiApropiat(b, a);
  if (!ab || !ba) return null;
  if (ab.d <= ba.d) return { d: ab.d, a: ab.p, b: punctPe(b, ab.p) };
  return { d: ba.d, a: punctPe(a, ba.p), b: ba.p };
}

/** Distanța dintre două instanțe ale foii; null dacă una nu are contururi (sau e aceeași). */
export function distantaInstante(doc: Document, indexFoaie: number, a: string, b: string): DistantaForme | null {
  if (a === b) return null;
  return distantaContururi(contururiInstanta(doc, indexFoaie, a), contururiInstanta(doc, indexFoaie, b));
}

/** Freza cea mai mare a profilelor exterioare ale celor două instanțe (ce trebuie să încapă între ele), sau null. */
export function frezaIntre(doc: Document, indexFoaie: number, instante: readonly string[]): Scula | null {
  const foaie = doc.foi[indexFoaie];
  if (!foaie) return null;
  let cea: Scula | null = null;
  for (const id of instante) {
    const inst = foaie.instante.find((i) => i.id === id);
    const piesa = inst ? doc.piese.find((p) => p.id === inst.piesa) : undefined;
    for (const o of piesa?.operatii ?? []) {
      if (o.tip === 'profil' && o.latura === 'exterior' && (!cea || o.scula.diametru > cea.diametru)) cea = o.scula;
    }
  }
  return cea;
}

/**
 * Instanța de sub punct, pentru alegerea din Măsoară: întâi un contur la cel mult `tol` mm (cel mai apropiat), apoi cea mai
 * mică formă închisă care îl cuprinde (`masuraForma`); altfel null.
 */
export function instantaLa(doc: Document, indexFoaie: number, p: Punct, tol: number): string | null {
  let cea: { id: string; d: number } | null = null;
  for (const e of elementeFoaie(doc, indexFoaie)) {
    if (!esteContur(e)) continue;
    const d = distantaLaContur(p, conturElement(e));
    if (d <= tol && (!cea || d < cea.d)) cea = { id: e.instanta, d };
  }
  return cea?.id ?? masuraForma(doc, indexFoaie, p)?.instanta ?? null;
}
