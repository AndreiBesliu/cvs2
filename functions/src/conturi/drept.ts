import { Timestamp, type DocumentSnapshot, type Firestore, type Transaction } from 'firebase-admin/firestore';
import { abonamentDin, CALE_CATALOG, catalogDin, dreptCalculat, planCuAbonament, zileGratieDin, type Abonament, type Catalog } from '../../../shared/abonamente.ts';
import type { Drept } from '../../../shared/conturi.ts';
import { CALE_SETARI, setariDin } from '../../../shared/conturiPlan.ts';

/**
 * Dreptul unui cont, calculat într-un singur loc pe server (ADR 0116 §6, ADR 0400 §C): planul ținut, proba, personalul și
 * abonamentul din `conturi/{uid}.abonament`, cu capabilitățile nivelului din catalogul instanței și grația din setări. Îl
 * folosesc deschiderea contului, fila Utilizatori și scrierile în cont (frezele, preferințele), ca un abonat Hobby să nu
 * primească `cloud` pe nicio cale. Un catalog lipsă sau stricat nu dă niciun nivel (abonamentul nu ține).
 */

const GOL: Catalog = { versiune: 0, niveluri: [], reduceri: [] };

const ms = (x: unknown): number | null => (x instanceof Timestamp ? x.toMillis() : typeof x === 'number' && Number.isFinite(x) ? x : null);

/** Abonamentul din document, cu timpii Firestore aduși la ms. */
export function abonamentDinDocument(x: unknown): Abonament | null {
  if (typeof x !== 'object' || x === null || Array.isArray(x)) return null;
  const d = x as Record<string, unknown>;
  return abonamentDin({ ...d, perioadaDe: ms(d['perioadaDe']), perioadaPana: ms(d['perioadaPana']) });
}

/** Ce citește calculul din contul omului (un cont nou nu e încă în bază). */
export type ContPlan = { readonly tinut: unknown; readonly probaPana: number | null; readonly abonament: unknown };

export const contPlanDin = (c: DocumentSnapshot): ContPlan => ({ tinut: c.get('plan'), probaPana: ms(c.get('probaPana')), abonament: c.get('abonament') });

/** Setările și catalogul, citite în tranzacție (înaintea oricărei scrieri, cum cere Firestore). */
export type Context = { readonly zileOffline: number; readonly zileGratie: number; readonly catalog: Catalog };

export async function contextDrept(tx: Transaction, db: Firestore): Promise<Context> {
  const s = await tx.get(db.collection(CALE_SETARI.colectie).doc(CALE_SETARI.id));
  const k = await tx.get(db.collection(CALE_CATALOG.colectie).doc(CALE_CATALOG.id));
  const setari = s.exists ? s.data() : undefined;
  return { zileOffline: setariDin(setari).zileOffline, zileGratie: zileGratieDin(setari), catalog: (k.exists ? catalogDin(k.data()) : null) ?? GOL };
}

export function dreptulContului(c: ContPlan, personal: boolean, ctx: Context, acum: number): Drept {
  const p = planCuAbonament({
    tinut: c.tinut, probaPana: c.probaPana, personal, abonament: abonamentDinDocument(c.abonament), catalog: ctx.catalog,
    zileGratie: ctx.zileGratie, acum,
  });
  return dreptCalculat(p, ctx.zileOffline, acum);
}
