/**
 * Calculul workerului reliefului (ADR 0310 §3, felia 18.1↑a): imaginea → relief (decodarea în browser, fără conversie de
 * culoare; grila, dalele cuantizate, harta) și desenul unui relief din dalele lui (compusul straturilor vizibile, redus și
 * umbrit). Fără stare între cereri (ADR 0015): primește octeții dalelor și întoarce octeți; ce se arată e citit din dalele
 * cuantizate, deci e exact ce se salvează și ce se taie (§2).
 */
import { aplicaFelie, type FereastraFelie } from '../model/fereastraFelie.ts';
import { compune, type Mod } from '../relief/compunere.ts';
import { adancimePng, citestePng, OCTETI_DESFACUTI_MAXIMI, scriePngGri16 } from '../relief/png16.ts';
import { asezaPeGrila } from '../relief/asezare.ts';
import { CELULA_MAXIMA, CELULA_MINIMA, LATURA_MAXIMA, LATURA_MM_MAXIMA, motivGrila, type Grila } from '../relief/grila.ts';
import { dalaDinOcteti, type Dala } from '../relief/dala.ts';
import { dale as numarDale, LATURA_DALA } from '../relief/grila.ts';
import { hartaDinText, type Harta } from '../relief/harta.ts';
import { gri, netezeste, reliefDinGri, type OptiuniImagine, type Sursa } from '../relief/imagine.ts';
import { imagineLumina, litofanieDinGri, luminaDinGrosimi } from '../relief/litofanie.ts';
import { decodeazaTiffRanduri, indexOrientat, marimeTiff } from '../trasare/tiff.ts';
import { conturRelief, type CerereContur, type ConturGrila } from './conturRelief.ts';
import { dzRelief, valoriDinSimulare, type MatriceRelief, type SimulareGrila } from '../relief/dinSimulare.ts';
import { mascaForma, stratDinForma, type ConturForma, type ParametriForma } from '../relief/forme.ts';
import { zeroPeStrat, type FelZero, type UndeZero } from '../relief/zero.ts';
import { stratDinVectori, type Vectori } from '../relief/vectori.ts';
import { motivOperatie, motivOperatieValori, operatiePeStrat, type OperatieStrat } from '../relief/operatii.ts';
import { mascaContururi, mascaEstompare, motivEstompare, type Estompare, type MatriceFoaie } from '../relief/estompare.ts';
import { aplicaImbinare, motivImbinare, type Imbinare } from '../relief/imbinari.ts';
import { compusDala, dalaModel, FACTORI_MODEL, maximPeDala, type DalaModel, type TampoaneModel } from '../relief/model.ts';
import { daleDinHarta, grilaDinDale, stratDinGrila } from '../relief/strat.ts';
import { factorReducere, intervalZ, reduce, umbreste, type Umbrit } from '../relief/umbrire.ts';
import { hartaInaltimi, hartaPante, numereAnaliza, pragBun, type NumereAnaliza } from '../relief/analiza.ts';
import { masuraRelief, masuraReliefFelie, type MasuraRelief } from '../relief/masura.ts';
import { plasaRelief } from '../relief/plasa.ts';
import { aplicaTusa, citireDale, hartaDupaTusa, hartaGoala, motivTusa, type TusaDate } from '../relief/sculptura.ts';
import { obj, stl } from '../relief/fisierPlasa.ts';

export type { Umbrit } from '../relief/umbrire.ts';
export type { OptiuniImagine } from '../relief/imagine.ts';
export type { DalaModel } from '../relief/model.ts';
export type { ConturForma, ParametriForma, Profil } from '../relief/forme.ts';
export type { FelZero, UndeZero } from '../relief/zero.ts';
export type { OperatieStrat } from '../relief/operatii.ts';
export type { CodVectori, Vectori } from '../relief/vectori.ts';
export type { Imbinare } from '../relief/imbinari.ts';

/** Pixelii unei imagini, rând cu rând de sus în jos, RGBA (testele și imaginile deja decodate). */
export type PixeliRelief = {
  readonly latime: number; readonly inaltime: number;
  /** RGBA, de la 0 la 255; cu zecimale la un PNG pe 16 biți (ADR 0322), citit de cititorul propriu. */
  readonly rgba: Uint8ClampedArray<ArrayBuffer> | Uint8Array<ArrayBuffer> | Float64Array;
  /** Un PNG pe 16 biți (ADR 0322): adâncimea și, dacă l-a scris aplicația, Z-ul și celula lui. */
  readonly fisier?: FisierRelief;
};

/** Ce spune fișierul despre relief (ADR 0322): adâncimea și, de la aplicație, Z-ul (mm) și celula. */
export type FisierRelief = { readonly adancime: 16; readonly zMin?: number; readonly zMax?: number; readonly celula?: number };

/** Un strat de desenat: modul, vizibilitatea, textul hărții și octeții dalelor ei (după amprentă). */
export type StratDeDesenat = {
  readonly mod: Mod; readonly vizibil: boolean; readonly harta: string;
  readonly octeti: Readonly<Record<string, Uint8Array<ArrayBuffer>>>;
};

