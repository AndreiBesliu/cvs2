/**
 * „Mașina mea” (ADR 0295, felia 28.9↑a): alegerile ferestrei exportului ținute în browser (`cncvs2.masina`), pentru toate
 * proiectele: postul, unitățile, schimbarea sculei, originea XY0, Z0, Z-ul sigur și parcarea, supracursa cu bifa ei și `$$`-ul
 * lipit. Citirea merge câmp cu câmp: un câmp stricat ia implicita lui, nu le strică pe celelalte; o schimbare ține doar o
 * valoare bună, iar una greșită lasă valoarea de dinainte.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CHEI_PREFERINTE, cererePreferinteDin, jsonPreferinteBun, octetiPreferinte, OCTETI_PREFERINTE,
  type CererePreferinte, type RaspunsCitestePreferinte, type RaspunsScriePreferinte,
} from '../../shared/preferinte.ts';
import {
  CHEIE_MASINA, cuCampurileSchimbate, cuSchimbare, LUNGIME_SETARI_MASINA, MASINA_IMPLICITA, masinaDin, masinaMea, schimbaMasinaMea,
  textMasina, type AerMasina, type MasinaMea,
} from '../../src/app/masinaMea.ts';
import {
  ADAPTOR_MASINA, rezolvaCiocnireaSetarilor, treceSetarile, type DepPreferinte, type StarePreferinte,
} from '../../src/app/preferinteSincronizare.ts';

const ATELIER: MasinaMea = {
  post: 'grblhal', unitati: 'inch', strategie: 'fisiere-separate', origine: 'centru', z0: 'jos',
  aer: { zSigur: '12,5', parcare: 'punct', x: '-10', y: '250,5' }, supracursa: '0,3', prinFoaie: false,
  setari: '$110=3000.000\n$111=3000.000\n$112=600.000', drumScurt: false,
};

test('implicitele sunt fereastra de azi: GRBL 1.1, mm, stânga-jos, sus, Z sigur 5, fără parcare, fără supracursă', () => {
  assert.equal(CHEIE_MASINA, 'cncvs2.masina');
  assert.deepEqual(MASINA_IMPLICITA, {
    post: 'grbl-11', unitati: 'mm', strategie: null, origine: 'stanga-jos', z0: 'sus',
    aer: { zSigur: '5', parcare: 'nu', x: '0', y: '0' }, supracursa: '0', prinFoaie: true, setari: '', drumScurt: true,
  });
  // Nimic ținut (prima pornire, stocarea goală): implicitele.
  assert.deepEqual(masinaDin(null), MASINA_IMPLICITA);
});

test('dus-întors: ce se scrie se citește înapoi la fel, cu versiunea în text', () => {
  const t = textMasina(ATELIER);
  assert.equal((JSON.parse(t) as { v: unknown }).v, 1);
  assert.deepEqual(masinaDin(t), ATELIER);
});

test('un text stricat, altă versiune sau altceva decât un obiect dau implicitele', () => {
  for (const t of ['{', '', 'null', '[]', '"grbl-11"', '7', JSON.stringify({ ...ATELIER, v: 2 }), JSON.stringify({ ...ATELIER })]) {
    assert.deepEqual(masinaDin(t), MASINA_IMPLICITA, t.slice(0, 40));
  }
});

test('câmp cu câmp: unul stricat ia implicita lui, celelalte rămân', () => {
  const cu = (x: Record<string, unknown>): MasinaMea => masinaDin(JSON.stringify({ v: 1, ...ATELIER, ...x }));
  const fara = <K extends keyof MasinaMea>(k: K): MasinaMea => ({ ...ATELIER, [k]: MASINA_IMPLICITA[k] });
  assert.deepEqual(cu({ post: 'Mach 3; rm -rf' }), fara('post'));
  assert.deepEqual(cu({ post: 42 }), fara('post'));
  assert.deepEqual(cu({ unitati: 'cm' }), fara('unitati'));
  assert.deepEqual(cu({ strategie: 'm7' }), fara('strategie'));
  assert.deepEqual(cu({ origine: 'mijloc' }), fara('origine'));
  assert.deepEqual(cu({ z0: 'masa' }), fara('z0'));
  assert.deepEqual(cu({ supracursa: '2,5' }), fara('supracursa'));
  assert.deepEqual(cu({ supracursa: '-1' }), fara('supracursa'));
  assert.deepEqual(cu({ supracursa: 0.3 }), fara('supracursa'));
  // Drumul cel mai scurt (ADR 0297, S1; felia 28.9↑s-1): doar o bifă.
  assert.deepEqual(cu({ drumScurt: 'da' }), fara('drumScurt'));
  assert.deepEqual(cu({ drumScurt: 1 }), fara('drumScurt'));
  assert.deepEqual(cu({ prinFoaie: 'nu' }), fara('prinFoaie'));
  assert.deepEqual(cu({ setari: 5 }), fara('setari'));
  assert.deepEqual(cu({ setari: 'x'.repeat(LUNGIME_SETARI_MASINA + 1) }), fara('setari'));
  // Aerul se ține întreg: un Z sigur în afara marginilor (1–100) sau un punct de parcare de necitit îl dau pe cel implicit.
  assert.deepEqual(cu({ aer: { ...ATELIER.aer, zSigur: '0,5' } }), fara('aer'));
  assert.deepEqual(cu({ aer: { ...ATELIER.aer, zSigur: '101' } }), fara('aer'));
  assert.deepEqual(cu({ aer: { ...ATELIER.aer, x: '-10500' } }), fara('aer'));
  assert.deepEqual(cu({ aer: { ...ATELIER.aer, y: 'abc' } }), fara('aer'));
  assert.deepEqual(cu({ aer: { ...ATELIER.aer, parcare: 'masa' } }), fara('aer'));
  assert.deepEqual(cu({ aer: 'sus' }), fara('aer'));
  // Fără punct ales, X și Y nu se judecă (fereastra nu le arată), dar rămân texte.
  assert.deepEqual(cu({ aer: { zSigur: '7', parcare: 'origine', x: 'abc', y: '' } }), { ...ATELIER, aer: { zSigur: '7', parcare: 'origine', x: 'abc', y: '' } });
  assert.deepEqual(cu({ aer: { zSigur: '7', parcare: 'nu', x: 3, y: '' } }), fara('aer'));
  // Strategia lipsă e cea a postului (null), ca în fereastră.
  assert.deepEqual(cu({ strategie: null }), fara('strategie'));
  // Marginile bune trec: supracursa 0 și 2, Z sigur 1 și 100, parcarea ±10 000.
  assert.deepEqual(cu({ supracursa: '2' }).supracursa, '2');
  assert.deepEqual(cu({ supracursa: '0' }).supracursa, '0');
  assert.deepEqual(cu({ aer: { zSigur: '1', parcare: 'punct', x: '-10000', y: '10000' } }).aer, { zSigur: '1', parcare: 'punct', x: '-10000', y: '10000' });
  assert.deepEqual(cu({ aer: { ...ATELIER.aer, zSigur: '100' } }).aer.zSigur, '100');
});

test('o schimbare ține doar valorile bune; una greșită lasă valoarea de dinainte', () => {
  const m = cuSchimbare(MASINA_IMPLICITA, { origine: 'centru', supracursa: '0,5' });
  assert.equal(m.origine, 'centru');
  assert.equal(m.supracursa, '0,5');
  assert.equal(m.post, 'grbl-11');
  // Un text încă greșit (în timp ce omul scrie) nu se ține.
  assert.equal(cuSchimbare(m, { supracursa: '' }).supracursa, '0,5');
  assert.equal(cuSchimbare(m, { supracursa: '3' }).supracursa, '0,5');
  assert.deepEqual(cuSchimbare(m, { aer: { zSigur: '', parcare: 'nu', x: '0', y: '0' } }).aer, MASINA_IMPLICITA.aer);
  // O schimbare bună lângă una greșită: cea bună se ține.
  const n = cuSchimbare(m, { z0: 'jos', supracursa: 'abc' });
  assert.equal(n.z0, 'jos');
  assert.equal(n.supracursa, '0,5');
  // Fără nicio valoare bună nouă, același obiect (ascultătorii nu se trezesc degeaba).
  assert.equal(cuSchimbare(m, { supracursa: 'abc' }), m);
  assert.equal(cuSchimbare(m, { origine: 'centru' }), m);
  // `$$` se ține cum e lipit, cu golul lui (și gol, la „scoate”), până la marginea de lungime.
  assert.equal(cuSchimbare(m, { setari: ' $110=3000 \n' }).setari, ' $110=3000 \n');
  assert.equal(cuSchimbare(cuSchimbare(m, { setari: '$110=3000' }), { setari: '' }).setari, '');
  assert.equal(cuSchimbare(m, { setari: 'x'.repeat(LUNGIME_SETARI_MASINA + 1) }).setari, '');
  // Toate deodată: mașina atelierului.
  assert.deepEqual(cuSchimbare(MASINA_IMPLICITA, ATELIER), ATELIER);
});

test('lista posturilor din Setări are aceleași id-uri și nume, în aceeași ordine, ca fereastra exportului', async () => {
  const { POSTURI_MASINA } = await import('../../src/app/masinaMea.ts');
  const { POSTURI_EXPORT } = await import('../../src/ui/actiuniExportTipuri.ts');
  assert.deepEqual(POSTURI_MASINA.map(([id, nume]) => [id, nume]), POSTURI_EXPORT.map((p) => [p.id, p.nume]));
});

test('implicitele: `eMasinaImplicita` le recunoaște câmp cu câmp (Setări oprește „Înapoi la implicite” pe ele)', async () => {
  const { eMasinaImplicita } = await import('../../src/app/masinaMea.ts');
  assert.ok(eMasinaImplicita(MASINA_IMPLICITA));
  assert.ok(eMasinaImplicita(masinaDin(textMasina(MASINA_IMPLICITA))));
  for (const k of Object.keys(ATELIER) as (keyof MasinaMea)[]) {
    assert.ok(!eMasinaImplicita({ ...MASINA_IMPLICITA, [k]: ATELIER[k] }), k);
  }
});

/*
 * „Mașina mea” în cont (felia 28.9↑e, alegerea 3b): cheia `masina` a callable-ului `preferinte`, cu plafonul ei (`$$`-ul ținut
 * poate avea 20 000 de caractere), și trecerea prin cont a depozitului mașinii, pe un server închipuit: primul calculator urcă
 * valorile lui în contul gol; al doilea, cu implicitele, le primește; schimbările pe câmpuri diferite se îmbină (și în Z-ul sigur
 * și parcare, câmp cu câmp); aceeași valoare schimbată altfel e o ciocnire, fără nicio scriere până alege omul; un câmp stricat
 * în cont ia implicita lui. (În acest fișier, nu într-unul nou: un fișier nou mută împărțirea probelor pe feliile nivelului
 * rapid, `--test-shard` după poziție.)
 */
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

