/**
 * Workerul citirii unui import (ADR 0157, felia 3.Bx-6): PDF / AI, EPS și DXF se citesc aici, ca un fișier care cere prea
 * mult să nu țină fila. Nu ține nimic între cereri: bazinul (`bazinImport.ts`) îl oprește după răspuns sau la termen.
 */
import { raspundeImport, type CerereImport } from './calculImport.ts';

const lucrator = self as unknown as {
  onmessage: ((e: MessageEvent<CerereImport>) => void) | null;
  postMessage(m: unknown): void;
};

lucrator.onmessage = (e) => {
  raspundeImport(e.data).then((raspuns) => {
    lucrator.postMessage({ ok: true, raspuns });
  }, (err: unknown) => {
    lucrator.postMessage({ ok: false, motiv: err instanceof Error ? err.message : String(err) });
  });
};
