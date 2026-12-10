/**
 * „Taie în felii…”, partea pură (ADR 0394 §3, felia 21.C↑c-1): din planul feliilor, câte o foaie nouă pe felie (grosimea ei,
 * mărimea foii de acum, după ea), cu piesa feliei la același loc: modelul cu `felie`, operațiile lui cu planul zero t și adâncimea
 * t − pielea, conturul feliei ca vector, cu profilul exterior prin foaie și urechi. Instanța modelului pleacă, într-un singur pas
 * de anulare. Întâi pe hârtie (foile, piesele, valorile, conturul pe cercul semisferei, anularea, refuzurile), apoi programul
 * fiecărei felii pe oracolul 3D (nicio scobitură, trecerile cel mult cât pasul) și stiva lor față de model.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { incarca } from '../../src/model/incarcare.ts';
import { anuleaza, executa, istoricNou } from '../../src/model/jurnal.ts';
import { comenziFelii, PIELE_IMPLICITA, planFeliere, type FeliaPiesei, type GrilaElement } from '../../src/cam/feliiPiese.ts';
import { programDinDocument, REGIM_IMPLICIT } from '../../src/cam/job.ts';
import { cheieCampModel, modeleFinisare } from '../../src/model/finisare.ts';
import { doarFoaia } from '../../src/model/foi.ts';
import { ordineTaieturi } from '../../src/model/lume.ts';
import { campConservativ } from '../../src/model3d/camp.ts';
import { amprentaRetea, cutieRetea } from '../../src/model3d/retea.ts';
import { stratDinGrila } from '../../src/relief/strat.ts';
import type { ResurseRelief } from '../../src/relief/resurse.ts';
import type { Document, ElementNod, FormaModel, Nod, Operatie, Piesa } from '../../src/model/document.ts';
import type { Program } from '../../src/ir/ir.ts';
import { creeazaRegistru, ruleaza } from '../../src/ui/actiuni.ts';
import { ACTIUNI_DOCUMENT, type ContextDocument, type FeliereCalculata } from '../../src/ui/actiuniDocument.ts';
import '../../src/ui/actiuniDocumentCalcul.ts';
import { asazaO, semisferaO } from '../oracles/model3d.ts';
import { IndexO, judecaTraseul, materialO, urcareO, type FrezaO, type PasO } from '../oracles/relief3d.ts';
import { judecaFelii } from '../oracles/felii.ts';
import { fereastraFelie } from '../../src/cam/felii.ts';

type Liber = Record<string, unknown>;
const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const R = 20, CM = 0.5;

/**
 * Urechile conturului unei felii (ADR 0394, întrebarea 7, a; felia 21.C↑e): patru pe fiecare contur al exteriorului, la locuri
 * alese, în coordonatele elementului (ADR 0211): la (k + ½) / 4 din lungimea conturului, de la vârful lui 0. Așa degroșarea și
 * finisarea feliei știu unde stau și nu le ating.
 */
function judecaUrechile(u: unknown, t: number, contururi: readonly ElementNod[]): void {
  const x = u as { numar: number; latime: number; grosime: number; mod: string; locuri: Record<string, { x: number; y: number }[]> };
  assert.deepEqual({ numar: x.numar, latime: x.latime, grosime: x.grosime, mod: x.mod }, { numar: 4, latime: 8, grosime: Math.min(2, t / 2), mod: 'alese' });
  assert.deepEqual(Object.keys(x.locuri).sort(), contururi.map((c) => c.id).sort());
  for (const c of contururi) {
    const vf = (c.forma as { varfuri: { p: { x: number; y: number } }[] }).varfuri.map((v) => v.p);
    const lat: number[] = vf.map((p, k) => { const q = vf[(k + 1) % vf.length]!; return Math.hypot(q.x - p.x, q.y - p.y); });
    const P = lat.reduce((s, l) => s + l, 0);
    const locuri = x.locuri[c.id]!;
    assert.equal(locuri.length, 4, c.id);
    for (const [k, l] of locuri.entries()) {
      // Punctul pe contur, la lungimea (k + ½)·P / 4 de la vârful 0 (pe hârtie: mersul pe laturi).
      let s = ((k + 0.5) * P) / 4, j = 0;
      while (s > lat[j]!) { s -= lat[j]!; j++; }
      const a0 = vf[j]!, b0 = vf[(j + 1) % vf.length]!, w = s / lat[j]!;
      assert.ok(Math.hypot(l.x - (a0.x + w * (b0.x - a0.x)), l.y - (a0.y + w * (b0.y - a0.y))) < 1e-9, `${c.id}, urechea ${k + 1}`);
    }
  }
}

const plata = { numar: 1, nume: 'freza plata', diametru: 6 };
const bila = { numar: 2, nume: 'freza bila', diametru: 6, forma: { tip: 'bila' } };
const operatii = (): Liber[] => [
  {
    id: 'deg', tip: 'degrosare', noduri: ['m'], scula: plata, latura: 'pe-linie', sens: 'urcare', adancime: 18, pas: 4, pasLateral: 2.4,
    degrosare: { adaos: 0.5, unghi: 0 }, urechi: null, rampa: null, intrari: null, colturi: null,
  },
  {
    id: 'fin', tip: 'finisare', noduri: ['m'], scula: bila, latura: 'pe-linie', sens: 'urcare', adancime: 18, pas: 4, pasLateral: 1.5,
    finisare: { unghi: 0 }, urechi: null, rampa: null, intrari: null, colturi: null,
  },
];

async function semisfera(): Promise<{ readonly T: Float32Array; readonly forma: FormaModel; readonly camp: ReturnType<typeof campConservativ> }> {
  const T = Float32Array.from(semisferaO(R, R, R, 24, 48));
  const camp = campConservativ(T, {}, CM), cu = cutieRetea(T);
  const forma: FormaModel = {
    tip: 'model', retea: await amprentaRetea(T), fisier: 's.stl', triunghiuri: T.length / 9, cutie: { min: [...cu.min], max: [...cu.max] },
    asezare: {}, celula: CM, marime: [...camp.marime],
  };
  return { T, forma, camp };
}

function docCu(forma: Liber, matrice: Liber = { ...I }, grosime = 8): Document {
  const d = {
    schema: 43, rev: 0,
    piese: [
      { id: 'alta', radacina: { tip: 'element', id: 'c', forma: { tip: 'cerc', raza: 5 }, matrice: { ...I } }, operatii: [] },
      {
        id: 'p', nume: 'Cupola', operatii: operatii(),
        radacina: { tip: 'grup', id: 'g', matrice: { ...I }, copii: [{ tip: 'element', id: 'm', forma, matrice }] },
      },
    ],
    foi: [
      { id: 'f1', stoc: { latime: 200, inaltime: 150, grosime }, material: 'MDF', instante: [{ id: 'i', piesa: 'p', x: 40, y: 40, rotire: 0 }] },
      { id: 'f2', stoc: { latime: 100, inaltime: 100, grosime: 3 }, instante: [{ id: 'j', piesa: 'alta', x: 10, y: 10, rotire: 0 }] },
    ],
  };
  const r = incarca(d);
  if (!r.ok) assert.fail(r.motiv);
  return r.doc;
}

const grilaDin = (camp: ReturnType<typeof campConservativ>): GrilaElement => ({ nx: camp.nx, ny: camp.ny, celula: CM, z: camp.v });

