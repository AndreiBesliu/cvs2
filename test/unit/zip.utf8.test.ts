/**
 * Numele cu diacritice dintr-o arhivă (felia 3.Bx): bitul 11 (UTF-8) în antetul local și în director; numele ASCII fără el,
 * deci arhivele de până acum ies octet cu octet la fel. Cititorul arhivelor aplicației citește numele înapoi.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scrieZip } from '../../src/io/scrieZip.ts';

/** Bitul 11 din fiecare antet local și din director, pe intrare. */
function steaguri(z: Uint8Array): { readonly local: number[]; readonly director: number[] } {
  const v = new DataView(z.buffer, z.byteOffset, z.byteLength);
  const local: number[] = [], director: number[] = [];
  for (let o = 0; o + 4 <= z.length;) {
    const s = v.getUint32(o, true);
    if (s === 0x04034b50) {
      local.push(v.getUint16(o + 6, true));
      o += 30 + v.getUint16(o + 26, true) + v.getUint32(o + 18, true);
    } else if (s === 0x02014b50) {
      director.push(v.getUint16(o + 8, true));
      o += 46 + v.getUint16(o + 28, true);
    } else break;
  }
  return { local, director };
}

test('numele cu diacritice au bitul 11, cele ASCII nu', () => {
  const r = scrieZip([
    { nume: 'TAIERE.svg', octeti: Uint8Array.of(1, 2) },
    { nume: 'Gravură-șanț.dxf', octeti: Uint8Array.of(3) },
    { nume: 'F2/~a', octeti: new Uint8Array(0) },
  ]);
  assert.ok(r.ok);
  assert.deepEqual(steaguri(r.octeti), { local: [0, 0x0800, 0], director: [0, 0x0800, 0] });
});
