import { FieldValue, Timestamp, type Firestore } from 'firebase-admin/firestore';
import { COLECTIE_CURATARE_PROIECTE, PREFIX_STORAGE_PROIECTE, ZILE_COS_CONT, esteSha } from '../../../shared/proiecteCont.ts';
import { logServerError } from '../erori/jurnal.ts';
import type { Fisiere } from '../fisiere.ts';
import { caleLista, colFisiere, colProiecte, colUrcari, intreg, ms, octetiListe, refCuratare, refSincron, stergePartileUrcarii, type ListaUrcare } from './actiuni.ts';

/**
 * Curățarea de noapte a proiectelor din cont (ADR 0371 §2, felia 15.C↑e-2). Ia conturile din `curatareProiecte` cu `dupa`
 * trecut și, pe fiecare:
 *
 *  1. scoate proiectele din coș mai vechi de `ZILE_COS_CONT` zile și urcările expirate, cu părțile lor (afară de ale fișierelor
 *     puse deja în cont); listele lor nenumite pleacă la pasul 4;
 *  2. face un **instantaneu** (o tranzacție doar de citire): proiectele rămase (cu listele versiunilor lor), urcările încă
 *     valabile (cu listele lor) și `nrUrcari`; un fișier se mai folosește dacă îl numește una dintre aceste liste;
 *  3. scoate documentele fișierelor nefolosite, în loturi, fiecare într-o tranzacție care întâi verifică `nrUrcari`: o urcare
 *     începută după instantaneu poate numi un fișier pe care instantaneul îl vede nefolosit, deci contul se lasă pe a doua
 *     zi (marcajul rămâne); spațiul folosit scade cu mărimea lor;
 *  4. scoate din Storage, sub `proiecte/{uid}/`, ce nu mai e numit: listele altor urcări decât ale versiunilor păstrate și ale
 *     urcărilor valabile, părțile altor fișiere decât cele din cont (la prefixul lor) și ale urcărilor valabile; doar
 *     obiectele mai vechi decât instantaneul (unul scris după el poate fi al unei urcări noi);
 *  5. pune `deMaturat` pe fals și marcajul la următorul lucru (un proiect din coș, o urcare care expiră) sau îl scoate.
 *
 * Nu șterge nimic când nu e sigur: cu o listă de versiune lipsă din Storage, niciun fișier al contului nu se scoate (eroarea
 * trece în jurnal), iar urcările și obiectele nenumite pleacă la fel.
 */

const ZI_MS = 24 * 60 * 60 * 1000;
const LOT = 400;

/** Rezultatul: conturile curățate, cele lăsate pe a doua zi, proiectele, fișierele și octeții scoși. */
export type RezultatCuratare = {
  readonly conturi: number; readonly oprite: number; readonly proiecte: number; readonly fisiere: number; readonly octeti: number;
  /** Conturile cu o listă de versiune lipsă din Storage (fișierele lor nu se scot; Diagnoza le arată). */
  readonly faraLista: number;
};

/** Cârligul probelor: rulat chiar după instantaneul fiecărui cont. */
export type CarligeCuratare = {
  readonly dupaInstantaneu?: (uid: string) => Promise<void>;
  readonly dupaExpirate?: (uid: string) => Promise<void>;
  /** Cât ține pasul 1 cel mult pe părțile urcărilor din `scoase`, pe un cont (implicit 60 s). */
  readonly bugetScoaseMs?: number;
};

/** Pasul 1 nu poate ține jobul (540 s) pe un singur cont. */
const BUGET_SCOASE_MS = 60 * 1000;

class Oprit extends Error {}

/** Cele `n` niveluri ale căii unui obiect de sub `proiecte/{uid}/`. */
const nivele = (nume: string, uid: string): string[] => nume.slice(`${PREFIX_STORAGE_PROIECTE}/${uid}/`.length).split('/');

