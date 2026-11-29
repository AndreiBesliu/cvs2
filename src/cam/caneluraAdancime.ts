/**
 * Adâncimea canelurii cu capetele în rampă (ADR 0306 §1, felia 16.B↑b), pe hârtie: d(s) în lungul căii, refuzurile și nodurile
 * (s, z) ale fiecărei treceri. Pur și mic, fără parcurgerea căii: îl citește și fereastra exportului, pe hârtie (desenul
 * capetelor, refuzul pe lungimea căii), prin `src/app/hartieExport.ts`; traseul îl face `canelura.ts`.
 */
/** Ca `EPS_RUPTURA` din `parcurgere.ts` (o probă le ține egale): fără importul parcurgerii în fereastră. */
export const EPS_CANELURA = 1e-6;
/** Un nod al trecerii: la poziția s pe cale, Z (ca `Nod` din `parcurgere.ts`). */
export type NodCanelura = { readonly s: number; readonly z: number };

/**
 * Canelura cu capetele în rampă (ADR 0306 §1, felia 16.B↑b): pe un profil pe linie, pe o cale deschisă, adâncimea în lungul
 * căii, d(s), crește de la 0 la adâncimea operației D pe lungimea rampei Lr (la „fus”, pe toată lungimea, până la mijloc),
 * liniar sau după un sfert de sinus (lin: d = D·sin(π·s / 2Lr), fără muchie la capătul rampei). Fiecare trecere k merge la
 * max(−d(s), −a_k), deci niciuna nu taie mai mult decât pasul sub cea de dinainte, și doar unde d(s) > a_{k−1}: în rest,
 * trecerea dinainte a scos deja tot.
 */
export type CapeteCanelura = 'drept' | 'inceput' | 'sfarsit' | 'amandoua' | 'fus';
export type FormaRampa = 'liniar' | 'lin';
export type ParametriCanelura = { readonly capete: CapeteCanelura; readonly lungimeRampa?: number; readonly forma?: FormaRampa };

/** Cât se abate o coardă de curbă (rampa lină în Z, arcul căii în plan), cel mult (mm). */
export const TOL_CANELURA = 1e-3;

/** Fracțiunea din adâncime la fracțiunea t a rampei. */
const rampa = (t: number, forma: FormaRampa): number => (forma === 'lin' ? Math.sin((Math.PI / 2) * t) : t);
/** Inversa: fracțiunea rampei la care adâncimea e fracțiunea f. */
const inversa = (f: number, forma: FormaRampa): number => (forma === 'lin' ? (2 / Math.PI) * Math.asin(Math.min(1, Math.max(0, f))) : f);

/** Lungimile rampelor de la început și de la sfârșit (0 = capăt drept). */
function rampe(c: ParametriCanelura, P: number): { readonly inceput: number; readonly sfarsit: number } {
  const L = c.lungimeRampa ?? 0;
  switch (c.capete) {
    case 'inceput': return { inceput: L, sfarsit: 0 };
    case 'sfarsit': return { inceput: 0, sfarsit: L };
    case 'amandoua': return { inceput: L, sfarsit: L };
    case 'fus': return { inceput: P / 2, sfarsit: P / 2 };
    default: return { inceput: 0, sfarsit: 0 };
  }
}

/** Adâncimea canelurii la poziția s pe o cale de lungime P (pozitivă, în jos de la față). */
export function adancimeCanelura(c: ParametriCanelura, D: number, P: number, s: number): number {
  const forma = c.forma ?? 'liniar';
  const r = rampe(c, P);
  const urca = (x: number, L: number): number => (L <= 0 || x >= L ? D : D * rampa(Math.max(0, x) / L, forma));
  return Math.min(urca(s, r.inceput), urca(P - s, r.sfarsit));
}

