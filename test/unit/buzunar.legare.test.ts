/**
 * Legarea unei bucle amânate mergând pe bucla tăiată deja (felia 3.Bt-5, ADR 0153 §2, a patra recenzie). O buclă mai scurtă
 * decât π mm se taie după coborârea pe un inel lung, legată de el printr-o legătură liberă; până în 3.Bt-4, legătura se
 * încerca doar din punctul în care rămăsese freza. Rezultatul depindea de acel punct: pe „gaura de cheie” (un canal în L cu
 * capetele bulb), cu zigzagul de 20 mm la 0,5°, freza rămâne după un număr par de rampe chiar în startul inelului de la 3 mm,
 * de unde dreapta spre bucla din cot trece prin perete, deci programul era refuzat; cu rampa la 0,5° sau cu zigzagul la 1°,
 * aceeași buclă se lega. Acum freza merge mai departe pe inelul tăiat (în sensul tăierii, la adâncime, fără material nou)
 * până la primul punct de unde legătura e liberă, apoi leagă bucla de acolo.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { programDinDocument } from '../../src/cam/job.ts';
import { ineleBuzunar, legaturaInBuzunar, ordineInele, pozitiaCeaMaiApropiata, traseuBuzunar } from '../../src/cam/buzunar.ts';
import { incepeLa, lungimeBucla, punctLa } from '../../src/cam/parcurgere.ts';
import type { Contur, Punct } from '../../src/geom/contur.ts';
import { distantaLaContur } from '../../src/geom/distanta.ts';
import type { Miscare } from '../../src/ir/ir.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { VERSIUNE_SCHEMA } from '../../src/model/document.ts';
import { calculeazaExportul } from '../../src/jobs/calculCam.ts';
import { textProgram } from '../../src/post/octeti.ts';
import { judecaBuzunarele, type DocumentOracol } from '../oracles/buzunar.ts';

type Liber = Record<string, unknown>;
type Varfuri = ReadonlyArray<readonly [number, number, Liber]>;

/** „Gaura de cheie” a recenziei: brațele de 9,2354 mm, lungi de ~55 mm, capetele de R 5,1206 (mai late decât brațele). */
function varfuriCheie(): Varfuri {
  const [w, rc, L1, L2] = [4.6177, 5.1206, 54.4368, 55.4913];
  const al = Math.sqrt(rc ** 2 - w ** 2);
  const bulge = -Math.tan(((360 - (2 * Math.atan2(w, al) * 180) / Math.PI) / 4) * (Math.PI / 180));
  const L = { tip: 'L' }, A = { tip: 'A', bulge };
  return [[al, w, L], [L1, w, L], [L1, L2 - al, A], [L1 + 2 * w, L2 - al, L], [L1 + 2 * w, -w, L], [al, -w, A]];
}
/** Canalul în L lat de 8 mm, cu brațele de ~60 mm și capetele rotunde de rază `rCap` (ca în `buzunar.inelMic.test.ts`). */
function varfuriCanal(rCap: number): Varfuri {
  const al = Math.sqrt(rCap ** 2 - 16);
  const bulge = -Math.tan(((360 - (2 * Math.atan2(4, al) * 180) / Math.PI) / 4) * (Math.PI / 180));
  const L = { tip: 'L' }, A = { tip: 'A', bulge };
  return [[al, 4, L], [56, 4, L], [56, 60 - al, A], [64, 60 - al, L], [64, -4, L], [al, -4, A]];
}
const contur = (v: Varfuri): Contur => ({ inchis: true, varfuri: v.map(([x, y, s]) => ({ p: { x, y }, s: s as never })) });

