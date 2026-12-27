/**
 * Valorile pe hârtie ale unei incrustații în V (ADR 0170, „Ce am aflat”), fără CAM: le arată panoul de proprietăți și le
 * folosește dopul (`cam/incrustatie.ts`), dintr-un singur loc. Cu t = tan(θ/2), D adâncimea locașului, g jocul pentru clei și
 * H spațiul pentru fierăstrău: dopul pornește la S = D − g și se sapă până la S + H; întors, intră S în locaș, cu pereții
 * lipiți pe S·t de la contur (pe orizontală), g sub el și H între plăci; semifabricatul lui are cel puțin S + H + 1 mm.
 */
import type { BandaDop, Document, Operatie, Scula, Urechi } from './document.ts';

/** Cât lasă grosimea cea mai mică a semifabricatului sub fața coborâtă (mm): dopul nu se taie prin placă. */
export const SUB_FATA_DOPULUI = 1;

export type ValoriIncrustatie = {
  /** Adâncimea de start a dopului și cât intră el în locaș: S = D − g. */
  readonly S: number;
  /** Spațiul pentru fierăstrău, între plăci. */
  readonly H: number;
  /** tan(θ/2). */
  readonly t: number;
  /** Fața coborâtă a dopului: S + H. */
  readonly fata: number;
  /** Banda pe care pereții dopului ating locașul, de la contur, pe orizontală: S·t. */
  readonly contact: number;
  /** Grosimea cea mai mică a semifabricatului dopului: S + H + `SUB_FATA_DOPULUI`. */
  readonly grosimeMinima: number;
  /**
   * Fundul doar cu freza V (ADR 0173, fără freză dreaptă): creasta cel mult g/2 în locaș (sub dop rămân cel puțin g/2) și H/2
   * pe fața coborâtă a dopului sau pe fundul benzii (între plăci, cel puțin H/2); inelele, la 2·creasta·t unul de altul.
   */
  readonly creastaLocas: number; readonly creastaDop: number;
};

/** Valorile pe hârtie ale incrustației operației, sau null fără incrustație ori fără freză în V. */
export function valoriIncrustatie(op: Pick<Operatie, 'adancime' | 'scula' | 'incrustatie'>): ValoriIncrustatie | null {
  const i = op.incrustatie, f = op.scula.forma;
  if (i?.fel !== 'v' || f?.tip !== 'v') return null;
  const S = op.adancime - i.joc, H = i.fierastrau, t = Math.tan((f.unghi * Math.PI) / 360);
  return { S, H, t, fata: S + H, contact: S * t, grosimeMinima: S + H + SUB_FATA_DOPULUI, creastaLocas: i.joc / 2, creastaDop: H / 2 };
}

/** Rezerva benzii (ADR 0172, c): cât stă tăietura decupării de peretele dopului și de marginea fundului plat (mm). */
export const REZERVA_BANDA = 0.5;
/**
 * Punțile dopului decupat cu pereți drepți fără `punti` în incrustație (ADR 0171, ADR 0174): câte pe buclă, lățimea lemnului
 * rămas și grosimea lui (de la fața de jos), mm; și implicitele ferestrei. Pe traseul frezei, palierul punții e lățimea plus
 * diametrul frezei (ADR 0031: coloana punții e palierul minus diametrul), deci lucrarea nu le refuză ca mai scurte decât freza.
 */
export const PUNTI_DOP_DREPT: Urechi = { numar: 4, latime: 4, grosime: 1 };
/** Punțile implicite ale decupării (ADR 0172, răspunsul 5): ca la dopul decupat cu pereți drepți. */
export const PUNTI_BANDA: Urechi = PUNTI_DOP_DREPT;

/**
 * Cât e mai lată decât freza cea mai lată fâșia dintre dop și marginea regiunii (mm): freza trece pe toată fața (`dopDrept.ts`,
 * `TRECERE`). La dopul decupat în trepte, buzunarul din jurul tijei trece de flanșă cu prima freză plus atât.
 */
export const TRECERE_DOP = 0.5;
/**
 * Marginea cea mai mică a dopului decupat cu pereți drepți (ADR 0171 §3, ADR 0175 §3; felia 28.9↑g-3), ca lucrarea
 * (`dopDrept.ts`): simplu, cât cea mai mică freză a dopului (altfel șanțul decupării iese din placă); în trepte, cât prima freză
 * plus `TRECERE_DOP` (buzunarul din jurul tijei ocolește tija până acolo). `diametre`: frezele dopului, prima întâi.
 */
