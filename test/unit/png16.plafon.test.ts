/**
 * Mărimea PNG-ului pe 16 biți, verificată din antet înaintea desfacerii (felia 3.By): un fișier care se anunță mai mare decât un
 * relief (8 192 pe latură) se refuză fără să se desfacă nimic, iar unul al cărui IDAT se desface peste cât cere antetul (o bombă
 * zlib) se oprește.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { REFUZ } from '../../src/app/refuzRelief.ts';
import { roImport } from '../../src/i18n/import.ro.ts';
import { enImport } from '../../src/i18n/import.en.ts';
import { crc32, deflateSync } from 'node:zlib';
import './limbi.ts';
import { citestePng } from '../../src/relief/png16.ts';
import { reliefInBazin } from '../../src/jobs/bazinRelief.ts';
import { raspundeRelief } from '../../src/jobs/calculRelief.ts';
import { gri, reliefDinPixeli } from '../../src/relief/imagine.ts';
import { hartaDinText } from '../../src/relief/harta.ts';
import { daleDinHarta, grilaDinDale } from '../../src/relief/strat.ts';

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
const verdict = (r: { ok: boolean; cod?: string; detaliu?: string }) => ({ ok: r.ok, ...(r.ok ? {} : { cod: r.cod, ...(r.detaliu === undefined ? {} : { detaliu: r.detaliu }) }) });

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

test('un al doilea IHDR se refuză (un PNG are unul singur), înaintea desfacerii', async () => {
  for (const al2lea of [ihdr(100_000, 100_000), ihdr(1, 1)]) {
    const o = png([ihdr(1, 1), al2lea], Buffer.from([0, 0, 0]));
    const { r, n } = await numaraDesfacerile(() => citestePng(o, { laturaMaxima: LATURA }));
    assert.deepEqual(r, { eroare: 'stricat' });
    assert.equal(n, 0);
    assert.deepEqual(await cere(o), { ok: false, cod: 'imagine-citire', detaliu: 'png: stricat' });
  }
});

/** Primul IHDR întrețesut nu trece nici de verificarea din antet: fișierul nu se citește întreg. */
test('un PNG cu antetul întrețesut se refuză din primii octeți', async () => {
  const cap = Buffer.from(ihdr(1, 1));
  cap[8 + 12] = 1;
  cap.writeUInt32BE(crc32(cap.subarray(4, 8 + 13)) >>> 0, 8 + 13);
  const o = png([cap, ihdr(LATURA, LATURA, 6)], Buffer.from([0])) as Uint8Array<ArrayBuffer>;
  assert.deepEqual(await direct(new Blobul(o, undefined, false)), { ok: false, cod: 'png-intretesut' });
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
  assert.deepEqual(await citestePng(cu(199_998)), { eroare: 'prea-multe-blocuri' });
  assert.deepEqual(await cere(cu(199_998) as Uint8Array<ArrayBuffer>), { ok: false, cod: 'png-blocuri' });
});

/** Un Blob care spune altă mărime (fără să o aloce) și, la nevoie, nu se lasă citit întreg. */
class Blobul extends Blob {
  private readonly spusa: number | undefined;
  private readonly intreg: boolean;
  constructor(o: Uint8Array<ArrayBuffer>, spusa?: number, intreg = true) { super([o]); this.spusa = spusa; this.intreg = intreg; }
  override get size(): number { return this.spusa ?? super.size; }
  override arrayBuffer(): Promise<ArrayBuffer> { return this.intreg ? super.arrayBuffer() : Promise.reject(new Error('citit întreg')); }
}
const direct = async (imagine: Blob) => verdict((await raspundeRelief({ tip: 'din-imagine', imagine, optiuni: { sursa: 'l', sigma: 0, inaltime: 5, baza: 0, albSus: true }, scara: { dpi: 96 } })).raspuns as { ok: boolean; cod?: string; detaliu?: string });