/** De ce nu se poate tăia canelura pe o cale de lungime P (sau `null`). */
export function motivCanelura(c: ParametriCanelura, P: number, inchis: boolean): string | null {
  if (c.capete === 'drept') return null;
  if (inchis) return 'capetele canelurii cer o cale deschisă: o buclă închisă n-are capete';
  if (c.capete !== 'fus') {
    const L = c.lungimeRampa;
    if (L === undefined) return 'lungimea rampei canelurii lipsește';
    if (!(L > 0)) return `lungimea rampei canelurii trebuie să fie pozitivă (e ${L} mm)`;
    if (c.capete === 'amandoua' && 2 * L > P + EPS_CANELURA) {
      return `cele două rampe ale canelurii (2 × ${L} mm) trec de lungimea căii (${round3(P)} mm): scurtează rampele sau alege „fus”`;
    }
    if (L > P + EPS_CANELURA) return `rampa canelurii, de ${L} mm, trece de lungimea căii (${round3(P)} mm)`;
  }
  return null;
}

const round3 = (x: number): number => Math.round(x * 1000) / 1000;

/**
 * Nodurile trecerii care merge la max(−d(s), −aLa), pe intervalul unde d(s) > aDe (trecerea dinainte a mers la aDe): la
 * capetele intervalului Z = −aDe (pe fundul trecerii dinainte), apoi rampa, palierul la −aLa, rampa la loc. Pe rampa lină,
 * coardele cu săgeata sub `TOL_CANELURA` (o coardă a sinusului concav stă deasupra lui: nu taie mai adânc). Gol dacă
 * trecerea n-are ce tăia.
 */
export function noduriTrecere(c: ParametriCanelura, D: number, P: number, aDe: number, aLa: number): NodCanelura[] {
  const forma = c.forma ?? 'liniar';
  const r = rampe(c, P);
  const sA = r.inceput > 0 && aDe > 0 ? inversa(aDe / D, forma) * r.inceput : 0;
  const sB = r.sfarsit > 0 && aDe > 0 ? P - inversa(aDe / D, forma) * r.sfarsit : P;
  if (!(sB - sA > EPS_CANELURA)) return [];
  const puncte = [sA, sB];
  const peRampa = (L: number, spre: (u: number) => number): void => {
    if (L <= 0) return;
    puncte.push(spre(L), spre(inversa(Math.min(1, aLa / D), forma) * L));
    if (forma === 'lin') {
      // Săgeata coardei de lungime h pe D·sin(π·s / 2L): h²/8 · D·(π / 2L)² ≤ TOL ⇒ n = ⌈(π/2)·√(D / 8·TOL)⌉ bucăți.
      const n = Math.max(1, Math.ceil((Math.PI / 2) * Math.sqrt(D / (8 * TOL_CANELURA))));
      for (let j = 1; j < n; j++) puncte.push(spre((j / n) * L));
    }
  };
  peRampa(r.inceput, (u) => u);
  peRampa(r.sfarsit, (u) => P - u);
  const sortate = puncte.filter((s) => s >= sA - 1e-12 && s <= sB + 1e-12).sort((a, b) => a - b);
  const noduri: NodCanelura[] = [];
  // Cota la s; la fața plăcii, 0 (nu −0, din −d(0)).
  const cota = (s: number): number => { const z = Math.max(-adancimeCanelura(c, D, P, s), -aLa); return z === 0 ? 0 : z; };
  for (const s of sortate) {
    const ultim = noduri[noduri.length - 1];
    if (ultim && s - ultim.s <= EPS_CANELURA) continue;
    noduri.push({ s, z: cota(s) });
  }
  // Capătul exact al intervalului (după deduplicare, ultimul nod poate fi cu până la EPS înaintea lui sB).
  const ultim = noduri[noduri.length - 1];
  if (ultim && ultim.s !== sB && sB - ultim.s <= EPS_CANELURA) noduri[noduri.length - 1] = { s: sB, z: cota(sB) };
  return noduri;
}
