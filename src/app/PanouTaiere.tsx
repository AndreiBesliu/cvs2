import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import type { Vedere } from '../canvas/protocol.ts';
import '../i18n/editare.ts';
import { mesajeGata } from '../i18n/laCerere.ts';
import { t } from '../i18n/t.ts';
import type { Document, Ghidaj } from '../model/document.ts';
import { puncteContur } from '../extensii/formeSelectie.ts';
import { CUTIE_GOALA, uneste } from '../geom/cutie.ts';
import { conturElement, esteContur } from '../model/forme.ts';
import { elementeFoaie } from '../model/lume.ts';
import type { CerereTaiere, Cutit } from '../model/taiere.ts';
import type { RezultatActiune } from '../ui/actiuni.ts';
import type { TaiereCalculata } from '../ui/actiuniDocument.ts';
import { citesteNumar, textNumar } from '../ui/numar.ts';
import { useLimba } from '../ui/useLimba.ts';
import { GrupuriTaiere, type NumeParti } from './GrupuriTaiere.tsx';
import { PanouriTaiere, type GrilaTaiere } from './PanouriTaiere.tsx';
import { corziAproximative, cutiePuncte, dintiAproximativi, type Polilinie, type RegiuneAproximativa } from './cutitCalcul.ts';
import { imbinareDin, intreDin, schimbaOptiuniTaiere, useOptiuniTaiere } from './optiuniTaiere.ts';
import './taiere.css';

/** Mesajele modulului, ca date (ADR 0086): cine îl încarcă le așteaptă (`cuMesaje`); un refuz îl vede tot el. */
export const mesaje = mesajeGata();
mesaje.catch(() => undefined);

/**
 * Panoul Convertește (felia 10.3↑d) vine în aceeași bucată, adus de aici: amândouă folosesc `taiere.css`, iar o foaie de stil
 * împărțită de două bucăți la cerere ar ieși într-o bucată comună doar de CSS, pe care harta importurilor (ADR 0098) o
 * pomenește fără fișierul ei (poarta din `scripts/build-determinist.ts`).
 */
export { PanouConversie } from './PanouConversie.tsx';
/** Unealta Cuțit (ADR 0181, felia 10.3↑f) vine tot de aici, din același motiv (`taiere.css`). */
export { UnealtaCutit } from './UnealtaCutit.tsx';

/**
 * Panoul Taie (ADR 0180 §3, §4, §5; feliile 10.3↑, 10.3↑b și 10.3↑c), adus la cerere din extensia barei: cu ce se taie (linia
 * verticală X, orizontală Y, linia prin X, Y la un unghi, un ghidaj al foii sau ultima formă aleasă, cu Shift + clic, care se
 * poate șterge după tăiere), opțiunile tăierii (ADR 0181 §2: „Închide bucățile”, „Prelungește capetele”, „Păstrează”; ținute în
 * browser, aceleași ca în bara Cuțitului) și Taie; „Decupează la ultima formă aleasă” (ce se păstrează, ce se face cu formele
 * care trec granița) și „Taie la intersecții”, fiecare cu butonul lui. Cât e deschis, linia se vede pe pânză. Calculul e al
 * workerului CAM, pe documentul din clipa clicului; tăierea se aplică prin acțiunea `document.taie`, într-un pas de anulare,
 * doar dacă desenul nu s-a schimbat între timp.
 */

/**
 * Linia de tăiere de arătat pe pânză, în mm ai foii (verticala, orizontala sau linia prin x, y la unghiul dat), sau nimic. Cu
 * spațiu sau suprapunere (ADR 0181 §2), `fasie`: lățimea lor, arătată ca două linii paralele, la jumătate de fiecare parte. Cu
 * îmbinare (§6), `dinti`: drumul ei pe coardele formelor alese, ca polilinii în mm.
 */
type DesenLinie = { readonly fasie?: number; readonly dinti?: ReadonlyArray<ReadonlyArray<{ readonly x: number; readonly y: number }>> };
type Linie =
  | ({ readonly axa: 'x' | 'y'; readonly v: number } & DesenLinie)
  | ({ readonly axa: 'u'; readonly x: number; readonly y: number; readonly unghi: number } & DesenLinie);
/** Sau grila tăierii în panouri (ADR 0181 §7). */
export type LinieTaiere = Linie | GrilaTaiere | null;

