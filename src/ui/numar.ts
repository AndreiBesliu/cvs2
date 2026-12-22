/**
 * Un număr scris de om: cifre, cu punct sau cu virgulă zecimală (în română „2,5”), oricare ar fi limba. Fără exponent și cu cel
 * mult un separator: orice altceva („1.000.000”, „1e3”) e null, deci refuzat cu motiv, nu citit greșit. Un singur punct sau o
 * singură virgulă e mereu zecimala: „1.250” mm e 1,25 (pe milimetri, trei zecimale sunt obișnuite). Vitezele, unde aceeași
 * formă e aproape mereu o grupare a miilor („18.000” rot/min), se citesc cu `citesteViteza`. Un câmp `type="number"` citea
 * „2,5” ca 25. Semnul („-”, „−” sau „+”) doar cu `semn` (o coordonată; o dimensiune n-are semn, ADR 0038 §5); „-0” e 0.
 */
export function citesteNumar(s: string, semn = false): number | null {
  const m = /^\s*([-−+]?)\s*(\d+(?:[.,]\d*)?|[.,]\d+)\s*$/.exec(s);
  if (m?.[2] === undefined || (m[1] !== '' && !semn)) return null;
  const x = Number(m[2].replace(',', '.'));
  return (m[1] === '-' || m[1] === '−') && x !== 0 ? -x : x;
}

/**
 * Arată a număr scris cu separator de mii (constatarea 1 din auditul din 21.12, felia 28.9↑f): o grupă de 1–3 cifre care nu
 * începe cu 0, apoi grupe de câte trei cifre despărțite de punct sau de virgulă, în ambele limbi („18.000”, „18,000”,
 * „1.000.000”). „0.250” și „1.25” nu arată așa.
 */
export function pareMii(s: string): boolean {
  return /^\s*[1-9]\d{0,2}(?:[.,]\d{3})+\s*$/.test(s);
}

/**
 * O viteză scrisă de om (turația, avansul, plonjarea): ca `citesteNumar`, fără semn, dar o formă care arată a separator de mii
 * e null, deci refuzată cu motiv: în română, câmpul gol arăta „18.000”, iar cine scria ce vedea primea 18 rot/min (`M3 S18`).
 * În engleză, „18,000” dădea tot 18. Un număr cu altă formă se citește ca până acum („1,5”, „0.250”).
 */
export function citesteViteza(s: string): number | null {
  return pareMii(s) ? null : citesteNumar(s);
}

/** Forma de scris a unui număr care arată a separator de mii: doar cifrele („18.000” → „18000”), pentru motiv. */
export function faraMii(s: string): string {
  return s.replace(/[^\d]/g, '');
}

/**
 * Un text de viteză care nu arată a separator de mii (felia 28.9↑f-2): o valoare cu exact trei zecimale și o parte întreagă de
 * 1–3 cifre („98,425” mm/min, un avans venit din inch: 3,875 in/min) ar ieși din `textNumar` ca o grupare a miilor, iar
 * `citesteViteza` ar refuza-o, deși omul n-a schimbat nimic. Cu un zero la capăt („98,4250”) se citește înapoi la exact
 * aceeași valoare și nu mai arată a mii.
 */
export function faraAmbiguitate(s: string): string {
  return pareMii(s) ? `${s.trim()}0` : s;
}

/** O viteză din document sau din bibliotecă, ca text de editat: `textNumar`, fără forma care arată a mii (`faraAmbiguitate`). */
export function textViteza(x: number, virgula = false): string {
  return faraAmbiguitate(textNumar(x, virgula));
}

/**
 * Cele două citiri ale unei viteze care arată a mii, pentru motiv (felia 28.9↑f-2): cu mii (doar cifrele) și cu zecimale (în
 * forma care nu mai arată a mii, în limba de acum). Se dau doar citirile care sunt valori bune ale câmpului (28.9↑f-3): cea cu
 * mii, până la `max` („150,500” la avans ar fi 150500, peste plafon); cea cu zecimale, cu un singur separator („1.000.000” nu
 * e o zecimală) și, la turație, care e întreagă, doar întreagă („98,425” rot/min nu e o turație). Altfel motivul ar propune o
 * valoare pe care câmpul o refuză. null: nu arată a mii, sau nicio citire nu e bună (atunci motivul e cel obișnuit).
 */
export function citiriMii(
  s: string, virgula: boolean, intreg: boolean, max: number,
): { readonly mii: string | null; readonly zecimale: string | null } | null {
  if (!pareMii(s)) return null;
  const m = faraMii(s), z = citesteNumar(s);
  const mii = Number(m) <= max ? m : null;
  const zecimale = z === null || (intreg && !Number.isInteger(z)) ? null : textViteza(z, virgula);
  return mii === null && zecimale === null ? null : { mii, zecimale };
}

/**
 * O valoare din document, ca text de editat: cel mai scurt text care se citește înapoi la exact aceeași valoare (al lui
 * `String`), dar fără exponent, pe care `citesteNumar` nu-l primește (`1e-7` devine `0.0000001`). Altfel un Exportă fără
 * nicio schimbare ar rescrie valoarea rotunjită, ca o comandă ascunsă. Cu `virgula`, separatorul zecimal e virgula (în
 * română „2,5”); `citesteNumar` le primește pe amândouă, deci textul se citește înapoi la fel.
 */
export function textNumar(x: number, virgula = false): string {
  // Semnul se pune la loc la capăt: forma cu exponent („-1e-7”) se scrie fără el.
  if (x < 0) return `-${textNumar(-x, virgula)}`;
  const s = String(x);
  const m = /^(\d)(?:\.(\d+))?e-(\d+)$/.exec(s);
  const t = m?.[1] !== undefined && m[3] !== undefined ? `0.${'0'.repeat(Number(m[3]) - 1)}${m[1]}${m[2] ?? ''}` : s;
  return virgula ? t.replace('.', ',') : t;
}

/**
 * O mărime derivată din geometrie (colțul cutiei: `x + t`), rotunjită la 1e-9 mm pentru afișare: valoarea exactă scrisă de
 * om adesea nu există ca rezultat al adunării, iar câmpul ar arăta 3,576999999999998 în loc de 3,577 (recenzia 2.8e, F2).
 * 1e-9 mm e de șase ordine sub rezoluția postului; mărimile ținute în document (rotirea, foaia) se arată exact.
 */
export function valoareDerivata(x: number): number {
  return Math.round(x * 1e9) / 1e9;
}
