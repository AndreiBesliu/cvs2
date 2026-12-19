/**
 * Clipboardul aplicației (ADR 0254 §3, felia 28.2↑-1), pe hârtie: Copiază ține un fragment de document al pieselor alese,
 * Lipește îl trece prin ușa documentului curent și pune piese noi, independente. Copiat și lipit imediat, documentul iese
 * identic cu cel al lui Ctrl+D (deci și programul lui, octet cu octet). Un fragment stricat sau de altă versiune e refuzat,
 * fără nicio schimbare; Decupează se anulează într-un singur pas.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { documentNou, VERSIUNE_SCHEMA } from '../../src/model/document.ts';
import { anuleaza, istoricNou, type Istoric } from '../../src/model/jurnal.ts';
import { fragmentDin, plicDin } from '../../src/model/clipboard.ts';
import { jsonCanonic } from '../../src/model/jsonCanonic.ts';
import { creeazaRegistru, ruleaza, stare } from '../../src/ui/actiuni.ts';
import { ACTIUNI_DOCUMENT, type ContextDocument } from '../../src/ui/actiuniDocument.ts';
import '../../src/ui/actiuniDocumentCalcul.ts';
import { CHEIE_CLIPBOARD } from '../../src/app/clipboardTinut.ts';
import { adaugaMesaje } from '../../src/i18n/t.ts';
import { ro } from '../../src/i18n/mesaje.ro.ts';
import { en } from '../../src/i18n/mesaje.en.ts';

// Dicționarul de bază (marcajul din clipboardul sistemului e un text al lui): în aplicație vine înaintea primei randări.
adaugaMesaje({ ro, en });

// Un `localStorage` de probă (Node n-are unul): clipboardul aplicației stă acolo.
const depozit = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: { getItem: (k: string) => depozit.get(k) ?? null, setItem: (k: string, v: string) => { depozit.set(k, v); }, removeItem: (k: string) => { depozit.delete(k); } },
});

const R = creeazaRegistru(ACTIUNI_DOCUMENT, () => true);

/** Un document cu un dreptunghi și un cerc (e1, e2), adăugate prin registru, și selecția cerută. */
function context(sel: readonly string[], doarCitire = false): ContextDocument & { h: () => Istoric } {
  let h = istoricNou(documentNou({ latime: 300, inaltime: 200, grosime: 18 }));
  let s: readonly string[] = [];
  const baza: ContextDocument = { istoric: () => h, scrie: (nou) => { h = nou; }, selectie: () => s, selecteaza: (ids) => { s = ids; } };
  ruleaza(R, 'document.adauga-dreptunghi', baza);
  ruleaza(R, 'document.adauga-cerc', baza);
  s = sel;
  return { ...baza, doarCitire: () => doarCitire, h: () => h };
}

test('fragmentul: document întreg, de versiunea curentă, cu foaia de unde s-a copiat și doar instanțele alese, cu piesele lor', () => {
  const ctx = context(['e2']);
  const doc = ctx.h().doc;
  const idFoaie = doc.foi[0]?.id ?? '';
  const plic = fragmentDin(doc, idFoaie, new Set(['e2']));
  assert.ok(plic);
  assert.equal(plic.piese, 1);
  const f = JSON.parse(plic.fragment) as { schema: number; piese: Array<{ id: string }>; foi: Array<{ instante: Array<{ id: string }> }> };
  assert.equal(f.schema, VERSIUNE_SCHEMA);
  assert.deepEqual(f.piese.map((p) => p.id), ['e2']);
  assert.deepEqual(f.foi.map((x) => x.instante.map((i) => i.id)), [['e2']]);
  // Canonic: aceleași piese, aceiași octeți.
  assert.equal(plic.fragment, jsonCanonic(JSON.parse(plic.fragment)));
  assert.equal(fragmentDin(doc, idFoaie, new Set(['lipsa'])), null);
  assert.deepEqual(plicDin(JSON.stringify(plic)), plic);
  for (const rau of [null, 'nu e json', '[]', '{"v":2,"piese":1,"fragment":"{}"}', '{"v":1,"piese":1}', '{"__proto__":{"v":1}}']) assert.equal(plicDin(rau), null, String(rau));
});