type Fel = 'x' | 'y' | 'unghi' | 'ghidaj' | 'forma';
// Din felia 28.1↑o, rezultatul (reușita sau refuzul) stă în zona „mesaj”; panoul ține doar calculul și așteptarea întrebării.
type Stare = { readonly fel: 'calcul' } | { readonly fel: 'astept' };

/** Peste atâtea puncte ale formelor alese, dinții nu se mai arată pe pânză (doar linia). */
const PLAFON_PUNCTE = 200_000;

/** Formele alese, ca regiuni aproximate (contururile lor închise, ca polilinii la 0,05 mm), pentru dinții arătați (ADR 0181 §6). */
function regiuniAlese(doc: Document, selectie: readonly string[], indexFoaie: number): RegiuneAproximativa[] {
  const ids = new Set(selectie);
  const pe = new Map<string, Polilinie[]>();
  let n = 0;
  for (const e of elementeFoaie(doc, indexFoaie)) {
    if (!ids.has(e.instanta) || !esteContur(e)) continue;
    let c;
    try {
      c = conturElement(e);
    } catch {
      continue;
    }
    if (!c.inchis) continue;
    const p = puncteContur(c, 0.05).map(([x, y]) => ({ x, y }));
    n += p.length;
    if (n > PLAFON_PUNCTE) return [];
    if (p.length >= 3) pe.set(e.instanta, [...(pe.get(e.instanta) ?? []), { puncte: p, inchis: true, cutie: cutiePuncte(p) }]);
  }
  return [...pe].map(([instanta, contururi]) => ({ instanta, contururi, cutie: contururi.reduce((u, c) => uneste(u, c.cutie), CUTIE_GOALA) }));
}

/** Un număr rotunjit la 0,001 mm, cu virgulă în română. */
const numar = (x: number, virgula: boolean): string => textNumar(Math.round(x * 1000) / 1000, virgula);

