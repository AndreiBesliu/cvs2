/**
 * Fereastra Setări (ADR 0330 §6, felia 10.4↑a-3): setările generale ale aplicației, pe secțiuni; acum una singură, Cotele.
 * Se deschide din meniul contului („Setări…”), din paletă (`vedere.setari`), cu Ctrl+, și din ⚙ al uneltei Cote. Fiecare
 * schimbare se aplică pe loc, tuturor cotelor, și se ține în browser (`setariCote.ts`); nu e nimic de păstrat sau de anulat,
 * deci fereastra are doar Închide (și Escape). Fiecare grup are „Înapoi la implicit”, fiecare setare o frază scurtă, iar sus
 * stă cota de probă, desenată cu setările de acum (aceeași geometrie ca pe pânză, `desenCota.ts`).
 *
 * Un număr se scrie cu virgulă sau cu punct; unul greșit sau în afara marginilor rămâne în câmp, spus, și nu se ține.
 * Vine la cerere, cu mesajele editării (`editare`).
 */
import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react';
import { useEscapeFereastra } from '../ui/escapeFereastra.ts';
import '../i18n/editare.ts';
import { mesajeGata } from '../i18n/laCerere.ts';
import { t, type CheieSimpla } from '../i18n/t.ts';
import type { Punct } from '../geom/conturBaza.ts';
import { caleArc, cifraCota, desenCota, FELURI_CAPAT, LINII_RAZEI, LOCURI_CIFRA, type DesenCota } from '../model/desenCota.ts';
import type { Cota } from '../model/document.ts';
import { citesteNumar, textNumar } from '../ui/numar.ts';
import { useLimba } from '../ui/useLimba.ts';
import {
  eImplicit, FELURI_LIPIRE, formatCote, FRACTII_COTE, grupImplicit, GRUPURI_COTE, MARGINI, numeStratBun, PREFIX_MAXIM, schimbaSetariCote, STRAT_MAXIM, stilCote, UNITATI_COTE,
  useSetariCote, type GrupCote, type SetariCote,
} from './setariCote.ts';
import './setari.css';
import type { Config } from './config.ts';
import { useContTinut } from './dreptCont.ts';
import {
  CATEGORII_BARA, CULORI_BARA, SETARI_BARA_IMPLICITE, TARII_BARA, eImplicitBara, schimbaSetariBara, useSetariBara, type CuloareBara,
} from './setariBara.ts';
import { schimbaSetariPanza, useSetariPanza } from './setariPanza.ts';
import { burghiuNou, schimbaBanca, useBanca } from './setariBanca.ts';
import { schimbaMandrina, useMandrina } from './setariMandrina.ts';
import { eMasinaImplicita, MASINA_IMPLICITA, POSTURI_MASINA, schimbaMasinaMea, useMasinaMea, type AerMasina, type MasinaMea } from './masinaMea.ts';
import { masinaPentruExtensii, type RezultatMasina } from './lucrare.ts';
import type { MotivCitire } from './masinaExtensii.ts';
import { PARCARE_MAXIMA, Z_SIGUR_MAXIM, Z_SIGUR_MINIM } from '../cam/regimExport.ts';
import { SUPRACURSA_MAXIMA } from '../cam/supracursaMaxima.ts';
import { ORIGINI, type OrigineXY } from '../ir/montaj.ts';
import { eMandrinaImplicita, MANDRINA_IMPLICITA, MARGINI_MANDRINA, type FelMandrina, type SetariMandrina } from '../model/mandrina.ts';
import { codBancaBun, MARGINI_BANCA, problemeBanca, type BancaBurghie, type BurghiuBanca, type CampBurghiu } from '../model/bancaBurghie.ts';

/** Mesajele modulului, ca date (ADR 0086): cine îl încarcă le așteaptă (`cuMesaje`). */
export const mesaje = mesajeGata();
mesaje.catch(() => undefined);

/** Secțiunile ferestrei, în ordine; o secțiune nouă (lipirea, grila, colțurile, ADR 0330 §6) se adaugă aici. */
export const SECTIUNI_SETARI = ['cote', 'panza', 'bara', 'masina', 'banca', 'mandrina'] as const;
export type SectiuneSetari = (typeof SECTIUNI_SETARI)[number];

type Margini = readonly [number, number];

/** Un rând: eticheta, controlul și fraza lui (legată de control, ca descriere). */
function Rand({ id, eticheta, nota, children }: { readonly id: string; readonly eticheta: string; readonly nota?: string; readonly children: ReactNode }): ReactNode {
  return (
    <div className="setari-rand">
      <label htmlFor={id}>{eticheta}</label>
      {children}
      {nota ? <small id={`${id}-nota`}>{nota}</small> : null}
    </div>
  );
}

/** Un număr în margini: scris liber, ținut la Enter sau la ieșirea din câmp, dacă e bun; altfel spus lângă el. */
function CampNumar({ id, setare, eticheta, nota, valoare, margini, la, virgula }: {
  readonly id: string; readonly setare: string; readonly eticheta: string; readonly nota?: string; readonly valoare: number;
  readonly margini: Margini; readonly la: (v: number) => void; readonly virgula: boolean;
}): ReactNode {
  const [text, setText] = useState<string | null>(null);
  const [gresit, setGresit] = useState(false);
  const ia = (): void => {
    if (text === null) return;
    // Cu margini negative (decalajul băncii de burghie, parcarea din Mașina mea), și cu semn (felia 28.9↑c).
    const v = citesteNumar(text, margini[0] < 0);
    if (v === null || v < margini[0] || v > margini[1]) {
      setGresit(true);
      return;
    }
    setGresit(false);
    setText(null);
    if (v !== valoare) la(v);
  };
  const descriere = [nota ? `${id}-nota` : '', gresit ? `${id}-gresit` : ''].filter(Boolean).join(' ');
  return (
    <Rand id={id} eticheta={eticheta} {...(nota ? { nota } : {})}>
      <input id={id} type="text" inputMode="decimal" autoComplete="off" spellCheck={false} data-setare={setare}
        value={text ?? textNumar(valoare, virgula)} aria-invalid={gresit} aria-describedby={descriere || undefined}
        onChange={(e) => { setText(e.target.value); setGresit(false); }} onBlur={ia}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); ia(); } }} />
      {gresit ? (
        <small id={`${id}-gresit`} className="setari-gresit" role="alert">
          {t('setari.gresit', { min: textNumar(margini[0], virgula), max: textNumar(margini[1], virgula) })}
        </small>
      ) : null}
    </Rand>
  );
}

/** Un text scurt (prefixul razei, al diametrului): ținut la fiecare schimbare, cât are cel mult `maxim` semne. */
function CampText({ id, setare, eticheta, nota, valoare, maxim, la }: {
  readonly id: string; readonly setare: string; readonly eticheta: string; readonly nota?: string; readonly valoare: string;
  readonly maxim: number; readonly la: (v: string) => void;
}): ReactNode {
  return (
    <Rand id={id} eticheta={eticheta} {...(nota ? { nota } : {})}>
      <input id={id} type="text" autoComplete="off" spellCheck={false} data-setare={setare} value={valoare} maxLength={maxim}
        aria-describedby={nota ? `${id}-nota` : undefined} onChange={(e) => { const v = e.currentTarget.value; if ([...v].length <= maxim) la(v); }} />
    </Rand>
  );
}

/**
 * Numele stratului cotelor: ținut la fiecare schimbare cât e bun (`numeStratBun`); altfel textul rămâne în câmp, cu fraza
 * de lângă el, iar setarea își păstrează numele bun de dinainte. La ieșirea din câmp, un nume nebun se întoarce la cel ținut.
 */
function CampStrat({ id, eticheta, nota, valoare, la }: {
  readonly id: string; readonly eticheta: string; readonly nota: string; readonly valoare: string; readonly la: (v: string) => void;
}): ReactNode {
  const [text, setText] = useState<string | null>(null);
  const gresit = text !== null && !numeStratBun(text);
  const descriere = [`${id}-nota`, gresit ? `${id}-gresit` : ''].filter(Boolean).join(' ');
  return (
    <Rand id={id} eticheta={eticheta} nota={nota}>
      <input id={id} type="text" autoComplete="off" spellCheck={false} data-setare="export.strat" value={text ?? valoare} maxLength={STRAT_MAXIM}
        aria-invalid={gresit} aria-describedby={descriere}
        onChange={(e) => { const v = e.currentTarget.value; setText(v); if (numeStratBun(v) && v !== valoare) la(v); }}
        onBlur={() => { setText(null); }} />
      {gresit ? <small id={`${id}-gresit`} className="setari-gresit" role="alert">{t('setari.cote.export.strat.gresit', { nume: valoare })}</small> : null}
    </Rand>
  );
}

