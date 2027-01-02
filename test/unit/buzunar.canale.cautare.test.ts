/**
 * Căutarea canalelor cât freza, pe bucăți mici (ADR 0153 §5; recenziile lui 3.Bt-14, felia 3.Bt-15): offsetul de la R − ε care
 * cade se spune (cu cutia buzunarului), cel mai apropiat punct al unei bucăți închise (toată bucla) ține și segmentul de la
 * ultimul eșantion la primul, iar malul opus al unui loc e primul punct al buclei pe normala spre regiune, doar paralel și aproape.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { avertismenteCanale, canaleNetaiate, malOpus, peBucata } from '../../src/cam/canale.ts';
import type { Contur } from '../../src/geom/contur.ts';
import { contur } from './ajutor-buzunar-legare.ts';
import { camere } from './ajutor-canale.ts';

test('offsetul de la R − ε care cade: un canal „necăutat”, cu cutia conturului, și avertismentul lui', () => {
  const c = contur(camere(6));
  let chemari = 0;
  const cazut = (): { readonly ok: false; readonly motiv: string } => { chemari++; return { ok: false, motiv: 'offsetul a eșuat: probă' }; };
  const r = canaleNetaiate(c, [], [{ miscari: [], raza: 3 }], cazut);
  assert.equal(chemari, 1);
  assert.deepEqual(r, [{ cutie: { minX: 0, minY: 0, maxX: 70, maxY: 30 }, raza: 3 }]);
  assert.deepEqual(avertismenteCanale(r), [
    'nu s-au putut căuta canalele cât freza (Ø6) ale buzunarului dintre (0.000, 0.000) și (70.000, 30.000): un canal lat cât freza sau mai îngust (sub 6.001 mm în desen) poate rămâne netăiat, fără alt semn; lărgește-l în desen sau alege o freză mai mică',
  ]);
  // Pe un nivel mutat (incrustația în trepte), lățimea din desen și locul nivelului.
  assert.deepEqual(avertismenteCanale(r, { delta: 0.5, unde: 'pe nivelul de sus' }), [
    'nu s-au putut căuta canalele cât freza (Ø6) ale buzunarului dintre (0.000, 0.000) și (70.000, 30.000) pe nivelul de sus: un canal lat cât freza sau mai îngust (sub 5.001 mm în desen) poate rămâne netăiat, fără alt semn; lărgește-l în desen sau alege o freză mai mică',
  ]);
});

test('un necăutat nu intră în cele cinci locuri spuse și nici în „încă N”', () => {
  const canale = [
    { cutie: { minX: 0, minY: 0, maxX: 1, maxY: 1 }, raza: 3 },
    ...Array.from({ length: 6 }, (_, k) => ({ q: { x: k, y: 0 }, raza: 3 })),
  ];
  const a = avertismenteCanale(canale);
  assert.equal(a.length, 7);
  assert.match(a[0]!, /^nu s-au putut căuta/);
  assert.equal(a.filter((x) => /^canalul de lângă/.test(x)).length, 5);
  assert.match(a[6]!, /^încă un canal cât freza/);
});

test('cel mai apropiat punct al unei bucăți închise ține și ultimul segment', () => {
  const piesa = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }];
  const q = { x: -0.1, y: 0.5 };
  assert.deepEqual(peBucata(q, piesa, true), { p: { x: 0, y: 0.5 }, d: 0.1 });
  // Deschisă, capetele nu se leagă.
  assert.ok(Math.abs(peBucata(q, piesa, false).d - Math.hypot(0.1, 0.5)) < 1e-12);
});

/** O buclă din linii (vârfurile în ordine; regiunea în stânga mersului). */
const linii = (...p: ReadonlyArray<readonly [number, number]>): Contur => ({ inchis: true, varfuri: p.map(([x, y]) => ({ p: { x, y }, s: { tip: 'L' } })) });
const aproapePct = (a: { readonly x: number; readonly y: number } | undefined, x: number, y: number): boolean =>
  a !== undefined && Math.abs(a.x - x) < 1e-12 && Math.abs(a.y - y) < 1e-12;

