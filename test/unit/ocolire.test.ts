/**
 * Ocolirea mandrinei a aplicației (`src/sim/ocolire.ts`, ADR 0395 §1–§2, felia 21.D↑b), pe cazurile pe hârtie ale ADR-ului: valea
 * îngustă și adâncă cu mandrina Ø32, buzunarul adânc (peretele înalt lângă o finisare), degroșarea ridicată și finisarea de după
 * ea, rapida rescrisă. Pe fiecare: valorile pe hârtie, judecata aplicației pe programul ocolit (aceeași fereastră: nimic nu mai
 * atinge) și oracolul independent (`test/oracles/ocolire.ts`) pe textul lor.
 *
 * Ansamblul de probă: freza plată Ø6 (sau bila Ø6), L = 25, mandrina cilindru Ø32 × 20, motorul Ø80, marja 1: o parte a mandrinei
 * atinge lemnul când vârful coboară sub −24 lângă fața plăcii (lipsa = 0 − (z + 25 − 1)).
 *
 * Oracolul judecă pe o grilă cât a judecății aplicației (0,25 mm, ADR 0392): ocolirea urcă exact cât lipsește pe celulele ei, iar
 * o celulă mai mare are jumătatea diagonalei mai mare (0,354 față de 0,177), ceea ce pe un perete cu panta 3 înseamnă cu 0,42 mm
 * mai mult lemn în rază (măsurat pe vale). Pe grila de 0,25, eșantionarea oracolului (pasul 0,0625) lasă pe același perete cel
 * mult 3 · 0,0625 ≈ 0,19 mm de lemn în plus; măsurat, 0,041. Toleranța atingerilor e 0,1.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Miscare, Program, Scula } from '../../src/ir/ir.ts';
import { judecaColiziunea, type AnsambluSim, type MasinaSim } from '../../src/sim/coliziune.ts';
import { ocoleste, type CerereOcolire, type OperatieOcolita } from '../../src/sim/ocolire.ts';
import { desfa } from '../../src/ir/blocuri.ts';
import { judecaOcolirea, type PerecheO } from '../oracles/ocolire.ts';
import type { GrilaOracol } from '../oracles/simulare.ts';
import { bucatiBuzunar, bucatiVale, type Punct } from './ajutor-coliziune.ts';
import { gcodeDinIR, miscariOperatie, programDin } from './ajutor-ocolire.ts';

const MASINA: MasinaSim = { mandrina: { fel: 'cilindru', diametru: 32, inaltime: 20 }, motor: 80, marja: 1 };
const PLATA6: Scula = { numar: 1, nume: 'plată Ø6', diametru: 6, forma: { tip: 'plata' } };
const BILA6: Scula = { numar: 2, nume: 'bilă Ø6', diametru: 6, forma: { tip: 'bila' } };
const L25: AnsambluSim = { lungime: 25 };

const cerere = (latime: number, program: Program, operatii: Record<string, OperatieOcolita>, freze: Record<number, AnsambluSim> = { 1: L25, 2: L25 }): CerereOcolire => ({
  foaie: { latime, inaltime: latime }, program, masina: MASINA,
  freze: new Map(Object.entries(freze).map(([k, v]) => [Number(k), v])),
  operatii: new Map(Object.entries(operatii)),
});

/** Ocolirea, cu verdictul bun; apoi judecata aplicației pe programul ocolit, pe aceeași fereastră: nimic nu mai atinge. */
function ocolit(c: CerereOcolire): Extract<ReturnType<typeof ocoleste>, { ok: true }> {
  const r = ocoleste(c);
  assert.ok(r.ok, r.ok ? '' : r.motiv);
  const j = judecaColiziunea({ foaie: c.foaie, program: r.program, freze: c.freze, masina: c.masina, ...(r.fereastra ? { fereastra: r.fereastra } : {}) });
  assert.ok(j.judecata, j.judecata ? '' : j.motiv);
  const ramase = j.atingeri.filter((a) => a.maxima.lipsa > 1e-6);
  assert.deepEqual(ramase.map((a) => [a.numar, a.parte, a.maxima.lipsa]), [], 'judecata pe programul ocolit');
  return r;
}

