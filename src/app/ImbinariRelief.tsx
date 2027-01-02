/**
 * „Îmbinări și deformări” în panoul Proprietăți (ADR 0382): pe un strat al reliefului ales (implicit cel de sus), oglindirea
 * (jumătatea aleasă peste cealaltă, față de mijlocul grilei), decuparea după vectorii închiși aleși alături (marginea dreaptă sau
 * teșită cu un unghi), îmbinarea spre contur (banda, înălțimea conturului, profilul), trecerea spre alt strat (ponderea ca la
 * estompare, cu reperele implicite, ori între contururi; liniar sau lin), anvelopa între cele două căi alese alături (deschise
 * ori închise, pe lungime sau pe X) și relieful lipit pe calea aleasă (proporțiile). Câmpurile se citesc la „Aplică”, cu
 * greșeala spusă înaintea calculului. Un strat cu rețetă devine copt, spus înainte. Calculul e adus la primul clic
 * (`reliefImbinari.ts`, workerul reliefului), iar forma nouă trece prin registru (un pas de anulare).
 */
import { useState, type ReactNode } from 'react';
import { t, type CheieSimpla } from '../i18n/t.ts';
import type { Document, FormaRelief } from '../model/document.ts';
import type { GhidareRelief } from '../relief/anvelopaRelief.ts';
import { DIRECTII_OGLINDA, INALTIME_IMBINARE_MAXIMA, PROFILURI_IMBINARE, type DirectieOglinda, type MargineDecupare, type ProfilImbinare } from '../relief/imbinari.ts';
import type { RezultatActiune } from '../ui/actiuni.ts';
import { citesteNumar } from '../ui/numar.ts';
import type { AlegereImbinare } from './reliefImbinari.ts';

const FELURI = ['oglinda', 'decupare', 'contur', 'trecere', 'anvelopa', 'pe-vector'] as const;
const PONDERI = ['liniara', 'radiala', 'contururi'] as const;
type Pondere = (typeof PONDERI)[number];
type Fel = (typeof FELURI)[number];
/** Îmbinările care cer vectori închiși alături (regiunea). */
const CU_REGIUNE: ReadonlySet<Fel> = new Set(['decupare', 'contur']);
/** Câte căi cer anvelopa (ghidurile) și relieful pe vector: deschise ori închise (o cale închisă e o tură, felia 22.B↑-6). */
const CAI: Partial<Record<Fel, number>> = { anvelopa: 2, 'pe-vector': 1 };

/** Câmpurile scrise de om, ținute cât stă modulul încărcat. */
type Campuri = {
  readonly fel: Fel; readonly directie: DirectieOglinda;
  readonly margine: MargineDecupare; readonly unghi: string;
  readonly latime: string; readonly inaltime: string; readonly profil: ProfilImbinare;
  readonly ghidare: GhidareRelief; readonly proportii: boolean;
  /** Trecerea: al doilea strat (null: cel de sub stratul ales, ori cel de deasupra lui), ponderea, „Întoarce”, profilul. */
  readonly cu: string | null; readonly pondere: Pondere; readonly intoarce: boolean; readonly profilTrecere: 'liniar' | 'lin';
};
let tinute: Campuri = {
  fel: 'oglinda', directie: 'stanga-dreapta', margine: 'tesita', unghi: '45', latime: '3', inaltime: '0', profil: 'lin', ghidare: 'lungime', proportii: false,
  cu: null, pondere: 'liniara', intoarce: false, profilTrecere: 'lin',
};
type Gresit = { readonly camp: string; readonly motiv: CheieSimpla; readonly max?: number };

type Stare = 'lucru' | 'ok' | 'acelasi' | 'lipsa' | 'refuz' | 'gol' | 'eroare' | 'schimbat' | 'camp' | 'fara-forme' | 'neuniform' | 'ghiduri' | 'strat2' | 'contururi';

type Props = {
  readonly cheie: string;
  readonly doc: Document;
  readonly idFoaie: string | undefined;
  readonly alese: readonly string[];
  readonly instanta: string;
  readonly nod: string;
  readonly forma: FormaRelief;
  /** Vectorii aleși alături: cei închiși (regiunea) și cei deschiși. */
  readonly inchise: number;
  readonly deschise: number;
  /** Căile alese alături (ghidurile ori vectorul, deschise ori închise), numărate ca la cerere (`caiAlese`, felia 22.B↑-7). */
  readonly cai: number;
  readonly dezactivat: boolean;
  readonly titlu?: string;
  readonly formaAcum: () => FormaRelief | undefined;
  readonly onAplica: (f: FormaRelief) => RezultatActiune;
};

