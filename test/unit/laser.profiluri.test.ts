/**
 * Profilurile programelor de laser (ADR 0391, felia 17.D↑f): un profil spune formatul, culorile și numele straturilor, grosimea
 * liniei, un fișier sau câte unul pe strat și gravarea ca linie sau umplută. Probele citesc fișierele scrise cu cititoarele lor
 * (expresii pe text, arhiva pe octeți), față de valorile pe hârtie; LightBurn și RDWorks scriu fișierele de azi, octet cu octet.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { exportaLaser } from '../../src/io/laser.ts';
import { subcai } from '../../src/io/svgExport.ts';
import type { Entitate } from '../../src/io/vectori.ts';
import {
  HAIRLINE, PROFILURI_LASER, personalizatDin, problemeProfil, profilLaser, textPersonalizat, type ProfilLaser,
} from '../../src/io/profilLaser.ts';
import { VERSIUNE_SCHEMA, type Document } from '../../src/model/document.ts';
import { incarca } from '../../src/model/incarcare.ts';

type Liber = Record<string, unknown>;
const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 } as const;
const L = { tip: 'L' } as const;
const v = (x: number, y: number, s: object = L): Liber => ({ p: { x, y }, s });
const SCULA = { numar: 1, nume: 'freza plata 6', diametru: 6 } as const;
const op = (id: string, noduri: string[], extra: Liber): Liber => ({
  id, tip: 'profil', noduri, scula: { ...SCULA }, latura: 'exterior', sens: 'urcare', adancime: 3, pas: 3,
  urechi: null, rampa: null, intrari: null, colturi: null, ...extra,
});

/**
 * Pe hârtie: foaia 100 × 80, placaj de 3. Gravarea: un buzunar dreptunghiular 40 × 30 cu colțul în (10, 10), cu o insulă (cercul
 * R5 în (30, 25)), și o „lacrimă” închisă, din linii și o cubică (de la (60, 10) la (80, 10), cubica până la (80, 30), apoi
 * înapoi). Marcarea: linia (10, 60) → (40, 60), de 0,3. Tăierea: conturul 0…90 × 0…70, cu colțul în (5, 5).
 */
function documentProba(): Document {
  const u = incarca({
    schema: VERSIUNE_SCHEMA, rev: 0,
    piese: [{
      id: 'p', radacina: {
        tip: 'grup', id: 'g', matrice: { ...I }, copii: [
          { tip: 'element', id: 'buz', matrice: { ...I, e: 10, f: 10 }, forma: { tip: 'dreptunghi', latime: 40, inaltime: 30, razaColt: 0 } },
          { tip: 'element', id: 'ins', matrice: { ...I, e: 30, f: 25 }, forma: { tip: 'cerc', raza: 5 } },
          {
            tip: 'element', id: 'lac', matrice: { ...I },
            forma: { tip: 'cale', inchis: true, varfuri: [v(60, 10), v(80, 10, { tip: 'C', c1: { x: 85, y: 15 }, c2: { x: 85, y: 25 } }), v(80, 30), v(60, 30)] },
          },
          { tip: 'element', id: 'mar', matrice: { ...I }, forma: { tip: 'cale', inchis: false, varfuri: [v(10, 60), v(40, 60)] } },
          { tip: 'element', id: 'con', matrice: { ...I, e: 5, f: 5 }, forma: { tip: 'dreptunghi', latime: 90, inaltime: 70, razaColt: 0 } },
        ],
      },
      operatii: [
        op('b', ['buz', 'ins'], { tip: 'buzunar', latura: 'interior', adancime: 0.3, pasLateral: 2.4 }),
        op('l', ['lac'], { tip: 'buzunar', latura: 'interior', adancime: 0.3, pasLateral: 2.4 }),
        op('m', ['mar'], { latura: 'pe-linie', adancime: 0.3 }),
        op('t', ['con'], {}),
      ],
    }],
    foi: [{ id: 'f1', stoc: { latime: 100, inaltime: 80, grosime: 3 }, instante: [{ id: 'i', piesa: 'p', x: 0, y: 0, rotire: 0 }] }],
  });
  if (!u.ok) throw new Error(`documentul probei nu trece de ușă: ${u.motiv}`);
  return u.doc;
}

