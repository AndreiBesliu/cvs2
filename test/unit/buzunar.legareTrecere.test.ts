/**
 * Legarea unei bucle amânate de pe orice buclă tăiată în trecere (felia 3.Bt-6, ADR 0153 §2, a cincea recenzie). În 3.Bt-5,
 * o buclă mai scurtă decât π mm la care freza nu ajungea din punctul în care rămăsese se lega mergând pe ultima buclă-ancoră a
 * trecerii; ancora se muta la fiecare buclă tăiată, iar căutarea venea o singură dată, la capătul trecerii. O buclă la care
 * freza ajunge de pe o buclă tăiată mai devreme (altă rădăcină, inelul de dinaintea celui din jurul unei insule) se refuza, după
 * vârful de pornire al conturului. Acum, la capătul trecerii, ce n-a legat ancora se leagă de pe orice buclă tăiată în trecere:
 * freza se ridică, vine deasupra unui punct Q al acelei bucle, coboară acolo (lemnul e scos deja, la adâncime) și leagă bucla.
 * Refuzul rămâne doar pentru o buclă la care nu se ajunge de pe nicio buclă tăiată, și spune unde e.
 *
 * Probele prin oracol (G-code-ul exportat, câte o coborâre pe rotire) sunt în `buzunar.legareTrecere.oracol.<n>.test.ts`.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { programDinDocument } from '../../src/cam/job.ts';
import { bucatiRadacini, ineleBuzunar, legaturaInBuzunar, ordineInele, pozitiaCeaMaiApropiata, traseuBuzunar } from '../../src/cam/buzunar.ts';
import { bucataBuclei, capatBucata, lungimeBucla } from '../../src/cam/parcurgere.ts';
import type { Contur, Punct } from '../../src/geom/contur.ts';
import { distantaLaContur } from '../../src/geom/distanta.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { VERSIUNE_SCHEMA } from '../../src/model/document.ts';
import { CAZURI, contur, coborari, geometrieCaz, teuCamera, type Caz, type Liber } from './ajutor-buzunar-legare.ts';
import { programCurat } from './ajutor-buzunar-legare-oracol.ts';

const deschis = (d: Liber) => {
  const r = incarca(d);
  if (!r.ok) assert.fail(r.motiv);
  return r.doc;
};

// Pe fiecare caz, pe fiecare rotire a listei de vârfuri, cu fiecare coborâre: traseul se face (pe 3.Bt-5, cazurile (a) se
// refuzau din vârfurile 5…10, (b) și (c) după coborâre). Nicio buclă amânată nu rămâne: fiecare e legată.
for (const caz of CAZURI) {
  test(`${caz.nume}: pe toate rotirile vârfurilor și cu toate coborârile, buclele amânate se leagă (niciun refuz)`, () => {
    const refuzuri: string[] = [];
    for (let k = 0; k < caz.varfuri.length; k++) {
      const { contur, insule } = geometrieCaz(caz, k);
      const ib = ineleBuzunar(contur, 3, 2.4, insule);
      if (!ib.ok) assert.fail(ib.motiv);
      const ord = ordineInele(ib.radacini);
      assert.ok(ord.some((x) => x.bucle.some((b) => lungimeBucla(b) < Math.PI)), 'cazul are bucle scurte');
      for (const cob of coborari(caz.elice)) {
        const t = traseuBuzunar(contur, ord, { zSigur: 5, avans: 1000, avansPlonjare: 300, sens: 'urcare', raza: 3, adancimi: [3, 6], coborare: cob as never }, insule);
        if (!t.ok) refuzuri.push(`k ${k} ${JSON.stringify(cob)}: ${t.motiv}`);
      }
    }
    assert.deepEqual(refuzuri, []);
  });
}

type P3 = Punct & { readonly z: number };
/** Mutările programului, cu poziția de dinainte și de după, tipul și avansul. */
function mutari(miscari: ReturnType<typeof traseuBuzunar> & { ok: true }): Array<{ readonly a: P3; readonly b: P3; readonly tip: string; readonly avans?: number }> {
  const rez: Array<{ a: P3; b: P3; tip: string; avans?: number }> = [];
  let p: P3 = { x: 0, y: 0, z: 0 };
  for (const m of miscari.miscari) {
    if (m.tip !== 'rapida' && m.tip !== 'taiere' && m.tip !== 'arc') continue;
    const q = { x: m.la.X ?? p.x, y: m.la.Y ?? p.y, z: m.la.Z ?? p.z };
    rez.push({ a: p, b: q, tip: m.tip, ...('avans' in m && m.avans !== undefined ? { avans: m.avans } : {}) });
    p = q;
  }
  return rez;
}

