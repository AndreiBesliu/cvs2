/**
 * Documentul v42 (felia 21.A↑b, ADR 0392 §1: lungimea liberă și coada pe orice freză a unei operații; ușa: ADR 0024, 0070)
 * judecat de oracolul documentului (partea v42 de la capătul lui `test/oracles/document.ts`, cu cazurile la capătul lui
 * `test/oracles/document.cazuri.ts`, scrise din ADR). Ca `document.v41.oracol.test.ts`, pe care îl continuă:
 * - „(o) …”: oracolul singur, pe hârtie: documentele v42 valide trec neschimbate, cele v41 și mai vechi urcă doar cu numărul,
 *   un v41 cu `lungimeLibera` sau `coada` pe o freză e o ciocnire, refuzurile au categoria și câmpul lor;
 * - „(a) …”: ușa aplicației (`incarca`) pe aceleași cazuri: primește exact ce e pe hârtie, refuză ce e pe hârtie, cu motiv;
 * - „(u) …”: ușa documentului curent (ADR 0070 §2, `incarcaCurent`): migrările pe o versiune întreagă 1 … 41.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { incarca } from '../../src/model/incarcare.ts';
import { incarcaCurent } from '../../src/model/usaCurenta.ts';
import { VERSIUNE_SCHEMA } from '../../src/model/document.ts';
import {
  CAMPURI_NOI_O, categoriiO, diferenta, FREZE_OPERATIE_O, ridicaPanaLaO, SCHEMA_CURENTA_O, SCHEMA_V42_O, usaCurentaO, verificaO,
  verificaPanaLaO, verificaPanaLaV41O, verificaPanaLaV42O, verificaVnO, type Liber,
} from '../oracles/document.ts';
import { cuSchema, REFUZATE_V42, VALIDE_V41, VALIDE_V42, VECHI_NOI } from '../oracles/document.cazuri.ts';

const cuParanteze = (cale: string): string => cale.replace(/\.(\d+)(?=\.|$)/g, '[$1]');

function copie(d: unknown): unknown {
  try {
    return structuredClone(d);
  } catch (e) {
    if (e instanceof RangeError) return d;
    throw e;
  }
}

function usa(brut: unknown): { readonly ok: true; readonly doc: unknown } | { readonly ok: false; readonly motiv: string } {
  const r = incarca(copie(brut));
  return r.ok ? { ok: true, doc: r.doc } : { ok: false, motiv: String(r.motiv) };
}

const laApp = (d: unknown): unknown => ridicaPanaLaO(d, VERSIUNE_SCHEMA as number);
const usaV42 = (d: unknown): string[] => verificaPanaLaV42O(d);
const esteNou = (nume: string): boolean => /^(R01|MC\d+|MD\d+) /.test(nume);
/** Un refuz „scris de o versiune mai nouă” al ușii v42 (R01, un v43) pe care o aplicație mai nouă l-ar primi. */
const primitDeApp = (s: unknown): boolean => typeof s === 'number' && Number.isInteger(s) && s > 42 && s <= (VERSIUNE_SCHEMA as number);

test('(o) versiunea: oracolul, aplicația și câmpurile noi ale frezei (`lungimeLibera`, `coada`, ciocnirea migrării)', () => {
  assert.ok(SCHEMA_CURENTA_O >= 42);
  assert.ok((VERSIUNE_SCHEMA as number) >= 42);
  assert.equal(SCHEMA_V42_O, 42);
  assert.deepEqual(CAMPURI_NOI_O[42], FREZE_OPERATIE_O.flatMap((f) => [`${f}.lungimeLibera`, `${f}.coada`]));
});

