/**
 * Rolul „teșire” (ADR 0306 §3, felia 16.B↑d-3): oferit pe o piesă doar cu contururi închise, o singură operație pe toate
 * (regiunea par-impar, ca V-carve-ul); secțiunea implicită urmează freza (V-ul cu unghiul frezei, altfel peretele la 45°),
 * pasul lateral 10 % din freză, adâncimea cel mult conul frezei în V; freza rămâne (orice formă); fundul plat al unui V-carve
 * rămâne; câmpul `tesire` pleacă la alt rol; operațiile trec de ușă și de lucrare, iar rolul se recunoaște.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { programDinDocument } from '../../src/cam/job.ts';
import { incarca } from '../../src/model/incarcare.ts';
import type { Document, Operatie, Piesa } from '../../src/model/document.ts';
import { frezaPentruRol, operatiiPentruRol, roluriOferite, rolPiesei } from '../../src/model/rol.ts';
import { operatieInMargini } from '../../src/model/schemaDocument.ts';

const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const dreptunghi = (id: string, e = 10, f = 10): unknown => ({ tip: 'element', id, forma: { tip: 'dreptunghi', latime: 40, inaltime: 30, razaColt: 0 }, matrice: { ...I, e, f } });
const linie = (id: string): unknown => ({
  tip: 'element', id, forma: { tip: 'cale', inchis: false, varfuri: [{ p: { x: 0, y: 0 }, s: { tip: 'L' } }, { p: { x: 20, y: 0 }, s: { tip: 'L' } }] }, matrice: { ...I },
});
const BILA = { numar: 3, nume: 'bila 6', diametru: 6, forma: { tip: 'bila' } };
const V60 = { numar: 4, nume: 'V60', diametru: 6, forma: { tip: 'v', unghi: 60 } };

function doc(copii: readonly unknown[], operatii: readonly unknown[] = []): Document {
  const r = incarca({
    schema: 43, rev: 0,
    piese: [{ id: 'p', radacina: { tip: 'grup', id: 'g', matrice: { ...I }, copii: [...copii] }, operatii: [...operatii] }],
    foi: [{ id: 'f1', stoc: { latime: 200, inaltime: 150, grosime: 18 }, instante: [{ id: 'i', piesa: 'p', x: 0, y: 0, rotire: 0 }] }],
  });
  if (!r.ok) assert.fail(r.motiv);
  return r.doc;
}
const piesa = (d: Document): Piesa => d.piese[0]!;
const cuOperatii = (d: Document, ops: readonly Operatie[]): Document => ({ ...d, piese: [{ ...piesa(d), operatii: [...ops] }] });
const profil = (scula: unknown, extra: Record<string, unknown> = {}): unknown => ({
  id: 'o', tip: 'profil', noduri: ['a'], scula, latura: 'exterior', sens: 'urcare', adancime: 5, pas: 2.5, urechi: null, rampa: null, intrari: null, colturi: null, ...extra,
});

test('rolurile oferite: teșirea pe contururi închise (după V-carve), nu pe o cale deschisă', () => {
  const r = roluriOferite(piesa(doc([dreptunghi('a'), dreptunghi('b', 70, 10)])));
  assert.ok(r.includes('tesire'));
  assert.equal(r.indexOf('tesire'), r.indexOf('vcarve') + 1, 'imediat după V-carve');
  assert.ok(!roluriOferite(piesa(doc([linie('l')]))).includes('tesire'));
  assert.ok(!roluriOferite(piesa(doc([dreptunghi('a'), linie('l')]))).includes('tesire'));
});

test('operațiile rolului: o teșire pe toate contururile, cu bila păstrată, peretele la 45° și 10 % pas lateral; trec de ușă și de lucrare', () => {
  const d = doc([dreptunghi('a'), dreptunghi('b', 70, 10)], [profil(BILA)]);
  const ops = operatiiPentruRol(d, piesa(d), 'tesire');
  assert.ok(ops && ops.length === 1);
  const o = ops[0]!;
  assert.equal(o.tip, 'tesire');
  assert.equal(o.latura, 'interior');
  assert.deepEqual([...o.noduri].sort(), ['a', 'b']);
  assert.deepEqual(o.scula.forma, { tip: 'bila' });
  assert.deepEqual(o.tesire, { sectiune: { fel: 'v', unghi: 90 } });
  assert.equal(o.pasLateral, 0.6);
  assert.equal(o.adancime, 5);
  assert.equal(o.urechi, null);
  assert.equal(o.id, 'o', 'singura operație își păstrează id-ul');
  assert.ok(operatieInMargini(o));
  const d2 = cuOperatii(d, ops);
  assert.equal(rolPiesei(piesa(d2)), 'tesire');
  const p = programDinDocument(d2);
  assert.ok(p.ok, p.ok ? '' : p.motiv);
});

test('cu o freză în V: secțiunea cu unghiul frezei, adâncimea cel mult conul ei', () => {
  const d = doc([dreptunghi('a')], [profil(V60, { adancime: 8 })]);
  const o = operatiiPentruRol(d, piesa(d), 'tesire')![0]!;
  assert.deepEqual(o.scula.forma, { tip: 'v', unghi: 60 });
  assert.deepEqual(o.tesire, { sectiune: { fel: 'v', unghi: 60 } });
  // Conul V60 Ø6: 3 / tan 30° = 5,196… mm, rotunjit în jos la 0,001.
  assert.equal(o.adancime, 5.196);
  assert.ok(programDinDocument(cuOperatii(d, [o])).ok);
});

test('din V-carve, fundul plat rămâne; o teșire refăcută își păstrează secțiunea și pasul; la alt rol, `tesire` pleacă', () => {
  const fund = { scula: { numar: 2, nume: 'freza plata', diametru: 6 }, pasLateral: 2.4 };
  const d = doc([dreptunghi('a')], [{ ...(profil(V60) as object), tip: 'vcarve', latura: 'interior', adancime: 4, fundPlat: fund }]);
  const o = operatiiPentruRol(d, piesa(d), 'tesire')![0]!;
  assert.deepEqual(o.fundPlat, fund);
  const sec = { fel: 'rotund', raza: 3, spre: 'convex' };
  const t = doc([dreptunghi('a')], [{ ...(profil(BILA) as object), tip: 'tesire', latura: 'interior', pasLateral: 0.4, tesire: { sectiune: sec } }]);
  const o2 = operatiiPentruRol(t, piesa(t), 'tesire')![0]!;
  assert.deepEqual(o2.tesire, { sectiune: sec });
  assert.equal(o2.pasLateral, 0.4);
  const ext = operatiiPentruRol(t, piesa(t), 'exterior')!;
  assert.ok(ext.every((x) => x.tesire === undefined && x.pasLateral === undefined), 'secțiunea și pasul lateral nu rămân pe un profil');
  assert.ok(programDinDocument(cuOperatii(t, ext)).ok);
  const vc = operatiiPentruRol(t, piesa(t), 'vcarve')!;
  assert.ok(vc.every((x) => x.tesire === undefined));
});

test('freza la rolul teșirii rămâne oricare: bila, V-ul, plata', () => {
  const d = doc([dreptunghi('a')]);
  for (const s of [BILA, V60, { numar: 1, nume: 'freza plata', diametru: 6 }] as Operatie['scula'][]) {
    assert.deepEqual(frezaPentruRol(d, s, 'tesire'), s);
  }
});

test('fundul plat al unui V-carve cu freze de rest rămâne fără ele; cu o freză profilată, adâncimea cel mult înălțimea profilului', () => {
  const rest = [{ scula: { numar: 5, nume: 'mica', diametru: 2 }, pasLateral: 0.8 }];
  const fund = { scula: { numar: 2, nume: 'freza plata', diametru: 6 }, pasLateral: 2.4, rest };
  const d = doc([dreptunghi('a')], [{ ...(profil(V60) as object), tip: 'vcarve', latura: 'interior', adancime: 4, fundPlat: fund }]);
  const o = operatiiPentruRol(d, piesa(d), 'tesire')![0]!;
  assert.deepEqual(o.fundPlat, { scula: fund.scula, pasLateral: 2.4 });
  assert.ok(programDinDocument(cuOperatii(d, [o])).ok);
  // Din profil, fundul plat nu vine (doar dintr-un V-carve sau dintr-o teșire).
  const p = doc([dreptunghi('a')], [profil(BILA, { fundPlat: { scula: fund.scula, pasLateral: 2.4 } })]);
  assert.equal(operatiiPentruRol(p, piesa(p), 'tesire')![0]!.fundPlat, undefined);
  const PROFIL = { numar: 6, nume: 'profil', diametru: 6, forma: { tip: 'profil', puncte: [[0, 0], [1.5, 0], [3, 2]] } };
  const q = doc([dreptunghi('a')], [profil(PROFIL)]);
  const oq = operatiiPentruRol(q, piesa(q), 'tesire')![0]!;
  assert.equal(oq.adancime, 2, 'profilul are 2 mm');
  assert.ok(programDinDocument(cuOperatii(q, [oq])).ok);
});

test('perna (v39): rolul ei o păstrează; rolul „teșire” și celelalte o scot (16.B↑e-5; lucrarea ar refuza-o pe alt fel)', () => {
  const perna = { sens: 'ridicat', inaltime: 'distanta', margine: 8 };
  const t = doc([dreptunghi('a')], [{ ...(profil(BILA) as object), tip: 'tesire', latura: 'interior', pasLateral: 0.4, tesire: { sectiune: { fel: 'v', unghi: 90 } }, perna }]);
  assert.deepEqual(operatiiPentruRol(t, piesa(t), 'perna')![0]!.perna, perna);
  for (const rol of ['tesire', 'vcarve', 'exterior', 'buzunar'] as const) {
    const ops = operatiiPentruRol(t, piesa(t), rol)!;
    assert.ok(ops.every((x) => x.perna === undefined), `la ${rol}, perna pleacă`);
    assert.ok(programDinDocument(cuOperatii(t, ops)).ok, rol);
  }
});
