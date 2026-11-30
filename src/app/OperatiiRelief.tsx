/**
 * „Operațiile pe strat” în secțiunea Relieful (ADR 0325 §4, răspunsul 2a, feliile 19.1↑f și 19.1↑g): pe un strat al reliefului
 * ales (implicit cel de sus), scalarea înălțimii, negativul, limita, planul înclinat (adunat sau în locul valorilor, prin unghi și
 * direcție, cu înălțimea la centrul reliefului, ori prin trei puncte de pe foaie), netezirea (raza, de câte ori, golul umplut sau
 * nu: implicit umplut pe un strat care adună sau scade, altfel gol), îngroșarea sau subțierea cu o sferă și pantele pereților
 * (19.1↑h-1: unghiul față de verticală, golul ca la netezire). Câmpurile se citesc
 * la „Aplică” (cu virgula sau punctul zecimal), cu greșeala spusă înaintea calculului. Un strat cu rețetă devine copt, spus înainte. Calculul e adus la
 * primul clic (`reliefOperatii.ts`, workerul reliefului), iar forma nouă trece prin registru (un pas de anulare).
 */
import { useState, type ReactNode } from 'react';
import { t, type CheieSimpla } from '../i18n/t.ts';
import type { Document, FormaRelief, ModRelief } from '../model/document.ts';
import type { OperatieAleasa, PunctPlan } from '../relief/operatii.ts';
import { ORI_MAXIM } from '../relief/vecinatate.ts';
import type { RezultatActiune } from '../ui/actiuni.ts';
import { citesteNumar } from '../ui/numar.ts';

const FELURI = ['scara', 'negativ', 'limita', 'plan', 'netezire', 'offset', 'panta'] as const;
type Fel = (typeof FELURI)[number];
type Prin = 'unghi' | 'puncte';
type Gol = 'umple' | 'ramane';
type Sens = 'ingroasa' | 'subtiaza';
/** Golul netezirii, cât omul n-a ales: pe un strat care adună sau scade, golul e totuna cu 0, deci se umple. */
const golImplicit = (mod: ModRelief | undefined): Gol => (mod === 'aduna' || mod === 'scade' ? 'umple' : 'ramane');
const AXE = ['x', 'y', 'z'] as const;

/** Câmpurile scrise de om, ținute cât stă modulul încărcat. */
type Campuri = {
  readonly fel: Fel; readonly k: string; readonly sus: string; readonly jos: string;
  readonly prin: Prin; readonly unghi: string; readonly directie: string; readonly z0: string; readonly inlocuieste: boolean;
  /** P1…P3, câte x, y, z. */
  readonly puncte: readonly string[];
  /** Netezirea; `gol` null: după modul stratului (`golImplicit`). */
  readonly raza: string; readonly ori: string; readonly gol: Gol | null;
  /** Îngroșarea sau subțierea. */
  readonly sens: Sens; readonly distanta: string;
  /** Pantele pereților: unghiul față de verticală (golul, comun cu netezirea). */
  readonly unghiPanta: string;
};
let tinute: Campuri = {
  fel: 'scara', k: '2', sus: '', jos: '', prin: 'unghi', unghi: '5', directie: '0', z0: '0', inlocuieste: false, puncte: Array<string>(9).fill(''),
  raza: '1', ori: '1', gol: null, sens: 'ingroasa', distanta: '1', unghiPanta: '5',
};

type Stare = 'lucru' | 'ok' | 'acelasi' | 'plan' | 'lipsa' | 'refuz' | 'gol' | 'eroare' | 'schimbat' | 'camp';

type Props = {
  readonly cheie: string;
  readonly doc: Document;
  readonly idFoaie: string | undefined;
  readonly instanta: string;
  readonly nod: string;
  readonly forma: FormaRelief;
  readonly dezactivat: boolean;
  readonly titlu?: string;
  readonly formaAcum: () => FormaRelief | undefined;
  readonly onAplica: (f: FormaRelief) => RezultatActiune;
};