test('malul opus pe linii: primul punct pe normala spre regiune, paralel și sub prag; capătul fantei și o margine oblică, nimic', () => {
  // Culoarul de 10 × 0,01, trigonometric: regiunea în stânga.
  const culoar = linii([0, 0], [10, 0], [10, 0.01], [0, 0.01]);
  assert.ok(aproapePct(malOpus(culoar, { x: 4, y: 0 }, { x: 1, y: 0 }, 0.1), 4, 0.01));
  assert.ok(aproapePct(malOpus(culoar, { x: 4, y: 0.01 }, { x: -1, y: 0 }, 0.1), 4, 0));
  // Sub prag, nu la prag.
  assert.equal(malOpus(culoar, { x: 4, y: 0 }, { x: 1, y: 0 }, 0.01), undefined);
  // Capătul culoarului: normala merge în lungul lui (primul punct, la 10 mm).
  assert.equal(malOpus(culoar, { x: 10, y: 0.005 }, { x: 0, y: 1 }, 0.1), undefined);
  // Un capăt oblic (45°): normala din malul de jos taie întâi capătul, nu malul de sus, deci nimic (și nu malul de dincolo de el).
  const oblic = linii([0, 0], [10, 0], [9.99, 0.01], [0, 0.01]);
  assert.equal(malOpus(oblic, { x: 9.999, y: 0 }, { x: 1, y: 0 }, 0.1), undefined);
  assert.ok(aproapePct(malOpus(oblic, { x: 9.98, y: 0 }, { x: 1, y: 0 }, 0.1), 9.98, 0.01));
  // Două culoare paralele în aceeași buclă (un U): din malul de jos, primul e malul de sus al aceluiași culoar.
  const u = linii([0, 0], [10, 0], [10, 0.05], [0, 0.05], [0, 0.04], [9.99, 0.04], [9.99, 0.01], [0, 0.01]);
  assert.ok(aproapePct(malOpus(u, { x: 5, y: 0 }, { x: 1, y: 0 }, 0.1), 5, 0.01));
  // Malul de sus din două bucăți, a doua puțin înclinată: prelungirea ei (în afara segmentului) taie normala la 0,0096, sub malul
  // adevărat; doar segmentul contează.
  const frant = linii([0, 0], [10, 0], [10, 0.01], [5, 0.01], [0, 0.012]);
  assert.ok(aproapePct(malOpus(frant, { x: 6, y: 0 }, { x: 1, y: 0 }, 0.1), 6, 0.01));
});

test('malul opus lângă capătul rotunjit: cercul capătului, prelungit în culoar, nu contează (doar arcul)', () => {
  // Culoarul de 10 × 0,01 cu capătul din stânga un semicerc (centrul (0; 0,005), raza 0,005, trigonometric, prin stânga). Din
  // malul de jos, la x = 0,002, normala taie cercul capătului (în afara arcului) la 0,00042 și 0,00958, iar malul de sus la 0,01.
  const stadion: Contur = { inchis: true, varfuri: [
    { p: { x: 0, y: 0 }, s: { tip: 'L' } }, { p: { x: 10, y: 0 }, s: { tip: 'L' } }, { p: { x: 10, y: 0.01 }, s: { tip: 'L' } },
    { p: { x: 0, y: 0.01 }, s: { tip: 'A', bulge: 1 } },
  ] };
  const p = malOpus(stadion, { x: 0.002, y: 0 }, { x: 1, y: 0 }, 0.1);
  assert.ok(p && Math.abs(p.x - 0.002) < 1e-12 && Math.abs(p.y - 0.01) < 1e-12, JSON.stringify(p));
});

test('malul opus pe arce: culoarul pe arc (razele 1 și 1,01), din ambele maluri; la prag, nimic', () => {
  // Trigonometric: arcul de afară (0° → 90°, r 1,01), linia spre cel dinăuntru, arcul dinăuntru înapoi (90° → 0°, orar), linia.
  const b = Math.tan(Math.PI / 8);
  const arc: Contur = { inchis: true, varfuri: [
    { p: { x: 1.01, y: 0 }, s: { tip: 'A', bulge: b } }, { p: { x: 0, y: 1.01 }, s: { tip: 'L' } },
    { p: { x: 0, y: 1 }, s: { tip: 'A', bulge: -b } }, { p: { x: 1, y: 0 }, s: { tip: 'L' } },
  ] };
  const c = Math.SQRT1_2;
  const p1 = malOpus(arc, { x: 1.01 * c, y: 1.01 * c }, { x: -c, y: c }, 0.1);
  assert.ok(p1 && Math.abs(p1.x - c) < 1e-12 && Math.abs(p1.y - c) < 1e-12, JSON.stringify(p1));
  const p2 = malOpus(arc, { x: Math.cos(0.3), y: Math.sin(0.3) }, { x: Math.sin(0.3), y: -Math.cos(0.3) }, 0.1);
  assert.ok(p2 && Math.abs(p2.x - 1.01 * Math.cos(0.3)) < 1e-12 && Math.abs(p2.y - 1.01 * Math.sin(0.3)) < 1e-12, JSON.stringify(p2));
  assert.equal(malOpus(arc, { x: 1.01 * c, y: 1.01 * c }, { x: -c, y: c }, 0.01), undefined);
});