const grup = (svg: string, nume: string): string => {
  const m = new RegExp(`<g id="${nume}"[^>]*>([\\s\\S]*?)</g>`).exec(svg);
  assert.ok(m, `fără grupul ${nume}`);
  return m[1]!;
};
const atributGrup = (svg: string, nume: string, a: string): string | undefined => new RegExp(`<g id="${nume}"[^>]*\\s${a}="([^"]*)"`).exec(svg)?.[1];

/** Cititorul arhivei stocate al probei: numele și conținutul fiecărei intrări, din antetele locale (PK\x03\x04). */
function citesteZip(o: Uint8Array): { nume: string; text: string }[] {
  const d = new DataView(o.buffer, o.byteOffset, o.byteLength);
  const rez: { nume: string; text: string }[] = [];
  let i = 0;
  while (i + 30 <= o.length && d.getUint32(i, true) === 0x04034b50) {
    assert.equal(d.getUint16(i + 8, true), 0, 'o intrare comprimată');
    const marime = d.getUint32(i + 18, true), n = d.getUint16(i + 26, true), extra = d.getUint16(i + 28, true);
    const nume = new TextDecoder().decode(o.subarray(i + 30, i + 30 + n));
    const start = i + 30 + n + extra;
    rez.push({ nume, text: new TextDecoder().decode(o.subarray(start, start + marime)) });
    i = start + marime;
  }
  return rez;
}

test('profilurile gata, pe hârtie (ADR 0391 §2): formatul, linia, fișierele, gravarea; aceleași culori și nume', () => {
  assert.deepEqual(PROFILURI_LASER.map((p) => [p.id, p.format, p.grosime, p.fisiere, p.gravare]), [
    ['lightburn', 'svg', 0.1, 'unul', 'linie'],
    ['rdworks', 'dxf', 0.1, 'unul', 'linie'],
    ['lasergrbl', 'svg', 0.1, 'pe-strat', 'linie'],
    ['xtool', 'svg', 0.1, 'unul', 'linie'],
    ['glowforge', 'svg', 0.1, 'unul', 'umpluta'],
    ['imprimanta', 'pdf', 0.0254, 'unul', 'umpluta'],
    ['general', 'svg', 0.1, 'unul', 'linie'],
  ]);
  assert.equal(HAIRLINE, 0.0254);
  for (const p of PROFILURI_LASER) {
    assert.deepEqual(p.culori, { GRAVARE: '#000000', MARCARE: '#0000ff', TAIERE: '#ff0000' }, p.id);
    assert.deepEqual(p.nume, { GRAVARE: 'GRAVARE', MARCARE: 'MARCARE', TAIERE: 'TAIERE' }, p.id);
    assert.deepEqual(problemeProfil(p), [], p.id);
  }
  assert.equal(profilLaser('lightburn'), PROFILURI_LASER[0]);
  assert.equal(profilLaser('nu-exista'), undefined);
});

test('LightBurn și RDWorks scriu fișierele de azi, octet cu octet (SVG, DXF)', () => {
  const doc = documentProba();
  assert.equal(exportaLaser(doc, 0, profilLaser('lightburn')!).text, exportaLaser(doc, 0, 'svg').text);
  assert.equal(exportaLaser(doc, 0, profilLaser('rdworks')!).text, exportaLaser(doc, 0, 'dxf').text);
  assert.deepEqual([exportaLaser(doc, 0, 'svg').nume, exportaLaser(doc, 0, profilLaser('rdworks')!).nume], ['cncvs2-laser-foaia-1.svg', 'cncvs2-laser-foaia-1.dxf']);
});

