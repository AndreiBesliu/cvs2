/**
 * „Taie cu ghilotina” (ADR 0308 §2, felia 17.B↑b), pe hârtie și pe oracolul simulării: liniile comune ale dreptunghiurilor
 * așezate la distanța frezei, cu marginile tăiate exact și nimic tăiat înăuntrul lor; liniile separate când golul e mai mare decât
 * freza; tăietura de ajustare a unei piese mai scunde decât banda ei; refuzurile; comenzile într-un pas, cu inversa exactă; programul
 * exportat cu despărțirile, judecat de oracolul simulării.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './limbi.ts';
import { comenziGhilotina, liniiGhilotina, planGhilotina, type CutieGh, type LinieGhilotina } from '../../src/model/ghilotina.ts';
import { ASEZARE_IMPLICITA, planAsezare } from '../../src/model/asezare.ts';
import { documentNou, operatieImplicita, type Document, type Foaie, type Instanta, type Operatie, type Piesa } from '../../src/model/document.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { jsonCanonic } from '../../src/model/jsonCanonic.ts';
import { anuleaza, executa, istoricNou } from '../../src/model/jurnal.ts';
import { calculeazaExportul } from '../../src/jobs/calculCam.ts';
import { judeca } from '../oracles/simulare.ts';
import { textProgram } from '../../src/post/octeti.ts';

const ID = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const GROSIME = 10;

/** Un dreptunghi `l × h` din origine, tăiat pe dinafară prin foaie (freza `d`, pasul 5); opțional, o gaură rotundă în mijloc. */
function dreptunghi(id: string, l: number, h: number, d = 6, cuGaura = false, schimba: Partial<Operatie> = {}): Piesa {
  const forma = { tip: 'dreptunghi', latime: l, inaltime: h, razaColt: 0 } as const;
  const o = operatieImplicita('r', forma);
  const ext: Operatie = { ...o, id: 'ext', noduri: ['r'], latura: 'exterior', adancime: GROSIME, pas: 5, scula: { ...o.scula, diametru: d }, ...schimba };
  if (!cuGaura) return { id, radacina: { tip: 'element', id: 'r', forma, matrice: ID }, operatii: [ext] };
  const cerc = { tip: 'cerc', raza: 5 } as const;
  const gaura: Operatie = { ...ext, id: 'g', noduri: ['c'], latura: 'interior', adancime: 3, pas: 3 };
  return {
    id, operatii: [ext, gaura],
    radacina: { tip: 'grup', id: 'gr', matrice: ID, copii: [{ tip: 'element', id: 'r', forma, matrice: ID }, { tip: 'element', id: 'c', forma: cerc, matrice: { ...ID, e: l / 2, f: h / 2 } }] },
  };
}
const inst = (id: string, piesa: string, x = 0, y = 0, rotire = 0): Instanta => ({ id, piesa, x, y, rotire });
const foaie = (instante: Instanta[], latime = 300, inaltime = 200): Foaie => ({ id: 'f1', stoc: { latime, inaltime, grosime: GROSIME }, instante });
const proiect = (f: Foaie, piese: Piesa[]): Document => ({ ...documentNou({ latime: 300, inaltime: 200, grosime: GROSIME }), piese, foi: [f] });
const c = (x0: number, y0: number, x1: number, y1: number): CutieGh => ({ x0, y0, x1, y1 });
const linii = (r: ReturnType<typeof liniiGhilotina>): LinieGhilotina[] => {
  if (!r.ok) throw new Error(r.motiv);
  return r.linii;
};

test('pe hârtie, grila 2 × 2 la distanța frezei (6): o linie comună între benzi, câte una între piese, conturul la urmă', () => {
  // Zona drumului: (7, 7)–(219, 139), mai lată decât înaltă: întâi linia dintre benzi, y = 73 (golul 70–76, cât freza), apoi în
  // fiecare bandă x = 113 (golul 110–116). Cele mai adânci întâi: cele două scurte, apoi cea lungă, apoi conturul.
  const l = linii(liniiGhilotina([c(10, 10, 110, 70), c(116, 10, 216, 70), c(10, 76, 110, 136), c(116, 76, 216, 136)], 6));
  assert.deepEqual(l, [
    { x0: 113, y0: 7, x1: 113, y1: 73, treapta: 2 }, { x0: 113, y0: 73, x1: 113, y1: 139, treapta: 2 },
    { x0: 7, y0: 73, x1: 219, y1: 73, treapta: 1 },
    { x0: 7, y0: 7, x1: 219, y1: 7, treapta: 0 }, { x0: 219, y0: 7, x1: 219, y1: 139, treapta: 0 },
    { x0: 219, y0: 139, x1: 7, y1: 139, treapta: 0 }, { x0: 7, y0: 139, x1: 7, y1: 7, treapta: 0 },
  ]);
  // Lungimea tăiată: 2 × 66 + 212 + 2 × (212 + 132) = 1 032, față de 4 × 2 × (106 + 66) = 1 376 cu un profil pe fiecare.
  const lung = l.reduce((s, x) => s + Math.hypot(x.x1 - x.x0, x.y1 - x.y0), 0);
  assert.equal(lung, 1032);
});

