import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Abonament } from '../../shared/abonamente.ts';
import type { NivelAfisat, RaspunsCatalogCont } from '../../shared/abonamentCont.ts';
import type { Drept } from '../../shared/conturi.ts';
import { abonamentPlatit, alegerea, dataText, dreptInUrma, liniaPlanului, pretText } from '../../src/app/abonamentPanou.ts';
import { adresaFaraIntoarcere, intoarcereDinAdresa } from '../../src/app/intoarcereAbonament.ts';
import { enAbonament } from '../../src/i18n/abonament.en.ts';
import { roAbonament } from '../../src/i18n/abonament.ro.ts';
import { adaugaMesaje } from '../../src/i18n/t.ts';

/**
 * Panoul „Abonamentul” (ADR 0400 §D, felia 29.A↑e), pe hârtie: prețul în euro în limba omului, linia planului de acum (proba,
 * abonamentul cu reînnoirea, anularea la capăt, plata eșuată cu grația, oprit, încheiat; personalul și contul dezactivat
 * înaintea abonamentului, ca pe server) și ce se poate apăsa (plata vine în curând, un abonament viu merge în portal).
 */

adaugaMesaje({ ro: roAbonament, en: enAbonament });

const ZI = 86_400_000;
const ACUM = Date.UTC(2026, 11, 8, 12, 0);
const NIVELURI: readonly NivelAfisat[] = [
  { id: 'hobby', nume: { ro: 'Hobby', en: 'Hobby' }, descriere: { ro: '', en: '' }, capabilitati: ['desen'], ordine: 1, preturi: { luna: 999, an: 9999 } },
  { id: 'pro', nume: { ro: 'Pro', en: 'Pro' }, descriere: { ro: '', en: '' }, capabilitati: ['desen', 'cloud'], ordine: 2, preturi: { luna: 1999, an: 19900 } },
];
const drept = (plan: Drept['plan'], o: Partial<Drept> = {}): Drept => ({
  plan, capabilitati: [], pana: null, calculatLa: ACUM - ZI, zileOffline: 7, ...o,
});
const ab = (o: Partial<Abonament> = {}): Abonament => ({
  nivel: 'pro', perioada: 'an', stare: 'active', perioadaDe: ACUM - 30 * ZI, perioadaPana: Date.UTC(2027, 0, 15, 12), anulatLaCapat: false, ...o,
});
const raspuns = (o: Partial<RaspunsCatalogCont> = {}): RaspunsCatalogCont => ({ ok: true, niveluri: NIVELURI, plata: 'test', abonament: null, portal: false, ...o });

test('prețul: cenții în euro, cu virgula și € după în română, cu € înainte în engleză; fără zecimale când nu sunt', () => {
  assert.equal(pretText(999, 'ro'), '9,99 €');
  assert.equal(pretText(19900, 'ro'), '199 €');
  assert.equal(pretText(905, 'ro'), '9,05 €');
  assert.equal(pretText(999, 'en'), '€9.99');
  assert.equal(pretText(19900, 'en'), '€199');
});

test('data: ziua, luna în cuvinte, anul, în ora României', () => {
  assert.equal(dataText(Date.UTC(2027, 0, 15, 12), 'ro'), '15 ianuarie 2027');
  assert.equal(dataText(Date.UTC(2027, 0, 15, 12), 'en'), '15 January 2027');
  // 23:30 UTC pe 31 decembrie e deja 1 ianuarie la București.
  assert.equal(dataText(Date.UTC(2026, 11, 31, 23, 30), 'ro'), '1 ianuarie 2027');
});

test('linia planului: proba, proba încheiată, gratuitul, personalul și contul dezactivat (înaintea oricărui abonament)', () => {
  assert.equal(liniaPlanului(drept('proba', { pana: ACUM + 3 * ZI }), null, NIVELURI, ACUM, 'ro'), 'Ești în proba gratuită: mai sunt 3 zile.');
  assert.equal(liniaPlanului(drept('proba', { pana: ACUM + ZI }), null, NIVELURI, ACUM, 'ro'), 'Ești în proba gratuită: mai e o zi.');
  assert.equal(liniaPlanului(drept('proba', { pana: ACUM + 3 * ZI }), null, NIVELURI, ACUM, 'en'), 'You are on the free trial: 3 days left.');
  // Proba trecută (dreptul ținut, purtat ca expirat după data ei).
  assert.match(liniaPlanului(drept('proba', { pana: ACUM - ZI }), null, NIVELURI, ACUM, 'ro'), /^Proba gratuită s-a încheiat/);
  assert.equal(liniaPlanului(drept('gratuit'), null, NIVELURI, ACUM, 'ro'), 'Contul tău are planul gratuit.');
  assert.equal(liniaPlanului(drept('personal'), ab(), NIVELURI, ACUM, 'ro'), 'Ești în echipă: ai totul.');
  assert.equal(liniaPlanului(drept('dezactivat'), ab(), NIVELURI, ACUM, 'ro'), 'Contul tău e dezactivat.');
  assert.match(liniaPlanului(null, null, NIVELURI, ACUM, 'ro'), /^Confirmă întâi adresa/);
});

