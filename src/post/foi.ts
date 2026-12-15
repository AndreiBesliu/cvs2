/**
 * „Toate foile” la export (ADR 0210 §5): numele fișierelor unei foi în arhivă și foile identice. Programul unei foi rămâne,
 * octet cu octet, cel exportat doar din ea: aici se schimbă numai numele.
 */
import { bazaFisier } from './numeFisier.ts';

/**
 * Numele fișierului `nume` al foii `k` (de la 1) în arhivă, cu `n` foi identice cu ea (ies o dată): după baza `cncvs2-<origine>`
 * vine `-foaia-<k>`, și `-x<n>` pentru mai multe (`cncvs2-stanga-jos-foaia-2-x3-1-T2.nc`). Pe un controler cu nume scurte (FAT
 * 8.3, `CNCVS2.NC`), numele rămâne, într-un dosar al foii: `F2X3/CV1T2.NC`. Un nume fără bază (neașteptat) primește foaia în față.
 */
export function numeInArhiva(nume: string, k: number, n: number, origine: string, scurt: boolean): string {
  if (scurt) return `F${k}${n > 1 ? `X${n}` : ''}/${nume}`;
  const baza = bazaFisier(origine), foaia = `foaia-${k}${n > 1 ? `-x${n}` : ''}`;
  return nume.startsWith(baza) ? `${baza}-${foaia}${nume.slice(baza.length)}` : `${foaia}-${nume}`;
}

/**
 * Programul fără comentarii (`( … )` și `;` până la capătul rândului): ce face mașina. Două foi cu aceleași forme, locuri și
 * valori diferă doar în comentarii (id-ul instanței, `r/r` față de `r2/r`), deci taie la fel.
 */
export function faraComentarii(text: string): string {
  return text.replace(/\([^)\n]*\)|;[^\n]*/g, '');
}

const PD = 0x28, PI = 0x29, PV = 0x3b, NL = 0x0a;

/**
 * `faraComentarii` pe octeții programului (ADR 0324, felia 18.1↑h-14), fără să-l decodeze: aceleași reguli, pe UTF-8 (`(`, `)`,
 * `;` și `\n` sunt ASCII, deci nu apar în interiorul unui caracter pe mai mulți octeți). O paranteză neînchisă pe rândul ei
 * rămâne, ca la expresia regulată.
 */
export function faraComentariiOcteti(o: Uint8Array): Uint8Array<ArrayBuffer> {
  const rez = new Uint8Array(o.length);
  let n = 0;
  for (let i = 0; i < o.length; i++) {
    const b = o[i]!;
    if (b === PV) {
      while (i + 1 < o.length && o[i + 1] !== NL) i++;
      continue;
    }
    if (b === PD) {
      let j = i + 1;
      while (j < o.length && o[j] !== PI && o[j] !== NL) j++;
      if (j < o.length && o[j] === PI) { i = j; continue; }
    }
    rez[n++] = b;
  }
  return rez.slice(0, n);
}

/**
 * Foile identice (aceeași semnătură: fișierele lor, cu numele și programul fără comentarii): grupurile de indici, fiecare în
 * ordinea listei, grupurile după prima lor foaie. O foaie fără semnătură (`null`: nimic de tăiat) nu intră în niciun grup.
 */
export function foiIdentice(semnaturi: readonly (string | null)[]): number[][] {
  const grupuri = new Map<string, number[]>();
  semnaturi.forEach((s, k) => {
    if (s === null) return;
    const g = grupuri.get(s);
    if (g) g.push(k);
    else grupuri.set(s, [k]);
  });
  return [...grupuri.values()];
}
