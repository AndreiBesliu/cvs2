/**
 * Urechea feliei tăiată la golul dintre insule (felia 21.C↑j, ADR 0394): distanța de la segmentul frezei la partea din gol a
 * cilindrului urechii, pe hârtie și față de o căutare densă pe puncte. Niciodată mai mare decât cea adevărată (freza nu intră în
 * lemnul urechii din gol) și cel mult cu trei bucăți ale marginii (0,15 mm) mai mică: două scăzute anume, plus marginea insulei
 * ținută până la o bucată în afara cilindrului (lângă trecerea dintre ele).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conturCerc, conturDreptunghi } from '../../src/geom/conturBaza.ts';
import { distantaUreche, type ObstacolRelief } from '../../src/cam/reliefFinisare.ts';
import { PAS_URECHE_TAIATA, urecheTaiata } from '../../src/cam/urecheTaiata.ts';

const h = PAS_URECHE_TAIATA;
/** Discul urechii: raza 5 în jurul originii, vârful la −8. */
const DISC = { x: 0, y: 0, raza: 5, z: -8 };

/** Urechea tăiată de insule (cu verificarea că le atinge). */
function taiata(u: Omit<ObstacolRelief, 'taiat'>, insule: Parameters<typeof urecheTaiata>[1]): ObstacolRelief {
  const t = urecheTaiata(u, insule);
  assert.ok(t, 'urechea ar trebui să intre pe insulă');
  return { ...u, taiat: t };
}

/** Distanța în (x, y) (un segment de lungime zero), cu marginea așteptată pe hârtie: în [adevarata − 3h, adevarata]. */
function areDistanta(u: ObstacolRelief, x: number, y: number, adevarata: number): void {
  const w = distantaUreche(u, x, y, x, y);
  assert.ok(w <= adevarata + 1e-9 && w >= adevarata - 3 * h - 1e-9, `(${x}, ${y}): ${w}, pe hârtie ${adevarata}`);
}

test('21.C↑j, pe hârtie: discul de rază 5 tăiat de un pătrat de la x = 3; partea din gol e discul din stânga dreptei', () => {
  const u = taiata(DISC, [conturDreptunghi(3, -10, 7, 20)]);
  // În gol: 0.
  assert.equal(distantaUreche(u, 0, 0, 0, 0), 0);
  assert.equal(distantaUreche(u, 2.9, 0, 2.9, 0), 0);
  // Pe insulă, în cilindru: până la dreapta x = 3.
  areDistanta(u, 6 - 2, 0, 1);
  areDistanta(u, 4.5, 2, 1.5);
  // Afară, de partea golului: cilindrul întreg, exact (punctul lui cel mai apropiat e în gol).
  assert.equal(distantaUreche(u, -7, 0, -7, 0), 2);
  assert.equal(distantaUreche(u, 0, -9, 0, -9), 4);
  // Afară, în fața insulei: până la latura x = 3 a părții din gol (punctul (3, 0) e în gol, pe marginea insulei).
  areDistanta(u, 8, 0, 5);
  areDistanta(u, 8, 6, Math.hypot(5, 2));
  // Un segment pe insulă care trece în gol: 0; unul doar pe insulă: până la dreaptă.
  assert.equal(distantaUreche(u, 6, 0, 1, 0), 0);
  const w = distantaUreche(u, 4, -1, 4, 1);
  assert.ok(w <= 1 + 1e-9 && w >= 1 - 3 * h, `segmentul de la x = 4: ${w}`);
});

test('21.C↑j, pe hârtie: insula e un cerc (arce) de rază 4 cu centrul la (8, 0); partea din gol e discul fără el', () => {
  const u = taiata(DISC, [conturCerc(8, 0, 4)]);
  // (6, 0) e pe insulă: cel mai apropiat punct al golului e (4, 0), pe cercul insulei, în disc.
  areDistanta(u, 6, 0, 2);
  areDistanta(u, 5, 0, 1);
  assert.equal(distantaUreche(u, 3.9, 0, 3.9, 0), 0);
  // Afară, de cealaltă parte: cilindrul întreg.
  assert.equal(distantaUreche(u, -6, 0, -6, 0), 1);
});

