/**
 * Rețeta unui strat din formă (ADR 0325 §1, răspunsul 1a, felia 19.1↑c): ce a făcut stratul, scris în document lângă dale, ca
 * să se redeschidă (alt profil, altă înălțime) și să se refacă unde dalele lipsesc (alt calculator). Contururile sunt cele
 * duse deja în grila reliefului, la scara foii (`contururiPeGrila`), iar celula e cea la care s-au măsurat distanțele: aceleași
 * numere intră în workerul reliefului (`din-forma`), deci aceleași valori și aceeași hartă (amprenta stratului). Pur.
 */
import type { Contur, Segment } from '../geom/conturBaza.ts';
import type { ProfilStrat, RetetaStrat, SegmentDoc } from '../model/document.ts';
import type { ParametriForma, Profil } from './forme.ts';

/** Segmentul, doar cu câmpurile lui (fără ce ar purta în plus un obiect al geometriei sau al documentului). */
function segment(s: Segment | SegmentDoc): Segment {
  if (s.tip === 'A') return { tip: 'A', bulge: s.bulge };
  if (s.tip === 'C') return { tip: 'C', c1: { x: s.c1.x, y: s.c1.y }, c2: { x: s.c2.x, y: s.c2.y } };
  return { tip: 'L' };
}

/** Profilul, doar cu câmpurile felului lui. */
function profil(p: Profil | ProfilStrat): Profil {
  switch (p.fel) {
    case 'plan': return { fel: 'plan', inaltime: p.inaltime };
    case 'unghi': return { fel: 'unghi', unghi: p.unghi };
    case 'rotunjit': return { fel: 'rotunjit', raza: p.raza, inaltime: p.inaltime };
    case 'cupola': return { fel: 'cupola', inaltime: p.inaltime };
  }
}

/** Rețeta din contururile închise duse în grilă (la celula `celula`, pe foaie) și parametrii profilului; cele deschise rămân afară. */
export function retetaForma(contururi: readonly Contur[], celula: number, p: ParametriForma): RetetaStrat {
  return {
    tip: 'forma', celula,
    contururi: contururi.filter((c) => c.inchis).map((c) => ({ varfuri: c.varfuri.map((x) => ({ p: { x: x.p.x, y: x.p.y }, s: segment(x.s) })) })),
    profil: profil(p.profil), start: p.start, scara: p.scara, ...(p.limita !== undefined ? { limita: p.limita } : {}),
  };
}

/** Parametrii profilului din rețetă. */
export function parametriReteta(r: RetetaStrat): ParametriForma {
  return { profil: profil(r.profil), start: r.start, scara: r.scara, ...(r.limita !== undefined ? { limita: r.limita } : {}) };
}

/** Ce primește workerul ca să refacă stratul: contururile închise, celula pe foaie și parametrii (cu `parametri`, alții). */
export function formaDinReteta(r: RetetaStrat, parametri: ParametriForma = parametriReteta(r)): {
  readonly contururi: readonly Contur[]; readonly celulaFoaie: number; readonly parametri: ParametriForma;
} {
  return {
    contururi: r.contururi.map((c) => ({ inchis: true, varfuri: c.varfuri.map((x) => ({ p: { x: x.p.x, y: x.p.y }, s: segment(x.s) })) })),
    celulaFoaie: r.celula, parametri,
  };
}

/** Aceeași rețetă, cu alți parametri ai profilului (contururile și celula rămân). */
export function cuParametri(r: RetetaStrat, p: ParametriForma): RetetaStrat {
  const { limita: _l, ...rest } = r;
  return { ...rest, profil: profil(p.profil), start: p.start, scara: p.scara, ...(p.limita !== undefined ? { limita: p.limita } : {}) };
}
