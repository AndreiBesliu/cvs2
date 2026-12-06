/**
 * Feliile pe Z în exportul laserului (ADR 0390 §5, precizarea din 06.12, felia 17.D↑d-2): după cele trei straturi, câte un strat
 * pe felie (`FELIA-01`…), cu o culoare din lista feliilor, alta decât a celor trei; gravate ca stratul GRAVARE (umplute în
 * profilurile cu gravarea umplută, ca linie în rest). Într-un fișier, cel mult `FELII_PE_FISIER`; peste ele, sau cu un profil
 * „câte un fișier pe strat”, câte un fișier pe felie, în arhivă. Fără felii, fișierele de azi, octet cu octet. Probele citesc
 * fișierele cu cititoarele lor (expresii pe text, arhiva pe octeți), față de feliile date.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { exportaLaser, FELII_PE_FISIER, feliiPeFisier, PALETA_FELII } from '../../src/io/laser.ts';
import { feliiPeZ, type FeliiLaser, type GrilaZ } from '../../src/io/feliiZ.ts';
import { PROFILURI_LASER, profilLaser, type ProfilLaser } from '../../src/io/profilLaser.ts';
import { VERSIUNE_SCHEMA, type Document } from '../../src/model/document.ts';
import { incarca } from '../../src/model/incarcare.ts';

const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 } as const;

/**
 * Foaia 100 × 80, groasă de 6: conturul tăiat (5…95 × 5…75, prin foaie: TAIERE), un marcaj (10 × 10 în (70, 60), pe linie de
 * 0,3: MARCARE) și o gravură (10 × 10 în (70, 10), buzunar de 0,3: GRAVARE); restul vine din feliile date.
 */
function documentProba(): Document {
  const u = incarca({
    schema: VERSIUNE_SCHEMA, rev: 0,
    piese: [{
      id: 'p', radacina: { tip: 'grup', id: 'g', matrice: { ...I }, copii: [
        { tip: 'element', id: 'con', matrice: { ...I, e: 5, f: 5 }, forma: { tip: 'dreptunghi', latime: 90, inaltime: 70, razaColt: 0 } },
        { tip: 'element', id: 'mar', matrice: { ...I, e: 70, f: 60 }, forma: { tip: 'dreptunghi', latime: 10, inaltime: 10, razaColt: 0 } },
        { tip: 'element', id: 'gra', matrice: { ...I, e: 70, f: 10 }, forma: { tip: 'dreptunghi', latime: 10, inaltime: 10, razaColt: 0 } },
      ] },
      operatii: [{
        id: 't', tip: 'profil', noduri: ['con'], scula: { numar: 1, nume: 'freza plata 6', diametru: 6 }, latura: 'exterior',
        sens: 'urcare', adancime: 6, pas: 3, urechi: null, rampa: null, intrari: null, colturi: null,
      }, {
        id: 'm', tip: 'profil', noduri: ['mar'], scula: { numar: 1, nume: 'freza plata 6', diametru: 6 }, latura: 'pe-linie',
        sens: 'urcare', adancime: 0.3, pas: 0.3, urechi: null, rampa: null, intrari: null, colturi: null,
      }, {
        id: 'g', tip: 'buzunar', noduri: ['gra'], scula: { numar: 1, nume: 'freza plata 6', diametru: 6 }, latura: 'interior',
        sens: 'urcare', adancime: 0.3, pas: 0.3, pasLateral: 2.4, urechi: null, rampa: null, intrari: null, colturi: null,
      }],
    }],
    foi: [{ id: 'f1', stoc: { latime: 100, inaltime: 80, grosime: 6 }, instante: [{ id: 'i', piesa: 'p', x: 0, y: 0, rotire: 0 }] }],
  });
  if (!u.ok) throw new Error(`documentul probei nu trece de ușă: ${u.motiv}`);
  return u.doc;
}

/** O piramidă în trepte de 1 mm, n trepte, pe celule de 2 mm, cu colțul în (20, 20): K = n felii cu pasul 1. */
function piramida(n: number): GrilaZ {
  const N = 2 * n + 1, z = new Float64Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) z[j * N + i] = -(n - Math.max(Math.abs(i - n), Math.abs(j - n)));
  return { nx: N, ny: N, celula: 2, z, m: { ...I, e: 20, f: 20 } };
}

