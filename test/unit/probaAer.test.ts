/**
 * Proba în aer (ADR 0297, S3; felia 28.9↑s-3). Programul probei e programul adevărat cu fiecare cotă Z mutată în sus cu exact
 * N mm, ca o translație pe Z aplicată de post după montaj (ADR 0008: o singură transformare, aplicată doar de post). Se
 * probează pe hârtie și pe octeți, nu pe cuvântul postului:
 * - corpusul CAM, pe parametrii cazurilor și pe fiecare post cu comentarii (mm, și inch unde postul îl citește): fiecare fișier
 *   al probei e, rând cu rând, cel adevărat, cu Z-ul mutat cu N (în unitățile programului, la rotunjirea formatului), cu X, Y,
 *   I, J, avansurile, turațiile și comentariile neatinse, plus o linie a antetului, după titlu: `(PROBA IN AER +N mm: NU TAIE)`;
 * - numele au „-aer” înaintea extensiei, la fiecare fișier, la dopuri, în arhiva „Toate foile” și în numele din ea;
 * - refuzurile: în afara marginilor (5–200 mm) și pe un controler fără comentarii (RichAuto), unde antetul n-o poate spune;
 * - senderul o citește din antet; emulatorul GRBL (ADR 0079) o rulează;
 * - Z-ul cel mai mare al probei (Z-ul sigur plus N, plus grosimea cu Z0 jos) față de cursa Z a mașinii, pe hârtie.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './limbi.ts';
import { citesteZip } from '../../src/extensii/zip.ts';
import { documentNou, type Document } from '../../src/model/document.ts';
import { doarFoaia } from '../../src/model/foi.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { CONTRACTE, ID_CONTRACTE, type IdContract } from '../../src/post/contracte/index.ts';
import { cuAer } from '../../src/post/numeFisier.ts';
import { textProgram } from '../../src/post/octeti.ts';
import { PROBA_AER_IMPLICITA, PROBA_AER_MAXIMA, PROBA_AER_MINIMA } from '../../src/cam/regimExport.ts';
import { calculeazaExport } from '../../src/ui/actiuniExportCalcul.ts';
import type { ParametriExport } from '../../src/jobs/protocolCam.ts';
import { incarcaProgram, montajDeclarat, probaAerDeclarata } from '../../src/machine/program.ts';
import { EmulatorGrbl } from '../../src/machine/emulator.ts';
import { campuriProbaGresite } from '../../src/ui/exportRand.ts';
import { ruleazaFlux } from '../emulator/flux.ts';
import { CORPUS_CAM } from './ajutor-corpus-cam.ts';
import { docDin, ID } from './ajutor-document.ts';
import { CAZURI_INCRUSTATIE } from '../oracles/incrustatie.cazuri.ts';
import { documentCaz } from './ajutor-incrustatie.ts';

const LIMITE = { fisiere: 100, octetiFisier: 50_000_000, octetiTotal: 200_000_000 };

/** Numele așteptat, scris aici, nu luat din aplicație: „-aer” înaintea ultimei extensii. */
const cuAerPeHartie = (nume: string): string => nume.replace(/(\.[^./]+)$/, '-aer$1');

const CUVANT_Z = /Z(-?\d+(?:\.\d+)?)/g;

/**
 * Compară rând cu rând proba cu programul adevărat al aceluiași post: rândul probei din antet stă imediat după titlu; fără
 * cuvintele Z, rândurile de cod sunt egale; Z-ul probei = Z-ul adevărat + N, în unitățile programului, la o unitate a ultimei
 * zecimale (ambele sunt rotunjite separat); comentariile sunt egale. Întoarce câte cuvinte Z s-au comparat și câte exact.
 */
