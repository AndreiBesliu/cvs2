/**
 * Documentul v37 (felia 19.1↑c, ADR 0325 §1, „Implementarea 19.1↑c”: rețeta unui strat din formă, câmpul `reteta` pe un strat
 * de relief; ușa: ADR 0024, 0070) judecat de oracolul documentului (partea v37 de la capătul lui `test/oracles/document.ts`,
 * cu cazurile la capătul lui `test/oracles/document.cazuri.ts`, scrise din ADR). Ca `document.v36.oracol.test.ts`, pe care îl
 * continuă:
 * - „(o) …”: oracolul singur, pe hârtie: documentele v37 valide trec neschimbate, cele v36 și mai vechi urcă doar cu numărul,
 *   un v36 cu `reteta` pe un strat e o ciocnire, refuzurile au categoria și câmpul lor;
 * - „(a) …”: ușa aplicației (`incarca`) pe aceleași cazuri: primește exact ce e pe hârtie, refuză ce e pe hârtie, cu motiv;
 * - „(u) …”: ușa documentului curent (ADR 0070 §2, `incarcaCurent`): migrările pe o versiune întreagă 1 … 36.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { incarca } from '../../src/model/incarcare.ts';
import { incarcaCurent } from '../../src/model/usaCurenta.ts';
import { VERSIUNE_SCHEMA } from '../../src/model/document.ts';
import {
  CAMPURI_NOI_O, categoriiO, diferenta, ridicaPanaLaO, SCHEMA_CURENTA_O, SCHEMA_V37_O, usaCurentaO, verificaO, verificaPanaLaO,
  verificaPanaLaV36O, verificaPanaLaV37O, verificaVnO, type Liber,
} from '../oracles/document.ts';
import { cuSchema, REFUZATE_V37, VALIDE_V36, VALIDE_V37, VECHI_NOI } from '../oracles/document.cazuri.ts';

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
const usaV37 = (d: unknown): string[] => verificaPanaLaV37O(d);
const esteNou = (nume: string): boolean => /^(R01|RR\d+) /.test(nume);
/** Un refuz „scris de o versiune mai nouă” al ușii v37 (R01, un v38) pe care o aplicație mai nouă l-ar primi. */
const primitDeApp = (s: unknown): boolean => typeof s === 'number' && Number.isInteger(s) && s > 37 && s <= (VERSIUNE_SCHEMA as number);

test('(o) versiunea: oracolul, aplicația și câmpul nou al stratului (`reteta`, ciocnirea migrării)', () => {
  assert.ok(SCHEMA_CURENTA_O >= 37);
  assert.ok((VERSIUNE_SCHEMA as number) >= 37);
  assert.equal(SCHEMA_V37_O, 37);
  assert.deepEqual(CAMPURI_NOI_O[37], ['strat-relief:reteta']);
});

test('(o) documentele v37 valide: contractul și ușa v37 le primesc neschimbate; ușa v36 le refuză', () => {
  const rele: string[] = [];
  for (const { nume, doc } of VALIDE_V37) {
    const p = verificaVnO(doc, 37);
    if (p.length > 0) rele.push(`${nume}: contractul v37 îl refuză (${p.slice(0, 3).join('; ')})`);
    const u = usaV37(doc);
    if (u.length > 0) rele.push(`${nume}: ușa v37 îl refuză (${u.slice(0, 3).join('; ')})`);
    const d = diferenta(ridicaPanaLaO(doc, 37), doc);
    if (d !== undefined) rele.push(`${nume}: ușa v37 îl schimbă (${d})`);
    const c = verificaO(doc);
    if (c.length > 0) rele.push(`${nume}: ușa curentă îl refuză (${c.slice(0, 3).join('; ')})`);
    const v36 = categoriiO(verificaPanaLaV36O(doc));
    if (JSON.stringify(v36) !== JSON.stringify(['schema'])) rele.push(`${nume}: ușa v36 dă ${v36.join(', ') || 'primit'}, nu [schema]`);
  }
  assert.deepEqual(rele, []);
  assert.equal(VALIDE_V37.length, VALIDE_V36.length + 8);
});

test('(o) documentele v36 valide și cele mai vechi urcă la v37 doar cu numărul', () => {
  for (const { nume, doc } of VALIDE_V36) {
    assert.deepEqual(usaV37(doc), [], nume);
    assert.equal(diferenta(ridicaPanaLaO(doc, 37), cuSchema(doc, 37)), undefined, nume);
  }
  for (const { versiune, doc } of VECHI_NOI) {
    assert.deepEqual(usaV37(doc), [], `un v${versiune} la ușa v37`);
    assert.equal(diferenta(ridicaPanaLaO(doc, 37), cuSchema(doc, 37)), undefined, `un v${versiune} adus la v37: doar numărul`);
  }
});

