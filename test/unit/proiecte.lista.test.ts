/**
 * Felia 15.C↑a-2 (ADR 0370 §1, §6): lista proiectelor, pe hârtie. Numele unui proiect, numele liber („(2)”), numele unui
 * proiect nou, id-ul nou, lista refăcută din cheile versiunilor și ordinea din fereastră. Baza listei și fereastra se
 * probează în browser (`test/e2e/proiecte.spec.ts`).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { esteIdProiect } from '../../src/app/proiectFila.ts';
import {
  NUME_MAXIM, ZILE_COS, active, deGolit, esteProiectListat, idProiectNou, numeCurat, numeLiber, numeNou, ordonate, refaLista, sterse, zileRamase,
  type ProiectListat,
} from '../../src/app/proiecteLista.ts';

const p = (id: string, nume: string, schimbat: number | null = null, creat: number | null = null): ProiectListat => ({ id, nume, creat, schimbat });

test('numele unui proiect: fără spații la capete, cu spațiile dinăuntru strânse; gol sau doar spații nu e un nume', () => {
  assert.equal(numeCurat('  Raft  de   colț \n'), 'Raft de colț');
  assert.equal(numeCurat('Ușă „mare”'), 'Ușă „mare”');
  for (const rau of ['', '   ', '\n\t', '\u0000', 'a\u0000b', 'a\u0007']) assert.equal(numeCurat(rau), null, JSON.stringify(rau));
});

test('numele are cel mult 80 de caractere: unul mai lung nu se taie pe tăcute, se refuză', () => {
  assert.equal(NUME_MAXIM, 80);
  assert.equal(numeCurat('a'.repeat(80)), 'a'.repeat(80));
  assert.equal(numeCurat('a'.repeat(81)), null);
  // Lungimea se numără pe caractere, nu pe unități UTF-16: 80 de semne în afara planului de bază încap.
  assert.equal(numeCurat('𝒜'.repeat(80)), '𝒜'.repeat(80));
  assert.equal(numeCurat('𝒜'.repeat(81)), null);
});

test('un nume deja folosit primește „(2)”, apoi „(3)”: nimic nu se acoperă și nimic nu se confundă', () => {
  assert.equal(numeLiber('Raft', []), 'Raft');
  assert.equal(numeLiber('Raft', ['Ușă']), 'Raft');
  assert.equal(numeLiber('Raft', ['Raft']), 'Raft (2)');
  assert.equal(numeLiber('Raft', ['Raft', 'Raft (2)']), 'Raft (3)');
  assert.equal(numeLiber('Raft', ['Raft', 'Raft (3)']), 'Raft (2)', 'cel mai mic număr liber');
  // Majusculele și diacriticele nu despart două nume: „raft” și „Raft” s-ar confunda în listă.
  assert.equal(numeLiber('raft', ['RAFT']), 'raft (2)');
  assert.equal(numeLiber('Usa', ['Ușă']), 'Usa (2)');
});

test('copia unei copii nu adună paranteze: „Raft (2)” devine „Raft (3)”, nu „Raft (2) (2)”', () => {
  assert.equal(numeLiber('Raft (2)', ['Raft', 'Raft (2)']), 'Raft (3)');
  assert.equal(numeLiber('Raft (2)', ['Raft (2)']), 'Raft (3)');
  assert.equal(numeLiber('Raft (2)', ['Raft']), 'Raft (2)', 'un nume liber rămâne cum e');
  // Un nume care se termină în paranteze fără număr e un nume ca oricare.
  assert.equal(numeLiber('Raft (mare)', ['Raft (mare)']), 'Raft (mare) (2)');
});

test('numele lung, cu „(2)” la capăt, rămâne în 80 de caractere', () => {
  const lung = 'a'.repeat(80);
  const r = numeLiber(lung, [lung]);
  assert.equal([...r].length, 80);
  assert.ok(r.endsWith(' (2)'), r);
  assert.equal(numeCurat(r), r);
});

test('un proiect nou se cheamă „Proiect N”, cu cel mai mic N liber', () => {
  assert.equal(numeNou([], 'Proiect'), 'Proiect 1');
  assert.equal(numeNou(['Proiect 1', 'Raft'], 'Proiect'), 'Proiect 2');
  assert.equal(numeNou(['Proiect 1', 'Proiect 3'], 'Proiect'), 'Proiect 2');
  assert.equal(numeNou(['proiect 1', 'PROIECT 2'], 'Proiect'), 'Proiect 3');
  assert.equal(numeNou(['Proiect 1'], 'Project'), 'Project 1', 'în limba de acum');
});

test('id-ul unui proiect nou: p și 12 cifre hexa din octeții dați; unul deja folosit se sare', () => {
  const octeti = [new Uint8Array([0, 1, 2, 0xab, 0xcd, 0xef]), new Uint8Array([0xff, 0xff, 0xff, 0xff, 0xff, 0xff])];
  let k = 0;
  const aleator = (): Uint8Array => octeti[k++] ?? new Uint8Array(6);
  assert.equal(idProiectNou([], aleator), 'p000102abcdef');
  k = 0;
  assert.equal(idProiectNou(['p000102abcdef'], aleator), 'pffffffffffff');
  assert.ok(esteIdProiect(idProiectNou([], () => crypto.getRandomValues(new Uint8Array(6)))));
});

test('o înregistrare a listei: id bun, nume bun, datele numere sau null; orice altceva nu e un proiect', () => {
  assert.equal(esteProiectListat(p('proiect', 'Raft', 5, 3)), true);
  assert.equal(esteProiectListat(p('p0123456789ab', 'Raft')), true);
  const rele: unknown[] = [
    null, 42, 'proiect', [], {}, { id: 'proiect' }, { ...p('proiect', 'Raft'), id: 'altceva' }, { ...p('proiect', 'Raft'), nume: '' },
    { ...p('proiect', 'Raft'), nume: ' Raft' }, { ...p('proiect', 'Raft'), nume: 42 }, { ...p('proiect', 'Raft'), creat: '5' },
    { ...p('proiect', 'Raft'), schimbat: Number.NaN }, { ...p('proiect', 'Raft'), schimbat: undefined },
  ];
  for (const rau of rele) assert.equal(esteProiectListat(rau), false, JSON.stringify(rau));
});

test('lista se reface din cheile versiunilor: un proiect fără înregistrare primește „Proiect N”; nimic nu se pierde', () => {
  // Browserul omului de dinaintea listei: doar proiectul de până acum, cu versiunile lui.
  assert.deepEqual(refaLista([], ['proiect'], 'Proiect'), [p('proiect', 'Proiect 1')]);
  // O listă pierdută (datele site-ului șterse pe jumătate), cu trei proiecte în bază: toate apar, în ordinea id-urilor.
  assert.deepEqual(refaLista([], ['p0123456789ab', 'pfedcba987654', 'proiect'], 'Proiect').map((x) => [x.id, x.nume]),
    [['p0123456789ab', 'Proiect 1'], ['pfedcba987654', 'Proiect 2'], ['proiect', 'Proiect 3']]);
  // Numele nu depind de ordinea în care vin cheile: aceeași listă, oricum ar fi citite.
  assert.deepEqual(refaLista([], ['proiect', 'pfedcba987654', 'p0123456789ab'], 'Proiect').map((x) => [x.id, x.nume]),
    [['p0123456789ab', 'Proiect 1'], ['pfedcba987654', 'Proiect 2'], ['proiect', 'Proiect 3']]);
  // Înregistrările de acum rămân neatinse, iar numele nou ocolește numele folosite.
  const lista = [p('proiect', 'Proiect 1', 9, 1), p('pfedcba987654', 'Raft', 7, 2)];
  assert.deepEqual(refaLista(lista, ['p0123456789ab', 'proiect', 'pfedcba987654'], 'Proiect'),
    [...lista, p('p0123456789ab', 'Proiect 2')]);
});

test('un proiect din listă fără nicio versiune rămâne: a fost făcut, dar încă nu s-a desenat în el', () => {
  const lista = [p('p0123456789ab', 'Gol', null, 4)];
  assert.deepEqual(refaLista(lista, [], 'Proiect'), lista);
  assert.deepEqual(refaLista(lista, ['proiect'], 'Proiect'), [...lista, p('proiect', 'Proiect 1')]);
});

test('o cheie care nu e un id de proiect nu intră în listă, iar una repetată intră o dată', () => {
  assert.deepEqual(refaLista([], ['proiect', 'proiect', 'altceva', '', 'p0123'], 'Proiect'), [p('proiect', 'Proiect 1')]);
});

test('în fereastră: întâi proiectul schimbat cel mai de curând; cele fără dată, la urmă, după nume', () => {
  const lista = [p('p000000000001', 'Zeta'), p('p000000000002', 'Raft', 50), p('p000000000003', 'alfa'), p('p000000000004', 'Ușă', 90), p('proiect', 'Ánima')];
  assert.deepEqual(ordonate(lista).map((x) => x.nume), ['Ușă', 'Raft', 'alfa', 'Ánima', 'Zeta']);
  // Lista dată nu se schimbă.
  assert.equal(lista[0]?.nume, 'Zeta');
  // Un proiect abia făcut, încă nesalvat, stă după data facerii lui: deasupra celor atinse mai demult.
  assert.deepEqual(ordonate([p('p000000000002', 'Raft', 50), p('p000000000005', 'Nou', null, 70), p('p000000000004', 'Ușă', 90, 10)]).map((x) => x.nume),
    ['Ușă', 'Nou', 'Raft']);
});

// ---- Coșul de 30 de zile (ADR 0370 §8, felia 15.C↑a-4) ----

const ZI = 24 * 60 * 60 * 1000;
const sters = (x: ProiectListat, la: number): ProiectListat => ({ ...x, sters: la });

test('un proiect șters poartă clipa ștergerii: un număr; orice altceva nu e o înregistrare', () => {
  assert.equal(esteProiectListat(sters(p('proiect', 'Raft'), 5)), true);
  assert.equal(esteProiectListat({ ...p('proiect', 'Raft'), sters: undefined }), true, 'fără clipă: nu e șters');
  for (const rau of [null, '5', Number.NaN, Number.POSITIVE_INFINITY, {}]) {
    assert.equal(esteProiectListat({ ...p('proiect', 'Raft'), sters: rau }), false, JSON.stringify(rau));
  }
});

test('lista din fereastră are doar proiectele neșterse; cele șterse stau deoparte, ultimul șters întâi', () => {
  const lista = [p('p000000000001', 'A', 10), sters(p('p000000000002', 'B', 90), 500), p('p000000000003', 'C', 50), sters(p('p000000000004', 'D', 5), 700)];
  assert.deepEqual(active(lista).map((x) => x.nume), ['A', 'C']);
  assert.deepEqual(ordonate(active(lista)).map((x) => x.nume), ['C', 'A']);
  assert.deepEqual(sterse(lista).map((x) => x.nume), ['D', 'B']);
  assert.deepEqual(active([]), []);
  assert.deepEqual(sterse([p('proiect', 'A')]), []);
});

test('un proiect șters se poate readuce 30 de zile: zilele rămase, rotunjite în sus; la capăt, zero', () => {
  assert.equal(ZILE_COS, 30);
  const x = sters(p('proiect', 'Raft'), 1000);
  assert.equal(zileRamase(x, 1000), 30);
  assert.equal(zileRamase(x, 1000 + ZI), 29);
  assert.equal(zileRamase(x, 1000 + ZI + 1), 29, 'o zi începută se numără întreagă');
  assert.equal(zileRamase(x, 1000 + 29 * ZI + 1), 1);
  assert.equal(zileRamase(x, 1000 + 30 * ZI), 0);
  assert.equal(zileRamase(x, 1000 + 400 * ZI), 0);
  // Ceasul dat înapoi nu dă mai mult de 30 de zile.
  assert.equal(zileRamase(x, 0), 30);
  assert.equal(zileRamase(p('proiect', 'Raft'), 1000), null, 'un proiect neșters n-are zile de numărat');
});

test('după 30 de zile, proiectul șters pleacă de tot: exact la capăt, nu cu o clipă înainte', () => {
  const lista = [
    p('p000000000001', 'neșters', 10), sters(p('p000000000002', 'proaspăt', 1), 1000), sters(p('p000000000003', 'la capăt', 1), 1000 - 5 * ZI),
    sters(p('p000000000004', 'vechi', 1), 1000 - 300 * ZI),
  ];
  const acum = 1000 + 25 * ZI;
  assert.deepEqual(deGolit(lista, acum), ['p000000000003', 'p000000000004']);
  assert.deepEqual(deGolit(lista, acum - 1), ['p000000000004']);
  assert.deepEqual(deGolit([], acum), []);
});

test('lista refăcută din versiuni nu readuce un proiect șters: e cunoscut, cu numele și clipa lui', () => {
  const lista = [sters(p('p0123456789ab', 'Raft', 9, 1), 500)];
  assert.deepEqual(refaLista(lista, ['p0123456789ab', 'proiect'], 'Proiect'), [...lista, p('proiect', 'Proiect 1')]);
});

