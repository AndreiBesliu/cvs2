/**
 * Bara traseului (ADR 0183 §1, §3, felia 10.5↑b), pe hârtie: clicul pe traseu alege elementul mișcării de tăiere de lângă el
 * (liniile și arcele, nu deplasările rapide); la clic, un contur de lângă punct câștigă, apoi traseul, apoi forma în care cade
 * punctul; „Unește cu freza lui” pune operațiile piesei imediat după celelalte cu aceeași freză, doar în clasa lor, prin
 * ranguri (ordinea de mână, ADR 0133), iar programul taie în ordinea nouă.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { programDinDocument } from '../../src/cam/job.ts';
import type { Document } from '../../src/model/document.ts';
import { istoricNou } from '../../src/model/jurnal.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { unesteCuFreza } from '../../src/model/unireFreza.ts';
import { elementPeTraseu, instantaElementului } from '../../src/app/traseuAlegere.ts';
import type { Miscare } from '../../src/ir/ir.ts';
import * as modulAlegere from '../../src/ui/actiuniAlegere.ts';
import { alegereLaCerere, type ContextDocument } from '../../src/ui/actiuniDocument.ts';
import { cuOperatie, docDin, ID } from './ajutor-document.ts';

const T1 = { numar: 1, nume: 'freza plata', diametru: 6 };
const T2 = { numar: 2, nume: 'freza plata', diametru: 3 };
const STOC = { latime: 400, inaltime: 300, grosime: 18 };
const dr = (id: string, x: number, y: number) => ({ id, forma: { tip: 'dreptunghi' as const, latime: 60, inaltime: 40, razaColt: 0 }, matrice: { ...ID, e: x, f: y } });
const cerc = (id: string, x: number, y: number, raza = 8) => ({ id, forma: { tip: 'cerc' as const, raza }, matrice: { ...ID, e: x, f: y } });

/** A (exterior, T1) cu gaura a (interior, T1), B (exterior, T1), c gravat pe linie cu T2. Automat: a, c, A, B. */
function baza(): Document {
  let d = docDin(STOC, dr('A', 20, 20), cerc('a', 50, 40), dr('B', 120, 20), cerc('c', 250, 200, 10));
  d = cuOperatie(d, 'A', { latura: 'exterior', scula: T1 });
  d = cuOperatie(d, 'a', { latura: 'interior', scula: T1 });
  d = cuOperatie(d, 'B', { latura: 'exterior', scula: T1 });
  d = cuOperatie(d, 'c', { latura: 'pe-linie', scula: T2, adancime: 1, pas: 1 });
  return d;
}
const cuRang = (d: Document, ranguri: Readonly<Record<string, number>>): Document => ({
  ...d, piese: d.piese.map((p) => (p.id in ranguri ? { ...p, operatii: p.operatii.map((o) => ({ ...o, rang: ranguri[p.id] as number })) } : p)),
});
function miscari(d: Document): readonly Miscare[] {
  const j = programDinDocument(d);
  assert.ok(j.ok, j.ok ? '' : j.motiv);
  return j.ok ? j.program.miscari : [];
}
/** Ordinea programului: eticheta fiecărei tăieturi și schimbările de freză. */
function ordine(d: Document): string[] {
  return miscari(d).flatMap((m) => (m.tip === 'eticheta' ? [m.text.split(':')[0] as string] : m.tip === 'schimba-scula' ? [`T${m.scula.numar}`] : []));
}
/** Documentul cu operațiile unite scrise (ca `document.aplica-operatii`). */
function aplica(d: Document, instanta: string): Document {
  const r = unesteCuFreza(d, 0, instanta);
  assert.ok(r.ok, r.ok ? '' : r.motiv);
  return r.ok ? { ...d, piese: d.piese.map((p) => ({ ...p, operatii: [...(r.operatii.get(p.id) ?? p.operatii)] })) } : d;
}