function elementModel(n: Nod): ElementNod | null {
  if (n.tip === 'element') return n.forma.tip === 'model' || n.forma.tip === 'relief' ? n : null;
  for (const c of n.copii) { const e = elementModel(c); if (e) return e; }
  return null;
}
function elemente(n: Nod): ElementNod[] {
  return n.tip === 'element' ? [n] : n.copii.flatMap(elemente);
}

// ---------------------------------------------------------------------------------------------------------------
// Pe hârtie.

test('o semisferă de rază 20 din foi de 8: trei foi (8, 8, 4) după foaia ei, piesele la același loc, modelul pleacă; un pas de anulare', async () => {
  const { forma, camp } = await semisfera();
  const doc = docCu(forma as unknown as Liber);
  const r = comenziFelii(doc, 'f1', 'i', 'm', grilaDin(camp), { cerere: { fel: 'grosime', grosime: 8 } });
  if (!r.ok) assert.fail(r.motiv);
  assert.deepEqual(r.felii.map((f) => [f.jos, f.sus, f.grosime]), [[0, 8, 8], [8, 16, 8], [16, 20, 4]]);
  const h = executa(istoricNou(doc), r.comanda);
  const d = h.doc;
  // Ușa primește documentul.
  const u = incarca(JSON.parse(JSON.stringify(d)));
  if (!u.ok) assert.fail(u.motiv);
  // Foile: f1 (fără model), cele trei felii, f2.
  assert.deepEqual(d.foi.map((f) => f.id), ['f1', ...r.foi, 'f2']);
  assert.deepEqual(d.foi[0]!.instante, []);
  assert.deepEqual(d.foi.slice(1, 4).map((f) => [f.stoc.latime, f.stoc.inaltime, f.stoc.grosime, f['material']]), [[200, 150, 8, 'MDF'], [200, 150, 8, 'MDF'], [200, 150, 4, 'MDF']]);
  // Piesa modelului pleacă (avea doar instanța aceasta); piesa celuilalt cerc rămâne.
  assert.ok(!d.piese.some((p) => p.id === 'p') && d.piese.some((p) => p.id === 'alta'));
  for (const [k, f] of d.foi.slice(1, 4).entries()) {
    assert.equal(f.instante.length, 1);
    const i = f.instante[0]!;
    assert.deepEqual([i.x, i.y, i.rotire], [40, 40, 0]);
    const p = d.piese.find((q) => q.id === i.piesa)!;
    assert.equal(p.nume, `Cupola ${k + 1}/3`);
    const el = elementModel(p.radacina)!;
    const fe: FeliaPiesei = r.felii[k]!;
    assert.deepEqual(el.forma['felie'], { jos: fe.jos, sus: fe.sus });
    assert.deepEqual(el.matrice, I);
    // Operațiile modelului: planul zero t, adâncimea t − pielea, marginea „freza trece”, restul neschimbat.
    const op = (tip: string): Operatie => p.operatii.find((o) => o.tip === tip)!;
    for (const tip of ['degrosare', 'finisare']) {
      const o = op(tip);
      assert.deepEqual(o.noduri, [el.id]);
      assert.equal(o.adancime, fe.grosime - PIELE_IMPLICITA);
      assert.equal((o[tip] as { planZero?: number }).planZero, fe.grosime);
      assert.equal((o[tip] as { margine?: string }).margine, 'trece');
    }
    assert.equal(op('degrosare').pas, 4);
    assert.deepEqual(op('finisare').scula, bila);
    // Conturul: cale închisă, cu profilul exterior prin foaie, urechi, freza plată a degroșării.
    const contururi = elemente(p.radacina).filter((e) => e.forma.tip === 'cale');
    assert.equal(contururi.length, 1, `felia ${k + 1}: un contur`);
    const prof = p.operatii.filter((o) => o.tip === 'profil');
    assert.equal(prof.length, 1);
    assert.equal(prof[0]!.latura, 'exterior');
    assert.equal(prof[0]!.adancime, fe.grosime);
    assert.deepEqual(prof[0]!.scula, plata);
    judecaUrechile(prof[0]!.urechi, fe.grosime, contururi);
    assert.deepEqual(prof[0]!.noduri, contururi.map((c) => c.id));
    // Vârfurile conturului stau pe cercul urmei: raza √(R² − jos²), cel mult o celulă departe; la fund, cercul bazei, cu marginea
    // pe marginea celulelor fără model (câmpul conservativ ține o celulă atinsă de rețea), deci cel mult diagonala celulei.
    const c = contururi[0]!;
    const rAsteptat = Math.sqrt(R * R - fe.jos * fe.jos);
    const vf = (c.forma as { varfuri: { p: { x: number; y: number } }[] }).varfuri;
    const abatere = Math.max(...vf.map((v) => Math.abs(Math.hypot(v.p.x - R, v.p.y - R) - rAsteptat)));
    assert.ok(abatere <= (fe.jos === 0 ? CM * Math.SQRT2 : CM), `felia ${k + 1}: conturul la ${abatere.toFixed(3)} mm de cercul de rază ${rAsteptat.toFixed(3)}`);
    assert.deepEqual(c.matrice, el.matrice);
  }
  // Anularea întoarce documentul exact.
  const a = anuleaza(h).doc;
  assert.deepEqual({ piese: a.piese, foi: a.foi }, { piese: doc.piese, foi: doc.foi });
});

test('modelul scalat cu 2: planul pe mm adevărați (vârful 40), felia în unitățile elementului (înaintea scării)', async () => {
  const { forma, camp } = await semisfera();
  const doc = docCu(forma as unknown as Liber, { a: 2, b: 0, c: 0, d: 2, e: 0, f: 0 }, 18);
  const r = comenziFelii(doc, 'f1', 'i', 'm', grilaDin(camp), { cerere: { fel: 'grosime', grosime: 18 } });
  if (!r.ok) assert.fail(r.motiv);
  assert.deepEqual(r.felii.map((f) => [f.jos, f.sus, f.grosime]), [[0, 9, 18], [9, 18, 18], [18, 20, 4]]);
  const d = executa(istoricNou(doc), r.comanda).doc;
  assert.deepEqual(d.foi.slice(1, 4).map((f) => f.stoc.grosime), [18, 18, 4]);
  const p = d.piese.find((q) => q.id === d.foi[3]!.instante[0]!.piesa)!;
  assert.deepEqual(elementModel(p.radacina)!.forma['felie'], { jos: 18, sus: 20 });
  assert.equal(p.operatii.find((o) => o.tip === 'finisare')!.finisare!.planZero, 4);
  // După număr: patru felii egale, de 10 mm.
  const n = comenziFelii(doc, 'f1', 'i', 'm', grilaDin(camp), { cerere: { fel: 'numar', numar: 4 } });
  if (!n.ok) assert.fail(n.motiv);
  assert.deepEqual(n.felii.map((f) => [f.jos, f.sus, f.grosime]), [[0, 5, 10], [5, 10, 10], [10, 15, 10], [15, 20, 10]]);
  // Scara pe grupul piesei, nu pe element: aceleași felii, iar modelul și conturul primesc matricea compusă (piesa feliei are
  // grupul fără matrice).
  const brut = JSON.parse(JSON.stringify(docCu(forma as unknown as Liber, { ...I }, 18))) as { piese: { id: string; radacina: Liber }[] };
  brut.piese.find((q) => q.id === 'p')!.radacina['matrice'] = { a: 2, b: 0, c: 0, d: 2, e: 3, f: 1 };
  const ld = incarca(brut);
  if (!ld.ok) assert.fail(ld.motiv);
  const rg = comenziFelii(ld.doc, 'f1', 'i', 'm', grilaDin(camp), { cerere: { fel: 'grosime', grosime: 18 } });
  if (!rg.ok) assert.fail(rg.motiv);
  assert.deepEqual(rg.felii, r.felii);
  const dg = executa(istoricNou(ld.doc), rg.comanda).doc;
  const pg = dg.piese.find((q) => q.id === dg.foi[1]!.instante[0]!.piesa)!;
  assert.deepEqual(pg.radacina.matrice, I);
  for (const e of elemente(pg.radacina)) assert.deepEqual(e.matrice, { a: 2, b: 0, c: 0, d: 2, e: 3, f: 1 }, e.id);
});