export type CerereRelief =
  | {
    readonly tip: 'din-imagine';
    /** Fișierul (decodat aici, de browser) sau pixelii gata decodați. */
    readonly imagine: Blob | PixeliRelief;
    readonly optiuni: OptiuniImagine;
    /**
     * Scara (o celulă = un pixel, ADR 0310 §5): lățimea reliefului pe foaie, în mm (celula = lățimea / pixelii pe
     * orizontală), sau pixelii pe țol (celula = 25,4 / dpi), cât lățimea nu e scrisă.
     */
    readonly scara: { readonly latimeMm: number } | { readonly dpi: number };
    /**
     * Stratul nou pe un relief ales (ADR 0320, felia 18.1↑j): grila lui. Imaginea, la scara ei (un pixel = lățimea / pixelii,
     * ori 25,4 / dpi), se așază centrat pe ea (`asezaPeGrila`): golul în afara imaginii, ce iese din relief tăiat. Lipsă: un
     * relief nou, cu o celulă pe pixel.
     */
    readonly pe?: Grila;
    /**
     * Litofania (ADR 0321, felia 18.1↑f): în locul înălțimilor, grosimile rămase (t_min … t_max, mm; lumina liniară), cu rama
     * (mm, rotunjită la celule) și fața tăiată; previzualizarea arată lumina din spate. Nu se combină cu `pe`.
     */
    readonly litofanie?: { readonly tmin: number; readonly tmax: number; readonly ramaMm: number; readonly spate: boolean };
    /**
     * Z-ul din fișier (ADR 0322 §2): la un PNG pe 16 biți scris de aplicație, Z = z_min + g · (z_max − z_min) și celula din
     * fișier (scara, înălțimea, baza și netezirea ferestrei nu contează); fără Z în fișier, ca o imagine oarecare.
     */
    readonly zDinFisier?: boolean;
  }
  | {
    /**
     * Simularea salvată ca strat (ADR 0322 §5.4, felia 18.1↑g-3): suprafața tăiată din `simulare`, citită pe centrele celulelor
     * reliefului (prin `matrice`, pe foaie) și dusă în Z-ul lui (dz ca la lucrare: −planZero, ori −vârful compusului
     * straturilor vizibile). Răspunsul e al unui strat nou (`din-imagine`), ca relieful dintr-o imagine.
     */
    readonly tip: 'din-simulare';
    readonly nx: number; readonly ny: number; readonly celula: number;
    readonly matrice: MatriceRelief; readonly planZero?: number;
    readonly straturi: readonly StratDeDesenat[];
    readonly simulare: SimulareGrila;
  }
  | {
    /**
     * Stratul din câmpul unui model 3D („Fă relief din model”, ADR 0350 §1, felia 20.1↑k): valorile, pe grila câmpului (celula
     * modelului, nescalată); o celulă fără rețea (NaN) e goală, deci planul zero. Răspunsul e al unui strat nou (`din-imagine`).
     */
    readonly tip: 'din-grila';
    readonly nx: number; readonly ny: number; readonly celula: number; readonly valori: Float32Array<ArrayBuffer>;
  }
  | {
    /**
     * Stratul din formă (ADR 0325 §1, felia 19.1↑b): în regiunea contururilor închise (par-impar), înălțimea profilului după
     * distanța exactă la contur; în afara ei, gol. Contururile sunt deja în sistemul grilei, la scara foii (`contururiPeGrila`):
     * grila lor are celula `celulaFoaie` (celula × scara matricei), deci distanța e cea de pe foaie. Răspunsul e al unui strat
     * nou (`din-imagine`), pe grila reliefului (`celula`).
     */
    readonly tip: 'din-forma';
    readonly nx: number; readonly ny: number; readonly celula: number; readonly celulaFoaie: number;
    readonly contururi: readonly ConturForma[];
    readonly parametri: ParametriForma;
    /**
     * Relieful din text (ADR 0325 §3, 4a): raza rotunjitului e jumătate din grosimea cea mai mare a regiunii (D); răspunsul
     * o spune (`raza`), ca rețeta s-o țină ca număr.
     */
    readonly razaDinGrosime?: boolean;
  }
  | {
    /**
     * Relieful din vectori (ADR 0380, felia 21.E↑): extrudarea, Spin, Turn sau două șine, din vectorii de pe foaie (coordonatele lumii),
     * duși în grilă prin `spreGrila` (G = s · M⁻¹), deci distanțele sunt cele de pe foaie, pe grila cu celula `celulaFoaie`.
     * Răspunsul e al unui strat nou (`din-imagine`); un profil care nu e grafic sau vectorii în afara reliefului, refuzul `forma`,
     * cu detaliul codul nucleului (`CodVectori`).
     */
    readonly tip: 'din-vectori';
    readonly nx: number; readonly ny: number; readonly celula: number; readonly celulaFoaie: number;
    readonly spreGrila: { readonly a: number; readonly b: number; readonly c: number; readonly d: number; readonly e: number; readonly f: number };
    readonly vectori: Vectori;
  }
  | {
    /**
     * Zero și Zero Rest (ADR 0325 §2, felia 19.1↑d): stratul dat, cu celulele din regiunea contururilor (sau din afara ei) goale
     * ori 0. Contururile, ca la `din-forma`, sunt în grila reliefului la scara foii (`celulaFoaie`). Răspunsul e stratul nou.
     */
    readonly tip: 'zero';
    readonly nx: number; readonly ny: number; readonly celula: number; readonly celulaFoaie: number;
    readonly contururi: readonly ConturForma[];
    readonly strat: StratDeDesenat;
    readonly unde: UndeZero; readonly fel: FelZero;
  }
  | {
    /**
     * O operație simplă pe stratul dat (ADR 0325 §4, felia 19.1↑f): scalarea, negativul, limita sau planul înclinat (cu
     * coeficienții deja în grila reliefului, `planPeGrila`). Golul rămâne gol; răspunsul e stratul nou.
     */
    readonly tip: 'operatie';
    readonly nx: number; readonly ny: number; readonly celula: number;
    readonly strat: StratDeDesenat;
    readonly operatie: OperatieStrat;
  }
  | {
    /**
     * O tușă a pensulei de sculptură (ADR 0381 §5, felia 22.A↑a): pe stratul dat (harta lui și octeții doar ai dalelor pe care
     * tușa le citește; null: un strat nou, gol), cu straturile vizibile de sub el (ștergerea spre dedesubt pe un mod care nu
     * adună). Răspunsul e `strat`: harta nouă și octeții doar ai dalelor schimbate.
     */
    readonly tip: 'sculptura';
    readonly nx: number; readonly ny: number; readonly celula: number;
    readonly strat: StratDeDesenat | null;
    readonly straturi: readonly StratDeDesenat[];
    readonly tusa: TusaDate;
  }
  | {
    /**
     * Estomparea liniară sau radială (ADR 0325 §5, felia 19.1↑h-2): masca pe grila reliefului, cu reperele pe foaie și matricea
     * reliefului (din grilă pe foaie); răspunsul e stratul-mască, cu valori în [0, 1] pe toată grila.
     */
    readonly tip: 'estompare';
    readonly nx: number; readonly ny: number; readonly celula: number;
    readonly matrice: MatriceFoaie;
    readonly estompare: Estompare;
  }
  | {
    /**
     * O îmbinare pe stratul dat (ADR 0382): oglindirea, decuparea, îmbinarea spre contur, trecerea, anvelopa, relieful pe
     * vector; contururile, în grila reliefului la scara foii (`celulaFoaie`), ca la stratul din formă. Răspunsul e stratul nou.
     */
    readonly tip: 'imbinare';
    readonly nx: number; readonly ny: number; readonly celula: number; readonly celulaFoaie: number;
    readonly strat: StratDeDesenat;
    /** Trecerea (ADR 0382 §4): al doilea strat, B. */
    readonly cu?: StratDeDesenat;
    readonly imbinare: Imbinare;
  }
  | {
    /** Estomparea între două contururi (felia 19.1↑h-2), duse în grila reliefului ca la stratul din formă (`celulaFoaie`). */
    readonly tip: 'estompare-contururi';
    readonly nx: number; readonly ny: number; readonly celula: number; readonly celulaFoaie: number;
    readonly contururi1: readonly ConturForma[]; readonly contururi2: readonly ConturForma[];
    readonly intoarce: boolean;
  }
  | {
    /** Relieful ca imagine pe 16 biți (ADR 0322 §1): compusul straturilor vizibile, scris ca PNG gri pe 16 biți. */
    readonly tip: 'spre-png';
    readonly nx: number; readonly ny: number; readonly celula: number;
    readonly straturi: readonly StratDeDesenat[];
  }
  | {
    /**
     * Relieful ca plasă STL sau OBJ (ADR 0296, felia 24.1↑a): compusul straturilor vizibile, simplificat în toleranță (mm),
     * închis cu o bază de grosimea `baza` (mm) sub cel mai jos punct, ori doar suprafața (`baza` null). `celula` e cea de pe foaie
     * (cu scara piesei); felia nu se aplică.
     */
    readonly tip: 'spre-plasa';
    readonly nx: number; readonly ny: number; readonly celula: number;
    readonly straturi: readonly StratDeDesenat[];
    readonly fisier: 'stl' | 'obj'; readonly toleranta: number; readonly baza: number | null;
    /** Numele reliefului, în comentariul OBJ-ului. */
    readonly nume?: string;
  }
  | {
    readonly tip: 'desen';
    readonly nx: number; readonly ny: number; readonly celula: number;
    readonly straturi: readonly StratDeDesenat[];
    /** Ce se desenează în locul umbririi (ADR 0325 §6, felia 19.1↑i): harta înălțimilor sau a pantelor; lipsă, umbrirea. */
    readonly harta?: HartaDesen;
    /** Felia reliefului (ADR 0394 §4, felia 21.C↑c-3): desenul și Z-ul, pe fereastra ei z′; lipsă, compusul întreg. */
    readonly felie?: FereastraFelie;
  }
  | {
    /** Numerele analizei (ADR 0325 §6, felia 19.1↑i): pe compusul întreg, cu pragul pantei (grade) sau fără. */
    readonly tip: 'analiza';
    readonly nx: number; readonly ny: number; readonly celula: number;
    readonly straturi: readonly StratDeDesenat[];
    readonly prag: number | null;
    /** Felia reliefului (felia 21.C↑c-3): numerele, pe fereastra ei z′. */
    readonly felie?: FereastraFelie;
  }
  | {
    /**
     * Suprafața, volumul și lemnul scos (ADR 0325 §7, felia 19.1↑j): ale compusului (pe celulele acoperite de un strat vizibil)
     * și ale fiecărui strat vizibil, singur (golul lui la planul zero). Fața plăcii la vârf, ori la `planZero` (mm deasupra
     * planului zero, ca la finisare și degroșare, ADR 0310 §6).
     */
    readonly tip: 'masura';
    readonly nx: number; readonly ny: number; readonly celula: number;
    readonly straturi: readonly StratDeDesenat[];
    readonly planZero?: number;
    /** Felia reliefului (felia 21.C↑c-5): măsura ferestrei ei z′ (`masuraReliefFelie`), pe urma ei. */
    readonly felie?: FereastraFelie;
  }
  | {
    /**
     * Modelul pentru vederea 3D (ADR 0310 §7, felia 18.1↑b): dalele cu indicii dați (din hartă), compuse și reduse cu `k`
     * (din `FACTORI_MODEL`); straturile aduc octeții doar ai dalelor cerute.
     */
    readonly tip: 'model';
    readonly nx: number; readonly ny: number; readonly k: number;
    readonly straturi: readonly StratDeDesenat[];
    readonly dale: readonly number[];
    /** Felia reliefului (felia 21.C↑c-3): fiecare dală, pe fereastra ei z′. */
    readonly felie?: FereastraFelie;
  }
  | {
    /**
     * Conturul vectorial al compusului (ADR 0328, felia 19.1↑m-1): pe un interval de înălțime sau din baghetă, în mm, în
     * sistemul grilei (`conturRelief`).
     */
    readonly tip: 'contur';
    readonly nx: number; readonly ny: number; readonly celula: number;
    readonly straturi: readonly StratDeDesenat[];
    readonly cerere: CerereContur;
  }
  | {
    /**
     * Grila de lucru a „prea îngustului” pe un relief (ADR 0393 §6, felia 21.B↑d): compusul straturilor vizibile, dală cu dală,
     * redus cu maximul fiecărui bloc q × q (q întreg, ≥ 1); exact `reduceMaxim` pe compusul întreg.
     */
    readonly tip: 'maxim';
    readonly nx: number; readonly ny: number; readonly q: number;
    readonly straturi: readonly StratDeDesenat[];
  };

