/**
 * Regula bugetului PDF (felia 3.Bx-4, ADR 0157): orice lucru pe care parserul îl face sau îl ține costă, iar ce un fișier
 * real nu face are un plafon mic. Numărat pe unități și pe octeți, nu pe ceas.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deflateSync } from 'node:zlib';
import { citestePdf } from '../../src/io/pdf.ts';
import { ascii85, Cititor, COST_PDF, DocumentPdf, Flux, Lexer, PdfPestePlafon, PLAFON_STRUCTURA } from '../../src/io/pdfObiecte.ts';
import { citesteEps } from '../../src/io/eps.ts';
import { B, flux, pagina, pdf } from './ajutor-pdf.ts';
import { varfMemorie } from './ajutor-bombe.ts';

const LINIE = '0 0 m 10 10 l S';
const verdict = async (b: Buffer): Promise<string> => {
  const r = await citestePdf(b);
  return r.ok ? 'ok' : `${r.cod} ${r.detaliu ?? ''}`.trim();
};
/** O pagină cu conținutul comprimat. */
const comprimata = (continut: string): Buffer => pdf([
  '<< /Type /Catalog /Pages 2 0 R >>',
  '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
  '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 72 72] /Contents 4 0 R >>',
  flux('/Filter /FlateDecode', deflateSync(continut)),
]);

/* ── Costurile ─────────────────────────────────────────────────────────────────────────────────────────────────────── */

test('lexerul plătește fiecare jeton și fiecare octet parcurs; un element ținut plătește în plus', () => {
  let u = 0;
  const buget = { consuma: (x: number): void => { u += x; } };
  const text = '  % un comentariu\n123 /Nume (sir) <41> cuvant [';
  const lex = new Lexer(B(text), 0, buget);
  let jetoane = 0;
  while (lex.jeton() !== null) jetoane++;
  // Și citirea care găsește capătul se plătește.
  assert.equal(jetoane, 6);
  assert.equal(u, COST_PDF.jeton * 7 + text.length);
  assert.equal(COST_PDF.jeton, 16);
  u = 0;
  const tablou = '[1 2 3] <</A 1 /B 2>>';
  const c = new Cititor(new Lexer(B(tablou), 0, buget), false);
  c.valoare();
  c.valoare();
  assert.equal(u, COST_PDF.jeton * 11 + tablou.length + COST_PDF.element * 5);
  assert.equal(COST_PDF.element, 64);
});

test('o treaptă de filtru și un flux decodat costă și goale', async () => {
  const doc = await DocumentPdf.deschide(pdf(['<< /Type /Catalog >>', flux('/Filter [/AHx /AHx /AHx]', ''), flux('', '')]));
  const octeti = async (n: number): Promise<number> => {
    const f = await doc.obiect(n);
    assert.ok(f instanceof Flux);
    let k = 0;
    try {
      for (; k < 1_000_000; k++) await doc.decodeaza(f);
    } catch (e) {
      assert.ok(e instanceof PdfPestePlafon);
    }
    return k;
  };
  const trei = await octeti(2);
  // Trei trepte goale: cam 512 MB / (3 × 4096).
  assert.ok(trei <= 45_000 && trei > 40_000, String(trei));
});

test('lanțul de filtre are cel mult 8 trepte', async () => {
  const cu = (n: number): Buffer => pdf([
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 72 72] /Contents [4 0 R 5 0 R] >>',
    flux(`/Filter [${'/AHx '.repeat(n)}]`, ''),
    flux('', LINIE),
  ]);
  assert.equal(await verdict(cu(PLAFON_STRUCTURA.filtre)), 'ok');
  assert.equal(await verdict(cu(9)), 'plafon structura');
});

/* ── Structurile ───────────────────────────────────────────────────────────────────────────────────────────────────── */

test('operanzii unui operator și elementele unui tablou au plafon', async () => {
  assert.equal(await verdict(comprimata(`${'() '.repeat(10_000)}n ${LINIE}`)), 'ok');
  assert.equal(await verdict(comprimata(`${'() '.repeat(10_001)}n ${LINIE}`)), 'plafon structura');
  assert.equal(await verdict(comprimata(`[${'0 '.repeat(100_000)}] TJ ${LINIE}`)), 'ok');
  assert.equal(await verdict(comprimata(`[${'0 '.repeat(100_001)}] TJ ${LINIE}`)), 'plafon structura');
  assert.equal(await verdict(comprimata(`<<${Array.from({ length: 100_001 }, (_, i) => `/k${i} 0`).join(' ')}>> BDC EMC ${LINIE}`)), 'plafon structura');
});

