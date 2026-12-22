import { useEffect, useRef, useState, type ReactElement } from 'react';
import '../i18n/editare.ts';
import { mesajeGata } from '../i18n/laCerere.ts';
import { t } from '../i18n/t.ts';
import type { CerereConversie, RezultatConversie } from '../model/conversie.ts';
import type { Document } from '../model/document.ts';
import { TOLERANTA_MAXIMA, TOLERANTA_MINIMA } from '../model/verificareLimite.ts';
import type { RezultatActiune } from '../ui/actiuni.ts';
import type { ConversieCalculata } from '../ui/actiuniDocument.ts';
import { citesteNumar, textNumar } from '../ui/numar.ts';
import { useLimba } from '../ui/useLimba.ts';
import { RandSurori } from './IntrebareSurori.tsx';
import './taiere.css';

/** Mesajele modulului, ca date (ADR 0086): cine îl încarcă le așteaptă (`cuMesaje`); un refuz îl vede tot el. */
export const mesaje = mesajeGata();
mesaje.catch(() => undefined);

/**
 * Panoul Convertește (ADR 0180 §8, §9, §10, §11; feliile 10.3↑d și 10.3↑e), adus la cerere din extensia barei: **Arce în locul
 * curbelor** (cu „și liniile scurte care stau pe un cerc”), **Netezește** (cu „Păstrează liniile mai lungi de”), **În cerc** și
 * **În dreptunghi** („doar dacă e”, la toleranța rândului, sau cu mărimea dată) și **Anvelopă** (ADR 0184, felia 10.6↑a: între
 * ultimele două forme alese, pe lungimea lor sau pe X), fiecare cu butonul lui. Calculul e al workerului CAM, pe documentul din clipa clicului; conversia se aplică
 * prin acțiunea `document.converteste`, într-un pas de anulare, doar dacă desenul nu s-a schimbat între timp. Panoul spune ce
 * s-a făcut (formele, curbele, arcele, abaterea cea mai mare) și de ce au rămas celelalte, în zona mesajelor de jos (felia
 * 28.1↑p): reușita cu „Anulează”, „nimic de convertit” și refuzurile ca refuz; panoul păstrează doar calculul și așteptarea.
 */

/** Ce spune panoul cât lucrează; rezultatul (reușita sau refuzul) merge în zona mesajelor (felia 28.1↑p, ADR 0250). */
type Stare = { readonly fel: 'calcul' } | { readonly fel: 'astept' };

/** O toleranță scrisă de om, în 0,001 … 1 mm, sau null. */
function toleranta(s: string): number | null {
  const x = citesteNumar(s);
  return x !== null && x >= TOLERANTA_MINIMA && x <= TOLERANTA_MAXIMA ? x : null;
}
/** O mărime scrisă de om, pozitivă, sau null. */
function marime(s: string): number | null {
  const x = citesteNumar(s);
  return x !== null && x > 0 ? x : null;
}
/** Un număr rotunjit la 0,001 mm, cu virgulă în română. */
const numar = (x: number, virgula: boolean): string => textNumar(Math.round(x * 1000) / 1000, virgula);

