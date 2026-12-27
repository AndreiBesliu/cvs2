/**
 * Timpul pe posturile atelierelor (audit, felia 28.9↑h; ADR 0046 §8, ADR 0125, ADR 0293): estimarea citește programul cu
 * dialectul postului, deci și NcStudio, Syntec și Mach4 au timp (și fișa de lucru), iar RichAuto socotește întârzierea
 * axului pe care o așteaptă controlerul („Spindle delay >= 3000 ms”).
 *
 * Proba e independentă de estimare: fiecare program exportat e citit de cititorul dialectelor (`ajutor-dialecte.ts`, scris
 * doar din s8), rescris în G-code simplu, și estimat fără niciun dialect; timpul, pauzele, drumul și opririle trebuie să
 * iasă aceleași. Pe tot corpusul CAM, pe toate posturile.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculeazaExportul } from '../../src/jobs/calculCam.ts';
import type { ParametriExport } from '../../src/jobs/protocolCam.ts';
import { profilDinSetari } from '../../src/ir/masina.ts';
import { PROFIL_GRBL_11H } from '../../src/ir/masini/grbl11h.ts';
import { CONTRACTE, ID_CONTRACTE, type IdContract } from '../../src/post/contracte/index.ts';
import { textProgram } from '../../src/post/octeti.ts';
import { estimeazaTimp } from '../../src/sim/timp.ts';
import { CORPUS_CAM } from './ajutor-corpus-cam.ts';
import { incarca } from '../../src/model/incarcare.ts';
import type { Document } from '../../src/model/document.ts';
import { CAZURI_INCRUSTATIE } from '../oracles/incrustatie.cazuri.ts';
import { documentCaz } from './ajutor-incrustatie.ts';
import { citesteProgram, type DialectCitit, type Eveniment } from './ajutor-dialecte.ts';

/** Dialectele, scrise din s8 (Anexa A), nu din contractele aplicației. */
const DIALECTE: Readonly<Record<IdContract, DialectCitit & { readonly intarziereAx: number }>> = {
  'grbl-11': { comentariu: 'paranteze', pauza: 's', intarziereAx: 0 },
  grblhal: { comentariu: 'paranteze', pauza: 's', intarziereAx: 0 },
  fluidnc: { comentariu: 'paranteze', pauza: 's', intarziereAx: 0 },
  ncstudio: { comentariu: 'apostrof', pauza: 'ms', intarziereAx: 0 },
  // RichAuto: pauza nu se scrie; controlerul așteaptă axul 3 s, setarea cerută operatorului (s8 A.5).
  richauto: { comentariu: 'niciunul', pauza: 's', intarziereAx: 3 },
  syntec: { comentariu: 'paranteze', pauza: 'ms', intarziereAx: 0 },
  mach3: { comentariu: 'paranteze', pauza: 's', intarziereAx: 0 },
  mach4: { comentariu: 'paranteze', pauza: 's', intarziereAx: 0 },
};

/**
 * Evenimentele ca program simplu, în mm. O schimbare de sculă după prima mișcare oprește programul (M0); cea de dinaintea
 * ei (Syntec: scula montată la pornire) nu oprește nimic. `pauzaAx`: cât așteaptă controlerul după pornirea axului.
 */
function rescris(evenimente: readonly Eveniment[], pauzaAx: number): string {
  const linii = ['G90 G17 G21', 'G54'];
  let aMiscat = false;
  let axPornit = false;
  for (const e of evenimente) {
    if (e.tip === 'miscare') {
      aMiscat = true;
      const cuv = [`G${e.g}`];
      if (e.x !== null) cuv.push(`X${e.x}`);
      if (e.y !== null) cuv.push(`Y${e.y}`);
      if (e.z !== null) cuv.push(`Z${e.z}`);
      if (e.i !== undefined) cuv.push(`I${e.i}`);
      if (e.j !== undefined) cuv.push(`J${e.j}`);
      if (e.f !== undefined) cuv.push(`F${e.f}`);
      linii.push(cuv.join(' '));
    } else if (e.tip === 'pauza') linii.push(`G4 P${e.secunde}`);
    else if (e.tip === 'ax') {
      linii.push(`M3 S${e.turatie}`);
      if (!axPornit && pauzaAx > 0) linii.push(`G4 P${pauzaAx}`);
      axPornit = true;
    } else if (e.tip === 'ax-oprit') { linii.push('M5'); axPornit = false; }
    else if (e.tip === 'oprire') linii.push('M0');
    else if (e.tip === 'scula') { if (aMiscat) linii.push('M0'); }
    else if (e.tip === 'final') linii.push('M30');
  }
  return `${linii.join('\n')}\n`;
}