const felii = (n: number): FeliiLaser => [{ element: 'relief', felii: feliiPeZ(piramida(n), 100, 1) }];
const profil = (id: string): ProfilLaser => profilLaser(id as Parameters<typeof profilLaser>[0])!;
const grupe = (svg: string): string[] => [...svg.matchAll(/<g id="([^"]+)"/g)].map((m) => m[1]!);
const grup = (svg: string, nume: string): string => {
  const m = new RegExp(`<g id="${nume}"[^>]*>([\\s\\S]*?)</g>`).exec(svg);
  assert.ok(m, `fără grupul ${nume}`);
  return m[1]!;
};
const atribut = (svg: string, nume: string, a: string): string | undefined => new RegExp(`<g id="${nume}"[^>]*\\s${a}="([^"]*)"`).exec(svg)?.[1];

/** Cititorul arhivei stocate al probei: numele și conținutul fiecărei intrări. */
function citesteZip(o: Uint8Array): { nume: string; text: string }[] {
  const d = new DataView(o.buffer, o.byteOffset, o.byteLength);
  const rez: { nume: string; text: string }[] = [];
  let i = 0;
  while (i + 30 <= o.length && d.getUint32(i, true) === 0x04034b50) {
    const marime = d.getUint32(i + 18, true), n = d.getUint16(i + 26, true), extra = d.getUint16(i + 28, true);
    const nume = new TextDecoder().decode(o.subarray(i + 30, i + 30 + n));
    const start = i + 30 + n + extra;
    rez.push({ nume, text: new TextDecoder().decode(o.subarray(start, start + marime)) });
    i = start + marime;
  }
  return rez;
}

test('fără felii, fișierele de azi, octet cu octet, pe fiecare profil', () => {
  const doc = documentProba();
  for (const id of ['lightburn', 'rdworks', 'lasergrbl', 'glowforge', 'imprimanta', 'xtool', 'general']) {
    const p = profil(id);
    const azi = exportaLaser(doc, 0, p), gol = exportaLaser(doc, 0, p, {}, []);
    assert.equal(gol.text, azi.text, id);
    assert.deepEqual(gol.fisiere, azi.fisiere, id);
  }
});

test('LightBurn: câte un strat pe felie, după gravare și înaintea marcării și a tăierii (tăierea e ultima), cu culorile listei', () => {
  const f = exportaLaser(documentProba(), 0, profil('lightburn'), {}, felii(3));
  assert.deepEqual(grupe(f.text), ['GRAVARE', 'FELIA-01', 'FELIA-02', 'FELIA-03', 'MARCARE', 'TAIERE']);
  for (let k = 1; k <= 3; k++) {
    const n = `FELIA-0${k}`;
    assert.equal(atribut(f.text, n, 'stroke'), PALETA_FELII[k - 1]);
    // Piramida: fiecare felie e un singur pătrat (cu colțurile tăiate), ca linie.
    const c = grup(f.text, n);
    assert.equal((c.match(/<path /g) ?? []).length, 1, n);
    assert.ok(!c.includes('fill-rule'), `${n}: ca linie`);
  }
  assert.equal(f.straturi, 6);
  assert.equal(f.entitati, 3 + 3);
});

test('culorile feliilor nu sunt ale celor trei straturi, nici într-un Personalizat cu o culoare din listă', () => {
  for (const c of PALETA_FELII) assert.ok(!['#ff0000', '#0000ff', '#000000'].includes(c.toLowerCase()), c);
  assert.equal(new Set(PALETA_FELII.map((c) => c.toLowerCase())).size, PALETA_FELII.length, 'culorile listei, diferite');
  const p: ProfilLaser = { ...profil('lightburn'), id: 'personalizat', culori: { GRAVARE: PALETA_FELII[0]!, MARCARE: '#0000ff', TAIERE: '#ff0000' } };
  const f = exportaLaser(documentProba(), 0, p, {}, felii(2));
  assert.equal(atribut(f.text, 'FELIA-01', 'stroke'), PALETA_FELII[1], 'prima culoare a listei e a GRAVĂRII: sare peste ea');
  assert.equal(atribut(f.text, 'FELIA-02', 'stroke'), PALETA_FELII[2]);
});

