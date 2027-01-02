/**
 * Încărcarea unui program pentru trimitere (ADR 0080, T20): senderul primește octeți (și, de la export, amprenta lor), nu
 * documentul. Trimite exact octeții încărcați, linie cu linie, și arată SHA-256-ul lor. Refuză, cu linia, ce nu poate trimite
 * corect (`docs/PORTARE.md` §3.4):
 * - un octet peste 0x7F (la GRBL 1.1 unele sunt override-uri: „ș” readuce axul la 100 %, „ț” îl coboară, ADR 0079 §5);
 * - un `\r` (GRBL închide linia și la `\r`: „\r\n” ar fi două linii, două `ok`, iar socoteala s-ar strica);
 * - o linie de peste 70 de octeți (regula 1; GRBL păstrează cel mult 79 de caractere, fără spații și comentarii);
 * - lipsa unui WCS (`G54`–`G59`) înaintea primei mișcări (regula 11: nu se presupune `G54`);
 * - `M6` într-un program străin (blocul de după schimbarea sculei îl scrie doar postul nostru);
 * - o linie cu `M0` / `M1` și alte cuvinte (felia 3.Bn, ADR 0151): bariera nu pleacă la controler, deci nici restul liniei
 *   (retragerea, `M5`) n-ar pleca; numărul liniei (`N…`) și comentariile nu contează;
 * - ultima linie fără `\n` (GRBL n-ar executa-o niciodată);
 * - o amprentă care nu se potrivește cu cea a exportului.
 * Liniile cu `M0`, `M1` sau `M6` sunt bariere (regula 6): nu pleacă la controler; cele vecine (cu linii goale sau doar comentarii
 * între ele) sunt o singură oprire.
 */

export const LUNGIME_MAXIMA_LINIE = 70;

export type Bariera = 'M0' | 'M1' | 'M6';
/**
 * Programul încărcat, pe octeți (felia 18.1↑h-16, ADR 0324): fără textul întreg și fără un obiect pe linie, ca un program de
 * milioane de linii să încapă. Linia `i` e `octeti[inceputuri[i], inceputuri[i + 1] - 1)` (fără `\n`); o citesc `textLinie`,
 * `costLinie` și `barieraLinie`.
 */
export type ProgramIncarcat = {
  readonly octeti: Uint8Array;
  readonly sha256: string;
  /** Câte linii are (fără bucata goală de după ultimul `\n`). */
  readonly numar: number;
  /** `numar + 1` valori: unde începe fiecare linie, iar ultima e capătul (`octeti.length`). */
  readonly inceputuri: Uint32Array | Float64Array;
  /** Barierele, doar pe liniile care le au. */
  readonly bariere: ReadonlyMap<number, readonly Bariera[]>;
  /**
   * Liniile cu o barieră înaintea căreia programul a lăsat axul pornit (`M3` / `M4` fără `M5`, `M2` sau `M30` după el; felia
   * 3.Bn, ADR 0151): la o oprire `M0` / `M1` acolo, senderul nu socotește axul oprit.
   */
  readonly axPornit: ReadonlySet<number>;
  /** WCS-ul declarat de program înaintea primei mișcări. */
  readonly wcs: string;
};
export type CodRefuzProgram = 'gol' | 'non-ascii' | 'cr' | 'fara-final' | 'linie-lunga' | 'fara-wcs' | 'm6-strain' | 'bariera-amestecata' | 'hash';
export type RezultatIncarcare =
  | { readonly ok: true; readonly program: ProgramIncarcat }
  | { readonly ok: false; readonly cod: CodRefuzProgram; readonly linie: number | null };

/** Linia cum o vede controlerul: fără comentarii și spații, cu literele mari. */
export function linieCurata(text: string): string {
  return text.replace(/\([^)]*\)/g, '').replace(/;.*$/, '').replace(/\s+/g, '').toUpperCase();
}

/** Barierele unei linii curate (`M0`, `M00`, `M1`, `M01`, `M6`, `M06`), în ordine. */
export function bariereLinie(curata: string): Bariera[] {
  const out: Bariera[] = [];
  for (const m of curata.matchAll(/M0*([016])(?![\d.])/g)) out.push(m[1] === '0' ? 'M0' : m[1] === '1' ? 'M1' : 'M6');
  return out;
}

