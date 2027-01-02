/**
 * Felia 28.9↑g-6 (recenzia lui 28.9↑g-5): ce stă în interiorul unui rând se judeca doar pe prima instanță a fiecărei piese de pe
 * foaie. O placă pusă de două ori pe o foaie, cu cercul doar în a doua, nu spunea niciun risc când omul tăia placa înaintea
 * cercului, deși programul o desprindea. Acum cuprinderile se adună pe toate instanțele (`cuprinseFoaie`), și ale pieselor comune.
 * Proba pe proprietăți e a recenzentului (sonda lui), cu oracolul riscului scris pe geometria fiecărei instanțe de pe foaie și cu
 * programul fiecărei foi din lucrare (`ordinePasi`), iar listele, ca fereastra, cu `cuprinseFoaie`.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cheiePas, ordinePasi } from '../../src/model/finisare.ts';
import { doarFoaia } from '../../src/model/foi.ts';
import { grupeFoi } from '../../src/model/foiExport.ts';
import { elementeFoaie } from '../../src/model/lume.ts';
import { cuprinse } from '../../src/model/ordine.ts';
import { conturDreptunghi } from '../../src/geom/conturBaza.ts';
import { cuprinseFoaie } from '../../src/model/cuprinseFoaie.ts';
import { riscuriToate, type RandOrdine } from '../../src/ui/ordineExport.ts';
import type { Document, Operatie } from '../../src/model/document.ts';

const patrat = (x: number, y: number, l: number) => conturDreptunghi(x, y, l, l);

test('aceeași cheie de două ori (două instanțe): cuprinderile se adună, nu le ia pe cele ale ultimei', () => {
  const rez = cuprinse([
    { cheie: 'r/o', piesa: 'r', contururi: [patrat(0, 0, 10)], punct: { x: 0, y: 0 } },
    { cheie: 'r/o', piesa: 'r', contururi: [patrat(100, 0, 10)], punct: { x: 100, y: 0 } },
    { cheie: 'c/o', piesa: 'c', contururi: [], punct: { x: 5, y: 5 } },
    { cheie: 'd/o', piesa: 'd', contururi: [], punct: { x: 105, y: 5 } },
  ]);
  assert.deepEqual([...(rez.get('r/o') ?? [])].sort(), ['c/o', 'd/o']);
});

const ID = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const scula = { numar: 1, nume: 'freza plata', diametru: 6 };
const op = (id: string, nod: string, latura: 'exterior' | 'interior' | 'pe-linie'): Operatie => ({
  id, tip: 'profil', noduri: [nod], scula, latura, sens: 'urcare', adancime: 3, pas: 3, urechi: null, rampa: null, intrari: null, colturi: null,
});

function aleator(samanta: number): () => number {
  let s = samanta >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let x = s;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
const amestecat = <T>(l: readonly T[], r: () => number): T[] => {
  const a = [...l];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j] as T, a[i] as T]; }
  return a;
};

type Caz = { doc: Document; mari: string[]; mici: string[] };

/** Piese mari: dreptunghi 80×60 cu exterior și, uneori, gaura (cerc r 8 în centru, interior). Piese mici: cerc r 6, interior sau pe linie. */
function docAleator(r: () => number, multe: boolean): Caz {
  const nm = 1 + Math.floor(r() * 3), nmic = 1 + Math.floor(r() * 3), nf = 2 + Math.floor(r() * 3);
  const piese: Document['piese'][number][] = [];
  const mari: string[] = [], mici: string[] = [];
  for (let i = 0; i < nm; i++) {
    const id = `M${String(i)}`; mari.push(id);
    const cuGaura = r() < 0.5;
    piese.push({
      id, radacina: { tip: 'grup', id: 'g', matrice: { ...ID }, copii: [
        { tip: 'element', id: 'a', forma: { tip: 'dreptunghi', latime: 80, inaltime: 60, razaColt: 0 }, matrice: { ...ID } },
        ...(cuGaura ? [{ tip: 'element' as const, id: 'b', forma: { tip: 'cerc' as const, raza: 8 }, matrice: { ...ID, e: 60, f: 30 } }] : []),
      ] },
      operatii: [op('ext', 'a', 'exterior'), ...(cuGaura ? [op('gaura', 'b', 'interior')] : [])],
    } as Document['piese'][number]);
  }
  for (let i = 0; i < nmic; i++) {
    const id = `m${String(i)}`; mici.push(id);
    piese.push({
      id, radacina: { tip: 'element', id: 'c', forma: { tip: 'cerc', raza: 6 }, matrice: { ...ID } },
      operatii: [op('o', 'c', r() < 0.7 ? 'interior' : 'pe-linie')],
    } as Document['piese'][number]);
  }
  // Locurile: pe fiecare foaie, piesele mari pe un rând (x = 10 + 100 j), cele mici fie înăuntrul unei mari (x+20, y+30), fie
  // jos, în afara oricărei mari (y 150). Fiecare piesă pe cel puțin o foaie.
  const foi: Document['foi'] = [];
  const pe = piese.map(() => { const s = new Set<number>([Math.floor(r() * nf)]); for (let k = 0; k < nf; k++) if (r() < 0.5) s.add(k); return s; });
  for (let k = 0; k < nf; k++) {
    const instante: Document['foi'][number]['instante'][number][] = [];
    const mariAici: Array<{ x: number; y: number }> = [];
    let j = 0;
    piese.forEach((p, ip) => {
      if (!(pe[ip] as Set<number>).has(k) || !mari.includes(p.id)) return;
      const n = multe && r() < 0.4 ? 2 : 1;
      for (let t = 0; t < n; t++) {
        const x = 10 + 100 * j, y = 10; j++;
        mariAici.push({ x, y });
        instante.push({ id: `${p.id}-${String(k)}-${String(t)}`, piesa: p.id, x, y, rotire: 0 });
      }
    });
    let jm = 0;
    piese.forEach((p, ip) => {
      if (!(pe[ip] as Set<number>).has(k) || !mici.includes(p.id)) return;
      const inauntru = mariAici.length > 0 && r() < 0.6;
      const m = inauntru ? mariAici[Math.floor(r() * mariAici.length)] as { x: number; y: number } : null;
      // În mare: pe locul gol din stânga (x + 20, y + 30); afară: jos.
      const x = m ? m.x + 20 + 0 : 20 + 30 * jm, y = m ? m.y + 30 : 150;
      if (!m) jm++;
      // Două piese mici în aceeași mare se suprapun: le mutăm puțin pe y.
      instante.push({ id: `${p.id}-${String(k)}`, piesa: p.id, x, y: m ? y + (instante.filter((i) => i.piesa.startsWith('m') && i.x === x).length * 2) : y, rotire: 0 });
    });
    foi.push({ id: `f${String(k + 1)}`, stoc: { latime: 600, inaltime: 300, grosime: 18 }, instante });
  }
  return { doc: { schema: 1, rev: 0, piese, foi } as unknown as Document, mari, mici };
}

