/**
 * Portul Web Serial (felia 3.Bo, ADR 0152; `docs/linii/audit-21-12.md`, constatarea 7):
 * - o eroare de linie trecătoare (`BufferOverrunError`, `FramingError`, `ParityError`, `BreakError`) nu închide transportul:
 *   după specificația Web Serial, `port.readable` devine un flux nou, iar citirea merge mai departe;
 * - o eroare care pierde portul (`NetworkError`, `readable` null) închide transportul cu motivul, iar portul se închide singur,
 *   ca „Conectează” să-l poată deschide din nou (altfel: „The port is already open”);
 * - închiderea cerută de noi (`inchide`) nu spune niciun motiv și închide portul o singură dată.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deschideSerial } from '../../src/machine/serial.ts';

type Bucata = Uint8Array | DOMException;

/** Un `SerialPort` fals: fiecare flux citit dă bucățile lui, apoi fie se termină, fie aruncă eroarea cu care se încheie. */
class PortFals {
  deschis = false;
  inchideri = 0;
  scrise: Uint8Array[] = [];
  private fluxuri: Bucata[][];
  readable: ReadableStream<Uint8Array> | null = null;
  readonly writable: WritableStream<Uint8Array>;
  private scriitorBlocat = false;

  constructor(fluxuri: Bucata[][]) {
    this.fluxuri = fluxuri;
    this.writable = new WritableStream<Uint8Array>({ write: (o) => { this.scrise.push(o); } });
    const getWriter = this.writable.getWriter.bind(this.writable);
    // Ținem minte dacă scriitorul e încă luat: un port nu se poate închide cu el luat.
    this.writable.getWriter = () => {
      const w = getWriter();
      this.scriitorBlocat = true;
      const release = w.releaseLock.bind(w);
      w.releaseLock = () => { this.scriitorBlocat = false; release(); };
      return w;
    };
  }

  open(): Promise<void> {
    if (this.deschis) return Promise.reject(new DOMException('The port is already open.', 'InvalidStateError'));
    this.deschis = true;
    this.urmatorul();
    return Promise.resolve();
  }

  close(): Promise<void> {
    if (!this.deschis) return Promise.reject(new DOMException('The port is already closed.', 'InvalidStateError'));
    if (this.scriitorBlocat) return Promise.reject(new TypeError('writable is locked'));
    this.deschis = false;
    this.inchideri++;
    this.readable = null;
    return Promise.resolve();
  }

  /** Fluxul următor (sau niciunul): ca în specificație, după o eroare trecătoare apare unul nou, după una fatală, null. */
  private urmatorul(): void {
    const bucati = this.fluxuri.shift();
    if (!bucati) { this.readable = null; return; }
    let k = 0;
    this.readable = new ReadableStream<Uint8Array>({
      pull: (c) => {
        const b = bucati[k++];
        if (b === undefined) { c.close(); this.readable = null; return; }
        if (b instanceof DOMException) {
          const trecatoare = ['BufferOverrunError', 'FramingError', 'ParityError', 'BreakError'].includes(b.name);
          if (trecatoare) this.urmatorul(); else this.readable = null;
          c.error(b);
          return;
        }
        c.enqueue(b);
      },
    });
  }
}

const serialCu = (port: PortFals) => ({ requestPort: () => Promise.resolve(port) });
const text = (b: readonly Uint8Array[]): string => b.map((x) => new TextDecoder().decode(x)).join('');
const asteapta = (ms = 20): Promise<void> => new Promise((r) => { setTimeout(r, ms); });

async function citeste(port: PortFals): Promise<{ primite: Uint8Array[]; inchideri: (string | null)[]; pierderi: () => number; inchide: () => Promise<void> }> {
  const t = await deschideSerial(115200, serialCu(port));
  const primite: Uint8Array[] = [];
  const inchideri: (string | null)[] = [];
  let pierderi = 0;
  t.porneste((o) => { primite.push(o); }, (m) => { inchideri.push(m); }, () => { pierderi++; });
  await asteapta();
  return { primite, inchideri, pierderi: () => pierderi, inchide: () => t.inchide() };
}

