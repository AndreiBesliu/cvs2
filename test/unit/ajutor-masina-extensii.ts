/**
 * Lumea de probă a senderului văzut de extensii (`invelisMasina`): o sesiune falsă, cu fluxul adevărat, și fereastra Mașina
 * prinsă în liste (confirmările, numele, starea mașinii în clipa fiecărei încărcări). Comună probelor citirii după judecata
 * porții (felia 3.Bu-13) și ale porții întrebate din nou după fiecare așteptare (felia 3.Bu-14).
 */
import assert from 'node:assert/strict';
import { fluxNou, pas, type Eveniment, type StareFlux } from '../../src/machine/flux.ts';
import { incarcaProgram, type ProgramIncarcat } from '../../src/machine/program.ts';
import type { Raport, StareMasina } from '../../src/machine/raspunsuri.ts';
import type { StareSesiune } from '../../src/machine/sesiune.ts';
import type { CerereConfirmare } from '../../src/app/ConfirmareMasina.tsx';
import { masinaSeMisca, type FereastraInvelis, type SesiuneInvelis } from '../../src/app/masinaExtensii.ts';

export const raport = (stare: StareMasina): Raport => ({
  stare, sub: null, pozitie: { cadru: 'masina', valori: [0, 0, 0] }, wco: null, buffer: null, avans: null, turatie: null, override: null,
});
export const oct = (t: string): Uint8Array => new TextEncoder().encode(t);

export function lume(flux: Partial<StareFlux> = {}) {
  let st: StareSesiune = {
    conexiune: 'conectat', transport: 'simulat', flux: { ...fluxNou(), faza: 'liber', raport: raport('Idle'), proaspat: true, ax: false, ...flux },
    jurnal: [], eroare: null, wcsActiv: 'G54', procedura: null, familie: null, cod: null, alarma: null, repornire: false, unitatiRaport: null,
  };
  const abonati = new Set<() => void>();
  const s: SesiuneInvelis = {
    stare: () => st,
    aboneaza: (f) => { abonati.add(f); return () => { abonati.delete(f); }; },
    eveniment: (e: Eveniment) => { st = { ...st, flux: pas(st.flux, e).stare }; for (const f of [...abonati]) f(); },
    citesteSetari: () => Promise.resolve({ rezultat: 'pierdut', date: [] }),
  };
  const confirmari: (CerereConfirmare | null)[] = [];
  let nume: string | null = null;
  /** Dacă mașina se mișca în clipa fiecărei încărcări (un program pus cu mașina în mișcare e greșit). */
  const incarcatLa: boolean[] = [];
  const fi: FereastraInvelis = {
    nume: () => nume, permis: () => true, confirmare: (c) => { confirmari.push(c); },
    incarcat: (n) => { nume = n; incarcatLa.push(masinaSeMisca(st)); },
    pornita: () => {}, faraPlan: () => {},
  };
  /** O publicare a sesiunii (și fără nicio schimbare: zgomotul rapoartelor și al jurnalului). */
  const schimba = (f: Partial<StareFlux>, alt: Partial<StareSesiune> = {}): void => {
    st = { ...st, ...alt, flux: { ...st.flux, ...f } };
    for (const g of [...abonati]) g();
  };
  return { s, fi, confirmari, stare: () => st, schimba, numele: () => nume, incarcatLa, abonati };
}

export async function alOmului(text = 'G54\nG0 X5\nG0 X6\n'): Promise<ProgramIncarcat> {
  const r = await incarcaProgram(oct(text), { sursa: 'fisier' });
  assert.ok(r.ok);
  if (!r.ok) throw new Error('program');
  return r.program;
}

/** O citire ținută la poartă, cum ar fi a unui fișier mare: extensia trimite, iar programul se citește abia la `elibereaza`. */
export function tinuta(text: string) {
  let elibereaza!: () => void;
  const tinut = new Promise<void>((r) => { elibereaza = r; });
  return { date: async () => { await tinut; return oct(text); }, elibereaza };
}

export const clipa = (ms = 10): Promise<void> => new Promise((r) => { setTimeout(r, ms); });