test('Personalizat: culorile, numele și grosimea profilului ajung în SVG, DXF și PDF, doar pe straturile laserului', () => {
  const doc = documentProba();
  const p: ProfilLaser = {
    ...profilLaser('general')!, id: 'personalizat', grosime: 0.05,
    culori: { GRAVARE: '#112233', MARCARE: '#00ff00', TAIERE: '#ff00ff' },
    nume: { GRAVARE: 'Engrave', MARCARE: 'Score-1', TAIERE: 'Cut_A' },
  };
  const svg = exportaLaser(doc, 0, p).text;
  assert.deepEqual([...svg.matchAll(/<g id="([^"]+)"/g)].map((m) => m[1]), ['Engrave', 'Score-1', 'Cut_A']);
  assert.deepEqual(['Engrave', 'Score-1', 'Cut_A'].map((n) => [atributGrup(svg, n, 'stroke'), atributGrup(svg, n, 'stroke-width')]), [
    ['#112233', '0.05'], ['#00ff00', '0.05'], ['#ff00ff', '0.05'],
  ]);
  assert.match(grup(svg, 'Cut_A'), /stroke="#ff00ff"/);
  const dxf = exportaLaser(doc, 0, { ...p, format: 'dxf' }).text.split('\n').map((x) => x.trim());
  // Tabelul straturilor: numele, ACI-ul cel mai apropiat (62) și culoarea exactă (420).
  for (const [nume, rgb] of [['Engrave', 0x112233], ['Score-1', 0x00ff00], ['Cut_A', 0xff00ff]] as const) {
    const k = dxf.findIndex((x, j) => x === nume && dxf[j - 1] === '2' && dxf.slice(j, j + 8).includes('420'));
    assert.ok(k > 0, `stratul ${nume} lipsește din tabel`);
    assert.equal(Number(dxf[dxf.indexOf('420', k) + 1]), rgb, nume);
  }
  // Entitățile pe straturile profilului: codul 8.
  const pe = dxf.flatMap((x, j) => (x === '8' && j % 2 === 0 ? [dxf[j + 1]] : [])).filter((x) => x !== '0');
  assert.deepEqual([...new Set(pe)].sort(), ['Cut_A', 'Engrave', 'Score-1']);
  const pdf = exportaLaser(doc, 0, { ...p, format: 'pdf', gravare: 'linie' }).text;
  assert.deepEqual([...pdf.matchAll(/\/Type \/OCG \/Name \(([^)]+)\)/g)].map((m) => m[1]), ['Engrave', 'Score-1', 'Cut_A']);
  assert.ok(pdf.includes('0.0667 0.1333 0.2 RG') && pdf.includes('0 1 0 RG') && pdf.includes('1 0 1 RG'), 'culorile în PDF');
  assert.equal([...pdf.matchAll(/^0\.05 w$/gm)].length, 3, 'grosimea, pe fiecare strat al laserului');
});

test('gravarea umplută (Glowforge): o cale par-impar pe operație, fără linie; insula în calea buzunarului ei, conturul amestecat închis', () => {
  const svg = exportaLaser(documentProba(), 0, profilLaser('glowforge')!).text;
  const g = grup(svg, 'GRAVARE');
  const cai = [...g.matchAll(/<(path|circle)\s([^>]*)\/>/g)];
  assert.equal(cai.length, 2, 'o cale pe operație: buzunarul cu insula, lacrima');
  for (const c of cai) {
    assert.match(c[2]!, /fill="#000000"/);
    assert.match(c[2]!, /fill-rule="evenodd"/);
    assert.match(c[2]!, /stroke="none"/);
  }
  const [d0, d1] = cai.map((c) => /d="([^"]+)"/.exec(c[2]!)![1]!);
  // Buzunarul: dreptunghiul și insula (două M, două Z); lacrima: o singură sub-cale (cubica, apoi liniile).
  assert.deepEqual([[...d0!.matchAll(/M/g)].length, [...d0!.matchAll(/Z/g)].length], [2, 2]);
  assert.deepEqual([[...d1!.matchAll(/M/g)].length, [...d1!.matchAll(/Z/g)].length], [1, 1]);
  const d = d0! + d1!;
  assert.match(d, /M80 70C85 65 85 55 80 50L60 50L60 70L80 70Z/);
  // Cercul ca două arce, înapoi la început.
  assert.match(d, /M35 55A5 5 0 1 0 25 55A5 5 0 1 0 35 55Z/);
  // Tăierea și marcarea rămân linii.
  assert.doesNotMatch(grup(svg, 'TAIERE'), /fill=/);
  assert.doesNotMatch(grup(svg, 'MARCARE'), /fill=/);
});

