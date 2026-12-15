/**
 * Urechea feliei tăiată la golul dintre insule (felia 21.C↑j, ADR 0394): distanța de la segmentul frezei la partea din gol a
 * cilindrului urechii, pe hârtie și față de o căutare densă pe puncte, cu golul socotit aici, din forme (nu din codul verificat;
 * recenzia lui 21.C↑j, felia 21.C↑j-2). Niciodată mai mare decât cea adevărată (freza nu intră în lemnul urechii din gol), pe
 * insule din linii, cum sunt contururile feliilor (la arce și cubice, afară de golurile mai subțiri decât săgeata unei coarde,
 * 21.C↑j-3), și cel mult cu trei bucăți ale marginii (0,15 mm) mai mică: două scăzute anume, plus o jumătate de bucată a
 * cilindrului ținută pe insulă, lângă trecerea dintre ele.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { conturCerc, conturDreptunghi, type Contur } from '../../src/geom/conturBaza.ts';
import { inRegiune } from '../../src/geom/distanta.ts';
import { distantaUreche, type ObstacolRelief } from '../../src/cam/reliefFinisare.ts';
import { insuleInBenzi, PAS_URECHE_TAIATA, urecheTaiata } from '../../src/cam/urecheTaiata.ts';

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

/** Generatorul probelor (mulberry32): numere în [0, 1), aceleași la fiecare rulare. */
function generator(samanta: number): () => number {
  let a = samanta >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Distanța de la (px, py) la segmentul A → B, pe hârtie. */
function laSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy;
  const s = L2 > 0 ? Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / L2)) : 0;
  return Math.hypot(px - (ax + s * dx), py - (ay + s * dy));
}

test('21.C↑j: un culoar cu partea din capăt pe o insulă cu un gol rotund; față de o căutare densă pe hârtie, distanța nu trece de cea găsită pe grila golului', () => {
  // Culoarul de la (0, 0) la (12, 3), raza 4; insula: dreptunghiul de la (9, −6), 12 × 14, cu golul rotund (14, 2, 1,5), citite
  // par-impar. Golul insulei e cu totul în cutia culoarului (și în culoar): un cod care l-ar uita îl ia drept insulă.
  const u0 = { x: 0, y: 0, x2: 12, y2: 3, raza: 4, z: -8 }, insule = [conturDreptunghi(9, -6, 12, 14), conturCerc(14, 2, 1.5)];
  const u = taiata(u0, insule);
  // Golul, pe hârtie: în culoar și nu pe insulă (în dreptunghi și nu în cercul golului).
  const peInsula = (x: number, y: number): boolean => x >= 9 && x <= 21 && y >= -6 && y <= 8 && Math.hypot(x - 14, y - 2) >= 1.5;
  const gol: number[] = [], pas = 0.02;
  for (let x = -4.5; x <= 16.5; x += pas) for (let y = -4.5; y <= 7.5; y += pas) if (laSegment(x, y, 0, 0, 12, 3) <= 4 && !peInsula(x, y)) gol.push(x, y);
  const rnd = generator(7);
  let judecate = 0, langaGol = 0;
  for (let k = 0; k < 160; k++) {
    // Segmente din sămânță: pe insulă, în golul ei, lângă ele și departe.
    const ax = 6 + rnd() * 14, ay = -6 + rnd() * 14, bx = ax + (rnd() - 0.5) * 2, by = ay + (rnd() - 0.5) * 2;
    const w = distantaUreche(u, ax, ay, bx, by);
    let dGrila = Infinity;
    for (let q = 0; q < gol.length; q += 2) dGrila = Math.min(dGrila, laSegment(gol[q]!, gol[q + 1]!, ax, ay, bx, by));
    judecate++;
    if (laSegment(14, 2, ax, ay, bx, by) < 2.5) langaGol++;
    // Adevărata e între dGrila − pas·√2 și dGrila (punctele grilei sunt în gol).
    assert.ok(w <= dGrila + 1e-9, `segmentul ${k}: ${w} peste ${dGrila} (adevărata e cel mult atât)`);
    assert.ok(w >= dGrila - pas * Math.SQRT2 - 3 * h - 1e-9, `segmentul ${k}: ${w}, cu mult sub ${dGrila}`);
  }
  assert.equal(judecate, 160);
  assert.ok(langaGol >= 8, `${langaGol} segmente lângă golul insulei`);
});