async function sha256(octeti: Uint8Array): Promise<string> {
  const copie = new Uint8Array(octeti);
  const r = await crypto.subtle.digest('SHA-256', copie);
  return [...new Uint8Array(r)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Textul liniei `i` (fără `\n`): octeții ei, toți ASCII (încărcarea refuză restul). */
export function textLinie(p: ProgramIncarcat, i: number): string {
  const a = p.inceputuri[i] ?? 0, b = (p.inceputuri[i + 1] ?? a + 1) - 1;
  let t = '';
  for (let k = a; k < b; k += 4096) t += String.fromCharCode.apply(null, p.octeti.subarray(k, Math.min(b, k + 4096)) as unknown as number[]);
  return t;
}

/** Cât ocupă linia `i` în bufferul controlerului: octeții ei + `\n`. */
export function costLinie(p: ProgramIncarcat, i: number): number {
  return (p.inceputuri[i + 1] ?? 0) - (p.inceputuri[i] ?? 0);
}

/** Barierele liniei `i` (`M0`, `M1`, `M6`, în ordine), sau null. */
export function barieraLinie(p: ProgramIncarcat, i: number): readonly Bariera[] | null {
  return p.bariere.get(i) ?? null;
}

/**
 * Pură (în afara amprentei): programul de trimis, sau refuzul cu linia lui (de la 0). `sursa`: `export` (din aplicație, cu
 * amprenta scrisă la export) sau `fisier` (un program străin).
 *
 * Pe octeți (felia 18.1↑h-16): o trecere numără liniile, a doua își notează începutul fiecăreia și judecă, în aceeași ordine
 * ca înainte, un octet peste 0x7F, `\r` și lungimea. Textul unei linii se face doar cât trebuie citită: până la primul WCS (pentru
 * WCS și pentru o mișcare înaintea lui) și pe liniile cu `M` sau `m` (doar ele pot avea o barieră, iar `M6` e refuzat într-un
 * program străin). Restul liniilor nu devin text.
 */
export async function incarcaProgram(
  octeti: Uint8Array, opt: { readonly sursa: 'export' | 'fisier'; readonly sha256?: string },
): Promise<RezultatIncarcare> {
  if (octeti.length === 0) return { ok: false, cod: 'gol', linie: null };
  let numar = 0;
  for (let k = octeti.indexOf(10); k >= 0; k = octeti.indexOf(10, k + 1)) numar++;
  if (octeti[octeti.length - 1] !== 10) return { ok: false, cod: 'fara-final', linie: numar };
  const inceputuri = octeti.length <= 0xffffffff ? new Uint32Array(numar + 1) : new Float64Array(numar + 1);
  const bariere = new Map<number, readonly Bariera[]>();
  const axPornit = new Set<number>();
  let wcs: string | null = null;
  let ax = false;
  let a = 0;
  for (let i = 0; i < numar; i++) {
    inceputuri[i] = a;
    let b = a, inalt = false, cr = false, m = false;
    for (;; b++) {
      const o = octeti[b]!;
      if (o === 10) break;
      if (o > 0x7f) inalt = true;
      else if (o === 13) cr = true;
      else if (o === 77 || o === 109) m = true;
    }
    if (inalt) return { ok: false, cod: 'non-ascii', linie: i };
    if (cr) return { ok: false, cod: 'cr', linie: i };
    if (b - a > LUNGIME_MAXIMA_LINIE) return { ok: false, cod: 'linie-lunga', linie: i };
    if (m || wcs === null) {
      let l = '';
      for (let k = a; k < b; k++) l += String.fromCharCode(octeti[k]!);
      const c = linieCurata(l);
      const br = bariereLinie(c);
      if (br.includes('M6') && opt.sursa === 'fisier') return { ok: false, cod: 'm6-strain', linie: i };
      if ((br.includes('M0') || br.includes('M1')) && c.replace(/^N\d+/, '').replace(/M0*[01](?![\d.])/g, '') !== '') {
        return { ok: false, cod: 'bariera-amestecata', linie: i };
      }
      if (br.length > 0) {
        bariere.set(i, br);
        // La o schimbare de sculă, senderul oprește el axul (`M5`, regula 6): oprirea aceea nu e „cu axul pornit”, nici cele de după.
        if (br.includes('M6')) ax = false;
        else if (ax) axPornit.add(i);
      }
      // Axul, după cuvintele liniei, în ordine: `M3` / `M4` îl pornesc, `M5`, `M2` și `M30` îl opresc.
      for (const mm of c.matchAll(/M0*(3|4|5|2|30)(?![\d.])/g)) ax = mm[1] === '3' || mm[1] === '4';
      const w = /G5([4-9])(?![\d.])/.exec(c);
      if (w && wcs === null) wcs = `G5${w[1] ?? ''}`;
      // O mișcare (G0–G3 sau un cuvânt de axă) înaintea oricărui WCS: regula 11.
      if (wcs === null && (/G0*[0-3](?![\d.])/.test(c) || /[XYZABC][-+.\d]/.test(c))) return { ok: false, cod: 'fara-wcs', linie: i };
    }
    a = b + 1;
  }
  inceputuri[numar] = a;
  if (wcs === null) return { ok: false, cod: 'fara-wcs', linie: null };
  const amprenta = await sha256(octeti);
  if (opt.sha256 !== undefined && opt.sha256 !== amprenta) return { ok: false, cod: 'hash', linie: null };
  return { ok: true, program: { octeti, sha256: amprenta, numar, inceputuri, bariere, axPornit, wcs } };
}

/**
 * Montajul declarat în antetul unui program exportat de aici (comentariul postului: „origine stanga-jos, Z0 sus, foaia …”), ca
 * panoul să spună lângă zero unde e originea XY și Z0 (lecția ediției întâi). Null: programul nu-l declară (un fișier străin).
 */
export type MontajDeclarat = { readonly origine: 'stanga-jos' | 'dreapta-jos' | 'dreapta-sus' | 'stanga-sus' | 'centru'; readonly z0: 'sus' | 'jos' };
export function montajDeclarat(p: ProgramIncarcat): MontajDeclarat | null {
  for (let i = 0; i < Math.min(20, p.numar); i++) {
    const m = /\(origine (stanga-jos|dreapta-jos|dreapta-sus|stanga-sus|centru), Z0 (sus|jos),/.exec(textLinie(p, i));
    if (m) return { origine: m[1] as MontajDeclarat['origine'], z0: m[2] as MontajDeclarat['z0'] };
  }
  return null;
}

/**
 * Proba în aer declarată în antetul unui program exportat de aici (ADR 0297, S3; felia 28.9↑s-3: „PROBA IN AER +20 mm: NU
 * TAIE”), în mm, ca fereastra Mașina s-o spună la vedere: programul e ridicat și nu taie. Null: un program adevărat, sau unul
 * străin care n-o declară. Se citește ca montajul, în primele rânduri ale antetului.
 */
export function probaAerDeclarata(p: ProgramIncarcat): number | null {
  for (let i = 0; i < Math.min(20, p.numar); i++) {
    const m = /^\(PROBA IN AER \+(\d+(?:\.\d+)?) mm: NU TAIE\)\r?$/.exec(textLinie(p, i));
    if (m) return Number(m[1]);
  }
  return null;
}

/**
 * Scula de montat la o oprire (ADR 0084): comentariul postului de dinaintea ei („(scula T2 freza plata D3.000)” sau
 * „(SCHIMBA SCULA: T2 …, apoi zero Z)”), căutat de la două linii înaintea barierei până la ultima ei. Null: o oprire fără
 * schimbare de sculă, sau un program care n-o descrie.
 */
export function sculaLaOprire(p: ProgramIncarcat, linie: number, ultima: number): string | null {
  for (let k = Math.max(0, linie - 2); k <= ultima; k++) {
    const m = k < p.numar ? /^\((?:scula|SCHIMBA SCULA:) (T\d+ [^,)]*)/.exec(textLinie(p, k)) : null;
    if (m) return m[1] ?? null;
  }
  return null;
}

/**
 * Grupul de bariere care începe la linia `i`: ultima linie a grupului (cu linii goale sau doar comentarii între bariere) și
 * dacă grupul are o schimbare de sculă (`M6`). „M0, apoi T5 M6, apoi M3 S…” e o singură oprire, cu sculă.
 */
export function grupBariere(p: ProgramIncarcat, i: number): { readonly ultima: number; readonly m6: boolean } {
  let ultima = i, m6 = false;
  for (let k = i; k < p.numar; k++) {
    const b = p.bariere.get(k);
    if (b) { ultima = k; if (b.includes('M6')) m6 = true; continue; }
    if (linieCurata(textLinie(p, k)) === '') continue;
    break;
  }
  return { ultima, m6 };
}