/** Harta desenată în locul umbririi: înălțimile, sau pantele cu pragul lor (grade, strict între 0 și 90) ori fără. */
export type HartaDesen = { readonly fel: 'inaltimi' } | { readonly fel: 'pante'; readonly prag: number | null };

/** De ce nu se face relieful: imaginea nu se decodează, are prea mulți pixeli, celula iese din margini, totul e transparent. */
export type CodRefuzRelief = 'imagine-citire' | 'tiff' | 'tiff-stricat' | 'prea-mare' | 'png-canale' | 'png-blocuri' | 'png-intretesut' | 'fisier-mare' | 'celula' | 'gol' | 'dale-lipsa' | 'harta' | 'grosimi' | 'forma' | 'operatie'
  /** Sculptura (ADR 0381): `detaliu` e motivul pensulei sau al tușei. */
  | 'sculptura'
  /** Conturul (ADR 0328): `detaliu` e codul lui (`interval`, `toleranta`, `punct`, `gol`, `prea-multe`). */
  | 'contur'
  /** Plasa (ADR 0296): `detaliu` e codul ei (`mica`, `toleranta`, `baza`) sau `prea-mare:N` (N triunghiuri, peste plafon). */
  | 'plasa';

export type RefuzRelief = { readonly ok: false; readonly cod: CodRefuzRelief; readonly detaliu?: string };

/** Relieful din imagine: grila, celula, stratul (harta, amprenta, octeții dalelor cu coduri), Z-ul și desenul lui. */
export type ReliefDinImagine = {
  readonly ok: true; readonly tip: 'din-imagine';
  readonly nx: number; readonly ny: number; readonly celula: number;
  readonly harta: string; readonly amprenta: string;
  readonly octeti: Readonly<Record<string, Uint8Array<ArrayBuffer>>>;
  readonly z: { readonly min: number; readonly max: number } | null;
  readonly umbrit: Umbrit;
  /** Un PNG pe 16 biți (ADR 0322): ce spune fișierul, ca fereastra să ofere Z-ul din el. */
  readonly fisier?: FisierRelief;
  /** Stratul din formă cu raza din grosime (ADR 0325 §3): raza rotunjitului folosită, D. */
  readonly raza?: number;
};

/** Desenul unui relief: Z-ul compusului și imaginea umbrită (redusă cu `k`). */
export type DesenRelief = {
  readonly ok: true; readonly tip: 'desen';
  readonly z: { readonly min: number; readonly max: number } | null;
  readonly umbrit: Umbrit; readonly k: number;
};

/** Numerele analizei unui relief (ADR 0325 §6). */
export type AnalizaRelief = { readonly ok: true; readonly tip: 'analiza'; readonly numere: NumereAnaliza };

/** Măsura unui relief (ADR 0325 §7): a compusului și a fiecărui strat vizibil, în ordinea lor. */
export type MasuraReliefRaspuns = {
  readonly ok: true; readonly tip: 'masura'; readonly relief: MasuraRelief; readonly straturi: readonly MasuraRelief[];
};

/** Modelul unui relief: dalele cerute, compuse și reduse cu `k`, fiecare cu Z-ul ei. */
export type ModelRelief = { readonly ok: true; readonly tip: 'model'; readonly k: number; readonly dale: readonly DalaModel[] };

/** Relieful ca PNG pe 16 biți (ADR 0322). */
export type PngRelief = { readonly ok: true; readonly tip: 'png'; readonly octeti: Uint8Array<ArrayBuffer> };
/** Plasa scrisă (ADR 0296): fișierul în bucăți (STL: una) și numărul triunghiurilor. */
export type PlasaReliefRaspuns = { readonly ok: true; readonly tip: 'plasa'; readonly parti: ReadonlyArray<Uint8Array<ArrayBuffer>>; readonly triunghiuri: number };

/** Grila de lucru a unui relief: ⌈nx / q⌉ × ⌈ny / q⌉ maxime, rândul 0 jos. */
export type MaximRelief = { readonly ok: true; readonly tip: 'maxim'; readonly nx: number; readonly ny: number; readonly z: Float64Array<ArrayBuffer> };

/** Conturul vectorial al reliefului (ADR 0328): contururile în mm, în sistemul grilei, cu abaterea lor și câte celule cuprind. */
export type ConturReliefRaspuns = {
  readonly ok: true; readonly tip: 'contur'; readonly contururi: readonly ConturGrila[]; readonly abatere: number; readonly celule: number;
};
/**
 * Stratul după o tușă de sculptură (ADR 0381 §5): harta nouă (textul canonic) și amprenta ei, octeții doar ai dalelor noi și
 * indicii dalelor schimbate (o dală atinsă, dar cu aceleași valori, nu e printre ele și își păstrează intrarea).
 */
export type StratSculptat = {
  readonly ok: true; readonly tip: 'strat';
  readonly harta: string; readonly amprenta: string;
  readonly octeti: Readonly<Record<string, Uint8Array<ArrayBuffer>>>;
  readonly schimbate: readonly number[];
};
export type RaspunsRelief = ReliefDinImagine | DesenRelief | AnalizaRelief | MasuraReliefRaspuns | ModelRelief | MaximRelief | PngRelief | PlasaReliefRaspuns
  | ConturReliefRaspuns | StratSculptat | RefuzRelief;

/** Semnătura unui TIFF clasic (II*\0 sau MM\0*); BigTIFF ajunge și el la cititor, care îl refuză cu numele lui. */
const esteTiff = (o: Uint8Array): boolean =>
  (o[0] === 0x49 && o[1] === 0x49 && (o[2] === 42 || o[2] === 43) && o[3] === 0) || (o[0] === 0x4d && o[1] === 0x4d && o[2] === 0 && (o[3] === 42 || o[3] === 43));

/**
 * Un TIFF (ADR 0322 §5.1, felia 18.1↑g-2): browserul nu-l decodează, deci îl citește cititorul trasării (ADR 0229), cu
 * eșantioanele întregi (pe 16 biți, v · 255 / 65 535, fără rotunjire). Prima pagină; mărimea, din antet, înaintea decodării.
 */