/** Oracolul pe perechile (programul de azi, programul ocolit), câte una pe freză, cu pasul fiecăreia. */
function oracol(latime: number, azi: Program, ocol: Program, ansambluri: readonly PerecheO['ansamblu'][], pasi: readonly number[]): ReturnType<typeof judecaOcolirea> {
  const grila: GrilaOracol = { x0: 0, y0: 0, latime, inaltime: latime, celula: 0.25 };
  const a = gcodeDinIR(azi), o = gcodeDinIR(ocol);
  assert.equal(a.length, o.length);
  return judecaOcolirea(grila, a.map((t, k) => ({ azi: t, ocolit: o[k]!, ansamblu: ansambluri[k]!, pas: pasi[k]! })), MASINA, { tolAtingere: 0.1 });
}

const curat = (r: ReturnType<typeof judecaOcolirea>): void => {
  assert.deepEqual(r.drum, [], 'drumul');
  assert.deepEqual(r.atingeri.map((x) => [x.program, x.parte, x.lipsa]), [], 'atingerile');
  assert.deepEqual(r.subTraseu.slice(0, 3), [], 'sub traseul de azi');
  assert.deepEqual(r.muscaturi.slice(0, 3), [], 'mușcăturile');
  assert.deepEqual(r.rapide.slice(0, 3), [], 'rapidele');
  assert.deepEqual(r.schimbate, [], 'schimbate fără atingeri');
};

const PLATA_O = { tip: 'plata', diametru: 6 } as const, BILA_O = { tip: 'bila', diametru: 6 } as const;
/** Avansul de plonjare al operației (250) diferă de al plonjărilor din program (300): o coborâre adăugată îl ia pe al operației. */
const OP = (pas: number): OperatieOcolita => ({ pas, avansPlonjare: 250 });

test('plonjarea la −30: urcă la −24 (lipsa mandrinei, 6), scrisă dreaptă, cu avansul de plonjare al operației; locul ei', () => {
  const p = programDin(PLATA6, miscariOperatie('p/o', [[[30, 30, -30]]]));
  const r = ocolit(cerere(60, p, { 'p/o': OP(30) }));
  const tieri = r.program.miscari.filter((m) => m.tip === 'taiere');
  assert.deepEqual(tieri, [{ tip: 'taiere', la: { Z: -24 }, avans: 250 }]);
  assert.deepEqual(r.locuri, [{ numar: 1, operatie: 'p/o', element: 'el-p/o', parti: ['mandrina'], ridicare: 6, x: 30, y: 30, lungime: 0 }]);
  const o = oracol(60, p, r.program, [{ scula: PLATA_O, lungime: 25 }], [30]);
  curat(o);
  assert.ok(Math.abs(o.ridicari[0]!.max - 6) < 1e-9);
});

test('nimic de ocolit: același program (același obiect), fără locuri', () => {
  const p = programDin(PLATA6, miscariOperatie('p/o', [[[30, 30, -10]]]));
  const r = ocolit(cerere(60, p, { 'p/o': OP(30) }));
  assert.equal(r.program, p);
  assert.deepEqual(r.locuri, []);
  // O operație care atinge, dar nu e cerută: neatinsă (și atinge mai departe).
  const adanc = programDin(PLATA6, miscariOperatie('p/o', [[[30, 30, -30]]]));
  for (const ops of [{}, { 'p/alta': OP(30) }]) {
    const r2 = ocoleste(cerere(60, adanc, ops));
    assert.ok(r2.ok);
    assert.equal(r2.program, adanc);
    assert.deepEqual(r2.locuri, []);
  }
});

test('un arc sub față într-o operație ocolită se refuză; în afara ei, trece', () => {
  const m: Miscare[] = [
    { tip: 'eticheta', text: 'p/o', operatie: 'p/o' }, { tip: 'rapida', la: { Z: 5 } }, { tip: 'rapida', la: { X: 20, Y: 30 } },
    { tip: 'taiere', la: { Z: -2 }, avans: 300 }, { tip: 'arc', la: { X: 40, Y: 30 }, centru: { x: 30, y: 30 }, sens: 'orar', avans: 1000 },
    { tip: 'rapida', la: { Z: 5 } },
  ];
  const r = ocoleste(cerere(60, programDin(PLATA6, m), { 'p/o': OP(30) }));
  assert.ok(!r.ok);
  assert.match(r.motiv, /doar linii/);
  assert.ok(ocoleste(cerere(60, programDin(PLATA6, m), { 'p/alta': OP(30) })).ok);
});