/** Buzunarul pe conturul dat, mutat cu (20, 20), pe o foaie 120 × 120 × 18 (sau `foaie`); Ø6, pasul lateral 2,4, 6 mm în 2 treceri. */
function doc(v: Varfuri, coborare: Liber, foaie: readonly [number, number] = [120, 120]): Liber {
  return {
    schema: VERSIUNE_SCHEMA, rev: 0,
    piese: [{
      id: 'p',
      radacina: { tip: 'element', id: 'e', matrice: { a: 1, b: 0, c: 0, d: 1, e: 20, f: 20 }, forma: { tip: 'cale', inchis: true, varfuri: v.map(([x, y, s]) => ({ p: { x, y }, s })) } },
      operatii: [{
        id: 'b', tip: 'buzunar', pasLateral: 2.4, noduri: ['e'], scula: { numar: 1, nume: 'freza plata', diametru: 6 }, latura: 'interior',
        sens: 'urcare', adancime: 6, pas: 3, urechi: null, rampa: null, intrari: null, colturi: null, coborare,
      }],
    }],
    foi: [{ id: 'f1', stoc: { latime: foaie[0], inaltime: foaie[1], grosime: 18 }, instante: [{ id: 'i', piesa: 'p', x: 0, y: 0, rotire: 0 }] }],
  };
}
function deschis(d: Liber) {
  const r = incarca(d);
  if (!r.ok) assert.fail(r.motiv);
  return r.doc;
}
/**
 * G-code-ul exportat (calculul de la Exportă), cu oracolul buzunarului judecat pe el: fără refuz, fără probleme. Fără `oracol`,
 * doar programul (pe o buclă sub rezoluția postului, oracolul nu poate citi sensul, `buzunar.inelMic.test.ts`).
 */
async function gcodeCurat(d: Liber, oracol = true): Promise<string> {
  const dd = deschis(d);
  const r = await calculeazaExportul(dd, { origine: 'stanga-jos', z0: 'sus' });
  if (!r.ok) assert.fail(r.motiv);
  const text = textProgram(r.program);
  if (!oracol) return text;
  const o = judecaBuzunarele({ document: dd as unknown as DocumentOracol, program: text, montaj: { origine: 'stanga-jos', z0: 'sus' } });
  assert.deepEqual(o.refuz, []);
  assert.deepEqual(o.probleme.map((p) => `${p.fel} ${p.buzunar}: ${p.mesaj}`), []);
  return text;
}
const sha = (t: string): string => createHash('sha256').update(t).digest('hex');

const LEGATA = 'coborârea se face pe inelul de la 3.000 mm, iar bucla se taie după, la adâncime';

test('gaura de cheie cu zigzagul de 20 mm la 0,5° (refuzată în 3.Bt-4): bucla din cot se leagă de pe inelul de la 3 mm, fără coborâre pe ea; oracolul, curat', async () => {
  const d = doc(varfuriCheie(), { fel: 'zigzag', unghi: 0.5, lungime: 20 });
  const j = programDinDocument(deschis(d));
  if (!j.ok) assert.fail(j.motiv);
  assert.deepEqual(j.avertismente, [`i/e: bucla de la 5.400 mm de contur are 0.117 mm, mai puțin de 3.142 mm: ${LEGATA}`]);
  // Nicio coborâre în material lângă bucla din cot (centrul ei, la ~(58,26; 0,79) + (20, 20)): coboară doar pe inelul lung.
  let p = { x: 0, y: 0, z: 0 };
  for (const m of j.program.miscari) {
    if (m.tip !== 'rapida' && m.tip !== 'taiere' && m.tip !== 'arc') continue;
    const q = { x: m.la.X ?? p.x, y: m.la.Y ?? p.y, z: m.la.Z ?? p.z };
    if (m.tip !== 'rapida' && q.z < p.z - 1e-9) assert.ok(Math.hypot(q.x - 78.26, q.y - 20.79) > 1, `coboară lângă bucla din cot, în (${q.x}, ${q.y})`);
    p = q;
  }
  await gcodeCurat(d);
});

/** Capetele mutărilor de tăiere (linii și arce), cu poziția de dinainte, cu tipul și lungimea în plan. */
function capete(miscari: readonly Miscare[]) {
  const rez: Array<{ readonly a: Punct & { z: number }; readonly b: Punct & { z: number }; readonly tip: string }> = [];
  let p = { x: 0, y: 0, z: 0 };
  for (const m of miscari) {
    if (m.tip !== 'rapida' && m.tip !== 'taiere' && m.tip !== 'arc') continue;
    const q = { x: m.la.X ?? p.x, y: m.la.Y ?? p.y, z: m.la.Z ?? p.z };
    rez.push({ a: p, b: q, tip: m.tip });
    p = q;
  }
  return rez;
}

