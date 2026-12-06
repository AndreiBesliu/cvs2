/**
 * Partea laserului a plăcii 17 (`docs/etape/placa-17.md`, felia 17.D↑c, ADR 0390 §6): fișierele de aur din `test/placi/placa-17/`
 * (`placa-17-laser.svg`, pentru LightBurn, și `placa-17-laser.dxf`, pentru RDWorks) sunt exportul aplicației de acum, octet cu
 * octet, iar fișa le poartă amprentele. Fișierele se citesc aici cu un cititor al probei (nu cu codul aplicației), față de
 * valorile pe hârtie ale fișei: straturile și culorile lor (ADR 0390 §3), ce iese pe fiecare, geometria în coordonatele foii și
 * ordinea tăierii (gaura și fanta înaintea conturului, ADR 0390 §4).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { documentLaser17, FISIERE_LASER, fisiereLaser17 } from '../placi/placa-17/laser.ts';
import { rezumatLaser } from '../../src/io/laser.ts';
import { VERSIUNE_SCHEMA } from '../../src/model/document.ts';

const dosar = new URL('../placi/placa-17/', import.meta.url);
const aur = (nume: string): string => readFileSync(new URL(nume, dosar), 'utf8');
const sha = (t: string): string => createHash('sha256').update(t).digest('hex');
const FISA = readFileSync(new URL('../../docs/etape/placa-17.md', import.meta.url), 'utf8');

/** Pe hârtie (fișa): foaia 100 × 80, placaj de 3; piesa 20…80 × 20…60; gaura (50, 40), r 10; fanta x 65, de la y 10 la 30. */
const H = 80;
type Forma =
  | { readonly fel: 'dreptunghi'; readonly x0: number; readonly y0: number; readonly x1: number; readonly y1: number }
  | { readonly fel: 'cerc'; readonly cx: number; readonly cy: number; readonly r: number }
  | { readonly fel: 'linie'; readonly a: readonly [number, number]; readonly b: readonly [number, number] };
const PE_HARTIE: Readonly<Record<string, readonly Forma[]>> = {
  GRAVARE: [{ fel: 'dreptunghi', x0: 66, y0: 42, x1: 76, y1: 52 }],
  MARCARE: [{ fel: 'dreptunghi', x0: 25, y0: 45, x1: 37, y1: 55 }],
  // Ordinea tăierii: gaura și fanta (dinăuntru), apoi conturul piesei.
  TAIERE: [
    { fel: 'cerc', cx: 50, cy: 40, r: 10 },
    { fel: 'linie', a: [65, 10], b: [65, 30] },
    { fel: 'dreptunghi', x0: 20, y0: 20, x1: 80, y1: 60 },
  ],
};
const CULOARE: Readonly<Record<string, { readonly hex: string; readonly rgb: number; readonly aci: number }>> = {
  GRAVARE: { hex: '#000000', rgb: 0x000000, aci: 7 }, MARCARE: { hex: '#0000ff', rgb: 0x0000ff, aci: 5 }, TAIERE: { hex: '#ff0000', rgb: 0xff0000, aci: 1 },
};

