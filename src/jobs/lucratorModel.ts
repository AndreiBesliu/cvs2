/**
 * Workerul modelului 3D (ADR 0350 §3): primește o cerere (un fișier de citit, ori o bandă a câmpului conservativ), o
 * calculează și trimite rezultatul, cu tablourile transferate. Nu ține nimic între cereri (ADR 0015): bazinul
 * (`bazinModel.ts`) îl oprește după răspuns. E un worker al lui, ca al reliefului: workerele se construiesc dintr-o bucată,
 * deci cititoarele modelelor n-ar trebui să crească workerul CAM la fiecare export.
 */
import { raspundeModel, type CerereModel } from './calculModel.ts';

const lucrator = self as unknown as {
  onmessage: ((e: MessageEvent<CerereModel>) => void) | null;
  postMessage(m: unknown, transfer?: Transferable[]): void;
};

lucrator.onmessage = (e) => {
  raspundeModel(e.data).then(({ raspuns, transfer }) => {
    lucrator.postMessage({ ok: true, raspuns }, transfer);
  }, (err: unknown) => {
    lucrator.postMessage({ ok: false, motiv: err instanceof Error ? err.message : String(err) });
  });
};