test('după un capăt ridicat, o mutare neocolită sub față nu coboară nejudecată în lemn: refuz cu motiv (recenzia lotului)', () => {
  // Azi orice operație de relief se termină cu ridicarea (`sus()`); fără ea, mutarea următoare, a altei operații, ar coborî din
  // Z-ul ocolit (−24) la cel de azi (−30) fără judecata coliziunii și a pasului. Garda o refuză; cu ridicarea între ele, trece.
  const ocolita: Miscare[] = [
    { tip: 'eticheta', text: 'p/o', operatie: 'p/o' }, { tip: 'rapida', la: { Z: 5 } }, { tip: 'rapida', la: { X: 30, Y: 30 } },
    { tip: 'taiere', la: { Z: -30 }, avans: 300 },
  ];
  const alta: Miscare[] = [{ tip: 'eticheta', text: 'p/alta', operatie: 'p/alta' }, { tip: 'taiere', la: { X: 34, Y: 30 }, avans: 1000 }];
  const r = ocoleste(cerere(60, programDin(PLATA6, [...ocolita, ...alta]), { 'p/o': OP(30) }));
  assert.ok(!r.ok, 'coborârea nejudecată trebuie refuzată');
  assert.match(r.motiv, /p\/alta/);
  assert.match(r.motiv, /ridic/);
  // Operația ocolită încheiată ridicând freza (rapida ei trece prin rescrierea rapidelor): trece.
  const cuSus = ocolit(cerere(60, programDin(PLATA6, [...ocolita, { tip: 'rapida', la: { Z: 5 } }, alta[0]!, { tip: 'rapida', la: { X: 34, Y: 30 } }]), { 'p/o': OP(30) }));
  assert.ok(cuSus.program.miscari.length > 0);
  // Operația următoare începe chiar cu o ridicare în același loc: pleacă de unde e freza, fără coborâre; trece.
  ocolit(cerere(60, programDin(PLATA6, [...ocolita, alta[0]!, { tip: 'rapida', la: { Z: 5 } }, { tip: 'rapida', la: { X: 34, Y: 30 } }]), { 'p/o': OP(30) }));
});

test('o tăiere ocolită care urcă până la fața plăcii, apoi linia continuă pe față: freza coboară prin aer la față, fără refuz', () => {
  // Recenzia reparațiilor lotului (15.12): cu lungimea liberă 1,5 (mandrina la vârf + 0,5, cu marja 1), ultima bucată a urcării,
  // de la −1 la 0, se ridică întreagă cu 0,5 (ridicarea se socotește pe capătul ei de jos), deci tăierea se încheie cu freza la
  // 0,5, deasupra feței (cz > z = 0). Linia continuă pe față (z = 0), deci nu e ocolită: garda n-o refuză (sub față n-ar fi
  // nimic de judecat), iar freza coboară prin aer la 0, cu plonjarea operației.
  const m: Miscare[] = [
    { tip: 'eticheta', text: 'p/o', operatie: 'p/o' }, { tip: 'rapida', la: { Z: 5 } }, { tip: 'rapida', la: { X: 30, Y: 30 } },
    { tip: 'taiere', la: { Z: 0 }, avans: 300 },
    { tip: 'taiere', la: { X: 32, Z: -3 }, avans: 1000 }, { tip: 'taiere', la: { X: 34, Z: 0 }, avans: 1000 },
    { tip: 'taiere', la: { X: 40, Z: 0 }, avans: 1000 }, { tip: 'rapida', la: { Z: 5 } },
  ];
  const p = programDin(PLATA6, m);
  const r = ocolit(cerere(60, p, { 'p/o': OP(30) }, { 1: { lungime: 1.5 } }));
  const t = r.program.miscari.filter((x) => x.tip !== 'eticheta');
  const i = t.findIndex((x) => x.tip === 'taiere' && x.la.X === 40);
  assert.deepEqual(t.slice(i - 2, i + 1), [
    { tip: 'taiere', la: { X: 34, Y: 30, Z: 0.5 }, avans: 1000 },
    { tip: 'taiere', la: { Z: 0 }, avans: 250 },
    { tip: 'taiere', la: { X: 40, Z: 0 }, avans: 1000 },
  ]);
  curat(oracol(60, p, r.program, [{ scula: PLATA_O, lungime: 1.5 }], [30]));
});

