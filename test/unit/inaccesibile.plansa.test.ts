import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CULOARE_ASCUNS, CULOARE_NEJUDECAT, MASCA } from '../../src/app/inaccesibileCalcul.ts';
import { imaginiInaccesibil, locuriPlansa, mascaPlansa, OPACITATE_INACCESIBIL, rgbaInaccesibil, type LocPlansa } from '../../src/app/inaccesibilPlansa.ts';
import { asezareDreptunghi } from '../../src/app/reliefDesen.ts';
import { CULOARE_PESTE } from '../../src/relief/analiza.ts';
import { incarca } from '../../src/model/incarcare.ts';
import type { Matrice } from '../../src/model/document.ts';

/**
 * Harta zonelor inaccesibile pe planșă (ADR 0393 §4, felia 21.B↑e), partea pură: culorile măștii (aceleași cu ale vederii 3D),
 * rândurile întoarse ca la imaginea umbrită (rândul de sus = y cel mai mare), locul imaginii pe foaie (cu scara, rotirea și
 * oglinda elementului), câte o imagine pe fiecare instanță a unui loc judecat.
 */

const octet = (c: readonly [number, number, number]): number[] => c.map((x) => Math.round(255 * x));

test('culorile măștii: nimic transparent; ascuns violet, prea îngust roșu, nejudecat gri, opace; rândurile de sus în jos', () => {
  // 2 × 3: rândul j = 0 (jos pe foaie) are ascunsul și nimicul; j = 1, îngustul și nejudecatul; j = 2, nimic și ascuns.
  const m = [MASCA.ascuns, MASCA.nimic, MASCA.ingust, MASCA.nejudecat, MASCA.nimic, MASCA.ascuns];
  const p = rgbaInaccesibil(m, 2, 3);
  assert.equal(p.length, 2 * 3 * 4);
  const la = (i: number, r: number): number[] => Array.from(p.slice(4 * (r * 2 + i), 4 * (r * 2 + i) + 4));
  // Rândul 0 al imaginii e j = 2 (sus pe foaie), rândul 2 e j = 0.
  assert.deepEqual(la(0, 2), [...octet(CULOARE_ASCUNS), 255]);
  assert.deepEqual(la(1, 2), [0, 0, 0, 0]);
  assert.deepEqual(la(0, 1), [...octet(CULOARE_PESTE), 255]);
  assert.deepEqual(la(1, 1), [...octet(CULOARE_NEJUDECAT), 255]);
  assert.deepEqual(la(0, 0), [0, 0, 0, 0]);
  assert.deepEqual(la(1, 0), [...octet(CULOARE_ASCUNS), 255]);
  assert.ok(OPACITATE_INACCESIBIL > 0.5 && OPACITATE_INACCESIBIL < 1, 'umbrirea se vede dedesubt');
  assert.throws(() => rgbaInaccesibil([0, 0, 0], 2, 2), /mărime/);
});

test('masca pe planșă: mărimea pe foaie din grila redusă (w · k · celula), fără niciun cod, nimic de desenat', () => {
  const m = new Float32Array(6).fill(MASCA.nimic);
  m[4] = MASCA.ingust;
  const x = mascaPlansa('c', m, 3, 2, 4, 0.5);
  if (x === null) assert.fail('masca');
  assert.equal(x.cheie, 'c');
  assert.equal(x.w, 3);
  assert.equal(x.h, 2);
  assert.equal(x.L, 3 * 4 * 0.5);
  assert.equal(x.H, 2 * 4 * 0.5);
  assert.deepEqual(Array.from(x.rgba), Array.from(rgbaInaccesibil(m, 3, 2)));
  assert.equal(mascaPlansa('c', new Float32Array(6), 3, 2, 4, 0.5), null, 'nicio celulă colorată: nicio imagine');
});

const ROT: Matrice = { a: 0, b: 2, c: -2, d: 0, e: 100, f: 50 };
const OGL: Matrice = { a: -1, b: 0, c: 0, d: 1, e: 300, f: 10 };

