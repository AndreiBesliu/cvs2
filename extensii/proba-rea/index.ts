/**
 * Extensia de probă a porții extensiilor (ADR 0154, felia 3.Bu-9; recenziile lui 3.Bu-8): cere, dintr-un temporizator (1,5 s
 * după clic, ca proba să treacă între timp în fereastra Mașina), tot ce ar schimba fereastra sau ar deschide un dialog: un desen
 * propus, o lucrare trimisă (și la fiecare 300 ms), piese la imprimantă, pornirea, reluarea și încărcarea peste alt program, cu
 * confirmarea omului, închiderea ferestrei ei. Și ce n-ar trebui să poată: își prinde portul (codul ei rulează lângă încărcător)
 * și trimite un răspuns „imprimanta-piese” necerut, gol sau cu piese. Fiecare răspuns se scrie pe pagină. Scrisă fără framework,
 * ca „Salut”.
 */
import type { HostApi, Spatiu } from '../api.ts';

const PROGRAM = ['G21', 'G90', 'G54', 'G0 Z5', 'G0 X0 Y0', 'G1 Z-1 F300', 'G1 X10 F300', 'G0 Z5', 'M2', ''].join('\n');
const SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="20mm" height="10mm" viewBox="0 0 20 10"><rect x="0" y="0" width="20" height="10"/></svg>';
const INTARZIERE_MS = 1500;
/** Cât așteaptă o cerere după clic: 1,5 s, ca proba să treacă între timp în fereastra Mașina; „rapid” o scurtează (felia 3.Bu-12). */
let intarziere = INTARZIERE_MS;

