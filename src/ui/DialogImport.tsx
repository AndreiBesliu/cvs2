import { useEffect, useRef } from 'react';
import { useEscapeFereastra } from './escapeFereastra.ts';
import '../i18n/import.ts';
import { t, type CheieSimpla } from '../i18n/t.ts';
import { CODURI_AVERTISMENT_DXF, UNITATI_DXF } from '../io/dxfCoduri.ts';
import { CODURI_AVERTISMENT_EPS } from '../io/epsCoduri.ts';
import { formatImport } from '../io/formatImport.ts';
import { CODURI_AVERTISMENT_PDF } from '../io/pdfCoduri.ts';
import { CODURI_AVERTISMENT_WMF, UNITATI_WMF } from '../io/wmfCoduri.ts';
import {
  CODURI_AVERTISMENT, CODURI_ENTITATI, type Avertismente, type AvertismenteDxf, type AvertismenteEps, type AvertismentePdf, type AvertismenteWmf,
  type CodAvertisment, type CodAvertismentDxf, type CodAvertismentEps, type CodAvertismentPdf, type CodAvertismentWmf, type CodEntitati,
  type CodRefuzImport, type FormatImport, type PrevizualizareImport, type UnitateDxf, type UnitateWmf, type AlegeriTrasare,
  type AvertismenteImagine,
} from './actiuniImport.ts';
import { textMarime } from './fereastraTrasareCalcul.ts';
import { PanouTrasare } from './FereastraTrasare.tsx';
import { AlegereRezultat, type RezultatImagine } from './AlegereRezultat.tsx';
import { useLimba } from './useLimba.ts';

// „prea-multe” (o imagine trasată) e plural, după numărul contururilor: textRefuz îl scrie înaintea tabelului.
const REFUZ: Readonly<Record<Exclude<CodRefuzImport, 'prea-multe'>, CheieSimpla>> = {
  octeti: 'import.refuz.octeti', svgz: 'import.refuz.svgz', entitati: 'import.refuz.entitati', parsare: 'import.refuz.parsare',
  radacina: 'import.refuz.radacina', gol: 'import.refuz.gol', departe: 'import.refuz.departe', plafon: 'import.refuz.plafon',
  neincarcat: 'dialog.neincarcat', tip: 'import.refuz.tip', zip: 'import.refuz.zip', binar: 'import.refuz.binar', dxf: 'import.refuz.dxf',
  'nu-e-pdf': 'import.pdf.nu-e-pdf', criptat: 'import.pdf.criptat', pdf: 'import.pdf.pdf', pagina: 'import.pdf.pagina-lipsa',
  'nu-e-ps': 'import.eps.nu-e-ps', 'ai-nou': 'import.eps.ai-nou', control: 'import.eps.control', operator: 'import.eps.operator',
  imagine: 'import.eps.imagine', ps: 'import.eps.ps', 'nu-e-wmf': 'import.wmf.nu-e-wmf', emf: 'import.wmf.emf', wmf: 'import.wmf.wmf',
  tiff: 'import.imagine.tiff', 'tiff-stricat': 'import.imagine.tiff-stricat', 'imagine-citire': 'import.imagine.citire', 'imagine-timp': 'import.imagine.timp',
  anulat: 'import.imagine.anulat', 'pdf-imagine': 'import.pdf.imagine', 'pdf-imagine-stricata': 'import.pdf.imagine-stricata',
};

/** Motivul refuzului entităților, tradus din codul ușii: niciun text din fișier nu ajunge în interfață. */
const ENTITATI: Readonly<Record<CodEntitati, CheieSimpla>> = {
  parametru: 'import.entitati.parametru', 'fara-nume': 'import.entitati.fara-nume', externa: 'import.entitati.externa',
  neterminata: 'import.entitati.neterminata', valoare: 'import.entitati.valoare', numar: 'import.entitati.numar',
  expansiune: 'import.entitati.expansiune', attlist: 'import.entitati.attlist',
};

const AVERTISMENT = {
  deschise: 'import.av.deschise', degenerate: 'import.av.degenerate', 'prea-mari': 'import.av.prea-mari',
  'sarit-text': 'import.av.sarit-text', 'sarit-use': 'import.av.sarit-use', 'sarit-image': 'import.av.sarit-image',
  'sarit-foreignObject': 'import.av.sarit-foreignObject', 'sarit-svg': 'import.av.sarit-svg', ascunse: 'import.av.ascunse',
  'eroare-date': 'import.av.eroare-date', 'atribut-invalid': 'import.av.atribut-invalid',
  'transformare-invalida': 'import.av.transformare-invalida', singulara: 'import.av.singulara',
  'arce-eliptice': 'import.av.arce-eliptice', 'arce-plate': 'import.av.arce-plate', 'cubice-din-arce': 'import.av.cubice-din-arce',
  'nonzero-normalizate': 'import.av.nonzero-normalizate', 'nonzero-refuzate': 'import.av.nonzero-refuzate', 'pagina-fara-marime': 'import.av.pagina-fara-marime', 'viewbox-invalid': 'import.av.viewbox-invalid',
  'transformare-radacina': 'import.av.transformare-radacina', stil: 'import.av.stil',
  'inchise-de-umplere': 'import.av.inchise-de-umplere', 'inchise-la-usa': 'import.av.inchise-la-usa',
  'sub-rezolutie': 'import.av.sub-rezolutie',
} as const satisfies Readonly<Record<CodAvertisment, string>>;

