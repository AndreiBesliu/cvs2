/**
 * Oracolul buzunarului pe frezele de rest (recenzia lui 3.Bt-10, felia 3.Bt-11; ADR 0153, ADR 0093). Câmpul oracolului taie
 * discul frezei lărgit cu o marjă, ca să nu rămână niciodată deasupra tăierii exacte dintre două eșantioane. Marja era mereu σ/2
 * (0,05 mm), dar frezele de rest merg în colțuri pe pași de 0,02: discul lărgit al fiecărui eșantion tăia dinainte lemnul de sub
 * eșantionul următor, deci nici o trecere sub pas, nici o rapidă nu se mai vedeau acolo. Acum marja e jumătate din pasul dintre
 * eșantioane (cel mult σ/2), cât trebuie ca discurile să acopere tot drumul.
 *
 * Martorii, pe buzunarul de 60 × 40 cu Ø6 și restul cu Ø3, 9 mm în pași de 3: programul adevărat, curat; o mutare a restului pe
 * prima trecere coborâtă la −9 (prinsă, „trecere”); 25 de pași ai restului din colț înlocuiți cu o rapidă (prinsă, „rapida”). Limita:
 * o rapidă pe un singur pas de 0,02 (sau pe mai mulți, fiecare de 0,02) rămâne sub celula câmpului (0,2 mm), deci nu se vede.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculeazaExportul } from '../../src/jobs/calculCam.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { textProgram } from '../../src/post/octeti.ts';
import { judecaBuzunarele, type ProblemaBuzunar } from '../oracles/buzunar.ts';

const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const DOC = {
  schema: 26, rev: 0,
  piese: [{
    id: 'p', radacina: { tip: 'element', id: 'a', matrice: { ...I, e: 20, f: 20 }, forma: { tip: 'dreptunghi', latime: 60, inaltime: 40, razaColt: 0 } },
    operatii: [{
      id: 'b', tip: 'buzunar', noduri: ['a'], latura: 'interior', sens: 'urcare', adancime: 9, pas: 3, scula: { numar: 1, nume: 'f', diametru: 6 },
      pasLateral: 2.4, rest: [{ scula: { numar: 2, nume: 'f3', diametru: 3 }, pasLateral: 1.2 }], urechi: null, rampa: null, intrari: null, colturi: null,
    }],
  }],
  foi: [{ id: 'f1', stoc: { latime: 120, inaltime: 100, grosime: 18 }, instante: [{ id: 'i', piesa: 'p', x: 0, y: 0, rotire: 0 }] }],
};

async function exporta(): Promise<{ readonly linii: readonly string[]; readonly judeca: (linii: readonly string[]) => readonly ProblemaBuzunar[] }> {
  const d = incarca(DOC);
  if (!d.ok) assert.fail(d.motiv);
  const r = await calculeazaExportul(d.doc, { origine: 'stanga-jos', z0: 'sus' });
  if (!r.ok) assert.fail(r.motiv);
  return {
    linii: textProgram(r.program).split('\n'),
    judeca: (linii) => {
      const o = judecaBuzunarele({ document: d.doc as never, program: linii.join('\n'), montaj: { origine: 'stanga-jos', z0: 'sus' } });
      assert.deepEqual(o.refuz, []);
      return o.probleme;
    },
  };
}

/** Indicele liniilor de tăiere (G1 X… Y…, fără Z) ale restului cu T2 pe trecerea de la −3. */
function taieriRest(linii: readonly string[]): number[] {
  const i = linii.findIndex((x) => /: buzunar, restul cu T2/.test(x));
  assert.ok(i >= 0, 'restul cu T2');
  const rez: number[] = [];
  let z = '';
  for (let k = i; k < linii.length; k++) {
    const m = /Z(-?\d+\.\d+)/.exec(linii[k]!);
    if (m) z = m[1]!;
    if (z === '-3.000' && /^G1 X-?[\d.]+ Y-?[\d.]+$/.test(linii[k]!)) rez.push(k);
  }
  assert.ok(rez.length > 10, 'restul taie pe trecerea de la −3');
  return rez;
}

const pas = (x: { readonly x: number; readonly y: number }, y: { readonly x: number; readonly y: number }): number => Math.hypot(x.x - y.x, x.y - y.y);
const xy = (l: string): { readonly x: number; readonly y: number } => {
  const m = /X(-?[\d.]+) Y(-?[\d.]+)/.exec(l);
  assert.ok(m, l);
  return { x: Number(m[1]), y: Number(m[2]) };
};

test('restul cu Ø3 pe pași de 0,02: o mutare a primei treceri coborâtă la −9 e prinsă, iar programul adevărat e curat', async () => {
  const { linii, judeca } = await exporta();
  assert.deepEqual(judeca(linii).map((p) => `${p.fel}: ${p.mesaj}`), []);
  const taieri = taieriRest(linii);
  // Primele mutări ale restului merg în colț pe pași scurți (de 0,02): coborâtă acolo, freza taie dintr-o dată toată adâncimea.
  const k = taieri[5]!;
  assert.ok(pas(xy(linii[k - 1]!), xy(linii[k]!)) < 0.05, `pasul de la linia ${k + 1}: ${linii[k - 1]} → ${linii[k]}`);
  const m = [...linii];
  m[k] = `${m[k]} Z-9.000`;
  const p = judeca(m);
  assert.ok(p.some((x) => x.fel === 'trecere' && /taie 9 mm de material dintr-o dată, peste pasul de 3 mm/.test(x.mesaj)), JSON.stringify(p));
});

test('o rapidă a restului peste 0,5 mm din colț (25 de pași de 0,02 înlocuiți cu un G0) e prinsă', async () => {
  const { linii, judeca } = await exporta();
  const taieri = taieriRest(linii);
  const k = taieri[5]!;
  assert.ok(taieri.slice(5, 30).every((n, i) => n === k + i), 'pașii de la colț, la rând');
  assert.ok(pas(xy(linii[k - 1]!), xy(linii[k + 24]!)) > 0.45, 'cel puțin 0,45 mm');
  const m = [...linii];
  m.splice(k, 25, linii[k + 24]!.replace(/^G1/, 'G0'));
  const p = judeca(m);
  assert.ok(p.some((x) => x.fel === 'rapida' && /rapida \(G0\) atinge/.test(x.mesaj)), JSON.stringify(p));
});