function comparaCuProba(textP: string, textA: string, post: IdContract, inch: boolean, n: number, cine: string): { z: number; exacte: number } {
  const k = CONTRACTE[post];
  assert.ok(k.comentariu, `${cine}: postul fără comentarii n-are probă`);
  const { deschidere: d, inchidere: i } = k.comentariu;
  const zec = inch ? k.zecimaleInch : k.zecimaleMm, s = inch ? 1 / 25.4 : 1, tol = 1.1 * 10 ** -zec;
  const a = textP.split('\n'), b = textA.split('\n');
  assert.equal(b.length, a.length + 1, `${cine}: proba are altfel decât un rând în plus`);
  const titlu = a.indexOf(`${d}CNC Vector Studio${i}`);
  assert.ok(titlu >= 0, `${cine}: titlul lipsește`);
  assert.equal(b[titlu + 1], `${d}PROBA IN AER +${String(n)} mm: NU TAIE${i}`, `${cine}: antetul probei, după titlu`);
  b.splice(titlu + 1, 1);
  let z = 0, exacte = 0;
  for (let r = 0; r < a.length; r++) {
    const la = a[r]!, lb = b[r]!;
    if (la.startsWith(d)) { assert.equal(lb, la, `${cine}: comentariul de pe rândul ${r + 1}`); continue; }
    assert.equal(lb.replace(CUVANT_Z, 'Z'), la.replace(CUVANT_Z, 'Z'), `${cine}: rândul ${r + 1} diferă și în afara lui Z`);
    const wa = [...la.matchAll(CUVANT_Z)], wb = [...lb.matchAll(CUVANT_Z)];
    wa.forEach((m, q) => {
      const va = Number(m[1]), vb = Number(wb[q]![1]), asteptat = va + n * s;
      assert.ok(Math.abs(vb - asteptat) <= tol, `${cine}: Z pe rândul ${r + 1}: ${vb}, pe hârtie ${asteptat}`);
      if (Math.abs(vb - asteptat) < 1e-9) exacte++;
      z++;
    });
  }
  return { z, exacte };
}

/** Parametrii de încercat ai unui caz: ai lui, apoi primul pe fiecare post cu comentarii, în mm și în inch unde se citește. */
function parametriCaz(p: readonly ParametriExport[]): ParametriExport[] {
  const prim = p[0]!;
  const toate = [...p];
  for (const post of ID_CONTRACTE) {
    if (CONTRACTE[post].comentariu === null) continue;
    toate.push({ ...prim, post, unitati: 'mm' });
    if (CONTRACTE[post].unitati.inch !== null) toate.push({ ...prim, post, unitati: 'inch' });
  }
  const vazute = new Set<string>();
  return toate.filter((x) => {
    const c = JSON.stringify({ ...x, post: x.post ?? 'grbl-11', unitati: x.unitati ?? 'mm' });
    if (vazute.has(c)) return false;
    vazute.add(c);
    return true;
  });
}

test('corpusul CAM, pe fiecare post cu comentarii: proba e programul adevărat cu fiecare Z mutat cu N; restul, neatins', async () => {
  let cuvinte = 0, exacte = 0, cuvinteMm = 0, exacteMm = 0, fisiere = 0;
  const posturi = new Set<string>();
  for (const caz of CORPUS_CAM) {
    for (const [k, p] of parametriCaz(caz.parametri).entries()) {
      // O valoare cu zecimale pe al doilea rând al fiecărui caz: proba nu cere un N întreg.
      const n = k === 1 ? 12.5 : PROBA_AER_IMPLICITA;
      const cine = `${caz.id}[${k}] ${p.post ?? 'grbl-11'} ${p.unitati ?? 'mm'}`;
      const rp = await calculeazaExport(caz.doc, p), ra = await calculeazaExport(caz.doc, { ...p, probaAer: n });
      assert.equal(ra.ok, rp.ok, `${cine}: proba ${ra.ok ? 'exportă' : `refuză (${ra.motiv})`}, programul adevărat nu`);
      if (!rp.ok || !ra.ok) continue;
      assert.equal(rp.probaAer, undefined, `${cine}: programul adevărat nu e o probă`);
      assert.equal(ra.probaAer, n, `${cine}: rezultatul spune proba`);
      assert.equal(ra.fisiere.length, rp.fisiere.length, `${cine}: alt număr de fișiere`);
      const post = p.post ?? 'grbl-11', inch = p.unitati === 'inch';
      posturi.add(post);
      rp.fisiere.forEach((f, i) => {
        const g = ra.fisiere[i]!;
        assert.equal(g.nume, cuAerPeHartie(f.nume), `${cine}: numele fișierului ${i + 1}`);
        const c = comparaCuProba(textProgram(f), textProgram(g), post, inch, n, `${cine}/${f.nume}`);
        cuvinte += c.z; exacte += c.exacte;
        if (!inch) { cuvinteMm += c.z; exacteMm += c.exacte; }
        // Unde ajunge freza (S2): aceeași cutie, ridicată cu N pe Z.
        assert.ok(f.cutie && g.cutie, `${cine}: cutia`);
        if (f.cutie && g.cutie) {
          const tolC = inch ? 3e-4 : 2e-3;
          for (const ax of [0, 1] as const) {
            assert.ok(Math.abs(g.cutie.min[ax] - f.cutie.min[ax]) <= tolC && Math.abs(g.cutie.max[ax] - f.cutie.max[ax]) <= tolC, `${cine}: cutia pe ${'XY'[ax]}`);
          }
          assert.ok(Math.abs(g.cutie.min[2] - f.cutie.min[2] - n) <= tolC && Math.abs(g.cutie.max[2] - f.cutie.max[2] - n) <= tolC, `${cine}: cutia pe Z`);
        }
        fisiere++;
      });
      // Dopurile se ridică la fel: fiecare fișier al lor e o probă, cu numele lui.
      rp.dopuri.forEach((dop, j) => {
        dop.fisiere.forEach((f, i) => {
          const g = ra.dopuri[j]!.fisiere[i]!;
          assert.equal(g.nume, cuAerPeHartie(f.nume), `${cine}: numele dopului ${j + 1}`);
          const c = comparaCuProba(textProgram(f), textProgram(g), post, inch, n, `${cine}/${f.nume}`);
          cuvinte += c.z; exacte += c.exacte;
          fisiere++;
        });
      });
    }
  }
  assert.deepEqual([...posturi].sort(), ID_CONTRACTE.filter((x) => CONTRACTE[x].comentariu !== null).sort(), 'fiecare post cu comentarii');
  assert.ok(fisiere >= 150 && cuvinte >= 12_000, `doar ${fisiere} fișiere, ${cuvinte} cuvinte Z comparate`);
  // În mm, cu N cu cel mult o zecimală, mutarea e exactă la zecimalele postului (nimic de rotunjit în plus): fiecare Z.
  assert.equal(exacteMm, cuvinteMm, `în mm, ${cuvinteMm - exacteMm} din ${cuvinteMm} cuvinte Z nu sunt mutate exact`);
  assert.ok(exacte >= cuvinteMm, `${exacte} exacte din ${cuvinte}`);
});

