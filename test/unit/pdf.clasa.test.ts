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
    (n) => 'a'.repeat(n), (n) => '1'.repeat(n), (n) => `(\\(${'a'.repeat(n - 1)})`,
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

test('reconstruirea e liniară în fluxuri fără endstream, iar valorile neînchise intră în buget', async () => {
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
  // Valori neînchise: fiecare se citește până unde se poate, dar în buget (un refuz sau pagina lipsă, nu minute).
  for (const obiect of ['(aaaaaaaaaaaaaaaaaaaa', '<< /A [ ( <<', 'trailer << /x ']) {
    assert.match(await verdict(fisier(12_000, obiect)), /^(plafon (decodare|structura)|pdf nicio pagină)$/, obiect);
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

/* ── Reconstruirea nu strică desenul (felia 3.Bx-5) ────────────────────────────────────────────────────────────────── */

/** Cu `startxref` greșit: cititorul reconstruiește tabelul. */
const stricat = (b: Buffer): Buffer => Buffer.from(b.toString('latin1').replace(/startxref\n\d+/, 'startxref\n7'), 'latin1');
const reconstruit = async (pagina: string, obiecte: ReadonlyArray<string | Buffer>): Promise<number> => {
  const r = await citestePdf(stricat(pdf(['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 720 720] ${pagina} >>`, ...obiecte])));
  assert.ok(r.ok, r.ok ? '' : `${r.cod} ${r.detaliu}`);
  assert.equal(r.avertismente['xref-reconstruit'], 1);
  return r.cai.length;
};
const DREPT = '10 10 100 100 re f';
const ALT = '300 300 100 100 re f';

test('un „N G obj” dintr-un șir nu taie obiectul care îl conține', async () => {
  // În dicționarul unei forme, al unei pagini, al unui al doilea flux de conținut și în /Info.
  assert.equal(await reconstruit('/Resources << /XObject << /F0 5 0 R >> >> /Contents 4 0 R',
    [flux('', `${DREPT}\n/F0 Do`), flux('/Type /XObject /Subtype /Form /BBox [0 0 720 720] /Name (desenul 9 0 obj vechi)', ALT)]), 2);
  assert.equal(await reconstruit('/PZ (vezi 7 0 obj) /Contents 4 0 R', [flux('', DREPT)]), 1);
  assert.equal(await reconstruit('/Contents [4 0 R 5 0 R]', [flux('', DREPT), flux('/Comentariu (copiat din 8 0 obj)', ALT)]), 2);
  assert.equal(await reconstruit('/Contents 4 0 R', [flux('', DREPT), '<< /Title (exemplu: 8 0 obj 9 0 obj) >>']), 1);
});

test('un obiect necerut, peste un plafon de structură, nu refuză fișierul', async () => {
  const mare = `<< /Nums [0 [${'1 '.repeat(120_000)}]] >>`;
  // Ca obiect de sine stătător, citit la reconstruire.
  assert.equal(await reconstruit('/Contents 4 0 R', [flux('', DREPT), mare]), 1);
  // Într-un flux de obiecte, lângă un obiect de care e nevoie (resursele paginii).
  const resurse = '<< /X 1 >>';
  const antet = `20 0 21 ${mare.length + 1} `;
  const b = pdf([
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 720 720] /Resources 21 0 R /Contents 4 0 R >>',
    flux('', DREPT),
    flux(`/Type /ObjStm /N 2 /First ${antet.length} /Filter /FlateDecode`, deflateSync(`${antet}${mare} ${resurse}`)),
  ]);
  assert.equal(await verdict(stricat(b)), 'ok');
  // Cerut, același obiect refuză.
  const doc = await DocumentPdf.deschide(stricat(b));
  assert.deepEqual(await doc.obiect(21), new Map([['X', 1]]));
  await assert.rejects(doc.obiect(20), PdfPestePlafon);
});

/* ── Ce se plătește (felia 3.Bx-5) ─────────────────────────────────────────────────────────────────────────────────── */

test('căutarea „EI” a unei imagini inline se plătește, și la o formă reluată', async () => {
  const forma = `0 0 m 100 100 l S\nBI /F /AHx ID ${'0'.repeat(1 << 20)}`;
  const cu = (n: number): Buffer => pagina(`${'/F Do '.repeat(n)}`, '/Resources << /XObject << /F 5 0 R >> >>',
    [flux('/Type /XObject /Subtype /Form /BBox [0 0 72 72] /Filter /FlateDecode', deflateSync(forma))]);
  assert.equal(await verdict(cu(100)), 'ok');
  assert.equal(await verdict(cu(600)), 'plafon decodare');
});

test('o treaptă plătește ce intră, și când decodarea cade', async () => {
  const doc = await DocumentPdf.deschide(pdf([
    '<< /Type /Catalog >>',
    flux('/Filter /AHx', `${' '.repeat(1 << 20)}>`),
    flux('/Filter /FlateDecode', Buffer.concat([Buffer.from([0x78, 0x9c, 0x07]), Buffer.alloc(1 << 20)])),
  ]));
  for (const n of [2, 3]) {
    const f = await doc.obiect(n);
    assert.ok(f instanceof Flux);
    const inainte = doc.folosit;
    try {
      await doc.decodeaza(f);
    } catch (e) {
      assert.ok(e instanceof Error);
    }
    assert.ok(doc.folosit - inainte >= COST_PDF.treapta + (1 << 20), `${n}: ${doc.folosit - inainte}`);
  }
});

test('un flux pus de mai multe ori în /Contents se decodează o dată, iar lipitura are plafonul unui flux', async (ctx) => {
  const cu = (refs: string, date: string): Buffer => pdf([
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 72 72] /Contents [4 0 R ${refs}] >>`,
    flux('', LINIE),
    flux('/Filter /FlateDecode', deflateSync(date)),
  ]);
  const spion = ctx.mock.method(DocumentPdf.prototype, 'decodeaza');
  assert.equal(await verdict(cu('5 0 R '.repeat(100), ' '.repeat(1 << 20))), 'ok');
  assert.equal(spion.mock.callCount(), 2);
  assert.equal(await verdict(cu('5 0 R '.repeat(200), ' '.repeat(1 << 20))), 'plafon decodare');
});

test('un șir nevid, un tablou și un dicționar ținute plătesc și alocarea', () => {
  let u = 0;
  const text = '[(a) () <<>> [] 1 <41>]';
  new Cititor(new Lexer(B(text), 0, { consuma: (x) => { u += x; } }), false).valoare();
  // Prețurile pe hârtie (ADR 0157): jeton 16, element 64, alocare 256.
  assert.equal(u, 16 * 10 + text.length + 64 * 6 + 256 * 4);
});

test('mii de „)” fără pereche se sar, fără să umple stiva', async () => {
  assert.equal(await verdict(comprimata(`${LINIE}\n${')'.repeat(200_000)}`)), 'ok');
});

test('predictorul cu biți negativi sau zero e un flux stricat, nu o cădere și nu gol pe tăcute', async () => {
  // Cu 0 biți pe componentă, rândul are 0 octeți: fără pază, fluxul ar ieși gol, fără avertisment.
  for (const bpc of [-8, 0]) {
    const b = pdf([
      '<< /Type /Catalog /Pages 2 0 R >>',
      '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 72 72] /Contents [4 0 R 5 0 R] >>',
      flux(`/Filter /FlateDecode /DecodeParms << /Predictor 12 /BitsPerComponent ${bpc} >>`, deflateSync(LINIE)),
      flux('', LINIE),
    ]);
    const r = await citestePdf(b);
    assert.ok(r.ok);
    assert.equal(r.avertismente['fluxuri-stricate'], 1);
  }
});

/* ── Pazele pe care otrăvurile recenziei le-au găsit neprobate (felia 3.Bx-5) ──────────────────────────────────────── */

test('căutarea „N G obj” are margini pe cifre', async () => {
  // Fără margini, expresia ar fi pătratică pe un șir lung de cifre.
  const timp = async (n: number): Promise<number> => {
    const t = performance.now();
    await verdict(B(`%PDF-1.7\n${'1'.repeat(n)}\n`));
    return performance.now() - t;
  };
  const mic = await timp(50_000), mare = await timp(400_000);
  assert.ok(mare < 16 * mic + 1000, `${mic.toFixed(0)} → ${mare.toFixed(0)} ms`);
});

test('un „endstream” chiar la începutul datelor (flux gol cu lungimea greșită) e găsit', async () => {
  const doc = await DocumentPdf.deschide(pdf(['<< /Type /Catalog >>', '<< /Length 999999 >>\nstream\nendstream',
    '<< /Length 3 >>\nstream\nabc\nendstream']));
  const f = await doc.obiect(2);
  assert.ok(f instanceof Flux);
  assert.equal(f.date.length, 0);
});

test('intrările unui flux de obiecte se plătesc', async () => {
  const cu = async (n: number): Promise<number> => {
    const antet = Array.from({ length: n }, (_, i) => `${100 + i} 0`).join(' ') + ' ';
    const doc = await DocumentPdf.deschide(stricat(pdf(['<< /Type /Catalog >>',
      flux(`/Type /ObjStm /N ${n} /First ${antet.length}`, `${antet}1`)])));
    return doc.folosit - antet.length;
  };
  const d = (await cu(2000)) - (await cu(1000));
  // Pe intrare: două jetoane, elementul antetului și elementul din tabel.
  assert.ok(d >= 1000 * (2 * COST_PDF.jeton + 2 * COST_PDF.element), String(d));
});

test('/W cu toate lățimile 0 e refuzat, oricât de mare e /Size', async () => {
  const b = B('%PDF-1.7\n1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n2 0 obj << /Type /Pages /Kids [] >> endobj\n');
  const x = `3 0 obj << /Type /XRef /W [0 0 0] /Size 20000000 /Root 1 0 R /Length 0 >> stream\n\nendstream endobj\n`;
  const tot = Buffer.concat([b, B(x), B(`startxref\n${b.length}\n%%EOF\n`)]);
  assert.equal(await verdict(tot), 'pdf nicio pagină');
});

test('nodurile paginilor și copiii lor se plătesc', async () => {
  // O sută de noduri cu aceeași listă de 90 000 de copii: fără cost, ar pune pe stivă 9 milioane de noduri.
  const noduri = 100;
  const b = pdf([
    '<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Kids [${Array.from({ length: noduri }, (_, i) => `${5 + i} 0 R`).join(' ')}] >>`,
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 72 72] >>',
    `[${'3 0 R '.repeat(90_000)}]`,
    ...Array.from({ length: noduri }, () => '<< /Type /Pages /Kids 4 0 R >>'),
  ]);
  assert.equal(await verdict(b), 'plafon decodare');
});

test('grupurile unui OCMD se plătesc, la fiecare OCMD care le are', async () => {
  const cate = 100;
  const b = pdf([
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 72 72] /Contents 4 0 R /Resources << /Properties << ${Array.from({ length: cate }, (_, i) => `/p${i} ${7 + i} 0 R`).join(' ')} >> >> >>`,
    flux('', `${Array.from({ length: cate }, (_, i) => `/OC /p${i} BDC EMC`).join(' ')} ${LINIE}`),
    `[${'6 0 R '.repeat(90_000)}]`,
    '<< /Type /OCG /Name (S) >>',
    ...Array.from({ length: cate }, () => '<< /Type /OCMD /OCGs 5 0 R >>'),
  ]);
  assert.equal(await verdict(b), 'plafon decodare');
});

/* ── Recenzia comună a lui 3.Bx-5 și 3.Bx-6 (felia 3.Bx-7) ──────────────────────────────────────────────────────────── */

test('pe drumul rapid al imaginii în linie (fără filtru, cu /W și /H), albul sărit până unde „EI” nu e se plătește', async () => {
  // 600 de imagini a căror lungime socotită cade în același bloc de 1 MiB de alb; „EI”-ul lor adevărat e imediat după date.
  const K = 600, W = 1 << 20;
  const un = (L: number): string => `BI /W 1 /H ${String(L).padStart(9, '0')} /BPC 8 /CS /G ID X EI\n`;
  const S = un(0).length, idx = un(0).indexOf('X');
  let forma = '';
  for (let k = 0; k < K; k++) forma += un(K * S - (k * S + idx));
  forma += `${' '.repeat(W)}${LINIE}\n`;
  const b = pagina('/F Do', '/Resources << /XObject << /F 5 0 R >> >>', [
    flux('/Type /XObject /Subtype /Form /BBox [0 0 72 72] /Filter /FlateDecode', deflateSync(forma)),
  ]);
  assert.equal(await verdict(b), 'plafon decodare');
});

test('un șir refuzat de plafonul jetonului își plătește octeții', () => {
  const n = 2 * PLAFON_STRUCTURA.jeton;
  // Șir literal simplu, literal cu paranteze, hexazecimal, nume: toate peste plafon.
  for (const text of [`(${'a'.repeat(n)}`, `(()${'a'.repeat(n)}`, `<${'41'.repeat(n)}`, `/${'a'.repeat(n)}`]) {
    let u = 0;
    const lex = new Lexer(B(text), 0, { consuma: (x) => { u += x; } });
    assert.throws(() => lex.jeton(), PdfPestePlafon);
    assert.ok(u > PLAFON_STRUCTURA.jeton, `${text.slice(0, 3)} ${u}`);
  }
});

/** Obiectele 10, 11… într-un flux de obiecte, găsite la reconstruire. */
const cuFluxObiecte = (valori: readonly string[]): Buffer => {
  let off = 0;
  const antet = valori.map((v, i) => { const t = `${10 + i} ${off}`; off += v.length + 1; return t; }).join(' ') + ' ';
  return stricat(pdf(['<< /Type /Catalog >>', flux(`/Type /ObjStm /N ${valori.length} /First ${antet.length}`, `${antet}${valori.join(' ')}`)]));
};

test('un obiect dintr-un flux de obiecte se plătește ca obiect', async () => {
  const d = await DocumentPdf.deschide(cuFluxObiecte(['1', '2']));
  await d.obiect(10);
  const u = d.folosit;
  assert.equal(await d.obiect(11), 2);
  assert.ok(d.folosit - u >= COST_PDF.obiect, String(d.folosit - u));
});

test('la reconstruire, un „N G obj” dintr-un obiect închis nu e obiect (șir, conținut, formă)', async () => {
  const drept = '10 10 100 100 re f';
  const baza = (paginaDict: string, obiecte: ReadonlyArray<string | Buffer>): Buffer => stricat(pdf(['<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 720 720] ${paginaDict} >>`, ...obiecte]));
  const cai = async (b: Buffer): Promise<number> => {
    const r = await citestePdf(b);
    assert.ok(r.ok, r.ok ? '' : `${r.cod} ${r.detaliu ?? ''}`);
    assert.equal(r.avertismente['xref-reconstruit'], 1);
    return r.cai.length;
  };
  assert.equal(await cai(baza('/Contents 4 0 R', [flux('', drept), '<< /Title (vezi 1 0 obj) >>'])), 1);
  assert.equal(await cai(baza('/Contents 4 0 R', [flux('', `% 2 0 obj\n${drept}`)])), 1);
  assert.equal(await cai(baza('/Resources << /XObject << /F 5 0 R >> >> /Contents 4 0 R',
    [flux('', '/F Do'), flux('/Type /XObject /Subtype /Form /BBox [0 0 720 720]', `${drept}\n% 3 0 obj <<`)])), 1);
});

test('la reconstruire, un obiect neînchis (fără „endobj” sau „endstream”) nu le ascunde pe cele de după el', async () => {
  const obiecte = '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n2 0 obj << /Type /Pages /Kids [] /Count 0 >> endobj\n';
  for (const inainte of ['5 0 obj << /X 1\n', '5 0 obj (neînchis\n', '5 0 obj << >> stream\nxxx\n', '5 0 obj 7\n']) {
    assert.equal(await verdict(B(`%PDF-1.7\n${inainte}${obiecte}`)), 'pdf nicio pagină', inainte);
  }
});

test('la reconstruire, după prea multă citire fără obiect închis, valorile neînchise nu mai refuză fișierul', async () => {
  // 12 000 de valori neînchise după obiectele paginii, fiecare citită până la sfârșit: fără limită, bugetul s-ar termina.
  const b = stricat(comprimata(LINIE));
  for (const obiect of ['(aaaaaaaaaaaaaaaaaaaa', 'trailer << /x ']) {
    const coada = Buffer.concat([b, B(Array.from({ length: 12_000 }, (_, i) => `\n${10 + i} 0 obj ${obiect}`).join(''))]);
    assert.equal(await verdict(coada), 'ok', obiect);
  }
});
