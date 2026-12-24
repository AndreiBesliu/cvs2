/**
 * Formele recenziei lui 3.Bt-5 (felia 3.Bt-6, ADR 0153 §2, a cincea recenzie), comune probelor legării de pe orice buclă tăiată
 * în trecere: un buzunar în care o buclă amânată (sub π mm) se vede de pe o buclă tăiată mai devreme în aceeași trecere, nu de
 * pe ultima. Pe 3.Bt-5, legarea se căuta doar pe ultima buclă-ancoră a trecerii, deci astfel de buzunare se refuzau, după
 * vârful de pornire al conturului.
 *
 * - (a) canalul în L lat de 8 mm, cu capetele rotunde de R 5,5 sau 5,43, plus o cameră de 28 × 30 legată printr-un gât de 2 mm
 *   (mai îngust decât freza): două rădăcini; din vârfurile 5…10 ale listei, camera se taie după canal, deci ancora ajunge în ea;
 * - (b) patrulaterul cu două insule (corpusul cu insule al recenziei, sămânța 4, #186): ultima buclă e cea din jurul unei insule;
 * - (c) două canale în L legate printr-un șanț de 2 mm; canalul în L unit cu un dreptunghi, cu o insulă rotundă de R 4.
 */
import assert from 'node:assert/strict';
import { booleanContururi } from '../../src/geom/offset.ts';
import type { Contur } from '../../src/geom/contur.ts';
import { VERSIUNE_SCHEMA } from '../../src/model/document.ts';

export type Liber = Record<string, unknown>;
type Seg = Liber;
export type Varfuri = ReadonlyArray<readonly [number, number, Seg]>;
const L: Seg = { tip: 'L' };
const deg = Math.PI / 180;
/** Bulge-ul capului rotund de rază `r` pe un canal lat de 8 mm (coarda de 8, partea mare a cercului). */
const capB = (r: number): number => -Math.tan(((360 - (2 * Math.atan2(4, Math.sqrt(r ** 2 - 16))) / deg) / 4) * deg);

export const contur = (v: Varfuri): Contur => ({ inchis: true, varfuri: v.map(([x, y, s]) => ({ p: { x, y }, s: s as never })) });
export const roteste = <T>(v: readonly T[], k: number): T[] => [...v.slice(k), ...v.slice(0, k)];
export const varfuriDin = (c: Contur): Varfuri => c.varfuri.map((v) => [v.p.x, v.p.y, v.s as unknown as Seg] as const);
const poli = (v: ReadonlyArray<readonly [number, number]>): Varfuri => v.map(([x, y]) => [x, y, L] as const);

/** (a) Canalul în L cu capetele de rază `r`; `camera`: camera de 28 × 30, legată de latura x = 64 prin gâtul y 30…32. */
export function canalCamera(r: number, camera = true): Varfuri {
  const al = Math.sqrt(r ** 2 - 16), A = { tip: 'A', bulge: capB(r) };
  const v: Array<readonly [number, number, Seg]> = [[al, 4, L], [56, 4, L], [56, 60 - al, A], [64, 60 - al, L]];
  if (camera) v.push([64, 32, L], [74, 32, L], [74, 46, L], [102, 46, L], [102, 16, L], [74, 16, L], [74, 30, L], [64, 30, L]);
  v.push([64, -4, L], [al, -4, A]);
  return v;
}

function arcBulge(c: readonly [number, number], p: readonly [number, number], q: readonly [number, number]): number {
  let sw = Math.atan2(q[1] - c[1], q[0] - c[0]) - Math.atan2(p[1] - c[1], p[0] - c[0]);
  while (sw >= 0) sw -= 2 * Math.PI;
  return Math.tan(sw / 4);
}
/** (c) Două canale în L cu capetele de R 5,5, legate printr-un șanț de 2 mm (y −1…1) între x = 64 și capul din (100, 0). */
export function douaL(): Varfuri {
  const r = 5.5, al = Math.sqrt(r ** 2 - 16), c = Math.sqrt(r ** 2 - 1);
  const A = (b: number): Seg => ({ tip: 'A', bulge: b });
  return [
    [al, 4, L], [56, 4, L], [56, 60 - al, A(capB(r))], [64, 60 - al, L], [64, 1, L],
    [100 - c, 1, A(arcBulge([100, 0], [100 - c, 1], [100 + al, 4]))],
    [100 + al, 4, L], [156, 4, L], [156, 60 - al, A(capB(r))], [164, 60 - al, L], [164, -4, L],
    [100 + al, -4, A(arcBulge([100, 0], [100 + al, -4], [100 - c, -1]))],
    [100 - c, -1, L], [64, -1, L], [64, -4, L], [al, -4, A(capB(r))],
  ];
}