/** Trei foi: 1 și 3 identice, 2 cu un cerc, 4 goală (ca în `export.foi.test.ts`). */
function patruFoi(): Document {
  const d = docDin({ latime: 300, inaltime: 200, grosime: 18 },
    { id: 'r', forma: { tip: 'dreptunghi', latime: 100, inaltime: 60, razaColt: 0 }, matrice: { ...ID, e: 20, f: 20 } },
    { id: 'c', forma: { tip: 'cerc', raza: 20 }, matrice: { ...ID, e: 150, f: 100 } });
  const [r, c] = d.foi[0]!.instante;
  const nou = documentNou(d.foi[0]!.stoc).foi[0]!;
  return {
    ...d,
    foi: [
      { ...nou, id: 'f1', instante: [r!] },
      { ...nou, id: 'f2', instante: [c!] },
      { ...nou, id: 'f3', instante: [{ ...r!, id: 'r2' }] },
      { ...nou, id: 'f4', instante: [] },
    ],
  };
}

const P = { origine: 'stanga-jos', z0: 'sus' } as const;

test('„Toate foile”: arhiva și fiecare nume din ea cu „-aer”; fiecare program, proba celui adevărat; Mașina primește proba', async () => {
  const d = patruFoi();
  const rp = await calculeazaExport(doarFoaia(d, 'f2'), { ...P, toateFoile: true }, undefined, d);
  const ra = await calculeazaExport(doarFoaia(d, 'f2'), { ...P, toateFoile: true, probaAer: 30 }, undefined, d);
  assert.ok(rp.ok && ra.ok && rp.foi && ra.foi, ra.ok ? '' : ra.motiv);
  if (!rp.ok || !ra.ok || !rp.foi || !ra.foi) return;
  assert.equal(ra.probaAer, 30);
  assert.equal(rp.fisiere[0]!.nume, 'cncvs2-stanga-jos-foile.zip');
  assert.equal(ra.fisiere[0]!.nume, 'cncvs2-stanga-jos-foile-aer.zip');
  assert.equal(ra.foi.arhiva, 'cncvs2-stanga-jos-foile-aer.zip');
  const zp = await citesteZip(rp.fisiere[0]!.octeti, LIMITE), za = await citesteZip(ra.fisiere[0]!.octeti, LIMITE);
  assert.ok(zp.ok && za.ok);
  if (!zp.ok || !za.ok) return;
  assert.deepEqual(za.intrari.map((x) => x.nume), zp.intrari.map((x) => cuAerPeHartie(x.nume)));
  za.intrari.forEach((x, k) => {
    const y = zp.intrari[k]!;
    comparaCuProba(new TextDecoder().decode(y.octeti), new TextDecoder().decode(x.octeti), 'grbl-11', false, 30, x.nume);
  });
  ra.foi.foi.forEach((f, k) => { assert.deepEqual(f.fisiere, rp.foi!.foi[k]!.fisiere.map(cuAerPeHartie), f.nume); });
  // Mașina primește programul foii active, cu numele lui din arhivă (felia 28.9↑g-5): acum, al probei.
  assert.ok(ra.masina && rp.masina);
  assert.deepEqual(ra.masina?.map((f) => f.nume), rp.masina?.map((f) => cuAerPeHartie(f.nume)));
  assert.match(textProgram(ra.masina![0]!), /^\(PROBA IN AER \+30 mm: NU TAIE\)$/m);
});