test('sub-căile gravării umplute (ADR 0391 §5): bucățile la rând ale unui element, cap la cap; alt element, altă sub-cale', () => {
  const pl = (element: string, ...p: [number, number][]): Entitate =>
    ({ fel: 'polilinie', strat: 'GRAVARE', element, inchis: false, varfuri: p.map(([x, y]) => ({ x, y, bulge: 0 })) });
  const sp = (element: string, ...p: [number, number][]): Entitate => ({ fel: 'spline', strat: 'GRAVARE', element, puncte: p.map(([x, y]) => ({ x, y })) });
  // „a” se închide în (0, 0), iar „b” pornește chiar de acolo: sunt două contururi, nu unul.
  const a = [pl('a', [0, 0], [10, 0]), sp('a', [10, 0], [12, 4], [8, 10], [0, 10]), pl('a', [0, 10], [0, 0])];
  const b = [pl('b', [0, 0], [-10, 0]), pl('b', [-10, 0], [-10, -10], [0, 0])];
  const cerc: Entitate = { fel: 'cerc', strat: 'GRAVARE', element: 'c', centru: { x: 30, y: 30 }, raza: 2 };
  const linie = pl('d', [30, 30], [40, 30]);
  // Un capăt care nu e începutul celei de după rupe sub-calea: „e” rămâne deschisă.
  const e = [pl('e', [50, 0], [60, 0]), pl('e', [60, 1], [50, 0])];
  const r = subcai([...a, ...b, cerc, linie, ...e]);
  assert.deepEqual(r.inchise, [a, b, [cerc]]);
  assert.deepEqual(r.deschise, [[linie], [e[0]], [e[1]]]);
});

test('gravarea umplută cu o linie mutată pe ea: linia rămâne linie, contururile se umplu', () => {
  const svg = exportaLaser(documentProba(), 0, profilLaser('glowforge')!, { profil: 'GRAVARE' }).text;
  const cai = [...grup(svg, 'GRAVARE').matchAll(/<path\s([^>]*)\/>/g)].map((m) => m[1]!);
  assert.equal(cai.length, 3);
  assert.match(cai[0]!, /fill-rule="evenodd"/);
  assert.match(cai[1]!, /fill-rule="evenodd"/);
  assert.match(cai[2]!, /^d="M10 20L40 20" stroke="#000000"$/);
});

/**
 * Pe hârtie (recenzia 47633004840): două operații de gravare care se suprapun. Buzunarul de 0,3 pe dreptunghiul 40 × 30 cu
 * colțul în (10, 10), cu insula lui (cercul R5 în (30, 25)), și, într-o operație a ei, un V-carve pe dreptunghiul 8 × 6 cu
 * colțul în (14, 14), înăuntrul buzunarului. Umplute par-impar laolaltă, V-carve-ul ar ieși gaură în buzunar: lemn crud exact
 * unde CNC-ul taie mai adânc.
 */
function documentSuprapuse(): Document {
  const u = incarca({
    schema: VERSIUNE_SCHEMA, rev: 0,
    piese: [{
      id: 'p', radacina: {
        tip: 'grup', id: 'g', matrice: { ...I }, copii: [
          { tip: 'element', id: 'buz', matrice: { ...I, e: 10, f: 10 }, forma: { tip: 'dreptunghi', latime: 40, inaltime: 30, razaColt: 0 } },
          { tip: 'element', id: 'ins', matrice: { ...I, e: 30, f: 25 }, forma: { tip: 'cerc', raza: 5 } },
          { tip: 'element', id: 'lit', matrice: { ...I, e: 14, f: 14 }, forma: { tip: 'dreptunghi', latime: 8, inaltime: 6, razaColt: 0 } },
        ],
      },
      operatii: [
        op('b', ['buz', 'ins'], { tip: 'buzunar', latura: 'interior', adancime: 0.3, pasLateral: 2.4 }),
        op('v', ['lit'], { tip: 'vcarve', latura: 'interior', adancime: 1, scula: { ...SCULA, forma: { tip: 'v', unghi: 90 } } }),
      ],
    }],
    foi: [{ id: 'f1', stoc: { latime: 100, inaltime: 80, grosime: 3 }, instante: [{ id: 'i', piesa: 'p', x: 0, y: 0, rotire: 0 }] }],
  });
  if (!u.ok) throw new Error(`documentul probei nu trece de ușă: ${u.motiv}`);
  return u.doc;
}