test('pe traseu: după tura plină a inelului de 3 mm, freza merge înainte pe el, până la primul punct de unde legătura e liberă, apoi leagă bucla din cot', () => {
  const c = contur(varfuriCheie());
  const ib = ineleBuzunar(c, 3, 2.4, []);
  if (!ib.ok) assert.fail(ib.motiv);
  const ord = ordineInele(ib.radacini);
  const inel = ord.find((x) => Math.abs(x.d - 3) < 1e-9)?.bucle[0];
  const scurta = ord.find((x) => Math.abs(x.d - 5.4) < 1e-9)?.bucle[0];
  if (!inel || !scurta) assert.fail('inelul de la 3 mm și bucla de la 5,4 mm');
  assert.ok(lungimeBucla(scurta) < Math.PI);
  const t = traseuBuzunar(c, ord, { zSigur: 5, avans: 1000, avansPlonjare: 300, sens: 'urcare', raza: 3, adancimi: [3, 6], coborare: { fel: 'zigzag', unghi: 0.5, lungime: 20 } });
  if (!t.ok) assert.fail(t.motiv);
  const P = lungimeBucla(inel);
  const pe = (q: Punct, b: Contur): boolean => distantaLaContur(q, b) < 1e-6;
  for (const z of [-3, -6]) {
    // Mutările în plan, la adâncime, ale trecerii: întâi pe inel (tura plină, apoi drumul mai departe), apoi legătura, apoi bucla.
    const toate: ReturnType<typeof capete> = capete(t.miscari).filter((x) => x.tip !== 'rapida' && Math.abs(x.a.z - z) < 1e-9 && Math.abs(x.b.z - z) < 1e-9 && Math.hypot(x.b.x - x.a.x, x.b.y - x.a.y) > 1e-9);
    const k = toate.findIndex((x) => !(pe(x.a, inel) && pe(x.b, inel)));
    assert.ok(k > 0, `la Z ${z}: o mutare care pleacă de pe inel`);
    const peInel = toate.slice(0, k), legatura = toate[k]!, dupa = toate.slice(k + 1);
    // Legătura: de pe inel până pe bucla din cot, liberă (judecata aplicației, exportată pentru probe); după ea, doar bucla.
    assert.ok(pe(legatura.a, inel) && pe(legatura.b, scurta), `la Z ${z}: legătura de pe inel pe bucla din cot`);
    assert.ok(legaturaInBuzunar(legatura.a, legatura.b, c, 3), `la Z ${z}: legătura liberă`);
    assert.ok(dupa.length > 0 && dupa.every((x) => pe(x.a, scurta) && pe(x.b, scurta)), `la Z ${z}: după legătură, doar bucla din cot`);
    // Pe inel: tura plină (de la `la`, unde a rămas freza după zigzag, înapoi la `la`) și apoi drumul până la Q, în sensul tăierii.
    const la = peInel[0]!.a, q = legatura.a;
    const sLa = pozitiaCeaMaiApropiata(inel, la), sQ = pozitiaCeaMaiApropiata(inel, q);
    const inainte = (((sQ - sLa) % P) + P) % P;
    let lung = 0, sPrec = sLa;
    for (const x of peInel) {
      const s = pozitiaCeaMaiApropiata(inel, x.b);
      const pas = (((s - sPrec) % P) + P) % P;
      assert.ok(pas < P / 2, `la Z ${z}: o mutare pe inel merge înapoi (${pas} mm)`);
      lung += pas;
      sPrec = s;
    }
    assert.ok(Math.abs(lung - (P + inainte)) < 1e-6, `la Z ${z}: pe inel ${lung} mm, nu tura (${P}) plus drumul înainte (${inainte})`);
    assert.ok(inainte > 0.01, `la Z ${z}: din startul inelului legătura nu e liberă, deci freza merge înainte (${inainte} mm)`);
    // Q e primul punct (din 0,01 în 0,01 mm) de unde legătura până la cel mai apropiat punct al buclei e liberă.
    const dinLa = incepeLa(inel, sLa);
    for (let s = 0; s < inainte - 0.01; s += 0.01) {
      const p = punctLa(dinLa, s)!.p;
      const tinta: Punct = punctLa(scurta, pozitiaCeaMaiApropiata(scurta, p))!.p;
      assert.ok(!legaturaInBuzunar(p, tinta, c, 3), `la Z ${z}: legătura era liberă de la ${s} mm, înainte de Q (${inainte} mm)`);
    }
  }
});

