/**
 * Rolul „Relief 3D decupat” (felia 20.2↑a, ADR 0352): degroșarea, finisarea și decuparea 3D a aceluiași model sau relief, într-un
 * singur rol. Oferit doar pe o piesă numai cu modele sau reliefuri, după „Relief 3D”; operațiile lui trec de ușă și se recunosc:
 * degroșarea și finisarea ca la „Relief 3D”, apoi decuparea, un profil pe dinafară pe aceleași noduri, cu freza plată a degroșării
 * (același T), cât grosimea foii piesei, pe trecerile degroșării, cu urechile implicite ale ferestrei (4 × 8 × 2). Din nou rolul,
 * valorile decupării rămân; înapoi la „Relief 3D”, decuparea pleacă. Un rol personalizat nu se salvează din el.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { incarca } from '../../src/model/incarcare.ts';
import type { Document, Operatie, Piesa } from '../../src/model/document.ts';
import { operatiiPentruRol, roluriOferite, rolPiesei } from '../../src/model/rol.ts';
import { sablonDinPiese } from '../../src/model/rolPersonal.ts';
import { operatieInMargini } from '../../src/model/schemaDocument.ts';

const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const model = (id: string): unknown => ({
  tip: 'element', id, matrice: { ...I },
  forma: { tip: 'model', retea: 'cd'.repeat(32), fisier: 'cub.stl', triunghiuri: 12, cutie: { min: [0, 0, 0], max: [20, 20, 10] }, asezare: {}, celula: 0.25, marime: [20, 20, 10] },
});
const relief = (id: string): unknown => ({
  tip: 'element', id, forma: { tip: 'relief', nx: 10, ny: 10, celula: 1, straturi: [{ id: 's', mod: 'aduna', vizibil: true, dale: 'ab'.repeat(32) }] }, matrice: { ...I },
});
const dreptunghi = (id: string): unknown => ({ tip: 'element', id, forma: { tip: 'dreptunghi', latime: 20, inaltime: 10, razaColt: 0 }, matrice: { ...I } });

function doc(copii: readonly unknown[], operatii: readonly unknown[] = [], grosime = 18): Document {
  const r = incarca({
    schema: 48, rev: 0,
    piese: [{ id: 'p', radacina: { tip: 'grup', id: 'g', matrice: { ...I }, copii: [...copii] }, operatii: [...operatii] }],
    foi: [
      { id: 'f0', stoc: { latime: 200, inaltime: 150, grosime: 9 }, instante: [] },
      { id: 'f1', stoc: { latime: 200, inaltime: 150, grosime }, instante: [{ id: 'i', piesa: 'p', x: 0, y: 0, rotire: 0 }] },
    ],
  });
  if (!r.ok) assert.fail(r.motiv);
  return r.doc;
}
const piesa = (d: Document): Piesa => d.piese[0]!;
const cu = (d: Document, operatii: readonly Operatie[]): Document => {
  const r = incarca({ ...d, piese: [{ ...piesa(d), operatii: [...operatii] }] });
  if (!r.ok) assert.fail(r.motiv);
  return r.doc;
};

test('rolurile oferite: „Relief 3D decupat” după „Relief 3D”, doar pe o piesă numai cu modele sau reliefuri', () => {
  assert.deepEqual(roluriOferite(piesa(doc([model('m')]))), ['finisare', 'relief3d', 'relief3d-decupat']);
  assert.deepEqual(roluriOferite(piesa(doc([relief('r'), model('m')]))), ['finisare', 'relief3d', 'relief3d-decupat']);
  assert.ok(!roluriOferite(piesa(doc([model('m'), dreptunghi('e')]))).includes('relief3d-decupat'));
  assert.ok(!roluriOferite(piesa(doc([dreptunghi('e')]))).includes('relief3d-decupat'));
});

test('operațiile rolului: degroșarea, finisarea, apoi decuparea (plata degroșării, cât foaia piesei, urechile implicite); trec de ușă și se recunosc', () => {
  const d = doc([model('m')], [], 21);
  const ops = operatiiPentruRol(d, piesa(d), 'relief3d-decupat');
  assert.ok(ops && ops.length === 3);
  const [deg, fin, dec] = ops as [Operatie, Operatie, Operatie];
  assert.deepEqual([deg.tip, fin.tip, dec.tip], ['degrosare', 'finisare', 'profil']);
  assert.equal(dec.latura, 'exterior');
  assert.deepEqual(dec.noduri, ['m']);
  assert.deepEqual(dec.scula, deg.scula, 'aceeași freză plată, același T');
  assert.equal(dec.adancime, 21, 'cât grosimea foii pe care stă piesa');
  assert.equal(dec.pas, deg.pas);
  assert.deepEqual(dec.urechi, { numar: 4, latime: 8, grosime: 2 });
  assert.equal(dec.colturi, null);
  assert.ok(operatieInMargini(dec));
  const d2 = cu(d, ops);
  assert.equal(rolPiesei(piesa(d2)), 'relief3d-decupat');
  // „Relief 3D” singur e alt rol: fără decupare.
  const r3 = operatiiPentruRol(d2, piesa(d2), 'relief3d');
  assert.ok(r3 && r3.length === 2 && r3.every((o) => o.tip !== 'profil'));
  assert.equal(rolPiesei(piesa(cu(d2, r3))), 'relief3d');
});

test('din nou rolul: decuparea își păstrează valorile (adâncimea, pasul, urechile, rampa, intrările)', () => {
  const d = doc([model('m')]);
  const ops = operatiiPentruRol(d, piesa(d), 'relief3d-decupat')!;
  const scrisa = ops.map((o) => (o.tip === 'profil' ? { ...o, adancime: 19, pas: 4, urechi: { numar: 6, latime: 10, grosime: 3 }, rampa: { lungime: 12 }, intrari: { raza: 3 } } : o));
  const d2 = cu(d, scrisa);
  const iar = operatiiPentruRol(d2, piesa(d2), 'relief3d-decupat')!;
  const dec = iar.find((o) => o.tip === 'profil')!;
  assert.equal(dec.adancime, 19);
  assert.equal(dec.pas, 4);
  assert.deepEqual(dec.urechi, { numar: 6, latime: 10, grosime: 3 });
  assert.deepEqual(dec.rampa, { lungime: 12 });
  assert.deepEqual(dec.intrari, { raza: 3 });
});

// Recenzia lui 20.2↑a: sensul și freza aleasă de om pe decupare rămân la rolul dat din nou (înainte, freza degroșării o
// înlocuia). Freza păstrată își ține numărul cât nu se ciocnește cu altă freză a rolului; altfel, ia unul liber.
test('din nou rolul: sensul și freza decupării rămân (numărul, doar dacă e liber)', () => {
  const d = doc([model('m')]);
  const ops = operatiiPentruRol(d, piesa(d), 'relief3d-decupat')!;
  const deg = ops.find((o) => o.tip === 'degrosare')!, fin = ops.find((o) => o.tip === 'finisare')!;
  const alta = { numar: 7, nume: 'freza plata 8', diametru: 8 };
  const scrisa = ops.map((o) => (o.tip === 'profil' ? { ...o, sens: 'opozitie' as const, scula: alta } : o));
  const iar = operatiiPentruRol(cu(d, scrisa), piesa(cu(d, scrisa)), 'relief3d-decupat')!;
  const dec = iar.find((o) => o.tip === 'profil')!;
  assert.equal(dec.sens, 'opozitie');
  assert.deepEqual(dec.scula, alta, 'freza omului, cu numărul ei');
  assert.notDeepEqual(dec.scula, deg.scula);
  // Cu numărul bilei finisării: altă freză, deci alt număr (cel mai mic liber), restul ei la fel.
  const ciocnita = ops.map((o) => (o.tip === 'profil' ? { ...o, scula: { ...alta, numar: fin.scula.numar } } : o));
  const dec2 = operatiiPentruRol(cu(d, ciocnita), piesa(cu(d, ciocnita)), 'relief3d-decupat')!.find((o) => o.tip === 'profil')!;
  assert.notEqual(dec2.scula.numar, fin.scula.numar);
  assert.notEqual(dec2.scula.numar, deg.scula.numar);
  assert.deepEqual({ ...dec2.scula, numar: 0 }, { ...alta, numar: 0 });
});

// Recenzia lui 20.2↑a-2 (felia 20.2↑a-3): freza veche rămâne doar dacă lucrarea o primește pe decupare; în V sau profilată (un
// profil pe dinafară 2D le primea), freza plată a degroșării. Urechile pe laturi sau alese (refuzate pe decupare) pierd modul.
test('din nou rolul: freza în V sau profilată a decupării lasă locul plății degroșării; bila rămâne; modurile pe laturi și alese pleacă', () => {
  const d = doc([model('m')]);
  const ops = operatiiPentruRol(d, piesa(d), 'relief3d-decupat')!;
  const deg = ops.find((o) => o.tip === 'degrosare')!;
  const cuFreza = (scula: Operatie['scula'], urechi?: Operatie['urechi']): Operatie => {
    const scrisa = ops.map((o) => (o.tip === 'profil' ? { ...o, scula, ...(urechi !== undefined ? { urechi } : {}) } : o));
    return operatiiPentruRol(cu(d, scrisa), piesa(cu(d, scrisa)), 'relief3d-decupat')!.find((o) => o.tip === 'profil')!;
  };
  const v = { numar: 7, nume: 'V90', diametru: 12, forma: { tip: 'v' as const, unghi: 90 } };
  assert.deepEqual(cuFreza(v).scula, deg.scula, 'V-ul pleacă');
  const prof = { numar: 7, nume: 'rotunjire', diametru: 12, forma: { tip: 'profil' as const, puncte: [[0, 0], [3, 0], [6, 3]] as Array<[number, number]> } };
  assert.deepEqual(cuFreza(prof).scula, deg.scula, 'freza profilată pleacă');
  const bila = { numar: 7, nume: 'bila 6', diametru: 6, forma: { tip: 'bila' as const } };
  assert.deepEqual(cuFreza(bila).scula, bila, 'bila rămâne (drumul plății de același Ø)');
  for (const mod of ['lungi', 'scurte', 'mijloc'] as const) {
    assert.deepEqual(cuFreza(deg.scula, { numar: 5, latime: 8, grosime: 3, mod }).urechi, { numar: 5, latime: 8, grosime: 3 }, mod);
  }
  assert.deepEqual(cuFreza(deg.scula, { numar: 5, latime: 8, grosime: 3, mod: 'alese', locuri: {} }).urechi, { numar: 5, latime: 8, grosime: 3 });
  assert.deepEqual(cuFreza(deg.scula, { numar: 5, latime: 8, grosime: 3, mod: 'lemn' }).urechi, { numar: 5, latime: 8, grosime: 3, mod: 'lemn' });
});

test('un rol personalizat nu se salvează din „Relief 3D decupat” (trei operații cu valori diferite)', () => {
  const d = doc([model('m')]);
  const d2 = cu(d, operatiiPentruRol(d, piesa(d), 'relief3d-decupat')!);
  assert.deepEqual(sablonDinPiese([piesa(d2)]), { ok: false, motiv: 'invalid' });
});
