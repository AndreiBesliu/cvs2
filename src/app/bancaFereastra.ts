/**
 * Banca de burghie în fereastra exportului (ADR 0309 §3, felia 17.C↑e-2): câte găuri merg la bancă și în câte coborâri, spus
 * înainte de Exportă, cu funcțiile lucrării (felul găuririi, adâncimea tăiată, gruparea `planBanca`), nu cu o copie.
 *
 * - **Găurile** sunt cercurile găurite în centru (`felGaurire`) ale fiecărei operații de găurire, în toate instanțele de pe
 *   foaie, cu valorile rândului (adâncimea, cât foaia cu supracursa, ca `adancimeTaiata`); câte merg la bancă nu ține de
 *   ordinea lor: toate cele cu un burghiu potrivit ajung într-o coborâre.
 * - **Coborârile** sunt ale aceleiași alegeri lacome. Ordinea găurilor contează doar la două găuri la sub 2·`EPS_LOC` una de
 *   alta, cu alte valori (adâncime, pas, ieșire): acolo programul le ia în ordinea tăierii, pe care fereastra nu o reface, deci
 *   numărul coborârilor nu se spune (`null`).
 * - **O bancă cu greșeli** e spusă ca atare: lucrarea refuză exportul cu ea pornită.
 * - Cu „Toate foile”, planul fiecărei foi, adunat (fiecare foaie are programul ei).
 */
import { EPS_LOC, planBanca, type GauraBanca } from '../cam/bancaPlan.ts';
import { diametruCerc, felGaurire } from '../cam/gaurireFel.ts';
import { adancimeTaiata } from '../cam/prinFoaie.ts';
import { problemeBanca, type BancaBurghie } from '../model/bancaBurghie.ts';
import type { Document } from '../model/document.ts';
import { elementeFoaie } from '../model/lume.ts';
import type { PlanBancaRand, RandBanca } from '../ui/exportRand.ts';

/** Un cerc al unei găuriri, în lume: centrul și diametrul, ca `cercInLume` din lucrare. */
export type CercBanca = { readonly id: string; readonly x: number; readonly y: number; readonly diametru: number };
/** O foaie: grosimea ei și, pe fiecare rând de găurire (cheia `piesă/operație`), cercurile tuturor instanțelor. */
export type FoaieBanca = { readonly grosime: number; readonly cercuri: ReadonlyMap<string, readonly CercBanca[]> };

/** Cercurile găuririlor foii `k` a documentului, pe cheia rândului. */
export function foaieBanca(doc: Document, k: number): FoaieBanca {
  const noduri = new Map<string, Map<string, string[]>>();
  for (const p of doc.piese) {
    for (const o of p.operatii) {
      if (o.tip !== 'gaurire') continue;
      const m = noduri.get(p.id) ?? new Map<string, string[]>();
      for (const n of o.noduri) m.set(n, [...(m.get(n) ?? []), `${p.id}/${o.id}`]);
      noduri.set(p.id, m);
    }
  }
  const cercuri = new Map<string, CercBanca[]>();
  for (const e of elementeFoaie(doc, k)) {
    if (e.forma.tip !== 'cerc') continue;
    for (const cheie of noduri.get(e.piesa)?.get(e.nod) ?? []) {
      const c = { id: `${cheie}@${e.idLume}`, x: e.matrice.e, y: e.matrice.f, diametru: diametruCerc(e.forma.raza, e.matrice) };
      const l = cercuri.get(cheie);
      if (l) l.push(c); else cercuri.set(cheie, [c]);
    }
  }
  return { grosime: doc.foi[k]?.stoc.grosime ?? 0, cercuri };
}

const aceleasiValori = (a: GauraBanca, b: GauraBanca): boolean => a.adancime === b.adancime && a.pas === b.pas && a.retragere === b.retragere;

/** Două găuri la sub 2·EPS_LOC, cu alte valori: o celulă de 1 mm, citită cu vecinele ei. */
function suprapuseAltfel(gauri: readonly GauraBanca[]): boolean {
  const celule = new Map<string, GauraBanca[]>();
  const c = (v: number): number => Math.floor(v);
  for (const g of gauri) {
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        for (const h of celule.get(`${c(g.x) + dx},${c(g.y) + dy}`) ?? []) {
          if (!aceleasiValori(g, h) && Math.hypot(g.x - h.x, g.y - h.y) <= 2 * EPS_LOC) return true;
        }
      }
    }
    const k = `${c(g.x)},${c(g.y)}`;
    celule.set(k, [...(celule.get(k) ?? []), g]);
  }
  return false;
}

/**
 * Câte găuri merg la bancă și în câte coborâri, pe foile `foi`, cu rândurile ferestrei (`randuri`, doar cele citite) și
 * supracursa de la Exportă. Fără rânduri de găurire, zero.
 */
export function planFereastra(foi: readonly FoaieBanca[], randuri: readonly RandBanca[], banca: BancaBurghie, supracursa: number, prinFoaie: boolean): PlanBancaRand {
  if (problemeBanca(banca).length > 0) return 'gresita';
  let gauri = 0, coborari: number | null = 0;
  for (const f of foi) {
    const lista: GauraBanca[] = [];
    for (const r of randuri) {
      const adancime = adancimeTaiata({ tip: 'gaurire', adancime: r.adancime, incrustatie: 'fara' }, f.grosime, supracursa, prinFoaie);
      for (const c of f.cercuri.get(r.cheie) ?? []) {
        if (felGaurire(c.diametru, r.diametruScula, r.burghiu) !== 'ciocanire') continue;
        lista.push({ id: c.id, x: c.x, y: c.y, diametru: c.diametru, adancime, pas: r.pas, retragere: r.retragere });
      }
    }
    const p = planBanca(lista, banca.burghie);
    const ramase = new Set(p.ramase);
    gauri += p.coborari.reduce((n, x) => n + x.perechi.length, 0);
    coborari = coborari === null || suprapuseAltfel(lista.filter((g) => !ramase.has(g.id))) ? null : coborari + p.coborari.length;
  }
  return { gauri, coborari };
}
