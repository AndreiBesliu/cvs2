/**
 * „Relief din vectori” în panoul Proprietăți (ADR 0380, felia 21.E↑): relieful ales și vectorii aleși alături dau un strat nou
 * din profilul desenat (ultima formă aleasă): **Extrudare** (de-a lungul căii, forma aleasă înaintea profilului), **Spin**
 * (rotit în jurul axei verticale prin capătul din stânga al bazei lui), **Turn** (forma strunjită, culcată pe baza lui) sau
 * **Două șine** (întins între cele două forme alese înaintea lui).
 * Câmpurile se citesc la „Fă stratul” (cu virgula sau punctul zecimal); calculul e adus la primul clic (`reliefVectori.ts`,
 * workerul reliefului), iar forma nouă trece prin registru (`document.forma`, un pas de anulare).
 */
import { useState, type ReactNode } from 'react';
import { t } from '../i18n/t.ts';
import { MODURI_RELIEF, type Document, type FormaRelief, type ModRelief } from '../model/document.ts';
import { FELURI_VECTORI, roluriVectori, vectoriAlesi, type FelVectori } from '../model/vectoriRelief.ts';
import type { RezultatActiune } from '../ui/actiuni.ts';
import { citesteNumar } from '../ui/numar.ts';
import type { CodVectori } from '../jobs/calculRelief.ts';
import type { CerereVectori } from './reliefVectori.ts';

/** Codurile nucleului (`CodVectori`), fiecare cu textul lui în panou. */
const CODURI = [
  'profil-inchis', 'profil-puncte', 'profil-nenumar', 'profil-latime', 'profil-intors', 'inaltime', 'cale-puncte', 'cale-laturi',
  'sector-numere', 'sector-gol', 'sina-inchisa', 'sina-lungime', 'gol',
] as const satisfies readonly CodVectori[];

const ASEZARI = ['mijloc', 'stanga', 'dreapta'] as const;
const COLTURI = ['ascutite', 'rotunjite'] as const;
const CAPETE = ['drepte', 'rotunjite'] as const;
const INALTIMI_SINE = ['scalata', 'pastrata'] as const;
type Asezare = (typeof ASEZARI)[number];
type Colturi = (typeof COLTURI)[number];
type Capete = (typeof CAPETE)[number];
type InaltimeSine = (typeof INALTIMI_SINE)[number];

/** Câmpurile scrise de om, ținute cât stă modulul încărcat: un strat următor pornește de la cele de dinainte. */
type Campuri = {
  readonly fel: FelVectori; readonly asezare: Asezare; readonly colturi: Colturi; readonly capete: Capete; readonly inaltimeSine: InaltimeSine;
  readonly plin: boolean; readonly de: string; readonly la: string;
  readonly start: string; readonly limita: string; readonly scara: string; readonly mod: ModRelief;
};
let tinute: Campuri = {
  fel: 'extrudare', asezare: 'mijloc', colturi: 'ascutite', capete: 'drepte', inaltimeSine: 'scalata', plin: true, de: '0', la: '180',
  start: '0', limita: '', scara: '1', mod: 'aduna',
};

type Stare = 'lucru' | 'ok' | 'vectori' | 'plin' | 'neuniform' | 'forma' | 'eroare' | 'schimbat' | 'refuz' | 'camp';

type Props = {
  /** Cheia selecției și a reliefului: starea nu trece de la o selecție la alta. */
  readonly cheie: string;
  readonly doc: Document;
  readonly idFoaie: string | undefined;
  /** Instanțele alese, în ordinea alegerii: profilul e ultima formă aleasă, calea cea dinainte. */
  readonly alese: readonly string[];
  readonly instanta: string;
  readonly nod: string;
  readonly dezactivat: boolean;
  readonly titlu?: string;
  /** Forma reliefului acum: un calcul terminat după o schimbare a lui nu scrie peste ea. */
  readonly formaAcum: () => FormaRelief | undefined;
  readonly onAplica: (f: FormaRelief) => RezultatActiune;
};