// Pe traseul cazului (a) cu R 5,5, din vârful 5 (canalul, apoi camera), cu rampa la 3°: ancora trecerii ajunge în cameră, de
// unde nu se vede niciun cap al canalului. Freza se ridică, vine deasupra unui punct Q al unei bucle a canalului tăiate deja în
// trecere și coboară acolo, cu avansul de plonjare, până la adâncimea trecerii (lemnul e scos deja: Q e pe drumul tăiat la
// adâncime). De acolo, legătura liberă până pe bucla scurtă, apoi doar bucla.
test('pe traseu, canalul cu camera din vârful 5: freza se ridică, coboară pe o buclă a canalului tăiată deja în trecere și leagă capul de acolo', () => {
  const { contur, insule } = geometrieCaz(CAZURI[0]!, 5);
  const ib = ineleBuzunar(contur, 3, 2.4, insule);
  if (!ib.ok) assert.fail(ib.motiv);
  const ord = ordineInele(ib.radacini);
  assert.equal(ib.radacini.length, 2, 'canalul și camera, două rădăcini');
  const lungi = ord.flatMap((x) => x.bucle).filter((b) => lungimeBucla(b) >= Math.PI);
  const scurte = ord.flatMap((x) => x.bucle).filter((b) => lungimeBucla(b) < Math.PI);
  const t = traseuBuzunar(contur, ord, { zSigur: 5, avans: 1000, avansPlonjare: 300, sens: 'urcare', raza: 3, adancimi: [3, 6], coborare: { fel: 'rampa', unghi: 3 } }, insule);
  if (!t.ok) assert.fail(t.motiv);
  const pe = (q: Punct, b: Contur): boolean => distantaLaContur(q, b) < 1e-6;
  const ms = mutari(t);
  for (const z of [-3, -6]) {
    // Coborârile verticale până la adâncimea trecerii, urmate de o mutare la ea (intrarea cu rampa coboară vertical doar până la
    // trecerea de dinainte, apoi pe rampă).
    const jos = ms.map((m, i) => ({ m, i })).filter(({ m, i }) => m.tip === 'taiere' && Math.hypot(m.b.x - m.a.x, m.b.y - m.a.y) < 1e-9 && m.b.z < m.a.z
      && Math.abs(m.b.z - z) < 1e-9 && Math.abs((ms[i + 1]?.b.z ?? 0) - z) < 1e-9);
    assert.ok(jos.length >= 1, `la Z ${z}: o coborâre pe drumul tăiat`);
    for (const { m, i } of jos) {
      assert.equal(m.avans, 300, `la Z ${z}: coborârea cu avansul de plonjare`);
      assert.equal(m.a.z, 5, `la Z ${z}: de la Z-ul de siguranță`);
      const prec = ms[i - 1]!;
      assert.ok(prec.tip === 'rapida' && Math.abs(prec.b.z - 5) < 1e-9, `la Z ${z}: întâi rapida deasupra lui Q`);
      // Q e pe o buclă lungă tăiată deja la adâncime, în trecerea asta, înaintea coborârii.
      const q = m.b;
      const bucla = lungi.find((b) => pe(q, b));
      assert.ok(bucla, `la Z ${z}: Q (${q.x}, ${q.y}) e pe o buclă lungă`);
      const start = ms.findIndex((u) => u.tip !== 'rapida' && Math.abs(u.a.z - z) < 1e-9 && Math.abs(u.b.z - z) < 1e-9);
      const taiataInainte = ms.slice(start, i).some((u) => u.tip !== 'rapida' && Math.abs(u.a.z - z) < 1e-9 && Math.abs(u.b.z - z) < 1e-9 && pe(u.a, bucla) && pe(u.b, bucla));
      assert.ok(taiataInainte, `la Z ${z}: bucla lui Q e tăiată la adâncime înaintea coborârii`);
      // Apoi legătura liberă până pe o buclă scurtă, apoi doar bucla scurtă.
      const leg = ms[i + 1]!;
      const scurta = scurte.find((b) => pe(leg.b, b));
      assert.ok(leg.tip === 'taiere' && scurta && pe(leg.a, bucla), `la Z ${z}: de la Q, legătura până pe o buclă scurtă`);
      assert.ok(legaturaInBuzunar(leg.a, leg.b, contur, 3, insule), `la Z ${z}: legătura de la Q, liberă`);
      assert.ok(pe(ms[i + 2]!.a, scurta) && pe(ms[i + 2]!.b, scurta), `la Z ${z}: după legătură, bucla scurtă`);
      // Avertismentul spune inelul lui Q, nu pe al buclei scurte.
      const inelQ = ord.find((x) => x.bucle.includes(bucla)), inelS = ord.find((x) => x.bucle.includes(scurta));
      if (!inelQ || !inelS) assert.fail(`la Z ${z}: inelele lui Q și ale buclei scurte`);
      assert.notEqual(inelQ.d, inelS.d, 'inelul lui Q e altul decât al buclei scurte');
      assert.ok(t.avertismente.includes(`bucla de la ${inelS.d.toFixed(3)} mm de contur are ${lungimeBucla(scurta).toFixed(3)} mm, mai puțin `
        + `de 3.142 mm: se taie după, la adâncime, legată de pe inelul de la ${inelQ.d.toFixed(3)} mm, tăiat deja (freza se ridică și `
        + 'coboară pe drumul lui)'), JSON.stringify(t.avertismente));
    }
  }
});