/** (c) Canalul în L cu capetele de R 5,5, unit cu dreptunghiul [−50, 2] × [−20, 30] (vârfurile reuniunii). */
export function canalPatrat(): Varfuri {
  const r = booleanContururi(contur(canalCamera(5.5, false)), contur(poli([[-50, -20], [2, -20], [2, 30], [-50, 30]])), 'reuniune');
  if (!r.ok || r.regiuni.length !== 1) assert.fail('reuniunea canalului cu dreptunghiul');
  return varfuriDin(r.regiuni[0]!.exterior);
}

/**
 * „T”-ul din canale late de 8 mm cu trei capete de rază `r` (în (0, 0), (120, 0) și (60, 60)), cu o cameră de 28 × 30 legată
 * de brațul vertical printr-un gât de 2 mm (y 30…32): din vârfurile 5…10, după cameră, un cap se leagă de sus, iar de acolo
 * freza merge pe inelul „T”-ului până la al doilea.
 */
export function teuCamera(r: number): Varfuri {
  const al = Math.sqrt(r ** 2 - 16), A = { tip: 'A', bulge: -capB(r) };
  return [[al, -4, L], [120 - al, -4, A], [120 - al, 4, L], [64, 4, L], [64, 30, L], [74, 30, L], [74, 16, L], [102, 16, L], [102, 46, L],
    [74, 46, L], [74, 32, L], [64, 32, L], [64, 60 - al, A], [56, 60 - al, L], [56, 4, L], [al, 4, A]];
}

/** (b) Patrulaterul cu două insule (coordonatele, rotunjite la 0,0001 mm, ca în recenzie). */
export const PATRULATER: Varfuri = poli([[40, 40], [135.543, 40], [98.168, 120.646], [40, 106.6048]]);
export const INSULE_PATRULATER: readonly Varfuri[] = [
  poli([[73.7392, 91.2966], [68.2915, 96.4374], [61.0583, 98.8404], [59.0015, 91.3999], [60.5572, 83.2555], [68.2673, 86.1493]]),
  poli([[97.2038, 58.4702], [100.6374, 55.6505], [105.2503, 54.2785], [107.8301, 58.3399], [109.5297, 63.0694], [105.4347, 66.1587], [100.94, 65.8301],
    [97.6067, 63.0072]]),
];

/** Un caz: conturul (cu vârfurile în ordinea dată), insulele (cercuri sau căi), unde stă pe foaie și foaia. */
export type Caz = {
  readonly nume: string;
  readonly varfuri: Varfuri;
  readonly insule: readonly Varfuri[];
  readonly cercuri: ReadonlyArray<readonly [number, number, number]>;
  readonly e: number; readonly f: number;
  readonly foaie: readonly [number, number];
  /** Raza elicei care nu încape în bucata buclei amânate. */
  readonly elice: number;
};

export const CAZURI: readonly Caz[] = [
  { nume: '(a) canalul cu camera, R 5,5', varfuri: canalCamera(5.5), insule: [], cercuri: [], e: 20, f: 60, foaie: [140, 140], elice: 3 },
  { nume: '(a) canalul cu camera, R 5,43', varfuri: canalCamera(5.43), insule: [], cercuri: [], e: 20, f: 60, foaie: [140, 140], elice: 3 },
  { nume: '(b) patrulaterul cu două insule', varfuri: PATRULATER, insule: INSULE_PATRULATER, cercuri: [], e: 0, f: 0, foaie: [200, 200], elice: 9 },
  { nume: '(c) două L-uri legate printr-un șanț', varfuri: douaL(), insule: [], cercuri: [], e: 20, f: 20, foaie: [220, 100], elice: 3 },
  { nume: '(c) canalul unit cu un dreptunghi, cu o insulă de R 4', varfuri: canalPatrat(), insule: [], cercuri: [[-30, 5, 4]], e: 70, f: 40, foaie: [200, 150], elice: 3 },
];

