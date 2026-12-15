/**
 * Postul scrie aceiași octeți (ADR 0324, felia 18.1↑h-14): amprentele ieșirii postului, luate pe codul de dinainte de felie
 * (când postul ținea liniile într-un tablou și le lipea cu `join`), pe fiecare contract, cu opțiunile care schimbă textul
 * (bariera senderului, inch, ieșirea confirmată, parcarea, alt colț și Z0 jos) și pe scule. Programele: corpusul CAM, relieful
 * plăcilor 18 și 19 (cu blocurile lui de tăieri) și un program cu bancă de burghie. O amprentă pe program, peste toate.
 * Cu `AMPRENTE_POST=scrie`, proba tipărește amprentele de acum, în loc să le judece.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { programDinDocument } from '../../src/cam/job.ts';
import type { Miscare, Program } from '../../src/ir/ir.ts';
import type { Montaj } from '../../src/ir/montaj.ts';
import { programFoii } from '../../src/jobs/calculCam.ts';
import { CONTRACTE } from '../../src/post/contracte/index.ts';
import { textProgram } from '../../src/post/octeti.ts';
import { posteaza, posteazaPeScule, type OptiuniPost } from '../../src/post/post.ts';
import { CORPUS_CAM } from './ajutor-corpus-cam.ts';
import './limbi.ts';
import { documentPlaca18 } from '../placi/placa-18/genereaza.ts';
import { documentPlaca19 } from '../placi/placa-19/genereaza.ts';

type Caz = { readonly id: string; readonly program: Program; readonly foaie: Montaj['foaie'] };

const BANCA: Program = {
  axe: ['X', 'Y', 'Z'], scula: { numar: 1, nume: 'freza 6', diametru: 6 }, turatie: 18000, zSigur: 35,
  banca: {
    burghie: [
      { numar: 1, diametru: 5, unghi: 118, dx: 0, dy: 0, dz: -30, coboara: 'M64 P0', ridica: 'M65 P0' },
      { numar: 2, diametru: 5, unghi: 118, dx: 32, dy: 0, dz: -30, coboara: 'M64 P1', ridica: 'M65 P1' },
    ],
    pornire: 'M10', oprire: 'M11',
  },
  miscari: [
    { tip: 'banca', pornita: true },
    { tip: 'eticheta', text: 'banca: coborarea 1', element: 'g', operatie: 'g/g' },
    { tip: 'rapida', la: { Z: 35 } }, { tip: 'rapida', la: { X: 50, Y: 100 } },
    { tip: 'burghie', jos: [1] }, { tip: 'taiere', la: { Z: -10 }, avans: 300 }, { tip: 'rapida', la: { Z: 35 } },
    { tip: 'burghie', jos: [] },
    { tip: 'banca', pornita: false },
    { tip: 'eticheta', text: 'contur', element: 'c', operatie: 'c/c' },
    { tip: 'rapida', la: { X: 0, Y: 0 } }, { tip: 'taiere', la: { Z: -2 }, avans: 300 },
    { tip: 'taiere', la: { X: 40, Y: 0 }, avans: 1000 },
    { tip: 'arc', la: { X: 40, Y: 20 }, centru: { x: 40, y: 10 }, sens: 'trigonometric', avans: 1000 },
    { tip: 'rapida', la: { Z: 35 } },
  ] satisfies Miscare[],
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

const sha = (s: string | Uint8Array): string => createHash('sha256').update(s).digest('hex');
/** Textul scris (de la felie, din octeți; înainte, câmpul `text`, cu aceleași amprente). */
const textul = textProgram;

const OPTIUNI: readonly OptiuniPost[] = [
  { asteptareAx: 2 },
  { asteptareAx: 2, strategieScula: 'bariera-sender' },
  { asteptareAx: 1.5, unitati: 'inch' },
  { asteptareAx: 2, iesireConfirmata: { stanga: 1.25, dreapta: 0, jos: 0.5, sus: 0 } },
  { asteptareAx: 2, parcare: { x: 5, y: 7.5 } },
];