test('dopurile: „-dop-N-aer”, ridicate și ele; numele ales de om ia „-aer” după el', async () => {
  const inc = incarca(documentCaz(CAZURI_INCRUSTATIE[0]!));
  assert.ok(inc.ok);
  if (!inc.ok) return;
  const r = await calculeazaExport(inc.doc, { ...P, probaAer: 20 });
  assert.ok(r.ok, r.ok ? '' : r.motiv);
  if (!r.ok) return;
  assert.equal(r.dopuri.length, 1);
  assert.deepEqual(r.dopuri[0]!.fisiere.map((f) => f.nume), r.dopuri[0]!.fisiere.map((f) => f.nume).filter((x) => /-dop-1(-\d+-T\d+)?-aer\.nc$/.test(x)));
  assert.match(textProgram(r.dopuri[0]!.program), /^\(PROBA IN AER \+20 mm: NU TAIE\)$/m);
  const numit = await calculeazaExport(doarFoaia(patruFoi(), 'f2'), { ...P, probaAer: 20, numeFisier: 'raft' });
  assert.ok(numit.ok);
  if (numit.ok) assert.equal(numit.fisiere[0]!.nume, 'raft-aer.nc');
});

test('numele, pe hârtie: „-aer” înaintea ultimei extensii; fără extensie, la capăt', () => {
  assert.equal(cuAer('cncvs2-stanga-jos.nc'), 'cncvs2-stanga-jos-aer.nc');
  assert.equal(cuAer('cncvs2-centru-2-T3.tap'), 'cncvs2-centru-2-T3-aer.tap');
  assert.equal(cuAer('cncvs2-stanga-jos-foile.zip'), 'cncvs2-stanga-jos-foile-aer.zip');
  assert.equal(cuAer('raft.v2.nc'), 'raft.v2-aer.nc');
  assert.equal(cuAer('fara'), 'fara-aer');
  // Un punct doar la început nu e extensie (un nume nu poate începe cu punct, `motivNume`, dar regula nu depinde de asta).
  assert.equal(cuAer('.nc'), '.nc-aer');
});

test('refuzurile: în afara marginilor (5–200 mm), nefinită, pe un controler fără comentarii; la margini, exportă', async () => {
  assert.deepEqual([PROBA_AER_MINIMA, PROBA_AER_IMPLICITA, PROBA_AER_MAXIMA], [5, 20, 200]);
  const doc = doarFoaia(patruFoi(), 'f2');
  for (const n of [4.999, 200.001, 0, -20, Number.NaN, Number.POSITIVE_INFINITY]) {
    const r = await calculeazaExport(doc, { ...P, probaAer: n });
    assert.equal(r.ok, false, `proba cu ${n} mm a trecut`);
    if (!r.ok) assert.match(r.motiv, /proba în aer/i, String(n));
  }
  for (const n of [5, 200]) {
    const r = await calculeazaExport(doc, { ...P, probaAer: n });
    assert.ok(r.ok, r.ok ? '' : r.motiv);
  }
  const ra = await calculeazaExport(doc, { ...P, post: 'richauto', probaAer: 20 });
  assert.equal(ra.ok, false);
  if (!ra.ok) assert.match(ra.motiv, /RichAuto.*comentarii|comentarii.*RichAuto/);
  // Fără probă, RichAuto exportă ca înainte.
  assert.ok((await calculeazaExport(doc, { ...P, post: 'richauto' })).ok);
});