export function PanouTaiere({ doc, indexFoaie = 0, selectie, ghidaje, centru, onLinie, onTaie, onAseaza, onInchide, spuneRefuz }: {
  /**
   * Refuzul tăierii (felia 28.1↑o): stă în zona „mesaj” a editării, nu în panou. Reușita trece prin `onTaie`, cu textul ei,
   * care ia locul numelui acțiunii în zonă.
   */
  readonly spuneRefuz: (text: string) => void;
  readonly doc: Document;
  /** Foaia activă (ADR 0210 §1): pe ea se taie. */
  readonly indexFoaie?: number;
  /** Selecția aplicației: id-urile instanțelor. */
  readonly selectie: readonly string[];
  readonly ghidaje: readonly Ghidaj[];
  /** Mijlocul formelor alese, în mm ai foii: de aici pornesc X și Y. */
  readonly centru: { readonly x: number; readonly y: number } | null;
  /** Linia de arătat pe pânză (sau nimic, cât valoarea nu e bună). */
  readonly onLinie: (l: LinieTaiere) => void;
  /** Aplică o tăiere calculată (acțiunea `document.taie`), cu verdictul ei; `text` spune în zona „mesaj” ce s-a tăiat. */
  readonly onTaie: (t: TaiereCalculata, text: string) => RezultatActiune;
  /** „Așază pe foi” pe alegerea de acum (după „Taie în panouri”, panourile); lipsă: fără butonul din blocul panourilor. */
  readonly onAseaza?: () => void;
  readonly onInchide: () => void;
}): ReactElement {
  const virgula = useLimba() === 'ro';
  const [fel, setFel] = useState<Fel>('x');
  const [textX, setTextX] = useState(() => (centru ? numar(centru.x, virgula) : ''));
  const [textY, setTextY] = useState(() => (centru ? numar(centru.y, virgula) : ''));
  const [textUx, setTextUx] = useState(() => (centru ? numar(centru.x, virgula) : ''));
  const [textUy, setTextUy] = useState(() => (centru ? numar(centru.y, virgula) : ''));
  const [textUnghi, setTextUnghi] = useState(() => numar(45, virgula));
  const [ghidaj, setGhidaj] = useState(() => ghidaje[0]?.id ?? '');
  // Opțiunile tăierii (ADR 0181 §2), aceleași ca în bara Cuțitului.
  const optiuni = useOptiuniTaiere();
  const inchide = optiuni.inchide;
  const [pastreaza, setPastreaza] = useState<'inauntru' | 'afara'>('inauntru');
  const [trec, setTrec] = useState<'taie' | 'sterge' | 'intregi'>('taie');
  const [stare, setStare] = useState<Stare | null>(null);
  const semnal = useRef<AbortController | null>(null);
  useEffect(() => () => { semnal.current?.abort(); }, []);
  // Rezultatul stă sub blocuri, iar panoul (cel mult 70 % din fereastră) se derulează: adus în vedere la fiecare schimbare.
  const randStare = useRef<HTMLParagraphElement | null>(null);
  useEffect(() => { if (stare) randStare.current?.scrollIntoView({ block: 'nearest' }); }, [stare]);

  const g = ghidaje.find((x) => x.id === ghidaj) ?? null;
  const x = citesteNumar(textX, true), y = citesteNumar(textY, true);
  const ux = citesteNumar(textUx, true), uy = citesteNumar(textUy, true), unghi = citesteNumar(textUnghi, true);
  // Cuțitul-formă: ultima formă aleasă (Shift + clic), cu cel puțin o formă de tăiat înaintea ei.
  const forma = selectie.length >= 2 ? (selectie[selectie.length - 1] ?? null) : null;
  // Un cuțit-formă închis (toate contururile lui închise) are înăuntru și în afară, nu capete de prelungit.
  const formaInchisa = useMemo(() => {
    if (!forma) return false;
    const es = elementeFoaie(doc, indexFoaie).filter((e) => e.instanta === forma);
    try {
      return es.length > 0 && es.every((e) => esteContur(e) && conturElement(e).inchis);
    } catch {
      return false;
    }
  }, [doc, forma, indexFoaie]);
  const cutit: Cutit | null = fel === 'x' ? (x === null ? null : { fel: 'x', x }) : fel === 'y' ? (y === null ? null : { fel: 'y', y })
    : fel === 'unghi' ? (ux === null || uy === null || unghi === null ? null : { fel: 'unghi', x: ux, y: uy, unghi })
      : fel === 'ghidaj' ? (g ? { fel: 'ghidaj', id: g.id } : null) : forma ? { fel: 'forma', id: forma } : null;
  // Spațiul sau suprapunerea (ADR 0181 §2), doar cu închidere; îmbinarea (§6), doar la liniile drepte; pe pânză, fâșia sau dinții.
  const intre = intreDin(optiuni);
  const drept = fel === 'x' || fel === 'y' || fel === 'unghi' || fel === 'ghidaj';
  const im = imbinareDin(optiuni, drept);
  // Dreapta liniei (un punct și direcția ei), pentru dinții arătați pe coardele formelor alese.
  const dreapta = fel === 'x' ? (x === null ? null : { A: { x, y: 0 }, u: { x: 0, y: 1 } }) : fel === 'y' ? (y === null ? null : { A: { x: 0, y }, u: { x: 1, y: 0 } })
    : fel === 'unghi' ? (ux === null || uy === null || unghi === null ? null : { A: { x: ux, y: uy }, u: { x: Math.cos((unghi * Math.PI) / 180), y: Math.sin((unghi * Math.PI) / 180) } })
      : fel === 'ghidaj' && g ? (g.axa === 'x' ? { A: { x: g.poz, y: 0 }, u: { x: 0, y: 1 } } : { A: { x: 0, y: g.poz }, u: { x: 1, y: 0 } }) : null;
  const regiuni = useMemo(() => (im ? regiuniAlese(doc, selectie, indexFoaie) : []), [doc, selectie, indexFoaie, im !== undefined]);
  // Dinții arătați, calculați din nou doar când se schimbă formele, linia sau modelul (nu la fiecare randare); intră în cheia
  // liniei printr-o semnătură (câte puncte și suma lor).
  const cheieDreapta = dreapta ? `${dreapta.A.x},${dreapta.A.y},${dreapta.u.x},${dreapta.u.y}` : '';
  const cheieIm = im ? `${im.model},${im.pas},${im.inaltime},${im.raza}` : '';
  const { dinti, semnatura } = useMemo(() => {
    const d = im && dreapta ? dintiAproximativi(dreapta.A, dreapta.u, corziAproximative(dreapta.A, dreapta.u, -Infinity, Infinity, regiuni), im) : [];
    return { dinti: d, semnatura: d.reduce((s, p) => s + p.length + p.reduce((a, q) => a + q.x * 1.3 + q.y, 0), 0).toFixed(3) };
  }, [regiuni, cheieDreapta, cheieIm]);
  const desprel = im ? { dinti } : intre ? { fasie: intre.latime } : {};
  const linie: Linie | null = fel === 'x' ? (x === null ? null : { axa: 'x', v: x, ...desprel }) : fel === 'y' ? (y === null ? null : { axa: 'y', v: y, ...desprel })
    : fel === 'unghi' ? (ux === null || uy === null || unghi === null ? null : { axa: 'u', x: ux, y: uy, unghi, ...desprel })
      : fel === 'ghidaj' && g ? { axa: g.axa, v: g.poz, ...desprel } : null;
  const cheieLinie = linie ? `${linie.axa === 'u' ? `u${linie.x},${linie.y},${linie.unghi}` : `${linie.axa}${linie.v}`}|${linie.fasie ?? ''}|${semnatura}` : '';
  // „Păstrează”, cu numele părților după cuțit: deasupra / dedesubt la orizontală, înăuntru / în afară la un cuțit închis.
  const orizontala = fel === 'y' || (fel === 'ghidaj' && g?.axa === 'y');
  const numeParti: NumeParti = orizontala ? ['deasupra', 'dedesubt'] : fel === 'forma' && formaInchisa ? ['inauntru', 'afara'] : ['stanga', 'dreapta'];
  // „Prelungește capetele” are sens doar la un cuțit-formă deschis (liniile sunt deja întregi).
  const cuCapete = fel === 'forma' && !formaInchisa;
  // Linia de pe pânză urmează valoarea (cheia ei), nu fiecare randare; cât lucrezi în blocul panourilor, pânza arată grila lor.
  const [grila, setGrila] = useState(false);
  useEffect(() => { if (!grila) onLinie(linie); }, [cheieLinie, grila]);
  const laLinie = (): void => { setGrila(false); };
  useEffect(() => () => { onLinie(null); }, [onLinie]);

  const motiv = selectie.length === 0 ? t('editare.taiere.motiv.nimic-ales')
    : cutit === null ? t(fel === 'ghidaj' ? 'editare.taiere.fara-ghidaje' : fel === 'forma' ? 'editare.taiere.forma.lipsa' : 'editare.taiere.motiv.valoare') : null;

  /** Tăierea, calculată de worker pe documentul de acum; aplicată prin acțiunea documentului. Un eșec (nu o anulare) merge în jurnal. */
  const ruleaza = (cu: Cutit, o: Omit<CerereTaiere, 'cutit' | 'alese'>): void => {
    if (selectie.length === 0 || stare?.fel === 'calcul') return;
    const laCerere = doc;
    const s = new AbortController();
    semnal.current?.abort();
    semnal.current = s;
    setStare({ fel: 'calcul' });
    const refuz = (text: string): void => { setStare(null); spuneRefuz(text); };
    const cade = (e: unknown): void => {
      if (s.signal.aborted) return;
      reportError(new Error(`tăierea vectorilor: ${e instanceof Error ? e.message : String(e)}`));
      refuz(t('editare.taiere.eroare'));
    };
    import('../ui/actiuniExportCalcul.ts').then((calc) => {
      if (s.signal.aborted) return;
      calc.taieVectorii(laCerere, { cutit: cu, alese: [...selectie], ...o }, s.signal, indexFoaie, () => { if (!s.signal.aborted) setStare({ fel: 'astept' }); }).then((r) => {
        if (s.signal.aborted) return;
        if (!r.ok) {
          const nimic = cu.fel === 'intersectii' ? 'editare.taiere.motiv.nimic-intersectii' : cu.fel === 'decupare' ? 'editare.taiere.motiv.nimic-decupat' : null;
          refuz(t(r.motiv === 'nimic-taiat' && nimic ? nimic : `editare.taiere.motiv.${r.motiv}`));
          return;
        }
        const parti = String(r.ids.length);
        const text = cu.fel === 'decupare'
          ? t('editare.taiere.decupat', { n: String(r.degrupate.length), s: String(r.sterse.length), parti })
          : r.scoase > 0
            ? t('editare.taiere.gata-scoase', { n: String(r.forme), parti, s: String(r.scoase) })
            : t('editare.taiere.gata', { n: String(r.forme), parti });
        const sters = cu.fel === 'forma' && r.sterse.includes(cu.id) ? ` ${t('editare.taiere.cutit-sters')}` : '';
        const v = onTaie({ doc: laCerere, degrupate: r.degrupate, ids: r.ids, sterse: r.sterse, ...(r.surori ? { surori: r.surori } : {}) }, text + sters);
        if (v.ok) setStare(null);
        else refuz(t(v.motiv));
      }, (e: unknown) => { if (!(e instanceof calc.CalculAnulat)) cade(e); });
    }, cade);
  };
  const taie = (): void => {
    if (cutit === null) return;
    ruleaza(cutit, {
      inchide, pastreaza: optiuni.pastreaza, prelungeste: cuCapete ? optiuni.prelungeste : 'nu', stergeCutitul: fel === 'forma' && optiuni.stergeCutitul,
      ...(intre ? { intre } : {}),
      ...(im ? { imbinare: im } : {}),
    });
  };
  const intersectii = (): void => { ruleaza({ fel: 'intersectii' }, { inchide: false }); };
  const decupeaza = (): void => { if (forma) ruleaza({ fel: 'decupare', id: forma, pastreaza, trec }, { inchide }); };
  const bifaInchide = (v: boolean): void => { schimbaOptiuniTaiere({ inchide: v }); };

  return (
    <>
      <fieldset className="campuri-taiere" onFocus={laLinie} onPointerDown={laLinie}>
        <legend>{t('editare.taiere.cu')}</legend>
        <label className="rand-taiere">
          <input type="radio" name="taiere-cu" checked={fel === 'x'} data-taiere="cu-x" onChange={() => { setFel('x'); }} />
          <span>{t('editare.taiere.x')}</span>
          <input className="camp-taiere" value={textX} inputMode="decimal" data-taiere="x" aria-label={t('editare.taiere.x')}
            onFocus={() => { setFel('x'); }} onChange={(e) => { setTextX(e.target.value); }} />
          <span>mm</span>
        </label>
        <label className="rand-taiere">
          <input type="radio" name="taiere-cu" checked={fel === 'y'} data-taiere="cu-y" onChange={() => { setFel('y'); }} />
          <span>{t('editare.taiere.y')}</span>
          <input className="camp-taiere" value={textY} inputMode="decimal" data-taiere="y" aria-label={t('editare.taiere.y')}
            onFocus={() => { setFel('y'); }} onChange={(e) => { setTextY(e.target.value); }} />
          <span>mm</span>
        </label>
        <label className="rand-taiere">
          <input type="radio" name="taiere-cu" checked={fel === 'unghi'} data-taiere="cu-unghi" onChange={() => { setFel('unghi'); }} />
          <span className="rand-taiere-lung">{t('editare.taiere.unghi')}</span>
        </label>
        <div className="campuri-unghi">
          <span>X</span>
          <input className="camp-taiere" value={textUx} inputMode="decimal" data-taiere="unghi-x" aria-label={t('editare.taiere.unghi.x')}
            onFocus={() => { setFel('unghi'); }} onChange={(e) => { setTextUx(e.target.value); }} />
          <span>Y</span>
          <input className="camp-taiere" value={textUy} inputMode="decimal" data-taiere="unghi-y" aria-label={t('editare.taiere.unghi.y')}
            onFocus={() => { setFel('unghi'); }} onChange={(e) => { setTextUy(e.target.value); }} />
          <span>{t('editare.taiere.unghi.la')}</span>
          <input className="camp-taiere camp-unghi" value={textUnghi} inputMode="decimal" data-taiere="unghi" aria-label={t('editare.taiere.unghi.alfa')}
            onFocus={() => { setFel('unghi'); }} onChange={(e) => { setTextUnghi(e.target.value); }} />
          <span>°</span>
        </div>
        <label className="rand-taiere">
          <input type="radio" name="taiere-cu" checked={fel === 'ghidaj'} disabled={ghidaje.length === 0} data-taiere="cu-ghidaj" onChange={() => { setFel('ghidaj'); }} />
          <span>{t('editare.taiere.ghidaj')}</span>
          <select className="camp-taiere" value={ghidaj} disabled={ghidaje.length === 0} data-taiere="ghidaj" aria-label={t('editare.taiere.ghidaj')}
            onFocus={() => { setFel('ghidaj'); }} onChange={(e) => { setGhidaj(e.target.value); setFel('ghidaj'); }}>
            {ghidaje.map((x) => (
              <option key={x.id} value={x.id}>{t(x.axa === 'x' ? 'editare.taiere.ghidaj.x' : 'editare.taiere.ghidaj.y', { poz: numar(x.poz, virgula) })}</option>
            ))}
          </select>
        </label>
        <label className="rand-taiere" title={t('editare.taiere.forma.titlu')}>
          <input type="radio" name="taiere-cu" checked={fel === 'forma'} data-taiere="cu-forma" onChange={() => { setFel('forma'); }} />
          <span className="rand-taiere-lung">{t('editare.taiere.forma')}</span>
        </label>
        <label className="bifa-taiere bifa-sub-rand" title={t('editare.taiere.forma.sterge.titlu')}>
          <input type="checkbox" checked={optiuni.stergeCutitul} data-taiere="sterge-cutitul" onChange={(e) => { schimbaOptiuniTaiere({ stergeCutitul: e.target.checked }); }} />
          <span>{t('editare.taiere.forma.sterge')}</span>
        </label>
      </fieldset>
      <label className="bifa-taiere" title={t('editare.taiere.inchide.titlu')}>
        <input type="checkbox" checked={inchide} data-taiere="inchide" onChange={(e) => { bifaInchide(e.target.checked); }} />
        <span>{t('editare.taiere.inchide')}</span>
      </label>
      <GrupuriTaiere loc="taiere" parti={numeParti} cuCapete={cuCapete} drept={drept} />
      {motiv ? <p className="motiv-retea" role="status" data-testid="taiere-motiv">{motiv}</p> : (
        <p className="stare-taiere">
          {fel === 'forma' ? t('editare.taiere.forma.alese', { n: String(selectie.length - 1) }) : t('editare.taiere.alese', { n: String(selectie.length) })}
        </p>
      )}
      <div className="butoane-retea">
        <button type="button" className="principal" data-taiere="taie" disabled={motiv !== null || stare?.fel === 'calcul'} onClick={taie}>{t('editare.taiere.taie')}</button>
      </div>
      <PanouriTaiere doc={doc} indexFoaie={indexFoaie} selectie={selectie} activ={grila} onActiv={() => { setGrila(true); }} onGrila={onLinie} onTaie={onTaie} spuneRefuz={spuneRefuz}
        {...(onAseaza ? { onAseaza } : {})} />
      <fieldset className="campuri-taiere">
        <legend>{t('editare.taiere.decupare')}</legend>
        <p className="stare-taiere">{t('editare.taiere.decupare.text')}</p>
        <div className="rand-optiuni-taiere" role="radiogroup" aria-label={t('editare.taiere.pastreaza')}>
          <span>{t('editare.taiere.pastreaza')}</span>
          {(['inauntru', 'afara'] as const).map((x) => (
            <label key={x}>
              <input type="radio" name="taiere-pastreaza" checked={pastreaza === x} data-taiere={`pastreaza-${x}`} onChange={() => { setPastreaza(x); }} />
              {t(`editare.taiere.pastreaza.${x}`)}
            </label>
          ))}
        </div>
        <div className="rand-optiuni-taiere" role="radiogroup" aria-label={t('editare.taiere.trec')}>
          <span>{t('editare.taiere.trec')}</span>
          {(['taie', 'sterge', 'intregi'] as const).map((x) => (
            <label key={x}>
              <input type="radio" name="taiere-trec" checked={trec === x} data-taiere={`trec-${x}`} onChange={() => { setTrec(x); }} />
              {t(`editare.taiere.trec.${x}`)}
            </label>
          ))}
        </div>
        <label className="bifa-taiere" title={t('editare.taiere.inchide.titlu')}>
          <input type="checkbox" checked={inchide} data-taiere="inchide-decupare" onChange={(e) => { bifaInchide(e.target.checked); }} />
          <span>{t('editare.taiere.inchide')}</span>
        </label>
        {forma ? null : <p className="motiv-retea" data-testid="decupare-motiv">{t('editare.taiere.decupare.lipsa')}</p>}
        <div className="butoane-retea">
          <button type="button" data-taiere="decupeaza" disabled={!forma || stare?.fel === 'calcul'} onClick={decupeaza}>{t('editare.taiere.decupeaza')}</button>
        </div>
      </fieldset>
      <fieldset className="campuri-taiere">
        <legend>{t('editare.taiere.intersectii')}</legend>
        <p className="stare-taiere">{t('editare.taiere.intersectii.text')}</p>
        <div className="butoane-retea">
          <button type="button" data-taiere="intersectii" disabled={selectie.length === 0 || stare?.fel === 'calcul'} onClick={intersectii}>{t('editare.taiere.intersectii.taie')}</button>
        </div>
      </fieldset>
      {stare ? (
        <p ref={randStare} className="stare-taiere" role="status" data-testid="taiere-stare">
          {stare.fel === 'calcul' ? t('editare.taiere.calcul') : t('editare.surori.astept')}
        </p>
      ) : null}
      <div className="butoane-retea">
        <button type="button" data-taiere="inchide-panoul" onClick={onInchide}>{t('editare.retea.inchide')}</button>
      </div>
    </>
  );
}

