/**
 * Rolul „textură” (ADR 0307, felia 17.A↑c): oferit ca teșirea și perna (doar contururi închise), imediat după pernă; o singură
 * operație `textura` pe toate contururile, cu valorile implicite (rândurile la 0°, scobiturile în arc, între 2·D și 4·D, cu
 * suprapunerea D / 2, adâncimea cel mult 1 mm și cel mult pasul, adâncimea minimă jumătate din ea, „Înăuntru”, distanța dintre
 * rânduri 2·D / 3, sămânța din id-ul piesei); freza rămâne, afară de profilul desenat (o bilă de același diametru); textura
 * refăcută își păstrează valorile, iar alt rol o scoate. „Altă variantă” pune o sămânță nouă, aceeași de fiecare dată din aceeași.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { programDinDocument } from '../../src/cam/job.ts';
import { incarca } from '../../src/model/incarcare.ts';
import type { Document, Operatie, Piesa } from '../../src/model/document.ts';
import { frezaPentruRol, grupeRol, operatiiPentruRol, ROLURI, roluriOferite, rolPiesei } from '../../src/model/rol.ts';
import { operatiiPentruRolPersonal, rolPersonalBun, sablonDinPiese } from '../../src/model/rolPersonal.ts';
import { operatieInMargini } from '../../src/model/schemaDocument.ts';
import { cuTextura, pasLateralTextura, samantaDin, samantaUrmatoare, texturaImplicita } from '../../src/model/texturaDoc.ts';

const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const dreptunghi = (id: string, e = 10, f = 10): unknown => ({ tip: 'element', id, forma: { tip: 'dreptunghi', latime: 40, inaltime: 30, razaColt: 0 }, matrice: { ...I, e, f } });
const linie = (id: string): unknown => ({
  tip: 'element', id, forma: { tip: 'cale', inchis: false, varfuri: [{ p: { x: 0, y: 0 }, s: { tip: 'L' } }, { p: { x: 20, y: 0 }, s: { tip: 'L' } }] }, matrice: { ...I },
});
const BILA = { numar: 3, nume: 'bila 6', diametru: 6, forma: { tip: 'bila' } };
const BILA_MICA = { numar: 5, nume: 'bila 3,175', diametru: 3.175, forma: { tip: 'bila' } };
const V60 = { numar: 4, nume: 'V60', diametru: 6, forma: { tip: 'v', unghi: 60 } };
const PLATA = { numar: 1, nume: 'freza plata', diametru: 6 };
const TOR = { numar: 6, nume: 'toroidala', diametru: 6, forma: { tip: 'toroidala', raza: 1 } };
const PROFIL = { numar: 7, nume: 'rotunjire', diametru: 6, forma: { tip: 'profil', puncte: [[0, 0], [3, 3]] } };

function doc(copii: readonly unknown[], operatii: readonly unknown[] = [], idPiesa = 'p'): Document {
  const r = incarca({
    schema: 43, rev: 0,
    piese: [{ id: idPiesa, radacina: { tip: 'grup', id: 'g', matrice: { ...I }, copii: [...copii] }, operatii: [...operatii] }],
    foi: [{ id: 'f1', stoc: { latime: 200, inaltime: 150, grosime: 18 }, instante: [{ id: 'i', piesa: idPiesa, x: 20, y: 20, rotire: 0 }] }],
  });
  if (!r.ok) assert.fail(r.motiv);
  return r.doc;
}
const piesa = (d: Document): Piesa => d.piese[0]!;
const cuOperatii = (d: Document, ops: readonly Operatie[]): Document => ({ ...d, piese: [{ ...piesa(d), operatii: [...ops] }] });
const profil = (scula: unknown, extra: Record<string, unknown> = {}): unknown => ({
  id: 'o', tip: 'profil', noduri: ['a'], scula, latura: 'exterior', sens: 'urcare', adancime: 3, pas: 1.5, urechi: null, rampa: null, intrari: null, colturi: null, ...extra,
});
const TX = { unghi: 30, lungimeMin: 5, lungimeMax: 9, suprapunere: 1, adancimeMin: 0.3, samanta: 77, forma: 'v', margine: 'centru', viitor: 1 };
const textura = (scula: unknown, extra: Record<string, unknown> = {}): unknown => ({
  ...(profil(scula) as object), tip: 'textura', latura: 'interior', adancime: 0.8, pas: 1, pasLateral: 3.5, textura: TX, ...extra,
});

test('rolurile oferite: textura imediat după pernă, pe aceleași forme (doar contururi închise)', () => {
  assert.equal(ROLURI.indexOf('textura'), ROLURI.indexOf('perna') + 1);
  const r = roluriOferite(piesa(doc([dreptunghi('a'), dreptunghi('b', 70, 10)])));
  assert.ok(r.includes('textura'));
  assert.equal(r.indexOf('textura'), r.indexOf('perna') + 1);
  assert.ok(!roluriOferite(piesa(doc([linie('l')]))).includes('textura'));
  assert.ok(!roluriOferite(piesa(doc([dreptunghi('a'), linie('l')]))).includes('textura'));
  const g = grupeRol(piesa(doc([dreptunghi('a'), dreptunghi('b', 70, 10)])), 'textura');
  assert.ok(g && g.length === 1);
  assert.equal(g[0]!.tip, 'textura');
  assert.equal(g[0]!.latura, 'interior');
  assert.deepEqual([...g[0]!.noduri].sort(), ['a', 'b']);
});

test('valorile implicite pe hârtie: Ø6 la 1 mm → scobiturile 12…24, suprapunerea 3, adâncimea minimă 0,5, rândurile la 4', () => {
  assert.deepEqual(texturaImplicita(6, 1, 9), { unghi: 0, lungimeMin: 12, lungimeMax: 24, suprapunere: 3, adancimeMin: 0.5, samanta: 9, forma: 'arc', margine: 'inauntru' });
  assert.equal(pasLateralTextura(6), 4);
  // Ø3,175: 6,35 … 12,7, suprapunerea 1,587 (în jos la 0,001), rândurile la 2,116.
  assert.deepEqual(texturaImplicita(3.175, 0.6, 1), { unghi: 0, lungimeMin: 6.35, lungimeMax: 12.7, suprapunere: 1.587, adancimeMin: 0.3, samanta: 1, forma: 'arc', margine: 'inauntru' });
  assert.equal(pasLateralTextura(3.175), 2.116);
});

test('operațiile rolului: o textură cu valorile implicite, adâncimea cel mult 1 și cel mult pasul; trec de ușă și de lucrare', () => {
  const d = doc([dreptunghi('a'), dreptunghi('b', 70, 10)], [profil(BILA)]);
  const ops = operatiiPentruRol(d, piesa(d), 'textura');
  assert.ok(ops && ops.length === 1);
  const o = ops[0]!;
  assert.equal(o.tip, 'textura');
  assert.equal(o.latura, 'interior');
  assert.deepEqual([...o.noduri].sort(), ['a', 'b']);
  assert.deepEqual(o.scula, BILA, 'freza rămâne');
  assert.equal(o.adancime, 1, 'cel mult 1 mm');
  assert.equal(o.pas, 1.5);
  assert.equal(o.pasLateral, 4);
  assert.deepEqual(o.textura, texturaImplicita(6, 1, samantaDin('p')));
  for (const k of ['urechi', 'rampa', 'intrari', 'colturi'] as const) assert.equal(o[k], null, k);
  assert.equal(o.id, 'o', 'singura operație își păstrează id-ul');
  assert.ok(operatieInMargini(o));
  const d2 = cuOperatii(d, ops);
  assert.equal(rolPiesei(piesa(d2)), 'textura');
  const p = programDinDocument(d2);
  assert.ok(p.ok, p.ok ? '' : p.motiv);
  // Cu pasul 0,5, adâncimea e pasul (o singură trecere), iar adâncimea minimă jumătate din ea.
  const m = doc([dreptunghi('a')], [profil(BILA, { pas: 0.5 })]);
  const om = operatiiPentruRol(m, piesa(m), 'textura')![0]!;
  assert.equal(om.adancime, 0.5);
  assert.equal(om.textura!.adancimeMin, 0.25);
  assert.ok(programDinDocument(cuOperatii(m, [om])).ok);
});

test('sămânța din id-ul piesei: aceeași pe aceeași piesă, alta pe alta; „Altă variantă” dă una nouă, aceeași din aceeași', () => {
  assert.equal(samantaDin('p'), samantaDin('p'));
  // Pe hârtie: FNV-1a pe 32 de biți, vectorii autorilor („” → 811c9dc5, „a” → e40c292c, „foobar” → bf9cf968).
  assert.equal(samantaDin(''), 0x811c9dc5);
  assert.equal(samantaDin('a'), 0xe40c292c);
  assert.equal(samantaDin('foobar'), 0xbf9cf968);
  assert.notEqual(samantaDin('p'), samantaDin('q'));
  const q = doc([dreptunghi('a')], [profil(BILA)], 'q');
  assert.equal(operatiiPentruRol(q, piesa(q), 'textura')![0]!.textura!.samanta, samantaDin('q'));
  for (const s of [0, 1, 77, 2 ** 31, 2 ** 32 - 1, samantaDin('p')]) {
    const u = samantaUrmatoare(s);
    assert.ok(Number.isInteger(u) && u >= 0 && u <= 2 ** 32 - 1, `${s} → ${u}`);
    assert.notEqual(u, s);
    assert.equal(samantaUrmatoare(s), u);
  }
  // Pe hârtie: LCG-ul lui Numerical Recipes, (1664525·s + 1013904223) mod 2³².
  assert.equal(samantaUrmatoare(0), 1013904223);
  assert.equal(samantaUrmatoare(1), 1015568748);
});

test('cuTextura schimbă doar o textură; o cheie necunoscută rămâne', () => {
  const t = doc([dreptunghi('a')], [textura(BILA)]);
  const o = piesa(t).operatii[0]!;
  const noua = cuTextura(o, (x) => ({ ...x, unghi: 45 }));
  assert.equal(noua.textura!.unghi, 45);
  assert.equal(noua.textura!['viitor'], 1);
  const p = doc([dreptunghi('a')], [profil(BILA, { textura: TX })]);
  const po = piesa(p).operatii[0]!;
  assert.equal(cuTextura(po, (x) => ({ ...x, unghi: 45 })), po, 'pe un profil, neschimbată');
});

test('textura refăcută își păstrează valorile (adâncimea, pasul lateral, câmpul cu cheile necunoscute); alt rol o scoate', () => {
  const t = doc([dreptunghi('a')], [textura(BILA)]);
  assert.equal(rolPiesei(piesa(t)), 'textura');
  const o = operatiiPentruRol(t, piesa(t), 'textura')![0]!;
  assert.deepEqual(o.textura, TX);
  assert.equal(o.adancime, 0.8);
  assert.equal(o.pasLateral, 3.5);
  for (const rol of ['vcarve', 'exterior', 'buzunar', 'tesire', 'perna'] as const) {
    const ops = operatiiPentruRol(t, piesa(t), rol)!;
    assert.ok(ops.every((x) => x.textura === undefined), `la ${rol}, textura pleacă`);
    if (rol === 'buzunar') assert.equal(ops[0]!.pasLateral, 2.4, 'buzunarul ia pasul lui lateral, nu al texturii');
    assert.ok(programDinDocument(cuOperatii(t, ops)).ok, rol);
  }
});

test('freza la rolul texturii rămâne (bila, V-ul, plata, toroidala); profilul desenat devine o bilă de același diametru', () => {
  const d = doc([dreptunghi('a')]);
  for (const s of [BILA, V60, PLATA, TOR] as Operatie['scula'][]) assert.deepEqual(frezaPentruRol(d, s, 'textura'), s);
  const b = frezaPentruRol(d, PROFIL as Operatie['scula'], 'textura');
  assert.deepEqual(b.forma, { tip: 'bila' });
  assert.equal(b.diametru, 6);
  const p = doc([dreptunghi('a')], [profil(PROFIL, { latura: 'pe-linie' })]);
  const o = operatiiPentruRol(p, piesa(p), 'textura')![0]!;
  assert.deepEqual(o.scula.forma, { tip: 'bila' });
  assert.ok(programDinDocument(cuOperatii(p, [o])).ok);
  // Cu Ø3,175: valorile implicite urmează freza.
  const m = doc([dreptunghi('a')], [profil(BILA_MICA)]);
  const om = operatiiPentruRol(m, piesa(m), 'textura')![0]!;
  assert.equal(om.pasLateral, 2.116);
  assert.equal(om.textura!.lungimeMin, 6.35);
});

test('rolul personalizat cu baza „textură”: textura intră în operația-model, trece de citirea din browser și se pune înapoi', () => {
  const t = doc([dreptunghi('a')], [textura(BILA)]);
  const s = sablonDinPiese([piesa(t)]);
  assert.ok(s.ok, s.ok ? '' : s.motiv);
  assert.equal(s.sablon.baza, 'textura');
  assert.equal(s.sablon.operatie.tip, 'textura');
  assert.deepEqual(s.sablon.operatie.textura, TX);
  assert.ok(rolPersonalBun({ id: 'r1', nume: 'Textura mea', baza: 'textura', operatie: s.sablon.operatie }));
  const d = doc([dreptunghi('a'), dreptunghi('b', 70, 10)], [profil(BILA)]);
  const ops = operatiiPentruRolPersonal(piesa(d), s.sablon)!;
  assert.ok(ops.length === 1);
  assert.equal(ops[0]!.tip, 'textura');
  assert.deepEqual(ops[0]!.textura, TX);
  assert.deepEqual([...ops[0]!.noduri].sort(), ['a', 'b']);
});
