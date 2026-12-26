/**
 * Plafoanele WOFF (felia 3.Bx): un tabel se dezarhivează doar până la mărimea declarată în director, iar mărimea întreagă
 * declarată se judecă înaintea dezarhivării. Sub plafon, fontul despachetat rămâne cel de dinainte.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deflateSync } from 'node:zlib';
import { desfaWoff, PLAFON_WOFF } from '../../src/text/woff.ts';
import { varfMemorie, zerouri } from './ajutor-bombe.ts';

type Tabel = { readonly tag: number; readonly date: Uint8Array; readonly lungime: number };

/** Un WOFF cu tabelele date: `date` e fluxul din fișier, `lungime` cea declarată. */
function woff(tabele: readonly Tabel[]): Uint8Array {
  const n = tabele.length;
  const inceput = 44 + 20 * n;
  const total = tabele.reduce((s, t) => s + t.date.length, inceput);
  const o = new Uint8Array(total), v = new DataView(o.buffer);
  v.setUint32(0, 0x774f4646);
  v.setUint32(4, 0x00010000);
  v.setUint16(12, n);
  v.setUint32(16, 1024);
  let pos = inceput;
  tabele.forEach((t, k) => {
    const r = 44 + 20 * k;
    v.setUint32(r, t.tag);
    v.setUint32(r + 4, pos);
    v.setUint32(r + 8, t.date.length);
    v.setUint32(r + 12, t.lungime);
    o.set(t.date, pos);
    pos += t.date.length;
  });
  return o;
}

test('un tabel care se dezarhivează la mărimea declarată trece; unul mai lung e refuzat, fără să fie dezarhivat întreg', async () => {
  const date = Uint8Array.from({ length: 5000 }, (_, i) => i % 7);
  const bun = await desfaWoff(woff([{ tag: 0x61626364, date: deflateSync(date), lungime: date.length }]));
  assert.deepEqual(bun.slice(28, 28 + 5000), date);
  const bomba = await zerouri(600);
  let mesaj = '';
  const mb = await varfMemorie(() => desfaWoff(woff([{ tag: 0x61626364, date: bomba, lungime: 1_000_000 }])).then(
    () => assert.fail('citit'),
    (e: Error) => { mesaj = e.message; },
  ));
  assert.match(mesaj, /peste 1000000 octeți/);
  assert.ok(mb < 250, `vârful de memorie: ${mb.toFixed(0)} MB`);
});

test('mărimea întreagă declarată peste plafon: refuz înaintea dezarhivării', async () => {
  const mare = await zerouri(PLAFON_WOFF / 2 / (1 << 20));
  const trei = [0, 1, 2].map((k) => ({ tag: k, date: mare, lungime: PLAFON_WOFF / 2 }));
  await assert.rejects(desfaWoff(woff(trei)), /prea mare/);
  const mb = await varfMemorie(() => desfaWoff(woff([...trei, ...trei, ...trei])).catch(() => undefined));
  assert.ok(mb < 100, `vârful de memorie: ${mb.toFixed(0)} MB`);
});

test('lungimi declarate de peste 2 GB (32 de biți cu semn): refuz imediat, fără alocare', async () => {
  const date = deflateSync(new Uint8Array(1000));
  for (const lungime of [2 ** 31 - 3, 2 ** 31, 2 ** 32 - 1, PLAFON_WOFF + 1]) {
    const t = performance.now();
    await assert.rejects(desfaWoff(woff([{ tag: 1, date, lungime }])), /prea mare/, String(lungime));
    assert.ok(performance.now() - t < 1000);
  }
});
