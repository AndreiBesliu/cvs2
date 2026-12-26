/**
 * Documentul v48 (felia 20.2↑a, ADR 0352: decuparea 3D, un profil pe dinafară pe un model 3D sau pe un relief; ușa: ADR 0024,
 * 0070) judecat de oracolul documentului (partea v48 de la capătul lui `test/oracles/document.ts`, cu cazurile la capătul lui
 * `test/oracles/document.cazuri.ts`, scrise din ADR). Ca `document.v47.oracol.test.ts`, pe care îl continuă:
 * - „(o) …”: oracolul singur, pe hârtie: documentele v48 valide trec neschimbate, cele v47 și mai vechi urcă doar cu numărul,
 *   un v47 cu un profil pe un model sau pe un relief nu e un v47 valid;
 * - „(a) …”: ușa aplicației (`incarca`) pe aceleași cazuri: primește exact ce e pe hârtie, refuză ce e pe hârtie, cu motiv;
 * - „(u) …”: ușa documentului curent (ADR 0070 §2, `incarcaCurent`): migrările pe o versiune întreagă 1 … 47.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { incarca } from '../../src/model/incarcare.ts';
import { incarcaCurent } from '../../src/model/usaCurenta.ts';
import { VERSIUNE_SCHEMA } from '../../src/model/document.ts';
import {
  CAMPURI_NOI_O, categoriiO, diferenta, ridicaPanaLaO, SCHEMA_CURENTA_O, SCHEMA_V48_O, usaCurentaO, verificaO,
  verificaPanaLaO, verificaPanaLaV47O, verificaPanaLaV48O, verificaVnO, type Liber,
} from '../oracles/document.ts';
import { cuSchema, REFUZATE_V48, VALIDE_V47, VALIDE_V48, VECHI_NOI } from '../oracles/document.cazuri.ts';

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
const usaV48 = (d: unknown): string[] => verificaPanaLaV48O(d);
const esteNou = (nume: string): boolean => /^(R01|DC\d+) /.test(nume);
/** Un refuz „scris de o versiune mai nouă” al ușii v48 (R01, un v49) pe care o aplicație mai nouă l-ar primi. */
const primitDeApp = (s: unknown): boolean => typeof s === 'number' && Number.isInteger(s) && s > 48 && s <= (VERSIUNE_SCHEMA as number);

test('(o) versiunea: oracolul, aplicația; niciun câmp nou (decuparea 3D folosește câmpurile profilului)', () => {
  assert.ok(SCHEMA_CURENTA_O >= 48);
  assert.ok((VERSIUNE_SCHEMA as number) >= 48);
  assert.equal(SCHEMA_V48_O, 48);
  assert.equal(CAMPURI_NOI_O[48], undefined);
});

test('(o) documentele v48 valide: contractul și ușa v48 le primesc neschimbate; ușa v47 le refuză', () => {
  const rele: string[] = [];
  for (const { nume, doc } of VALIDE_V48) {
    const p = verificaVnO(doc, 48);
    if (p.length > 0) rele.push(`${nume}: contractul v48 îl refuză (${p.slice(0, 3).join('; ')})`);
    const u = usaV48(doc);
    if (u.length > 0) rele.push(`${nume}: ușa v48 îl refuză (${u.slice(0, 3).join('; ')})`);
    const d = diferenta(ridicaPanaLaO(doc, 48), doc);
    if (d !== undefined) rele.push(`${nume}: ușa v48 îl schimbă (${d})`);
    const c = verificaO(doc);
    if (c.length > 0) rele.push(`${nume}: ușa curentă îl refuză (${c.slice(0, 3).join('; ')})`);
    const v47 = categoriiO(verificaPanaLaV47O(doc));
    if (JSON.stringify(v47) !== JSON.stringify(['schema'])) rele.push(`${nume}: ușa v47 dă ${v47.join(', ') || 'primit'}, nu [schema]`);
  }
  assert.deepEqual(rele, []);
  assert.equal(VALIDE_V48.length, VALIDE_V47.length + 6);
});