async function decodeazaTiff(o: Uint8Array, sursa: SursaDin): Promise<PixeliGri | RefuzRelief> {
  const m = marimeTiff(o);
  if (m && (m.latime > LATURA_MAXIMA || m.inaltime > LATURA_MAXIMA)) return { ok: false, cod: 'prea-mare', detaliu: `${m.latime} × ${m.inaltime}` };
  // Doar sursa reliefului, rând cu rând, cu orientarea aplicată pe grila gri (ADR 0158): fără RGBA întreg.
  let out = new Float64Array(0);
  const t = await decodeazaTiffRanduri(o, { maxPixeli: LATURA_MAXIMA * LATURA_MAXIMA }, (W, H, orientare) => {
    const intors = orientare >= 5 && orientare <= 8, w = intors ? H : W, h = intors ? W : H, s = sursa(undefined);
    out = new Float64Array(w * h);
    return (y, rgba) => {
      const g = gri(rgba, W, 1, s);
      for (let x = 0; x < W; x++) {
        const q = indexOrientat(x, y, W, H, orientare);
        // Grila reliefului are j în sus.
        out[(h - 1 - Math.floor(q / w)) * w + (q % w)] = g[x] ?? NaN;
      }
    };
  });
  if (!t.ok) return { ok: false, cod: t.cod === 'nesprijinit' ? 'tiff' : 'tiff-stricat', detaliu: t.detaliu };
  if (t.latime > LATURA_MAXIMA || t.inaltime > LATURA_MAXIMA) return { ok: false, cod: 'prea-mare', detaliu: `${t.latime} × ${t.inaltime}` };
  return { latime: t.latime, inaltime: t.inaltime, gri: out, ...(t.biti === 16 ? { fisier: { adancime: 16 } as const } : {}) };
}

/** Cel mai mare fișier de imagine citit ca relief (ADR 0158): peste cel mai mare PNG ce trece de plafonul desfăcut. */
export const OCTETI_IMAGINE_MAXIMI = 400 * 1024 * 1024;

/** Sursa cerută pentru un fișier: Z-ul din fișier se citește din luminanță. */
type SursaDin = (fisier: FisierRelief | undefined) => Sursa;
/** O imagine citită de cititorul propriu (ADR 0158): doar sursa reliefului, în grila cu j în sus. */
type PixeliGri = { readonly latime: number; readonly inaltime: number; readonly gri: Float64Array; readonly fisier?: FisierRelief };

/** Imaginea decodată de browser exact (fără conversie de culoare și fără alfa premultiplicat, ADR 0310 §3). */
async function decodeaza(b: Blob, sursa: SursaDin): Promise<PixeliRelief | PixeliGri | RefuzRelief> {
  if (b.size > OCTETI_IMAGINE_MAXIMI) return { ok: false, cod: 'fisier-mare', detaliu: `${Math.ceil(b.size / (1 << 20))} MiB` };
  const cap = new Uint8Array(await b.slice(0, 33).arrayBuffer());
  if (esteTiff(cap)) return decodeazaTiff(new Uint8Array(await b.arrayBuffer()), sursa);
  // Un PNG pe 16 biți (ADR 0322): browserul l-ar tăia la 8 biți, deci îl citește cititorul propriu.
  if (adancimePng(cap) === 16) {
    // Mărimea din antet, înaintea citirii întregului fișier (felia 3.By); `citestePng` o mai verifică înaintea desfacerii.
    const antet = new DataView(cap.buffer), latime = antet.getUint32(16), inaltime = antet.getUint32(20);
    if (latime > LATURA_MAXIMA || inaltime > LATURA_MAXIMA) return { ok: false, cod: 'prea-mare', detaliu: `${latime} × ${inaltime}` };
    // Întrețesut (octetul 28): refuzat din antet, fără să se citească fișierul.
    if (cap[28] !== 0) return { ok: false, cod: 'png-intretesut' };
    // La fel canalele (octetul 25 al antetului): cât ar ține desfăcut.
    const canale = ({ 0: 1, 2: 3, 4: 2, 6: 4 } as Readonly<Record<number, number>>)[cap[25] ?? -1];
    if (canale && inaltime * (latime * canale * 2 + 1) > OCTETI_DESFACUTI_MAXIMI) return { ok: false, cod: 'png-canale', detaliu: `${latime} × ${inaltime}` };
    const p = await citestePng(new Uint8Array(await b.arrayBuffer()), { laturaMaxima: LATURA_MAXIMA });
    if ('eroare' in p) {
      if (p.eroare === 'prea-mare') return { ok: false, cod: 'prea-mare', detaliu: `${p.latime} × ${p.inaltime}` };
      if (p.eroare === 'prea-multi-octeti') return { ok: false, cod: 'png-canale', detaliu: `${p.latime} × ${p.inaltime}` };
      if (p.eroare === 'prea-multe-blocuri') return { ok: false, cod: 'png-blocuri' };
      return { ok: false, cod: 'imagine-citire', detaliu: `png: ${p.eroare}` };
    }
    // Fără RGBA-ul întreg (felia 3.By-2): doar sursa, din octeții desfăcuți, care apoi se eliberează (nimeni nu-i mai ține).
    const fisier = { adancime: 16 as const, ...metaPng(p.text['cncvs2-relief']) };
    return { latime: p.latime, inaltime: p.inaltime, gri: p.gri(sursa(fisier)), fisier };
  }
  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  } catch (e) {
    return { ok: false, cod: 'imagine-citire', detaliu: e instanceof Error ? e.message : String(e) };
  }
  if (bmp.width > LATURA_MAXIMA || bmp.height > LATURA_MAXIMA) {
    const detaliu = `${bmp.width} × ${bmp.height}`;
    bmp.close();
    return { ok: false, cod: 'prea-mare', detaliu };
  }
  const px = pixeliExacti(bmp) ?? pixeliPrinPanza(bmp);
  bmp.close();
  return px;
}

/**
 * Pixelii exacți ai imaginii, printr-o textură WebGL2 încărcată fără premultiplicare și fără conversie de culoare, citită
 * înapoi (`readPixels`): pânza 2D ține culorile premultiplicate cu alfa, deci un pixel semitransparent s-ar întoarce rotunjit.
 * Nu e un calcul pe placa video (ADR 0011): doar despachetarea pixelilor. Null fără WebGL2 (ori peste textura maximă).
 */
function pixeliExacti(bmp: ImageBitmap): PixeliRelief | null {
  const gl = new OffscreenCanvas(1, 1).getContext('webgl2', { premultipliedAlpha: false, antialias: false });
  if (!gl) return null;
  const w = bmp.width, h = bmp.height;
  if (w > gl.getParameter(gl.MAX_TEXTURE_SIZE) || h > gl.getParameter(gl.MAX_TEXTURE_SIZE)) return null;
  const tex = gl.createTexture(), fb = gl.createFramebuffer();
  try {
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, bmp);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) return null;
    const rgba = new Uint8Array(w * h * 4);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
    if (gl.getError() !== gl.NO_ERROR) return null;
    return { latime: w, inaltime: h, rgba };
  } finally {
    gl.deleteFramebuffer(fb);
    gl.deleteTexture(tex);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}

/** Rezerva: pixelii prin pânza 2D (exacți pe pixelii opaci; un pixel semitransparent poate ieși rotunjit). */
function pixeliPrinPanza(bmp: ImageBitmap): PixeliRelief {
  const c = new OffscreenCanvas(bmp.width, bmp.height).getContext('2d', { willReadFrequently: true });
  if (!c) throw new Error('fără context 2D');
  c.drawImage(bmp, 0, 0);
  const d = c.getImageData(0, 0, bmp.width, bmp.height);
  return { latime: d.width, inaltime: d.height, rgba: d.data };
}

/** Celula din scară (lățimea scrisă, ori DPI-ul), sau motivul pentru care nu se poate (marginile grilei, ADR 0311 §1). */
export function celulaDinScara(scara: { readonly latimeMm: number } | { readonly dpi: number }, nx: number, ny: number): number | 'celula' {
  const c = 'latimeMm' in scara ? scara.latimeMm / nx : 25.4 / scara.dpi;
  if (!Number.isFinite(c) || c < CELULA_MINIMA || c > CELULA_MAXIMA) return 'celula';
  if (nx * c > LATURA_MM_MAXIMA || ny * c > LATURA_MM_MAXIMA) return 'celula';
  return c;
}