// Canalul în L cu capetele rotunde: la R 5,43 (0,5°) și R 5,405 (3°), cu rampa, bucla dintr-un cap se lega de pe inel, iar
// pe cealaltă freza ar fi coborât prea încet (0,00178 și 0,00179 mm pe tură), deci programul era refuzat. Fiecare buclă se
// vede de pe inelul lung (din punctele lui de lângă capul ei): acum freza se întoarce pe legătura pe care a venit și merge
// pe inel până la a doua.
for (const [rCap, unghi] of [[5.43, 0.5], [5.405, 3]] as const) {
  test(`canalul în L cu capetele de R ${rCap}, rampa la ${unghi}° (refuzat în 3.Bt-4): amândouă buclele scurte se leagă de pe inel; oracolul, curat`, async () => {
    const d = doc(varfuriCanal(rCap), { fel: 'rampa', unghi });
    const j = programDinDocument(deschis(d));
    if (!j.ok) assert.fail(j.motiv);
    assert.deepEqual(j.avertismente.filter((a) => /nu se ajunge/.test(a)), [], JSON.stringify(j.avertismente));
    assert.equal(j.avertismente.length, 1, JSON.stringify(j.avertismente));
    assert.match(j.avertismente[0]!, new RegExp(`^i/e: bucla de la 5\\.400 mm de contur are 0\\.\\d{3} mm, mai puțin de 3\\.142 mm: ${LEGATA}$`));
    await gcodeCurat(d);
  });
}

// Pe traseul canalului de R 5,43 (rampa la 0,5°): primul cap se leagă din punctul `la` în care a rămas freza, al doilea nu.
// Freza se întoarce pe legătura pe care a venit (exact segmentul ei, invers: tăiat deja, la adâncime), merge înainte pe inel până
// la Q și leagă al doilea cap de acolo, printr-o legătură liberă.
test('pe traseu, canalul de R 5,43: după primul cap, freza se întoarce pe legătura pe care a venit, merge pe inel și leagă al doilea cap', () => {
  const c = contur(varfuriCanal(5.43));
  const ib = ineleBuzunar(c, 3, 2.4, []);
  if (!ib.ok) assert.fail(ib.motiv);
  const ord = ordineInele(ib.radacini);
  const inel = ord.find((x) => Math.abs(x.d - 3) < 1e-9)?.bucle[0];
  const capete2 = ord.filter((x) => Math.abs(x.d - 5.4) < 1e-9).map((x) => x.bucle[0]!);
  if (!inel || capete2.length !== 2) assert.fail('inelul de la 3 mm și cele două capete de la 5,4 mm');
  const t = traseuBuzunar(c, ord, { zSigur: 5, avans: 1000, avansPlonjare: 300, sens: 'urcare', raza: 3, adancimi: [3, 6], coborare: { fel: 'rampa', unghi: 0.5 } });
  if (!t.ok) assert.fail(t.motiv);
  const pe = (q: Punct, b: Contur): boolean => distantaLaContur(q, b) < 1e-6;
  const unde = (q: Punct): string => pe(q, inel) ? 'inel' : capete2.findIndex((b) => pe(q, b)) === 0 ? 'cap0' : capete2.findIndex((b) => pe(q, b)) === 1 ? 'cap1' : '?';
  const egal = (u: Punct, v: Punct): boolean => Math.hypot(u.x - v.x, u.y - v.y) < 1e-9;
  for (const z of [-3, -6]) {
    const toate: ReturnType<typeof capete> = capete(t.miscari).filter((x) => x.tip !== 'rapida' && Math.abs(x.a.z - z) < 1e-9 && Math.abs(x.b.z - z) < 1e-9 && Math.hypot(x.b.x - x.a.x, x.b.y - x.a.y) > 1e-9);
    // Felul fiecărei mutări: pe o buclă (capetele pe aceeași buclă) sau o legătură (de la o buclă la alta).
    const fel = toate.map((x) => ({ x, de: unde(x.a), la: unde(x.b) }));
    assert.ok(fel.every((f) => f.de !== '?' && f.la !== '?'), `la Z ${z}: o mutare în afara inelului și a capetelor`);
    const legaturi = fel.map((f, k) => ({ ...f, k })).filter((f) => f.de !== f.la);
    // Inel → cap, cap → inel (întoarcerea), inel → celălalt cap.
    assert.deepEqual(legaturi.map((f) => `${f.de}→${f.la}`).map((u) => u.replace(/cap\d/g, 'cap')), ['inel→cap', 'cap→inel', 'inel→cap'], `la Z ${z}`);
    const [dus, intors, aDoua] = legaturi as [typeof legaturi[0], typeof legaturi[0], typeof legaturi[0]];
    assert.notEqual(dus.la, aDoua.la, `la Z ${z}: al doilea cap e celălalt`);
    assert.ok(egal(intors.x.a, dus.x.b) && egal(intors.x.b, dus.x.a), `la Z ${z}: întoarcerea nu e legătura de dus, invers`);
    assert.ok(legaturaInBuzunar(aDoua.x.a, aDoua.x.b, c, 3), `la Z ${z}: legătura spre al doilea cap, liberă`);
    // Între întoarcere și a doua legătură, doar pe inel, înainte (în sensul tăierii), de la `la` până la Q.
    const pePrim = fel.slice(intors.k + 1, aDoua.k);
    assert.ok(pePrim.length > 0 && pePrim.every((f) => f.de === 'inel' && f.la === 'inel'), `la Z ${z}: drumul pe inel`);
    const P = lungimeBucla(inel);
    let sPrec = pozitiaCeaMaiApropiata(inel, dus.x.a);
    for (const f of pePrim) {
      const sN = pozitiaCeaMaiApropiata(inel, f.x.b);
      assert.ok((((sN - sPrec) % P) + P) % P < P / 2, `la Z ${z}: o mutare pe inel merge înapoi`);
      sPrec = sN;
    }
  }
});