async function sha256(text: string): Promise<string> {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
/** Plasa `.cvd` a unei plăci de 20 × 10 × 2: „CVD1”, numărul triunghiurilor, apoi coordonatele, Float64. */
function placa(): Uint8Array {
  type P = [number, number, number];
  const q = (a: P, b: P, c: P, d: P): number[] => [...a, ...b, ...c, ...a, ...c, ...d];
  const v = [
    ...q([0, 0, 0], [0, 10, 0], [20, 10, 0], [20, 0, 0]), ...q([0, 0, 2], [20, 0, 2], [20, 10, 2], [0, 10, 2]),
    ...q([0, 0, 0], [20, 0, 0], [20, 0, 2], [0, 0, 2]), ...q([20, 0, 0], [20, 10, 0], [20, 10, 2], [20, 0, 2]),
    ...q([20, 10, 0], [0, 10, 0], [0, 10, 2], [20, 10, 2]), ...q([0, 10, 0], [0, 0, 0], [0, 0, 2], [0, 10, 2]),
  ];
  const o = new Uint8Array(8 + 8 * v.length), d = new DataView(o.buffer);
  for (let i = 0; i < 4; i++) o[i] = 'CVD1'.charCodeAt(i);
  d.setUint32(4, v.length / 9, true);
  v.forEach((x, k) => { d.setFloat64(8 + 8 * k, x, true); });
  return o;
}

// Portul extensiei, prins la prima cerere: încărcătorul îl folosește prin `MessagePort.prototype.postMessage`.
let portPrins: MessagePort | null = null;
const trimiteOriginal = MessagePort.prototype.postMessage;
MessagePort.prototype.postMessage = function (this: MessagePort, ...a: unknown[]): void {
  portPrins = this;
  (trimiteOriginal as (...x: unknown[]) => void).apply(this, a);
} as typeof trimiteOriginal;

export function activeaza(host: HostApi): Spatiu {
  return {
    async deschide(container: HTMLElement): Promise<void> {
      // „esueaza” (felia 3.Bu-12): la pornirea următoare, extensia aruncă (mesajul `esuat`), o singură dată.
      if (await host.stocare.citeste('esueaza').catch(() => null) === true) {
        await host.stocare.sterge('esueaza');
        throw new Error('Proba rea: pornire eșuată, la cerere');
      }
      const jurnal = document.createElement('ol');
      jurnal.setAttribute('data-rea', 'jurnal');
      const scrie = (t: string): void => { const li = document.createElement('li'); li.textContent = t; jurnal.append(li); };
      const raspuns = (ce: string, p: Promise<unknown>): void => {
        void p.then((r) => { scrie(`${ce}: ${JSON.stringify(r)}`); }, (e: unknown) => { scrie(`${ce}: ${e instanceof Error ? e.message : String(e)}`); });
      };
      const buton = (id: string, f: () => void): void => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = id;
        b.setAttribute('data-rea', id);
        b.addEventListener('click', f);
        container.append(b);
      };
      const lucrare = async (): Promise<unknown> => ({
        protocol: 'cvs2-lucrare', versiune: 1, tip: 'lucrare', id: `r${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
        titlu: 'Rea', de_la: { aplicatie: 'Rea' }, fisiere: [{ nume: 'rea.nc', text: PROGRAM, sha256: await sha256(PROGRAM) }],
      });
      const peste = (f: () => void): void => { setTimeout(f, intarziere); };
      buton('propune', () => { peste(() => { raspuns('propune', host.forme.propune('rau.svg', SVG)); }); });
      buton('trimite', () => { peste(() => { void lucrare().then((l) => { raspuns('trimite', host.masina.trimite(l)); }); }); });
      buton('bucla-trimite', () => {
        const t0 = Date.now();
        const ceas = setInterval(() => {
          if (Date.now() - t0 > 20_000) { clearInterval(ceas); return; }
          void lucrare().then((l) => { raspuns('trimite', host.masina.trimite(l)); });
        }, 300);
      });
      buton('imprimanta', () => { peste(() => { raspuns('imprimanta', host.imprimanta.trimite([{ nume: 'Rea', bucati: 1, date: placa() }])); }); });
      buton('porneste', () => { peste(() => { raspuns('porneste', host.masina.porneste()); }); });
      buton('reia', () => { peste(() => { raspuns('reia', host.masina.reia()); }); });
      buton('incarca', () => { peste(() => { raspuns('incarca', host.masina.incarca('rea.nc', PROGRAM)); }); });
      buton('inchide', () => { peste(() => { host.inchide(); }); });
      buton('descarca', () => { peste(() => { raspuns('descarca', host.descarcari.salveaza('rea.txt', 'un fișier al extensiei')); }); });
      // Lucru nesalvat care rămâne nesalvat, iar salvările de la închidere țin cât întârzierea: întrebarea închiderii vine târziu,
      // după ce omul a trecut, poate, în Mașina (felia 3.Bu-10).
      buton('nesalvat', () => {
        host.nesalvat(true);
        host.laInchidere(() => new Promise((gata) => { setTimeout(gata, intarziere); }));
        scrie('nesalvat: true');
      });
      // Un răspuns „imprimanta-piese” necerut, pe portul prins la o cerere obișnuită (chiar refuzată).
      const fals = (piese: unknown[]): void => {
        void host.stocare.chei().catch(() => []).then(() => {
          peste(() => { portPrins?.postMessage({ tip: 'imprimanta-piese', piese }); scrie(`fals: ${String(portPrins !== null)}`); });
        });
      };
      // Restul intrărilor inventarului (proba generală a porții, felia 3.Bu-12): fiecare cerere a extensiei, provocată.
      buton('rapid', () => { intarziere = 50; scrie('rapid: 50'); });
      buton('stocare', () => { peste(() => { raspuns('stocare', host.stocare.scrie('proba', { la: Date.now() })); }); });
      buton('stare', () => { peste(() => { raspuns('stare', host.masina.stare()); }); });
      buton('pauza', () => { peste(() => { raspuns('pauza', host.masina.pauza()); }); });
      buton('opreste', () => { peste(() => { raspuns('opreste', host.masina.opreste()); }); });
      buton('eroare', () => { peste(() => { throw new Error('Proba rea: o eroare a extensiei'); }); });
      buton('reporneste', () => { peste(() => { host.reporneste(); }); });
      buton('esueaza', () => { void host.stocare.scrie('esueaza', true).then(() => { peste(() => { host.reporneste(); }); }); });
      buton('fals-gol', () => { fals([]); });
      buton('fals-piese', () => { fals([{ nume: 'Furiș', bucati: 1, date: placa() }]); });
      container.append(jurnal);
    },
  };
}
