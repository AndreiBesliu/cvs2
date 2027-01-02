/**
 * Modelul 3D în vederea 3D (ADR 0350 §8, felia 20.1↑d-3), partea pură: textura de înălțimi din câmpul conservativ al
 * modelului, ca relieful pe care îl taie CAM-ul (`reliefDinModel`, `src/cam/modelCam.ts`): o celulă fără rețea (NaN) stă la
 * baza modelului (0), înălțimile se scalează cu scara elementului (s = √|det|). O grilă prea mare pentru placa video se reduce
 * cu factorul relieful (`factorModel`), dar cu **maximul** blocului, nu cu media: câmpul e o margine de sus, iar desenul
 * redus nu coboară sub ea; fiecare valoare scalată se rotunjește în sus la Float32 (`susFloat32`), ca în câmp.
 */
import { fereastraFelie, type FereastraFelie } from '../model/fereastraFelie.ts';
import { susFloat32 } from '../model3d/camp.ts';
import { factorModel } from './modelRelief.ts';

/** Câmpul unui model, rând cu rând (j în sus), NaN fără rețea. */
export type CampVedere = { readonly nx: number; readonly ny: number; readonly v: ArrayLike<number> };

/** Textura: factorul k, mărimea ei, înălțimile (z în sus de la baza modelului, scalate), vârful și cea mai joasă valoare. */
export type TexturaModel3D = {
  readonly k: number; readonly w: number; readonly h: number; readonly z: Float32Array; readonly varf: number; readonly jos: number;
};

/**
 * Câmpul unei felii a modelului (ADR 0394 §4, felia 21.C↑c-3): fereastra ei z′ (fără rețea, 0), ca grila pe care o taie CAM-ul
 * (`reliefElement`); fără felie, câmpul întreg, neatins.
 */
export function campFelie(c: CampVedere, felie: FereastraFelie | undefined): CampVedere {
  return felie ? { nx: c.nx, ny: c.ny, v: fereastraFelie(c.v, felie) } : c;
}

/** Textura câmpului `c`, cu scara `s` a elementului, cu latura cel mult `maxim` (placa video). */
export function texturaCampModel(c: CampVedere, s: number, maxim: number): TexturaModel3D {
  const k = factorModel(c.nx, c.ny, maxim), w = Math.ceil(c.nx / k), h = Math.ceil(c.ny / k);
  const z = new Float32Array(w * h).fill(-Infinity);
  for (let j = 0; j < c.ny; j++) {
    const rand = Math.floor(j / k) * w;
    for (let i = 0; i < c.nx; i++) {
      const v = c.v[j * c.nx + i]!, x = susFloat32((v === v ? v : 0) * s), t = rand + Math.floor(i / k);
      if (x > z[t]!) z[t] = x;
    }
  }
  let varf = -Infinity, jos = Infinity;
  for (const x of z) { if (x > varf) varf = x; if (x < jos) jos = x; }
  return { k, w, h, z, varf: Number.isFinite(varf) ? varf : 0, jos: Number.isFinite(jos) ? jos : 0 };
}

/** Ce cere încărcarea unui loc al vederii: locul (piesa / nodul), felul, forma (după obiect) și scara unui model 3D. */
export type ModelDeIncarcat = { readonly slot: string; readonly fel: 'model' | 'relief'; readonly forma: object; readonly s?: number };

/**
 * Aceleași modele de încărcat (felia 20.1↑d-4): același loc, aceeași formă și aceeași scară, în aceeași ordine. O schimbare a
 * documentului care le lasă așa (o mutare, altă piesă, un nume) nu reia încărcarea: altfel, cât editezi, un câmp mare n-ar mai
 * ieși (anularea îl scoate din memorie când vederea era singura care îl aștepta).
 */
export function aceleasiModele(a: readonly ModelDeIncarcat[], b: readonly ModelDeIncarcat[]): boolean {
  return a.length === b.length && a.every((x, i) => {
    const y = b[i]!;
    return x.slot === y.slot && x.fel === y.fel && x.forma === y.forma && (x.s ?? 1) === (y.s ?? 1);
  });
}

/**
 * Locurile de încărcat (felia 20.1↑d-4): unul nou, cu altă formă sau altă scară, ori un model 3D al cărui câmp n-a ieșit
 * (rețeaua lipsă sau un motiv): acela se încearcă din nou, ca în CAM (un câmp căzut nu rămâne în memorie). La fel un relief
 * a cărui încărcare a căzut (motivul). Un relief cu straturile lipsă rămâne cum e până i se schimbă forma.
 *
 * O cădere e ținută pe document (`esuat.la`, felia 20.1↑l-5): cât documentul e același (`acum`), aceeași formă la aceeași
 * scară nu se reia, chiar dacă efectul rulează din nou (o comutare a vederii). La fel un relief vechi păstrat după o formă
 * nouă căzută.
 */
export function deIncarcat(
  forme: ReadonlyMap<string, Omit<ModelDeIncarcat, 'slot'>>,
  tinute: ReadonlyMap<string, {
    readonly forma: object; readonly s: number; readonly lipsa: boolean; readonly motiv?: string | undefined;
    readonly esuat?: { readonly forma: object; readonly la: object | null } | undefined;
  }>,
  acum?: object,
): string[] {
  return [...forme].filter(([k, r]) => {
    const m = tinute.get(k);
    // Scara: practic de neatins (o altă scară vine dintr-o altă matrice, deci dintr-un alt document), dar o scară nouă
    // cere mereu un câmp nou, deci rămâne în regulă.
    if (m?.esuat && m.esuat.forma === r.forma && m.esuat.la === acum && m.s === (r.s ?? 1)) return false;
    if (!m || m.forma !== r.forma) return true;
    return r.fel === 'model' && (m.s !== (r.s ?? 1) || m.lipsa || m.motiv !== undefined)
      || (r.fel === 'relief' && m.motiv !== undefined);
  }).map(([k]) => k);
}
