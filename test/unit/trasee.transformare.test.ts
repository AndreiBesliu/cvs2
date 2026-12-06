/**
 * Transformarea traseelor calculate (ADR 0183, felia 10.5↑a), întâi proba, înaintea codului:
 * 1. pe hârtie: un dreptunghi 80 × 50 cu profil exterior Ø6 (urcare), copiat cu translația (120, 0), rotit cu 90° în jurul
 *    (150, 100) și oglindit față de x = 150. Fiecare segment de tăiere al copiei e transformarea unui segment al
 *    originalului: translația și rotirea punct cu punct (arcele cu centrul transformat, sensul păstrat); oglinda: aceleași
 *    segmente ca imaginea, parcurse invers, cu sensul arcelor păstrat (sensul de tăiere rămâne urcare). Adâncimile, aceleași;
 * 2. refolosirea calculului între copii (§2) dă programul recalculului, la 1e−9 mm, pe tot corpusul CAM cu copii rotite la
 *    unghiuri oarecare (și refuzurile, aceleași);
 * 3. fără copii, programul octet cu octet (refolosirea pornită și oprită dau același obiect);
 * 4. memoria chiar refolosește: o copie rigidă nu se calculează a doua oară; una oglindită, una cu alt contur, da.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { programDinDocument } from '../../src/cam/job.ts';
import { esteTransformat, memorieProfile, relatieRigida, TOLERANTA_COPIE } from '../../src/cam/refolosire.ts';
import type { RezultatProfil } from '../../src/cam/profil.ts';
import { aplica, compune, rotatie, translatie, type Matrice } from '../../src/geom/matrice.ts';
import type { Contur, Punct } from '../../src/geom/contur.ts';
import type { Miscare, Pozitie } from '../../src/ir/ir.ts';
import type { Document } from '../../src/model/document.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { CORPUS_CAM } from './ajutor-corpus-cam.ts';

type Rec = Record<string, unknown>;
const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };

/** Dreptunghiul 80 × 50 al probei, cu colțul din stânga-jos în (x, y), profil exterior Ø6, urcare, 6 mm în pași de 3. */
function piesaDreptunghi(id: string, x: number, y: number, radacina: Matrice = I): Rec {
  return {
    id,
    radacina: {
      tip: 'grup', id: `${id}-r`, matrice: { ...radacina },
      copii: [{ tip: 'element', id: `${id}-e`, matrice: { ...I, e: x, f: y }, forma: { tip: 'dreptunghi', latime: 80, inaltime: 50, razaColt: 0 } }],
    },
    operatii: [{
      id: 'o', tip: 'profil', noduri: [`${id}-e`], scula: { numar: 1, nume: 'freza 6', diametru: 6 }, latura: 'exterior',
      sens: 'urcare', adancime: 6, pas: 3, urechi: null, rampa: null, intrari: null, colturi: null,
    }],
  };
}

/** Pe hârtie: originalul la (160, 20)–(240, 70) și cele trei copii, toate pe o foaie de 400 × 250, fără să se atingă. */
function docHartie(): Document {
  // Rotirea cu 90° în jurul (150, 100): p ↦ R·p + (150, 100) − R·(150, 100) = R·p + (250, −50).
  // Oglinda față de x = 150: x ↦ 300 − x, în rădăcina unei piese gemene (instanța nu oglindește).
  const r = incarca({
    schema: 18, rev: 1,
    piese: [piesaDreptunghi('p', 160, 20), piesaDreptunghi('q', 160, 20, { a: -1, b: 0, c: 0, d: 1, e: 300, f: 0 })],
    foi: [{
      id: 'f1', stoc: { latime: 400, inaltime: 250, grosime: 18 },
      instante: [
        { id: 'orig', piesa: 'p', x: 0, y: 0, rotire: 0 },
        { id: 'mut', piesa: 'p', x: 120, y: 0, rotire: 0 },
        { id: 'rot', piesa: 'p', x: 250, y: -50, rotire: 90 },
        { id: 'ogl', piesa: 'q', x: 0, y: 0, rotire: 0 },
      ],
    }],
  });
  if (!r.ok) throw new Error(`proba pe hârtie: ușa refuză documentul: ${r.motiv}`);
  return r.doc;
}

