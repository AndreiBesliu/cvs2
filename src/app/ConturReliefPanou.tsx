/**
 * „Contur din relief” în secțiunea Relieful (ADR 0328, felia 19.1↑m-2; rândul 69 din prag): conturul celulelor cu înălțimea între
 * „De la” și „Până la” (aceasta, la alegere), ca o piesă nouă pe foaie, fără operații, într-un pas de anulare (acțiunea
 * `foaie.contur-relief`). Înălțimile sunt ale reliefului, cele din rândul Z al panoului. Calculul e adus la primul clic
 * (`reliefConturCalcul.ts`, workerul reliefului); câmpurile se citesc la clic, cu virgula sau punctul zecimal, cu greșeala spusă
 * înaintea calculului. Un relief schimbat între timp nu primește conturul celui de dinainte.
 */
import { useState, type ReactNode } from 'react';
import { limba, t } from '../i18n/t.ts';
import type { Document, FormaDoc, FormaRelief } from '../model/document.ts';
import type { RezultatActiune } from '../ui/actiuni.ts';
import { citesteNumar } from '../ui/numar.ts';
import type { FelRefuzContur } from './reliefConturCalcul.ts';

type Stare =
  | { readonly fel: 'lucru' }
  | { readonly fel: 'ok'; readonly n: number; readonly mm: string }
  | { readonly fel: FelRefuzContur | 'schimbat' | 'refuz' | 'scris'; readonly motiv?: string };

/** Câmpurile scrise, ținute pe relief cât stă modulul încărcat (panoul se reface la fiecare alegere). */
type Campuri = { readonly jos: string; readonly sus: string; readonly toleranta: string };
const tinute = new Map<string, Campuri>();
/** Toleranța baghetei, cât n-a scris omul (mm), cu zecimala limbii (felia 28.1↑v-5; era „0,5” și în engleză). */
const tolerantaImplicita = (): string => (limba() === 'ro' ? '0,5' : '0.5');
/** Numele evenimentului: același în `Editare.tsx`, care pornește modul (proba `conturRelief.piesa.test.ts` le compară). */
const EVENIMENT_BAGHETA = 'cncvs2-bagheta';

export function ConturReliefPanou({ cheie, doc, idFoaie, instanta, nod, forma, dezactivat, titlu, formaAcum, onFa }: {
  readonly cheie: string;
  readonly doc: Document;
  readonly idFoaie: string | undefined;
  readonly instanta: string;
  readonly nod: string;
  readonly forma: FormaRelief;
  readonly dezactivat: boolean;
  readonly titlu?: string;
  /** Forma reliefului acum (un relief schimbat cât se calculează nu primește conturul de dinainte). */
  readonly formaAcum: () => FormaRelief | undefined;
  readonly onFa: (forme: readonly FormaDoc[]) => RezultatActiune;
}): ReactNode {
  const [campuri, setCampuri] = useState<Campuri>(() => tinute.get(cheie) ?? { jos: '', sus: '', toleranta: tolerantaImplicita() });
  const [stare, setStare] = useState<Stare | null>(null);
  const scrie = (c: Campuri): void => { tinute.set(cheie, c); setCampuri(c); setStare(null); };
  /** Bagheta (felia 19.1↑m-3): modul pânzei îl pornește editarea, la evenimentul ferestrei; toleranța scrisă, citită aici. */
  const bagheta = (): void => {
    const tol = citesteNumar(campuri.toleranta);
    if (tol === null) { setStare({ fel: 'toleranta' }); return; }
    setStare(null);
    window.dispatchEvent(new CustomEvent(EVENIMENT_BAGHETA, { detail: { instanta, nod, toleranta: tol } }));
  };
  const fa = (): void => {
    const jos = citesteNumar(campuri.jos, true);
    const sus = campuri.sus.trim() === '' ? null : citesteNumar(campuri.sus, true);
    if (jos === null || (campuri.sus.trim() !== '' && sus === null) || (sus !== null && sus <= jos)) { setStare({ fel: 'scris' }); return; }
    setStare({ fel: 'lucru' });
    import('./reliefConturCalcul.ts').then((m) => m.conturDinRelief(doc, idFoaie, instanta, nod, { fel: 'interval', jos, sus })).then((r) => {
      if (!r.ok) { setStare({ fel: r.fel, ...(r.motiv !== undefined ? { motiv: r.motiv } : {}) }); return; }
      if (formaAcum() !== forma) { setStare({ fel: 'schimbat' }); return; }
      const a = onFa(r.forme);
      setStare(a.ok ? { fel: 'ok', n: r.forme.length, mm: r.abatere.toFixed(3) } : { fel: 'refuz', motiv: t(a.motiv) });
    }, () => { setStare({ fel: 'eroare' }); });
  };
  const text = stare === null ? null
    : stare.fel === 'ok' ? t('prop.relief.contur.ok', { n: stare.n, mm: limba() === 'ro' ? stare.mm.replace('.', ',') : stare.mm })
      : t(`prop.relief.contur.${stare.fel}`, { motiv: ('motiv' in stare ? stare.motiv : undefined) ?? '?' });
  return (
    <div className="prop-relief-contur" data-testid="prop-relief-contur">
      <p className="prop-grup">{t('prop.relief.contur')}</p>
      <label>
        {t('prop.relief.contur.jos')}
        <input type="text" inputMode="decimal" autoComplete="off" data-camp="relief-contur-jos" value={campuri.jos}
          disabled={dezactivat} onChange={(e) => { scrie({ ...campuri, jos: e.target.value }); }} />
      </label>
      <label>
        {t('prop.relief.contur.sus')}
        <input type="text" inputMode="decimal" autoComplete="off" data-camp="relief-contur-sus" value={campuri.sus}
          placeholder={t('prop.relief.contur.sus.fara')} disabled={dezactivat} onChange={(e) => { scrie({ ...campuri, sus: e.target.value }); }} />
      </label>
      <button type="button" data-buton="relief-contur" disabled={dezactivat || stare?.fel === 'lucru'} {...(titlu ? { title: titlu } : {})} onClick={fa}>
        {t('prop.relief.contur.fa')}
      </button>
      <label>
        {t('prop.relief.contur.toleranta.camp')}
        <input type="text" inputMode="decimal" autoComplete="off" data-camp="relief-bagheta-toleranta" value={campuri.toleranta}
          disabled={dezactivat} onChange={(e) => { scrie({ ...campuri, toleranta: e.target.value }); }} />
      </label>
      <button type="button" data-buton="relief-bagheta" disabled={dezactivat} {...(titlu ? { title: titlu } : {})} onClick={bagheta}>
        {t('prop.relief.contur.bagheta')}
      </button>
      {text !== null && (
        <p className={stare?.fel === 'lucru' || stare?.fel === 'ok' ? 'prop-nota-piesa' : 'camp-motiv'} role="status"
          data-testid="relief-contur-stare" data-stare={stare?.fel}>
          {text}
        </p>
      )}
      {stare === null && <p className="prop-nota-piesa" data-testid="relief-contur-nota">{t('prop.relief.contur.nota')}</p>}
    </div>
  );
}