test('un jeton (nume, șir, șir hex, cuvânt, număr) are cel mult 1 MB', async () => {
  const M = PLAFON_STRUCTURA.jeton;
  const jetoane: ReadonlyArray<(n: number) => string> = [
    (n) => `/${'a'.repeat(n)}`, (n) => `/${'a'.repeat(n - 1)}#41`, (n) => `(${'a'.repeat(n)})`, (n) => `<${'41'.repeat(n)}>`,
    (n) => 'a'.repeat(n), (n) => '1'.repeat(n),
  ];
  for (const [k, j] of jetoane.entries()) {
    const peste = k === 1 ? M + 8 : M + 1;
    assert.equal(await verdict(comprimata(`${j(k === 1 ? M - 8 : M)} n ${LINIE}`)), 'ok', String(k));
    assert.equal(await verdict(comprimata(`${j(peste)} n ${LINIE}`)), 'plafon structura', String(k));
  }
});

test('EPS: un jeton are cel mult 1 MB', () => {
  const eps = (corp: string): Uint8Array => B(`%!PS-Adobe-3.0 EPSF-3.0\n%%BoundingBox: 0 0 100 100\n%%EndComments\n${corp}\n0 0 moveto 10 0 lineto stroke\nshowpage\n%%EOF\n`);
  const M = PLAFON_STRUCTURA.jeton;
  for (const j of [(n: number) => `(${'a'.repeat(n)}) pop`, (n: number) => `<${'41'.repeat(n)}> pop`, (n: number) => `/${'a'.repeat(n)} pop`]) {
    assert.ok(citesteEps(eps(j(M))).ok);
    const r = citesteEps(eps(j(M + 1)));
    assert.ok(!r.ok && r.detaliu === 'limitcheck: jeton prea lung', JSON.stringify(r).slice(0, 200));
  }
});

/* ── Ce se ține ────────────────────────────────────────────────────────────────────────────────────────────────────── */

test('operanzii fără operator și șirurile nu se adună în memorie', async () => {
  const b = comprimata(`${'() '.repeat(8_000_000)}${LINIE}`);
  const mb = await varfMemorie(async () => { assert.equal(await verdict(b), 'plafon structura'); });
  assert.ok(mb < 250, `${mb} MB`);
});

test('h pe o subcale goală nu adaugă subcăi', async () => {
  // Cu o subcale la fiecare h, cele 7 milioane ar trece de buget; fără, sunt doar jetoane (vreo 140 MB din 512).
  assert.equal(await verdict(comprimata(`0 0 m ${'h '.repeat(7_000_000)}${LINIE}`)), 'ok');
});

test('un m după alt m înlocuiește subcalea goală, fără să adune', async () => {
  // Cu o subcale în plus la fiecare m, cele 6 milioane ar trece de buget; înlocuite, sunt doar jetoane (vreo 360 MB din 512).
  assert.equal(await verdict(comprimata(`${'0 0 m '.repeat(6_000_000)}${LINIE}`)), 'ok');
});

test('subcăile fără vârfuri intră în buget', async () => {
  // O linie de lungime zero: subcalea se ține, dar n-are vârfuri.
  assert.equal(await verdict(comprimata(`${'0 0 m 0 0 l '.repeat(100_000)}${LINIE}`)), 'ok');
  assert.equal(await verdict(comprimata(`${'0 0 m 0 0 l '.repeat(3_000_000)}${LINIE}`)), 'plafon decodare');
});

test('un flux de obiecte cu multe intrări la același offset îl citește o singură dată', async () => {
  const antet = Array.from({ length: 2000 }, (_, i) => `${100 + i} 0`).join(' ') + ' ';
  const date = `${antet}[${'() '.repeat(1000)}]`;
  const b = pdf([
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 72 72] /Contents 4 0 R >>',
    flux('', LINIE),
    flux(`/Type /ObjStm /N 2000 /First ${antet.length} /Filter /FlateDecode`, deflateSync(date)),
  ]);
  const stricat = Buffer.from(b.toString('latin1').replace('startxref', 'startxrfe'), 'latin1');
  assert.equal(await verdict(stricat), 'ok');
  // Intrările cu același offset sunt chiar aceeași valoare, deci citită o dată.
  const doc = await DocumentPdf.deschide(stricat);
  assert.ok(doc.reconstruit);
  const unu = await doc.obiect(100);
  assert.ok(Array.isArray(unu) && unu.length === 1000);
  assert.equal(await doc.obiect(2099), unu);
});