/** O alegere dintre câteva valori, ca listă. */
function Alegere<T extends string>({ id, setare, eticheta, nota, valoare, valori, la }: {
  readonly id: string; readonly setare: string; readonly eticheta: string; readonly nota?: string; readonly valoare: T;
  readonly valori: readonly { readonly v: T; readonly text: string }[]; readonly la: (v: T) => void;
}): ReactNode {
  return (
    <Rand id={id} eticheta={eticheta} {...(nota ? { nota } : {})}>
      <select id={id} data-setare={setare} value={valoare} aria-describedby={nota ? `${id}-nota` : undefined}
        onChange={(e) => { const v = valori.find((x) => x.v === e.currentTarget.value); if (v) la(v.v); }}>
        {valori.map((x) => <option key={x.v} value={x.v}>{x.text}</option>)}
      </select>
    </Rand>
  );
}

/** O bifă, cu fraza ei. */
function Bifa({ id, setare, eticheta, nota, valoare, la }: {
  readonly id: string; readonly setare: string; readonly eticheta: string; readonly nota?: string; readonly valoare: boolean; readonly la: (v: boolean) => void;
}): ReactNode {
  return (
    <div className="setari-rand setari-bifa">
      <input id={id} type="checkbox" data-setare={setare} checked={valoare} aria-describedby={nota ? `${id}-nota` : undefined}
        onChange={(e) => { la(e.currentTarget.checked); }} />
      <label htmlFor={id}>{eticheta}</label>
      {nota ? <small id={`${id}-nota`}>{nota}</small> : null}
    </div>
  );
}

/** Un grup de setări, cu titlul și „Înapoi la implicit” (oprit cât grupul are deja implicitele). */
function Grup({ grup, s, children }: { readonly grup: GrupCote; readonly s: SetariCote; readonly children: ReactNode }): ReactNode {
  const titlu = `setari-grup-${grup}`;
  return (
    <section className="setari-grup" aria-labelledby={titlu} data-grup={grup}>
      <header>
        <h4 id={titlu}>{t(`setari.cote.grup.${grup}`)}</h4>
        <button type="button" className="setari-implicit" data-setari-implicit={grup} disabled={eImplicit(s, grup)}
          onClick={() => { schimbaSetariCote(grupImplicit(s, grup)); }}>{t('setari.implicit')}</button>
      </header>
      {children}
    </section>
  );
}

/**
 * Cota de probă: un dreptunghi de 120,5 × 40 mm cu o cotă orizontală deasupra și una verticală la dreapta, un cerc de rază 14
 * cu raza lui și un unghi de 25° sub dreptunghi, desenate cu setările de acum, în mm (viewBox-ul le cuprinde pe toate; liniile
 * au grosimea ecranului, nu a scării).
 */
const L_PROBA = 120.5, H_PROBA = 40;
const CERC_PROBA = { x: L_PROBA + 50, y: 20, r: 14 };
const UNGHI_PROBA = { v: { x: 10, y: -30 }, a: (25 * Math.PI) / 180, l: 55 };
const COTE_PROBA: readonly { readonly cota: Cota; readonly p: readonly Punct[]; readonly v: number }[] = [
  { cota: { id: 'o', fel: 'orizontala', linie: { d: 12 } }, p: [{ x: 0, y: H_PROBA }, { x: L_PROBA, y: H_PROBA }], v: L_PROBA },
  { cota: { id: 'v', fel: 'verticala', linie: { d: -14 } }, p: [{ x: L_PROBA, y: 0 }, { x: L_PROBA, y: H_PROBA }], v: H_PROBA },
  {
    cota: { id: 'r', fel: 'raza', linie: { d: 6 } },
    p: [{ x: CERC_PROBA.x, y: CERC_PROBA.y }, { x: CERC_PROBA.x + CERC_PROBA.r * Math.SQRT1_2, y: CERC_PROBA.y + CERC_PROBA.r * Math.SQRT1_2 }],
    v: CERC_PROBA.r,
  },
  {
    cota: { id: 'u', fel: 'unghi', linie: { d: 40, s1: 1, s2: 1 } },
    p: [UNGHI_PROBA.v, { x: UNGHI_PROBA.v.x + UNGHI_PROBA.l, y: UNGHI_PROBA.v.y },
      { x: UNGHI_PROBA.v.x + UNGHI_PROBA.l * Math.cos(UNGHI_PROBA.a), y: UNGHI_PROBA.v.y + UNGHI_PROBA.l * Math.sin(UNGHI_PROBA.a) }],
    v: 25,
  },
];

function Proba({ s, virgula }: { readonly s: SetariCote; readonly virgula: boolean }): ReactNode {
  const stil = stilCote(s), format = formatCote(s, virgula);
  const L = L_PROBA, H = H_PROBA, C = CERC_PROBA, U = COTE_PROBA[3]?.p ?? [];
  const cote: { readonly dc: DesenCota | null; readonly text: string; readonly fel: string }[] = COTE_PROBA.map((c) => {
    const text = cifraCota(c.cota.fel, c.v, format);
    return { dc: desenCota(c.cota, c.p, stil, text), text, fel: c.cota.fel };
  });
  const puncte: Punct[] = [{ x: 0, y: 0 }, { x: L, y: H }, { x: C.x - C.r, y: C.y - C.r }, { x: C.x + C.r, y: C.y + C.r }, ...U];
  for (const { dc, text } of cote) {
    if (!dc) continue;
    for (const b of [...dc.bucati, ...dc.extensii]) puncte.push(b[0], b[1]);
    for (const a of dc.arce) puncte.push(...[0, 0.5, 1].map((k) => ({ x: a.centru.x + a.raza * Math.cos(a.de + k * a.baleiaj), y: a.centru.y + a.raza * Math.sin(a.de + k * a.baleiaj) })));
    const w = [...text].length * 0.6 * dc.text.inaltime;
    puncte.push({ x: dc.text.p.x - w, y: dc.text.p.y - w }, { x: dc.text.p.x + w, y: dc.text.p.y + w });
  }
  const xs = puncte.map((p) => p.x), ys = puncte.map((p) => p.y);
  const m = 2, x0 = Math.min(...xs) - m, x1 = Math.max(...xs) + m, y0 = Math.min(...ys) - m, y1 = Math.max(...ys) + m;
  const y = (v: number): number => -v;
  return (
    <figure className="setari-proba" data-testid="setari-proba">
      <svg viewBox={`${x0} ${-y1} ${x1 - x0} ${y1 - y0}`} role="img" aria-label={t('setari.proba')}
        style={s.comportament.culoare ? ({ '--cota': s.comportament.culoare } as CSSProperties) : undefined}>
        <rect className="setari-proba-forma" x={0} y={-H} width={L} height={H} vectorEffect="non-scaling-stroke" />
        <circle className="setari-proba-forma" cx={C.x} cy={-C.y} r={C.r} vectorEffect="non-scaling-stroke" />
        <polyline className="setari-proba-forma" points={[U[1], U[0], U[2]].map((q) => (q ? `${q.x},${y(q.y)}` : '')).join(' ')} vectorEffect="non-scaling-stroke" />
        {cote.map(({ dc, text, fel }, k) => dc ? (
          <g key={k} className="setari-proba-cota" data-text={text} data-fel={fel}>
            {[...dc.extensii, ...dc.bucati].map((b, j) => <line key={j} x1={b[0].x} y1={y(b[0].y)} x2={b[1].x} y2={y(b[1].y)} vectorEffect="non-scaling-stroke" />)}
            {dc.arce.map((a, j) => <path key={`a${j}`} d={caleArc(a, (v) => v, y, 1)} vectorEffect="non-scaling-stroke" />)}
            {dc.capete.map((c, j) => c.fel === 'bara'
              ? <line key={`c${j}`} className="setari-proba-bara" x1={c.bucata[0].x} y1={y(c.bucata[0].y)} x2={c.bucata[1].x} y2={y(c.bucata[1].y)} vectorEffect="non-scaling-stroke" />
              : c.fel === 'punct'
                ? <circle key={`c${j}`} className="setari-proba-plin" cx={c.centru.x} cy={y(c.centru.y)} r={c.raza} />
                : <polygon key={`c${j}`} className={c.plina ? 'setari-proba-plin' : 'setari-proba-gol'} points={c.puncte.map((q) => `${q.x},${y(q.y)}`).join(' ')} vectorEffect="non-scaling-stroke" />)}
            <text x={dc.text.p.x} y={y(dc.text.p.y)} fontSize={dc.text.inaltime} textAnchor="middle"
              transform={`rotate(${-dc.text.unghi} ${dc.text.p.x} ${y(dc.text.p.y)})`}>{text}</text>
          </g>
        ) : null)}
      </svg>
      <figcaption>{t('setari.proba')}</figcaption>
    </figure>
  );
}