test('pe hârtie: o piesă mai scundă decât banda își primește tăietura de ajustare; un gol mai mare decât freza, două linii', () => {
  // A (10, 10)–(110, 70), B (116, 10)–(166, 40): pe y nu se despart (se suprapun), deci întâi x = 113; în bucata lui B (x 113–169,
  // y 7–73), latura de sus a lui B se taie cu y = 43.
  assert.deepEqual(linii(liniiGhilotina([c(10, 10, 110, 70), c(116, 10, 166, 40)], 6)).slice(0, 2), [
    { x0: 113, y0: 43, x1: 169, y1: 43, treapta: 2 }, { x0: 113, y0: 7, x1: 113, y1: 73, treapta: 1 },
  ]);
  // Golul de 10 (60–70) cu freza 6: două linii, la 63 și 67.
  const l = linii(liniiGhilotina([c(10, 10, 60, 60), c(70, 10, 120, 60)], 6));
  assert.deepEqual(l.filter((x) => x.treapta === 1).map((x) => x.x0), [63, 67]);
});

test('refuzurile liniilor: un gol sub freză, o roată care nu se desparte cu linii drepte', () => {
  assert.deepEqual(liniiGhilotina([c(10, 10, 60, 60), c(64, 10, 120, 60)], 6), { ok: false, motiv: 'distanta' });
  const roata = [c(0, 0, 20, 10), c(26, 0, 36, 20), c(16, 26, 36, 36), c(0, 16, 10, 36), c(13, 13, 23, 23)];
  assert.deepEqual(liniiGhilotina(roata, 2), { ok: false, motiv: 'ghilotina' });
});

/**
 * Pe hârtie, pentru orice linie: discul frezei (raza R) nu intră în nicio cutie; fiecare latură a fiecărei cutii are, la R de ea,
 * în afară, o linie paralelă care o acoperă cap-coadă. Independent de cum se construiesc liniile.
 */
function judecaLiniile(cutii: readonly CutieGh[], l: readonly LinieGhilotina[], D: number): string | null {
  const R = D / 2, eps = 1e-6;
  for (const x of l) {
    for (const b of cutii) {
      // Distanța de la segmentul axial la dreptunghi.
      const dx = Math.max(b.x0 - Math.max(x.x0, x.x1), Math.min(x.x0, x.x1) - b.x1, 0);
      const dy = Math.max(b.y0 - Math.max(x.y0, x.y1), Math.min(x.y0, x.y1) - b.y1, 0);
      if (Math.hypot(dx, dy) < R - 0.006) return `linia ${JSON.stringify(x)} intră în ${JSON.stringify(b)}`;
    }
  }
  const acopera = (vert: boolean, v: number, a: number, b: number): boolean => l.some((x) => (vert
    ? Math.abs(x.x0 - v) < 0.006 && Math.abs(x.x1 - v) < 0.006 && Math.min(x.y0, x.y1) <= a + eps && Math.max(x.y0, x.y1) >= b - eps
    : Math.abs(x.y0 - v) < 0.006 && Math.abs(x.y1 - v) < 0.006 && Math.min(x.x0, x.x1) <= a + eps && Math.max(x.x0, x.x1) >= b - eps));
  for (const b of cutii) {
    if (!acopera(true, b.x0 - R, b.y0, b.y1) || !acopera(true, b.x1 + R, b.y0, b.y1)
      || !acopera(false, b.y0 - R, b.x0, b.x1) || !acopera(false, b.y1 + R, b.x0, b.x1)) return `latura netăiată la ${JSON.stringify(b)}`;
  }
  return null;
}