export function margineMinimaDopDecupat(diametre: readonly number[], inTrepte: boolean): number {
  return inTrepte ? (diametre[0] ?? 0) + TRECERE_DOP : Math.min(...diametre);
}
/** Marginea e prea mică pentru frezele dopului decupat (cu aceeași comparație ca lucrarea: în trepte, cu 1e-9 îngăduință). */
export function margineDopPreaMica(margine: number, diametre: readonly number[], inTrepte: boolean): boolean {
  const minim = margineMinimaDopDecupat(diametre, inTrepte);
  return inTrepte ? margine < minim - 1e-9 : margine < minim;
}

/**
 * Lățimea cea mai mică a benzii (ADR 0172, răspunsul 1): pereții (H·t de fiecare parte), fundul plat cu freza lui și tăietura
 * decupării cu a ei, cu rezerva c pe fiecare parte: 2·H·t + max(Ø fundului plat, Ø decupării) + 2c. Fără freză dreaptă
 * (ADR 0173), Ø fundului plat e 0: fundul îl fac inelele frezei V.
 */
export const latimeMinimaBanda = (H: number, t: number, fund: number, decupare: number): number => 2 * H * t + Math.max(fund, decupare) + 2 * REZERVA_BANDA;

/** O valoare cea mai mică, arătată omului: rotunjită în sus la 0,001 mm, ca numărul arătat, scris înapoi, să fie primit. */
export const susLaMicron = (x: number): number => Math.ceil(x * 1000 - 1e-6) / 1000;

/** Banda implicită (ADR 0172): decuparea pusă, placa S + H + 1, punțile 4 × 4 × 1 mm, freza fundului plat, lățimea calculată. */
export const bandaImplicita = (S: number, H: number): BandaDop => ({ decupare: true, grosimePlaca: S + H + SUB_FATA_DOPULUI, punti: { ...PUNTI_BANDA } });

export type ValoriBanda = {
  /** Lățimea cea mai mică și cea folosită (a documentului sau, fără ea, cea mai mică), de la desen. */
  readonly minima: number; readonly latime: number;
  /** Cât stă tăietura decupării de desen: e = H·t + c (piesa păstrată ajunge până la e, cel mult e + Ø/2 în unghiuri). */
  readonly e: number;
  /** Marginea semifabricatului pe fiecare parte a cutiei desenului: banda, șanțul de la față (S·t) și marginea. */
  readonly margine: number;
  readonly decupare: boolean;
  /** Grosimea plăcii (exactă, cu decuparea) și cea mai mică cu decuparea: S + H + grosimea punților. */
  readonly placa: number; readonly placaMinima: number;
  /**
   * Freza decupării: a benzii sau a fundului plat; null fără amândouă (fundul doar cu freza V, ADR 0173), când decuparea
   * cere „Altă freză pentru decupare”.
   */
  readonly freza: Scula | null;
  readonly punti: Urechi;
};

/**
 * Valorile pe hârtie ale benzii din jurul dopului în V (ADR 0172), sau null: doar cu `jurDop: 'banda'` și freza în V. Fără
 * câmpul `banda` (un document de dinainte de v22), banda implicită. Fără freză dreaptă (ADR 0173), fundul benzii îl fac
 * inelele frezei V, deci lățimea cea mai mică n-are freza fundului plat. Singurul loc al lor: panoul le arată, fereastra
 * exportului le pune ca implicite, iar dopul (`cam/incrustatie.ts`) se taie cu ele.
 */
export function valoriBanda(op: Pick<Operatie, 'adancime' | 'scula' | 'incrustatie' | 'fundPlat'>): ValoriBanda | null {
  const v = valoriIncrustatie(op), i = op.incrustatie, fp = op.fundPlat;
  if (!v || i?.fel !== 'v' || i.jurDop !== 'banda') return null;
  const b = i.banda ?? bandaImplicita(v.S, v.H);
  const freza = b.freza ?? fp?.scula ?? null;
  // Freza decupării lărgește banda doar cu decuparea (fără ea, nu taie nimic); fundul doar cu V n-are freză de fund.
  const fund = fp?.scula.diametru ?? 0;
  const minima = latimeMinimaBanda(v.H, v.t, fund, b.decupare ? (freza?.diametru ?? 0) : fund);
  const latime = b.latime ?? minima;
  return {
    minima, latime, e: v.H * v.t + REZERVA_BANDA, margine: latime + v.contact + i.margine, decupare: b.decupare,
    placa: b.grosimePlaca, placaMinima: v.fata + b.punti.grosime, freza, punti: b.punti,
  };
}