test('Glowforge (gravarea umplută): fiecare felie e o umplere par-impar, fără linie', () => {
  const f = exportaLaser(documentProba(), 0, profil('glowforge'), {}, felii(2));
  for (const n of ['FELIA-01', 'FELIA-02']) {
    const c = grup(f.text, n);
    assert.equal((c.match(/fill-rule="evenodd"/g) ?? []).length, 1, n);
    assert.ok(c.includes(`fill="${atribut(f.text, n, 'stroke')}"`), `${n}: umplută cu culoarea ei`);
  }
});

test('RDWorks (DXF): straturile feliilor în tabel, cu culoarea exactă, și polilinii pe ele', () => {
  const f = exportaLaser(documentProba(), 0, profil('rdworks'), {}, felii(2));
  const t = f.text;
  for (const [k, n] of [[1, 'FELIA-01'], [2, 'FELIA-02']] as const) {
    const exacta = parseInt(PALETA_FELII[k - 1]!.slice(1), 16);
    assert.match(t, new RegExp(`\\n *2\\n${n}\\n *70\\n0\\n *62\\n\\d+\\n *420\\n${exacta}\\n`), `${n}: în tabel, cu 420`);
    assert.equal((t.match(new RegExp(`LWPOLYLINE\\n *5\\n[0-9A-F]+\\n *330\\n[0-9A-F]+\\n *100\\nAcDbEntity\\n *8\\n${n}\\n`, 'g')) ?? []).length, 1, n);
  }
  // Entitățile, în ordinea tăierii: gravura, feliile, marcajul, conturul (DXF-ul le scrie în ordinea lor, nu pe straturi).
  const ordine = [...t.matchAll(/LWPOLYLINE\n *5\n[0-9A-F]+\n *330\n[0-9A-F]+\n *100\nAcDbEntity\n *8\n([^\n]+)\n/g)].map((m) => m[1]);
  assert.deepEqual(ordine, ['GRAVARE', 'FELIA-01', 'FELIA-02', 'MARCARE', 'TAIERE']);
});

test('driverele de imprimare (PDF): un grup opțional pe felie, cu numele lui, umplut par-impar', () => {
  const f = exportaLaser(documentProba(), 0, profil('imprimanta'), {}, felii(2));
  assert.ok(f.text.includes('/Name (FELIA-01)') && f.text.includes('/Name (FELIA-02)'));
  assert.equal((f.text.match(/\nf\*\n/g) ?? []).length, 1 + 2, 'o umplere pe felie, plus gravura');
  const ocg = [...f.text.matchAll(/\/Name \(([^)]+)\)/g)].map((m) => m[1]);
  assert.deepEqual(ocg, ['GRAVARE', 'FELIA-01', 'FELIA-02', 'MARCARE', 'TAIERE'], 'grupurile, în ordinea tăierii');
});

test('LaserGRBL (câte un fișier pe strat): și câte un fișier pe felie, numerotate în ordinea tăierii (tăierea, ultimul)', () => {
  const f = exportaLaser(documentProba(), 0, profil('lasergrbl'), {}, felii(2));
  assert.ok(f.arhiva);
  const z = citesteZip(f.arhiva);
  assert.deepEqual(z.map((x) => x.nume), ['1-GRAVARE.svg', '2-FELIA-01.svg', '3-FELIA-02.svg', '4-MARCARE.svg', '5-TAIERE.svg']);
  assert.deepEqual(grupe(z[1]!.text), ['FELIA-01']);
  assert.deepEqual(grupe(z[2]!.text), ['FELIA-02']);
  assert.deepEqual(grupe(z[4]!.text), ['TAIERE']);
});

