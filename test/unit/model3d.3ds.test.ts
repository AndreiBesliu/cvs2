import { test } from 'node:test';
import assert from 'node:assert/strict';
import { citeste3ds } from '../../src/model3d/model3ds.ts';
import { cheieRefuzCitire, formatModel } from '../../src/app/citireModel.ts';
import { esteModel } from '../../src/io/formatImport.ts';
import { raspundeModel } from '../../src/jobs/calculModel.ts';
import { roImport } from '../../src/i18n/import.ro.ts';
import { enImport } from '../../src/i18n/import.en.ts';

/**
 * Cititorul 3DS (ADR 0350 §5, felia 20.1↑i-1), pe fișiere scrise aici, bucată cu bucată, cu valorile pe hârtie: bucățile
 * (id-ul pe 2 octeți, lungimea pe 4, cu antetul de 6), obiectele cu plasa lor (vârfurile, fețele cu steagul), lumina și
 * camera sărite, numărate, cadrul de animație ignorat; refuzurile cu motiv. Corpusul, cu al doilea cititor, e în
 * `model3d.corpus.test.ts`.
 */
const u16 = (v: number): number[] => [v & 0xff, (v >> 8) & 0xff];
const u32 = (v: number): number[] => [v & 0xff, (v >> 8) & 0xff, (v >> 16) & 0xff, (v >>> 24) & 0xff];
const f32 = (v: number): number[] => { const b = new Uint8Array(4); new DataView(b.buffer).setFloat32(0, v, true); return [...b]; };
const bucata = (id: number, ...parti: number[][]): number[] => { const c = parti.flat(); return [...u16(id), ...u32(6 + c.length), ...c]; };
const text = (s: string): number[] => [...new TextEncoder().encode(s), 0];
const varfuri = (p: number[][]): number[] => bucata(0x4110, u16(p.length), p.flat().flatMap(f32));
const fete = (f: number[][], ...sub: number[][]): number[] => bucata(0x4120, u16(f.length), f.flatMap((t) => [...u16(t[0]!), ...u16(t[1]!), ...u16(t[2]!), ...u16(7)]), ...sub);
const obiect = (nume: string, ...sub: number[][]): number[] => bucata(0x4000, text(nume), ...sub);
const fisier = (...editor: number[][]): Uint8Array => new Uint8Array(bucata(0x4d4d, bucata(0x0002, u32(3)), bucata(0x3d3d, bucata(0x3d3e, u32(3)), ...editor)));

/** Două obiecte, iar plasa primului spune o lungime care trece în al doilea: o bucată mai lungă decât locul ei. */
function interioaraPreaLunga(): Uint8Array {
  const o = fisier(obiect('t', bucata(0x4100, varfuri(P_TETRA), fete(F_TETRA))), obiect('u', bucata(0x4100, varfuri(P_TETRA), fete(F_TETRA))));
  const d = new DataView(o.buffer);
  for (let p = 0; p + 6 <= o.length; p++) {
    if (d.getUint16(p, true) === 0x4100) { d.setUint32(p + 2, d.getUint32(p + 2, true) + 10, true); return o; }
  }
  throw new Error('plasa lipsește');
}

const P_TETRA = [[0, 0, 0], [4, 0, 0], [0, 3, 0], [0, 0, 2]];
const F_TETRA = [[0, 2, 1], [0, 1, 3], [0, 3, 2], [1, 2, 3]];

test('3DS: tetraedrul, cu materialul pe fețe, o lumină și o cameră (sărite, numărate) și cadrul de animație ignorat', () => {
  const o = fisier(
    bucata(0x0100, f32(1)),
    obiect('tetra', bucata(0x4100, varfuri(P_TETRA), bucata(0x4160, Array.from({ length: 12 }, (_, k) => f32(k % 4 === 0 ? 1 : 0)).flat()),
      fete(F_TETRA, bucata(0x4130, text('lemn'), u16(1), u16(0))))),
    obiect('lampa', bucata(0x4600, f32(1), f32(2), f32(3))),
    obiect('ochi', bucata(0x4700, ...Array.from({ length: 8 }, () => f32(0)))),
  );
  const cadru = bucata(0xb000, bucata(0xb00a, u16(5)));
  const tot = new Uint8Array([...o, ...cadru]);
  // Lungimea bucății principale cuprinde doar editorul; cadrul e după ea, în afara ei: se ignoră.
  const r = citeste3ds(tot);
  assert.ok(r.ok, JSON.stringify(r));
  assert.equal(r.fel, '3ds');
  assert.equal(r.sarite, 2);
  assert.equal(r.scoase, 0);
  assert.deepEqual([...r.T], F_TETRA.flatMap((t) => t.flatMap((k) => P_TETRA[k]!)));
});