test('21.C↑j, pe hârtie: un gol al insulei și o insulă mică, amândouă cu totul în cilindru, se văd', () => {
  // Insula: dreptunghiul de la x = −1 spre dreapta, cu golul rotund (2, 0, 1); alături, în partea din gol, insula mică (−3, 0, 0,8).
  const u = taiata(DISC, [conturDreptunghi(-1, -10, 20, 20), conturCerc(2, 0, 1), conturCerc(-3, 0, 0.8)]);
  // În golul insulei: ocrotit.
  assert.equal(distantaUreche(u, 2, 0, 2, 0), 0);
  assert.equal(distantaUreche(u, 2.6, 0.3, 2.6, 0.3), 0);
  // Pe insulă, lângă golul ei: până la marginea golului, nu până la x = −1.
  areDistanta(u, 4.5, 0, 1.5);
  areDistanta(u, 2, 2.5, 1.5);
  // Pe insula mică: până la marginea ei (nu 0, ca în gol).
  areDistanta(u, -3, 0, 0.8);
  areDistanta(u, -3, 0.5, 0.3);
  // Afară: în fața insulei, până la golul ei; de partea golului, cilindrul întreg.
  areDistanta(u, 7, 0, 4);
  assert.equal(distantaUreche(u, -7, 2, -7, 2), Math.hypot(7, 2) - 5);
});

test('21.C↑j, pe hârtie: o insulă care îmbracă cilindrul la 0,03 mm în afara lui (de la x = −4 spre dreapta) lasă golul doar la stânga', () => {
  // Insula: cercul de rază 5,03 în jurul urechii, tăiat de dreapta x = −4 (coarda, apoi arcul mare, orar). Marginea ei de pe arc
  // e în afara cilindrului, deci nu e marginea golului: golul e doar calota din stânga dreptei.
  const y0 = Math.sqrt(5.03 * 5.03 - 16), baleiaj = 2 * Math.PI - 2 * Math.atan2(y0, 4);
  const insula: Contur = { inchis: true, varfuri: [
    { p: { x: -4, y: -y0 }, s: { tip: 'L' } },
    { p: { x: -4, y: y0 }, s: { tip: 'A', bulge: -Math.tan(baleiaj / 4) } },
  ] };
  const u = taiata(DISC, [insula]);
  // Pe insulă, în cilindru: până la dreapta x = −4.
  areDistanta(u, 4.5, 0, 8.5);
  areDistanta(u, 0, 4, Math.hypot(4, 4 - Math.sqrt(9)));
  areDistanta(u, -3.5, 0, 0.5);
  // Afară, pe insulă, în dreapta: tot până la dreaptă (punctul cilindrului cel mai apropiat e pe insulă).
  areDistanta(u, 5.2, 0, 9.2);
  // În gol: 0.
  assert.equal(distantaUreche(u, -4.5, 0, -4.5, 0), 0);
});

test('21.C↑j, pe hârtie: o insulă cu marginea în zigzag mai des decât o bucată, de-a lungul culoarului, nu ascunde golul dintre dinți', () => {
  // Culoarul de la (−20, 0) la (20, 0), raza 5: latura de sus e y = 5, eșantionată din 0,05 în 0,05 de la x = −20. Insula vine de
  // sus până la un zigzag cu dinții la y = 4,99 (în culoar) și vârfurile dintre ei la y = 5,02, din 0,05 în 0,05, cu dinții chiar
  // pe mijlocul bucăților laturii. Mijloacele bucăților zigzagului sunt la y = 5,005, în afara culoarului; între dinți, latura e
  // în gol. Punctul (0,025, 6), deasupra unui dinte, e la ~1 mm de gol. La dreapta, de la x = 12 la 15, insula coboară adânc în
  // culoar (până la y = 3), deci urechea e tăiată oricum.
  const v: Array<{ x: number; y: number }> = [{ x: -10, y: 12 }];
  for (let j = 0; j <= 400; j++) {
    const x = -10 + 0.05 * j;
    v.push({ x, y: 5.02 });
    if (j < 400) v.push({ x: x + 0.025, y: 4.99 });
  }
  v.push({ x: 12, y: 5.02 }, { x: 12, y: 3 }, { x: 15, y: 3 }, { x: 15, y: 12 });
  const insula: Contur = { inchis: true, varfuri: v.map((p) => ({ p, s: { tip: 'L' as const } })) };
  const u = taiata({ x: -20, y: 0, x2: 20, y2: 0, raza: 5, z: -8 }, [insula]);
  // Golul cel mai apropiat de (0,025, 6): latura y = 5, unde zigzagul e deasupra ei (la 0,025 / 3 de vârful dintelui).
  const adevarata = Math.hypot(0.025 / 3, 1);
  for (const [x, y, d] of [[0.025, 6, adevarata], [3.025, 5.5, Math.hypot(0.025 / 3, 0.5)], [-6.975, 8, Math.hypot(0.025 / 3, 3)]] as const) {
    const w = distantaUreche(u, x, y, x, y);
    assert.ok(w <= d + 1e-9 && w >= d - 3 * h - 1e-9, `(${x}, ${y}): ${w}, pe hârtie ${d}`);
  }
});

