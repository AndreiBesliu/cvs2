import { arc, cerculArcului, LINIE, numarSegmente, segment, type Contur, type Punct, type Segment, type Varf } from '../geom/contur.ts';
import type { Miscare } from '../ir/ir.ts';
import { degajeaza, type Degajare } from './degajari.ts';

/**
 * Parcurgerea unei bucle închise cu un profil Z(s): drumul pe care îl folosesc urechile (ADR 0028) și rampa (ADR 0029).
 * Pozițiile s se numără de la vârful 0, în sensul de mers, DESFĂȘURAT: s și s + P sunt același punct, iar un drum poate
 * porni oriunde și trece peste vârful 0, de câte ori e nevoie.
 */

/** Un nod al profilului: poziția desfășurată pe buclă și cota. Între două noduri, Z e liniar. */
export type Nod = { readonly s: number; readonly z: number };

/** O ruptură mai aproape de atât de un vârf e chiar vârful; o bucată mai scurtă e o linie (ADR 0028 §4). */
export const EPS_RUPTURA = 1e-6;

/** Lungimea exactă a unui segment: linia, sau arcul ca r·|θ|. */
function lungimeSegment(a: Punct, b: Punct, s: Segment): number {
  if (s.tip === 'A') {
    const { raza, baleiaj } = cerculArcului(a, b, s.bulge);
    return raza * Math.abs(baleiaj);
  }
  return Math.hypot(b.x - a.x, b.y - a.y);
}

/** Lungimea exactă a unei bucle închise: suma segmentelor, în ordine (aceeași sumă ca în `parcurge`). */
export function lungimeBucla(c: Contur): number {
  let p = 0;
  for (let i = 0; i < numarSegmente(c); i++) {
    const { a, b, s } = segment(c, i);
    p += lungimeSegment(a, b, s);
  }
  return p;
}

/** Z la poziția s, liniar între noduri. Pe o porțiune plată, exact cota ei. */
export function zLa(noduri: readonly Nod[], s: number): number {
  for (let i = 1; i < noduri.length; i++) {
    const a = noduri[i - 1] as Nod, b = noduri[i] as Nod;
    if (s <= b.s) {
      if (a.z === b.z || b.s - a.s <= 0) return b.z;
      const t = Math.min(1, Math.max(0, (s - a.s) / (b.s - a.s)));
      return a.z + (b.z - a.z) * t;
    }
  }
  return (noduri[noduri.length - 1] as Nod).z;
}

/** Punctul la fracțiunea f din lungimea segmentului: pe linie liniar, pe arc în unghi. */
function punctPeSegment(a: Punct, b: Punct, cerc: ReturnType<typeof cerculArcului> | undefined, f: number): Punct {
  if (!cerc) return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
  const u = cerc.start + cerc.baleiaj * f;
  return { x: cerc.centru.x + cerc.raza * Math.cos(u), y: cerc.centru.y + cerc.raza * Math.sin(u) };
}

export type RezultatParcurgere = { readonly ok: true; readonly miscari: readonly Miscare[] } | { readonly ok: false; readonly motiv: string };

/**
 * Avansul unei bucăți de lungime `lung` în plan, cu Z-ul schimbat cu `dz`: una care coboară merge pe verticală cel mult cu
 * avansul de plonjare, F = min(avans, avansPlonjare·L₃ / |ΔZ|) (ADR 0028 §4, ADR 0029 §3, ADR 0031 §3).
 */
export function avansCoborare(lung: number, dz: number, avans: number, avansPlonjare: number): number {
  return dz < 0 ? Math.min(avans, (avansPlonjare * Math.hypot(lung, dz)) / -dz) : avans;
}

/**
 * Mișcările de-a lungul buclei, de la primul nod la ultimul (pozițiile desfășurate, crescătoare). Freza e deja în
 * punctul primului nod, la cota lui.
 * - Fiecare segment se taie exact în nodurile din interiorul lui. Un nod la cel mult 1e-6 mm de un vârf e chiar vârful,
 *   cu cota nodului.
 * - O bucată de arc rămâne arc pe același cerc (elice unde Z se schimbă), afară de cele sub 1e-6 mm, care sunt linii: un
 *   arc cu startul în capăt ar fi cercul întreg (`baleiajArc`).
 * - O mișcare poartă Z doar dacă Z-ul se schimbă pe ea.
 * - O bucată care coboară merge pe verticală cel mult cu avansul de plonjare: F = min(avans, avansPlonjare·L₃ / |ΔZ|).
 * - La fiecare sosire într-un vârf care e Q-ul unei degajări (ADR 0032 §4), drumul Q → E → Q, la Z-ul curent; pornirea nu
 *   e o sosire.
 * - Pe un contur deschis, drumul nu se desfășoară: stă în [0; P] (ADR 0037, „Ce am măsurat” 6). După ultimul vârf n-ar
 *   urma segmentul 0, ci un G1 drept, la adâncime, de la capăt spre începutul căii, prin material.
 */