test('copiat și lipit imediat, cu piesele ultimele pe foaie: documentul identic cu al lui Ctrl+D (deci programul, octet cu octet), cu aceeași selecție', () => {
  depozit.clear();
  const prin = context(['e2']);
  assert.deepEqual(ruleaza(R, 'document.copiaza', prin), { ok: true });
  assert.equal(prin.h().doc, prin.h().doc, 'Copiază nu schimbă documentul');
  assert.deepEqual(ruleaza(R, 'document.lipeste', prin), { ok: true });
  const dupa = context(['e2']);
  assert.deepEqual(ruleaza(R, 'document.duplica-selectia', dupa), { ok: true });
  assert.equal(jsonCanonic(prin.h().doc), jsonCanonic(dupa.h().doc));
  assert.deepEqual(prin.selectie(), dupa.selectie());
});

test('copiată o piesă din mijlocul foii, Lipește o pune la sfârșitul foii, iar Ctrl+D imediat după original: aceleași piese, alt loc în ordine', () => {
  depozit.clear();
  const prin = context(['e1']);
  ruleaza(R, 'document.copiaza', prin);
  assert.deepEqual(ruleaza(R, 'document.lipeste', prin), { ok: true });
  const dupa = context(['e1']);
  assert.deepEqual(ruleaza(R, 'document.duplica-selectia', dupa), { ok: true });
  const ordine = (c: typeof prin): string[] => c.h().doc.foi[0]?.instante.map((i) => i.id) ?? [];
  assert.notEqual(jsonCanonic(prin.h().doc), jsonCanonic(dupa.h().doc));
  // Lipește: e1, e2, copia; Ctrl+D: e1, copia, e2. Copia e aceeași (piesa, locul), doar ordinea pe foaie diferă.
  const copiaLipita = prin.selectie()[0] ?? '';
  const copiaDuplicata = dupa.selectie()[0] ?? '';
  assert.deepEqual(ordine(prin), ['e1', 'e2', copiaLipita]);
  assert.deepEqual(ordine(dupa), ['e1', copiaDuplicata, 'e2']);
  const fara = (c: typeof prin, id: string) => {
    const i = c.h().doc.foi[0]?.instante.find((x) => x.id === id);
    const pi = c.h().doc.piese.find((x) => x.id === i?.piesa);
    return jsonCanonic({ x: i?.x, y: i?.y, rotire: i?.rotire, radacina: pi?.radacina });
  };
  assert.equal(fara(prin, copiaLipita), fara(dupa, copiaDuplicata));
});

test('Copiază: dacă browserul nu ține plicul (stocarea plină), refuză cu motivul lui, iar plicul vechi pleacă: Lipește nu pune piesele de dinainte', () => {
  depozit.clear();
  const ctx = context(['e2']);
  assert.deepEqual(ruleaza(R, 'document.copiaza', ctx), { ok: true });
  const vechi = depozit.get(CHEIE_CLIPBOARD);
  assert.ok(vechi);
  const ls = globalThis.localStorage;
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { ...ls, setItem: () => { throw new DOMException('plin', 'QuotaExceededError'); } },
  });
  try {
    ctx.selecteaza(['e1']);
    assert.deepEqual(ruleaza(R, 'document.copiaza', ctx), { ok: false, motiv: 'motiv.clipboard-netinut' });
    assert.equal(depozit.get(CHEIE_CLIPBOARD), undefined, 'plicul vechi nu mai rămâne');
    assert.deepEqual(stare(R, 'document.lipeste', ctx), { ok: false, motiv: 'motiv.clipboard-gol' });
    const inainte = ctx.h();
    assert.deepEqual(ruleaza(R, 'document.decupeaza', ctx), { ok: false, motiv: 'motiv.clipboard-netinut' });
    assert.equal(ctx.h(), inainte, 'Decupează nu șterge nimic dacă plicul nu s-a ținut');
  } finally {
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: ls });
  }
});