/** Forma unui șir de vârfuri: un dreptunghi drept (închis, 4 vârfuri distincte) sau o linie (2 vârfuri). */
function dinVarfuri(v: readonly (readonly [number, number])[], inchis: boolean): Forma {
  const u = v.filter((p, i) => i === 0 || p[0] !== v[0]![0] || p[1] !== v[0]![1]);
  if (!inchis) {
    assert.equal(u.length, 2, `o cale deschisă cu ${u.length} vârfuri`);
    return { fel: 'linie', a: u[0]!, b: u[1]! };
  }
  assert.equal(u.length, 4, `un contur închis cu ${u.length} vârfuri`);
  const xs = u.map((p) => p[0]), ys = u.map((p) => p[1]);
  for (const [x, y] of u) assert.ok((x === Math.min(...xs) || x === Math.max(...xs)) && (y === Math.min(...ys) || y === Math.max(...ys)), 'un vârf în afara colțurilor');
  return { fel: 'dreptunghi', x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
}

/** Cititorul SVG al probei: grupurile (stratul, culoarea) și formele lor, în ordine, cu Y întors în coordonatele foii. */
function citesteSvg(text: string): { readonly cutie: string; readonly straturi: { strat: string; culoare: string; forme: Forma[] }[] } {
  const cutie = /<svg[^>]*\swidth="([^"]+)"[^>]*\sheight="([^"]+)"[^>]*\sviewBox="([^"]+)"/.exec(text);
  assert.ok(cutie, 'svg fără mărime');
  const straturi: { strat: string; culoare: string; forme: Forma[] }[] = [];
  for (const g of text.matchAll(/<g id="([A-Z]+)"[^>]*\sstroke="([^"]+)"[^>]*>([\s\S]*?)<\/g>/g)) {
    const forme: Forma[] = [];
    for (const el of g[3]!.matchAll(/<(path|circle)\s([^>]*)\/>/g)) {
      const at = (n: string): string => { const m = new RegExp(`\\s?${n}="([^"]*)"`).exec(el[2]!); assert.ok(m, `${el[1]} fără ${n}`); return m[1]!; };
      assert.equal(at('stroke'), g[2], 'o formă cu altă culoare decât stratul ei');
      if (el[1] === 'circle') { forme.push({ fel: 'cerc', cx: Number(at('cx')), cy: H - Number(at('cy')), r: Number(at('r')) }); continue; }
      const d = at('d');
      assert.match(d, /^M[\d.\s-]+(L[\d.\s-]+)+Z?$/, `calea „${d}” are altceva decât linii`);
      const v = [...d.matchAll(/[ML]\s*(-?[\d.]+)[\s,]+(-?[\d.]+)/g)].map((m) => [Number(m[1]), H - Number(m[2])] as const);
      forme.push(dinVarfuri(v, d.endsWith('Z')));
    }
    straturi.push({ strat: g[1]!, culoare: g[2]!, forme });
  }
  return { cutie: `${cutie[1]} ${cutie[2]} ${cutie[3]}`, straturi };
}

/** Cititorul DXF al probei: perechile (cod, valoare); straturile din tabelul LAYER (62, 420) și entitățile, în ordine. */
function citesteDxf(text: string): { readonly straturi: Map<string, { aci: number; rgb: number }>; readonly entitati: { strat: string; forma: Forma }[] } {
  const r = text.split(/\r?\n/);
  const perechi: [number, string][] = [];
  for (let i = 0; i + 1 < r.length; i += 2) perechi.push([Number(r[i]!.trim()), r[i + 1]!.trim()]);
  const straturi = new Map<string, { aci: number; rgb: number }>();
  const entitati: { strat: string; forma: Forma }[] = [];
  let sectiune = '';
  for (let i = 0; i < perechi.length; i++) {
    const [c, v] = perechi[i]!;
    if (c === 2 && perechi[i - 1]?.[1] === 'SECTION') sectiune = v;
    if (c !== 0 || (v !== 'LAYER' && v !== 'CIRCLE' && v !== 'LWPOLYLINE' && v !== 'LINE')) continue;
    if (v === 'LAYER' && sectiune !== 'TABLES') continue;
    let j = i + 1;
    const date: [number, string][] = [];
    while (j < perechi.length && perechi[j]![0] !== 0) date.push(perechi[j++]!);
    const una = (k: number): string | undefined => date.find((p) => p[0] === k)?.[1];
    const toate = (k: number): number[] => date.filter((p) => p[0] === k).map((p) => Number(p[1]));
    if (v === 'LAYER') {
      const nume = una(2);
      if (nume && CULOARE[nume]) straturi.set(nume, { aci: Number(una(62)), rgb: Number(una(420)) });
      continue;
    }
    assert.equal(sectiune, 'ENTITIES', `${v} în afara secțiunii ENTITIES`);
    const strat = una(8) ?? '';
    if (v === 'CIRCLE') entitati.push({ strat, forma: { fel: 'cerc', cx: Number(una(10)), cy: Number(una(20)), r: Number(una(40)) } });
    else if (v === 'LINE') entitati.push({ strat, forma: { fel: 'linie', a: [Number(una(10)), Number(una(20))], b: [Number(una(11)), Number(una(21))] } });
    else {
      assert.ok(toate(42).every((b) => b === 0), 'o polilinie cu arce');
      const xs = toate(10), ys = toate(20);
      entitati.push({ strat, forma: dinVarfuri(xs.map((x, k) => [x, ys[k]!] as const), (Number(una(70)) & 1) === 1) });
    }
  }
  return { straturi, entitati };
}