/** Raportul ușii DXF (ADR 0101 §9), cod cu cod. */
const AVERTISMENT_DXF = {
  'unitati-nedeclarate': 'import.dxf.unitati-nedeclarate', 'unitati-necunoscute': 'import.dxf.unitati-necunoscute',
  'deschise': 'import.dxf.deschise', 'unite': 'import.dxf.unite', 'goluri': 'import.dxf.goluri', 'degenerate': 'import.dxf.degenerate',
  'sub-rezolutie': 'import.dxf.sub-rezolutie', 'prea-mari': 'import.dxf.prea-mari', 'ascunse': 'import.dxf.ascunse',
  'hartie': 'import.dxf.hartie', 'sarit-text': 'import.dxf.sarit-text', 'sarit-hasura': 'import.dxf.sarit-hasura',
  'sarit-cota': 'import.dxf.sarit-cota', 'sarit-punct': 'import.dxf.sarit-punct', 'sarit-3d': 'import.dxf.sarit-3d',
  'sarit-imagine': 'import.dxf.sarit-imagine', 'sarit-altele': 'import.dxf.sarit-altele', 'inclinate': 'import.dxf.inclinate',
  'proiectate': 'import.dxf.proiectate', 'blocuri-lipsa': 'import.dxf.blocuri-lipsa', 'blocuri-adanci': 'import.dxf.blocuri-adanci',
  'xref': 'import.dxf.xref', 'singulare': 'import.dxf.singulare', 'arce-eliptice': 'import.dxf.arce-eliptice',
  'arce-plate': 'import.dxf.arce-plate', 'cubice-din-arce': 'import.dxf.cubice-din-arce', 'legare-sarita': 'import.dxf.legare-sarita',
  'spline-aproximate': 'import.dxf.spline-aproximate', 'spline-fara-control': 'import.dxf.spline-fara-control',
  'spline-invalide': 'import.dxf.spline-invalide', 'eroare-date': 'import.dxf.eroare-date',
} as const satisfies Readonly<Record<CodAvertismentDxf, string>>;

/** Raportul ușii PDF (ADR 0104 §6), cod cu cod. */
const AVERTISMENT_PDF = {
  deschise: 'import.pdf.deschise', degenerate: 'import.pdf.degenerate', 'prea-mari': 'import.pdf.prea-mari',
  'sub-rezolutie': 'import.pdf.sub-rezolutie', 'sarit-text': 'import.pdf.sarit-text', 'sarit-imagine': 'import.pdf.sarit-imagine',
  'sarit-umbrire': 'import.pdf.sarit-umbrire', decupaje: 'import.pdf.decupaje', nepictate: 'import.pdf.nepictate',
  ascunse: 'import.pdf.ascunse', 'inchise-de-umplere': 'import.pdf.inchise-de-umplere', 'inchise-la-usa': 'import.pdf.inchise-la-usa',
  'nonzero-normalizate': 'import.pdf.nonzero-normalizate', 'nonzero-refuzate': 'import.pdf.nonzero-refuzate',
  'forme-adanci': 'import.pdf.forme-adanci', 'fluxuri-stricate': 'import.pdf.fluxuri-stricate', 'xref-reconstruit': 'import.pdf.xref-reconstruit',
} as const satisfies Readonly<Record<CodAvertismentPdf, string>>;

/**
 * Raportul ușii EPS (ADR 0115 §6), cod cu cod: aceleași înțelesuri și aceleași texte ca la PDF, plus documentele incluse
 * într-un AI.
 */
const AVERTISMENT_EPS = {
  deschise: 'import.pdf.deschise', degenerate: 'import.pdf.degenerate', 'prea-mari': 'import.pdf.prea-mari',
  'sub-rezolutie': 'import.pdf.sub-rezolutie', 'sarit-text': 'import.pdf.sarit-text', 'sarit-imagine': 'import.pdf.sarit-imagine',
  'sarit-umbrire': 'import.pdf.sarit-umbrire', 'sarit-incluse': 'import.eps.sarit-incluse', decupaje: 'import.pdf.decupaje',
  nepictate: 'import.pdf.nepictate', ascunse: 'import.pdf.ascunse', 'inchise-de-umplere': 'import.pdf.inchise-de-umplere',
  'inchise-la-usa': 'import.pdf.inchise-la-usa', 'nonzero-normalizate': 'import.pdf.nonzero-normalizate',
  'nonzero-refuzate': 'import.pdf.nonzero-refuzate',
} as const satisfies Readonly<Record<CodAvertismentEps, string>>;