test('linia planului cu un abonament: reînnoirea, anularea la capăt, plata eșuată cu grația, oprit, încheiat', () => {
  const d = drept('abonament', { nivel: 'pro', pana: Date.UTC(2027, 0, 16, 12) });
  assert.equal(liniaPlanului(d, ab(), NIVELURI, ACUM, 'ro'), 'Pro, anual: se reînnoiește pe 15 ianuarie 2027.');
  assert.equal(liniaPlanului(d, ab({ perioada: 'luna', anulatLaCapat: true }), NIVELURI, ACUM, 'ro'), 'Pro, lunar: anulat, ține până pe 15 ianuarie 2027.');
  assert.equal(liniaPlanului(d, ab({ stare: 'trialing' }), NIVELURI, ACUM, 'en'), 'Pro, yearly: renews on 15 January 2027.');
  // Plata eșuată: data e sfârșitul grației, din drept, nu sfârșitul perioadei.
  const gratie = drept('abonament', { nivel: 'pro', pana: ACUM + ZI });
  assert.match(liniaPlanului(gratie, ab({ stare: 'past_due' }), NIVELURI, ACUM, 'ro'), /^Plata pentru Pro a eșuat\. .* până pe 9 decembrie 2026\.$/);
  // Grația trecută: dreptul e deja expirat.
  assert.match(liniaPlanului(drept('expirat', { nivel: 'pro' }), ab({ stare: 'past_due' }), NIVELURI, ACUM, 'ro'), /grația a trecut/);
  assert.match(liniaPlanului(d, ab({ stare: 'unpaid' }), NIVELURI, ACUM, 'ro'), /^Abonamentul Pro e oprit în Stripe/);
  assert.equal(liniaPlanului(drept('expirat', { nivel: 'pro' }), ab({ stare: 'canceled' }), NIVELURI, ACUM, 'ro'), 'Abonamentul Pro s-a încheiat.');
  // Un nivel care nu mai e de vânzare (ascuns): numele e id-ul, nu un gol.
  assert.equal(liniaPlanului(d, ab({ nivel: 'vechi' }), NIVELURI, ACUM, 'ro'), 'vechi, anual: se reînnoiește pe 15 ianuarie 2027.');
});

test('ce se poate apăsa: alegerea, plata în curând, abonamentul viu (doar portalul), adresa neconfirmată, personalul', () => {
  const d = drept('proba', { pana: ACUM + 3 * ZI });
  assert.equal(alegerea(raspuns(), d), 'alege');
  assert.equal(alegerea(raspuns({ plata: 'indisponibila' }), d), 'in-curand');
  assert.equal(alegerea(raspuns({ abonament: ab() }), d), 'are-abonament');
  assert.equal(alegerea(raspuns({ abonament: ab({ stare: 'past_due' }) }), d), 'are-abonament');
  assert.equal(alegerea(raspuns({ abonament: ab({ stare: 'canceled' }) }), d), 'alege', 'încheiat: se poate alege din nou');
  assert.equal(alegerea(raspuns(), null), 'neconfirmat');
  assert.equal(alegerea(raspuns(), drept('personal')), 'nimic');
  assert.equal(alegerea(raspuns(), drept('dezactivat')), 'nimic');
});

test('întoarcerea din Checkout: `?abonament=platit` sau `renuntat`, scoasă din adresă fără să atingă restul (29.A↑e-2)', () => {
  assert.equal(intoarcereDinAdresa('?abonament=platit'), 'platit');
  assert.equal(intoarcereDinAdresa('?x=1&abonament=renuntat'), 'renuntat');
  assert.equal(intoarcereDinAdresa('?abonament=plateste'), null, 'doar cele două valori puse de server');
  assert.equal(intoarcereDinAdresa(''), null);
  assert.equal(intoarcereDinAdresa('?test'), null);
  assert.equal(adresaFaraIntoarcere('/', '?abonament=platit', '#proiect=p1'), '/#proiect=p1');
  assert.equal(adresaFaraIntoarcere('/', '?test&abonament=renuntat', ''), '/?test');
  assert.equal(adresaFaraIntoarcere('/', '?abonament=platit&x=1', ''), '/?x=1');
});