const VALE = { cx: 50, adancime: 30, jumFund: 10, panta: 3, R: 3, pas: 6, y0: -20, y1: 120, peste: 2 };

test('valea îngustă (panta 3, adâncă de 30), mandrina Ø32: ridicarea cea mai mare 6, doar pe ultima treaptă; oracolul curat', () => {
  const bucati = bucatiVale(VALE);
  const p = programDin(PLATA6, miscariOperatie('v/f', bucati));
  const r = ocolit(cerere(100, p, { 'v/f': OP(6) }));
  assert.equal(r.locuri.length, 1);
  assert.deepEqual(r.locuri[0]!.parti, ['mandrina']);
  assert.equal(r.locuri[0]!.ridicare, 6, 'lipsa de pe hârtie: 0 − (−30 + 24)');
  // Treptele de până la −24 nu ating: programul ocolit începe ca cel de azi, mutare cu mutare (aceleași obiecte).
  const pana24 = 1 + bucati.slice(0, 4).reduce((s, b) => s + b.length + 3, 0);
  for (let i = 0; i < pana24; i++) assert.equal(r.program.miscari[i], p.miscari[i], `mutarea ${i}`);
  // Nicio cotă ocolită sub −30 și nimic sub −24 la mai puțin de 13 mm de axa văii pe fund (pe hârtie, lipsa e acolo).
  const o = oracol(100, p, r.program, [{ scula: PLATA_O, lungime: 25 }], [6]);
  curat(o);
  assert.ok(Math.abs(o.ridicari[0]!.max - 6) < 1e-9, `ridicarea ${o.ridicari[0]!.max}`);
});

test('valea largă (panta 1): nimic nu atinge, același program', () => {
  const p = programDin(PLATA6, miscariOperatie('v/f', bucatiVale({ ...VALE, panta: 1 })));
  assert.equal(ocolit(cerere(100, p, { 'v/f': OP(6) })).program, p);
});

test('buzunarul adânc (20 × 20 × 30, trepte de 6): ultima trecere urcă întreagă la −24; lungimea ridicată e a ei', () => {
  const bucati = bucatiBuzunar({ cx: 30, cy: 30, latura: 20, adancime: 30, pas: 6, R: 3, peste: 3 });
  const p = programDin(PLATA6, miscariOperatie('b/f', bucati));
  const r = ocolit(cerere(60, p, { 'b/f': OP(6) }));
  const ultima = bucati[bucati.length - 1]!;
  let lungime = 0;
  for (let k = 1; k < ultima.length; k++) lungime += Math.hypot(ultima[k]![0] - ultima[k - 1]![0], ultima[k]![1] - ultima[k - 1]![1]);
  assert.equal(r.locuri.length, 1);
  assert.equal(r.locuri[0]!.ridicare, 6);
  assert.ok(Math.abs(r.locuri[0]!.lungime - lungime) < 1e-6, `${r.locuri[0]!.lungime} față de ${lungime}`);
  // Cel mai jos punct scris: −24.
  let jos = Infinity;
  for (const m of r.program.miscari) if ((m.tip === 'taiere' || m.tip === 'rapida') && m.la.Z !== undefined) jos = Math.min(jos, m.la.Z);
  assert.ok(Math.abs(jos + 24) < 1e-9, `cel mai jos ${jos}`);
  curat(oracol(60, p, r.program, [{ scula: PLATA_O, lungime: 25 }], [6]));
});

/** Programul cu tăierile la rând (cu X, Y și Z scrise) strânse în blocuri, ca relieful din 18.1↑h-12 (ADR 0324). */
function inBlocuri(p: Program): Program {
  const out: Miscare[] = [];
  let pct: number[] = [], av: number[] = [];
  const inchide = (): void => {
    if (av.length > 0) out.push({ tip: 'taieri', puncte: Float64Array.from(pct), avansuri: Float64Array.from(av) });
    pct = []; av = [];
  };
  for (const m of p.miscari) {
    if (m.tip === 'taiere' && m.la.X !== undefined && m.la.Y !== undefined && m.la.Z !== undefined) {
      pct.push(m.la.X, m.la.Y, m.la.Z); av.push(m.avans);
      continue;
    }
    inchide();
    out.push(m);
  }
  inchide();
  return { ...p, miscari: out };
}

