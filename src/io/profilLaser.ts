/**
 * Profilurile programelor de laser (ADR 0391, felia 17.D↑f), pure: un profil spune cum arată fișierul laserului pentru un
 * program: formatul (SVG, DXF, PDF), culoarea și numele fiecăruia dintre cele trei straturi, grosimea liniei (mm), un fișier
 * sau câte unul pe strat, gravarea ca linie sau ca suprafață umplută. Șapte profiluri gata (§2), cu LightBurn implicit, plus
 * „Personalizat” (§3), reglat de om și ținut ca text (`textPersonalizat`, `personalizatDin`). Ce citește fiecare program,
 * nesigur din documentație, e scris în ADR „de verificat pe programul owner-ului”.
 */
import type { StilLaser, StratLaser } from './vectori.ts';

export type FormatProfil = 'svg' | 'dxf' | 'pdf';
export type IdProfil = 'lightburn' | 'rdworks' | 'lasergrbl' | 'xtool' | 'glowforge' | 'imprimanta' | 'general' | 'personalizat';
export type ProfilLaser = {
  readonly id: IdProfil;
  readonly format: FormatProfil;
  readonly culori: Readonly<Record<StratLaser, string>>;
  readonly nume: Readonly<Record<StratLaser, string>>;
  /** Grosimea liniilor, în mm (DXF-ul n-o scrie). */
  readonly grosime: number;
  /** Un fișier, sau câte unul pe strat, într-o arhivă (§6). */
  readonly fisiere: 'unul' | 'pe-strat';
  /** Gravarea ca linie sau ca o singură suprafață umplută par-impar (§5; doar SVG și PDF). */
  readonly gravare: 'linie' | 'umpluta';
};

/** Linia „hairline” a driverelor de imprimare: 0,001″ (Epilog), în mm. */
export const HAIRLINE = 0.0254;
/** Culorile convenției atelierelor (ADR 0390 §3): roșu taie, albastru marchează, negru gravează. */
const CULORI: Readonly<Record<StratLaser, string>> = { GRAVARE: '#000000', MARCARE: '#0000ff', TAIERE: '#ff0000' };
const NUME: Readonly<Record<StratLaser, string>> = { GRAVARE: 'GRAVARE', MARCARE: 'MARCARE', TAIERE: 'TAIERE' };
const STRATURI: readonly StratLaser[] = ['GRAVARE', 'MARCARE', 'TAIERE'];

const profil = (id: IdProfil, format: FormatProfil, grosime: number, fisiere: ProfilLaser['fisiere'], gravare: ProfilLaser['gravare']): ProfilLaser =>
  ({ id, format, culori: CULORI, nume: NUME, grosime, fisiere, gravare });

/** Profilurile gata, în ordinea listei din fereastră (ADR 0391 §2); primul e implicit. */
export const PROFILURI_LASER: readonly ProfilLaser[] = [
  profil('lightburn', 'svg', 0.1, 'unul', 'linie'),
  profil('rdworks', 'dxf', 0.1, 'unul', 'linie'),
  profil('lasergrbl', 'svg', 0.1, 'pe-strat', 'linie'),
  profil('xtool', 'svg', 0.1, 'unul', 'linie'),
  profil('glowforge', 'svg', 0.1, 'unul', 'umpluta'),
  profil('imprimanta', 'pdf', HAIRLINE, 'unul', 'umpluta'),
  profil('general', 'svg', 0.1, 'unul', 'linie'),
];

/** Profilul gata cu id-ul dat (nu Personalizatul, care e al omului). */
export function profilLaser(id: string): ProfilLaser | undefined {
  return PROFILURI_LASER.find((p) => p.id === id);
}

/** Stilul straturilor pentru scriitori (ADR 0391 §4): umplerea doar în SVG și PDF. */
export function stilDinProfil(p: ProfilLaser): StilLaser {
  return { culori: p.culori, nume: p.nume, grosime: p.grosime, gravareUmpluta: p.gravare === 'umpluta' && p.format !== 'dxf' };
}

export type CampProfil = `culoare-${StratLaser}` | `nume-${StratLaser}` | 'grosime' | 'gravare';
export type ProblemaProfil = {
  readonly camp: CampProfil;
  readonly motiv: 'culoare' | 'culori-egale' | 'nume' | 'nume-egale' | 'nume-felie' | 'grosime' | 'umplere-dxf';
};
const RE_CULOARE = /^#[0-9a-f]{6}$/i;
const RE_NUME = /^[A-Za-z0-9_-]{1,31}$/;
/** Numele straturilor feliilor pe Z (ADR 0390 §5: `FELIA-01`…), fără majuscule, ca în DXF: un strat nu le poate lua. */
const RE_FELIE = /^felia-\d+$/i;
export const GROSIME_MIN = 0.001;
export const GROSIME_MAX = 1;

