/**
 * Tăișul exact pe relief și pe model (ADR 0392 §5, felia 21.A↑c-2). Pe o finisare sau o degroșare, cu lungimea liberă și tăișul
 * știute pe freză, refuzul pesimist al tăișului (adâncimea față de fața plăcii peste tăiș, `refuzTais`) nu se mai dă: coada se
 * judecă exact la export, pe lemnul de atunci (`judecaColiziunea`), cu mandrina și motorul din Setări. Pe 2D, fără lungime
 * liberă sau fără mașină în cerere, tăișul ca azi.
 *
 * Cazul: un bol pe un relief de 20 × 20 mm (grila 40 × 40 de 0,5 mm), cu înălțimea min(3, 0,2·d) la distanța d de mijloc (panta
 * 0,2, adică 11°): fundul tăiat la −2,64 față de fața plăcii (colțurile grilei). Freza bilă Ø4, cu tăișul de 2,5, trecerile pe Z de 1 mm.
 * - Azi: 2,64 > 2,5, deci refuzul tăișului (mesajul de azi, cu punctul zecimal).
 * - Cu lungimea liberă 40: coada (Ø4, de la 2,5 deasupra vârfului) n-atinge nimic: la trecerea k, lemnul din jur stă cel mult la
 *   trecerea dinainte (1 mm mai sus) sau pe model (panta 0,2 pe 2 + 1 + 0,35 mm dă cel mult 0,67 mm), sub vârf + 2,5 − 1 (marja).
 * - Cu tăișul de 0,5 și aceeași lungime liberă: la trecerea k, lemnul trecerii dinainte e cu 1 mm deasupra vârfului, peste
 *   vârf + 0,5 − 1: coada atinge, iar refuzul nu se poate confirma (relief).
 * - Cu o elice cu freza în V pe aceeași foaie (o canelură pe un cerc, cu rampă), simularea refuză programul, deci judecata exactă
 *   nu se poate face: tăișul finisării scutite se judecă ca azi, și cu mașina în cerere (felia 21.A↑c-3, recenzia 47886163259).
 *   Nimic nu trece nejudecat (ADR 0392 §5).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculeazaExportul, programFoii } from '../../src/jobs/calculCam.ts';
import { programDinDocument } from '../../src/cam/job.ts';
import { refuzTais } from '../../src/cam/regimFreza.ts';
import type { Program } from '../../src/ir/ir.ts';
import type { ParametriExport } from '../../src/jobs/protocolCam.ts';
import { incarca } from '../../src/model/incarcare.ts';
import type { Document } from '../../src/model/document.ts';
import { MANDRINA_IMPLICITA, masinaColiziune } from '../../src/model/mandrina.ts';
import { stratDinGrila } from '../../src/relief/strat.ts';
import type { ResurseRelief } from '../../src/relief/resurse.ts';
import { docDin, ID } from './ajutor-document.ts';

const MASINA = masinaColiziune(MANDRINA_IMPLICITA);
const P: ParametriExport = { origine: 'stanga-jos', z0: 'sus' };

function bol(): Float64Array {
  const v = new Float64Array(40 * 40);
  for (let j = 0; j < 40; j++) {
    for (let i = 0; i < 40; i++) {
      const dx = (i + 0.5) * 0.5 - 10, dy = (j + 0.5) * 0.5 - 10;
      v[j * 40 + i] = Math.min(3, 0.2 * Math.sqrt(dx * dx + dy * dy));
    }
  }
  return v;
}

/** Canelura pe linie cu freza V90 pe un cerc de rază 8, cu rampă: rampa pe arce e o elice cu V, pe care simularea n-o primește. */
const ELICE_V = {
  id: 'c', radacina: { tip: 'element', id: 'k', matrice: ID, forma: { tip: 'cerc', raza: 8 } },
  operatii: [{
    id: 'g', tip: 'profil', noduri: ['k'], latura: 'pe-linie', sens: 'urcare', adancime: 2, pas: 1,
    scula: { numar: 3, nume: 'V90', diametru: 6, forma: { tip: 'v', unghi: 90 } }, urechi: null, rampa: { lungime: 10 }, intrari: null, colturi: null,
  }],
};

