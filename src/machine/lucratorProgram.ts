/**
 * Workerul verificării unui program adus de o extensie (ADR 0154, felia 3.Bu-16): primește octeții, îi judecă întocmai ca
 * „Fișier…” (`incarcaProgram`, sursa `fisier`) și trimite programul (cu tablourile transferate) sau refuzul cu linia lui. Pe firul
 * principal, un program de 32 MB ținea ~3 s pagina (și Oprește) blocată; aici nu. Nu ține nimic între cereri: bazinul
 * (`verificareProgram.ts`) îl oprește după răspuns ori la anulare (programul, lucrarea sau extensia schimbate între timp).
 */
import { incarcaProgram } from './program.ts';

const lucrator = self as unknown as {
  onmessage: ((e: MessageEvent<Uint8Array>) => void) | null;
  postMessage(m: unknown, transfer?: Transferable[]): void;
};

lucrator.onmessage = (e) => {
  incarcaProgram(e.data, { sursa: 'fisier' }).then((r) => {
    const transfer: ArrayBuffer[] = r.ok ? [r.program.octeti.buffer as ArrayBuffer, r.program.inceputuri.buffer as ArrayBuffer] : [];
    lucrator.postMessage({ ok: true, raspuns: r }, transfer);
  }, (err: unknown) => {
    lucrator.postMessage({ ok: false, motiv: err instanceof Error ? err.message : String(err) });
  });
};