test('senderul citește proba din antet (și în inch, tot în mm); un program fără ea, null; emulatorul GRBL o rulează', async () => {
  const caz = CORPUS_CAM.find((c) => c.id === 'placa-01')!;
  for (const unitati of ['mm', 'inch'] as const) {
    const r = await calculeazaExport(caz.doc, { ...P, unitati, probaAer: 20 });
    assert.ok(r.ok);
    if (!r.ok) return;
    const f = r.fisiere[0]!;
    const inc = await incarcaProgram(new TextEncoder().encode(textProgram(f)), { sursa: 'export' });
    assert.ok(inc.ok);
    if (!inc.ok) return;
    assert.equal(probaAerDeclarata(inc.program), 20);
    assert.deepEqual(montajDeclarat(inc.program), { origine: 'stanga-jos', z0: 'sus' });
    const l = textProgram(f).slice(0, -1).split('\n');
    const e = new EmulatorGrbl();
    const flux = ruleazaFlux(l, e, { pasMs: 5 });
    assert.equal(flux.blocat, false, unitati);
    assert.deepEqual(flux.erori, [], unitati);
    assert.equal(flux.ok, l.length, unitati);
    assert.equal(e.contoare.pierduti, 0, unitati);
  }
  const fara = await calculeazaExport(caz.doc, P);
  assert.ok(fara.ok);
  if (!fara.ok) return;
  const inc = await incarcaProgram(new TextEncoder().encode(textProgram(fara.fisiere[0]!)), { sursa: 'export' });
  assert.ok(inc.ok);
  if (inc.ok) assert.equal(probaAerDeclarata(inc.program), null);
  // Cu zecimale: senderul o citește întreagă.
  const z = await calculeazaExport(caz.doc, { ...P, probaAer: 12.5 });
  assert.ok(z.ok);
  if (!z.ok) return;
  const iz = await incarcaProgram(new TextEncoder().encode(textProgram(z.fisiere[0]!)), { sursa: 'export' });
  assert.ok(iz.ok);
  if (iz.ok) assert.equal(probaAerDeclarata(iz.program), 12.5);
});

test('pe hârtie: câmpul probei și cursa Z; Z-ul cel mai mare al probei e Z-ul sigur plus N (plus grosimea cu Z0 jos)', async () => {
  const foaie = { grosime: 18 };
  const cu = (text: string, z0: 'sus' | 'jos', zSigur: number | null, cursa: number | undefined): readonly string[] =>
    campuriProbaGresite({ text, z0, grosime: foaie.grosime, zSigur, cursaZ: cursa });
  assert.deepEqual(cu('20', 'sus', 5, undefined), []);
  assert.deepEqual(cu('20,5', 'sus', 5, undefined), []);
  assert.deepEqual(cu('4,9', 'sus', 5, undefined), ['mm']);
  assert.deepEqual(cu('201', 'sus', 5, undefined), ['mm']);
  assert.deepEqual(cu('', 'sus', 5, undefined), ['mm']);
  assert.deepEqual(cu('abc', 'sus', 5, undefined), ['mm']);
  // Cursa Z de 25 mm: Z-ul sigur 5 + 20 = 25 încape (la margine), 21 nu.
  assert.deepEqual(cu('20', 'sus', 5, 25), []);
  assert.deepEqual(cu('21', 'sus', 5, 25), ['cursa']);
  // Cu Z0 jos, programul pornește de la fața de jos: încă 18 mm.
  assert.deepEqual(cu('20', 'jos', 5, 43), []);
  assert.deepEqual(cu('20', 'jos', 5, 42.9), ['cursa']);
  // Fără Z-ul sigur citit (câmpul lui e greșit și spus acolo), cursa nu se judecă.
  assert.deepEqual(cu('20', 'sus', null, 10), []);
  // Pe placa 1, cutia probei urcă exact până la Z-ul sigur plus N: cel mai mare Z al programului e Z-ul sigur.
  const caz = CORPUS_CAM.find((c) => c.id === 'placa-01')!;
  for (const [z0, adaos] of [['sus', 0], ['jos', 18]] as const) {
    const r = await calculeazaExport(caz.doc, { ...P, z0, probaAer: 20 });
    assert.ok(r.ok && r.cutie);
    if (r.ok && r.cutie) assert.ok(Math.abs(r.cutie.max[2] - (5 + 20 + adaos)) < 1e-9, `${z0}: ${r.cutie.max[2]}`);
  }
});