test('plata a ajuns în cont: abonamentul activ sau în probă, nu unul eșuat sau încheiat', () => {
  assert.equal(abonamentPlatit(raspuns()), false);
  assert.equal(abonamentPlatit(raspuns({ abonament: ab() })), true);
  assert.equal(abonamentPlatit(raspuns({ abonament: ab({ stare: 'trialing' }) })), true);
  assert.equal(abonamentPlatit(raspuns({ abonament: ab({ stare: 'past_due' }) })), false);
  assert.equal(abonamentPlatit(raspuns({ abonament: ab({ stare: 'incomplete' }) })), false);
  assert.equal(abonamentPlatit(raspuns({ abonament: ab({ stare: 'canceled' }) })), false);
});

test('dreptul ținut a rămas în urma plății: abonamentul dă drept, dar contul ținut nu-l are încă (sau are alt nivel) (29.A↑e-3)', () => {
  // Plata a ajuns, contul ținut e încă pe proba sau expirat: reconfirmarea trebuie să-l aducă la zi.
  assert.equal(dreptInUrma(raspuns({ abonament: ab() }), drept('expirat'), ACUM), true);
  assert.equal(dreptInUrma(raspuns({ abonament: ab({ stare: 'trialing' }) }), drept('proba', { pana: ACUM + ZI }), ACUM), true);
  assert.equal(dreptInUrma(raspuns({ abonament: ab() }), drept('gratuit'), ACUM), true);
  // Alt nivel decât cel plătit (o trecere de la Hobby la Pro).
  assert.equal(dreptInUrma(raspuns({ abonament: ab() }), drept('abonament', { nivel: 'hobby', pana: ACUM + ZI }), ACUM), true);
  // La zi: nimic de reconfirmat.
  assert.equal(dreptInUrma(raspuns({ abonament: ab() }), drept('abonament', { nivel: 'pro', pana: ACUM + ZI }), ACUM), false);
  // Fără abonament plătit, personalul, contul dezactivat, adresa neconfirmată: nu.
  assert.equal(dreptInUrma(raspuns(), drept('expirat'), ACUM), false);
  assert.equal(dreptInUrma(raspuns({ abonament: ab({ stare: 'past_due' }) }), drept('expirat'), ACUM), false);
  assert.equal(dreptInUrma(raspuns({ abonament: ab() }), drept('personal'), ACUM), false);
  assert.equal(dreptInUrma(raspuns({ abonament: ab() }), drept('dezactivat'), ACUM), false);
  assert.equal(dreptInUrma(raspuns({ abonament: ab() }), null, ACUM), false);
});

test('dreptul ținut, așa cum îl vede poarta: același nivel, dar expirat local, e tot în urmă (29.A↑e-4, recenzia 48022679817)', () => {
  // Grația a trecut cu fila deschisă (`pana` în urmă), apoi omul și-a schimbat cardul din altă filă: catalogul spune `pro`, activ.
  assert.equal(dreptInUrma(raspuns({ abonament: ab() }), drept('abonament', { nivel: 'pro', pana: ACUM - ZI }), ACUM), true);
  assert.equal(dreptInUrma(raspuns({ abonament: ab() }), drept('abonament', { nivel: 'pro', pana: ACUM }), ACUM), true);
  // Fila a stat deschisă peste zilele offline: contul ținut nu mai dă drept, deși `pana` e departe.
  assert.equal(dreptInUrma(raspuns({ abonament: ab() }), drept('abonament', { nivel: 'pro', pana: ACUM + 30 * ZI, calculatLa: ACUM - 8 * ZI }), ACUM), true);
  // Chiar înaintea pragului: încă la zi.
  assert.equal(dreptInUrma(raspuns({ abonament: ab() }), drept('abonament', { nivel: 'pro', pana: ACUM + 30 * ZI, calculatLa: ACUM - 7 * ZI + 1 }), ACUM), false);
  // Contul dezactivat, chiar și „expirat” după `calculatLa`, rămâne fără reconfirmare.
  assert.equal(dreptInUrma(raspuns({ abonament: ab() }), drept('dezactivat', { calculatLa: ACUM - 30 * ZI }), ACUM), false);
});
