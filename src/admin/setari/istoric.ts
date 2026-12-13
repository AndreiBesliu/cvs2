/**
 * Istoricul filei Setări (ADR 0260 §9, felia A.6), partea pură: din rândurile de audit ale unei setări (egalitate pe `tinta`,
 * ordinea în pagină), ce s-a schimbat la fiecare salvare. Setările conturilor: zilele offline, păstrarea tichetelor și spațiul
 * proiectelor din cont, de la cât la cât (fără document înainte, de la implicite). Răspunsurile rapide: ce s-a adăugat, scos sau schimbat, după
 * etichetă; altfel, doar ordinea. Setările utilizării (ADR 0262 §8): comutatoarele pornite sau oprite, apoi numerele.
 * Setările aplicației (felia 10.4↑l): pragul de zoom al cotelor, de la cât la cât.
 */
import type { SetariConturi } from '../../../shared/conturi.ts';
import { SETARI_IMPLICITE, setariDin } from '../../../shared/conturiPlan.ts';
import { rapideDin, type RaspunsRapid } from '../../../shared/raspunsuriRapide.ts';
import { SETARI_APLICATIE_IMPLICITE, setariAplicatieDin } from '../../../shared/setariAplicatie.ts';
import { SETARI_UTILIZARE_IMPLICITE, setariUtilizareDin, type SetariUtilizare } from '../../../shared/utilizare.ts';
import { intamplareDin, type Intamplare } from '../carcasa/date.ts';

export type Schimbare =
  | { readonly fel: 'offline' | 'tichete' | 'spatiu' | 'lot' | 'evenimente' | 'sume' | 'pasi' | 'prag'; readonly inainte: number; readonly dupa: number }
  | { readonly fel: 'colectare' | 'clicuri'; readonly dupa: boolean }
  | { readonly fel: 'adaugat' | 'scos' | 'schimbat'; readonly eticheta: string }
  | { readonly fel: 'ordinea' | 'implicite' };

export interface PasSetari {
  readonly id: string;
  readonly cand: Date | null;
  readonly cine: Intamplare['cine'];
  /** Ce s-a schimbat; gol doar la un rând fără nimic de spus (o acțiune necunoscută nu ajunge aici). */
  readonly schimbari: readonly Schimbare[];
}

const CAMPURI: readonly [keyof SetariConturi, 'offline' | 'tichete' | 'spatiu'][] = [
  ['zileOffline', 'offline'], ['zilePastrareTichete', 'tichete'], ['spatiuProiecteMb', 'spatiu'],
];

/** Setările conturilor, de la cât la cât; prima salvare pornește de la implicite (și, dacă le păstrează, o spune). */
export function schimbariConturi(inainte: unknown, dupa: unknown): Schimbare[] {
  const a = inainte === null || inainte === undefined ? SETARI_IMPLICITE : setariDin(inainte);
  const b = setariDin(dupa);
  const s: Schimbare[] = CAMPURI.filter(([k]) => a[k] !== b[k]).map(([k, fel]) => ({ fel, inainte: a[k], dupa: b[k] }));
  return s.length === 0 && (inainte === null || inainte === undefined) ? [{ fel: 'implicite' }] : s;
}

const lista = (x: unknown): readonly RaspunsRapid[] => rapideDin({ lista: x }).lista;
const acelasi = (a: RaspunsRapid, b: RaspunsRapid): boolean => a.ro === b.ro && a.en === b.en;