test('pe 40 de foi așezate pe benzi la întâmplare, la distanța frezei: fiecare latură tăiată, nicio linie în piese', () => {
  let s = 777;
  const r = (): number => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
  for (let caz = 0; caz < 40; caz++) {
    const D = [3, 6, 8][caz % 3]!;
    const n = 2 + Math.floor(r() * 14);
    const piese = Array.from({ length: n }, (_, k) => dreptunghi(`p${k}`, 15 + Math.floor(r() * 90), 15 + Math.floor(r() * 70), D));
    const doc = proiect(foaie(piese.map((p) => inst(`i${p.id}`, p.id)), 400, 300), piese);
    const a = planAsezare(doc, piese.map((p) => `i${p.id}`), 'f1', { ...ASEZARE_IMPLICITA, asezarea: 'benzi', distantaX: D, distantaY: D, margineX: D, margineY: D });
    assert.ok(a.ok);
    const pe = a.locuri.filter((x) => x.foaie === 'f1');
    const cutii = pe.map((x) => {
      const p = piese.find((q) => `i${q.id}` === x.id)!;
      const f = p.radacina.tip === 'element' ? p.radacina.forma : null;
      assert.ok(f?.tip === 'dreptunghi');
      return c(x.x, x.y, x.x + f.latime, x.y + f.inaltime);
    });
    // Lungimea tăiată nu scade mereu: liniile merg de la o margine la alta a bucății, și peste deșeu (o bandă cu o piesă scundă);
    // scade pe piesele de aceeași mărime (grila de mai sus). Aici, doar corectitudinea.
    assert.equal(judecaLiniile(cutii, linii(liniiGhilotina(cutii, D)), D), null, `cazul ${caz}`);
  }
});

/** Foaia cu patru dreptunghiuri 100 × 60 în grilă, la 6 (freza Ø6), unul cu gaură. */
function grila(): Document {
  const piese = [dreptunghi('A', 100, 60, 6, true), dreptunghi('B', 100, 60), dreptunghi('C', 100, 60), dreptunghi('E', 100, 60)];
  return proiect(foaie([inst('iA', 'A', 10, 10), inst('iB', 'B', 116, 10), inst('iC', 'C', 10, 76), inst('iE', 'E', 116, 76)]), piese);
}

test('comenzile: profilele exterioare scoase (gaura rămâne), piesa liniilor cu profilul pe linie, prin foaie, despărțire; într-un pas', () => {
  const doc = grila();
  const plan = planGhilotina(doc, ['iA', 'iB', 'iC', 'iE'], 'f1');
  assert.ok(plan.ok);
  const { comenzi, id } = comenziGhilotina(doc, 'f1', plan);
  const h = executa(istoricNou(doc), { tip: 'lot', comenzi });
  assert.ok(incarca(JSON.parse(JSON.stringify(h.doc))).ok, 'documentul de după trece de ușă');
  assert.equal(jsonCanonic({ ...anuleaza(h).doc, rev: doc.rev }), jsonCanonic(doc), 'anularea dă documentul de dinainte');
  const dupa = h.doc;
  assert.deepEqual(dupa.piese.filter((p) => p.id !== id).map((p) => p.operatii.map((o) => o.id)), [['g'], [], [], []]);
  const g = dupa.piese.find((p) => p.id === id)!;
  assert.equal(g.operatii.length, 1);
  const o = g.operatii[0]!;
  assert.deepEqual([o.tip, o.latura, o.adancime, o.pas, o.despartire, o.scula.diametru, o.noduri.length], ['profil', 'pe-linie', GROSIME, 5, true, 6, 7]);
  assert.deepEqual(dupa.foi[0]!.instante.at(-1), { id, piesa: id, x: 0, y: 0, rotire: 0 });
});