test('(o) refuzurile v37: fiecare document stricat are exact categoria lui, iar motivul numește câmpul', () => {
  const rele: string[] = [];
  for (const r of REFUZATE_V37) {
    const p = usaV37(r.doc);
    if (JSON.stringify(categoriiO(p)) !== JSON.stringify([r.categorie])) {
      rele.push(`${r.nume}: ${p.length === 0 ? 'primit' : `categoriile ${categoriiO(p).join(', ')} (${p.slice(0, 3).join('; ')})`}, nu ${r.categorie}`);
      continue;
    }
    if (!esteNou(r.nume) || r.camp === 'schema' || r.text !== undefined) continue;
    const loc = cuParanteze(r.camp);
    if (!p.some((m) => m.includes(loc))) rele.push(`${r.nume}: niciun motiv nu numește ${loc} (${p.join('; ')})`);
  }
  assert.deepEqual(rele, []);
  assert.equal(REFUZATE_V37.filter((r) => /^RR\d+ /.test(r.nume)).length, 26);
});

test('(o) ciocnirea v36 → v37 (ADR 0325 §1): `reteta` e necunoscută (deci permisă) la v36, iar migrarea o refuză', () => {
  const dupa = (prefix: string): Liber => REFUZATE_V37.find((r) => r.nume.startsWith(prefix))!.doc as Liber;
  for (const k of ['RR0 ', 'RR1 ']) {
    assert.deepEqual(verificaVnO(dupa(k), 36), [], k);
    assert.deepEqual(verificaPanaLaO(dupa(k), 36), [], k);
    assert.deepEqual(categoriiO(verificaPanaLaO(dupa(k), 37)), ['ciocnire'], k);
  }
  // Aceeași rețetă bună într-un v37 e primită: doar versiunea o face nevalidă; cea stricată o judecă acum contractul.
  assert.deepEqual(verificaPanaLaO({ ...dupa('RR0 '), schema: 37 }, 37), []);
  assert.deepEqual(categoriiO(verificaPanaLaO({ ...dupa('RR1 '), schema: 37 }, 37)), ['relief']);
});

test('(a) ușa aplicației primește documentele v37 valide exact ca pe hârtie', () => {
  const rele: string[] = [];
  for (const { nume, doc } of VALIDE_V37) {
    const r = usa(doc);
    if (!r.ok) { rele.push(`${nume}: refuzat (${r.motiv})`); continue; }
    const d = diferenta(r.doc, laApp(doc));
    if (d !== undefined) rele.push(`${nume}: ${d}`);
  }
  assert.deepEqual(rele, []);
});

test('(a) ușa aplicației refuză fiecare `reteta` stricată, cu motiv: calea câmpului, sau versiunea v36', () => {
  const rele: string[] = [];
  for (const c of REFUZATE_V37.filter((x) => esteNou(x.nume) && !primitDeApp((x.doc as Liber)['schema']))) {
    const r = usa(c.doc);
    if (r.ok) { rele.push(`${c.nume}: primit (${c.motiv})`); continue; }
    if (c.text !== undefined) {
      if (!r.motiv.includes(c.text)) rele.push(`${c.nume}: motivul „${r.motiv.slice(0, 200)}” nu spune „${c.text}”`);
      continue;
    }
    const s = (c.doc as Liber)['schema'];
    const bun = s === 36 ? /v36/.test(r.motiv) : r.motiv.includes(c.camp);
    if (!bun) rele.push(`${c.nume}: motivul „${r.motiv.slice(0, 240)}” nu ${s === 36 ? 'spune v36' : `numește ${c.camp}`}`);
  }
  assert.deepEqual(rele, []);
});

test('(a) ușa aplicației refuză și restul documentelor stricate ale versiunilor de dinainte (cu motiv)', () => {
  const rele: string[] = [];
  for (const c of REFUZATE_V37.filter((x) => !esteNou(x.nume))) {
    const s = (c.doc as Liber | null)?.['schema'];
    if (c.categorie === 'schema' && typeof s === 'number' && Number.isInteger(s) && s >= 1 && s <= VERSIUNE_SCHEMA) continue;
    const r = usa(c.doc);
    if (r.ok) rele.push(`${c.nume}: primit (${c.motiv})`);
    else if (r.motiv.trim() === '') rele.push(`${c.nume}: refuzat fără motiv`);
  }
  assert.deepEqual(rele, []);
});

test('(u) ușa documentului curent: null pe o versiune întreagă de la 1 până sub a ei (migrările), altfel exact ce dă ușa întreagă', () => {
  const rele: string[] = [];
  const toate: unknown[] = [
    ...VALIDE_V37.map((c) => c.doc), ...REFUZATE_V37.map((c) => c.doc),
    { schema: 36, rev: 0 }, { schema: 37, rev: 0 }, { schema: 38, rev: 0 }, { schema: 36.5 }, { schema: '37' }, null, 'text',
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
  // Un v36 cu `reteta` pe un strat e refuzat și de ușa întreagă, nu migrat pe tăcute, cu motivul migrării.
  for (const k of ['RR0 ', 'RR1 ']) {
    const c = REFUZATE_V37.find((r) => r.nume.startsWith(k));
    assert.ok(c);
    const r = usa(c.doc);
    assert.ok(!r.ok && /are deja `reteta`, pe care v37 o aduce: nu e un document v36 valid/.test(String(r.motiv)), `${k}${r.ok ? 'primit' : String(r.motiv)}`);
  }
});