test('blocurile de tăieri (ADR 0324): ocolirea dă același program și aceleași locuri ca pe programul desfăcut', () => {
  // După unirea lui 18.1↑h-12, finisarea și degroșarea reliefului își scriu tăierile în blocuri; ocolirea le parcurge ca pe
  // programul desfăcut (ADR 0324: „pentru orice consumator, programul cu blocuri e programul desfăcut”).
  const p = programDin(PLATA6, miscariOperatie('b/f', bucatiBuzunar({ cx: 30, cy: 30, latura: 20, adancime: 30, pas: 6, R: 3, peste: 3 })));
  const b = inBlocuri(p);
  assert.ok(b.miscari.some((m) => m.tip === 'taieri') && b.miscari.length < p.miscari.length, 'programul are blocuri');
  const rP = ocolit(cerere(60, p, { 'b/f': OP(6) })), rB = ocolit(cerere(60, b, { 'b/f': OP(6) }));
  assert.equal(rB.locuri.length, 1);
  assert.deepEqual(rB.locuri, rP.locuri);
  assert.deepEqual(desfa(rB.program).miscari, desfa(rP.program).miscari);
  // Fără nimic de ocolit, programul rămâne cel dat, cu blocurile lui (nu desfăcut).
  const larg = inBlocuri(programDin(PLATA6, miscariOperatie('v/f', bucatiVale({ ...VALE, panta: 1 }))));
  assert.ok(larg.miscari.some((m) => m.tip === 'taieri'));
  // Identitatea, fără diferența afișată: un program întreg în mesajul aserțiunii umple memoria.
  assert.ok(ocolit(cerere(100, larg, { 'v/f': OP(6) })).program === larg, 'valea largă: programul dat, cu blocurile lui');
  // Fără nicio operație ocolită, la fel: programul dat, cu blocurile lui.
  const fara = ocoleste(cerere(60, b, {}));
  assert.ok(fara.ok);
  assert.ok(fara.program === b, 'fără operație ocolită: programul dat, cu blocurile lui');
});

test('degroșarea ridicată, apoi finisarea cu bila pe același drum: amândouă urcă cu 6; finisarea nu mușcă din lemnul lăsat peste pas', () => {
  // Valea scurtată în Y (capetele ei ating și ele, tot cu 6), ca proba să țină puțin.
  const vale = bucatiVale({ ...VALE, y0: 20, y1: 80 });
  const fin = bucatiVale({ ...VALE, y0: 20, y1: 80, pas: 30 });
  const p = programDin(PLATA6, [
    ...miscariOperatie('v/deg', vale),
    { tip: 'schimba-scula', scula: BILA6, turatie: 18000 },
    ...miscariOperatie('v/fin', fin),
  ]);
  const r = ocolit(cerere(100, p, { 'v/deg': OP(6), 'v/fin': OP(3) }));
  assert.deepEqual(r.locuri.map((l) => [l.numar, l.operatie, l.parti, l.ridicare]), [
    [1, 'v/deg', ['mandrina'], 6],
    [2, 'v/fin', ['mandrina'], 6],
  ]);
  curat(oracol(100, p, r.program, [{ scula: PLATA_O, lungime: 25 }, { scula: BILA_O, lungime: 25 }], [6, 3]));
});

