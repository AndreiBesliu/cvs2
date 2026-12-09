/**
 * Fereastra „Taie în felii…” (ADR 0394 §3, felia 21.C↑c-2), adusă la cerere din panou (secțiunea Modelul 3D sau Relieful):
 * după grosime (implicit grosimea foii) sau după numărul de felii, pielea de la fund, găurile de centrare (oprite implicit);
 * câte felii ies și grosimea fiecăreia, înainte de clic. „Taie în felii” aplică comanda feliilor (`comenziFelii`) într-un pas,
 * prin acțiunea `document.taie-felii`, pe documentul de la clic.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { t } from '../i18n/t.ts';
import { comenziFelii, PIELE_IMPLICITA, planFeliere, type CerereFeliere, type MotivFeliere } from '../cam/feliiPiese.ts';
import type { Document, FormaModel, FormaRelief } from '../model/document.ts';
import type { RezultatActiune } from '../ui/actiuni.ts';
import type { FeliereCalculata } from '../ui/actiuniDocument.ts';
import { useEscapeFereastra } from '../ui/escapeFereastra.ts';
import { citesteNumar, textNumar } from '../ui/numar.ts';
import { grilaDeFeliat, type GrilaAdusa } from './feliiGrila.ts';

/** Diametrul implicit al diblului (mm). */
const DIBLU_IMPLICIT = 6;

