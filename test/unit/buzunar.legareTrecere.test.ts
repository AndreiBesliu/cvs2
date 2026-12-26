/**
 * Legarea unei bucle amânate de pe orice buclă tăiată în trecere (felia 3.Bt-6, ADR 0153 §2, a cincea recenzie). În 3.Bt-5,
 * o buclă mai scurtă decât π mm la care freza nu ajungea din punctul în care rămăsese se lega mergând pe ultima buclă-ancoră a
 * trecerii; ancora se muta la fiecare buclă tăiată, iar căutarea venea o singură dată, la capătul trecerii. O buclă la care
 * freza ajunge de pe o buclă tăiată mai devreme (altă rădăcină, inelul de dinaintea celui din jurul unei insule) se refuza, după
 * vârful de pornire al conturului. Acum, la capătul trecerii, ce n-a legat ancora se leagă de pe orice buclă tăiată în trecere:
 * freza se ridică, vine deasupra unui punct Q al acelei bucle, coboară acolo (lemnul e scos deja, la adâncime) și leagă bucla.
 * Refuzul rămâne doar pentru o buclă la care nu se ajunge de pe nicio buclă tăiată, și spune unde e.
 *
 * Din 3.Bt-7 (ADR 0153 §2, a șasea recenzie), o buclă amânată se leagă doar de pe buclele rădăcinii ei: un gât mai îngust decât
 * freza, oricât de puțin, nu e loc de legătură. Lobul de după el se refuză, la fel din orice vârf de pornire.
 *
 * Probele prin oracol (G-code-ul exportat, câte o coborâre pe rotire) sunt în `buzunar.legareTrecere.oracol.<n>.test.ts`.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { programDinDocument } from '../../src/cam/job.ts';
import {
  cautaLegareaDeSus, grupeRadacini, ineleBuzunar, legaturaInBuzunar, marginea, ordineInele, pozitiaCeaMaiApropiata, puncteDeCautare, traseuBuzunar,
} from '../../src/cam/buzunar.ts';
import { bucataBuclei, capatBucata, lungimeBucla } from '../../src/cam/parcurgere.ts';
import type { Contur, Punct } from '../../src/geom/contur.ts';
import { distantaLaContur } from '../../src/geom/distanta.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { VERSIUNE_SCHEMA } from '../../src/model/document.ts';
import { CAZURI, contur, coborari, geometrieCaz, roteste, teuCamera, type Caz, type Liber, type Varfuri } from './ajutor-buzunar-legare.ts';
import { programCurat } from './ajutor-buzunar-legare-oracol.ts';

const deschis = (d: Liber) => {
  const r = incarca(d);
  if (!r.ok) assert.fail(r.motiv);
  return r.doc;
};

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

/**
 * Invarianta legării de sus (felia 3.Bt-7, recenzia lui 3.Bt-6): o coborâre verticală de la Z-ul de siguranță urmată de o mutare
 * la aceeași adâncime e, cu rampa, zigzagul și elicea, doar coborârea în Q. Ea ajunge la adâncimea unei treceri, cu avansul de
 * plonjare, într-un punct al unei bucle (`bucle`) care are deja o mutare tăiată la acea adâncime, mai devreme în program, cu
 * ambele capete pe ea: aceeași trecere, fiindcă trecerile au adâncimi diferite. Întoarce ce nu se potrivește (gol: nimic).
 */
function coborariInMaterial(t: ReturnType<typeof traseuBuzunar> & { ok: true }, bucle: readonly Contur[], adancimi: readonly number[]): string[] {
  const ms = mutari(t);
  const pe = (q: Punct, b: Contur): boolean => distantaLaContur(q, b) < 1e-6;
  const rele: string[] = [];
  ms.forEach((m, i) => {
    if (Math.hypot(m.b.x - m.a.x, m.b.y - m.a.y) >= 1e-9 || !(m.b.z < m.a.z) || Math.abs(m.a.z - 5) > 1e-9) return;
    const urm = ms[i + 1];
    if (!urm || Math.abs(urm.a.z - m.b.z) > 1e-9 || Math.abs(urm.b.z - m.b.z) > 1e-9) return;
    const z = m.b.z, q = m.b;
    if (!adancimi.some((d) => Math.abs(z + d) < 1e-9)) rele.push(`coborârea ${i} se oprește la Z ${z}, nu la o trecere`);
    if (m.tip !== 'taiere' || m.avans !== 300) rele.push(`coborârea ${i}: ${m.tip}, avansul ${m.avans}`);
    const taiate = bucle.filter((b) => pe(q, b) && ms.slice(0, i).some((u) => u.tip !== 'rapida' && Math.abs(u.a.z - z) < 1e-9 && Math.abs(u.b.z - z) < 1e-9 && pe(u.a, b) && pe(u.b, b)));
    if (taiate.length === 0) rele.push(`coborârea ${i}, în (${q.x}, ${q.y}) la Z ${z}: pe nicio buclă tăiată deja la adâncimea ei`);
  });
  return rele;
}