/** Secțiunea Cotele: cifrele, liniile și capetele, raza și unghiul, comportamentul, lipirea, măsurarea, exportul și raportul foilor (tabelul ADR 0330 §6). */
type ModulSincron = typeof import('./preferinteSincronizare.ts');

/** Starea unei legături cu contul (cotele sau mașina): ce spune rândul ei și câte ciocniri are. */
type StareCont = ReturnType<ModulSincron['useStareSetariCont']>;

/**
 * Rândul stării unei legături cu contul și, la o ciocnire, banda cu cele două alegeri (date de apelant, cu numele lor de
 * control scrise de mână). `laZi`: textul stării „la zi”, al fiecărei legături; celelalte sunt comune.
 */
function ContSetari({ st, id, laZi, butoane }: {
  readonly st: StareCont;
  readonly id: 'cote' | 'masina';
  readonly laZi: string;
  readonly butoane: ReactNode;
}): ReactNode {
  if (st.ciocniri > 0) {
    return (
      <div className="setari-cont setari-cont-ciocnire" role="alert" data-testid={`${id}-cont-ciocnire`}>
        <p>{t('setari.cote.cont.ciocnire', { n: st.ciocniri })}</p>
        <div className="butoane">{butoane}</div>
      </div>
    );
  }
  const fel = st.ruleaza ? 'ruleaza' : st.ultima;
  // O ciocnire aleasă între timp (ciocniri 0) așteaptă trecerea pornită de alegere: nimic de spus până atunci.
  if (fel === null || fel === 'ciocnire') return null;
  return <p className="setari-cont" role="status" data-testid={`${id}-cont-stare`} data-stare={fel}>{fel === 'la-zi' ? laZi : t(`setari.cote.cont.${fel}`)}</p>;
}

/**
 * Setările cotelor în cont (ADR 0330, întrebarea 14a, felia 10.4↑g): rândul stării și, la o ciocnire, banda cu cele două
 * alegeri. Doar cu contul deschis (modulul sincronizării adus).
 */
function ContCote({ m }: { readonly m: ModulSincron }): ReactNode {
  return (
    <ContSetari st={m.useStareSetariCont()} id="cote" laZi={t('setari.cote.cont.la-zi')} butoane={<>
      <button type="button" data-buton="cote-cont-ale-mele" onClick={() => { m.alegeLaCiocnire('aici'); }}>{t('setari.cote.cont.ale-mele')}</button>
      <button type="button" data-buton="cote-cont-din-cont" onClick={() => { m.alegeLaCiocnire('cont'); }}>{t('setari.cote.cont.din-cont')}</button>
    </>} />
  );
}

/** „Mașina mea” în cont (ADR 0295, alegerea 3b, felia 28.9↑e): ca la cote, cu legătura mașinii. */
function ContMasina({ m }: { readonly m: ModulSincron }): ReactNode {
  return (
    <ContSetari st={m.useStareMasinaCont()} id="masina" laZi={t('setari.masina.cont.la-zi')} butoane={<>
      <button type="button" data-buton="masina-cont-ale-mele" onClick={() => { m.alegeLaCiocnireaMasinii('aici'); }}>{t('setari.cote.cont.ale-mele')}</button>
      <button type="button" data-buton="masina-cont-din-cont" onClick={() => { m.alegeLaCiocnireaMasinii('cont'); }}>{t('setari.cote.cont.din-cont')}</button>
    </>} />
  );
}

