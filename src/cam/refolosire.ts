import { aplica, compune, transformaContur, type Matrice } from '../geom/matrice.ts';
import type { Contur, Punct } from '../geom/contur.ts';
import type { RezultatProfil } from './profil.ts';

/**
 * Refolosirea calculului între copiile unei piese (ADR 0183 §2, felia 10.5↑a). Două instanțe ale aceleiași piese diferă
 * printr-o mișcare rigidă; când ea nu oglindește, traseul unei copii e traseul celeilalte, transformat. Modulul dă doar
 * unelte pure: relația rigidă dintre două matrice, judecata că două contururi în lume sunt chiar unul transformat în
 * celălalt (garda: biarcele unei cubice, o plăcuță cu alt text, o adâncime schimbată), transformarea unui profil.
 *
 * Se refolosește doar un calcul care nu depinde de vecini (profilul, decalarea conturului); tot ce citește foaia (degajările,
 * intrările, urechile, încrucișările, regiunea păstrată) rulează pe fiecare copie, peste profilul transformat, ca azi.
 */

/** Cât lasă garda între conturul unei copii și conturul originalului transformat (mm). */
export const TOLERANTA_COPIE = 1e-9;
/** Cât lasă la bulge-ul unui arc (fără unitate). */
const TOLERANTA_BULGE = 1e-12;
/** Cât lasă la ortonormarea părții liniare a relației (o rotire exactă sub erorile de rotunjire). */
const TOLERANTA_ROTIRE = 1e-12;

function inversa(m: Matrice): Matrice | null {
  const det = m.a * m.d - m.b * m.c;
  if (!(Math.abs(det) > 0) || !Number.isFinite(det)) return null;
  const a = m.d / det, b = -m.b / det, c = -m.c / det, d = m.a / det;
  return { a, b, c, d, e: -(a * m.e + c * m.f), f: -(b * m.e + d * m.f) };
}

/**
 * Relația R cu m2 = R·m1, dacă e o mișcare rigidă fără oglindire (rotire și translație); altfel null. Oglindirea întoarce
 * ordinea pe buclă și sensul arcelor (ADR 0183 §1): o copie oglindită se calculează, nu se transformă.
 */
export function relatieRigida(m1: Matrice, m2: Matrice): Matrice | null {
  const i = inversa(m1);
  if (!i) return null;
  const r = compune(m2, i);
  const ortonormata = Math.abs(r.a * r.a + r.b * r.b - 1) <= TOLERANTA_ROTIRE
    && Math.abs(r.c * r.c + r.d * r.d - 1) <= TOLERANTA_ROTIRE
    && Math.abs(r.a * r.c + r.b * r.d) <= TOLERANTA_ROTIRE;
  if (!ortonormata || !(r.a * r.d - r.b * r.c > 0)) return null;
  return r;
}

const aproape = (p: Punct, q: Punct): boolean => Math.abs(p.x - q.x) <= TOLERANTA_COPIE && Math.abs(p.y - q.y) <= TOLERANTA_COPIE;

/** `c2` e `c1` transformat cu R, vârf cu vârf (aceleași segmente, același început). */
export function esteTransformat(c1: Contur, c2: Contur, r: Matrice): boolean {
  if (c1.inchis !== c2.inchis || c1.varfuri.length !== c2.varfuri.length) return false;
  for (let i = 0; i < c1.varfuri.length; i++) {
    const v1 = c1.varfuri[i], v2 = c2.varfuri[i];
    if (!v1 || !v2 || v1.s.tip !== v2.s.tip || !aproape(aplica(r, v1.p), v2.p)) return false;
    if (v1.s.tip === 'A' && v2.s.tip === 'A' && !(Math.abs(v1.s.bulge - v2.s.bulge) <= TOLERANTA_BULGE)) return false;
    if (v1.s.tip === 'C' && v2.s.tip === 'C' && !(aproape(aplica(r, v1.s.c1), v2.s.c1) && aproape(aplica(r, v1.s.c2), v2.s.c2))) return false;
  }
  return true;
}

/** Profilul transformat cu R (rigid, fără oglindire): treceri la aceleași adâncimi, porțiunile neatinse cu punctul lor. */
export function profilTransformat(p: RezultatProfil, r: Matrice): RezultatProfil {
  if (!p.ok) return p;
  // Trecerile împart aceleași contururi: transformate o dată, ca obiectele să rămână comune ca în profilul calculat.
  const facute = new Map<Contur, Contur>();
  const tr = (c: Contur): Contur => {
    const t = facute.get(c);
    if (t) return t;
    const n = transformaContur(c, r);
    facute.set(c, n);
    return n;
  };
  return {
    ok: true,
    treceri: p.treceri.map((t) => ({ adancime: t.adancime, contururi: t.contururi.map(tr) })),
    neatins: p.neatins.map((n) => ({ ...n, la: aplica(r, n.la) })),
  };
}

/**
 * Memoria profilelor pe o cheie (piesa, elementul, operația și parametrii profilului): primul calculat al fiecărei copii
 * distincte, cu matricea și conturul lui. O copie nouă ia profilul transformat dacă e una dintre ele mutată rigid; altfel
 * se calculează și intră în memorie.
 */
/** Câte profile au venit din memorie și câte s-au calculat (pentru probă: o gardă care le-ar refuza pe toate se vede). */
export type ContorRefolosire = { refolosite: number; calculate: number };

export function memorieProfile(contor?: ContorRefolosire): (cheie: string, m: Matrice, c: Contur, calcul: () => RezultatProfil) => RezultatProfil {
  const tinute = new Map<string, { readonly m: Matrice; readonly c: Contur; readonly p: RezultatProfil }[]>();
  return (cheie, m, c, calcul) => {
    const lista = tinute.get(cheie) ?? [];
    for (const t of lista) {
      if (!t.p.ok) continue;
      const r = relatieRigida(t.m, m);
      if (r && esteTransformat(t.c, c, r)) {
        if (contor) contor.refolosite++;
        return profilTransformat(t.p, r);
      }
    }
    if (contor) contor.calculate++;
    const p = calcul();
    lista.push({ m, c, p });
    tinute.set(cheie, lista);
    return p;
  };
}