// Lobul mic de după un canal mai îngust decât freza (ca în `buzunar.inelMic.test.ts`): bucla lui de 0,351 mm nu se vede de pe
// nicio buclă tăiată. Refuzul e același din oricare vârf de pornire al conturului (textul întreg, cu locul buclei), deci
// rezultatul nu mai depinde de el.
test('lobul izolat se refuză din oricare vârf de pornire, cu același motiv, care spune și unde e bucla', () => {
  const v = [[0, 0], [6.002, 0], [6.002, 2.001], [16, 2.001], [16, -17], [56, -17], [56, 23], [16, 23], [16, 4.001], [6.002, 4.001], [6.002, 6.002], [0, 6.002]];
  const motive = new Set<string>();
  for (let k = 0; k < v.length; k++) {
    const r = [...v.slice(k), ...v.slice(0, k)];
    const d = {
      schema: VERSIUNE_SCHEMA, rev: 0,
      piese: [{
        id: 'p', radacina: { tip: 'element', id: 'e', matrice: { a: 1, b: 0, c: 0, d: 1, e: 10, f: 40 }, forma: { tip: 'cale', inchis: true, varfuri: r.map(([x, y]) => ({ p: { x, y }, s: { tip: 'L' } })) } },
        operatii: [{
          id: 'b', tip: 'buzunar', pasLateral: 2.4, noduri: ['e'], scula: { numar: 1, nume: 'freza plata', diametru: 6 }, latura: 'interior',
          sens: 'urcare', adancime: 6, pas: 3, urechi: null, rampa: null, intrari: null, colturi: null, coborare: { fel: 'rampa', unghi: 3 },
        }],
      }],
      foi: [{ id: 'f1', stoc: { latime: 100, inaltime: 100, grosime: 18 }, instante: [{ id: 'i', piesa: 'p', x: 0, y: 0, rotire: 0 }] }],
    };
    const j = programDinDocument(deschis(d));
    assert.equal(j.ok, false, `k ${k}`);
    if (!j.ok) motive.add(j.motiv);
  }
  assert.deepEqual([...motive], ['i/e: bucla de la 3.000 mm de contur, lângă (13.087, 43.001), are 0.351 mm, mai puțin de 3.142 mm (cât cea mai mică elice): '
    + 'pe ea, coborârea ar fi o plonjare, iar freza nu ajunge la ea de pe niciun inel tăiat; alege plonjarea sau o freză mai mică']);
});