test('gravarea umplută, două operații suprapuse: câte o cale par-impar pe operație, cu insulele ei; nicio gaură în buzunar', () => {
  const svg = exportaLaser(documentSuprapuse(), 0, profilLaser('glowforge')!).text;
  const cai = [...grup(svg, 'GRAVARE').matchAll(/<path\s([^>]*)\/>/g)].map((m) => /d="([^"]+)"/.exec(m[1]!)![1]!);
  // Buzunarul cu insula lui într-o cale (două sub-căi), V-carve-ul într-a lui.
  assert.deepEqual(cai.map((d) => [...d.matchAll(/M/g)].length), [2, 1]);
  assert.match(cai[0]!, /M35 55A5 5 0 1 0 25 55/);
  assert.deepEqual(cai[1], 'M14 66L22 66L22 60L14 60L14 66Z');
  const pdf = exportaLaser(documentSuprapuse(), 0, profilLaser('imprimanta')!).text;
  assert.equal([...pdf.matchAll(/^f\*$/gm)].length, 2, 'o umplere pe operație');
});

test('gravarea umplută în PDF (drivere de imprimare): hairline pe tăiere și marcare, o umplere par-impar (f*) pe operație', () => {
  const pdf = exportaLaser(documentProba(), 0, profilLaser('imprimanta')!).text;
  assert.ok(pdf.startsWith('%PDF-1.5'));
  const corp = (nume: string): string => {
    const k = [...pdf.matchAll(/\/Type \/OCG \/Name \(([^)]+)\)/g)].findIndex((m) => m[1] === nume);
    const m = new RegExp(`/OC /OC${k} BDC\\n([\\s\\S]*?)\\nEMC`).exec(pdf);
    assert.ok(m, `fără stratul ${nume}`);
    return m[1]!;
  };
  assert.match(corp('TAIERE'), /^1 0 0 RG\nq\n0\.0254 w\n/);
  assert.match(corp('MARCARE'), /^0 0 1 RG\nq\n0\.0254 w\n/);
  assert.equal([...corp('TAIERE').matchAll(/\nS$/gm)].length, 1);
  const g = corp('GRAVARE');
  assert.match(g, /0 0 0 rg/);
  assert.equal([...g.matchAll(/^f\*$/gm)].length, 2, 'o umplere pe operație');
  assert.equal([...g.matchAll(/ m$/gm)].length, 3, 'trei sub-căi');
  assert.equal([...g.matchAll(/^h$/gm)].length, 3, 'trei închise');
  assert.doesNotMatch(g, /^S$/m);
});

