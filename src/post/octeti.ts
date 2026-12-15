/**
 * Programul scris direct în octeți (ADR 0324, felia 18.1↑h-14): postul pune fiecare linie, urmată de `\n`, în bucăți de
 * octeți și le lipește o singură dată la capăt. Fără tablou de linii, fără `join`, fără a doua codare: octeții sunt chiar
 * cei pe care îi descarcă exportul și îi trimite senderul. Textul se face doar la cerere (`textProgram`), o dată pe tablou.
 *
 * O linie se codează în UTF-8, ca înainte (`TextEncoder` pe text): caracterele în afara ASCII nu se pierd, doar se notează
 * (`ascii`); exportul refuză un program care le are. Lungimea liniei se judecă în octeți, înaintea scrierii ei.
 */

/** Bucata cea mai mare: programele mari cresc în bucăți de 1 MiB, cele mici rămân mici. */
const BUCATA_MAXIMA = 1 << 20;
const BUCATA_MINIMA = 1 << 12;
const NL = 10;

const CODOR = new TextEncoder();

export class ScriitorProgram {
  /** Câte linii s-au scris. */
  linii = 0;
  /** Câți octeți s-au scris, cu capetele de linie. */
  octeti = 0;
  /** Nicio linie n-a avut un caracter peste 0x7F. */
  ascii = true;
  private readonly pline: Uint8Array<ArrayBuffer>[] = [];
  private bucata: Uint8Array<ArrayBuffer>;
  private pus = 0;

  private readonly bucataMaxima: number;

  /** `bucataMaxima` doar pentru probe (granițele dintre bucăți, pe programe mici). */
  constructor(bucataMaxima = BUCATA_MAXIMA) {
    this.bucataMaxima = bucataMaxima;
    this.bucata = new Uint8Array(Math.min(BUCATA_MINIMA, bucataMaxima));
  }

  /** Lungimea în octeți a liniei, în UTF-8, fără capătul ei (la ASCII, chiar `linie.length`): `adauga` o judecă întâi. */
  static octetiLinie(linie: string): number {
    for (let i = 0; i < linie.length; i++) {
      if (linie.charCodeAt(i) > 0x7f) return CODOR.encode(linie).length;
    }
    return linie.length;
  }

  /** Scrie linia și capătul ei. */
  scrie(linie: string): void {
    let ascii = true;
    for (let i = 0; i < linie.length; i++) {
      if (linie.charCodeAt(i) > 0x7f) { ascii = false; break; }
    }
    if (ascii) {
      let b = this.bucata, p = this.pus;
      for (let i = 0; i < linie.length; i++) {
        if (p === b.length) { this.pus = p; this.bucataNoua(); b = this.bucata; p = 0; }
        b[p++] = linie.charCodeAt(i);
      }
      this.pus = p;
      this.octeti += linie.length;
    } else {
      this.ascii = false;
      for (const o of CODOR.encode(linie)) this.octet(o);
    }
    this.octet(NL);
    this.linii++;
  }

  private bucataNoua(): void {
    this.pline.push(this.bucata);
    // Bucățile cresc cu programul, până la plafon: un program mic nu ține un MiB.
    this.bucata = new Uint8Array(Math.min(this.bucataMaxima, Math.max(this.bucata.length * 2, BUCATA_MINIMA)));
    this.pus = 0;
  }

  private octet(b: number): void {
    if (this.pus === this.bucata.length) this.bucataNoua();
    this.bucata[this.pus++] = b;
    this.octeti++;
  }

  /** Octeții programului, într-un singur tablou cât trebuie (o copie, la capăt). Scriitorul nu se mai folosește după. */
  final(): Uint8Array<ArrayBuffer> {
    const rez = new Uint8Array(this.octeti);
    let o = 0;
    for (const p of this.pline) { rez.set(p, o); o += p.length; }
    rez.set(this.bucata.subarray(0, this.pus), o);
    this.pline.length = 0;
    this.bucata = new Uint8Array(0);
    this.pus = 0;
    return rez;
  }
}

const TEXTE = new WeakMap<Uint8Array, string>();
const DECODOR = new TextDecoder();

/** Textul unui program scris (o dată pe tablou, apoi din memorie): doar la cerere, pentru probe și programele mici. */
export function textProgram(p: { readonly octeti: Uint8Array }): string {
  let t = TEXTE.get(p.octeti);
  if (t === undefined) {
    t = DECODOR.decode(p.octeti);
    TEXTE.set(p.octeti, t);
  }
  return t;
}

/** Textul primelor `n` linii ale unui program scris (cu capetele lor), fără să-l decodeze întreg. */
export function primeleLinii(octeti: Uint8Array, n: number): string {
  let capat = 0, linii = 0;
  while (linii < n && capat < octeti.length) {
    const i = octeti.indexOf(NL, capat);
    if (i < 0) { capat = octeti.length; break; }
    capat = i + 1;
    linii++;
  }
  return DECODOR.decode(octeti.subarray(0, capat));
}