test('modelul scalat cu 3: felia de sus se oprește chiar la vârf, în unitățile elementului (nu la vârf · 3 / 3, care rotunjește sub el)', async () => {
  // 21,345999999999997 · 3 / 3 = 21,345999999999993: împărțit înapoi, vârful ar cădea sub cea mai înaltă celulă.
  const { forma } = await semisfera(), v = 21.345999999999997;
  assert.ok((v * 3) / 3 < v, 'cazul rotunjește sub vârf');
  const g: GrilaElement = { nx: 4, ny: 4, celula: CM, z: new Float64Array(16).fill(10).fill(v, 5, 7) };
  const doc = docCu(forma as unknown as Liber, { a: 3, b: 0, c: 0, d: 3, e: 0, f: 0 }, 18);
  for (const cerere of [{ fel: 'grosime', grosime: 18 }, { fel: 'numar', numar: 3 }] as const) {
    const r = comenziFelii(doc, 'f1', 'i', 'm', g, { cerere });
    if (!r.ok) assert.fail(r.motiv);
    const ultima = r.felii[r.felii.length - 1]!;
    assert.equal(ultima.sus, v, `${cerere.fel}: sus_K`);
    // Oracolul, cu vârful luat din grilă: stiva ferestrelor dă modelul.
    assert.deepEqual(judecaFelii(g.z, 4, 4, r.felii, r.felii.map((f) => fereastraFelie(g.z, f))), [], cerere.fel);
    const d = executa(istoricNou(doc), r.comanda).doc;
    const p = d.piese.find((q) => q.id === d.foi[r.felii.length]!.instante[0]!.piesa)!;
    assert.equal((elementModel(p.radacina)!.forma['felie'] as { sus: number }).sus, v, `${cerere.fel}: felia din document`);
    const pl = planFeliere(doc, 'f1', 'i', 'm', g, { cerere });
    assert.deepEqual(pl.ok ? pl.felii : pl.motiv, r.felii, `${cerere.fel}: planul ferestrei`);
  }
});

test('relieful scalat cu 2: Z-ul nu se scalează (vârful ~8, nu 16), deci felia e în mm; conturul, cu matricea reliefului', async () => {
  // O calotă de rază 8 pe 40 × 30 de celule de 0,5 mm, cu fundul la −1 (sub baza modelului: nu intră în nicio felie).
  const NX = 40, NY = 30, v = new Float64Array(NX * NY);
  for (let j = 0; j < NY; j++) {
    for (let i = 0; i < NX; i++) {
      const d2 = ((i + 0.5) * CM - 10) ** 2 + ((j + 0.5) * CM - 7.5) ** 2;
      v[j * NX + i] = d2 < 64 ? Math.sqrt(64 - d2) : -1;
    }
  }
  const st = await stratDinGrila(v, NX, NY);
  const forma = { tip: 'relief', nx: NX, ny: NY, celula: CM, straturi: [{ id: 's', mod: 'aduna', vizibil: true, dale: st.amprenta }] };
  const M = { a: 2, b: 0, c: 0, d: 2, e: 5, f: 5 };
  const doc = docCu(forma, M, 3);
  const r = comenziFelii(doc, 'f1', 'i', 'm', { nx: NX, ny: NY, celula: CM, z: v }, { cerere: { fel: 'grosime', grosime: 3 } });
  if (!r.ok) assert.fail(r.motiv);
  const varf = Math.max(...v);
  assert.deepEqual(r.felii.map((f) => [f.jos, f.sus, f.grosime]), [[0, 3, 3], [3, 6, 3], [6, varf, varf - 6]]);
  const d = executa(istoricNou(doc), r.comanda).doc;
  for (const [k, f] of d.foi.slice(1, 4).entries()) {
    const p = d.piese.find((q) => q.id === f.instante[0]!.piesa)!;
    const el = elementModel(p.radacina)!;
    assert.equal(el.forma.tip, 'relief');
    assert.deepEqual(el.forma['felie'], { jos: r.felii[k]!.jos, sus: r.felii[k]!.sus });
    assert.deepEqual(el.matrice, M);
    assert.equal(f.stoc.grosime, r.felii[k]!.grosime);
    const contur = elemente(p.radacina).find((e) => e.forma.tip === 'cale')!;
    assert.deepEqual(contur.matrice, M);
    // Conturul, în unitățile reliefului: pe cercul urmei la jos, cu centrul (10, 7,5).
    const rAsteptat = Math.sqrt(64 - r.felii[k]!.jos ** 2);
    const vf = (contur.forma as { varfuri: { p: { x: number; y: number } }[] }).varfuri;
    const ab = Math.max(...vf.map((q) => Math.abs(Math.hypot(q.p.x - 10, q.p.y - 7.5) - rAsteptat)));
    assert.ok(ab <= CM * Math.SQRT2, `felia ${k + 1}: ${ab}`);
    // Profilul conturului: prin foaie, cu urechile cel mult jumătate din felie (ultima are ~2 mm).
    const t: number = r.felii[k]!.grosime, prof = p.operatii.find((o) => o.tip === 'profil')!;
    assert.equal(prof.adancime, t);
    judecaUrechile(prof.urechi, t, [contur]);
    assert.equal(p.operatii.find((o) => o.tip === 'finisare')!.finisare!.planZero, t);
  }
});

test('o urmă cu gol (un inel): conturul de afară pe exterior, cu urechi; golul pe dinăuntru, fără urechi; amândouă prin foaie', async () => {
  // Un inel între razele 4 și 8, înalt de 5, pe 40 × 40 de celule de 0,5 mm (în rest, fără model).
  const N = 40, v = new Float64Array(N * N).fill(NaN);
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const r = Math.hypot((i + 0.5) * CM - 10, (j + 0.5) * CM - 10);
      if (r >= 4 && r <= 8) v[j * N + i] = 5;
    }
  }
  const st = await stratDinGrila(v, N, N);
  const forma = { tip: 'relief', nx: N, ny: N, celula: CM, straturi: [{ id: 's', mod: 'aduna', vizibil: true, dale: st.amprenta }] };
  const doc = docCu(forma, { ...I }, 3);
  const r = comenziFelii(doc, 'f1', 'i', 'm', { nx: N, ny: N, celula: CM, z: v }, { cerere: { fel: 'grosime', grosime: 3 } });
  if (!r.ok) assert.fail(r.motiv);
  assert.deepEqual(r.felii.map((f) => f.grosime), [3, 2]);
  const d = executa(istoricNou(doc), r.comanda).doc;
  for (const [k, f] of d.foi.slice(1, 3).entries()) {
    const p = d.piese.find((q) => q.id === f.instante[0]!.piesa)!;
    const cai = elemente(p.radacina).filter((e) => e.forma.tip === 'cale');
    assert.equal(cai.length, 2, `felia ${k + 1}: două contururi`);
    const prof = p.operatii.filter((o) => o.tip === 'profil');
    const ext = prof.find((o) => o.latura === 'exterior')!, int = prof.find((o) => o.latura === 'interior')!;
    assert.ok(ext && int, prof.map((o) => o.latura).join(','));
    const t: number = r.felii[k]!.grosime;
    assert.deepEqual([ext.adancime, int.adancime], [t, t]);
    judecaUrechile(ext.urechi, t, cai.filter((e) => ext.noduri.includes(e.id)));
    assert.equal(int.urechi, null);
    // Golul e conturul mai mic (raza ~4), afară, cel mare (raza ~8).
    const raza = (id: string): number => {
      const e = cai.find((c) => c.id === id)!, vf = (e.forma as { varfuri: { p: { x: number; y: number } }[] }).varfuri;
      return Math.max(...vf.map((q) => Math.hypot(q.p.x - 10, q.p.y - 10)));
    };
    assert.ok(raza(int.noduri[0]!) < 5 && raza(ext.noduri[0]!) > 7.5, `${raza(int.noduri[0]!)} ${raza(ext.noduri[0]!)}`);
  }
});