/** Răspunsurile rapide, după etichetă: adăugate, scoase, schimbate (în ordinea listei); fără nimic din ele, ordinea. */
export function schimbariRapide(inainte: unknown, dupa: unknown): Schimbare[] {
  const a = lista(inainte);
  const b = lista(dupa);
  const vechi = new Map(a.map((r) => [r.eticheta, r]));
  const noi = new Set(b.map((r) => r.eticheta));
  const s: Schimbare[] = [
    ...b.flatMap((r): Schimbare[] => {
      const v = vechi.get(r.eticheta);
      return v === undefined ? [{ fel: 'adaugat', eticheta: r.eticheta }] : acelasi(v, r) ? [] : [{ fel: 'schimbat', eticheta: r.eticheta }];
    }),
    ...a.filter((r) => !noi.has(r.eticheta)).map((r): Schimbare => ({ fel: 'scos', eticheta: r.eticheta })),
  ];
  return s.length === 0 && a.map((r) => r.eticheta).join('\n') !== b.map((r) => r.eticheta).join('\n') ? [{ fel: 'ordinea' }] : s;
}

const COMUTATOARE: readonly ('colectare' | 'clicuri')[] = ['colectare', 'clicuri'];
const NUMERE: readonly [keyof SetariUtilizare, 'lot' | 'evenimente' | 'sume' | 'pasi'][] = [
  ['lotMinute', 'lot'], ['zileEvenimente', 'evenimente'], ['zileSume', 'sume'], ['pasiEroare', 'pasi'],
];

/** Setările utilizării: comutatoarele schimbate (cu starea nouă), apoi numerele, de la cât la cât; prima salvare, de la implicite. */
export function schimbariUtilizare(inainte: unknown, dupa: unknown): Schimbare[] {
  const fara = inainte === null || inainte === undefined;
  const a = fara ? SETARI_UTILIZARE_IMPLICITE : setariUtilizareDin(inainte).setari;
  const b = setariUtilizareDin(dupa).setari;
  const s: Schimbare[] = [
    ...COMUTATOARE.filter((k) => a[k] !== b[k]).map((k): Schimbare => ({ fel: k, dupa: b[k] })),
    ...NUMERE.filter(([k]) => a[k] !== b[k]).map(([k, fel]): Schimbare => ({ fel, inainte: Number(a[k]), dupa: Number(b[k]) })),
  ];
  return s.length === 0 && fara ? [{ fel: 'implicite' }] : s;
}

/** Setările aplicației: pragul de zoom al cotelor, de la cât la cât; prima salvare pornește de la implicit. */
export function schimbariAplicatie(inainte: unknown, dupa: unknown): Schimbare[] {
  const fara = inainte === null || inainte === undefined;
  const a = fara ? SETARI_APLICATIE_IMPLICITE : setariAplicatieDin(inainte).setari;
  const b = setariAplicatieDin(dupa).setari;
  const s: Schimbare[] = a.pragZoomCote === b.pragZoomCote ? [] : [{ fel: 'prag', inainte: a.pragZoomCote, dupa: b.pragZoomCote }];
  return s.length === 0 && fara ? [{ fel: 'implicite' }] : s;
}

const DESCRIE: ReadonlyMap<string, (inainte: unknown, dupa: unknown) => Schimbare[]> = new Map([
  ['setari.conturi', schimbariConturi],
  ['setari.raspunsuriRapide', schimbariRapide],
  ['setari.utilizare', schimbariUtilizare],
  ['setari.aplicatie', schimbariAplicatie],
]);

/** Istoricul din rândurile de audit ale unei setări: doar acțiunile ei cunoscute, cea mai nouă întâi (fără dată, la urmă). */
export function istoricSetari(randuri: readonly { readonly id: string; readonly d: Readonly<Record<string, unknown>> }[], eu: string): PasSetari[] {
  const t = (p: PasSetari): number => p.cand?.getTime() ?? -Infinity;
  return randuri.flatMap(({ id, d }): PasSetari[] => {
    const descrie = DESCRIE.get(typeof d['actiune'] === 'string' ? d['actiune'] : '');
    if (!descrie) return [];
    const i = intamplareDin(id, d, eu);
    return [{ id, cand: i.cand, cine: i.cine, schimbari: descrie(d['inainte'], d['dupa']) }];
  }).sort((a, b) => t(b) - t(a));
}
