/**
 * Felia 15.C↑a-1 (ADR 0370 §1–§2): proiectul filei, pe hârtie. Id-ul unui proiect, citirea lui la pornire (ancora, apoi
 * fila, apoi browserul, altfel proiectul de până acum) și numele blocării și al canalului fiecărui proiect. Depozitul
 * însuși (IndexedDB, Web Locks) se probează în browser: `test/e2e/proiecte.depozit.spec.ts`.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CHEIE_PROIECT, PROIECT_IMPLICIT, esteIdProiect, idDinAncora, numeBlocare, numeCanal, proiectulFilei, proiectulFileiAcum,
} from '../../src/app/proiectFila.ts';

const A = 'p0123456789ab';
const B = 'pfedcba987654';

test('proiectul de până acum își păstrează id-ul, blocarea și canalul: o filă rămasă pe aplicația veche lucrează cu el', () => {
  assert.equal(PROIECT_IMPLICIT, 'proiect');
  assert.equal(numeBlocare(PROIECT_IMPLICIT), 'cncvs2-proiect-scriitor');
  assert.equal(numeCanal(PROIECT_IMPLICIT), 'cncvs2-proiect');
  assert.equal(CHEIE_PROIECT, 'cncvs2.proiect');
});

test('un alt proiect are blocarea și canalul lui, cu id-ul în nume', () => {
  assert.equal(numeBlocare(A), `cncvs2-proiect-scriitor:${A}`);
  assert.equal(numeCanal(A), `cncvs2-proiect:${A}`);
  assert.notEqual(numeBlocare(A), numeBlocare(B));
  assert.notEqual(numeCanal(A), numeCanal(B));
  assert.notEqual(numeBlocare(A), numeBlocare(PROIECT_IMPLICIT));
});

test('id-ul unui proiect: „proiect”, sau p și 12 cifre hexa mici; nimic altceva', () => {
  for (const bun of ['proiect', A, B, 'p000000000000', 'pffffffffffff']) assert.equal(esteIdProiect(bun), true, bun);
  const rele: unknown[] = [
    '', 'p', 'proiect2', 'Proiect', ' proiect', 'proiect ', 'p0123456789a', 'p0123456789abc', 'P0123456789AB', 'p0123456789aG',
    'q0123456789ab', 'p0123456789a b', 'p0123456789AB', `x${A}`, `${A}0`, '__proto__', 'constructor', `${A}\n`, 42, null, undefined, {}, [A],
  ];
  for (const rau of rele) assert.equal(esteIdProiect(rau), false, JSON.stringify(rau));
});

test('ancora: doar „#proiect=<id>”, cu un id bun', () => {
  assert.equal(idDinAncora(`#proiect=${A}`), A);
  assert.equal(idDinAncora('#proiect=proiect'), 'proiect');
  for (const rea of ['', '#', '#proiect', '#proiect=', '#proiect=rau', `#proiect=${A}x`, `#Proiect=${A}`, `proiect=${A}`, `#proiect=${A}&x=1`,
    '#primeste-lucrare', '#biblioteca', '#biblioteca=trenulet', `#instaleaza=https://exemplu.ro/#proiect=${A}`, `##proiect=${A}`]) {
    assert.equal(idDinAncora(rea), null, rea);
  }
});

test('proiectul filei: ancora, apoi fila, apoi browserul, altfel proiectul de până acum', () => {
  assert.equal(proiectulFilei('', null, null), 'proiect');
  assert.equal(proiectulFilei('', null, A), A, 'ultimul deschis în browser');
  assert.equal(proiectulFilei('', B, A), B, 'fila își ține proiectul');
  assert.equal(proiectulFilei(`#proiect=${A}`, B, B), A, 'ancora câștigă');
  assert.equal(proiectulFilei('#proiect=proiect', B, A), 'proiect', 'și spre proiectul de până acum');
});

test('o valoare care nu e un id se sare, la fiecare treaptă', () => {
  assert.equal(proiectulFilei('#proiect=rau', B, A), B);
  assert.equal(proiectulFilei('#biblioteca', 'rau', A), A);
  assert.equal(proiectulFilei('#primeste-lucrare', '../x', '{"a":1}'), 'proiect');
  assert.equal(proiectulFilei('', '', ''), 'proiect');
});

type Memorie = { getItem: (k: string) => string | null; setItem: (k: string, v: string) => void };
const memorie = (valori: Record<string, string> = {}): Memorie & { valori: Record<string, string> } => ({
  valori,
  getItem: (k) => valori[k] ?? null,
  setItem: (k, v) => { valori[k] = v; },
});
const stricata: Memorie = {
  getItem: () => { throw new DOMException('refuzat', 'SecurityError'); },
  setItem: () => { throw new DOMException('plin', 'QuotaExceededError'); },
};

test('la pornire, fila își citește proiectul și îl ține minte: în filă și ca ultimul deschis în browser', () => {
  const fila = memorie(), browser = memorie({ [CHEIE_PROIECT]: B });
  assert.equal(proiectulFileiAcum({ ancora: `#proiect=${A}`, fila: () => fila, browser: () => browser }), A);
  assert.deepEqual(fila.valori, { [CHEIE_PROIECT]: A });
  assert.deepEqual(browser.valori, { [CHEIE_PROIECT]: A });
  // La reîncărcare, fără ancoră: fila își ține proiectul, chiar dacă între timp altă filă a deschis altul.
  browser.valori[CHEIE_PROIECT] = B;
  assert.equal(proiectulFileiAcum({ ancora: '', fila: () => fila, browser: () => browser }), A);
  assert.equal(browser.valori[CHEIE_PROIECT], A);
});

test('o filă nouă, fără ancoră, deschide ultimul proiect deschis în browser', () => {
  const fila = memorie(), browser = memorie({ [CHEIE_PROIECT]: B });
  assert.equal(proiectulFileiAcum({ ancora: '', fila: () => fila, browser: () => browser }), B);
  assert.deepEqual(fila.valori, { [CHEIE_PROIECT]: B });
});

test('un browser care nu dă memoria (fereastră privată, date blocate) nu oprește pornirea: proiectul de până acum, sau cel din ancoră', () => {
  const cade = (): Memorie => { throw new DOMException('refuzat', 'SecurityError'); };
  assert.equal(proiectulFileiAcum({ ancora: '', fila: cade, browser: cade }), 'proiect');
  assert.equal(proiectulFileiAcum({ ancora: `#proiect=${A}`, fila: () => stricata, browser: () => stricata }), A);
  // O memorie merge, cealaltă nu: cea care merge e folosită și scrisă.
  const fila = memorie({ [CHEIE_PROIECT]: B });
  assert.equal(proiectulFileiAcum({ ancora: '', fila: () => fila, browser: cade }), B);
});