/** Coborârile probei: rampa, zigzagul de 20 și de 1 mm și elicea care nu încape, la 0,5°, 3° și 10°. */
export function coborari(elice: number): Liber[] {
  return [0.5, 3, 10].flatMap((u) => [{ fel: 'rampa', unghi: u }, { fel: 'zigzag', unghi: u, lungime: 20 }, { fel: 'zigzag', unghi: u, lungime: 1 }, { fel: 'elice', unghi: u, raza: elice }]);
}

/** Documentul cazului, cu vârfurile rotite cu k: Ø6, pasul lateral 2,4, 6 mm în 2 treceri, urcarea. */
export function docCaz(c: Caz, k: number, coborare: Liber): Liber {
  const cale = (v: Varfuri): Liber => ({ tip: 'cale', inchis: true, varfuri: v.map(([x, y, s]) => ({ p: { x, y }, s })) });
  const I = { a: 1, b: 0, c: 0, d: 1, e: c.e, f: c.f };
  const copii: Liber[] = [{ tip: 'element', id: 'e', matrice: I, forma: cale(roteste(c.varfuri, k)) }];
  c.insule.forEach((v, j) => copii.push({ tip: 'element', id: `i${j}`, matrice: I, forma: cale(v) }));
  c.cercuri.forEach(([x, y, r], j) => copii.push({ tip: 'element', id: `c${j}`, matrice: { ...I, e: c.e + x, f: c.f + y }, forma: { tip: 'cerc', raza: r } }));
  return {
    schema: VERSIUNE_SCHEMA, rev: 0,
    piese: [{
      id: 'p', radacina: copii.length === 1 ? copii[0] : { tip: 'grup', id: 'g', matrice: { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }, copii },
      operatii: [{
        id: 'b', tip: 'buzunar', pasLateral: 2.4, noduri: copii.map((x) => x.id), scula: { numar: 1, nume: 'freza plata', diametru: 6 }, latura: 'interior',
        sens: 'urcare', adancime: 6, pas: 3, urechi: null, rampa: null, intrari: null, colturi: null, coborare,
      }],
    }],
    foi: [{ id: 'f1', stoc: { latime: c.foaie[0], inaltime: c.foaie[1], grosime: 18 }, instante: [{ id: 'i', piesa: 'p', x: 0, y: 0, rotire: 0 }] }],
  };
}

/** Conturul și insulele cazului, în coordonatele elementului (pentru `traseuBuzunar`). */
export function geometrieCaz(c: Caz, k: number): { readonly contur: Contur; readonly insule: Contur[] } {
  const cerc = (x: number, y: number, r: number): Contur => ({ inchis: true, varfuri: [{ p: { x: x + r, y }, s: { tip: 'A', bulge: 1 } }, { p: { x: x - r, y }, s: { tip: 'A', bulge: 1 } }] });
  return { contur: contur(roteste(c.varfuri, k)), insule: [...c.insule.map(contur), ...c.cercuri.map(([x, y, r]) => cerc(x, y, r))] };
}

/**
 * Corpusul probei prin oracol: pe fiecare caz, câte o intrare pe rotire (cel puțin 12), cu coborârea următoare din `coborari`,
 * deci fiecare rotire are oracolul ei, iar fiecare coborâre apare pe fiecare caz.
 */
export const CORPUS_ORACOL: ReadonlyArray<{ readonly caz: Caz; readonly k: number; readonly coborare: Liber; readonly nume: string }> = CAZURI.flatMap((caz) => {
  const toate = coborari(caz.elice);
  return Array.from({ length: Math.max(caz.varfuri.length, toate.length) }, (_, i) => {
    const k = i % caz.varfuri.length, coborare = toate[i % toate.length]!;
    return { caz, k, coborare, nume: `${caz.nume}, k ${k}, ${JSON.stringify(coborare)}` };
  });
});