export function parcurge(
  c: Contur, noduri: readonly Nod[], avans: number, avansPlonjare: number, degajari?: readonly Degajare[],
): RezultatParcurgere {
  const n = numarSegmente(c);
  const primul = noduri[0], ultimul = noduri[noduri.length - 1];
  if (n === 0 || !primul || !ultimul || noduri.length < 2) return { ok: true, miscari: [] };
  const sDe = primul.s, sLa = ultimul.s;
  // Segmentele, cu începuturile lor pe o tură, adunate în ordine: aceeași sumă ca `lungimeBucla`.
  const seg: { a: Punct; b: Punct; s: Segment; L: number; inceput: number }[] = [];
  let P = 0;
  for (let i = 0; i < n; i++) {
    const { a, b, s } = segment(c, i);
    if (s.tip === 'C') return { ok: false, motiv: 'cubicele ajung la post doar ca biarce (T6, etapa 2)' };
    const L = lungimeSegment(a, b, s);
    seg.push({ a, b, s, L, inceput: P });
    P += L;
  }
  if (!(P > 0)) return { ok: true, miscari: [] };
  if (!c.inchis && !(sDe >= -EPS_RUPTURA && sLa <= P + EPS_RUPTURA)) {
    return { ok: false, motiv: `pe o cale deschisă, drumul de la ${sDe} la ${sLa} mm trece de capetele ei (0 și ${P} mm)` };
  }
  const m: Miscare[] = [];
  let zCur = primul.z;
  let urm = 1; // primul nod încă neemis
  // Primul segment desfășurat care se termină după pornire (mai mult de EPS).
  let k = Math.max(0, Math.floor(sDe / P) * n - n);
  const capatul = (kk: number): number => {
    const x = seg[kk % n] as (typeof seg)[number];
    const baza = Math.floor(kk / n) * P;
    return (baza === 0 ? x.inceput : baza + x.inceput) + x.L;
  };
  while (capatul(k) <= sDe + EPS_RUPTURA) k++;
  for (; ; k++) {
    const x = seg[k % n] as (typeof seg)[number];
    const baza = Math.floor(k / n) * P;
    const s0 = baza === 0 ? x.inceput : baza + x.inceput;
    const s1 = s0 + x.L;
    if (s0 >= sLa - EPS_RUPTURA) break;
    const sA = Math.max(s0, sDe);
    const cerc = x.s.tip === 'A' ? cerculArcului(x.a, x.b, x.s.bulge) : undefined;
    // Capătul bucății finale: vârful segmentului, sau un punct din interiorul lui, la sLa.
    const peVarf = s1 <= sLa + EPS_RUPTURA;
    const sCapat = peVarf ? s1 : sLa;
    const tinte: { s: number; z: number; capat: boolean }[] = [];
    while (urm < noduri.length - 1 && (noduri[urm] as Nod).s < sCapat - EPS_RUPTURA) {
      const nod = noduri[urm] as Nod;
      if (nod.s > sA + EPS_RUPTURA) tinte.push({ s: nod.s, z: nod.z, capat: false });
      // Un nod lipit de pornire, cu altă cotă, n-are unde să se emită: sărit, ar întinde coborârea pe tot segmentul
      // (recenzia feliei 2.5a). Cine construiește nodurile nu trebuie să ajungă aici.
      else if (nod.z !== zCur) return { ok: false, motiv: `nod de profil la sub ${EPS_RUPTURA} mm de pornire, cu altă cotă (${nod.z} față de ${zCur})` };
      urm++;
    }
    let zCapat: number;
    if (peVarf && Math.abs(sLa - s1) > EPS_RUPTURA) {
      zCapat = zLa(noduri, s1);
      while (urm < noduri.length - 1 && (noduri[urm] as Nod).s <= s1 + EPS_RUPTURA) {
        zCapat = (noduri[urm] as Nod).z;
        urm++;
      }
    } else {
      // Capătul drumului: cota ultimului nod, exact.
      zCapat = ultimul.z;
      urm = noduri.length - 1;
    }
    tinte.push({ s: sCapat, z: zCapat, capat: peVarf });
    let sPrec = sA;
    for (const t of tinte) {
      const p = t.capat ? x.b : punctPeSegment(x.a, x.b, cerc, (t.s - s0) / x.L);
      const la = t.z === zCur ? { X: p.x, Y: p.y } : { X: p.x, Y: p.y, Z: t.z };
      const lung = t.s - sPrec;
      const dz = t.z - zCur;
      const f = avansCoborare(lung, dz, avans, avansPlonjare);
      if (cerc && lung >= EPS_RUPTURA) {
        m.push({ tip: 'arc', la, centru: cerc.centru, sens: cerc.baleiaj > 0 ? 'trigonometric' : 'orar', avans: f });
      } else {
        m.push({ tip: 'taiere', la, avans: f });
      }
      zCur = t.z;
      sPrec = t.s;
      if (t.capat) degajeaza(m, p, degajari, avans);
    }
    if (!peVarf || s1 >= sLa - EPS_RUPTURA) break;
  }
  return { ok: true, miscari: m };
}