/** Un punct pe fiecare mișcare de tăiere cu element: mijlocul liniei, ori punctul de la jumătatea arcului. */
function puncteDeTaiere(ms: readonly Miscare[]): { readonly element: string; readonly x: number; readonly y: number; readonly arc: boolean }[] {
  const rez: { element: string; x: number; y: number; arc: boolean }[] = [];
  let x = Number.NaN, y = Number.NaN;
  let el: string | null = null;
  for (const m of ms) {
    if (m.tip === 'eticheta') { if (m.element !== undefined) el = m.element; continue; }
    if (m.tip !== 'rapida' && m.tip !== 'taiere' && m.tip !== 'arc') continue;
    const nx = m.la.X ?? x, ny = m.la.Y ?? y;
    if (el !== null && m.tip === 'taiere' && Math.hypot(nx - x, ny - y) > 1) rez.push({ element: el, x: (x + nx) / 2, y: (y + ny) / 2, arc: false });
    if (el !== null && m.tip === 'arc') {
      const r = Math.hypot(x - m.centru.x, y - m.centru.y);
      // Jumătatea arcului: cu sensul lui, pornind din punctul de început.
      let a0 = Math.atan2(y - m.centru.y, x - m.centru.x), a1 = Math.atan2(ny - m.centru.y, nx - m.centru.x);
      if (m.sens === 'trigonometric') { while (a1 <= a0) a1 += 2 * Math.PI; } else { while (a1 >= a0) a1 -= 2 * Math.PI; }
      const a = (a0 + a1) / 2;
      rez.push({ element: el, x: m.centru.x + r * Math.cos(a), y: m.centru.y + r * Math.sin(a), arc: true });
    }
    x = nx;
    y = ny;
  }
  return rez;
}

test('clicul pe traseu: fiecare linie și fiecare arc de tăiere își dă elementul, iar un punct departe de traseu, nimic', () => {
  const ms = miscari(baza());
  const pt = puncteDeTaiere(ms);
  assert.ok(pt.some((p) => p.arc) && pt.some((p) => !p.arc), 'are și linii, și arce');
  for (const p of pt) assert.equal(elementPeTraseu(ms, p.x, p.y, 0.05), p.element, `${p.element} la (${p.x}, ${p.y})`);
  // Pe hârtie: latura stângă a lui B e la x = 120, freza Ø6 o ocolește pe dinafară, deci traseul e la x = 117.
  assert.equal(elementPeTraseu(ms, 117, 40, 0.5), 'B/B');
  assert.equal(elementPeTraseu(ms, 116, 40, 0.5), null);
  // Gaura a: cercul de rază 8, tăiat pe dinăuntru cu Ø6, are traseul pe raza 5.
  assert.equal(elementPeTraseu(ms, 55, 40, 0.1), 'a/a');
  assert.equal(elementPeTraseu(ms, 50, 40, 0.1), null);
  assert.equal(elementPeTraseu(ms, 390, 290, 2), null);
});

test('clicul pe traseu: deplasările rapide nu aleg nimic; o schimbare de sculă rupe drumul', () => {
  // Pe hârtie: pătratul lui p/1 (0…10), rapid până la (100, 0), linia lui q/1 până la (110, 0).
  const ms: Miscare[] = [
    { tip: 'eticheta', text: 'p', element: 'p/1' },
    { tip: 'rapida', la: { X: 0, Y: 0 } },
    { tip: 'taiere', la: { X: 10, Y: 0 }, avans: 1000 },
    { tip: 'taiere', la: { X: 10, Y: 10 }, avans: 1000 },
    { tip: 'rapida', la: { Z: 5 } },
    { tip: 'eticheta', text: 'q', element: 'q/1' },
    { tip: 'rapida', la: { X: 100, Y: 0 } },
    { tip: 'taiere', la: { X: 110, Y: 0 }, avans: 1000 },
    { tip: 'schimba-scula', scula: { numar: 2, nume: 'x', diametru: 3 }, turatie: 18000 },
    { tip: 'taiere', la: { X: 300, Y: 0 }, avans: 1000 },
  ];
  assert.equal(elementPeTraseu(ms, 5, 0, 0.1), 'p/1');
  assert.equal(elementPeTraseu(ms, 10, 5, 0.1), 'p/1');
  assert.equal(elementPeTraseu(ms, 50, 0, 0.1), null);
  assert.equal(elementPeTraseu(ms, 105, 0, 0.1), 'q/1');
  // După schimbarea sculei poziția nu se mai știe: nicio linie de la (110, 0) la (300, 0).
  assert.equal(elementPeTraseu(ms, 200, 0, 0.1), null);
});