function SectiuneCote({ s, virgula, sincron }: { readonly s: SetariCote; readonly virgula: boolean; readonly sincron: ModulSincron | null }): ReactNode {
  const id = useId();
  const pune = (n: SetariCote): void => { schimbaSetariCote(n); };
  const cifre = (c: Partial<SetariCote['cifre']>): void => { pune({ ...s, cifre: { ...s.cifre, ...c } }); };
  const linii = (l: Partial<SetariCote['linii']>): void => { pune({ ...s, linii: { ...s.linii, ...l } }); };
  const raza = (r: Partial<SetariCote['raza']>): void => { pune({ ...s, raza: { ...s.raza, ...r } }); };
  const comp = (c: Partial<SetariCote['comportament']>): void => { pune({ ...s, comportament: { ...s.comportament, ...c } }); };
  const lipire = (l: Partial<SetariCote['lipire']>): void => { pune({ ...s, lipire: { ...s.lipire, ...l } }); };
  const masurare = (m: Partial<SetariCote['masurare']>): void => { pune({ ...s, masurare: { ...s.masurare, ...m } }); };
  const exp = (x: Partial<SetariCote['export']>): void => { pune({ ...s, export: { ...s.export, ...x } }); };
  const raport = (x: Partial<SetariCote['raport']>): void => { pune({ ...s, raport: { ...s.raport, ...x } }); };
  const v = <T extends string>(prefix: string, valori: readonly T[]): readonly { readonly v: T; readonly text: string }[] =>
    valori.map((x) => ({ v: x, text: t(`${prefix}.${x}` as CheieSimpla) }));
  const nr = (k: string, setare: string, eticheta: CheieSimpla, valoare: number, margini: Margini, la: (x: number) => void, nota?: CheieSimpla): ReactNode => (
    <CampNumar id={`${id}-${k}`} setare={setare} eticheta={t(eticheta)} valoare={valoare} margini={margini} la={la} virgula={virgula} {...(nota ? { nota: t(nota) } : {})} />
  );
  const zecimale = s.cifre.zecimale === null ? 'auto' : String(s.cifre.zecimale);
  // În fracții de inch, zecimalele și rotunjirea nu se aplică (fracția e rotunjirea); zerourile și separatorul țin și de unghiuri.
  const fractii = s.cifre.unitate === 'fractii';
  return (
    <div className="setari-sectiune" data-sectiune="cote">
      <h3 id={`${id}-titlu`}>{t('setari.sectiune.cote')}</h3>
      <p className="setari-intro">{t('setari.cote.intro')}</p>
      {sincron ? <ContCote m={sincron} /> : null}
      <Proba s={s} virgula={virgula} />
      <Grup grup="cifre" s={s}>
        <Alegere id={`${id}-unitate`} setare="cifre.unitate" eticheta={t('setari.cote.unitate')} nota={t('setari.cote.unitate.nota')}
          valoare={s.cifre.unitate} valori={v('setari.cote.unitate', UNITATI_COTE)} la={(x) => { cifre({ unitate: x }); }} />
        {fractii ? (
          <Alegere id={`${id}-fractie`} setare="cifre.fractie" eticheta={t('setari.cote.fractie')} nota={t('setari.cote.fractie.nota')} valoare={String(s.cifre.fractie)}
            valori={FRACTII_COTE.map((x) => ({ v: String(x), text: `1/${x}` }))} la={(x) => { cifre({ fractie: Number(x) }); }} />
        ) : (
          <Alegere id={`${id}-zecimale`} setare="cifre.zecimale" eticheta={t('setari.cote.zecimale')} valoare={zecimale}
            valori={[{ v: 'auto', text: t('setari.cote.zecimale.auto') }, ...['0', '1', '2', '3', '4', '5', '6'].map((x) => ({ v: x, text: x }))]}
            la={(x) => { cifre({ zecimale: x === 'auto' ? null : Number(x) }); }} />
        )}
        <Alegere id={`${id}-zerouri`} setare="cifre.zerouri" eticheta={t('setari.cote.zerouri')} valoare={s.cifre.zerouri}
          valori={v('setari.cote.zerouri', ['taiate', 'pastrate'] as const)} la={(x) => { cifre({ zerouri: x }); }} />
        {fractii ? null : (
          <Alegere id={`${id}-rotunjire`} setare="cifre.rotunjire" eticheta={t('setari.cote.rotunjire')} nota={t('setari.cote.rotunjire.nota')}
            valoare={s.cifre.pas === null ? 'zecimale' : 'pas'} valori={v('setari.cote.rotunjire', ['zecimale', 'pas'] as const)}
            la={(x) => { cifre({ pas: x === 'pas' ? (s.cifre.pas ?? 0.5) : null }); }} />
        )}
        {s.cifre.pas !== null && !fractii ? nr('pas', 'cifre.pas', 'setari.cote.pas', s.cifre.pas, MARGINI.pas, (x) => { cifre({ pas: x }); }) : null}
        <Alegere id={`${id}-separator`} setare="cifre.separator" eticheta={t('setari.cote.separator')} valoare={s.cifre.separator}
          valori={v('setari.cote.separator', ['limba', 'virgula', 'punct'] as const)} la={(x) => { cifre({ separator: x }); }} />
        <Bifa id={`${id}-cu-unitate`} setare="cifre.cuUnitate" eticheta={t('setari.cote.cu-unitate')} nota={t('setari.cote.cu-unitate.nota')}
          valoare={s.cifre.cuUnitate} la={(x) => { cifre({ cuUnitate: x }); }} />
        {nr('ecran', 'cifre.ecran', 'setari.cote.ecran', s.cifre.ecran, MARGINI.ecran, (x) => { cifre({ ecran: x }); }, 'setari.cote.ecran.nota')}
        {nr('inaltime', 'cifre.inaltime', 'setari.cote.inaltime', s.cifre.inaltime, MARGINI.inaltime, (x) => { cifre({ inaltime: x }); }, 'setari.cote.inaltime.nota')}
        <Alegere id={`${id}-loc`} setare="cifre.loc" eticheta={t('setari.cote.loc')} valoare={s.cifre.loc}
          valori={v('setari.cote.loc', LOCURI_CIFRA)} la={(x) => { cifre({ loc: x }); }} />
      </Grup>
      <Grup grup="linii" s={s}>
        <Alegere id={`${id}-capete`} setare="linii.capete" eticheta={t('setari.cote.capete')} valoare={s.linii.capete}
          valori={v('setari.cote.capete', FELURI_CAPAT)} la={(x) => { linii({ capete: x }); }} />
        {nr('marime', 'linii.marime', 'setari.cote.marime', s.linii.marime, MARGINI.marime, (x) => { linii({ marime: x }); })}
        <Bifa id={`${id}-extensii`} setare="linii.extensii" eticheta={t('setari.cote.extensii')} nota={t('setari.cote.extensii.nota')}
          valoare={s.linii.extensii} la={(x) => { linii({ extensii: x }); }} />
        {nr('gol', 'linii.gol', 'setari.cote.gol', s.linii.gol, MARGINI.gol, (x) => { linii({ gol: x }); })}
        {nr('depasire', 'linii.depasire', 'setari.cote.depasire', s.linii.depasire, MARGINI.depasire, (x) => { linii({ depasire: x }); })}
        {nr('distanta', 'linii.distanta', 'setari.cote.distanta', s.linii.distanta, MARGINI.distanta, (x) => { linii({ distanta: x }); }, 'setari.cote.distanta.nota')}
      </Grup>
      <Grup grup="raza" s={s}>
        <CampText id={`${id}-prefix-r`} setare="raza.prefixR" eticheta={t('setari.cote.prefix-r')} nota={t('setari.cote.prefix.nota')}
          valoare={s.raza.prefixR} maxim={PREFIX_MAXIM} la={(x) => { raza({ prefixR: x }); }} />
        <CampText id={`${id}-prefix-d`} setare="raza.prefixD" eticheta={t('setari.cote.prefix-d')}
          valoare={s.raza.prefixD} maxim={PREFIX_MAXIM} la={(x) => { raza({ prefixD: x }); }} />
        <Alegere id={`${id}-unghiuri`} setare="raza.unghiuri" eticheta={t('setari.cote.unghiuri')} nota={t('setari.cote.unghiuri.nota')} valoare={s.raza.unghiuri}
          valori={v('setari.cote.unghiuri', ['zecimale', 'gms'] as const)} la={(x) => { raza({ unghiuri: x }); }} />
        <Alegere id={`${id}-zecimale-unghi`} setare="raza.zecimaleUnghi" eticheta={t('setari.cote.zecimale-unghi')} valoare={String(s.raza.zecimaleUnghi)}
          valori={['0', '1', '2', '3', '4'].map((x) => ({ v: x, text: x }))} la={(x) => { raza({ zecimaleUnghi: Number(x) }); }} />
        <Alegere id={`${id}-linia-razei`} setare="raza.linia" eticheta={t('setari.cote.linia-razei')} nota={t('setari.cote.linia-razei.nota')} valoare={s.raza.linia}
          valori={v('setari.cote.linia-razei', LINII_RAZEI)} la={(x) => { raza({ linia: x }); }} />
      </Grup>
      <Grup grup="comportament" s={s}>
        <Bifa id={`${id}-legate`} setare="comportament.legate" eticheta={t('setari.cote.legate')} nota={t('setari.cote.legate.nota')}
          valoare={s.comportament.legate} la={(x) => { comp({ legate: x }); }} />
        <Alegere id={`${id}-pornire`} setare="comportament.pornire" eticheta={t('setari.cote.pornire')} valoare={s.comportament.pornire}
          valori={v('setari.cote.pornire', ['automata', 'ultimul'] as const)} la={(x) => { comp({ pornire: x }); }} />
        <Alegere id={`${id}-dupa`} setare="comportament.dupa" eticheta={t('setari.cote.dupa')} valoare={s.comportament.dupa}
          valori={v('setari.cote.dupa', ['ramane', 'selectie'] as const)} la={(x) => { comp({ dupa: x }); }} />
        <Bifa id={`${id}-alege`} setare="comportament.alege" eticheta={t('setari.cote.alege')} nota={t('setari.cote.alege.nota')}
          valoare={s.comportament.alege} la={(x) => { comp({ alege: x }); }} />
        <Bifa id={`${id}-pe-panza`} setare="comportament.pePanza" eticheta={t('setari.cote.pe-panza')} nota={t('setari.cote.pe-panza.nota')}
          valoare={s.comportament.pePanza} la={(x) => { comp({ pePanza: x }); }} />
        <Bifa id={`${id}-note`} setare="comportament.note" eticheta={t('setari.cote.note')} nota={t('setari.cote.note.nota')}
          valoare={s.comportament.note} la={(x) => { comp({ note: x }); }} />
        <Bifa id={`${id}-gauri`} setare="comportament.gauri" eticheta={t('setari.cote.gauri')} nota={t('setari.cote.gauri.nota')}
          valoare={s.comportament.gauri} la={(x) => { comp({ gauri: x }); }} />
        <Alegere id={`${id}-vecine`} setare="comportament.vecine" eticheta={t('setari.cote.vecine')} nota={t('setari.cote.vecine.nota')}
          valoare={s.comportament.vecine} valori={v('setari.cote.vecine', ['estompate', 'ascunse'] as const)} la={(x) => { comp({ vecine: x }); }} />
        {nr('prag', 'comportament.pragCifre', 'setari.cote.prag', s.comportament.pragCifre, MARGINI.pragCifre, (x) => { comp({ pragCifre: x }); }, 'setari.cote.prag.nota')}
        <Alegere id={`${id}-culoare`} setare="comportament.culoare" eticheta={t('setari.cote.culoare')} valoare={s.comportament.culoare === null ? 'tema' : 'aleasa'}
          valori={v('setari.cote.culoare', ['tema', 'aleasa'] as const)} la={(x) => { comp({ culoare: x === 'tema' ? null : (s.comportament.culoare ?? '#0080a0') }); }} />
        {s.comportament.culoare !== null ? (
          <Rand id={`${id}-culoarea`} eticheta={t('setari.cote.culoarea')}>
            <input id={`${id}-culoarea`} type="color" data-setare="comportament.culoarea" value={s.comportament.culoare}
              onChange={(e) => { comp({ culoare: e.currentTarget.value.toLowerCase() }); }} />
          </Rand>
        ) : null}
      </Grup>
      <Grup grup="lipire" s={s}>
        <fieldset className="setari-bife">
          <legend>{t('setari.cote.puncte')}</legend>
          {FELURI_LIPIRE.map((f) => (
            <Bifa key={f} id={`${id}-lipire-${f}`} setare={`lipire.${f}`} eticheta={t(`setari.cote.punct.${f}`)} valoare={s.lipire.felurile[f]}
              la={(x) => { lipire({ felurile: { ...s.lipire.felurile, [f]: x } }); }} />
          ))}
        </fieldset>
        {nr('toleranta', 'lipire.toleranta', 'setari.cote.toleranta', s.lipire.toleranta, MARGINI.toleranta, (x) => { lipire({ toleranta: x }); }, 'setari.cote.toleranta.nota')}
        <Alegere id={`${id}-contur`} setare="lipire.contur" eticheta={t('setari.cote.contur')} valoare={s.lipire.contur}
          valori={v('setari.cote.contur', ['ctrl', 'mereu', 'niciodata'] as const)} la={(x) => { lipire({ contur: x }); }} />
      </Grup>
      <Grup grup="masurare" s={s}>
        <fieldset className="setari-bife">
          <legend>{t('setari.cote.ce-arata')}</legend>
          {(['distanta', 'delta', 'unghi'] as const).map((k) => (
            <Bifa key={k} id={`${id}-m-${k}`} setare={`masurare.${k}`} eticheta={t(`setari.cote.masurare.${k}`)} valoare={s.masurare[k]}
              la={(x) => { masurare({ [k]: x }); }} />
          ))}
        </fieldset>
        <fieldset className="setari-bife">
          <legend>{t('setari.cote.unde')}</legend>
          {(['cursor', 'bara'] as const).map((k) => (
            <Bifa key={k} id={`${id}-m-${k}`} setare={`masurare.${k}`} eticheta={t(`setari.cote.masurare.${k}`)} valoare={s.masurare[k]}
              la={(x) => { masurare({ [k]: x }); }} />
          ))}
        </fieldset>
        <fieldset className="setari-bife">
          <legend>{t('setari.cote.cat-desenezi')}</legend>
          <Bifa id={`${id}-m-vii`} setare="masurare.vii" eticheta={t('setari.cote.masurare.vii')} nota={t('setari.cote.masurare.vii.nota')}
            valoare={s.masurare.vii} la={(x) => { masurare({ vii: x }); }} />
          {nr('prag-vii', 'masurare.pragVii', 'setari.cote.prag-vii', s.masurare.pragVii, MARGINI.pragVii, (x) => { masurare({ pragVii: x }); }, 'setari.cote.prag-vii.nota')}
        </fieldset>
      </Grup>
      <Grup grup="export" s={s}>
        <p className="setari-nota-grup">{t('setari.cote.export.nota')}</p>
        <Bifa id={`${id}-cu-cote`} setare="export.cuCote" eticheta={t('setari.cote.export.cu-cote')} nota={t('setari.cote.export.cu-cote.nota')}
          valoare={s.export.cuCote} la={(x) => { exp({ cuCote: x }); }} />
        <Bifa id={`${id}-cu-note`} setare="export.cuNote" eticheta={t('setari.cote.export.cu-note')} nota={t('setari.cote.export.cu-note.nota')}
          valoare={s.export.cuNote} la={(x) => { exp({ cuNote: x }); }} />
        <CampStrat id={`${id}-strat`} eticheta={t('setari.cote.export.strat')} nota={t('setari.cote.export.strat.nota')} valoare={s.export.strat}
          la={(x) => { exp({ strat: x }); }} />
        <Rand id={`${id}-culoare-strat`} eticheta={t('setari.cote.export.culoare')} nota={t('setari.cote.export.culoare.nota')}>
          <input id={`${id}-culoare-strat`} type="color" data-setare="export.culoare" value={s.export.culoare} aria-describedby={`${id}-culoare-strat-nota`}
            onChange={(e) => { exp({ culoare: e.currentTarget.value.toLowerCase() }); }} />
        </Rand>
        {nr('grosime', 'export.grosime', 'setari.cote.export.grosime', s.export.grosime, MARGINI.grosime, (x) => { exp({ grosime: x }); }, 'setari.cote.export.grosime.nota')}
        <Alegere id={`${id}-dxf`} setare="export.dxf" eticheta={t('setari.cote.export.dxf')} nota={t('setari.cote.export.dxf.nota')} valoare={s.export.dxf}
          valori={v('setari.cote.export.dxf', ['dimension', 'linii'] as const)} la={(x) => { exp({ dxf: x }); }} />
        <Alegere id={`${id}-cifre-export`} setare="export.cifre" eticheta={t('setari.cote.export.cifre')} nota={t('setari.cote.export.cifre.nota')} valoare={s.export.cifre}
          valori={v('setari.cote.export.cifre', ['trasaturi', 'text'] as const)} la={(x) => { exp({ cifre: x }); }} />
        <Alegere id={`${id}-note-export`} setare="export.note" eticheta={t('setari.cote.export.note')} nota={t('setari.cote.export.note.nota')} valoare={s.export.note}
          valori={v('setari.cote.export.note', ['text', 'trasaturi'] as const)} la={(x) => { exp({ note: x }); }} />
      </Grup>
      <Grup grup="raport" s={s}>
        <Bifa id={`${id}-raport-cote`} setare="raport.cuCote" eticheta={t('setari.cote.raport.cu-cote')} nota={t('setari.cote.raport.cu-cote.nota')}
          valoare={s.raport.cuCote} la={(x) => { raport({ cuCote: x }); }} />
        <Bifa id={`${id}-raport-note`} setare="raport.cuNote" eticheta={t('setari.cote.raport.cu-note')} nota={t('setari.cote.raport.cu-note.nota')}
          valoare={s.raport.cuNote} la={(x) => { raport({ cuNote: x }); }} />
      </Grup>
    </div>
  );
}