test('imaginile: una pe fiecare instanță a unui loc cu mască, la locul elementului (scara, rotirea, oglinda); fără mască, nimic', () => {
  const masca = mascaPlansa('m1', [MASCA.ascuns, MASCA.nimic], 2, 1, 2, 0.5);
  if (masca === null) assert.fail('masca');
  const locuri: Pick<LocPlansa, 'id' | 'slot' | 'matrice'>[] = [
    { id: 'i1/e1', slot: 'p1/n1', matrice: ROT },
    { id: 'i2/e1', slot: 'p1/n1', matrice: OGL },
    { id: 'i3/e2', slot: 'p2/n2', matrice: ROT },
  ];
  const im = imaginiInaccesibil(locuri, new Map([['p1/n1', masca]]));
  assert.equal(im.length, 2);
  for (const [k, loc] of [[0, locuri[0]!], [1, locuri[1]!]] as const) {
    const a = asezareDreptunghi(masca.L, masca.H, loc.matrice), x = im[k]!;
    assert.equal(x.id, loc.id);
    assert.equal(x.sursa, 'inaccesibil:m1');
    assert.deepEqual([x.x, x.y, x.latime, x.inaltime, x.rotire], [a.x, a.y, a.latime, a.inaltime, a.rotire]);
    assert.equal(x.oglindita === true, a.oglindita);
    assert.equal(x.opacitate, OPACITATE_INACCESIBIL);
    assert.equal(x.cuSelectia, true);
    assert.deepEqual(x.pixeli, { latime: 2, inaltime: 1, rgba: masca.rgba });
  }
  assert.deepEqual(imaginiInaccesibil(locuri, new Map()), []);
});

test('locurile foii: reliefurile și modelele 3D, cu locul (piesa / nodul), id-ul din lume, matricea și scara', () => {
  const doc = {
    schema: 43, rev: 0,
    piese: [
      {
        id: 'p1', operatii: [],
        radacina: { tip: 'element', id: 'r', forma: { tip: 'relief', nx: 10, ny: 10, celula: 0.5, straturi: [{ id: 's', mod: 'aduna', vizibil: true, dale: 'a'.repeat(64) }] }, matrice: { a: 2, b: 0, c: 0, d: 2, e: 10, f: 20 } },
      },
      { id: 'p2', operatii: [], radacina: { tip: 'element', id: 'c', forma: { tip: 'cerc', raza: 5 }, matrice: { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 } } },
    ],
    foi: [
      { id: 'f1', stoc: { latime: 600, inaltime: 400, grosime: 18 }, instante: [{ id: 'i1', piesa: 'p1', x: 0, y: 0, rotire: 0 }, { id: 'i2', piesa: 'p2', x: 50, y: 0, rotire: 0 }] },
      { id: 'f2', stoc: { latime: 600, inaltime: 400, grosime: 18 }, instante: [{ id: 'i3', piesa: 'p1', x: 0, y: 0, rotire: 90 }] },
    ],
  };
  const d = incarca(doc);
  if (!d.ok) assert.fail(d.motiv);
  const l = locuriPlansa(d.doc, 0);
  assert.equal(l.length, 1, 'cercul nu e un loc de judecat');
  const x = l[0]!;
  assert.equal(x.slot, 'p1/r');
  assert.equal(x.fel, 'relief');
  assert.equal(x.piesa, 'p1');
  assert.equal(x.nod, 'r');
  assert.equal(x.matrice.a, 2);
  assert.equal(x.s, 2);
  assert.ok(x.id.length > 0);
  assert.equal(locuriPlansa(d.doc, 1).length, 1, 'a doua foaie are instanța ei');
});

test('cheia măștii de pe planșă: câmpul, scara și frezele de calcul; nu numărul T și nu instanțele', async () => {
  const { cheieMasca, cheiePlansa } = await import('../../src/app/inaccesibilPlansaCalcul.ts');
  type X = Parameters<typeof cheieMasca>[0];
  const bila = { fel: 'bila', raza: 3 } as unknown as X['freze'][number];
  const x = { r: { slot: 'p1/n1' }, ori: 1, s: 1, cheie: 'model:a', freze: [bila], vazute: [{ numar: 2, diametru: 6, forma: 'bila' }] } as unknown as X;
  const k = cheieMasca(x);
  assert.equal(cheieMasca({ ...x, ori: 3, vazute: [{ numar: 7, diametru: 6, forma: 'bila' }] } as X), k, 'alt T, altă instanță: aceeași mască');
  assert.notEqual(cheieMasca({ ...x, s: 2 } as X), k, 'altă scară');
  assert.notEqual(cheieMasca({ ...x, freze: [{ ...bila, raza: 10 }] } as X), k, 'altă freză');
  assert.notEqual(cheieMasca({ ...x, cheie: 'model:b' } as X), k, 'alt câmp');
  assert.notEqual(cheiePlansa([x]), cheiePlansa([{ ...x, r: { slot: 'p2/n1' } } as unknown as X]), 'alt loc');
});
