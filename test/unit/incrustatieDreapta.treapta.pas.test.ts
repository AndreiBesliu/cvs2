/**
 * Pasul pe trecere în deschiderea de sub umăr a incrustației drepte în trepte (felia 3.Bt-9, ADR 0153 §4, ADR 0175 §3). Recenzia
 * lui 3.Bt-8 (Opus) a reprodus prin exportul adevărat o tăiere de 6 mm dintr-o dată, cu pasul de 3: pe o gaură de cheie (camera
 * 40 × 40, canalul de 6,000 × 8 mm, lobul rotund de rază 4), treapta spre exterior, D = 9, d = 3, pasul 3, Ø6, rampa la 3°,
 * deschiderea primea trecerile [6, 9] pornite de la față: rampa primei treceri cobora 6 mm, a doua 3, deci freza rămânea în
 * locuri diferite, iar legătura prin canal (pe care nu-l acoperă niciun inel) se făcea doar pe a doua: canalul, lăsat de umăr la
 * −3, se tăia până la −9 (`G1 X52.893 Y60.200` de la (97; 60,2; −9)). Oracolul buzunarului vedea deschiderea ca altă tăietură și
 * nu-i judeca mutările; acum îi judecă pasul și rapidele (pereții ei nu sunt ai desenului, deci doar atât).
 *
 * Probele: pe programul exportat, nicio mutare a deschiderii peste pas (`trecere`) și nicio rapidă prin material, pe mai multe
 * vârfuri de pornire, în urcare și în opoziție, cu rampa și cu zigzagul; canalul tăiat pe ambele treceri ale deschiderii sau pe
 * niciuna; prima trecere a deschiderii coboară întâi, cu avansul de plonjare, până la umăr (d), nu până la fața plăcii.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { incarca } from '../../src/model/incarcare.ts';
import { textProgram } from '../../src/post/octeti.ts';
import { calculeazaExport } from '../../src/ui/actiuniExportCalcul.ts';
import { judecaBuzunarele } from '../oracles/buzunar.ts';
import { documentTrepte } from './ajutor-incrustatie.ts';

const F6 = { numar: 1, diametru: 6, pasLateral: 2.4 };
const W = 6, YD = 20.2, RL = 4, XC1 = 12;

/** Gaura de cheie a recenziei: camera [20; 60] × [0; 40], canalul de W × 8 mm la y = YD, lobul rotund de rază RL, mutată cu (40; 40). */
function cheie(k: number): Array<Array<[number, number]>> {
  const cx = XC1 - Math.sqrt(RL * RL - (W / 2) ** 2), a0 = Math.atan2(W / 2, XC1 - cx), n = 64;
  const arc: Array<[number, number]> = [];
  for (let i = 0; i <= n; i++) {
    const u = a0 + ((2 * Math.PI - 2 * a0) * i) / n;
    arc.push([cx + RL * Math.cos(u), YD + RL * Math.sin(u)]);
  }
  const pol = ([[20, 0], [60, 0], [60, 40], [20, 40], [20, YD + W / 2], ...arc, [20, YD - W / 2]] as Array<[number, number]>).map(([x, y]) => [x + 40, y + 40] as [number, number]);
  return [[...pol.slice(k), ...pol.slice(0, k)]];
}

async function program(k: number, coborare: Record<string, unknown>, sens: string): Promise<{ readonly text: string; readonly doc: unknown; readonly avertismente: readonly string[] }> {
  const caz = { id: 'cheie', desen: cheie(k), D: 9, pas: 3, c: 0.1, d: 3, s: 3, spre: 'exterior', dop: 'ridicat', sprijin: 'umar', H: 2, g: 0.5, margine: 5, locas: [F6] };
  const d = incarca(documentTrepte(caz as never, {}, { coborare, sens }));
  if (!d.ok) assert.fail(d.motiv);
  const r = await calculeazaExport(d.doc, { origine: 'stanga-jos', z0: 'sus' });
  if (!r.ok) assert.fail(`k ${k}, ${JSON.stringify(coborare)}, ${sens}: ${r.motiv}`);
  return { text: textProgram(r.program), doc: d.doc, avertismente: r.avertismente };
}

