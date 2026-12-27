/**
 * Plafoanele filtrelor PDF care pot crește mult (felia 3.Bx): LZW și RunLength se opresc la plafonul fluxului cât decodează,
 * nu după ce au scris totul; sub plafon, aceeași ieșire.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { citestePdf } from '../../src/io/pdf.ts';
import { ascii85, asciiHex, DocumentPdf, Flux, lzw, PdfPestePlafon, runLength } from '../../src/io/pdfObiecte.ts';
import { flux, pagina, pdf } from './ajutor-pdf.ts';
import { deflateSync } from 'node:zlib';
import { varfMemorie } from './ajutor-bombe.ts';

/** Un flux LZW: un „a”, apoi codurile abia de definit (șiruri din ce în ce mai lungi), apoi ultimul, de `n` ori. */
function lzwBomba(n: number): Uint8Array {
  const out: number[] = [];
  let acum = 0, biti = 0, latime = 9, urm = 258;
  const scrie = (cod: number): void => {
    acum = (acum << latime) | cod;
    biti += latime;
    while (biti >= 8) {
      out.push((acum >>> (biti - 8)) & 0xff);
      biti -= 8;
    }
    acum &= (1 << biti) - 1;
  };
  const dupa = (): void => {
    if (urm < 4096) urm++;
    if (urm + 1 >= 1 << latime && latime < 12) latime++;
  };
  scrie(256);
  scrie(97);
  for (let c = 258; c < 4096; c++) { scrie(c); dupa(); }
  for (let k = 0; k < n; k++) scrie(4095);
  scrie(257);
  if (biti > 0) out.push((acum << (8 - biti)) & 0xff);
  return Uint8Array.from(out);
}

test('LZW: la plafonul exact iese tot, sub el se refuză', () => {
  const b = lzwBomba(3);
  const tot = lzw(b);
  assert.ok(tot.length > 7_000_000, String(tot.length));
  assert.ok(tot.every((x) => x === 97));
  assert.equal(lzw(b, 1, tot.length).length, tot.length);
  assert.throws(() => lzw(b, 1, tot.length - 1), PdfPestePlafon);
  assert.throws(() => lzw(b, 1, 1000), PdfPestePlafon);
});

test('RunLength: la plafonul exact iese tot, sub el se refuză', () => {
  const b = Uint8Array.from([129, 7, 129, 7, 2, 1, 2, 3, 128]);
  const tot = runLength(b);
  assert.equal(tot.length, 128 + 128 + 3);
  assert.deepEqual(runLength(b, tot.length), tot);
  assert.throws(() => runLength(b, tot.length - 1), PdfPestePlafon);
  assert.throws(() => runLength(b, 100), PdfPestePlafon);
});

/** O pagină al cărei conținut trece prin filtrul dat. */
const cuContinut = (filtru: string, date: Uint8Array): Uint8Array => pdf([
  '<< /Type /Catalog /Pages 2 0 R >>',
  '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
  '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 100 100] /Contents 4 0 R >>',
  flux(`/Filter /${filtru}`, date),
]);

test('PDF cu o bombă LZW sau RunLength de gigaocteți: refuz „plafon / decodare”, fără memoria lor', async () => {
  const lzwMare = lzwBomba(200_000); // ~ 760 MB
  const rl = new Uint8Array(12_000_000).fill(129); // perechi (129, 129): 128 de octeți din 2, ~ 768 MB
  for (const [filtru, date] of [['LZWDecode', lzwMare], ['RunLengthDecode', rl]] as const) {
    let r: Awaited<ReturnType<typeof citestePdf>> | undefined;
    const t = performance.now();
    const mb = await varfMemorie(async () => { r = await citestePdf(cuContinut(filtru, date)); });
    assert.ok(r && !r.ok && r.cod === 'plafon' && r.detaliu === 'decodare', `${filtru}: ${JSON.stringify(r && !r.ok ? r : 'citit')}`);
    assert.ok(mb < 600, `${filtru}: vârful de memorie ${mb.toFixed(0)} MB`);
    assert.ok(performance.now() - t < 20_000, filtru);
  }
});

/** Un filtru care scoate zerouri, urmat de ASCIIHex, care le sare pe toate: ~123 MB de lucru care nu lasă nimic. */
const LANT = '/Filter [/LZWDecode /ASCIIHexDecode]';

/** Ca `lzwBomba`, dar cu zerouri. */
function lzwZerouri(n: number): Uint8Array {
  const b = lzwBomba(n);
  // Al doilea cod e litera: 'a' (97) devine 0, deci tot șirul e din zerouri.
  b[1] = b[1]! & 0x80;
  b[2] = b[2]! & 0x3f;
  return b;
}

const cuContinuturi = (refs: string, forma: Uint8Array, extra = ''): Uint8Array => pdf([
  '<< /Type /Catalog /Pages 2 0 R >>',
  '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
  `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 100 100] /Resources << /XObject << /F 5 0 R >> >> /Contents ${refs} >>`,
  flux('', `${extra}0 0 m 10 10 l S`),
  flux(`/Type /XObject /Subtype /Form /BBox [0 0 100 100] ${LANT}`, forma),
]);

