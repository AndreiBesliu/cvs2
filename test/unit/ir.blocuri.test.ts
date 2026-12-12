/**
 * Blocul de tăieri în IR (ADR 0324, felia 18.1↑h-11): pentru orice program P, fiecare consumator dă pe P cu tăierile strânse în
 * blocuri exact ce dă pe P. Blocurile le face proba, singură (`cuBlocuri`, din sămânță: rulări de tăieri cu X, Y și Z, tăiate în
 * bucăți de 1–40), nu codul aplicației. Programele: corpusul CAM (`ajutor-corpus-cam.ts`), relieful plăcilor 18 și 19 (finisarea
 * și degroșarea, cu tăierile pe X, Y și Z; desfăcut, fiindcă din felia 18.1↑h-12 relieful scrie singur blocuri) și un program scris
 * aici, cu −0, un bloc de o tăiere și blocuri unul după altul. Pe lângă ele, plăcile 18 și 19 cu blocurile scrise de relief.
 *
 * Consumatorii: desfacerea (aceleași mișcări, la `Object.is`), numărul mișcărilor, postul (pe fiecare contract, și pe scule),
 * ieșirea din foaie, tăișul, simularea (mutările), coliziunea, rezumatul și timpii pe mișcare, animația, traseul pe pânză
 * (șirurile, bugetul, alegerea) și împachetarea spre firul principal (blocul pleacă prin tablourile lui, transferate).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { iesireDinFoaie } from '../../src/cam/iesire.ts';
import { programDinDocument } from '../../src/cam/job.ts';
import { refuzTais } from '../../src/cam/regimFreza.ts';
import { desfa, desfaMiscari, miscariPeRand, numarMiscari } from '../../src/ir/blocuri.ts';
import type { Miscare, Program } from '../../src/ir/ir.ts';
import type { Montaj } from '../../src/ir/montaj.ts';
import { programFoii } from '../../src/jobs/calculCam.ts';
import { despacheteaza, impacheteaza, transferabileProgram } from '../../src/jobs/impachetare.ts';
import { rezumatTraseu, secundePeMiscare, timpProgram } from '../../src/jobs/rezumat.ts';
import { CONTRACTE } from '../../src/post/contracte/index.ts';
import { posteaza, posteazaPeScule } from '../../src/post/post.ts';
import { cronologie } from '../../src/sim/animatie.ts';
import { judecaColiziunea } from '../../src/sim/coliziune.ts';
import { pregatesteProgram } from '../../src/sim/program.ts';
import { elementPeTraseu } from '../../src/app/traseuAlegere.ts';
import { siruriDinProgram, siruriInBuget } from '../../src/app/traseuDesen.ts';
import { CORPUS_CAM } from './ajutor-corpus-cam.ts';
import './limbi.ts';
import { documentPlaca18 } from '../placi/placa-18/genereaza.ts';
import { documentPlaca19 } from '../placi/placa-19/genereaza.ts';

type Caz = { readonly id: string; readonly program: Program; readonly foaie: Montaj['foaie'] };

/** Generator din sămânță (mulberry32): blocurile probei nu țin de nimic din aplicație. */
function aleator(samanta: number): () => number {
  let a = samanta >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const intreaga = (m: Miscare): m is Extract<Miscare, { tip: 'taiere' }> =>
  m.tip === 'taiere' && m.la.X !== undefined && m.la.Y !== undefined && m.la.Z !== undefined && m.la.A === undefined;

/** P cu fiecare rulare de tăieri întregi (X, Y, Z, fără A) strânsă în blocuri de 1–40 tăieri, scrise aici, de probă. */
function cuBlocuri(p: Program, samanta: number): { readonly program: Program; readonly blocuri: number } {
  const r = aleator(samanta), out: Miscare[] = [];
  let blocuri = 0;
  for (let i = 0; i < p.miscari.length;) {
    const m = p.miscari[i]!;
    if (!intreaga(m)) { out.push(m); i++; continue; }
    const n = 1 + Math.floor(r() * 40);
    const bucata: Extract<Miscare, { tip: 'taiere' }>[] = [];
    while (i < p.miscari.length && bucata.length < n) {
      const t = p.miscari[i]!;
      if (!intreaga(t)) break;
      bucata.push(t);
      i++;
    }
    const puncte = new Float64Array(3 * bucata.length), avansuri = new Float64Array(bucata.length);
    for (const [k, t] of bucata.entries()) {
      puncte[3 * k] = t.la.X!;
      puncte[3 * k + 1] = t.la.Y!;
      puncte[3 * k + 2] = t.la.Z!;
      avansuri[k] = t.avans;
    }
    out.push({ tip: 'taieri', puncte, avansuri });
    blocuri++;
  }
  return { program: { ...p, miscari: out }, blocuri };
}

const SCRIS: Program = {
  axe: ['X', 'Y', 'Z'], scula: { numar: 1, nume: 'freza bila 6', diametru: 6, forma: { tip: 'bila' } }, turatie: 18000, zSigur: 5,
  miscari: [
    { tip: 'eticheta', text: 'proba', element: 'e1', operatie: 'p/o' },
    { tip: 'rapida', la: { Z: 5 } }, { tip: 'rapida', la: { X: 10, Y: 10 } },
    { tip: 'taiere', la: { Z: -0 }, avans: 300 },
    { tip: 'taiere', la: { X: 10, Y: 10, Z: -0 }, avans: 1000 },
    { tip: 'taiere', la: { X: 10.0004, Y: 10, Z: -1 }, avans: 300 },
    { tip: 'taiere', la: { X: 20, Y: 10.0006, Z: -1.25 }, avans: 1000 },
    { tip: 'taiere', la: { X: 20, Y: 20, Z: -0.5 }, avans: 1000 },
    { tip: 'taiere', la: { X: 10, Y: 20 }, avans: 1000 },
    { tip: 'taiere', la: { X: 10, Y: 30, Z: -2 }, avans: 1000 },
    { tip: 'rapida', la: { Z: 5 } },
  ],
};

/** După schimbarea sculei, doar tăieri întregi: pe scule, partea a doua e doar din blocuri (și tot un fișier trebuie să fie). */
const SCRIS_SCULE: Program = {
  ...SCRIS,
  miscari: [
    ...SCRIS.miscari,
    { tip: 'schimba-scula', scula: { numar: 2, nume: 'freza plata 3', diametru: 3 }, turatie: 16000 },
    { tip: 'rapida', la: { Z: 5 } }, { tip: 'rapida', la: { X: 30, Y: 30 } },
    { tip: 'taiere', la: { X: 30, Y: 30, Z: -1 }, avans: 300 },
    { tip: 'taiere', la: { X: 40, Y: 30, Z: -1 }, avans: 1000 },
    { tip: 'taiere', la: { X: 40, Y: 40, Z: -1.5 }, avans: 1000 },
    { tip: 'rapida', la: { Z: 5 } },
  ],
};

const programe: Caz[] = [
  { id: 'scris', program: SCRIS, foaie: { latime: 50, inaltime: 50, grosime: 18 } },
  { id: 'scris, a doua sculă', program: SCRIS_SCULE, foaie: { latime: 50, inaltime: 50, grosime: 18 } },
];
for (const c of CORPUS_CAM) {
  const r = programDinDocument(c.doc);
  const f = c.doc.foi[0];
  if (r.ok && f) programe.push({ id: c.id, program: r.program, foaie: { latime: f.stoc.latime, inaltime: f.stoc.inaltime, grosime: f.stoc.grosime } });
}
/** Relieful scrie singur blocuri (felia 18.1↑h-12): perechea lui e programul scris și programul desfăcut. */
const DIN_CAM: { id: string; P: Program; B: Program; foaie: Montaj['foaie'] }[] = [];
for (const [id, d] of [['placa 18', await documentPlaca18()], ['placa 19', await documentPlaca19()]] as const) {
  const r = programFoii(d.doc, undefined, 0, false, d.resurse);
  assert.ok(r.ok, `${id}: ${r.ok ? '' : r.motiv}`);
  const f = d.doc.foi[0]!, foaie = { latime: f.stoc.latime, inaltime: f.stoc.inaltime, grosime: f.stoc.grosime };
  // Blocurile probei se fac din programul desfăcut, ca pe orice alt program.
  programe.push({ id, program: desfa(r.program), foaie });
  DIN_CAM.push({ id: `${id}, blocurile reliefului`, P: desfa(r.program), B: r.program, foaie });
}
const CAZURI = programe.map((c, k) => ({ ...c, ...cuBlocuri(c.program, 1 + k) }));

test('proba are ce proba: blocuri în fiecare program cu tăieri întregi, cu mii pe relief, și mișcările de toate felurile', () => {
  const blocuri = Object.fromEntries(CAZURI.map((c) => [c.id, c.blocuri]));
  assert.ok(CAZURI.length >= 12, String(CAZURI.length));
  assert.ok(blocuri['placa 18']! > 1000 && blocuri['placa 19']! > 1000, JSON.stringify(blocuri));
  assert.equal(blocuri.scris, 2);
  assert.equal(blocuri['scris, a doua sculă'], 3);
  const feluri = new Set(CAZURI.flatMap((c) => c.program.miscari.map((m) => m.tip)));
  for (const f of ['rapida', 'taiere', 'taieri', 'arc', 'eticheta', 'schimba-scula'] as const) assert.ok(feluri.has(f), f);
});

test('desfacerea: aceleași mișcări, în ordine, la Object.is pe fiecare număr (și −0); fără blocuri, chiar programul dat', () => {
  for (const c of CAZURI) {
    const p = programe.find((x) => x.id === c.id)!.program;
    assert.deepStrictEqual(desfa(c.program).miscari, p.miscari, c.id);
    assert.equal(numarMiscari(c.program.miscari), p.miscari.length, c.id);
    assert.equal(desfa(p), p, `${c.id}: fără blocuri, același obiect`);
    assert.equal(desfaMiscari(p.miscari), p.miscari);
  }
  assert.throws(() => desfa({ ...SCRIS, miscari: [{ tip: 'taieri', puncte: new Float64Array(4), avansuri: new Float64Array(1) }] }), /stricat/);
});

/** Fiecare caz: P (fără blocuri) și B (cu blocurile probei). */
test('parcurgerea fără desfacere (18.1↑h-13a): aceleași mișcări, copiate pe loc; tăierile unui bloc, în același obiect refolosit', () => {
  for (const c of [...CAZURI.map((x) => ({ id: x.id, B: x.program })), ...DIN_CAM]) {
    const vazute: Miscare[] = [], obiecte = new Set<Miscare>();
    let k = 0;
    const desfacut = desfa(c.B).miscari;
    for (const m of miscariPeRand(c.B.miscari)) {
      // Copia pe loc: obiectul refolosit se rescrie la pasul următor.
      vazute.push(m.tip === 'taiere' ? { tip: 'taiere', la: { ...m.la }, avans: m.avans } : m);
      const orig = desfacut[k++]!;
      if (m.tip !== 'taiere') assert.equal(m, orig, `${c.id}: o mișcare obișnuită e chiar ea`);
      obiecte.add(m);
    }
    assert.deepStrictEqual(vazute, desfacut, c.id);
    // Tăierile din blocuri nu fac câte un obiect: obiectele văzute sunt cele din listă, plus cel refolosit.
    const inLista = new Set<Miscare>(c.B.miscari.filter((m) => m.tip !== 'taieri'));
    const straine = [...obiecte].filter((m) => !inLista.has(m));
    assert.ok(straine.length <= 1, `${c.id}: ${straine.length} obiecte făcute de parcurgere`);
  }
  const stricat = { ...SCRIS, miscari: [{ tip: 'taieri' as const, puncte: new Float64Array(4), avansuri: new Float64Array(1) }] };
  assert.throws(() => { for (const m of miscariPeRand(stricat.miscari)) void m; }, /stricat/);
});

const perechi = (): { id: string; P: Program; B: Program; foaie: Montaj['foaie'] }[] => [
  ...CAZURI.map((c) => ({ id: c.id, P: programe.find((x) => x.id === c.id)!.program, B: c.program, foaie: c.foaie })),
  ...DIN_CAM,
];

test('postul: pe fiecare contract, același rezultat (textul, liniile, liniile mișcărilor, secțiunile); pe scule, aceleași fișiere', () => {
  for (const { id, P, B, foaie } of perechi()) {
    for (const [nume, contract] of Object.entries(CONTRACTE)) {
      const montaj: Montaj = { foaie, origine: 'stanga-jos', z0: 'sus' };
      for (const optiuni of [{ asteptareAx: 2 }, { asteptareAx: 2, strategieScula: 'bariera-sender' as const }]) {
        assert.deepStrictEqual(posteaza(B, montaj, contract, optiuni), posteaza(P, montaj, contract, optiuni), `${id} ${nume}`);
      }
      const peScule = posteazaPeScule(P, montaj, contract, { asteptareAx: 2 });
      assert.deepStrictEqual(posteazaPeScule(B, montaj, contract, { asteptareAx: 2 }), peScule, `${id} ${nume} pe scule`);
      if (id === 'scris, a doua sculă' && peScule.ok) assert.equal(peScule.fisiere.length, 2, `${nume}: partea a doua e un fișier`);
    }
  }
});

test('lucrarea: ieșirea din foaie (cu amprenta ei) și tăișul, aceleași', () => {
  for (const { id, P, B, foaie } of perechi()) {
    assert.deepStrictEqual(iesireDinFoaie(B, foaie), iesireDinFoaie(P, foaie), id);
    assert.deepStrictEqual(iesireDinFoaie(B, { latime: 20, inaltime: 20 }), iesireDinFoaie(P, { latime: 20, inaltime: 20 }), `${id}, foaia mică`);
    const freze = new Map([1, 2, 3, 4].map((n) => [n, { numar: n, nume: `T${n}`, tais: 1.5 }]));
    assert.deepStrictEqual(refuzTais(B, freze), refuzTais(P, freze), id);
  }
});

test('simularea: aceleași mutări (bit cu bit), același refuz; coliziunea, aceleași atingeri', () => {
  for (const { id, P, B, foaie } of perechi()) {
    assert.deepStrictEqual(pregatesteProgram(B, 0), pregatesteProgram(P, 0), id);
    if (P.miscari.length > 40_000) continue;
    const freze = new Map([1, 2, 3, 4].map((n) => [n, { tais: 4, lungime: 12 }]));
    const masina = { mandrina: { fel: 'cilindru' as const, diametru: 32, inaltime: 20 }, motor: 80, marja: 1 };
    const cerere = { foaie: { latime: foaie.latime, inaltime: foaie.inaltime }, freze, masina };
    assert.deepStrictEqual(judecaColiziunea({ ...cerere, program: B }), judecaColiziunea({ ...cerere, program: P }), id);
  }
});

test('timpii: rezumatul, timpul și secundele pe mișcare, aceleași; animația, aceeași cronologie', () => {
  const setari = '$110=3000\n$111=3000\n$112=800\n$120=200\n$121=200\n$122=100';
  for (const { id, P, B, foaie } of perechi()) {
    assert.deepStrictEqual(rezumatTraseu(B, foaie, setari), rezumatTraseu(P, foaie, setari), id);
    // Timpul poartă programul primit (animația pornește din cip): blocurile rămân în el; restul, același.
    const fara = (r: ReturnType<typeof timpProgram>): unknown => (r.ok && r.traseu ? { ...r, traseu: { ...r.traseu, program: null } } : r);
    const rB = timpProgram(B, foaie, undefined);
    assert.deepStrictEqual(fara(rB), fara(timpProgram(P, foaie, undefined)), id);
    if (rB.ok) assert.equal(rB.traseu?.program, B, id);
    const tB = secundePeMiscare(B, foaie, setari), tP = secundePeMiscare(P, foaie, setari);
    assert.deepStrictEqual(tB, tP, id);
    if (tP) assert.deepStrictEqual(cronologie(B, tP), cronologie(P, tP), id);
  }
});

test('traseul pe pânză: aceleași șiruri (și în buget), același element sub cursor', () => {
  for (const { id, P, B } of perechi()) {
    for (const tol of [0.001, 0.05, 1]) assert.deepStrictEqual(siruriDinProgram(B.miscari, tol), siruriDinProgram(P.miscari, tol), `${id} ${tol}`);
    assert.deepStrictEqual(siruriInBuget(B.miscari, 0.01, 500), siruriInBuget(P.miscari, 0.01, 500), id);
    const tinte = desfaMiscari(P.miscari).flatMap((m) => (m.tip === 'taiere' && m.la.X !== undefined && m.la.Y !== undefined ? [[m.la.X, m.la.Y] as const] : []));
    for (let k = 0; k < tinte.length; k += Math.max(1, Math.floor(tinte.length / 25))) {
      const [x, y] = tinte[k]!;
      assert.equal(elementPeTraseu(B.miscari, x + 0.3, y, 0.5), elementPeTraseu(P.miscari, x + 0.3, y, 0.5), `${id} (${x}, ${y})`);
    }
  }
});

test('împachetarea: despachetat, același program desfăcut; blocul pleacă prin tablourile lui (transferate, nu recodate)', () => {
  for (const { id, P, B } of perechi()) {
    const ib = impacheteaza(B);
    assert.deepStrictEqual(desfa(despacheteaza(ib)).miscari, P.miscari, id);
    const bufere = new Set(transferabileProgram(ib));
    for (const m of B.miscari) {
      if (m.tip !== 'taieri') continue;
      assert.ok(bufere.has(m.puncte.buffer as ArrayBuffer) && bufere.has(m.avansuri.buffer as ArrayBuffer), `${id}: tablourile blocului se transferă`);
    }
    // Despachetat, blocul rămâne bloc (nu se desface pe drum spre firul principal).
    assert.equal(despacheteaza(ib).miscari.filter((m) => m.tip === 'taieri').length, B.miscari.filter((m) => m.tip === 'taieri').length, id);
  }
});

test('granița workerului: clona cu transferul (blocuri care își împart un tablou) dă același program desfăcut; tablourile pleacă', () => {
  // Un bloc nou, pe o copie: transferul golește tablourile. Două blocuri pe același tablou (vederi), ca să se transfere o dată.
  const P = programe.find((c) => c.id === 'placa 19')!.program;
  const B = cuBlocuri(P, 99).program;
  const comun = new Float64Array(8), stanga = { tip: 'taieri' as const, puncte: comun.subarray(0, 3), avansuri: comun.subarray(6, 7) };
  comun.set([1, 2, -0.5, 4, 5, -0.25, 800, 900]);
  const dreapta = { tip: 'taieri' as const, puncte: comun.subarray(3, 6), avansuri: comun.subarray(7, 8) };
  const cuComun: Program = { ...B, miscari: [...B.miscari, stanga, dreapta] };
  const asteptat = desfa(cuComun).miscari;
  const ib = impacheteaza(cuComun), transfer = transferabileProgram(ib);
  assert.equal(new Set(transfer).size, transfer.length, 'fiecare tablou o dată');
  const clona = structuredClone(ib, { transfer });
  assert.deepStrictEqual(desfa(despacheteaza(clona)).miscari, asteptat);
  assert.equal(comun.buffer.byteLength, 0, 'tabloul comun a plecat (transferat)');
});
