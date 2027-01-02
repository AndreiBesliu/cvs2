import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deIncarcat } from '../../src/app/modelVedere3d.ts';
import { afisat, deAratat, IN, lipsesteMasca, mascaCamp, mascaGrila, peretiPiesa } from '../../src/app/doarPiesaCalcul.ts';

/**
 * „Cu placa / Doar piesa” în vederea 3D (ADR 0350 §8, completarea din 26.12.2026), partea pură: masca văzută de sus (celulele
 * modelului unde rețeaua există; chenarul unui relief), pusă pe grila plăcii simulate, și pereții de la marginea ei.
 */

test('masca unui câmp: doar celulele cu rețea (și valoarea 0 e rețea); redusă cu k, orice celulă a blocului', () => {
  const v = Float32Array.of(1, NaN, 3, NaN, NaN, 0);
  assert.deepEqual([...mascaCamp({ nx: 3, ny: 2, v }, undefined, 1).m], [IN, 0, IN, 0, 0, IN]);
  const r = mascaCamp({ nx: 3, ny: 2, v }, undefined, 2);
  assert.deepEqual([r.w, r.h, ...r.m], [2, 1, IN, IN]);
  const g = mascaCamp({ nx: 4, ny: 1, v: Float32Array.of(NaN, NaN, NaN, 2) }, undefined, 2);
  assert.deepEqual([...g.m], [0, IN]);
});

test('o felie: piesa ei e doar unde rețeaua trece de fundul feliei', () => {
  const v = Float32Array.of(1, NaN, 3, 0.5);
  assert.deepEqual([...mascaCamp({ nx: 4, ny: 1, v }, { jos: 1, sus: 3 }, 1).m], [0, 0, IN, 0]);
});

const I = { a: 1, b: 0, c: 0, d: 1 };
const grila = { x0: 0, y0: 0, pas: 1, w: 6, h: 3 };
const pline = (m: Uint8Array, w: number): string[] => {
  const r: string[] = [];
  m.forEach((v, k) => { if (v > 0) r.push(`${k % w},${Math.floor(k / w)}`); });
  return r;
};

test('masca pe grila foii: chenarul mutat și rotit; masca piesei; reuniunea pieselor', () => {
  const mutat = { matrice: { ...I, e: 2, f: 1 }, latime: 2, inaltime: 1, masca: null };
  assert.deepEqual(pline(mascaGrila([mutat], grila), 6), ['2,1', '3,1']);
  // Rotit cu 90°: (u, v) → (3 − v, u).
  const rotit = { matrice: { a: 0, b: 1, c: -1, d: 0, e: 3, f: 0 }, latime: 2, inaltime: 1, masca: null };
  assert.deepEqual(pline(mascaGrila([rotit], grila), 6), ['2,0', '2,1']);
  const cuMasca = { ...mutat, masca: { w: 2, h: 1, pas: 1, m: Uint8Array.of(0, IN) } };
  assert.deepEqual(pline(mascaGrila([cuMasca], grila), 6), ['3,1']);
  assert.deepEqual(pline(mascaGrila([cuMasca, rotit], grila), 6), ['2,0', '2,1', '3,1']);
  assert.deepEqual(pline(mascaGrila([], grila), 6), []);
});

test('o celulă din afară de lângă piesă ia vârful celui mai înalt vecin din piesă (ca shaderul); departe, al ei', () => {
  const z = Float32Array.of(5, 9, 7, 1, 2), m = Float32Array.of(1, 0, 1, 0, 0);
  assert.equal(afisat(z, m, 5, 1, 1, 0), 7);
  assert.equal(afisat(z, m, 5, 1, 3, 0), 7);
  assert.equal(afisat(z, m, 5, 1, 4, 0), 2);
  assert.equal(afisat(z, m, 5, 1, 0, 0), 5);
});

const puncte = (t: Float32Array): number[][] => Array.from({ length: t.length / 3 }, (_, k) => [t[3 * k]!, t[3 * k + 1]!, t[3 * k + 2]!]);
const unice = (v: number[]): number[] => [...new Set(v)].sort((a, b) => a - b);