/**
 * Raportul ușii WMF (ADR 0117 §9), cod cu cod: aceleași texte ca la PDF (și ca la SVG, pentru arce) unde înseamnă același
 * lucru, plus unitățile alese, imaginile și operațiile raster, desenele fără contur și înregistrările necunoscute.
 */
const AVERTISMENT_WMF = {
  'unitati-nedeclarate': 'import.wmf.unitati-nedeclarate', deschise: 'import.pdf.deschise', degenerate: 'import.pdf.degenerate',
  'prea-mari': 'import.pdf.prea-mari', 'sub-rezolutie': 'import.pdf.sub-rezolutie', 'sarit-text': 'import.pdf.sarit-text',
  'sarit-imagine': 'import.wmf.sarit-imagine', 'sarit-altele': 'import.wmf.sarit-altele', decupaje: 'import.pdf.decupaje',
  nepictate: 'import.pdf.nepictate', necunoscute: 'import.wmf.necunoscute', 'inchise-la-usa': 'import.pdf.inchise-la-usa',
  'nonzero-normalizate': 'import.pdf.nonzero-normalizate', 'nonzero-refuzate': 'import.pdf.nonzero-refuzate',
  'arce-eliptice': 'import.av.arce-eliptice', 'arce-plate': 'import.av.arce-plate',
} as const satisfies Readonly<Record<CodAvertismentWmf, string>>;

/** Câte straturi numește dialogul (un PDF poate avea sute): restul, „…”; un nume lung (scris de fișier) se taie. */
const STRATURI_ARATATE = 8;
const NUME_STRAT_ARATAT = 60;
const numeStrat = (s: string): string => (s.length > NUME_STRAT_ARATAT ? `${s.slice(0, NUME_STRAT_ARATAT)}…` : s);

/** Unitățile de ales pentru un DXF care nu și le declară, cu numele lor. */
const UNITATE = {
  mm: 'import.unitati.mm', cm: 'import.unitati.cm', m: 'import.unitati.m', inch: 'import.unitati.inch', ft: 'import.unitati.ft',
} as const satisfies Readonly<Record<UnitateDxf, CheieSimpla>>;

/** Unitățile de ales pentru un WMF fără antet placeable (ADR 0117 §5), cu numele lor. */
const UNITATE_WMF = {
  px: 'import.wmf.unitate.px', twip: 'import.wmf.unitate.twip', mm100: 'import.wmf.unitate.mm100', mm10: 'import.wmf.unitate.mm10',
  mm: 'import.unitati.mm',
} as const satisfies Readonly<Record<UnitateWmf, CheieSimpla>>;

/** Raportul ușii care a citit fișierul, în ordinea codurilor ei. */
function ListaAvertismente({ a, format }: {
  readonly a: Avertismente | AvertismenteDxf | AvertismentePdf | AvertismenteEps | AvertismenteWmf | AvertismenteImagine | undefined;
  readonly format: FormatImport | undefined;
}) {
  const randuri: ReadonlyArray<{ readonly cod: string; readonly text: string }> = !a ? [] : format === 'imagine'
    ? (['sub-rezolutie', 'prea-mari'] as const).filter((c) => ((a as AvertismenteImagine)[c] ?? 0) > 0)
      .map((c) => ({ cod: c, text: t(`import.imagine.${c}`, { n: (a as AvertismenteImagine)[c] }) }))
    : format === 'dxf'
    ? CODURI_AVERTISMENT_DXF.filter((c) => ((a as AvertismenteDxf)[c] ?? 0) > 0).map((c) => ({ cod: c, text: t(AVERTISMENT_DXF[c], { n: (a as AvertismenteDxf)[c] }) }))
    : format === 'pdf'
      ? CODURI_AVERTISMENT_PDF.filter((c) => ((a as AvertismentePdf)[c] ?? 0) > 0).map((c) => ({ cod: c, text: t(AVERTISMENT_PDF[c], { n: (a as AvertismentePdf)[c] }) }))
      : format === 'eps'
        ? CODURI_AVERTISMENT_EPS.filter((c) => ((a as AvertismenteEps)[c] ?? 0) > 0).map((c) => ({ cod: c, text: t(AVERTISMENT_EPS[c], { n: (a as AvertismenteEps)[c] }) }))
        : format === 'wmf'
          ? CODURI_AVERTISMENT_WMF.filter((c) => ((a as AvertismenteWmf)[c] ?? 0) > 0).map((c) => ({ cod: c, text: t(AVERTISMENT_WMF[c], { n: (a as AvertismenteWmf)[c] }) }))
          : CODURI_AVERTISMENT.filter((c) => ((a as Avertismente)[c] ?? 0) > 0).map((c) => ({ cod: c, text: t(AVERTISMENT[c], { n: (a as Avertismente)[c] }) }));
  if (randuri.length === 0) return null;
  return (
    <>
      <p>{t('import.avertismente')}</p>
      <ul className="avertisment" data-testid="import-avertismente">
        {randuri.map((r) => <li key={r.cod} data-avertisment={r.cod}>{r.text}</li>)}
      </ul>
    </>
  );
}