test('(o) documentele v47 valide și cele mai vechi urcă la v48 doar cu numărul', () => {
  for (const { nume, doc } of VALIDE_V47) {
    assert.deepEqual(usaV48(doc), [], nume);
    assert.equal(diferenta(ridicaPanaLaO(doc, 48), cuSchema(doc, 48)), undefined, nume);
  }
  for (const { versiune, doc } of VECHI_NOI) {
    assert.deepEqual(usaV48(doc), [], `un v${versiune} la ușa v48`);
    assert.equal(diferenta(ridicaPanaLaO(doc, 48), cuSchema(doc, 48)), undefined, `un v${versiune} adus la v48: doar numărul`);
  }
});

test('(o) refuzurile v48: fiecare document stricat are exact categoria lui, iar motivul numește câmpul', () => {
  const rele: string[] = [];
  for (const r of REFUZATE_V48) {
    const p = usaV48(r.doc);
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
  assert.equal(REFUZATE_V48.filter((r) => /^DC\d+ /.test(r.nume)).length, 5);
});

test('(o) v47 → v48 (ADR 0352): un profil pe un model sau pe un relief nu e un v47 valid; același document la v48 e primit', () => {
  const dupa = (prefix: string): Liber => REFUZATE_V48.find((r) => r.nume.startsWith(prefix))!.doc as Liber;
  assert.deepEqual(categoriiO(verificaPanaLaO(dupa('DC0 '), 47)), ['model']);
  assert.deepEqual(categoriiO(verificaPanaLaO(dupa('DC1 '), 47)), ['relief']);
  assert.deepEqual(verificaPanaLaO({ ...dupa('DC0 '), schema: 48 }, 48), []);
  assert.deepEqual(verificaPanaLaO({ ...dupa('DC1 '), schema: 48 }, 48), []);
  // Pe dinăuntru, nici la v48.
  assert.deepEqual(categoriiO(verificaPanaLaO(dupa('DC2 '), 48)), ['model']);
});

test('(a) ușa aplicației primește documentele v48 valide exact ca pe hârtie', () => {
  const rele: string[] = [];
  for (const { nume, doc } of VALIDE_V48) {
    const r = usa(doc);
    if (!r.ok) { rele.push(`${nume}: refuzat (${r.motiv})`); continue; }
    const d = diferenta(r.doc, laApp(doc));
    if (d !== undefined) rele.push(`${nume}: ${d}`);
  }
  assert.deepEqual(rele, []);
});

test('(a) ușa aplicației refuză decuparea dintr-un v47, cu motivul migrării, și alt profil decât pe dinafară într-un v48', () => {
  const rele: string[] = [];
  for (const c of REFUZATE_V48.filter((x) => esteNou(x.nume) && !primitDeApp((x.doc as Liber)['schema']))) {
    const r = usa(c.doc);
    if (r.ok) { rele.push(`${c.nume}: primit (${c.motiv})`); continue; }
    if (c.text !== undefined) {
      if (!r.motiv.includes(c.text)) rele.push(`${c.nume}: motivul „${r.motiv.slice(0, 200)}” nu spune „${c.text}”`);
      continue;
    }
    if ((c.doc as Liber)['schema'] === 47 && !/decuparea 3D din v48 îl taie: nu e un document v47 valid/.test(r.motiv)) rele.push(`${c.nume}: motivul „${r.motiv.slice(0, 240)}” nu e al migrării`);
  }
  assert.deepEqual(rele, []);
});

test('(u) ușa documentului curent: null pe o versiune întreagă de la 1 până sub a ei (migrările), altfel exact ce dă ușa întreagă', () => {
  const rele: string[] = [];
  const toate: unknown[] = [
    ...VALIDE_V48.map((c) => c.doc), ...REFUZATE_V48.map((c) => c.doc),
    { schema: 47, rev: 0 }, { schema: 48, rev: 0 }, { schema: 48, rev: 0 }, { schema: 47.5 }, { schema: '48' }, null, 'text',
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
});