test('pasul (§2.3): în buzunarul adânc, finisarea cu o freză mai lungă (L 40, nu atinge) peste degroșarea ridicată urcă 6 − 3 = 3', () => {
  // Degroșarea (L 25) are ultima trecere ridicată întreagă la −24 (fundul buzunarului rămâne la −24). Finisarea, o singură trecere
  // la −30 pe același drum, cu o plată Ø6 și L 40 (mandrina nu atinge niciodată): ar mușca 6 din lemnul lăsat, deci urcă până la
  // −27, unde mușcă exact pasul 3 (plată: h = 0 pe toată raza, deci și pe celulele de lângă axă). Nicio parte nu atingea: ridicarea
  // e doar a pasului. (Cu bila, centrul celulei cel mai apropiat stă la 0,125 de axă, unde bila e cu 0,0026 mai sus: 2,998.)
  const opt = { cx: 30, cy: 30, latura: 20, adancime: 30, R: 3, peste: 3 };
  const p = programDin(PLATA6, [
    ...miscariOperatie('b/deg', bucatiBuzunar({ ...opt, pas: 6 })),
    { tip: 'schimba-scula', scula: { ...PLATA6, numar: 2, nume: 'plată Ø6 lungă' }, turatie: 18000 },
    ...miscariOperatie('b/fin', bucatiBuzunar({ ...opt, pas: 30 })),
  ]);
  const freze = { 1: L25, 2: { lungime: 40 } };
  const r = ocolit(cerere(60, p, { 'b/deg': OP(6), 'b/fin': OP(3) }, freze));
  assert.deepEqual(r.locuri.map((l) => [l.numar, l.operatie, l.parti, l.ridicare]), [
    [1, 'b/deg', ['mandrina'], 6],
    [2, 'b/fin', [], 3],
  ]);
  const ans = [{ scula: PLATA_O, lungime: 25 }, { scula: PLATA_O, lungime: 40 }];
  curat(oracol(60, p, r.program, ans, [6, 3]));
  // Fără regula pasului (finisarea neocolită), oracolul vede mușcătura de 6 în lemnul lăsat.
  const doarDeg = ocolit(cerere(60, p, { 'b/deg': OP(6) }, freze));
  const o = oracol(60, p, doarDeg.program, ans, [6, 3]);
  assert.ok(o.muscaturi.some((m) => m.program === 1 && m.musc > 5.9), 'finisarea neocolită mușcă 6 în lemnul lăsat');
});

test('rapida de sub față prin lemnul lăsat de ocolire se rescrie: sus la Z sigur, peste, coborârea cu plonjarea', () => {
  // Azi: plonjarea la −30, apoi o rapidă la −29 (în gaura ei), apoi sus. Ocolit: plonjarea se oprește la −24, deci rapida de la −24
  // la −29 ar trece prin lemnul lăsat.
  const m: Miscare[] = [
    ...miscariOperatie('p/o', [[[30, 30, -30]]]).slice(0, -1),
    { tip: 'rapida', la: { Z: -29 } },
    { tip: 'rapida', la: { Z: 5 } },
  ];
  const p = programDin(PLATA6, m);
  const r = ocolit(cerere(60, p, { 'p/o': OP(30) }));
  const scrise = r.program.miscari.filter((x) => x.tip !== 'eticheta');
  assert.deepEqual(scrise, [
    { tip: 'rapida', la: { Z: 5 } }, { tip: 'rapida', la: { X: 30, Y: 30 } },
    { tip: 'taiere', la: { Z: -24 }, avans: 250 },
    { tip: 'rapida', la: { Z: 5 } }, { tip: 'rapida', la: { X: 30, Y: 30 } },
    { tip: 'taiere', la: { Z: -24 }, avans: 250 },
    { tip: 'rapida', la: { Z: 5 } },
  ]);
  curat(oracol(60, p, r.program, [{ scula: PLATA_O, lungime: 25 }], [30]));
});