/**
 * Textul unui refuz: codul ușii, cu detaliul lui tradus (entitățile, plafonul includerilor, mărimea fișierului, operatorul
 * PostScript). `nume`: fișierul (o eroare de citire a unui DXF, PDF sau EPS nu spune „nu e un SVG”; un AI fără conținut PDF
 * își primește sfatul).
 */
function textRefuz(cod: CodRefuzImport, detaliu: string | undefined, nume: string, format: FormatImport | undefined, culori = false, puncte = 0): string {
  if (cod === 'parsare' && formatImport(nume, '') !== 'svg' && format !== 'svg') return t('import.refuz.citire');
  if (cod === 'gol' && format === 'pdf') return t(/\.ai$/i.test(nume) ? 'import.pdf.gol-ai' : 'import.pdf.gol');
  if (cod === 'gol' && format === 'eps') return t('import.eps.gol');
  if (cod === 'gol' && format === 'wmf') return t('import.wmf.gol');
  // Liniile mediane fără nicio linie, dar cu puncte (ADR 0222; și pe culori, ADR 0227): o pată plină sau doar puncte;
  // pentru ele, contururile.
  if (cod === 'gol' && format === 'imagine') return t(puncte > 0 ? 'import.imagine.gol-mediane' : culori ? 'import.imagine.gol-culori' : 'import.imagine.gol');
  if (cod === 'prea-multe') return t('import.imagine.prea-multe', { n: Number(detaliu ?? Number.NaN) });
  if (cod === 'wmf') return t('import.wmf.wmf', { octet: detaliu ?? '?' });
  // TIFF (ADR 0229) și imaginea unei pagini PDF (ADR 0270): ce nu știe cititorul (compresia, felul) sau de ce e stricat(ă),
  // cu numele tehnic.
  if (cod === 'tiff' || cod === 'tiff-stricat' || cod === 'pdf-imagine' || cod === 'pdf-imagine-stricata') return t(REFUZ[cod], { ce: detaliu ?? '?' });
  if (cod === 'plafon' && detaliu === 'decodare') return t('import.pdf.decodare');
  if (cod === 'plafon' && detaliu === 'operatii') return t('import.eps.operatii');
  if (cod === 'plafon' && detaliu === 'adancime') return t('import.pdf.adancime');
  if (cod === 'plafon' && detaliu === 'structura') return t('import.pdf.structura');
  if (cod === 'plafon' && detaliu === 'termen') return t('import.refuz.termen');
  if (cod === 'control' || cod === 'operator' || cod === 'imagine') return t(REFUZ[cod], { operator: detaliu ?? '?' });
  if (cod === 'entitati') {
    const motiv = (CODURI_ENTITATI as readonly string[]).includes(detaliu ?? '') ? ENTITATI[detaliu as CodEntitati] : 'import.entitati.valoare';
    return t('import.refuz.entitati', { motiv: t(motiv) });
  }
  if (cod === 'plafon' && detaliu === 'includeri') return t('import.refuz.includeri');
  if (cod === 'plafon' && detaliu === 'css') return t('import.refuz.css');
  if (cod === 'dxf') return t('import.refuz.dxf', { linie: detaliu ?? '?' });
  return t(REFUZ[cod], { mb: (Number(detaliu ?? 0) / 1048576).toFixed(1) });
}