/** „T”-ul din canale late de 8 mm, cu trei capete de rază `rCap`: în (0, 0), (120, 0) și (60, 60). */
function varfuriTeu(rCap: number): Varfuri {
  const al = Math.sqrt(rCap ** 2 - 16);
  const bulge = Math.tan(((360 - (2 * Math.atan2(4, al) * 180) / Math.PI) / 4) * (Math.PI / 180));
  const L = { tip: 'L' }, A = { tip: 'A', bulge };
  return [[al, -4, L], [120 - al, -4, A], [120 - al, 4, L], [64, 4, L], [64, 60 - al, A], [56, 60 - al, L], [56, 4, L], [al, 4, A]];
}
/** „U”-ul cu brațele late de 8 mm și capetele de rază `rCap` la înălțimea `E`, brațele la x = 0 și x = 40, bara de jos până la −H. */
function varfuriU(rCap: number, E: number, H: number): Varfuri {
  const al = Math.sqrt(rCap ** 2 - 16);
  const bulge = -Math.tan(((360 - (2 * Math.atan2(4, al) * 180) / Math.PI) / 4) * (Math.PI / 180));
  const L = { tip: 'L' }, A = { tip: 'A', bulge };
  return [[-4, -H, L], [-4, E, A], [4, E, L], [4, 4, L], [36, 4, L], [36, E, A], [44, E, L], [44, -H, L]];
}

