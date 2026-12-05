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

/** Pe hârtie, cu 1, 3 și 20: forma de singular, cea de câteva și, în română, cea cu „de”. */
const PE_HARTIE: Readonly<Record<keyof NelegateLegare, { readonly ro: readonly [string, string, string]; readonly en: readonly [string, string, string] }>> = {
  t: {
    ro: ['1 punct cu trei capete sau mai multe', '3 puncte cu trei capete sau mai multe', '20 de puncte cu trei capete sau mai multe'],
    en: ['1 point with three or more ends', '3 points with three or more ends', '20 points with three or more ends'],
  },
  operatii: {
    ro: ['1 pereche cu operații diferite', '3 perechi cu operații diferite', '20 de perechi cu operații diferite'],
    en: ['1 pair with different operations', '3 pairs with different operations', '20 pairs with different operations'],
  },
  piese: {
    ro: ['1 pereche din piese diferite', '3 perechi din piese diferite', '20 de perechi din piese diferite'],
    en: ['1 pair from different parts', '3 pairs from different parts', '20 pairs from different parts'],
  },
  impartite: {
    ro: ['1 cale dintr-o piesă pusă de mai multe ori', '3 căi din piese puse de mai multe ori', '20 de căi din piese puse de mai multe ori'],
    en: ['1 path from a part placed more than once', '3 paths from parts placed more than once', '20 paths from parts placed more than once'],
  },
  departe: {
    ro: ['1 gol prea mare pentru opțiunile legării', '3 goluri prea mari pentru opțiunile legării', '20 de goluri prea mari pentru opțiunile legării'],
    en: ['1 gap too wide for the joining options', '3 gaps too wide for the joining options', '20 gaps too wide for the joining options'],
  },
  nuSeIntalnesc: {
    ro: ['1 pereche ale cărei capete nu se întâlnesc în față', '3 perechi ale căror capete nu se întâlnesc în față',
      '20 de perechi ale căror capete nu se întâlnesc în față'],
    en: ['1 pair whose ends do not meet ahead of it', '3 pairs whose ends do not meet ahead of them', '20 pairs whose ends do not meet ahead of them'],
  },
  coliniare: {
    ro: ['1 pereche cu capetele pe aceeași dreaptă', '3 perechi cu capetele pe aceeași dreaptă', '20 de perechi cu capetele pe aceeași dreaptă'],
    en: ['1 pair with its ends on the same straight line', '3 pairs with their ends on the same straight line',
      '20 pairs with their ends on the same straight line'],
  },
  nuIncape: {
    ro: ['1 pereche în care racordarea sau teșitura nu încape', '3 perechi în care racordarea sau teșitura nu încape',
      '20 de perechi în care racordarea sau teșitura nu încape'],
    en: ['1 pair where the fillet or chamfer does not fit', '3 pairs where the fillet or chamfer does not fit',
      '20 pairs where the fillet or chamfer does not fit'],
  },
  transformare: {
    ro: ['1 pereche cu prima cale întinsă neuniform', '3 perechi cu prima cale întinsă neuniform', '20 de perechi cu prima cale întinsă neuniform'],
    en: ['1 pair whose first path is stretched unevenly', '3 pairs whose first path is stretched unevenly', '20 pairs whose first path is stretched unevenly'],
  },
  degenerate: {
    ro: ['1 cale care s-ar întoarce pe ea însăși', '3 căi care s-ar întoarce pe ele însele', '20 de căi care s-ar întoarce pe ele însele'],
    en: ['1 path that would fold back on itself', '3 paths that would fold back on themselves', '20 paths that would fold back on themselves'],
  },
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
        [1, 3, 20].forEach((n, i) => {
          assert.equal(textLegare(rez({ [k]: n })), `${BAZA[limba]} ${cap}: ${PE_HARTIE[k][limba][i]}.`, `${k}, ${n}`);
        });
      }
      // Toate deodată: în ordinea din `PE_HARTIE`, despărțite prin „; ”.
      const toate = Object.fromEntries(Object.keys(ZERO).map((k) => [k, 3])) as Partial<NelegateLegare>;
      const lista = (Object.keys(PE_HARTIE) as (keyof NelegateLegare)[]).map((k) => PE_HARTIE[k][limba][1]).join('; ');
      assert.equal(textLegare(rez(toate)), `${BAZA[limba]} ${cap}: ${lista}.`);
    } finally {
      schimbaLimba('ro');
    }
  });
}

test('o singură cale închisă: mesajul închiderii, cu ce a rămas nelegat după el', () => {
  schimbaLimba('ro');
  const r = { ...rez({ coliniare: 1 }), cai: 1, rezultate: 1 };
  assert.equal(textLegare(r), `${traduce('ro', 'editare.legare.inchisa')} Nelegate: 1 pereche cu capetele pe aceeași dreaptă.`);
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
  assert.equal(textLegare(r), 'Legate: 4 căi, acum 1; închise: 1. Anulezi cu Ctrl+Z. Nelegate: 1 gol prea mare pentru opțiunile legării.');
});