/** Ce s-a întâmplat, în propoziții: întâi ce s-a făcut (sau „nimic”), apoi de ce au rămas celelalte. */
function textRezultat(c: CerereConversie, r: Extract<RezultatConversie, { ok: true }>, virgula: boolean): string {
  const n = String(r.convertite), a = numar(r.abatere, virgula);
  const dat = (c.fel === 'cerc' && c.diametru !== null) || (c.fel === 'dreptunghi' && c.marime !== null);
  const parti = [r.convertite === 0
    ? t(c.fel === 'arce' ? (c.linii ? 'editare.conversie.nimic.arce-linii' : 'editare.conversie.nimic.arce') : c.fel === 'netezire' ? 'editare.conversie.nimic.netezire' : c.fel === 'anvelopa' ? 'editare.conversie.nimic.anvelopa' : 'editare.conversie.nimic')
    : c.fel === 'anvelopa'
      ? t('editare.conversie.gata.anvelopa', { n, curbe: String(r.curbe), linii: String(r.linii), a })
      : c.fel === 'arce'
      ? t('editare.conversie.gata.arce', { n, curbe: String(r.curbe), arce: String(r.arce), linii: String(r.linii), a })
      : c.fel === 'netezire'
        ? t('editare.conversie.gata.netezire', { n, linii: String(r.linii), curbe: String(r.curbe), a })
        : t(dat ? 'editare.conversie.gata.marime' : 'editare.conversie.gata', { n, a })];
  if (r.nepotrivite > 0 && (c.fel === 'cerc' || c.fel === 'dreptunghi')) {
    parti.push(t(c.fel === 'cerc' ? 'editare.conversie.nepotrivite.cerc' : 'editare.conversie.nepotrivite.dreptunghi', { n: String(r.nepotrivite) }));
    if (r.abatereMinima !== null) parti.push(t('editare.conversie.abatere-minima', { a: numar(r.abatereMinima, virgula) }));
  }
  if (r.operatie > 0) parti.push(t('editare.conversie.operatie', { n: String(r.operatie) }));
  const sarite = c.fel === 'arce' ? 'editare.conversie.sarite.arce' : c.fel === 'netezire' ? 'editare.conversie.sarite.netezire' : c.fel === 'anvelopa' ? 'editare.conversie.sarite.anvelopa' : 'editare.conversie.sarite';
  if (r.sarite > 0) parti.push(t(sarite, { n: String(r.sarite) }));
  return parti.join(' ');
}