test('fiecare treaptă a filtrelor intră în total: un conținut din multe fluxuri printr-un lanț care nu lasă nimic e refuzat', async () => {
  const z = lzwZerouri(30_000);
  assert.ok(lzw(z).subarray(0, 1000).every((x) => x === 0));
  // Șase fluxuri la fel, fiecare obiectul lui (același flux, pus de mai multe ori, se decodează o singură dată).
  const b = pdf([
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 100 100] /Contents [5 0 R 6 0 R 7 0 R 8 0 R 9 0 R 10 0 R 4 0 R] >>',
    flux('', '0 0 m 10 10 l S'),
    ...Array.from({ length: 6 }, () => flux(LANT, z)),
  ]);
  const r = await citestePdf(b);
  assert.ok(!r.ok && r.cod === 'plafon' && r.detaliu === 'decodare', JSON.stringify(r.ok ? 'citit' : r));
});

test('o formă desenată de multe ori se decodează o dată', async (ctx) => {
  const spion = ctx.mock.method(DocumentPdf.prototype, 'decodeaza');
  const r = await citestePdf(cuContinuturi('4 0 R', lzwZerouri(30_000), '/F Do '.repeat(40)));
  assert.ok(r.ok, JSON.stringify(r.ok ? '' : r));
  // Conținutul paginii și forma.
  assert.equal(spion.mock.callCount(), 2);
});

test('formele refolosite intră în total cât lungimea lor', async () => {
  // O formă de 32 MB de spații (RunLength), desenată de 17 ori: peste 512 MB de interpretat.
  const forma = Uint8Array.from({ length: 2 * 250_000 + 1 }, (_, i) => (i === 500_000 ? 128 : i % 2 === 0 ? 129 : 32));
  const r = await citestePdf(pdf([
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 100 100] /Resources << /XObject << /F 5 0 R >> >> /Contents 4 0 R >>',
    flux('', '/F Do '.repeat(17)),
    flux('/Type /XObject /Subtype /Form /BBox [0 0 100 100] /Filter /RunLengthDecode', forma),
  ]));
  assert.ok(!r.ok && r.cod === 'plafon' && r.detaliu === 'decodare', JSON.stringify(r.ok ? 'citit' : r));
});

test('ASCIIHex și ASCII85 scriu direct în ieșirea cu plafon: peste el se refuză fără să țină toată ieșirea', async () => {
  const hexa = Buffer.from('41'.repeat(1000));
  assert.equal(asciiHex(hexa, 1000).length, 1000);
  assert.throws(() => asciiHex(hexa, 999), PdfPestePlafon);
  const zed = Buffer.alloc(1000, 'z');
  assert.equal(ascii85(zed, 4000).length, 4000);
  assert.throws(() => ascii85(zed, 3999), PdfPestePlafon);
  // 16 milioane de „z” dau 64 MB: ținute într-un tablou de numere ar fi de peste 500 MB.
  const mare = Buffer.alloc(16_000_000, 'z');
  const mb = await varfMemorie(async () => { assert.throws(() => ascii85(mare, 1 << 20), PdfPestePlafon); });
  assert.ok(mb < 100, `${mb} MB`);
});

test('octeții decodați pleacă fără bufferul de lucru al filtrului', async () => {
  // LZW: ieșirea crește dublându-se, deci ar rămâne cu un buffer până la de două ori mai mare.
  const b = lzwBomba(3);
  const doc = await DocumentPdf.deschide(pdf(['<< /Type /Catalog >>', flux('/Filter /LZWDecode', b), flux('', 'abc')]));
  const f = await doc.obiect(2);
  assert.ok(f instanceof Flux);
  const date = await doc.decodeaza(f);
  assert.equal(date.buffer.byteLength, date.length);
  // Un flux fără filtre e o bucată din fișier, care trăiește oricum: nu se copiază.
  const g = await doc.obiect(3);
  assert.ok(g instanceof Flux);
  assert.equal((await doc.decodeaza(g)).buffer, g.date.buffer);
});

test('o formă stricată se numără o dată, oricât e desenată', async () => {
  const numar = async (forma: Buffer): Promise<number | undefined> => {
    const r = await citestePdf(pagina(`${'/F Do '.repeat(3)}0 0 m 10 10 l S`, '/Resources << /XObject << /F 5 0 R >> >>', [forma]));
    assert.ok(r.ok);
    return r.avertismente['fluxuri-stricate'];
  };
  const dict = '/Type /XObject /Subtype /Form /BBox [0 0 72 72] /Filter /FlateDecode';
  const intreg = deflateSync('n '.repeat(10_000));
  // Trunchiată: iese doar începutul. Stricată de tot: nu iese nimic.
  assert.equal(await numar(flux(dict, intreg.subarray(0, intreg.length - 6))), 1);
  assert.equal(await numar(flux(dict, 'nu e zlib')), 1);
  // Același flux trunchiat decodat de două ori (de două ori în /Contents).
  const dublu = await citestePdf(pdf([
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 72 72] /Contents [4 0 R 4 0 R] >>',
    flux('/Filter /FlateDecode', deflateSync(`0 0 m 10 10 l S ${'n '.repeat(10_000)}`).subarray(0, -6)),
  ]));
  assert.ok(dublu.ok);
  assert.equal(dublu.avertismente['fluxuri-stricate'], 1);
  // Același flux trunchiat decodat prin două drumuri: ca formă și ca parte din /Contents.
  const doua = await citestePdf(pdf([
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 72 72] /Resources << /XObject << /F 5 0 R >> >> /Contents [4 0 R 5 0 R] >>',
    flux('', '/F Do'),
    flux(dict, deflateSync(`0 0 m 10 10 l S ${'n '.repeat(10_000)}`).subarray(0, -6)),
  ]));
  assert.ok(doua.ok);
  assert.equal(doua.avertismente['fluxuri-stricate'], 1);
});
