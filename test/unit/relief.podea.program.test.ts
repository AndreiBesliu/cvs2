/**
 * Podeaua „la planul zero” prin lucrare (felia 19.1↑l): pe documentul plăcii 19 (marginea „trece”, planul zero la 6), degroșarea
 * și finisarea cu adâncimea cât foaia (18) și `podea: 'plan-zero'` dau exact fișierele de aur, făcute cu podeaua scrisă la 6,
 * octet cu octet; fără câmp, la 18, programul e altul și coboară la colțuri sub planul zero. Feliile laserului nu se schimbă
 * (se opresc oricum la cel mai jos punct al reliefului). Un relief plat, la fața plăcii, cu podeaua la planul zero, se refuză
 * cu motiv; un relief care stă tot deasupra planului zero e tăiat până la planul zero, nu până la adâncimea scrisă; perechea cu
 * podele diferite, refuzată.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import './limbi.ts';
import { documentPlaca19, PARAMETRI, BAZA, PLAN_ZERO, FOAIA } from '../placi/placa-19/genereaza.ts';
import { calculeazaExportul } from '../../src/jobs/calculCam.ts';
import { programDinDocument, REGIM_IMPLICIT } from '../../src/cam/job.ts';
import { feliiLaserFoaie } from '../../src/cam/feliiLaser.ts';
import { MOTIV_PODEA_LA_FATA } from '../../src/cam/reliefElement.ts';
import { nepotrivireDegrosare } from '../../src/model/finisare.ts';
import { cuBaza } from '../../src/post/numeFisier.ts';
import { stratDinGrila } from '../../src/relief/strat.ts';
import { incarca } from '../../src/model/incarcare.ts';
import type { Document, Operatie } from '../../src/model/document.ts';
import type { ResurseRelief } from '../../src/relief/resurse.ts';

const dosar = new URL('../placi/placa-19/', import.meta.url);
const aur = (nume: string): Buffer => readFileSync(new URL(nume, dosar));
const PROGRAME_19 = ['placa-19-1-T1.nc', 'placa-19-2-T2.nc', 'placa-19-3-T1.nc'];

/** Documentul plăcii cu podeaua relifului rescrisă: adâncimea `adancime` și, la cerere, `podea: 'plan-zero'`. */
function cuPodea(doc: Document, adancime: number, planZero: boolean): Document {
  const [b, ...rest] = doc.piese;
  const ops = b!.operatii.map((o): Operatie => {
    if (o.tip === 'degrosare') return { ...o, adancime, degrosare: { ...o.degrosare!, ...(planZero ? { podea: 'plan-zero' } : {}) } };
    if (o.tip === 'finisare') return { ...o, adancime, finisare: { ...o.finisare!, ...(planZero ? { podea: 'plan-zero' } : {}) } };
    return o;
  });
  return { ...doc, piese: [{ ...b!, operatii: ops }, ...rest] };
}

async function fisiere(doc: Document, resurse: Parameters<typeof calculeazaExportul>[2]): Promise<{ nume: string; octeti: Uint8Array }[]> {
  const r = await calculeazaExportul(doc, PARAMETRI, resurse);
  if (!r.ok) assert.fail(r.motiv);
  return r.fisiere.map((f) => ({ nume: cuBaza(f.nume, PARAMETRI.origine, BAZA), octeti: new TextEncoder().encode(f.text) }));
}

/** Cel mai jos Z al mutărilor de tăiere ale operațiilor reliefului (până la eticheta decupării). */
function zMinRelief(doc: Document, resurse: Parameters<typeof programDinDocument>[5]): number {
  const r = programDinDocument(doc, REGIM_IMPLICIT, 0, false, undefined, resurse);
  if (!r.ok) assert.fail(r.motiv);
  let aici = false, z = Infinity;
  for (const m of r.program.miscari) {
    if (m.tip === 'eticheta') { aici = /reliefului/.test(m.text); continue; }
    if (!aici) continue;
    if (m.tip === 'taiere' && m.la.Z !== undefined) z = Math.min(z, m.la.Z);
    // Blocul de tăieri (ADR 0324, lanțul 18.1↑h-11 …, încă neunit aici): punctele lui, câte trei.
    const bloc = m as unknown as { tip: string; puncte?: ArrayLike<number> };
    if (bloc.tip === 'taieri' && bloc.puncte) for (let k = 2; k < bloc.puncte.length; k += 3) z = Math.min(z, bloc.puncte[k]!);
  }
  return z;
}