test('pereții unei celule singure: patru laturi, de la bază la vârf', () => {
  const z = new Float32Array(9);
  z[4] = 4;
  const m = new Float32Array(9);
  m[4] = 1;
  const t = puncte(peretiPiesa({ w: 3, h: 3, x0: 0, y0: 0, x1: 3, y1: 3, pas: 1, z, m, dz: 0, fund: -10, baza: -2 }));
  // Patru laturi de celulă × două jumătăți × două triunghiuri.
  assert.equal(t.length, 4 * 2 * 6);
  assert.deepEqual(unice(t.map((p) => p[2]!)), [-2, 4]);
  assert.deepEqual(unice(t.map((p) => p[0]!)), [1, 1.5, 2]);
  assert.deepEqual(unice(t.map((p) => p[1]!)), [1, 1.5, 2]);
});

test('pereții chenarului întreg (fără mască): doar marginea grilei, cu ultima margine la capătul cutiei și vârful suprafeței', () => {
  const z = Float32Array.of(1, 2, 3, 4);
  const t = puncte(peretiPiesa({ w: 2, h: 2, x0: 0, y0: 0, x1: 1.9, y1: 2, pas: 1, z, m: null, dz: -1, fund: 0.25, baza: 0 }));
  assert.equal(t.length, 8 * 2 * 6);
  assert.deepEqual(unice(t.map((p) => p[0]!)).map((v) => Math.round(v * 100) / 100), [0, 0.5, 1, 1.45, 1.9]);
  // Colțul de jos din mijloc: media celulelor 0 și 1 (0 → fundul 0,25 în loc de 0; 1), cu dz = −1.
  const jos = t.filter((p) => p[1] === 0 && p[0] === 1 && p[2] !== 0);
  assert.ok(jos.length > 0 && jos.every((p) => p[2] === 0.625), JSON.stringify(jos));
});

test('o latură cu vârful sub bază nu are perete', () => {
  const t = peretiPiesa({ w: 1, h: 1, x0: 0, y0: 0, x1: 1, y1: 1, pas: 1, z: Float32Array.of(-3), m: null, dz: 0, fund: -3, baza: -3 });
  assert.equal(t.length, 0);
});

test('colțul unui perete e pe diagonala benzii suprafeței: media celulelor (i − 1, j) și (i, j − 1), cu vecinele din afară ridicate', () => {
  // Celulele (1, 1) la 4 și (2, 2) la 8 sunt piesa; vecinele lor din afară iau vârful cel mai înalt din piesă de lângă ele.
  const z = new Float32Array(16), m = new Float32Array(16);
  z[5] = 4; m[5] = 1; z[10] = 8; m[10] = 1;
  const t = puncte(peretiPiesa({ w: 4, h: 4, x0: 0, y0: 0, x1: 4, y1: 4, pas: 1, z, m, dz: 0, fund: -10, baza: -1 }));
  // Nodul (2, 2): diagonala (1, 2)–(2, 1), amândouă din afară și lângă celula de 8, deci 8 (cealaltă diagonală ar da 6).
  assert.deepEqual(unice(t.filter((p) => p[0] === 2 && p[1] === 2 && p[2]! > -1).map((p) => p[2]!)), [8]);
  // Mijlocul laturii din stânga a celulei (1, 1): media vecinei din afară (4) și a celulei.
  assert.deepEqual(unice(t.filter((p) => p[0] === 1 && p[1] === 1.5 && p[2]! > -1).map((p) => p[2]!)), [4]);
  // Mijlocul laturii din dreapta: vecina din afară e ridicată la 8 (lângă celula de 8), celula e 4, deci media 6.
  assert.deepEqual(unice(t.filter((p) => p[0] === 2 && p[1] === 1.5 && p[2]! > -1).map((p) => p[2]!)), [6]);
});

test('masca se face doar cât „Doar piesa” e ales, și doar pentru un model care are din ce', () => {
  const gata = { lipsa: false, masca: null };
  assert.equal(lipsesteMasca(gata, false), false, 'pe „Cu placa” nu se calculează');
  assert.equal(lipsesteMasca(gata, true), true);
  assert.equal(lipsesteMasca({ ...gata, masca: new Uint8Array(1) }, true), false, 'o dată făcută, rămâne');
  assert.equal(lipsesteMasca({ ...gata, lipsa: true }, true), false, 'fără rețea: chenar');
  assert.equal(lipsesteMasca({ ...gata, motiv: 'x' }, true), false, 'câmpul căzut: chenar');
});

test('pe „Tăiat”, un model fără rețea sau cu câmpul căzut e tot chenarul; unul fără mască încă, se așteaptă', () => {
  assert.equal(deAratat({ lipsa: true, masca: null }), 'chenar');
  assert.equal(deAratat({ lipsa: false, motiv: 'fișier: x', masca: null }), 'chenar');
  assert.equal(deAratat({ lipsa: false, masca: null }), 'asteapta');
  assert.equal(deAratat({ lipsa: false, masca: new Uint8Array(1) }), 'masca');
});

