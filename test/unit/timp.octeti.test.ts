/**
 * Estimarea pe octeți (ADR 0324, felia 18.1↑h-15): aceleași secunde, aceleași porțiuni, pe octeții programului ca pe textul
 * lui. Amprentele estimării, luate pe codul de dinainte de felie (estimarea pe text, cu o porțiune-obiect pe limită), pe
 * programele postului: corpusul CAM, relieful plăcilor 18 și 19 și un program cu bancă de burghie, pe GRBL 1.1 (grblHAL pentru
 * bancă), cu limitele secțiunilor și cu limitele mișcărilor, cu opririle senderului și fără. Cu `AMPRENTE_TIMP=scrie`, proba
 * tipărește amprentele de acum, în loc să le judece.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { programDinDocument } from '../../src/cam/job.ts';
import { PROFIL_GRBL_11H } from '../../src/ir/masini/grbl11h.ts';
import type { Program } from '../../src/ir/ir.ts';
import type { Montaj } from '../../src/ir/montaj.ts';
import { programFoii } from '../../src/jobs/calculCam.ts';
import { coduriBanca } from '../../src/jobs/rezumat.ts';
import { CONTRACTE } from '../../src/post/contracte/index.ts';
import { textProgram } from '../../src/post/octeti.ts';
import { posteaza } from '../../src/post/post.ts';
import { estimeazaTimp } from '../../src/sim/timp.ts';
import { CORPUS_CAM } from './ajutor-corpus-cam.ts';
import './limbi.ts';
import { documentPlaca18 } from '../placi/placa-18/genereaza.ts';
import { documentPlaca19 } from '../placi/placa-19/genereaza.ts';

type Caz = { readonly id: string; readonly program: Program; readonly foaie: Montaj['foaie'] };

const BANCA: Program = {
  axe: ['X', 'Y', 'Z'], scula: { numar: 1, nume: 'freza 6', diametru: 6 }, turatie: 18000, zSigur: 35,
  banca: {
    burghie: [{ numar: 1, diametru: 5, unghi: 118, dx: 0, dy: 0, dz: -30, coboara: 'M64 P0', ridica: 'M65 P0' }],
    pornire: 'M10', oprire: 'M11',
  },
  miscari: [
    { tip: 'banca', pornita: true },
    { tip: 'eticheta', text: 'banca', element: 'g', operatie: 'g/g' },
    { tip: 'rapida', la: { Z: 35 } }, { tip: 'rapida', la: { X: 50, Y: 100 } },
    { tip: 'burghie', jos: [1] }, { tip: 'taiere', la: { Z: -10 }, avans: 300 }, { tip: 'rapida', la: { Z: 35 } },
    { tip: 'burghie', jos: [] },
    { tip: 'banca', pornita: false },
    { tip: 'eticheta', text: 'contur', element: 'c', operatie: 'c/c' },
    { tip: 'rapida', la: { X: 0, Y: 0 } }, { tip: 'taiere', la: { Z: -2 }, avans: 300 },
    { tip: 'taiere', la: { X: 40, Y: 0 }, avans: 1000 },
    { tip: 'arc', la: { X: 40, Y: 20 }, centru: { x: 40, y: 10 }, sens: 'trigonometric', avans: 1000 },
    { tip: 'rapida', la: { Z: 35 } },
  ],
};

const programe: Caz[] = [{ id: 'banca', program: BANCA, foaie: { latime: 200, inaltime: 200, grosime: 18 } }];
for (const c of CORPUS_CAM) {
  const r = programDinDocument(c.doc);
  const f = c.doc.foi[0];
  if (r.ok && f) programe.push({ id: c.id, program: r.program, foaie: { latime: f.stoc.latime, inaltime: f.stoc.inaltime, grosime: f.stoc.grosime } });
}
for (const [id, d] of [['placa 18', await documentPlaca18()], ['placa 19', await documentPlaca19()]] as const) {
  const r = programFoii(d.doc, undefined, 0, false, d.resurse);
  assert.ok(r.ok, `${id}: ${r.ok ? '' : r.motiv}`);
  const f = d.doc.foi[0]!;
  programe.push({ id, program: r.program, foaie: { latime: f.stoc.latime, inaltime: f.stoc.inaltime, grosime: f.stoc.grosime } });
}

const sha = (s: string): string => createHash('sha256').update(s).digest('hex');

/** Porțiunile ca listă de obiecte, oricum le-ar ține estimarea (o listă, înainte; tablourile pe câmpuri, de la felie). */
function lista(p: unknown): { secunde: number; pauze: number; taiere: number; rapide: number }[] {
  if (Array.isArray(p)) return p as { secunde: number; pauze: number; taiere: number; rapide: number }[];
  const t = p as { length: number; secunde: Float64Array; pauze: Float64Array; taiere: Float64Array; rapide: Float64Array };
  return Array.from({ length: t.length }, (_, k) => ({ secunde: t.secunde[k]!, pauze: t.pauze[k]!, taiere: t.taiere[k]!, rapide: t.rapide[k]! }));
}