// Mai multe legări mergând pe aceeași trecere (a cincea recenzie, mărunțișul 1): pe „T” (trei capete), din vârfurile 1 și 7,
// cu zigzagul de 20 mm la 0,5°, și pe „U”-ul cu capetele de R 5,43 (E 25, H 4), cu rampa la 0,5°, după primul cap freza se
// întoarce prin Q pe legătura pe care a venit, merge înainte pe inel până la Q-ul următor (primul punct, din 0,01 în 0,01 mm,
// de unde se vede o buclă rămasă), leagă capul de acolo, și tot așa, fără nicio ridicare în trecere.
for (const [nume, v, cob, foaie, k] of [
  ['„T”-ul cu capetele de R 5,5, din vârful 1', varfuriTeu(5.5), { fel: 'zigzag', unghi: 0.5, lungime: 20 }, [170, 120], 1],
  ['„T”-ul cu capetele de R 5,5, din vârful 7', varfuriTeu(5.5), { fel: 'zigzag', unghi: 0.5, lungime: 20 }, [170, 120], 7],
  ['„T”-ul cu capetele de R 5,43, din vârful 1', varfuriTeu(5.43), { fel: 'zigzag', unghi: 0.5, lungime: 20 }, [170, 120], 1],
  ['„T”-ul cu capetele de R 5,43, din vârful 7', varfuriTeu(5.43), { fel: 'zigzag', unghi: 0.5, lungime: 20 }, [170, 120], 7],
  ['„U”-ul cu capetele de R 5,43 (E 25, H 4)', varfuriU(5.43, 25, 4), { fel: 'rampa', unghi: 0.5 }, [120, 120], 0],
] as const) {
  test(`${nume}: capetele se leagă pe rând, mergând pe inel, cu întoarcerea prin Q; oracolul, curat`, async () => {
    const vr = [...v.slice(k), ...v.slice(0, k)];
    await gcodeCurat(doc(vr, cob, foaie));
    const c = contur(vr);
    const ib = ineleBuzunar(c, 3, 2.4, []);
    if (!ib.ok) assert.fail(ib.motiv);
    const ord = ordineInele(ib.radacini);
    const inel = ord.find((x) => Math.abs(x.d - 3) < 1e-9)?.bucle[0];
    const capeteS = ord.flatMap((x) => x.bucle).filter((b) => lungimeBucla(b) < Math.PI);
    if (!inel) assert.fail('inelul de la 3 mm');
    const t = traseuBuzunar(c, ord, { zSigur: 5, avans: 1000, avansPlonjare: 300, sens: 'urcare', raza: 3, adancimi: [3, 6], coborare: cob as never });
    if (!t.ok) assert.fail(t.motiv);
    const P = lungimeBucla(inel);
    const pe = (q: Punct, b: Contur): boolean => distantaLaContur(q, b) < 1e-6;
    const unde = (q: Punct): number => {
      if (pe(q, inel)) return -1;
      const i = capeteS.findIndex((b) => pe(q, b));
      return i >= 0 ? i : -2;
    };
    const egal = (u: Punct, w: Punct): boolean => Math.hypot(u.x - w.x, u.y - w.y) < 1e-9;
    const toateM = capete(t.miscari);
    for (const z of [-3, -6]) {
      // Nicio coborâre verticală până la adâncimea trecerii urmată de o mutare la ea (ridicarea și coborârea pe drumul tăiat);
      // intrarea cu rampa sau cu zigzagul coboară vertical doar până la trecerea de dinainte, apoi pe rampă.
      const peDrum = toateM.filter((x, i) => x.tip === 'taiere' && Math.hypot(x.b.x - x.a.x, x.b.y - x.a.y) < 1e-9 && x.b.z < x.a.z && Math.abs(x.b.z - z) < 1e-9
        && Math.abs((toateM[i + 1]?.b.z ?? 0) - z) < 1e-9);
      assert.deepEqual(peDrum, [], `la Z ${z}: o ridicare în trecere`);
      const toate = toateM.filter((x) => x.tip !== 'rapida' && Math.abs(x.a.z - z) < 1e-9 && Math.abs(x.b.z - z) < 1e-9 && Math.hypot(x.b.x - x.a.x, x.b.y - x.a.y) > 1e-9);
      const fel = toate.map((x, i) => ({ x, i, de: unde(x.a), la: unde(x.b) }));
      assert.ok(fel.every((f) => f.de !== -2 && f.la !== -2 && (f.de === -1 || f.la === -1 || f.de === f.la)), `la Z ${z}: o mutare în afara inelului și a capetelor`);
      const leg = fel.filter((f) => f.de !== f.la);
      // Inel → cap, apoi (cap → inel, inel → cap) pentru fiecare cap următor.
      assert.equal(leg.length, 2 * capeteS.length - 1, `la Z ${z}: ${leg.map((f) => `${f.de}→${f.la}`).join(' ')}`);
      const taiate = new Set<number>();
      for (let j = 0; j < leg.length; j += 2) {
        const dus = leg[j]!;
        assert.ok(dus.de === -1 && dus.la >= 0 && !taiate.has(dus.la), `la Z ${z}: legătura ${j} duce pe un cap netăiat`);
        assert.ok(legaturaInBuzunar(dus.x.a, dus.x.b, c, 3), `la Z ${z}: legătura ${j}, liberă`);
        taiate.add(dus.la);
        const intors = leg[j + 1];
        if (!intors) break;
        // Întoarcerea: chiar legătura de dus, invers (prin Q, pe drumul tăiat).
        assert.ok(intors.de === dus.la && intors.la === -1 && egal(intors.x.a, dus.x.b) && egal(intors.x.b, dus.x.a), `la Z ${z}: întoarcerea ${j} nu e prin Q`);
        // Apoi doar pe inel, înainte, până la Q-ul următor, primul punct de unde se vede un cap rămas.
        const urm = leg[j + 2]!;
        const pePrim = fel.slice(intors.i + 1, urm.i);
        assert.ok(pePrim.every((f) => f.de === -1 && f.la === -1), `la Z ${z}: între întoarcere și legătura următoare, doar inelul`);
        let sPrec = pozitiaCeaMaiApropiata(inel, dus.x.a), lung = 0;
        for (const f of pePrim) {
          const sN = pozitiaCeaMaiApropiata(inel, f.x.b);
          const pas = (((sN - sPrec) % P) + P) % P;
          assert.ok(pas < P / 2, `la Z ${z}: o mutare pe inel merge înapoi`);
          lung += pas;
          sPrec = sN;
        }
        assert.ok(egal(pePrim.length ? pePrim[pePrim.length - 1]!.x.b : intors.x.b, urm.x.a), `la Z ${z}: drumul pe inel se oprește în Q-ul următor`);
        const dinQ = incepeLa(inel, pozitiaCeaMaiApropiata(inel, dus.x.a));
        const ramase = capeteS.filter((_, i) => !taiate.has(i));
        for (let s = 0.01; s < lung - 0.01; s += 0.01) {
          const p = punctLa(dinQ, s)!.p;
          for (const b of ramase) {
            const tinta: Punct = punctLa(b, pozitiaCeaMaiApropiata(b, p))!.p;
            assert.ok(!legaturaInBuzunar(p, tinta, c, 3), `la Z ${z}: un cap rămas se vedea de la ${s.toFixed(2)} mm, înainte de Q (${lung.toFixed(2)} mm)`);
          }
        }
      }
      assert.equal(taiate.size, capeteS.length, `la Z ${z}: toate capetele`);
    }
  });
}