test('fereastra deschisă (felia 28.9↑e-2): o schimbare a ei scrie doar câmpul schimbat, peste valorile de acum', () => {
  // Fereastra a pornit cu parcarea „nu”; între timp, altă filă (sau contul) a pus „origine”; omul scrie Z sigur 6 în fereastră.
  const deschisa: AerMasina = { zSigur: '5', parcare: 'nu', x: '0', y: '0' };
  const acum: AerMasina = { zSigur: '5', parcare: 'origine', x: '0', y: '0' };
  const scrisa: AerMasina = { ...deschisa, zSigur: '6' };
  assert.deepEqual(cuCampurileSchimbate(acum, deschisa, scrisa), { zSigur: '6', parcare: 'origine', x: '0', y: '0' });
  // Fără nicio schimbare, chiar obiectul de bază.
  assert.equal(cuCampurileSchimbate(acum, deschisa, deschisa), acum);
  // Și pe „Mașina mea” întreagă: un câmp-obiect schimbat se ia întreg din „la”.
  const m: MasinaMea = { ...MASINA_IMPLICITA, origine: 'centru' };
  assert.deepEqual(cuCampurileSchimbate(m, MASINA_IMPLICITA, { ...MASINA_IMPLICITA, supracursa: '2' }), { ...m, supracursa: '2' });
});