test('instanța unui element: cel mai lung prefix dintre instanțele foii; un element străin nu are instanță', () => {
  assert.equal(instantaElementului('B/B', ['A', 'B']), 'B');
  assert.equal(instantaElementului('i1/n/2', ['i1', 'i1/n']), 'i1/n');
  assert.equal(instantaElementului('i10/n', ['i1']), null);
  assert.equal(instantaElementului('X/n', ['A', 'B']), null);
});

test('la clic: un contur de lângă punct câștigă, apoi traseul, apoi forma în care cade punctul', async () => {
  let h = istoricNou(baza());
  let s: readonly string[] = [];
  const alegere = alegereLaCerere(() => Promise.resolve(modulAlegere));
  await alegere.incarca();
  const clic = (x: number, y: number, traseu: string | null | undefined): readonly string[] => {
    const ctx: ContextDocument = {
      istoric: () => h, scrie: (n) => { h = n; }, selectie: () => s, selecteaza: (ids) => { s = ids; },
      punct: () => ({ x, y, toleranta: 0.5 }), ...(traseu !== undefined ? { traseuLa: () => traseu } : {}),
    };
    s = [];
    alegere.ruleaza(ctx);
    return s;
  };
  // Pe latura de jos a lui A: conturul, oricare ar fi traseul.
  assert.deepEqual(clic(40, 20, 'B'), ['A']);
  // În A, departe de contur: traseul dat câștigă interiorul; fără traseu, A.
  assert.deepEqual(clic(70, 40, 'B'), ['B']);
  assert.deepEqual(clic(70, 40, null), ['A']);
  assert.deepEqual(clic(70, 40, undefined), ['A']);
  // În afara oricărei forme, doar traseul.
  assert.deepEqual(clic(200, 150, 'c'), ['c']);
  assert.deepEqual(clic(200, 150, null), []);
});

test('„Unește cu freza lui”: B trece după A (aceeași freză, aceeași clasă), iar programul taie în ordinea nouă', () => {
  // Ordinea de mână: a, A, c, B (o schimbare de freză în plus: T1, T2, T1).
  const d = cuRang(baza(), { a: 0, A: 1, c: 2, B: 3 });
  assert.deepEqual(ordine(d), ['a/a', 'A/A', 'T2', 'c/c', 'T1', 'B/B']);
  const u = aplica(d, 'B');
  assert.deepEqual(ordine(u), ['a/a', 'A/A', 'B/B', 'T2', 'c/c']);
  assert.deepEqual(Object.fromEntries(u.piese.map((p) => [p.id, p.operatii.map((o) => o.rang)])), { A: [1], a: [0], B: [2], c: [3] });
  // A stă deja lângă gaura a, cu T1: mutat după B, ordinea ar avea tot două schimbări de sculă, deci e deja unită.
  assert.deepEqual(unesteCuFreza(d, 0, 'A'), { ok: false, motiv: 'unire-deja' });
});

test('„Unește cu freza lui”: deja unită când nu câștigă nicio schimbare de sculă, chiar dacă ordinea s-ar schimba', () => {
  // Ordinea de mână: c, a, A, B (T2, apoi T1 pe toate): B și A stau împreună, cu T1. Unirea lui A l-ar pune după B, fără folos.
  const d = cuRang(baza(), { c: 0, a: 1, A: 2, B: 3 });
  assert.deepEqual(ordine(d), ['c/c', 'T1', 'a/a', 'A/A', 'B/B']);
  assert.deepEqual(unesteCuFreza(d, 0, 'A'), { ok: false, motiv: 'unire-deja' });
});

test('„Unește cu freza lui” refuză cu motiv: nicio altă tăietură cu freza ei, deja unită, nicio tăietură, altă clasă', () => {
  const d = cuRang(baza(), { a: 0, A: 1, c: 2, B: 3 });
  assert.deepEqual(unesteCuFreza(d, 0, 'c'), { ok: false, motiv: 'unire-singura' });
  assert.deepEqual(unesteCuFreza(baza(), 0, 'B'), { ok: false, motiv: 'unire-deja' });
  assert.deepEqual(unesteCuFreza(d, 0, 'nimeni'), { ok: false, motiv: 'unire-fara-taieturi' });
  // Gaura a (interior, T1) nu se unește cu exterioarele cu T1: o tăietură nu trece în altă clasă.
  const e = cuRang(baza(), { A: 0, B: 1, c: 2, a: 3 });
  assert.deepEqual(unesteCuFreza(e, 0, 'a'), { ok: false, motiv: 'unire-singura' });
});

