import { createHash } from 'node:crypto';
import { Timestamp, type Firestore } from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';
import { abonamentExistent, CALE_CATALOG, catalogDin } from '../../../shared/abonamente.ts';
import type { RaspunsReducereCont } from '../../../shared/abonamenteCatalog.ts';
import { COLECTIE_CONTURI } from '../../../shared/conturiPlan.ts';
import { motivReducereCont, reducereTinuta, type MotivReducereCont } from '../../../shared/reducereCont.ts';
import { scrieAudit } from '../audit.ts';
import { abonamentDinDocument } from '../conturi/drept.ts';
import { drepturiIn } from '../personal/drepturi.ts';

/**
 * Reducerea pusă de owner pe abonamentul unui cont, din fila Utilizatori (ADR 0400 §G 22, Q10 a; felia 29.A↑f-6): cine scrie
 * catalogul (`abonamente.administreaza`) pune pe abonamentul din Stripe cuponul unei reduceri din catalog, sau îl scoate.
 * Contul nu se scrie aici: Stripe trimite evenimentul abonamentului, iar webhook-ul ține reducerea în `abonament.reducere`,
 * ca restul abonamentului. Cheia de idempotență poartă seria cererilor contului (`stripe.serieReducere`, crescută într-o
 * tranzacție), deci o reducere pusă, scoasă și pusă din nou nu primește răspunsul vechi al Stripe; o cerere repetată după
 * un răspuns pierdut pune același cupon încă o dată, fără rău. Auditul se scrie după ce Stripe a primit cererea.
 */

/** Ce face serverul în Stripe pentru reducerea unui cont: cuponul pus pe abonament (`discounts`), sau scos (`null`). */
export interface PortStripeReducereCont {
  cuponAbonament(abonament: string, cupon: string | null, cheie: string): Promise<void>;
}

const MESAJ: Readonly<Record<MotivReducereCont, string>> = {
  necunoscuta: 'reducerea nu e în catalog',
  oprita: 'reducerea e oprită',
  'fara-stripe': 'reducerea nu e încă în Stripe',
  'alt-nivel': 'reducerea nu merge pe nivelul abonamentului',
  expirata: 'reducerea a expirat',
};

const cheie = (x: unknown): string => `cncvs2-${createHash('sha256').update(JSON.stringify(x)).digest('hex').slice(0, 40)}`;
const numarSerie = (x: unknown): number => (typeof x === 'number' && Number.isSafeInteger(x) && x >= 0 ? x : 0);

export async function reducereCont(
  db: Firestore, uid: string, cont: string, reducere: string | null, stripe: PortStripeReducereCont | null, acum: Date,
): Promise<RaspunsReducereCont> {
  const refCont = db.collection(COLECTIE_CONTURI).doc(cont);
  const pregatit = await db.runTransaction(async (tx) => {
    const eu = await drepturiIn(tx, db, uid);
    if (!eu.permisiuni.has('abonamente.administreaza')) throw new HttpsError('permission-denied', 'rolul tău nu administrează abonamentele');
    const k = await tx.get(db.collection(CALE_CATALOG.colectie).doc(CALE_CATALOG.id));
    const c = await tx.get(refCont);
    if (!c.exists) throw new HttpsError('not-found', 'contul nu există');
    const abonament = abonamentDinDocument(c.get('abonament'));
    const idAbonament: unknown = c.get('stripe.abonament');
    if (abonament === null || typeof idAbonament !== 'string' || idAbonament === '' || !abonamentExistent(abonament)) {
      throw new HttpsError('failed-precondition', 'contul n-are un abonament în Stripe');
    }
    let cupon: string | null = null;
    if (reducere !== null) {
      const r = (k.exists ? catalogDin(k.data()) : null)?.reduceri.find((x) => x.id === reducere);
      const motiv = motivReducereCont(r, abonament.nivel, acum.getTime());
      if (motiv !== null) throw new HttpsError('failed-precondition', MESAJ[motiv]);
      cupon = r!.stripeCupon;
    }
    if (stripe === null) throw new HttpsError('unavailable', 'plata nu e pornită încă pe această instanță');
    const serie = numarSerie(c.get('stripe.serieReducere')) + 1;
    tx.update(refCont, { 'stripe.serieReducere': serie });
    return { rol: eu.rol, abonament: idAbonament, cupon, serie, inainte: reducereTinuta(c.get('abonament.reducere')) };
  });
  await stripe!.cuponAbonament(pregatit.abonament, pregatit.cupon, cheie(['reducere-cont', cont, pregatit.abonament, pregatit.cupon, pregatit.serie]));
  await db.runTransaction(async (tx) => {
    scrieAudit(tx, db, {
      cand: Timestamp.fromDate(acum), cine: uid, rol: pregatit.rol, actiune: 'abonamente.reducere-cont',
      tinta: `${COLECTIE_CONTURI}/${cont}`, inainte: pregatit.inainte, dupa: reducere,
    });
  });
  return { ok: true, trimisa: true };
}