test('câte un fișier pe strat (LaserGRBL): o arhivă stocată, 1-GRAVARE, 2-MARCARE, 3-TAIERE, cu aceleași forme ca fișierul întreg', () => {
  const doc = documentProba();
  const f = exportaLaser(doc, 0, profilLaser('lasergrbl')!);
  assert.equal(f.nume, 'cncvs2-laser-foaia-1.zip');
  assert.equal(f.tip, 'application/zip');
  assert.ok(f.arhiva, 'fără arhivă');
  const intrari = citesteZip(f.arhiva);
  assert.deepEqual(intrari.map((x) => x.nume), ['1-GRAVARE.svg', '2-MARCARE.svg', '3-TAIERE.svg']);
  assert.deepEqual(f.fisiere.map((x) => x.nume), intrari.map((x) => x.nume));
  const intreg = exportaLaser(doc, 0, 'svg').text;
  for (const [k, s] of (['GRAVARE', 'MARCARE', 'TAIERE'] as const).entries()) {
    const t = intrari[k]!.text;
    assert.deepEqual([...t.matchAll(/<g id="([^"]+)"/g)].map((m) => m[1]), [s], `${s}: un singur strat`);
    assert.equal(grup(t, s), grup(intreg, s), `${s}: formele fișierului întreg`);
    assert.match(t, /viewBox="0 0 100 80"/);
  }
  // Un strat fără forme n-are fișier.
  const faraMarcare = exportaLaser(doc, 0, profilLaser('lasergrbl')!, { profil: null });
  assert.deepEqual(citesteZip(faraMarcare.arhiva!).map((x) => x.nume), ['1-GRAVARE.svg', '2-TAIERE.svg']);
});

test('problemele unui profil (ADR 0391 §3): culoarea, culorile egale, numele, numele egale, numele feliilor, grosimea, umplerea în DXF', () => {
  const b = profilLaser('general')!;
  const camp = (p: ProfilLaser): string[] => problemeProfil(p).map((x) => `${x.camp}:${x.motiv}`);
  assert.deepEqual(camp({ ...b, culori: { ...b.culori, TAIERE: 'red' } }), ['culoare-TAIERE:culoare']);
  assert.deepEqual(camp({ ...b, culori: { ...b.culori, TAIERE: '#FF00FF' } }), []);
  assert.deepEqual(camp({ ...b, culori: { ...b.culori, MARCARE: '#FF0000' } }), ['culoare-TAIERE:culori-egale']);
  assert.deepEqual(camp({ ...b, nume: { ...b.nume, GRAVARE: 'Gravare 1' } }), ['nume-GRAVARE:nume']);
  assert.deepEqual(camp({ ...b, nume: { ...b.nume, GRAVARE: '' } }), ['nume-GRAVARE:nume']);
  assert.deepEqual(camp({ ...b, nume: { ...b.nume, GRAVARE: 'X'.repeat(32) } }), ['nume-GRAVARE:nume']);
  assert.deepEqual(camp({ ...b, nume: { ...b.nume, MARCARE: 'taiere' } }), ['nume-TAIERE:nume-egale']);
  // Numele straturilor feliilor pe Z (ADR 0390 §5, recenzia 47662658644): în SVG ar fi două grupuri cu același id, în DXF un strat.
  assert.deepEqual(camp({ ...b, nume: { ...b.nume, GRAVARE: 'FELIA-01' } }), ['nume-GRAVARE:nume-felie']);
  assert.deepEqual(camp({ ...b, nume: { ...b.nume, TAIERE: 'felia-7' } }), ['nume-TAIERE:nume-felie']);
  assert.deepEqual(camp({ ...b, nume: { ...b.nume, MARCARE: 'FELIA-100' } }), ['nume-MARCARE:nume-felie']);
  assert.deepEqual(camp({ ...b, nume: { ...b.nume, MARCARE: 'FELIA_01' } }), []);
  assert.deepEqual(camp({ ...b, nume: { ...b.nume, MARCARE: 'FELIA-A' } }), []);
  assert.deepEqual(camp({ ...b, grosime: 0 }), ['grosime:grosime']);
  assert.deepEqual(camp({ ...b, grosime: 1.5 }), ['grosime:grosime']);
  assert.deepEqual(camp({ ...b, grosime: Number.NaN }), ['grosime:grosime']);
  assert.deepEqual(camp({ ...b, grosime: 0.001 }), []);
  assert.deepEqual(camp({ ...b, format: 'dxf', gravare: 'umpluta' }), ['gravare:umplere-dxf']);
});

test('Personalizat ținut ca text (v: 1): se citește înapoi la fel; un text stricat sau de altă versiune nu e un profil', () => {
  const p: ProfilLaser = { ...profilLaser('imprimanta')!, id: 'personalizat', nume: { GRAVARE: 'E', MARCARE: 'S', TAIERE: 'C' } };
  assert.deepEqual(personalizatDin(textPersonalizat(p)), p);
  assert.equal(JSON.parse(textPersonalizat(p)).v, 1);
  for (const rau of ['', 'nu e json', '{}', JSON.stringify({ ...JSON.parse(textPersonalizat(p)), v: 2 }),
    JSON.stringify({ ...JSON.parse(textPersonalizat(p)), format: 'ai' }),
    JSON.stringify({ ...JSON.parse(textPersonalizat(p)), fisiere: 'toate' }),
    JSON.stringify({ ...JSON.parse(textPersonalizat(p)), culori: { GRAVARE: '#000000' } }),
    JSON.stringify({ ...JSON.parse(textPersonalizat(p)), grosime: '0.1' })]) {
    assert.equal(personalizatDin(rau), null, rau);
  }
});

test('Personalizat cu grosimea golită (recenzia 47633004840): se ține și se citește înapoi, cu problema la grosime, nu se pierde', () => {
  const p: ProfilLaser = { ...profilLaser('general')!, id: 'personalizat', nume: { GRAVARE: 'E', MARCARE: 'S', TAIERE: 'C' }, grosime: Number.NaN };
  const inapoi = personalizatDin(textPersonalizat(p));
  assert.ok(inapoi, 'Personalizatul cu grosimea golită s-a pierdut');
  assert.ok(Number.isNaN(inapoi.grosime));
  assert.deepEqual(inapoi.nume, p.nume);
  assert.deepEqual(problemeProfil(inapoi).map((x) => x.camp), ['grosime']);
});