test(`peste ${FELII_PE_FISIER} de felii, într-un singur fișier nu încap: arhiva, câte un fișier pe strat, numerotate în ordinea tăierii`, () => {
  const n = FELII_PE_FISIER + 1;
  const f = exportaLaser(documentProba(), 0, profil('lightburn'), {}, felii(n));
  assert.ok(f.arhiva, 'arhivă');
  assert.equal(f.nume, 'cncvs2-laser-foaia-1.zip');
  const z = citesteZip(f.arhiva);
  const felia = (k: number): string => `FELIA-${String(k).padStart(2, '0')}`;
  assert.deepEqual(z.map((x) => x.nume), [
    '1-GRAVARE.svg', ...Array.from({ length: n }, (_, k) => `${k + 2}-${felia(k + 1)}.svg`), `${n + 2}-MARCARE.svg`, `${n + 3}-TAIERE.svg`,
  ]);
  for (const [i, x] of z.entries()) assert.deepEqual(grupe(x.text), [x.nume.replace(/^\d+-|\.svg$/g, '')], `${x.nume}: doar stratul lui`);
  // Exact cât încap: tot un singur fișier.
  const tot = exportaLaser(documentProba(), 0, profil('lightburn'), {}, felii(FELII_PE_FISIER));
  assert.equal(tot.arhiva, undefined);
  assert.equal(grupe(tot.text).length, 3 + FELII_PE_FISIER);
});

/** Culorile straturilor feliilor dintr-un SVG (atributul `stroke` al grupurilor `FELIA-NN`). */
const culoriFelii = (svg: string): string[] =>
  [...svg.matchAll(/<g id="FELIA-\d+"[^>]*\sstroke="([^"]+)"/g)].map((m) => m[1]!.toLowerCase());

test('un Personalizat cu o culoare a listei (recenzia 47662658644): într-un fișier încap doar culorile rămase; peste ele, arhiva', () => {
  const p: ProfilLaser = { ...profil('lightburn'), id: 'personalizat', culori: { GRAVARE: PALETA_FELII[0]!, MARCARE: '#0000ff', TAIERE: '#ff0000' } };
  const n = PALETA_FELII.length - 1;
  assert.equal(feliiPeFisier(p), n, 'GRAVAREA ia o culoare a listei: rămân 26');
  // Cât încap: un singur fișier, fiecare felie cu culoarea ei, niciuna a celor trei straturi.
  const tot = exportaLaser(documentProba(), 0, p, {}, felii(n));
  assert.equal(tot.arhiva, undefined);
  const c = culoriFelii(tot.text);
  assert.equal(c.length, n);
  assert.equal(new Set(c).size, n, 'două felii cu aceeași culoare ar ajunge pe același strat în LightBurn');
  for (const x of c) assert.ok(!Object.values(p.culori).map((y) => y.toLowerCase()).includes(x), x);
  // Încă una: nu mai încape (FELIA-27 ar lua culoarea lui FELIA-01), deci arhiva, câte un fișier pe strat.
  const peste = exportaLaser(documentProba(), 0, p, {}, felii(n + 1));
  assert.ok(peste.arhiva, 'arhivă');
  assert.equal(citesteZip(peste.arhiva).length, 3 + n + 1);
});

test('oricare profil care scrie un fișier: la limita lui, culorile feliilor sunt toate diferite și altele decât ale straturilor', () => {
  const personalizate: ProfilLaser[] = [1, 2, 3].map((k) => ({
    ...profil('lightburn'), id: 'personalizat',
    culori: { GRAVARE: PALETA_FELII[0]!, MARCARE: k > 1 ? PALETA_FELII[5]!.toUpperCase() : '#0000ff', TAIERE: k > 2 ? PALETA_FELII[26]! : '#ff0000' },
  }));
  for (const p of [...PROFILURI_LASER.filter((x) => x.fisiere === 'unul' && x.format === 'svg'), ...personalizate]) {
    const n = feliiPeFisier(p);
    assert.ok(n >= PALETA_FELII.length - 3 && n <= PALETA_FELII.length, `${p.id}: ${n}`);
    const f = exportaLaser(documentProba(), 0, p, {}, felii(n));
    assert.equal(f.arhiva, undefined, `${p.id}: ${n} felii încap`);
    const c = culoriFelii(f.text);
    assert.equal(new Set(c).size, n, `${p.id}: culori diferite`);
    for (const x of c) assert.ok(!Object.values(p.culori).map((y) => y.toLowerCase()).includes(x), `${p.id}: ${x}`);
    assert.ok(exportaLaser(documentProba(), 0, p, {}, felii(n + 1)).arhiva, `${p.id}: ${n + 1} felii, arhiva`);
  }
});