/** Cererea din câmpuri, sau câmpul greșit (eticheta lui și cheia motivului). */
function cerereDin(c: Campuri, inchisa: boolean): CerereVectori | { readonly camp: string; readonly motiv: 'prop.relief.forma.camp' | 'prop.relief.forma.pozitiv' } {
  const numar = (s: string, eticheta: string): number | { readonly camp: string; readonly motiv: 'prop.relief.forma.camp' } => {
    const x = citesteNumar(s, true);
    return x === null ? { camp: eticheta, motiv: 'prop.relief.forma.camp' } : x;
  };
  const start = numar(c.start, t('prop.relief.forma.start'));
  if (typeof start !== 'number') return start;
  const scara = numar(c.scara, t('prop.relief.forma.scara'));
  if (typeof scara !== 'number') return scara;
  if (!(scara > 0)) return { camp: t('prop.relief.forma.scara'), motiv: 'prop.relief.forma.pozitiv' };
  let limita: number | undefined;
  if (c.limita.trim() !== '') {
    const l = numar(c.limita, t('prop.relief.forma.limita'));
    if (typeof l !== 'number') return l;
    limita = l;
  }
  const inaltime = { start, scara, ...(limita !== undefined ? { limita } : {}) };
  if (c.fel === 'extrudare') return { fel: 'extrudare', asezare: c.asezare, colturi: c.colturi, capete: inchisa ? 'drepte' : c.capete, ...inaltime };
  if (c.fel === 'turn') return { fel: 'turn', ...inaltime };
  if (c.fel === 'sine') return { fel: 'sine', inaltimeSine: c.inaltimeSine, ...inaltime };
  if (c.plin) return { fel: 'spin', ...inaltime };
  const de = numar(c.de, t('prop.relief.vectori.de'));
  if (typeof de !== 'number') return de;
  const la = numar(c.la, t('prop.relief.vectori.la'));
  if (typeof la !== 'number') return la;
  return { fel: 'spin', sector: { de, la }, ...inaltime };
}

