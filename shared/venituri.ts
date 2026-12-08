import type { Abonament, Catalog } from './abonamente.ts';

/**
 * Sumele filei Venituri (ADR 0400 §E 13, felia 29.A↑f-1), comune serverului (jobul de noapte le scrie în `venituriZi/{zi}`) și
 * adminului (le citește). Pure: din abonamentele ținute în conturi (scrise de webhook) și din catalogul unic, nu din Stripe.
 *
 * - **MRR** (cenți EUR pe lună): abonamentele active, și cele anulate la capăt (plătite până atunci); prețul e cel din catalog
 *   pentru nivelul și perioada lor, anualul împărțit la 12. Sumele se țin în douăsprezecimi și se rotunjesc o singură dată, la
 *   capăt. Un abonat cu un preț vechi (Q8 a: își păstrează prețul la o schimbare) e socotit la prețul de acum: MRR-ul e al
 *   catalogului, nu al facturilor.
 * - **ARPU**: MRR / plătitori (abonamentele active), 0 fără plătitori.
 * - În probă, cu plata eșuată (cu grația, `past_due`, sau după ea, `unpaid`) și încheiate (anulate, neterminate, oprite,
 *   necunoscute): numărate, fără bani în MRR.
 * - Un nivel din afara catalogului (scos între timp, sau fără catalog): numărat în `necunoscute`, fără preț și fără rând.
 */

export const COLECTIE_VENITURI_ZI = 'venituriZi';
/** Cât se țin sumele unei zile (TTL pe `expiraLa`): fără conturi în ele, deci se pot ține doi ani, ca la utilizare. */
export const ZILE_PASTRARE_VENITURI = 730;

export type SumeNivel = {
  readonly activi: number;
  readonly inProba: number;
  readonly esuate: number;
  readonly anulateLaCapat: number;
  /** Câte dintre cele active sunt pe lună, câte pe an. */
  readonly lunar: number;
  readonly anual: number;
  readonly mrr: number;
};

export type SumeVenituri = {
  readonly mrr: number;
  readonly arpu: number;
  readonly platitori: number;
  readonly inProba: number;
  readonly esuate: number;
  readonly anulateLaCapat: number;
  readonly incheiate: number;
  readonly necunoscute: number;
  /** Pe nivelurile catalogului, în ordinea lor (și cele ascunse: au abonați). */
  readonly peNivel: Readonly<Record<string, SumeNivel>>;
};

type NivelMutabil = { activi: number; inProba: number; esuate: number; anulateLaCapat: number; lunar: number; anual: number; douasprezecimi: number };

export function sumeVenituri(abonamente: readonly Abonament[], catalog: Catalog | null): SumeVenituri {
  const niveluri = [...(catalog?.niveluri ?? [])].sort((a, b) => a.ordine - b.ordine || (a.id < b.id ? -1 : 1));
  const pe = new Map<string, NivelMutabil>(niveluri.map((n) => [n.id, { activi: 0, inProba: 0, esuate: 0, anulateLaCapat: 0, lunar: 0, anual: 0, douasprezecimi: 0 }]));
  let platitori = 0;
  let inProba = 0;
  let esuate = 0;
  let anulateLaCapat = 0;
  let incheiate = 0;
  let necunoscute = 0;
  let douasprezecimi = 0;
  for (const a of abonamente) {
    const n = niveluri.find((x) => x.id === a.nivel);
    const s = pe.get(a.nivel);
    if (n === undefined || s === undefined) {
      necunoscute++;
      continue;
    }
    switch (a.stare) {
      case 'active': {
        const d = a.perioada === 'luna' ? n.preturi.luna.suma * 12 : n.preturi.an.suma;
        s.activi++;
        if (a.perioada === 'luna') s.lunar++;
        else s.anual++;
        s.douasprezecimi += d;
        douasprezecimi += d;
        platitori++;
        if (a.anulatLaCapat) {
          s.anulateLaCapat++;
          anulateLaCapat++;
        }
        break;
      }
      case 'trialing':
        s.inProba++;
        inProba++;
        break;
      case 'past_due':
      case 'unpaid':
        s.esuate++;
        esuate++;
        break;
      default:
        incheiate++;
    }
  }
  const peNivel: Record<string, SumeNivel> = {};
  for (const n of niveluri) {
    const { douasprezecimi: d, ...rest } = pe.get(n.id)!;
    peNivel[n.id] = { ...rest, mrr: Math.round(d / 12) };
  }
  return {
    mrr: Math.round(douasprezecimi / 12),
    arpu: platitori === 0 ? 0 : Math.round(douasprezecimi / 12 / platitori),
    platitori, inProba, esuate, anulateLaCapat, incheiate, necunoscute, peNivel,
  };
}