test('clicul pe traseu, pe hârtie: cea mai apropiată mișcare câștigă, rapidele nu aleg, arcul doar pe porțiunea lui', () => {
  const ms: Miscare[] = [
    // p/1: linia de la (0, 0) la (10, 0); q/1: linia de la (0, 0,3) la (10, 0,3), mai aproape de (5, 0,25).
    { tip: 'eticheta', text: 'p', element: 'p/1' },
    { tip: 'rapida', la: { X: 0, Y: 0 } },
    { tip: 'taiere', la: { X: 10, Y: 0 }, avans: 1000 },
    { tip: 'eticheta', text: 'q', element: 'q/1' },
    { tip: 'rapida', la: { X: 0, Y: 0.3 } },
    { tip: 'taiere', la: { X: 10, Y: 0.3 }, avans: 1000 },
    // r/1: o deplasare rapidă de-a lungul lui y = 50, de la (20, 50) la (80, 50), apoi sfertul de cerc trigonometric de
    // rază 10 în jurul lui (0, 100), din (10, 100) în (0, 110), și sfertul orar din (0, 120) în (10, 110), în jurul lui (0, 110).
    { tip: 'eticheta', text: 'r', element: 'r/1' },
    { tip: 'rapida', la: { X: 20, Y: 50 } },
    { tip: 'rapida', la: { X: 80, Y: 50 } },
    { tip: 'rapida', la: { X: 10, Y: 100 } },
    { tip: 'arc', la: { X: 0, Y: 110 }, centru: { x: 0, y: 100 }, sens: 'trigonometric', avans: 1000 },
    { tip: 'eticheta', text: 's', element: 's/1' },
    { tip: 'rapida', la: { X: 0, Y: 120 } },
    { tip: 'arc', la: { X: 10, Y: 110 }, centru: { x: 0, y: 110 }, sens: 'orar', avans: 1000 },
  ];
  assert.equal(elementPeTraseu(ms, 5, 0.25, 0.5), 'q/1');
  assert.equal(elementPeTraseu(ms, 5, 0.05, 0.5), 'p/1');
  assert.equal(elementPeTraseu(ms, 50, 50, 0.5), null);
  const d = 10 / Math.SQRT2;
  assert.equal(elementPeTraseu(ms, d, 100 + d, 0.1), 'r/1');
  // Pe cercul arcului r, dar în afara sfertului lui: nimic.
  assert.equal(elementPeTraseu(ms, -10, 100, 0.1), null);
  assert.equal(elementPeTraseu(ms, 0, 90, 0.1), null);
  // Sfertul orar s: din (0, 120) spre (10, 110), deci prin (d, 110 + d); nu prin (−d, 110 + d).
  assert.equal(elementPeTraseu(ms, d, 110 + d, 0.1), 's/1');
  assert.equal(elementPeTraseu(ms, -d, 110 + d, 0.1), null);
});

test('„Unește cu freza lui”: după ultima tăietură cu aceeași freză din clasă, nu după una cu altă freză', () => {
  // În plus: D (exterior, T2) și E (exterior, T1). Ordinea de mână: a, A, c, E, D, B.
  let d = docDin(STOC, dr('A', 20, 20), cerc('a', 50, 40), dr('B', 120, 20), cerc('c', 250, 200, 10), dr('D', 20, 150), dr('E', 120, 150));
  d = cuOperatie(d, 'A', { latura: 'exterior', scula: T1 });
  d = cuOperatie(d, 'a', { latura: 'interior', scula: T1 });
  d = cuOperatie(d, 'B', { latura: 'exterior', scula: T1 });
  d = cuOperatie(d, 'c', { latura: 'pe-linie', scula: T2, adancime: 1, pas: 1 });
  d = cuOperatie(d, 'D', { latura: 'exterior', scula: T2 });
  d = cuOperatie(d, 'E', { latura: 'exterior', scula: T1 });
  d = cuRang(d, { a: 0, A: 1, c: 2, E: 3, D: 4, B: 5 });
  assert.deepEqual(ordine(d), ['a/a', 'A/A', 'T2', 'c/c', 'T1', 'E/E', 'T2', 'D/D', 'T1', 'B/B']);
  // B (T1) trece după E, ultima cu T1 din clasa exterioarelor, nu după A și nu după D (T2).
  assert.deepEqual(ordine(aplica(d, 'B')), ['a/a', 'A/A', 'T2', 'c/c', 'T1', 'E/E', 'B/B', 'T2', 'D/D']);
});

