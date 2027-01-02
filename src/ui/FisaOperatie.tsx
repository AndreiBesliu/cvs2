import { type ReactNode } from 'react';
import '../i18n/export.ts';
// Durata în cuvinte (`durata.*`) stă în dicționarul traseului, comun cu cipul timpului de lângă traseu (ADR 0046 §8).
import '../i18n/traseu.ts';
import { t, type CheieSimpla } from '../i18n/t.ts';
import {
  ADANCIME_TEXTURA, AVANS_IMPLICIT, laturiOferite, MARGINI_OPERATIE, pasLateralTextura, PLONJARE_IMPLICITA, samantaUrmatoare, susLaMicron, texturaImplicita,
  TURATIE_IMPLICITA,
} from './actiuniExportTipuri.ts';
import { citesteNumar, faraAmbiguitate } from './numar.ts';
import { grupuriOperatie, type GrupExport } from './exportGrupuri.ts';
import { coborareDesen } from './exportDeseneCalcul.ts';
import {
  DesenAdancime, DesenBanda, DesenCoborare, DesenDopDrept, DesenFreza, DesenFund, DesenGaurire, DesenGolire, DesenIncrustatie,
  DesenCapete, DesenIncrucisari, DesenIntrari, DesenLocasDrept, DesenPerete, DesenRampa, DesenRanduriTextura, DesenRest, DesenScobituri, DesenSens,
  DesenTreapta, DesenUrechi, type DesenComun,
} from './exportDesene.tsx';
import { Card, Cartonase, GrupCartonase, Poza } from './exportPoze.tsx';
import { TextScurt } from './TextScurt.tsx';
import {
  bandaBuna, bandaRand, caneluraAplicabila, cuAceeasiFreza, incrucisariAplicabile, incrucisariDinRand, CHEI_LATURA, CHEI_SENS, decalareAplicabila, decalareDinRand, faraNumar, FELURI_COBORARE, inMargini, numarUrechiScris, jocFolosit, margineBuna, margineDopMica, margineDopPropusa, SENSURI, urechiGresitePeFoi,
  campuriPereteGresite, campuriPernaGresite, campuriRegimGresite, campuriTextura, campuriTexturaGresite, campuriSculaGresite, pasLateralTexturaBun, locuriFreze, regimDinRand, sectiuneDinRand, type FelPereteRand, spatiuFolosit, stareOrigine, type BibliotecaPeFoaie, type BunRand, type DiferentaFreza, type FrezaOferita, type HartieRand,
  type Latura, type OperatieExport, type ParametriIncrucisariRand, type OrigineFreza, type Rand, type StareOrigine, type UndeFreza,
} from './exportRand.ts';

/** Capetele canelurii și formele rampei (ADR 0306 §1, felia 16.B↑b), în ordinea cartonașelor. */
const CAPETE = ['drept', 'inceput', 'sfarsit', 'amandoua', 'fus'] as const;
const FORME_RAMPA = ['liniar', 'lin'] as const;

/** Pseudo-rândul cu care se cer frezele drepte (fundul plat, frezele de rest, dopul, decuparea benzii): doar frezele plate. */
export const RAND_DREPT: Pick<Rand, 'tip' | 'latura'> = { tip: 'buzunar', latura: 'interior' };

/**
 * Lista „Din frezele mele” a unei freze (ADR 0300 §4; a operației din 16.A↑b-3, cele în plus din 16.A↑b-5): „Scrisă de mână”,
 * frezele oferite și, dacă freza din document nu mai e printre ele (alt fel, ștearsă), ea însăși. Fără freze oferite și fără
 * origine, nimic. `eticheta`: cu numele listei în față (la frezele de rest, doar ca etichetă pentru cititorul de ecran).
 */
export function ListaBiblioteca(props: {
  readonly 'data-camp': string; readonly oferite: readonly FrezaOferita[]; readonly origine: OrigineFreza | null | undefined;
  readonly oprit: boolean; readonly eticheta?: boolean; readonly onAlege: (f: FrezaOferita) => void; readonly onMana: () => void;
  /** Freza scrisă de mână e la fel cu una din bibliotecă (ADR 0300 §5, recunoașterea): numele ei, doar arătat. */
  readonly recunoscuta?: string | undefined;
}): ReactNode {
  const { oferite, origine, oprit, eticheta = true, onAlege, onMana, recunoscuta } = props;
  if (oferite.length === 0 && !origine) return null;
  const lista = (
    <select value={origine?.biblioteca.id ?? ''} data-camp={props['data-camp']} disabled={oprit} aria-label={t('export.freza.biblioteca')}
      title={t('export.freza.biblioteca.titlu')} onChange={(ev) => {
        const f = oferite.find((x) => x.id === ev.target.value);
        if (f) onAlege(f);
        else onMana();
      }}>
      <option value="">{recunoscuta !== undefined && !origine ? t('export.freza.de-mana-ca', { nume: recunoscuta }) : t('export.freza.de-mana')}</option>
      {oferite.map((f) => <option key={f.id} value={f.id}>{f.nume}</option>)}
      {origine && !oferite.some((f) => f.id === origine.biblioteca.id) ? <option value={origine.biblioteca.id}>{origine.nume}</option> : null}
    </select>
  );
  return eticheta ? <label className="freza-biblioteca" title={t('export.freza.biblioteca.titlu')}>{t('export.freza.biblioteca')}{lista}</label> : lista;
}

/** Numele câmpului unei diferențe, în propoziția notei (ADR 0300 §5). */
const CAMP_DIFERENTA: Readonly<Record<DiferentaFreza['camp'], CheieSimpla>> = {
  nume: 'export.biblioteca.camp.nume', diametru: 'export.biblioteca.camp.diametru', forma: 'export.biblioteca.camp.forma',
  unghi: 'export.biblioteca.camp.unghi', varf: 'export.biblioteca.camp.varf', raza: 'export.biblioteca.camp.raza', silueta: 'export.biblioteca.camp.silueta',
  turatie: 'export.biblioteca.camp.turatie', avans: 'export.biblioteca.camp.avans', plonjare: 'export.biblioteca.camp.plonjare',
  tais: 'export.biblioteca.camp.tais', lungimeLibera: 'export.biblioteca.camp.lungime-libera', coada: 'export.biblioteca.camp.coada',
};

/**
 * „Pune-o înapoi în bibliotecă” pe o freză ștearsă (ADR 0300 §5, felia 16.A↑b-6): butonul (oprit cât scrie) și motivul unui
 * refuz (biblioteca plină, a unei versiuni mai noi, valorile în afara marginilor ei).
 */
export type InapoiNota = { readonly lucru: boolean; readonly motiv: string | null; readonly onPune: () => void };

/**
 * Nota unei freze față de bibliotecă (ADR 0300 §5, felia 16.A↑b-4): ce s-a schimbat acolo („În bibliotecă, «Plată Ø6» are acum
 * avansul 1 400 (aici 1 000)”), cu „Ia valorile noi” și, dacă și alte freze ale ferestrei o au, „Pe toate (N)”; ștearsă, „nu mai e
 * în bibliotecă”. Niciodată singură: proiectul se schimbă doar la clic.
 */
export function NotaBiblioteca(props: {
  readonly stare: StareOrigine | null; readonly origine: OrigineFreza | null; readonly peToate: number; readonly oprit: boolean;
  readonly fmt: Intl.NumberFormat; readonly onIa: (f: FrezaOferita) => void; readonly onIaToate: (f: FrezaOferita) => void;
  /** „Pune-o înapoi în bibliotecă”, pe o freză ștearsă (felia 16.A↑b-6); lipsă = fără buton. */
  readonly inapoi?: InapoiNota | undefined;
}): ReactNode {
  const { stare, origine, peToate, oprit, fmt, onIa, onIaToate, inapoi } = props;
  if (stare?.fel === 'stearsa' && origine) {
    return (
      <p className="nota-biblioteca" data-nota="biblioteca-stearsa">
        {t('export.biblioteca.stearsa', { nume: origine.nume })}
        {inapoi && (
          <button type="button" data-buton="pune-inapoi" disabled={oprit || inapoi.lucru} aria-busy={inapoi.lucru || undefined}
            onClick={inapoi.onPune}>
            {t('export.biblioteca.inapoi')}
          </button>
        )}
        {inapoi?.motiv && <span className="nota-motiv" data-nota="inapoi-motiv" role="status">{inapoi.motiv}</span>}
      </p>
    );
  }
  if (stare?.fel !== 'schimbata') return null;
  const val = (x: number | string | null): string => (x === null ? '—' : typeof x === 'number' ? fmt.format(x) : `«${x}»`);
  const ce = stare.diferente.map((d) => t('export.biblioteca.diferenta', { camp: t(CAMP_DIFERENTA[d.camp]), acolo: val(d.acolo), aici: val(d.aici) })).join(', ');
  return (
    <p className="nota-biblioteca" data-nota="biblioteca-schimbata">
      {t('export.biblioteca.schimbata', { nume: stare.freza.nume, ce })}
      <button type="button" data-buton="ia-valorile-noi" disabled={oprit} onClick={() => { onIa(stare.freza); }}>{t('export.biblioteca.ia')}</button>
      {peToate > 1 && (
        <button type="button" data-buton="ia-valorile-noi-toate" disabled={oprit} onClick={() => { onIaToate(stare.freza); }}>
          {t('export.biblioteca.ia-toate', { n: peToate })}
        </button>
      )}
    </p>
  );
}

/**
 * Fișa unei operații în fereastra exportului (ADR 0290, felia 28.8↑f-3): titlul, locul în ordinea tăierii, grupurile felului ei
 * (fiecare cu desenul, explicația, câmpurile și greșelile lui) și greșelile rămase fără grup. E o componentă de sine stătătoare:
 * fereastra exportului o pune una sub alta, iar Clasicul (28.2↑) și Pas cu pas (28.4↑) o pot pune în panoul lor, cu același
 * context. Starea (rândurile, verificările, schimbarea) rămâne a celui care o folosește și intră prin `ContextFisa`.
 */

/** Ce îi dă fișei cel care o arată: rândurile și starea lor, verificările, schimbarea, formatele, grupul și frezele de rest. */
export interface ContextFisa {
  /** Operația fiecărei chei și rândul ei de câmpuri (textele scrise de om). */
  readonly dupaCheie: ReadonlyMap<string, OperatieExport>;
  readonly param: Readonly<Record<string, Rand>>;
  readonly doarCitire: boolean;
  readonly schimba: (id: string, p: Partial<Rand>) => void;
  readonly randBun: (p: Rand | undefined) => BunRand;
  /**
   * Greșelile rândului, fiecare cu grupul în care se spune; la un T cu două freze, și ce face „Dă-i T{n}” pe freza din grupul
   * acela (ADR 0291 §2a, felia 28.8↑j).
   */
  readonly greseliRand: (cheie: string) => ReadonlyArray<readonly [string, GrupExport, ReparatieT?]>;
  /** Un T cu două freze diferite (numărul și cele două diametre scrise), dacă e. */
  readonly conflict: readonly [number, ReadonlyMap<string, string>] | undefined;
  /**
   * Rândul „pe hârtie” (ADR 0291, felia 28.8↑h): adâncimea tăiată, trecerile și găurirea, cum le face lucrarea cu valorile
   * scrise. Desenele, nota trecerilor și câmpul ieșirii le citesc de aici, nu din formule copiate.
   */
  readonly hartie: (cheie: string, p: Rand) => HartieRand;
  readonly taieturaRand: (p: Rand) => Latura | 'buzunar' | 'gaurire' | 'vcarve' | 'tesire' | 'textura' | 'incrustatie' | 'incrustatie-drept';
  readonly text: (x: number) => string;
  readonly fmtFreza: Intl.NumberFormat;
  readonly fmtTrecere: Intl.NumberFormat;
  readonly supracursaCitita: number | null;
  readonly cuSupracursa: boolean;
  readonly onAlegeUrechi: ((cheie: string, urechi: { readonly numar: number; readonly latime: number; readonly grosime: number }) => void) | undefined;
  /** „Inversează pe desen…” (ADR 0306 §2, felia 16.B↑c-2): modul pânzei pentru încrucișările operației `cheie`, cu valorile rândului. */
  readonly onAlegeIncrucisari: ((cheie: string, p: ParametriIncrucisariRand) => void) | undefined;
  /** Frezele de rest ale buzunarului, ale fundului plat sau ale dopului, ca listă de câmpuri (cu listele lor „Din frezele mele”). */
  readonly frezeRest: (cheie: string, p: Rand, fel: 'buzunar' | 'fund' | 'dop', oprit: boolean) => ReactNode;
  /** Grupul unei întrebări: desenul și explicația în stânga, câmpurile și greșelile în dreapta (comun cu foaia și mașina). */
  readonly grup: (id: GrupExport, fisa: string, corp: ReactNode, greseli?: ReadonlyArray<string | Greseala>, desen?: (c: DesenComun) => ReactNode, text?: CheieSimpla) => ReactNode;
  /**
   * Frezele din „Frezele mele” care merg pe tăietura rândului (ADR 0300 §4, felia 16.A↑b-3), cu setul materialului foii lui
   * (`material`, felia 16.A↑g-4); lipsă = fără listă.
   */
  readonly frezeOferite: ((r: Pick<Rand, 'tip' | 'latura' | 'decupare3d'>, material: string | null) => readonly FrezaOferita[]) | undefined;
  /**
   * Freza aleasă din listă pe locul dat al rândului (lipsă: freza operației): T-ul, Ø-ul, pașii, originea și, la freza operației,
   * forma (ADR 0300 §4, felia 16.A↑b-5).
   */
  readonly alegeFreza: (cheie: string, f: FrezaOferita, unde?: UndeFreza) => void;
  /**
   * Toată biblioteca cu CAM, pentru nota „s-a schimbat în bibliotecă” (ADR 0300 §5, felia 16.A↑b-4), pe materialul foii
   * rândului (felia 16.A↑g-4); null cât nu e citită.
   */
  readonly bibliotecaToata: BibliotecaPeFoaie | null;
  /** „Ia valorile noi” pe un loc al rândului. */
  readonly iaValorileNoi: (cheie: string, unde: UndeFreza, f: FrezaOferita) => void;
  /** „Ia valorile noi” pe toate locurile ferestrei cu freza aceea din bibliotecă. */
  readonly iaValorileNoiPeToate: (f: FrezaOferita) => void;
  /** „Pune-o înapoi în bibliotecă” pe un loc al rândului (ADR 0300 §5, felia 16.A↑b-6); lipsă = fără buton. */
  readonly inapoi: (cheie: string, unde: UndeFreza) => InapoiNota | undefined;
  /**
   * „Pe toate (N)”: câte freze ale ferestrei vin din freza `id` a bibliotecii și diferă de ea, cu ale rândurilor reliefului (felia
   * 18.1↑d-5); lipsă = doar rândurile acestor fișe (`cuAceeasiFreza`).
   */
  readonly peToate?: (id: string) => number;
}