type Suma = { secunde: number; pauze: number; taiere: number; rapide: number; opriri: number };

function sumaOraculului(fisiere: readonly { readonly octeti: Uint8Array }[], id: IdContract, setari: string | undefined): Suma {
  const d = DIALECTE[id];
  const profil = setari === undefined ? PROFIL_GRBL_11H : (() => {
    const s = profilDinSetari(setari, PROFIL_GRBL_11H);
    assert.ok(s.ok);
    return s.ok ? s.profil : PROFIL_GRBL_11H;
  })();
  const suma: Suma = { secunde: 0, pauze: 0, taiere: 0, rapide: 0, opriri: 0 };
  for (const f of fisiere) {
    const citit = citesteProgram(textProgram(f), d);
    const e = estimeazaTimp(rescris(citit.evenimente, d.intarziereAx), profil, [], undefined, { opriri: true });
    assert.ok(e.ok, e.ok ? '' : `${id}: ${e.motiv}`);
    if (!e.ok) continue;
    suma.secunde += e.total.secunde;
    suma.pauze += e.total.pauze;
    suma.taiere += e.total.taiere;
    suma.rapide += e.total.rapide;
    suma.opriri += e.opriri;
  }
  return suma;
}

const aproape = (a: number, b: number, ce: string): void => {
  assert.ok(Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b)), `${ce}: ${a} față de ${b}`);
};

for (const id of ID_CONTRACTE) {
  test(`${id}: pe tot corpusul CAM, timpul exportului e cel al programului citit cu dialectul postului`, async () => {
    let exporturi = 0;
    let opririCitite = 0;
    for (const caz of CORPUS_CAM) {
      for (const p of caz.parametri) {
        const contract = CONTRACTE[id];
        const strategie = p.strategieScula && contract.scula.acceptate.includes(p.strategieScula) ? p.strategieScula : undefined;
        const { strategieScula: _s, post: _p, unitati: _u, ...rest } = p;
        void _s; void _p; void _u;
        const cerere: ParametriExport = { ...rest, post: id, ...(strategie ? { strategieScula: strategie } : {}) };
        const r = await calculeazaExportul(caz.doc, cerere);
        if (!r.ok) continue;
        exporturi += 1;
        const ce = `${caz.id} ${id}`;
        // La fișierele separate, fiecare fișier are timpul lui; rezumatul le adună, iar opririle dintre fișiere nu sunt în program.
        const separat = r.fisiere.length > 1;
        assert.ok(r.rezumat.ok, r.rezumat.ok ? '' : `${ce}: ${r.rezumat.motiv} (linia ${r.rezumat.linie})`);
        if (!r.rezumat.ok) continue;
        const o = sumaOraculului(r.fisiere, id, p.setariMasina);
        aproape(r.rezumat.total.secunde, o.secunde, `${ce} total`);
        aproape(r.rezumat.total.pauze, o.pauze, `${ce} pauze`);
        aproape(r.rezumat.total.taiere, o.taiere, `${ce} tăiere`);
        aproape(r.rezumat.total.rapide, o.rapide, `${ce} rapide`);
        if (!separat) assert.equal(r.rezumat.opriri, o.opriri, `${ce} opriri`);
        opririCitite += o.opriri;
        for (const dop of r.dopuri) {
          assert.ok(dop.rezumat.ok, `${ce}: dopul fără timp`);
        }
      }
    }
    assert.ok(exporturi >= 12, `${id}: ${exporturi} exporturi`);
    // Corpusul are programe cu schimbare de sculă într-un singur fișier; pe RichAuto și NcStudio (fișiere separate) nu.
    if (id !== 'richauto' && id !== 'ncstudio') assert.ok(opririCitite > 0, `${id}: nicio oprire`);
  });
}

