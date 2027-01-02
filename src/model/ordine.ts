/**
 * Ordinea de mână a operațiilor (ADR 0133), partea care nu e a lucrării: cum își păstrează o piesă locul când comenzile îi
 * înlocuiesc operațiile și ce stă în interiorul unei operații (riscul din fereastra exportului). Ordinea programului însăși e
 * `ordineTaieturi` (`ordineTaieturi.ts`).
 */
import type { Contur, Punct } from '../geom/conturBaza.ts';
import { cutieContur } from '../geom/cutie.ts';
import { inRegiune } from '../geom/distanta.ts';
import type { Operatie } from './document.ts';
import { puncteContur } from './puncteContur.ts';

/**
 * Operațiile noi ale unei piese, cu locul ei în ordinea de mână (ADR 0133 §4): fiecare primește rangul operației vechi cu
 * același id, iar una nouă, cel mai mic rang al piesei. O piesă fără rang le lasă fără (ordinea automată).
 */
export function cuRangulPiesei(vechi: readonly Operatie[], noi: readonly Operatie[]): Operatie[] {
  const ranguri = vechi.flatMap((o) => (o.rang !== undefined ? [o.rang] : []));
  if (ranguri.length === 0) return [...noi];
  const minim = ranguri.reduce((a, b) => Math.min(a, b));
  const dupaId = new Map(vechi.map((o) => [o.id, o.rang]));
  return noi.map((o) => ({ ...o, rang: dupaId.get(o.id) ?? minim }));
}

/**
 * Formele unei operații, în lume, cu cheia ei (`<piesă>/<operație>`): contururile ei și primul ei punct (null fără forme). Cu
 * `instanta` și `elemente` (felia 28.9↑g-8: elementul fiecărui contur, aliniat cu `contururi`), fiecare contur își dă punctul
 * lui, iar aceeași instanță a piesei intră și ea în cuprinderi (insula din gaura propriei piese), afară de același element.
 */
export type FormeRand = {
  readonly cheie: string; readonly piesa: string; readonly contururi: readonly Contur[]; readonly punct: Punct | null;
  readonly instanta?: string; readonly elemente?: readonly string[];
};

/**
 * Operațiile din interiorul fiecărei operații (ADR 0133 §3): cele cu un punct într-un contur închis al ei, oricare, deci și într-o
 * gaură a ei (tăiată, gaura eliberează ce stă în ea). Un dreptunghi și cercul desenat în el sunt piese separate, dar cercul e tot
 * pe placa decupată de dreptunghi. Fără `instanta` și `elemente`, punctul operației e primul ei punct, iar aceeași piesă nu
 * intră; cu ele (felia 28.9↑g-8), fiecare contur își dă punctul (o piesă cu mai multe elemente e înăuntru prin oricare dintre
 * ele), iar aceeași instanță intră și ea, afară de punctele aceluiași element; o cale deschisă își dă toate punctele
 * (`puncteContur`, felia 28.9↑g-9). `insule` (de umplut, opțional) primește, pentru fiecare operație, operațiile aceleiași instanțe
 * cu toate punctele în contururile ei închise (o insulă, când conturul e o gaură prin foaie; felia 28.9↑g-9: oricare contur,
 * nu unul singur, deci și insulele întinse pe două găuri). Punctele stau sortate după x, deci un contur vede doar punctele din
 * fâșia cutiei lui. Bugetul (fiecare punct din fâșie costă 1, fiecare judecat în contur, vârfurile conturului) oprește cazurile
 * patologice: peste el, cuprinderile rămase nu se mai caută, iar riscul rămâne doar cel
 * al aceleiași piese; `laDepasire` o spune (felia 28.9↑g-7: fereastra avertizează, nu tace). Aceeași cheie poate veni de mai
 * multe ori (felia 28.9↑g-6: câte o dată pe fiecare instanță a piesei de pe foaie, `cuprinseFoaie`): cuprinderile ei se adună.
 */
export function cuprinse(
  randuri: readonly FormeRand[], buget = 5_000_000, laDepasire?: () => void, insule?: Map<string, string[]>,
): Map<string, string[]> {
  type P = { readonly ri: number; readonly p: Punct; readonly element: string | undefined };
  const puncte: P[] = [];
  const cate: number[] = [];
  randuri.forEach((r, ri) => {
    // Felia 28.9↑g-9: al unei căi deschise, fiecare punct al ei (`puncteContur`), deci și o gravură care trece marginea găurii.
    const proprii: P[] = r.elemente
      ? r.contururi.flatMap((c, j) => puncteContur(c).map((p) => ({ ri, p, element: r.elemente?.[j] })))
      : r.punct ? [{ ri, p: r.punct, element: undefined }] : [];
    if (proprii.length === 0 && r.punct) proprii.push({ ri, p: r.punct, element: undefined });
    cate.push(proprii.length);
    puncte.push(...proprii);
  });
  puncte.sort((a, b) => a.p.x - b.p.x);
  const rez = new Map<string, string[]>();
  let ramas = buget;
  for (const [ri, r] of randuri.entries()) {
    const gasite = new Set<string>();
    const intregi = new Set<string>();
    // Punctele fiecărei operații a aceleiași instanțe care stau în contururile închise ale acestui rând, oricare (pentru insule,
    // felia 28.9↑g-9: o operație de insule întinsă pe două găuri ale rândului e tot o insulă).
    const aceeasi = new Map<number, Set<number>>();
    for (const [j, c] of r.contururi.entries()) {
      if (!c.inchis) continue;
      const el = r.elemente?.[j];
      const k = cutieContur(c);
      let jos = 0, sus = puncte.length;
      while (jos < sus) {
        const m = (jos + sus) >> 1;
        if ((puncte[m]?.p.x ?? Infinity) < k.minX) jos = m + 1;
        else sus = m;
      }
      for (let i = jos; i < puncte.length; i++) {
        const x = puncte[i];
        if (!x || x.p.x > k.maxX) break;
        // Fiecare punct din fâșia cutiei costă 1 (felia 28.9↑g-9: ca la ordinea automată, `gauriCareCuprind`).
        if (--ramas < 0) { laDepasire?.(); return rez; }
        const y = randuri[x.ri];
        if (!y || x.ri === ri || x.p.y < k.minY || x.p.y > k.maxY) continue;
        const instanta = r.instanta !== undefined && y.instanta === r.instanta;
        if (instanta ? x.element !== undefined && x.element === el : y.piesa === r.piesa && (r.instanta === undefined || y.instanta === undefined)) continue;
        if (!instanta && gasite.has(y.cheie)) continue;
        ramas -= c.varfuri.length;
        if (ramas < 0) { laDepasire?.(); return rez; }
        if (!inRegiune(x.p, [c])) continue;
        gasite.add(y.cheie);
        if (instanta) {
          const s = aceeasi.get(x.ri);
          if (s) s.add(i);
          else aceeasi.set(x.ri, new Set([i]));
        }
      }
    }
    for (const [yi, s] of aceeasi) if (s.size === cate[yi]) intregi.add((randuri[yi] as FormeRand).cheie);
    if (gasite.size > 0) rez.set(r.cheie, [...new Set([...(rez.get(r.cheie) ?? []), ...gasite])]);
    if (insule && intregi.size > 0) insule.set(r.cheie, [...new Set([...(insule.get(r.cheie) ?? []), ...intregi])]);
  }
  return rez;
}