async function dinImagine(c: Extract<CerereRelief, { tip: 'din-imagine' }>): Promise<ReliefDinImagine | RefuzRelief> {
  const sursa: SursaDin = (f) => (c.zDinFisier && f && f.zMin !== undefined && f.zMax !== undefined && f.celula !== undefined ? 'l' : c.optiuni.sursa);
  const px = c.imagine instanceof Blob ? await decodeaza(c.imagine, sursa) : c.imagine;
  if ('ok' in px) return px;
  const nx = px.latime, ny = px.inaltime;
  if (nx > LATURA_MAXIMA || ny > LATURA_MAXIMA) return { ok: false, cod: 'prea-mare', detaliu: `${nx} × ${ny}` };
  // Z-ul din fișier (ADR 0322 §2): celula și înălțimile din el, exact cum au plecat.
  const m = px.fisier;
  const griul = 'gri' in px ? px.gri : gri(px.rgba, nx, ny, sursa(m));
  if (c.zDinFisier && m && m.zMin !== undefined && m.zMax !== undefined && m.celula !== undefined) {
    const g: Grila = { nx, ny, celula: m.celula };
    if (motivGrila(g) !== null) return { ok: false, cod: 'celula' };
    const l = griul, v = new Float32Array(nx * ny);
    for (let k = 0; k < v.length; k++) { const x = l[k] ?? NaN; v[k] = x !== x ? NaN : m.zMin + x * (m.zMax - m.zMin); }
    return dinValori(v, g, undefined, m);
  }
  const pixel = celulaDinScara(c.scara, nx, ny);
  if (pixel === 'celula') return { ok: false, cod: 'celula' };
  if (c.litofanie) {
    const L = c.litofanie;
    if (!(L.tmin >= 0 && L.tmax > L.tmin && Number.isFinite(L.tmax) && L.ramaMm >= 0)) return { ok: false, cod: 'grosimi' };
    const lit = litofanieDinGri(netezeste(griul, nx, ny, c.optiuni.sigma), nx, ny,
      { tmin: L.tmin, tmax: L.tmax, rama: L.ramaMm / pixel, spate: L.spate });
    if (lit.nx > LATURA_MAXIMA || lit.ny > LATURA_MAXIMA) return { ok: false, cod: 'prea-mare', detaliu: `${lit.nx} × ${lit.ny}` };
    if (lit.nx * pixel > LATURA_MM_MAXIMA || lit.ny * pixel > LATURA_MM_MAXIMA) return { ok: false, cod: 'celula' };
    return dinValori(lit.valori, { nx: lit.nx, ny: lit.ny, celula: pixel }, { tmin: L.tmin, tmax: L.tmax }, m);
  }
  const valori = reliefDinGri(griul, nx, ny, c.optiuni);
  // Pe un relief ales, grila e a lui, iar imaginea se așază pe ea; altfel, grila e a imaginii.
  const g: Grila = c.pe ?? { nx, ny, celula: pixel };
  return dinValori(c.pe ? asezaPeGrila(valori, nx, ny, pixel, g) : valori, g, undefined, m);
}

/** Stratul din valorile pe grila `g`, citit înapoi din dalele cuantizate: harta, octeții, Z-ul și desenul. */
async function dinValori(
  valori: ArrayLike<number>, { nx, ny, celula }: Grila, lumina?: { readonly tmin: number; readonly tmax: number }, fisier?: FisierRelief,
  sus = false,
): Promise<ReliefDinImagine | RefuzRelief> {
  const st = await stratDinGrila(valori, nx, ny, sus);
  // Ce se arată e citit din dalele cuantizate (ADR 0310 §2), ca un relief cu acest singur strat: compusul pornește de la 0,
  // deci celulele goale ale stratului (pixelii transparenți) sunt planul zero (ADR 0311 §7), cum se vor tăia.
  const citit = grilaDinDale(nx, ny, st.dale);
  if (intervalZ(citit) === null) return { ok: false, cod: 'gol' };
  const compus = compune(nx * ny, [{ mod: 'aduna', vizibil: true, valori: citit }]);
  const z = intervalZ(compus);
  const k = factorReducere(nx, ny), r = reduce(compus, nx, ny, k);
  const octeti: Record<string, Uint8Array<ArrayBuffer>> = {};
  for (const [h, o] of st.octeti) octeti[h] = o;
  // Litofania (ADR 0321 §6): lumina din spate, citită tot din dalele cuantizate; altfel relieful umbrit.
  const umbrit = lumina ? imagineLumina(luminaDinGrosimi(r.valori, lumina.tmin, lumina.tmax), r.nx, r.ny) : umbreste(r.valori, r.nx, r.ny, celula * k);
  return { ok: true, tip: 'din-imagine', nx, ny, celula, harta: st.text, amprenta: st.amprenta, octeti, z, umbrit, ...(fisier ? { fisier } : {}) };
}

/** Stratul din simulare (ADR 0322 §5.4): dz din planul zero sau din compusul straturilor vizibile, apoi valorile pe grilă. */
async function dinSimulare(c: Extract<CerereRelief, { tip: 'din-simulare' }>): Promise<ReliefDinImagine | RefuzRelief> {
  let dz: number;
  if (c.planZero !== undefined) dz = dzRelief(c.planZero, []);
  else {
    const compus = compusCerere(c);
    if ('ok' in compus) return compus;
    dz = dzRelief(undefined, compus);
  }
  return dinValori(valoriDinSimulare(c, c.matrice, dz, c.simulare), c);
}

/** Stratul din câmpul unui model (felia 20.1↑k): grila verificată, apoi valorile, ca orice strat nou. */
async function dinGrila(c: Extract<CerereRelief, { tip: 'din-grila' }>): Promise<ReliefDinImagine | RefuzRelief> {
  const g: Grila = { nx: c.nx, ny: c.ny, celula: c.celula };
  // O listă de altă lungime e greșeala celui care cere (ca la `model`); grila greșită e un refuz.
  if (c.valori.length !== c.nx * c.ny) throw new Error(`din-grila: ${c.valori.length} valori pentru ${c.nx} × ${c.ny}`);
  if (motivGrila(g) !== null) return { ok: false, cod: 'celula' };
  // Stratul conservativ (v47, linia 3D): dalele în sus, deci relieful citit nu coboară sub câmpul modelului.
  return dinValori(c.valori, g, undefined, undefined, true);
}

/**
 * Stratul din formă (ADR 0325 §1): valorile profilului pe grila la scara foii, apoi stratul pe grila reliefului; un profil
 * greșit sau o regiune fără nicio celulă, refuzul `forma`, cu motivul nucleului.
 */
async function dinForma(c: Extract<CerereRelief, { tip: 'din-forma' }>): Promise<ReliefDinImagine | RefuzRelief> {
  const g: Grila = { nx: c.nx, ny: c.ny, celula: c.celula };
  if (motivGrila(g) !== null || !(c.celulaFoaie > 0 && Number.isFinite(c.celulaFoaie))) return { ok: false, cod: 'celula' };
  const dinGrosime = c.razaDinGrosime === true && c.parametri.profil.fel === 'rotunjit';
  const r = stratDinForma({ nx: c.nx, ny: c.ny, celula: c.celulaFoaie }, c.contururi, c.parametri, dinGrosime);
  if (!r.ok) return { ok: false, cod: 'forma', detaliu: r.motiv };
  const st = await dinValori(r.valori, g);
  return st.ok && dinGrosime ? { ...st, raza: r.dMax } : st;
}

/** Relieful din vectori (ADR 0380): valorile pe grila la scara foii, apoi stratul pe grila reliefului; altfel refuzul `forma`. */
async function dinVectori(c: Extract<CerereRelief, { tip: 'din-vectori' }>): Promise<ReliefDinImagine | RefuzRelief> {
  const g: Grila = { nx: c.nx, ny: c.ny, celula: c.celula };
  if (motivGrila(g) !== null || !(c.celulaFoaie > 0 && Number.isFinite(c.celulaFoaie))) return { ok: false, cod: 'celula' };
  const r = stratDinVectori({ nx: c.nx, ny: c.ny, celula: c.celulaFoaie }, c.spreGrila, c.vectori);
  // Detaliul e codul nucleului (`CodVectori`), tradus de panou.
  return r.ok ? dinValori(r.valori, g) : { ok: false, cod: 'forma', detaliu: r.cod };
}

/**
 * O operație simplă pe strat (ADR 0325 §4): valorile stratului citite din dalele lui, schimbate de operație, apoi stratul nou;
 * o operație greșită e refuzul `operatie`, cu motivul nucleului.
 */
