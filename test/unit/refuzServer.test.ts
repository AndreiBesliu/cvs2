import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './limbi.ts';
import { refuzAbonament } from '../../src/app/refuzAbonament.ts';
import { refuzProiecte } from '../../src/app/refuzProiecte.ts';
import { enAbonament } from '../../src/i18n/abonament.en.ts';
import { roAbonament } from '../../src/i18n/abonament.ro.ts';
import { enProiecte } from '../../src/i18n/proiecte.en.ts';
import { roProiecte } from '../../src/i18n/proiecte.ro.ts';
import { adaugaMesaje, schimbaLimba, t } from '../../src/i18n/t.ts';
import type { TextRefuz } from '../../src/app/refuzProiecte.ts';
import type { RefuzAbonament, RefuzProiecte } from '../../shared/refuzuri.ts';

/**
 * Refuzurile serverului în limba omului (felia 3.Bw-4, ADR 0156): serverul trimite un cod în `details`, iar aplicația alege
 * textul. Mesajul serverului e în română, deci în interfața în engleză nu are ce căuta; un cod necunoscut (un server mai
 * nou) primește un mesaj general; o eroare care nu vine de la server rămâne a locului ei (`null`).
 */

adaugaMesaje({ ro: roAbonament, en: enAbonament });
adaugaMesaje({ ro: roProiecte, en: enProiecte });

const RO = /[ăâîșț]/i;
const mb = (o: number): string => `${o / 1024 / 1024} MB`;
const eroare = (code: string, details?: unknown): Error => Object.assign(new Error('cel mult 60 salvări în cont pe oră; încearcă din nou mai târziu'), { code, details });

const text = (r: TextRefuz | { readonly cheie: TextRefuz['cheie'] } | null): string | null => (r === null ? null : t(r.cheie, 'val' in r ? r.val : undefined));

const PROIECTE: readonly RefuzProiecte[] = [
  'cont-neconfirmat', 'fara-drept', 'plin-spatiu', 'plin-numar', 'prea-des', 'in-cos', 'doar-din-cos', 'intrerupta', 'fisier-stricat', 'lipsa-din-cont',
  'prea-multe-parti',
];
const ABONAMENT: readonly RefuzAbonament[] = ['fara-abonament', 'email-neconfirmat', 'cont-neconfirmat', 'nivel-indisponibil', 'plata-indisponibila', 'alta-fereastra'];

for (const limba of ['ro', 'en'] as const) {
  test(`fiecare cod are textul lui, fără mesajul serverului (${limba})`, () => {
    schimbaLimba(limba);
    const texte = new Set<string>();
    for (const refuz of PROIECTE) {
      const s = text(refuzProiecte(eroare('functions/failed-precondition', { refuz, folosit: 12 * 1024 * 1024, spatiu: 10 * 1024 * 1024, maxim: 60 }), 'Raft', mb))!;
      assert.ok(s.length > 0 && !s.includes('{') && !s.includes('salvări în cont pe oră;'), `${refuz}: ${s}`);
      if (limba === 'en') assert.ok(!RO.test(s), `${refuz}: ${s}`);
      assert.notEqual(s, t('proiecte.cont.refuz.necunoscut'), refuz);
      texte.add(s);
    }
    assert.equal(texte.size, PROIECTE.length);
    for (const refuz of ABONAMENT) {
      const s = text(refuzAbonament(eroare('functions/failed-precondition', { refuz })))!;
      assert.ok(s.length > 0 && !s.includes('salvări'), `${refuz}: ${s}`);
      if (limba === 'en') assert.ok(!RO.test(s), `${refuz}: ${s}`);
    }
  });
}

test('codurile poartă datele lor: spațiul, plafonul, numele', () => {
  schimbaLimba('en');
  assert.match(text(refuzProiecte(eroare('functions/resource-exhausted', { refuz: 'plin-spatiu', folosit: 12 * 1024 * 1024, spatiu: 10 * 1024 * 1024 }), '', mb))!, /12 MB.*10 MB/);
  assert.match(text(refuzProiecte(eroare('functions/resource-exhausted', { refuz: 'prea-des', maxim: 60 }), '', mb))!, /60/);
  assert.match(text(refuzProiecte(eroare('functions/failed-precondition', { refuz: 'in-cos' }), 'Raft', mb))!, /Raft/);
});

