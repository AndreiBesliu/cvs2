/**
 * „Strat din formă” în panoul Proprietăți (ADR 0325 §1, felia 19.1↑b): relieful ales și vectorii aleși alături dau un strat nou,
 * cu înălțimea profilului după distanța la contur (plan, în unghi, rotunjit, cupolă), înălțimea de start, limita și scara, în
 * modul ales. Câmpurile se citesc la „Fă stratul” (cu virgula sau punctul zecimal); calculul e adus la primul clic
 * (`reliefForma.ts`, workerul reliefului), iar forma nouă trece prin registru (`document.forma`, un pas de anulare).
 *
 * Cu un text printre vectori, secțiunea e „Relief din text” (ADR 0325 §3, felia 19.1↑e): aceleași profiluri, cu Rotunjit
 * implicit și raza din grosime (jumătate din grosimea cea mai mare a literei, dată de worker); un text cu un font cu o singură
 * linie n-are regiune, deci se refuză, cu motivul spus. Stratul poartă numele textului.
 */
import { useState, type ReactNode } from 'react';
import { t } from '../i18n/t.ts';
import { MODURI_RELIEF, type Document, type FormaRelief, type ModRelief } from '../model/document.ts';
import type { RezultatActiune } from '../ui/actiuni.ts';
import { textNumar } from '../ui/numar.ts';
import { useLimba } from '../ui/useLimba.ts';
import { CampuriProfilForm, parametriDin, type CampuriProfil } from './campuriProfil.tsx';

/**
 * Câmpurile scrise de om, ținute cât stă modulul încărcat: un strat următor pornește de la cele de dinainte. Relieful din text
 * (ADR 0325 §3, felia 19.1↑e) le are pe ale lui, cu profilul implicit Rotunjit și raza din grosime (răspunsul 4a).
 */
type Campuri = CampuriProfil & { readonly mod: ModRelief; readonly razaGrosime: boolean };
let tinute: Campuri = { profil: 'cupola', inaltime: '5', unghi: '45', raza: '3', start: '0', limita: '', scara: '1', mod: 'aduna', razaGrosime: false };
let tinuteText: Campuri = { profil: 'rotunjit', inaltime: '2', unghi: '45', raza: '1', start: '0', limita: '', scara: '1', mod: 'aduna', razaGrosime: true };

/** Numele stratului unui text: textul, scurtat la 40 de caractere. */
const numeText = (s: string): string => (s.length > 40 ? `${s.slice(0, 39)}…` : s);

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
  /** Textele printre cele alese (relieful din text), cele cu un font cu o singură linie și textul, când e unul singur. */
  readonly texte: number;
  readonly linie: number;
  readonly numeText: string | null;
  readonly dezactivat: boolean;
  readonly titlu?: string;
  /** Forma reliefului acum: un calcul terminat după o schimbare a lui nu scrie peste ea. */
  readonly formaAcum: () => FormaRelief | undefined;
  readonly onAplica: (f: FormaRelief) => RezultatActiune;
};

export function StratFormaRelief({
  cheie, doc, idFoaie, alese, instanta, nod, inchise, deschise, texte, linie, numeText: textAles, dezactivat, titlu, formaAcum, onAplica,
}: Props): ReactNode {
  const limba = useLimba();
  const [forma, setForma] = useState<Campuri>(tinute);
  const [text, setText] = useState<Campuri>(tinuteText);
  const [stare, setStare] = useState<{ readonly cheie: string; readonly stare: Stare; readonly text?: string } | null>(null);
  // Cu un text printre vectori (ADR 0325 §3), secțiunea e „Relief din text”, cu câmpurile ei.
  const eText = texte > 0, c = eText ? text : forma;
  const schimba = (x: Partial<Campuri>): void => {
    const n = { ...c, ...x };
    if (eText) { tinuteText = n; setText(n); } else { tinute = n; setForma(n); }
  };
  const oprit = dezactivat || inchise === 0 || linie > 0 || (stare?.cheie === cheie && stare.stare === 'lucru');
  const fa = (): void => {
    const dinGrosime = eText && c.razaGrosime && c.profil === 'rotunjit';
    const p = parametriDin(c, dinGrosime);
    if ('camp' in p) { setStare({ cheie, stare: 'camp', text: t(p.motiv, { camp: p.camp }) }); return; }
    const vechi = formaAcum();
    setStare({ cheie, stare: 'lucru' });
    const nume = eText ? (textAles ? numeText(textAles) : t('prop.relief.text')) : t(`prop.relief.forma.profil.${c.profil}`);
    import('./reliefForma.ts').then((m) => m.stratDinForma(doc, idFoaie, instanta, nod, alese, p, c.mod, nume, dinGrosime)).then((r) => {
      if (!r.ok) { setStare({ cheie, stare: r.fel === 'forma' ? 'gol' : r.fel }); return; }
      if (formaAcum() !== vechi) { setStare({ cheie, stare: 'schimbat' }); return; }
      const a = onAplica(r.forma);
      if (!a.ok) { setStare({ cheie, stare: 'refuz', text: t(a.motiv) }); return; }
      const ok = r.raza !== undefined
        ? t('prop.relief.text.ok', { nume, raza: textNumar(Math.round(r.raza * 1000) / 1000, limba === 'ro') })
        : t('prop.relief.forma.ok', { nume });
      setStare({ cheie, stare: 'ok', text: ok });
    }, () => { setStare({ cheie, stare: 'eroare' }); });
  };
  const s = stare?.cheie === cheie ? stare : null;
  return (
    <section data-testid="prop-relief-forma" className="prop-relief-forma" data-text={eText ? 'da' : undefined}>
      <h3>{t(eText ? 'prop.relief.text' : 'prop.relief.forma')}</h3>
      {linie > 0 ? <p className="camp-motiv" data-testid="relief-text-linie">{t('prop.relief.text.linie')}</p> : (
        <p className={inchise > 0 ? 'prop-nota-piesa' : 'camp-motiv'} data-testid="relief-forma-alese">
          {inchise > 0 ? t('prop.relief.forma.alese', { n: inchise }) : t('prop.relief.forma.fara-forme')}
          {deschise > 0 && ` ${t('prop.relief.forma.deschise', { n: deschise })}`}
        </p>
      )}
      <CampuriProfilForm c={c} schimba={schimba} prefix="relief-forma" dezactivat={dezactivat} titlu={titlu}
        grosime={eText ? { bifat: c.razaGrosime, schimba: (b) => { schimba({ razaGrosime: b }); } } : undefined} />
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