/** Punctul și direcția de mers (unitară) la poziția s, cu 0 ≤ s ≤ P, plus segmentul și fracțiunea din el. */
export function punctLa(c: Contur, s: number): { readonly p: Punct; readonly t: Punct; readonly i: number; readonly f: number } | null {
  const n = numarSegmente(c);
  let s0 = 0;
  for (let i = 0; i < n; i++) {
    const { a, b, s: seg } = segment(c, i);
    if (seg.tip === 'C') return null;
    const L = lungimeSegment(a, b, seg);
    if (s <= s0 + L || i === n - 1) {
      const f = L > 0 ? Math.min(1, Math.max(0, (s - s0) / L)) : 0;
      if (seg.tip === 'A') {
        const cerc = cerculArcului(a, b, seg.bulge);
        const u = cerc.start + cerc.baleiaj * f;
        const semn = cerc.baleiaj > 0 ? 1 : -1;
        return { p: punctPeSegment(a, b, cerc, f), t: { x: -Math.sin(u) * semn, y: Math.cos(u) * semn }, i, f };
      }
      const L2 = Math.hypot(b.x - a.x, b.y - a.y);
      if (!(L2 > 0)) return null;
      return { p: punctPeSegment(a, b, undefined, f), t: { x: (b.x - a.x) / L2, y: (b.y - a.y) / L2 }, i, f };
    }
    s0 += L;
  }
  return null;
}

/**
 * Bucata buclei închise c de la poziția s (luată modulo P), de lungime L (0 < L ≤ P), ca un contur deschis: segmentul de la
 * capăt se taie exact, o linie într-o linie, un arc într-un arc pe același cerc. O bucată sub 1e-6 mm e doar punctul din s.
 * Pe un contur deschis, poziția nu se ia modulo P (ADR 0037, „Ce am măsurat” 6): e o greșeală a apelantului, spusă tare.
 */
export function bucataBuclei(c: Contur, s: number, L: number): Contur {
  if (!c.inchis) throw new RangeError('bucata buclei cere o buclă închisă: pe o cale deschisă, poziția nu se desfășoară');
  const P = lungimeBucla(c);
  const r = incepeLa(c, P > 0 ? s - Math.floor(s / P) * P : 0);
  const start = r.varfuri[0]?.p ?? { x: 0, y: 0 };
  if (!(L > EPS_RUPTURA)) return { inchis: false, varfuri: [{ p: start, s: LINIE }] };
  const varfuri: Varf[] = [];
  let s0 = 0;
  for (let i = 0; i < numarSegmente(r); i++) {
    const { a, b, s: seg } = segment(r, i);
    const Ls = lungimeSegment(a, b, seg);
    if (s0 + Ls < L - EPS_RUPTURA) {
      varfuri.push({ p: a, s: seg });
      s0 += Ls;
      continue;
    }
    const f = Ls > 0 ? Math.min(1, (L - s0) / Ls) : 1;
    // Capătul la cel mult 1e-6 mm de începutul segmentului: bucata se oprește în vârf (fără segment de lungime zero). Lângă
    // capătul segmentului nu e nevoie de lipire: tăietura la f ≈ 1 diferă de vârf cu cel mult 1e-6 mm.
    if (f * Ls <= EPS_RUPTURA) return { inchis: false, varfuri: [...varfuri, { p: a, s: LINIE }] };
    const cerc = seg.tip === 'A' ? cerculArcului(a, b, seg.bulge) : undefined;
    const capat = punctPeSegment(a, b, cerc, f);
    // Pe arc, prima parte are baleiajul f·θ, deci bulge-ul tan(f·θ / 4), ca în `incepeLa`.
    const parte = seg.tip === 'A' ? arc(Math.tan((f * 4 * Math.atan(seg.bulge)) / 4)) : LINIE;
    return { inchis: false, varfuri: [...varfuri, { p: a, s: parte }, { p: capat, s: LINIE }] };
  }
  return { inchis: false, varfuri: [...varfuri, { p: start, s: LINIE }] };
}