const b = (s: string): Uint8Array => new TextEncoder().encode(s);

test('serial: o eroare de linie trecătoare nu închide transportul; citirea merge mai departe pe fluxul nou', async () => {
  for (const nume of ['BufferOverrunError', 'FramingError', 'ParityError', 'BreakError']) {
    const port = new PortFals([[b('ok\r\n'), new DOMException('linie', nume)], [b('<Idle|MPos:0,0,0>\r\n')]]);
    const r = await citeste(port);
    assert.equal(text(r.primite), 'ok\r\n<Idle|MPos:0,0,0>\r\n', `${nume}: datele de după eroare ajung`);
    // Fluxul al doilea s-a terminat (dispozitivul s-a închis fără eroare): abia atunci transportul se închide.
    assert.deepEqual(r.inchideri, [''], `${nume}: o singură închidere, la capătul fluxului`);
    assert.equal(r.pierderi(), 1, `${nume}: sesiunea află că s-au pierdut octeți (o linie începută nu se mai lipește)`);
  }
});

test('serial: o eroare care pierde portul închide transportul cu motivul și închide portul', async () => {
  const port = new PortFals([[b('ok\r\n'), new DOMException('The device has been lost.', 'NetworkError')]]);
  const r = await citeste(port);
  assert.equal(text(r.primite), 'ok\r\n');
  assert.equal(r.inchideri.length, 1);
  assert.match(r.inchideri[0] ?? '', /lost/);
  assert.equal(port.deschis, false, 'portul s-a închis singur');
  assert.equal(port.inchideri, 1);
  // „Conectează” din nou: portul se deschide (nu „already open”).
  await assert.doesNotReject(port.open());
});

test('serial: dispozitivul închis fără eroare (cablul scos) închide și portul', async () => {
  const port = new PortFals([[b('ok\r\n')]]);
  const r = await citeste(port);
  assert.deepEqual(r.inchideri, ['']);
  assert.equal(port.deschis, false);
  assert.equal(port.inchideri, 1);
});

test('serial: după capătul fluxului nu se mai ia altul, chiar dacă `readable` rămâne (fără învârtire în gol)', async () => {
  const port = new PortFals([]);
  let fluxuri = 0;
  const deschide = port.open.bind(port);
  port.open = async () => {
    await deschide();
    // Un browser care lasă `readable` după capăt: la fiecare cerere, un flux încheiat pe loc.
    Object.defineProperty(port, 'readable', {
      configurable: true,
      get: () => {
        if (++fluxuri > 20) throw new Error('bucla se învârte în gol');
        return new ReadableStream<Uint8Array>({ start: (c) => c.close() });
      },
      set: () => undefined,
    });
  };
  const r = await citeste(port);
  assert.deepEqual(r.inchideri, ['']);
  assert.ok(fluxuri <= 2, `fluxuri cerute: ${fluxuri}`);
  assert.equal(port.inchideri, 1);
});

test('serial: închiderea cerută de noi nu spune motiv și închide portul o singură dată', async () => {
  const port = new PortFals([]);
  // Un flux fără capăt: citirea stă până la `inchide`.
  const deschide = port.open.bind(port);
  port.open = async () => { await deschide(); port.readable = new ReadableStream<Uint8Array>({ pull: () => new Promise(() => undefined) }); };
  const t = await deschideSerial(115200, serialCu(port));
  const inchideri: (string | null)[] = [];
  t.porneste(() => undefined, (m) => { inchideri.push(m); });
  await asteapta();
  await t.inchide();
  await asteapta();
  assert.deepEqual(inchideri, [null], 'închis de noi: fără motiv');
  assert.equal(port.inchideri, 1, 'portul închis o dată');
  assert.equal(port.deschis, false);
});

test('serial: scrierile pleacă la port, în ordine', async () => {
  const port = new PortFals([[]]);
  const t = await deschideSerial(115200, serialCu(port));
  await t.scrie(b('G0 X1\n'));
  await t.scrie(b('?'));
  assert.equal(text(port.scrise), 'G0 X1\n?');
});
