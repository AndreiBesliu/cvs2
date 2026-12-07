/**
 * Rețeta unui strat din formă (ADR 0325 §1, răspunsul 1a, felia 19.1↑c): ce intră în workerul reliefului la facere e chiar
 * rețeta, scrisă în document. Refăcut din rețeta citită înapoi din JSON (ca pe alt calculator), stratul are exact aceeași hartă
 * (amprenta), pe relief drept, rotit și oglindit, mărit, cu arce, cubice și găuri. Rețeta schimbată (alt profil) păstrează
 * contururile și celula; în strat, harta și rețeta se schimbă, restul nu. Ușa documentului primește o rețetă bună și le refuză
 * pe cele greșite, fiecare cu motivul ei.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reliefInBazin } from '../../src/jobs/bazinRelief.ts';
import type { ParametriForma, RaspunsRelief } from '../../src/jobs/calculRelief.ts';
import type { Contur } from '../../src/geom/conturBaza.ts';
import type { Matrice } from '../../src/geom/matrice.ts';
import { contururiPeGrila } from '../../src/relief/formaPeGrila.ts';
import { cuParametri, formaDinReteta, parametriReteta, retetaForma } from '../../src/relief/reteta.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { cuRetetaNoua, cuStratNou } from '../../src/model/straturiRelief.ts';
import type { FormaRelief, RetetaStrat } from '../../src/model/document.ts';

const B = Math.SQRT2 - 1;
const cerc = (cx: number, cy: number, R: number, orar = false): Contur => {
  const p = [[R, 0], [0, R], [-R, 0], [0, -R]].map(([x, y]) => ({ x: cx + x!, y: cy + y! }));
  return { inchis: true, varfuri: (orar ? [...p].reverse() : p).map((q) => ({ p: q, s: { tip: 'A' as const, bulge: orar ? -B : B } })) };
};
const dreptunghi = (x0: number, y0: number, x1: number, y1: number): Contur => ({
  inchis: true, varfuri: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => ({ p: { x: x!, y: y! }, s: { tip: 'L' as const } })),
});
/** O lacrimă: o cubică și o linie înapoi. */
const lacrima = (x: number, y: number): Contur => ({
  inchis: true,
  varfuri: [{ p: { x, y }, s: { tip: 'C', c1: { x: x + 9, y: y + 7 }, c2: { x: x - 9, y: y + 7 } } }, { p: { x: x + 0.3, y: y + 0.2 }, s: { tip: 'L' } }],
});
function mat(grade: number, s: number, oglinda: boolean, e: number, f: number): Matrice {
  const t = (grade * Math.PI) / 180, co = Math.cos(t), si = Math.sin(t), o = oglinda ? -1 : 1;
  return { a: s * co * o, b: s * si * o, c: -s * si, d: s * co, e, f };
}
const amprenta = (r: RaspunsRelief): string => {
  if (!r.ok || r.tip !== 'din-imagine') assert.fail(JSON.stringify(r));
  return r.amprenta;
};

type Caz = { readonly nume: string; readonly nx: number; readonly ny: number; readonly c: number; readonly m: Matrice; readonly lume: readonly Contur[]; readonly p: ParametriForma };
const CAZURI: readonly Caz[] = [
  { nume: 'cercul pe relief drept, cupola cu limita', nx: 60, ny: 50, c: 0.25, m: mat(0, 1, false, 10, 10), lume: [cerc(17, 16, 5.3)],
    p: { profil: { fel: 'cupola', inaltime: 4 }, start: 0.5, scara: 1.3, limita: 4.2 } },
  { nume: 'cercul orar cu gaura dreptunghiulară, pe relief rotit și oglindit, în unghi', nx: 64, ny: 64, c: 0.2, m: mat(33, 1, true, 60, 20),
    lume: [cerc(50, 27, 5.9, true), dreptunghi(49, 26, 51.5, 28.2)], p: { profil: { fel: 'unghi', unghi: 28 }, start: 0, scara: 1 } },
  { nume: 'lacrima (o cubică) pe relief mărit și rotit, rotunjit', nx: 40, ny: 40, c: 0.15, m: mat(-71, 2, false, 30, 30),
    lume: [lacrima(28, 25)], p: { profil: { fel: 'rotunjit', raza: 1.2, inaltime: 2 }, start: -1, scara: 0.75 } },
];