test('(o) documentele v42 valide: contractul și ușa v42 le primesc neschimbate; ușa v41 le refuză', () => {
  const rele: string[] = [];
  for (const { nume, doc } of VALIDE_V42) {
    const p = verificaVnO(doc, 42);
    if (p.length > 0) rele.push(`${nume}: contractul v42 îl refuză (${p.slice(0, 3).join('; ')})`);
    const u = usaV42(doc);
    if (u.length > 0) rele.push(`${nume}: ușa v42 îl refuză (${u.slice(0, 3).join('; ')})`);
    const d = diferenta(ridicaPanaLaO(doc, 42), doc);
    if (d !== undefined) rele.push(`${nume}: ușa v42 îl schimbă (${d})`);
    const c = verificaO(doc);
    if (c.length > 0) rele.push(`${nume}: ușa curentă îl refuză (${c.slice(0, 3).join('; ')})`);
    const v41 = categoriiO(verificaPanaLaV41O(doc));
    if (JSON.stringify(v41) !== JSON.stringify(['schema'])) rele.push(`${nume}: ușa v41 dă ${v41.join(', ') || 'primit'}, nu [schema]`);
  }
  assert.deepEqual(rele, []);
  assert.equal(VALIDE_V42.length, VALIDE_V41.length + 7);
});

test('(o) documentele v41 valide și cele mai vechi urcă la v42 doar cu numărul', () => {
  for (const { nume, doc } of VALIDE_V41) {
    assert.deepEqual(usaV42(doc), [], nume);
    assert.equal(diferenta(ridicaPanaLaO(doc, 42), cuSchema(doc, 42)), undefined, nume);
  }
  for (const { versiune, doc } of VECHI_NOI) {
    assert.deepEqual(usaV42(doc), [], `un v${versiune} la ușa v42`);
    assert.equal(diferenta(ridicaPanaLaO(doc, 42), cuSchema(doc, 42)), undefined, `un v${versiune} adus la v42: doar numărul`);
  }
});

test('(o) refuzurile v42: fiecare document stricat are exact categoria lui, iar motivul numește câmpul', () => {
  const rele: string[] = [];
  for (const r of REFUZATE_V42) {
    const p = usaV42(r.doc);
    // Un v39 cu finisarea unui model (MF0, MF1, din v40) încalcă două reguli v39: a modelelor și a reliefului.
    const asteptat = /^MF[01] /.test(r.nume) ? ['model', 'relief'] : [r.categorie];
    if (JSON.stringify([...categoriiO(p)].sort()) !== JSON.stringify(asteptat)) {
      rele.push(`${r.nume}: ${p.length === 0 ? 'primit' : `categoriile ${categoriiO(p).join(', ')} (${p.slice(0, 3).join('; ')})`}, nu ${r.categorie}`);
      continue;
    }
    if (!esteNou(r.nume) || r.camp === 'schema' || r.text !== undefined) continue;
    const loc = cuParanteze(r.camp);
    if (!p.some((m) => m.includes(loc))) rele.push(`${r.nume}: niciun motiv nu numește ${loc} (${p.join('; ')})`);
  }
  assert.deepEqual(rele, []);
  assert.equal(REFUZATE_V42.filter((r) => /^M[CD]\d+ /.test(r.nume)).length, 15);
});

test('(o) ciocnirea v41 → v42 (ADR 0392 §1): câmpurile sunt necunoscute (deci permise) la v41, iar migrarea le refuză', () => {
  const dupa = (prefix: string): Liber => REFUZATE_V42.find((r) => r.nume.startsWith(prefix))!.doc as Liber;
  for (const p of ['MC0 ', 'MC1 ', 'MC2 ', 'MC3 ']) {
    assert.deepEqual(verificaVnO(dupa(p), 41), [], p);
    assert.deepEqual(verificaPanaLaO(dupa(p), 41), [], p);
    assert.deepEqual(categoriiO(verificaPanaLaO(dupa(p), 42)), ['ciocnire'], p);
  }
  // Aceeași freză într-un v42 e primită: doar versiunea o face nevalidă (MC2 are `lungimeLibera: null`, refuzat și la v42).
  for (const p of ['MC0 ', 'MC1 ', 'MC3 ']) assert.deepEqual(verificaPanaLaO({ ...dupa(p), schema: 42 }, 42), [], p);
});

