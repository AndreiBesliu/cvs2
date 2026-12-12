/**
 * Podeaua „la planul zero” (felia 19.1↑l, placa 19, răspunsul „a” al owner-ului): pe fiecare relief, planul zero (cota 0 a
 * compusului, la `dz` sub fața plăcii), dar niciodată mai sus de cel mai jos punct al reliefului; peste mai multe reliefuri,
 * cea mai adâncă; niciodată sub adâncimea operației (foaia). Pe hârtie, apoi pe lucrare, judecată de oracolul 3D: cu marginea
 * „trece”, la colțurile reliefului freza coboară azi până la podea (prin foaie); cu podeaua la planul zero, nicăieri sub el, iar
 * un relief cu un strat sub planul zero nu se taie de podea.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { adancimeLaPlanulZero } from '../../src/cam/reliefElement.ts';
import { grila, judeca, relief, T } from './ajutor-relief-finisare.ts';

const z = (...v: number[]): Float64Array => Float64Array.from(v);

test('pe hârtie: planul zero, cel mai jos punct, mai multe reliefuri, adâncimea operației, celulele goale, relieful plat', () => {
  // Relieful cu valorile ≥ 0, planul zero la 6 sub față (cotele în lume = valoarea − 6): podeaua la 6.
  assert.equal(adancimeLaPlanulZero([{ z: z(-6, -4, -1, -6), dz: -6 }], 18), 6);
  // Vârful la față (planZero lipsă): dz = −vârful (4), deci planul zero la 4.
  assert.equal(adancimeLaPlanulZero([{ z: z(-4, -2, 0), dz: -4 }], 18), 4);
  // Un strat sub planul zero (valoarea −2, cota −8): podeaua coboară la cel mai jos punct, 8, ca relieful să nu se taie.
  assert.equal(adancimeLaPlanulZero([{ z: z(-6, -8, -3), dz: -6 }], 18), 8);
  // Două reliefuri, cu planul zero la 4 și la 6 (cel mai adânc al doilea): cea mai adâncă, 6, oricare ar fi ordinea.
  assert.equal(adancimeLaPlanulZero([{ z: z(-4, -1), dz: -4 }, { z: z(-6, -2), dz: -6 }], 18), 6);
  assert.equal(adancimeLaPlanulZero([{ z: z(-6, -2), dz: -6 }, { z: z(-4, -1), dz: -4 }], 18), 6);
  // Un relief ridicat (nicio celulă la planul zero): podeaua tot la planul zero, nu la cel mai jos punct.
  assert.equal(adancimeLaPlanulZero([{ z: z(-5, -3), dz: -6 }], 18), 6);
  // Niciodată sub adâncimea operației: planul zero la 6, operația la 5 dă 5.
  assert.equal(adancimeLaPlanulZero([{ z: z(-6, -1), dz: -6 }], 5), 5);
  // Celulele goale (NaN) nu intră în cel mai jos punct.
  assert.equal(adancimeLaPlanulZero([{ z: z(NaN, -6, -2, NaN), dz: -6 }], 18), 6);
  // Un relief doar din celule goale: planul zero.
  assert.equal(adancimeLaPlanulZero([{ z: z(NaN, NaN), dz: -3 }], 18), 3);
  // Relieful plat, la fața plăcii (nimic de tăiat): null; fără reliefuri, null.
  assert.equal(adancimeLaPlanulZero([{ z: z(0, 0, 0), dz: 0 }], 18), null);
  assert.equal(adancimeLaPlanulZero([], 18), null);
});

/** Calota de rază 12 și înălțime 4 pe un relief de 24 × 24, celula 0,5 mm; în rest 0 (planul zero). */
const N = 48, C = 0.5;
const calota = grila(N, N, C, (x, y) => {
  const r = Math.hypot(x - 12, y - 12);
  return r < 10 ? 4 * (1 - (r / 10) ** 2) : 0;
});

test('pe lucrare, cu „trece”: la adâncimea foii, freza coboară la colțuri sub planul zero; la planul zero, nicăieri sub el', () => {
  const dz = -6, rel = relief(calota, N, N, C, T(20, 20), dz);
  const comun = { reliefuri: [rel], freza: { fel: 'bila' as const, raza: 1.5 }, margine: 'trece' as const, pasLateral: 0.6, pas: 3 };
  // Azi (adâncimea cât foaia, 18): la colțurile dreptunghiului, freza trece de planul zero.
  const azi = judeca({ nume: 'azi, 18', ...comun, adancime: 18 });
  const minAzi = Math.min(...azi.pasi.map((q) => q.z));
  assert.ok(minAzi < dz - 1, `azi, freza coboară sub planul zero la colțuri (minimul ${minAzi})`);
  // Cu podeaua la planul zero: nimic sub −6, relieful judecat la fel de oracol (fără scobituri, pasul pe material).
  const a = adancimeLaPlanulZero([{ z: rel.z, dz }], 18);
  assert.equal(a, 6);
  const nou = judeca({ nume: 'la planul zero', ...comun, adancime: a! });
  const minNou = Math.min(...nou.pasi.map((q) => q.z));
  assert.ok(minNou >= dz - 1e-9, `cu podeaua la planul zero, freza nu coboară sub el (minimul ${minNou})`);
  assert.ok(minNou <= dz + 1e-6, `planul zero se taie până la el (minimul ${minNou})`);
});

test('un strat sub planul zero nu se taie de podea: podeaua coboară la cel mai jos punct al reliefului', () => {
  // O groapă de 2 mm sub planul zero, lângă calotă (valorile până la −2): cu vârful la față, dz = −4.
  const gr = grila(N, N, C, (x, y) => {
    const g = Math.hypot(x - 18, y - 6);
    return Math.max(0, 4 * (1 - (Math.hypot(x - 10, y - 14) / 7) ** 2)) - (g < 4 ? 2 * (1 - (g / 4) ** 2) : 0);
  });
  const dz = -4, rel = relief(gr, N, N, C, T(10, 10), dz);
  const comun = { reliefuri: [rel], freza: { fel: 'bila' as const, raza: 1 }, margine: 'trece' as const, pasLateral: 0.4, pas: 3 };
  const a = adancimeLaPlanulZero([{ z: rel.z, dz }], 18)!;
  assert.ok(Math.abs(a - 6) < 0.05, `podeaua la fundul gropii, ~6 (${a})`);
  const r = judeca({ nume: 'groapa', ...comun, adancime: a });
  // Freza ajunge în groapă, sub planul zero (o podea la planul zero ar fi oprit-o la −4).
  const min = Math.min(...r.pasi.map((q) => q.z));
  assert.ok(min < dz - 1, `freza intră în groapă, sub planul zero (minimul ${min})`);
  assert.ok(min >= -a - 1e-9, 'și nu sub podea');
});