test('fereastra deschisă urmează depozitul: câmpurile schimbate acolo, peste ce arată ea (și peste un text încă greșit al ei)', () => {
  // Omul scrie în Z sigur (încă gol, deci neținut); din altă filă vine parcarea „punct”, cu X și Y.
  const arata: AerMasina = { zSigur: '', parcare: 'nu', x: '0', y: '0' };
  const vechi: AerMasina = { zSigur: '5', parcare: 'nu', x: '0', y: '0' };
  const nou: AerMasina = { zSigur: '5', parcare: 'punct', x: '10', y: '20' };
  assert.deepEqual(cuCampurileSchimbate(arata, vechi, nou), { zSigur: '', parcare: 'punct', x: '10', y: '20' });
  // Propria scriere a ferestrei (Z sigur 6, ținut): ce arată rămâne același obiect.
  const scris: AerMasina = { ...vechi, zSigur: '6' };
  assert.equal(cuCampurileSchimbate(scris, vechi, scris), scris);
});

test('în cont, contractul: cheia `masina`, cu plafonul ei, în care încape orice „Mașină mea” bună; al cotelor rămâne', () => {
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

test('în cont, primul calculator: valorile de aici urcă în contul gol, cu versiunea văzută 0; a doua trecere nu mai scrie', async () => {
  schimbaMasinaMea(MASINA_IMPLICITA);
  schimbaMasinaMea(ATELIER);
  const s = server(), tinuta = { stare: null as StarePreferinte | null };
  assert.equal(await treceSetarile(dep(s, tinuta)), 'la-zi');
  assert.deepEqual(s.cereri.at(-1), { actiune: 'scrie', cheie: 'masina', vazuta: 0, json: textMasina(ATELIER) });
  assert.deepEqual(tinuta.stare, { uid: 'ana', versiune: 1, baza: textMasina(ATELIER), ciocnire: null });
  assert.equal(await treceSetarile(dep(s, tinuta)), 'la-zi');
  assert.equal(scrieri(s), 1);
});

test('în cont, implicitele și contul gol: nimic de scris', async () => {
  schimbaMasinaMea(MASINA_IMPLICITA);
  const s = server(), tinuta = { stare: null as StarePreferinte | null };
  assert.equal(await treceSetarile(dep(s, tinuta)), 'la-zi');
  assert.equal(scrieri(s), 0);
});

test('în cont, al doilea calculator, cu implicitele: primește mașina din cont, în depozit, fără să scrie', async () => {
  schimbaMasinaMea(MASINA_IMPLICITA);
  const s = server(ATELIER, 3), tinuta = { stare: null as StarePreferinte | null };
  assert.equal(await treceSetarile(dep(s, tinuta)), 'la-zi');
  assert.deepEqual(masinaMea(), ATELIER);
  assert.equal(scrieri(s), 0);
});

test('în cont, câmpuri diferite, aici și în cont: se îmbină; în Z-ul sigur și parcare, câmp cu câmp', async () => {
  schimbaMasinaMea(MASINA_IMPLICITA);
  const baza = textMasina(MASINA_IMPLICITA);
  schimbaMasinaMea({ post: 'grblhal', aer: { zSigur: '5', parcare: 'punct', x: '-10', y: '20' } });
  const s = server(cu({ origine: 'centru', aer: { zSigur: '15', parcare: 'nu', x: '0', y: '0' } }), 4);
  const tinuta = { stare: { uid: 'ana', versiune: 2, baza, ciocnire: null } as StarePreferinte | null };
  assert.equal(await treceSetarile(dep(s, tinuta)), 'la-zi');
  const asteptat = cu({ post: 'grblhal', origine: 'centru', aer: { zSigur: '15', parcare: 'punct', x: '-10', y: '20' } });
  assert.deepEqual(masinaMea(), asteptat);
  assert.deepEqual(s.cereri.at(-1), { actiune: 'scrie', cheie: 'masina', vazuta: 4, json: textMasina(asteptat) });
});

test('în cont, ciocnirea: același Z sigur schimbat altfel; rămâne cel de aici, nu pleacă nimic; „Ia-le pe cele din cont”', async () => {
  schimbaMasinaMea(MASINA_IMPLICITA);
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

test('în cont, un câmp stricat în cont ia implicita lui; unul necunoscut nu intră în depozit', async () => {
  schimbaMasinaMea(MASINA_IMPLICITA);
  const s = server();
  s.versiune = 2;
  s.json = JSON.stringify({ ...JSON.parse(textMasina(ATELIER)) as object, aer: { zSigur: '0', parcare: 'nu', x: '0', y: '0' }, viitor: 7 });
  const tinuta = { stare: null as StarePreferinte | null };
  assert.equal(await treceSetarile(dep(s, tinuta)), 'la-zi');
  assert.deepEqual(masinaMea(), { ...ATELIER, aer: MASINA_IMPLICITA.aer });
  assert.equal(ADAPTOR_MASINA.normal(null), textMasina(MASINA_IMPLICITA));
});

test('drumul cel mai scurt (ADR 0297, S1): un depozit de dinainte, fără el, îl primește pornit; oprit se ține oprit', () => {
  const { drumScurt: _d, ...vechi } = ATELIER;
  void _d;
  assert.equal(masinaDin(JSON.stringify({ v: 1, ...vechi })).drumScurt, true);
  assert.equal(masinaDin(textMasina(ATELIER)).drumScurt, false);
  assert.equal(cuSchimbare(MASINA_IMPLICITA, { drumScurt: false }).drumScurt, false);
});