/**
 * Un cod al băncii de burghie (ADR 0309 §2): ținut la fiecare schimbare; unul greșit e spus lângă el. `gol`: câmpul poate
 * rămâne gol (motorul băncii).
 */
function CampCod({ id, setare, eticheta, nota, valoare, gol, la }: {
  readonly id: string; readonly setare: string; readonly eticheta: string; readonly nota?: string; readonly valoare: string;
  readonly gol: boolean; readonly la: (v: string) => void;
}): ReactNode {
  const gresit = !(gol && valoare === '') && !codBancaBun(valoare);
  const descriere = [nota ? `${id}-nota` : '', gresit ? `${id}-gresit` : ''].filter(Boolean).join(' ');
  return (
    <Rand id={id} eticheta={eticheta} {...(nota ? { nota } : {})}>
      <input id={id} type="text" autoComplete="off" spellCheck={false} data-setare={setare} value={valoare} maxLength={24}
        aria-invalid={gresit} aria-describedby={descriere || undefined} onChange={(e) => { la(e.currentTarget.value); }} />
      {gresit ? <small id={`${id}-gresit`} className="setari-gresit" role="alert">{t('setari.banca.cod-gresit')}</small> : null}
    </Rand>
  );
}

/**
 * Mandrina și motorul văzute din lateral (ADR 0392 §1), după valorile de acum: motorul sus, mandrina (cilindru sau con) sub el,
 * freza dedesubt, cu o lungime liberă doar de arătat (a fiecărei freze stă în „Frezele mele”). Doar de privit: valorile sunt în
 * câmpuri.
 */
function DesenMandrina({ s, virgula }: { readonly s: SetariMandrina; readonly virgula: boolean }): ReactNode {
  const jos = s.fel === 'cilindru' ? s.diametru : s.jos, sus = s.fel === 'cilindru' ? s.diametru : s.sus;
  // Cifrele, cam a 12-a parte din desen; lângă mandrină le trebuie loc de vreo 6 semne de fiecare parte.
  const lat = Math.max(jos, sus), hMotor = Math.min(Math.max(s.motor * 0.4, 12), 40), L = 25;
  const yM = hMotor, yP = yM + s.inaltime, H = yP + L + 4;
  const fs0 = Math.max(s.motor, lat, H) / 12;
  const W = Math.max(s.motor, lat + 12 * fs0) + 8, fs = Math.max(W, H) / 12, cx = W / 2;
  const n = (v: number): string => textNumar(v, virgula);
  return (
    <figure className="setari-mandrina-desen">
      <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true" data-mandrina="desen" data-fel={s.fel}>
        <rect className="setari-mandrina-motor" x={cx - s.motor / 2} y={0} width={s.motor} height={hMotor} vectorEffect="non-scaling-stroke" />
        <polygon className="setari-mandrina-piulita" data-mandrina="piulita" vectorEffect="non-scaling-stroke"
          points={`${cx - sus / 2},${yM} ${cx + sus / 2},${yM} ${cx + jos / 2},${yP} ${cx - jos / 2},${yP}`} />
        <rect className="setari-mandrina-freza" x={cx - 3} y={yP} width={6} height={L} vectorEffect="non-scaling-stroke" />
        <text x={cx} y={hMotor / 2} fontSize={fs} textAnchor="middle" dominantBaseline="middle">Ø{n(s.motor)}</text>
        <text x={cx + lat / 2 + fs / 2} y={(yM + yP) / 2} fontSize={fs} dominantBaseline="middle">{n(s.inaltime)}</text>
        <text x={cx - lat / 2 - fs / 2} y={(yM + yP) / 2} fontSize={fs} textAnchor="end" dominantBaseline="middle">
          {s.fel === 'cilindru' ? `Ø${n(s.diametru)}` : `Ø${n(s.jos)}–${n(s.sus)}`}
        </text>
      </svg>
    </figure>
  );
}