test('freza conturului: plata degroșării; fără ea, plata finisării; fără nicio plată, o plată Ø6, T1', async () => {
  const { forma, camp } = await semisfera();
  const cu = async (ops: Liber[]): Promise<unknown> => {
    const brut = JSON.parse(JSON.stringify(docCu(forma as unknown as Liber))) as { piese: { id: string; operatii: Liber[] }[] };
    brut.piese.find((q) => q.id === 'p')!.operatii = ops;
    const ld = incarca(brut);
    if (!ld.ok) assert.fail(ld.motiv);
    const r = comenziFelii(ld.doc, 'f1', 'i', 'm', grilaDin(camp), { cerere: { fel: 'numar', numar: 2 } });
    if (!r.ok) assert.fail(r.motiv);
    const d = executa(istoricNou(ld.doc), r.comanda).doc;
    return d.piese.find((q) => q.id === d.foi[1]!.instante[0]!.piesa)!.operatii.find((o) => o.tip === 'profil')!.scula;
  };
  const [deg, fin] = operatii();
  const plata8 = { numar: 5, nume: 'plata 8', diametru: 8 };
  assert.deepEqual(await cu([deg!, fin!]), plata);
  assert.deepEqual(await cu([fin!]), { numar: 1, nume: 'freza plata', diametru: 6 });
  assert.deepEqual(await cu([{ ...fin!, scula: plata8 }]), plata8);
  assert.deepEqual(await cu([{ ...fin!, scula: plata8 }, deg!]), plata);
  assert.deepEqual(await cu([]), { numar: 1, nume: 'freza plata', diametru: 6 });
});

test('găurile de centrare (la alegere): două cercuri în afara urmei, la aceleași locuri pe fiecare foaie, găurite înaintea conturului', async () => {
  const { forma, camp } = await semisfera();
  const doc = docCu(forma as unknown as Liber);
  const r = comenziFelii(doc, 'f1', 'i', 'm', grilaDin(camp), { cerere: { fel: 'grosime', grosime: 8 }, gauri: { diametru: 6 } });
  if (!r.ok) assert.fail(r.motiv);
  const d = executa(istoricNou(doc), r.comanda).doc;
  assert.ok(incarca(JSON.parse(JSON.stringify(d))).ok);
  // Urma feliei de jos (raza ~20, centrul (20, 20) în piesă) are cutia [0, 40]²; cu freza conturului Ø6, golul e
  // a = D + 2 + d / 2 = 6 + 2 + 3 = 11 mm, pe diagonală: (−11, −11) și (51, 51), oricât de departe e urma de colțul cutiei.
  const asteptat = [[-11, -11], [51, 51]];
  const locuri: number[][][] = [];
  for (const [k, f] of d.foi.slice(1, 4).entries()) {
    const p = d.piese.find((q) => q.id === f.instante[0]!.piesa)!;
    const gauri = elemente(p.radacina).filter((e) => e.forma.tip === 'cerc');
    assert.equal(gauri.length, 2, `felia ${k + 1}`);
    assert.ok(gauri.every((g) => (g.forma as { raza: number }).raza === 3));
    locuri.push(gauri.map((g) => [g.matrice.e, g.matrice.f]));
    const op = p.operatii.find((o) => o.tip === 'gaurire')!;
    assert.deepEqual(op.noduri, gauri.map((g) => g.id));
    assert.deepEqual([op.latura, op.adancime], ['interior', r.felii[k]!.grosime]);
    assert.deepEqual(op.scula, plata);
    // Găurile, înaintea conturului: interioarele se taie întâi (ADR 0037 §8).
    const ordine = ordineTaieturi(d, k + 1).map((x) => x.operatie);
    assert.ok(ordine.indexOf(op.id) < ordine.indexOf('contur'), ordine.join(','));
  }
  // Programul fiecărei foi se face, cu găurile (cât freza: în centru) și cu modelul.
  for (const [k] of r.felii.entries()) {
    const df = doarFoaia(d, r.foi[k]!), mf = modeleFinisare(df, 0)[0]!;
    const pr = programDinDocument(df, REGIM_IMPLICIT, 0, false, undefined, { [cheieCampModel(mf)]: { camp: { nx: camp.nx, ny: camp.ny, v: camp.v } } });
    assert.ok(pr.ok, pr.ok ? '' : `felia ${k + 1}: ${pr.motiv}`);
  }
  for (const l of locuri) {
    for (const [q, [x, y]] of l.entries()) assert.ok(Math.abs(x! - asteptat[q]![0]!) < 0.6 && Math.abs(y! - asteptat[q]![1]!) < 0.6, `${x}, ${y}`);
    assert.deepEqual(l, locuri[0], 'aceleași locuri pe fiecare foaie');
  }
  // Fără cerere, nicio gaură.
  const fara = comenziFelii(doc, 'f1', 'i', 'm', grilaDin(camp), { cerere: { fel: 'grosime', grosime: 8 } });
  if (!fara.ok) assert.fail(fara.motiv);
  const df = executa(istoricNou(doc), fara.comanda).doc;
  assert.ok(df.foi.slice(1, 4).every((f) => !df.piese.find((q) => q.id === f.instante[0]!.piesa)!.operatii.some((o) => o.tip === 'gaurire')));
  // Refuzurile: diametrul greșit; mai mic decât freza sau peste dublul ei (ADR 0087); o gaură în afara foii.
  const motiv = (c: Parameters<typeof comenziFelii>[5]): string => { const x = comenziFelii(doc, 'f1', 'i', 'm', grilaDin(camp), c); return x.ok ? 'ok' : x.motiv; };
  const g8 = { fel: 'grosime', grosime: 8 } as const;
  assert.equal(motiv({ cerere: g8, gauri: { diametru: 0 } }), 'gauri-diametru');
  assert.equal(motiv({ cerere: g8, gauri: { diametru: Number.NaN } }), 'gauri-diametru');
  assert.equal(motiv({ cerere: g8, gauri: { diametru: 5 } }), 'gauri-freza');
  assert.equal(motiv({ cerere: g8, gauri: { diametru: 12.1 } }), 'gauri-freza');
  assert.equal(motiv({ cerere: g8, gauri: { diametru: 12 } }), 'ok');
  // Instanța la (5, 40): gaura din stânga-jos ar fi la x = 5 − 11 − 3 < 0.
  const lânga = JSON.parse(JSON.stringify(doc)) as { foi: { instante: { x: number }[] }[] };
  lânga.foi[0]!.instante[0]!.x = 5;
  const dl = incarca(lânga);
  if (!dl.ok) assert.fail(dl.motiv);
  const rl = comenziFelii(dl.doc, 'f1', 'i', 'm', grilaDin(camp), { cerere: g8, gauri: { diametru: 6 } });
  assert.equal(rl.ok ? 'ok' : rl.motiv, 'gauri-foaie');
});

