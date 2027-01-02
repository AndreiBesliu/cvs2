import type { StareMasina } from '../../extensii/api.ts';
import { semnal } from '../ui/CipuriVedere.tsx';

/**
 * O lucrare pornită și neterminată pe mașină (ADR 0132 §6): o scrie fereastra Mașina, din sesiune, iar carcasa o citește, ca
 * „Reîncarcă” (versiunea nouă) să aștepte sfârșitul lucrării. În pornire stă doar semnalul, nu senderul; până la prima
 * deschidere a Mașinii nu există sesiune, deci nici lucrare.
 */
export const lucrarePornita = semnal(false);

/**
 * Cum ajunge la om ce face o extensie în interfață (ADR 0154, poarta extensiilor, felia 3.Bu-9): `fa` schimbă fereastra sau
 * deschide dialogul (pe loc cât mașina stă, altfel la clicul omului pe banda extensiilor); `renunta` (dacă cine a cerut așteaptă un
 * răspuns), când cererea nu mai așteaptă (înlocuită, „Renunță”, extensia oprită), îi răspunde „renunțat”. Carcasa face prin ea, nu direct,
 * orice schimbare cerută de o extensie. `inBanda` (felia 3.Bu-12): în bandă oricum, și cu mașina oprită (piesele cerute de om,
 * sosite cât e deschis un dialog, nu se pierd).
 *
 * Regula drumurilor cu așteptări (felia 3.Bu-14): `fa` primește `deOm`, adevărat când ușa a deschis-o clicul omului pe bandă cu
 * mașina în mișcare (felia 3.Bu-15), fals când s-a deschis pe loc ori la un clic dat cu mașina oprită. O cerere care, după ușă,
 * mai așteaptă ceva (citirea datelor, verificarea lor) trece pasul următor tot prin ușă, cu `deOm` de la pasul dinainte: adevărat,
 * pasul merge pe loc (omul a cerut-o peste mișcare); fals, poarta întreabă din nou, deci cu mașina pornită între timp pasul
 * așteaptă în bandă, până la clicul omului. Judecata e sincronă cu pasul: nimic nu se strecoară între ele.
 */
export type PoartaUi = (fa: (deOm: boolean) => void, renunta?: () => void, inBanda?: boolean, deOm?: boolean) => void;

/** Starea mașinii, cum o vede o extensie (ADR 0160 §B): forma din `HostApi`, fără poziție, jurnal sau setări. */
export type StareMasinaExtensie = StareMasina;
/** Răspunsul ferestrei Mașina; un refuz e codul lui (`neconectat`, `renuntat`…), fără prefixul serviciului. */
export type RezultatMasina = { readonly ok: true; readonly rezultat: unknown } | { readonly ok: false; readonly cod: string };
/**
 * Ce dă fereastra Mașina gazdei extensiilor (ADR 0160 §B, §E): senderul paginii, cu regulile lui. `extensie` e numele care
 * apare omului (în confirmare, lângă program); `id`, identitatea ei, după care se judecă „aceeași extensie” și anularea.
 * Pornirea și reluarea întreabă omul; `anuleaza` închide, ca „Nu”, întrebarea unei extensii oprite, judecată după id, iar
 * încărcările ei încă pe drum se termină refuzate, fără fereastră și fără program pus (fără id: oricare, cât fereastra Mașina se
 * demontează; felia 3.Bu-4). `motivCitire` și `citesteSetari` sunt ale
 * aplicației (Setări › Mașina mea, ADR 0295 §6): serviciul extensiilor nu le dă mai departe.
 */
export interface MasinaPentruExtensii {
  stare(): StareMasinaExtensie;
  aboneaza(f: () => void): () => void;
  /**
   * Mașina se mișcă acum (ADR 0154, poarta extensiilor, felia 3.Bu-9): o lucrare pornită și neterminată (și în pauză, la o
   * oprire M0 / M1, la golire și la M6), o procedură a omului (palparea, zero-ul, WCS-ul), o comandă în drum sau un raport de
   * mișcare (jog-ul, homing-ul). Citit direct din sesiune, în clipa întrebării.
   */
  seMisca(): boolean;
  /**
   * `extensie`: numele, de arătat; `id`: identitatea ei (implicit numele), după care se judecă „aceeași extensie”; `poarta`: cum
   * ajunge la om confirmarea înlocuirii (implicit pe loc). `date`: octeții programului, ori citirea lor, făcută abia când e nevoie
   * de ei (după judecata porții; peste un alt program, la clicul omului; felia 3.Bu-12). Cât mașina se mișcă, un program pus
   * într-un sender gol nu se citește (`in-miscare`).
   */
  incarca(nume: string, date: Uint8Array | (() => Promise<Uint8Array>), extensie: string, id?: string, poarta?: PoartaUi): Promise<RezultatMasina>;
  /**
   * `extensie`: numele, de arătat; `id`: identitatea ei (implicit numele), după care se judecă anularea cererii; `poarta`: cum
   * ajunge la om confirmarea (implicit pe loc).
   */
  porneste(extensie: string, id?: string, poarta?: PoartaUi): Promise<RezultatMasina>;
  reia(extensie: string, id?: string, poarta?: PoartaUi): Promise<RezultatMasina>;
  pauza(): RezultatMasina;
  opreste(): RezultatMasina;
  /**
   * Închide, ca „Nu”, cererea extensiei cu `id` (oprită), judecată după id, nu după nume; încărcările ei începute înainte (încă
   * la citirea programului) se termină refuzate (`renuntat`). Verificarea omului la Pornește rămâne. Fără `id`, oricare
   * (fereastra Mașina se demontează).
   */
  anuleaza(id?: string): void;
  /** De ce nu se pot citi acum setările controlerului (null: se pot). */
  motivCitire(): string | null;
  /** Citește `$$` de la controler: rezultatul e textul liniilor `$N=…`, un rând pe setare; doar citire. */
  citesteSetari(): Promise<RezultatMasina>;
}
/** Învelișul ferestrei Mașina, pus cât e montată; până la prima ei deschidere, null. */
export const masinaPentruExtensii = semnal<MasinaPentruExtensii | null>(null);
/**
 * Ușa porții extensiilor pentru lucrările trimise de aplicația care a deschis fila (protocolul „cvs2-lucrare”, ADR 0126; felia
 * 3.Bu-11): cât mașina se mișcă, dialogul primirii nu se deschide singur, ci lucrarea așteaptă în banda extensiilor. O pune
 * modulul extensiilor cât e montat; până atunci, null (dialogul se deschide ca înainte). `deLa`: aplicația, cu numele ei.
 */
export const usaPrimirii = semnal<((deLa: { readonly id: string; readonly nume: string }) => PoartaUi) | null>(null);
