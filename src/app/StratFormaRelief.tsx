/**
 * „Strat din formă” în panoul Proprietăți (ADR 0325 §1, felia 19.1↑b): relieful ales și vectorii aleși alături dau un strat nou,
 * cu înălțimea profilului după distanța la contur (plan, în unghi, rotunjit, cupolă), înălțimea de start, limita și scara, în
 * modul ales. Câmpurile se citesc la „Fă stratul” (cu virgula sau punctul zecimal); calculul e adus la primul clic
 * (`reliefForma.ts`, workerul reliefului), iar forma nouă trece prin registru (`document.forma`, un pas de anulare).
 */
import { useState, type ReactNode } from 'react';
import { t } from '../i18n/t.ts';
import { MODURI_RELIEF, type Document, type FormaRelief, type ModRelief } from '../model/document.ts';
import type { RezultatActiune } from '../ui/actiuni.ts';
import { CampuriProfilForm, parametriDin, type CampuriProfil } from './campuriProfil.tsx';

/** Câmpurile scrise de om, ținute cât stă modulul încărcat: un strat următor pornește de la cele de dinainte. */
type Campuri = CampuriProfil & { readonly mod: ModRelief };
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

export function StratFormaRelief({
  cheie, doc, idFoaie, alese, instanta, nod, inchise, deschise, dezactivat, titlu, formaAcum, onAplica,
}: Props): ReactNode {
  const [c, setC] = useState<Campuri>(tinute);
  const [stare, setStare] = useState<{ readonly cheie: string; readonly stare: Stare; readonly text?: string } | null>(null);
  const schimba = (x: Partial<Campuri>): void => { const n = { ...c, ...x }; tinute = n; setC(n); };
  const oprit = dezactivat || inchise === 0 || (stare?.cheie === cheie && stare.stare === 'lucru');
  const fa = (): void => {
    const p = parametriDin(c);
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
      <CampuriProfilForm c={c} schimba={schimba} prefix="relief-forma" dezactivat={dezactivat} titlu={titlu} />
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
