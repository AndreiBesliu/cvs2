/**
 * Rândul decupării 3D în fereastra exportului (felia 20.2↑a, ADR 0352): fișa unui profil pe un model sau pe un relief n-are
 * grupul degajărilor (colțurile siluetei sunt trepte, iar lucrarea le refuză), dar are rampa, intrările și urechile, ca orice
 * profil pe dinafară.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { grupuriOperatie } from '../../src/ui/exportGrupuri.ts';
import { motivProfilRand } from '../../src/ui/exportRand.ts';
import { frezePotrivite, frezePotrivitePiese } from '../../src/model/alegereFreza.ts';
import type { Piesa } from '../../src/model/document.ts';
import { motivFormaPeOperatie } from '../../src/model/formaFrezei.ts';
import type { Freza, FrezaSalvata } from '../../src/model/freza.ts';

const fel = { tip: 'profil' as const, deschis: false, inele: false, incrustatie: false, banda: false, incrustatieDreapta: false };

test('fișa decupării 3D: fără degajări; rampa, intrările și urechile rămân', () => {
  const dec = grupuriOperatie({ ...fel, decupare3d: true });
  assert.ok(!dec.includes('colturi'));
  for (const g of ['taietura', 'freza', 'adancime', 'sens', 'rampa', 'intrari', 'urechi'] as const) assert.ok(dec.includes(g), g);
  // Un profil pe dinafară obișnuit are degajările.
  assert.ok(grupuriOperatie(fel).includes('colturi'));
});

test('freza profilată nu merge pe decupare (recenzia lui 20.2↑a): pe rând, motivul ei; plata, bila și toroidala rămân', () => {
  const rand = { tip: 'profil' as const, latura: 'exterior' as const, profil: [[0, 0], [1.5, 0], [4, 3]] as Array<[number, number]>, adancime: '3',
    urechi: false, colturi: '' as const, intrari: false, despartire: false };
  assert.equal(motivProfilRand({ ...rand, formaScula: 'profil', decupare3d: true }), 'decupare3d');
  // Fără decupare, aceeași freză pe o margine e cea de azi (fundul plat, adâncimea cel mult înălțimea).
  assert.equal(motivProfilRand({ ...rand, formaScula: 'profil' }), null);
  assert.equal(motivProfilRand({ ...rand, formaScula: 'plata', decupare3d: true }), null);
});

test('listele „Freza” (Tăierea, rândul) nu oferă freza profilată pe decupare; plata, bila și toroidala, da', () => {
  const PLATA6: Freza = { nume: 'Plată Ø6', fel: 'plata', diametru: 6, tais: 22, taisuri: 2, numar: 2, turatie: 18000, avans: 1000, plonjare: 300, pas: 3, pasLateral: 40 };
  const salvata = (f: Freza, id: string): FrezaSalvata => ({ ...f, id, rev: 1, schimbatLa: 1_000 });
  const P6 = salvata(PLATA6, 'p6'), ROT3 = salvata({ ...PLATA6, nume: 'Rotunjire R3', fel: 'rotunjire', diametru: 12, raza: 3, tais: undefined }, 'r3');
  const B6 = salvata({ ...PLATA6, nume: 'Bilă Ø6', fel: 'bila' }, 'b6');
  const dec = [{ tip: 'profil' as const, latura: 'exterior' as const, adancime: 2, decupare3d: true }];
  assert.deepEqual(frezePotrivite([P6, ROT3, B6], dec).map((f) => f.id), ['p6']);
  assert.deepEqual(frezePotrivite([P6, ROT3, B6], [{ ...dec[0]!, adancime: 18 }]).map((f) => f.id), ['p6', 'b6']);
  // Fără decupare, rotunjirea merge pe margine (2 mm, sub înălțimea ei), ca azi.
  assert.deepEqual(frezePotrivite([P6, ROT3], [{ tip: 'profil', latura: 'exterior', adancime: 2 }]).map((f) => f.id), ['p6', 'r3']);
  assert.equal(motivFormaPeOperatie('profil', 'exterior', { tip: 'profil', puncte: [[0, 0], [1.5, 0], [4, 3]] }, { adancime: 2, decupare3d: true }), 'profil-decupare');
});

// Recenzia lui 20.2↑a-2 (felia 20.2↑a-3): lista „Freza” din Tăierea judecă decuparea pe piese, ca lucrarea (`eDecupare3d`): un
// profil pe dinafară pe un nod 3D al piesei e decupare, chiar lângă un contur desenat; unul doar pe contururi, nu.
test('Tăierea: lista „Freza” știe decuparea din piese (un nod 3D ajunge), ca lucrarea', () => {
  const PLATA6: Freza = { nume: 'Plată Ø6', fel: 'plata', diametru: 6, tais: 22, taisuri: 2, numar: 2, turatie: 18000, avans: 1000, plonjare: 300, pas: 3, pasLateral: 40 };
  const salvata = (f: Freza, id: string): FrezaSalvata => ({ ...f, id, rev: 1, schimbatLa: 1_000 });
  const P6 = salvata(PLATA6, 'p6'), ROT3 = salvata({ ...PLATA6, nume: 'Rotunjire R3', fel: 'rotunjire', diametru: 12, raza: 3, tais: undefined }, 'r3');
  const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
  const model = { tip: 'element' as const, id: 'm', matrice: I, forma: { tip: 'model' as const } };
  const drept = { tip: 'element' as const, id: 'd', matrice: I, forma: { tip: 'dreptunghi' as const, latime: 10, inaltime: 10, razaColt: 0 } };
  const piesa = (noduri: string[]) => ({
    radacina: { tip: 'grup' as const, id: 'g', matrice: I, copii: [model, drept] },
    operatii: [{ id: 'c', tip: 'profil' as const, latura: 'exterior' as const, noduri, adancime: 2 }],
  }) as unknown as Pick<Piesa, 'radacina' | 'operatii'>;
  assert.deepEqual(frezePotrivitePiese([P6, ROT3], [piesa(['m'])]).map((f) => f.id), ['p6']);
  assert.deepEqual(frezePotrivitePiese([P6, ROT3], [piesa(['m', 'd'])]).map((f) => f.id), ['p6']);
  assert.deepEqual(frezePotrivitePiese([P6, ROT3], [piesa(['d'])]).map((f) => f.id), ['p6', 'r3']);
});