test('refuzurile: elementul lipsă, o felie deja, planul greșit, o felie mai subțire decât pielea, instanța lipsă', async () => {
  const { forma, camp } = await semisfera();
  const g = grilaDin(camp);
  const doc = docCu(forma as unknown as Liber);
  const motiv = (r: ReturnType<typeof comenziFelii>): string => (r.ok ? 'ok' : r.motiv);
  assert.equal(motiv(comenziFelii(doc, 'f1', 'i', 'x', g, { cerere: { fel: 'grosime', grosime: 8 } })), 'element');
  assert.equal(motiv(comenziFelii(doc, 'f1', 'nu', 'm', g, { cerere: { fel: 'grosime', grosime: 8 } })), 'instanta');
  assert.equal(motiv(comenziFelii(doc, 'f2', 'i', 'm', g, { cerere: { fel: 'grosime', grosime: 8 } })), 'instanta');
  assert.equal(motiv(comenziFelii(doc, 'f1', 'i', 'm', g, { cerere: { fel: 'grosime', grosime: 0 } })), 'grosime');
  assert.equal(motiv(comenziFelii(doc, 'f1', 'i', 'm', g, { cerere: { fel: 'numar', numar: 101 } })), 'prea-multe');
  // 9,75 · 2 = 19,5: ultima felie are 0,5 mm, cât pielea.
  assert.equal(motiv(comenziFelii(doc, 'f1', 'i', 'm', g, { cerere: { fel: 'grosime', grosime: 9.75 } })), 'subtire');
  assert.equal(motiv(comenziFelii(doc, 'f1', 'i', 'm', g, { cerere: { fel: 'grosime', grosime: 9.75 }, piele: 0.4 })), 'ok');
  assert.equal(motiv(comenziFelii(doc, 'f1', 'i', 'm', g, { cerere: { fel: 'grosime', grosime: 8 }, piele: -1 })), 'piele');
  assert.equal(motiv(comenziFelii(doc, 'f1', 'i', 'm', { ...g, z: new Float64Array(g.z.length).fill(NaN) }, { cerere: { fel: 'grosime', grosime: 8 } })), 'varf');
  // Plafonul foilor documentului (1 000): cu 998 de foi, două felii încap, trei nu.
  const multe = JSON.parse(JSON.stringify(doc)) as { foi: Liber[] };
  for (let k = multe.foi.length; k < 998; k++) multe.foi.push({ id: `x${k}`, stoc: { latime: 10, inaltime: 10, grosime: 3 }, instante: [] });
  const dm = incarca(multe);
  if (!dm.ok) assert.fail(dm.motiv);
  assert.equal(motiv(comenziFelii(dm.doc, 'f1', 'i', 'm', g, { cerere: { fel: 'numar', numar: 2 } })), 'ok');
  assert.equal(motiv(comenziFelii(dm.doc, 'f1', 'i', 'm', g, { cerere: { fel: 'numar', numar: 3 } })), 'plafon');
  const cuFelie = docCu({ ...forma, felie: { jos: 0, sus: 10 } } as unknown as Liber);
  assert.equal(motiv(comenziFelii(cuFelie, 'f1', 'i', 'm', g, { cerere: { fel: 'grosime', grosime: 8 } })), 'are-felie');
});

test('un model cu id-ul „g”: grupul piesei feliei ia alt id (fără două noduri „g”), iar ușa primește documentul', async () => {
  const { forma, camp } = await semisfera();
  const brut = JSON.parse(JSON.stringify(docCu(forma as unknown as Liber))) as { piese: { id: string; radacina: Liber; operatii: Liber[] }[] };
  const p = brut.piese.find((q) => q.id === 'p')!;
  p.radacina['id'] = 'rad';
  (p.radacina['copii'] as Liber[])[0]!['id'] = 'g';
  for (const o of p.operatii) o['noduri'] = ['g'];
  const ld = incarca(brut);
  if (!ld.ok) assert.fail(ld.motiv);
  const r = comenziFelii(ld.doc, 'f1', 'i', 'g', grilaDin(camp), { cerere: { fel: 'numar', numar: 2 } });
  if (!r.ok) assert.fail(r.motiv);
  const d = executa(istoricNou(ld.doc), r.comanda).doc;
  for (const f of d.foi.slice(1, 3)) {
    const q = d.piese.find((x) => x.id === f.instante[0]!.piesa)!;
    const ids = [q.radacina.id, ...elemente(q.radacina).map((e) => e.id)];
    assert.equal(new Set(ids).size, ids.length, ids.join(','));
  }
  const inapoi = incarca(JSON.parse(JSON.stringify(d)));
  assert.ok(inapoi.ok, inapoi.ok ? '' : inapoi.motiv);
});

test('o piesă pusă de două ori: doar instanța aleasă pleacă, piesa rămâne pentru cealaltă', async () => {
  const { forma, camp } = await semisfera();
  const doc0 = docCu(forma as unknown as Liber);
  const doc: Document = { ...doc0, foi: [{ ...doc0.foi[0]!, instante: [...doc0.foi[0]!.instante, { id: 'i2', piesa: 'p', x: 120, y: 40, rotire: 0 }] }, doc0.foi[1]!] };
  const r = comenziFelii(doc, 'f1', 'i', 'm', grilaDin(camp), { cerere: { fel: 'grosime', grosime: 8 } });
  if (!r.ok) assert.fail(r.motiv);
  const d = executa(istoricNou(doc), r.comanda).doc;
  assert.deepEqual(d.foi[0]!.instante.map((i) => i.id), ['i2']);
  assert.ok(d.piese.some((p: Piesa) => p.id === 'p'));
});

// ---------------------------------------------------------------------------------------------------------------
// Programul fiecărei felii, pe oracolul 3D, și stiva lor.

/** Rețeaua semisferei, în lume (la (40, 40)), tăiată la planul z = sus și coborâtă cu `sus` (capacul feliei la fața plăcii). */
function retelaFeliei(T: Float32Array, sus: number): IndexO {
  const A = asazaO(T).T, out: number[] = [];
  type V = [number, number, number];
  const taie = (p: V[], sub: boolean): V[] => {
    const r: V[] = [];
    for (let k = 0; k < p.length; k++) {
      const a = p[k]!, b = p[(k + 1) % p.length]!;
      const ina = sub ? a[2] <= sus : a[2] >= sus, inb = sub ? b[2] <= sus : b[2] >= sus;
      if (ina) r.push(a);
      if (ina !== inb) { const u = (sus - a[2]) / (b[2] - a[2]); r.push([a[0] + u * (b[0] - a[0]), a[1] + u * (b[1] - a[1]), sus]); }
    }
    return r;
  };
  const fan = (p: V[], z?: number): void => {
    for (let k = 1; k + 1 < p.length; k++) for (const q of [p[0]!, p[k]!, p[k + 1]!]) out.push(q[0] + 40, q[1] + 40, (z ?? q[2]) - sus);
  };
  for (let k = 0; k < A.length; k += 9) {
    const t: V[] = [[A[k]!, A[k + 1]!, A[k + 2]!], [A[k + 3]!, A[k + 4]!, A[k + 5]!], [A[k + 6]!, A[k + 7]!, A[k + 8]!]];
    fan(taie(t, true));
    fan(taie(t, false), sus);
  }
  return new IndexO(Float64Array.from(out), 2);
}