/**
 * Secțiunea Mandrina și motorul (ADR 0392 §1, §4, felia 21.A↑b-3): piulița care strânge freza (cilindru sau con) și motorul
 * mașinii, cu marja, pentru judecata coliziunii de la export. Ținută în browser: e a mașinii, nu a proiectului; valorile de
 * pornire sunt doar de început.
 */
/**
 * Secțiunea Mașina mea (ADR 0295, felia 28.9↑b): alegerile exportului care sunt ale mașinii (postul, unitățile, originea, Z0,
 * Z-ul sigur și parcarea, supracursa cu bifa ei, `$$`-ul), aceleași cu ale ferestrei exportului și ținute în același loc.
 * Schimbarea sculei rămâne în fereastră (depinde de ce acceptă postul și de câte freze are programul).
 */
function SectiuneMasina({ virgula, sincron }: { readonly virgula: boolean; readonly sincron: ModulSincron | null }): ReactNode {
  const id = useId();
  const m = useMasinaMea();
  const post = POSTURI_MASINA.some(([x]) => x === m.post) ? m.post : MASINA_IMPLICITA.post;
  const numar = (s: string, semn = false): number => citesteNumar(s, semn) ?? 0;
  const aer = (x: Partial<AerMasina>): void => { schimbaMasinaMea({ aer: { ...m.aer, ...x } }); };
  const schimba = (x: Partial<MasinaMea>): void => { schimbaMasinaMea(x); };
  return (
    <div className="setari-sectiune" data-sectiune="masina">
      <h3 id={`${id}-titlu`}>{t('setari.sectiune.masina')}</h3>
      <p className="setari-intro">{t('setari.masina.intro')}</p>
      {sincron ? <ContMasina m={sincron} /> : null}
      <section className="setari-grup" aria-labelledby={`${id}-grup`} data-grup="masina">
        <header>
          <h4 id={`${id}-grup`}>{t('setari.masina.grup')}</h4>
          <button type="button" className="setari-implicit" data-setari-implicit="masina" disabled={eMasinaImplicita(m)}
            onClick={() => { schimbaMasinaMea(MASINA_IMPLICITA); }}>{t('setari.implicit')}</button>
        </header>
        <Alegere id={`${id}-post`} setare="masina.post" eticheta={t('setari.masina.post')} nota={t('setari.masina.post.nota')}
          valoare={post} valori={POSTURI_MASINA.map(([v, nume]) => ({ v, text: nume }))} la={(v) => { schimba({ post: v }); }} />
        <Alegere<MasinaMea['unitati']> id={`${id}-unitati`} setare="masina.unitati" eticheta={t('setari.masina.unitati')}
          valoare={m.unitati} valori={(['mm', 'inch'] as const).map((v) => ({ v, text: t(`setari.masina.unitati.${v}`) }))}
          la={(v) => { schimba({ unitati: v }); }} />
        <Alegere<OrigineXY> id={`${id}-origine`} setare="masina.origine" eticheta={t('setari.masina.origine')}
          valoare={m.origine} valori={ORIGINI.map((v) => ({ v, text: t(`setari.masina.origine.${v}`) }))}
          la={(v) => { schimba({ origine: v }); }} />
        <Alegere<MasinaMea['z0']> id={`${id}-z0`} setare="masina.z0" eticheta={t('setari.masina.z0')}
          valoare={m.z0} valori={(['sus', 'jos'] as const).map((v) => ({ v, text: t(`setari.masina.z0.${v}`) }))}
          la={(v) => { schimba({ z0: v }); }} />
        <CampNumar id={`${id}-z-sigur`} setare="masina.z-sigur" eticheta={t('setari.masina.z-sigur')} nota={t('setari.masina.z-sigur.nota')}
          valoare={numar(m.aer.zSigur)} margini={[Z_SIGUR_MINIM, Z_SIGUR_MAXIM]} virgula={virgula}
          la={(v) => { aer({ zSigur: textNumar(v, virgula) }); }} />
        <Alegere<AerMasina['parcare']> id={`${id}-parcare`} setare="masina.parcare" eticheta={t('setari.masina.parcare')}
          valoare={m.aer.parcare} valori={(['nu', 'origine', 'punct'] as const).map((v) => ({ v, text: t(`setari.masina.parcare.${v}`) }))}
          la={(v) => { aer({ parcare: v }); }} />
        {m.aer.parcare === 'punct' ? (
          <>
            <CampNumar id={`${id}-parcare-x`} setare="masina.parcare-x" eticheta={t('setari.masina.parcare-x')}
              valoare={numar(m.aer.x, true)} margini={[-PARCARE_MAXIMA, PARCARE_MAXIMA]} virgula={virgula}
              la={(v) => { aer({ x: textNumar(v, virgula) }); }} />
            <CampNumar id={`${id}-parcare-y`} setare="masina.parcare-y" eticheta={t('setari.masina.parcare-y')}
              valoare={numar(m.aer.y, true)} margini={[-PARCARE_MAXIMA, PARCARE_MAXIMA]} virgula={virgula}
              la={(v) => { aer({ y: textNumar(v, virgula) }); }} />
          </>
        ) : null}
        <CampNumar id={`${id}-supracursa`} setare="masina.supracursa" eticheta={t('setari.masina.supracursa')}
          nota={t('setari.masina.supracursa.nota')} valoare={numar(m.supracursa)} margini={[0, SUPRACURSA_MAXIMA]} virgula={virgula}
          la={(v) => { schimba({ supracursa: textNumar(v, virgula) }); }} />
        <Bifa id={`${id}-prin-foaie`} setare="masina.prin-foaie" eticheta={t('setari.masina.prin-foaie')} valoare={m.prinFoaie}
          la={(v) => { schimba({ prinFoaie: v }); }} />
        <div className="setari-rand">
          <label htmlFor={`${id}-setari`}>{t('setari.masina.setari')}</label>
          <textarea id={`${id}-setari`} data-setare="masina.setari" rows={4} spellCheck={false} value={m.setari}
            aria-describedby={`${id}-setari-nota`} onChange={(e) => { schimba({ setari: e.currentTarget.value }); }} />
          <small id={`${id}-setari-nota`}>{t('setari.masina.setari.nota')}</small>
        </div>
        <CitireMasina la={(setari) => { schimba({ setari }); }} />
        <p className="setari-nota-grup">{t('setari.masina.strategie.nota')}</p>
      </section>
    </div>
  );
}

/** Ce spune rândul citirii, în afară de numărul setărilor puse: de ce nu se poate, sau de ce n-a mers (câmpul rămâne neatins). */
type CodCitire = 'fara-fereastra' | MotivCitire | 'pierdut' | 'gol' | 'timp';
const CODURI_CITIRE: readonly CodCitire[] = ['fara-fereastra', 'neconectat', 'in-lucru', 'alarma', 'ocupat', 'pierdut', 'gol', 'timp'];
/** Cât așteaptă butonul răspunsul controlerului (GRBL răspunde la `$$` într-o clipă). */
const TIMP_CITIRE_MS = 10_000;

function textCitire(cod: string): string {
  const e = /^eroare:(\d+)$/.exec(cod);
  if (e) return t('setari.masina.citeste.eroare', { cod: e[1] ?? '' });
  const c = CODURI_CITIRE.find((x) => x === cod) ?? 'pierdut';
  return t(`setari.masina.citeste.${c}`);
}

/**
 * „Ia setările de la mașină” (ADR 0295 §6, felia 28.9↑d): citește `$$` de la controlerul legat în fereastra Mașina, prin
 * învelișul ei (semnalul e deja în pornire), și pune liniile `$N=…` în Mașina mea, în locul celor lipite. Doar citire. Fără
 * fereastra Mașina, fără legătură, într-o lucrare sau în alarmă, butonul e oprit, cu motivul spus.
 */