test('21.C↑j, pe hârtie: același cerc al insulei, din patru cubice (sfertul de cerc Bézier, abaterea sub 0,002 mm)', () => {
  const k = 4 * 0.5522847498, C = (x1: number, y1: number, x2: number, y2: number) => ({ tip: 'C' as const, c1: { x: x1, y: y1 }, c2: { x: x2, y: y2 } });
  const cerc = {
    inchis: true,
    varfuri: [
      { p: { x: 12, y: 0 }, s: C(12, k, 8 + k, 4) }, { p: { x: 8, y: 4 }, s: C(8 - k, 4, 4, k) },
      { p: { x: 4, y: 0 }, s: C(4, -k, 8 - k, -4) }, { p: { x: 8, y: -4 }, s: C(8 + k, -4, 12, -k) },
    ],
  };
  const u = taiata(DISC, [cerc]);
  for (const [x, y, d] of [[6, 0, 2], [5, 0, 1], [5.5, 1, 4 - Math.hypot(2.5, 1)]] as const) {
    const w = distantaUreche(u, x, y, x, y);
    assert.ok(w <= d + 0.002 && w >= d - 3 * h - 0.002, `(${x}, ${y}): ${w}, pe hârtie ${d}`);
  }
  assert.equal(distantaUreche(u, 3.9, 0, 3.9, 0), 0);
});

test('21.C↑j, pe hârtie: o insulă abia intrată în cilindru (de la x = 4,5) îl taie și ea', () => {
  const u = taiata(DISC, [conturDreptunghi(4.5, -10, 5, 20)]);
  areDistanta(u, 4.8, 0, 0.3);
  assert.equal(distantaUreche(u, 4.4, 0, 4.4, 0), 0);
});

test('21.C↑j: un cilindru care nu atinge nicio insulă rămâne întreg, iar distanța e cea de până acum, bit cu bit', () => {
  assert.equal(urecheTaiata(DISC, [conturDreptunghi(6, -10, 4, 20)]), null);
  assert.equal(urecheTaiata(DISC, []), null);
  // Fără `taiat`: max(0, distanța la segmentul urechii − raza), ca în 21.C↑e.
  const cul = { x: 0, y: 0, x2: 10, y2: 0, raza: 3, z: -8 };
  for (const [ax, ay, bx, by] of [[5, 7, 6, 8], [-4, 0, -4, 1], [12, 4, 20, 9], [3, 1, 4, 1]] as const) {
    const d = Math.max(0, Math.min(...[[ax, ay], [bx, by]].map(([x, y]) => {
      const s = Math.min(1, Math.max(0, x! / 10));
      return Math.hypot(x! - 10 * s, y!);
    })) - 3);
    assert.equal(distantaUreche(cul, ax, ay, bx, by), d);
  }
});

test('21.C↑j: un culoar cu partea din capăt pe o insulă; față de o căutare densă, distanța nu trece niciodată de cea adevărată', () => {
  // Culoarul de la (0, 0) la (12, 3), raza 4; insula: un dreptunghi cu un gol rotund (regiunea par-impar), peste capătul lui.
  const u0 = { x: 0, y: 0, x2: 12, y2: 3, raza: 4, z: -8 }, insule = [conturDreptunghi(9, -6, 12, 14), conturCerc(14, 2, 1.5)];
  const u = taiata(u0, insule), t = u.taiat!;
  // Punctele golului, pe o grilă de 0,02 mm: în cilindru și nu pe insulă.
  const gol: number[] = [], pas = 0.02;
  const inCilindru = (x: number, y: number): boolean => {
    const s = Math.min(1, Math.max(0, (x * 12 + y * 3) / 153));
    return Math.hypot(x - 12 * s, y - 3 * s) <= 4;
  };
  for (let x = -4.5; x <= 16.5; x += pas) for (let y = -4.5; y <= 7.5; y += pas) if (inCilindru(x, y) && !t.peInsula(x, y)) gol.push(x, y);
  // Segmente din sămânță (pe insulă, lângă ea și departe): distanța la puncte e o margine de sus a celei adevărate, plus pasul grilei.
  let sem = 7;
  const rnd = (): number => { sem = (sem * 1103515245 + 12345) % 2147483648; return sem / 2147483648; };
  let judecate = 0;
  for (let k = 0; k < 120; k++) {
    const ax = 6 + rnd() * 14, ay = -6 + rnd() * 14, bx = ax + (rnd() - 0.5) * 2, by = ay + (rnd() - 0.5) * 2;
    const w = distantaUreche(u, ax, ay, bx, by);
    let dGrila = Infinity;
    for (let q = 0; q < gol.length; q += 2) {
      const px = gol[q]!, py = gol[q + 1]!, dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy;
      const s = L2 > 0 ? Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / L2)) : 0;
      dGrila = Math.min(dGrila, Math.hypot(px - (ax + s * dx), py - (ay + s * dy)));
    }
    judecate++;
    // Adevărata e între dGrila − pas·√2 și dGrila (punctele grilei sunt în gol).
    assert.ok(w <= dGrila + 1e-9, `segmentul ${k}: ${w} peste ${dGrila} (adevărata e cel mult atât)`);
    assert.ok(w >= dGrila - pas * Math.SQRT2 - 3 * h - 1e-9, `segmentul ${k}: ${w}, cu mult sub ${dGrila}`);
  }
  assert.equal(judecate, 120);
});