test('„Unește cu freza lui”: o operație fără pereche nu trece înaintea operațiilor deja puse ale piesei ei (exteriorul după gaură)', () => {
  // Recenzia 47672564311: B (grup) are o gaură (interior, T1 Ø3) și conturul (exterior, T3 Ø6); C are doar o gaură, cu T1, iar
  // D o gaură cu T2 Ø4. Ordinea de mână: B-int, D-int, C-int, B-ext (trei schimbări). Unind B: B-int trece după C-int (două
  // schimbări), iar B-ext (fără pereche, cu vecina de dinainte C-int) nu poate sta înaintea lui B-int.
  const I0 = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
  const T1Ø3 = { numar: 1, nume: 'freza 3', diametru: 3 }, T2Ø4 = { numar: 2, nume: 'freza 4', diametru: 4 }, T3Ø6 = { numar: 3, nume: 'freza 6', diametru: 6 };
  const op = (id: string, nod: string, latura: string, scula: object, rang: number): Record<string, unknown> => ({
    id, tip: 'profil', noduri: [nod], scula, latura, sens: 'urcare', adancime: 3, pas: 3, urechi: null, rampa: null, intrari: null, colturi: null, rang,
  });
  const el = (id: string, forma: object, x: number, y: number): Record<string, unknown> => ({ tip: 'element', id, matrice: { ...I0, e: x, f: y }, forma });
  const gaura = (p: string, x: number, scula: object, rang: number) => ({
    id: p, radacina: { tip: 'grup', id: `${p}-r`, matrice: { ...I0 }, copii: [el(p.toLowerCase(), { tip: 'cerc', raza: 8 }, x, 50)] },
    operatii: [op(`${p.toLowerCase()}i`, p.toLowerCase(), 'interior', scula, rang)],
  });
  const r = incarca({
    schema: 19, rev: 1,
    piese: [
      { id: 'B', radacina: { tip: 'grup', id: 'B-r', matrice: { ...I0 }, copii: [el('ext', { tip: 'dreptunghi', latime: 80, inaltime: 60, razaColt: 0 }, 20, 20), el('int', { tip: 'cerc', raza: 8 }, 60, 50)] },
        operatii: [op('bi', 'int', 'interior', T1Ø3, 0), op('be', 'ext', 'exterior', T3Ø6, 3)] },
      gaura('D', 160, T2Ø4, 1),
      gaura('C', 220, T1Ø3, 2),
    ],
    foi: [{ id: 'f1', stoc: { latime: 300, inaltime: 200, grosime: 18 }, instante: [
      { id: 'iB', piesa: 'B', x: 0, y: 0, rotire: 0 }, { id: 'iD', piesa: 'D', x: 0, y: 0, rotire: 0 }, { id: 'iC', piesa: 'C', x: 0, y: 0, rotire: 0 },
    ] }],
  });
  assert.ok(r.ok, r.ok ? '' : r.motiv);
  if (!r.ok) return;
  const d = r.doc;
  assert.deepEqual(ordine(d), ['iB/int', 'T2', 'iD/d', 'T1', 'iC/c', 'T3', 'iB/ext']);
  const u = unesteCuFreza(d, 0, 'iB');
  assert.ok(u.ok, u.ok ? '' : u.motiv);
  if (!u.ok) return;
  const dupa: Document = { ...d, piese: d.piese.map((p) => ({ ...p, operatii: [...(u.operatii.get(p.id) ?? p.operatii)] })) };
  // Gaura lui B (T1) trece după gaura lui C (o schimbare de sculă mai puțin), iar conturul lui B rămâne după gaura lui.
  assert.deepEqual(ordine(dupa), ['iD/d', 'T1', 'iC/c', 'iB/int', 'T3', 'iB/ext']);
});
