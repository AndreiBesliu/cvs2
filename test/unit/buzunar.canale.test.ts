/**
 * Avertismentul canalului cât freza (felia 3.Bt-10, ADR 0153, „Ce rămâne”, varianta (a), aleasă de owner pe 26.12: „Da”, la „Pun
 * avertismentul cu locul canalului?”). Un canal lat cât freza (6,000 mm cu Ø6), care leagă două zone ale aceluiași buzunar, se
 * desparte la R în două rădăcini: niciun inel nu trece prin el, iar dacă nicio legătură nu-l străbate, rămâne netăiat. Până
 * acum, fără niciun semn (oracolul buzunarului îl vedea, „acoperire”); acum exportul spune unde e, cu programul neschimbat.
 *
 * Probele, pe programul exportat (`programDinDocument`) și pe oracolul buzunarului: avertismentul apare exact când oracolul vede
 * lemnul canalului netăiat, iar locul lui e la mijlocul canalului, pe hârtie.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { programDinDocument } from '../../src/cam/job.ts';
import { calculeazaExportul } from '../../src/jobs/calculCam.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { textProgram } from '../../src/post/octeti.ts';
import { judecaBuzunarele, type DocumentOracol } from '../oracles/buzunar.ts';
import { docCaz, PATRULATER, INSULE_PATRULATER, type Caz, type Liber, type Varfuri } from './ajutor-buzunar-legare.ts';

const L: Liber = { tip: 'L' };
/** Elementul stă la (E, F) pe foaie: locurile din avertismente sunt pe foaie. */
const E = 20, F = 20;

/** Două camere de 30 × 30, la x 0 și la x 30 + lung, legate de un canal lat de w, lung de `lung`, la y 15. */
function camere(w: number, lung = 10): Varfuri {
  const y0 = 15 - w / 2, y1 = 15 + w / 2, a = 30, b = 30 + lung;
  return [[0, 0, L], [a, 0, L], [a, y0, L], [b, y0, L], [b, 0, L], [b + 30, 0, L], [b + 30, 30, L], [b, 30, L], [b, y1, L], [a, y1, L], [a, 30, L], [0, 30, L]];
}
/** Camera [20; 60] × [0; 40], canalul de w × 10 mm spre stânga, la y = 20, și lobul rotund de rază rl (gaura de cheie). */
function lob(w: number, rl: number): Varfuri {
  const al = Math.atan2(w / 2, Math.sqrt(rl ** 2 - (w / 2) ** 2)), A: Liber = { tip: 'A', bulge: Math.tan((2 * Math.PI - 2 * al) / 4) };
  return [[20, 0, L], [60, 0, L], [60, 40, L], [20, 40, L], [20, 20 + w / 2, L], [10, 20 + w / 2, A], [10, 20 - w / 2, L], [20, 20 - w / 2, L]];
}
const caz = (nume: string, varfuri: Varfuri, insule: readonly Varfuri[] = []): Caz => ({ nume, varfuri, insule, cercuri: [], e: E, f: F, foaie: [160, 100], elice: 3 });

const PLONJARE: Liber = { fel: 'plonjare' };
const RAMPA: Liber = { fel: 'rampa', unghi: 3 };
const ZIGZAG: Liber = { fel: 'zigzag', unghi: 10, lungime: 1 };

/** Avertismentele canalului din exportul cazului (rotit cu k) și dacă oracolul buzunarului vede lemn netăiat. */
async function exporta(c: Caz, k: number, coborare: Liber, rest = false): Promise<{ readonly canale: readonly string[]; readonly acoperire: boolean; readonly program: string }> {
  const doc = docCaz(c, k, coborare) as { piese: Array<{ operatii: Liber[] }> };
  // Cu freza de rest Ø3: ea scoate canalul pe care freza buzunarului nu-l scoate.
  if (rest) doc.piese[0]!.operatii[0]!['rest'] = [{ scula: { numar: 2, nume: 'freza plata', diametru: 3 }, pasLateral: 1.2 }];
  const r = incarca(doc);
  if (!r.ok) assert.fail(r.motiv);
  const j = programDinDocument(r.doc);
  if (!j.ok) assert.fail(`${c.nume}, k ${k}: ${j.motiv}`);
  const canale = j.avertismente.filter((a) => a.includes('canalul de lângă'));
  const e = await calculeazaExportul(r.doc, { origine: 'stanga-jos', z0: 'sus' });
  if (!e.ok) assert.fail(e.motiv);
  const program = textProgram(e.program);
  const o = judecaBuzunarele({ document: r.doc as unknown as DocumentOracol, program, montaj: { origine: 'stanga-jos', z0: 'sus' } });
  assert.deepEqual(o.refuz, []);
  return { canale, acoperire: o.probleme.some((p) => p.fel === 'acoperire'), program };
}

/** Locul din avertisment, citit din „(x, y)”. */
function locul(a: string): { readonly x: number; readonly y: number } {
  const m = /canalul de lângă \((-?\d+\.\d{3}), (-?\d+\.\d{3})\)/.exec(a);
  assert.ok(m, a);
  return { x: Number(m[1]), y: Number(m[2]) };
}