/** Tot ce scrie postul pentru un program: pe fiecare contract, cu fiecare opțiune și pe scule, cu textul ca amprentă. */
function iesiri(c: Caz): unknown[] {
  const rez: unknown[] = [];
  for (const [nume, contract] of Object.entries(CONTRACTE)) {
    for (const montaj of [{ foaie: c.foaie, origine: 'stanga-jos', z0: 'sus' }, { foaie: c.foaie, origine: 'centru', z0: 'jos' }] as const) {
      for (const o of OPTIUNI) {
        const r = posteaza(c.program, montaj, contract, o);
        rez.push([nume, montaj.origine, o, r.ok
          ? { text: sha(textul(r)), linii: r.linii, aproximari: r.aproximari, sectiuni: r.sectiuni, liniiMiscari: sha(JSON.stringify(r.liniiMiscari)) }
          : { motiv: r.motiv }]);
      }
    }
    const s = posteazaPeScule(c.program, { foaie: c.foaie, origine: 'stanga-jos', z0: 'sus' }, contract, { asteptareAx: 2 });
    rez.push([nume, 'pe scule', s.ok
      ? s.fisiere.map((f) => ({ scula: f.scula, text: sha(textul(f)), linii: f.linii, aproximari: f.aproximari, sectiuni: f.sectiuni, banca: f.banca === true }))
      : { motiv: s.motiv }]);
  }
  return rez;
}

const AMPRENTE: Readonly<Record<string, string>> = {
  "banca": '20553717c38e4669058ac5f03bb753f08975297c02c60d13e37eda0695c4294a',
  "placa-01": '5363b1c366fb91eff3340b4fbdd71dd5b7438438a5ef2011709a71c6996d3c20',
  "placa-02": 'e9acbaa52bdc705deda67bbcd848893c6a61403af01155991bb7b353b854c0d4',
  "buzunar-insule-trepte": '5a11ea73b20ff1002945dd24f4e391d911ca301edae75002f35a966c07aff61a',
  "buzunar-coborare": '894a7d93d700df0989d606c3b97af8bd6c4e1498330d443717514e61d0c0b576',
  "buzunar-paralel-rest": 'a5ee5f9e093de28e3fd08f3790c54ac0253ff9e998e735b72ef3d157c112eb2f',
  "vcarve-fund-rest": 'd1d865d83bf23c73417dcba7bbf0b3adb6fa161a2a730bcec4c2a6b42fa53e54',
  "gaurire": 'b899992c5216d376b0ff43dcf7f37942a8f250209530ff29541e3a815be688ac',
  "gravare-pe-linie": 'b7c032b69adbbdb22d713a3a8431036ae6a714936f23934e57caf12f7183deeb',
  "profil-complet": '87059c6210bce34b2f6966006ff1a50eb1ee6c0122cf143dcc61525753eab878',
  "deschise": '6e8d49ee4de59b2c70cf7a8b53837b11988bcfa9cac6e8fbc547ffc2a4c267f6',
  "mai-multe-freze": '87f03f3add90d41a8d791808ecaaa7bb0b401c375c9cdc533ee918fd03728e6c',
  "iesire-din-foaie": '2a58552f3097d70675b6276e9b9c0704137bc05c9c3be7459e3c9078bef77e35',
  "placa 18": 'cd1fab43588608e995469ab304cfc4a3d9cbaff3cd8a2c9988112d3f4bf64deb',
  "placa 19": '40b5f623653c3a86e24e6722494cf924c3a47991ab8784135dc790fcbfea0762',
};

test('postul scrie, pe fiecare program, contract și opțiune, aceleași linii ca înainte de felie (amprentele luate atunci)', () => {
  const acum: Record<string, string> = {};
  for (const c of programe) acum[c.id] = sha(JSON.stringify(iesiri(c)));
  if (process.env.AMPRENTE_POST === 'scrie') {
    console.log(JSON.stringify(acum, null, 2));
    return;
  }
  assert.ok(programe.length >= 15, `corpusul are ${programe.length} programe`);
  for (const c of programe) assert.equal(acum[c.id], AMPRENTE[c.id], c.id);
  assert.deepEqual(Object.keys(acum).sort(), Object.keys(AMPRENTE).sort());
});