/** „Dă-i T{n}” pe o freză ciocnită (ADR 0291 §2a, felia 28.8↑j): numărul nou și scrierea lui pe rând. */
export type ReparatieT = { readonly numar: number; readonly fa: () => void };
/** O greșeală a unui grup, cu butonul care o repară, dacă are unul (felia 28.8↑j). */
export type Greseala = { readonly text: string; readonly buton?: ReactNode };

export function FisaOperatie({ cheie, loc, total, c: ctx }: {
  /** `loc`: locul în ordinea tăierii (de la 0), din `total` (al ferestrei; cu „Toate foile”, al foii, 28.8↑q). */
  readonly cheie: string; readonly loc: number; readonly total: number; readonly c: ContextFisa;
}): ReactNode {
  const {
    dupaCheie, param, doarCitire, schimba, randBun, greseliRand, conflict, hartie, taieturaRand, text, fmtFreza, fmtTrecere,
    supracursaCitita, cuSupracursa, onAlegeUrechi, onAlegeIncrucisari, frezeRest, grup, frezeOferite, alegeFreza, bibliotecaToata,
    iaValorileNoi, iaValorileNoiPeToate, inapoi, peToate,
  } = ctx;
  const o = dupaCheie.get(cheie);
  const p = o ? param[o.cheie] : undefined;
  if (!o || !p) return null;
  // Grosimea foii rândului (cu „Toate foile”, a foii lui, 28.8↑q).
  const grosimeFoaie = o.grosime;
  // Urechile față de foaie, adâncime și freză (felia 28.9↑g-3): câmpul de schimbat se marchează; greșeala o scrie fereastra.
  // Cu „Toate foile”, și pe celelalte foi ale unei piese comune (felia 28.9↑g-5).
  const urechiRele = urechiGresitePeFoi(p, o).map((x) => x.g);
  const b = randBun(p);
  // Rândul are căi deschise (ADR 0037 §12): doar pe linie, fără urechi, rampă, intrări și degajări, cu motivul în titlu.
  const deschis = o.deschise > 0;
  // Decuparea 3D (ADR 0352): pe un model sau pe un relief, tăietura e doar profilul pe dinafară, pe silueta văzută de sus.
  const dec3d = o.decupare3d === true;
  // Pe un buzunar (ADR 0069 §1) și pe o găurire (ADR 0087 §1), ce e al profilului e oprit, cu motivul în titlu, ca pe
  // o cale deschisă.
  const buz = p.tip === 'buzunar', gaura = p.tip === 'gaurire', vc = p.tip === 'vcarve', tes = p.tip === 'tesire', tx = p.tip === 'textura';
  const nuProfil = buz || gaura || vc || tes || tx;
  const titluDeschis = deschis ? t('export.deschise.titlu') : buz ? t('export.buzunar.nu-se-aplica') : gaura ? t('export.gaurire.nu-se-aplica')
    : vc ? t('export.vcarve.nu-se-aplica') : tes ? t('export.tesire.nu-se-aplica') : tx ? t('export.textura.nu-se-aplica') : undefined;
  const greseli = greseliRand(o.cheie);
  // Biblioteca văzută pe materialul foii rândului (ADR 0305 §3, felia 16.A↑g-4): cu „Toate foile”, a foii lui.
  const material = o.material ?? null;
  const bib = bibliotecaToata ? bibliotecaToata(material) : null;
  // Frezele din „Frezele mele” care merg pe tăietura rândului (ADR 0300 §4, felia 16.A↑b-3).
  const oferite = frezeOferite ? frezeOferite(p, material) : [];
  // Frezele drepte, pentru frezele în plus ale rândului (ADR 0300 §4, felia 16.A↑b-5).
  const drepte = frezeOferite ? frezeOferite(RAND_DREPT, material) : [];
  // Fiecare freză a rândului față de bibliotecă (ADR 0300 §5, felia 16.A↑b-4): nota ei și recunoașterea celei scrise de mână.
  const locuri = locuriFreze(p);
  const stareLa = (unde: UndeFreza): StareOrigine | null => {
    const l = locuri.find((x) => x.unde === unde);
    return l ? stareOrigine(l, bib) : null;
  };
  const recunoscuta = (unde: UndeFreza): string | undefined => {
    const st = stareLa(unde);
    return st?.fel === 'recunoscuta' ? st.freza.nume : undefined;
  };
  const nota = (unde: UndeFreza, origine: OrigineFreza | null): ReactNode => {
    const st = stareLa(unde);
    // Setul pe material al frezei la zi (ADR 0305 §3): de ce turația nu e cea din fișa ei.
    const set = st?.fel === 'la-zi' && origine ? bib?.find((x) => x.id === origine.biblioteca.id)?.set : undefined;
    return (
      <>
        <NotaBiblioteca stare={st} origine={origine} peToate={st?.fel === 'schimbata' ? (peToate ?? ((id: string) => cuAceeasiFreza(param, (k) => (bibliotecaToata ? bibliotecaToata(dupaCheie.get(k)?.material ?? null) : null), id)))(st.freza.id) : 0}
          oprit={doarCitire} fmt={fmtFreza} onIa={(f) => { iaValorileNoi(o.cheie, unde, f); }} onIaToate={iaValorileNoiPeToate}
          inapoi={st?.fel === 'stearsa' ? inapoi(o.cheie, unde) : undefined} />
        {set !== undefined && <p className="nota" data-nota="freza-material">{t('export.freza.material', { set })}</p>}
      </>
    );
  };
  const aici = (g: GrupExport): Greseala[] => greseli.filter(([, x]) => x === g).map(([m, , rep]) => ({
    text: m,
    ...(rep ? {
      buton: <button type="button" className="dx-da-t" data-da-t={rep.numar} disabled={doarCitire} onClick={rep.fa}>{t('export.da-t', { n: rep.numar })}</button>,
    } : {}),
  }));
  // Roșu doar pe frezele cu numărul ciocnit (constatarea 5 a auditului): o altă freză a rândului rămâne cum e.
  const ciocnit = (x: string): boolean => conflict !== undefined && citesteNumar(x) === conflict[0];
  // Greșeala pe câmp (constatarea 15): doar câmpul frezei care nu trece se înroșește.
  const sculaRea = campuriSculaGresite(p);
  // Bila și toroidala se oferă pe orice profil (pe linie, canelura; pe o parte, din 16.A↑e-6) și în buzunar (ADR 0303, feliile
  // 16.A↑e-4…e-6); cu freze de rest, cu incrustație cu pereți drepți sau pe o parte sub raza colțului, alegerea se spune
  // greșită (`rotundaPermisa`).
  const rotundaAici = p.tip === 'profil' || p.tip === 'buzunar' || p.tip === 'tesire' || p.tip === 'textura';
  // Turația, avansul și plonjarea, doar pe o freză scrisă de mână (ADR 0291 §3, felia 28.8↑p); goale, cele implicite.
  const regimRau = p.origineScula === null ? campuriRegimGresite(p.regimMana) : [];
  // Rezumatul lor, pe rândul strâns: valorile cu care taie freza (cele scrise, cu golurile luate din lucrare). Fără gruparea
  // miilor (felia 28.9↑f): în română, „18.000” se citea 18, iar omul scrie ce vede.
  const regimFolosit = regimDinRand(p.regimMana);
  // Vitezele ca text: fără gruparea miilor și fără forma care arată a mii (felia 28.9↑f-2), deci scrise cum se văd se citesc la fel.
  const viteza = (x: number): string => faraAmbiguitate(text(x));
  const rezumatRegim = regimFolosit === undefined ? t('export.regim.rezumat.gresit')
    : t(regimFolosit === null ? 'export.regim.rezumat.implicit' : 'export.regim.rezumat', {
      turatie: viteza(regimFolosit?.turatie ?? TURATIE_IMPLICITA), avans: viteza(regimFolosit?.avans ?? AVANS_IMPLICIT),
      plonjare: viteza(regimFolosit?.plonjare ?? PLONJARE_IMPLICITA),
    });
  const grupuri = grupuriOperatie({
    tip: p.tip, deschis, inele: p.strategie === 'inele', incrustatie: vc && p.incrustatie, banda: vc && p.incrustatie && p.jurDop === 'banda',
    incrustatieDreapta: buz && p.incrustatieDreapta, capete: caneluraAplicabila(p), incrucisari: incrucisariAplicabile(p),
    ...(dec3d ? { decupare3d: true } : {}),
  });
  // Desenul fiecărei întrebări (ADR 0290, felia 28.8↑b), din valorile rândului; grupurile fără desen încă, doar explicația.
  const adancimeRand = buz && p.incrustatieDreapta && p.locasInc === 'gaura' && grosimeFoaie !== undefined ? grosimeFoaie : citesteNumar(p.adancime);
  // Ce taie lucrarea cu valorile scrise (ADR 0291, felia 28.8↑h): adâncimea (cu supracursa prin foaie), trecerile, găurirea.
  const h = hartie(o.cheie, p), trecere = h.treceri?.[0] ?? null;
  // Câmpul ieșirii din gaură nu se aplică pe elice: lipsește când lucrarea găurește toate cercurile așa. Cu un cerc refuzat
  // (freza încă de ales) sau cu o valoare greșită, rămâne la vedere.
  const cuCiocanire = !h.gaurire || !h.gaurire.cercuri.every((c) => c.fel === 'elice') || h.gaurire.cercuri.length === 0 || !b.retragere;
  // Un cerc pe care freza scrisă nu-l poate găuri (greșeala stă în grupul frezei): diametrul frezei e câmpul de schimbat, deci e
  // marcat greșit și primește focusul la „Du-mă la …” (28.8↑h-2).
  const gauraRea = h.gaurire?.cercuri.some((c) => c.fel === 'mare' || c.fel === 'mic' || c.fel === 'burghiu') ?? false;
  const desen = (g: GrupExport): ((c: DesenComun) => ReactNode) | undefined => {
    switch (g) {
      case 'freza': return (c) => <DesenFreza c={c} numar={p.numarScula} diametru={citesteNumar(p.diametruScula)} v={p.formaScula === 'v'}
        unghi={citesteNumar(p.unghiV)} varfPlat={citesteNumar(p.varfV)}
        {...(p.formaScula === 'bila' || p.formaScula === 'toroidala' ? { rotunda: p.formaScula, razaColt: citesteNumar(p.razaColt) } : {})}
        {...(p.formaScula === 'profil' && p.profil ? { profil: p.profil } : {})} />;
      case 'adancime': return (c) => <DesenAdancime c={c} adancime={h.adancime} treceri={h.treceri} grosime={grosimeFoaie}
        supracursa={cuSupracursa ? supracursaCitita ?? 0 : 0} />;
      case 'sens': return () => <DesenSens sens={p.sens}
        fel={p.tip !== 'profil' || p.latura === 'interior' ? 'gaura' : p.latura} />;
      case 'capete': return (c) => <DesenCapete c={c} capete={p.capete ?? 'drept'} canelura={h.canelura ?? null} adancime={h.adancime}
        lungime={citesteNumar(p.lungimeCanelura ?? '')} />;
      case 'incrucisari': return (c) => <DesenIncrucisari c={c} pornit={p.incrucisari === true} joc={citesteNumar(p.jocIncrucisari ?? '')}
        lungime={citesteNumar(p.lungimeIncrucisari ?? '')} />;
      case 'rampa': return (c) => <DesenRampa c={c} rampa={p.rampa && !nuProfil} lungime={citesteNumar(p.lungimeRampa)} trecere={trecere} />;
      case 'intrari': return (c) => <DesenIntrari c={c} intrari={p.intrari && p.latura !== 'pe-linie' && !nuProfil} raza={citesteNumar(p.razaIntrare)} />;
      case 'golire': return (c) => <DesenGolire c={c} diametru={citesteNumar(p.diametruScula)} pas={citesteNumar(p.pasLateral)}
        paralel={p.strategie === 'paralel'} unghi={citesteNumar(p.unghiParalel)} />;
      case 'coborare': return (c) => <DesenCoborare c={c} fel={p.coborare} bun={b.coborare} trecere={trecere}
        unghi={citesteNumar(p.unghiCoborare)} lungime={citesteNumar(p.lungimeZigzag)} raza={citesteNumar(p.razaElice)} />;
      case 'rest': return (c) => <DesenRest c={c} diametru={citesteNumar(p.diametruScula)} rest={p.rest.map((x) => citesteNumar(x.diametru))} />;
      case 'gaurire': return (c) => <DesenGaurire c={c} hartie={h} diametru={citesteNumar(p.diametruScula)} retragere={citesteNumar(p.retragereCompleta)} />;
      // Teșirea (felia 16.B↑d-4): aceeași secțiune la perete și la fundul plat, cu cota câmpului activ.
      case 'perete': return (c) => <DesenPerete c={c} sectiune={sectiuneDinRand(p)} adancime={citesteNumar(p.adancime)} pasLateral={citesteNumar(p.pasLateral)}
        fundPlat={p.fundPlat} diametruFund={citesteNumar(p.diametruSculaFund)} />;
      // Perna (felia 16.B↑e-6): secțiunea peretelui teșirii, pe care perna o urcă sau o scobește.
      case 'perna': return (c) => <DesenPerete c={c} sectiune={sectiuneDinRand(p)} adancime={citesteNumar(p.adancime)} pasLateral={null}
        fundPlat={p.fundPlat} diametruFund={citesteNumar(p.diametruSculaFund)} />;
      case 'fund': return tes ? (c) => <DesenPerete c={c} sectiune={sectiuneDinRand(p)} adancime={citesteNumar(p.adancime)} pasLateral={null}
        fundPlat={p.fundPlat} diametruFund={citesteNumar(p.diametruSculaFund)} /> : (c) => <DesenFund c={c} adancime={citesteNumar(p.adancime)} unghi={citesteNumar(p.unghiV)} fundPlat={p.fundPlat}
        diametruFund={citesteNumar(p.diametruSculaFund)} incrustatie={p.incrustatie} joc={citesteNumar(p.jocInc)} />;
      case 'incrustatie': return (c) => <DesenIncrustatie c={c} adancime={citesteNumar(p.adancime)} unghi={citesteNumar(p.unghiV)}
        joc={citesteNumar(p.jocInc)} fierastrau={citesteNumar(p.acelasiSpatiu ? p.jocInc : p.fierastrauInc)} margine={citesteNumar(p.margineInc)} />;
      case 'banda': return (c) => <DesenBanda c={c} adancime={citesteNumar(p.adancime)} unghi={citesteNumar(p.unghiV)} joc={citesteNumar(p.jocInc)}
        fierastrau={citesteNumar(p.acelasiSpatiu ? p.jocInc : p.fierastrauInc)} latime={p.latimeBanda.trim() === '' ? null : citesteNumar(p.latimeBanda)}
        decupare={p.decupareBanda} placa={p.placaBanda.trim() === '' ? null : citesteNumar(p.placaBanda)} puntiGrosime={citesteNumar(p.grosimePunti)}
        fund={p.fundPlat ? citesteNumar(p.diametruSculaFund) : 0} frezaDecupare={p.frezaBanda ? citesteNumar(p.diametruSculaBanda) : null} />;
      case 'locas': return (c) => <DesenLocasDrept c={c} adancime={adancimeRand} gaura={p.locasInc === 'gaura'} lateral={citesteNumar(p.lateralInc)} />;
      case 'treapta': return (c) => <DesenTreapta c={c} adancime={adancimeRand} gaura={p.locasInc === 'gaura'} treapta={p.treaptaInc}
        d={citesteNumar(p.adancimeTreapta)} s={citesteNumar(p.latimeTreapta)} />;
      case 'dop': return (c) => <DesenDopDrept c={c} adancime={adancimeRand} gaura={p.locasInc === 'gaura'} dop={p.dopInc} sprijin={p.sprijinInc}
        joc={citesteNumar(p.jocInc)} fierastrau={citesteNumar(p.fierastrauInc)} treapta={p.treaptaInc} d={citesteNumar(p.adancimeTreapta)}
        s={citesteNumar(p.latimeTreapta)} />;
      // Textura (felia 17.A↑d): rândurile de sus, scobiturile din lateral, cu forma lucrării.
      case 'randuri': return (c) => <DesenRanduriTextura c={c} unghi={citesteNumar(p.unghiTextura ?? '')} pas={citesteNumar(p.pasLateral)}
        diametru={citesteNumar(p.diametruScula)} />;
      case 'scobituri': return (c) => <DesenScobituri c={c} forma={p.formaTextura ?? 'arc'} lungimeMin={citesteNumar(p.lungimeMinTextura ?? '')}
        lungimeMax={citesteNumar(p.lungimeMaxTextura ?? '')} suprapunere={citesteNumar(p.suprapunereTextura ?? '')} adancime={citesteNumar(p.adancime)}
        adancimeMin={citesteNumar(p.adancimeMinTextura ?? '')} />;
      case 'urechi': return (c) => <DesenUrechi c={c} urechi={p.urechi && !nuProfil} mod={p.modUrechi} numar={citesteNumar(p.numarUrechi)}
        alese={o.valori.urechi?.alese ?? 0} latime={citesteNumar(p.latimeUreche)} grosime={citesteNumar(p.grosimeUreche)} grosimeFoaie={grosimeFoaie} />;
      default: return undefined;
    }
  };
  const corp = (g: GrupExport): ReactNode => {
    switch (g) {
      case 'taietura': return (<div className="dx-rand">
        {/* Buzunarul (ADR 0069), V-carve-ul și incrustațiile sunt alte tăieturi, doar pe un rând cu contururi închise; găurirea
            (ADR 0087), doar pe un rând numai cu cercuri (altfel oprită, cu motivul). */}
        <Cartonase data-camp="latura" poze="latura" eticheta={t('export.latura')} nume={`latura-${o.cheie}`} valoare={taieturaRand(p)}
          oprit={doarCitire} titlu={deschis ? t('export.latura.deschise.titlu') : undefined}
          onAlege={(v) => {
            // Incrustația (ADR 0170) e un V-carve care își declară dopul, cu freza dreaptă pusă (fața dopului o cere); cea
            // cu pereți drepți (ADR 0171), un buzunar care își declară dopul.
            const fara = { incrustatie: false, incrustatieDreapta: false } as const;
            schimba(o.cheie, v === 'incrustatie' ? { ...fara, tip: 'vcarve', incrustatie: true, fundPlat: true }
              : v === 'incrustatie-drept' ? { ...fara, tip: 'buzunar', incrustatieDreapta: true }
                // Teșirea nouă (felia 16.B↑d-4): pasul lateral 10 % din freză, ca rolul din Tăierea; peretele rămâne cel scris.
                : v === 'tesire' ? (p.tip === 'tesire' ? {} : { ...fara, tip: 'tesire', pasLateral: text(Math.round(citesteNumar(p.diametruScula) ?? 6) / 10) })
                  // Textura nouă (felia 17.A↑d): valorile rolului din Tăierea, din freza rândului: adâncimea cel mult 1 mm și cel mult
                  // pasul, rândurile la 2·D / 3, sămânța piesei; valorile scrise înainte pe rând rămân.
                  : v === 'textura' ? (p.tip === 'textura' ? {} : ((d, pas) => {
                    const adancime = Math.min(ADANCIME_TEXTURA, pas);
                    return {
                      ...fara, tip: 'textura' as const, adancime: text(adancime), pasLateral: text(pasLateralTextura(d)),
                      ...(p.unghiTextura === undefined ? campuriTextura(texturaImplicita(d, adancime, o.samanta ?? 1), text) : {}),
                    };
                  })(citesteNumar(p.diametruScula) ?? 6, citesteNumar(p.pas) ?? ADANCIME_TEXTURA))
                  : v === 'buzunar' || v === 'gaurire' || v === 'vcarve' ? { ...fara, tip: v } : { ...fara, tip: 'profil', latura: v });
          }}
          variante={dec3d ? [{ v: 'exterior' as const, text: t('export.latura.decupare3d'), nota: t('export.card.latura.decupare3d') }] : [
            ...laturiOferite(o.deschise, o.noduri, p.latura).map((l) => ({ v: l, text: t(CHEI_LATURA[l]), nota: t(`export.card.latura.${l}`) })),
            ...(deschis ? [] : [
              { v: 'buzunar' as const, text: t(CHEI_LATURA.buzunar), nota: t('export.card.latura.buzunar') },
              { v: 'gaurire' as const, text: t('export.latura.gaurire'), nota: t('export.card.latura.gaurire'),
                motiv: o.cercuri === true ? undefined : t('export.card.latura.cercuri') },
              { v: 'vcarve' as const, text: t('export.latura.vcarve'), nota: t('export.card.latura.vcarve') },
              // Teșirea (ADR 0306 §3, felia 16.B↑d-4): peretele de mai jos, la orice freză.
              { v: 'tesire' as const, text: t('export.latura.tesire'), nota: t('export.card.latura.tesire') },
              // Textura (ADR 0307, felia 17.A↑d): scobiturile în rânduri, cu valorile de mai jos.
              { v: 'textura' as const, text: t('export.latura.textura'), nota: t('export.card.latura.textura') },
              { v: 'incrustatie' as const, text: t('export.latura.incrustatie'), nota: t('export.card.latura.incrustatie') },
              { v: 'incrustatie-drept' as const, text: t('export.latura.incrustatie-drept'), nota: t('export.card.latura.incrustatie-drept') },
            ]),
          ]} />
        {/* Pe linie, direcția (ADR 0092 §4): ca desenul, invers sau cel mai scurt drum. */}
        {p.tip === 'profil' && p.latura === 'pe-linie' && (
        <Cartonase data-camp="directie" poze="directie" eticheta={t('export.directie')} nume={`directie-${o.cheie}`} valoare={p.directie}
          oprit={doarCitire} titlu={t('export.directie.titlu')} onAlege={(v) => { schimba(o.cheie, { directie: v }); }}
          variante={[{ v: '', text: t('export.directie.desen') }, { v: 'invers', text: t('export.directie.invers') }, { v: 'scurt', text: t('export.directie.scurt') }]} />
        )}
        {/* Despărțirea foii (ADR 0037 §8): doar pe un rând cu căi deschise; o marchează omul, aplicația n-o ghicește. */}
        {deschis && (
        <label className="alegere cu-poza" title={t('export.despartire.titlu')}>
          <input type="checkbox" checked={p.despartire} data-camp="despartire" disabled={doarCitire} aria-label={t('export.despartire')}
            onChange={(ev) => { schimba(o.cheie, { despartire: ev.target.checked }); }} />
          <Poza k="despartire" />
          {t('export.despartire')}
        </label>
        )}
        {titluDeschis !== undefined && <p className="nota" data-nota="nu-se-aplica">{titluDeschis}</p>}
        {dec3d && <p className="nota" data-nota="decupare3d">{t('export.decupare3d.nota')}</p>}
      </div>);
      case 'freza': return (<div className="dx-rand">
        {/* Freza din „Frezele mele” (ADR 0300 §4, felia 16.A↑b-3): doar cele care merg pe tăietura rândului. */}
        <ListaBiblioteca data-camp="freza-biblioteca" oferite={oferite} origine={p.origineScula} oprit={doarCitire} recunoscuta={recunoscuta('scula')}
          onAlege={(f) => { alegeFreza(o.cheie, f); }} onMana={() => { schimba(o.cheie, { origineScula: null }); }} />
        {nota('scula', p.origineScula)}
        {/*
          Scrisă de mână (ADR 0291 §3, felia 28.8↑p): turația, avansul și plonjarea ei, scrise în `scula.regim`; goale, cele ale
          lucrării. Strânse sub un rând care le spune, chiar sub alegerea „Scrisă de mână”: între diametru și greșeala de sub el
          nu se pune nimic (pe telefonul culcat, „Du-mă la …” le aduce pe amândouă în panou). O freză din bibliotecă își are
          valorile ei (nota de mai sus le spune), deci rândul nu apare. „Du-mă la …” desface rândul când greșeala e înăuntru.
        */}
        {p.origineScula === null && (
        <details className="dx-regim" data-regim>
          <summary>{rezumatRegim}</summary>
          <div className="dx-rand">
          <label title={t('export.regim.turatie.titlu', { n: viteza(TURATIE_IMPLICITA) })}>
            {t('export.regim.turatie')}
            <input type="text" inputMode="numeric" value={p.regimMana.turatie} data-camp="turatie" disabled={doarCitire} className="regim"
              placeholder={viteza(TURATIE_IMPLICITA)} aria-invalid={regimRau.includes('turatie')}
              onChange={(ev) => { schimba(o.cheie, { regimMana: { ...p.regimMana, turatie: ev.target.value } }); }} />
          </label>
          <label title={t('export.regim.avans.titlu', { n: viteza(AVANS_IMPLICIT) })}>
            {t('export.regim.avans')}
            <input type="text" inputMode="decimal" value={p.regimMana.avans} data-camp="avans" disabled={doarCitire} className="regim"
              placeholder={viteza(AVANS_IMPLICIT)} aria-invalid={regimRau.includes('avans')}
              onChange={(ev) => { schimba(o.cheie, { regimMana: { ...p.regimMana, avans: ev.target.value } }); }} />
          </label>
          <label title={t('export.regim.plonjare.titlu', { n: viteza(PLONJARE_IMPLICITA) })}>
            {t('export.regim.plonjare')}
            <input type="text" inputMode="decimal" value={p.regimMana.plonjare} data-camp="plonjare" disabled={doarCitire} className="regim"
              placeholder={viteza(PLONJARE_IMPLICITA)} aria-invalid={regimRau.includes('plonjare')}
              onChange={(ev) => { schimba(o.cheie, { regimMana: { ...p.regimMana, plonjare: ev.target.value } }); }} />
          </label>
          </div>
        </details>
        )}
        <label title={t('export.freza.titlu')}>
          {t('export.freza.numar')}
          <input type="text" inputMode="numeric" value={p.numarScula} data-camp="scula" disabled={doarCitire} aria-label={t('export.freza.numar')}
            aria-invalid={sculaRea.includes('numar') || ciocnit(p.numarScula)} className="numar-scula" onChange={(ev) => { schimba(o.cheie, { numarScula: ev.target.value }); }} />
        </label>
        <label title={t('export.freza.titlu')}>
          {t('export.freza.diametru')}
          {/* Cu un profil desenat (ADR 0304, felia 16.A↑f-3), diametrul e al siluetei: doar de citit. */}
          <input type="text" inputMode="decimal" value={p.diametruScula} data-camp="diametru" disabled={doarCitire} aria-label={t('export.freza.diametru')}
            readOnly={p.formaScula === 'profil'} {...(p.formaScula === 'profil' ? { title: t('export.freza.diametru-profil.titlu') } : {})}
            aria-invalid={sculaRea.includes('diametru') || ciocnit(p.numarScula) || gauraRea} onChange={(ev) => { schimba(o.cheie, { diametruScula: ev.target.value, origineScula: null }); }} />
        </label>
        {/* Forma frezei (ADR 0090): plată sau în V, cu unghiul inclus; bila și toroidala (ADR 0303, felia 16.A↑e-4) doar pe
            linie (canelura), sau cât rândul le are deja (atunci greșeala spune de ce). */}
        <label>
          {t('export.freza.forma')}
          <select value={p.formaScula} data-camp="forma-scula" disabled={doarCitire} aria-label={t('export.freza.forma')}
            aria-invalid={!b.vcarve || !b.vPeLinie || !b.rotunda} onChange={(ev) => {
              const v = ev.target.value;
              if (v === 'profil') return;
              schimba(o.cheie, { formaScula: v === 'v' || v === 'bila' || v === 'toroidala' ? v : 'plata', origineScula: null });
            }}>
            <option value="plata">{t('export.freza.plata')}</option>
            <option value="v">{t('export.freza.v')}</option>
            {(rotundaAici || p.formaScula === 'bila') && <option value="bila">{t('export.freza.bila')}</option>}
            {(rotundaAici || p.formaScula === 'toroidala') && <option value="toroidala">{t('export.freza.toroidala')}</option>}
            {/* Profilul desenat (ADR 0304): doar cât rândul îl are, din document sau din „Frezele mele”; o altă formă îl scoate. */}
            {p.formaScula === 'profil' && <option value="profil">{t('export.freza.profil')}</option>}
          </select>
        </label>
        {/* Raza colțului toroidalei (ADR 0303 §1): peste 0, sub jumătatea diametrului. */}
        {p.formaScula === 'toroidala' && (
        <label>
          {t('export.freza.raza-colt')}
          <input type="text" inputMode="decimal" value={p.razaColt} data-camp="raza-colt" disabled={doarCitire} aria-label={t('export.freza.raza-colt')}
            title={t('export.freza.raza-colt.titlu')} className="unghi-v" aria-invalid={sculaRea.includes('raza')}
            onChange={(ev) => { schimba(o.cheie, { razaColt: ev.target.value, origineScula: null }); }} />
        </label>
        )}
        {p.formaScula === 'v' && (
        <label>
          {t('export.freza.unghi')}
          <input type="text" inputMode="decimal" value={p.unghiV} data-camp="unghi-v" disabled={doarCitire} aria-label={t('export.freza.unghi')}
            title={t('export.freza.unghi')} className="unghi-v" aria-invalid={sculaRea.includes('unghi')} onChange={(ev) => { schimba(o.cheie, { unghiV: ev.target.value, origineScula: null }); }} />
        </label>
        )}
        {/* Vârful plat (ADR 0092): freza de gravare; 0 = ascuțit. */}
        {p.formaScula === 'v' && (
        <label>
          {t('export.freza.varf')}
          <input type="text" inputMode="decimal" value={p.varfV} data-camp="varf-v" disabled={doarCitire} aria-label={t('export.freza.varf')}
            title={t('export.freza.varf.titlu')} className="unghi-v" aria-invalid={!b.varf} onChange={(ev) => { schimba(o.cheie, { varfV: ev.target.value, origineScula: null }); }} />
        </label>
        )}
      </div>);
      case 'adancime': return (<div className="dx-rand">
          {vc && <p className="nota-vcarve" data-vcarve={o.cheie}>{t('export.vcarve.nota')}</p>}
        <label>
          {t('export.adancime')}
      {buz && p.incrustatieDreapta && p.locasInc === 'gaura' ? (
      <input type="text" inputMode="decimal" value={grosimeFoaie !== undefined ? text(grosimeFoaie) : p.adancime} data-camp="adancime" disabled
        title={t('export.incrustatie-drept.gaura.adancime.titlu')} />
      ) : (
      <input type="text" inputMode="decimal" value={p.adancime} data-camp="adancime" disabled={doarCitire} aria-invalid={!b.adancime} onChange={(ev) => { schimba(o.cheie, { adancime: ev.target.value }); }} />
      )}
        </label>
        <label>
          {t('export.pas')}
          <input type="text" inputMode="decimal" value={p.pas} data-camp="pas" disabled={doarCitire} aria-invalid={!b.pas} onChange={(ev) => { schimba(o.cheie, { pas: ev.target.value }); }} />
        </label>
        {h.treceri && h.adancime !== null && trecere !== null && (
          <span className="nota-camp" data-treceri>{h.adancime === adancimeRand
            ? t('export.treceri', { n: h.treceri.length, mm: fmtTrecere.format(trecere) })
            : t('export.treceri.prin', { n: h.treceri.length, mm: fmtTrecere.format(trecere), a: fmtTrecere.format(h.adancime) })}</span>
        )}
        {/* Peretele pe o parte cu bila sau cu toroidala (ADR 0303 §4, felia 16.A↑e-6; întrebarea 2a: racordarea spusă în fișă). */}
        {h.perete && (
          <span className="nota" data-nota="perete-rotunda">{t('export.perete-rotunda', {
            vertical: fmtFreza.format(h.perete.vertical), raza: fmtFreza.format(h.perete.raza),
          })}{h.perete.margineJos > 0 && ` ${t('export.perete-rotunda-jos', { jos: fmtFreza.format(h.perete.margineJos), raza: fmtFreza.format(h.perete.raza) })}`}</span>
        )}
        {/* Decalarea marginii profilate (ADR 0306 §5, felia 16.B↑a): cu minus spre piesă (umărul), fără minus spre deșeu. */}
        {decalareAplicabila(p) && (
          <label title={t('export.decalare.titlu')}>
            {t('export.decalare')}
            <input type="text" inputMode="decimal" value={p.decalare ?? '0'} data-camp="decalare" disabled={doarCitire} aria-invalid={!b.decalare}
              onChange={(ev) => { schimba(o.cheie, { decalare: ev.target.value }); }} />
          </label>
        )}
        {/* Marginea profilată (ADR 0304 §4, felia 16.A↑f-4): cât se retrage muchia de sus în piesă; cu decalarea, umărul. */}
        {h.margine && (
          <span className="nota" data-nota="margine-profil">{h.margine.umar > 0
            ? t('export.margine-umar', { umar: fmtFreza.format(h.margine.umar), retragere: fmtFreza.format(h.margine.retragere) })
            : (decalareDinRand(p) ?? 0) > 0
              ? t('export.margine-deseu', { retragere: fmtFreza.format(h.margine.retragere) })
              : t('export.margine-profil', { retragere: fmtFreza.format(h.margine.retragere) })}</span>
        )}
      </div>);
      case 'sens': return (<div className="dx-rand">
        {/* Pe linie, scula taie ambii pereți: sensul nu schimbă materialul (ADR 0027 §3). */}
        <label title={t('export.sens.titlu')}>
          {t('export.sens')}
          <select value={p.sens} data-camp="sens" disabled={doarCitire || p.latura === 'pe-linie'} title={t('export.sens.titlu')}
            onChange={(ev) => { schimba(o.cheie, { sens: ev.target.value === 'opozitie' ? 'opozitie' : 'urcare' }); }}>
            {SENSURI.map((s) => <option key={s} value={s}>{t(CHEI_SENS[s])}</option>)}
          </select>
        </label>
      </div>);
      case 'incrucisari': return (<div className="dx-rand">
        {/* Încrucișările împletite (ADR 0306 §2, felia 16.B↑c): alternarea e a lucrării; inversarea pe desen vine în 16.B↑c-2. */}
        <label className="alegere" title={t('export.incrucisari.titlu')}>
          <input type="checkbox" checked={p.incrucisari === true} data-camp="incrucisari" disabled={doarCitire} aria-label={t('export.incrucisari')}
            onChange={(ev) => { schimba(o.cheie, { incrucisari: ev.target.checked }); }} />
          {t('export.incrucisari')}
        </label>
        {p.incrucisari === true && (<>
          <label title={t('export.incrucisari.joc.titlu')}>
            {t('export.incrucisari.joc')}
            <input type="text" inputMode="decimal" value={p.jocIncrucisari ?? ''} data-camp="incrucisari-joc" disabled={doarCitire}
              aria-invalid={!b.incrucisari} onChange={(ev) => { schimba(o.cheie, { jocIncrucisari: ev.target.value }); }} />
          </label>
          <label title={t('export.incrucisari.lungime.titlu')}>
            {t('export.incrucisari.lungime')}
            <input type="text" inputMode="decimal" value={p.lungimeIncrucisari ?? ''} data-camp="incrucisari-lungime" disabled={doarCitire}
              aria-invalid={!b.incrucisari} onChange={(ev) => { schimba(o.cheie, { lungimeIncrucisari: ev.target.value }); }} />
          </label>
          <Cartonase data-camp="incrucisari-forma" poze="rampa-forma" eticheta={t('export.incrucisari.forma')} nume={`inc-forma-${o.cheie}`}
            valoare={p.formaIncrucisari ?? 'liniar'} oprit={doarCitire} titlu={t('export.incrucisari.forma.titlu')}
            onAlege={(v) => { schimba(o.cheie, { formaIncrucisari: v }); }}
            variante={FORME_RAMPA.map((v) => ({ v, text: t(`export.canelura.forma.${v}`), nota: t(`export.card.rampa-forma.${v}`) }))} />
          {/* Inversarea pe desen (felia 16.B↑c-2): aplicația ascunde fereastra și pune pânza în modul încrucișărilor. */}
          <button type="button" data-buton="incrucisari-alege" disabled={doarCitire || !onAlegeIncrucisari || !b.incrucisari}
            onClick={() => { const r = incrucisariDinRand(p); if (r) onAlegeIncrucisari?.(o.cheie, r); }}>
            {t('export.incrucisari.alege')}
          </button>
          <span className="nota" data-nota="incrucisari-intoarse">{t('export.incrucisari.intoarse', { n: o.inversari ?? 0 })}</span>
        </>)}
      </div>);
      case 'capete': return (<div className="dx-rand">
        {/* Capetele canelurii (ADR 0306 §1, felia 16.B↑b): începutul e capătul de unde pornește freza (după Direcție). */}
        <Cartonase data-camp="canelura-capete" poze="capete" eticheta={t('export.canelura.capete')} nume={`capete-${o.cheie}`} valoare={p.capete ?? 'drept'}
          oprit={doarCitire} titlu={t('export.canelura.capete.titlu')} onAlege={(v) => { schimba(o.cheie, { capete: v }); }}
          variante={CAPETE.map((v) => ({ v, text: t(`export.canelura.capete.${v}`), nota: t(`export.card.capete.${v}`) }))} />
        {(p.capete ?? 'drept') !== 'drept' && p.capete !== 'fus' && (
          <label title={t('export.canelura.lungime.titlu')}>
            {t('export.canelura.lungime')}
            <input type="text" inputMode="decimal" value={p.lungimeCanelura ?? ''} data-camp="canelura-lungime" disabled={doarCitire}
              aria-invalid={!b.canelura} onChange={(ev) => { schimba(o.cheie, { lungimeCanelura: ev.target.value }); }} />
          </label>
        )}
        {(p.capete ?? 'drept') !== 'drept' && (
          <Cartonase data-camp="canelura-forma" poze="rampa-forma" eticheta={t('export.canelura.forma')} nume={`rampa-forma-${o.cheie}`}
            valoare={p.formaCanelura ?? 'liniar'} oprit={doarCitire} titlu={t('export.canelura.forma.titlu')}
            onAlege={(v) => { schimba(o.cheie, { formaCanelura: v }); }}
            variante={FORME_RAMPA.map((v) => ({ v, text: t(`export.canelura.forma.${v}`), nota: t(`export.card.rampa-forma.${v}`) }))} />
        )}
      </div>);
      case 'rampa': return (<div className="dx-rand">
        <label className="alegere" title={t('export.rampa.titlu')}>
          <input type="checkbox" checked={p.rampa && !nuProfil} data-camp="rampa" disabled={doarCitire || deschis || nuProfil} aria-label={t('export.rampa')}
            onChange={(ev) => { schimba(o.cheie, { rampa: ev.target.checked }); }} />
          {t('export.rampa')}
        </label>
          {p.rampa && !nuProfil && (
          <div className="campuri-rampa" data-rampa={o.cheie}>
          <label title={t('export.rampa.lungime.titlu')}>
            {t('export.rampa.lungime')}
            <input type="text" inputMode="decimal" value={p.lungimeRampa} data-camp="rampa-lungime" disabled={doarCitire}
              aria-invalid={!b.rampa} onChange={(ev) => { schimba(o.cheie, { lungimeRampa: ev.target.value }); }} />
          </label>
          {p.intrari && p.latura !== 'pe-linie' && (
            // ADR 0031 §7: cu intrări, rampa coboară pe sfertul intrării.
            <span className="nota" data-nota="rampa-pe-intrare">{t('export.rampa.peIntrare')}</span>
          )}
          </div>
          )}
      </div>);
      case 'intrari': return (<div className="dx-rand">
        {/* Pe linie, freza taie ambii pereți: nu există parte de deșeu pentru intrare (ADR 0030 §6). */}
        <label className="alegere" title={t('export.intrari.titlu')}>
          <input type="checkbox" checked={p.intrari && p.latura !== 'pe-linie' && !nuProfil} data-camp="intrari"
            disabled={doarCitire || deschis || nuProfil || p.latura === 'pe-linie'}
            aria-label={t('export.intrari')} onChange={(ev) => { schimba(o.cheie, { intrari: ev.target.checked }); }} />
          {t('export.intrari')}
        </label>
          {p.intrari && p.latura !== 'pe-linie' && !nuProfil && (
          <div className="campuri-intrari" data-intrari={o.cheie}>
          <label title={t('export.intrari.raza.titlu')}>
            {t('export.intrari.raza')}
            <input type="text" inputMode="decimal" value={p.razaIntrare} data-camp="intrari-raza" disabled={doarCitire}
              aria-invalid={!b.intrari} onChange={(ev) => { schimba(o.cheie, { razaIntrare: ev.target.value }); }} />
          </label>
          </div>
          )}
      </div>);
      case 'colturi': return (<div className="dx-rand">
        {/* Pe linie, nu există parte de deșeu pentru degajare (ADR 0032 §6). */}
        <Cartonase data-camp="colturi" poze="colturi" eticheta={t('export.colturi')} nume={`colturi-${o.cheie}`}
          valoare={p.latura === 'pe-linie' || nuProfil ? '' : p.colturi} titlu={t('export.colturi.titlu')}
          oprit={doarCitire || deschis || nuProfil || p.latura === 'pe-linie'} onAlege={(v) => { schimba(o.cheie, { colturi: v }); }}
          variante={[{ v: '', text: t('export.colturi.rotunde'), nota: t('export.card.colturi.fara') },
            { v: 'dog-bone', text: t('export.colturi.dog-bone'), nota: t('export.card.colturi.dog-bone') },
            { v: 't-bone', text: t('export.colturi.t-bone'), nota: t('export.card.colturi.t-bone') }]} />
        {p.latura === 'pe-linie' && <p className="nota" data-nota="colturi-linie">{t('export.card.colturi.linie')}</p>}
      </div>);
      case 'urechi': return (<div className="dx-rand">
        <label className="alegere" title={t('export.urechi.titlu')}>
          <input type="checkbox" checked={p.urechi && !nuProfil} data-camp="urechi" disabled={doarCitire || deschis || nuProfil} aria-label={t('export.urechi')}
            onChange={(ev) => { schimba(o.cheie, { urechi: ev.target.checked }); }} />
          {t('export.urechi')}
        </label>
          {p.urechi && !nuProfil && (
          <div className="campuri-urechi" data-urechi={o.cheie}>
          <label>
            {t('export.urechi.numar')}
            <input type="text" inputMode="numeric" value={p.numarUrechi} data-camp="urechi-numar" disabled={doarCitire || faraNumar(p.modUrechi)}
              aria-invalid={!b.numar} onChange={(ev) => { schimba(o.cheie, { numarUrechi: ev.target.value }); }} />
          </label>
          <label title={t('export.urechi.latime.titlu')}>
            {t('export.urechi.latime')}
            <input type="text" inputMode="decimal" value={p.latimeUreche} data-camp="urechi-latime" disabled={doarCitire}
              aria-invalid={!b.latime || urechiRele.some((g) => g.fel === 'scurte')} onChange={(ev) => { schimba(o.cheie, { latimeUreche: ev.target.value }); }} />
          </label>
          <label>
            {t('export.urechi.grosime')}
            <input type="text" inputMode="decimal" value={p.grosimeUreche} data-camp="urechi-grosime" disabled={doarCitire}
              aria-invalid={!b.grosime || urechiRele.some((g) => g.fel !== 'scurte')} onChange={(ev) => { schimba(o.cheie, { grosimeUreche: ev.target.value }); }} />
          </label>
          {/* Pe decuparea 3D (ADR 0352 §3, felia 20.2↑a-3), urechile se pun mereu unde țin, cu puntea judecată pe drumul frezei:
              silueta nu e un contur desenat, deci locurile nu se aleg (nici pe desen, nici pe laturi). */}
          {o.decupare3d && <span className="nota" data-nota="urechi-decupare3d">{t('export.urechi.decupare3d')}</span>}
          {!o.decupare3d && (<>
          {/* Locurile (ADR 0211): la distanțe egale, sau alese pe desen, în modul pânzei („Gata” te aduce înapoi aici). */}
          {/* Locurile (ADR 0211): la distanțe egale, alese pe desen (în modul pânzei; „Gata” te aduce înapoi aici), unde ține
              de lemn (cere o parte de deșeu, deci nu pe linie) sau după reguli, pe laturile drepte ale drumului frezei. */}
          <div className="locuri-urechi" data-locuri-urechi="">
            <span className="dx-eticheta">{t('export.urechi.locuri')}</span>
            <GrupCartonase eticheta={t('export.urechi.locuri')} data-alegere="urechi-locuri">
              <Card data-camp="urechi-egale" poze="urechi" nume={`urechi-locuri-${o.cheie}`} oprit={doarCitire} ales={p.modUrechi === 'egale'}
                x={{ v: 'egale' as const, text: t('export.urechi.locuri.egale') }} onAlege={(v) => { schimba(o.cheie, { modUrechi: v }); }} />
              <Card data-camp="urechi-lungi" poze="urechi" nume={`urechi-locuri-${o.cheie}`} oprit={doarCitire} ales={p.modUrechi === 'lungi'}
                x={{ v: 'lungi' as const, text: t('export.urechi.locuri.lungi'), titlu: t('export.urechi.locuri.laturi.titlu') }}
                onAlege={(v) => { schimba(o.cheie, { modUrechi: v }); }} />
              <Card data-camp="urechi-scurte" poze="urechi" nume={`urechi-locuri-${o.cheie}`} oprit={doarCitire} ales={p.modUrechi === 'scurte'}
                x={{ v: 'scurte' as const, text: t('export.urechi.locuri.scurte'), titlu: t('export.urechi.locuri.laturi.titlu') }}
                onAlege={(v) => { schimba(o.cheie, { modUrechi: v }); }} />
              <Card data-camp="urechi-mijloc" poze="urechi" nume={`urechi-locuri-${o.cheie}`} oprit={doarCitire} ales={p.modUrechi === 'mijloc'}
                x={{ v: 'mijloc' as const, text: t('export.urechi.locuri.mijloc'), titlu: t('export.urechi.locuri.laturi.titlu') }}
                onAlege={(v) => { schimba(o.cheie, { modUrechi: v }); }} />
              <Card data-camp="urechi-alese" poze="urechi" nume={`urechi-locuri-${o.cheie}`} oprit={doarCitire} ales={p.modUrechi === 'alese'}
                x={{ v: 'alese' as const, text: t('export.urechi.locuri.alese') }} onAlege={(v) => { schimba(o.cheie, { modUrechi: v }); }} />
              <Card data-camp="urechi-lemn" poze="urechi" nume={`urechi-locuri-${o.cheie}`} oprit={doarCitire} ales={p.modUrechi === 'lemn'}
                x={{ v: 'lemn' as const, text: t('export.urechi.locuri.lemn'), titlu: t('export.urechi.locuri.lemn.titlu'),
                  motiv: p.latura === 'pe-linie' ? t('export.card.urechi.linie') : undefined }}
                onAlege={(v) => { schimba(o.cheie, { modUrechi: v }); }} />
            </GrupCartonase>
          </div>
          {p.modUrechi === 'lemn' && <span className="nota" data-nota="urechi-lemn">{t('export.urechi.lemn')}</span>}
          {(p.modUrechi === 'lungi' || p.modUrechi === 'scurte') && <span className="nota" data-nota="urechi-laturi">{t('export.urechi.laturi')}</span>}
          {p.modUrechi === 'mijloc' && <span className="nota" data-nota="urechi-mijloc">{t('export.urechi.mijloc')}</span>}
          {p.modUrechi === 'alese' && (<>
            <button type="button" data-buton="urechi-alege" disabled={doarCitire || !onAlegeUrechi || !b.latime || !b.grosime}
              onClick={() => {
                const latime = citesteNumar(p.latimeUreche), grosime = citesteNumar(p.grosimeUreche);
                if (latime === null || grosime === null) return;
                onAlegeUrechi?.(o.cheie, { numar: numarUrechiScris(p.numarUrechi, o.valori.urechi?.numar), latime, grosime });
              }}>
              {t('export.urechi.alege')}
            </button>
            <span className="nota" data-nota="urechi-alese">{t('export.urechi.alese', { n: o.valori.urechi?.alese ?? 0 })}</span>
          </>)}
          </>)}
          </div>
          )}
      </div>);
      case 'golire': return (<div className="dx-rand">
          {buz && (
          <div className="campuri-buzunar" data-buzunar={o.cheie}>
          {/* Strategia (ADR 0094): inelele sau liniile paralele, cu unghiul lor; apoi pasul lateral, comun. */}
          <Cartonase data-camp="strategie" poze="golire" eticheta={t('export.paralel')} nume={`golire-${o.cheie}`} valoare={p.strategie}
            oprit={doarCitire} titlu={t('export.paralel.titlu')} onAlege={(v) => { schimba(o.cheie, { strategie: v }); }}
            variante={[{ v: 'inele', text: t('export.paralel.inele'), nota: t('export.card.golire.inele') },
              { v: 'paralel', text: t('export.paralel.linii'), nota: t('export.card.golire.paralel') }]} />
          <label title={t('export.pas-lateral.titlu')}>
            {t('export.pas-lateral')}
            <input type="text" inputMode="decimal" value={p.pasLateral} data-camp="pas-lateral" disabled={doarCitire}
              aria-invalid={!b.pasLateral} onChange={(ev) => { schimba(o.cheie, { pasLateral: ev.target.value }); }} />
          </label>
          {/* Creasta de pe fund cu bila sau cu toroidala (ADR 0303 §4, felia 16.A↑e-5; întrebarea 1a: lângă pasul lateral). */}
          {h.creasta && (
          <span className="nota" data-nota="creasta-buzunar">{t('export.creasta-buzunar', {
            intre: fmtFreza.format(h.creasta.intreInele), max: fmtFreza.format(h.creasta.maxima),
          })}</span>
          )}
          {p.strategie === 'paralel' && (
          <label title={t('export.paralel.unghi.titlu')}>
            {t('export.paralel.unghi')}
            <input type="text" inputMode="decimal" value={p.unghiParalel} data-camp="unghi-paralel" disabled={doarCitire}
              aria-invalid={!b.strategie} onChange={(ev) => { schimba(o.cheie, { unghiParalel: ev.target.value }); }} />
          </label>
          )}
          </div>
          )}
      </div>);
      case 'coborare': return (<div className="dx-rand">
          {buz && (<>
          {/* Coborârea în buzunar (ADR 0076): felul, apoi câmpurile lui; strategia paralelă coboară prin plonjare. */}
          {p.strategie === 'inele' && (<>
          <Cartonase data-camp="coborare" poze="coborare" eticheta={t('export.coborare')} nume={`coborare-${o.cheie}`} valoare={p.coborare}
            oprit={doarCitire} titlu={t('export.coborare.titlu')} onAlege={(v) => { schimba(o.cheie, { coborare: v }); }}
            variante={FELURI_COBORARE.map((f) => ({ v: f, text: t(`export.coborare.${f}`), nota: t(`export.card.coborare.${f}`) }))} />
          {p.coborare !== 'plonjare' && (
          <label title={t('export.coborare.unghi.titlu')}>
            {t('export.coborare.unghi')}
            <input type="text" inputMode="decimal" value={p.unghiCoborare} data-camp="unghi-coborare" disabled={doarCitire}
              aria-invalid={!b.coborare && !inMargini(p.unghiCoborare, MARGINI_OPERATIE.unghiCoborare, MARGINI_OPERATIE.unghiCoborareMinim)}
              onChange={(ev) => { schimba(o.cheie, { unghiCoborare: ev.target.value }); }} />
          </label>
          )}
          {p.coborare === 'zigzag' && (
          <label title={t('export.coborare.lungime.titlu')}>
            {t('export.coborare.lungime')}
            <input type="text" inputMode="decimal" value={p.lungimeZigzag} data-camp="lungime-zigzag" disabled={doarCitire}
              aria-invalid={!inMargini(p.lungimeZigzag, MARGINI_OPERATIE.lungimeZigzag, MARGINI_OPERATIE.lungimeZigzagMinima)}
              onChange={(ev) => { schimba(o.cheie, { lungimeZigzag: ev.target.value }); }} />
          </label>
          )}
          {p.coborare === 'zigzag' && (() => {
            // Câte rampe face zigzagul pe o trecere, cum le va tăia lucrarea: pe trecerea egală (adâncimea / n), nu pe pasul
            // scris (10 mm cu pasul 6 = două treceri de 5).
            const z = coborareDesen('zigzag', trecere, citesteNumar(p.unghiCoborare),
              citesteNumar(p.lungimeZigzag), null);
            if (z?.fel !== 'zigzag') return null;
            return <span className="nota-coborare" data-camp="rampe-zigzag">{t('export.coborare.rampe', { n: z.rampe })}</span>;
          })()}
          {p.coborare === 'elice' && (
          <label title={t('export.coborare.raza.titlu')}>
            {t('export.coborare.raza')}
            <input type="text" inputMode="decimal" value={p.razaElice} data-camp="raza-elice" disabled={doarCitire}
              aria-invalid={!inMargini(p.razaElice, MARGINI_OPERATIE.razaElice, MARGINI_OPERATIE.razaEliceMinima)}
              onChange={(ev) => { schimba(o.cheie, { razaElice: ev.target.value }); }} />
          </label>
          )}
          </>)}
          </>)}
      </div>);
      case 'rest': return (<div className="dx-rand">
        {buz && (<>
          {frezeRest(o.cheie, p, 'buzunar', doarCitire)}
        </>)}
      </div>);
      case 'gaurire': return (<div className="dx-rand">
          {/* Găurirea (ADR 0087): pasul e cât coboară freza între două retrageri; aici, când iese din gaură. */}
          {gaura && cuCiocanire && (
          <div className="campuri-gaurire" data-gaurire={o.cheie}>
          <label title={t('export.gaurire.retragere.titlu')}>
            {t('export.gaurire.retragere')}
            <input type="text" inputMode="numeric" value={p.retragereCompleta} data-camp="retragere" disabled={doarCitire}
              aria-invalid={!b.retragere} onChange={(ev) => { schimba(o.cheie, { retragereCompleta: ev.target.value }); }} />
          </label>
          </div>
          )}
      </div>);
      // Rândurile texturii (felia 17.A↑d): unghiul față de X și distanța dintre ele.
      case 'randuri': return (<div className="dx-rand">
        <label title={t('export.unghi-textura.titlu')}>
          {t('export.unghi-textura')}
          <input type="text" inputMode="decimal" value={p.unghiTextura ?? ''} data-camp="unghi-textura" disabled={doarCitire} className="unghi-v"
            aria-invalid={campuriTexturaGresite(p).includes('unghi-textura')} onChange={(ev) => { schimba(o.cheie, { unghiTextura: ev.target.value }); }} />
        </label>
        <label title={t('export.pas-lateral-textura.titlu')}>
          {t('export.pas-lateral-textura')}
          <input type="text" inputMode="decimal" value={p.pasLateral} data-camp="pas-lateral-textura" disabled={doarCitire} className="unghi-v"
            aria-invalid={!pasLateralTexturaBun(p.pasLateral)} onChange={(ev) => { schimba(o.cheie, { pasLateral: ev.target.value }); }} />
        </label>
      </div>);
      // Scobiturile (felia 17.A↑d): forma, lungimile, suprapunerea, adâncimea cea mai mică și „Altă variantă” (o sămânță nouă).
      case 'scobituri': return (<div className="dx-rand">
        <Cartonase data-camp="forma-textura" poze="forma-textura" eticheta={t('export.forma-textura')} nume={`forma-textura-${o.cheie}`}
          valoare={p.formaTextura ?? 'arc'} oprit={doarCitire} titlu={t('export.forma-textura.titlu')}
          onAlege={(v: 'arc' | 'v') => { schimba(o.cheie, { formaTextura: v }); }}
          variante={[
            { v: 'arc' as const, text: t('export.forma-textura.arc'), nota: t('export.card.forma-textura.arc') },
            { v: 'v' as const, text: t('export.forma-textura.v'), nota: t('export.card.forma-textura.v') },
          ]} />
        <label title={t('export.lungime-min-textura.titlu')}>
          {t('export.lungime-min-textura')}
          <input type="text" inputMode="decimal" value={p.lungimeMinTextura ?? ''} data-camp="lungime-min-textura" disabled={doarCitire} className="unghi-v"
            aria-invalid={campuriTexturaGresite(p).includes('lungime-min-textura')} onChange={(ev) => { schimba(o.cheie, { lungimeMinTextura: ev.target.value }); }} />
        </label>
        <label title={t('export.lungime-max-textura.titlu')}>
          {t('export.lungime-max-textura')}
          <input type="text" inputMode="decimal" value={p.lungimeMaxTextura ?? ''} data-camp="lungime-max-textura" disabled={doarCitire} className="unghi-v"
            aria-invalid={campuriTexturaGresite(p).includes('lungime-max-textura')} onChange={(ev) => { schimba(o.cheie, { lungimeMaxTextura: ev.target.value }); }} />
        </label>
        <label title={t('export.suprapunere-textura.titlu')}>
          {t('export.suprapunere-textura')}
          <input type="text" inputMode="decimal" value={p.suprapunereTextura ?? ''} data-camp="suprapunere-textura" disabled={doarCitire} className="unghi-v"
            aria-invalid={campuriTexturaGresite(p).includes('suprapunere-textura')} onChange={(ev) => { schimba(o.cheie, { suprapunereTextura: ev.target.value }); }} />
        </label>
        <label title={t('export.adancime-min-textura.titlu')}>
          {t('export.adancime-min-textura')}
          <input type="text" inputMode="decimal" value={p.adancimeMinTextura ?? ''} data-camp="adancime-min-textura" disabled={doarCitire} className="unghi-v"
            aria-invalid={campuriTexturaGresite(p).includes('adancime-min-textura')} onChange={(ev) => { schimba(o.cheie, { adancimeMinTextura: ev.target.value }); }} />
        </label>
        <button type="button" data-camp="varianta-textura" disabled={doarCitire} title={t('export.varianta-textura.titlu')}
          onClick={() => { schimba(o.cheie, { samantaTextura: samantaUrmatoare(p.samantaTextura ?? 1) }); }}>
          {t('export.varianta-textura')}
        </button>
      </div>);
      // Marginea texturii (felia 17.A↑d): toată tăietura înăuntru sau centrul frezei pe desen.
      case 'margine-textura': return (<div className="dx-rand">
        <Cartonase data-camp="margine-textura" poze="margine-textura" eticheta={t('export.margine-textura')} nume={`margine-textura-${o.cheie}`}
          valoare={p.margineTextura ?? 'inauntru'} oprit={doarCitire} titlu={t('export.margine-textura.titlu')}
          onAlege={(v: 'inauntru' | 'centru') => { schimba(o.cheie, { margineTextura: v }); }}
          variante={[
            { v: 'inauntru' as const, text: t('export.margine-textura.inauntru'), nota: t('export.card.margine-textura.inauntru') },
            { v: 'centru' as const, text: t('export.margine-textura.centru'), nota: t('export.card.margine-textura.centru') },
          ]} />
      </div>);
      // Peretele teșirii (felia 16.B↑d-4): felul (linia frântă doar cât o are documentul), unghiul sau raza, pasul lateral.
      case 'perete': return (<div className="dx-rand">
        <Cartonase data-camp="perete" poze="perete" eticheta={t('export.perete')} nume={`perete-${o.cheie}`} valoare={p.perete ?? 'v'}
          oprit={doarCitire} titlu={t('export.perete.titlu')}
          onAlege={(v: FelPereteRand) => { schimba(o.cheie, { perete: v }); }}
          variante={[
            { v: 'v' as const, text: t('export.perete.v'), nota: t('export.card.perete.v') },
            { v: 'convex' as const, text: t('export.perete.convex'), nota: t('export.card.perete.convex') },
            { v: 'concav' as const, text: t('export.perete.concav'), nota: t('export.card.perete.concav') },
            ...(p.perete === 'puncte' ? [{ v: 'puncte' as const, text: t('export.perete.puncte'), nota: t('export.card.perete.puncte') }] : []),
          ]} />
        {(p.perete ?? 'v') === 'v' && (
        <label title={t('export.unghi-perete.titlu')}>
          {t('export.unghi-perete')}
          <input type="text" inputMode="decimal" value={p.unghiPerete ?? ''} data-camp="unghi-perete" disabled={doarCitire} className="unghi-v"
            aria-invalid={campuriPereteGresite(p).includes('unghi-perete')} onChange={(ev) => { schimba(o.cheie, { unghiPerete: ev.target.value }); }} />
        </label>
        )}
        {(p.perete === 'convex' || p.perete === 'concav') && (
        <label title={t('export.raza-perete.titlu')}>
          {t('export.raza-perete')}
          <input type="text" inputMode="decimal" value={p.razaPerete ?? ''} data-camp="raza-perete" disabled={doarCitire} className="unghi-v"
            aria-invalid={campuriPereteGresite(p).includes('raza-perete')} onChange={(ev) => { schimba(o.cheie, { razaPerete: ev.target.value }); }} />
        </label>
        )}
        <label title={t('export.pas-lateral-tesire.titlu')}>
          {t('export.pas-lateral')}
          <input type="text" inputMode="decimal" value={p.pasLateral} data-camp="pas-lateral-tesire" disabled={doarCitire}
            aria-invalid={!b.perete && campuriPereteGresite(p).length === 0} onChange={(ev) => { schimba(o.cheie, { pasLateral: ev.target.value }); }} />
        </label>
      </div>);
      // Perna teșirii (felia 16.B↑e-6): fără, ridicată sau adâncită; înălțimea; la ridicată, lățimea benzii.
      case 'perna': return (<div className="dx-rand">
        <Cartonase data-camp="perna" poze="perna" eticheta={t('export.perna')} nume={`perna-${o.cheie}`} valoare={p.perna ?? 'fara'}
          oprit={doarCitire} titlu={t('export.perna.titlu')}
          onAlege={(v: 'fara' | 'ridicat' | 'adancit') => { schimba(o.cheie, { perna: v }); }}
          variante={[
            { v: 'fara' as const, text: t('export.perna.fara'), nota: t('export.card.perna.fara') },
            { v: 'ridicat' as const, text: t('export.perna.ridicat'), nota: t('export.card.perna.ridicat') },
            { v: 'adancit' as const, text: t('export.perna.adancit'), nota: t('export.card.perna.adancit') },
          ]} />
        {p.perna !== undefined && p.perna !== 'fara' && (
        <Cartonase data-camp="inaltime-perna" poze="inaltime-perna" eticheta={t('export.inaltime-perna')} nume={`inaltime-perna-${o.cheie}`}
          valoare={p.inaltimePerna ?? 'latime'} oprit={doarCitire} titlu={t('export.inaltime-perna.titlu')}
          onAlege={(v: 'latime' | 'distanta') => { schimba(o.cheie, { inaltimePerna: v }); }}
          variante={[
            { v: 'latime' as const, text: t('export.inaltime-perna.latime'), nota: t('export.card.inaltime-perna.latime') },
            { v: 'distanta' as const, text: t('export.inaltime-perna.distanta'), nota: t('export.card.inaltime-perna.distanta') },
          ]} />
        )}
        {p.perna === 'ridicat' && (
        <label title={t('export.margine-perna.titlu')}>
          {t('export.margine-perna')}
          <input type="text" inputMode="decimal" value={p.marginePerna ?? ''} data-camp="margine-perna" disabled={doarCitire} className="unghi-v"
            aria-invalid={campuriPernaGresite(p).length > 0} onChange={(ev) => { schimba(o.cheie, { marginePerna: ev.target.value }); }} />
        </label>
        )}
      </div>);
      case 'fund': return (<div className="dx-rand">
          {(vc || tes) && (
          <div className="campuri-fund" data-fund={o.cheie}>
          <label title={t(tes ? 'export.fund.tesire.titlu' : 'export.fund.titlu')}>
            <input type="checkbox" checked={p.fundPlat} data-camp="fund-plat" disabled={doarCitire}
              onChange={(ev) => { schimba(o.cheie, { fundPlat: ev.target.checked }); }} />
            {t('export.fund')}
          </label>
          {/* Freza dreaptă din „Frezele mele” (ADR 0300 §4, felia 16.A↑b-5): doar frezele plate. */}
          <ListaBiblioteca data-camp="fund-biblioteca" oferite={drepte} origine={p.origineFund} oprit={doarCitire || !p.fundPlat}
            recunoscuta={recunoscuta('fund')}
            onAlege={(f) => { alegeFreza(o.cheie, f, 'fund'); }} onMana={() => { schimba(o.cheie, { origineFund: null }); }} />
          {nota('fund', p.origineFund)}
          <label>
            {t('export.freza.numar')}
            <input type="text" inputMode="numeric" value={p.numarSculaFund} data-camp="fund-scula" className="numar-scula" disabled={doarCitire || !p.fundPlat}
              aria-invalid={p.fundPlat && (!b.fund || ciocnit(p.numarSculaFund))} onChange={(ev) => { schimba(o.cheie, { numarSculaFund: ev.target.value }); }} />
          </label>
          <label>
            {t('export.freza.diametru')}
            <input type="text" inputMode="decimal" value={p.diametruSculaFund} data-camp="fund-diametru" disabled={doarCitire || !p.fundPlat}
              aria-invalid={p.fundPlat && (!b.fund || ciocnit(p.numarSculaFund))} onChange={(ev) => { schimba(o.cheie, { diametruSculaFund: ev.target.value, origineFund: null }); }} />
          </label>
          <label title={t('export.fund.pas.titlu')}>
            {t('export.pas-lateral')}
            <input type="text" inputMode="decimal" value={p.pasLateralFund} data-camp="fund-pas" disabled={doarCitire || !p.fundPlat}
              aria-invalid={p.fundPlat && !b.fund} onChange={(ev) => { schimba(o.cheie, { pasLateralFund: ev.target.value }); }} />
          </label>
          {/* Frezele de rest ale fundului: doar la V-carve (la teșire, lucrarea le refuză). */}
          {vc && frezeRest(o.cheie, p, 'fund', doarCitire || !p.fundPlat)}
          </div>
          )}
      </div>);
      case 'incrustatie': case 'banda': return g === 'incrustatie' ? (<div className="dx-rand">
          {/* Incrustația (ADR 0170 §5): jocul pentru clei, spațiul pentru fierăstrău (sau același, răspunsul 3) și marginea
              dopului; dopul iese în fișierul lui, oglindit, pe semifabricatul lui. */}
          {vc && p.incrustatie && (
          <div className="campuri-incrustatie" data-incrustatie={o.cheie}>
          <label title={t('export.incrustatie.joc.titlu')}>
            {t('export.incrustatie.joc')}
            <input type="text" inputMode="decimal" value={p.jocInc} data-camp="inc-joc" disabled={doarCitire}
              aria-invalid={!b.incrustatie} onChange={(ev) => { schimba(o.cheie, { jocInc: ev.target.value }); }} />
          </label>
          <label title={t('export.incrustatie.acelasi.titlu')}>
            <input type="checkbox" checked={p.acelasiSpatiu} data-camp="inc-acelasi" disabled={doarCitire}
              onChange={(ev) => { schimba(o.cheie, { acelasiSpatiu: ev.target.checked }); }} />
            {t('export.incrustatie.acelasi')}
          </label>
          <label title={t('export.incrustatie.fierastrau.titlu')}>
            {t('export.incrustatie.fierastrau')}
            <input type="text" inputMode="decimal" value={p.acelasiSpatiu ? p.jocInc : p.fierastrauInc} data-camp="inc-fierastrau"
              disabled={doarCitire || p.acelasiSpatiu} aria-invalid={!b.incrustatie}
              onChange={(ev) => { schimba(o.cheie, { fierastrauInc: ev.target.value }); }} />
          </label>
          <label title={t('export.incrustatie.margine.titlu')}>
            {t('export.incrustatie.margine')}
            <input type="text" inputMode="decimal" value={p.margineInc} data-camp="inc-margine" disabled={doarCitire}
              aria-invalid={!b.incrustatie} onChange={(ev) => { schimba(o.cheie, { margineInc: ev.target.value }); }} />
          </label>
          {/* Lemnul din jurul dopului (ADR 0172): fața coborâtă sau banda îngustă, cu valorile ei, fiecare la alegerea omului. */}
          <Cartonase data-camp="inc-jur" poze="jur" eticheta={t('export.banda.jur')} nume={`jur-${o.cheie}`} valoare={p.jurDop}
            oprit={doarCitire} titlu={t('export.banda.jur.titlu')} onAlege={(v) => { schimba(o.cheie, { jurDop: v }); }}
            variante={[{ v: 'fata', text: t('export.banda.jur.fata'), nota: t('export.card.jur.fata') },
              { v: 'banda', text: t('export.banda.jur.banda'), nota: t('export.card.jur.banda') }]} />
          {/* Fără freză dreaptă (ADR 0173), nota spune că fundul îl fac inelele frezei V. */}
          {/* Lungă, ca toate notele dopului: prima propoziție la vedere, restul sub „Mai mult” (28.8↑k). */}
          <p className="nota-incrustatie" data-fund={p.fundPlat ? 'plat' : 'v'}>
            <TextScurt text={t(p.jurDop === 'banda' ? (p.fundPlat ? 'export.banda.nota' : 'export.banda.nota-v')
              : (p.fundPlat ? 'export.incrustatie.nota' : 'export.incrustatie.nota-v'))} />
          </p>
          </div>
          )}
      </div>) : (<div className="dx-rand">
          {/* Banda (ADR 0172, felia 28.8↑d-2): lățimea, decuparea, placa, punțile și freza ei, în grupul lor. */}
          {vc && p.incrustatie && p.jurDop === 'banda' && (
          <div className="campuri-incrustatie" data-banda={o.cheie}>
          {((v, ok) => (<>
          <label title={t('export.banda.latime.titlu')}>
            {t('export.banda.latime')}
            <input type="text" inputMode="decimal" value={p.latimeBanda} data-camp="banda-latime" disabled={doarCitire}
              placeholder={v?.minima != null ? fmtFreza.format(susLaMicron(v.minima)) : ''}
              aria-invalid={!ok.latime} onChange={(ev) => { schimba(o.cheie, { latimeBanda: ev.target.value }); }} />
            {v?.minima != null && <span className="nota-camp" data-camp="banda-minima">{t('export.banda.minima', { mm: fmtFreza.format(susLaMicron(v.minima)) })}</span>}
          </label>
          <label title={t('export.banda.decupare.titlu')}>
            <input type="checkbox" checked={p.decupareBanda} data-camp="banda-decupare" disabled={doarCitire}
              onChange={(ev) => { schimba(o.cheie, { decupareBanda: ev.target.checked }); }} />
            {t('export.banda.decupare')}
          </label>
          <label title={t('export.banda.placa.titlu')}>
            {t('export.banda.placa')}
            <input type="text" inputMode="decimal" value={p.placaBanda} data-camp="banda-placa" disabled={doarCitire || !p.decupareBanda}
              placeholder={v ? fmtFreza.format(v.placaImplicita) : ''}
              aria-invalid={!ok.placa} onChange={(ev) => { schimba(o.cheie, { placaBanda: ev.target.value }); }} />
            {p.decupareBanda && v?.placaMinima != null && <span className="nota-camp" data-camp="banda-placa-minima">{t('export.banda.placa.minima', { mm: fmtFreza.format(susLaMicron(v.placaMinima)) })}</span>}
          </label>
          <label title={t('export.banda.punti.numar.titlu')}>
            {t('export.banda.punti.numar')}
            <input type="text" inputMode="numeric" value={p.numarPunti} data-camp="banda-punti-numar" disabled={doarCitire || !p.decupareBanda}
              aria-invalid={!ok.punti} onChange={(ev) => { schimba(o.cheie, { numarPunti: ev.target.value }); }} />
          </label>
          <label title={t('export.banda.punti.latime.titlu')}>
            {t('export.banda.punti.latime')}
            <input type="text" inputMode="decimal" value={p.latimePunti} data-camp="banda-punti-latime" disabled={doarCitire || !p.decupareBanda}
              aria-invalid={!ok.punti} onChange={(ev) => { schimba(o.cheie, { latimePunti: ev.target.value }); }} />
          </label>
          <label title={t('export.banda.punti.grosime.titlu')}>
            {t('export.banda.punti.grosime')}
            <input type="text" inputMode="decimal" value={p.grosimePunti} data-camp="banda-punti-grosime" disabled={doarCitire || !p.decupareBanda}
              aria-invalid={!ok.punti} onChange={(ev) => { schimba(o.cheie, { grosimePunti: ev.target.value }); }} />
          </label>
          <label title={t('export.banda.freza.titlu')}>
            <input type="checkbox" checked={p.frezaBanda} data-camp="banda-freza" disabled={doarCitire || !p.decupareBanda}
              aria-invalid={!ok.freza && !p.frezaBanda} onChange={(ev) => { schimba(o.cheie, { frezaBanda: ev.target.checked }); }} />
            {t('export.banda.freza')}
          </label>
          {p.frezaBanda && (<>
          <ListaBiblioteca data-camp="banda-biblioteca" oferite={drepte} origine={p.origineBanda} oprit={doarCitire || !p.decupareBanda}
            recunoscuta={recunoscuta('banda')}
            onAlege={(f) => { alegeFreza(o.cheie, f, 'banda'); }} onMana={() => { schimba(o.cheie, { origineBanda: null }); }} />
          {nota('banda', p.origineBanda)}
          <label>
            {t('export.freza.numar')}
            <input type="text" inputMode="numeric" value={p.numarSculaBanda} data-camp="banda-scula" className="numar-scula" disabled={doarCitire || !p.decupareBanda}
              aria-invalid={!ok.freza || ciocnit(p.numarSculaBanda)} onChange={(ev) => { schimba(o.cheie, { numarSculaBanda: ev.target.value }); }} />
          </label>
          <label>
            {t('export.freza.diametru')}
            <input type="text" inputMode="decimal" value={p.diametruSculaBanda} data-camp="banda-diametru" disabled={doarCitire || !p.decupareBanda}
              aria-invalid={!ok.freza || ciocnit(p.numarSculaBanda)} onChange={(ev) => { schimba(o.cheie, { diametruSculaBanda: ev.target.value, origineBanda: null }); }} />
          </label>
          </>)}
          </>))(bandaRand(p), bandaBuna(p))}
          </div>
          )}
      </div>);
      case 'locas': case 'treapta': case 'dop': {
        // Incrustația cu pereți drepți (ADR 0171 §5, ADR 0175; felia 28.8↑e-1): fiecare întrebare în grupul ei, cu alegerile
        // pe cartonașe. Cutia fiecărui grup păstrează `data-incrustatie` și `data-fel`, ca până acum.
        if (!(buz && p.incrustatieDreapta)) return null;
        const cutie = (copii: ReactNode): ReactNode => (
          <div className="dx-rand"><div className="campuri-incrustatie" data-incrustatie={o.cheie} data-fel="drept">{copii}</div></div>
        );
        if (g === 'locas') return cutie(<>
          {/* Locașul (ADR 0175): buzunarul sau gaura prin foaie; la gaură, dopul ridicat stă pe față (n-are fund). */}
          <Cartonase data-camp="inc-locas" poze="locas" eticheta={t('export.incrustatie-drept.locas')} nume={`locas-${o.cheie}`} valoare={p.locasInc}
            oprit={doarCitire} titlu={t('export.incrustatie-drept.locas.titlu')}
            onAlege={(locasInc) => {
              schimba(o.cheie, { locasInc, ...(locasInc === 'gaura' && p.sprijinInc === 'fund' ? { sprijinInc: p.treaptaInc === 'fara' ? 'fata' : 'umar' } : {}) });
            }}
            variante={[{ v: 'buzunar', text: t('export.incrustatie-drept.locas.buzunar'), nota: t('export.card.locas.buzunar') },
              { v: 'gaura', text: t('export.incrustatie-drept.locas.gaura'), nota: t('export.card.locas.gaura') }]} />
          <label title={t('export.incrustatie-drept.lateral.titlu')}>
            {t('export.incrustatie-drept.lateral')}
            <input type="text" inputMode="decimal" value={p.lateralInc} data-camp="inc-lateral" disabled={doarCitire}
              aria-invalid={!inMargini(p.lateralInc, MARGINI_OPERATIE.adancime)} onChange={(ev) => { schimba(o.cheie, { lateralInc: ev.target.value }); }} />
          </label>
        </>);
        if (g === 'treapta') return cutie(<>
          {/* Treapta (ADR 0175 §5): umărul locașului, cu adâncimea și lățimea lui (ascunse fără treaptă; valorile rămân în
              rând). Sprijinul se mută odată cu ea: cu treaptă, pe umăr; fără ea, de pe umăr pe fund (la gaură, pe față). */}
          <Cartonase data-camp="inc-treapta" poze="treapta" eticheta={t('export.incrustatie-drept.treapta')} nume={`treapta-${o.cheie}`}
            valoare={p.treaptaInc} oprit={doarCitire} titlu={t('export.incrustatie-drept.treapta.titlu')}
            onAlege={(treaptaInc) => {
              const sprijinInc = treaptaInc === 'fara'
                ? (p.sprijinInc === 'umar' ? (p.locasInc === 'gaura' ? 'fata' : 'fund') : p.sprijinInc)
                : (p.treaptaInc === 'fara' || p.sprijinInc === 'fata' ? 'umar' : p.sprijinInc);
              schimba(o.cheie, { treaptaInc, sprijinInc });
            }}
            variante={[{ v: 'fara', text: t('export.incrustatie-drept.treapta.fara'), nota: t('export.card.treapta.fara') },
              { v: 'interior', text: t('export.incrustatie-drept.treapta.interior'), nota: t('export.card.treapta.interior') },
              { v: 'exterior', text: t('export.incrustatie-drept.treapta.exterior'), nota: t('export.card.treapta.exterior') }]} />
          {p.treaptaInc !== 'fara' && (<>
          <label title={t('export.incrustatie-drept.treapta.adancime.titlu')}>
            {t('export.incrustatie-drept.treapta.adancime')}
            <input type="text" inputMode="decimal" value={p.adancimeTreapta} data-camp="inc-treapta-adancime" disabled={doarCitire}
              aria-invalid={!inMargini(p.adancimeTreapta, MARGINI_OPERATIE.adancime)} onChange={(ev) => { schimba(o.cheie, { adancimeTreapta: ev.target.value }); }} />
          </label>
          <label title={t('export.incrustatie-drept.treapta.latime.titlu')}>
            {t('export.incrustatie-drept.treapta.latime')}
            <input type="text" inputMode="decimal" value={p.latimeTreapta} data-camp="inc-treapta-latime" disabled={doarCitire}
              aria-invalid={!inMargini(p.latimeTreapta, MARGINI_OPERATIE.latimeUmar)} onChange={(ev) => { schimba(o.cheie, { latimeTreapta: ev.target.value }); }} />
          </label>
          </>)}
        </>);
        return cutie(<>
          <Cartonase data-camp="inc-dop" poze="dop" eticheta={t('export.incrustatie-drept.dop')} nume={`dop-${o.cheie}`} valoare={p.dopInc}
            oprit={doarCitire} titlu={t('export.incrustatie-drept.dop.titlu')}
            // La „decupat”, marginea propusă trece cu frezele propuse (felia 28.9↑g-3): una prea mică urcă la cea mai mică bună.
            onAlege={(dopInc) => { const m = dopInc === 'decupat' ? margineDopPropusa({ ...p, dopInc }) : null; schimba(o.cheie, { dopInc, ...(m !== null ? { margineInc: m } : {}) }); }}
            variante={[{ v: 'ridicat', text: t('export.incrustatie-drept.dop.ridicat'), nota: t('export.card.dop.ridicat') },
              { v: 'decupat', text: t('export.incrustatie-drept.dop.decupat'), nota: t('export.card.dop.decupat') }]} />
          {/* Sprijinul: pe umăr doar cu treaptă, pe fund doar la buzunar, pe față doar fără treaptă (ca până acum). */}
          {(p.dopInc === 'ridicat' || p.treaptaInc !== 'fara') && (<>
          <span className="dx-subtitlu" data-subtitlu="">{t('export.incrustatie-drept.sprijin')}</span>
          <Cartonase data-camp="inc-sprijin" poze="sprijin" eticheta={t('export.incrustatie-drept.sprijin')} nume={`sprijin-${o.cheie}`}
            valoare={p.sprijinInc} oprit={doarCitire}
            titlu={t(p.treaptaInc === 'fara' ? 'export.incrustatie-drept.sprijin.titlu' : 'export.incrustatie-drept.sprijin-trepte.titlu')}
            onAlege={(sprijinInc) => { schimba(o.cheie, { sprijinInc }); }}
            variante={[
              ...(p.treaptaInc !== 'fara' ? [{ v: 'umar' as const, text: t('export.incrustatie-drept.sprijin.umar'), nota: t('export.card.sprijin.umar') }] : []),
              ...(p.locasInc !== 'gaura' ? [{ v: 'fund' as const, text: t('export.incrustatie-drept.sprijin.fund'), nota: t('export.card.sprijin.fund') }] : []),
              ...(p.treaptaInc === 'fara' ? [{ v: 'fata' as const, text: t('export.incrustatie-drept.sprijin.fata'), nota: t('export.card.sprijin.fata') }] : []),
            ]} />
          </>)}
          {/* Jocul g: sub dopul ridicat pe față; în trepte, sub tijă (pe umăr) sau deasupra umărului (pe fund); nu la gaură. */}
          {jocFolosit(p) && (
          <label title={t(p.treaptaInc === 'fara' ? 'export.incrustatie-drept.joc.titlu' : p.sprijinInc === 'fund' ? 'export.incrustatie-drept.joc-umar.titlu' : 'export.incrustatie-drept.joc-tija.titlu')}>
            {t(p.treaptaInc === 'fara' ? 'export.incrustatie.joc' : p.sprijinInc === 'fund' ? 'export.incrustatie-drept.joc-umar' : 'export.incrustatie-drept.joc-tija')}
            <input type="text" inputMode="decimal" value={p.jocInc} data-camp="inc-joc" disabled={doarCitire}
              aria-invalid={!inMargini(p.jocInc, MARGINI_OPERATIE.adancime)} onChange={(ev) => { schimba(o.cheie, { jocInc: ev.target.value }); }} />
          </label>
          )}
          {spatiuFolosit(p) && (
          <label title={t(p.dopInc === 'decupat' ? 'export.incrustatie-drept.peste.titlu' : 'export.incrustatie-drept.fierastrau.titlu')}>
            {t(p.dopInc === 'decupat' ? 'export.incrustatie-drept.peste' : 'export.incrustatie.fierastrau')}
            <input type="text" inputMode="decimal" value={p.fierastrauInc} data-camp="inc-fierastrau" disabled={doarCitire}
              aria-invalid={!inMargini(p.fierastrauInc, MARGINI_OPERATIE.adancime)} onChange={(ev) => { schimba(o.cheie, { fierastrauInc: ev.target.value }); }} />
          </label>
          )}
          <label title={t('export.incrustatie-drept.margine.titlu')}>
            {t('export.incrustatie.margine')}
            <input type="text" inputMode="decimal" value={p.margineInc} data-camp="inc-margine" disabled={doarCitire}
              aria-invalid={!margineBuna(p.margineInc) || margineDopMica(p) !== null} onChange={(ev) => { schimba(o.cheie, { margineInc: ev.target.value }); }} />
          </label>
          {/* Punțile dopului decupat (ADR 0174), ca ale benzii; pe dopul ridicat, ascunse (valorile rămân în rând). */}
          {p.dopInc === 'decupat' && (<>
          <label title={t('export.banda.punti.numar.titlu')}>
            {t('export.banda.punti.numar')}
            <input type="text" inputMode="numeric" value={p.numarPunti} data-camp="dop-punti-numar" disabled={doarCitire}
              aria-invalid={!b.puntiDop} onChange={(ev) => { schimba(o.cheie, { numarPunti: ev.target.value }); }} />
          </label>
          <label title={t('export.banda.punti.latime.titlu')}>
            {t('export.banda.punti.latime')}
            <input type="text" inputMode="decimal" value={p.latimePunti} data-camp="dop-punti-latime" disabled={doarCitire}
              aria-invalid={!b.puntiDop} onChange={(ev) => { schimba(o.cheie, { latimePunti: ev.target.value }); }} />
          </label>
          <label title={t('export.incrustatie-drept.punti.grosime.titlu')}>
            {t('export.banda.punti.grosime')}
            <input type="text" inputMode="decimal" value={p.grosimePunti} data-camp="dop-punti-grosime" disabled={doarCitire}
              aria-invalid={!b.puntiDop} onChange={(ev) => { schimba(o.cheie, { grosimePunti: ev.target.value }); }} />
          </label>
          </>)}
          <label title={t('export.incrustatie-drept.freza-dop.titlu')}>
            <input type="checkbox" checked={p.frezaDop} data-camp="inc-freza-dop" disabled={doarCitire}
              onChange={(ev) => { schimba(o.cheie, { frezaDop: ev.target.checked }); }} />
            {t('export.incrustatie-drept.freza-dop')}
          </label>
          {p.frezaDop && (<>
          <ListaBiblioteca data-camp="dop-biblioteca" oferite={drepte} origine={p.origineDop} oprit={doarCitire} recunoscuta={recunoscuta('dop')}
            onAlege={(f) => { alegeFreza(o.cheie, f, 'dop'); }} onMana={() => { schimba(o.cheie, { origineDop: null }); }} />
          {nota('dop', p.origineDop)}
          <label>
            {t('export.freza.numar')}
            <input type="text" inputMode="numeric" value={p.numarSculaDop} data-camp="dop-scula" className="numar-scula" disabled={doarCitire}
              aria-invalid={!b.frezaDop || ciocnit(p.numarSculaDop)} onChange={(ev) => { schimba(o.cheie, { numarSculaDop: ev.target.value }); }} />
          </label>
          <label>
            {t('export.freza.diametru')}
            <input type="text" inputMode="decimal" value={p.diametruSculaDop} data-camp="dop-diametru" disabled={doarCitire}
              aria-invalid={!b.frezaDop || ciocnit(p.numarSculaDop)} onChange={(ev) => { schimba(o.cheie, { diametruSculaDop: ev.target.value, origineDop: null }); }} />
          </label>
          <label title={t('export.pas-lateral.titlu')}>
            {t('export.pas-lateral')}
            <input type="text" inputMode="decimal" value={p.pasLateralDop} data-camp="dop-pas" disabled={doarCitire}
              aria-invalid={!b.frezaDop} onChange={(ev) => { schimba(o.cheie, { pasLateralDop: ev.target.value }); }} />
          </label>
          {frezeRest(o.cheie, p, 'dop', doarCitire)}
          </>)}
          <p className="nota-incrustatie"><TextScurt text={t('export.incrustatie-drept.nota')} /></p>
        </>);
      }
      default: return null;
    }
  };
  return (
    <section className="dx-fisa" data-fisa="op" data-operatie={o.cheie} key={o.cheie}>
      <h3 tabIndex={-1}>{o.descriere}</h3>
      <p className="dx-loc" data-locul="">{t('export.fisa.loc', { n: loc + 1, total })}</p>
      {grupuri.map((g) => { const c = corp(g); return c === null ? null
        // Găurirea numai pe elice (28.9↑h-3, M6): explicația elicei, nu a ciocănirii.
        : grup(g, o.cheie, c, aici(g), desen(g), g === 'gaurire' && !cuCiocanire ? 'export.grup.gaurire.text.elice' : undefined); })}
      {/* O greșeală al cărei grup nu e pe fișă (o bifă rămasă de la alt fel de tăiere) se spune la capăt, nu se pierde. */}
      {greseli.filter(([, g]) => !grupuri.includes(g)).map(([m]) => <p className="dx-greseala" data-greseala key={m}>{m}</p>)}
    </section>
  );
}
