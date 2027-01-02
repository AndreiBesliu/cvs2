import type { Document } from '../model/document.ts';
import { deschideBaza, documentDin, usaLaCerere, VERSIUNI } from './proiectLocal.ts';

/**
 * Ce citesc din baza proiectelor doar modulele aduse la cerere (curățarea imaginilor, a reliefurilor și a modelelor;
 * fișierul `.cvs2`; proiectele din cont): stă aici, nu în `proiectLocal.ts`, care e în pachetul de pornire (felia 28.9↑g-4).
 * Aceleași funcții, mutate neschimbate; ușa și baza rămân ale lui `proiectLocal.ts`.
 */

/** Documentul dintr-un text, prin aceeași ușă ca proiectul salvat (un fișier `.cvs2` deschis, ADR 0370 §3). */
export async function documentDinText(text: string): Promise<{ readonly ok: true; readonly doc: Document } | { readonly ok: false; readonly motiv: string }> {
  const r = await documentDin({ rev: 0, valoare: text }, usaLaCerere);
  return r.ok ? (r.doc ? { ok: true, doc: r.doc } : { ok: false, motiv: 'documentul lipsește' }) : r;
}

/**
 * Textele versiunilor păstrate ale TUTUROR proiectelor din browser, fără ușă, date pe rând lui `laText` (ADR 0272, ADR 0310:
 * curățarea imaginilor și a reliefurilor le citește amprentele). **Toate proiectele, nu doar cel al filei** (ADR 0370 §7):
 * altfel fila unui proiect ar șterge resursele celorlalte. Pe rând, cu un cursor: cu multe proiecte, toate textele deodată
 * ar ține zeci de MB. `laText` e sincronă (tranzacția se închide dacă se așteaptă altceva între două texte). O bază fără
 * proiecte nu dă niciun text.
 */
export async function citesteVersiunile(laText: (text: unknown) => void, idb: IDBFactory = indexedDB): Promise<void> {
  const db = await deschideBaza(idb);
  try {
    await new Promise<void>((ok, eroare) => {
      const r = db.transaction(VERSIUNI, 'readonly').objectStore(VERSIUNI).openCursor();
      r.onsuccess = () => {
        const c = r.result;
        if (!c) { ok(); return; }
        try {
          laText(c.value);
        } catch (e) {
          eroare(e);
          return;
        }
        c.continue();
      };
      r.onerror = () => { eroare(r.error ?? new Error('IndexedDB')); };
    });
  } finally {
    db.close();
  }
}