test('un cod necunoscut ori fără cod primește mesajul general; o eroare care nu vine de la server rămâne a locului ei', () => {
  schimbaLimba('en');
  const general = t('proiecte.cont.refuz.necunoscut');
  assert.equal(text(refuzProiecte(eroare('functions/failed-precondition', { refuz: 'cod-de-maine' }), '', mb)), general);
  assert.equal(text(refuzProiecte(eroare('functions/failed-precondition', { refuz: 'constructor' }), '', mb)), general);
  assert.equal(text(refuzProiecte(eroare('functions/resource-exhausted'), '', mb)), general);
  assert.equal(text(refuzProiecte(eroare('functions/internal', 'un text'), '', mb)), general);
  assert.equal(text(refuzAbonament(eroare('functions/invalid-argument'))), t('abonament.refuz.necunoscut'));
  // Legătura: codul Firebase, fără detalii.
  assert.equal(text(refuzProiecte(eroare('functions/unavailable'), '', mb)), t('proiecte.cont.refuz.retea'));
  // Serverul agățat (504) nu e lipsa internetului (felia 3.Bw-13).
  assert.equal(text(refuzProiecte(eroare('functions/deadline-exceeded'), '', mb)), t('proiecte.cont.refuz.lent'));
  assert.notEqual(t('proiecte.cont.refuz.lent'), t('proiecte.cont.refuz.retea'));
  // Cu un refuz cunoscut în detalii, codul lui câștigă: `preaTarziu` și urcarea expirată spun „pornește-o din nou”.
  assert.equal(text(refuzProiecte(eroare('functions/deadline-exceeded', { refuz: 'intrerupta' }), '', mb)), t('proiecte.cont.refuz.intrerupta'));
  assert.equal(text(refuzAbonament(eroare('functions/unavailable'))), t('abonament.offline'));
  // Cele ale aplicației (contul schimbat, instanța fără cont).
  assert.equal(text(refuzProiecte(eroare('cont/altul'), '', mb)), t('proiecte.cont.refuz.altul'));
  assert.equal(text(refuzAbonament(eroare('cont/altul'))), t('abonament.refuz.altul'));
  // Instanța fără conturi nu e o problemă de internet.
  assert.equal(text(refuzAbonament(eroare('cont/indisponibil'))), t('abonament.refuz.instanta'));
  assert.equal(text(refuzProiecte(eroare('cont/indisponibil'), '', mb)), t('proiecte.cont.refuz.instanta'));
  // `internal` vine și dintr-o legătură căzută: textul general nu dă vina pe cont.
  for (const l of ['ro', 'en'] as const) {
    schimbaLimba(l);
    assert.doesNotMatch(text(refuzProiecte(eroare('functions/internal'), '', mb))!, /refuz|refused/i);
    assert.doesNotMatch(text(refuzAbonament(eroare('functions/internal')))!, /refuz|refused/i);
  }
  schimbaLimba('en');
  assert.equal(refuzProiecte(new Error('IndexedDB'), '', mb), null);
  // O eroare a browserului are și ea `code` (numeric): tot a locului ei.
  assert.equal(refuzProiecte(new DOMException('plin', 'QuotaExceededError'), '', mb), null);
  assert.equal(refuzAbonament(new DOMException('x', 'NotFoundError')), null);
  assert.equal(refuzAbonament(new Error('x')), null);
});

test('termenul clientului la trimitere și la încheiere e peste al serverului (altfel omul vede „Contul n-a răspuns la timp”, iar serverul scrie mai departe)', () => {
  const server = Number(/export const proiecte = onCall\(\s*\{[^}]*timeoutSeconds: (\d+)/.exec(readFileSync('functions/src/index.ts', 'utf8'))![1]) * 1000;
  const client = /apeleazaProiectele[\s\S]*?timeout: cerere\.actiune === 'incheie' \|\| cerere\.actiune === 'trimite' \? ([\d_]+) :/.exec(readFileSync('src/cloud/contEditor.ts', 'utf8'));
  assert.ok(client, 'trimiterea și încheierea au termenul lung');
  assert.ok(Number(client[1]!.replaceAll('_', '')) >= server + 10_000, client[1]!);
});

test('o instanță fără conturi nu se spune „fără internet”', () => {
  const panou = readFileSync('src/app/PanouAbonament.tsx', 'utf8');
  assert.match(panou, /if \(config === null\) return Promise\.reject\(new Error\(t\('abonament\.refuz\.instanta'\)\)\)/);
  schimbaLimba('ro');
  assert.match(t('abonament.refuz.instanta'), /această instanță/);
  assert.match(t('proiecte.cont.refuz.instanta'), /această instanță/);
  assert.match(t('proiecte.cont.refuz.necunoscut'), /reîncarcă pagina/);
  assert.match(t('abonament.refuz.necunoscut'), /reîncarcă pagina/);
});