/** Un canal în L cu capetele bulb: brațele late de 2w, capetele de rază `rc`, lungimile `L1` și `L2` (ca gaura de cheie). */
function varfuriBulb(w: number, rc: number, L1: number, L2: number): Varfuri {
  const al = Math.sqrt(rc ** 2 - w ** 2);
  const bulge = -Math.tan(((360 - (2 * Math.atan2(w, al) * 180) / Math.PI) / 4) * (Math.PI / 180));
  const L = { tip: 'L' }, A = { tip: 'A', bulge };
  return [[al, w, L], [L1, w, L], [L1, L2 - al, A], [L1 + 2 * w, L2 - al, L], [L1 + 2 * w, -w, L], [al, -w, A]];
}

// Din corpusul lui 3.Bt-5 (`canal-arc#84`, rotunjit): capetele bulb au bucle de 1,76 mm la 7,8 mm. Freza coboară pe inelul de la
// 5,4 mm, leagă primul cap din punctul în care a rămas, apoi ajunge legată (fără coborâre) pe inelul de la 3 mm, care devine
// ancora; al doilea cap se leagă mergând pe el. Legătura spre primul cap pleacă de pe inelul de la 5,4 mm: drumul înapoi pe
// ancoră nu trece pe ea (otrava I03, care scăpase: freza ar fi mers 40 mm drept prin canal, la 2,2 mm de perete).
test('canalul cu capetele bulb (w 5,65, R 8,06): după inelul de la 3 mm, legat de pe primul cap, freza se întoarce doar pe legăturile lui; oracolul, curat', async () => {
  const v = varfuriBulb(5.65, 8.06, 21.89, 59.57);
  await gcodeCurat(doc(v, { fel: 'rampa', unghi: 0.5 }, [100, 120]));
  const c = contur(v);
  const ib = ineleBuzunar(c, 3, 2.4, []);
  if (!ib.ok) assert.fail(ib.motiv);
  const ord = ordineInele(ib.radacini);
  const bucle = ord.flatMap((x) => x.bucle);
  const inel3 = ord.find((x) => Math.abs(x.d - 3) < 1e-9)?.bucle[0];
  const capeteS = bucle.filter((b) => lungimeBucla(b) < Math.PI);
  if (!inel3) assert.fail('inelul de la 3 mm');
  assert.equal(capeteS.length, 2, 'două capete scurte');
  const t = traseuBuzunar(c, ord, { zSigur: 5, avans: 1000, avansPlonjare: 300, sens: 'urcare', raza: 3, adancimi: [3, 6], coborare: { fel: 'rampa', unghi: 0.5 } });
  if (!t.ok) assert.fail(t.motiv);
  const pe = (q: Punct, b: Contur): boolean => distantaLaContur(q, b) < 1e-6;
  for (const z of [-3, -6]) {
    const drepte: ReturnType<typeof capete> = capete(t.miscari).filter((x) => x.tip === 'taiere' && Math.abs(x.a.z - z) < 1e-9 && Math.abs(x.b.z - z) < 1e-9
      && Math.hypot(x.b.x - x.a.x, x.b.y - x.a.y) > 1e-9);
    // Legăturile: mutările drepte care nu stau pe o singură buclă. Fiecare, liberă.
    const leg: ReturnType<typeof capete> = drepte.filter((x) => !bucle.some((b) => pe(x.a, b) && pe(x.b, b) && pe({ x: (x.a.x + x.b.x) / 2, y: (x.a.y + x.b.y) / 2 }, b)));
    for (const x of leg) assert.ok(legaturaInBuzunar(x.a, x.b, c, 3), `la Z ${z}: legătura (${x.a.x.toFixed(2)}, ${x.a.y.toFixed(2)}) → (${x.b.x.toFixed(2)}, ${x.b.y.toFixed(2)}), prin perete`);
    // Cazul cerut: un cap se leagă de pe inelul de la 3 mm (mergând pe el).
    assert.ok(leg.some((x) => pe(x.a, inel3) && capeteS.some((b) => pe(x.b, b))), `la Z ${z}: un cap legat de pe inelul de la 3 mm`);
  }
});

