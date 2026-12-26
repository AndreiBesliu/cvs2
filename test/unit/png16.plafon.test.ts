/**
 * Mărimea PNG-ului pe 16 biți, verificată din antet înaintea desfacerii (felia 3.By): un fișier care se anunță mai mare decât un
 * relief (8 192 pe latură) se refuză fără să se desfacă nimic, iar unul al cărui IDAT se desface peste cât cere antetul (o bombă
 * zlib) se oprește.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crc32, deflateSync } from 'node:zlib';
import './limbi.ts';
import { citestePng } from '../../src/relief/png16.ts';
import { reliefInBazin } from '../../src/jobs/bazinRelief.ts';

const SEMN = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const bloc = (tip: string, d: Buffer): Buffer => {
  const t = Buffer.from(tip, 'latin1'), n = Buffer.alloc(4), c = Buffer.alloc(4);
  n.writeUInt32BE(d.length);
  c.writeUInt32BE(crc32(Buffer.concat([t, d])) >>> 0);
  return Buffer.concat([n, t, d, c]);
};
const ihdr = (w: number, h: number, tip = 0): Buffer => {
  const d = Buffer.alloc(13);
  d.writeUInt32BE(w, 0); d.writeUInt32BE(h, 4); d[8] = 16; d[9] = tip;
  return bloc('IHDR', d);
};
const png = (caps: Buffer[], brut: Buffer): Uint8Array<ArrayBuffer> =>
  new Uint8Array(Buffer.concat([SEMN, ...caps, bloc('IDAT', deflateSync(brut)), bloc('IEND', Buffer.alloc(0))]));
const LATURA = 8192;

/** De câte ori s-a desfăcut ceva. */
async function numaraDesfacerile<T>(f: () => Promise<T>): Promise<{ r: T; n: number }> {
  const vechi = globalThis.DecompressionStream;
  let n = 0;
  globalThis.DecompressionStream = class extends vechi { constructor(a: CompressionFormat) { super(a); n++; } } as typeof vechi;
  try { return { r: await f(), n }; } finally { globalThis.DecompressionStream = vechi; }
}

/** Doar verdictul (un răspuns întreg, cu dalele lui, ar umple memoria în diferența unei aserțiuni căzute). */
const cere = async (o: Uint8Array<ArrayBuffer>) => verdict(await reliefInBazin({ tip: 'din-imagine', imagine: new Blob([o]), optiuni: { sursa: 'l', sigma: 0, inaltime: 5, baza: 0, albSus: true }, scara: { dpi: 96 } }));
const verdict = (r: { ok: boolean; cod?: string; detaliu?: string }) => ({ ok: r.ok, ...(r.ok ? {} : { cod: r.cod, detaliu: r.detaliu }) });

test('un PNG care se anunță prea lat se refuză din antet, fără să se desfacă nimic', async () => {
  for (const [w, h] of [[LATURA + 1, 1], [1, LATURA + 1], [100_000, 100_000]] as const) {
    const { r, n } = await numaraDesfacerile(() => cere(png([ihdr(w, h)], Buffer.from([0, 0, 0]))));
    assert.deepEqual(r, { ok: false, cod: 'prea-mare', detaliu: `${w} × ${h}` });
    assert.equal(n, 0, `${w} × ${h}`);
  }
});

test('chiar la latura maximă se importă', async () => {
  const brut = Buffer.alloc(1 + 2 * LATURA);
  for (let x = 0; x < LATURA; x++) brut.writeUInt16BE((x * 7) % 65536, 1 + 2 * x);
  const o = png([ihdr(LATURA, 1)], brut);
  const p = await citestePng(o, { laturaMaxima: LATURA });
  if ('eroare' in p) assert.fail(p.eroare);
  assert.equal(p.latime, LATURA);
  assert.equal(Math.round(p.rgba[4 * 5]! * 65535 / 255), 35);
});

test('un al doilea IHDR mare nu trece de antetul mic: se refuză înaintea desfacerii', async () => {
  const o = png([ihdr(1, 1), ihdr(100_000, 100_000)], Buffer.from([0, 0, 0]));
  const { r, n } = await numaraDesfacerile(() => citestePng(o, { laturaMaxima: LATURA }));
  assert.deepEqual(r, { eroare: 'prea-mare', latime: 100_000, inaltime: 100_000 });
  assert.equal(n, 0);
  assert.deepEqual(await cere(o), { ok: false, cod: 'prea-mare', detaliu: '100000 × 100000' });
});

