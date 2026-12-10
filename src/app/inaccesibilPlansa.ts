/**
 * „Unde nu ajunge freza” pe planșă (ADR 0393 §4, felia 21.B↑e): aceleași culori ca în vederea 3D (violet ascuns, roșu prea
 * îngust, gri nejudecat), ca o imagine peste imaginea modelului sau a reliefului, la `OPACITATE_INACCESIBIL`, cu același
 * comutator (`cncvs2.model3d-inaccesibil`). Partea pură, adusă cu `ReliefuriFoii` (la cerere, doar cu un relief sau un model pe
 * foaie); judecata (baza, workerele) vine din `inaccesibilPlansaCalcul.ts`, doar cu comutatorul pornit.
 */
import type { ImaginePeFoaie } from '../canvas/protocol.ts';
import type { Matrice } from '../geom/matrice.ts';
import type { Document, FormaModel, FormaRelief } from '../model/document.ts';
import { elementeFoaie } from '../model/lume.ts';
import { CULOARE_PESTE } from '../relief/analiza.ts';
import { CULOARE_ASCUNS, CULOARE_NEJUDECAT, MASCA } from './inaccesibileCulori.ts';
import { asezareDreptunghi } from './reliefDesen.ts';
import { cheieModel } from './modelDesen.ts';
import { cheieRelief } from './cheieRelief.ts';
import { cheieCuFelie } from '../model/fereastraFelie.ts';

/** Cât de opacă e harta peste imaginea de dedesubt (umbrirea se vede prin ea). */
export const OPACITATE_INACCESIBIL = 0.7;
/** Latura cea mai mare a hărții de pe planșă, în celule (ca previzualizarea modelului). */
export const LATURA_HARTA = 1024;

/** Un relief sau un model al foii, cu locul de judecat (piesa / nodul), id-ul din lume, matricea și scara lui. */
export type LocPlansa = {
  readonly id: string; readonly slot: string; readonly piesa: string; readonly nod: string; readonly matrice: Matrice; readonly s: number;
} & ({ readonly fel: 'model'; readonly forma: FormaModel } | { readonly fel: 'relief'; readonly forma: FormaRelief });

/**
 * Masca unui loc, gata de pus pe planșă: cheia judecății, grila redusă (w × h), mărimea ei în mm ai elementului și pixelii.
 * `faraAscuns`: socotită fără ascuns (rețeaua modelului lipsă), deci altă imagine decât cea întreagă cu aceeași cheie.
 */
export type MascaPlansa = {
  readonly cheie: string; readonly w: number; readonly h: number; readonly L: number; readonly H: number;
  readonly rgba: Uint8ClampedArray<ArrayBuffer>; readonly faraAscuns?: true;
};

/** Reliefurile și modelele 3D ale foii `indexFoaie`, în ordinea elementelor, fiecare instanță cu locul ei. */
export function locuriPlansa(doc: Document, indexFoaie: number): LocPlansa[] {
  return elementeFoaie(doc, indexFoaie).flatMap((e): LocPlansa[] => {
    const m = e.matrice, s = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));
    const comun = { id: e.idLume, slot: `${e.piesa}/${e.nod}`, piesa: e.piesa, nod: e.nod, matrice: m, s };
    if (e.forma.tip === 'model') return [{ ...comun, fel: 'model', forma: e.forma }];
    if (e.forma.tip === 'relief') return [{ ...comun, fel: 'relief', forma: e.forma }];
    return [];
  });
}

const octet = (x: number): number => Math.round(255 * x);
const CULORI: ReadonlyMap<number, readonly [number, number, number]> = new Map([
  [MASCA.ascuns, CULOARE_ASCUNS], [MASCA.ingust, CULOARE_PESTE], [MASCA.nejudecat, CULOARE_NEJUDECAT],
]);

/**
 * Pixelii măștii w × h (codurile din `MASCA`, rândul j = 0 jos pe foaie), RGBA de sus în jos, ca imaginea umbrită: o celulă
 * fără cod e transparentă, celelalte au culoarea lor, opacă (opacitatea o dă imaginea).
 */
export function rgbaInaccesibil(m: ArrayLike<number>, w: number, h: number): Uint8ClampedArray<ArrayBuffer> {
  if (m.length !== w * h) throw new Error('masca are altă mărime decât grila');
  const p = new Uint8ClampedArray(w * h * 4);
  for (let j = 0; j < h; j++) {
    const rand = h - 1 - j;
    for (let i = 0; i < w; i++) {
      const c = CULORI.get(m[j * w + i]!);
      if (!c) continue;
      const k = 4 * (rand * w + i);
      p[k] = octet(c[0]);
      p[k + 1] = octet(c[1]);
      p[k + 2] = octet(c[2]);
      p[k + 3] = 255;
    }
  }
  return p;
}