export function VectoriRelief({ cheie, doc, idFoaie, alese, instanta, nod, dezactivat, titlu, formaAcum, onAplica }: Props): ReactNode {
  const [c, setC] = useState<Campuri>(tinute);
  const [stare, setStare] = useState<{ readonly cheie: string; readonly stare: Stare; readonly text?: string } | null>(null);
  const schimba = (x: Partial<Campuri>): void => { const n = { ...c, ...x }; tinute = n; setC(n); };
  const foaie = doc.foi.find((f) => f.id === idFoaie) ?? doc.foi[0];
  const roluri = roluriVectori(c.fel, vectoriAlesi(doc, foaie, alese));
  const inchisa = roluri.ok && roluri.caleInchisa === true;
  const oprit = dezactivat || !roluri.ok || (stare?.cheie === cheie && stare.stare === 'lucru');
  const fa = (): void => {
    if (!roluri.ok) return;
    const cerere = cerereDin(c, inchisa);
    if ('camp' in cerere) { setStare({ cheie, stare: 'camp', text: t(cerere.motiv, { camp: cerere.camp }) }); return; }
    const vechi = formaAcum();
    setStare({ cheie, stare: 'lucru' });
    const nume = t(`prop.relief.vectori.nume.${c.fel}`);
    import('./reliefVectori.ts').then((m) => m.stratDinVectori(doc, idFoaie, instanta, nod,
      { profil: roluri.profil, ...(roluri.cale !== undefined ? { cale: roluri.cale } : {}), ...(roluri.sine ? { sine: roluri.sine } : {}) }, cerere, c.mod, nume)).then((r) => {
      if (!r.ok) {
        const cod = r.fel === 'forma' && (CODURI as readonly string[]).includes(r.motiv ?? '') ? r.motiv as CodVectori : null;
        setStare({ cheie, stare: r.fel, ...(cod ? { text: t(`prop.relief.vectori.cod.${cod}`) } : {}) });
        return;
      }
      if (formaAcum() !== vechi) { setStare({ cheie, stare: 'schimbat' }); return; }
      const a = onAplica(r.forma);
      setStare(a.ok ? { cheie, stare: 'ok', text: t('prop.relief.forma.ok', { nume }) } : { cheie, stare: 'refuz', text: t(a.motiv) });
    }, () => { setStare({ cheie, stare: 'eroare' }); });
  };
  const atribute = titlu ? { title: titlu } : {};
  const select = <T extends string>(camp: 'fel' | 'asezare' | 'colturi' | 'capete' | 'inaltimeSine', valori: readonly T[], eticheta: (v: T) => string): ReactNode => (
    <label key={camp}>
      {t(`prop.relief.vectori.${camp}`)}
      <select data-camp={`relief-vectori-${camp}`} value={c[camp]} disabled={dezactivat} {...atribute}
        onChange={(e) => { const v = e.target.value; if ((valori as readonly string[]).includes(v)) schimba({ [camp]: v }); }}>
        {valori.map((v) => <option key={v} value={v}>{eticheta(v)}</option>)}
      </select>
    </label>
  );
  const text = (camp: 'de' | 'la' | 'start' | 'limita' | 'scara', eticheta: string): ReactNode => (
    <label key={camp}>
      {eticheta}
      <input type="text" inputMode="decimal" autoComplete="off" data-camp={`relief-vectori-${camp}`} value={c[camp]} disabled={dezactivat}
        {...atribute} onChange={(e) => { schimba({ [camp]: e.target.value }); }} />
    </label>
  );
  const s = stare?.cheie === cheie ? stare : null;
  return (
    <section data-testid="prop-relief-vectori" className="prop-relief-forma" data-fel={c.fel}>
      <h3>{t('prop.relief.vectori')}</h3>
      {select('fel', FELURI_VECTORI, (v) => t(`prop.relief.vectori.fel.${v}`))}
      <p className={roluri.ok ? 'prop-nota-piesa' : 'camp-motiv'} data-testid="relief-vectori-roluri">
        {roluri.ok
          ? `${t(roluri.sine ? 'prop.relief.vectori.roluri.sine' : roluri.cale !== undefined ? (inchisa ? 'prop.relief.vectori.roluri.cale-inchisa' : 'prop.relief.vectori.roluri.cale') : 'prop.relief.vectori.roluri.profil')}${roluri.sarite > 0 ? ` ${t('prop.relief.vectori.sarite', { n: roluri.sarite })}` : ''}`
          : t(`prop.relief.vectori.${roluri.motiv}`)}
      </p>
      {c.fel === 'extrudare' && select('asezare', ASEZARI, (v) => t(v === 'mijloc' || !inchisa ? `prop.relief.vectori.asezare.${v}` : `prop.relief.vectori.asezare.${v}-inchisa`))}
      {c.fel === 'extrudare' && select('colturi', COLTURI, (v) => t(`prop.relief.vectori.colturi.${v}`))}
      {c.fel === 'extrudare' && !inchisa && select('capete', CAPETE, (v) => t(`prop.relief.vectori.capete.${v}`))}
      {c.fel === 'sine' && select('inaltimeSine', INALTIMI_SINE, (v) => t(`prop.relief.vectori.inaltimeSine.${v}`))}
      {c.fel === 'spin' && (
        <label className="prop-bifa">
          <input type="checkbox" data-camp="relief-vectori-360" checked={c.plin} disabled={dezactivat} {...atribute}
            onChange={(e) => { schimba({ plin: e.target.checked }); }} />
          {t('prop.relief.vectori.360')}
        </label>
      )}
      {c.fel === 'spin' && !c.plin && text('de', t('prop.relief.vectori.de'))}
      {c.fel === 'spin' && !c.plin && text('la', t('prop.relief.vectori.la'))}
      {text('start', t('prop.relief.forma.start'))}
      {text('limita', t('prop.relief.forma.limita'))}
      {text('scara', t('prop.relief.forma.scara'))}
      <label>
        {t('prop.relief.forma.mod')}
        <select data-camp="relief-vectori-mod" value={c.mod} disabled={dezactivat} {...atribute}
          onChange={(e) => { const v = e.target.value; if ((MODURI_RELIEF as readonly string[]).includes(v)) schimba({ mod: v as ModRelief }); }}>
          {MODURI_RELIEF.map((m) => <option key={m} value={m}>{t(`prop.relief.mod.${m}`)}</option>)}
        </select>
      </label>
      <div className="prop-butoane">
        <button type="button" data-buton="relief-din-vectori" disabled={oprit} {...atribute} onClick={fa}>{t('prop.relief.forma.fa')}</button>
      </div>
      {s && (
        <p className={s.stare === 'lucru' || s.stare === 'ok' ? 'prop-nota-piesa' : 'camp-motiv'} role="status" data-testid="relief-vectori-stare" data-stare={s.stare}>
          {s.text ?? t(`prop.relief.vectori.${s.stare}`)}
        </p>
      )}
    </section>
  );
}
