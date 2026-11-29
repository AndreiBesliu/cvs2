/**
 * Felia 15.C↑c (ADR 0370 §5): versiunile unui proiect, pe hârtie. Nota unei versiuni (când a fost scrisă și ce acțiune a
 * scris-o), rândurile ferestrei (cea mai nouă întâi, cu „cea de acum”), notele care nu mai au versiune, numele proiectului
 * făcut dintr-o versiune și acțiunea în curs a registrului (cea care a scris documentul). Baza și fereastra se probează în
 * browser (`test/e2e/proiecte.versiuni.spec.ts`).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NUME_MAXIM, esteNotaVersiune, notaVersiune, noteDeSters, numeIncaput, numeCurat, randuriVersiuni, type NotaVersiune } from '../../src/app/proiecteLista.ts';
import { actiuneInCurs, creeazaRegistru, ruleaza, type Actiune } from '../../src/ui/actiuni.ts';

test('nota unei versiuni: clipa scrierii și id-ul acțiunii; un id care nu arată a id de acțiune nu se ține', () => {
  assert.deepEqual(notaVersiune(1_700_000_000_000, 'document.aplica-operatii'), { la: 1_700_000_000_000, actiune: 'document.aplica-operatii' });
  assert.deepEqual(notaVersiune(5, null), { la: 5, actiune: null });
  for (const rau of ['', 'cu spatiu', 'Document.Muta<script>', 'ă.b', '.a', 'a'.repeat(81)]) {
    assert.deepEqual(notaVersiune(5, rau), { la: 5, actiune: null }, JSON.stringify(rau));
  }
  assert.deepEqual(notaVersiune(5, 'a'.repeat(80)), { la: 5, actiune: 'a'.repeat(80) });
});

test('o notă citită din bază are forma ei: altfel se sare (versiunea se vede doar cu revizia)', () => {
  assert.equal(esteNotaVersiune({ la: 5, actiune: 'istoric.anuleaza' }), true);
  assert.equal(esteNotaVersiune({ la: 5, actiune: null }), true);
  for (const rau of [null, undefined, 5, 'x', {}, { la: 5 }, { la: '5', actiune: null }, { la: Number.NaN, actiune: null },
    { la: Number.POSITIVE_INFINITY, actiune: null }, { la: 5, actiune: 7 }, { la: 5, actiune: 'cu spatiu' }, { la: 5, actiune: 'a'.repeat(81) }]) {
    assert.equal(esteNotaVersiune(rau), false, JSON.stringify(rau));
  }
});

test('rândurile: versiunile păstrate, cea mai nouă întâi; data și acțiunea doar unde lista le știe; cea mai nouă e „cea de acum”', () => {
  const note = new Map<number, NotaVersiune>([[7, { la: 700, actiune: 'document.muta' }], [5, { la: 500, actiune: null }], [9, { la: 900, actiune: 'x.y' }]]);
  assert.deepEqual(randuriVersiuni([3, 7, 5], note), [
    { rev: 7, la: 700, actiune: 'document.muta', curenta: true },
    { rev: 5, la: 500, actiune: null, curenta: false },
    // O versiune scrisă înaintea feliei n-are notă: se vede doar cu revizia.
    { rev: 3, la: null, actiune: null, curenta: false },
  ]);
  // Nota unei versiuni care nu mai e păstrată (9) nu face rând.
  assert.equal(randuriVersiuni([3, 7, 5], note).some((r) => r.rev === 9), false);
});

test('rândurile: o cheie repetată face un singur rând, iar una care nu e o revizie se sare; fără versiuni, niciun rând', () => {
  assert.deepEqual(randuriVersiuni([4, 4, 2, -1, 1.5, Number.NaN], new Map()).map((r) => r.rev), [4, 2]);
  assert.deepEqual(randuriVersiuni([4, 4, 2], new Map()).map((r) => r.curenta), [true, false]);
  assert.deepEqual(randuriVersiuni([], new Map([[1, { la: 1, actiune: null }]])), []);
});

test('notele se țin cât versiunile: din cele mai vechi decât ultimele 20, toate pleacă', () => {
  const toate = Array.from({ length: 25 }, (_, i) => i + 1);
  assert.deepEqual(noteDeSters(toate, 20), [1, 2, 3, 4, 5]);
  // Ordinea în care vin cheile nu contează; reviziile nu sunt neapărat la rând.
  assert.deepEqual(noteDeSters([40, 10, 30, 20], 2), [10, 20]);
  assert.deepEqual(noteDeSters(toate.slice(0, 20), 20), []);
  assert.deepEqual(noteDeSters([], 20), []);
});

test('numele proiectului făcut dintr-o versiune: numele și sufixul, în limita unui nume; numele lung se scurtează, sufixul rămâne', () => {
  assert.equal(numeIncaput('Raft', ' (versiunea 12)'), 'Raft (versiunea 12)');
  const lung = numeIncaput('a'.repeat(NUME_MAXIM), ' (versiunea 12)');
  assert.equal([...lung].length, NUME_MAXIM);
  assert.ok(lung.endsWith(' (versiunea 12)') && lung.startsWith('aaa'));
  assert.equal(numeCurat(lung), lung);
  // Se numără semnele, nu unitățile UTF-16, iar un spațiu rămas la tăietură nu se dublează.
  const semne = numeIncaput('𝒜'.repeat(NUME_MAXIM), ' (v 3)');
  assert.equal([...semne].length, NUME_MAXIM);
  assert.equal(numeCurat(semne), semne);
  const cuSpatiu = numeIncaput(`${'a'.repeat(NUME_MAXIM - 7)} bcdefg`, ' (v 3)');
  assert.equal(cuSpatiu, `${'a'.repeat(NUME_MAXIM - 7)} (v 3)`);
});

test('registrul spune ce acțiune rulează acum: cât rulează, id-ul ei; în afara oricărei rulări, nimic', () => {
  const vazute: (string | null)[] = [];
  const actiune = (id: string, ruleazaEa: () => void): Actiune<null> => ({ id, eticheta: 'actiune.selecteaza', capabilitate: 'desen', activa: () => true, ruleaza: ruleazaEa });
  const r = creeazaRegistru<null>([
    actiune('a.simpla', () => { vazute.push(actiuneInCurs()); }),
    actiune('a.afara', () => {
      vazute.push(actiuneInCurs());
      ruleaza(r, 'a.simpla', null);
      // După acțiunea dinăuntru, cea de afară e din nou cea în curs.
      vazute.push(actiuneInCurs());
    }),
    actiune('a.arunca', () => { throw new Error('căzută'); }),
    { ...actiune('a.oprita', () => { vazute.push('nu trebuia'); }), activa: () => 'motiv.nimic-ales' },
  ], () => true);
  assert.equal(actiuneInCurs(), null);
  ruleaza(r, 'a.simpla', null);
  assert.deepEqual(vazute, ['a.simpla']);
  assert.equal(actiuneInCurs(), null);
  vazute.length = 0;
  ruleaza(r, 'a.afara', null);
  assert.deepEqual(vazute, ['a.afara', 'a.simpla', 'a.afara']);
  assert.equal(actiuneInCurs(), null);
  // O acțiune care aruncă nu rămâne „în curs”, iar una refuzată nu ajunge să fie.
  assert.throws(() => ruleaza(r, 'a.arunca', null));
  assert.equal(actiuneInCurs(), null);
  vazute.length = 0;
  assert.equal(ruleaza(r, 'a.oprita', null).ok, false);
  assert.deepEqual(vazute, []);
  assert.equal(actiuneInCurs(), null);
});