test('un fișier de imagine peste 400 MiB nu se citește; chiar 400 MiB, da', async () => {
  const o = png([ihdr(1, 1)], Buffer.from([0, 0, 0])) as Uint8Array<ArrayBuffer>, MIB = 1 << 20;
  assert.deepEqual(await direct(new Blobul(o, 400 * MIB)), { ok: true });
  assert.deepEqual(await direct(new Blobul(o, 400 * MIB + 1, false)), { ok: false, cod: 'fisier-mare', detaliu: '401 MiB' });
});

test('canalele se judecă din antet, înaintea citirii întregului fișier', async () => {
  const o = png([ihdr(LATURA, LATURA, 6)], Buffer.from([0])) as Uint8Array<ArrayBuffer>;
  assert.deepEqual(await direct(new Blobul(o, undefined, false)), { ok: false, cod: 'png-canale', detaliu: '8192 × 8192' });
});

/** Filtrele PNG, aplicate pe rânduri (din specificație), câte unul pe rând: 0–4 pe rând, în ordine. */
function filtrat(randuri: readonly (readonly number[])[], bpp: number): Buffer {
  const out: number[] = [];
  randuri.forEach((r, y) => {
    const sus = randuri[y - 1] ?? r.map(() => 0), f = (y + 1) % 5;
    out.push(f);
    r.forEach((v, x) => {
      const a = x >= bpp ? r[x - bpp]! : 0, b = sus[x]!, c = x >= bpp ? sus[x - bpp]! : 0;
      const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
      const pred = f === 1 ? a : f === 2 ? b : f === 3 ? (a + b) >> 1 : f === 4 ? (pa <= pb && pa <= pc ? a : pb <= pc ? b : c) : 0;
      out.push((v - pred) & 255);
    });
  });
  return Buffer.from(out);
}

/** Eșantioanele pe 16 biți, pe hârtie: `es(x, y, c)`; PNG-ul și pixelii lui (la 0 … 255, pe hârtie). */
function culoare(tip: 2 | 4 | 6, w: number, h: number): { o: Uint8Array<ArrayBuffer>; rgba: Float64Array } {
  const can = tip === 2 ? 3 : tip === 4 ? 2 : 4;
  const es = (x: number, y: number, c: number): number => (x * 9001 + y * 17011 + c * 23029 + x * y * 313 + 4999) % 65536;
  const randuri = Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => Array.from({ length: can }, (_, c) => { const v = es(x, y, c); return [v >> 8, v & 255]; })).flat(2));
  const rgba = new Float64Array(4 * w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const s = (c: number): number => es(x, y, c) * 255 / 65535, k = 4 * (y * w + x);
      rgba[k] = s(0); rgba[k + 1] = tip === 4 ? s(0) : s(1); rgba[k + 2] = tip === 4 ? s(0) : s(2);
      rgba[k + 3] = tip === 4 ? s(1) : tip === 6 ? s(3) : 255;
    }
  }
  return { o: png([ihdr(w, h, tip)], filtrat(randuri, 2 * can)) as Uint8Array<ArrayBuffer>, rgba };
}

test('RGB, gri cu alfa și RGBA pe 16 biți, cu filtre amestecate: fiecare sursă a reliefului, ca din pixelii de pe hârtie', async () => {
  const w = 7, h = 11;
  for (const tip of [2, 4, 6] as const) {
    const { o, rgba } = culoare(tip, w, h);
    const p = await citestePng(o);
    if ('eroare' in p) assert.fail(p.eroare);
    for (const sursa of ['l', 'r', 'g', 'b'] as const) {
      assert.deepEqual(p.gri(sursa), gri(rgba, w, h, sursa), `${tip} ${sursa}`);
      const cererea = { tip: 'din-imagine', optiuni: { sursa, sigma: 0, inaltime: 5, baza: 0, albSus: true }, scara: { dpi: 96 } } as const;
      const din = await reliefInBazin({ ...cererea, imagine: new Blob([o]) });
      const asteptat = await reliefInBazin({ ...cererea, imagine: { latime: w, inaltime: h, rgba } });
      if (!din.ok || din.tip !== 'din-imagine' || !asteptat.ok || asteptat.tip !== 'din-imagine') assert.fail(`${tip} ${sursa}`);
      assert.equal(din.harta, asteptat.harta, `${tip} ${sursa}`);
      // Față de calculul pur, fără drumul cererii: sursa cerută chiar e cea folosită.
      const z = reliefDinPixeli(rgba, w, h, cererea.optiuni), d = daleDinHarta(hartaDinText(din.harta)!, (a) => din.octeti[a]);
      if (!d.ok) assert.fail('dale');
      grilaDinDale(w, h, d.dale).forEach((v, k) => {
        const a = z[k]!; // golul (alfa sub jumătate) rămâne gol
        assert.ok(a !== a ? v !== v : Math.abs(v - a) < 1e-3, `${tip} ${sursa} [${k}]: ${v} față de ${a}`);
      });
    }
  }
});

