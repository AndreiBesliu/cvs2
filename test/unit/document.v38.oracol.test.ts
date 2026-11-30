/**
 * Documentul v38 (felia 20.1↑c-5, ADR 0350 §1, „Implementarea 20.1↑c-5”: modelul 3D, forma `model` a unui element; ușa: ADR
 * 0024, 0070) judecat de oracolul documentului (partea v38 de la capătul lui `test/oracles/document.ts`, cu cazurile la
 * capătul lui `test/oracles/document.cazuri.ts`, scrise din ADR). Ca `document.v37.oracol.test.ts`, pe care îl continuă:
 * - „(o) …”: oracolul singur, pe hârtie: documentele v38 valide trec neschimbate, cele v37 și mai vechi urcă doar cu numărul,
 *   un v37 cu forma `model` e refuzat de forma lui, refuzurile au categoria și câmpul lor;
 * - „(a) …”: ușa aplicației (`incarca`) pe aceleași cazuri: primește exact ce e pe hârtie, refuză ce e pe hârtie, cu motiv;
 * - „(u) …”: ușa documentului curent (ADR 0070 §2, `incarcaCurent`): migrările pe o versiune întreagă 1 … 37.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { incarca } from '../../src/model/incarcare.ts';
import { incarcaCurent } from '../../src/model/usaCurenta.ts';
import { VERSIUNE_SCHEMA } from '../../src/model/document.ts';
import {
  CAMPURI_NOI_O, categoriiO, diferenta, ridicaPanaLaO, SCHEMA_CURENTA_O, SCHEMA_V38_O, usaCurentaO, verificaO, verificaPanaLaO,
  verificaPanaLaV37O, verificaPanaLaV38O, verificaVnO, type Liber,
} from '../oracles/document.ts';
import { cuSchema, REFUZATE_V38, VALIDE_V37, VALIDE_V38, VECHI_NOI } from '../oracles/document.cazuri.ts';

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
const usaV38 = (d: unknown): string[] => verificaPanaLaV38O(d);
const esteNou = (nume: string): boolean => /^(R01|MR\d+) /.test(nume);
/** Un refuz „scris de o versiune mai nouă” al ușii v38 (R01, un v39) pe care o aplicație mai nouă l-ar primi. */
const primitDeApp = (s: unknown): boolean => typeof s === 'number' && Number.isInteger(s) && s > 38 && s <= (VERSIUNE_SCHEMA as number);

test('(o) versiunea: oracolul, aplicația și forma nouă (`model`, fără câmp nou pe operație)', () => {
  assert.ok(SCHEMA_CURENTA_O >= 38);
  assert.ok((VERSIUNE_SCHEMA as number) >= 38);
  assert.equal(SCHEMA_V38_O, 38);
  assert.deepEqual(CAMPURI_NOI_O[38], []);
});

test('(o) documentele v38 valide: contractul și ușa v38 le primesc neschimbate; ușa v37 le refuză', () => {
  const rele: string[] = [];
  for (const { nume, doc } of VALIDE_V38) {
    const p = verificaVnO(doc, 38);
    if (p.length > 0) rele.push(`${nume}: contractul v38 îl refuză (${p.slice(0, 3).join('; ')})`);
    const u = usaV38(doc);
    if (u.length > 0) rele.push(`${nume}: ușa v38 îl refuză (${u.slice(0, 3).join('; ')})`);
    const d = diferenta(ridicaPanaLaO(doc, 38), doc);
    if (d !== undefined) rele.push(`${nume}: ușa v38 îl schimbă (${d})`);
    const c = verificaO(doc);
    if (c.length > 0) rele.push(`${nume}: ușa curentă îl refuză (${c.slice(0, 3).join('; ')})`);
    const v37 = categoriiO(verificaPanaLaV37O(doc));
    if (JSON.stringify(v37) !== JSON.stringify(['schema'])) rele.push(`${nume}: ușa v37 dă ${v37.join(', ') || 'primit'}, nu [schema]`);
  }
  assert.deepEqual(rele, []);
  assert.equal(VALIDE_V38.length, VALIDE_V37.length + 6);
});

test('(o) documentele v37 valide și cele mai vechi urcă la v38 doar cu numărul', () => {
  for (const { nume, doc } of VALIDE_V37) {
    assert.deepEqual(usaV38(doc), [], nume);
    assert.equal(diferenta(ridicaPanaLaO(doc, 38), cuSchema(doc, 38)), undefined, nume);
  }
  for (const { versiune, doc } of VECHI_NOI) {
    assert.deepEqual(usaV38(doc), [], `un v${versiune} la ușa v38`);
    assert.equal(diferenta(ridicaPanaLaO(doc, 38), cuSchema(doc, 38)), undefined, `un v${versiune} adus la v38: doar numărul`);
  }
});