/**
 * Capătul bucății de la vârful 0 al buclei închise c, de lungime L (ultimul vârf al lui `bucataBuclei(c, 0, L)`), pentru multe L
 * pe aceeași buclă (felia 3.Bt-6: căutarea punctului de unde se leagă o buclă amânată). Segmentele, lungimile și sumele lor se
 * calculează o dată, cu aceleași operații ca în `bucataBuclei`, în aceeași ordine, deci punctul e același, bit cu bit; segmentul
 * capătului se găsește prin înjumătățire.
 */
export function capatBucata(c: Contur): (L: number) => Punct {
  if (!c.inchis) throw new RangeError('capătul bucății cere o buclă închisă');
  const r = incepeLa(c, 0);
  const start = r.varfuri[0]?.p ?? { x: 0, y: 0 };
  const n = numarSegmente(r);
  const seg = Array.from({ length: n }, (_, i) => {
    const { a, b, s: sg } = segment(r, i);
    return { a, b, Ls: lungimeSegment(a, b, sg), cerc: sg.tip === 'A' ? cerculArcului(a, b, sg.bulge) : undefined };
  });
  // s0[i]: suma lungimilor segmentelor dinaintea lui i, adunate în ordine, ca `s0 += Ls` din `bucataBuclei`.
  const s0 = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) s0[i + 1] = s0[i]! + seg[i]!.Ls;
  return (L: number): Punct => {
    if (!(L > EPS_RUPTURA)) return start;
    // Primul segment i cu s0[i] + Ls ≥ L − ε (în `bucataBuclei`, cele dinainte se iau întregi).
    let lo = 0, hi = n;
    while (lo < hi) {
      const mij = (lo + hi) >> 1;
      if (s0[mij + 1]! < L - EPS_RUPTURA) lo = mij + 1; else hi = mij;
    }
    const x = seg[lo];
    if (!x) return start;
    const f = x.Ls > 0 ? Math.min(1, (L - s0[lo]!) / x.Ls) : 1;
    if (f * x.Ls <= EPS_RUPTURA) return x.a;
    return punctPeSegment(x.a, x.b, x.cerc, f);
  };
}

/**
 * Bucla închisă pornită din poziția s (ADR 0030 §4): un vârf la cel mult 1e-6 mm de s devine vârful 0; altfel segmentul
 * din s se taie acolo, o linie în două linii, un arc în două arce pe același cerc (baleiajele f·θ și (1 − f)·θ).
 */
export function incepeLa(c: Contur, s: number): Contur {
  const n = c.varfuri.length;
  const x = punctLa(c, s);
  if (!x || !c.inchis) return c;
  const { i, f } = x;
  const va = c.varfuri[i] as Varf;
  const vb = c.varfuri[(i + 1) % n] as Varf;
  const L = lungimeSegment(va.p, vb.p, va.s);
  const roteste = (k: number): Contur => ({ inchis: true, varfuri: [...c.varfuri.slice(k), ...c.varfuri.slice(0, k)] });
  if (f * L <= EPS_RUPTURA) return roteste(i);
  if ((1 - f) * L <= EPS_RUPTURA) return roteste((i + 1) % n);
  let inainte: Segment = LINIE, dupa: Segment = LINIE;
  if (va.s.tip === 'A') {
    const theta = 4 * Math.atan(va.s.bulge);
    inainte = arc(Math.tan((f * theta) / 4));
    dupa = arc(Math.tan(((1 - f) * theta) / 4));
  }
  const varfuri: Varf[] = [{ p: x.p, s: dupa }];
  for (let k = 1; k < n; k++) varfuri.push(c.varfuri[(i + k) % n] as Varf);
  varfuri.push({ p: va.p, s: inainte });
  return { inchis: true, varfuri };
}