async function operatie(c: Extract<CerereRelief, { tip: 'operatie' }>): Promise<ReliefDinImagine | RefuzRelief> {
  const g: Grila = { nx: c.nx, ny: c.ny, celula: c.celula };
  if (motivGrila(g) !== null) return { ok: false, cod: 'celula' };
  const motiv = motivOperatie(c.operatie, g);
  if (motiv) return { ok: false, cod: 'operatie', detaliu: motiv };
  const h = hartaDinText(c.strat.harta);
  if (!h || h.nx !== c.nx || h.ny !== c.ny) return { ok: false, cod: 'harta' };
  const d = daleDinHarta(h, (a) => c.strat.octeti[a]);
  if (!d.ok) return { ok: false, cod: 'dale-lipsa', detaliu: d.lipsa.join(',') };
  const v = grilaDinDale(c.nx, c.ny, d.dale), dupa = motivOperatieValori(c.operatie, v, g);
  if (dupa) return { ok: false, cod: 'operatie', detaliu: dupa };
  return dinValori(operatiePeStrat(v, g, c.operatie), g);
}

/**
 * O tușă de sculptură (ADR 0381 §5): stratul citit doar pe dalele de care are nevoie tușa (o dală lipsă e refuzul `dale-lipsa`),
 * compusul de dedesubt la fel, apoi harta nouă, cu doar dalele schimbate cuantizate din nou; o pensulă greșită e refuzul
 * `sculptura`, cu motivul.
 */
async function sculptura(c: Extract<CerereRelief, { tip: 'sculptura' }>): Promise<StratSculptat | RefuzRelief> {
  const g: Grila = { nx: c.nx, ny: c.ny, celula: c.celula };
  if (motivGrila(g) !== null) return { ok: false, cod: 'celula' };
  const motiv = motivTusa(c.tusa, c.celula, c);
  if (motiv) return { ok: false, cod: 'sculptura', detaliu: motiv };
  const h = c.strat ? hartaDinText(c.strat.harta) : hartaGoala(c.nx, c.ny);
  if (!h || h.nx !== c.nx || h.ny !== c.ny) return { ok: false, cod: 'harta' };
  const strat = citireDale(h, (a) => c.strat?.octeti[a]);
  const sub: Array<{ readonly mod: Mod; readonly citire: ReturnType<typeof citireDale> }> = [];
  for (const s of c.straturi) {
    const hs = hartaDinText(s.harta);
    if (!hs || hs.nx !== c.nx || hs.ny !== c.ny) return { ok: false, cod: 'harta' };
    sub.push({ mod: s.mod, citire: citireDale(hs, (a) => s.octeti[a]) });
  }
  const t = aplicaTusa(g, c.tusa, {
    strat: strat.dala,
    sub: (k) => compune(LATURA_DALA * LATURA_DALA, sub.map((s) => ({ mod: s.mod, vizibil: true, valori: s.citire.dala(k) }))),
  });
  const lipsa = new Set([...strat.lipsa(), ...sub.flatMap((s) => [...s.citire.lipsa()])]);
  if (lipsa.size > 0) return { ok: false, cod: 'dale-lipsa', detaliu: [...lipsa].join(',') };
  const r = await hartaDupaTusa(h, strat.dala, t.dale());
  return { ok: true, tip: 'strat', harta: r.text, amprenta: r.amprenta, octeti: r.octeti, schimbate: r.schimbate };
}

/** Valorile unui strat dat, decodate din dalele lui pe grila (nx, ny); o hartă a altei grile ori dale lipsă, refuzul. */
function valoriStrat(s: StratDeDesenat, nx: number, ny: number): Float32Array | RefuzRelief {
  const h = hartaDinText(s.harta);
  if (!h || h.nx !== nx || h.ny !== ny) return { ok: false, cod: 'harta' };
  const d = daleDinHarta(h, (a) => s.octeti[a]);
  if (!d.ok) return { ok: false, cod: 'dale-lipsa', detaliu: d.lipsa.join(',') };
  return grilaDinDale(nx, ny, d.dale);
}

/**
 * O îmbinare (ADR 0382): valorile stratului (și ale celui de-al doilea, la trecere), schimbate de îmbinare, apoi stratul nou;
 * o îmbinare greșită sau imposibilă (regiunea fără celule, ghidurile, pliul) e refuzul `operatie`, cu motivul nucleului.
 */
async function imbinare(c: Extract<CerereRelief, { tip: 'imbinare' }>): Promise<ReliefDinImagine | RefuzRelief> {
  const g: Grila = { nx: c.nx, ny: c.ny, celula: c.celula };
  if (motivGrila(g) !== null || !(c.celulaFoaie > 0 && Number.isFinite(c.celulaFoaie))) return { ok: false, cod: 'celula' };
  const motiv = motivImbinare(c.imbinare);
  if (motiv) return { ok: false, cod: 'operatie', detaliu: motiv };
  const v = valoriStrat(c.strat, c.nx, c.ny);
  if (!(v instanceof Float32Array)) return v;
  let b: Float32Array | undefined;
  if (c.cu) {
    const x = valoriStrat(c.cu, c.nx, c.ny);
    if (!(x instanceof Float32Array)) return x;
    b = x;
  }
  const r = aplicaImbinare(v, { nx: c.nx, ny: c.ny, celula: c.celulaFoaie }, c.imbinare, b, c.celula);
  if (!r.ok) return { ok: false, cod: 'operatie', detaliu: r.motiv };
  return dinValori(r.valori, g);
}

/** Estomparea liniară sau radială (ADR 0325 §5): masca pe grilă; o estompare greșită e refuzul `forma`, cu motivul. */
async function estompare(c: Extract<CerereRelief, { tip: 'estompare' }>): Promise<ReliefDinImagine | RefuzRelief> {
  const g: Grila = { nx: c.nx, ny: c.ny, celula: c.celula };
  if (motivGrila(g) !== null) return { ok: false, cod: 'celula' };
  const motiv = motivEstompare(c.estompare);
  if (motiv) return { ok: false, cod: 'forma', detaliu: motiv };
  return dinValori(mascaEstompare(g, c.matrice, c.estompare), g);
}

/** Estomparea între contururi (ADR 0325 §5): masca pe grilă; contururile fără „între” dau refuzul `forma`, cu motivul. */
async function estompareContururi(c: Extract<CerereRelief, { tip: 'estompare-contururi' }>): Promise<ReliefDinImagine | RefuzRelief> {
  const g: Grila = { nx: c.nx, ny: c.ny, celula: c.celula };
  if (motivGrila(g) !== null || !(c.celulaFoaie > 0 && Number.isFinite(c.celulaFoaie))) return { ok: false, cod: 'celula' };
  const r = mascaContururi({ nx: c.nx, ny: c.ny, celula: c.celulaFoaie }, c.contururi1, c.contururi2, c.intoarce);
  if (!r.ok) return { ok: false, cod: 'forma', detaliu: r.motiv };
  return dinValori(r.valori, g);
}

/**
 * Zero și Zero Rest (ADR 0325 §2): valorile stratului citite din dalele lui, cu partea aleasă a regiunii goală sau 0, apoi
 * stratul nou. Zero pe o regiune fără nicio celulă e refuzul `forma`; tot stratul golit, refuzul `gol`.
 */
async function zero(c: Extract<CerereRelief, { tip: 'zero' }>): Promise<ReliefDinImagine | RefuzRelief> {
  const g: Grila = { nx: c.nx, ny: c.ny, celula: c.celula };
  if (motivGrila(g) !== null || !(c.celulaFoaie > 0 && Number.isFinite(c.celulaFoaie))) return { ok: false, cod: 'celula' };
  const h = hartaDinText(c.strat.harta);
  if (!h || h.nx !== c.nx || h.ny !== c.ny) return { ok: false, cod: 'harta' };
  const d = daleDinHarta(h, (a) => c.strat.octeti[a]);
  if (!d.ok) return { ok: false, cod: 'dale-lipsa', detaliu: d.lipsa.join(',') };
  const m = mascaForma({ nx: c.nx, ny: c.ny, celula: c.celulaFoaie }, c.contururi);
  if (c.unde === 'inauntru' && !m.includes(1)) return { ok: false, cod: 'forma', detaliu: 'regiunea nu cuprinde centrul niciunei celule a reliefului' };
  return dinValori(zeroPeStrat(grilaDinDale(c.nx, c.ny, d.dale), m, c.unde, c.fel), g);
}