/** Mișcările programului, pe sculă: liniile și arcele (în coarde de cel mult 0,1 mm), cu rapidele. */
function pePeScula(p: Program): Map<number, { readonly freza: FrezaO; readonly pasi: PasO[] }> {
  const rez = new Map<number, { readonly freza: FrezaO; readonly pasi: PasO[] }>();
  const freza = (s: Program['scula']): FrezaO => (s.forma?.tip === 'bila' ? { fel: 'bila', R: s.diametru / 2 } : { fel: 'plata', R: s.diametru / 2 });
  let s = p.scula, x = 0, y = 0, z = p.zSigur;
  const lista = (): PasO[] => {
    if (!rez.has(s.numar)) rez.set(s.numar, { freza: freza(s), pasi: [] });
    return rez.get(s.numar)!.pasi;
  };
  for (const m of p.miscari) {
    if (m.tip === 'schimba-scula') { s = m.scula; continue; }
    if (m.tip === 'rapida' || m.tip === 'taiere') {
      x = m.la.X ?? x; y = m.la.Y ?? y; z = m.la.Z ?? z;
      lista().push({ x, y, z, rapida: m.tip === 'rapida' });
    } else if (m.tip === 'arc') {
      const x1 = m.la.X ?? x, y1 = m.la.Y ?? y, z1 = m.la.Z ?? z, cx = m.centru.x, cy = m.centru.y;
      const r = Math.hypot(x - cx, y - cy);
      let a0 = Math.atan2(y - cy, x - cx), a1 = Math.atan2(y1 - cy, x1 - cx);
      if (m.sens === 'trigonometric') { while (a1 <= a0) a1 += 2 * Math.PI; } else { while (a1 >= a0) a1 -= 2 * Math.PI; }
      const n = Math.max(1, Math.ceil((Math.abs(a1 - a0) * r) / 0.1));
      for (let q = 1; q <= n; q++) {
        const a = a0 + ((a1 - a0) * q) / n;
        lista().push({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a), z: z + ((z1 - z) * q) / n, rapida: false });
      }
      x = x1; y = y1; z = z1;
    }
  }
  return rez;
}

/** Suprafața lăsată de mișcările de tăiere ale unei freze, pe o grilă de puncte (cu un index pe celule de 1 mm). */
function suprafata(pasi: readonly PasO[], f: FrezaO): (x: number, y: number) => number {
  const celule = new Map<string, { x: number; y: number; z: number }[]>();
  for (let k = 0; k + 1 < pasi.length; k++) {
    const a = pasi[k]!, b = pasi[k + 1]!;
    if (b.rapida) continue;
    const L = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.ceil(L / 0.1));
    for (let q = 0; q <= n; q++) {
      const u = q / n, p = { x: a.x + u * (b.x - a.x), y: a.y + u * (b.y - a.y), z: a.z + u * (b.z - a.z) };
      const c = `${Math.floor(p.x)},${Math.floor(p.y)}`;
      (celule.get(c) ?? celule.set(c, []).get(c)!).push(p);
    }
  }
  const r = Math.ceil(f.R);
  return (x, y) => {
    let z = Infinity;
    for (let i = Math.floor(x) - r; i <= Math.floor(x) + r; i++) {
      for (let j = Math.floor(y) - r; j <= Math.floor(y) + r; j++) {
        for (const p of celule.get(`${i},${j}`) ?? []) {
          const d = Math.hypot(x - p.x, y - p.y);
          if (d <= f.R) z = Math.min(z, p.z + urcareO(f, d));
        }
      }
    }
    return z;
  };
}

