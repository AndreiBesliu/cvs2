/**
 * Cât lucrează legarea buclelor amânate și liniile paralele (felia 3.Bt-7, recenzia lui 3.Bt-6, mărunțișul 2), pe numărători,
 * nu pe timp: același număr pe orice mașină. Se numără citirile vârfurilor (`varfuri[i]`) unor contururi puse într-un Proxy.
 *
 * - Camerele în L cu capul rotund de R 5,5, legate în șir prin gâturi de 2 mm (fiecare cameră e o rădăcină, cu o buclă scurtă
 *   în cap): pe 3.Bt-6, după fiecare legare de sus, căutarea mergând pe bucla lui Q judeca toate buclele amânate rămase, din
 *   toate camerele, în fiecare punct (~N²: 151 208 de citiri ale buclelor scurte la N = 10, 676 772 la N = 20). Acum o buclă
 *   amânată se leagă doar de pe bucle ale rădăcinii ei: ~146 de citiri pe cameră, liniar în N.
 * - Strategia paralelă cu N insule: pe 3.Bt-6, `legaturaInBuzunar` făcea marginea (segmentele și indexul conturului și ale
 *   tuturor insulelor) la fiecare capăt candidat: 8 764 de citiri pe insulă la 4 × 4 insule, 16 084 la 8 × 8. Acum marginea se
 *   face o dată pe traseu: 14 citiri pe insulă, oricâte ar fi.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ineleBuzunar, ordineInele, traseuBuzunar, type InelBuzunar } from '../../src/cam/buzunar.ts';
import { traseuParalel } from '../../src/cam/paralel.ts';
import { lungimeBucla } from '../../src/cam/parcurgere.ts';
import type { Contur } from '../../src/geom/contur.ts';
import { booleanContururi } from '../../src/geom/offset.ts';

const L = { tip: 'L' } as const;
const rect = (x0: number, y0: number, x1: number, y1: number): Contur => ({
  inchis: true, varfuri: [{ p: { x: x0, y: y0 }, s: L }, { p: { x: x1, y: y0 }, s: L }, { p: { x: x1, y: y1 }, s: L }, { p: { x: x0, y: y1 }, s: L }],
});
const cerc = (cx: number, cy: number, r: number): Contur => ({
  inchis: true, varfuri: [{ p: { x: cx + r, y: cy }, s: { tip: 'A', bulge: 1 } }, { p: { x: cx - r, y: cy }, s: { tip: 'A', bulge: 1 } }],
});
function uneste(a: Contur, b: Contur): Contur {
  const r = booleanContururi(a, b, 'reuniune');
  if (!r.ok || r.regiuni.length !== 1) assert.fail('reuniunea');
  return r.regiuni[0]!.exterior;
}
/** N camere în L (54 × 8, brațul de 8 × 44, capul de R 5,5 în (50, 40)), la 70 mm una de alta, legate prin gâturi de 2 mm. */
function camere(N: number): Contur {
  let c: Contur | null = null;
  for (let i = 0; i < N; i++) {
    const x0 = i * 70;
    let ch = uneste(uneste(rect(x0, -4, x0 + 54, 4), rect(x0 + 46, -4, x0 + 54, 40)), cerc(x0 + 50, 40, 5.5));
    if (i < N - 1) ch = uneste(ch, rect(x0 + 53, -1, x0 + 71, 1));
    c = c ? uneste(c, ch) : ch;
  }
  return c!;
}

/** Contorul și un contur cu aceleași vârfuri, citite printr-un Proxy care numără `varfuri[i]`. */
function numarat(): { readonly citiri: () => number; readonly prin: (c: Contur) => Contur } {
  let n = 0;
  const h: ProxyHandler<Contur['varfuri']> = {
    get(t, k, r) { if (typeof k === 'string' && /^\d+$/.test(k)) n++; return Reflect.get(t, k, r); },
  };
  return { citiri: () => n, prin: (c) => ({ inchis: c.inchis, varfuri: new Proxy(c.varfuri, h) }) };
}

test('camerele legate prin gâturi de 2 mm: buclele scurte se citesc liniar în numărul camerelor (o buclă amânată, doar din rădăcina ei)', () => {
  const rez = new Map<number, number>();
  for (const N of [10, 20]) {
    const c = camere(N);
    const ib = ineleBuzunar(c, 3, 2.4, []);
    if (!ib.ok) assert.fail(ib.motiv);
    assert.equal(ib.radacini.length, N, 'câte o rădăcină pe cameră');
    const ord = ordineInele(ib.radacini);
    const z = numarat();
    // Buclele scurte (sub π mm), citite prin Proxy; restul, neschimbate. Inelele sunt aceleași obiecte (copiii, ordinea).
    let scurte = 0;
    const prox = ord.map((x) => x as { bucle: Contur[] } & InelBuzunar);
    for (const x of prox) x.bucle = x.bucle.map((b) => (lungimeBucla(b) < Math.PI ? (scurte++, z.prin(b)) : b));
    assert.equal(scurte, N, 'o buclă scurtă pe cameră, în cap');
    const t = traseuBuzunar(c, prox, { zSigur: 5, avans: 1000, avansPlonjare: 300, sens: 'urcare', raza: 3, adancimi: [3, 6], coborare: { fel: 'rampa', unghi: 3 } });
    if (!t.ok) assert.fail(t.motiv);
    assert.ok(t.avertismente.some((a) => /se ridică și coboară/.test(a)), 'legarea de sus apare');
    rez.set(N, z.citiri());
  }
  const a = rez.get(10)!, b = rez.get(20)!;
  assert.ok(b / a < 2.5, `de la 10 la 20 de camere, citirile cresc de ${(b / a).toFixed(2)} ori (${a} → ${b}), nu liniar`);
  assert.ok(b < 300 * 20, `${b} citiri pe 20 de camere`);
});

test('strategia paralelă: marginea se face o dată pe traseu, deci fiecare insulă se citește de același număr de ori, oricâte ar fi', () => {
  const pe = new Map<number, number>();
  for (const G of [4, 8]) {
    const z = numarat();
    const W = 120, pas = W / G;
    const insule: Contur[] = [];
    for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) insule.push(z.prin(cerc(pas * (i + 0.5), pas * (j + 0.5), pas * 0.2)));
    const r = traseuParalel(rect(0, 0, W, W), { raza: 3, pasLateral: 2.4, unghi: 0, sens: 'urcare', adancimi: [3, 6], zSigur: 5, avans: 1000, avansPlonjare: 300 }, insule);
    if (!r.ok) assert.fail(r.motiv);
    assert.ok(r.linii > 300, `${r.linii} linii`);
    pe.set(G, z.citiri() / insule.length);
  }
  assert.ok(pe.get(4)! <= 50 && pe.get(8)! <= 50, `citiri pe insulă: ${pe.get(4)} la 4 × 4, ${pe.get(8)} la 8 × 8`);
  assert.equal(pe.get(4), pe.get(8), 'la fel pe insulă, oricâte insule');
});
