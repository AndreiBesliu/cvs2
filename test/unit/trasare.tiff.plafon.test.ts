/**
 * Plafoanele TIFF (felia 3.Bx): o bandă Deflate se dezarhivează doar cât îi trebuie imaginii, iar mărimile care cer
 * gigaocteți de memorie sunt refuzate cu nume, înainte de alocare.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decodeazaTiff } from '../../src/trasare/tiff.ts';
import { scrieTiff, type Eticheta } from './ajutor-tiff.ts';
import { varfMemorie, zerouri } from './ajutor-bombe.ts';

const etichete = (w: number, h: number, compresie: number, spp = 1, alte: readonly Eticheta[] = []): Eticheta[] => [
  [256, 4, [w]], [257, 4, [h]], [258, 3, [8]], [259, 3, [compresie]], [262, 3, [1]], [277, 3, [spp]], [278, 4, [h]], ...alte,
];
const tiff = (e: Eticheta[], bucata: Uint8Array = new Uint8Array(16), placi = false): Uint8Array => scrieTiff([{ etichete: e, bucati: [bucata], placi }]);

async function refuz(o: Uint8Array): Promise<readonly [string, string]> {
  const r = await decodeazaTiff(o);
  if (r.ok) assert.fail('citit');
  return [r.cod, r.detaliu];
}

test('o bandă Deflate care se dezarhivează în 600 MB pentru 8 × 8 pixeli: aceiași pixeli, fără memoria lor', async () => {
  const bomba = await zerouri(600);
  let r: Awaited<ReturnType<typeof decodeazaTiff>> | undefined;
  const mb = await varfMemorie(async () => { r = await decodeazaTiff(tiff(etichete(8, 8, 8), bomba)); });
  assert.ok(r!.ok);
  assert.deepEqual([r!.latime, r!.inaltime, r!.img.date[0]], [8, 8, 0]);
  assert.ok(mb < 250, `vârful de memorie: ${mb.toFixed(0)} MB`);
});

test('mărimile care cer memorie fără măsură sunt refuzate cu nume', async () => {
  assert.deepEqual(await refuz(tiff(etichete(200_001, 1, 1))), ['nesprijinit', '200001 × 1 pixeli (o latură peste 200000)']);
  assert.deepEqual(await refuz(tiff(etichete(1, 200_001, 1))), ['nesprijinit', '1 × 200001 pixeli (o latură peste 200000)']);
  assert.deepEqual(await refuz(tiff(etichete(8, 8, 1, 17))), ['nesprijinit', 'SamplesPerPixel=17 (peste 16)']);
  assert.deepEqual(await refuz(tiff(etichete(40_000, 25_000, 1, 2))), ['nesprijinit', 'benzi sau plăci de 1908 MB într-un rând (peste 1 GB)']);
  assert.deepEqual(await refuz(tiff(etichete(8, 8, 1, 1, [[322, 4, [300_000]], [323, 4, [8]]]), new Uint8Array(16), true)),
    ['nesprijinit', 'placa 300000 × 8 (o latură peste 200000)']);
});

/** Câte tablouri de cel puțin `prag` octeți se cer cât rulează `f`. */
async function alocariMari(prag: number, f: () => Promise<unknown>): Promise<number> {
  const Orig = globalThis.Uint8Array;
  let mari = 0;
  globalThis.Uint8Array = new Proxy(Orig, {
    construct(tinta, a: unknown[], nou) {
      if (typeof a[0] === 'number' && a[0] >= prag) mari++;
      return Reflect.construct(tinta, a, nou) as object;
    },
  });
  try {
    await f();
  } finally {
    globalThis.Uint8Array = Orig;
  }
  return mari;
}

test('o bandă Deflate mai scurtă decât imaginea: un singur tablou de mărimea ei', async () => {
  const o = tiff(etichete(8192, 8192, 8), await zerouri(0));
  const mari = await alocariMari(64 << 20, async () => assert.ok((await decodeazaTiff(o)).ok));
  assert.equal(mari, 1);
});

test('mai multe benzi ținute deodată (pe planuri sau plăci) au un plafon comun; placa înaltă se taie la imagine', async () => {
  const planuri: Eticheta[] = [[256, 4, [65_536]], [257, 4, [8192]], [258, 3, Array<number>(16).fill(16)], [259, 3, [1]], [262, 3, [1]],
    [277, 3, [16]], [278, 4, [8192]], [284, 3, [2]]];
  const o = scrieTiff([{ etichete: planuri, bucati: Array.from({ length: 16 }, () => new Uint8Array(2)) }]);
  const mari = await alocariMari(64 << 20, async () => assert.deepEqual(await refuz(o), ['nesprijinit', 'benzi sau plăci de 16384 MB într-un rând (peste 1 GB)']));
  assert.equal(mari, 0);
  // O placă de 16 384 × 200 000 (3 GB) pe o imagine de 8 × 8: se desfac doar 8 rânduri.
  const inalta = tiff(etichete(8, 8, 1, 1, [[322, 4, [16_384]], [323, 4, [200_000]]]), new Uint8Array(16_384 * 8).fill(7), true);
  const m2 = await alocariMari(1 << 20, async () => {
    const r = await decodeazaTiff(inalta);
    if (!r.ok) assert.fail(r.detaliu);
    assert.deepEqual([r.latime, r.inaltime, r.img.date[0]], [8, 8, 7]);
  });
  assert.equal(m2, 0);
});