const cuRanguri = (d: Document, ordine: readonly string[]): Document => {
  const loc = new Map(ordine.map((c, i) => [c, i] as const));
  return { ...d, piese: d.piese.map((p) => ({ ...p, operatii: p.operatii.map((o) => ((r) => (r === undefined ? o : { ...o, rang: r }))(loc.get(`${p.id}/${o.id}`))) })) };
};

/** Riscul real pe programul foii: exteriorul unei piese înaintea altei operații a ei sau a unei piese aflate într-o instanță a ei, pe foaie. */
function riscReal(d: Document, k: number, program: readonly string[]): Array<{ ext: string; dupa: string }> {
  const f = d.foi[k]!;
  const piese = new Map(d.piese.map((p) => [p.id, p]));
  const out: Array<{ ext: string; dupa: string }> = [];
  const latura = (c: string): string => { const [p, o] = c.split('/'); return piese.get(p!)?.operatii.find((x) => x.id === o)?.latura ?? ''; };
  // Centrul fiecărei instanțe a unei piese mici (cerc la originea elementului), în lume.
  const centre = (piesa: string): Array<{ x: number; y: number }> => f.instante.filter((i) => i.piesa === piesa).map((i) => ({ x: i.x, y: i.y }));
  const dreptunghiuri = (piesa: string): Array<{ x: number; y: number }> => f.instante.filter((i) => i.piesa === piesa).map((i) => ({ x: i.x, y: i.y }));
  program.forEach((c, i) => {
    if (latura(c) !== 'exterior') return;
    const P = c.split('/')[0]!;
    for (const y of program.slice(i + 1)) {
      if (latura(y) === 'exterior') continue;
      const Q = y.split('/')[0]!;
      let in_ = Q === P;
      if (!in_ && Q.startsWith('m')) in_ = centre(Q).some((cc) => dreptunghiuri(P).some((r) => cc.x > r.x && cc.x < r.x + 80 && cc.y > r.y && cc.y < r.y + 60));
      if (in_) out.push({ ext: c, dupa: y });
    }
  });
  return out;
}


