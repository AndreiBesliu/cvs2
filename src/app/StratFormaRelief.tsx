/**
 * „Strat din formă” în panoul Proprietăți (ADR 0325 §1, felia 19.1↑b): relieful ales și vectorii aleși alături dau un strat nou,
 * cu înălțimea profilului după distanța la contur (plan, în unghi, rotunjit, cupolă), înălțimea de start, limita și scara, în
 * modul ales. Câmpurile se citesc la „Fă stratul” (cu virgula sau punctul zecimal); calculul e adus la primul clic
 * (`reliefForma.ts`, workerul reliefului), iar forma nouă trece prin registru (`document.forma`, un pas de anulare).
 */
import { useState, type ReactNode } from 'react';
import { t } from '../i18n/t.ts';
import type { CheieSimpla } from '../i18n/t.ts';
import type { ParametriForma, Profil } from '../jobs/calculRelief.ts';
import { MODURI_RELIEF, type Document, type FormaRelief, type ModRelief } from '../model/document.ts';
import type { RezultatActiune } from '../ui/actiuni.ts';
import { citesteNumar } from '../ui/numar.ts';

const PROFILURI = ['plan', 'unghi', 'rotunjit', 'cupola'] as const;
type FelProfil = (typeof PROFILURI)[number];

/** Câmpurile scrise de om, ținute cât stă modulul încărcat: un strat următor pornește de la cele de dinainte. */
type Campuri = {
  readonly profil: FelProfil; readonly inaltime: string; readonly unghi: string; readonly raza: string;
  readonly start: string; readonly limita: string; readonly scara: string; readonly mod: ModRelief;
};
let tinute: Campuri = { profil: 'cupola', inaltime: '5', unghi: '45', raza: '3', start: '0', limita: '', scara: '1', mod: 'aduna' };

type Stare = 'lucru' | 'ok' | 'fara-forme' | 'plin' | 'neuniform' | 'gol' | 'eroare' | 'schimbat' | 'refuz' | 'camp';

type Props = {
  /** Cheia selecției și a reliefului: starea nu trece de la o selecție la alta. */
  readonly cheie: string;
  readonly doc: Document;
  readonly idFoaie: string | undefined;
  readonly alese: readonly string[];
  readonly instanta: string;
  readonly nod: string;
  /** Contururile închise și deschise printre cele alese (doar cele închise fac regiunea). */
  readonly inchise: number;
  readonly deschise: number;
  readonly dezactivat: boolean;
  readonly titlu?: string;
  /** Forma reliefului acum: un calcul terminat după o schimbare a lui nu scrie peste ea. */
  readonly formaAcum: () => FormaRelief | undefined;
  readonly onAplica: (f: FormaRelief) => RezultatActiune;
};

/** Parametrii din câmpuri, sau câmpul greșit (cheia textului care o spune, cu eticheta câmpului). */
function parametri(c: Campuri): ParametriForma | { readonly camp: string; readonly motiv: CheieSimpla } {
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
      const r = pozitiv(c.raza, t('prop.relief.forma.raza'));
      if (typeof r !== 'number') return r;
      profil = { fel: 'rotunjit', raza: r, inaltime: h };
    } else profil = { fel: c.profil, inaltime: h };
  }
  return { profil, start, scara, ...(limita !== undefined ? { limita } : {}) };
}

