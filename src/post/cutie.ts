import type { Contract } from './contract.ts';

/**
 * Cutia programului scris (ADR 0297, S2; felia 28.9↑s-2): minimul și maximul pe X, Y și Z, în coordonatele programului (după
 * montaj), peste toate mișcările: rapidele, tăierile și arcele, cu extremele lor (un arc care trece de un cadran ajunge la
 * centru ± rază pe axa aceea). În mm; `inch` spune că fișierul e scris în inch (fiecare mișcare sub G20), ca interfața să-l
 * arate în unitățile lui. Se citește pe octeții postului, deci e chiar ce primește controlerul, în orice dialect al contractelor.
 */
export type Cutie = { readonly min: readonly [number, number, number]; readonly max: readonly [number, number, number]; readonly inch: boolean };

const MM_PE_INCH = 25.4;
/** Ca în GRBL (`ARC_ANGULAR_TRAVEL_EPSILON`): capătul în start, la atât, e un cerc întreg. */
const EPS_ARC = 5e-7;
/** Codurile G care mută în coordonatele mașinii (sau în puncte ale ei): linia lor nu intră în cutie. */
const MASINA = new Set([28, 30, 53, 92]);
const PUTERI = [1, 10, 100, 1e3, 1e4, 1e5, 1e6, 1e7, 1e8, 1e9, 1e10, 1e11, 1e12, 1e13, 1e14, 1e15];

/**
 * Cuvintele unei linii (litera mare și valoarea), citite direct din octeți, fără textul liniei: un program de reliefuri are
 * milioane de linii. Valoarea e `m / 10^k` cu m și 10^k exacte, deci chiar cea a lui `Number` pe același text; peste 15 cifre,
 * `Number`. Comentariile după dialectul contractului; la paranteze, și „;” până la capăt (familia GRBL, s8 A.0–A.3).
 */
function cuvinte(o: Uint8Array, start: number, deschide: number, inchide: number, litere: number[], valori: number[]): number {
  litere.length = 0;
  valori.length = 0;
  const capat = o.length;
  /** Restul liniei, sărit (un comentariu până la capăt): întoarce începutul liniei următoare. */
  const sari = (k: number): number => { while (k < capat && o[k] !== 10) k++; return k + 1; };
  let i = start;
  while (i < capat) {
    let c = o[i] as number;
    if (c === 10) return i + 1;
    if (c === deschide) {
      if (inchide < 0) return sari(i);
      i++;
      while (i < capat && o[i] !== inchide && o[i] !== 10) i++;
      if (o[i] === inchide) i++;
      continue;
    }
    if (inchide >= 0 && c === 59) return sari(i);
    if (c >= 97 && c <= 122) c -= 32;
    if (c < 65 || c > 90) { i++; continue; }
    let j = i + 1;
    while (j < capat && (o[j] === 32 || o[j] === 9)) j++;
    let semn = 1;
    if (o[j] === 45) { semn = -1; j++; } else if (o[j] === 43) j++;
    let m = 0, k = 0, cifre = 0, punct = false;
    const k0 = j;
    while (j < capat) {
      const d = o[j] as number;
      if (d >= 48 && d <= 57) { m = m * 10 + (d - 48); cifre++; if (punct) k++; } else if (d === 46 && !punct) punct = true; else break;
      j++;
    }
    if (cifre > 0) {
      litere.push(c);
      if (cifre <= 15) valori.push(semn * (m / (PUTERI[k] as number)));
      else { let t = ''; for (let q = k0; q < j; q++) t += String.fromCharCode(o[q] as number); valori.push(semn * Number(t)); }
    }
    i = j > i + 1 ? j : i + 1;
  }
  return capat + 1;
}