/** Un document cu o foaie: R (dreptunghiul 100 × 80, exterior) și C (cercul r 15, interior), cu instanțele date. */
function docRC(instante: ReadonlyArray<{ id: string; piesa: string; x: number; y: number }>): Document {
  return {
    schema: 1, rev: 0,
    piese: [
      { id: 'r', radacina: { tip: 'element', id: 'a', matrice: { ...ID }, forma: { tip: 'dreptunghi', latime: 100, inaltime: 80, razaColt: 0 } }, operatii: [op('o', 'a', 'exterior')] },
      { id: 'c', radacina: { tip: 'element', id: 'b', matrice: { ...ID }, forma: { tip: 'cerc', raza: 15 } }, operatii: [op('o', 'b', 'interior')] },
    ],
    foi: [{ id: 'f1', stoc: { latime: 400, inaltime: 200, grosime: 18 }, instante: instante.map((i) => ({ ...i, rotire: 0 })) }],
  } as unknown as Document;
}
const pe = (d: Document): Map<string, string[]> => cuprinseFoaie(d, new Set(d.piese.map((p) => p.id)), new Map(elementeFoaie(d, 0).map((e) => [e.idLume, e])));

test('R de două ori pe foaie, C doar în a doua: C stă în R (cazul recenziei)', () => {
  assert.deepEqual(pe(docRC([{ id: 'r1', piesa: 'r', x: 20, y: 20 }, { id: 'r2', piesa: 'r', x: 150, y: 20 }, { id: 'c1', piesa: 'c', x: 200, y: 60 }])).get('r/o'), ['c/o']);
  // Și invers, cu C în prima: la fel (înainte, doar așa).
  assert.deepEqual(pe(docRC([{ id: 'r1', piesa: 'r', x: 20, y: 20 }, { id: 'r2', piesa: 'r', x: 150, y: 20 }, { id: 'c1', piesa: 'c', x: 70, y: 60 }])).get('r/o'), ['c/o']);
  // C în afara ambelor: nimic.
  assert.equal(pe(docRC([{ id: 'r1', piesa: 'r', x: 20, y: 20 }, { id: 'r2', piesa: 'r', x: 150, y: 20 }, { id: 'c1', piesa: 'c', x: 330, y: 160 }])).get('r/o'), undefined);
});

test('C de două ori, prima în afara lui R, a doua în R: C stă în R', () => {
  assert.deepEqual(pe(docRC([{ id: 'r1', piesa: 'r', x: 150, y: 20 }, { id: 'c1', piesa: 'c', x: 50, y: 60 }, { id: 'c2', piesa: 'c', x: 200, y: 60 }])).get('r/o'), ['c/o']);
});

test('doar piesele date: o piesă din afara listei nu e cuprinsă', () => {
  const d = docRC([{ id: 'r1', piesa: 'r', x: 20, y: 20 }, { id: 'c1', piesa: 'c', x: 70, y: 60 }]);
  assert.equal(cuprinseFoaie(d, new Set(['r']), new Map(elementeFoaie(d, 0).map((e) => [e.idLume, e]))).get('r/o'), undefined);
});

test('finisarea unui relief din a doua placă: punctul ei e centrul reliefului, deci stă în placă (ADR 0312 §7)', () => {
  const finisare = { ...op('fin', 'z', 'exterior'), tip: 'finisare', latura: undefined, scula: { numar: 2, nume: 'bila', diametru: 6, forma: { tip: 'bila' } } };
  const d = {
    schema: 1, rev: 0,
    piese: [
      { id: 'r', radacina: { tip: 'element', id: 'a', matrice: { ...ID }, forma: { tip: 'dreptunghi', latime: 100, inaltime: 80, razaColt: 0 } }, operatii: [op('o', 'a', 'exterior')] },
      { id: 'z', radacina: { tip: 'element', id: 'z', matrice: { ...ID }, forma: { tip: 'relief', nx: 120, ny: 100, celula: 1, straturi: [] } }, operatii: [finisare] },
    ],
    // Relieful (120 × 100, colțul la x 140, y 10): centrul la (200, 60), în a doua placă (x 150 … 250, y 20 … 100); colțul, în
    // afara ambelor plăci.
    foi: [{ id: 'f1', stoc: { latime: 400, inaltime: 200, grosime: 18 }, instante: [
      { id: 'r1', piesa: 'r', x: 20, y: 20, rotire: 0 }, { id: 'r2', piesa: 'r', x: 150, y: 20, rotire: 0 }, { id: 'z1', piesa: 'z', x: 140, y: 10, rotire: 0 },
    ] }],
  } as unknown as Document;
  assert.deepEqual(pe(d).get('r/o'), ['z/fin']);
});