test('placa 19: adâncimea 18 cu podeaua la planul zero dă exact fișierele de aur (podeaua scrisă la 6), octet cu octet', async () => {
  const { doc, resurse } = await documentPlaca19();
  const f = await fisiere(cuPodea(doc, FOAIA.grosime, true), resurse);
  assert.deepEqual(f.map((x) => x.nume), [...PROGRAME_19]);
  for (const x of f) assert.ok(Buffer.from(x.octeti).equals(aur(x.nume)), `${x.nume} diferă de aur cu podeaua la planul zero`);
});

test('placa 19: fără câmp, la 18, freza coboară la colțuri sub planul zero; cu câmpul, nicăieri sub el', async () => {
  const { doc, resurse } = await documentPlaca19();
  const azi = zMinRelief(cuPodea(doc, FOAIA.grosime, false), resurse);
  assert.ok(azi < -PLAN_ZERO - 1, `fără câmp, minimul ${azi}`);
  const nou = zMinRelief(cuPodea(doc, FOAIA.grosime, true), resurse);
  assert.ok(nou >= -PLAN_ZERO - 1e-9 && nou <= -PLAN_ZERO + 1e-6, `cu câmpul, minimul ${nou}`);
});

test('feliile laserului nu se schimbă: se opresc oricum la cel mai jos punct al reliefului (podeaua la planul zero e același punct)', async () => {
  const { doc, resurse } = await documentPlaca19();
  const scrisa = feliiLaserFoaie(doc, resurse, 1);
  const plan = feliiLaserFoaie(cuPodea(doc, FOAIA.grosime, true), resurse, 1);
  const adanci = feliiLaserFoaie(cuPodea(doc, FOAIA.grosime, false), resurse, 1);
  assert.ok(scrisa.ok && plan.ok && adanci.ok);
  assert.deepEqual(plan.elemente, scrisa.elemente);
  assert.deepEqual(adanci.elemente, scrisa.elemente);
});

/** Un relief de 20 × 20 celule de 0,5 mm, cu valoarea `v` peste tot, ca resursă a lucrării. */
async function reliefConstant(v: number): Promise<{ readonly amprenta: string; readonly resurse: ResurseRelief }> {
  const s = await stratDinGrila(new Float64Array(400).fill(v), 20, 20);
  return { amprenta: s.amprenta, resurse: { [s.amprenta]: { text: s.text, octeti: Object.fromEntries(s.octeti) } } };
}

/** Documentul cu relieful dat și o finisare cu „trece” (și, la cerere, cu podeaua la planul zero și planul zero dat). */
function docRelief(amprenta: string, podea: boolean, planZero?: number): Document {
  const u = incarca({
    schema: 43, rev: 0,
    piese: [{
      id: 'p', radacina: { tip: 'element', id: 'r', matrice: { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }, forma: { tip: 'relief', nx: 20, ny: 20, celula: 0.5, straturi: [{ id: 's1', mod: 'aduna', vizibil: true, dale: amprenta }] } },
      operatii: [{
        id: 'f', tip: 'finisare', noduri: ['r'], scula: { numar: 2, nume: 'freza bila', diametru: 4, forma: { tip: 'bila' } }, latura: 'pe-linie',
        sens: 'urcare', adancime: 10, pas: 2.5, pasLateral: 0.5, urechi: null, rampa: null, intrari: null, colturi: null,
        finisare: { unghi: 0, margine: 'trece', ...(planZero !== undefined ? { planZero } : {}), ...(podea ? { podea: 'plan-zero' } : {}) },
      }],
    }],
    foi: [{ id: 'f1', stoc: { latime: 100, inaltime: 100, grosime: 18 }, instante: [{ id: 'i', piesa: 'p', x: 20, y: 20, rotire: 0 }] }],
  });
  if (!u.ok) assert.fail(u.motiv);
  return u.doc;
}

test('un relief ridicat (nicio celulă la planul zero, planul zero la 6): podeaua la planul zero, nu la vârful lui (4)', async () => {
  const { amprenta, resurse } = await reliefConstant(2);
  const min = (d: Document): number => {
    const r = programDinDocument(d, REGIM_IMPLICIT, 0, false, undefined, resurse);
    if (!r.ok) assert.fail(r.motiv);
    let z = Infinity;
    for (const m of r.program.miscari) if (m.tip === 'taiere' && m.la.Z !== undefined) z = Math.min(z, m.la.Z);
    return z;
  };
  // Cu „trece”, în afara reliefului freza coboară la podea: la planul zero, −6 (nu −4, vârful reliefului ridicat).
  assert.ok(Math.abs(min(docRelief(amprenta, true, 6)) + 6) < 1e-6, `minimul ${min(docRelief(amprenta, true, 6))}`);
  assert.ok(Math.abs(min(docRelief(amprenta, false, 6)) + 10) < 1e-6, 'fără câmp, la adâncimea scrisă (10)');
});