function CitireMasina({ la }: { readonly la: (setari: string) => void }): ReactNode {
  const id = useId();
  const m = useSyncExternalStore(masinaPentruExtensii.asculta, masinaPentruExtensii.citeste);
  const aboneaza = useCallback((f: () => void) => (m ? m.aboneaza(f) : () => {}), [m]);
  // Motivul e un text: rândul se reface doar când se schimbă, nu la fiecare raport al mașinii.
  const motiv = useSyncExternalStore(aboneaza, () => (m ? m.motivCitire() : 'fara-fereastra'));
  const [rezultat, setRezultat] = useState<{ readonly fel: 'citesc' } | { readonly fel: 'gata'; readonly n: number } | { readonly fel: 'nu'; readonly cod: string } | null>(null);
  const viu = useRef(true);
  useEffect(() => { viu.current = true; return () => { viu.current = false; }; }, []);
  const citeste = async (): Promise<void> => {
    if (!m || motiv !== null) return;
    setRezultat({ fel: 'citesc' });
    let ceas: ReturnType<typeof setTimeout> | undefined;
    const r = await Promise.race([
      m.citesteSetari(),
      new Promise<RezultatMasina>((rezolva) => { ceas = setTimeout(() => { rezolva({ ok: false, cod: 'timp' }); }, TIMP_CITIRE_MS); }),
    ]);
    clearTimeout(ceas);
    if (!viu.current) return;
    if (r.ok && typeof r.rezultat === 'string') {
      la(r.rezultat);
      setRezultat({ fel: 'gata', n: r.rezultat.split('\n').length });
    } else {
      setRezultat({ fel: 'nu', cod: r.ok ? 'gol' : r.cod });
    }
  };
  const text = rezultat?.fel === 'citesc' ? t('setari.masina.citeste.citesc')
    : rezultat?.fel === 'gata' ? t('setari.masina.citeste.gata', { n: rezultat.n })
      : rezultat?.fel === 'nu' ? textCitire(rezultat.cod)
        : motiv !== null ? textCitire(motiv) : null;
  return (
    <div className="setari-rand setari-citire">
      <button type="button" data-setari-masina="citeste" disabled={motiv !== null || rezultat?.fel === 'citesc'}
        aria-describedby={`${id}-nota`} onClick={() => { void citeste(); }}>{t('setari.masina.citeste')}</button>
      <small id={`${id}-nota`}>{t('setari.masina.citeste.nota')}</small>
      {text !== null ? <small data-testid="masina-citire" role="status" data-cod={rezultat?.fel === 'nu' ? rezultat.cod : rezultat?.fel ?? motiv}>{text}</small> : null}
    </div>
  );
}

function SectiuneMandrina({ virgula }: { readonly virgula: boolean }): ReactNode {
  const id = useId();
  const s = useMandrina();
  const schimba = (x: Partial<SetariMandrina>): void => { schimbaMandrina({ ...s, ...x }); };
  const nr = (camp: 'diametru' | 'jos' | 'sus' | 'inaltime' | 'motor' | 'marja', margini: Margini, nota?: string): ReactNode => (
    <CampNumar id={`${id}-${camp}`} setare={`mandrina.${camp}`} eticheta={t(`setari.mandrina.${camp}`)} {...(nota ? { nota } : {})}
      valoare={s[camp]} margini={margini} virgula={virgula} la={(v) => { schimba({ [camp]: v }); }} />
  );
  const D = MARGINI_MANDRINA.diametru;
  return (
    <div className="setari-sectiune" data-sectiune="mandrina">
      <h3 id={`${id}-titlu`}>{t('setari.sectiune.mandrina')}</h3>
      <p className="setari-intro">{t('setari.mandrina.intro')}</p>
      <section className="setari-grup" aria-labelledby={`${id}-grup`} data-grup="mandrina">
        <header>
          <h4 id={`${id}-grup`}>{t('setari.mandrina.grup')}</h4>
          <button type="button" className="setari-implicit" data-setari-implicit="mandrina" disabled={eMandrinaImplicita(s)}
            onClick={() => { schimbaMandrina(MANDRINA_IMPLICITA); }}>{t('setari.implicit')}</button>
        </header>
        <p className="setari-nota-grup">{t('setari.mandrina.masoara')}</p>
        <DesenMandrina s={s} virgula={virgula} />
        <Alegere<FelMandrina> id={`${id}-fel`} setare="mandrina.fel" eticheta={t('setari.mandrina.fel')} nota={t('setari.mandrina.fel.nota')}
          valoare={s.fel} valori={(['cilindru', 'con'] as const).map((v) => ({ v, text: t(`setari.mandrina.fel.${v}`) }))}
          la={(v) => { schimba({ fel: v }); }} />
        {s.fel === 'cilindru' ? nr('diametru', D) : null}
        {s.fel === 'con' ? nr('jos', D, t('setari.mandrina.jos.nota')) : null}
        {s.fel === 'con' ? nr('sus', D) : null}
        {nr('inaltime', MARGINI_MANDRINA.inaltime, t('setari.mandrina.inaltime.nota'))}
        {nr('motor', MARGINI_MANDRINA.motor, t('setari.mandrina.motor.nota'))}
        {nr('marja', MARGINI_MANDRINA.marja, t('setari.mandrina.marja.nota'))}
      </section>
    </div>
  );
}

/**
 * Secțiunea Banca de burghie (ADR 0309 §2, felia 17.C↑b): burghiele de lângă ax ale mașinii, fiecare cu locul lui față de ax și
 * codurile care îl coboară și îl ridică; motorul băncii și pauza pistonului. Ținută în browser: e a mașinii, nu a proiectului.
 */
function SectiuneBanca({ virgula }: { readonly virgula: boolean }): ReactNode {
  const id = useId();
  const b = useBanca();
  const probleme = problemeBanca(b);
  const schimba = (x: Partial<BancaBurghie>): void => { schimbaBanca({ ...b, ...x }); };
  const burghiu = (k: number, x: Partial<BurghiuBanca>): void => { schimba({ burghie: b.burghie.map((u, i) => (i === k ? { ...u, ...x } : u)) }); };
  const are = (camp: CampBurghiu, k: number): boolean => probleme.some((p) => p.camp === camp && 'burghiu' in p && p.burghiu === k);
  const D = MARGINI_BANCA.decalaj;
  const numar = (k: number, camp: 'dx' | 'dy' | 'dz' | 'diametru' | 'unghi' | 'numar', margini: Margini): ReactNode => (
    <CampNumar id={`${id}-${k}-${camp}`} setare={`banca.${camp}`} eticheta={t(`setari.banca.${camp}`)} valoare={b.burghie[k]![camp]}
      margini={margini} virgula={virgula} la={(v) => { burghiu(k, { [camp]: v }); }} />
  );
  return (
    <div className="setari-sectiune" data-sectiune="banca">
      <h3 id={`${id}-titlu`}>{t('setari.sectiune.banca')}</h3>
      <p className="setari-intro">{t('setari.banca.intro')}</p>
      <Bifa id={`${id}-pornita`} setare="banca.pornita" eticheta={t('setari.banca.pornita')} nota={t('setari.banca.pornita.nota')}
        valoare={b.pornita} la={(x) => { schimba({ pornita: x }); }} />
      {probleme.some((p) => p.camp === 'burghie') ? (
        <p className="setari-gresit" role="alert" data-banca="burghie-gresit">
          {b.burghie.length === 0 ? t('setari.banca.fara-burghie') : t('setari.banca.prea-multe', { max: MARGINI_BANCA.burghie })}
        </p>
      ) : null}
      <CampCod id={`${id}-pornire`} setare="banca.pornire" eticheta={t('setari.banca.pornire')} nota={t('setari.banca.motor.nota')}
        valoare={b.pornire} gol la={(v) => { schimba({ pornire: v }); }} />
      <CampCod id={`${id}-oprire`} setare="banca.oprire" eticheta={t('setari.banca.oprire')} valoare={b.oprire} gol la={(v) => { schimba({ oprire: v }); }} />
      <CampNumar id={`${id}-pauza`} setare="banca.pauza" eticheta={t('setari.banca.pauza')} nota={t('setari.banca.pauza.nota')} valoare={b.pauza}
        margini={[0, MARGINI_BANCA.pauza]} virgula={virgula} la={(v) => { schimba({ pauza: v }); }} />
      {b.burghie.map((u, k) => (
        <fieldset key={k} className="setari-burghiu" data-burghiu={k}>
          <legend>{t('setari.banca.burghiul', { n: u.numar })}</legend>
          {numar(k, 'numar', [1, MARGINI_BANCA.burghie])}
          {are('numar', k) ? <small className="setari-gresit" role="alert">{t('setari.banca.numar-dublu')}</small> : null}
          {numar(k, 'dx', [-D, D])}
          {numar(k, 'dy', [-D, D])}
          {are('dx', k) ? <small className="setari-gresit" role="alert">{t('setari.banca.loc-dublu')}</small> : null}
          {numar(k, 'dz', [-MARGINI_BANCA.dz, MARGINI_BANCA.dz])}
          {numar(k, 'diametru', [0.1, MARGINI_BANCA.diametru])}
          {numar(k, 'unghi', [MARGINI_BANCA.unghiMinim, MARGINI_BANCA.unghiMaxim])}
          <CampCod id={`${id}-${k}-coboara`} setare="banca.coboara" eticheta={t('setari.banca.coboara')} valoare={u.coboara} gol={false}
            la={(v) => { burghiu(k, { coboara: v }); }} />
          <CampCod id={`${id}-${k}-ridica`} setare="banca.ridica" eticheta={t('setari.banca.ridica')} valoare={u.ridica} gol={false}
            la={(v) => { burghiu(k, { ridica: v }); }} />
          <button type="button" data-banca="scoate" onClick={() => { schimba({ burghie: b.burghie.filter((_, i) => i !== k) }); }}>
            {t('setari.banca.scoate', { n: u.numar })}
          </button>
        </fieldset>
      ))}
      <div className="setari-rand">
        <button type="button" data-banca="adauga" disabled={b.burghie.length >= MARGINI_BANCA.burghie}
          onClick={() => { schimba({ burghie: [...b.burghie, burghiuNou(b)] }); }}>{t('setari.banca.adauga')}</button>
      </div>
    </div>
  );
}