test('reconstruirea e liniară în fluxuri fără endstream și în valori neînchise', async () => {
  const fisier = (n: number, obiect: string): Buffer => B('%PDF-1.7\n1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n2 0 obj << /Type /Pages /Kids [] /Count 0 >> endobj\n'
    + Array.from({ length: n }, (_, i) => `${10 + i} 0 obj ${obiect}\n`).join(''));
  const timp = async (n: number, obiect: string): Promise<number> => {
    let best = Infinity;
    for (let k = 0; k < 2; k++) {
      const t = performance.now();
      await verdict(fisier(n, obiect));
      best = Math.min(best, performance.now() - t);
    }
    return best;
  };
  // Fluxuri fără „endstream”: de patru ori mai multe, liniar ×4, pătratic ×16. Relativ, deci la fel pe o mașină încărcată.
  const flux8 = '<< >> stream\nxxxxxxxx';
  const mic = await timp(3000, flux8), mare = await timp(12_000, flux8);
  assert.ok(mare < 9 * mic + 500, `${mic.toFixed(0)} → ${mare.toFixed(0)} ms`);
  // Valori neînchise: citite doar până la obiectul următor, deci nu trec de buget, oricâte ar fi.
  for (const obiect of ['(aaaaaaaaaaaaaaaaaaaa', '<< /A [ ( <<', 'trailer << /x ']) {
    assert.equal(await verdict(fisier(12_000, obiect)), await verdict(fisier(1, '()')), obiect);
  }
});

test('un OCMD cu multe grupuri se judecă o dată, oricâte BDC îl cheamă', async () => {
  const b = (bdc: number): Buffer => pdf([
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 72 72] /Contents 4 0 R /Resources << /Properties << /x 5 0 R >> >> >>',
    flux('', `${'/OC /x BDC EMC '.repeat(bdc)}${LINIE}`),
    `<< /Type /OCMD /OCGs [${'6 0 R '.repeat(90_000)}] >>`,
    '<< /Type /OCG /Name (S) >>',
  ]);
  const timp = async (n: number): Promise<number> => {
    const t = performance.now();
    assert.equal(await verdict(b(n)), 'ok');
    return performance.now() - t;
  };
  const unul = await timp(1), multe = await timp(3000);
  assert.ok(multe < 3 * unul + 1000, `${unul.toFixed(0)} → ${multe.toFixed(0)} ms`);
});

test('același flux de nedecodat, de două ori în /Contents și ca formă, se numără o dată', async () => {
  const b = pdf([
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 72 72] /Contents [4 0 R 4 0 R 5 0 R] /Resources << /XObject << /F 4 0 R >> >> >>',
    flux('/Type /XObject /Subtype /Form /BBox [0 0 72 72] /Filter /FlateDecode', 'nu e zlib'),
    flux('', `/F Do /F Do ${LINIE}`),
  ]);
  const r = await citestePdf(b);
  assert.ok(r.ok);
  assert.equal(r.avertismente['fluxuri-stricate'], 1);
  // Doar în /Contents.
  const c = await citestePdf(pdf([
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 72 72] /Contents [4 0 R 5 0 R] >>',
    flux('/Filter /FlateDecode', 'nu e zlib'),
    flux('', LINIE),
  ]));
  assert.ok(c.ok);
  assert.equal(c.avertismente['fluxuri-stricate'], 1);
});

/* ── Pragurile ─────────────────────────────────────────────────────────────────────────────────────────────────────── */

test('un Do costă și fără nume', async () => {
  assert.equal(await verdict(comprimata(`${'Do '.repeat(300_000)}${LINIE}`)), 'ok');
  assert.equal(await verdict(comprimata(`${'Do '.repeat(400_000)}${LINIE}`)), 'plafon decodare');
});

test('o formă goală: Do-urile costă la prag', async () => {
  const cu = (n: number): Buffer => pagina(`${'/F Do '.repeat(n)}${LINIE}`, '/Resources << /XObject << /F 5 0 R >> >>',
    [flux('/Type /XObject /Subtype /Form /BBox [0 0 72 72]', '')]);
  // Un „/F Do” costă 1500 (Do) + 4096 (decodarea, ținută) doar prima dată + 2 jetoane: cam 1,5 kB.
  assert.equal(await verdict(cu(330_000)), 'ok');
  assert.equal(await verdict(cu(350_000)), 'plafon decodare');
});

test('ASCII85: un „z” în mijlocul unui grup nu e grup de zerouri', () => {
  assert.deepEqual(ascii85(B('!!z!!!~>')), ascii85(B('!!!!!~>')));
  assert.equal(ascii85(B('!!z!!!~>')).length, 4);
});