test('un relief plat, la fața plăcii, cu podeaua la planul zero: refuzul, cu motivul; fără câmp, trece', async () => {
  const nx = 20, ny = 20, s = await stratDinGrila(new Float64Array(nx * ny), nx, ny);
  const resurse = { [s.amprenta]: { text: s.text, octeti: Object.fromEntries(s.octeti) } };
  const fin = (podea: boolean): Record<string, unknown> => ({
    id: 'f', tip: 'finisare', noduri: ['r'], scula: { numar: 2, nume: 'freza bila', diametru: 4, forma: { tip: 'bila' } }, latura: 'pe-linie',
    sens: 'urcare', adancime: 10, pas: 2.5, pasLateral: 0.5, urechi: null, rampa: null, intrari: null, colturi: null,
    finisare: { unghi: 0, margine: 'trece', ...(podea ? { podea: 'plan-zero' } : {}) },
  });
  const doc = (podea: boolean): Document => {
    const u = incarca({
      schema: 43, rev: 0,
      piese: [{ id: 'p', radacina: { tip: 'element', id: 'r', matrice: { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }, forma: { tip: 'relief', nx, ny, celula: 0.5, straturi: [{ id: 's1', mod: 'aduna', vizibil: true, dale: s.amprenta }] } }, operatii: [fin(podea)] }],
      foi: [{ id: 'f1', stoc: { latime: 100, inaltime: 100, grosime: 18 }, instante: [{ id: 'i', piesa: 'p', x: 20, y: 20, rotire: 0 }] }],
    });
    if (!u.ok) assert.fail(u.motiv);
    return u.doc;
  };
  const r = programDinDocument(doc(true), REGIM_IMPLICIT, 0, false, undefined, resurse);
  assert.ok(!r.ok && r.motiv.includes(MOTIV_PODEA_LA_FATA), `refuzul: ${r.ok ? 'a trecut' : r.motiv}`);
  assert.ok(programDinDocument(doc(false), REGIM_IMPLICIT, 0, false, undefined, resurse).ok);
});

test('vârful la față (fără planZero, cazul rolului): podeaua la planul zero e vârful compusului, ca scrisă de mână', async () => {
  const { doc, resurse, compus } = await documentPlaca19();
  const faraPlan = (d: Document): Document => {
    const [b, ...rest] = d.piese;
    const ops = b!.operatii.map((o): Operatie => {
      if (o.tip === 'degrosare') { const { planZero: _p, ...v } = o.degrosare!; void _p; return { ...o, degrosare: v as NonNullable<Operatie['degrosare']> }; }
      if (o.tip === 'finisare') { const { planZero: _p, ...v } = o.finisare!; void _p; return { ...o, finisare: v as NonNullable<Operatie['finisare']> }; }
      return o;
    });
    return { ...d, piese: [{ ...b!, operatii: ops }, ...rest] };
  };
  let varf = -Infinity;
  for (const v of compus) if (v > varf) varf = v;
  assert.ok(varf > 5 && varf <= 6, `vârful compusului ${varf}`);
  const program = (d: Document): unknown => {
    const r = programDinDocument(d, REGIM_IMPLICIT, 0, false, undefined, resurse);
    if (!r.ok) assert.fail(r.motiv);
    return r.program.miscari;
  };
  assert.deepEqual(program(faraPlan(cuPodea(doc, FOAIA.grosime, true))), program(faraPlan(cuPodea(doc, varf, false))));
});

test('degroșarea și finisarea aceluiași relief cer aceeași podea (ca planul zero): altfel lucrarea le refuză', async () => {
  const { doc, resurse } = await documentPlaca19();
  const [b, ...rest] = doc.piese;
  const doarDeg = { ...doc, piese: [{ ...b!, operatii: b!.operatii.map((o): Operatie => (o.tip === 'degrosare' ? { ...o, degrosare: { ...o.degrosare!, podea: 'plan-zero' } } : o)) }, ...rest] };
  assert.match(nepotrivireDegrosare(doarDeg) ?? '', /podeaua/);
  const r = programDinDocument(doarDeg, REGIM_IMPLICIT, 0, false, undefined, resurse);
  assert.ok(!r.ok && /podeaua/.test(r.motiv), r.ok ? 'a trecut' : r.motiv);
  assert.equal(nepotrivireDegrosare(cuPodea(doc, FOAIA.grosime, true)), null);
});