/**
 * Linia de tăiere pe pânză, cât panoul e deschis: punctată, de-a curmezișul ferestrei, la X, la Y sau prin X, Y la unghiul ei;
 * cu spațiu sau suprapunere, și fâșia lor (două linii paralele, mai rar punctate, la jumătate din lățime de fiecare parte); cu
 * îmbinare, dinții ei pe coardele formelor alese (aproximați; tăierea e a workerului).
 */
export function LiniaTaierii({ linie, vedere, marime }: {
  readonly linie: LinieTaiere;
  readonly vedere: Vedere;
  readonly marime: { readonly latime: number; readonly inaltime: number };
}): ReactElement | null {
  if (!linie) return null;
  if (linie.axa === 'grila') {
    // Grila panourilor: liniile ei, în cutia formelor, și cutia, punctată mai rar.
    const X = (x: number): number => vedere.tx + x * vedere.scara, Y = (y: number): number => vedere.ty - y * vedere.scara;
    const k = linie.cutie;
    return (
      <svg className="rigle-desen linia-taierii" width={marime.latime} height={marime.inaltime} aria-hidden="true" data-testid="taiere-linia" data-axa="grila"
        data-coloane={linie.xs.length + 1} data-randuri={linie.ys.length + 1}>
        <rect x={X(k.minX)} y={Y(k.maxY)} width={(k.maxX - k.minX) * vedere.scara} height={(k.maxY - k.minY) * vedere.scara} />
        {linie.xs.map((x) => <line key={`x${x}`} x1={X(x)} y1={Y(k.minY)} x2={X(x)} y2={Y(k.maxY)} />)}
        {linie.ys.map((y) => <line key={`y${y}`} x1={X(k.minX)} y1={Y(y)} x2={X(k.maxX)} y2={Y(y)} />)}
      </svg>
    );
  }
  // Pe ecran: un punct al liniei, direcția ei (y crește în jos) și cât să treacă de toată fereastra.
  const a = linie.axa === 'u' ? (linie.unghi * Math.PI) / 180 : linie.axa === 'x' ? Math.PI / 2 : 0;
  const px = vedere.tx + (linie.axa === 'u' ? linie.x : linie.axa === 'x' ? linie.v : 0) * vedere.scara;
  const py = vedere.ty - (linie.axa === 'u' ? linie.y : linie.axa === 'y' ? linie.v : 0) * vedere.scara;
  const dx = linie.axa === 'x' ? 0 : Math.cos(a), dy = linie.axa === 'y' ? 0 : -Math.sin(a);
  const l = Math.abs(px) + Math.abs(py) + 2 * (marime.latime + marime.inaltime);
  const h = linie.fasie === undefined ? 0 : (linie.fasie / 2) * vedere.scara;
  const paralela = (o: number, cls?: string): ReactElement => (
    <line className={cls} x1={px - dx * l - dy * o} y1={py - dy * l + dx * o} x2={px + dx * l - dy * o} y2={py + dy * l + dx * o} />
  );
  return (
    <svg className="rigle-desen linia-taierii" width={marime.latime} height={marime.inaltime} aria-hidden="true" data-testid="taiere-linia" data-axa={linie.axa}
      data-fasie={linie.fasie ?? 0} data-dinti={linie.dinti?.length ?? 0}>
      {paralela(0)}
      {h > 0 ? paralela(-h, 'fasie-taierii') : null}
      {h > 0 ? paralela(h, 'fasie-taierii') : null}
      {linie.dinti?.map((p, i) => (
        <polyline key={i} className="dinti-taierii" points={p.map((q) => `${vedere.tx + q.x * vedere.scara},${vedere.ty - q.y * vedere.scara}`).join(' ')} />
      ))}
    </svg>
  );
}