/** Liniile deschiderii de sub umăr (de la eticheta ei până la următoarea etichetă sau schimbarea sculei). */
function liniiDeschidere(text: string): string[] {
  const l = text.split('\n');
  const i = l.findIndex((x) => /deschiderea de sub umar/.test(x));
  assert.ok(i >= 0, 'eticheta deschiderii de sub umăr');
  const j = l.findIndex((x, n) => n > i && (/^\(.*\/.*: /.test(x) || /M6/.test(x)));
  return l.slice(i + 1, j < 0 ? undefined : j);
}

/** Adâncimile (Z) la care o mutare a deschiderii trece la adâncime prin mijlocul canalului (x = 56). */
function prinCanal(linii: readonly string[]): Set<string> {
  const prin = new Set<string>();
  let x = 0, z = 5;
  for (const s of linii) {
    const X = /X(-?[\d.]+)/.exec(s), Z = /Z(-?[\d.]+)/.exec(s);
    const nx = X ? Number(X[1]) : x, nz = Z ? Number(Z[1]) : z;
    if (/^G[123]\b/.test(s) && z < 0 && nz < 0 && (x - 56) * (nx - 56) < 0) prin.add(Math.min(z, nz).toFixed(3));
    x = nx; z = nz;
  }
  return prin;
}

for (const coborare of [{ fel: 'rampa', unghi: 3 }, { fel: 'zigzag', unghi: 10, lungime: 1 }]) {
  test(`gaura de cheie în trepte, ${coborare.fel}: nicio mutare a deschiderii nu taie peste pas, canalul pe ambele treceri sau pe niciuna, prima coborâre până la umăr`, async () => {
    for (const k of [0, 3, 30]) for (const sens of ['urcare', 'opozitie']) {
      const { text, doc, avertismente } = await program(k, coborare, sens);
      const unde = `k ${k}, ${sens}`;
      const o = judecaBuzunarele({ document: doc as never, program: text, montaj: { origine: 'stanga-jos', z0: 'sus' } });
      assert.deepEqual(o.refuz, [], unde);
      // Din 3.Bt-10, oracolul judecă fiecare nivel față de pereții lui (și fundul), deci nicio altă problemă.
      assert.deepEqual(o.probleme.filter((p) => p.fel !== 'acoperire').map((p) => `${p.fel}: ${p.mesaj}`), [], `${unde}: pasul pe trecere, rapidele, pereții nivelurilor, fundul`);
      const linii = liniiDeschidere(text);
      const prin = prinCanal(linii);
      assert.equal(prin.has('-6.000'), prin.has('-9.000'), `${unde}: canalul, tăiat pe ambele treceri ale deschiderii sau pe niciuna (${[...prin].join(', ')})`);
      // Din 3.Bt-12, oracolul judecă și acoperirea deschiderii (spre exterior, chiar desenul, cu canalul cât freza): lemnul din canal
      // rămâne exact când nicio legătură nu-l străbate, iar atunci exportul spune canalul.
      const canal = avertismente.some((a) => /canalul de lângă/.test(a));
      assert.equal(canal, !prin.has('-9.000'), `${unde}: avertismentul canalului, exact când canalul nu se taie`);
      assert.equal(o.probleme.some((p) => p.fel === 'acoperire'), canal, `${unde}: lemnul din canal, văzut de oracol exact când exportul spune canalul`);
      const prima = linii.find((s) => /^G1 Z-?[\d.]+ F/.test(s));
      assert.match(prima ?? '', /^G1 Z-3\.000 F300\.0$/, `${unde}: prima coborâre a deschiderii, până la umăr, cu avansul de plonjare`);
    }
  });
}

test('martorii oracolului: pe deschiderea de sub umăr, o mutare care taie 9 mm dintr-o dată și o rapidă prin material sunt semnalate', async () => {
  const { text, doc } = await program(0, { fel: 'rampa', unghi: 3 }, 'urcare');
  // O mutare din prima trecere a deschiderii (la −6, după rampă), înaintea căreia freza coboară la −15 (cu G1), respectiv la −12
  // (cu G0): sub ea, materialul lăsat de trecere.
  const cu = (linie: string): string => {
    const l = text.split('\n');
    const i = l.findIndex((x) => /deschiderea de sub umar/.test(x));
    const j = l.findIndex((x, n) => n > i + 40 && /^G1 X-?[\d.]+ Y-?[\d.]+$/.test(x));
    assert.ok(i >= 0 && j > i, 'o mutare la adâncime a deschiderii');
    l.splice(j, 0, linie);
    return l.join('\n');
  };
  const judeca = (program: string) => judecaBuzunarele({ document: doc as never, program, montaj: { origine: 'stanga-jos', z0: 'sus' } }).probleme;
  const g1 = judeca(cu('G1 Z-15.000 F300.0'));
  assert.ok(g1.some((p) => p.fel === 'trecere' && /deschiderea de sub umăr: taie 9 mm/.test(p.mesaj)), JSON.stringify(g1.filter((p) => p.fel === 'trecere')));
  const g0 = judeca(cu('G0 Z-12.000'));
  assert.ok(g0.some((p) => p.fel === 'rapida' && /deschiderea de sub umăr: rapida/.test(p.mesaj)), JSON.stringify(g0.filter((p) => p.fel === 'rapida')));
});