/** Operația aleasă, din câmpuri (golul netezirii după `mod`, modul stratului, cât omul n-a ales), sau câmpul greșit. */
function alegere(c: Campuri, mod: ModRelief | undefined): OperatieAleasa | { readonly camp: string; readonly motiv: CheieSimpla } {
  const numar = (s: string, eticheta: CheieSimpla, semn = true): number | { readonly camp: string; readonly motiv: CheieSimpla } => {
    const x = citesteNumar(s, semn);
    return x === null ? { camp: t(eticheta), motiv: 'prop.relief.forma.camp' } : x;
  };
  const pozitiv = (s: string, eticheta: CheieSimpla): number | { readonly camp: string; readonly motiv: CheieSimpla } => {
    const x = numar(s, eticheta, false);
    return typeof x !== 'number' || x > 0 ? x : { camp: t(eticheta), motiv: 'prop.relief.forma.pozitiv' };
  };
  switch (c.fel) {
    case 'scara': {
      const k = numar(c.k, 'prop.relief.op.k', false);
      if (typeof k !== 'number') return k;
      return k > 0 ? { fel: 'scara', k } : { camp: t('prop.relief.op.k'), motiv: 'prop.relief.forma.pozitiv' };
    }
    case 'negativ': return { fel: 'negativ' };
    case 'netezire': {
      const raza = pozitiv(c.raza, 'prop.relief.op.raza');
      if (typeof raza !== 'number') return raza;
      const ori = citesteNumar(c.ori);
      if (ori === null || !Number.isInteger(ori) || ori < 1 || ori > ORI_MAXIM) return { camp: t('prop.relief.op.ori'), motiv: 'prop.relief.op.ori.motiv' };
      return { fel: 'netezire', raza, ori, umple: (c.gol ?? golImplicit(mod)) === 'umple' };
    }
    case 'offset': {
      const d = pozitiv(c.distanta, 'prop.relief.op.distanta');
      if (typeof d !== 'number') return d;
      return { fel: 'offset', r: c.sens === 'ingroasa' ? d : -d };
    }
    case 'panta': {
      const a = pozitiv(c.unghiPanta, 'prop.relief.op.unghiPanta');
      if (typeof a !== 'number') return a;
      if (!(a < 90)) return { camp: t('prop.relief.op.unghiPanta'), motiv: 'prop.relief.op.unghi.motiv' };
      return { fel: 'panta', unghi: a, umple: (c.gol ?? golImplicit(mod)) === 'umple' };
    }
    case 'limita': {
      let sus: number | undefined, jos: number | undefined;
      if (c.sus.trim() !== '') { const x = numar(c.sus, 'prop.relief.op.sus'); if (typeof x !== 'number') return x; sus = x; }
      if (c.jos.trim() !== '') { const x = numar(c.jos, 'prop.relief.op.jos'); if (typeof x !== 'number') return x; jos = x; }
      if (sus === undefined && jos === undefined) return { camp: t('prop.relief.op.sus'), motiv: 'prop.relief.op.limita.goala' };
      if (sus !== undefined && jos !== undefined && jos > sus) return { camp: t('prop.relief.op.jos'), motiv: 'prop.relief.op.limita.ordine' };
      return { fel: 'limita', ...(sus !== undefined ? { sus } : {}), ...(jos !== undefined ? { jos } : {}) };
    }
    case 'plan': {
      if (c.prin === 'unghi') {
        const unghi = numar(c.unghi, 'prop.relief.op.unghi', false);
        if (typeof unghi !== 'number') return unghi;
        if (!(unghi < 90)) return { camp: t('prop.relief.op.unghi'), motiv: 'prop.relief.op.unghi.motiv' };
        const directie = numar(c.directie, 'prop.relief.op.directie');
        if (typeof directie !== 'number') return directie;
        const z0 = numar(c.z0, 'prop.relief.op.z0');
        if (typeof z0 !== 'number') return z0;
        return { fel: 'plan-unghi', unghi, directie, z0, inlocuieste: c.inlocuieste };
      }
      const p: PunctPlan[] = [];
      for (let i = 0; i < 3; i++) {
        const v: number[] = [];
        for (let a = 0; a < 3; a++) {
          const x = citesteNumar(c.puncte[i * 3 + a] ?? '', true);
          if (x === null) return { camp: t('prop.relief.op.punct', { n: i + 1, axa: AXE[a]!.toUpperCase() }), motiv: 'prop.relief.forma.camp' };
          v.push(x);
        }
        p.push({ x: v[0]!, y: v[1]!, z: v[2]! });
      }
      return { fel: 'plan-puncte', puncte: [p[0]!, p[1]!, p[2]!], inlocuieste: c.inlocuieste };
    }
  }
}