/** Îmbinarea aleasă, din câmpuri (`cu`, al doilea strat al trecerii), sau câmpul greșit. */
function alegere(c: Campuri, cu: string | undefined): AlegereImbinare | Gresit {
  switch (c.fel) {
    case 'trecere':
      if (!cu) return { camp: t('prop.relief.imb.cu'), motiv: 'prop.relief.imb.cu.motiv' };
      return { fel: 'trecere', cu, pondere: c.pondere, intoarce: c.intoarce, profil: c.profilTrecere };
    case 'oglinda': return { fel: 'oglinda', directie: c.directie };
    case 'decupare': {
      if (c.margine === 'dreapta') return { fel: 'decupare', margine: 'dreapta', unghi: 45 };
      const a = citesteNumar(c.unghi);
      if (a === null || !(a > 0 && a < 90)) return { camp: t('prop.relief.imb.unghi'), motiv: 'prop.relief.imb.unghi.motiv' };
      return { fel: 'decupare', margine: 'tesita', unghi: a };
    }
    case 'contur': {
      const w = citesteNumar(c.latime);
      if (w === null || !(w > 0)) return { camp: t('prop.relief.imb.latime'), motiv: 'prop.relief.forma.pozitiv' };
      const h = citesteNumar(c.inaltime, true);
      if (h === null) return { camp: t('prop.relief.imb.inaltime'), motiv: 'prop.relief.forma.camp' };
      if (!(Math.abs(h) <= INALTIME_IMBINARE_MAXIMA)) return { camp: t('prop.relief.imb.inaltime'), motiv: 'prop.relief.imb.inaltime.motiv', max: INALTIME_IMBINARE_MAXIMA };
      return { fel: 'contur', latime: w, inaltime: h, profil: c.profil };
    }
    case 'anvelopa': return { fel: 'anvelopa', ghidare: c.ghidare };
    case 'pe-vector': return { fel: 'pe-vector', proportii: c.proportii };
  }
}

