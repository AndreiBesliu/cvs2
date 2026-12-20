/**
 * „Mașina mea” în cont (ADR 0295, alegerea 3b, felia 28.9↑e): cheia `masina` a callable-ului `preferinte`, cu plafonul ei
 * (`$$`-ul ținut poate avea 20 000 de caractere), și trecerea prin cont a depozitului mașinii, pe un server închipuit: primul
 * calculator urcă valorile lui în contul gol; al doilea, cu implicitele, le primește; schimbările pe câmpuri diferite se
 * îmbină (și în Z-ul sigur și parcare, câmp cu câmp); aceeași valoare schimbată altfel e o ciocnire, fără nicio scriere până
 * alege omul; un câmp stricat în cont ia implicita lui.
 */
import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CHEI_PREFERINTE, cererePreferinteDin, jsonPreferinteBun, octetiPreferinte, OCTETI_PREFERINTE,
  type CererePreferinte, type RaspunsCitestePreferinte, type RaspunsScriePreferinte,
} from '../../shared/preferinte.ts';
import {
  LUNGIME_SETARI_MASINA, MASINA_IMPLICITA, masinaDin, masinaMea, schimbaMasinaMea, textMasina, type MasinaMea,
} from '../../src/app/masinaMea.ts';
import {
  ADAPTOR_MASINA, rezolvaCiocnireaSetarilor, treceSetarile, type DepPreferinte, type StarePreferinte,
} from '../../src/app/preferinteSincronizare.ts';

const ATELIER: MasinaMea = {
  post: 'grblhal', unitati: 'inch', strategie: 'fisiere-separate', origine: 'centru', z0: 'jos',
  aer: { zSigur: '12,5', parcare: 'punct', x: '-10', y: '250,5' }, supracursa: '0,3', prinFoaie: false,
  setari: '$110=3000.000\n$111=3000.000\n$112=600.000',
};
const cu = (o: Partial<MasinaMea>): MasinaMea => ({ ...MASINA_IMPLICITA, ...o });

type Server = { versiune: number; json: string | null; poateScrie: boolean; cereri: CererePreferinte[] };
const server = (m: MasinaMea | null = null, versiune = m === null ? 0 : 1): Server =>
  ({ versiune, json: m === null ? null : textMasina(m), poateScrie: true, cereri: [] });

function cheama(s: Server) {
  return async (c: CererePreferinte): Promise<RaspunsCitestePreferinte | RaspunsScriePreferinte> => {
    s.cereri.push(c);
    assert.equal(c.cheie, 'masina');
    if (c.actiune === 'citeste') return { ok: true, versiune: s.versiune, json: s.json, poateScrie: s.poateScrie };
    // Ca serverul: cererea trece prin judecata contractului (cheia, plafonul ei).
    assert.notEqual(cererePreferinteDin(c), null, 'cererea trece de contract');
    if (c.vazuta !== s.versiune) return { ok: true, stare: 'conflict', versiune: s.versiune, json: s.json };
    s.versiune++;
    s.json = c.json;
    return { ok: true, stare: 'scrisa', versiune: s.versiune };
  };
}

/** Depozitul adevărat al mașinii (în Node, fără stocare: doar în memorie) și starea legăturii ținută aici. */
function dep(s: Server, tinuta: { stare: StarePreferinte | null }): DepPreferinte {
  return {
    uid: 'ana', cheie: ADAPTOR_MASINA.cheie, cheama: cheama(s),
    aici: ADAPTOR_MASINA.aici, pune: ADAPTOR_MASINA.pune, normal: ADAPTOR_MASINA.normal,
    stare: () => tinuta.stare, tine: (x) => { tinuta.stare = x; },
  };
}
const scrieri = (s: Server): number => s.cereri.filter((c) => c.actiune === 'scrie').length;

beforeEach(() => { schimbaMasinaMea(MASINA_IMPLICITA); });

test('contractul: cheia `masina`, cu plafonul ei, în care încape orice „Mașină mea” bună; al cotelor rămâne', () => {
  assert.deepEqual([...CHEI_PREFERINTE], ['cote', 'masina']);
  assert.deepEqual(cererePreferinteDin({ actiune: 'citeste', cheie: 'masina' }), { actiune: 'citeste', cheie: 'masina' });
  assert.deepEqual(OCTETI_PREFERINTE, { cote: 16384, masina: 131072 });
  // Cel mai lung text posibil: `$$`-ul plin de caractere scrise în JSON ca \uXXXX (6 octeți fiecare), câmpurile de text la
  // marginea lor.
  const lung = cu({
    setari: '\u0001'.repeat(LUNGIME_SETARI_MASINA), post: 'a'.repeat(40),
    aer: { zSigur: `5,${'0'.repeat(28)}`, parcare: 'punct', x: '1'.padStart(30, '0'), y: '2'.padStart(30, '0') },
  });
  assert.deepEqual(masinaDin(textMasina(lung)), lung, 'o „Mașină mea” bună');
  const t = textMasina(lung);
  assert.ok(octetiPreferinte(t) > OCTETI_PREFERINTE.cote, 'trece de plafonul cotelor');
  assert.equal(jsonPreferinteBun(t, 'masina'), true);
  assert.equal(jsonPreferinteBun(t, 'cote'), false);
  assert.notEqual(cererePreferinteDin({ actiune: 'scrie', cheie: 'masina', vazuta: 0, json: t }), null);
  assert.equal(cererePreferinteDin({ actiune: 'scrie', cheie: 'cote', vazuta: 0, json: t }), null);
  const preaMult = JSON.stringify({ v: 1, x: 'a'.repeat(OCTETI_PREFERINTE.masina) });
  assert.equal(cererePreferinteDin({ actiune: 'scrie', cheie: 'masina', vazuta: 0, json: preaMult }), null);
});