/** Zigzagul de lângă latura de sus a culoarului (−20, 0)–(20, 0), raza 5, cu dinții la `dinte` și insula adâncă de la x = 12. */
function zigzag(dinte: number): Contur {
  const v: Array<{ x: number; y: number }> = [{ x: -10, y: 12 }];
  for (let j = 0; j <= 400; j++) {
    const x = -10 + 0.05 * j;
    v.push({ x, y: 5.02 });
    if (j < 400) v.push({ x: x + 0.025, y: dinte });
  }
  v.push({ x: 12, y: 5.02 }, { x: 12, y: 3 }, { x: 15, y: 3 }, { x: 15, y: 12 });
  return { inchis: true, varfuri: v.map((p) => ({ p, s: { tip: 'L' as const } })) };
}

test('21.C↑j-2 (a doua recenzie), pe hârtie: zigzagul cu dinții chiar pe latura culoarului (sau la 1e-10 deasupra) nu ascunde golul', () => {
  for (const dinte of [5, 5 + 1e-10]) {
    const u = taiata({ x: -20, y: 0, x2: 20, y2: 0, raza: 5, z: -8 }, [zigzag(dinte)]);
    // Între dinți, latura y = 5 e în gol: (0,025, 6) e la 1 mm de ea (atinge dintele de deasupra).
    const w = distantaUreche(u, 0.025, 6, 0.025, 6);
    assert.ok(w <= 1 + 1e-9 && w >= 1 - 3 * h - 1e-9, `dintele la ${dinte}: ${w}, pe hârtie 1`);
  }
});

test('21.C↑j-2 (a doua recenzie), pe hârtie: o insulă lipită de latura unui culoar oblic (la 0 sau 1e-12 în afara ei) nu ascunde golul din spatele ei', () => {
  // Culoarul de la (0, 0), la 30°, lung de 10, raza 2. Insula, în sistemul culoarului (u de-a lungul, v spre stânga): lipită de
  // latura v = 2 de la u = 2 la 7 (la δ în afară), cu un dinte care intră în culoar de la u = 7 la 8 (până la v = 1).
  const cs = Math.cos(Math.PI / 6), sn = Math.sin(Math.PI / 6), lume = (uu: number, vv: number) => ({ x: uu * cs - vv * sn, y: uu * sn + vv * cs });
  for (const delta of [0, 1e-12]) {
    const insula: Contur = { inchis: true, varfuri: [[2, 2 + delta], [7, 2 + delta], [7, 1], [8, 1], [8, 7], [2, 7]].map(([uu, vv]) => ({ p: lume(uu!, vv!), s: { tip: 'L' as const } })) };
    const u = taiata({ x: 0, y: 0, x2: 10 * cs, y2: 10 * sn, raza: 2, z: -8 }, [insula]);
    // Deasupra laturii, pe insulă, la 0,3 de ea: golul e chiar sub ea (latura e a golului, insula doar o atinge).
    const p = lume(4, 2.3), w = distantaUreche(u, p.x, p.y, p.x, p.y);
    assert.ok(w <= 0.3 + 1e-6 && w >= 0.3 - 3 * h - 1e-6, `δ = ${delta}: ${w}, pe hârtie 0,3`);
  }
});