export function StratFormaRelief({
  cheie, doc, idFoaie, alese, instanta, nod, inchise, deschise, dezactivat, titlu, formaAcum, onAplica,
}: Props): ReactNode {
  const [c, setC] = useState<Campuri>(tinute);
  const [stare, setStare] = useState<{ readonly cheie: string; readonly stare: Stare; readonly text?: string } | null>(null);
  const schimba = (x: Partial<Campuri>): void => { const n = { ...c, ...x }; tinute = n; setC(n); };
  const oprit = dezactivat || inchise === 0 || (stare?.cheie === cheie && stare.stare === 'lucru');
  const camp = (nume: 'inaltime' | 'unghi' | 'raza' | 'start' | 'limita' | 'scara'): ReactNode => (
    <label key={nume}>
      {t(`prop.relief.forma.${nume}`)}
      <input type="text" inputMode="decimal" autoComplete="off" data-camp={`relief-forma-${nume}`} value={c[nume]} disabled={dezactivat}
        {...(titlu ? { title: titlu } : {})} onChange={(e) => { schimba({ [nume]: e.target.value }); }} />
    </label>
  );
  const fa = (): void => {
    const p = parametri(c);
    if ('camp' in p) { setStare({ cheie, stare: 'camp', text: t(p.motiv, { camp: p.camp }) }); return; }
    const vechi = formaAcum();
    setStare({ cheie, stare: 'lucru' });
    const nume = t(`prop.relief.forma.profil.${c.profil}`);
    import('./reliefForma.ts').then((m) => m.stratDinForma(doc, idFoaie, instanta, nod, alese, p, c.mod, nume)).then((r) => {
      if (!r.ok) { setStare({ cheie, stare: r.fel === 'forma' ? 'gol' : r.fel }); return; }
      if (formaAcum() !== vechi) { setStare({ cheie, stare: 'schimbat' }); return; }
      const a = onAplica(r.forma);
      if (!a.ok) { setStare({ cheie, stare: 'refuz', text: t(a.motiv) }); return; }
      setStare({ cheie, stare: 'ok', text: t('prop.relief.forma.ok', { nume }) });
    }, () => { setStare({ cheie, stare: 'eroare' }); });
  };
  const s = stare?.cheie === cheie ? stare : null;
  return (
    <section data-testid="prop-relief-forma" className="prop-relief-forma">
      <h3>{t('prop.relief.forma')}</h3>
      <p className={inchise > 0 ? 'prop-nota-piesa' : 'camp-motiv'} data-testid="relief-forma-alese">
        {inchise > 0 ? t('prop.relief.forma.alese', { n: inchise }) : t('prop.relief.forma.fara-forme')}
        {deschise > 0 && ` ${t('prop.relief.forma.deschise', { n: deschise })}`}
      </p>
      <label>
        {t('prop.relief.forma.profil')}
        <select data-camp="relief-forma-profil" value={c.profil} disabled={dezactivat} {...(titlu ? { title: titlu } : {})}
          onChange={(e) => { const v = e.target.value; if ((PROFILURI as readonly string[]).includes(v)) schimba({ profil: v as FelProfil }); }}>
          {PROFILURI.map((p) => <option key={p} value={p}>{t(`prop.relief.forma.profil.${p}`)}</option>)}
        </select>
      </label>
      {c.profil === 'unghi' ? camp('unghi') : camp('inaltime')}
      {c.profil === 'rotunjit' && camp('raza')}
      {camp('start')}
      {camp('limita')}
      {camp('scara')}
      <label>
        {t('prop.relief.forma.mod')}
        <select data-camp="relief-forma-mod" value={c.mod} disabled={dezactivat} {...(titlu ? { title: titlu } : {})}
          onChange={(e) => { const v = e.target.value; if ((MODURI_RELIEF as readonly string[]).includes(v)) schimba({ mod: v as ModRelief }); }}>
          {MODURI_RELIEF.map((m) => <option key={m} value={m}>{t(`prop.relief.mod.${m}`)}</option>)}
        </select>
      </label>
      <div className="prop-butoane">
        <button type="button" data-buton="relief-din-forma" disabled={oprit} {...(titlu ? { title: titlu } : {})} onClick={fa}>
          {t('prop.relief.forma.fa')}
        </button>
      </div>
      {s && (
        <p className={s.stare === 'lucru' || s.stare === 'ok' ? 'prop-nota-piesa' : 'camp-motiv'} role="status" data-testid="relief-forma-stare" data-stare={s.stare}>
          {s.text ?? t(`prop.relief.forma.${s.stare}`)}
        </p>
      )}
    </section>
  );
}