test('primul calculator: valorile de aici urcă în contul gol, cu versiunea văzută 0; a doua trecere nu mai scrie', async () => {
  schimbaMasinaMea(ATELIER);
  const s = server(), tinuta = { stare: null as StarePreferinte | null };
  assert.equal(await treceSetarile(dep(s, tinuta)), 'la-zi');
  assert.deepEqual(s.cereri.at(-1), { actiune: 'scrie', cheie: 'masina', vazuta: 0, json: textMasina(ATELIER) });
  assert.deepEqual(tinuta.stare, { uid: 'ana', versiune: 1, baza: textMasina(ATELIER), ciocnire: null });
  assert.equal(await treceSetarile(dep(s, tinuta)), 'la-zi');
  assert.equal(scrieri(s), 1);
});

test('implicitele și contul gol: nimic de scris', async () => {
  const s = server(), tinuta = { stare: null as StarePreferinte | null };
  assert.equal(await treceSetarile(dep(s, tinuta)), 'la-zi');
  assert.equal(scrieri(s), 0);
});

test('al doilea calculator, cu implicitele: primește mașina din cont, în depozit, fără să scrie', async () => {
  const s = server(ATELIER, 3), tinuta = { stare: null as StarePreferinte | null };
  assert.equal(await treceSetarile(dep(s, tinuta)), 'la-zi');
  assert.deepEqual(masinaMea(), ATELIER);
  assert.equal(scrieri(s), 0);
});

test('câmpuri diferite, aici și în cont: se îmbină; în Z-ul sigur și parcare, câmp cu câmp', async () => {
  const baza = textMasina(MASINA_IMPLICITA);
  schimbaMasinaMea({ post: 'grblhal', aer: { zSigur: '5', parcare: 'punct', x: '-10', y: '20' } });
  const s = server(cu({ origine: 'centru', aer: { zSigur: '15', parcare: 'nu', x: '0', y: '0' } }), 4);
  const tinuta = { stare: { uid: 'ana', versiune: 2, baza, ciocnire: null } as StarePreferinte | null };
  assert.equal(await treceSetarile(dep(s, tinuta)), 'la-zi');
  const asteptat = cu({ post: 'grblhal', origine: 'centru', aer: { zSigur: '15', parcare: 'punct', x: '-10', y: '20' } });
  assert.deepEqual(masinaMea(), asteptat);
  assert.deepEqual(s.cereri.at(-1), { actiune: 'scrie', cheie: 'masina', vazuta: 4, json: textMasina(asteptat) });
});

test('ciocnirea: același Z sigur schimbat altfel; rămâne cel de aici, nu pleacă nimic; „Ia-le pe cele din cont”', async () => {
  const baza = textMasina(MASINA_IMPLICITA);
  schimbaMasinaMea({ aer: { ...MASINA_IMPLICITA.aer, zSigur: '8' }, post: 'fluidnc' });
  const cont = cu({ aer: { ...MASINA_IMPLICITA.aer, zSigur: '20' }, unitati: 'inch' });
  const s = server(cont, 6);
  const tinuta = { stare: { uid: 'ana', versiune: 5, baza, ciocnire: null } as StarePreferinte | null };
  assert.equal(await treceSetarile(dep(s, tinuta)), 'ciocnire');
  assert.deepEqual(masinaMea(), cu({ aer: { ...MASINA_IMPLICITA.aer, zSigur: '8' }, post: 'fluidnc', unitati: 'inch' }));
  assert.deepEqual(tinuta.stare?.ciocnire?.cai, [['aer', 'zSigur']]);
  assert.equal(scrieri(s), 0);
  assert.equal(rezolvaCiocnireaSetarilor(dep(s, tinuta), 'cont'), true);
  assert.deepEqual(masinaMea(), cu({ aer: { ...MASINA_IMPLICITA.aer, zSigur: '20' }, post: 'fluidnc', unitati: 'inch' }));
  assert.equal(await treceSetarile(dep(s, tinuta)), 'la-zi');
  assert.deepEqual(s.cereri.at(-1), { actiune: 'scrie', cheie: 'masina', vazuta: 6, json: textMasina(masinaMea()) });
});

test('un câmp stricat în cont ia implicita lui; unul necunoscut nu intră în depozit', async () => {
  const s = server();
  s.versiune = 2;
  s.json = JSON.stringify({ ...JSON.parse(textMasina(ATELIER)) as object, aer: { zSigur: '0', parcare: 'nu', x: '0', y: '0' }, viitor: 7 });
  const tinuta = { stare: null as StarePreferinte | null };
  assert.equal(await treceSetarile(dep(s, tinuta)), 'la-zi');
  assert.deepEqual(masinaMea(), { ...ATELIER, aer: MASINA_IMPLICITA.aer });
  assert.equal(ADAPTOR_MASINA.normal(null), textMasina(MASINA_IMPLICITA));
});