test('21.C↑j-2: „e pe o insulă?” pe benzi de y dă exact ce dă inRegiune, pe insule din linii, arce și cubice', () => {
  const rnd = generator(11), k = 4 * 0.5522847498;
  const C = (x1: number, y1: number, x2: number, y2: number) => ({ tip: 'C' as const, c1: { x: x1, y: y1 }, c2: { x: x2, y: y2 } });
  const insule: Contur[] = [conturDreptunghi(-3, -2, 9, 6), conturCerc(1, 1, 1.2), conturCerc(-6, 3, 2.5)];
  insule.push({ inchis: true, varfuri: [
    { p: { x: 9, y: 0 }, s: C(9, k, 5 + k, 4) }, { p: { x: 5, y: 4 }, s: C(5 - k, 4, 1, k) },
    { p: { x: 1, y: 0 }, s: C(1, -k, 5 - k, -4) }, { p: { x: 5, y: -4 }, s: C(5 + k, -4, 9, -k) },
  ] });
  // Un poligon des, ca un contur de felie (un vârf la 0,05 mm).
  const v: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < 1600; i++) { const a = (2 * Math.PI * i) / 1600, r = 7 + 0.4 * Math.sin(11 * a); v.push({ x: r * Math.cos(a), y: r * Math.sin(a) }); }
  insule.push({ inchis: true, varfuri: v.map((p) => ({ p, s: { tip: 'L' as const } })) });
  const peInsula = insuleInBenzi(insule, -8, 8);
  let n = 0, inauntru = 0;
  for (let q = 0; q < 6000; q++) {
    // Puncte oarecare, și puncte chiar pe vârfurile poligonului (raza ridicată trece pe lângă ele).
    const p = q % 5 === 0 ? v[Math.floor(rnd() * v.length)]! : { x: -9 + rnd() * 18, y: -8 + rnd() * 16 };
    const a = peInsula(p.x, p.y), b = inRegiune(p, insule);
    assert.equal(a, b, `(${p.x}, ${p.y}): pe benzi ${a}, inRegiune ${b}`);
    n++; if (b) inauntru++;
  }
  assert.ok(n === 6000 && inauntru > 1000 && inauntru < 5000, `${inauntru} din ${n} pe insule`);
  // În afara benzilor (y peste 8), aceeași întrebare, fără index.
  assert.equal(insuleInBenzi(insule, -1, 1)(0, 5), inRegiune({ x: 0, y: 5 }, insule));
});

test('21.C↑j, pe hârtie: insula e un cerc dintr-un singur arc cu bulge-ul uriaș (|β| peste 1e154), pe o coardă minusculă', () => {
  // Cercul (8, 0), raza 4, ca un arc de la (12, c/2) la (12, −c/2), trigonometric, cu β = 16 / c, închis cu linia coardei.
  const c = 1.6e-154, insula: Contur = { inchis: true, varfuri: [
    { p: { x: 12, y: c / 2 }, s: { tip: 'A', bulge: 16 / c } },
    { p: { x: 12, y: -c / 2 }, s: { tip: 'L' } },
  ] };
  const u = taiata(DISC, [insula]);
  areDistanta(u, 6, 0, 2);
  areDistanta(u, 5, 0, 1);
  assert.equal(distantaUreche(u, 3.9, 0, 3.9, 0), 0);
});

test('21.C↑j: urechea tăiată (`urecheTaiata.ts`) și textul lui `distantaUreche` nu cheamă Math.hypot și celelalte funcții care pot diferi între motoare (`distSegmente`, comun cu cotele, rămâne pe Math.hypot)', () => {
  const interzise = /Math\.(sin|cos|tan|asin|acos|atan|atan2|sinh|cosh|tanh|asinh|acosh|atanh|exp|expm1|log|log1p|log2|log10|pow|cbrt|hypot)\b|[\w)\]]\s*\*\*\s*[\w(.-]/;
  const fara = (t: string): string => t.replace(/\/\*[\s\S]*?\*\//g, (x) => x.replace(/[^\n]/g, ' ')).replace(/\/\/[^\n]*/g, '');
  const urechea = fara(readFileSync(new URL('../../src/cam/urecheTaiata.ts', import.meta.url), 'utf8'));
  const relief = fara(readFileSync(new URL('../../src/cam/reliefFinisare.ts', import.meta.url), 'utf8'));
  const k = relief.indexOf('export function distantaUreche('), distanta = relief.slice(k, relief.indexOf('\n}\n', k));
  assert.ok(k >= 0 && distanta.includes('t.pas'), 'distantaUreche, găsită');
  for (const [nume, text] of [['urecheTaiata.ts', urechea], ['distantaUreche', distanta]] as const) {
    text.split('\n').forEach((l, i) => assert.ok(!interzise.test(l), `${nume}:${i + 1}: ${l.trim()}`));
  }
});