type Seg = { readonly a: Punct; readonly b: Punct; readonly z: number; readonly arc: null | { readonly c: Punct; readonly sens: string } };

/** Segmentele de tăiere ale fiecărui element (după eticheta lui), cu XY-ul de dinainte; mișcările rapide doar mută poziția. */
function segmentePeElement(miscari: readonly Miscare[]): Map<string, Seg[]> {
  const rez = new Map<string, Seg[]>();
  let el = '', x = Number.NaN, y = Number.NaN, z = Number.NaN;
  const muta = (la: Pozitie): void => { x = la.X ?? x; y = la.Y ?? y; z = la.Z ?? z; };
  for (const m of miscari) {
    if (m.tip === 'eticheta') { if (m.element) el = m.element; continue; }
    if (m.tip === 'rapida') { muta(m.la); continue; }
    if (m.tip !== 'taiere' && m.tip !== 'arc') continue;
    const a = { x, y };
    muta(m.la);
    if (a.x === x && a.y === y) continue; // coborârea pe loc: adâncimile se judecă separat
    const l = rez.get(el) ?? [];
    l.push({ a, b: { x, y }, z, arc: m.tip === 'arc' ? { c: m.centru, sens: m.sens } : null });
    rez.set(el, l);
  }
  return rez;
}

const lang = (p: Punct, q: Punct): boolean => Math.hypot(p.x - q.x, p.y - q.y) <= 1e-9;

/** Fiecare segment din `copie` e exact unul din `asteptate` (aceleași capete, Z, arc), și invers: o potrivire unu la unu. */
function aceleasiSegmente(copie: readonly Seg[], asteptate: readonly Seg[], unde: string): void {
  assert.equal(copie.length, asteptate.length, `${unde}: alt număr de segmente`);
  const libere = [...asteptate];
  for (const s of copie) {
    const k = libere.findIndex((e) => lang(e.a, s.a) && lang(e.b, s.b) && Math.abs(e.z - s.z) <= 1e-12
      && (e.arc === null) === (s.arc === null) && (e.arc === null || s.arc === null || (lang(e.arc.c, s.arc.c) && e.arc.sens === s.arc.sens)));
    assert.ok(k >= 0, `${unde}: segmentul ${JSON.stringify(s)} nu e transformarea niciunui segment al originalului`);
    libere.splice(k, 1);
  }
}

test('pe hârtie: copia mutată și cea rotită sunt originalul transformat; cea oglindită e imaginea parcursă invers, cu sensul păstrat', () => {
  const r = programDinDocument(docHartie());
  assert.ok(r.ok, r.ok ? '' : r.motiv);
  const pe = segmentePeElement(r.program.miscari);
  const orig = pe.get('orig/p-e') ?? [];
  assert.ok(orig.length >= 8, 'originalul are cel puțin laturile și colțurile (două treceri)');
  assert.ok(orig.some((s) => s.arc !== null), 'profilul exterior are arce în colțuri');
  assert.deepEqual([...new Set(orig.map((s) => s.z))].sort((a, b) => b - a), [-3, -6], 'două treceri, de câte 3 mm');
  const transformat = (m: Matrice, oglinda: boolean): Seg[] => orig.map((s) => ({
    a: aplica(m, oglinda ? s.b : s.a), b: aplica(m, oglinda ? s.a : s.b), z: s.z,
    // Oglinda întoarce sensul arcului; parcurgerea inversă îl întoarce înapoi: sensul rămâne cel al originalului.
    arc: s.arc ? { c: aplica(m, s.arc.c), sens: s.arc.sens } : null,
  }));
  aceleasiSegmente(pe.get('mut/p-e') ?? [], transformat(translatie(120, 0), false), 'mutată');
  aceleasiSegmente(pe.get('rot/p-e') ?? [], transformat(compune(translatie(250, -50), rotatie(90)), false), 'rotită');
  aceleasiSegmente(pe.get('ogl/q-e') ?? [], transformat({ a: -1, b: 0, c: 0, d: 1, e: 300, f: 0 }, true), 'oglindită');
  // Sensul de tăiere: urcarea pe un exterior merge orar (materialul păstrat în dreapta, ADR 0027), și în copia oglindită.
  for (const el of ['orig/p-e', 'mut/p-e', 'rot/p-e', 'ogl/q-e']) {
    const arce = (pe.get(el) ?? []).filter((s) => s.arc !== null);
    assert.ok(arce.length > 0 && arce.every((s) => s.arc?.sens === 'orar'), `${el}: arcele colțurilor, orare (urcare)`);
  }
});