// „T”-ul cu camera, din vârful 5, cu zigzagul de 20 mm la 0,5°: după cameră, un cap al „T”-ului se leagă de sus (ridicarea, Q pe
// inelul „T”-ului, coborârea pe drumul tăiat), iar de acolo freza se întoarce prin Q și merge pe inel până la Q-ul celui de-al
// doilea cap (bucla lui Q devine ancoră), fără altă ridicare; oracolul, curat pe G-code.
test('„T”-ul cu camera, din vârful 5: după capul legat de sus, freza se întoarce prin Q și merge pe inelul „T”-ului la al doilea; oracolul, curat', async () => {
  const caz: Caz = { nume: 'T cu camera', varfuri: teuCamera(5.5), insule: [], cercuri: [], e: 20, f: 20, foaie: [170, 120], elice: 3 };
  const cob = { fel: 'zigzag', unghi: 0.5, lungime: 20 };
  await programCurat(caz, 5, cob);
  const { contur } = geometrieCaz(caz, 5);
  const ib = ineleBuzunar(contur, 3, 2.4, []);
  if (!ib.ok) assert.fail(ib.motiv);
  const ord = ordineInele(ib.radacini);
  const scurte = ord.flatMap((x) => x.bucle).filter((b) => lungimeBucla(b) < Math.PI);
  const lungi = ord.flatMap((x) => x.bucle).filter((b) => lungimeBucla(b) >= Math.PI);
  const t = traseuBuzunar(contur, ord, { zSigur: 5, avans: 1000, avansPlonjare: 300, sens: 'urcare', raza: 3, adancimi: [3, 6], coborare: cob as never });
  if (!t.ok) assert.fail(t.motiv);
  const pe = (q: Punct, b: Contur): boolean => distantaLaContur(q, b) < 1e-6;
  const egal = (u: Punct, w: Punct): boolean => Math.hypot(u.x - w.x, u.y - w.y) < 1e-9;
  const ms = mutari(t);
  for (const z of [-3, -6]) {
    const jos = ms.map((m, i) => ({ m, i })).filter(({ m, i }) => m.tip === 'taiere' && Math.hypot(m.b.x - m.a.x, m.b.y - m.a.y) < 1e-9 && m.b.z < m.a.z
      && Math.abs(m.b.z - z) < 1e-9 && Math.abs((ms[i + 1]?.b.z ?? 0) - z) < 1e-9);
    assert.equal(jos.length, 1, `la Z ${z}: o singură coborâre pe drumul tăiat`);
    const i0 = jos[0]!.i, q = ms[i0]!.b;
    const inel = lungi.find((b) => pe(q, b));
    if (!inel) assert.fail(`la Z ${z}: Q pe un inel`);
    // Până la capătul trecerii (rapida de sus): legătura spre un cap, bucla lui, întoarcerea prin Q, drumul pe inel, legătura spre
    // al doilea cap, fără altă coborâre.
    const urm = ms.slice(i0 + 1);
    const capat = urm.findIndex((u) => u.tip === 'rapida');
    const dupa = urm.slice(0, capat).filter((u) => Math.hypot(u.b.x - u.a.x, u.b.y - u.a.y) > 1e-9);
    assert.ok(dupa.every((u) => Math.abs(u.a.z - z) < 1e-9 && Math.abs(u.b.z - z) < 1e-9), `la Z ${z}: după coborâre, doar la adâncime`);
    const leg = dupa.map((u, k) => ({ u, k })).filter(({ u }) => !scurte.some((b) => pe(u.a, b) && pe(u.b, b)) && !(pe(u.a, inel) && pe(u.b, inel)));
    assert.ok(leg.length >= 3, `la Z ${z}: ${leg.length} legături`);
    const [dus, intors, aDoua] = leg as [typeof leg[0], typeof leg[0], typeof leg[0]];
    assert.ok(egal(dus.u.a, q) && scurte.some((b) => pe(dus.u.b, b)), `la Z ${z}: de la Q, legătura spre un cap`);
    assert.ok(egal(intors.u.a, dus.u.b) && egal(intors.u.b, q), `la Z ${z}: întoarcerea prin Q`);
    assert.ok(dupa.slice(intors.k + 1, aDoua.k).every((u) => pe(u.a, inel) && pe(u.b, inel)), `la Z ${z}: apoi pe inelul lui Q`);
    assert.ok(pe(aDoua.u.a, inel) && scurte.some((b) => pe(aDoua.u.b, b)) && !egal(aDoua.u.b, dus.u.b), `la Z ${z}: de pe inel, spre al doilea cap`);
    assert.ok(legaturaInBuzunar(aDoua.u.a, aDoua.u.b, contur, 3), `la Z ${z}: a doua legătură, liberă`);
  }
});