async function curataCont(
  db: Firestore, f: Fisiere, uid: string, acum: number, c: CarligeCuratare, vazut: { faraLista: boolean },
): Promise<{ proiecte: number; fisiere: number; octeti: number }> {
  // 1. Coșul vechi și urcările expirate.
  const cos = await colProiecte(db, uid).where('stersLa', '<=', Timestamp.fromMillis(acum - ZILE_COS_CONT * ZI_MS)).get();
  for (const d of cos.docs) {
    await db.runTransaction(async (tx) => {
      const p = await tx.get(d.ref);
      const sters = p.get('stersLa');
      if (!p.exists || !(sters instanceof Timestamp) || sters.toMillis() > acum - ZILE_COS_CONT * ZI_MS) return;
      tx.delete(d.ref);
      const liste = octetiListe((p.get('versiuni') as unknown[] | undefined) ?? []);
      tx.set(refSincron(db, uid), { deMaturat: true, folosit: FieldValue.increment(-liste) }, { merge: true });
    });
  }
  const expirate = (await colUrcari(db, uid).get()).docs.filter((u) => intreg(u.get('expira')) < acum);
  await c.dupaExpirate?.(uid);
  // Intră întâi în `scoase` (o cădere între pași nu le pierde), apoi pleacă documentele, apoi părțile: acum, nu la pasul 4, pe
  // care o urcare nouă îl poate opri. La fel și ce a lăsat `incepe` peste bugetul lui (fără garda numărului urcărilor: documentul
  // urcării e șters, deci nu mai pune fișiere).
  if (expirate.length > 0) {
    await refCuratare(db, uid).set({ scoase: FieldValue.arrayUnion(...expirate.map((u) => u.id)) }, { merge: true });
    for (const u of expirate) await u.ref.delete();
  }
  const scoase = ((await refCuratare(db, uid).get()).get('scoase') ?? []) as string[];
  const pana = Date.now() + (c.bugetScoaseMs ?? BUGET_SCOASE_MS);
  for (const id of scoase) {
    if ((await colUrcari(db, uid).doc(id).get()).exists) continue;
    // Fără listă: în `scoase` ajunge și o urcare încheiată între timp (o parte întârziată, o expirare în cursă cu `incheie`),
    // iar lista ei e a versiunii. Listele nenumite pleacă la pasul 4.
    if (await stergePartileUrcarii(db, f, uid, id, pana, false)) await refCuratare(db, uid).set({ scoase: FieldValue.arrayRemove(id) }, { merge: true });
  }

  // 2. Instantaneul.
  const inst = await db.runTransaction(async (tx) => {
    const s = await tx.get(refSincron(db, uid));
    const proiecte = await tx.get(colProiecte(db, uid));
    const urcari = await tx.get(colUrcari(db, uid));
    const marcaj = await tx.get(refCuratare(db, uid));
    return { cereri: intreg(marcaj.get('cereri')), nrUrcari: intreg(s.get('nrUrcari')), proiecte: proiecte.docs, urcari: urcari.docs.filter((u) => intreg(u.get('expira')) >= acum) };
  }, { readOnly: true });
  const momentInst = Date.now();
  await c.dupaInstantaneu?.(uid);
  const listeVersiuni = new Set<string>();
  for (const p of inst.proiecte) {
    const v = p.get('versiuni');
    if (Array.isArray(v)) for (const x of v) if (typeof (x as Record<string, unknown>)?.['lista'] === 'string') listeVersiuni.add((x as Record<string, string>)['lista']!);
  }
  const urcariValabile = new Set(inst.urcari.map((u) => u.id));
  const folosite = new Set<string>();
  for (const id of [...listeVersiuni, ...urcariValabile]) {
    const brut = await f.citeste(caleLista(uid, id));
    if (brut === null) {
      // O urcare valabilă își scrie lista înaintea documentului; una de versiune nu poate lipsi.
      if (urcariValabile.has(id)) continue;
      // Nu se știe ce folosește versiunea, deci niciun fișier nu se scoate; restul curățării merge mai departe.
      vazut.faraLista = true;
      await logServerError('job:curataProiectele', new Error(`lista versiunii ${id} lipsește din Storage; fișierele contului rămân`), { uid }, db, new Date(acum));
      continue;
    }
    const l = JSON.parse(brut.toString('utf8')) as ListaUrcare;
    folosite.add(l.schelet.sha256);
    for (const r of l.resurse) folosite.add(r.sha256);
  }

  // 3. Documentele fișierelor nefolosite, cu spațiul lor; prefixele celor rămase, pentru Storage.
  const pastrate = new Set<string>();
  const deScos: { id: string; marime: number }[] = [];
  let dupa: string | null = null;
  for (;;) {
    let q = colFisiere(db, uid).orderBy('__name__').limit(1000);
    if (dupa !== null) q = q.startAfter(dupa);
    const pag = await q.get();
    for (const d of pag.docs) {
      if (vazut.faraLista || folosite.has(d.id)) pastrate.add(String(d.get('prefix')));
      else deScos.push({ id: d.id, marime: intreg(d.get('marime')) });
    }
    if (pag.docs.length < 1000) break;
    dupa = pag.docs[pag.docs.length - 1]!.id;
  }
  let fisiere = 0;
  let octeti = 0;
  for (let i = 0; i < deScos.length; i += LOT) {
    const lot = deScos.slice(i, i + LOT);
    await db.runTransaction(async (tx) => {
      const s = await tx.get(refSincron(db, uid));
      if (intreg(s.get('nrUrcari')) !== inst.nrUrcari) throw new Oprit();
      const suma = lot.reduce((a, x) => a + x.marime, 0);
      for (const x of lot) tx.delete(colFisiere(db, uid).doc(x.id));
      tx.set(refSincron(db, uid), { folosit: FieldValue.increment(-suma) }, { merge: true });
    });
    fisiere += lot.length;
    octeti += lot.reduce((a, x) => a + x.marime, 0);
  }

  // 4. Storage: ce nu mai e numit, doar dacă nicio urcare n-a început între timp, și doar obiectele dinaintea instantaneului.
  if (intreg((await refSincron(db, uid).get()).get('nrUrcari')) !== inst.nrUrcari) throw new Oprit();
  let pag: string | null = null;
  do {
    const r = await f.pagina(`${PREFIX_STORAGE_PROIECTE}/${uid}/`, 1000, pag);
    for (const o of r.fisiere) {
      if (!(o.creatLa < momentInst)) continue;
      const n = nivele(o.nume, uid);
      const pastreaza = n[0] === 'liste'
        ? listeVersiuni.has((n[1] ?? '').replace(/\.json$/, '')) || urcariValabile.has((n[1] ?? '').replace(/\.json$/, ''))
        : n.length === 3 && esteSha(n[1]) && (urcariValabile.has(n[0]!) || pastrate.has(`${PREFIX_STORAGE_PROIECTE}/${uid}/${n[0]}/${n[1]}`));
      if (!pastreaza) await f.sterge(o.nume);
    }
    pag = r.urmatoarea;
  } while (pag !== null);

  // 5. Contul e curat: `deMaturat` pe fals și marcajul la următorul lucru, dacă nicio urcare n-a început între timp.
  await db.runTransaction(async (tx) => {
    const s = await tx.get(refSincron(db, uid));
    const marcaj = await tx.get(refCuratare(db, uid));
    if (intreg(s.get('nrUrcari')) !== inst.nrUrcari) throw new Oprit();
    const urmatoare = [
      ...inst.proiecte.filter((p) => p.exists && p.get('stersLa') instanceof Timestamp).map((p) => ms(p.get('stersLa')) + ZILE_COS_CONT * ZI_MS),
      ...inst.urcari.map((u) => intreg(u.get('expira')) + 1),
    ].filter((t) => t > acum);
    tx.set(refSincron(db, uid), { deMaturat: false }, { merge: true });
    // Cerut ceva după instantaneu (un proiect în coș sau șters de tot, o urcare scoasă) ori rămas în `scoase`: marcajul rămâne,
    // pentru noaptea următoare.
    const rest = (marcaj.get('scoase') ?? []) as string[];
    // O listă lipsă se spune în Diagnoză în fiecare noapte până se rezolvă.
    if (vazut.faraLista || rest.length > 0 || intreg(marcaj.get('cereri')) !== inst.cereri) tx.set(refCuratare(db, uid), { dupa: acum }, { merge: true });
    else if (urmatoare.length === 0) tx.delete(refCuratare(db, uid));
    else tx.set(refCuratare(db, uid), { dupa: Math.min(...urmatoare) }, { merge: true });
  });
  return { proiecte: cos.docs.length, fisiere, octeti };
}