// Pe fiecare caz, pe fiecare rotire a listei de vârfuri, cu fiecare coborâre: traseul se face (pe 3.Bt-5, cazurile (a) se
// refuzau din vârfurile 5…10, (b) și (c) după coborâre). Nicio buclă amânată nu rămâne: fiecare e legată. Din 3.Bt-7, pe fiecare
// program și invarianta legării de sus (`coborariInMaterial`), pe două treceri egale și pe trei inegale (3, 6, 8), în urcare și
// în opoziție: cu buclele tăiate ținute de la o trecere la alta (otrava K12), patrulaterul (b) din vârful 2, cu zigzagul la 3°,
// pe trei treceri, în opoziție, coboară în Q la −8 pe o buclă tăiată doar la trecerile de dinainte, deci în lemn.
for (const caz of CAZURI) {
  test(`${caz.nume}: pe toate rotirile vârfurilor și cu toate coborârile, buclele amânate se leagă (niciun refuz), iar fiecare coborâre în Q e pe drumul tăiat`, () => {
    const refuzuri: string[] = [], rele: string[] = [];
    let deSus = 0;
    for (let k = 0; k < caz.varfuri.length; k++) {
      const { contur, insule } = geometrieCaz(caz, k);
      const ib = ineleBuzunar(contur, 3, 2.4, insule);
      if (!ib.ok) assert.fail(ib.motiv);
      const ord = ordineInele(ib.radacini);
      const bucle = ord.flatMap((x) => x.bucle);
      assert.ok(bucle.some((b) => lungimeBucla(b) < Math.PI), 'cazul are bucle scurte');
      for (const cob of coborari(caz.elice)) {
        for (const adancimi of [[3, 6], [3, 6, 8]]) {
          for (const sens of ['urcare', 'opozitie'] as const) {
            const t = traseuBuzunar(contur, ord, { zSigur: 5, avans: 1000, avansPlonjare: 300, sens, raza: 3, adancimi, coborare: cob as never }, insule);
            const cine = `k ${k} ${JSON.stringify(cob)} ${adancimi} ${sens}`;
            if (!t.ok) { refuzuri.push(`${cine}: ${t.motiv}`); continue; }
            if (t.avertismente.some((a) => /se ridică și coboară/.test(a))) deSus++;
            for (const r of coborariInMaterial(t, bucle, adancimi)) rele.push(`${cine}: ${r}`);
          }
        }
      }
    }
    assert.deepEqual(refuzuri, []);
    assert.deepEqual(rele, []);
    // Pe cazurile (a) și pe „T”, legarea de sus apare; pe celelalte, poate lipsi.
    if (caz.nume.startsWith('(a)')) assert.ok(deSus > 0, 'legarea de sus apare pe caz');
  });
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
  assert.deepEqual([...motive], ['i/e: bucla de la 3.000 mm de contur, lângă (13.087; 43.001), are 0.351 mm, mai puțin de 3.142 mm (cât cea mai mică elice): '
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

// Același „T” din vârful 5, cu rampa la 0,5°, în opoziție (felia 3.Bt-7): primul cap se leagă de sus, iar al doilea, din aceeași
// rădăcină, direct de unde a rămas freza, la capătul primului, fără întoarcerea prin Q. După legarea de sus, freza e pe rădăcina
// buclei legate (otrava K10 o lăsa pe cea de dinainte, deci al doilea cap se lega abia mergând pe inel, prin Q).
test('„T”-ul cu camera, din vârful 5, cu rampa în opoziție: al doilea cap se leagă direct de la capătul primului, legat de sus', () => {
  const caz: Caz = { nume: 'T cu camera', varfuri: teuCamera(5.5), insule: [], cercuri: [], e: 20, f: 20, foaie: [170, 120], elice: 3 };
  const { contur } = geometrieCaz(caz, 5);
  const ib = ineleBuzunar(contur, 3, 2.4, []);
  if (!ib.ok) assert.fail(ib.motiv);
  const ord = ordineInele(ib.radacini);
  const scurte = ord.flatMap((x) => x.bucle).filter((b) => lungimeBucla(b) < Math.PI);
  const pe = (q: Punct, b: Contur): boolean => distantaLaContur(q, b) < 1e-6;
  const egal = (u: Punct, w: Punct): boolean => Math.hypot(u.x - w.x, u.y - w.y) < 1e-9;
  for (const cob of [{ fel: 'rampa', unghi: 0.5 }, { fel: 'elice', unghi: 0.5, raza: 3 }]) {
    const t = traseuBuzunar(contur, ord, { zSigur: 5, avans: 1000, avansPlonjare: 300, sens: 'opozitie', raza: 3, adancimi: [3, 6], coborare: cob as never });
    if (!t.ok) assert.fail(t.motiv);
    const ms = mutari(t);
    for (const z of [-3, -6]) {
      const jos = ms.map((m, i) => ({ m, i })).filter(({ m, i }) => m.tip === 'taiere' && Math.hypot(m.b.x - m.a.x, m.b.y - m.a.y) < 1e-9 && m.b.z < m.a.z
        && Math.abs(m.b.z - z) < 1e-9 && Math.abs((ms[i + 1]?.b.z ?? 0) - z) < 1e-9);
      assert.equal(jos.length, 1, `${cob.fel}, la Z ${z}: o singură coborâre pe drumul tăiat`);
      const i0 = jos[0]!.i, q = ms[i0]!.b;
      const urm = ms.slice(i0 + 1);
      const dupa = urm.slice(0, urm.findIndex((u) => u.tip === 'rapida')).filter((u) => Math.hypot(u.b.x - u.a.x, u.b.y - u.a.y) > 1e-9);
      const capete = scurte.filter((b) => dupa.some((u) => pe(u.a, b) && pe(u.b, b)));
      assert.equal(capete.length, 2, `${cob.fel}, la Z ${z}: amândouă capetele, tăiate după coborâre`);
      const leg = dupa.filter((u) => !scurte.some((b) => pe(u.a, b) && pe(u.b, b)));
      assert.equal(leg.length, 2, `${cob.fel}, la Z ${z}: ${leg.length} legături (de la Q la primul cap, apoi la al doilea)`);
      const [dus, aDoua] = leg as [typeof leg[0], typeof leg[0]];
      const primul = capete.find((b) => pe(dus.b, b)), alDoilea = capete.find((b) => pe(aDoua.b, b));
      assert.ok(egal(dus.a, q) && primul, `${cob.fel}, la Z ${z}: de la Q, la un cap`);
      assert.ok(pe(aDoua.a, primul!) && alDoilea && alDoilea !== primul, `${cob.fel}, la Z ${z}: de la primul cap, direct la al doilea`);
      assert.ok(legaturaInBuzunar(aDoua.a, aDoua.b, contur, 3), `${cob.fel}, la Z ${z}: legătura dintre capete, liberă`);
    }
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

// Gâtul mai îngust decât freza cu mai puțin de 2ε (felia 3.Bt-7, ADR 0153 §2, a șasea recenzie): o cameră de 40,37 × 38,9 cu
// doi lobi de R 3,15, fiecare după un canal de 10 mm lat de w (5,991…5,999 mm, deci 2(R − ε) ≤ w < 2(R − δ)), cu bucla lobului de
// 2,124…2,317 mm, sub π mm. La R, lobii sunt rădăcini separate; o legătură liberă prin canal ar sta pe un culoar de
// w − 2R + 2ε ≤ 0,01 mm, ca o canelură care taie ambii pereți. Pe 3.Bt-6 se găsea din noroc, după vârful de pornire și
// coborâre: pe w 5,995, din cele 48 de programe de mai jos, 19 legau lobii, 14 îl refuzau pe cel de sus, 15 pe cel din dreapta.
// Acum se refuză mereu, pe toate rotirile și cu orice coborâre, iar refuzul numește lobul cel mai din stânga (cel de sus).
test('lobii de după un gât mai îngust decât freza cu mai puțin de 2ε se refuză la fel din orice vârf și cu orice coborâre', () => {
  const lobi = (w: number): Varfuri => {
    const W = 40.37, H = 38.9, yd = 17.3, xs = 23.1, rl = 3.15, lung = 10;
    const a = Math.sqrt(rl ** 2 - (w / 2) ** 2), al = Math.atan2(w / 2, a), A = { tip: 'A', bulge: Math.tan((2 * Math.PI - 2 * al) / 4) };
    const L = { tip: 'L' };
    return [[0, 0, L], [W, 0, L], [W, yd - w / 2, L], [W + lung, yd - w / 2, A], [W + lung, yd + w / 2, L], [W, yd + w / 2, L], [W, H, L],
      [xs + w / 2, H, L], [xs + w / 2, H + lung, A], [xs - w / 2, H + lung, L], [xs - w / 2, H, L], [0, H, L]];
  };
  const cobs = [{ fel: 'rampa', unghi: 3 }, { fel: 'zigzag', unghi: 3, lungime: 20 }, { fel: 'zigzag', unghi: 0.5, lungime: 20 }, { fel: 'elice', unghi: 3, raza: 3 }];
  for (const [w, y, lung] of [[5.991, '49.544', '2.124'], [5.995, '49.520', '2.195'], [5.999, '49.483', '2.317']] as const) {
    const v = lobi(w);
    const motive = new Set<string>();
    for (let k = 0; k < v.length; k++) {
      const c = contur(roteste(v, k));
      const ib = ineleBuzunar(c, 3, 2.4, []);
      if (!ib.ok) assert.fail(ib.motiv);
      assert.equal(ib.radacini.length, 3, `w ${w}: camera și cei doi lobi, trei rădăcini la R`);
      for (const cob of cobs) {
        const t = traseuBuzunar(c, ordineInele(ib.radacini), { zSigur: 5, avans: 1000, avansPlonjare: 300, sens: 'urcare', raza: 3, adancimi: [3, 6], coborare: cob as never });
        motive.add(t.ok ? `k ${k} ${JSON.stringify(cob)}: legat` : t.motiv);
      }
    }
    assert.deepEqual([...motive], [`bucla de la 3.000 mm de contur, lângă (23.100; ${y}), are ${lung} mm, mai puțin de 3.142 mm (cât cea mai mică elice): `
      + 'pe ea, coborârea ar fi o plonjare, iar freza nu ajunge la ea de pe niciun inel tăiat; alege plonjarea sau o freză mai mică'], `w ${w}`);
  }
});

// Același gât, cu o cameră care are și ea o buclă scurtă, la capătul unui canal lat de 8 mm cu capul de R 5,5 (felia 3.Bt-7): camera
// [0; 50] × [0; 35], canalul pe latura de sus, la x 8, lobul de R 3,15 în dreapta, după gâtul de w de la y 25. Bucla din capul
// canalului se leagă de pe inelul camerei, de unde a rămas freza sau mergând pe el; mergând, inelul trece pe lângă gura gâtului,
// unde stă, pe ~0,2 mm, în culoarul de cel mult 0,01 mm din care se vede lobul. Dacă mersul pe ancoră ar judeca și buclele altor rădăcini (otrava K02), lobul s-ar
// lega pe acolo pe unele rotiri (pe w 5,995, 19 din cele 120 de programe de mai jos). Acum se refuză pe toate.
test('o cameră cu bucla ei legată mergând pe inel: lobul de după gâtul mai îngust decât freza se refuză la fel din orice vârf', () => {
  const forma = (w: number): Varfuri => {
    const W = 50, H = 35, yd = 25, xb = 8, rl = 3.15, rc = 5.5, L = { tip: 'L' };
    const al = Math.atan2(w / 2, Math.sqrt(rl ** 2 - (w / 2) ** 2)), A = { tip: 'A', bulge: Math.tan((2 * Math.PI - 2 * al) / 4) };
    const C = { tip: 'A', bulge: Math.tan((2 * Math.PI - 2 * Math.atan2(4, Math.sqrt(rc ** 2 - 16))) / 4) };
    return [[0, 0, L], [W, 0, L], [W, yd - w / 2, L], [W + 10, yd - w / 2, A], [W + 10, yd + w / 2, L], [W, yd + w / 2, L], [W, H, L],
      [xb + 4, H, L], [xb + 4, H + 20, C], [xb - 4, H + 20, L], [xb - 4, H, L], [0, H, L]];
  };
  const cobs = [{ fel: 'rampa', unghi: 3 }, { fel: 'zigzag', unghi: 3, lungime: 20 }, { fel: 'zigzag', unghi: 0.5, lungime: 20 }, { fel: 'rampa', unghi: 0.5 }, { fel: 'zigzag', unghi: 3, lungime: 1 }];
  for (const [w, x, lung] of [[5.995, '60.620', '2.195'], [5.999, '60.583', '2.317']] as const) {
    const v = forma(w);
    const motive = new Set<string>();
    for (let k = 0; k < v.length; k++) {
      const c = contur(roteste(v, k));
      const ib = ineleBuzunar(c, 3, 2.4, []);
      if (!ib.ok) assert.fail(ib.motiv);
      assert.equal(ib.radacini.length, 2, `w ${w}: camera cu canalul și lobul, două rădăcini la R`);
      const ord = ordineInele(ib.radacini);
      for (const cob of cobs) {
        for (const sens of ['urcare', 'opozitie'] as const) {
          const t = traseuBuzunar(c, ord, { zSigur: 5, avans: 1000, avansPlonjare: 300, sens, raza: 3, adancimi: [3, 6], coborare: cob as never });
          motive.add(t.ok ? `k ${k} ${JSON.stringify(cob)} ${sens}: legat` : t.motiv);
        }
      }
    }
    assert.deepEqual([...motive], [`bucla de la 3.000 mm de contur, lângă (${x}; 25.000), are ${lung} mm, mai puțin de 3.142 mm (cât cea mai mică elice): `
      + 'pe ea, coborârea ar fi o plonjare, iar freza nu ajunge la ea de pe niciun inel tăiat; alege plonjarea sau o freză mai mică'], `w ${w}`);
  }
});

// Și legătura directă dintre inele, din punctul în care a rămas freza, doar din aceeași rădăcină (felia 3.Bt-7; din 3.Bt-8,
// și martorul de 5,9997 mm, cu 0,0001 mm sub pragul de 2(R − δ) = 5,9998 mm: tot despărțit): camera
// [20; 60] × [0; 40] cu un lob de R 3,15 în stânga, după un gât de 10 mm lat de w de la y yd. Cu plonjarea, bucla lobului nu se
// amână (plonjarea n-are nevoie de lungime), deci lobul e o intrare: freza coboară în el. Nicio mutare la adâncime nu trece prin
// gât (dreapta x = 15). Dacă legătura directă ar sări peste rădăcină (otrava K08), bucla lobului s-ar lega prin gât pe unele
// rotiri (24 din cele 96 de programe ale fiecărui w, cu plonjarea). Cu rampa și cu zigzagul, lobul se refuză, la fel pe toate.
test('lobul din stânga, după un gât mai îngust decât freza: cu plonjarea, freza coboară în el, fără să treacă prin gât; altfel, refuzul', () => {
  const prin: string[] = [], motive = new Map<string, Set<string>>();
  for (const w of [5.991, 5.995, 5.999, 5.9997]) {
    for (const yd of [10, 20, 30]) {
      const v = lobStanga(w, yd);
      for (let k = 0; k < v.length; k++) {
        const c = contur(roteste(v, k));
        const ib = ineleBuzunar(c, 3, 2.4, []);
        if (!ib.ok) assert.fail(ib.motiv);
        assert.equal(ib.radacini.length, 2, `w ${w}, y ${yd}: camera și lobul, două rădăcini la R`);
        const ord = ordineInele(ib.radacini);
        for (const cob of [{ fel: 'plonjare' }, { fel: 'rampa', unghi: 3 }, { fel: 'zigzag', unghi: 0.5, lungime: 20 }]) {
          for (const adancimi of [[3, 6], [3, 6, 8]]) {
            for (const sens of ['urcare', 'opozitie'] as const) {
              const t = traseuBuzunar(c, ord, { zSigur: 5, avans: 1000, avansPlonjare: 300, sens, raza: 3, adancimi, coborare: cob as never });
              const cine = `w ${w}, y ${yd}, k ${k}, ${JSON.stringify(cob)} ${adancimi} ${sens}`;
              if (cob.fel !== 'plonjare') {
                const cheie = `${w} ${yd}`;
                motive.set(cheie, (motive.get(cheie) ?? new Set()).add(t.ok ? `${cine}: legat` : t.motiv));
                continue;
              }
              if (!t.ok) assert.fail(`${cine}: ${t.motiv}`);
              for (const m of mutari(t)) {
                if (m.tip !== 'rapida' && m.a.z < 0 && m.b.z < 0 && Math.min(m.a.x, m.b.x) < 15 && Math.max(m.a.x, m.b.x) > 15) prin.push(`${cine}: (${m.a.x}, ${m.a.y}) → (${m.b.x}, ${m.b.y})`);
              }
            }
          }
        }
      }
    }
  }
  assert.deepEqual(prin, [], 'nicio mutare la adâncime prin gât');
  for (const [cheie, m] of motive) {
    assert.equal(m.size, 1, `w, y ${cheie}: ${[...m].join(' | ')}`);
    assert.match([...m][0]!, /^bucla de la 3\.000 mm de contur, lângă \(9\.\d{3}; \d+\.000\), are \d\.\d{3} mm, mai puțin de 3\.142 mm/, `w, y ${cheie}`);
  }
});

/** Lobul din stânga al probelor de mai sus și de mai jos: camera [20; 60] × [0; 40], gâtul de 10 mm lat de w de la y yd. */
function lobStanga(w: number, yd: number): Varfuri {
  const rl = 3.15, L = { tip: 'L' };
  const al = Math.atan2(w / 2, Math.sqrt(rl ** 2 - (w / 2) ** 2)), A = { tip: 'A', bulge: Math.tan((2 * Math.PI - 2 * al) / 4) };
  return [[20, 0, L], [60, 0, L], [60, 40, L], [20, 40, L], [20, yd + w / 2, L], [10, yd + w / 2, A], [10, yd - w / 2, L], [20, yd - w / 2, L]];
}

// Canalul lat exact cât freza (felia 3.Bt-8, ADR 0153 §2, a șaptea recenzie): offsetul la R desparte gaura de cheie (camera, canalul
// de 10 mm lat de 6,000, 6,000001 sau 6,000005 mm, lobul de R 3,15) în două rădăcini, deși freza încape. Pe 3.Bt-7, cu rampa,
// zigzagul sau elicea, bucla lobului se refuza („freza nu ajunge la ea de pe niciun inel tăiat”). La R − δ, canalul e o singură
// bucată (`grupeRadacini`), deci lobul se leagă prin canal, pe fiecare trecere, din orice vârf, cu orice coborâre, în urcare și în
// opoziție, iar fiecare coborâre în Q e pe drumul tăiat. Martorul de 5,9997 mm rămâne despărțit (proba lobului din stânga).
test('canalul lat exact cât freza: o singură rădăcină la R − δ, iar lobul de după el se leagă prin canal din orice vârf', () => {
  const cobs = [{ fel: 'rampa', unghi: 3 }, { fel: 'zigzag', unghi: 0.5, lungime: 20 }, { fel: 'zigzag', unghi: 3, lungime: 1 }, { fel: 'elice', unghi: 3, raza: 3 }, { fel: 'elice', unghi: 0.5, raza: 3 }];
  const rele: string[] = [];
  let n = 0;
  for (const w of [6, 6.000001, 6.000005]) {
    for (const yd of [10, 20, 30]) {
      const v = lobStanga(w, yd);
      for (let k = 0; k < v.length; k++) {
        const c = contur(roteste(v, k));
        const ib = ineleBuzunar(c, 3, 2.4, []);
        if (!ib.ok) assert.fail(ib.motiv);
        const g = grupeRadacini(c, [], 3, ib.radacini);
        assert.equal(new Set(ib.radacini.map((x) => g.get(x))).size, 1, `w ${w}, y ${yd}, k ${k}: o singură rădăcină la R − δ (la R: ${ib.radacini.length})`);
        const ord = ordineInele(ib.radacini);
        const bucle = ord.flatMap((x) => x.bucle);
        for (const cob of cobs) {
          for (const adancimi of [[3, 6], [3, 6, 8]]) {
            for (const sens of ['urcare', 'opozitie'] as const) {
              const cine = `w ${w}, y ${yd}, k ${k}, ${JSON.stringify(cob)} ${adancimi} ${sens}`;
              const t = traseuBuzunar(c, ord, { zSigur: 5, avans: 1000, avansPlonjare: 300, sens, raza: 3, adancimi, coborare: cob as never });
              n++;
              if (!t.ok) { rele.push(`${cine}: ${t.motiv}`); continue; }
              const prin = new Set(mutari(t).filter((m) => m.tip !== 'rapida' && m.a.z < 0 && Math.abs(m.b.z - m.a.z) < 1e-9
                && Math.min(m.a.x, m.b.x) < 15 && Math.max(m.a.x, m.b.x) > 15).map((m) => m.a.z));
              for (const d of adancimi) if (!prin.has(-d)) rele.push(`${cine}: la −${d}, nicio mutare prin canal`);
              rele.push(...coborariInMaterial(t, bucle, adancimi).map((r) => `${cine}: ${r}`));
            }
          }
        }
      }
    }
  }
  assert.equal(n, 1440);
  assert.deepEqual(rele, []);
});

// Aceeași gaură de cheie, exportată și judecată de oracolul buzunarului pe G-code (felia 3.Bt-8): cu zigzagul de 20 mm la 3°, din
// patru vârfuri, pe cele trei lățimi, nicio problemă (pe 3.Bt-7, refuzate).
test('canalul lat exact cât freza, prin oracol: lobul legat prin canal, nicio problemă pe G-code', async () => {
  for (const w of [6, 6.000001, 6.000005]) {
    const caz: Caz = { nume: `gaura de cheie ${w}`, varfuri: lobStanga(w, 10), insule: [], cercuri: [], e: 20, f: 20, foaie: [120, 100], elice: 3 };
    for (const k of [0, 2, 4, 6]) await programCurat(caz, k, { fel: 'zigzag', unghi: 3, lungime: 20 });
  }
});

// Cutiile candidaților legării de sus, ținute (felia 3.Bt-8, recenzia lui 3.Bt-7): a doua căutare pe aceleași bucle nu le mai
// citește vârfurile (punctele vin gata; legătura citește doar bucla amânată și marginea).
test('cautaLegareaDeSus ține cutiile candidaților: a doua căutare nu le mai citește vârfurile', () => {
  const caz: Caz = { nume: 'T cu camera', varfuri: teuCamera(5.5), insule: [], cercuri: [], e: 20, f: 20, foaie: [170, 120], elice: 3 };
  const { contur: c } = geometrieCaz(caz, 5);
  const ib = ineleBuzunar(c, 3, 2.4, []);
  if (!ib.ok) assert.fail(ib.motiv);
  const bucle = ordineInele(ib.radacini).flatMap((x) => x.bucle);
  const scurte = bucle.filter((b) => lungimeBucla(b) < Math.PI), lungi = bucle.filter((b) => lungimeBucla(b) >= Math.PI);
  let citiri = 0;
  const h: ProxyHandler<Contur['varfuri']> = { get(t, k, r) { if (typeof k === 'string' && /^\d+$/.test(k)) citiri++; return Reflect.get(t, k, r); } };
  const prox: Contur[] = lungi.map((b) => ({ inchis: b.inchis, varfuri: new Proxy(b.varfuri, h) }));
  const pts = new Map(prox.map((b, i) => [b, puncteDeCautare(lungi[i]!)] as const));
  const m = marginea(c, []);
  const unu = cautaLegareaDeSus(scurte[0]!, prox, (b) => pts.get(b)!, m, 3);
  const prima = citiri;
  const doi = cautaLegareaDeSus(scurte[0]!, prox, (b) => pts.get(b)!, m, 3);
  assert.ok(prima > 0, `prima căutare citește cutiile (${prima})`);
  assert.equal(citiri - prima, 0, 'a doua căutare nu mai citește vârfurile candidaților');
  assert.deepEqual(doi, unu);
});

// Departajarea refuzului cu toleranță (felia 3.Bt-7): doi lobi pătrați de 6,002 mm, la x 0, unul la y 0 și altul la y 20, legați
// prin canale de 2 mm de camera [16; 56] × [−17; 43]. Pe hârtie au același x; după offset, cel de jos iese cu ~5e-16 mai la
// dreapta, iar pe 3.Bt-6 refuzul numea lobul de sus (3,087; 23,001). Cu toleranța de 1e-6 mm pe x decide y: lobul de jos.
test('doi lobi aliniați pe hârtie: refuzul numește lobul de jos, din oricare vârf de pornire', () => {
  const v = [[0, 0], [6.002, 0], [6.002, 2.001], [16, 2.001], [16, -17], [56, -17], [56, 43], [16, 43], [16, 24.001], [6.002, 24.001], [6.002, 26.002], [0, 26.002],
    [0, 20], [6.002, 20], [6.002, 22.001], [16, 22.001], [16, 4.001], [6.002, 4.001], [6.002, 6.002], [0, 6.002]] as const;
  const motive = new Set<string>();
  for (let k = 0; k < v.length; k++) {
    const c = contur(roteste(v, k).map(([x, y]) => [x, y, { tip: 'L' }] as const));
    const ib = ineleBuzunar(c, 3, 2.4, []);
    if (!ib.ok) assert.fail(ib.motiv);
    const t = traseuBuzunar(c, ordineInele(ib.radacini), { zSigur: 5, avans: 1000, avansPlonjare: 300, sens: 'urcare', raza: 3, adancimi: [3, 6], coborare: { fel: 'rampa', unghi: 3 } });
    motive.add(t.ok ? `k ${k}: legat` : t.motiv);
  }
  assert.deepEqual([...motive], ['bucla de la 3.000 mm de contur, lângă (3.087; 3.001), are 0.351 mm, mai puțin de 3.142 mm (cât cea mai mică elice): '
    + 'pe ea, coborârea ar fi o plonjare, iar freza nu ajunge la ea de pe niciun inel tăiat; alege plonjarea sau o freză mai mică']);
});

// Punctele pe care se caută Q la capătul trecerii (`puncteDeCautare`, felia 3.Bt-7): la cel mult 0,5 mm, fără plafon, și pe o
// buclă de 1 300 mm (2 600 de puncte, nu 1 000); P / 16 pe una sub 8 mm.
test('puncteDeCautare: la cel mult 0,5 mm unul de altul, fără plafon, și 16 pe o buclă scurtă', () => {
  const L = { tip: 'L' };
  for (const [w, h, n] of [[600, 50, 2600], [100, 50, 600], [2, 1, 16], [0.4, 0.4, 16]] as const) {
    const b = contur([[0, 0, L], [w, 0, L], [w, h, L], [0, h, L]]);
    const pts = puncteDeCautare(b);
    assert.equal(pts.length, n, `${w} × ${h}`);
    const P = lungimeBucla(b), capat = capatBucata(b);
    pts.forEach((q, i) => { const e = capat((P * i) / n); assert.ok(q.x === e.x && q.y === e.y, `${w} × ${h}: punctul ${i}`); });
    const maxPas = Math.max(...pts.map((q, i) => { const u = pts[(i + 1) % n]!; return Math.hypot(u.x - q.x, u.y - q.y); }));
    assert.ok(maxPas <= Math.max(0.5, P / 16) + 1e-12, `${w} × ${h}: pasul ${maxPas}`);
  }
});

// Două mutații ale legării de sus rămân fără probă, fiindcă sunt practic echivalente (felia 3.Bt-7, recenzia lui 3.Bt-6, X2 și X5):
// fără `k = 0` după o legare (buclele amânate dinaintea lui k nu se mai încearcă) și fără `taiate.push(x)` (bucla legată de sus nu
// devine sursă pentru celelalte). Ce ar schimba ele e doar o buclă amânată y care se vede de pe bucla x tocmai legată, dar de pe
// niciun punct de căutare al buclelor tăiate deja în rădăcina ei. Legarea de sus vine la capătul trecerii, deci inelul de la R al
// rădăcinii lui y e tăiat (altfel rădăcina n-are nicio buclă tăiată și y se refuză oricum). De pe orice punct p al lui y, drumul
// spre cel mai apropiat punct b al peretelui are d(x) = |x − b| (distanța scade exact cu pasul), deci punctul lui de la R e pe
// un inel de la R al aceleiași rădăcini (componenta e conexă), iar segmentul până la el stă la cel puțin R de pereți: y se vede de
// pe acel inel. Garanția e pentru un punct, nu pentru o fereastră de 0,5 mm (grila), dar pe corpusul lui 3.Bt-5 (31 280 de
// programe) și pe matricea de cazuri (7 878), cu fiecare dintre ele, G-code-ul și refuzurile ies identic, octet cu octet.
// Legarea de sus găsește o fereastră îngustă (felia 3.Bt-7): bucla amânată (un cerc de R 0,05 în (0,5; 10)) se vede doar printr-o
// fantă de 6,176 mm dintr-un perete (y 0…1), de pe latura de sus (y −30) a unei bucle tăiate de 600 × 50 mm, pe o fereastră
// de 0,742 mm; latura de jos o acoperă o insulă din interiorul buclei. Pe cele 2 600 de puncte, la 0,5 mm, doar unul o vede
// (indicele impar 1 899); cu punctele din 2 în 2 (la 1 mm), cu plafonul de 1 000 sau la 1 mm nu se vede de pe niciunul.
test('legarea de sus: o fereastră de 0,742 mm pe o buclă de 1 300 mm se găsește doar cu punctele la 0,5 mm', () => {
  const L = { tip: 'L' };
  const rect = (x0: number, y0: number, x1: number, y1: number): Contur => contur([[x0, y0, L], [x1, y0, L], [x1, y1, L], [x0, y1, L]]);
  const c = 0.5, fanta = 6.176;
  const t = rect(-300, -80, 300, -30);
  const x: Contur = { inchis: true, varfuri: [{ p: { x: c + 0.05, y: 10 }, s: { tip: 'A', bulge: 1 } }, { p: { x: c - 0.05, y: 10 }, s: { tip: 'A', bulge: 1 } }] };
  const m = marginea(rect(-400, -100, 400, 100), [rect(-390, 0, c - fanta / 2, 1), rect(c + fanta / 2, 0, 390, 1), rect(-290, -70, 290, -40)]);
  const vede = (q: Punct): boolean => cautaLegareaDeSus(x, [t], () => [q], m, 3) !== null;
  // Fereastra, pe hârtie: pe latura de sus, din 0,001 în 0,001 mm, un singur interval de 0,742 mm în jurul lui c.
  const dense = Array.from({ length: 4001 }, (_, k) => ({ x: c - 2 + k * 0.001, y: -30 })).filter(vede);
  assert.ok(dense.length > 0, 'fereastra există');
  const lat = dense[dense.length - 1]!.x - dense[0]!.x;
  assert.ok(lat > 0.5 && lat < 0.75 && dense.length === Math.round(lat / 0.001) + 1, `fereastra: ${lat} mm, ${dense.length} puncte`);
  const pts = puncteDeCautare(t);
  assert.deepEqual(pts.map((q, i) => (vede(q) ? i : -1)).filter((i) => i >= 0), [1899], 'doar punctul 1 899 vede bucla');
  const P = lungimeBucla(t), capat = capatBucata(t);
  assert.ok(!pts.filter((_, i) => i % 2 === 0).some(vede), 'din 2 în 2: niciunul');
  assert.ok(!Array.from({ length: 1000 }, (_, i) => capat((P * i) / 1000)).some(vede), 'cu plafonul de 1 000: niciunul');
  assert.ok(!Array.from({ length: Math.ceil(P) }, (_, i) => capat((P * i) / Math.ceil(P))).some(vede), 'la 1 mm: niciunul');
  const g = cautaLegareaDeSus(x, [t], puncteDeCautare, m, 3);
  if (!g) assert.fail('legarea de sus nu găsește fereastra');
  assert.equal(g.k, 0);
  assert.deepEqual(g.q, pts[1899]);
  assert.ok(legaturaInBuzunar(g.q, g.start, rect(-400, -100, 400, 100), 3, [rect(-390, 0, c - fanta / 2, 1), rect(c + fanta / 2, 0, 390, 1), rect(-290, -70, 290, -40)]));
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
  assert.deepEqual([...motive], ['bucla de la 3.000 mm de contur, lângă (3.087; 3.001), are 0.351 mm, mai puțin de 3.142 mm (cât cea mai mică elice): '
    + 'pe ea, coborârea ar fi o plonjare, iar freza nu ajunge la ea de pe niciun inel tăiat; alege plonjarea sau o freză mai mică']);
});