/**
 * Masca w × h a unui loc, redusă cu factorul k pe grila cu celula `celula` (mm ai elementului), ca imagine de planșă; fără
 * nicio celulă colorată, `null` (nimic de desenat). `faraAscuns`: socotită fără ascuns (rețeaua modelului lipsă).
 */
export function mascaPlansa(cheie: string, m: ArrayLike<number>, w: number, h: number, k: number, celula: number, faraAscuns = false): MascaPlansa | null {
  let ceva = false;
  for (let i = 0; i < m.length && !ceva; i++) ceva = m[i] !== MASCA.nimic;
  if (!ceva) return null;
  return { cheie, w, h, L: w * k * celula, H: h * k * celula, rgba: rgbaInaccesibil(m, w, h), ...(faraAscuns ? { faraAscuns: true as const } : {}) };
}

/**
 * Masca de planșă a judecății unui model (`judecaModel`): una socotită fără ascuns (rețeaua lipsă) e marcată, ca imaginea ei
 * să aibă altă sursă decât masca întreagă de după (felia 21.B↑e-2).
 */
export function mascaModelPlansa(
  cheie: string, j: { readonly m: ArrayLike<number>; readonly w: number; readonly h: number; readonly k: number; readonly lipsa: boolean }, celula: number,
): MascaPlansa | null {
  return mascaPlansa(cheie, j.m, j.w, j.h, j.k, celula, j.lipsa);
}

const FARA: readonly ImaginePeFoaie[] = [];

/**
 * Pură: imaginile hărții pentru pânză, câte una pe fiecare instanță a unui loc cu mască, la locul elementului (din colțul de jos
 * al grilei lui), cu selecția (se mută cu elementul cât e tras).
 */
export function imaginiInaccesibil(locuri: readonly Pick<LocPlansa, 'id' | 'slot' | 'matrice'>[], masti: ReadonlyMap<string, MascaPlansa>): readonly ImaginePeFoaie[] {
  if (masti.size === 0) return FARA;
  return locuri.flatMap((l): ImaginePeFoaie[] => {
    const x = masti.get(l.slot);
    if (!x) return [];
    const a = asezareDreptunghi(x.L, x.H, l.matrice);
    // Pânza decodează pixelii doar la o sursă nouă: masca fără ascuns are sursa ei, ca masca întreagă de după să se vadă.
    return [{
      id: l.id, sursa: `inaccesibil:${x.cheie}${x.faraAscuns ? ':fara-ascuns' : ''}`, x: a.x, y: a.y, latime: a.latime, inaltime: a.inaltime, rotire: a.rotire,
      opacitate: OPACITATE_INACCESIBIL, octeti: null, pixeli: { latime: x.w, inaltime: x.h, rgba: x.rgba },
      ...(a.oglindita ? { oglindita: true } : {}), cuSelectia: true,
    }];
  });
}

/**
 * Semnul locurilor foii (ce reface lista din `ReliefuriFoii`): fiecare loc cu instanța, locul, matricea și cheia câmpului lui (a
 * compusului reliefului, a modelului), nu toată forma: o rețetă mare a unui strat (ADR 0325 §1) nu se serializează la fiecare
 * desen (felia 21.B↑e-2). Ce nu e în cheie nu atinge nici judecata (masca are aceeași cheie): fereastra unei felii intră
 * (felia 21.C↑c-4).
 */
export function semnLocuri(locuri: readonly LocPlansa[]): string {
  return JSON.stringify(locuri.map((l) => [l.id, l.slot, l.matrice, l.fel === 'model' ? cheieModel(l.forma) : cheieCuFelie(cheieRelief(l.forma), l.forma)]));
}

const GOALA: ReadonlyMap<string, MascaPlansa> = new Map();

/**
 * Pune măștile venite din judecată; una căzută scoate măștile de până atunci (nu lasă pe planșă o mască veche, a altor date) și
 * se scrie în jurnal (felia 21.B↑e-2). O judecată oprită sau anulată nu atinge nimic.
 */
export function aduMasti(
  p: Promise<ReadonlyMap<string, MascaPlansa>>, semnal: AbortSignal, pune: (m: ReadonlyMap<string, MascaPlansa>) => void,
  jurnal: (e: unknown) => void, anulat: (e: unknown) => boolean,
): Promise<void> {
  return p.then((m) => { if (!semnal.aborted) pune(m); }, (e: unknown) => {
    if (semnal.aborted || anulat(e)) return;
    pune(GOALA);
    jurnal(e);
  });
}