/** Jobul de noapte: fiecare cont cu marcajul trecut; o eroare pe un cont trece în jurnal, iar celelalte se curăță mai departe. */
export async function curataProiectele(db: Firestore, f: Fisiere, acum: Date = new Date(), c: CarligeCuratare = {}): Promise<RezultatCuratare> {
  const marcaje = await db.collection(COLECTIE_CURATARE_PROIECTE).where('dupa', '<=', acum.getTime()).get();
  let conturi = 0, oprite = 0, proiecte = 0, fisiere = 0, octeti = 0, faraLista = 0;
  let eroare: unknown = null;
  for (const m of marcaje.docs) {
    // Lista lipsă se numără și într-o noapte oprită de o urcare (Diagnoza o arată în fiecare noapte).
    const vazut = { faraLista: false };
    try {
      const r = await curataCont(db, f, m.id, acum.getTime(), c, vazut);
      conturi++;
      proiecte += r.proiecte;
      fisiere += r.fisiere;
      octeti += r.octeti;
    } catch (e) {
      if (e instanceof Oprit) { oprite++; continue; }
      eroare ??= e;
      await logServerError('job:curataProiectele', e, { uid: m.id }, db, acum);
    } finally {
      if (vazut.faraLista) faraLista++;
    }
  }
  // Un cont căzut nu oprește celelalte, dar jobul se încheie cu eroare (marcajul de rulare o arată în Diagnoza).
  if (eroare !== null) throw eroare;
  return { conturi, oprite, proiecte, fisiere, octeti, faraLista };
}