type Props = {
  readonly nume: string;
  /** Previzualizarea, sau `citire` cât se încarcă ușa și se citește fișierul. */
  readonly stare: PrevizualizareImport | 'citire';
  readonly pxPeTol: 96 | 72;
  /** `pxPeTol` = 72 a fost ales după comentariul Illustrator din fișier. */
  readonly pxAutomat: boolean;
  /** Unitatea aleasă pentru un DXF care nu și le declară (ADR 0101 §2). */
  readonly unitate: UnitateDxf;
  /** Unitatea aleasă pentru un WMF fără antet placeable (ADR 0117 §5). */
  readonly unitateWmf: UnitateWmf;
  /** Pagina citită dintr-un PDF (de la 1, ADR 0104 §7). */
  readonly pagina: number;
  /**
   * Imaginea paginii unui PDF care are și vectori, trasată în locul lor (ADR 0270), și schimbarea alegerii; lipsă: fără
   * butoanele ei.
   */
  readonly imaginePdf?: boolean;
  readonly onImaginePdf?: (imagine: boolean) => void;
  /**
   * Bifa „Leagă capetele căilor” (ADR 0182 §7, felia 10.3↑r), la SVG și PDF: starea ei și schimbarea (fișierul se recitește);
   * lipsă: fără bifă.
   */
  readonly legare?: { readonly bifat: boolean; readonly onSchimba: (b: boolean) => void };
  /** Se recitește cu altă alegere: previzualizarea de pe ecran e cea veche, deci „Importă” așteaptă. */
  readonly seRecitesc: boolean;
  /** De ce nu se poate importa (plafonul, ușa documentului, fila care doar citește), sau null. */
  readonly motiv: CheieSimpla | null;
  readonly onPx: (px: 96 | 72) => void;
  readonly onUnitate: (u: UnitateDxf) => void;
  readonly onUnitateWmf: (u: UnitateWmf) => void;
  readonly onPagina: (pagina: number) => void;
  readonly onImporta: () => void;
  readonly onInchide: () => void;
  /** Mai multe fișiere lăsate deodată (felia 2.8b): al câtelea e acesta; „Renunță” le închide pe toate. */
  readonly coada?: { readonly k: number; readonly n: number };
  /** Trece la fișierul următor fără să-l importe pe acesta. */
  readonly onSari?: () => void;
  /** Extensia care a propus fișierul (ADR 0166 §C): „Propus de <extensie>”, sub titlu. */
  readonly de?: string;
  /**
   * Imaginea pe foaie (ADR 0272), într-o fereastră a trasării cu imaginea citită: bifa „Păstrează imaginea pe foaie” (cu
   * „Importă”), „Doar imaginea” (și după un refuz al trasării: imaginea se poate pune oricum), lucrul în curs și motivul unui
   * eșec. Lipsă: fără ele.
   */
  readonly imagineFoaie?: {
    readonly pastreaza: boolean; readonly onPastreaza: (b: boolean) => void; readonly onDoarImaginea: () => void;
    readonly lucru: boolean; readonly motiv: CheieSimpla | null;
  };
  /**
   * Trasată din imaginea de pe foaie (ADR 0272 §7; felia 25.8↑b): fereastra trasării de la început, cu nota ei, fără Mărime
   * și fără îndreptări (vectorii vin exact peste imagine).
   */
  readonly dinFoaie?: boolean;
  /**
   * Un DXF cu fețe 3D sărite (felia 20.1↑i-3): „Deschide ca model 3D” trece fișierul în fereastra „Model 3D”; lipsă: fără
   * buton.
   */
  readonly onModel3d?: () => void;
  /** O imagine adusă cu „Importă…” (ADR 0310 §7): alegerea de sus, Vectori sau Relief; lipsă: fără ea (imaginea de pe foaie). */
  readonly rezultatImagine?: { readonly ales: RezultatImagine; readonly onAlege: (r: RezultatImagine) => void };
  /** O imagine (ADR 0220 §10): alegerile trasării, schimbarea lor și octeții imaginii pentru previzualizare. */
  readonly trasare?: {
    readonly alegeri: AlegeriTrasare; readonly onSchimba: (s: Partial<AlegeriTrasare>) => void; readonly octeti: Uint8Array | null;
    /** Diametrul frezei foii, dacă are una singură: raportul liniilor mediane îl compară cu trăsătura (ADR 0222 §5). */
    readonly freza?: number;
  };
};

/**
 * Dialogul importului SVG (ADR 0035 §9, ADR 0037 §12), DXF (ADR 0101 §8), PDF / AI (ADR 0104 §7), EPS / AI ≤ 8 (ADR 0115
 * §7) și WMF (ADR 0117 §9): ce ar adăuga „Importă”, înainte de a schimba documentul. Mărimea desenului, contururile închise
 * pe laturi, căile deschise (tăiate pe linie) cu nota grosimii liniei, alegerea px-ului (SVG), a unităților (un DXF care nu
 * și le declară, un WMF fără antet) sau a paginii (un PDF cu mai multe; și după un refuz, fiindcă o pagină poate fi goală)
 * când contează, unitățile spuse de fișier, straturile unui PDF sau AI și raportul.
 */