test('canalul de 6,000 mm dintre două camere: avertismentul, cu locul la mijlocul canalului, iar oracolul vede canalul netăiat', async () => {
  const c = caz('camere 6,000', camere(6));
  for (const cob of [PLONJARE, RAMPA, ZIGZAG]) {
    for (const k of [0, 7]) {
      const x = await exporta(c, k, cob);
      assert.equal(x.canale.length, 1, `${JSON.stringify(cob)}, k ${k}: ${JSON.stringify(x.canale)}`);
      assert.ok(x.acoperire, `${JSON.stringify(cob)}, k ${k}: oracolul trebuia să vadă canalul netăiat`);
      const a = x.canale[0]!;
      assert.match(a, /^i\/e: canalul de lângă \(55\.000, 35\.000\) e cât freza \(Ø6\) sau mai îngust: nu se taie; lărgește-l în desen la cel puțin 6\.001 mm sau alege o freză mai mică$/);
    }
  }
});

test('canalul scurt (6,000 × 4 mm): discurile de pe inelele camerelor nu-l scot (rămân colțuri la pereți), deci tot avertismentul', async () => {
  for (const cob of [PLONJARE, RAMPA]) {
    const x = await exporta(caz('camere 6,000 × 4', camere(6, 4)), 0, cob);
    assert.equal(x.canale.length, 1, `${JSON.stringify(cob)}: ${JSON.stringify(x.canale)}`);
    assert.ok(x.acoperire, JSON.stringify(cob));
  }
});

test('pe hârtie: locul e pe axa canalului, la mijlocul lui (camere legate la 5,995, 6,000 și 6,000005 mm, canale de 6 și 14 mm)', async () => {
  for (const w of [5.995, 6, 6.000005]) {
    for (const lung of [6.5, 14]) {
      const x = await exporta(caz(`camere ${w} × ${lung}`, camere(w, lung)), 0, PLONJARE);
      assert.equal(x.canale.length, 1, `${w} × ${lung}: ${JSON.stringify(x.canale)}`);
      const q = locul(x.canale[0]!);
      // Axa canalului: y = F + 15; mijlocul: x = E + 30 + lung / 2 (la rotunjirea de 0,001 mm a textului).
      assert.ok(Math.abs(q.y - (F + 15)) <= 0.0005, `${w} × ${lung}: y ${q.y}`);
      assert.ok(Math.abs(q.x - (E + 30 + lung / 2)) <= 0.0005, `${w} × ${lung}: x ${q.x}`);
    }
  }
});

test('canalul spre un lob mic, cu plonjarea: avertismentul exact când canalul rămâne netăiat; cu rampa și zigzagul, lobul se leagă prin canal, fără avertisment', async () => {
  const c = caz('lobul de R 3,15 după canalul de 6,000 mm', lob(6, 3.15));
  let netaiate = 0;
  for (let k = 0; k < c.varfuri.length; k++) {
    const x = await exporta(c, k, PLONJARE);
    assert.equal(x.canale.length > 0, x.acoperire, `plonjarea, k ${k}: ${JSON.stringify(x.canale)}, oracolul ${x.acoperire ? 'vede' : 'nu vede'} lemn netăiat`);
    if (x.canale.length > 0) {
      netaiate++;
      const q = locul(x.canale[0]!);
      assert.ok(Math.abs(q.y - (F + 20)) <= 0.0005 && q.x > E + 10 && q.x < E + 20, `plonjarea, k ${k}: ${JSON.stringify(q)}`);
    }
  }
  assert.ok(netaiate > 0, 'cu plonjarea, canalul trebuia să rămână netăiat pe cel puțin un vârf de pornire');
  for (const cob of [RAMPA, ZIGZAG]) {
    for (const k of [0, 3, 6]) {
      const x = await exporta(c, k, cob);
      assert.deepEqual(x.canale, [], `${JSON.stringify(cob)}, k ${k}`);
      assert.equal(x.acoperire, false, `${JSON.stringify(cob)}, k ${k}`);
    }
  }
});

test('fără avertisment: canalul de 6,0005, 6,001 și 7 mm (o singură rădăcină, se taie), canalul scos de freza de rest, un buzunar fără canale', async () => {
  for (const w of [6.0005, 6.001, 7]) {
    for (const cob of [PLONJARE, RAMPA]) {
      const x = await exporta(caz(`camere ${w}`, camere(w)), 0, cob);
      assert.deepEqual(x.canale, [], `${w}, ${JSON.stringify(cob)}`);
    }
  }
  // Canalul de 6,000 mm cu o freză de rest Ø3: ea îl scoate, deci nici avertisment, nici lemn netăiat.
  for (const cob of [PLONJARE, RAMPA]) {
    const x = await exporta(caz('camere 6,000, cu restul Ø3', camere(6)), 0, cob, true);
    assert.deepEqual(x.canale, [], `restul Ø3, ${JSON.stringify(cob)}`);
    assert.equal(x.acoperire, false, `restul Ø3, ${JSON.stringify(cob)}`);
  }
  const dreptunghi: Varfuri = [[0, 0, L], [40, 0, L], [40, 30, L], [0, 30, L]];
  for (const [nume, v, ins] of [['dreptunghiul', dreptunghi, []], ['patrulaterul cu două insule', PATRULATER, INSULE_PATRULATER]] as const) {
    for (const cob of [PLONJARE, ZIGZAG]) {
      const x = await exporta({ ...caz(nume, v, ins), e: 0, f: 0, foaie: [200, 200] }, 0, cob);
      assert.deepEqual(x.canale, [], `${nume}, ${JSON.stringify(cob)}`);
    }
  }
});
