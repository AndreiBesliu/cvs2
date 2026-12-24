import type { StareMasina } from '../../extensii/api.ts';
import { semnal } from '../ui/CipuriVedere.tsx';

/**
 * O lucrare pornită și neterminată pe mașină (ADR 0132 §6): o scrie fereastra Mașina, din sesiune, iar carcasa o citește, ca
 * „Reîncarcă” (versiunea nouă) să aștepte sfârșitul lucrării. În pornire stă doar semnalul, nu senderul; până la prima
 * deschidere a Mașinii nu există sesiune, deci nici lucrare.
 */
export const lucrarePornita = semnal(false);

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
  /** `extensie`: numele, de arătat; `id`: identitatea ei (implicit numele), după care se judecă „aceeași extensie”. */
  incarca(nume: string, octeti: Uint8Array, extensie: string, id?: string): Promise<RezultatMasina>;
  /** `extensie`: numele, de arătat; `id`: identitatea ei (implicit numele), după care se judecă anularea cererii. */
  porneste(extensie: string, id?: string): Promise<RezultatMasina>;
  reia(extensie: string, id?: string): Promise<RezultatMasina>;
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