// Unde bucla scurtă se leagă chiar din punctul în care a rămas freza (ca în 3.Bt-4), programul e octet cu octet cel de dinainte:
// amprentele G-code-ului de pe 25e40f604 (felia 3.Bt-4).
for (const [nume, cob, amprenta] of [
  ['rampa la 0,5°', { fel: 'rampa', unghi: 0.5 }, 'bfaf8b924d3c7bd81f3c60e51a7c08b01ac3ec1a276adb640ba77a0e05c40311'],
  ['zigzagul de 20 mm la 1°', { fel: 'zigzag', unghi: 1, lungime: 20 }, '4b962e1d48003326a169e273f311cb4b24fb4a06bbcaef3043157be1a883e6b6'],
] as const) {
  test(`gaura de cheie cu ${nume}: bucla se leagă din punctul în care a rămas freza, deci programul e octet cu octet cel din 3.Bt-4`, async () => {
    const text = await gcodeCurat(doc(varfuriCheie(), cob));
    assert.equal(sha(text), amprenta);
  });
}

/** Buzunarul rotund de rază `raza`, centrat în (50, 50), pe o foaie 100 × 100 × 18 (ca în `buzunar.inelMic.test.ts`). */
function cerc(raza: number, coborare: Liber): Liber {
  return {
    schema: VERSIUNE_SCHEMA, rev: 0,
    piese: [{
      id: 'p', radacina: { tip: 'element', id: 'e', matrice: { a: 1, b: 0, c: 0, d: 1, e: 50, f: 50 }, forma: { tip: 'cerc', raza } },
      operatii: [{
        id: 'b', tip: 'buzunar', pasLateral: 2.4, noduri: ['e'], scula: { numar: 1, nume: 'freza plata', diametru: 6 }, latura: 'interior',
        sens: 'urcare', adancime: 6, pas: 3, urechi: null, rampa: null, intrari: null, colturi: null, coborare,
      }],
    }],
    foi: [{ id: 'f1', stoc: { latime: 100, inaltime: 100, grosime: 18 }, instante: [{ id: 'i', piesa: 'p', x: 0, y: 0, rotire: 0 }] }],
  };
}
// Cercurile probelor lui 3.Bt: R 10,8 (inelul de 0,6, peste π: coborârea pe el), R 12,601 (bucla de 0,006 mm, legată de unde a
// rămas freza după rampă sau zigzag; cu elicea de rază 2, care încape, fără amânare; bucla e sub rezoluția postului, deci fără
// oracol), R 12,9 (bucla de 1,885 mm, legată): programele, octet cu octet cele din 3.Bt-4 (amprentele de pe 25e40f604).
for (const [raza, cob, amprenta] of [
  [10.8, { fel: 'rampa', unghi: 3 }, 'd3b7611bc4e6596e804eae26b6c190a46827320bcd348ad16d83dae679c387a0'],
  [12.601, { fel: 'rampa', unghi: 3 }, 'f840aa79b1fa5f082aa6b76ff1cffd873e731e846b094470bbd5164d9dd6a8cd'],
  [12.601, { fel: 'zigzag', unghi: 3, lungime: 20 }, 'bac527ad6c2a1015b3eaf22f0b37e290b59d2e4aa530fd915c211c45e7a03b5c'],
  [12.601, { fel: 'elice', unghi: 3, raza: 2 }, '2979402fa295b099add0bbe9c3a6191cf65998b85badb91b77bca3ff08e108b9'],
  [12.9, { fel: 'rampa', unghi: 3 }, 'f32736bc9139a550aaaa8495da1dfbf4ab578390d716d274f76a09ff5b2ca590'],
] as const) {
  test(`cercul de rază ${raza}, ${cob.fel}: programul e octet cu octet cel din 3.Bt-4`, async () => {
    const text = await gcodeCurat(cerc(raza, cob), raza !== 12.601);
    assert.equal(sha(text), amprenta);
  });
}