test('refuzurile planului: nimic, o formă care nu e dreptunghi, freze diferite, profil sub grosime, urechi, piesă pusă și în afară', () => {
  const doc = grila();
  assert.deepEqual(planGhilotina(doc, [], 'f1'), { ok: false, motiv: 'nimic' });
  const cerc: Piesa = { ...dreptunghi('K', 10, 10), radacina: { tip: 'element', id: 'r', forma: { tip: 'cerc', raza: 20 }, matrice: ID } };
  const cuCerc = proiect(foaie([...doc.foi[0]!.instante, inst('iK', 'K', 250, 150)]), [...doc.piese, cerc]);
  assert.deepEqual(planGhilotina(cuCerc, ['iA', 'iK'], 'f1'), { ok: false, motiv: 'forma' });
  const rotit = proiect(foaie([inst('iA', 'A', 50, 50, 30)]), [doc.piese[0]!]);
  assert.deepEqual(planGhilotina(rotit, ['iA'], 'f1'), { ok: false, motiv: 'forma' });
  const alta = proiect(foaie([inst('iA', 'A', 10, 10), inst('iZ', 'Z', 120, 10)]), [doc.piese[0]!, dreptunghi('Z', 50, 50, 8)]);
  assert.deepEqual(planGhilotina(alta, ['iA', 'iZ'], 'f1'), { ok: false, motiv: 'freze' });
  const putin = proiect(foaie([inst('iZ', 'Z', 10, 10)]), [dreptunghi('Z', 50, 50, 6, false, { adancime: 6 })]);
  assert.deepEqual(planGhilotina(putin, ['iZ'], 'f1'), { ok: false, motiv: 'adancime' });
  const urechi = proiect(foaie([inst('iZ', 'Z', 10, 10)]), [dreptunghi('Z', 50, 50, 6, false, { urechi: { numar: 2, latime: 6, grosime: 2 } })]);
  assert.deepEqual(planGhilotina(urechi, ['iZ'], 'f1'), { ok: false, motiv: 'urechi' });
  const doua: Document = { ...doc, foi: [doc.foi[0]!, { id: 'f2', stoc: { latime: 300, inaltime: 200, grosime: GROSIME }, instante: [inst('iB2', 'B', 10, 10)] }] };
  assert.deepEqual(planGhilotina(doua, ['iA', 'iB', 'iC', 'iE'], 'f1'), { ok: false, motiv: 'legata' });
  // Rotit cu 90°: tot un dreptunghi paralel cu axele.
  assert.ok(planGhilotina(proiect(foaie([inst('iA', 'A', 100, 10, 90)]), [doc.piese[0]!]), ['iA'], 'f1').ok);
});

test('programul exportat: dreptunghiurile tăiate exact pe margini, prin toată foaia; nimic înăuntrul lor, afară de gaură; despărțirile la urmă', async () => {
  const doc = grila();
  const plan = planGhilotina(doc, ['iA', 'iB', 'iC', 'iE'], 'f1');
  assert.ok(plan.ok);
  const dupa = executa(istoricNou(doc), { tip: 'lot', comenzi: comenziGhilotina(doc, 'f1', plan).comenzi }).doc;
  const r = await calculeazaExportul(dupa, { origine: 'stanga-jos', z0: 'sus', strategieScula: 'fisiere-separate' });
  assert.ok(r.ok, r.ok ? '' : r.motiv);
  const text = r.fisiere.map((f) => textProgram(f)).join('\n');
  // Gaura (profil interior) înaintea despărțirilor.
  const unde = (s: string): number => text.indexOf(s);
  assert.ok(unde('(iA/c') >= 0 && unde('(iA/c') < unde('(e5/l1'), 'gaura înaintea liniilor');
  const g = { x0: 0, y0: 0, latime: 230, inaltime: 150, celula: 0.5 };
  const o = judeca(text, g, { tip: 'plata', diametru: 6 });
  const cutii = [c(10, 10, 110, 70), c(116, 10, 216, 70), c(10, 76, 110, 136), c(116, 76, 216, 136)];
  let rau = '';
  for (let k = 0; k < o.z.length && !rau; k++) {
    const x = g.x0 + ((k % o.nx) + 0.5) * g.celula, y = g.y0 + (Math.floor(k / o.nx) + 0.5) * g.celula;
    const z = o.z[k]!;
    const inauntru = cutii.some((b) => x > b.x0 + 0.3 && x < b.x1 - 0.3 && y > b.y0 + 0.3 && y < b.y1 - 0.3);
    const gaura = Math.hypot(x - 60, y - 40) < 5 + 0.3;
    if (inauntru && !gaura && z < -o.marja - 1e-3) rau = `tăiat în piesă la (${x}, ${y}): ${z}`;
    // Pe inelul de lângă fiecare margine, în afară (0,3 … 2,7), lemnul e tăiat prin toată foaia.
    const langa = cutii.some((b) => {
      const ex = x > b.x0 - 2.7 && x < b.x1 + 2.7 && y > b.y0 - 2.7 && y < b.y1 + 2.7;
      const in_ = x > b.x0 - 0.3 && x < b.x1 + 0.3 && y > b.y0 - 0.3 && y < b.y1 + 0.3;
      return ex && !in_;
    });
    if (langa && z > -GROSIME + o.marja + 1e-3) rau = `netăiat lângă margine la (${x}, ${y}): ${z}`;
  }
  assert.equal(rau, '');
});