test('(a) ușa aplicației primește documentele v42 valide exact ca pe hârtie', () => {
  const rele: string[] = [];
  for (const { nume, doc } of VALIDE_V42) {
    const r = usa(doc);
    if (!r.ok) { rele.push(`${nume}: refuzat (${r.motiv})`); continue; }
    const d = diferenta(r.doc, laApp(doc));
    if (d !== undefined) rele.push(`${nume}: ${d}`);
  }
  assert.deepEqual(rele, []);
});

test('(a) ușa aplicației refuză fiecare lungime liberă sau coadă stricată, cu motiv: calea câmpului, sau versiunea v41', () => {
  const rele: string[] = [];
  for (const c of REFUZATE_V42.filter((x) => esteNou(x.nume) && !primitDeApp((x.doc as Liber)['schema']))) {
    const r = usa(c.doc);
    if (r.ok) { rele.push(`${c.nume}: primit (${c.motiv})`); continue; }
    if (c.text !== undefined) {
      if (!r.motiv.includes(c.text)) rele.push(`${c.nume}: motivul „${r.motiv.slice(0, 200)}” nu spune „${c.text}”`);
      continue;
    }
    const s = (c.doc as Liber)['schema'];
    const bun = s === 41 ? /v41/.test(r.motiv) : r.motiv.includes(c.camp.split('.').at(-1)!);
    if (!bun) rele.push(`${c.nume}: motivul „${r.motiv.slice(0, 240)}” nu ${s === 41 ? 'spune v41' : `numește ${c.camp}`}`);
  }
  assert.deepEqual(rele, []);
});

test('(u) ușa documentului curent: null pe o versiune întreagă de la 1 până sub a ei (migrările), altfel exact ce dă ușa întreagă', () => {
  const rele: string[] = [];
  const toate: unknown[] = [
    ...VALIDE_V42.map((c) => c.doc), ...REFUZATE_V42.map((c) => c.doc),
    { schema: 41, rev: 0 }, { schema: 42, rev: 0 }, { schema: 43, rev: 0 }, { schema: 41.5 }, { schema: '42' }, null, 'text',
  ];
  for (const [k, doc] of toate.entries()) {
    const curent = incarcaCurent(copie(doc));
    const e = `documentul ${k} (schema ${typeof doc === 'object' && doc !== null ? String((doc as Liber)['schema']) : JSON.stringify(doc)})`;
    if (usaCurentaO(doc) === 'migrari') {
      if (curent !== null) rele.push(`${e}: ușa curentă a răspuns (${curent.ok ? 'primit' : String(curent.motiv)}), nu null`);
    } else if (curent === null) {
      rele.push(`${e}: ușa curentă cere migrările`);
    } else {
      const intreaga = incarca(copie(doc));
      if (curent.ok !== intreaga.ok) rele.push(`${e}: ușa curentă ${curent.ok ? 'primește' : 'refuză'}, ușa întreagă nu`);
      else if (!curent.ok && !intreaga.ok && String(curent.motiv) !== String(intreaga.motiv)) rele.push(`${e}: alt motiv`);
      else if (curent.ok && intreaga.ok && diferenta(curent.doc, intreaga.doc) !== undefined) rele.push(`${e}: alt document`);
    }
  }
  assert.deepEqual(rele, []);
  // Un v41 cu câmpurile pe o freză e refuzat și de ușa întreagă, nu migrat pe tăcute, cu motivul migrării.
  for (const p of ['MC0 ', 'MC1 ', 'MC2 ', 'MC3 ']) {
    const c = REFUZATE_V42.find((r) => r.nume.startsWith(p));
    assert.ok(c, p);
    const r = usa(c.doc);
    assert.ok(!r.ok && /v42 îl folosește: nu e un document v41 valid/.test(String(r.motiv)), `${p}: ${r.ok ? 'primit' : String(r.motiv)}`);
  }
});
