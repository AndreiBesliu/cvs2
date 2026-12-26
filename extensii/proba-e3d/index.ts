/**
 * Extensia de probă a cererii „Din Easy 3Draw…” (ADR 0342, felia 3.Cu-3; a șasea recenzie a lui 3.Bu, felia 3.Bu-7): are id-ul
 * lui Easy 3Draw (`trenulet`), deci fereastra Imprimanta o întreabă pe ea, și pornește încet (pagina vine după 2 s), ca o probă
 * să poată închide sau schimba extensia înainte de „pornit”. Numără cererile de piese (`laCerere`) pe pagină și dă o placă de
 * 20 × 20 × 2. „Ping” face un drum dus-întors pe portul extensiei (ce a trimis cvs2 înaintea lui a ajuns deja); „Eșuează o
 * dată” face ca pornirea următoare să cadă după cele 2 s (un semn ținut în stocarea ei, șters la folosire). „Lent și gol” face ca
 * cererea următoare să răspundă după 3 s, fără piese (felia 3.Bu-9: cu omul trecut între timp în Mașina).
 * Scrisă fără framework, ca „Salut”.
 */
import type { HostApi, Spatiu } from '../api.ts';

/** O cutie din două triunghiuri pe fiecare față, ca listă de vârfuri (x, y, z). */
function cutie(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): number[] {
  type P = [number, number, number];
  const q = (a: P, b: P, c: P, d: P): number[] => [...a, ...b, ...c, ...a, ...c, ...d];
  return [
    ...q([x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0]), ...q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]),
    ...q([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]), ...q([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]),
    ...q([x1, y1, z0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1]), ...q([x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1]),
  ];
}
/** Plasa `.cvd`: „CVD1”, numărul triunghiurilor, apoi coordonatele, Float64. */
function cvd(numere: readonly number[]): Uint8Array {
  const o = new Uint8Array(8 + 8 * numere.length), d = new DataView(o.buffer);
  for (let i = 0; i < 4; i++) o[i] = 'CVD1'.charCodeAt(i);
  d.setUint32(4, numere.length / 9, true);
  numere.forEach((x, k) => { d.setFloat64(8 + 8 * k, x, true); });
  return o;
}

export function activeaza(host: HostApi): Spatiu {
  let cereri = 0, lentGol = false;
  const contor = document.createElement('p');
  contor.setAttribute('data-proba-e3d', 'cereri');
  contor.textContent = 'cereri: 0';
  host.imprimanta.laCerere(async () => {
    cereri += 1;
    contor.textContent = `cereri: ${cereri}`;
    if (lentGol) {
      lentGol = false;
      await new Promise((gata) => { setTimeout(gata, 3000); });
      return [];
    }
    return [{ nume: 'Turn', bucati: 1, date: cvd(cutie(0, 0, 0, 20, 20, 2)) }];
  });
  return {
    async deschide(container: HTMLElement): Promise<void> {
      const esec = await host.stocare.citeste('esec') === true;
      if (esec) await host.stocare.sterge('esec');
      await new Promise((gata) => { setTimeout(gata, 2000); });
      if (esec) throw new Error('pornire eșuată de probă');
      const buton = (id: string, text: string, f: () => Promise<unknown>): HTMLButtonElement => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = text;
        b.setAttribute('data-proba-e3d', id);
        b.addEventListener('click', () => { void f().then(() => { b.dataset.gata = String(Number(b.dataset.gata ?? 0) + 1); }); });
        return b;
      };
      // Un drum dus-întors pe portul extensiei, fără urme: ce i-a trimis cvs2 înaintea clicului a ajuns deja (portul ține ordinea).
      const ping = buton('ping', 'Ping', () => host.stocare.chei());
      const esueaza = buton('esueaza', 'Eșuează o dată', () => host.stocare.scrie('esec', true));
      const lent = buton('lent-gol', 'Lent și gol', async () => { lentGol = true; });
      container.append(contor, ping, esueaza, lent);
    },
  };
}
