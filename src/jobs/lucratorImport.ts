/**
 * Workerul citirii unui import (ADR 0157, felia 3.Bx-6): PDF / AI, EPS și DXF se citesc aici, ca un fișier care cere prea
 * mult să nu țină fila. Nu ține nimic între cereri: bazinul (`bazinImport.ts`) îl oprește după răspuns sau la termen.
 */
import { raspundeImport, type CerereImport } from './calculImport.ts';

const lucrator = self as unknown as {
  onmessage: ((e: MessageEvent<CerereImport>) => void) | null;
  postMessage(m: unknown): void;
};

const refuz = (err: unknown): unknown => ({
  ok: false,
  motiv: err instanceof Error ? `${err.name}: ${err.message}` : String(err),
  stiva: err instanceof Error ? err.stack : undefined,
});

/** Un răspuns care nu se poate trimite (DataCloneError) devine refuz: altfel fereastra ar aștepta termenul degeaba. */
function trimite(m: unknown): void {
  try {
    lucrator.postMessage(m);
  } catch (err) {
    lucrator.postMessage(refuz(err));
  }
}

lucrator.onmessage = (e) => {
  raspundeImport(e.data).then((raspuns) => {
    trimite({ ok: true, raspuns });
  }, (err: unknown) => {
    trimite(refuz(err));
  });
};
// Scriptul a venit și a pornit: de aici, o cădere e a citirii, nu a încărcării.
lucrator.postMessage({ gata: true });