/** Compusul straturilor vizibile ale unei cereri, întreg, sau de ce nu se poate (o hartă greșită, dale lipsă). */
/** Straturile vizibile ale cererii, decodate în grila ei; o hartă a altei grile ori dale lipsă, un refuz. */
function straturiCerere(c: { readonly nx: number; readonly ny: number; readonly straturi: readonly StratDeDesenat[] }) {
  const straturi = [];
  for (const s of c.straturi) {
    if (!s.vizibil) continue;
    const h = hartaDinText(s.harta);
    if (!h || h.nx !== c.nx || h.ny !== c.ny) return { ok: false, cod: 'harta' } as const;
    const d = daleDinHarta(h, (a) => s.octeti[a]);
    if (!d.ok) return { ok: false, cod: 'dale-lipsa', detaliu: d.lipsa.join(',') } as const;
    straturi.push({ mod: s.mod, vizibil: true, valori: grilaDinDale(c.nx, c.ny, d.dale) });
  }
  return straturi;
}

function compusCerere(c: { readonly nx: number; readonly ny: number; readonly straturi: readonly StratDeDesenat[] }): Float32Array | RefuzRelief {
  const straturi = straturiCerere(c);
  return Array.isArray(straturi) ? compune(c.nx * c.ny, straturi) : straturi;
}

/**
 * Relieful ca PNG gri pe 16 biți (ADR 0322 §1): compusul, scalat între z_min și z_max la 0 … 65 535 (un relief plat, la 0),
 * rândul de sus al imaginii fiind rândul de sus al reliefului; în fișier, Z-ul și celula (`tEXt`) și scara (`pHYs`).
 */
async function sprePng(c: Extract<CerereRelief, { tip: 'spre-png' }>): Promise<PngRelief | RefuzRelief> {
  const compus = compusCerere(c);
  if (!(compus instanceof Float32Array)) return compus;
  const z = intervalZ(compus) ?? { min: 0, max: 0 }, d = z.max - z.min, v = new Uint16Array(c.nx * c.ny);
  for (let j = 0; j < c.ny; j++) {
    for (let i = 0; i < c.nx; i++) {
      const x = compus[j * c.nx + i] ?? 0;
      v[(c.ny - 1 - j) * c.nx + i] = d > 0 ? Math.round((x - z.min) / d * 65535) : 0;
    }
  }
  const text = { 'cncvs2-relief': JSON.stringify({ v: 1, zMin: z.min, zMax: z.max, celula: c.celula }) };
  const octeti = await scriePngGri16(v, c.nx, c.ny, { text, pixeliPeMetru: 1000 / c.celula });
  return { ok: true, tip: 'png', octeti: new Uint8Array(octeti) };
}

/** Relieful ca plasă STL sau OBJ (ADR 0296 §1–§5): compusul, plasa în toleranță, fișierul. */
function sprePlasa(c: Extract<CerereRelief, { tip: 'spre-plasa' }>): PlasaReliefRaspuns | RefuzRelief {
  const compus = compusCerere(c);
  if (!(compus instanceof Float32Array)) return compus;
  const r = plasaRelief(compus, c.nx, c.ny, c.celula, { toleranta: c.toleranta, baza: c.baza });
  if (!r.ok) return { ok: false, cod: 'plasa', detaliu: r.cod === 'prea-mare' ? `prea-mare:${r.triunghiuri}` : r.cod };
  const parti = c.fisier === 'stl' ? [stl(r.plasa)] : obj(r.plasa, c.nume);
  return { ok: true, tip: 'plasa', parti, triunghiuri: r.plasa.fete.length / 3 };
}

/** Z-ul și celula scrise de aplicație într-un PNG (`cncvs2-relief`, ADR 0322), dacă sunt întregi și finite. */
function metaPng(t: string | undefined): Omit<FisierRelief, 'adancime'> {
  if (t === undefined) return {};
  try {
    const m = JSON.parse(t) as { v?: unknown; zMin?: unknown; zMax?: unknown; celula?: unknown };
    const n = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
    return m.v === 1 && n(m.zMin) && n(m.zMax) && n(m.celula) && m.zMax >= m.zMin && m.celula > 0 ? { zMin: m.zMin, zMax: m.zMax, celula: m.celula } : {};
  } catch {
    return {};
  }
}

/** Un prag al pantei rău (nici null, nici strict între 0° și 90°): refuzul, cu motivul. */
function pragRau(prag: number | null): RefuzRelief | null {
  return prag === null || pragBun(prag) ? null : { ok: false, cod: 'operatie', detaliu: 'pragul pantei trebuie să fie strict între 0° și 90°' };
}

function desen(c: Extract<CerereRelief, { tip: 'desen' }>): DesenRelief | RefuzRelief {
  const rau = c.harta?.fel === 'pante' ? pragRau(c.harta.prag) : null;
  if (rau) return rau;
  const compus = compusCerere(c);
  if (!(compus instanceof Float32Array)) return compus;
  if (c.felie) aplicaFelie(compus, c.felie);
  const k = factorReducere(c.nx, c.ny), z = intervalZ(compus);
  // Pantele se socotesc pe compusul întreg (maximul pe bloc); umbrirea și înălțimile, pe grila redusă.
  if (c.harta?.fel === 'pante') return { ok: true, tip: 'desen', z, umbrit: hartaPante(compus, c.nx, c.ny, c.celula, k, c.harta.prag), k };
  const r = reduce(compus, c.nx, c.ny, k);
  const umbrit = c.harta?.fel === 'inaltimi' ? hartaInaltimi(r.valori, r.nx, r.ny, c.celula * k, z) : umbreste(r.valori, r.nx, r.ny, c.celula * k);
  return { ok: true, tip: 'desen', z, umbrit, k };
}

/**
 * Celulele acoperite de cel puțin un strat vizibil (1): compusul pornește de la planul zero (fără goluri), deci aria plină a
 * analizei și celulele pline ale măsurii se socotesc de aici, nu din compus.
 */
function acoperireStraturi(straturi: readonly { readonly valori: ArrayLike<number> }[], n: number): Uint8Array {
  const acoperire = new Uint8Array(n);
  for (const s of straturi) for (let k = 0; k < n; k++) if (!Number.isNaN(s.valori[k]!)) acoperire[k] = 1;
  return acoperire;
}

function analiza(c: Extract<CerereRelief, { tip: 'analiza' }>): AnalizaRelief | RefuzRelief {
  const rau = pragRau(c.prag);
  if (rau) return rau;
  const straturi = straturiCerere(c);
  if (!Array.isArray(straturi)) return straturi;
  // Compusul pornește de la planul zero (fără goluri); aria plină e a celulelor acoperite de cel puțin un strat vizibil.
  const n = c.nx * c.ny, compus = compune(n, straturi);
  if (c.felie) aplicaFelie(compus, c.felie);
  return { ok: true, tip: 'analiza', numere: numereAnaliza(compus, c.nx, c.ny, c.celula, c.prag, acoperireStraturi(straturi, n)) };
}

function masura(c: Extract<CerereRelief, { tip: 'masura' }>): MasuraReliefRaspuns | RefuzRelief {
  const pz = c.planZero;
  // Ușa documentului ține planul zero în [0, PLAN_ZERO_MAXIM]; aici, doar un număr finit, nu sub fața de jos a reliefului.
  if (pz !== undefined && !(Number.isFinite(pz) && pz >= 0)) return { ok: false, cod: 'operatie', detaliu: 'planul zero trebuie să fie un număr de cel puțin 0 mm' };
  const straturi = straturiCerere(c);
  if (!Array.isArray(straturi)) return straturi;
  const n = c.nx * c.ny, compus = compune(n, straturi), f = c.felie;
  // Fără felie, măsura de dinainte; pe o felie, a ferestrei ei, ca lucrarea (felia 21.C↑c-5).
  const masoara = (v: ArrayLike<number>, plin: ArrayLike<number> | null): MasuraRelief => (f
    ? masuraReliefFelie(v, c.nx, c.ny, c.celula, plin, f, pz)
    : masuraRelief(v, c.nx, c.ny, c.celula, plin, pz));
  return {
    ok: true, tip: 'masura',
    relief: masoara(compus, acoperireStraturi(straturi, n)),
    straturi: straturi.map((s) => masoara(s.valori, null)),
  };
}

