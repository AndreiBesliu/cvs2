/**
 * Rolul „pernă” (ADR 0306 §4, felia 16.B↑e-5): oferit ca teșirea (doar contururi închise), imediat după ea; o singură
 * operație `tesire` pe toate contururile, cu `perna` implicită (ridicată, înălțimea scalată pe lățime, marginea 2·D rotunjită în
 * sus la mm, cel puțin diametrul frezei); secțiunea, pasul lateral și freza ca la teșire; perna refăcută își păstrează valorile,
 * iar rolul „teșire” o scoate; rolul se recunoaște (teșirea fără pernă rămâne „teșire”), iar operațiile trec de ușă și de lucrare.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { programDinDocument } from '../../src/cam/job.ts';
import { incarca } from '../../src/model/incarcare.ts';
import type { Document, Operatie, Piesa } from '../../src/model/document.ts';
import { frezaPentruRol, grupeRol, operatiiPentruRol, ROLURI, roluriOferite, rolPiesei } from '../../src/model/rol.ts';
import { operatiiPentruRolPersonal, rolPersonalBun, sablonDinPiese } from '../../src/model/rolPersonal.ts';
import { operatieInMargini } from '../../src/model/schemaDocument.ts';

const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const dreptunghi = (id: string, e = 10, f = 10): unknown => ({ tip: 'element', id, forma: { tip: 'dreptunghi', latime: 40, inaltime: 30, razaColt: 0 }, matrice: { ...I, e, f } });
const linie = (id: string): unknown => ({
  tip: 'element', id, forma: { tip: 'cale', inchis: false, varfuri: [{ p: { x: 0, y: 0 }, s: { tip: 'L' } }, { p: { x: 20, y: 0 }, s: { tip: 'L' } }] }, matrice: { ...I },
});
const BILA = { numar: 3, nume: 'bila 6', diametru: 6, forma: { tip: 'bila' } };
const BILA_MICA = { numar: 5, nume: 'bila 3,175', diametru: 3.175, forma: { tip: 'bila' } };
const V60 = { numar: 4, nume: 'V60', diametru: 6, forma: { tip: 'v', unghi: 60 } };

function doc(copii: readonly unknown[], operatii: readonly unknown[] = []): Document {
  const r = incarca({
    schema: 39, rev: 0,
    piese: [{ id: 'p', radacina: { tip: 'grup', id: 'g', matrice: { ...I }, copii: [...copii] }, operatii: [...operatii] }],
    foi: [{ id: 'f1', stoc: { latime: 200, inaltime: 150, grosime: 18 }, instante: [{ id: 'i', piesa: 'p', x: 20, y: 20, rotire: 0 }] }],
  });
  if (!r.ok) assert.fail(r.motiv);
  return r.doc;
}
const piesa = (d: Document): Piesa => d.piese[0]!;
const cuOperatii = (d: Document, ops: readonly Operatie[]): Document => ({ ...d, piese: [{ ...piesa(d), operatii: [...ops] }] });
const profil = (scula: unknown, extra: Record<string, unknown> = {}): unknown => ({
  id: 'o', tip: 'profil', noduri: ['a'], scula, latura: 'exterior', sens: 'urcare', adancime: 3, pas: 1.5, urechi: null, rampa: null, intrari: null, colturi: null, ...extra,
});
const tesire = (scula: unknown, extra: Record<string, unknown> = {}): unknown => ({
  ...(profil(scula) as object), tip: 'tesire', latura: 'interior', pasLateral: 0.4, tesire: { sectiune: { fel: 'rotund', raza: 3, spre: 'convex' } }, ...extra,
});

test('rolurile oferite: perna imediat după teșire, pe aceleași forme (doar contururi închise)', () => {
  assert.equal(ROLURI.indexOf('perna'), ROLURI.indexOf('tesire') + 1);
  const r = roluriOferite(piesa(doc([dreptunghi('a'), dreptunghi('b', 70, 10)])));
  assert.ok(r.includes('perna'));
  assert.equal(r.indexOf('perna'), r.indexOf('tesire') + 1);
  assert.ok(!roluriOferite(piesa(doc([linie('l')]))).includes('perna'));
  assert.ok(!roluriOferite(piesa(doc([dreptunghi('a'), linie('l')]))).includes('perna'));
  const g = grupeRol(piesa(doc([dreptunghi('a'), dreptunghi('b', 70, 10)])), 'perna');
  assert.ok(g && g.length === 1);
  assert.equal(g[0]!.tip, 'tesire');
  assert.deepEqual([...g[0]!.noduri].sort(), ['a', 'b']);
});

test('operațiile rolului: o teșire cu perna implicită (ridicată, scalată pe lățime, marginea 2·D în sus la mm); trec de ușă și de lucrare', () => {
  const d = doc([dreptunghi('a'), dreptunghi('b', 70, 10)], [profil(BILA)]);
  const ops = operatiiPentruRol(d, piesa(d), 'perna');
  assert.ok(ops && ops.length === 1);
  const o = ops[0]!;
  assert.equal(o.tip, 'tesire');
  assert.equal(o.latura, 'interior');
  assert.deepEqual([...o.noduri].sort(), ['a', 'b']);
  assert.deepEqual(o.scula.forma, { tip: 'bila' }, 'freza rămâne, ca la teșire');
  assert.deepEqual(o.tesire, { sectiune: { fel: 'v', unghi: 90 } }, 'secțiunea implicită a teșirii');
  assert.equal(o.pasLateral, 0.6);
  assert.deepEqual(o.perna, { sens: 'ridicat', inaltime: 'latime', margine: 12 });
  assert.equal(o.id, 'o', 'singura operație își păstrează id-ul');
  assert.ok(operatieInMargini(o));
  const d2 = cuOperatii(d, ops);
  assert.equal(rolPiesei(piesa(d2)), 'perna');
  const p = programDinDocument(d2);
  assert.ok(p.ok, p.ok ? '' : p.motiv);
});

test('marginea implicită: 2·D rotunjit în sus la mm (Ø3,175 → 7), deci cel puțin diametrul frezei', () => {
  const d = doc([dreptunghi('a')], [profil(BILA_MICA)]);
  const o = operatiiPentruRol(d, piesa(d), 'perna')![0]!;
  assert.deepEqual(o.perna, { sens: 'ridicat', inaltime: 'latime', margine: 7 });
  assert.ok(o.perna!.margine! >= o.scula.diametru);
  assert.ok(programDinDocument(cuOperatii(d, [o])).ok);
});

test('din teșire: secțiunea, pasul lateral și fundul plat rămân, perna se adaugă; perna refăcută își păstrează valorile', () => {
  const fund = { scula: { numar: 2, nume: 'freza plata', diametru: 6 }, pasLateral: 2.4 };
  const t = doc([dreptunghi('a')], [tesire(BILA, { fundPlat: fund })]);
  const o = operatiiPentruRol(t, piesa(t), 'perna')![0]!;
  assert.deepEqual(o.tesire, { sectiune: { fel: 'rotund', raza: 3, spre: 'convex' } });
  assert.equal(o.pasLateral, 0.4);
  assert.deepEqual(o.fundPlat, fund);
  assert.deepEqual(o.perna, { sens: 'ridicat', inaltime: 'latime', margine: 12 });
  const perna = { sens: 'adancit', inaltime: 'distanta' };
  const p = doc([dreptunghi('a')], [tesire(BILA, { perna })]);
  assert.equal(rolPiesei(piesa(p)), 'perna', 'o teșire cu pernă e rolul „pernă”');
  assert.deepEqual(operatiiPentruRol(p, piesa(p), 'perna')![0]!.perna, perna, 'perna refăcută își păstrează valorile');
  const q = doc([dreptunghi('a')], [tesire(BILA, { perna: { sens: 'ridicat', inaltime: 'distanta', margine: 9.5, viitor: 1 } })]);
  assert.deepEqual(operatiiPentruRol(q, piesa(q), 'perna')![0]!.perna, { sens: 'ridicat', inaltime: 'distanta', margine: 9.5, viitor: 1 }, 'cu cheile necunoscute');
});

test('rolul „teșire” scoate perna; o teșire fără pernă rămâne „teșire”; la alt rol, perna pleacă', () => {
  const perna = { sens: 'ridicat', inaltime: 'distanta', margine: 8 };
  const t = doc([dreptunghi('a')], [tesire(BILA, { perna })]);
  const tes = operatiiPentruRol(t, piesa(t), 'tesire')!;
  assert.ok(tes.every((x) => x.perna === undefined), 'rolul teșire scoate perna');
  assert.deepEqual(tes[0]!.tesire, { sectiune: { fel: 'rotund', raza: 3, spre: 'convex' } }, 'secțiunea rămâne');
  assert.equal(rolPiesei(piesa(cuOperatii(t, tes))), 'tesire');
  for (const rol of ['vcarve', 'exterior', 'buzunar'] as const) {
    const ops = operatiiPentruRol(t, piesa(t), rol)!;
    assert.ok(ops.every((x) => x.perna === undefined), `la ${rol}, perna pleacă`);
    assert.ok(programDinDocument(cuOperatii(t, ops)).ok, rol);
  }
  assert.equal(rolPiesei(piesa(doc([dreptunghi('a')], [tesire(BILA)]))), 'tesire');
});

test('freza la rolul pernei rămâne oricare; cu V-ul, adâncimea cel mult conul lui', () => {
  const d = doc([dreptunghi('a')]);
  for (const s of [BILA, V60, { numar: 1, nume: 'freza plata', diametru: 6 }] as Operatie['scula'][]) {
    assert.deepEqual(frezaPentruRol(d, s, 'perna'), s);
  }
  const v = doc([dreptunghi('a')], [profil(V60, { adancime: 8 })]);
  const o = operatiiPentruRol(v, piesa(v), 'perna')![0]!;
  assert.equal(o.adancime, 5.196);
  assert.deepEqual(o.tesire, { sectiune: { fel: 'v', unghi: 60 } });
});

test('rolul personalizat cu baza „pernă”: perna intră în operația-model (o teșire), trece de citirea din browser și se pune înapoi', () => {
  const perna = { sens: 'ridicat', inaltime: 'distanta', margine: 10 };
  const t = doc([dreptunghi('a')], [tesire(BILA, { perna })]);
  const s = sablonDinPiese([piesa(t)]);
  assert.ok(s.ok, s.ok ? '' : s.motiv);
  assert.equal(s.sablon.baza, 'perna');
  assert.deepEqual(s.sablon.operatie.perna, perna);
  assert.equal(s.sablon.operatie.tip, 'tesire', 'operația-model a pernei e o teșire');
  // Citit înapoi din browser (`cncvs2.roluri`), rolul cere felul operației-model potrivit bazei: altfel s-ar pierde la reîncărcare.
  assert.ok(rolPersonalBun({ id: 'r1', nume: 'Perna mea', baza: 'perna', operatie: s.sablon.operatie }));
  const d = doc([dreptunghi('a'), dreptunghi('b', 70, 10)], [profil(BILA)]);
  const ops = operatiiPentruRolPersonal(piesa(d), s.sablon)!;
  assert.ok(ops.length === 1);
  assert.deepEqual(ops[0]!.perna, perna);
  assert.equal(ops[0]!.tip, 'tesire');
  assert.equal(rolPiesei(piesa(cuOperatii(d, ops))), 'perna');
});
