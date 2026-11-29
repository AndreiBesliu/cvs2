import { Timestamp, type Firestore, type Transaction } from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';
import { capabilitatiPlan } from '../../../shared/conturi.ts';
import { COLECTIE_CONTURI, planEfectiv } from '../../../shared/conturiPlan.ts';
import {
  cererePreferinteDin, cerereSetariAplicatieDin, COLECTIE_PREFERINTE, type CheiePreferinte, type RaspunsCitestePreferinte, type RaspunsScriePreferinte,
} from '../../../shared/preferinte.ts';
import {
  aceleasiSetariAplicatie, CALE_SETARI_APLICATIE, setariAplicatieDin, type RaspunsSetariAplicatie, type SetariAplicatie,
} from '../../../shared/setariAplicatie.ts';
import { scrieAudit } from '../audit.ts';
import { logServerError } from '../erori/jurnal.ts';
import { drepturiIn } from '../personal/drepturi.ts';

/**
 * Setările aplicației în cont (ADR 0330, întrebarea 14a, felia 10.4↑g): callable-ul `preferinte`. Fiecare grup de setări e
 * un document `conturi/{uid}/preferinte/{cheie}`, cu JSON-ul lui (neatins: serverul nu-i judecă conținutul, doar forma și
 * plafonul) și versiunea lui, crescută la fiecare scriere. Scrierea cere capabilitatea `cloud` a planului și versiunea
 * văzută (altfel ciocnire, cu ce e în cont); citirea, doar contul. Documentul e închis clientului: nicio regulă nu-l
 * deschide. Fără audit: sunt datele omului, nu acțiuni ale echipei.
 *
 * Setările aplicației hotărâte de owner (felia 10.4↑l; `setari/aplicatie`: pragul de zoom al cotelor) trec tot pe aici:
 * citirea le întoarce oricui are contul deschis (editorul nu citește Firestore), iar owner-ul le scrie cu acțiunea
 * `aplicatie`, pe versiunea văzută, cu auditul în aceeași tranzacție.
 */

const intreg = (x: unknown): number => (typeof x === 'number' && Number.isSafeInteger(x) && x >= 0 ? x : 0);

/** Ce e în cont: versiunea și JSON-ul (un document lipsă sau stricat: versiunea 0, fără text). */
function inCont(date: Record<string, unknown> | undefined): { readonly versiune: number; readonly json: string | null } {
  const versiune = intreg(date?.['versiune']), json = date?.['json'];
  return versiune > 0 && typeof json === 'string' ? { versiune, json } : { versiune: 0, json: null };
}

const ref = (db: Firestore, uid: string, cheie: CheiePreferinte) =>
  db.collection(COLECTIE_CONTURI).doc(uid).collection(COLECTIE_PREFERINTE).doc(cheie);
const refAplicatie = (db: Firestore) => db.collection(CALE_SETARI_APLICATIE.colectie).doc(CALE_SETARI_APLICATIE.id);

/** Contul omului și dreptul lui de a scrie (capabilitatea `cloud`, din planul efectiv, ca la deschiderea contului). */
async function poateScrie(tx: Transaction, db: Firestore, uid: string, acum: number): Promise<boolean> {
  const drepturi = await drepturiIn(tx, db, uid);
  const c = await tx.get(db.collection(COLECTIE_CONTURI).doc(uid));
  if (!c.exists) throw new HttpsError('failed-precondition', 'contul nu e deschis încă; confirmă adresa');
  const proba: unknown = c.get('probaPana');
  const plan = planEfectiv(c.get('plan'), proba instanceof Timestamp ? proba.toMillis() : null, drepturi.owner || drepturi.permisiuni.size > 0, acum);
  return capabilitatiPlan(plan).includes('cloud');
}

async function citeste(db: Firestore, uid: string, cheie: CheiePreferinte, acum: number): Promise<RaspunsCitestePreferinte> {
  return db.runTransaction(async (tx) => {
    const scrie = await poateScrie(tx, db, uid, acum);
    // Setările aplicației (un document lipsă sau stricat: implicitele).
    const aplicatie = setariAplicatieDin((await tx.get(refAplicatie(db))).data()).setari;
    return { ok: true, ...inCont((await tx.get(ref(db, uid, cheie))).data()), poateScrie: scrie, aplicatie };
  }, { readOnly: true });
}