test('pe hârtie: RichAuto socotește cele 3 s ale axului o dată pe fișier, la pornire, ca grblHAL cu G4', async () => {
  const caz = CORPUS_CAM.find((c) => c.id === 'placa-01');
  assert.ok(caz);
  if (!caz) return;
  const p: ParametriExport = { origine: 'stanga-jos', z0: 'sus' };
  const hal = await calculeazaExportul(caz.doc, { ...p, post: 'grblhal' });
  const rich = await calculeazaExportul(caz.doc, { ...p, post: 'richauto' });
  assert.ok(hal.ok && rich.ok);
  if (!hal.ok || !rich.ok) return;
  assert.ok(hal.rezumat.ok && rich.rezumat.ok);
  if (!hal.rezumat.ok || !rich.rezumat.ok) return;
  assert.equal(hal.rezumat.total.pauze, 3);
  assert.equal(rich.rezumat.total.pauze, 3, 'întârzierea controlerului');
  // Pauza e la pornire: în „restul”, nu în vreo operație.
  assert.equal(rich.rezumat.restul.pauze, 3);
  assert.ok(rich.rezumat.peOperatie.every((o) => o.pauze === 0));
});

/** Incrustația din ADR (dreptunghiul 12 × 6): foaia și dopul ei, cu două freze. */
function docIncrustatie(): Document {
  const d = incarca(documentCaz(CAZURI_INCRUSTATIE[0]!));
  assert.ok(d.ok);
  return d.ok ? d.doc : (undefined as never);
}

test('dopurile: timpul fiecărui dop e cel al programului lui citit cu dialectul postului, pe toate posturile', async () => {
  for (const id of ID_CONTRACTE) {
    // Dopul are două freze, deci strategia se alege, ca în fereastră.
    for (const strategie of CONTRACTE[id].scula.acceptate) {
      const r = await calculeazaExportul(docIncrustatie(), { origine: 'stanga-jos', z0: 'sus', post: id, strategieScula: strategie });
      // RichAuto n-are comentarii, deci dopul, care iese din semifabricat, nu se poate scrie pe el.
      if (!r.ok && CONTRACTE[id].comentariu === null) { assert.match(r.motiv, /ieșirea din foaie/); continue; }
      assert.ok(r.ok, r.ok ? '' : `${id}: ${r.motiv}`);
      if (!r.ok) continue;
      assert.ok(r.dopuri.length > 0, id);
      for (const dop of r.dopuri) {
        assert.ok(dop.rezumat.ok, dop.rezumat.ok ? '' : `${id} dop: ${dop.rezumat.motiv} (linia ${dop.rezumat.linie})`);
        if (!dop.rezumat.ok) continue;
        const o = sumaOraculului(dop.fisiere, id, undefined);
        aproape(dop.rezumat.total.secunde, o.secunde, `${id} dop total`);
        aproape(dop.rezumat.total.pauze, o.pauze, `${id} dop pauze`);
        aproape(dop.rezumat.total.taiere, o.taiere, `${id} dop tăiere`);
        aproape(dop.rezumat.total.rapide, o.rapide, `${id} dop rapide`);
      }
    }
  }
});

test('pe hârtie: o întoarcere la scula de la pornire (T1 M6 din nou) e o oprire; doar linia de dinaintea primei mișcări nu', () => {
  const program = ['G90 G17 G21', 'T1 M6', 'M3 S10000', 'G0 X10 Y10', 'G1 Z-1 F100', 'T2 M6', 'G0 X20', 'T1 M6', 'G0 X30', 'M30'].join('\n');
  const e = estimeazaTimp(program, PROFIL_GRBL_11H, [], undefined, { opriri: true, dialect: { pornire: ['T1 M6'] } });
  assert.ok(e.ok, e.ok ? '' : e.motiv);
  if (!e.ok) return;
  assert.equal(e.opriri, 2);
});