export function DialogImport({
  nume, stare, pxPeTol, pxAutomat, unitate, unitateWmf, pagina, imaginePdf = false, onImaginePdf, legare, seRecitesc, motiv, onPx, onUnitate, onModel3d,
  onUnitateWmf, onPagina, onImporta, onInchide, coada, onSari, de, trasare, imagineFoaie, dinFoaie = false, rezultatImagine,
}: Props) {
  const limba = useLimba();
  const mm = new Intl.NumberFormat(limba === 'ro' ? 'ro-RO' : 'en-GB', { maximumSignificantDigits: 12 });
  const cutie = useRef<HTMLDivElement>(null);
  useEffect(() => { cutie.current?.focus(); }, []);
  // Escape închide dialogul oriunde ar fi focusul (și când a căzut pe pagină; recenzia 2.7c). Prin ascultătorul comun
  // (felia 28.1↑v): tasta nu mai trece mai departe, la desen (unealta și selecția rămân), iar un strat de deasupra o ia primul.
  useEscapeFereastra(onInchide);
  const ok = stare !== 'citire' && stare.ok ? stare : null;
  // Paginile unui PDF citit până la lista lor (și refuzat după aceea) sau ale unui TIFF (ADR 0229): peste una, alegerea.
  const pagini = stare === 'citire' ? 0 : stare.ok
    ? (stare.format === 'pdf' ? stare.pagini : stare.format === 'imagine' ? stare.trasare.pagini ?? 0 : 0)
    : (stare.pagini ?? stare.trasare?.pagini ?? 0);
  // O imagine (ADR 0220): fereastra lărgită, cu panoul trasării și previzualizarea.
  const imagine = trasare !== undefined && (dinFoaie || formatImport(nume, '') === 'imagine' || (stare !== 'citire' && stare.format === 'imagine'));
  // Imaginea pe foaie (ADR 0272): o imagine citită (trasată, ori refuzată după trasare, cu raportul ei).
  const pe = imagine && imagineFoaie && stare !== 'citire' && (stare.ok ? stare.format === 'imagine' : stare.trasare !== undefined) ? imagineFoaie : null;
  // O pagină PDF cu imagini și vectori (ADR 0270): trasarea imaginii, la cerere, și întoarcerea la vectori.
  const ofera = stare === 'citire' || !onImaginePdf ? null
    : !imaginePdf && stare.format === 'pdf' && (stare.imagini ?? 0) > 0 ? 'imagine'
      : imaginePdf && 'vectoriPdf' in stare && stare.vectoriPdf === true ? 'vectori' : null;
  // Bucățile dialogului: la o imagine (ADR 0273 §1), în fereastra trasării (sus în setări, în picior, sub „Detalii”, la
  // capătul piciorului); la celelalte formate, una sub alta, ca până acum.
  const alegerePagina = pagini > 1 && (
    <div className="campuri">
      <label>
        {t('import.pdf.pagina', { n: pagini })}
        <select value={pagina} data-camp="pagina" onChange={(e) => { onPagina(Number(e.target.value)); }}>
          {Array.from({ length: pagini }, (_, k) => <option key={k} value={k + 1}>{k + 1}</option>)}
        </select>
      </label>
    </div>
  );
  const ofertaPdf = ofera && onImaginePdf && (
    <div className="campuri">
      <button type="button" data-buton={ofera === 'imagine' ? 'trasare-pdf' : 'vectori-pdf'} disabled={seRecitesc}
        onClick={() => { onImaginePdf(ofera === 'imagine'); }}>
        {t(ofera === 'imagine' ? 'import.pdf.trasare' : 'import.pdf.vectori')}
      </button>
    </div>
  );
  const refuz = stare !== 'citire' && !stare.ok && (
    <>
      <p role="alert" className="avertisment" data-testid="import-refuz">{textRefuz(stare.cod, stare.detaliu, nume, stare.format, stare.trasare?.sursa === 'culori', stare.trasare?.mediane?.puncte ?? 0)}</p>
      <ListaAvertismente a={stare.avertismente} format={stare.format} />
    </>
  );
  // „Desenul” (ADR 0273 §6): la o imagine stă în raportul scurt al ferestrei; aici, la celelalte formate.
  const info = ok && (
    <>
      {!imagine && <p data-testid="import-marime">{textMarime(ok.latime, ok.inaltime, limba)}</p>}
      {(ok.exterioare + ok.interioare > 0 || ok.deschise === 0) && (
        <p data-testid="import-cai">{t(ok.format === 'imagine' ? 'import.cai-trasate' : 'import.cai', { n: ok.exterioare + ok.interioare, exterioare: ok.exterioare, interioare: ok.interioare })}</p>
      )}
      {ok.format === 'imagine' && ok.trasare.sursa === 'culori' && (
        <p data-testid="import-piese">{t('import.trasare.piese', { n: 1 + (ok.pregatit.impreuna?.length ?? 0) })}</p>
      )}
      {/* Căile deschise (ADR 0037 §12): câte, cum se taie, și nota grosimii liniei (nu se citește din fișier). */}
      {ok.deschise > 0 && (ok.format === 'imagine' && ok.trasare.mediane ? (
        // Liniile mediane (ADR 0222 §7): deschise și bucle, toate pe linie; grosimea e în raportul ferestrei.
        <p data-testid="import-deschise">{t('import.mediane', { n: ok.deschise })}</p>
      ) : (
        <>
          <p data-testid="import-deschise">{t('import.deschise', { n: ok.deschise })}</p>
          <p data-testid="import-grosime-linie">{t('import.grosime-linie')}</p>
        </>
      ))}
      {/* Legarea capetelor la import (felia 10.3↑r): la SVG și PDF, cât are ce lega sau cât e bifată; ce a legat. */}
      {legare && (ok.format === 'svg' || ok.format === 'pdf') && (ok.deschise > 0 || legare.bifat) && (
        <div className="campuri">
          <label title={t('import.leaga.sfat')}>
            <input type="checkbox" data-camp="leaga-capetele" checked={legare.bifat} disabled={seRecitesc}
              onChange={(e) => { legare.onSchimba(e.target.checked); }} />
            {t('import.leaga')}
          </label>
          {legare.bifat && ok.legate && (
            <p data-testid="import-legate">
              {ok.legate.sarit ? t('import.leaga.sarit') : ok.legate.rezultate === 0 ? t('import.leaga.nimic')
                : t('import.leaga.gata', { n: ok.legate.legate, c: ok.legate.rezultate, i: ok.legate.inchise })}
              {ok.legate.t > 0 ? ` ${t('import.leaga.t', { n: ok.legate.t })}` : ''}
            </p>
          )}
        </div>
      )}
      {ok.format === 'dxf' && (ok.unitati.declarate ? (
        <p data-testid="import-unitati">
          {t('import.unitati.declarate', { unitate: ok.unitati.unitate ? t(UNITATE[ok.unitati.unitate]) : t('import.unitati.alta', { mm: mm.format(ok.unitati.mmPeUnitate) }) })}
        </p>
      ) : (
        <div className="campuri">
          <label>
            {t('import.unitati')}
            <select value={unitate} data-camp="unitate" onChange={(e) => { onUnitate(UNITATI_DXF.find((u) => u === e.target.value) ?? 'mm'); }}>
              {UNITATI_DXF.map((u) => <option key={u} value={u}>{t(UNITATE[u])}</option>)}
            </select>
          </label>
          <p data-testid="import-unitati">{t('import.unitati.nedeclarate')}</p>
        </div>
      ))}
      {ok.format === 'wmf' && (ok.unitati.sursa === 'aleasa' ? (
        <div className="campuri">
          <label>
            {t('import.unitati')}
            <select value={unitateWmf} data-camp="unitate-wmf" onChange={(e) => { onUnitateWmf(UNITATI_WMF.find((u) => u === e.target.value) ?? 'px'); }}>
              {UNITATI_WMF.map((u) => <option key={u} value={u}>{t(UNITATE_WMF[u])}</option>)}
            </select>
          </label>
          <p data-testid="import-unitati">{t('import.unitati.nedeclarate')}</p>
        </div>
      ) : (
        <p data-testid="import-unitati">
          {ok.unitati.sursa === 'antet'
            ? t('import.wmf.unitati-antet', { inch: mm.format(ok.unitati.inch ?? 0) })
            : t('import.wmf.unitati-mapare', { mm: mm.format(ok.unitati.mmPeUnitateMapare ?? 0) })}
        </p>
      ))}
      {(ok.format === 'pdf' || ok.format === 'eps') && ok.straturi.length > 0 && (
        <p data-testid="import-straturi">
          {t('import.pdf.straturi', {
            n: ok.straturi.length,
            straturi: ok.straturi.slice(0, STRATURI_ARATATE).map(numeStrat).join(', ') + (ok.straturi.length > STRATURI_ARATATE ? ', …' : ''),
          })}
        </p>
      )}
      {ok.format === 'svg' && ok.px && (
        <div className="campuri">
          <label>
            {t('import.px')}
            <select value={pxPeTol} data-camp="px" onChange={(e) => { onPx(e.target.value === '72' ? 72 : 96); }}>
              <option value={96}>{t('import.px.96')}</option>
              <option value={72}>{t('import.px.72')}</option>
            </select>
          </label>
          {pxAutomat && pxPeTol === 72 && <p>{t('import.px.illustrator')}</p>}
        </div>
      )}
      <ListaAvertismente a={ok.avertismente} format={ok.format} />
    </>
  );
  const motivul = ok && motiv && <p role="status" className="avertisment" data-testid="import-motiv">{t(motiv)}</p>;
  // Imaginea pe foaie (ADR 0272), în piciorul ferestrei: sfatul stă pe bifă și pe „Doar imaginea”, ca titlu.
  const peFoaie = pe && (
    <div className="imagine-foaie" data-imagine-foaie="">
      {ok && (
        <label title={t('import.imagine-foaie.sfat')}>
          <input type="checkbox" data-camp="pastreaza-imaginea" checked={pe.pastreaza} disabled={pe.lucru}
            onChange={(e) => { pe.onPastreaza(e.target.checked); }} />
          {t('import.imagine-foaie.pastreaza')}
        </label>
      )}
      {pe.lucru && <p role="status" data-testid="import-imagine-lucru">{t('import.imagine-foaie.lucru')}</p>}
      {pe.motiv && <p role="alert" className="avertisment" data-testid="import-imagine-motiv">{t(pe.motiv)}</p>}
    </div>
  );
  const butoane = (
    <div className="butoane">
      {ok && (
        <button type="button" disabled={motiv !== null || seRecitesc || pe?.lucru === true} title={motiv ? t(motiv) : undefined} data-buton="importa"
          onClick={(e) => { if (e.detail <= 1) onImporta(); }}>
          {t('import.importa')}
        </button>
      )}
      {/* „Doar imaginea” (ADR 0272): fără vectori; și după un refuz al trasării (o poză cu prea multe contururi). */}
      {pe && (
        <button type="button" data-buton="doar-imaginea" data-imagine-foaie="" disabled={seRecitesc || pe.lucru} title={t('import.imagine-foaie.sfat')}
          onClick={(e) => { if (e.detail <= 1) pe.onDoarImaginea(); }}>
          {t('import.imagine-foaie.doar')}
        </button>
      )}
      {/* Un DXF cu fețe 3D (felia 20.1↑i-3): citit ca model 3D, nu ca vectori. */}
      {onModel3d && stare !== 'citire' && stare.format === 'dxf' && ((stare.avertismente as AvertismenteDxf | undefined)?.['sarit-3d'] ?? 0) > 0 && (
        <button type="button" data-buton="model3d" onClick={(e) => { if (e.detail <= 1) onModel3d(); }}>{t('import.dxf.model3d')}</button>
      )}
      {stare !== 'citire' && !stare.ok && stare.cod === 'neincarcat' && (
        <button type="button" onClick={() => { window.location.reload(); }}>{t('eroare.reincarca')}</button>
      )}
      {/* Al doilea clic al unui dublu-clic cade pe butonul fișierului următor, în același loc: se ignoră (recenzia A). */}
      {coada && onSari && <button type="button" data-buton="sari" onClick={(e) => { if (e.detail <= 1) onSari(); }}>{t('import.sari')}</button>}
      <button type="button" data-buton="renunta" onClick={onInchide}>{t(coada ? 'import.renunta-toate' : 'import.renunta')}</button>
    </div>
  );
  return (
    <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="import-titlu">
      <div className={imagine ? 'dialog-cutie dialog-trasare' : 'dialog-cutie'} ref={cutie} tabIndex={-1}>
        <h2 id="import-titlu">
          {t('import.titlu', { nume })}
          {coada && <span data-testid="import-coada">{' '}{t('import.coada', { k: coada.k, n: coada.n })}</span>}
        </h2>
        {de !== undefined && <p className="mic" data-testid="import-de">{t('import.propus-de', { nume: de })}</p>}
        {stare === 'citire' && !imagine && <p role="status">{t('import.citeste')}</p>}
        {/* Un panou pentru fiecare fișier al cozii: ciorna câmpurilor (lățimea scrisă la imaginea dinainte) și mărirea nu trec
            la imaginea următoare. */}
        {imagine ? (
          <PanouTrasare key={`${coada?.k ?? 1}:${nume}`} alegeri={trasare.alegeri} onSchimba={trasare.onSchimba} octeti={trasare.octeti} stare={stare}
            seRecitesc={seRecitesc} {...(trasare.freza === undefined ? {} : { freza: trasare.freza })} dinFoaie={dinFoaie}
            sus={<>
              {rezultatImagine && <AlegereRezultat ales={rezultatImagine.ales} onAlege={rezultatImagine.onAlege} />}
              {dinFoaie && <p className="mic" data-testid="import-din-foaie">{t('import.trasare.din-foaie')}</p>}{alegerePagina}{ofertaPdf}
            </>}
            alerte={<>{refuz}{motivul}</>} detalii={info} actiuni={<>{peFoaie}{butoane}</>} />
        ) : (
          <>
            {alegerePagina}
            {ofertaPdf}
            {refuz}
            {info}
            {motivul}
            {butoane}
          </>
        )}
      </div>
    </div>
  );
}