test('fiecare felie, pe placa ei, pe oracolul 3D: nicio scobitură, trecerile cel mult cât pasul; lipite, dau semisfera', async () => {
  const { T, forma, camp } = await semisfera();
  const doc = docCu(forma as unknown as Liber);
  const r = comenziFelii(doc, 'f1', 'i', 'm', grilaDin(camp), { cerere: { fel: 'grosime', grosime: 8 } });
  if (!r.ok) assert.fail(r.motiv);
  const d = executa(istoricNou(doc), r.comanda).doc;
  // Suprafața fiecărei felii (Z față de fața plăcii ei), din toate frezele; și aceeași felie fără urechi (profilul conturului
  // fără ele, deci nici degroșarea și finisarea nu le ocolesc), ca martor al stivei.
  const sup: ((x: number, y: number) => number)[] = [], sup0: ((x: number, y: number) => number)[] = [];
  type Urechi = { readonly g: number; readonly creasta: number };
  const urechi: Urechi[] = [];
  for (const [k, fe] of r.felii.entries()) {
    const df = doarFoaia(d, r.foi[k]!), mf = modeleFinisare(df, 0)[0]!;
    const fara: Document = { ...df, piese: df.piese.map((p) => ({ ...p, operatii: p.operatii.map((o) => (o.tip === 'profil' ? { ...o, urechi: null } : o)) })) };
    // Între o linie a bilei ținută pe vârful urechii și vecina ei, mai jos, pe model, creasta poate urca până la R − √(R² − s²)
    // peste cea mai înaltă (pe un plan, la jumătatea pasului, e doar R − √(R² − s² / 4)).
    const fin = df.piese.flatMap((p) => p.operatii).find((o) => o.tip === 'finisare');
    const Rb = (fin?.scula.diametru ?? 0) / 2, sb = fin?.pasLateral ?? 0;
    const prof = df.piese.flatMap((p) => p.operatii).find((o) => o.tip === 'profil' && o.urechi);
    urechi.push({ g: prof?.urechi?.grosime ?? 0, creasta: Rb > 0 ? Rb - Math.sqrt(Math.max(0, Rb * Rb - sb * sb)) : 0 });
    const rs: ResurseRelief = { [cheieCampModel(mf)]: { camp: { nx: camp.nx, ny: camp.ny, v: camp.v } } };
    const ix = retelaFeliei(T, fe.sus);
    for (const [cu, dd] of [[true, df], [false, fara]] as const) {
      const pr = programDinDocument(dd, REGIM_IMPLICIT, 0, false, undefined, rs);
      if (!pr.ok) assert.fail(`felia ${k + 1}: ${pr.motiv}`);
      const scule = pePeScula(pr.program);
      assert.equal(scule.size, 2, `felia ${k + 1}: freza plată și bila`);
      const fs: ((x: number, y: number) => number)[] = [];
      for (const [nr, { freza, pasi }] of scule) {
        // Nicio scobitură în felie (fundul plăcii e podeaua: conturul trece prin foaie, nu sub ea).
        const pb = judecaTraseul(ix, freza, pasi, { podea: -fe.grosime, tol: 1e-6, sub: 8 });
        assert.deepEqual(pb.slice(0, 3), [], `felia ${k + 1}, T${nr}: ${pb.length} scobituri`);
        assert.ok(Math.min(...pasi.map((q) => q.z)) >= -fe.grosime - 1e-9, `felia ${k + 1}, T${nr}: sub fundul plăcii`);
        if (cu) {
          let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
          for (const q of pasi) { x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x); y1 = Math.max(y1, q.y); }
          const mat = materialO(pasi, freza, { x0: x0 - 4, y0: y0 - 4, x1: x1 + 4, y1: y1 + 4 }, 0.25, 0, 0.05);
          assert.ok(mat.taiere <= 4 + 0.03, `felia ${k + 1}, T${nr}: o mutare intră ${mat.taiere} mm (pasul 4)`);
        }
        fs.push(suprafata(pasi, freza));
      }
      (cu ? sup : sup0).push((x, y) => Math.min(0, ...fs.map((f) => f(x, y))));
    }
  }
  // Semisfera întreagă, tăiată dintr-o bucată (placa de 22, vârful la față), cu aceleași freze: martorul stivei.
  const dw = docCu(forma as unknown as Liber, { ...I }, 22);
  const pw = dw.piese.find((p) => p.id === 'p')!;
  const opsW = pw.operatii.map((o) => {
    const camp = o.tip === 'degrosare' ? 'degrosare' : 'finisare';
    return { ...o, adancime: 20, [camp]: { ...(o as unknown as Liber)[camp] as Liber, planZero: 20, margine: 'trece' } } as typeof o;
  });
  const dw2 = { ...dw, piese: dw.piese.map((p) => (p.id === 'p' ? { ...p, operatii: opsW } : p)) };
  const mw = modeleFinisare(dw2, 0)[0]!;
  const pwr = programDinDocument(dw2, REGIM_IMPLICIT, 0, false, undefined, { [cheieCampModel(mw)]: { camp: { nx: camp.nx, ny: camp.ny, v: camp.v } } });
  if (!pwr.ok) assert.fail(pwr.motiv);
  const fw = [...pePeScula(pwr.program).values()].map(({ freza, pasi }) => suprafata(pasi, freza));
  const intreg = (x: number, y: number): number => 20 + Math.min(0, ...fw.map((f) => f(x, y)));
  // Stiva: în fiecare punct dinăuntru, felia lui (jos < z ≤ sus) are suprafața dată de frezele ei, iar cele de sub ea rămân
  // întregi (capacul la fața plăcii). Lipite, suprafața nu intră niciodată sub semisferă (pe normală, cel mult fațetele
  // rețelei, 0,06 mm) și nu iese mai sus decât suprafața programului semisferei întregi, cu aceleași freze: feliile nu pierd
  // nimic din ce taie CAM-ul (lângă capacul unei felii ies chiar mai jos, fiindcă felia de deasupra nu mai stă în drum). Cât
  // iese CAM-ul peste model (până la ~0,9 mm pe pantele de 60°, din celula câmpului de 0,5 mm) e al lui, nu al feliilor. Lângă
  // fundul feliei, bila nu ajunge pe perete sub pielea p plus R · (1 − cos θ) (ar trebui să coboare sub piele): acolo rămâne
  // lemn, cât pielea și colțul bilei, și punctele acelea nu se judecă față de semisfera întreagă.
  // Urechile (ADR 0394, întrebarea 7, a; felia 21.C↑e): degroșarea și finisarea le ocolesc, deci felia cu urechi are peste tot
  // cel puțin lemnul feliei fără ele, iar unde are mai mult, niciodată peste vârful urechii (fundul feliei plus grosimea ei),
  // plus creasta bilei. Stiva, pe feliile fără urechi.
  let judecate = 0, sub = 0, peste = 0, maiRau = '', langaUrechi = 0;
  for (let x = 40; x <= 80; x += 1) {
    for (let y = 40; y <= 80; y += 1) {
      const rr = Math.hypot(x - 60, y - 60);
      if (rr > R - 3) continue;
      const z = Math.sqrt(R * R - rr * rr);
      const k: number = r.felii.findIndex((f) => z > f.jos && z <= f.sus);
      const fe: FeliaPiesei = r.felii[k]!;
      for (let q = 0; q < k; q++) {
        const s0 = sup0[q]!(x, y), s1 = sup[q]!(x, y);
        assert.ok(s0 > -1e-6 && s1 > -1e-6, `(${x}, ${y}): felia ${q + 1}, sub felia ${k + 1}, e tăiată la ${s0} / ${s1}`);
      }
      const H0: number = fe.jos + fe.grosime + sup0[k]!(x, y), H: number = fe.jos + fe.grosime + sup[k]!(x, y);
      const u: Urechi = urechi[k]!, varf: number = fe.jos + u.g + u.creasta;
      assert.ok(H >= H0 - 1e-6, `(${x}, ${y}), felia ${k + 1}: cu urechi, ${H} sub cât lasă felia fără ele (${H0})`);
      if (H > H0 + 1e-6) {
        assert.ok(H <= varf + 1e-6, `(${x}, ${y}), felia ${k + 1}: lângă ureche, ${H}, peste vârful ei și creastă (${varf})`);
        langaUrechi++;
      }
      sub = Math.min(sub, Math.hypot(rr, H0) - R);
      if (z - fe.jos < PIELE_IMPLICITA + 3 * (1 - z / R)) continue;
      const d: number = H0 - intreg(x, y);
      if (d > peste) { peste = d; maiRau = `(${x}, ${y}), felia ${k + 1}`; }
      judecate++;
    }
  }
  assert.ok(judecate > 600, `${judecate} puncte`);
  assert.ok(langaUrechi > 0, 'urechile n-au lăsat lemn nicăieri în semisferă: proba lor n-ar spune nimic');
  assert.ok(sub >= -0.06, `stiva intră ${(-sub).toFixed(3)} mm sub semisferă`);
  assert.ok(peste <= 1e-6, `stiva iese cu ${peste.toFixed(4)} mm peste semisfera tăiată dintr-o bucată, la ${maiRau}`);
});