test('masca pe grila foii, pe sute de cazuri cu rotiri și oglindiri: celula piesei dusă în lume cade unde e IN', () => {
  let x = 12345;
  const rnd = (): number => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
  let verificate = 0;
  for (let caz = 0; caz < 400; caz++) {
    const w = 2 + Math.floor(rnd() * 6), h = 2 + Math.floor(rnd() * 6), pas = 2;
    const m = new Uint8Array(w * h);
    for (let i = 0; i < m.length; i++) m[i] = rnd() < 0.5 ? IN : 0;
    // Unghiuri drepte și oarecare (la cele drepte, trei colțuri ale cutiei ajung; la 30° trebuie toate patru).
    const ox = rnd() < 0.5 ? -1 : 1, t = rnd() < 0.5 ? Math.floor(rnd() * 4) * (Math.PI / 2) : Math.PI / 6 + Math.floor(rnd() * 4) * (Math.PI / 2);
    const c = Math.abs(Math.cos(t)) < 1e-12 ? 0 : Math.cos(t), sn = Math.abs(Math.sin(t)) < 1e-12 ? 0 : Math.sin(t);
    const a = c * ox, b = sn * ox, cc = -sn, d = c, e = 30 + rnd() * 5, f = 30 + rnd() * 5;
    const piesa = { matrice: { a, b, c: cc, d, e, f }, latime: w * pas, inaltime: h * pas, masca: { w, h, pas, m } };
    const g = { x0: 0, y0: 0, pas: 0.25, w: 320, h: 320 };
    const r = mascaGrila([piesa], g);
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const u = (i + 0.5) * pas, v = (j + 0.5) * pas, px = a * u + cc * v + e, py = b * u + d * v + f;
        assert.equal(r[Math.floor(py / g.pas) * g.w + Math.floor(px / g.pas)]! > 0, m[j * w + i]! > 0, `caz ${caz}, celula ${i},${j}`);
        verificate++;
      }
    }
  }
  assert.ok(verificate > 1000);
});

test('un relief a cărui încărcare a căzut se încearcă din nou; unul cu straturile lipsă rămâne', () => {
  const forma = {};
  const forme = new Map([['a', { fel: 'relief' as const, forma }]]);
  const tinut = { forma, s: 1, lipsa: false };
  assert.deepEqual(deIncarcat(forme as never, new Map([['a', { ...tinut, motiv: 'x' }]])), ['a']);
  assert.deepEqual(deIncarcat(forme as never, new Map([['a', { ...tinut, lipsa: true }]])), []);
});

test('o cădere ținută pe documentul de acum nu se reia; pe alt document, da; o formă sau o scară nouă, mereu', () => {
  const forma = {}, alta = {}, d1 = {}, d2 = {};
  const tinut = { forma, s: 1, lipsa: false, motiv: 'x', esuat: { forma, la: d1 } };
  const relief = new Map([['a', { fel: 'relief' as const, forma }]]);
  assert.deepEqual(deIncarcat(relief, new Map([['a', tinut]]), d1), []);
  assert.deepEqual(deIncarcat(relief, new Map([['a', tinut]]), d2), ['a']);
  assert.deepEqual(deIncarcat(new Map([['a', { fel: 'relief' as const, forma: alta }]]), new Map([['a', tinut]]), d1), ['a']);
  // Un relief vechi păstrat după o formă nouă căzută: forma ținută e cea veche, căderea e a celei noi.
  const pastrat = new Map([['a', { forma, s: 1, lipsa: false, esuat: { forma: alta, la: d1 } }]]);
  const nou = new Map([['a', { fel: 'relief' as const, forma: alta }]]);
  assert.deepEqual(deIncarcat(nou, pastrat, d1), []);
  assert.deepEqual(deIncarcat(nou, pastrat, d2), ['a']);
  const model = { forma, s: 1, lipsa: true, esuat: { forma, la: d1 } };
  assert.deepEqual(deIncarcat(new Map([['a', { fel: 'model' as const, forma, s: 1 }]]), new Map([['a', model]]), d1), []);
  assert.deepEqual(deIncarcat(new Map([['a', { fel: 'model' as const, forma, s: 2 }]]), new Map([['a', model]]), d1), ['a']);
});