test('Lipește pe loc păstrează coordonatele; lipit în alt document, piesele vin independente, chiar dintr-o piesă pusă de două ori', () => {
  depozit.clear();
  const sursa = context(['e1', 'e2']);
  ruleaza(R, 'document.copiaza', sursa);
  const tinta = context([]);
  const inainte = tinta.h().doc.foi[0]?.instante.length ?? 0;
  assert.deepEqual(ruleaza(R, 'document.lipeste-pe-loc', tinta), { ok: true });
  const foaie = tinta.h().doc.foi[0];
  const noi = foaie?.instante.slice(inainte) ?? [];
  const vechi = sursa.h().doc.foi[0]?.instante ?? [];
  assert.deepEqual(noi.map((i) => [i.x, i.y]), vechi.map((i) => [i.x, i.y]));
  assert.deepEqual(tinta.selectie(), noi.map((i) => i.id));
  // Fiecare instanță lipită are piesa ei, nouă.
  assert.equal(new Set(noi.map((i) => i.piesa)).size, noi.length);
  for (const i of noi) assert.equal(i.piesa, i.id);
});

test('un fragment stricat sau de altă versiune e refuzat, cu motivul lui, fără nicio schimbare; clipboardul gol, la fel', () => {
  const ctx = context([]);
  const inainte = ctx.h();
  depozit.clear();
  assert.deepEqual(stare(R, 'document.lipeste', ctx), { ok: false, motiv: 'motiv.clipboard-gol' });
  depozit.set(CHEIE_CLIPBOARD, JSON.stringify({ v: 1, piese: 1, fragment: '{"schema":' }));
  assert.deepEqual(ruleaza(R, 'document.lipeste', ctx), { ok: false, motiv: 'motiv.clipboard-stricat' });
  depozit.set(CHEIE_CLIPBOARD, JSON.stringify({ v: 1, piese: 1, fragment: JSON.stringify({ schema: VERSIUNE_SCHEMA, rev: 0, piese: [{ id: 'x' }], foi: [] }) }));
  assert.deepEqual(ruleaza(R, 'document.lipeste', ctx), { ok: false, motiv: 'motiv.clipboard-stricat' });
  depozit.set(CHEIE_CLIPBOARD, JSON.stringify({ v: 1, piese: 1, fragment: JSON.stringify({ schema: VERSIUNE_SCHEMA + 1, rev: 0, piese: [], foi: [] }) }));
  assert.deepEqual(ruleaza(R, 'document.lipeste', ctx), { ok: false, motiv: 'motiv.clipboard-mai-noua' });
  depozit.set(CHEIE_CLIPBOARD, JSON.stringify({ v: 1, piese: 1, fragment: JSON.stringify({ schema: 1, rev: 0, piese: [], foi: [] }) }));
  assert.deepEqual(ruleaza(R, 'document.lipeste', ctx), { ok: false, motiv: 'motiv.clipboard-versiune' });
  assert.equal(ctx.h(), inainte);
});

test('Decupează: ține piesele și le șterge, într-un singur pas de anulare; doar citind, refuzat, dar Copiază merge', () => {
  depozit.clear();
  const ctx = context(['e1']);
  const inainte = ctx.h().doc;
  assert.deepEqual(ruleaza(R, 'document.decupeaza', ctx), { ok: true });
  assert.deepEqual(ctx.h().doc.foi[0]?.instante.map((i) => i.id), ['e2']);
  assert.deepEqual(ctx.selectie(), []);
  assert.equal(anuleaza(ctx.h()).doc.foi[0]?.instante.length, inainte.foi[0]?.instante.length);
  assert.equal(jsonCanonic(anuleaza(ctx.h()).doc.piese), jsonCanonic(inainte.piese));
  assert.ok(plicDin(depozit.get(CHEIE_CLIPBOARD) ?? null));
  // Cu două piese, tot un singur pas: un Ctrl+Z le întoarce pe amândouă.
  const doua = context(['e1', 'e2']);
  assert.deepEqual(ruleaza(R, 'document.decupeaza', doua), { ok: true });
  assert.deepEqual(doua.h().doc.foi[0]?.instante.length, 0);
  const intors = anuleaza(doua.h()).doc;
  assert.equal(jsonCanonic({ foi: intors.foi, piese: intors.piese }), jsonCanonic({ foi: inainte.foi, piese: inainte.piese }));
  const citit = context(['e1'], true);
  assert.deepEqual(stare(R, 'document.decupeaza', citit), { ok: false, motiv: 'motiv.doar-citire' });
  assert.deepEqual(stare(R, 'document.lipeste', citit), { ok: false, motiv: 'motiv.doar-citire' });
  assert.deepEqual(ruleaza(R, 'document.copiaza', citit), { ok: true });
});