/** Aceeași formă, cu linia în oricare sens (sensul fantei nu contează pentru laser). */
function egala(a: Forma, b: Forma): boolean {
  if (a.fel === 'linie' && b.fel === 'linie') {
    const e = (p: readonly [number, number], q: readonly [number, number]): boolean => p[0] === q[0] && p[1] === q[1];
    return (e(a.a, b.a) && e(a.b, b.b)) || (e(a.a, b.b) && e(a.b, b.a));
  }
  return JSON.stringify(a) === JSON.stringify(b);
}

test('exportul de acum e fișierele de aur ale laserului, octet cu octet (SVG, DXF); fișa le poartă amprentele', () => {
  const f = fisiereLaser17();
  assert.deepEqual(f.map((x) => x.nume), FISIERE_LASER.map((x) => x.nume));
  for (const x of f) {
    assert.equal(x.text, aur(x.nume), `${x.nume} diferă de ce exportă aplicația acum: rulează node test/placi/placa-17/laser.ts`);
    assert.ok(FISA.includes(sha(x.text)), `fișa n-are amprenta lui ${x.nume}`);
    assert.deepEqual([x.entitati, x.straturi], [5, 3]);
  }
});

test('documentul plăcii laserului trece de ușă la versiunea curentă; fiecare fel are stratul lui (ADR 0390 §2)', () => {
  const doc = documentLaser17();
  assert.equal(doc.schema, VERSIUNE_SCHEMA);
  assert.deepEqual(doc.foi[0]!.stoc, { latime: 100, inaltime: 80, grosime: 3 });
  assert.deepEqual(doc.piese[0]!.operatii.map((o) => [o.id, o.tip, o.latura, o.adancime]), [
    ['taie', 'profil', 'exterior', 3], ['gaura', 'profil', 'interior', 3], ['fanta', 'profil', 'pe-linie', 3],
    ['marcaj', 'profil', 'pe-linie', 0.3], ['gravura', 'buzunar', 'interior', 0.3],
  ]);
  // Ce arată fereastra: trei profile prin foaie (Tăiere), un profil puțin adânc (Marcare), un buzunar puțin adânc (Gravare).
  assert.deepEqual(rezumatLaser(doc, 0), [
    { fel: 'profil-prin', forme: 3, strat: 'TAIERE' }, { fel: 'profil', forme: 1, strat: 'MARCARE' }, { fel: 'buzunar', forme: 1, strat: 'GRAVARE' },
  ]);
});

test('SVG-ul plăcii, citit de probă: foaia în mm, straturile în ordine, cu culorile lor, și formele pe hârtie, gaura și fanta înaintea conturului', () => {
  const s = citesteSvg(aur('placa-17-laser.svg'));
  assert.equal(s.cutie, '100mm 80mm 0 0 100 80');
  assert.deepEqual(s.straturi.map((x) => [x.strat, x.culoare]), Object.entries(CULOARE).map(([k, c]) => [k, c.hex]));
  for (const x of s.straturi) {
    const h = PE_HARTIE[x.strat]!;
    assert.equal(x.forme.length, h.length, `${x.strat}: ${x.forme.length} forme`);
    x.forme.forEach((f, k) => assert.ok(egala(f, h[k]!), `${x.strat}[${k}]: ${JSON.stringify(f)} față de ${JSON.stringify(h[k])}`));
  }
});