/** Owner-ul schimbă setările aplicației: pe versiunea văzută, cu auditul; aceleași valori nu scriu nimic. */
async function scrieAplicatia(db: Firestore, uid: string, cerute: SetariAplicatie, vazuta: number, acum: Date): Promise<RaspunsSetariAplicatie> {
  return db.runTransaction(async (tx) => {
    if (!(await drepturiIn(tx, db, uid)).owner) throw new HttpsError('permission-denied', 'doar owner-ul schimbă setările aplicației');
    const r = refAplicatie(db);
    const s = await tx.get(r);
    const acolo = setariAplicatieDin(s.exists ? s.data() : undefined);
    if (acolo.versiune !== vazuta) throw new HttpsError('failed-precondition', 'setările s-au schimbat de când le-ai deschis; reîncarcă fila');
    // Fără document, în vigoare sunt implicitele: aceleași valori nu scriu nimic.
    if (aceleasiSetariAplicatie(acolo.setari, cerute)) return { ok: true, schimbat: false, versiune: acolo.versiune };
    const cand = Timestamp.fromDate(acum);
    tx.set(r, { schema: 1, ...cerute, versiune: acolo.versiune + 1, modificatLa: cand, modificatDe: uid });
    scrieAudit(tx, db, {
      cand, cine: uid, rol: 'owner', actiune: 'setari.aplicatie', tinta: `${CALE_SETARI_APLICATIE.colectie}/${CALE_SETARI_APLICATIE.id}`,
      inainte: s.exists ? acolo.setari : null, dupa: cerute,
    });
    return { ok: true, schimbat: true, versiune: acolo.versiune + 1 };
  });
}

async function scrie(db: Firestore, uid: string, cheie: CheiePreferinte, vazuta: number, json: string, acum: Date): Promise<RaspunsScriePreferinte> {
  return db.runTransaction(async (tx) => {
    if (!(await poateScrie(tx, db, uid, acum.getTime()))) {
      throw new HttpsError('permission-denied', 'planul contului nu permite scrierea în cont; setările din cont se pot doar citi');
    }
    const r = ref(db, uid, cheie);
    const acolo = inCont((await tx.get(r)).data());
    if (vazuta !== acolo.versiune) return { ok: true, stare: 'conflict', ...acolo };
    const versiune = acolo.versiune + 1;
    tx.set(r, { versiune, json, schimbatLa: Timestamp.fromDate(acum) });
    return { ok: true, stare: 'scrisa', versiune };
  });
}

/**
 * Callable-ul `preferinte`: `{ actiune: 'citeste', cheie }`, `{ actiune: 'scrie', cheie, vazuta, json }` sau, de la owner,
 * `{ actiune: 'aplicatie', setari, versiune }`; refuzurile sunt `HttpsError`-uri cu motivul.
 */
export async function trateazaPreferintele(
  db: Firestore, uid: string | null, data: unknown, acum: Date = new Date(),
): Promise<RaspunsCitestePreferinte | RaspunsScriePreferinte | RaspunsSetariAplicatie> {
  if (!uid) throw new HttpsError('unauthenticated', 'intră în cont');
  const c = cerereSetariAplicatieDin(data) ?? cererePreferinteDin(data);
  if (!c) throw new HttpsError('invalid-argument', 'cererea');
  try {
    if (c.actiune === 'aplicatie') return await scrieAplicatia(db, uid, c.setari, c.versiune, acum);
    if (c.actiune === 'citeste') return await citeste(db, uid, c.cheie, acum.getTime());
    return await scrie(db, uid, c.cheie, c.vazuta, c.json, acum);
  } catch (e) {
    if (e instanceof HttpsError) throw e;
    await logServerError('callable:preferinte', e, { uid, actiune: c.actiune }, db, acum);
    throw new HttpsError('internal', 'acțiunea n-a reușit; eroarea e în jurnal');
  }
}
