import { arieCuSemn } from '../geom/contur.ts';
import type { Contur, Punct } from '../geom/conturBaza.ts';
import { lungimeBucla, punctLa } from './parcurgere.ts';

/**
 * Urechile decupării 3D în afara fantelor (felia 20.2↑a-2, ADR 0352 §4). Pe drumul frezei în jurul unei piese cu o fantă (un
 * U, un C, un pieptene), drumul coboară pe un perete al fantei și urcă pe celălalt. Puntea unei urechi (coloana ei de pe axa
 * tăieturii, [c − h + R; c + h − R], ADR 0028 §2) ține piesa de lemnul de dincolo de tăietură, spre deșeu; dacă o altă
 * trecere a buclei taie și lemnul acela, urechea ține piesa de nimic (o găsea oracolul decupării: „3 urechi, cerute 4”).
 * Aici, o ureche e „în fantă” când lemnul de la 1 mm dincolo de marginea tăieturii ei (punctele p + n·(R + 1) de-a lungul
 * punții, n spre deșeu) e în discul frezei la o poziție a buclei, în toate punctele punții: între cele două tăieturi rămâne sub
 * 1 mm de lemn (pragul intrărilor, `MARJA_SCHELET`, ADR 0030 §3 c). Drumul de lângă punte nu dă alarme false: pe o latură
 * dreaptă sau la un colț convex, axa stă la cel puțin R + 1 de acele puncte; la un colț concav, celălalt braț taie tot lemnul
 * punții doar dacă ea stă toată la mai puțin de R de el, deci e tot o ureche care nu ține. Pur, doar + − × ÷ √ pe eșantioane.
 */

/** Lemnul cerut între tăietura urechii și o altă trecere a aceleiași bucle (mm): cât pragul intrărilor (ADR 0030 §3 c). */
export const LEMN_FANTA = 1;
/** Pasul eșantioanelor pe buclă și al căutării unui loc bun (mm). */
const PAS = 0.25;

type Esantioane = { readonly P: number; readonly p: readonly Punct[]; readonly afara: number };

const cache = new WeakMap<Contur, Esantioane>();

/** Eșantioanele buclei la pasul PAS și partea deșeului: +1 la dreapta mersului (bucla în sens trigonometric), −1 la stânga. */
function esantioane(c: Contur): Esantioane {
  const e = cache.get(c);
  if (e) return e;
  const P = lungimeBucla(c), n = Math.max(1, Math.ceil(P / PAS)), p: Punct[] = [];
  for (let k = 0; k < n; k++) {
    const q = punctLa(c, (k * P) / n);
    if (q) p.push(q.p);
  }
  const r = { P, p, afara: arieCuSemn(c) >= 0 ? 1 : -1 };
  cache.set(c, r);
  return r;
}

/**
 * Urechea cu centrul la `s` și jumătatea palierului `h`, pe bucla `c` a unei freze de rază `R`, e în fantă: lemnul de la
 * `LEMN_FANTA` dincolo de marginea tăieturii, spre deșeu, e la mai puțin de R de axa frezei (într-un eșantion al buclei, la
 * 0,25 mm: discul pierdut între două eșantioane e sub 0,003 mm) în TOATE punctele punții (cu palierul mai scurt decât freza,
 * doar în dreptul centrului). O punte căreia îi rămâne lemn măcar pe o parte ține (lângă un colț concav, celălalt braț o taie
 * doar pe lângă colț).
 */
export function urecheInFanta(c: Contur, s: number, h: number, R: number): boolean {
  const { P, p: pp, afara } = esantioane(c);
  if (!(P > 0)) return false;
  const lemn: Punct[] = [];
  const hp = Math.max(0, h - R), m = Math.max(1, Math.ceil((2 * hp) / PAS)), d = R + LEMN_FANTA;
  for (let k = 0; k <= m; k++) {
    let x = s - hp + (2 * hp * k) / m;
    x -= Math.floor(x / P) * P;
    const q = punctLa(c, x);
    if (q) lemn.push({ x: q.p.x + afara * q.t.y * d, y: q.p.y - afara * q.t.x * d });
  }
  const R2 = R * R - 1e-9;
  return lemn.length > 0 && lemn.every((a) => pp.some((q) => {
    const dx = q.x - a.x, dy = q.y - a.y;
    return dx * dx + dy * dy < R2;
  }));
}

/**
 * Centrele urechilor de pe bucla `c` (crescătoare, în [0, P)), cu cele din fante mutate pe cel mai apropiat loc bun din golul
 * lor (la pasul PAS, fără să se apropie de vecine sub W / 0,9, regula urechilor alese, ADR 0211); cele bune rămân pe loc. O
 * ureche fără niciun loc bun în golul ei rămâne unde era și e numărată în `ramase`. Rezultatul, crescător, în [0, P).
 */
export function urechiAfaraDinFante(
  c: Contur, centre: readonly number[], latime: number, R: number,
): { readonly centre: number[]; readonly mutate: number; readonly ramase: number[] } {
  const P = lungimeBucla(c), h = latime / 2, n = centre.length, gol = latime / 0.9;
  const rez = [...centre];
  let mutate = 0;
  const ramase: number[] = [];
  for (let k = 0; k < n; k++) {
    const c0 = rez[k] as number;
    if (!urecheInFanta(c, c0, h, R)) continue;
    const prev = n === 1 ? c0 - P : k === 0 ? (rez[n - 1] as number) - P : (rez[k - 1] as number);
    const next = n === 1 ? c0 + P : k === n - 1 ? (rez[0] as number) + P : (rez[k + 1] as number);
    const lo = prev + gol, hi = next - gol;
    // Pozițiile rămân desfășurate până la capăt (o ureche mutată peste vârful 0 rămâne între vecinele ei).
    let ales: number | null = null;
    for (let x = PAS; ales === null && (c0 - x >= lo || c0 + x <= hi); x += PAS) {
      for (const cand of [c0 - x, c0 + x]) {
        if (cand < lo || cand > hi) continue;
        if (!urecheInFanta(c, cand - Math.floor(cand / P) * P, h, R)) { ales = cand; break; }
      }
    }
    if (ales === null) ramase.push(c0);
    else { rez[k] = ales; mutate++; }
  }
  return { centre: rez.map((x) => x - Math.floor(x / P) * P).sort((a, b) => a - b), mutate, ramase };
}