async function relief(scula: Record<string, unknown>, tip: 'finisare' | 'degrosare' = 'finisare', elice = false): Promise<{ doc: Document; resurse: ResurseRelief }> {
  const s = await stratDinGrila(bol(), 40, 40);
  const resurse = { [s.amprenta]: { text: s.text, octeti: Object.fromEntries(s.octeti) } };
  const r = incarca({
    schema: 42, rev: 0,
    piese: [{
      id: 'p',
      radacina: { tip: 'element', id: 'r', matrice: ID, forma: { tip: 'relief', nx: 40, ny: 40, celula: 0.5, straturi: [{ id: 's1', mod: 'aduna', vizibil: true, dale: s.amprenta }] } },
      operatii: [{
        id: 'f', tip, noduri: ['r'], latura: 'pe-linie', sens: 'urcare', adancime: 3, pas: 1, pasLateral: tip === 'finisare' ? 0.5 : 2,
        ...(tip === 'finisare' ? { finisare: { unghi: 0 } } : { degrosare: { adaos: 0.5, unghi: 0 } }),
        scula, urechi: null, rampa: null, intrari: null, colturi: null,
      }],
    }, ...(elice ? [ELICE_V] : [])],
    foi: [{
      id: 'f1', stoc: { latime: 100, inaltime: 100, grosime: 18 },
      instante: [{ id: 'i', piesa: 'p', x: 40, y: 40, rotire: 0 }, ...(elice ? [{ id: 'j', piesa: 'c', x: 15, y: 15, rotire: 0 }] : [])],
    }],
  });
  if (!r.ok) assert.fail(r.motiv);
  return { doc: r.doc, resurse };
}

const BILA = { numar: 2, nume: 'bilă Ø4', diametru: 4, forma: { tip: 'bila' }, tais: 2.5 };
const PLATA = { numar: 1, nume: 'plată Ø4', diametru: 4, tais: 1.5 };

test('fără lungime liberă: refuzul tăișului de azi (fundul bolului la 2,64, tăișul 2,5)', async () => {
  const { doc, resurse } = await relief(BILA);
  const r = programFoii(doc, undefined, 0, false, resurse);
  assert.ok(!r.ok && /tăișul de 2\.5 mm/.test(r.motiv), r.ok ? 'trecut' : r.motiv);
});

test('cu lungimea liberă 40 pe relief: niciun refuz al tăișului; la export, coada n-atinge nimic, deci programul iese', async () => {
  const { doc, resurse } = await relief({ ...BILA, lungimeLibera: 40 });
  const r = programFoii(doc, undefined, 0, false, resurse);
  assert.ok(r.ok, r.ok ? '' : r.motiv);
  const e = await calculeazaExportul(doc, { ...P, masina: MASINA }, resurse);
  assert.ok(e.ok, e.ok ? '' : e.motiv);
  // Fără mașină în cerere (un apel fără judecata coliziunii), tăișul ca azi: nimic nu trece nejudecat.
  const fara = await calculeazaExportul(doc, P, resurse);
  assert.ok(!fara.ok && /tăișul de 2\.5 mm/.test(fara.motiv), fara.ok ? 'trecut' : fara.motiv);
});

test('cu tăișul de 0,5 pe relief: coada atinge lemnul trecerii dinainte, refuz fără „Exportă oricum”', async () => {
  const { doc, resurse } = await relief({ ...BILA, tais: 0.5, lungimeLibera: 40 });
  const e = await calculeazaExportul(doc, { ...P, masina: MASINA }, resurse);
  assert.ok(!e.ok && 'coliziuni' in e, e.ok ? 'trecut' : e.motiv);
  if (e.ok || !('coliziuni' in e)) return;
  assert.equal(e.confirmabil, false);
  assert.ok(e.coliziuni.some((c) => c.parte === 'coada' && c.treiD && c.operatie === 'p/f'), JSON.stringify(e.coliziuni.map((c) => [c.parte, c.operatie])));
});

test('degroșarea, la fel (plata cu tăișul de 1,5, sub fundul degroșat la 1,593): cu lungimea liberă, tăișul nu mai refuză pe relief; la export, judecata exactă', async () => {
  const fara = await relief(PLATA, 'degrosare');
  const r0 = programFoii(fara.doc, undefined, 0, false, fara.resurse);
  assert.ok(!r0.ok && /tăișul de 1\.5 mm/.test(r0.motiv), r0.ok ? 'trecut' : r0.motiv);
  const cu = await relief({ ...PLATA, lungimeLibera: 40 }, 'degrosare');
  const r1 = programFoii(cu.doc, undefined, 0, false, cu.resurse);
  assert.ok(r1.ok, r1.ok ? '' : r1.motiv);
  // La export, judecata exactă, cu marja 0,2 din Setări: degroșarea coboară la 1,593, deci cu marja de pornire (1) coada (de la
  // vârf + 1,5 − 1) ar atinge lemnul trecerii dinainte (1 mm deasupra vârfului), adevărat. Cu marja 0,2, coada pornește de la
  // vârf + 1,3, peste lemnul trecerii dinainte și peste modelul cu adaosul (sub vârf, pe discul frezei): programul iese.
  const masina = masinaColiziune({ ...MANDRINA_IMPLICITA, marja: 0.2 });
  const e = await calculeazaExportul(cu.doc, { ...P, masina }, cu.resurse);
  assert.ok(e.ok, e.ok ? '' : e.motiv);
  const strans = await calculeazaExportul(cu.doc, { ...P, masina: MASINA }, cu.resurse);
  assert.ok(!strans.ok && 'coliziuni' in strans && strans.confirmabil === false, strans.ok ? 'trecut' : strans.motiv);
  // Cu tăișul de 0,5: coada de la vârf + 0,3, sub lemnul trecerii dinainte: atinge, refuz neconfirmabil.
  const scurt = await relief({ ...PLATA, tais: 0.5, lungimeLibera: 40 }, 'degrosare');
  const e2 = await calculeazaExportul(scurt.doc, { ...P, masina }, scurt.resurse);
  assert.ok(!e2.ok && 'coliziuni' in e2 && e2.confirmabil === false, e2.ok ? 'trecut' : e2.motiv);
  if (e2.ok || !('coliziuni' in e2)) return;
  assert.ok(e2.coliziuni.some((c) => c.parte === 'coada' && c.treiD && c.operatie === 'p/f'), JSON.stringify(e2.coliziuni.map((c) => [c.parte, c.operatie])));
});

