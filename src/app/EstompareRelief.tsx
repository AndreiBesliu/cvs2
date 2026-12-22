/**
 * „Estomparea” în panoul Proprietăți (ADR 0325 §5, felia 19.1↑h-2): o mască în modul „înmulțește”, pusă chiar deasupra unui strat
 * al reliefului ales (implicit cel de sus), care coboară lin compusul de sub ea spre planul zero. Liniară (întreg în primul
 * punct, șters în al doilea), radială (întreg în centru, până la raza plină; șters la rază) sau între contururi (întreg pe
 * vectorii aleși alături, șters pe ultimul ales). Un reper nescris ia valoarea implicită din chenarul reliefului. Calculul e
 * adus la primul clic (`reliefEstompare.ts`, workerul reliefului); forma nouă trece prin registru (un pas de anulare).
 */
import { useState, type ReactNode } from 'react';
import { t, type CheieSimpla } from '../i18n/t.ts';
import type { Document, FormaRelief } from '../model/document.ts';
import type { PunctFoaie } from '../relief/estompare.ts';
import type { RezultatActiune } from '../ui/actiuni.ts';
import { citesteNumar } from '../ui/numar.ts';
import type { AlegereEstompare } from './reliefEstompare.ts';

const FELURI = ['liniara', 'radiala', 'contururi'] as const;
type Fel = (typeof FELURI)[number];
const CAMPURI = ['ax', 'ay', 'bx', 'by', 'cx', 'cy', 'plina', 'raza'] as const;
type Camp = (typeof CAMPURI)[number];

/** Câmpurile scrise de om, ținute cât stă modulul încărcat. */
type Campuri = { readonly fel: Fel; readonly intoarce: boolean } & { readonly [k in Camp]: string };
let tinute: Campuri = { fel: 'liniara', intoarce: false, ax: '', ay: '', bx: '', by: '', cx: '', cy: '', plina: '0', raza: '' };

type Stare = 'lucru' | 'ok' | 'plin' | 'contururi' | 'neuniform' | 'forma' | 'eroare' | 'schimbat' | 'camp' | 'refuz';
type Gresit = { readonly camp: string; readonly motiv: CheieSimpla };

type Props = {
  readonly cheie: string;
  readonly doc: Document;
  readonly idFoaie: string | undefined;
  readonly alese: readonly string[];
  readonly instanta: string;
  readonly nod: string;
  readonly forma: FormaRelief;
  readonly dezactivat: boolean;
  readonly titlu?: string;
  readonly formaAcum: () => FormaRelief | undefined;
  readonly onAplica: (f: FormaRelief) => RezultatActiune;
};

/** Ce alege omul, din câmpuri (un punct: amândouă coordonatele sau niciuna), sau câmpul greșit. */
function alegere(c: Campuri): AlegereEstompare | Gresit {
  const punct = (x: Camp, y: Camp): PunctFoaie | undefined | Gresit => {
    if (c[x].trim() === '' && c[y].trim() === '') return undefined;
    const a = citesteNumar(c[x], true), b = citesteNumar(c[y], true);
    if (a === null) return { camp: t(`prop.relief.est.${x}`), motiv: 'prop.relief.forma.camp' };
    if (b === null) return { camp: t(`prop.relief.est.${y}`), motiv: 'prop.relief.forma.camp' };
    return { x: a, y: b };
  };
  const gresit = (p: unknown): p is Gresit => typeof p === 'object' && p !== null && 'motiv' in p;
  if (c.fel === 'contururi') return { fel: 'contururi', intoarce: c.intoarce };
  if (c.fel === 'liniara') {
    const a = punct('ax', 'ay'), b = punct('bx', 'by');
    if (gresit(a)) return a;
    if (gresit(b)) return b;
    return { fel: 'liniara', ...(a ? { a } : {}), ...(b ? { b } : {}), intoarce: c.intoarce };
  }
  const centru = punct('cx', 'cy');
  if (gresit(centru)) return centru;
  const plina = citesteNumar(c.plina);
  if (plina === null) return { camp: t('prop.relief.est.plina'), motiv: 'prop.relief.forma.camp' };
  let raza: number | undefined;
  if (c.raza.trim() !== '') {
    const r = citesteNumar(c.raza);
    if (r === null || !(r > plina)) return { camp: t('prop.relief.est.raza'), motiv: 'prop.relief.est.raza.motiv' };
    raza = r;
  }
  return { fel: 'radiala', ...(centru ? { centru } : {}), plina, ...(raza !== undefined ? { raza } : {}), intoarce: c.intoarce };
}

