import { test } from 'node:test';
import assert from 'node:assert/strict';
import './limbi.ts';
import { adaugaMesaje, schimbaLimba, traduce } from '../../src/i18n/t.ts';
import { enEditare } from '../../src/i18n/editare.en.ts';
import { roEditare } from '../../src/i18n/editare.ro.ts';
import type { NelegateLegare, RezultatLegare } from '../../src/model/legareCai.ts';
import { textLegare } from '../../src/app/textLegare.ts';

/**
 * Mesajul legării căilor (ADR 0182, recenzia 10.3↑r-2, felia 10.3↑r-3): fiecare numărătoare din `NelegateLegare` se spune la
 * „Nelegate”, cu textul ei, în ambele limbi; fără niciuna, mesajul n-are „Nelegate”. Valorile sunt scrise aici, pe hârtie, nu
 * citite din dicționar: o cheie greșită (sau un text care spune altceva) cade.
 */
adaugaMesaje({ ro: roEditare, en: enEditare });

const ZERO: NelegateLegare = {
  t: 0, operatii: 0, piese: 0, impartite: 0, departe: 0, nuSeIntalnesc: 0, coliniare: 0, nuIncape: 0, transformare: 0, degenerate: 0,
};

const rez = (nelegate: Partial<NelegateLegare>): Extract<RezultatLegare, { readonly ok: true }> =>
  ({ ok: true, piese: [], sterse: [], cai: 4, rezultate: 2, inchise: 1, nelegate: { ...ZERO, ...nelegate } });

const PE_HARTIE: Readonly<Record<keyof NelegateLegare, { readonly ro: string; readonly en: string }>> = {
  t: { ro: 'puncte cu trei capete sau mai multe', en: 'points with three or more ends' },
  operatii: { ro: 'perechi cu operații diferite', en: 'pairs with different operations' },
  piese: { ro: 'perechi din piese diferite', en: 'pairs from different parts' },
  impartite: { ro: 'căi din piese puse de mai multe ori', en: 'paths from parts placed more than once' },
  departe: { ro: 'goluri prea mari pentru opțiunile legării', en: 'gaps too wide for the joining options' },
  nuSeIntalnesc: { ro: 'perechi ale căror capete nu se întâlnesc în față', en: 'pairs whose ends do not meet ahead of them' },
  coliniare: { ro: 'perechi cu capetele pe aceeași dreaptă', en: 'pairs with their ends on the same straight line' },
  nuIncape: { ro: 'perechi în care racordarea sau teșitura nu încape', en: 'pairs where the fillet or chamfer does not fit' },
  transformare: { ro: 'perechi cu prima cale întinsă neuniform', en: 'pairs whose first path is stretched unevenly' },
  degenerate: { ro: 'căi care s-ar întoarce pe ele însele', en: 'paths that would fold back on themselves' },
};

const BAZA = {
  ro: 'Legate: 4 căi, acum 2; închise: 1. Anulezi cu Ctrl+Z.',
  en: 'Joined: 4 paths, now 2; closed: 1. Undo with Ctrl+Z.',
} as const;

for (const limba of ['ro', 'en'] as const) {
  test(`fiecare numărătoare se spune la „Nelegate”, cu textul ei (${limba})`, () => {
    schimbaLimba(limba);
    try {
      assert.equal(textLegare(rez({})), BAZA[limba]);
      const cap = limba === 'ro' ? 'Nelegate' : 'Not joined';
      for (const k of Object.keys(ZERO) as (keyof NelegateLegare)[]) {
        for (const n of [1, 3]) assert.equal(textLegare(rez({ [k]: n })), `${BAZA[limba]} ${cap}: ${n} ${PE_HARTIE[k][limba]}.`, `${k}, ${n}`);
      }
      // Toate deodată: în ordinea din `PE_HARTIE`, despărțite prin „; ”.
      const toate = Object.fromEntries(Object.keys(ZERO).map((k) => [k, 3])) as Partial<NelegateLegare>;
      const lista = (Object.keys(PE_HARTIE) as (keyof NelegateLegare)[]).map((k) => `3 ${PE_HARTIE[k][limba]}`).join('; ');
      assert.equal(textLegare(rez(toate)), `${BAZA[limba]} ${cap}: ${lista}.`);
    } finally {
      schimbaLimba('ro');
    }
  });
}

test('o singură cale închisă: mesajul închiderii, cu ce a rămas nelegat după el', () => {
  schimbaLimba('ro');
  const r = { ...rez({ coliniare: 1 }), cai: 1, rezultate: 1 };
  assert.equal(textLegare(r), `${traduce('ro', 'editare.legare.inchisa')} Nelegate: 1 perechi cu capetele pe aceeași dreaptă.`);
  assert.equal(traduce('ro', 'editare.legare.inchisa'), 'Calea s-a închis. Anulezi cu Ctrl+Z.');
});

test('pe calculul adevărat: un pătrat se închide, o pereche cu golul peste prag (100 față de 5 mm) se spune la „Nelegate”', async () => {
  const { leagaCaile, OPTIUNI_LEGARE } = await import('../../src/model/legareCai.ts');
  const { docDin, ID } = await import('./ajutor-document.ts');
  const linie = (id: string, a: readonly [number, number], b: readonly [number, number]) => ({
    id, matrice: { ...ID },
    forma: { tip: 'cale' as const, inchis: false, varfuri: [a, b].map(([x, y]) => ({ p: { x, y }, s: { tip: 'L' as const } })) },
  });
  const d = docDin({ latime: 600, inaltime: 400, grosime: 18 },
    linie('p1', [0, 0], [40, 0]), linie('p2', [40, 0], [40, 40]), linie('p3', [40, 40], [0, 40]), linie('p4', [0, 40], [0, 0]),
    linie('a', [100, 0], [150, 0]), linie('b', [250, 0], [300, 0]));
  const r = leagaCaile(d, { fel: 'alese', alese: ['p1', 'p2', 'p3', 'p4', 'a', 'b'] },
    { ...OPTIUNI_LEGARE, gol: 'prag', pragGol: 5 });
  assert.ok(r.ok, JSON.stringify(r));
  assert.equal(r.nelegate.departe, 1, JSON.stringify(r.nelegate));
  schimbaLimba('ro');
  assert.equal(textLegare(r), 'Legate: 4 căi, acum 1; închise: 1. Anulezi cu Ctrl+Z. Nelegate: 1 goluri prea mari pentru opțiunile legării.');
});