/** Pozițiile la 1e−9 mm, restul la fel; refuzurile, aceleași. */
function laFel(a: ReturnType<typeof programDinDocument>, b: ReturnType<typeof programDinDocument>, unde: string): void {
  assert.equal(a.ok, b.ok, `${unde}: unul refuză, celălalt nu`);
  if (!a.ok || !b.ok) { assert.equal(a.ok ? '' : a.motiv, b.ok ? '' : b.motiv, unde); return; }
  assert.deepEqual(a.avertismente, b.avertismente, `${unde}: avertismentele`);
  const ma = a.program.miscari, mb = b.program.miscari;
  assert.equal(ma.length, mb.length, `${unde}: alt număr de mișcări`);
  const aproape = (x: unknown, y: unknown, cale: string): void => {
    if (typeof x === 'number' && typeof y === 'number') {
      assert.ok(Math.abs(x - y) <= TOLERANTA_COPIE, `${unde}, ${cale}: ${x} față de ${y}`);
      return;
    }
    if (x && y && typeof x === 'object' && typeof y === 'object') {
      const kx = Object.keys(x).sort(), ky = Object.keys(y).sort();
      assert.deepEqual(kx, ky, `${unde}, ${cale}: alte câmpuri`);
      for (const k of kx) aproape((x as Rec)[k], (y as Rec)[k], `${cale}.${k}`);
      return;
    }
    assert.equal(x, y, `${unde}, ${cale}`);
  };
  for (let i = 0; i < ma.length; i++) aproape(ma[i], mb[i], `mișcarea ${i}`);
  aproape({ ...a.program, miscari: [] }, { ...b.program, miscari: [] }, 'programul');
}

const UNGHIURI = [37, 211.5];

/**
 * Documentul cu fiecare instanță a primei foi pusă de încă două ori, rotită la unghiuri oarecare, pe o foaie lărgită la
 * dreapta: copiile stau departe de original și una de alta (fiecare într-un pătrat cât diagonala foii).
 */
function cuCopiiRotite(doc: Document): Document {
  const d = structuredClone(doc);
  const foaie = d.foi[0];
  if (!foaie) return d;
  const { latime: W, inaltime: H } = foaie.stoc;
  const D = Math.hypot(W, H);
  const noi = [];
  for (const [k, u] of UNGHIURI.entries()) {
    const tinta = { x: W + 20 + k * (D + 20) + D / 2, y: Math.max(H, D) / 2 };
    const rc = aplica(rotatie(u), { x: W / 2, y: H / 2 });
    for (const inst of foaie.instante) {
      const p = aplica(rotatie(u), { x: inst.x, y: inst.y });
      noi.push({ ...structuredClone(inst), id: `${inst.id}-c${k}`, x: p.x + tinta.x - rc.x, y: p.y + tinta.y - rc.y, rotire: (inst.rotire + u) % 360 });
    }
  }
  foaie.instante.push(...noi);
  foaie.stoc = { ...foaie.stoc, latime: W + UNGHIURI.length * (D + 20) + 20, inaltime: Math.max(H, D) };
  return d;
}