test('un IDAT scurt (zlib întreg, dar cu prea puține rânduri) se refuză', async () => {
  assert.deepEqual(await citestePng(png([ihdr(2, 3)], Buffer.alloc(2 * 5))), { eroare: 'stricat' });
  assert.ok(!('eroare' in await citestePng(png([ihdr(2, 3)], Buffer.alloc(3 * 5)))));
});

test('un PNG întrețesut peste plafonul desfăcut spune întâi că e întrețesut, ca înainte', async () => {
  const cap = Buffer.from(ihdr(LATURA, LATURA, 6));
  cap[8 + 12] = 1; // octetul de întrețesere al IHDR
  const d = cap.subarray(4, 8 + 13);
  cap.writeUInt32BE(crc32(d) >>> 0, 8 + 13);
  assert.deepEqual(await cere(png([cap], Buffer.from([0]))), { ok: false, cod: 'png-intretesut' });
});

test('textul unui PNG: se ține doar `cncvs2-relief`, cel mult 4 096 de octeți; restul blocurilor nu se decodează', async () => {
  const t = (k: string, v: Buffer): Buffer => bloc('tEXt', Buffer.concat([Buffer.from(`${k}\0`, 'latin1'), v]));
  const cu = (...caps: Buffer[]) => citestePng(png([ihdr(1, 1), ...caps], Buffer.from([0, 0, 0])));
  const r = await cu(t('altul', Buffer.alloc(8 * 1024 * 1024, 0x61)), t('cncvs2-relief', Buffer.from('{"v":1}')));
  assert.ok(!('eroare' in r));
  assert.deepEqual(r.text, { 'cncvs2-relief': '{"v":1}' });
  const mare = await cu(t('cncvs2-relief', Buffer.alloc(4097, 0x61)));
  assert.ok(!('eroare' in mare));
  assert.deepEqual(mare.text, {});
  // O cheie mai lungă, care doar începe la fel, nu se citește.
  const alta = await cu(t('cncvs2-relief-vechi', Buffer.from('{"v":1}')));
  assert.ok(!('eroare' in alta));
  assert.deepEqual(alta.text, {});
  const plin = await cu(t('cncvs2-relief', Buffer.alloc(4096, 0x61)));
  assert.ok(!('eroare' in plin));
  assert.equal(plin.text['cncvs2-relief']!.length, 4096);
});

test('PNG întrețesut pe 16 biți: textul lui, în ambele limbi', () => {
  assert.equal(roImport['import.relief.refuz.png-intretesut'], 'Un PNG pe 16 biți întrețesut nu se poate citi ca relief; salvează-l neîntrețesut.');
  assert.equal(enImport['import.relief.refuz.png-intretesut'], 'An interlaced 16-bit PNG cannot be read as a relief; save it without interlacing.');
});

test('refuzurile reliefului: fiecare cod are textul lui', () => {
  assert.equal(REFUZ['png-intretesut'], 'import.relief.refuz.png-intretesut');
  assert.equal(REFUZ['png-canale'], 'import.relief.refuz.png-canale');
  assert.equal(REFUZ['png-blocuri'], 'import.relief.refuz.png-blocuri');
});