test('(o) refuzurile v38: fiecare document stricat are exact categoria lui, iar motivul numește câmpul', () => {
  const rele: string[] = [];
  for (const r of REFUZATE_V38) {
    const p = usaV38(r.doc);
    if (JSON.stringify(categoriiO(p)) !== JSON.stringify([r.categorie])) {
      rele.push(`${r.nume}: ${p.length === 0 ? 'primit' : `categoriile ${categoriiO(p).join(', ')} (${p.slice(0, 3).join('; ')})`}, nu ${r.categorie}`);
      continue;
    }
    if (!esteNou(r.nume) || r.camp === 'schema' || r.text !== undefined) continue;
    const loc = cuParanteze(r.camp);
    if (!p.some((m) => m.includes(loc))) rele.push(`${r.nume}: niciun motiv nu numește ${loc} (${p.join('; ')})`);
  }
  assert.deepEqual(rele, []);
  assert.equal(REFUZATE_V38.filter((r) => /^MR\d+ /.test(r.nume)).length, 27);
});

test('(o) un v37 cu forma `model` (ADR 0350 §1): forma e necunoscută la v37, deci refuzată de ea; același model într-un v38 trece', () => {
  const mr0 = REFUZATE_V38.find((r) => r.nume.startsWith('MR0 '))!.doc as Liber;
  assert.deepEqual(categoriiO(verificaVnO(mr0, 37)), ['schema']);
  assert.deepEqual(categoriiO(verificaPanaLaO(mr0, 38)), ['schema']);
  assert.deepEqual(verificaPanaLaO({ ...mr0, schema: 38 }, 38), []);
});

test('(a) ușa aplicației primește documentele v38 valide exact ca pe hârtie', () => {
  const rele: string[] = [];
  for (const { nume, doc } of VALIDE_V38) {
    const r = usa(doc);
    if (!r.ok) { rele.push(`${nume}: refuzat (${r.motiv})`); continue; }
    const d = diferenta(r.doc, laApp(doc));
    if (d !== undefined) rele.push(`${nume}: ${d}`);
  }
  assert.deepEqual(rele, []);
});

test('(a) ușa aplicației refuză fiecare model stricat, cu motiv: calea câmpului, sau versiunea v37', () => {
  const rele: string[] = [];
  for (const c of REFUZATE_V38.filter((x) => esteNou(x.nume) && !primitDeApp((x.doc as Liber)['schema']))) {
    const r = usa(c.doc);
    if (r.ok) { rele.push(`${c.nume}: primit (${c.motiv})`); continue; }
    if (c.text !== undefined) {
      if (!r.motiv.includes(c.text)) rele.push(`${c.nume}: motivul „${r.motiv.slice(0, 200)}” nu spune „${c.text}”`);
      continue;
    }
    const s = (c.doc as Liber)['schema'];
    const bun = s === 37 ? /v37/.test(r.motiv) : r.motiv.includes(c.camp) || /model/.test(r.motiv);
    if (!bun) rele.push(`${c.nume}: motivul „${r.motiv.slice(0, 240)}” nu ${s === 37 ? 'spune v37' : `numește ${c.camp}`}`);
  }
  assert.deepEqual(rele, []);
});

test('(a) ușa aplicației refuză și restul documentelor stricate ale versiunilor de dinainte (cu motiv)', () => {
  const rele: string[] = [];
  for (const c of REFUZATE_V38.filter((x) => !esteNou(x.nume))) {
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
    ...VALIDE_V38.map((c) => c.doc), ...REFUZATE_V38.map((c) => c.doc),
    { schema: 37, rev: 0 }, { schema: 38, rev: 0 }, { schema: 39, rev: 0 }, { schema: 37.5 }, { schema: '38' }, null, 'text',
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
  // Un v37 cu forma `model` e refuzat și de ușa întreagă, cu motivul migrării (nu migrat pe tăcute).
  const c = REFUZATE_V38.find((r) => r.nume.startsWith('MR0 '));
  assert.ok(c);
  const r = usa(c.doc);
  assert.ok(!r.ok && /are forma `model`, pe care v38 o aduce: nu e un document v37 valid/.test(String(r.motiv)), r.ok ? 'primit' : String(r.motiv));
});