export function ImbinariRelief({ cheie, doc, idFoaie, alese, instanta, nod, forma: f, inchise, cai: alesCai, dezactivat, titlu, formaAcum, onAplica }: Props): ReactNode {
  const sus = [...f.straturi].reverse();
  const [ales, setAles] = useState<string | null>(null);
  const [c, setC] = useState<Campuri>(tinute);
  const [stare, setStare] = useState<{ readonly cheie: string; readonly stare: Stare; readonly text?: string } | null>(null);
  const schimba = (x: Partial<Campuri>): void => { const n = { ...c, ...x }; tinute = n; setC(n); };
  const strat = (ales !== null ? f.straturi.find((x) => x.id === ales) : undefined) ?? sus[0];
  const nume = strat ? strat.nume ?? strat.id : '';
  const lipsaRegiune = CU_REGIUNE.has(c.fel) && inchise === 0, cai = CAI[c.fel], lipsaCai = cai !== undefined && alesCai !== cai;
  // Trecerea: al doilea strat, cât omul n-a ales, e cel de sub stratul ales (ori, pentru cel de jos, cel de deasupra lui).
  const altele = sus.filter((x) => x.id !== strat?.id), iStrat = strat ? sus.indexOf(strat) : -1;
  const cu = (c.cu !== null ? altele.find((x) => x.id === c.cu) : undefined) ?? sus[iStrat + 1] ?? sus[iStrat - 1];
  const lipsaTrecere = c.fel === 'trecere' && (!cu || (c.pondere === 'contururi' && inchise < 2));
  const oprit = dezactivat || !strat || lipsaRegiune || lipsaCai || lipsaTrecere || (stare?.cheie === cheie && stare.stare === 'lucru');
  const titluP = titlu ? { title: titlu } : {};
  const aplica = (): void => {
    if (!strat) return;
    const o = alegere(c, cu?.id);
    if ('camp' in o) { setStare({ cheie, stare: 'camp', text: t(o.motiv, { camp: o.camp, ...(o.max !== undefined ? { max: o.max } : {}) }) }); return; }
    const vechi = formaAcum();
    setStare({ cheie, stare: 'lucru' });
    import('./reliefImbinari.ts').then((m) => m.imbinarePeRelief(doc, idFoaie, instanta, nod, alese, strat.id, o)).then((r) => {
      if (!r.ok) { setStare({ cheie, stare: r.fel, ...(r.fel === 'refuz' && r.motiv ? { text: t('prop.relief.imb.refuz', { motiv: r.motiv }) } : {}) }); return; }
      if (!r.forma) { setStare({ cheie, stare: 'acelasi' }); return; }
      if (formaAcum() !== vechi) { setStare({ cheie, stare: 'schimbat' }); return; }
      const a = onAplica(r.forma);
      setStare(a.ok ? { cheie, stare: 'ok', text: t('prop.relief.imb.ok', { nume }) } : { cheie, stare: 'refuz', text: t(a.motiv) });
    }, () => { setStare({ cheie, stare: 'eroare' }); });
  };
  const camp = (cheieCamp: 'unghi' | 'latime' | 'inaltime'): ReactNode => (
    <label key={cheieCamp}>
      {t(`prop.relief.imb.${cheieCamp}`)}
      <input type="text" inputMode="decimal" autoComplete="off" data-camp={`relief-imb-${cheieCamp}`} value={c[cheieCamp]} disabled={dezactivat}
        {...titluP} onChange={(e) => { schimba({ [cheieCamp]: e.target.value }); }} />
    </label>
  );
  const s = stare?.cheie === cheie ? stare : null;
  return (
    <section data-testid="prop-relief-imbinari" className="prop-relief-forma">
      <h3>{t('prop.relief.imb')}</h3>
      <label>
        {t('prop.relief.zero.strat')}
        <select data-camp="relief-imb-strat" value={strat?.id ?? ''} disabled={dezactivat} {...titluP} onChange={(e) => { setAles(e.target.value); }}>
          {sus.map((x) => <option key={x.id} value={x.id}>{x.nume ?? x.id}</option>)}
        </select>
      </label>
      <label>
        {t('prop.relief.imb.fel')}
        <select data-camp="relief-imb-fel" value={c.fel} disabled={dezactivat} {...titluP}
          onChange={(e) => { const v = e.target.value; if ((FELURI as readonly string[]).includes(v)) schimba({ fel: v as Fel }); }}>
          {FELURI.map((x) => <option key={x} value={x}>{t(`prop.relief.imb.fel.${x}`)}</option>)}
        </select>
      </label>
      {c.fel === 'oglinda' && (
        <label>
          {t('prop.relief.imb.directie')}
          <select data-camp="relief-imb-directie" value={c.directie} disabled={dezactivat} {...titluP}
            onChange={(e) => { const v = e.target.value; if ((DIRECTII_OGLINDA as readonly string[]).includes(v)) schimba({ directie: v as DirectieOglinda }); }}>
            {DIRECTII_OGLINDA.map((x) => <option key={x} value={x}>{t(`prop.relief.imb.directie.${x}`)}</option>)}
          </select>
        </label>
      )}
      {c.fel === 'decupare' && (
        <>
          <label>
            {t('prop.relief.imb.margine')}
            <select data-camp="relief-imb-margine" value={c.margine} disabled={dezactivat} {...titluP}
              onChange={(e) => { if (e.target.value === 'dreapta' || e.target.value === 'tesita') schimba({ margine: e.target.value }); }}>
              <option value="dreapta">{t('prop.relief.imb.margine.dreapta')}</option>
              <option value="tesita">{t('prop.relief.imb.margine.tesita')}</option>
            </select>
          </label>
          {c.margine === 'tesita' && camp('unghi')}
        </>
      )}
      {c.fel === 'contur' && (
        <>
          {camp('latime')}
          {camp('inaltime')}
          <label>
            {t('prop.relief.imb.profil')}
            <select data-camp="relief-imb-profil" value={c.profil} disabled={dezactivat} {...titluP}
              onChange={(e) => { const v = e.target.value; if ((PROFILURI_IMBINARE as readonly string[]).includes(v)) schimba({ profil: v as ProfilImbinare }); }}>
              {PROFILURI_IMBINARE.map((x) => <option key={x} value={x}>{t(`prop.relief.imb.profil.${x}`)}</option>)}
            </select>
          </label>
        </>
      )}
      {c.fel === 'trecere' && (
        <>
          <label>
            {t('prop.relief.imb.cu')}
            <select data-camp="relief-imb-cu" value={cu?.id ?? ''} disabled={dezactivat || altele.length === 0} {...titluP}
              onChange={(e) => { schimba({ cu: e.target.value }); }}>
              {altele.map((x) => <option key={x.id} value={x.id}>{x.nume ?? x.id}</option>)}
            </select>
          </label>
          <label>
            {t('prop.relief.imb.pondere')}
            <select data-camp="relief-imb-pondere" value={c.pondere} disabled={dezactivat} {...titluP}
              onChange={(e) => { const v = e.target.value; if ((PONDERI as readonly string[]).includes(v)) schimba({ pondere: v as Pondere }); }}>
              {PONDERI.map((x) => <option key={x} value={x}>{t(`prop.relief.imb.pondere.${x}`)}</option>)}
            </select>
          </label>
          <label>
            {t('prop.relief.imb.profil')}
            <select data-camp="relief-imb-profil-trecere" value={c.profilTrecere} disabled={dezactivat} {...titluP}
              onChange={(e) => { if (e.target.value === 'liniar' || e.target.value === 'lin') schimba({ profilTrecere: e.target.value }); }}>
              <option value="liniar">{t('prop.relief.imb.profil.liniar')}</option>
              <option value="lin">{t('prop.relief.imb.profil.lin')}</option>
            </select>
          </label>
          <label className="prop-bifa">
            <input type="checkbox" data-camp="relief-imb-intoarce" checked={c.intoarce} disabled={dezactivat} {...titluP}
              onChange={(e) => { schimba({ intoarce: e.target.checked }); }} />
            {t('prop.relief.imb.intoarce')}
          </label>
          <p className={lipsaTrecere ? 'camp-motiv' : 'prop-nota-piesa'} data-testid="relief-imb-trecere">
            {t(c.pondere === 'contururi' ? 'prop.relief.imb.trecere.contururi' : 'prop.relief.imb.trecere.nota', { n: inchise })}
          </p>
        </>
      )}
      {c.fel === 'anvelopa' && (
        <label>
          {t('prop.relief.imb.ghidare')}
          <select data-camp="relief-imb-ghidare" value={c.ghidare} disabled={dezactivat} {...titluP}
            onChange={(e) => { if (e.target.value === 'lungime' || e.target.value === 'x') schimba({ ghidare: e.target.value }); }}>
            <option value="lungime">{t('prop.relief.imb.ghidare.lungime')}</option>
            <option value="x">{t('prop.relief.imb.ghidare.x')}</option>
          </select>
        </label>
      )}
      {c.fel === 'pe-vector' && (
        <label className="prop-bifa">
          <input type="checkbox" data-camp="relief-imb-proportii" checked={c.proportii} disabled={dezactivat} {...titluP}
            onChange={(e) => { schimba({ proportii: e.target.checked }); }} />
          {t('prop.relief.imb.proportii')}
        </label>
      )}
      {cai !== undefined && (
        <p className={lipsaCai ? 'camp-motiv' : 'prop-nota-piesa'} data-testid="relief-imb-cai">
          {t(c.fel === 'anvelopa' ? 'prop.relief.imb.ghiduri.nota' : 'prop.relief.imb.vector.nota', { n: alesCai })}
        </p>
      )}
      {CU_REGIUNE.has(c.fel) && (
        <p className={lipsaRegiune ? 'camp-motiv' : 'prop-nota-piesa'} data-testid="relief-imb-regiune">{t('prop.relief.imb.regiune', { n: inchise })}</p>
      )}
      {strat?.reteta && <p className="prop-nota-piesa" data-testid="relief-imb-copt">{t('prop.relief.zero.copt', { nume })}</p>}
      <div className="prop-butoane">
        <button type="button" data-buton="relief-imb-aplica" disabled={oprit} {...titluP} onClick={aplica}>{t('prop.relief.imb.aplica')}</button>
      </div>
      {s && (
        <p className={s.stare === 'lucru' || s.stare === 'ok' || s.stare === 'acelasi' ? 'prop-nota-piesa' : 'camp-motiv'} role="status"
          data-testid="relief-imb-stare" data-stare={s.stare}>
          {s.text ?? t(`prop.relief.imb.${s.stare as Exclude<Stare, 'ok' | 'refuz' | 'camp'>}`)}
        </p>
      )}
    </section>
  );
}
