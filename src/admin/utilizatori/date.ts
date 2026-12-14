/**
 * Fila Utilizatori (ADR 0116 §19), partea pură: documentele `conturi/{uid}` citite prin reguli devin rânduri (ce lipsește e
 * necunoscut, nu inventat), cu planul de arătat la ora citirii și planul văzut, trimis înapoi la o schimbare. Din 29.A↑f-5
 * (ADR 0400 §G 22), și abonamentul ținut de webhook, cu dreptul de abonament calculat de server.
 */
import { abonamentDin, type Abonament } from '../../../shared/abonamente.ts';
import { dreptBun, type Plan } from '../../../shared/conturi.ts';
import { reducereTinuta } from '../../../shared/reducereCont.ts';
import { estePlanTinut, planEfectiv, type PlanTinut, type PlanVazut } from '../../../shared/conturiPlan.ts';
import { dataDin } from '../erori/date.ts';

/** Câte conturi aduce lista, cele mai noi întâi (căutarea pe server vine în 14.D↑). */
export const PLAFON_LISTA_CONTURI = 100;

export interface ContClient {
  readonly uid: string;
  readonly email: string | null;
  readonly nume: string | null;
  readonly creatLa: Date | null;
  readonly ultimaLogare: Date | null;
  /** Planul ținut; null = o valoare pe care pagina n-o cunoaște. */
  readonly plan: PlanTinut | null;
  readonly probaPana: Date | null;
  /** Personalul are tot (ADR 0116 §7), după ultimul drept calculat de server. */
  readonly personal: boolean;
  /** Planul ținut și sfârșitul probei, cum le-a văzut pagina (serverul refuză o schimbare pe un plan vechi). */
  readonly vazut: PlanVazut;
  /** Când a fost despărțită utilizarea lui de cont (ADR 0262, felia A.11e); null: nedespărțită. */
  readonly disociatLa: Date | null;
  /** Abonamentul ținut de webhook (ADR 0400 §B 5), sau null fără unul (ori cu o formă stricată). */
  readonly abonament: Abonament | null;
  /**
   * Abonamentul din ultimul drept calculat de server (nivelul și capătul, cu grația), sau null dacă dreptul nu e abonament.
   * Pagina nu ghicește dacă abonamentul ține: n-are catalogul și grația, deci se ia judecata serverului (`planCuAbonament`).
   */
  readonly dreptAbonament: { readonly nivel: string; readonly pana: number } | null;
  /**
   * Reducerea de pe abonament, cum a ținut-o webhook-ul (ADR 0400 §G 22, felia 29.A↑f-6): id-ul ei din catalog,
   * `REDUCERE_ALTA` pentru un cupon din afara catalogului, sau null.
   */
  readonly reducere: string | null;
}

type Date_ = Readonly<Record<string, unknown>>;

const obiectSau = (x: unknown): Date_ => (typeof x === 'object' && x !== null && !Array.isArray(x) ? x as Date_ : {});
const text = (x: unknown): string | null => (typeof x === 'string' && x !== '' ? x : null);

export function contDin(uid: string, d: Date_): ContClient {
  const plan = d['plan'];
  const probaPana = dataDin(d['probaPana']);
  const drept = d['drept'];
  const bun = dreptBun(drept);
  return {
    uid, email: text(d['email']), nume: text(d['nume']), creatLa: dataDin(d['creatLa']), ultimaLogare: dataDin(d['ultimaLogare']),
    plan: estePlanTinut(plan) ? plan : null, probaPana, personal: bun && drept.plan === 'personal',
    vazut: { plan: typeof plan === 'string' ? plan : null, probaPana: probaPana?.getTime() ?? null },
    disociatLa: dataDin(d['disociatLa']),
    abonament: abonamentDin(d['abonament']),
    // `dreptBun` cere nivelul și capătul la un drept de abonament.
    reducere: reducereTinuta(obiectSau(d['abonament'])['reducere']),
    dreptAbonament: bun && drept.plan === 'abonament' && drept.nivel !== undefined && drept.pana !== null ? { nivel: drept.nivel, pana: drept.pana } : null,
  };
}

/**
 * Planul de arătat acum, în ordinea serverului (ADR 0400 §C 7): personalul, apoi dezactivatul, apoi abonamentul cât dreptul
 * de abonament al serverului nu s-a terminat, apoi cel efectiv din planul ținut (o probă trecută e expirată).
 */
export function planAfisat(c: ContClient, acum: number): Plan {
  if (c.personal) return 'personal';
  if (c.plan !== 'dezactivat' && c.dreptAbonament !== null && acum < c.dreptAbonament.pana) return 'abonament';
  return planEfectiv(c.plan, c.probaPana?.getTime() ?? null, false, acum);
}