test('o elice cu V pe aceeași foaie: simularea refuză programul, deci tăișul finisării scutite se judecă ca azi, și cu mașina (21.A↑c-3)', async () => {
  const { doc, resurse } = await relief({ ...BILA, lungimeLibera: 40 }, 'finisare', true);
  // Lucrarea scutește finisarea (judecata ei e a exportului), deci programul foii iese.
  const r = programFoii(doc, undefined, 0, false, resurse);
  assert.ok(r.ok, r.ok ? '' : r.motiv);
  const e = await calculeazaExportul(doc, { ...P, masina: MASINA }, resurse);
  assert.ok(!e.ok && /tăișul de 2\.5 mm/.test(e.motiv), e.ok ? 'trecut nejudecat' : e.motiv);
  // Martorul: cu lungimea liberă și tăișul de 3, peste fundul de 2,64, același program trece și fără judecata exactă.
  const lung = await relief({ ...BILA, tais: 3, lungimeLibera: 40 }, 'finisare', true);
  const e2 = await calculeazaExportul(lung.doc, { ...P, masina: MASINA }, lung.resurse);
  assert.ok(e2.ok, e2.ok ? '' : e2.motiv);
});

test('pe 2D, tăișul ca azi și cu lungimea liberă (ADR 0392 §5): buzunarul de 6 cu tăișul de 5', () => {
  const d = docDin({ latime: 60, inaltime: 60, grosime: 18 }, { id: 'b', forma: { tip: 'dreptunghi', latime: 20, inaltime: 20, razaColt: 0 }, matrice: { ...ID, e: 20, f: 20 } });
  const p = d.piese[0]!;
  const o = { ...p.operatii[0]!, tip: 'buzunar' as const, latura: 'interior' as const, pasLateral: 2.4, adancime: 6, pas: 3, scula: { numar: 1, nume: 'Plată Ø6', diametru: 6, tais: 5, lungimeLibera: 40 } };
  const r = programDinDocument({ ...d, piese: [{ ...p, operatii: [o] }] });
  assert.ok(!r.ok && /tăișul de 5 mm/.test(r.motiv), r.ok ? 'trecut' : r.motiv);
});

test('refuzTais pe un program scris de mână: scutită doar operația numită; o etichetă fără cheie o scoate (pesimist)', () => {
  const scula = { numar: 1, nume: 'T1', diametru: 4 };
  const freze = new Map([[1, { numar: 1, nume: 'T1', tais: 2 }]]);
  const prog = (...m: Program['miscari']): Program => ({ axe: ['X', 'Y', 'Z'], scula, turatie: 0, zSigur: 5, miscari: m } as unknown as Program);
  const jos = { tip: 'taiere', la: { X: 0, Y: 0, Z: -3 }, avans: 100 } as const;
  const exacte = new Set(['p/f']);
  // Sub eticheta operației scutite: nimic.
  assert.equal(refuzTais(prog({ tip: 'eticheta', text: 'f', operatie: 'p/f' }, jos), freze, exacte), null);
  // Altă operație: refuzul de azi.
  assert.match(refuzTais(prog({ tip: 'eticheta', text: 'g', operatie: 'p/g' }, jos), freze, exacte) ?? '', /tăișul de 2 mm/u);
  // O etichetă fără cheie după cea scutită (de pildă banca de burghie): mutarea de după ea se judecă.
  assert.match(refuzTais(prog({ tip: 'eticheta', text: 'f', operatie: 'p/f' }, { tip: 'eticheta', text: 'banca' }, jos), freze, exacte) ?? '', /tăișul de 2 mm/u);
  // Fără `exacte`, ca azi.
  assert.match(refuzTais(prog({ tip: 'eticheta', text: 'f', operatie: 'p/f' }, jos), freze) ?? '', /tăișul de 2 mm/u);
});