export function OperatiiRelief({ cheie, doc, idFoaie, instanta, nod, forma: f, dezactivat, titlu, formaAcum, onAplica }: Props): ReactNode {
  const sus = [...f.straturi].reverse();
  // Stratul ales de om; cât n-a ales, cel de sus (și după ce un strat nou se pune deasupra).
  const [ales, setAles] = useState<string | null>(null);
  const [c, setC] = useState<Campuri>(tinute);
  const [stare, setStare] = useState<{ readonly cheie: string; readonly stare: Stare; readonly text?: string } | null>(null);
  const schimba = (x: Partial<Campuri>): void => { const n = { ...c, ...x }; tinute = n; setC(n); };
  const strat = (ales !== null ? f.straturi.find((x) => x.id === ales) : undefined) ?? sus[0];
  const nume = strat ? strat.nume ?? strat.id : '';
  const oprit = dezactivat || !strat || (stare?.cheie === cheie && stare.stare === 'lucru');
  const titluP = titlu ? { title: titlu } : {};
  const aplica = (): void => {
    if (!strat) return;
    const o = alegere(c, strat.mod);
    if ('camp' in o) { setStare({ cheie, stare: 'camp', text: t(o.motiv, { camp: o.camp, max: ORI_MAXIM }) }); return; }
    const vechi = formaAcum();
    setStare({ cheie, stare: 'lucru' });
    import('./reliefOperatii.ts').then((m) => m.operatiePeRelief(doc, idFoaie, instanta, nod, strat.id, o)).then((r) => {
      if (!r.ok) { setStare({ cheie, stare: r.fel, ...(r.fel === 'refuz' && r.motiv ? { text: t('prop.relief.op.refuz', { motiv: r.motiv }) } : {}) }); return; }
      if (!r.forma) { setStare({ cheie, stare: 'acelasi' }); return; }
      if (formaAcum() !== vechi) { setStare({ cheie, stare: 'schimbat' }); return; }
      const a = onAplica(r.forma);
      setStare(a.ok ? { cheie, stare: 'ok', text: t('prop.relief.op.ok', { nume }) } : { cheie, stare: 'refuz', text: t(a.motiv) });
    }, () => { setStare({ cheie, stare: 'eroare' }); });
  };
  const camp = (cheieCamp: 'k' | 'sus' | 'jos' | 'unghi' | 'directie' | 'z0' | 'raza' | 'ori' | 'distanta' | 'unghiPanta'): ReactNode => (
    <label key={cheieCamp}>
      {t(`prop.relief.op.${cheieCamp}`)}
      <input type="text" inputMode={cheieCamp === 'ori' ? 'numeric' : 'decimal'} autoComplete="off" data-camp={`relief-op-${cheieCamp}`} value={c[cheieCamp]} disabled={dezactivat}
        {...titluP} onChange={(e) => { schimba({ [cheieCamp]: e.target.value }); }} />
    </label>
  );
  const s = stare?.cheie === cheie ? stare : null;
  return (
    <section data-testid="prop-relief-operatii" className="prop-relief-forma">
      <h3>{t('prop.relief.op')}</h3>
      <label>
        {t('prop.relief.zero.strat')}
        <select data-camp="relief-op-strat" value={strat?.id ?? ''} disabled={dezactivat} {...titluP} onChange={(e) => { setAles(e.target.value); }}>
          {sus.map((x) => <option key={x.id} value={x.id}>{x.nume ?? x.id}</option>)}
        </select>
      </label>
      <label>
        {t('prop.relief.op.fel')}
        <select data-camp="relief-op-fel" value={c.fel} disabled={dezactivat} {...titluP}
          onChange={(e) => { const v = e.target.value; if ((FELURI as readonly string[]).includes(v)) schimba({ fel: v as Fel }); }}>
          {FELURI.map((x) => <option key={x} value={x}>{t(`prop.relief.op.fel.${x}`)}</option>)}
        </select>
      </label>
      {c.fel === 'scara' && camp('k')}
      {c.fel === 'limita' && <>{camp('sus')}{camp('jos')}</>}
      {c.fel === 'plan' && (
        <>
          <label>
            {t('prop.relief.op.prin')}
            <select data-camp="relief-op-prin" value={c.prin} disabled={dezactivat} {...titluP}
              onChange={(e) => { if (e.target.value === 'unghi' || e.target.value === 'puncte') schimba({ prin: e.target.value }); }}>
              <option value="unghi">{t('prop.relief.op.prin.unghi')}</option>
              <option value="puncte">{t('prop.relief.op.prin.puncte')}</option>
            </select>
          </label>
          {c.prin === 'unghi' ? <>{camp('unghi')}{camp('directie')}{camp('z0')}</> : (
            [0, 1, 2].map((i) => AXE.map((a, j) => (
              <label key={`${i}${a}`}>
                {t('prop.relief.op.punct', { n: i + 1, axa: a.toUpperCase() })}
                <input type="text" inputMode="decimal" autoComplete="off" data-camp={`relief-op-p${i + 1}-${a}`} value={c.puncte[i * 3 + j] ?? ''}
                  disabled={dezactivat} {...titluP}
                  onChange={(e) => { const p = [...c.puncte]; p[i * 3 + j] = e.target.value; schimba({ puncte: p }); }} />
              </label>
            )))
          )}
          <label className="prop-bifa">
            <input type="checkbox" data-camp="relief-op-inlocuieste" checked={c.inlocuieste} disabled={dezactivat} {...titluP}
              onChange={(e) => { schimba({ inlocuieste: e.target.checked }); }} />
            {t('prop.relief.op.inlocuieste')}
          </label>
        </>
      )}
      {(c.fel === 'netezire' || c.fel === 'panta') && (
        <>
          {c.fel === 'netezire' ? <>{camp('raza')}{camp('ori')}</> : camp('unghiPanta')}
          <label>
            {t('prop.relief.op.golul')}
            <select data-camp="relief-op-gol" value={c.gol ?? golImplicit(strat?.mod)} disabled={dezactivat} {...titluP}
              onChange={(e) => { if (e.target.value === 'umple' || e.target.value === 'ramane') schimba({ gol: e.target.value }); }}>
              <option value="umple">{t('prop.relief.op.golul.umple')}</option>
              <option value="ramane">{t('prop.relief.op.golul.ramane')}</option>
            </select>
          </label>
          <p className="prop-nota-piesa" data-testid="relief-op-nota">{t(c.fel === 'netezire' ? 'prop.relief.op.netezire.nota' : 'prop.relief.op.panta.nota')}</p>
        </>
      )}
      {c.fel === 'offset' && (
        <>
          <label>
            {t('prop.relief.op.sens')}
            <select data-camp="relief-op-sens" value={c.sens} disabled={dezactivat} {...titluP}
              onChange={(e) => { if (e.target.value === 'ingroasa' || e.target.value === 'subtiaza') schimba({ sens: e.target.value }); }}>
              <option value="ingroasa">{t('prop.relief.op.sens.ingroasa')}</option>
              <option value="subtiaza">{t('prop.relief.op.sens.subtiaza')}</option>
            </select>
          </label>
          {camp('distanta')}
          <p className="prop-nota-piesa" data-testid="relief-op-nota">{t('prop.relief.op.offset.nota')}</p>
        </>
      )}
      {strat?.reteta && <p className="prop-nota-piesa" data-testid="relief-op-copt">{t('prop.relief.zero.copt', { nume })}</p>}
      <div className="prop-butoane">
        <button type="button" data-buton="relief-op-aplica" disabled={oprit} {...titluP} onClick={aplica}>{t('prop.relief.op.aplica')}</button>
      </div>
      {s && (
        <p className={s.stare === 'lucru' || s.stare === 'ok' || s.stare === 'acelasi' ? 'prop-nota-piesa' : 'camp-motiv'} role="status"
          data-testid="relief-op-stare" data-stare={s.stare}>
          {s.text ?? t(`prop.relief.op.${s.stare as Exclude<Stare, 'ok' | 'refuz' | 'camp'>}`)}
        </p>
      )}
    </section>
  );
}