test('DXF-ul plăcii, citit de probă: straturile cu ACI și culoarea exactă (420), entitățile în ordine, pe hârtie', () => {
  const d = citesteDxf(aur('placa-17-laser.dxf'));
  for (const [k, c] of Object.entries(CULOARE)) assert.deepEqual(d.straturi.get(k), { aci: c.aci, rgb: c.rgb }, `stratul ${k}`);
  const asteptat = Object.entries(PE_HARTIE).flatMap(([strat, f]) => f.map((forma) => ({ strat, forma })));
  assert.equal(d.entitati.length, asteptat.length);
  d.entitati.forEach((e, k) => {
    assert.equal(e.strat, asteptat[k]!.strat, `entitatea ${k}`);
    assert.ok(egala(e.forma, asteptat[k]!.forma), `entitatea ${k}: ${JSON.stringify(e.forma)} față de ${JSON.stringify(asteptat[k]!.forma)}`);
  });
});

test('pe hârtie, ce măsoară owner-ul: marginile găurii, fanta în piesă, marcajul și gravura departe de tăieturi', () => {
  const [gaura, fanta, contur] = PE_HARTIE.TAIERE as [Forma & { fel: 'cerc' }, Forma & { fel: 'linie' }, Forma & { fel: 'dreptunghi' }];
  // Gaura e la mijlocul piesei pe X (20 de fiecare parte) și pe Y (10 de fiecare parte): o piesă mișcată o lasă strâmbă.
  assert.deepEqual([gaura.cx - gaura.r - contur.x0, contur.x1 - (gaura.cx + gaura.r)], [20, 20]);
  assert.deepEqual([gaura.cy - gaura.r - contur.y0, contur.y1 - (gaura.cy + gaura.r)], [10, 10]);
  // Fanta pornește la 10 sub piesă și intră 10 în ea, din latura de jos.
  assert.deepEqual([contur.y0 - fanta.a[1], fanta.b[1] - contur.y0, fanta.a[0]], [10, 10, 65]);
  // Marcajul și gravura stau înăuntrul piesei, la cel puțin 3 de orice tăietură (fasciculul nu le atinge).
  const m = PE_HARTIE.MARCARE![0] as Forma & { fel: 'dreptunghi' }, g = PE_HARTIE.GRAVARE![0] as Forma & { fel: 'dreptunghi' };
  for (const r of [m, g]) {
    assert.ok(r.x0 - contur.x0 >= 3 && contur.x1 - r.x1 >= 3 && r.y0 - contur.y0 >= 3 && contur.y1 - r.y1 >= 3, 'prea aproape de contur');
    const dx = Math.max(r.x0 - gaura.cx, 0, gaura.cx - r.x1), dy = Math.max(r.y0 - gaura.cy, 0, gaura.cy - r.y1);
    assert.ok(Math.hypot(dx, dy) - gaura.r >= 3, 'prea aproape de gaură');
    // Distanța de la dreptunghi la segmentul fantei (vertical, de la y = fanta.a[1] la fanta.b[1]).
    const fx = Math.max(r.x0 - fanta.a[0], 0, fanta.a[0] - r.x1);
    const fy = Math.max(r.y0 - Math.max(fanta.a[1], fanta.b[1]), 0, Math.min(fanta.a[1], fanta.b[1]) - r.y1);
    assert.equal(fanta.a[0], fanta.b[0], 'fanta nu mai e verticală: proba distanței trebuie refăcută');
    assert.ok(Math.hypot(fx, fy) >= 3, 'prea aproape de fantă');
  }
});
