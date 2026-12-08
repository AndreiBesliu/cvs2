import { FieldPath, Timestamp, type Firestore, type QueryDocumentSnapshot } from 'firebase-admin/firestore';
import { CALE_CATALOG, catalogDin, type Abonament } from '../../../shared/abonamente.ts';
import { COLECTIE_CONTURI } from '../../../shared/conturiPlan.ts';
import { ziuaLocala } from '../../../shared/utilizareZi.ts';
import { COLECTIE_VENITURI_ZI, sumeVenituri, ZILE_PASTRARE_VENITURI } from '../../../shared/venituri.ts';
import { abonamentDinDocument } from '../conturi/drept.ts';
import { instantaDinProiect, type Instanta } from '../instanta.ts';

/**
 * Jobul de noapte al veniturilor (ADR 0400 §E 13, felia 29.A↑f-1): citește abonamentele ținute în conturi (scrise de webhook)
 * și catalogul unic, apoi scrie sumele (`sumeVenituri`) în `venituriZi/{zi}`, ziua rulării în fusul României, scrisă din nou
 * întreagă la o rulare repetată. Fără conturi în sume (doar numere), deci se țin `ZILE_PASTRARE_VENITURI` (TTL). Conturile se
 * citesc pe pagini, doar câmpul `abonament`; un abonament fără forma lui se sare, numărat. Nicio cerere spre Stripe.
 */

export const NUME_JOB_VENITURI = 'agregaVenituri';
/** Câte conturi pe pagină. */
export const PAGINA_CONTURI = 500;

const ZI_MS = 86_400_000;

export async function agregaVenituri(db: Firestore, acum: Date, instanta: Instanta = instantaDinProiect()): Promise<Readonly<Record<string, unknown>>> {
  const k = await db.collection(CALE_CATALOG.colectie).doc(CALE_CATALOG.id).get();
  const catalog = k.exists ? catalogDin(k.data()) : null;
  const abonamente: Abonament[] = [];
  let conturi = 0;
  let sarite = 0;
  let dupa: QueryDocumentSnapshot | null = null;
  for (;;) {
    let q = db.collection(COLECTIE_CONTURI).select('abonament').orderBy(FieldPath.documentId()).limit(PAGINA_CONTURI);
    if (dupa) q = q.startAfter(dupa);
    const pagina = await q.get();
    for (const d of pagina.docs) {
      conturi++;
      const x: unknown = d.get('abonament');
      if (x === undefined || x === null) continue;
      const a = abonamentDinDocument(x);
      if (a) abonamente.push(a);
      else sarite++;
    }
    if (pagina.size < PAGINA_CONTURI) break;
    dupa = pagina.docs[pagina.docs.length - 1] ?? null;
  }
  const zi = ziuaLocala(acum.getTime());
  const sume = sumeVenituri(abonamente, catalog);
  await db.collection(COLECTIE_VENITURI_ZI).doc(zi).set({
    schema: 1, zi, ...sume, sarite, catalog: catalog?.versiune ?? null, mod: instanta === 'live' ? 'live' : 'test',
    // Numele nivelurilor, pentru fila Venituri (cine o citește nu citește catalogul, închis clientului).
    numeNiveluri: Object.fromEntries((catalog?.niveluri ?? []).map((n) => [n.id, { ro: n.nume.ro, en: n.nume.en }])),
    // Ordinea catalogului, scrisă explicit: ordinea cheilor unei hărți citite din Firestore nu e garantată (29.A↑f-4).
    ordineNiveluri: Object.keys(sume.peNivel),
    calculatLa: Timestamp.fromDate(acum), expiraLa: Timestamp.fromMillis(acum.getTime() + ZILE_PASTRARE_VENITURI * ZI_MS),
  });
  return { zi, conturi, abonamente: abonamente.length, sarite, mrr: sume.mrr };
}