for (const caz of CAZURI) {
  test(`rețeta refăcută din JSON dă aceeași hartă: ${caz.nume}`, async () => {
    const g = contururiPeGrila(caz.lume, caz.m);
    if (!g.ok) assert.fail(g.motiv);
    // Facerea, ca în aplicație: rețeta e ce intră în worker.
    const reteta = retetaForma(g.contururi, caz.c * g.scara, caz.p);
    const facut = amprenta(await reliefInBazin({ tip: 'din-forma', nx: caz.nx, ny: caz.ny, celula: caz.c, ...formaDinReteta(reteta) }));
    // Direct din contururile duse în grilă (calea lui 19.1↑b), aceeași hartă.
    const direct = amprenta(await reliefInBazin({ tip: 'din-forma', nx: caz.nx, ny: caz.ny, celula: caz.c, celulaFoaie: caz.c * g.scara, contururi: g.contururi, parametri: caz.p }));
    assert.equal(facut, direct, 'rețeta e chiar ce intră în worker');
    // Citită înapoi din document (alt calculator): aceleași numere, aceeași hartă.
    const citita = JSON.parse(JSON.stringify(reteta)) as RetetaStrat;
    const refacut = amprenta(await reliefInBazin({ tip: 'din-forma', nx: caz.nx, ny: caz.ny, celula: caz.c, ...formaDinReteta(citita) }));
    assert.equal(refacut, facut);
    assert.deepEqual(parametriReteta(citita), caz.p);
    // Cu alt profil: altă hartă; cu profilul de la facere, iar aceeași.
    const alta = cuParametri(citita, { profil: { fel: 'plan', inaltime: 1 }, start: 0, scara: 1 });
    assert.deepEqual(alta.contururi, citita.contururi);
    assert.equal(alta.celula, citita.celula);
    assert.equal('limita' in alta, false, 'limita scoasă cu parametrii noi');
    const altaHarta = amprenta(await reliefInBazin({ tip: 'din-forma', nx: caz.nx, ny: caz.ny, celula: caz.c, ...formaDinReteta(alta) }));
    assert.notEqual(altaHarta, facut);
    const inapoi = amprenta(await reliefInBazin({ tip: 'din-forma', nx: caz.nx, ny: caz.ny, celula: caz.c, ...formaDinReteta(cuParametri(alta, caz.p)) }));
    assert.equal(inapoi, facut);
  });
}

test('rețeta ține doar contururile închise, iar segmentele doar câmpurile lor', () => {
  const deschis: Contur = { inchis: false, varfuri: [{ p: { x: 0, y: 0 }, s: { tip: 'L' } }, { p: { x: 1, y: 0 }, s: { tip: 'L' } }] };
  const cuPlus = { inchis: true, varfuri: [{ p: { x: 0, y: 0, z: 9 }, s: { tip: 'A' as const, bulge: 0.5, mana: 1 } }, { p: { x: 2, y: 0 }, s: { tip: 'A' as const, bulge: 0.5 } }] };
  const r = retetaForma([deschis, cuPlus], 0.5, { profil: { fel: 'plan', inaltime: 1 }, start: 0, scara: 1 });
  assert.deepEqual(r.contururi, [{ varfuri: [{ p: { x: 0, y: 0 }, s: { tip: 'A', bulge: 0.5 } }, { p: { x: 2, y: 0 }, s: { tip: 'A', bulge: 0.5 } }] }]);
  assert.deepEqual(r, { tip: 'forma', celula: 0.5, contururi: r.contururi, profil: { fel: 'plan', inaltime: 1 }, start: 0, scara: 1 });
});

const A = 'a'.repeat(64), C = 'c'.repeat(64);
const RETETA: RetetaStrat = {
  tip: 'forma', celula: 0.25, contururi: [{ varfuri: cerc(5, 5, 3).varfuri.map((v) => ({ p: { ...v.p }, s: { ...v.s } })) }],
  profil: { fel: 'cupola', inaltime: 4 }, start: 0, scara: 1,
};
const RELIEF: FormaRelief = { tip: 'relief', nx: 40, ny: 40, celula: 0.25, straturi: [{ id: 's1', mod: 'aduna', vizibil: true, dale: A }] };

test('cuStratNou ține rețeta; cuRetetaNoua schimbă doar harta și rețeta stratului, iar fără rețetă sau fără schimbare, nimic', () => {
  const f = cuStratNou(RELIEF, { dale: C, nume: 'Cupolă', mod: 'scade', reteta: RETETA });
  if (!f) assert.fail('plin');
  assert.deepEqual(f.straturi[1], { id: 's2', nume: 'Cupolă', mod: 'scade', vizibil: true, dale: C, reteta: RETETA });
  const noua = cuParametri(RETETA, { profil: { fel: 'plan', inaltime: 2 }, start: 1, scara: 1 });
  const D = 'd'.repeat(64);
  const g = cuRetetaNoua({ ...f, straturi: [f.straturi[0]!, { ...f.straturi[1]!, necunoscut: 7 }] }, 's2', D, noua);
  assert.deepEqual(g?.straturi[1], { id: 's2', nume: 'Cupolă', mod: 'scade', vizibil: true, dale: D, reteta: noua, necunoscut: 7 });
  assert.equal(cuRetetaNoua(f, 's1', D, noua), null, 'stratul fără rețetă');
  assert.equal(cuRetetaNoua(f, 'sX', D, noua), null, 'stratul lipsă');
  assert.equal(cuRetetaNoua(f, 's2', C, RETETA), null, 'nimic schimbat');
});

