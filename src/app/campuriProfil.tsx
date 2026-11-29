/**
 * Câmpurile profilului unui strat din formă (ADR 0325 §1), comune secțiunii „Strat din formă” (felia 19.1↑b) și editării
 * rețetei unui strat (felia 19.1↑c): profilul, înălțimea sau unghiul, raza racordării, înălțimea de start, limita și scara,
 * scrise ca text (cu virgula sau punctul zecimal) și citite la aplicare, cu greșeala spusă înaintea calculului.
 */
import type { ReactNode } from 'react';
import { t, type CheieSimpla } from '../i18n/t.ts';
import type { ParametriForma, Profil } from '../jobs/calculRelief.ts';
import { citesteNumar, textNumar } from '../ui/numar.ts';

export const PROFILURI = ['plan', 'unghi', 'rotunjit', 'cupola'] as const;
export type FelProfil = (typeof PROFILURI)[number];

/** Câmpurile scrise de om. */
export type CampuriProfil = {
  readonly profil: FelProfil; readonly inaltime: string; readonly unghi: string; readonly raza: string;
  readonly start: string; readonly limita: string; readonly scara: string;
};

/** Câmpurile pentru parametrii dați (o rețetă redeschisă): ce nu ține profilul rămâne cu valoarea implicită. */
export function campuriDin(p: ParametriForma, virgula: boolean, implicite: CampuriProfil): CampuriProfil {
  const n = (x: number): string => textNumar(x, virgula);
  const f = p.profil;
  return {
    ...implicite, profil: f.fel, start: n(p.start), scara: n(p.scara), limita: p.limita === undefined ? '' : n(p.limita),
    ...(f.fel === 'unghi' ? { unghi: n(f.unghi) } : { inaltime: n(f.inaltime) }),
    ...(f.fel === 'rotunjit' ? { raza: n(f.raza) } : {}),
  };
}

/**
 * Parametrii din câmpuri, sau câmpul greșit (cheia textului care o spune, cu eticheta câmpului). Cu `razaDinGrosime` (relieful
 * din text, ADR 0325 §3), câmpul razei nu se citește: raza o dă workerul (D), iar aici stă un 1 care nu se folosește.
 */
export function parametriDin(c: CampuriProfil, razaDinGrosime = false): ParametriForma | { readonly camp: string; readonly motiv: CheieSimpla } {
  const numar = (s: string, eticheta: string, semn: boolean): number | { readonly camp: string; readonly motiv: CheieSimpla } => {
    const x = citesteNumar(s, semn);
    return x === null ? { camp: eticheta, motiv: 'prop.relief.forma.camp' } : x;
  };
  const pozitiv = (s: string, eticheta: string): number | { readonly camp: string; readonly motiv: CheieSimpla } => {
    const x = numar(s, eticheta, false);
    return typeof x === 'number' && !(x > 0) ? { camp: eticheta, motiv: 'prop.relief.forma.pozitiv' } : x;
  };
  const start = numar(c.start, t('prop.relief.forma.start'), true);
  if (typeof start !== 'number') return start;
  const scara = pozitiv(c.scara, t('prop.relief.forma.scara'));
  if (typeof scara !== 'number') return scara;
  let limita: number | undefined;
  if (c.limita.trim() !== '') {
    const l = numar(c.limita, t('prop.relief.forma.limita'), true);
    if (typeof l !== 'number') return l;
    limita = l;
  }
  let profil: Profil;
  if (c.profil === 'unghi') {
    const a = numar(c.unghi, t('prop.relief.forma.unghi'), false);
    if (typeof a !== 'number') return a;
    if (!(a > 0 && a < 90)) return { camp: t('prop.relief.forma.unghi'), motiv: 'prop.relief.forma.unghi.motiv' };
    profil = { fel: 'unghi', unghi: a };
  } else {
    const h = numar(c.inaltime, t('prop.relief.forma.inaltime'), false);
    if (typeof h !== 'number') return h;
    if (c.profil === 'rotunjit') {
      const r = razaDinGrosime ? 1 : pozitiv(c.raza, t('prop.relief.forma.raza'));
      if (typeof r !== 'number') return r;
      profil = { fel: 'rotunjit', raza: r, inaltime: h };
    } else profil = { fel: c.profil, inaltime: h };
  }
  return { profil, start, scara, ...(limita !== undefined ? { limita } : {}) };
}

type Props = {
  readonly c: CampuriProfil;
  readonly schimba: (x: Partial<CampuriProfil>) => void;
  /** Prefixul `data-camp` al câmpurilor (`relief-forma`, `strat-reteta`). */
  readonly prefix: string;
  readonly dezactivat: boolean;
  readonly titlu?: string | undefined;
  /** Relieful din text (ADR 0325 §3): bifa „raza din grosime” la rotunjit; bifată, câmpul razei nu se scrie. */
  readonly grosime?: { readonly bifat: boolean; readonly schimba: (b: boolean) => void } | undefined;
};

/** Profilul și câmpurile lui: înălțimea sau unghiul, raza (doar la rotunjit), startul, limita, scara. */
export function CampuriProfilForm({ c, schimba, prefix, dezactivat, titlu, grosime }: Props): ReactNode {
  const camp = (nume: 'inaltime' | 'unghi' | 'raza' | 'start' | 'limita' | 'scara', oprit = false): ReactNode => (
    <label key={nume}>
      {t(`prop.relief.forma.${nume}`)}
      <input type="text" inputMode="decimal" autoComplete="off" data-camp={`${prefix}-${nume}`} value={c[nume]} disabled={dezactivat || oprit}
        {...(titlu ? { title: titlu } : {})} onChange={(e) => { schimba({ [nume]: e.target.value }); }} />
    </label>
  );
  return (
    <>
      <label>
        {t('prop.relief.forma.profil')}
        <select data-camp={`${prefix}-profil`} value={c.profil} disabled={dezactivat} {...(titlu ? { title: titlu } : {})}
          onChange={(e) => { const v = e.target.value; if ((PROFILURI as readonly string[]).includes(v)) schimba({ profil: v as FelProfil }); }}>
          {PROFILURI.map((p) => <option key={p} value={p}>{t(`prop.relief.forma.profil.${p}`)}</option>)}
        </select>
      </label>
      {c.profil === 'unghi' ? camp('unghi') : camp('inaltime')}
      {c.profil === 'rotunjit' && grosime && (
        <label className="prop-bifa">
          <input type="checkbox" data-camp={`${prefix}-raza-grosime`} checked={grosime.bifat} disabled={dezactivat}
            {...(titlu ? { title: titlu } : {})} onChange={(e) => { grosime.schimba(e.target.checked); }} />
          {t('prop.relief.text.raza-grosime')}
        </label>
      )}
      {c.profil === 'rotunjit' && camp('raza', grosime?.bifat === true)}
      {camp('start')}
      {camp('limita')}
      {camp('scara')}
    </>
  );
}