test('urechile lasă lemn doar lângă ele: o felie cu o adâncitură în mijloc, sub vârful urechii, rămâne tăiată acolo ca fără urechi', async () => {
  // Un disc de rază 16 (pe 40 × 30 mm), înalt de 3, cu o adâncitură de rază 5 la 0,8 în mijloc: o singură felie de 3, deci
  // urechile au 1,5 mm, iar adâncitura (0,8) e sub vârful lor. Culoarul unei urechi pleacă spre foaie, nu spre piesă: în
  // adâncitură, la peste 16 mm de orice ureche, lemnul e cel al feliei fără urechi.
  const NX = 80, NY = 60, v = new Float64Array(NX * NY);
  for (let j = 0; j < NY; j++) {
    for (let i = 0; i < NX; i++) {
      const d = Math.hypot((i + 0.5) * CM - 20, (j + 0.5) * CM - 15);
      v[j * NX + i] = d < 5 ? 0.8 : d < 16 ? 3 : -1;
    }
  }
  const st = await stratDinGrila(v, NX, NY);
  const forma = { tip: 'relief', nx: NX, ny: NY, celula: CM, straturi: [{ id: 's', mod: 'aduna', vizibil: true, dale: st.amprenta }] };
  const doc = docCu(forma, { ...I }, 3);
  const r = comenziFelii(doc, 'f1', 'i', 'm', { nx: NX, ny: NY, celula: CM, z: v }, { cerere: { fel: 'grosime', grosime: 3 } });
  if (!r.ok) assert.fail(r.motiv);
  assert.deepEqual(r.felii.map((f) => [f.jos, f.sus, f.grosime]), [[0, 3, 3]]);
  const d = executa(istoricNou(doc), r.comanda).doc;
  const df = doarFoaia(d, r.foi[0]!);
  const fara: Document = { ...df, piese: df.piese.map((p) => ({ ...p, operatii: p.operatii.map((o) => (o.tip === 'profil' ? { ...o, urechi: null } : o)) })) };
  const rs: ResurseRelief = { [st.amprenta]: { text: st.text, octeti: Object.fromEntries(st.octeti) } };
  const sup = (dd: Document): ((x: number, y: number) => number) => {
    const pr = programDinDocument(dd, REGIM_IMPLICIT, 0, false, undefined, rs);
    if (!pr.ok) assert.fail(pr.motiv);
    const fs = [...pePeScula(pr.program).values()].map(({ freza, pasi }) => suprafata(pasi, freza));
    return (x, y) => Math.min(0, ...fs.map((f) => f(x, y)));
  };
  const cu = sup(df), fr = sup(fara);
  // Locurile urechilor, în lume: centrul discului e la (40 + 20, 40 + 15).
  const pu: { x: number; y: number }[] = [];
  for (const t of ordineTaieturi(df, 0)) {
    const l = t.urechi?.mod === 'alese' ? t.urechi.locuri?.[t.nod] : undefined;
    for (const q of l ?? []) pu.push({ x: t.matrice.a * q.x + t.matrice.c * q.y + t.matrice.e, y: t.matrice.b * q.x + t.matrice.d * q.y + t.matrice.f });
  }
  assert.equal(pu.length, 4);
  let inAdancitura = 0, maiMult = 0, afara = 0;
  for (let x = 30; x <= 90; x += 0.5) {
    for (let y = 25; y <= 85; y += 0.5) {
      const rc = Math.hypot(x - 60, y - 55), a = cu(x, y), b = fr(x, y);
      // Dincolo de fanta conturului (16 + Ø), culoarele lasă lemnul la vârful urechii, legat de foaie.
      if (rc > 22.5 && a > b + 1e-6) afara++;
      if (rc > 15) continue;
      assert.ok(a >= b - 1e-6, `(${x}, ${y}): cu urechi, ${a} sub cât lasă felia fără ele (${b})`);
      if (rc < 4) {
        inAdancitura++;
        assert.ok(Math.abs(a - b) <= 1e-6, `(${x}, ${y}): în adâncitură, departe de urechi, cu urechi ${a}, fără ${b}`);
      }
      if (a > b + 1e-6) {
        maiMult++;
        // Lemnul în plus stă lângă un loc de ureche: cel mult W / 2 + Ø + 0,5 (culoarul spre piesă), plus raza bilei.
        assert.ok(pu.some((q) => Math.hypot(x - q.x, y - q.y) <= 4 + 6 + 0.5 + 3 + 0.5), `(${x}, ${y}): lemn în plus departe de urechi (${a} / ${b})`);
      }
    }
  }
  assert.ok(inAdancitura > 100, `${inAdancitura} puncte în adâncitură`);
  // În piesă, discul stă la față, peste vârful urechii: urechile nu lasă nimic în plus acolo (doar dincolo de fantă).
  assert.equal(maiMult, 0);
  assert.ok(afara > 50, `${afara} puncte cu lemnul culoarelor dincolo de fantă: altfel urechile n-ar lăsa nimic, iar proba n-ar spune nimic`);
});

test('planul ferestrei (`planFeliere`) e chiar al comenzilor: aceleași felii, aceleași motive, fără nicio comandă', async () => {
  const { forma, camp } = await semisfera();
  const doc = docCu(forma as unknown as Liber), g = grilaDin(camp);
  const cereri: Parameters<typeof comenziFelii>[5][] = [
    { cerere: { fel: 'grosime', grosime: 8 } }, { cerere: { fel: 'numar', numar: 3 } }, { cerere: { fel: 'grosime', grosime: 8 }, piele: 0.4 },
    { cerere: { fel: 'grosime', grosime: 0.3 } }, { cerere: { fel: 'grosime', grosime: 8 }, piele: -1 },
    { cerere: { fel: 'grosime', grosime: 8 }, gauri: { diametru: 6 } },
  ];
  for (const c of cereri) {
    const p = planFeliere(doc, 'f1', 'i', 'm', g, c), r = comenziFelii(doc, 'f1', 'i', 'm', g, c);
    assert.deepEqual(p.ok ? p.felii : p.motiv, r.ok ? r.felii : r.motiv, JSON.stringify(c));
  }
  assert.equal(motivPlan(planFeliere(doc, 'f1', 'lipsa', 'm', g, cereri[0]!)), 'instanta');
  assert.equal(motivPlan(planFeliere(doc, 'f1', 'i', 'nu', g, cereri[0]!)), 'element');
});
const motivPlan = (p: ReturnType<typeof planFeliere>): string => (p.ok ? 'ok' : p.motiv);

test('acțiunea „Taie în felii” (`document.taie-felii`): un pas, foaia primei felii activă, felia aleasă; documentul schimbat între timp o oprește', async () => {
  const { forma, camp } = await semisfera();
  const doc = docCu(forma as unknown as Liber);
  const r = comenziFelii(doc, 'f1', 'i', 'm', grilaDin(camp), { cerere: { fel: 'grosime', grosime: 8 } });
  if (!r.ok) assert.fail(r.motiv);
  const reg = creeazaRegistru(ACTIUNI_DOCUMENT, () => true);
  let h = istoricNou(doc), sel: readonly string[] = ['i'], activa: string | null = null;
  const ctx: ContextDocument = {
    istoric: () => h, scrie: (n) => { h = n; }, selectie: () => sel, selecteaza: (ids) => { sel = ids; }, doarCitire: () => false,
    activeazaFoaie: (id) => { activa = id; },
  };
  const feliere = (): FeliereCalculata => ({ doc, comanda: r.comanda, foaie: r.foi[0]!, instanta: r.instante[0]! });
  // Fără datele ferestrei, nimic.
  assert.deepEqual(ruleaza(reg, 'document.taie-felii', ctx), { ok: false, motiv: 'motiv.nimic-ales' });
  // Doar citind, refuzul citirii.
  assert.deepEqual(ruleaza(reg, 'document.taie-felii', { ...ctx, doarCitire: () => true, feliere }), { ok: false, motiv: 'motiv.doar-citire' });
  // Documentul schimbat între clic și rulare: refuzat, fără nicio scriere.
  const hAltul = executa(h, { tip: 'eticheta-foaie', foaie: 'f2', camp: 'nume', vechi: null, nou: { valoare: 'altă' } });
  assert.deepEqual(ruleaza(reg, 'document.taie-felii', { ...ctx, istoric: () => hAltul, feliere }), { ok: false, motiv: 'editare.felii.motiv.veche' });
  assert.equal(h.doc, doc);
  assert.deepEqual(ruleaza(reg, 'document.taie-felii', { ...ctx, feliere }), { ok: true });
  assert.deepEqual(h.doc.foi.map((f) => f.stoc.grosime), [8, 8, 8, 4, 3]);
  assert.equal(activa, r.foi[0]);
  assert.deepEqual(sel, [r.instante[0]]);
  assert.equal(r.instante.length, r.felii.length);
  // Un singur pas de anulare.
  assert.deepEqual({ ...anuleaza(h).doc, rev: doc.rev }, doc);
});
