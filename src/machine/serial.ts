/**
 * Portul Web Serial (ADR 0081, T20): omul alege portul (fereastra browserului), se deschide la 115 200 baud (GRBL), octeții
 * pleacă printr-un singur scriitor, iar cititorul aduce bucățile până la închidere. Web Serial există doar în Chrome și Edge pe
 * desktop (nu în Firefox, nu în Safari): fără el, panoul spune asta în loc să ofere conectarea.
 *
 * Erorile citirii (felia 3.Bo, ADR 0152): o eroare de linie trecătoare (`BufferOverrunError`, `FramingError`, `ParityError`,
 * `BreakError`, de pildă interferențele axului pe USB) nu închide transportul: după specificație, `port.readable` devine un flux
 * nou, iar citirea merge mai departe, iar sesiunea află că s-au pierdut octeți (felia 3.Bo-2). Cablul scos sau o eroare care pierde portul închid transportul cu motivul, iar portul se
 * închide aici, ca „Conectează” să-l poată deschide din nou (altfel browserul spune „The port is already open”).
 */
import type { Transport } from './sesiune.ts';

/** Ce folosim din `SerialPort` (tipurile Web Serial nu sunt în lib.dom). */
type PortSerial = {
  open(o: { readonly baudRate: number }): Promise<void>;
  close(): Promise<void>;
  readonly readable: ReadableStream<Uint8Array> | null;
  readonly writable: WritableStream<Uint8Array> | null;
};
type Serial = { requestPort(o?: object): Promise<PortSerial> };

export const BAUD_GRBL = 115200;

/** Erorile de linie după care citirea poate continua pe fluxul nou al portului (specificația Web Serial). */
const ERORI_TRECATOARE: ReadonlySet<string> = new Set(['BufferOverrunError', 'FramingError', 'ParityError', 'BreakError']);
const trecatoare = (e: unknown): boolean => e instanceof DOMException && ERORI_TRECATOARE.has(e.name);

export function serialDisponibil(): boolean {
  return typeof navigator !== 'undefined' && 'serial' in navigator;
}

/**
 * Cere un port omului și îl deschide; aruncă dacă omul renunță sau portul nu se deschide (ocupat de alt program). `serial` e
 * `navigator.serial`; probele dau unul fals.
 */
export async function deschideSerial(
  baud = BAUD_GRBL,
  serial: Serial | undefined = typeof navigator === 'undefined' ? undefined : (navigator as unknown as { readonly serial?: Serial }).serial,
): Promise<Transport> {
  if (!serial) throw new Error('fara-web-serial');
  const port = await serial.requestPort();
  await port.open({ baudRate: baud });
  const scriitor = port.writable?.getWriter();
  if (!scriitor) { await port.close().catch(() => undefined); throw new Error('port-fara-scriere'); }
  let cititor: ReadableStreamDefaultReader<Uint8Array> | null = null;
  let inchis = false;
  let eliberat = false;
  let bucla: Promise<void> = Promise.resolve();
  /** Scriitorul dat înapoi și portul închis, o singură dată (de noi sau după ce portul s-a închis singur). */
  const elibereaza = async (): Promise<void> => {
    if (eliberat) return;
    eliberat = true;
    try { scriitor.releaseLock(); } catch { /* o scriere încă în drum: portul se închide oricum */ }
    await port.close().catch(() => undefined);
  };
  return {
    fel: 'serial',
    scrie: (o) => scriitor.write(new Uint8Array(o)),
    porneste(primit, laInchidere, pierdut) {
      bucla = (async () => {
        let motiv = '';
        let capat = false;
        while (!inchis && !capat && port.readable) {
          cititor = port.readable.getReader();
          try {
            for (;;) {
              const { value, done } = await cititor.read();
              // Capătul fluxului (portul închis): nu se mai ia altul, chiar dacă `readable` n-a ajuns încă null.
              if (done) { capat = true; break; }
              if (value) primit(value);
            }
          } catch (e) {
            // Trecătoare: `port.readable` e deja fluxul nou, iar bucla îl ia; altfel portul e pierdut. Octeții de pe linie s-au
            // pierdut: sesiunea află, ca bucata de linie începută să nu se lipească de cea de după (recenzia 51038651965).
            if (!trecatoare(e)) { motiv = e instanceof Error ? e.message : String(e); break; }
            pierdut?.();
          } finally {
            cititor.releaseLock();
            cititor = null;
          }
        }
        if (inchis) { laInchidere(null); return; }
        // Închis de dispozitiv (motivul gol: panoul îl spune în limba omului) sau pierdut: portul se închide aici.
        await elibereaza();
        laInchidere(motiv);
      })();
    },
    async inchide() {
      inchis = true;
      await cititor?.cancel().catch(() => undefined);
      await bucla;
      await elibereaza();
    },
  };
}