/** Secțiunea Pânza (felia 10.4↑j): cum se poartă pânza cât lucrezi; ținută în browser. */
function SectiunePanza(): ReactNode {
  const id = useId();
  const s = useSetariPanza();
  return (
    <div className="setari-sectiune" data-sectiune="panza">
      <h3 id={`${id}-titlu`}>{t('setari.sectiune.panza')}</h3>
      <p className="setari-intro">{t('setari.panza.intro')}</p>
      <Bifa id={`${id}-previzualizare`} setare="panza.previzualizare" eticheta={t('setari.panza.previzualizare')} nota={t('setari.panza.previzualizare.nota')}
        valoare={s.previzualizare} la={(x) => { schimbaSetariPanza({ ...s, previzualizare: x }); }} />
    </div>
  );
}

/**
 * Secțiunea Bara (felia 3.Be): culorile de fundal ale categoriilor din extensia barei, alese de om; ținute în browser. Cu
 * bifa oprită, alegerile se sting, dar rămân ținute: pornită la loc, culorile sunt cele de dinainte.
 */
function SectiuneBara(): ReactNode {
  const id = useId();
  const s = useSetariBara();
  const culori: readonly { readonly v: CuloareBara | 'fara'; readonly text: string }[] = [
    ...CULORI_BARA.map((v) => ({ v, text: t(`setari.bara.culoare.${v}`) })),
    { v: 'fara', text: t('setari.bara.culoare.fara') },
  ];
  return (
    <div className="setari-sectiune" data-sectiune="bara">
      <h3 id={`${id}-titlu`}>{t('setari.sectiune.bara')}</h3>
      <p className="setari-intro">{t('setari.bara.intro')}</p>
      <section className="setari-grup" aria-labelledby={`${id}-grup`} data-grup="bara">
        <header>
          <h4 id={`${id}-grup`}>{t('setari.bara.grup')}</h4>
          <button type="button" className="setari-implicit" data-setari-implicit="bara" disabled={eImplicitBara(s)}
            onClick={() => { schimbaSetariBara(SETARI_BARA_IMPLICITE); }}>{t('setari.implicit')}</button>
        </header>
        <Bifa id={`${id}-culori`} setare="bara.culori" eticheta={t('setari.bara.culori')} nota={t('setari.bara.culori.nota')}
          valoare={s.culori} la={(x) => { schimbaSetariBara({ ...s, culori: x }); }} />
        <fieldset className="setari-categorii" disabled={!s.culori}>
          <legend>{t('setari.bara.categorii')}</legend>
          <Alegere id={`${id}-tarie`} setare="bara.tarie" eticheta={t('setari.bara.tarie')} valoare={s.tarie}
            valori={TARII_BARA.map((v) => ({ v, text: t(`setari.bara.tarie.${v}`) }))} la={(x) => { schimbaSetariBara({ ...s, tarie: x }); }} />
          {CATEGORII_BARA.map((c) => {
            const ales = s.categorii[c];
            return (
              <div key={c} className="setari-rand setari-categorie">
                <label htmlFor={`${id}-${c}`}>
                  <span className="setari-mostra" data-mostra={c} data-culoare={s.culori && ales !== 'fara' ? ales : undefined} data-tarie={s.tarie} aria-hidden="true" />
                  {t(`setari.bara.categorie.${c}`)}
                </label>
                <select id={`${id}-${c}`} data-setare={`bara.culoare.${c}`} value={ales}
                  onChange={(e) => {
                    const v = culori.find((x) => x.v === e.currentTarget.value);
                    if (v) schimbaSetariBara({ ...s, categorii: { ...s.categorii, [c]: v.v } });
                  }}>
                  {culori.map((x) => <option key={x.v} value={x.v}>{x.text}</option>)}
                </select>
              </div>
            );
          })}
        </fieldset>
      </section>
    </div>
  );
}

export function Setari({ sectiune = 'cote', onInchide, focusInapoi, config = null }: {
  /** Secțiunea deschisă la început (⚙ al uneltei Cote: Cotele). */
  readonly sectiune?: SectiuneSetari;
  /** Configurația aplicației, pentru setările ținute în cont (felia 10.4↑g); null: fără cont. */
  readonly config?: Config | null;
  readonly onInchide: () => void;
  /** Unde era focusul înainte: acolo se întoarce la închidere. */
  readonly focusInapoi: Element | null;
}): ReactNode {
  const limba = useLimba();
  const s = useSetariCote();
  const [aleasa, setAleasa] = useState<SectiuneSetari>(sectiune);
  // Cu contul deschis (adresa confirmată), setările cotelor (felia 10.4↑g) și „Mașina mea” (felia 28.9↑e) se țin și în cont:
  // sincronizarea vine la cerere.
  const cont = useContTinut();
  const uid = cont?.drept ? cont.uid : null;
  const [sincron, setSincron] = useState<ModulSincron | null>(null);
  useEffect(() => {
    let viu = true;
    if (uid === null || config === null) {
      setSincron((m) => { m?.legaSetarileCotelor(null, null); m?.legaMasinaMea(null, null); return null; });
      return undefined;
    }
    import('./preferinteSincronizare.ts').then((m) => {
      if (!viu) return;
      m.legaSetarileCotelor(uid, config);
      m.legaMasinaMea(uid, config);
      setSincron(m);
    }, () => undefined);
    return () => { viu = false; };
  }, [uid, config]);
  // Focusul pe prima secțiune; la închidere (curățarea rulează după ce aplicația nu mai e inertă) se întoarce unde era.
  const prima = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    prima.current?.focus();
    return () => { if (focusInapoi instanceof HTMLElement) focusInapoi.focus(); };
  }, [focusInapoi]);
  // Escape, oriunde ar fi focusul (felia 3.Aw).
  useEscapeFereastra(onInchide);
  return (
    <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="setari-titlu" data-testid="dialog-setari">
      <div className="dialog-cutie dialog-setari">
        <h2 id="setari-titlu">{t('setari.titlu')}</h2>
        <div className="setari-corp">
          <nav className="setari-sectiuni" aria-label={t('setari.sectiuni')}>
            {SECTIUNI_SETARI.map((x, k) => (
              <button key={x} ref={k === 0 ? prima : undefined} type="button" data-setari-sectiune={x} aria-current={aleasa === x ? 'page' : undefined}
                onClick={() => { setAleasa(x); }}>{t(`setari.sectiune.${x}`)}</button>
            ))}
          </nav>
          {aleasa === 'cote' ? <SectiuneCote s={s} virgula={limba === 'ro'} sincron={sincron} /> : null}
          {aleasa === 'panza' ? <SectiunePanza /> : null}
          {aleasa === 'bara' ? <SectiuneBara /> : null}
          {aleasa === 'banca' ? <SectiuneBanca virgula={limba === 'ro'} /> : null}
          {aleasa === 'masina' ? <SectiuneMasina virgula={limba === 'ro'} sincron={sincron} /> : null}
          {aleasa === 'mandrina' ? <SectiuneMandrina virgula={limba === 'ro'} /> : null}
        </div>
        <div className="butoane">
          <button type="button" data-buton="setari-inchide" onClick={onInchide}>{t('setari.inchide')}</button>
        </div>
      </div>
    </div>
  );
}