export function PanouConversie({ doc, indexFoaie, selectie, onConverteste, spuneRefuz, onInchide }: {
  readonly doc: Document;
  /** Foaia activă a ferestrei (ADR 0210 §1): selecția e a ei. */
  readonly indexFoaie: number;
  /** Selecția aplicației: id-urile instanțelor. */
  readonly selectie: readonly string[];
  /** Aplică o conversie calculată (acțiunea `document.converteste`), cu verdictul ei. */
  readonly onConverteste: (c: ConversieCalculata, text: string) => RezultatActiune;
  /** Un refuz, în zona mesajelor (felia 28.1↑p). */
  readonly spuneRefuz: (text: string) => void;
  readonly onInchide: () => void;
}): ReactElement {
  const virgula = useLimba() === 'ro';
  const [tolArce, setTolArce] = useState(() => textNumar(0.01, virgula));
  const [linii, setLinii] = useState(true);
  const [tolNetezire, setTolNetezire] = useState(() => textNumar(0.01, virgula));
  const [pastreaza, setPastreaza] = useState(() => textNumar(5, virgula));
  const [ghidare, setGhidare] = useState<'lungime' | 'x' | 'normala'>('lungime');
  const [tolAnvelopa, setTolAnvelopa] = useState(() => textNumar(0.01, virgula));
  const [modCerc, setModCerc] = useState<'daca' | 'diametru'>('daca');
  const [tolCerc, setTolCerc] = useState(() => textNumar(0.1, virgula));
  const [diametru, setDiametru] = useState(() => textNumar(8, virgula));
  const [modDreptunghi, setModDreptunghi] = useState<'daca' | 'marime'>('daca');
  const [tolDreptunghi, setTolDreptunghi] = useState(() => textNumar(0.1, virgula));
  const [latime, setLatime] = useState(() => textNumar(40, virgula));
  const [inaltime, setInaltime] = useState(() => textNumar(20, virgula));
  const [stare, setStare] = useState<Stare | null>(null);
  const semnal = useRef<AbortController | null>(null);
  useEffect(() => () => { semnal.current?.abort(); }, []);
  // Starea stă sub blocuri, iar panoul (cel mult 70 % din fereastră) se derulează: adusă în vedere la fiecare schimbare.
  const randStare = useRef<HTMLParagraphElement | null>(null);
  useEffect(() => { if (stare) randStare.current?.scrollIntoView({ block: 'nearest' }); }, [stare]);
  const refuz = (text: string): void => { setStare(null); spuneRefuz(text); };

  const alese = [...selectie];
  const ta = toleranta(tolArce), tc = toleranta(tolCerc), td = toleranta(tolDreptunghi);
  const d = marime(diametru), l = marime(latime), h = marime(inaltime);
  // Fiecare bloc își are cererea (sau motivul pentru care butonul lui stă oprit).
  const cerereArce: CerereConversie | null = ta === null ? null : { fel: 'arce', alese, toleranta: ta, linii };
  const tn = toleranta(tolNetezire), lp = marime(pastreaza);
  const cerereNetezire: CerereConversie | null = tn === null || lp === null ? null : { fel: 'netezire', alese, toleranta: tn, pastreaza: lp };
  const motivNetezire = tn === null ? t('editare.conversie.motiv.toleranta') : lp === null ? t('editare.conversie.motiv.valoare') : null;
  // Anvelopa (ADR 0184): ultimele două forme alese sunt ghidurile, deci cere cel puțin trei.
  const tv = toleranta(tolAnvelopa);
  const cerereAnvelopa: CerereConversie | null = tv === null || selectie.length < 3 ? null : { fel: 'anvelopa', alese, toleranta: tv, ghidare };
  const motivAnvelopa = selectie.length < 3 ? t('editare.conversie.anvelopa.motiv') : tv === null ? t('editare.conversie.motiv.toleranta') : null;
  const cerereCerc: CerereConversie | null = modCerc === 'daca'
    ? (tc === null ? null : { fel: 'cerc', alese, toleranta: tc, diametru: null })
    : (d === null ? null : { fel: 'cerc', alese, toleranta: TOLERANTA_MAXIMA, diametru: d });
  const cerereDreptunghi: CerereConversie | null = modDreptunghi === 'daca'
    ? (td === null ? null : { fel: 'dreptunghi', alese, toleranta: td, marime: null })
    : (l === null || h === null ? null : { fel: 'dreptunghi', alese, toleranta: TOLERANTA_MAXIMA, marime: { latime: l, inaltime: h } });
  const motivCerc = cerereCerc ? null : t(modCerc === 'daca' ? 'editare.conversie.motiv.toleranta' : 'editare.conversie.motiv.valoare');
  const motivDreptunghi = cerereDreptunghi ? null : t(modDreptunghi === 'daca' ? 'editare.conversie.motiv.toleranta' : 'editare.conversie.motiv.valoare');
  const opreste = selectie.length === 0 || stare?.fel === 'calcul';

  /** Conversia, calculată de worker pe documentul de acum; aplicată prin acțiunea documentului. Un eșec (nu o anulare) merge în jurnal. */
  const ruleaza = (c: CerereConversie | null): void => {
    if (!c || opreste) return;
    const laCerere = doc;
    const s = new AbortController();
    semnal.current?.abort();
    semnal.current = s;
    setStare({ fel: 'calcul' });
    const cade = (e: unknown): void => {
      if (s.signal.aborted) return;
      reportError(new Error(`conversia vectorilor: ${e instanceof Error ? e.message : String(e)}`));
      refuz(t('editare.conversie.eroare'));
    };
    import('../ui/actiuniExportCalcul.ts').then((calc) => {
      if (s.signal.aborted) return;
      calc.convertesteVectorii(laCerere, c, s.signal, indexFoaie, () => { if (!s.signal.aborted) setStare({ fel: 'astept' }); }).then((r) => {
        if (s.signal.aborted) return;
        if (!r.ok) {
          refuz(t(`editare.conversie.motiv.${r.motiv}`));
          return;
        }
        const text = textRezultat(c, r, virgula);
        if (r.piese.length === 0) {
          refuz(text);
          return;
        }
        const anvelopa = c.fel === 'anvelopa' ? { alese: c.alese, ghidare: c.ghidare, toleranta: c.toleranta, foaie: laCerere.foi[indexFoaie]?.id ?? '' } : null;
        const v = onConverteste({ doc: laCerere, piese: r.piese, ...(r.surori ? { surori: r.surori } : {}), ...(anvelopa ? { anvelopa } : {}) }, text);
        if (v.ok) setStare(null);
        else refuz(t(v.motiv));
      }, (e: unknown) => { if (!(e instanceof calc.CalculAnulat)) cade(e); });
    }, cade);
  };

  const camp = (valoare: string, set: (v: string) => void, cheie: 'toleranta-arce' | 'toleranta-netezire' | 'pastreaza' | 'toleranta-anvelopa'
    | 'toleranta-cerc' | 'diametru' | 'toleranta-dreptunghi' | 'latime' | 'inaltime', eticheta: string, laFocus?: () => void): ReactElement => (
    <input className="camp-taiere" value={valoare} inputMode="decimal" data-conversie={cheie} aria-label={eticheta}
      onFocus={laFocus} onChange={(e) => { set(e.target.value); }} />
  );

  return (
    <>
      {selectie.length === 0
        ? <p className="motiv-retea" role="status" data-testid="conversie-motiv">{t('editare.conversie.motiv.nimic-ales')}</p>
        : <p className="stare-taiere">{t('editare.conversie.alese', { n: String(selectie.length) })}</p>}
      <RandSurori date={(x) => ({ 'data-conversie': x })} />
      <fieldset className="campuri-taiere">
        <legend>{t('editare.conversie.arce')}</legend>
        <p className="stare-taiere">{t('editare.conversie.arce.text')}</p>
        <label className="rand-taiere" title={t('editare.conversie.toleranta.titlu')}>
          <span aria-hidden="true" />
          <span>{t('editare.conversie.toleranta')}</span>
          {camp(tolArce, setTolArce, 'toleranta-arce', t('editare.conversie.toleranta'))}
          <span>mm</span>
        </label>
        <label className="bifa-taiere" title={t('editare.conversie.arce.linii.titlu')}>
          <input type="checkbox" checked={linii} data-conversie="linii" onChange={(e) => { setLinii(e.target.checked); }} />
          <span>{t('editare.conversie.arce.linii')}</span>
        </label>
        {cerereArce ? null : <p className="motiv-retea">{t('editare.conversie.motiv.toleranta')}</p>}
        <div className="butoane-retea">
          <button type="button" data-conversie="arce" disabled={!cerereArce || opreste} onClick={() => { ruleaza(cerereArce); }}>{t('editare.conversie.arce.buton')}</button>
        </div>
      </fieldset>
      <fieldset className="campuri-taiere">
        <legend>{t('editare.conversie.netezire')}</legend>
        <p className="stare-taiere">{t('editare.conversie.netezire.text')}</p>
        <label className="rand-taiere" title={t('editare.conversie.toleranta.titlu')}>
          <span aria-hidden="true" />
          <span>{t('editare.conversie.toleranta')}</span>
          {camp(tolNetezire, setTolNetezire, 'toleranta-netezire', t('editare.conversie.toleranta'))}
          <span>mm</span>
        </label>
        <label className="rand-taiere" title={t('editare.conversie.netezire.pastreaza.titlu')}>
          <span aria-hidden="true" />
          <span>{t('editare.conversie.netezire.pastreaza')}</span>
          {camp(pastreaza, setPastreaza, 'pastreaza', t('editare.conversie.netezire.pastreaza'))}
          <span>mm</span>
        </label>
        {motivNetezire ? <p className="motiv-retea">{motivNetezire}</p> : null}
        <div className="butoane-retea">
          <button type="button" data-conversie="netezire" disabled={!cerereNetezire || opreste} onClick={() => { ruleaza(cerereNetezire); }}>{t('editare.conversie.netezire.buton')}</button>
        </div>
      </fieldset>
      <fieldset className="campuri-taiere">
        <legend>{t('editare.conversie.anvelopa')}</legend>
        <p className="stare-taiere">{t('editare.conversie.anvelopa.text')}</p>
        <label className="bifa-taiere" title={t('editare.conversie.anvelopa.lungime.titlu')}>
          <input type="radio" name="conversie-anvelopa" checked={ghidare === 'lungime'} data-conversie="anvelopa-lungime" onChange={() => { setGhidare('lungime'); }} />
          <span>{t('editare.conversie.anvelopa.lungime')}</span>
        </label>
        <label className="bifa-taiere" title={t('editare.conversie.anvelopa.x.titlu')}>
          <input type="radio" name="conversie-anvelopa" checked={ghidare === 'x'} data-conversie="anvelopa-x" onChange={() => { setGhidare('x'); }} />
          <span>{t('editare.conversie.anvelopa.x')}</span>
        </label>
        <label className="bifa-taiere" title={t('editare.conversie.anvelopa.normala.titlu')}>
          <input type="radio" name="conversie-anvelopa" checked={ghidare === 'normala'} data-conversie="anvelopa-normala" onChange={() => { setGhidare('normala'); }} />
          <span>{t('editare.conversie.anvelopa.normala')}</span>
        </label>
        <label className="rand-taiere" title={t('editare.conversie.toleranta.titlu')}>
          <span aria-hidden="true" />
          <span>{t('editare.conversie.toleranta')}</span>
          {camp(tolAnvelopa, setTolAnvelopa, 'toleranta-anvelopa', t('editare.conversie.toleranta'))}
          <span>mm</span>
        </label>
        {motivAnvelopa ? <p className="motiv-retea">{motivAnvelopa}</p> : null}
        <div className="butoane-retea">
          <button type="button" data-conversie="anvelopa" disabled={!cerereAnvelopa || opreste} onClick={() => { ruleaza(cerereAnvelopa); }}>{t('editare.conversie.anvelopa.buton')}</button>
        </div>
      </fieldset>
      <fieldset className="campuri-taiere">
        <legend>{t('editare.conversie.cerc')}</legend>
        <label className="rand-taiere" title={t('editare.conversie.cerc.daca.titlu')}>
          <input type="radio" name="conversie-cerc" checked={modCerc === 'daca'} data-conversie="cerc-daca" onChange={() => { setModCerc('daca'); }} />
          <span>{t('editare.conversie.cerc.daca')}</span>
          {camp(tolCerc, setTolCerc, 'toleranta-cerc', t('editare.conversie.toleranta'), () => { setModCerc('daca'); })}
          <span>mm</span>
        </label>
        <label className="rand-taiere" title={t('editare.conversie.cerc.diametru.titlu')}>
          <input type="radio" name="conversie-cerc" checked={modCerc === 'diametru'} data-conversie="cerc-diametru" onChange={() => { setModCerc('diametru'); }} />
          <span>{t('editare.conversie.cerc.diametru')}</span>
          {camp(diametru, setDiametru, 'diametru', t('editare.conversie.cerc.diametru'), () => { setModCerc('diametru'); })}
          <span>mm</span>
        </label>
        {motivCerc ? <p className="motiv-retea">{motivCerc}</p> : null}
        <div className="butoane-retea">
          <button type="button" data-conversie="cerc" disabled={!cerereCerc || opreste} onClick={() => { ruleaza(cerereCerc); }}>{t('editare.conversie.cerc.buton')}</button>
        </div>
      </fieldset>
      <fieldset className="campuri-taiere">
        <legend>{t('editare.conversie.dreptunghi')}</legend>
        <label className="rand-taiere" title={t('editare.conversie.dreptunghi.daca.titlu')}>
          <input type="radio" name="conversie-dreptunghi" checked={modDreptunghi === 'daca'} data-conversie="dreptunghi-daca" onChange={() => { setModDreptunghi('daca'); }} />
          <span>{t('editare.conversie.dreptunghi.daca')}</span>
          {camp(tolDreptunghi, setTolDreptunghi, 'toleranta-dreptunghi', t('editare.conversie.toleranta'), () => { setModDreptunghi('daca'); })}
          <span>mm</span>
        </label>
        <div className="rand-taiere rand-marime-conversie" title={t('editare.conversie.dreptunghi.marime.titlu')}>
          <label className="eticheta-marime-conversie">
            <input type="radio" name="conversie-dreptunghi" checked={modDreptunghi === 'marime'} data-conversie="dreptunghi-marime" onChange={() => { setModDreptunghi('marime'); }} />
            <span>{t('editare.conversie.dreptunghi.marime')}</span>
          </label>
          <span className="marime-conversie">
            {camp(latime, setLatime, 'latime', t('editare.conversie.latime'), () => { setModDreptunghi('marime'); })}
            <span aria-hidden="true">×</span>
            {camp(inaltime, setInaltime, 'inaltime', t('editare.conversie.inaltime'), () => { setModDreptunghi('marime'); })}
          </span>
          <span>mm</span>
        </div>
        {motivDreptunghi ? <p className="motiv-retea">{motivDreptunghi}</p> : null}
        <div className="butoane-retea">
          <button type="button" data-conversie="dreptunghi" disabled={!cerereDreptunghi || opreste} onClick={() => { ruleaza(cerereDreptunghi); }}>{t('editare.conversie.dreptunghi.buton')}</button>
        </div>
      </fieldset>
      {stare ? (
        <p ref={randStare} className="stare-taiere" role="status" data-testid="conversie-stare">
          {stare.fel === 'calcul' ? t('editare.conversie.calcul') : t('editare.surori.astept')}
        </p>
      ) : null}
      <div className="butoane-retea">
        <button type="button" data-conversie="inchide-panoul" onClick={onInchide}>{t('editare.retea.inchide')}</button>
      </div>
    </>
  );
}