test('un antet mare se refuză din primii octeți, chiar dacă un al doilea IHDR ar fi mic', async () => {
  assert.deepEqual(await cere(png([ihdr(100_000, 1), ihdr(1, 1)], Buffer.from([0, 0, 0]))), { ok: false, cod: 'prea-mare', detaliu: '100000 × 1' });
});

test('bomba zlib: un IDAT care dă mult peste cât cere antetul se refuză; un surplus mic se ignoră, ca până acum', async () => {
  const bomba = png([ihdr(1, 1)], Buffer.alloc(64 * 1024 * 1024));
  assert.ok(bomba.length < 100_000);
  assert.deepEqual(await citestePng(bomba, { laturaMaxima: LATURA }), { eroare: 'stricat' });
  assert.deepEqual(await citestePng(bomba), { eroare: 'stricat' });
  const surplus = await citestePng(png([ihdr(1, 1)], Buffer.concat([Buffer.from([0, 0, 1]), Buffer.alloc(1000)])));
  assert.ok(!('eroare' in surplus));
});

/** Cel mai lung `Float64Array` făcut cât ține `f`. */
async function celMaiLung<T>(f: () => Promise<T>): Promise<{ r: T; n: number }> {
  const vechi = globalThis.Float64Array;
  let n = 0;
  globalThis.Float64Array = class extends vechi {
    constructor(...a: unknown[]) { super(...(a as [number])); n = Math.max(n, this.length); }
  } as unknown as Float64ArrayConstructor;
  try { return { r: await f(), n }; } finally { globalThis.Float64Array = vechi; }
}

test('relieful dintr-un PNG pe 16 biți nu face un RGBA întreg în virgulă mobilă', async () => {
  const w = 64, h = 64, brut = Buffer.alloc(h * (1 + 8 * w));
  for (let k = 0; k < brut.length; k++) brut[k] = k % (1 + 8 * w) === 0 ? k % 5 : (k * 37) & 255;
  const { r, n } = await celMaiLung(() => cere(png([ihdr(w, h, 6)], brut)));
  assert.deepEqual(r, { ok: true });
  assert.ok(n < 4 * w * h, `un Float64Array de ${n}`);
});

test('plafonul octeților desfăcuți: implicit 8192 × (8192 × 6 + 1); peste el, fără desfacere, cu motivul lui', async () => {
  for (const [w, h] of [[LATURA, 6145], [LATURA, LATURA]] as const) {
    const { r, n } = await numaraDesfacerile(() => cere(png([ihdr(w, h, 6)], Buffer.from([0]))));
    assert.deepEqual(r, { ok: false, cod: 'png-canale', detaliu: `${w} × ${h}` });
    assert.equal(n, 0);
  }
  // La margine: 2 × 2 RGBA16 înseamnă 2 · 17 = 34 de octeți desfăcuți.
  const mic = png([ihdr(2, 2, 6)], Buffer.alloc(34));
  assert.ok(!('eroare' in await citestePng(mic, { octetiDesfacuti: 34 })));
  assert.deepEqual(await citestePng(mic, { octetiDesfacuti: 33 }), { eroare: 'prea-multi-octeti', latime: 2, inaltime: 2 });
});

test('plafonul blocurilor: un PNG cu peste 200 000 de blocuri se refuză', async () => {
  const gol = bloc('IDAT', Buffer.alloc(0));
  const cu = (k: number): Uint8Array => png([ihdr(1, 1), Buffer.concat(Array<Buffer>(k).fill(gol))], Buffer.from([0, 0, 0]));
  // IHDR, k blocuri goale, IDAT-ul cu date și IEND: k + 3.
  assert.ok(!('eroare' in await citestePng(cu(199_997))));
  assert.deepEqual(await citestePng(cu(199_998)), { eroare: 'stricat' });
});

test('un fișier de imagine peste 400 MiB nu se citește', async () => {
  const mib = new Uint8Array(1 << 20), mare = new Blob([...Array<Uint8Array<ArrayBuffer>>(400).fill(mib), new Uint8Array(1)]);
  const r = await reliefInBazin({ tip: 'din-imagine', imagine: mare, optiuni: { sursa: 'l', sigma: 0, inaltime: 5, baza: 0, albSus: true }, scara: { dpi: 96 } });
  assert.deepEqual(verdict(r), { ok: false, cod: 'fisier-mare', detaliu: '400 MB' });
});