test('eticheta programului scrie podeaua socotită rotunjită ca pasul lateral (1e-4), cu tot textul în linia postului', async () => {
  // Vârful la față (cazul rolului): podeaua la planul zero e cel mai jos punct al reliefului, sub vârf, socotit din dale (un
  // număr cu multe zecimale, nu unul scris de om). Relieful: jumătate la 0, jumătate la π.
  const g = new Float64Array(400);
  for (let i = 0; i < 400; i++) g[i] = i % 20 < 10 ? 0 : Math.PI;
  const s = await stratDinGrila(g, 20, 20);
  const resurse = { [s.amprenta]: { text: s.text, octeti: Object.fromEntries(s.octeti) } };
  const doc = docRelief(s.amprenta, true);
  const r = programDinDocument(doc, REGIM_IMPLICIT, 0, false, undefined, resurse);
  if (!r.ok) assert.fail(r.motiv);
  const etichete = r.program.miscari.flatMap((m) => (m.tip === 'eticheta' && /reliefului/u.test(m.text) ? [m.text] : []));
  assert.equal(etichete.length, 1, etichete.join(' | '));
  const e = etichete[0]!, m = /reliefului, (-?\d+(?:\.\d+)?) mm/u.exec(e);
  assert.ok(m, e);
  // Podeaua socotită, din programul însuși: cea mai joasă tăiere (cu „trece”, freza merge până la podea).
  let jos = Infinity;
  for (const x of r.program.miscari) if (x.tip === 'taiere' && x.la.Z !== undefined) jos = Math.min(jos, x.la.Z);
  assert.ok(Math.abs(-jos - Math.PI) < 0.01, `podeaua ${-jos}`);
  assert.notEqual(Math.round(-jos * 1e4) / 1e4, -jos, `podeaua are mai mult de 4 zecimale (${-jos}): altfel proba n-are ce proba`);
  assert.equal(Number(m[1]), Math.round(-jos * 1e4) / 1e4, e);
  assert.ok(/pasul lateral \d+(?:\.\d+)? mm$/u.test(e), `eticheta se termină cu pasul lateral întreg: ${e}`);
  // În fișier, comentariul încape întreg în linia postului (70 de caractere), cu „mm)” la capăt.
  const ex = await calculeazaExportul(doc, PARAMETRI, resurse);
  assert.ok(ex.ok, ex.ok ? '' : ex.motiv);
  if (!ex.ok) return;
  const linii = ex.fisiere.flatMap((f) => new TextDecoder().decode(f.octeti).split('\n')).filter((l) => /finisarea reliefului/u.test(l));
  assert.ok(linii.length > 0);
  for (const l of linii) assert.ok(l.endsWith('mm)'), `comentariul întreg: ${l}`);
});

/** Relieful jumătate la 0, jumătate la π (20 × 20 de celule de 0,5 mm), degroșat și finisat, cu id-urile din recenzie (`e1/e1`). */
async function docEtichete(adancime: number, podea: boolean): Promise<{ doc: Document; resurse: ResurseRelief }> {
  const g = new Float64Array(400);
  for (let i = 0; i < 400; i++) g[i] = i % 20 < 10 ? 0 : Math.PI;
  const s = await stratDinGrila(g, 20, 20);
  const resurse = { [s.amprenta]: { text: s.text, octeti: Object.fromEntries(s.octeti) } } as ResurseRelief;
  const comun = { noduri: ['e1'], latura: 'pe-linie', sens: 'urcare', adancime, pas: 2.5, urechi: null, rampa: null, intrari: null, colturi: null };
  const pz = podea ? { podea: 'plan-zero' } : {};
  const u = incarca({
    schema: 43, rev: 0,
    piese: [{
      id: 'p', radacina: { tip: 'element', id: 'e1', matrice: { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }, forma: { tip: 'relief', nx: 20, ny: 20, celula: 0.5, straturi: [{ id: 's1', mod: 'aduna', vizibil: true, dale: s.amprenta }] } },
      operatii: [
        { id: 'd', tip: 'degrosare', scula: { numar: 1, nume: 'freza plata', diametru: 6 }, pasLateral: 2.4, degrosare: { adaos: 0.5, unghi: 0, margine: 'trece', ...pz }, ...comun },
        { id: 'f', tip: 'finisare', scula: { numar: 2, nume: 'freza bila', diametru: 4, forma: { tip: 'bila' } }, pasLateral: 0.5, finisare: { unghi: 0, margine: 'trece', ...pz }, ...comun },
      ],
    }],
    foi: [{ id: 'f1', stoc: { latime: 100, inaltime: 100, grosime: 18 }, instante: [{ id: 'e1', piesa: 'p', x: 20, y: 20, rotire: 0 }] }],
  });
  if (!u.ok) assert.fail(u.motiv);
  return { doc: u.doc, resurse };
}