export function DialogFelii({ doc, idFoaie, instanta, nod, forma, nume, grosimeFoaie, virgula, doarCitire, onAplica, onGata, onInchide }: {
  readonly doc: Document;
  readonly idFoaie: string;
  readonly instanta: string;
  readonly nod: string;
  readonly forma: FormaModel | FormaRelief;
  /** Numele piesei, în titlu. */
  readonly nume: string;
  /** Grosimea foii de acum: grosimea implicită a feliei. */
  readonly grosimeFoaie: number;
  readonly virgula: boolean;
  readonly doarCitire: boolean;
  readonly onAplica: (f: FeliereCalculata) => RezultatActiune;
  /** Feliile s-au făcut (foaia primei felii e acum activă, cu felia aleasă). */
  readonly onGata: () => void;
  readonly onInchide: () => void;
}): ReactNode {
  const [grila, setGrila] = useState<GrilaAdusa | null>(null);
  const [fel, setFel] = useState<'grosime' | 'numar'>('grosime');
  const [grosime, setGrosime] = useState(() => textNumar(grosimeFoaie, virgula));
  const [numar, setNumar] = useState('2');
  const [piele, setPiele] = useState(() => textNumar(PIELE_IMPLICITA, virgula));
  const [gauri, setGauri] = useState(false);
  const [diametru, setDiametru] = useState(() => textNumar(DIBLU_IMPLICIT, virgula));
  const [motiv, setMotiv] = useState<string | null>(null);
  const cutie = useRef<HTMLDivElement>(null);
  useEffect(() => { cutie.current?.focus(); }, []);
  useEscapeFereastra(onInchide);

  // Câmpul elementului, o dată la deschidere (pentru model, din memoria câmpurilor; pentru relief, din dale).
  useEffect(() => {
    const ab = new AbortController();
    grilaDeFeliat(forma, ab.signal).then((g) => { if (!ab.signal.aborted) setGrila(g); },
      (e: unknown) => { if (!ab.signal.aborted) setGrila({ motiv: e instanceof Error ? e.message : String(e) }); });
    return () => { ab.abort(); };
  }, [forma]);

  // Cererea din câmpuri; un câmp de necitit dă motivul lui, nu planul.
  const cerere = useMemo((): CerereFeliere | MotivFeliere => {
    const p = citesteNumar(piele);
    if (p === null) return 'piele';
    const g = gauri ? citesteNumar(diametru) : null;
    if (gauri && g === null) return 'gauri-diametru';
    const baza = { piele: p, ...(gauri && g !== null ? { gauri: { diametru: g } } : {}) };
    if (fel === 'grosime') {
      const x = citesteNumar(grosime);
      return x === null ? 'grosime' : { cerere: { fel, grosime: x }, ...baza };
    }
    const n = citesteNumar(numar);
    return n === null ? 'numar' : { cerere: { fel, numar: n }, ...baza };
  }, [fel, grosime, numar, piele, gauri, diametru]);

  const gata = grila !== null && grila !== 'lipsa' && !('motiv' in grila) ? grila : null;
  const plan = gata && typeof cerere !== 'string' ? planFeliere(doc, idFoaie, instanta, nod, gata, cerere) : null;
  const motivPlan = typeof cerere === 'string' ? cerere : plan && !plan.ok ? plan.motiv : null;
  const mm = (x: number): string => textNumar(Math.round(x * 100) / 100, virgula);

  const taie = (): void => {
    if (!gata || typeof cerere === 'string') return;
    const r = comenziFelii(doc, idFoaie, instanta, nod, gata, cerere);
    if (!r.ok) { setMotiv(t(`prop.felii.motiv.${r.motiv}`)); return; }
    const a = onAplica({ doc, comanda: r.comanda, foaie: r.foi[0]!, instanta: r.instante[0]! });
    if (!a.ok) { setMotiv(t(a.motiv)); return; }
    onGata();
  };

  return (
    <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="felii-titlu" data-testid="dialog-felii">
      <div className="dialog-cutie dialog-felii" ref={cutie} tabIndex={-1}>
        <h2 id="felii-titlu">{t('prop.felii.titlu', { piesa: nume })}</h2>
        <p className="felii-nota">{t('prop.felii.intro')}</p>
        <fieldset className="alegeri">
          <legend>{t('prop.felii.fel')}</legend>
          <label className="alegere"><input type="radio" name="felii-fel" data-camp="felii-fel-grosime" checked={fel === 'grosime'}
            onChange={() => { setFel('grosime'); setMotiv(null); }} />{t('prop.felii.fel.grosime')}</label>
          <label className="alegere"><input type="radio" name="felii-fel" data-camp="felii-fel-numar" checked={fel === 'numar'}
            onChange={() => { setFel('numar'); setMotiv(null); }} />{t('prop.felii.fel.numar')}</label>
        </fieldset>
        <div className="campuri">
          {fel === 'grosime' ? (
            <label>{t('prop.felii.grosime')}
              <input type="text" inputMode="decimal" data-camp="felii-grosime" value={grosime} onChange={(e) => { setGrosime(e.target.value); setMotiv(null); }} />
            </label>
          ) : (
            <label>{t('prop.felii.numar')}
              <input type="text" inputMode="numeric" data-camp="felii-numar" value={numar} onChange={(e) => { setNumar(e.target.value); setMotiv(null); }} />
            </label>
          )}
          <label>{t('prop.felii.piele')}
            <input type="text" inputMode="decimal" data-camp="felii-piele" value={piele} onChange={(e) => { setPiele(e.target.value); setMotiv(null); }} />
          </label>
        </div>
        <p className="felii-nota">{t('prop.felii.piele.nota')}</p>
        <fieldset className="alegeri">
          <legend>{t('prop.felii.gauri.titlu')}</legend>
          <label className="alegere"><input type="checkbox" data-camp="felii-gauri" checked={gauri}
            onChange={(e) => { setGauri(e.target.checked); setMotiv(null); }} />{t('prop.felii.gauri')}</label>
          {gauri && (
            <label>{t('prop.felii.diametru')}
              <input type="text" inputMode="decimal" data-camp="felii-diametru" value={diametru} onChange={(e) => { setDiametru(e.target.value); setMotiv(null); }} />
            </label>
          )}
        </fieldset>
        <div className="felii-plan" role="status" data-testid="felii-plan">
          {grila === null ? <p>{t('prop.felii.citeste')}</p>
            : grila === 'lipsa' ? <p className="camp-motiv">{t('prop.felii.lipsa')}</p>
              : 'motiv' in grila ? <p className="camp-motiv">{t('prop.felii.eroare', { motiv: grila.motiv })}</p>
                : motivPlan !== null ? <p className="camp-motiv" data-motiv={motivPlan}>{t(`prop.felii.motiv.${motivPlan}`)}</p>
                  : plan?.ok ? (
                    <p data-felii={plan.felii.length}>
                      {t('prop.felii.plan', { n: plan.felii.length, grosimi: plan.felii.map((f) => mm(f.grosime)).join(' / ') })}
                    </p>
                  ) : null}
        </div>
        {motiv !== null && <p className="camp-motiv" role="alert" data-testid="felii-motiv">{motiv}</p>}
        <div className="butoane">
          <button type="button" data-buton="felii-taie" disabled={doarCitire || !plan?.ok} onClick={taie}>{t('prop.felii.taie')}</button>
          <button type="button" data-buton="felii-renunta" onClick={onInchide}>{t('prop.felii.renunta')}</button>
        </div>
      </div>
    </div>
  );
}