function document(reteta: unknown): unknown {
  const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
  return {
    schema: 42, rev: 0,
    piese: [{ id: 'p', operatii: [], radacina: { tip: 'element', id: 'r', matrice: I, forma: { ...RELIEF, straturi: [{ id: 's1', mod: 'aduna', vizibil: true, dale: A, reteta }] } } }],
    foi: [{ id: 'f', stoc: { latime: 100, inaltime: 100, grosime: 18 }, instante: [{ id: 'i', piesa: 'p', x: 0, y: 0, rotire: 0 }] }],
  };
}

test('ușa: o rețetă bună trece (cu câmpurile necunoscute păstrate); cele greșite se refuză, fiecare cu motivul ei', () => {
  const bun = incarca(document({ ...RETETA, extra: 1, limita: 3.5 }));
  if (!bun.ok) assert.fail(bun.motiv);
  const s = bun.doc.piese[0]!.radacina;
  assert.ok(s.tip === 'element' && s.forma.tip === 'relief');
  assert.deepEqual(s.forma.straturi[0]!.reteta, { ...RETETA, extra: 1, limita: 3.5 });
  const varf = RETETA.contururi[0]!.varfuri[0]!;
  const rele: ReadonlyArray<readonly [string, unknown, RegExp]> = [
    ['alt fel de rețetă', { ...RETETA, tip: 'imagine' }, /tip/],
    ['celula 0', { ...RETETA, celula: 0 }, /celula/],
    ['niciun contur', { ...RETETA, contururi: [] }, /cel puțin un contur/],
    ['un contur cu un vârf', { ...RETETA, contururi: [{ varfuri: [varf] }] }, /cel puțin 2 vârfuri/],
    ['un arc cu capetele în același punct', { ...RETETA, contururi: [{ varfuri: [varf, { ...varf }] }] }, /același punct/],
    ['unghiul de 90°', { ...RETETA, profil: { fel: 'unghi', unghi: 90 } }, /unghi/],
    ['raza 0', { ...RETETA, profil: { fel: 'rotunjit', raza: 0, inaltime: 2 } }, /raza/],
    ['scara 0', { ...RETETA, scara: 0 }, /scara/],
    ['startul nefinit', { ...RETETA, start: null }, /start/],
    ['profilul necunoscut', { ...RETETA, profil: { fel: 'val', inaltime: 1 } }, /fel/],
    ['prea multe vârfuri', { ...RETETA, contururi: [{ varfuri: Array.from({ length: 50_001 }, (_, k) => ({ p: { x: k * 0.001, y: (k % 2) * 0.001 }, s: { tip: 'L' } })) }] }, /vârfuri/],
  ];
  for (const [nume, r, motiv] of rele) {
    const x = incarca(document(r));
    assert.ok(!x.ok, `${nume}: trebuia refuzată`);
    assert.match(x.motiv, motiv, nume);
  }
});

test('refacerea: un strat din bază se citește; lipsă și cu rețetă, se reface doar dacă dă harta din document', async () => {
  const { citesteSauReface } = await import('../../src/app/reliefReteta.ts');
  const st = { text: 'h', octeti: {} }, alt = { text: 'alta', octeti: {} };
  const fara = { id: 's2', mod: 'aduna' as const, vizibil: true, dale: C }, cu = { ...fara, reteta: RETETA };
  let refaceri = 0;
  // Refacerea dată primește harta așteptată (cea din document): ca a aplicației, întoarce ce a dat.
  const reface = (amprenta: string) => async (_f: unknown, _r: unknown, asteptata?: string) => { refaceri++; assert.equal(asteptata, C); return { ok: true as const, amprenta, ...alt }; };
  assert.equal(await citesteSauReface(RELIEF, cu, async () => st, reface(C)), st, 'din bază: nu se reface');
  assert.equal(refaceri, 0);
  assert.deepEqual(await citesteSauReface(RELIEF, cu, async () => null, reface(C)), alt, 'lipsă, refăcută cu aceeași hartă');
  assert.equal(await citesteSauReface(RELIEF, cu, async () => null, reface('e'.repeat(64))), null, 'refăcută cu altă hartă: nimic în locul ei');
  assert.equal(await citesteSauReface(RELIEF, fara, async () => null, reface(C)), null, 'fără rețetă: lipsă');
  assert.equal(await citesteSauReface(RELIEF, cu, async () => null, async () => ({ ok: false, motiv: 'x' })), null, 'refacerea refuzată: lipsă');
  assert.equal(refaceri, 2);
});