/**
 * Două dreptunghiuri identice în aceeași piesă (unul e celălalt mutat), cu operații diferite: exteriorul pe primul, interiorul
 * pe al doilea, alt pas. Profilul unuia nu e al celuilalt, deși conturul e același, mutat.
 */
function docGemeni(): Document {
  const dr = (id: string, x: number): Rec => ({ tip: 'element', id, matrice: { ...I, e: x, f: 20 }, forma: { tip: 'dreptunghi', latime: 60, inaltime: 40, razaColt: 5 } });
  const op = (id: string, nod: string, latura: string, pas: number): Rec => ({
    id, tip: 'profil', noduri: [nod], scula: { numar: 1, nume: 'freza 6', diametru: 6 }, latura, sens: 'urcare', adancime: 6, pas,
    urechi: null, rampa: null, intrari: null, colturi: null,
  });
  const r = incarca({
    schema: 18, rev: 1,
    piese: [{ id: 'g', radacina: { tip: 'grup', id: 'g-r', matrice: { ...I }, copii: [dr('a', 20), dr('b', 120)] }, operatii: [op('x', 'a', 'exterior', 3), op('y', 'b', 'interior', 2)] }],
    foi: [{ id: 'f1', stoc: { latime: 300, inaltime: 200, grosime: 18 }, instante: [{ id: 'i', piesa: 'g', x: 0, y: 0, rotire: 0 }] }],
  });
  if (!r.ok) throw new Error(`gemenii: ușa refuză documentul: ${r.motiv}`);
  return r.doc;
}

test('cu copii rotite la unghiuri oarecare, refolosirea dă programul recalculului, la 1e−9 mm, pe tot corpusul CAM', () => {
  let bune = 0;
  const contor = { refolosite: 0, calculate: 0 };
  const proprii = [{ id: 'pe-hartie', doc: docHartie() }, { id: 'gemeni', doc: docGemeni() }];
  for (const caz of [...proprii, ...CORPUS_CAM]) {
    const doc = cuCopiiRotite(caz.doc);
    const cu = programDinDocument(doc, undefined, 0, false, undefined, undefined, undefined, contor), fara = programDinDocument(doc, undefined, 0, false, undefined, undefined, undefined, false);
    laFel(cu, fara, caz.id);
    if (cu.ok) bune++;
  }
  assert.ok(bune >= CORPUS_CAM.length / 2 + proprii.length, `cel puțin jumătate din corpus iese (${bune} din ${CORPUS_CAM.length + proprii.length})`);
  // Profilele chiar vin din memorie: o gardă care le-ar refuza pe toate ar trece comparația de mai sus fără să fi refolosit
  // nimic. Măsurat pe 06.12: 66 refolosite, 45 calculate (originalele și copiile pe care garda le refuză, ca biarcele unei
  // cubice tăiate altfel sub rotire); pragul de jos lasă loc corpusului să se schimbe puțin.
  assert.ok(contor.refolosite >= 50 && contor.refolosite > contor.calculate, JSON.stringify(contor));
});

test('fără copii, programul octet cu octet: refolosirea pornită și oprită dau același rezultat', () => {
  for (const caz of [{ id: 'gemeni', doc: docGemeni() }, ...CORPUS_CAM]) {
    const cu = programDinDocument(caz.doc, undefined, 0, false, undefined, undefined, undefined, true), fara = programDinDocument(caz.doc, undefined, 0, false, undefined, undefined, undefined, false);
    assert.deepEqual(cu, fara, caz.id);
  }
});