test('3DS: două obiecte cu plasa lor dau triunghiurile amândurora, în ordinea din fișier; un triunghi fără arie se scoate', () => {
  const o = fisier(
    obiect('a', bucata(0x4100, varfuri([[0, 0, 0], [1, 0, 0], [0, 1, 0]]), fete([[0, 1, 2], [0, 0, 1]]))),
    obiect('b', bucata(0x4100, varfuri([[5, 5, 5], [6, 5, 5], [5, 6, 5]]), fete([[2, 1, 0]]))),
  );
  const r = citeste3ds(o);
  assert.ok(r.ok);
  assert.equal(r.scoase, 1);
  assert.deepEqual([...r.T], [0, 0, 0, 1, 0, 0, 0, 1, 0, 5, 6, 5, 6, 5, 5, 5, 5, 5]);
});

test('3DS: refuzuri — alt început, o bucată mai lungă decât fișierul, un indice de vârf prea mare, o listă de vârfuri trunchiată, plasa fără fețe, nimic', () => {
  const bun = fisier(obiect('t', bucata(0x4100, varfuri(P_TETRA), fete(F_TETRA))));
  const altInceput = new Uint8Array(bun); altInceput[0] = 0x4c;
  const preaLunga = new Uint8Array(bun); preaLunga[2] = 0xff;
  const cazuri: Array<[Uint8Array, string]> = [
    [altInceput, 'format'],
    [preaLunga, 'format'],
    [bun.subarray(0, bun.length - 3), 'format'],
    [fisier(obiect('t', bucata(0x4100, varfuri(P_TETRA), fete([[0, 1, 4]])))), 'format'],
    [fisier(obiect('t', bucata(0x4100, bucata(0x4110, u16(4), f32(0), f32(0))))), 'format'],
    [fisier(obiect('t', bucata(0x4100, varfuri(P_TETRA)))), 'fara-triunghiuri'],
    // Lista spune patru vârfuri, dar are doar două, iar fețele vin imediat după ea: nu se citesc vârfuri din fețe.
    [fisier(obiect('t', bucata(0x4100, bucata(0x4110, u16(4), P_TETRA.slice(0, 2).flat().flatMap(f32)), fete([[0, 1, 0]])))), 'format'],
    [interioaraPreaLunga(), 'format'],
    [fisier(), 'fara-triunghiuri'],
    [new Uint8Array([0x4d, 0x4d]), 'format'],
  ];
  for (const [o, motiv] of cazuri) {
    const r = citeste3ds(o);
    assert.ok(!r.ok && r.motiv === motiv, `${motiv}: ${JSON.stringify(r)}`);
  }
});

test('3DS: peste plafonul triunghiurilor, „prea-mare”; la plafon, citit', () => {
  const o = fisier(obiect('t', bucata(0x4100, varfuri(P_TETRA), fete(F_TETRA))));
  const r = citeste3ds(o, { triunghiuriMaxime: 3 });
  assert.ok(!r.ok && r.motiv === 'prea-mare');
  assert.ok(citeste3ds(o, { triunghiuriMaxime: 4 }).ok);
  assert.ok(!citeste3ds(o, { octetiMaximi: o.length - 1 }).ok);
});

test('3DS pe drumul aplicației: după nume și după antet, prin worker, cu textul refuzului lui, în ambele limbi', async () => {
  const o = fisier(obiect('t', bucata(0x4100, varfuri(P_TETRA), fete(F_TETRA))));
  assert.equal(formatModel('vaza.3DS'), '3ds');
  assert.equal(formatModel('fara-extensie', o), '3ds');
  assert.equal(formatModel('vaza.stl', o), '3ds');
  assert.ok(esteModel('vaza.3ds', '') && esteModel('x', 'image/x-3ds') && esteModel('x', 'application/x-3ds'));
  const { raspuns } = await raspundeModel({ tip: 'citeste', format: '3ds', fisier: new Uint8Array(o) });
  assert.ok(raspuns.tip === 'citeste' && raspuns.ok && raspuns.fel === '3ds' && raspuns.triunghiuri === 4);
  const cheie = cheieRefuzCitire('3ds', 'format');
  assert.equal(cheie, 'import.model.refuz.format-3ds');
  assert.match(roImport[cheie], /3DS/);
  assert.match(enImport[cheie], /3DS/);
  assert.equal(roImport['import.model.fel.3ds'], '3DS');
});