export function EstompareRelief({ cheie, doc, idFoaie, alese, instanta, nod, forma: f, dezactivat, titlu, formaAcum, onAplica }: Props): ReactNode {
  const sus = [...f.straturi].reverse();
  const [ales, setAles] = useState<string | null>(null);
  const [c, setC] = useState<Campuri>(tinute);
  const [stare, setStare] = useState<{ readonly cheie: string; readonly stare: Stare; readonly text?: string } | null>(null);
  const schimba = (x: Partial<Campuri>): void => { const n = { ...c, ...x }; tinute = n; setC(n); };
  const strat = (ales !== null ? f.straturi.find((x) => x.id === ales) : undefined) ?? sus[0];
  const vectori = alese.filter((id) => id !== instanta).length;
  const oprit = dezactivat || !strat || (c.fel === 'contururi' && vectori < 2) || (stare?.cheie === cheie && stare.stare === 'lucru');
  const titluP = titlu ? { title: titlu } : {};
  const aplica = (): void => {
    if (!strat) return;
    const o = alegere(c);
    if ('motiv' in o) { setStare({ cheie, stare: 'camp', text: t(o.motiv, { camp: o.camp }) }); return; }
    const vechi = formaAcum(), nume = strat.nume ?? strat.id, numeMasca = t('prop.relief.est.nume');
    setStare({ cheie, stare: 'lucru' });
    import('./reliefEstompare.ts').then((m) => m.estompeazaRelief(doc, idFoaie, instanta, nod, alese, strat.id, o, numeMasca)).then((r) => {
      if (!r.ok) { setStare({ cheie, stare: r.fel, ...(r.fel === 'forma' && r.motiv ? { text: t('prop.relief.est.refuz', { motiv: r.motiv }) } : {}) }); return; }
      if (formaAcum() !== vechi) { setStare({ cheie, stare: 'schimbat' }); return; }
      const a = onAplica(r.forma);
      setStare(a.ok ? { cheie, stare: 'ok', text: t('prop.relief.est.ok', { nume }) } : { cheie, stare: 'refuz', text: t(a.motiv) });
    }, () => { setStare({ cheie, stare: 'eroare' }); });
  };
  // Câmpurile scrise ca uniune, ca numele lor să intre în catalogul controalelor (ADR 0262, felia 10.9↑f).
  const camp = (k: 'ax' | 'ay' | 'bx' | 'by' | 'cx' | 'cy' | 'plina' | 'raza'): ReactNode => (
    <label key={k}>
      {t(`prop.relief.est.${k}`)}
      <input type="text" inputMode="decimal" autoComplete="off" data-camp={`relief-est-${k}`} value={c[k]} disabled={dezactivat}
        placeholder={k === 'plina' ? '' : t('prop.relief.est.implicit')} {...titluP} onChange={(e) => { schimba({ [k]: e.target.value }); }} />
    </label>
  );
  const s = stare?.cheie === cheie ? stare : null;
  return (
    <section data-testid="prop-relief-estompare" className="prop-relief-forma">
      <h3>{t('prop.relief.est')}</h3>
      <label>
        {t('prop.relief.est.strat')}
        <select data-camp="relief-est-strat" value={strat?.id ?? ''} disabled={dezactivat} {...titluP} onChange={(e) => { setAles(e.target.value); }}>
          {sus.map((x) => <option key={x.id} value={x.id}>{x.nume ?? x.id}</option>)}
        </select>
      </label>
      <label>
        {t('prop.relief.est.fel')}
        <select data-camp="relief-est-fel" value={c.fel} disabled={dezactivat} {...titluP}
          onChange={(e) => { const v = e.target.value; if ((FELURI as readonly string[]).includes(v)) schimba({ fel: v as Fel }); }}>
          {FELURI.map((x) => <option key={x} value={x}>{t(`prop.relief.est.fel.${x}`)}</option>)}
        </select>
      </label>
      {c.fel === 'liniara' && <>{camp('ax')}{camp('ay')}{camp('bx')}{camp('by')}</>}
      {c.fel === 'radiala' && <>{camp('cx')}{camp('cy')}{camp('plina')}{camp('raza')}</>}
      {c.fel === 'contururi' && (
        <p className="prop-nota-piesa" data-testid="relief-est-contururi">{t('prop.relief.est.contururi.nota', { n: vectori })}</p>
      )}
      <label className="prop-bifa">
        <input type="checkbox" data-camp="relief-est-intoarce" checked={c.intoarce} disabled={dezactivat} {...titluP}
          onChange={(e) => { schimba({ intoarce: e.target.checked }); }} />
        {t('prop.relief.est.intoarce')}
      </label>
      <div className="prop-butoane">
        <button type="button" data-buton="relief-est-aplica" disabled={oprit} {...titluP} onClick={aplica}>{t('prop.relief.est.aplica')}</button>
      </div>
      {s && (
        <p className={s.stare === 'lucru' || s.stare === 'ok' ? 'prop-nota-piesa' : 'camp-motiv'} role="status" data-testid="relief-est-stare" data-stare={s.stare}>
          {s.text ?? t(`prop.relief.est.${s.stare as Exclude<Stare, 'ok' | 'camp' | 'refuz'>}`)}
        </p>
      )}
    </section>
  );
}