/** Estimarea unui program, ca amprentă: `sursa` dă intrarea (textul sau octeții). */
function estimari(c: Caz, sursa: (r: { octeti: Uint8Array }) => string | Uint8Array): unknown[] {
  const contract = c.program.banca ? CONTRACTE.grblhal : CONTRACTE['grbl-11'];
  const r = posteaza(c.program, { foaie: c.foaie, origine: 'stanga-jos', z0: 'sus' }, contract, { asteptareAx: 2 });
  assert.ok(r.ok, `${c.id}: ${r.ok ? '' : r.motiv}`);
  const rez: unknown[] = [];
  for (const limite of [[], r.sectiuni.map((s) => s.linie), r.liniiMiscari]) {
    for (const opriri of [false, true]) {
      const e = estimeazaTimp(sursa(r) as string, PROFIL_GRBL_11H, limite, undefined, { opriri, banca: coduriBanca(c.program) });
      rez.push(e.ok
        ? { total: e.total, blocuri: e.blocuri, liniiLimitate: e.liniiLimitate, opriri: e.opriri, portiuni: sha(JSON.stringify(lista(e.portiuni))) }
        : { motiv: e.motiv, linie: e.linie });
    }
  }
  return rez;
}

const AMPRENTE: Readonly<Record<string, string>> = {
  "banca": '9fe18571d94e0103dab88a9755f98f60834927fa34d96ff51cf0554b33fab3c9',
  "placa-01": '63a29094b51d672fbf6ab335df4c758dc9858bc5a12fd1d39f964b4143d9a948',
  "placa-02": '6c4e04c5d0cf97973b378165203ef24e6f81b04e562ddbb9c7a89cd56278dd60',
  "buzunar-insule-trepte": '50295c4b2f62bf70e96a957c461d5c2cd56eca4e77befb3acc83d2e2fc8fdee4',
  "buzunar-coborare": 'bdf99564605089b6caef680da9616d683dddb19bf5d9836a0f669149902a82e0',
  "buzunar-paralel-rest": '4323ac6a8eb0eba7651a6d24dde2aba1dc283be0846e20ef30e10cd2437bb955',
  "vcarve-fund-rest": 'f6ded7362bbd05d9b605cbfc51f14255fefb81f98fadf272f19d747d4df41918',
  "gaurire": '9bdba4b70bcac63a6d77d65b0ed83bf1a08a3294a3c4b47b44a855d6970cf1b3',
  "gravare-pe-linie": 'b4f3d8137bc6e717c0f7818de1aed79c35a70e73bb1a809180c45325297aba95',
  "profil-complet": '3dcff2dbf54a89327ad94ccfe443eb8a1a8fc8a7ecb5f7fd7b67b52771d3e1d1',
  "deschise": '0ce32daa60caf254a606702195f60719f262cf6898797789f22d9737b07b35a0',
  "mai-multe-freze": 'dddc611e06161acc807b1807ae0a860a6e5ee5a45e33fe2942bbabe1e46bc317',
  "iesire-din-foaie": 'ffa60c8d205a38fcce51fb01b0961cb5f3068734986bd7aa96ca0964294acf1e',
  "placa 18": '0763e8c046a4649b9e9708e03d81d42df2579b7ec586ce440bc61f77d7f1010d',
  "placa 19": '875e481578f5bcd1e1bc394f5446e4ef82b04584d9d3b7dbb19efc6e6a2ce0fb',
};

test('estimarea pe text dă, pe fiecare program, limite și opriri, ce dădea înainte de felie (amprentele luate atunci)', () => {
  const acum: Record<string, string> = {};
  for (const c of programe) acum[c.id] = sha(JSON.stringify(estimari(c, (r) => textProgram(r))));
  if (process.env.AMPRENTE_TIMP === 'scrie') {
    console.log(JSON.stringify(acum, null, 2));
    return;
  }
  assert.ok(programe.length >= 15, `corpusul are ${programe.length} programe`);
  for (const c of programe) assert.equal(acum[c.id], AMPRENTE[c.id], c.id);
  assert.deepEqual(Object.keys(acum).sort(), Object.keys(AMPRENTE).sort());
});

test('estimarea pe octeți dă exact ce dă pe text: aceleași amprente, pe fiecare program, limite și opriri', () => {
  for (const c of programe) assert.equal(sha(JSON.stringify(estimari(c, (r) => r.octeti))), AMPRENTE[c.id], c.id);
});

test('pe octeți, liniile sunt ale lui `split`: fără capăt la sfârșit, cu `\\r`, cu diacritice în comentariu și în cod (refuzul, același), gol; limita pe ultima bucată', () => {
  const cod = new TextEncoder();
  const programeScrise = [
    'G21\nG1 X10 F600\nG4 P1\nG0 Z5\n',
    'G21\nG1 X10 F600\nG4 P1\nG0 Z5',
    'G21\r\nG1 X10 F600\r\nG0 Z5\r\n',
    '(antet ăîșț €)\nG1 X10 F600\n(gata)\n',
    '',
    '\n\n\n',
    'G1 X10 F600\n\nG1 Y10\n',
    'G1 X10 F600\nG1 Yă10\n',
    // Litera de după un cuvânt bun e chiar `ă` (refuzul o numește: „Ă”, nu primul ei octet), iar o linie cu 78 de caractere
    // utile și `ă` are 79 (nu 80, deci nu error:11): ambele cer linia decodată ca UTF-8, nu octet cu octet.
    'G1 X10 F600\nG1 X10 ă5\n',
    `G1 X10 F600\nG1 X${'1'.repeat(74)} ă\n`,
  ];
  for (const t of programeScrise) {
    const n = t.split('\n').length;
    for (const limite of [[], [1], [0, n - 1], [n - 1], [1, 2, n - 1]]) {
      for (const opriri of [false, true]) {
        const a = estimeazaTimp(t, PROFIL_GRBL_11H, limite, undefined, { opriri });
        const b = estimeazaTimp(cod.encode(t), PROFIL_GRBL_11H, limite, undefined, { opriri });
        assert.deepStrictEqual(b, a, `${JSON.stringify(t)} ${JSON.stringify(limite)}`);
      }
    }
  }
});