test('rapida de sub față prin lemnul lăsat se rescrie și fără nicio atingere (freza următoare, L 40, nu atinge)', () => {
  // T1 (L 25): plonjarea la −30 urcă la −24 (mandrina), deci în gaură rămâne lemn de la −30 la −24. T2 (L 40, nu atinge
  // niciodată): rapida de azi coboară la −29 în gaură (azi goală), apoi plonjarea la −30. Ocolit, rapida ar trece prin 5 mm de
  // lemn lăsat: se rescrie, deși mandrina nu atinge (doar mușcătura o cere), iar coborârea (5 ≤ pasul 30) nu urcă.
  const p = programDin(PLATA6, [
    ...miscariOperatie('p/o', [[[30, 30, -30]]]),
    { tip: 'schimba-scula', scula: { ...PLATA6, numar: 2, nume: 'plată Ø6 lungă' }, turatie: 18000 },
    { tip: 'eticheta', text: 'r/o', operatie: 'r/o', element: 'el-r/o' },
    { tip: 'rapida', la: { Z: 5 } }, { tip: 'rapida', la: { X: 30, Y: 30 } },
    { tip: 'rapida', la: { Z: -29 } },
    { tip: 'taiere', la: { Z: -30 }, avans: 300 },
    { tip: 'rapida', la: { Z: 5 } },
  ]);
  const r = ocolit(cerere(60, p, { 'p/o': OP(30), 'r/o': OP(30) }, { 1: L25, 2: { lungime: 40 } }));
  const k = r.program.miscari.findIndex((x) => x.tip === 'schimba-scula');
  assert.deepEqual(r.program.miscari.slice(k + 2), [
    { tip: 'rapida', la: { Z: 5 } }, { tip: 'rapida', la: { X: 30, Y: 30 } },
    { tip: 'rapida', la: { Z: 5 } }, { tip: 'rapida', la: { X: 30, Y: 30 } },
    { tip: 'taiere', la: { Z: -29 }, avans: 250 },
    { tip: 'taiere', la: { Z: -30 }, avans: 300 },
    { tip: 'rapida', la: { Z: 5 } },
  ]);
  assert.deepEqual(r.locuri.map((l) => [l.numar, l.operatie, l.ridicare]), [[1, 'p/o', 6]]);
  curat(oracol(60, p, r.program, [{ scula: PLATA_O, lungime: 25 }, { scula: PLATA_O, lungime: 40 }], [30, 30]));
});

test('pasul (§2.3) pe o coborâre întoarsă în același loc: lemnul e cel de dinaintea ei, nu al primei coborâri de acolo', () => {
  // Degroșarea (L 25) lasă fundul buzunarului la −24. T2 (L 40, pasul 3,5): coboară la −27 în (30, 30) (mușcă 3), merge la
  // (35, 30) și înapoi la −27, apoi coboară la −30: lemnul de sub ea e la −27 (tăiat la trecerea dus-întors), deci mușcă 3 ≤ 3,5 și
  // nu urcă. Judecată pe lemnul primei coborâri din (30, 30) (−24), ar mușca 6 și ar urca la −27,5.
  const opt = { cx: 30, cy: 30, latura: 20, adancime: 30, R: 3, peste: 3, pas: 6 };
  const p = programDin(PLATA6, [
    ...miscariOperatie('b/deg', bucatiBuzunar(opt)),
    { tip: 'schimba-scula', scula: { ...PLATA6, numar: 2, nume: 'plată Ø6 lungă' }, turatie: 18000 },
    ...miscariOperatie('b/dus', [[[30, 30, -27], [35, 30, -27], [30, 30, -27], [30, 30, -30]]]),
  ]);
  const r = ocolit(cerere(60, p, { 'b/deg': OP(6), 'b/dus': OP(3.5) }, { 1: L25, 2: { lungime: 40 } }));
  assert.deepEqual(r.locuri.map((l) => [l.numar, l.operatie, l.ridicare]), [[1, 'b/deg', 6]]);
  const dupa = (q: Program): Miscare[] => q.miscari.slice(q.miscari.findIndex((x) => x.tip === 'schimba-scula'));
  assert.deepEqual(dupa(r.program), dupa(p), 'T2 rămâne cum era');
  curat(oracol(60, p, r.program, [{ scula: PLATA_O, lungime: 25 }, { scula: PLATA_O, lungime: 40 }], [6, 3.5]));
});

test('ridicările sunt multipli de 0,001 mm (rotunjite în sus) și programul fără freze judecate rămâne același', () => {
  const p = programDin(PLATA6, miscariOperatie('v/f', bucatiVale(VALE)));
  const r = ocolit(cerere(100, p, { 'v/f': OP(6) }));
  for (const l of r.locuri) assert.ok(Math.abs(l.ridicare * 1000 - Math.round(l.ridicare * 1000)) < 1e-6, `${l.ridicare}`);
  // Fără lungimea liberă, freza nu se judecă: nimic de ridicat.
  assert.equal(ocolit(cerere(100, p, { 'v/f': OP(6) }, {})).program, p);
});

void ({} as Punct);