/**
 * Dalele modelului (felia 18.1↑b): fiecare dală cerută, compusă din dalele straturilor vizibile ale aceleiași poziții; o
 * intrare goală a hărții nu atinge compusul, o constantă e o dală constantă. Un k sau un indice în afara grilei e o greșeală
 * a celui care cere (excepție); octeții lipsă și o hartă a altei grile, un refuz.
 */
function model(c: Extract<CerereRelief, { tip: 'model' }>): ModelRelief | RefuzRelief {
  if (!FACTORI_MODEL.includes(c.k)) throw new Error(`factorul modelului ${c.k} nu e o putere a lui 2 până la 256`);
  const { tx, ty } = numarDale(c.nx, c.ny), harti: Array<{ readonly mod: Mod; readonly h: Harta; readonly octeti: StratDeDesenat['octeti'] }> = [];
  for (const s of c.straturi) {
    if (!s.vizibil) continue;
    const h = hartaDinText(s.harta);
    if (!h || h.nx !== c.nx || h.ny !== c.ny) return { ok: false, cod: 'harta' };
    harti.push({ mod: s.mod, h, octeti: s.octeti });
  }
  const lipsa = new Set<string>(), dale: DalaModel[] = [], t: TampoaneModel = { straturi: [], compus: new Float32Array(LATURA_DALA * LATURA_DALA) };
  for (const index of c.dale) {
    if (!Number.isInteger(index) || index < 0 || index >= tx * ty) throw new Error(`dala ${index} nu e în grila de ${tx} × ${ty}`);
    const ti = index % tx, tj = (index - ti) / tx, straturi: Array<{ readonly mod: Mod; readonly dala: Dala }> = [];
    for (const s of harti) {
      const e = s.h.dale[index] ?? null;
      if (e === null) continue;
      if (typeof e === 'number') { straturi.push({ mod: s.mod, dala: { fel: 'constanta', m: e } }); continue; }
      const o = s.octeti[e], d = o ? dalaDinOcteti(o) : null;
      if (d) straturi.push({ mod: s.mod, dala: d });
      else lipsa.add(e);
    }
    if (lipsa.size === 0) {
      dale.push(dalaModel(index, straturi, Math.min(LATURA_DALA, c.nx - ti * LATURA_DALA), Math.min(LATURA_DALA, c.ny - tj * LATURA_DALA), c.k, t, c.felie));
    }
  }
  if (lipsa.size > 0) return { ok: false, cod: 'dale-lipsa', detaliu: [...lipsa].join(',') };
  return { ok: true, tip: 'model', k: c.k, dale };
}

/** Grila de lucru a „prea îngustului” pe un relief (felia 21.B↑d): toate dalele, compuse una câte una, duse în maxime. */
function maxim(c: Extract<CerereRelief, { tip: 'maxim' }>): MaximRelief | RefuzRelief {
  if (!Number.isInteger(c.q) || c.q < 1) throw new Error(`factorul grilei de lucru ${c.q} nu e un întreg pozitiv`);
  const { tx, ty } = numarDale(c.nx, c.ny), harti: Array<{ readonly mod: Mod; readonly h: Harta; readonly octeti: StratDeDesenat['octeti'] }> = [];
  for (const s of c.straturi) {
    if (!s.vizibil) continue;
    const h = hartaDinText(s.harta);
    if (!h || h.nx !== c.nx || h.ny !== c.ny) return { ok: false, cod: 'harta' };
    harti.push({ mod: s.mod, h, octeti: s.octeti });
  }
  const mx = Math.ceil(c.nx / c.q), my = Math.ceil(c.ny / c.q), z = new Float64Array(mx * my).fill(-Infinity);
  const lipsa = new Set<string>(), t: TampoaneModel = { straturi: [], compus: new Float32Array(LATURA_DALA * LATURA_DALA) };
  for (let index = 0; index < tx * ty; index++) {
    const ti = index % tx, tj = (index - ti) / tx, straturi: Array<{ readonly mod: Mod; readonly dala: Dala }> = [];
    for (const s of harti) {
      const e = s.h.dale[index] ?? null;
      if (e === null) continue;
      if (typeof e === 'number') { straturi.push({ mod: s.mod, dala: { fel: 'constanta', m: e } }); continue; }
      const o = s.octeti[e], d = o ? dalaDinOcteti(o) : null;
      if (d) straturi.push({ mod: s.mod, dala: d });
      else lipsa.add(e);
    }
    if (lipsa.size > 0) continue;
    const la = Math.min(LATURA_DALA, c.nx - ti * LATURA_DALA), lb = Math.min(LATURA_DALA, c.ny - tj * LATURA_DALA);
    maximPeDala(z, mx, c.q, ti * LATURA_DALA, tj * LATURA_DALA, la, lb, compusDala(straturi, t));
  }
  if (lipsa.size > 0) return { ok: false, cod: 'dale-lipsa', detaliu: [...lipsa].join(',') };
  return { ok: true, tip: 'maxim', nx: mx, ny: my, z };
}

function contur(c: Extract<CerereRelief, { tip: 'contur' }>): ConturReliefRaspuns | RefuzRelief {
  const compus = compusCerere(c);
  if (!(compus instanceof Float32Array)) return compus;
  const r = conturRelief(compus, c.nx, c.ny, c.celula, c.cerere);
  return r.ok ? { ok: true, tip: 'contur', contururi: r.contururi, abatere: r.abatere, celule: r.celule } : { ok: false, cod: 'contur', detaliu: r.cod };
}

/** Răspunsul unei cereri, cu tablourile de transferat (ADR 0014). */
export async function raspundeRelief(c: CerereRelief): Promise<{ readonly raspuns: RaspunsRelief; readonly transfer: ArrayBuffer[] }> {
  const raspuns = c.tip === 'din-imagine' ? await dinImagine(c) : c.tip === 'din-simulare' ? await dinSimulare(c)
    : c.tip === 'din-forma' ? await dinForma(c) : c.tip === 'din-vectori' ? await dinVectori(c) : c.tip === 'din-grila' ? await dinGrila(c) : c.tip === 'zero' ? await zero(c) : c.tip === 'operatie' ? await operatie(c) : c.tip === 'sculptura' ? await sculptura(c) : c.tip === 'estompare' ? await estompare(c) : c.tip === 'estompare-contururi' ? await estompareContururi(c) : c.tip === 'imbinare' ? await imbinare(c) : c.tip === 'desen' ? desen(c)
    : c.tip === 'analiza' ? analiza(c) : c.tip === 'masura' ? masura(c) : c.tip === 'spre-png' ? await sprePng(c) : c.tip === 'spre-plasa' ? sprePlasa(c) : c.tip === 'maxim' ? maxim(c)
    : c.tip === 'contur' ? contur(c) : model(c);
  const transfer: ArrayBuffer[] = [];
  if (raspuns.ok) {
    if (raspuns.tip === 'model') for (const d of raspuns.dale) transfer.push(d.z.buffer);
    else if (raspuns.tip === 'maxim') transfer.push(raspuns.z.buffer);
    else if (raspuns.tip === 'png') transfer.push(raspuns.octeti.buffer);
    else if (raspuns.tip === 'plasa') for (const p of raspuns.parti) transfer.push(p.buffer);
    else if (raspuns.tip === 'strat') for (const o of Object.values(raspuns.octeti)) transfer.push(o.buffer);
    else if (raspuns.tip !== 'analiza' && raspuns.tip !== 'masura' && raspuns.tip !== 'contur') transfer.push(raspuns.umbrit.rgba.buffer);
    if (raspuns.tip === 'din-imagine') for (const o of Object.values(raspuns.octeti)) transfer.push(o.buffer);
  }
  return { raspuns, transfer };
}