export function cutiaProgramului(octeti: Uint8Array, comentariu: Contract['comentariu']): Cutie | null {
  const min: [number, number, number] = [Infinity, Infinity, Infinity];
  const max: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  const pune = (k: number, v: number): void => {
    if (v < (min[k] as number)) min[k] = v;
    if (v > (max[k] as number)) max[k] = v;
  };
  const deschide = comentariu === null ? -1 : comentariu.deschidere.charCodeAt(0);
  const inchide = comentariu === null || comentariu.inchidere === '' ? -1 : comentariu.inchidere.charCodeAt(0);
  const poz: Array<number | null> = [null, null, null];
  const tinta: Array<number | null> = [null, null, null];
  const scrise: Array<number | undefined> = [undefined, undefined, undefined];
  const litere: number[] = [], valori: number[] = [];
  let mod = 0;
  let absolut = true;
  let scara = 1;
  let inch = true;
  let miscari = 0;
  for (let p = 0; p < octeti.length;) {
    p = cuvinte(octeti, p, deschide, inchide, litere, valori);
    if (litere.length === 0) continue;
    scrise[0] = undefined; scrise[1] = undefined; scrise[2] = undefined;
    let vi: number | undefined, vj: number | undefined;
    let laMasina = false;
    for (let q = 0; q < litere.length; q++) {
      const l = litere[q] as number, n = valori[q] as number;
      if (l === 71) { // G
        if (n === 0 || n === 1 || n === 2 || n === 3) mod = n;
        else if (n === 20 || n === 70) scara = MM_PE_INCH;
        else if (n === 21 || n === 71) scara = 1;
        else if (n === 90) absolut = true;
        else if (n === 91) absolut = false;
        else if (MASINA.has(n)) laMasina = true;
      } else if (l === 88) scrise[0] = n;
      else if (l === 89) scrise[1] = n;
      else if (l === 90) scrise[2] = n;
      else if (l === 73) vi = n;
      else if (l === 74) vj = n;
    }
    if (laMasina || (scrise[0] === undefined && scrise[1] === undefined && scrise[2] === undefined)) continue;
    for (let k = 0; k < 3; k++) {
      const w = scrise[k], pk = poz[k] ?? null;
      tinta[k] = w === undefined ? pk : absolut ? w * scara : pk === null ? null : pk + w * scara;
    }
    const sx = poz[0], sy = poz[1], tx = tinta[0], ty = tinta[1];
    if ((mod === 2 || mod === 3) && sx != null && sy != null && tx != null && ty != null) {
      const i = (vi ?? 0) * scara, j = (vj ?? 0) * scara;
      const cx = sx + i, cy = sy + j, r = Math.hypot(i, j);
      const rtx = tx - cx, rty = ty - cy;
      let unghi = Math.atan2(-i * rty + j * rtx, -i * rtx - j * rty);
      if (mod === 2) { if (unghi >= -EPS_ARC) unghi -= 2 * Math.PI; } else if (unghi <= EPS_ARC) unghi += 2 * Math.PI;
      const a0 = Math.atan2(-j, -i);
      const cerc = 2 * Math.PI;
      for (let q = 0; q < 4; q++) {
        const t = (q * Math.PI) / 2;
        let d = unghi > 0 ? t - a0 : a0 - t;
        d = ((d % cerc) + cerc) % cerc;
        if (d <= Math.abs(unghi)) {
          pune(0, q === 0 ? cx + r : q === 2 ? cx - r : cx);
          pune(1, q === 1 ? cy + r : q === 3 ? cy - r : cy);
        }
      }
    }
    for (let k = 0; k < 3; k++) {
      const t = tinta[k] ?? null;
      if (t !== null) pune(k, t);
      poz[k] = t;
    }
    miscari++;
    if (scara !== MM_PE_INCH) inch = false;
  }
  if (miscari === 0) return null;
  // O axă fără nicio valoare (un program doar cu Z, de pildă) rămâne fără întindere, nu cu infinit.
  for (let k = 0; k < 3; k++) if (!Number.isFinite(min[k])) { min[k] = 0; max[k] = 0; }
  return { min, max, inch };
}

/** Cutiile mai multor fișiere (o foaie cu fișiere separate pe freză): minimul minimelor, maximul maximelor; `inch` doar dacă toate. */
export function unesteCutii(cutii: readonly (Cutie | null | undefined)[]): Cutie | null {
  const ale = cutii.filter((c): c is Cutie => c != null);
  if (ale.length === 0) return null;
  const min: [number, number, number] = [Infinity, Infinity, Infinity];
  const max: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  for (const c of ale) {
    for (let k = 0; k < 3; k++) {
      min[k] = Math.min(min[k] as number, c.min[k] as number);
      max[k] = Math.max(max[k] as number, c.max[k] as number);
    }
  }
  return { min, max, inch: ale.every((c) => c.inch) };
}

export type CursaMasina = { readonly X?: number; readonly Y?: number; readonly Z?: number };

/**
 * Axele pe care programul se întinde mai mult decât cursa mașinii (`$130`–`$132`, mm). Unde stă XY0 pe masă nu se știe, deci
 * se judecă doar întinderea (max − min); egală cu cursa trece. Un avertisment, nu un refuz.
 */
export function cursaDepasita(c: Cutie, cursa: CursaMasina): Array<{ readonly axa: 'X' | 'Y' | 'Z'; readonly intindere: number; readonly cursa: number }> {
  const rez: Array<{ readonly axa: 'X' | 'Y' | 'Z'; readonly intindere: number; readonly cursa: number }> = [];
  for (const [k, axa] of (['X', 'Y', 'Z'] as const).entries()) {
    const lim = cursa[axa];
    if (lim === undefined) continue;
    const intindere = (c.max[k] as number) - (c.min[k] as number);
    if (intindere > lim + 1e-9) rez.push({ axa, intindere, cursa: lim });
  }
  return rez;
}