/** Listele foilor și ce stă înăuntrul fiecărui rând, ca fereastra (ExportConectat): piesele foii și cele comune, `cuprinseFoaie`. */
function listeCaFereastra(d: Document): { chei: string[][]; inauntru: Map<string, string[]>[] } {
  const piese = new Map(d.piese.map((p) => [p.id, p]));
  const chei: string[][] = [], inauntru: Map<string, string[]>[] = [];
  grupeFoi(d).forEach((gr, k) => {
    const f = d.foi[k]!;
    const ids = [...gr.piese.map((x) => x.piesa), ...gr.comune.flatMap((c) => c.piese)];
    inauntru.push(cuprinseFoaie(doarFoaia(d, f.id), new Set(ids), new Map(elementeFoaie(d, k).map((e) => [e.idLume, e]))));
    chei.push(ids.flatMap((id) => (piese.get(id)?.operatii ?? []).map((o) => `${id}/${o.id}`)));
  });
  return { chei, inauntru };
}

function ruleaza(cazuri: number, multe: boolean, samanta0: number): { lipsa: string[]; fals: string[]; nepotrivite: string[]; riscante: number } {
  const lipsa: string[] = [], fals: string[] = [], nepotrivite: string[] = [];
  let riscante = 0;
  for (let caz = 0; caz < cazuri; caz++) {
    const r = aleator(samanta0 + caz);
    const { doc } = docAleator(r, multe);
    const { chei, inauntru } = listeCaFereastra(doc);
    const foi = chei.map((l) => amestecat(l, r));
    const piese = new Map(doc.piese.map((p) => [p.id, p]));
    const randuri = (k: number): Map<string, RandOrdine> => new Map((foi[k] ?? []).map((c) => {
      const [p, o] = c.split('/');
      const lat = piese.get(p!)?.operatii.find((x) => x.id === o)?.latura as RandOrdine['latura'];
      return [c, { piesa: p!, latura: lat, despartire: false, vcarve: null, inauntru: inauntru[k]?.get(c) ?? [] }] as const;
    }));
    const { ordine, riscuri } = riscuriToate(foi, randuri);
    const d = cuRanguri(doc, ordine);
    doc.foi.forEach((f, k) => {
      const program = [...new Set(ordinePasi(doarFoaia(d, f.id), 0).map(cheiePas))];
      const conflict = riscuri.some((x) => x.foaie === k && x.fel === 'conflict');
      if (!conflict && program.join() !== (foi[k] ?? []).join()) nepotrivite.push(`caz ${String(caz)} foaia ${String(k)}`);
      const real = riscReal(d, k, program);
      const spus = riscuri.some((x) => x.foaie === k && x.fel === 'exterior');
      if (real.length > 0) riscante++;
      if (real.length > 0 && !spus) lipsa.push(`caz ${String(caz)} foaia ${String(k)}: ${JSON.stringify(real)} program ${program.join(' ')}`);
      if (real.length === 0 && spus) fals.push(`caz ${String(caz)} foaia ${String(k)}: program ${program.join(' ')}`);
    });
  }
  return { lipsa, fals, nepotrivite, riscante };
}

test('pe proprietăți (3 000 de documente, o instanță pe piesă pe foaie): niciun risc real nespus, niciunul spus fără să fie', () => {
  const r = ruleaza(3000, false, 7);
  assert.deepEqual(r.nepotrivite.slice(0, 3), []);
  assert.deepEqual(r.lipsa.slice(0, 3), []);
  assert.deepEqual(r.fals.slice(0, 3), []);
  assert.ok(r.riscante >= 300, `doar ${String(r.riscante)} foi cu risc real`);
});

test('pe proprietăți (3 000 de documente, piesele mari puse și de două ori pe foaie): niciun risc real nespus, niciunul spus fără să fie', () => {
  const r = ruleaza(3000, true, 100_000);
  assert.deepEqual(r.nepotrivite.slice(0, 3), []);
  assert.deepEqual(r.lipsa.slice(0, 3), []);
  assert.deepEqual(r.fals.slice(0, 3), []);
  assert.ok(r.riscante >= 300, `doar ${String(r.riscante)} foi cu risc real`);
});