// Capătul bucății de pe bucla-ancoră, fără s-o construiască (`capatBucata`): același punct, bit cu bit, ca ultimul vârf al lui
// `bucataBuclei(c, 0, L)`, pe o buclă cu linii și arce, la lungimi la întâmplare, în vârfuri și la o milionime de ele.
test('capatBucata dă, bit cu bit, capătul lui bucataBuclei, și pe arce, și lângă vârfuri', () => {
  const c = geometrieCaz(CAZURI[0]!, 3).contur;
  const ib = ineleBuzunar(c, 3, 2.4, []);
  if (!ib.ok) assert.fail(ib.motiv);
  const bucle = ordineInele(ib.radacini).flatMap((x) => x.bucle);
  let seed = 7;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
  let n = 0;
  for (const b of bucle) {
    const P = lungimeBucla(b), capat = capatBucata(b);
    const L: number[] = [0, 1e-7, P, P + 1, ...Array.from({ length: 200 }, () => rnd() * P)];
    for (const v of b.varfuri) {
      const s0 = pozitiaCeaMaiApropiata(b, v.p);
      L.push(s0, s0 + 1e-6, s0 - 1e-6, s0 + 2e-6, s0 - 2e-6);
    }
    for (const l of L) {
      const d = bucataBuclei(b, 0, l);
      const asteptat = d.varfuri[d.varfuri.length - 1]!.p, q = capat(l);
      assert.ok(q.x === asteptat.x && q.y === asteptat.y, `L ${l}: (${q.x}, ${q.y}) față de (${asteptat.x}, ${asteptat.y})`);
      n++;
    }
  }
  assert.ok(n > 1000, `${n} puncte`);
});

// Rădăcinile despărțite la R, dar legate la R − ε (`bucatiRadacini`): două camere de 20 × 20 legate printr-un gât lat de w. Cu
// w sub 2R (6 mm), inelele de la 3 mm sunt două rădăcini; la R − 0,005 = 2,995 mm, gâtul de 5,995 mm le leagă, cel de 5,98 nu.
test('bucatiRadacini: un gât de 5,995 mm leagă două rădăcini la R − ε, unul de 5,98 sau 2 mm, nu', () => {
  for (const [w, legate] of [[5.995, true], [5.98, false], [2, false]] as const) {
    const h = w / 2;
    const c = contur([[0, -10, { tip: 'L' }], [20, -10, { tip: 'L' }], [20, -h, { tip: 'L' }], [30, -h, { tip: 'L' }], [30, -10, { tip: 'L' }], [50, -10, { tip: 'L' }],
      [50, 10, { tip: 'L' }], [30, 10, { tip: 'L' }], [30, h, { tip: 'L' }], [20, h, { tip: 'L' }], [20, 10, { tip: 'L' }], [0, 10, { tip: 'L' }]]);
    const ib = ineleBuzunar(c, 3, 2.4, []);
    if (!ib.ok) assert.fail(ib.motiv);
    assert.equal(ib.radacini.length, 2, `gâtul de ${w}: două rădăcini la 3 mm`);
    const b = bucatiRadacini(c, [], 3, ib.radacini);
    if (!b) assert.fail('offsetul la R − ε');
    const [x, y] = ib.radacini.map((r) => b.get(r));
    assert.ok(x !== undefined && y !== undefined && x >= 0 && y >= 0, `gâtul de ${w}: fiecare rădăcină într-o bucată`);
    assert.equal(x === y, legate, `gâtul de ${w}`);
  }
});

// Doi lobi izolați (câte unul de fiecare parte a lobului mare, legați prin canale mai înguste decât freza): refuzul numește
// lobul din stânga, din oricare vârf de pornire.
test('doi lobi izolați: refuzul numește bucla cea mai din stânga, din oricare vârf de pornire', () => {
  const v = [[0, 0], [6.002, 0], [6.002, 2.001], [16, 2.001], [16, -17], [56, -17], [56, 2.001], [65.998, 2.001], [65.998, 0], [72, 0], [72, 6.002],
    [65.998, 6.002], [65.998, 4.001], [56, 4.001], [56, 23], [16, 23], [16, 4.001], [6.002, 4.001], [6.002, 6.002], [0, 6.002]];
  const motive = new Set<string>();
  for (let k = 0; k < v.length; k++) {
    const r = [...v.slice(k), ...v.slice(0, k)];
    const c = contur(r.map(([x, y]) => [x!, y!, { tip: 'L' }] as const));
    const ib = ineleBuzunar(c, 3, 2.4, []);
    if (!ib.ok) assert.fail(ib.motiv);
    const t = traseuBuzunar(c, ordineInele(ib.radacini), { zSigur: 5, avans: 1000, avansPlonjare: 300, sens: 'urcare', raza: 3, adancimi: [3, 6], coborare: { fel: 'rampa', unghi: 3 } });
    assert.equal(t.ok, false, `k ${k}`);
    if (!t.ok) motive.add(t.motiv);
  }
  assert.deepEqual([...motive], ['bucla de la 3.000 mm de contur, lângă (3.087, 3.001), are 0.351 mm, mai puțin de 3.142 mm (cât cea mai mică elice): '
    + 'pe ea, coborârea ar fi o plonjare, iar freza nu ajunge la ea de pe niciun inel tăiat; alege plonjarea sau o freză mai mică']);
});
