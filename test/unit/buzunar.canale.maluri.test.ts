/**
 * Malurile canalului cât freza (ADR 0153 §5, recenziile lui 3.Bt-12 și 3.Bt-13; felia 3.Bt-14): un canal netăiat are câte un loc
 * pe fiecare mal al culoarului de la R − ε, iar malurile aceleiași freze se unesc într-un singur avertisment, pe axa canalului,
 * când bucățile lor se apropie sub pragul malurilor. Nu se unesc canalele unui lanț (le desparte o lărgire tăiată), canalele de
 * peste un perete subțire și locurile a două freze diferite. Pe un canal pe care distanța la rădăcini are un platou, locurile
 * malurilor cad la capete diferite: pe 3.Bt-13 (locurile, la 0,1 mm) ieșeau două avertismente.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aproape, camere, caz, dr, E, exporta, F, lant, lemnLa, locul, P, PLONJARE } from './ajutor-canale.ts';
import type { Varfuri } from './ajutor-buzunar-legare.ts';

test('lanțul de canale netăiate, cu lărgiri între ele: un avertisment pe fiecare canal, în mijlocul lui (nu unite pe lanț)', async () => {
  // Recenziile lui 3.Bt-12: netăiatele se uneau pe lanț la cel mult raza frezei, deci canalele la 2 mm unul de altul ieșeau un
  // singur avertisment, în media lor, pe o lărgire tăiată. Strategia paralelă la 0°, cu plonjarea: niciun canal nu se taie. Cu
  // Ø0,4, canalele stau la 0,75 mm unul de altul (sub raza Ø6, peste pragul malurilor, 0,1 mm). Recenziile lui 3.Bt-13: cu Ø1 și
  // Ø1,2, lărgirile de 0,03 mm lasă locurile la 0,50 și 0,58 mm (cu pragul la 0,6 mm, un singur avertisment).
  const cazuri: ReadonlyArray<readonly [number, number, number, number, number]> = [
    [6, 1.5, 0.5, 6.004, 6], [5, 2, 0.5, 6.5, 6], [2, 2, 0.5, 6.5, 6], [3, 0.65, 0.1, 0.5, 0.4], [3, 0.47, 0.03, 1.1, 1], [3, 0.55, 0.03, 1.204, 1.2],
  ];
  for (const [N, a, b, wb, d] of cazuri) {
    const v = await exporta(caz(`lanț de ${N} canale de ${d} × ${a}`, lant(N, a, b, wb, d), [], [200, 100]), PLONJARE, { paralel: 0, diametru: d });
    assert.ok(v.acoperire, `${N} × ${a}: oracolul vede lemn`);
    // Cel mult cinci locuri, apoi „încă un canal” (șase canale: cinci locuri și unul numărat).
    assert.equal(v.canale.length, N, `${N} × ${a}: ${JSON.stringify(v.canale)}`);
    const spuse = v.canale.filter((c) => /canalul de lângă/.test(c));
    assert.equal(spuse.length, Math.min(N, 5), `${N} × ${a}: ${JSON.stringify(v.canale)}`);
    if (N > 5) assert.match(v.canale[5]!, /^i\/e: încă un canal cât freza sau mai îngust nu se taie/);
    const centre = Array.from({ length: N }, (_, i) => E + 20 + a / 2 + i * (a + b));
    const gasite = new Set(spuse.map(locul).map((q) => centre.findIndex((x) => aproape(q, x, F + 10, 0.002))));
    assert.ok(!gasite.has(-1) && gasite.size === spuse.length, `${N} × ${a}: fiecare loc în mijlocul altui canal: ${JSON.stringify(spuse.map(locul))}`);
    // Lemn în fiecare canal (la mijlocul lui, lângă peretele de sus), citit din G-code.
    for (const [i, x] of centre.entries()) assert.ok(lemnLa(v.program, { x, y: F + 10 + d / 2 - 0.02 }, d / 2), `${N} × ${a}, canalul ${i + 1}: lemn`);
    // Martorul: în camera din stânga nu rămâne lemn.
    assert.ok(!lemnLa(v.program, { x: E + 10, y: F + 10 }, d / 2), `${N} × ${a}: camera e tăiată`);
  }
});

test('un canal lung pe care distanța la rădăcini are un platou: un singur avertisment, pe axa canalului', async () => {
  // Recenziile lui 3.Bt-13: insula subțire paralelă cu peretele, la 6,000 mm de el; camera de deasupra insulei e rădăcina, la
  // aceeași distanță de tot canalul (un platou), deci locul cel mai depărtat cade oriunde pe fiecare mal, iar malurile ieșeau
  // două avertismente, la capete diferite.
  const cazuri: ReadonlyArray<readonly [Varfuri, Varfuri, number, number]> = [
    [dr(0, 0, 80, 40), dr(20, 6, 60, 7), 20, 60], [dr(0, 0, 200, 40), dr(20, 6, 180, 10), 20, 180],
  ];
  for (const [v, ins, x0, x1] of cazuri) {
    const r = await exporta(caz(`platou ${x1 - x0}`, v, [ins], [300, 100]), PLONJARE);
    assert.equal(r.canale.length, 1, JSON.stringify(r.canale));
    assert.ok(r.acoperire);
    const q = locul(r.canale[0]!);
    assert.ok(Math.abs(q.y - (F + 3)) <= 0.0005 && q.x >= E + x0 && q.x <= E + x1, JSON.stringify(q));
  }
});

test('„încă N canale” numără canalele, nu malurile: șase canale pe platou, cinci locuri și „încă un canal”', async () => {
  // Șase insule subțiri la 6,000 mm de peretele de jos, despărțite de goluri largi: sub fiecare, un canal pe platou.
  const insule = Array.from({ length: 6 }, (_, k) => dr(20 + 30 * k, 6, 40 + 30 * k, 7));
  const r = await exporta(caz('șase canale pe platou', dr(0, 0, 200, 40), insule, [300, 100]), PLONJARE);
  assert.equal(r.canale.length, 6, JSON.stringify(r.canale));
  assert.equal(r.canale.filter((c) => /canalul de lângă/.test(c)).length, 5, JSON.stringify(r.canale));
  assert.match(r.canale[5]!, /^i\/e: încă un canal cât freza sau mai îngust nu se taie/);
});

test('două canale de 0,1 mm cu Ø0,1, despărțite de un perete de 0,001: două avertismente, câte unul pe fiecare canal', async () => {
  // Malurile celor două canale stau la 0,001 + 2(R − ε) = 0,091 mm peste perete: sub pragul malurilor (0,1), dar peste un perete
  // nu se unesc niciodată (recenziile lui 3.Bt-13: fără limita 2(R − ε), un singur avertisment, pe perete).
  const w = 0.1, t = 0.001, y0 = 1 - t / 2 - w, y1 = 1 - t / 2, y2 = 1 + t / 2, y3 = 1 + t / 2 + w;
  const v = P([[0, 0], [2, 0], [2, y0], [4, y0], [4, 0], [6, 0], [6, 2], [4, 2], [4, y3], [2, y3], [2, 2], [0, 2]]);
  const r = await exporta(caz('două canale de 0,1 cu Ø0,1', v, [dr(2, y1, 4, y2)], [60, 60]), PLONJARE, { diametru: 0.1 });
  assert.equal(r.canale.length, 2, JSON.stringify(r.canale));
  const ys = r.canale.map((c) => locul(c).y).sort((a, b) => a - b);
  assert.ok(Math.abs(ys[0]! - (F + 1 - t / 2 - w / 2)) <= 0.0005 && Math.abs(ys[1]! - (F + 1 + t / 2 + w / 2)) <= 0.0005, JSON.stringify(ys));
});

test('canalul de 5,992 mm cu Ø6 și restul Ø5,995: două avertismente în același loc, câte unul pe freză (malurile se unesc doar pe aceeași freză)', async () => {
  // Marginile de la R − ε a două freze stau la cel puțin |R1 − R2| una de alta (distanța la pereți e 1-Lipschitz), iar frezele de
  // rest cer doar o rază mai mică (`rest.ts`): cu Ø6 și Ø5,995, locurile lor stau la 0,0025 mm. Canalul nu-l scoate niciuna, deci
  // fiecare își spune lățimea (recenziile lui 3.Bt-13).
  const r = await exporta(caz('5,992 cu restul Ø5,995', camere(5.992)), PLONJARE, { rest: 5.995 });
  assert.equal(r.canale.length, 2, JSON.stringify(r.canale));
  assert.ok(r.canale.every((c) => aproape(locul(c), E + 35, F + 15)), JSON.stringify(r.canale));
  assert.match(r.canale.find((c) => /\(Ø6\)/.test(c)) ?? '', /cel puțin 6\.001 mm/);
  assert.match(r.canale.find((c) => /\(Ø5\.995\)/.test(c)) ?? '', /cel puțin 5\.996 mm/);
});
