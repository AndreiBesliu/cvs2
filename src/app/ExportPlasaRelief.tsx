/**
 * Relieful ca STL sau OBJ, în panoul reliefului (ADR 0296, felia 24.1↑b): fișierul, forma (închisă cu bază sau doar
 * suprafața), grosimea bazei, toleranța; „Exportă ca STL / OBJ” cheamă modulul adus la primul clic (`reliefPlasa.ts`), iar
 * starea spune ce s-a scris. Alegerile rămân cât stă modulul încărcat, pentru orice relief (ca la contur).
 */
import { useState, type ReactNode } from 'react';
import { t } from '../i18n/t.ts';
import type { FormaRelief } from '../model/document.ts';
import { citesteNumar } from '../ui/numar.ts';
import { useLimba } from '../ui/useLimba.ts';
import type { FisierPlasa, RezultatExportPlasa } from './reliefPlasa.ts';

type Campuri = { readonly fisier: FisierPlasa; readonly inchisa: boolean; readonly baza: string; readonly toleranta: string };
let tinute: Campuri | null = null;

type Stare = { readonly cheie: string; readonly r: RezultatExportPlasa | 'lucru' };

export function ExportPlasaRelief({ cheie, forma, nume, scara, dezactivat }: {
  readonly cheie: string;
  readonly forma: FormaRelief;
  readonly nume: string;
  /** Scara piesei (√|det| pe drumul nodului), ca lucrarea: celula din fișier e cea de pe foaie. */
  readonly scara: number;
  /** Straturile nu s-au citit încă (sau lipsesc): butonul e oprit. */
  readonly dezactivat: boolean;
}): ReactNode {
  const limba = useLimba(), virgula = limba === 'ro' ? ',' : '.';
  const [c, setC] = useState<Campuri>(() => tinute ?? { fisier: 'stl', inchisa: true, baza: '2', toleranta: `0${virgula}02` });
  const [stare, setStare] = useState<Stare | null>(null);
  const scrie = (nou: Campuri): void => { tinute = nou; setC(nou); setStare(null); };
  const r = stare?.cheie === cheie ? stare.r : null;
  const lucru = r === 'lucru';
  const exporta = (): void => {
    const toleranta = citesteNumar(c.toleranta);
    if (toleranta === null || toleranta < 0) { setStare({ cheie, r: { stare: 'toleranta' } }); return; }
    const baza = c.inchisa ? citesteNumar(c.baza) : null;
    if (c.inchisa && (baza === null || baza <= 0)) { setStare({ cheie, r: { stare: 'baza' } }); return; }
    setStare({ cheie, r: 'lucru' });
    import('./reliefPlasa.ts').then((m) => m.exportaReliefPlasa(forma, nume, scara, { fisier: c.fisier, toleranta, baza })).then(
      (rez) => { setStare({ cheie, r: rez }); },
      () => { setStare({ cheie, r: { stare: 'eroare' } }); },
    );
  };
  const nr = (x: number): string => new Intl.NumberFormat(limba === 'ro' ? 'ro-RO' : 'en-GB').format(x);
  const text = r === null ? null : r === 'lucru' ? t('prop.relief.plasa.lucru')
    : r.stare === 'ok' ? t('prop.relief.plasa.ok', { n: r.triunghiuri, numar: nr(r.triunghiuri), mb: nr(Math.round(r.octeti / 1e5) / 10) })
      : r.stare === 'prea-mare' ? t('prop.relief.plasa.prea-mare', { n: r.triunghiuri, numar: nr(r.triunghiuri) })
        : t(`prop.relief.plasa.refuz.${r.stare}`);
  return (
    <div className="prop-relief-plasa" data-testid="prop-relief-plasa">
      <p className="prop-grup">{t('prop.relief.plasa')}</p>
      <label>
        {t('prop.relief.plasa.fisier')}
        <select data-camp="relief-plasa-fisier" value={c.fisier} disabled={lucru}
          onChange={(e) => { scrie({ ...c, fisier: e.target.value === 'obj' ? 'obj' : 'stl' }); }}>
          <option value="stl">{t('prop.relief.plasa.stl')}</option>
          <option value="obj">{t('prop.relief.plasa.obj')}</option>
        </select>
      </label>
      <label>
        {t('prop.relief.plasa.forma')}
        <select data-camp="relief-plasa-forma" value={c.inchisa ? 'inchisa' : 'deschisa'} disabled={lucru}
          onChange={(e) => { scrie({ ...c, inchisa: e.target.value === 'inchisa' }); }}>
          <option value="inchisa">{t('prop.relief.plasa.inchisa')}</option>
          <option value="deschisa">{t('prop.relief.plasa.deschisa')}</option>
        </select>
      </label>
      {c.inchisa && (
        <label>
          {t('prop.relief.plasa.baza')}
          <input type="text" inputMode="decimal" autoComplete="off" data-camp="relief-plasa-baza" value={c.baza} disabled={lucru}
            onChange={(e) => { scrie({ ...c, baza: e.target.value }); }} />
        </label>
      )}
      <label>
        {t('prop.relief.plasa.toleranta')}
        <input type="text" inputMode="decimal" autoComplete="off" data-camp="relief-plasa-toleranta" value={c.toleranta} disabled={lucru}
          onChange={(e) => { scrie({ ...c, toleranta: e.target.value }); }} />
      </label>
      <button type="button" data-buton="relief-plasa" disabled={dezactivat || lucru} onClick={exporta}>
        {t('prop.relief.plasa.exporta')}
      </button>
      {text !== null && (
        <p className={lucru || (r !== null && !lucru && r.stare === 'ok') ? 'prop-nota-piesa' : 'camp-motiv'} role="status"
          data-testid="relief-plasa-stare" data-stare={r === 'lucru' ? 'lucru' : r?.stare}>
          {text}
        </p>
      )}
      {text === null && <p className="prop-nota-piesa" data-testid="relief-plasa-nota">{t('prop.relief.plasa.nota')}</p>}
    </div>
  );
}
