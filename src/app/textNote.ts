/**
 * Textele notelor operațiilor și ale găurilor numărate (ADR 0332 §1, §2), comune pânzei (`Cote.tsx`) și raportului foilor
 * (felia 10.4↑z-5): „Exterior 3 mm”, „V-carve prin”, „4× Ø8 prin”, „Ø8 adânc 6 mm”.
 */
import { t } from '../i18n/t.ts';
import { scrieCifra, type FormatCifre } from '../model/desenCota.ts';
import { gauriFoaie, type GrupGauri } from '../model/gauriNumarate.ts';
import { noteFoaie, type NotaOperatie, type NotePiesa } from '../model/noteOperatii.ts';
import type { Document } from '../model/document.ts';
import type { NotaRaport } from '../io/raportCote.ts';

/** Nota unei piese (ADR 0332 §2): fiecare operație, „Fel adâncime” sau „Fel prin”, despărțite prin „ · ”. */
export function textNote(note: readonly NotaOperatie[], format: FormatCifre): string {
  const u = { ...format, cuUnitate: true };
  return note.map((n) => {
    const fel = t(`editare.cote.nota.${n.fel}`);
    return n.prin ? t('editare.cote.nota.prin', { fel }) : t('editare.cote.nota.adanc', { fel, adancime: scrieCifra(n.adancime, u) });
  }).join(' · ');
}

/** Textul unui grup de găuri (ADR 0332 §1): „4× Ø8 prin”, „Ø8 adânc 6”; fără tăiere, doar numărul și diametrul. */
export function textGauri(g: GrupGauri, format: FormatCifre, prefixD: string): string {
  const n = g.cercuri.length > 1 ? t('editare.cote.gauri.ori', { n: String(g.cercuri.length) }) : '';
  const d = `${prefixD}${scrieCifra(g.diametru, format)}`;
  if (!g.taiere) return t('editare.cote.gauri.fara', { n, d });
  if (g.taiere.prin) return t('editare.cote.gauri.prin', { n, d });
  return t('editare.cote.gauri.adanc', { n, d, a: scrieCifra(g.taiere.adancime, { ...format, cuUnitate: true }) });
}

/**
 * Notele unei foi, cu textele scrise (felia 10.4↑z-6, comune raportului foilor și exportului vectorilor): întâi nota fiecărei
 * piese, deasupra ei, apoi grupurile de găuri, lângă cercul ales.
 */
export function noteScrise(note: readonly NotePiesa[], gauri: readonly GrupGauri[], format: FormatCifre, prefixD: string): NotaRaport[] {
  return [
    ...note.map((p) => ({ fel: 'nota' as const, cutie: p.cutie, text: textNote(p.note, format) })),
    ...gauri.map((g) => ({ fel: 'gauri' as const, centru: g.ales.centru, raza: g.ales.raza, text: textGauri(g, format, prefixD) })),
  ];
}

/**
 * Pentru exportul vectorilor (felia 10.4↑z-6): câte note are foaia (piesele cu operații și grupurile de găuri) și notele ei
 * scrise. Stau aici, nu în fereastră, ca modelul notelor să rămână în bucata textelor (o bucată în plus ar lungi lista
 * dependențelor din pornire).
 */
export const numarNote = (doc: Document, k: number): number => noteFoaie(doc, k).length + gauriFoaie(doc, k).length;
export const noteFoii = (doc: Document, k: number, format: FormatCifre, prefixD: string): NotaRaport[] =>
  noteScrise(noteFoaie(doc, k), gauriFoaie(doc, k), format, prefixD);