/** Un pătrat cu un colț rotunjit (un arc), mutat cu m. */
function patrat(m: Matrice): Contur {
  const v: Contur['varfuri'] = [
    { p: { x: 0, y: 0 }, s: { tip: 'L' } }, { p: { x: 10, y: 0 }, s: { tip: 'A', bulge: 0.4142135623730951 } },
    { p: { x: 12, y: 2 }, s: { tip: 'L' } }, { p: { x: 12, y: 10 }, s: { tip: 'L' } }, { p: { x: 0, y: 10 }, s: { tip: 'L' } },
  ];
  return { inchis: true, varfuri: v.map((x) => ({ p: aplica(m, x.p), s: x.s })) };
}

test('memoria: o copie rigidă nu se calculează a doua oară; una oglindită sau cu alt contur, da', () => {
  const ia = memorieProfile();
  let calcule = 0;
  const rez: RezultatProfil = { ok: true, treceri: [{ adancime: 3, contururi: [patrat(I)] }], neatins: [{ de: 0, pana: 1, lungime: 1, la: { x: 1, y: 2 } }] };
  const calcul = (): RezultatProfil => { calcule++; return rez; };
  const m0 = I, m1 = compune(translatie(40, -7), rotatie(33));
  ia('k', m0, patrat(m0), calcul);
  const t = ia('k', m1, patrat(m1), calcul);
  assert.equal(calcule, 1, 'copia rigidă vine din memorie');
  assert.ok(t.ok);
  const c = t.treceri[0]?.contururi[0];
  assert.ok(c && esteTransformat(patrat(I), c, m1), 'profilul ținut, transformat cu relația');
  assert.ok(lang(t.neatins[0]?.la ?? { x: 0, y: 0 }, aplica(m1, { x: 1, y: 2 })), 'și punctul porțiunii neatinse');
  // Altă cheie (alți parametri ai profilului): calculat.
  ia('alta', m1, patrat(m1), calcul);
  assert.equal(calcule, 2);
  // Oglindită: relația nu e rigidă fără oglindire.
  const og = { a: -1, b: 0, c: 0, d: 1, e: 50, f: 0 };
  assert.equal(relatieRigida(m0, og), null);
  ia('k', og, patrat(og), calcul);
  assert.equal(calcule, 3);
  // Matricea rigidă, dar alt contur (o plăcuță cu alt text, o cubică cu alte biarce): calculat.
  const m2 = compune(translatie(100, 0), rotatie(10));
  const altul = patrat(m2);
  const mutat: Contur = { ...altul, varfuri: altul.varfuri.map((v, i) => (i === 2 ? { ...v, p: { x: v.p.x + 1e-6, y: v.p.y } } : v)) };
  ia('k', m2, mutat, calcul);
  assert.equal(calcule, 4);
  // Același contur cu alt bulge (alt arc prin aceleași puncte): calculat.
  const m3 = compune(translatie(0, 100), rotatie(20)), b = patrat(m3);
  ia('k', m3, { ...b, varfuri: b.varfuri.map((v) => (v.s.tip === 'A' ? { ...v, s: { tip: 'A', bulge: 0.2 } } : v)) }, calcul);
  assert.equal(calcule, 5);
  // Un vârf în plus la capăt (aceleași vârfuri până acolo): calculat.
  const m4 = compune(translatie(0, 200), rotatie(50)), c4 = patrat(m4);
  ia('k', m4, { ...c4, varfuri: [...c4.varfuri, { p: aplica(m4, { x: -2, y: 5 }), s: { tip: 'L' } }] }, calcul);
  assert.equal(calcule, 6);
  // O scalare nu e rigidă.
  assert.equal(relatieRigida(m0, { a: 2, b: 0, c: 0, d: 2, e: 0, f: 0 }), null);
});

test('implicit, refolosirea e oprită: lucrarea dă programul recalculului, octet cu octet (până la decizia owner-ului)', () => {
  const doc = cuCopiiRotite(docGemeni());
  assert.deepEqual(programDinDocument(doc), programDinDocument(doc, undefined, 0, false, undefined, undefined, undefined, false));
});
