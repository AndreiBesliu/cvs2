/**
 * Piesele Easy 3Draw la imprimantă (ADR 0342, răspunsul 3B, felia 3.Cu-1): din treptele unei plase (`trepte`, din
 * `model3d/sectiuni.ts`, tăiate pe straturile feliatorului, cu primul strat de `strat1`), piesa plată cu benzile ei, date
 * feliatorului de azi așa cum sunt (ADR 0191); apoi piesele așezate pe pat, în rânduri.
 *
 * - **Consola:** o treaptă care iese din cea de dedesubt peste 1,5 straturi (0,3 mm pe un strat de 0,2: ca la 3.Cs, sub
 *   unghiul la care OrcaSlicer pune suport), ori care stă peste un gol, face piesa refuzată, cu z-ul ei: merge ca STL la
 *   OrcaSlicer. Treptele vecine ajung (`consolaIntre`): plasa nu se mai taie o dată, iar lărgirea (offsetul lui Cavalier)
 *   stă aici, în bucata feliatorului, nu în workerul modelului.
 * - **Așezarea:** cutiile pieselor (toate benzile), de la cea mai înaltă la cea mai joasă, puse în rânduri de la stânga la
 *   dreapta, cu `spatiu` între ele; grupul se centrează pe pat. „Nu încape” dacă grupul trece de patul cu marginea lui.
 */
import { cutieContur, uneste, CUTIE_GOALA, type Cutie } from '../../geom/cutie.ts';
import type { Contur } from '../../geom/contur.ts';
import { consolaIntre, largesteCuOffset } from '../../model3d/consola.ts';
import type { Treapta3D } from '../../model3d/sectiuni.ts';
import { MARGINE_PAT, numeObiect, type PieseAlese, type PiesaPlata } from './piese.ts';
import type { SetariFeliere } from './profil.ts';

/** Cât poate ieși o treaptă peste cea de dedesubt, în straturi (0,3 mm pe un strat de 0,2). */
export const TOLERANTA_STRATURI = 1.5;

export type PiesaRefuzata =
  | { readonly ok: false; readonly motiv: 'consola'; readonly z: number }
  | { readonly ok: false; readonly motiv: 'gol' }
  | { readonly ok: false; readonly motiv: 'eroare'; readonly detaliu: string };

/**
 * Piesa de imprimat dintr-o listă de trepte (de jos în sus, pe straturile setărilor `s`): contururile primei trepte, înălțimea
 * de la masă și benzile; sau refuzul (o consolă, cu z-ul ei de la masă; nicio treaptă; o lărgire refuzată).
 */
export function piesaDinTrepte(cine: { readonly id: string; readonly nume: string; readonly eticheta: string }, t: readonly Treapta3D[],
  s: SetariFeliere): { readonly ok: true; readonly piesa: PiesaPlata } | PiesaRefuzata {
  const prima = t[0];
  if (prima === undefined) return { ok: false, motiv: 'gol' };
  const c = consolaIntre(t, { strat: s.strat, toleranta: TOLERANTA_STRATURI * s.strat, largeste: largesteCuOffset });
  if (!c.ok) return { ok: false, motiv: 'eroare', detaliu: c.detaliu ?? c.motiv };
  if (c.consola !== null) return { ok: false, motiv: 'consola', z: c.consola.z - prima.z0 };
  return {
    ok: true,
    piesa: {
      ...cine, contururi: prima.contururi, inaltime: t[t.length - 1]!.z1 - prima.z0,
      benzi: t.map((x) => ({ z0: x.z0, z1: x.z1, contururi: x.contururi })),
    },
  };
}

/** Spațiul dintre piesele așezate (mm): două brim-uri, dacă brim-ul poate fi pus, și 5 mm. */
export const spatiuPiese = (s: SetariFeliere): number => (s.brim === 'nu' ? 0 : 2 * s.latimeBrim) + 5;

const muta = (c: Contur, dx: number, dy: number): Contur => ({
  inchis: c.inchis,
  varfuri: c.varfuri.map((v) => ({
    p: { x: v.p.x + dx, y: v.p.y + dy },
    s: v.s.tip === 'C' ? { tip: 'C', c1: { x: v.s.c1.x + dx, y: v.s.c1.y + dy }, c2: { x: v.s.c2.x + dx, y: v.s.c2.y + dy } } : v.s,
  })),
});

/** Cutia tuturor benzilor piesei (și a contururilor ei). */
function cutiePiesa(p: PiesaPlata): Cutie {
  let c = CUTIE_GOALA;
  for (const x of p.contururi) c = uneste(c, cutieContur(x));
  for (const b of p.benzi ?? []) for (const x of b.contururi) c = uneste(c, cutieContur(x));
  return c;
}

