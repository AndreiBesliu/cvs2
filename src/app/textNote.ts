/**
 * Textele notelor operațiilor și ale găurilor numărate (ADR 0332 §1, §2), comune pânzei (`Cote.tsx`) și raportului foilor
 * (felia 10.4↑z-5): „Exterior 3 mm”, „V-carve prin”, „4× Ø8 prin”, „Ø8 adânc 6 mm”.
 */
import { t } from '../i18n/t.ts';
import { scrieCifra, type FormatCifre } from '../model/desenCota.ts';
import type { GrupGauri } from '../model/gauriNumarate.ts';
import type { NotaOperatie } from '../model/noteOperatii.ts';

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