/** Valorile pe hârtie ale unei incrustații cu pereți drepți (ADR 0171): razele colțurilor, jocul, înălțimea dopului. */
export type ValoriIncrustatieDreapta = {
  /** Raza celei mai mici freze a locașului (vârfurile lui) și a dopului. */
  readonly rLocas: number; readonly rDop: number;
  /** Raza cu care se închide desenul (unghiurile locașului): max(0, rDop − c). */
  readonly rho: number;
  /** Colțurile dopului: vârfurile max(0, rLocas − c), unghiurile rho + c. */
  readonly varfDop: number; readonly unghiDop: number;
  readonly c: number;
  /**
   * Înălțimea dopului: D + H pe fund sau decupat, D − g pe față (la gaură, D e grosimea foii și pe față rămâne D); în trepte,
   * tija plus flanșa.
   */
  readonly inaltime: number;
  /** Grosimea semifabricatului dopului: cea mai mică la cel ridicat (h + 1), cea exactă la cel decupat (h). */
  readonly grosime: number;
  /** Treapta (ADR 0175 §3), sau null fără ea. */
  readonly treapta: ValoriTreapta | null;
};

/**
 * Treapta incrustației cu pereți drepți, pe hârtie (ADR 0175, precizarea din 17.11): umărul la d de la față, lat de s, încotro;
 * dopul în trepte, după sprijin: pe umăr, tija D − d − g și flanșa d + H; pe fund, tija D − d + g și flanșa d − g + H; la gaură
 * (pe umăr, tija la nivel cu fața de jos), tija T − d și flanșa d + H.
 */
export type ValoriTreapta = {
  readonly d: number; readonly s: number; readonly spre: 'interior' | 'exterior';
  readonly tija: number; readonly flansa: number;
};

/** Gaura (ADR 0175 §1): locașul cu pereți drepți trece prin foaie (adâncimea lui e a foii, nu a operației). */
export const esteGaura = (op: Pick<Operatie, 'incrustatie'>): boolean => op.incrustatie?.fel === 'drept' && op.incrustatie.locas === 'gaura';

/**
 * Documentul pe care îl taie lucrarea (ADR 0175 §1): fiecare gaură cu adâncimea = grosimea foii (prima) plus supracursa;
 * restul, neschimbat (același obiect, fără nicio gaură).
 */
export function cuGauriPrinFoaie(doc: Document, supracursa = 0): Document {
  const foaie = doc.foi[0];
  if (!foaie || !doc.piese.some((p) => p.operatii.some(esteGaura))) return doc;
  const adancime = foaie.stoc.grosime + supracursa;
  return { ...doc, piese: doc.piese.map((p) => ({ ...p, operatii: p.operatii.map((o) => (esteGaura(o) ? { ...o, adancime } : o)) })) };
}

/**
 * Valorile pe hârtie ale incrustației cu pereți drepți a operației, sau null: singurul loc al razelor (panoul le arată, iar
 * lucrarea închide și deschide desenul cu ele, `cam/incrustatieDreapta.ts`). La gaură (ADR 0175), adâncimea e `grosimeFoaie`
 * (fără ea, a operației), iar dopul ridicat pe față e înalt cât ea (n-are fund sub el, deci nici joc). Cu treaptă, și tija și
 * flanșa dopului (`ValoriTreapta`), iar înălțimea lui e suma lor.
 */
export function valoriIncrustatieDreapta(op: Pick<Operatie, 'adancime' | 'scula' | 'incrustatie' | 'rest'>, grosimeFoaie?: number): ValoriIncrustatieDreapta | null {
  const i = op.incrustatie;
  if (i?.fel !== 'drept') return null;
  const raza = (d: readonly { readonly scula: { readonly diametru: number } }[]): number => Math.min(...d.map((f) => f.scula.diametru / 2));
  const locas = [{ scula: op.scula }, ...(op.rest ?? [])];
  const rLocas = raza(locas), rDop = i.frezeDop && i.frezeDop.length > 0 ? raza(i.frezeDop) : rLocas;
  const c = i.jocLateral, rho = Math.max(0, rDop - c);
  const gaura = esteGaura(op), D = gaura && grosimeFoaie !== undefined ? grosimeFoaie : op.adancime;
  let treapta: ValoriTreapta | null = null;
  let inaltime: number;
  if (i.treapta) {
    const d = i.treapta.adancime, g = i.joc, H = i.fierastrau;
    const [tija, flansa] = gaura ? [D - d, d + H] : i.sprijin === 'fund' ? [D - d + g, d - g + H] : [D - d - g, d + H];
    treapta = { d, s: i.treapta.latime, spre: i.treapta.spre ?? 'interior', tija, flansa };
    inaltime = tija + flansa;
  } else {
    inaltime = i.dop === 'ridicat' && i.sprijin === 'fata' ? D - (gaura ? 0 : i.joc) : D + i.fierastrau;
  }
  return {
    rLocas, rDop, rho, varfDop: Math.max(0, rLocas - c), unghiDop: rho + c, c, inaltime,
    grosime: i.dop === 'decupat' ? inaltime : inaltime + SUB_FATA_DOPULUI, treapta,
  };
}