/** Etichetele reliefului din program și comentariile lor din fișier, în ordine. */
async function etichete(doc: Document, resurse: ResurseRelief): Promise<{ text: string[]; linii: string[] }> {
  const r = programDinDocument(doc, REGIM_IMPLICIT, 0, false, undefined, resurse);
  if (!r.ok) assert.fail(r.motiv);
  const text = r.program.miscari.flatMap((m) => (m.tip === 'eticheta' && /reliefului/u.test(m.text) ? [m.text] : []));
  const ex = await calculeazaExportul(doc, PARAMETRI, resurse);
  if (!ex.ok) assert.fail(ex.motiv);
  const linii = ex.fisiere.flatMap((f) => new TextDecoder().decode(f.octeti).split('\n')).filter((l) => /^\(.*reliefului/u.test(l));
  return { text, linii };
}

test('fără câmpul podelei, eticheta scrie adâncimea din document neatinsă (0.79375, nu 0.7938): programul de până acum, octet cu octet', async () => {
  // Felia 19.1↑l-3 (recenzia lui 19.1↑l-2): rotunjirea etichetei e doar pentru podeaua socotită la planul zero. Fără câmp,
  // eticheta e cea de pe `main` (adâncimea scrisă de om, `${o.adancime}`), deci și octeții și amprenta fișierului.
  const { doc, resurse } = await docEtichete(0.79375, false);
  const { text } = await etichete(doc, resurse);
  assert.equal(text.length, 2, text.join(' | '));
  assert.match(text[0]!, /^e1\/e1: degroșarea reliefului, 0\.79375 mm, adaosul 0\.5 mm, pasul lateral \d+(?:\.\d+)? mm$/u);
  assert.match(text[1]!, /^e1\/e1: finisarea reliefului, 0\.79375 mm, pasul lateral \d+(?:\.\d+)? mm$/u);
});

test('cu podeaua la planul zero, comentariul degroșării e cel al podelei scrise de mână (rotunjită la 1e-4); al finisării, întreg', async () => {
  // Felia 19.1↑l-3 (recenzia lui 19.1↑l-2): eticheta degroșării, cu id-ul e1/e1, trece de cele 68 de caractere ale comentariului
  // și cu podeaua scrisă de om (pe `main`, ca în fișierul de aur al plăcii 19: „pasul lateral 2.5” fără „mm”), deci tăierea ei nu
  // vine din podeaua la planul zero. Proba: cu podeaua socotită, comentariul degroșării e octet cu octet cel al aceluiași
  // document fără câmp, cu podeaua scrisă la valoarea rotunjită; cel al finisării încape întreg.
  const plan = await docEtichete(10, true);
  const { text, linii } = await etichete(plan.doc, plan.resurse);
  assert.equal(text.length, 2, text.join(' | '));
  const m = /^e1\/e1: degroșarea reliefului, (\d+\.\d+) mm, adaosul 0\.5 mm, pasul lateral \d+(?:\.\d+)? mm$/u.exec(text[0]!);
  assert.ok(m, text[0] ?? '');
  assert.match(text[1]!, /^e1\/e1: finisarea reliefului, \d+\.\d+ mm, pasul lateral \d+(?:\.\d+)? mm$/u);
  assert.equal(Number(m[1]), Math.round(Math.PI * 1e4) / 1e4, 'podeaua socotită: cel mai jos punct, π sub vârf, rotunjit');
  const scrisa = await docEtichete(Number(m[1]), false);
  const deMana = await etichete(scrisa.doc, scrisa.resurse);
  assert.equal(linii.length, 2, linii.join(' | '));
  assert.equal(linii[0], deMana.linii[0], 'comentariul degroșării, ca la podeaua scrisă de mână');
  assert.equal(linii[1]!.length, text[1]!.length + 2, `comentariul finisării, tăiat: ${linii[1]}`);
});