/** Piesa mutată cu (dx, dy), cu benzile ei: un contur se mută o singură dată (prima bandă rămâne chiar conturul piesei). */
function mutaPiesa(p: PiesaPlata, dx: number, dy: number): PiesaPlata {
  const mutate = new Map<Contur, Contur>();
  const m = (c: Contur): Contur => { let r = mutate.get(c); if (r === undefined) { r = muta(c, dx, dy); mutate.set(c, r); } return r; };
  const contururi = p.contururi.map(m);
  const benzi = p.benzi?.map((b) => ({ ...b, contururi: b.contururi.map(m) }));
  return { ...p, contururi, ...(benzi ? { benzi } : {}) };
}

/**
 * Piesele așezate pe patul [lățime, adâncime] (mm), cu `spatiu` între cutii: de la cea mai înaltă cutie la cea mai joasă,
 * în rânduri de la stânga la dreapta, cât încap pe lățimea patului fără margini; apoi grupul centrat pe pat. Mărimea
 * grupului și dacă încape, cu marginea patului (`MARGINE_PAT`).
 */
export function aseazaPePat(piese: readonly PiesaPlata[], pat: readonly [number, number], spatiu: number): PieseAlese {
  const lat = pat[0] - 2 * MARGINE_PAT;
  const cu = piese.map((p, i) => ({ p, i, c: cutiePiesa(p) }))
    .sort((a, b) => (b.c.maxY - b.c.minY) - (a.c.maxY - a.c.minY) || a.i - b.i);
  const locuri: { i: number; p: PiesaPlata; x: number; y: number; c: Cutie }[] = [];
  let x = 0, y = 0, inaltRand = 0;
  for (const e of cu) {
    const w = e.c.maxX - e.c.minX, h = e.c.maxY - e.c.minY;
    if (x > 0 && x + w > lat) { x = 0; y += inaltRand + spatiu; inaltRand = 0; }
    locuri.push({ i: e.i, p: e.p, x, y, c: e.c });
    x += w + spatiu;
    inaltRand = Math.max(inaltRand, h);
  }
  let latime = 0, adancime = 0;
  for (const l of locuri) { latime = Math.max(latime, l.x + l.c.maxX - l.c.minX); adancime = Math.max(adancime, l.y + l.c.maxY - l.c.minY); }
  const ox = (pat[0] - latime) / 2, oy = (pat[1] - adancime) / 2;
  const asezate = locuri.sort((a, b) => a.i - b.i).map((l) => mutaPiesa(l.p, ox + l.x - l.c.minX, oy + l.y - l.c.minY));
  const incape = latime <= lat + 1e-9 && adancime <= pat[1] - 2 * MARGINE_PAT + 1e-9;
  return { piese: asezate, deschise: 0, vcarve: 0, refuzate: [], latime, adancime, incape };
}

/** O piesă trimisă din Easy 3Draw (3.Cu-2): numele de pe ecran, câte bucăți și treptele plasei, pe straturile setărilor. */
export type PlasaDeImprimat = { readonly nume: string; readonly bucati: number; readonly trepte: readonly Treapta3D[] };

/** O piesă care nu intră în feliatorul de azi: cu consolă (z de la masă), fără trepte, ori cu o lărgire refuzată. */
export type PlasaRefuzata = { readonly nume: string; readonly bucati: number; readonly i: number } & (
  | { readonly motiv: 'consola'; readonly z: number }
  | { readonly motiv: 'gol' }
  | { readonly motiv: 'eroare'; readonly detaliu: string });

/**
 * Piesele din Easy 3Draw așezate pe pat (3.Cu-2): fiecare plasă în trepte dă câte o piesă pe bucată („Rotiță 1”, „Rotiță 2”;
 * una singură, doar numele), cu numele de obiect al imprimantei numerotat pe toate; cele refuzate stau deoparte, cu indicele
 * lor în listă (pentru STL-ul lor).
 */
export function pieseDinPlase(plase: readonly PlasaDeImprimat[], s: SetariFeliere, pat: readonly [number, number]):
  { readonly alese: PieseAlese; readonly refuzate: readonly PlasaRefuzata[] } {
  const piese: PiesaPlata[] = [], refuzate: PlasaRefuzata[] = [];
  let k = 0;
  plase.forEach((x, i) => {
    const cine = { nume: x.nume, bucati: x.bucati, i };
    for (let j = 0; j < x.bucati; j++) {
      const eticheta = x.bucati === 1 ? x.nume : `${x.nume} ${j + 1}`;
      const r = piesaDinTrepte({ id: `e${i}-${j}`, nume: numeObiect(x.nume, k), eticheta }, x.trepte, s);
      if (!r.ok) {
        refuzate.push(r.motiv === 'consola' ? { ...cine, motiv: 'consola', z: r.z } : r.motiv === 'gol' ? { ...cine, motiv: 'gol' } : { ...cine, motiv: 'eroare', detaliu: r.detaliu });
        return;
      }
      piese.push(r.piesa);
      k++;
    }
  });
  return { alese: aseazaPePat(piese, pat, spatiuPiese(s)), refuzate };
}