/**
 * Ce e greșit într-un profil (§3), câte o problemă pe câmp, în ordinea straturilor: o culoare care nu e `#rrggbb`, două straturi
 * cu aceeași culoare (pe al doilea), un nume gol, prea lung sau cu alte caractere decât litere, cifre, `_` și `-`, două straturi
 * cu același nume (fără majuscule; pe al doilea), un nume al feliilor pe Z (`FELIA-` și cifre, fără majuscule: în SVG ar fi două
 * grupuri cu același id, în DXF un singur strat), o grosime în afara [0,001; 1] mm, gravarea umplută în DXF.
 */
export function problemeProfil(p: ProfilLaser): ProblemaProfil[] {
  const rez: ProblemaProfil[] = [];
  const culori = new Set<string>(), nume = new Set<string>();
  for (const s of STRATURI) {
    const c = p.culori[s];
    if (!RE_CULOARE.test(c)) rez.push({ camp: `culoare-${s}`, motiv: 'culoare' });
    else if (culori.has(c.toLowerCase())) rez.push({ camp: `culoare-${s}`, motiv: 'culori-egale' });
    else culori.add(c.toLowerCase());
  }
  for (const s of STRATURI) {
    const n = p.nume[s];
    if (!RE_NUME.test(n)) rez.push({ camp: `nume-${s}`, motiv: 'nume' });
    else if (RE_FELIE.test(n)) rez.push({ camp: `nume-${s}`, motiv: 'nume-felie' });
    else if (nume.has(n.toLowerCase())) rez.push({ camp: `nume-${s}`, motiv: 'nume-egale' });
    else nume.add(n.toLowerCase());
  }
  if (!Number.isFinite(p.grosime) || p.grosime < GROSIME_MIN || p.grosime > GROSIME_MAX) rez.push({ camp: 'grosime', motiv: 'grosime' });
  if (p.format === 'dxf' && p.gravare === 'umpluta') rez.push({ camp: 'gravare', motiv: 'umplere-dxf' });
  return rez;
}

/** Personalizatul ca text, de ținut în browser (`v: 1`). */
export function textPersonalizat(p: ProfilLaser): string {
  return JSON.stringify({ v: 1, format: p.format, culori: p.culori, nume: p.nume, grosime: p.grosime, fisiere: p.fisiere, gravare: p.gravare });
}

const esteSir = (x: unknown): x is string => typeof x === 'string';
function straturi(x: unknown): Record<StratLaser, string> | null {
  if (typeof x !== 'object' || x === null) return null;
  const o = x as Record<string, unknown>;
  const g = o.GRAVARE, m = o.MARCARE, t = o.TAIERE;
  return esteSir(g) && esteSir(m) && esteSir(t) ? { GRAVARE: g, MARCARE: m, TAIERE: t } : null;
}

/**
 * Personalizatul citit înapoi din text: null pentru un text stricat, de altă versiune sau cu câmpuri de alt tip. Valorile nu se
 * judecă aici: o valoare greșită (și grosimea golită, `null`) se arată lângă câmpul ei (`problemeProfil`).
 */
export function personalizatDin(text: string): ProfilLaser | null {
  let o: unknown;
  try { o = JSON.parse(text); } catch { return null; }
  if (typeof o !== 'object' || o === null) return null;
  const x = o as Record<string, unknown>;
  if (x.v !== 1) return null;
  const culori = straturi(x.culori), nume = straturi(x.nume);
  if (x.format !== 'svg' && x.format !== 'dxf' && x.format !== 'pdf') return null;
  if (x.fisiere !== 'unul' && x.fisiere !== 'pe-strat') return null;
  if (x.gravare !== 'linie' && x.gravare !== 'umpluta') return null;
  // O grosime golită de om se ține ca `null` (JSON n-are NaN): se citește înapoi ca NaN, deci ca problemă la câmpul ei, fără
  // să se piardă restul (recenzia 47633004840).
  if (!culori || !nume || (typeof x.grosime !== 'number' && x.grosime !== null)) return null;
  const grosime = x.grosime === null ? Number.NaN : x.grosime;
  return { id: 'personalizat', format: x.format, culori, nume, grosime, fisiere: x.fisiere, gravare: x.gravare };
}
