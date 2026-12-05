/**
 * Documentul v40 (felia 20.1↑d, ADR 0350 §4, „Documentul (v40)”: finisarea și degroșarea pe un model 3D; ușa: ADR 0024, 0070)
 * judecat de oracolul documentului (partea v40 de la capătul lui `test/oracles/document.ts`, cu cazurile la capătul lui
 * `test/oracles/document.cazuri.ts`, scrise din ADR). Ca `document.v39.oracol.test.ts`, pe care îl continuă:
 * - „(o) …”: oracolul singur, pe hârtie: documentele v40 valide trec neschimbate, cele v39 și mai vechi urcă doar cu numărul,
 *   un v39 cu o operație pe un model e refuzat de regula lui, refuzurile au categoria și câmpul lor;
 * - „(a) …”: ușa aplicației (`incarca`) pe aceleași cazuri: primește exact ce e pe hârtie, refuză ce e pe hârtie, cu motiv;
 * - „(u) …”: ușa documentului curent (ADR 0070 §2, `incarcaCurent`): migrările pe o versiune întreagă 1 … 39.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { incarca } from '../../src/model/incarcare.ts';
import { incarcaCurent } from '../../src/model/usaCurenta.ts';
import { VERSIUNE_SCHEMA } from '../../src/model/document.ts';
import {
  categoriiO, diferenta, ridicaPanaLaO, SCHEMA_CURENTA_O, SCHEMA_V40_O, usaCurentaO, verificaO, verificaPanaLaV39O,
  verificaPanaLaV40O, verificaVnO, type Liber,
} from '../oracles/document.ts';
import { cuSchema, REFUZATE_V40, VALIDE_V39, VALIDE_V40, VECHI_NOI } from '../oracles/document.cazuri.ts';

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
const usaV40 = (d: unknown): string[] => verificaPanaLaV40O(d);
const esteNou = (nume: string): boolean => /^(R01|MF\d+) /.test(nume);
/** Un refuz „scris de o versiune mai nouă” al ușii v40 (R01, un v41) pe care o aplicație mai nouă l-ar primi. */
const primitDeApp = (s: unknown): boolean => typeof s === 'number' && Number.isInteger(s) && s > 40 && s <= (VERSIUNE_SCHEMA as number);

test('(o) versiunea: oracolul și aplicația sunt la v40, fără câmp nou', () => {
  assert.ok(SCHEMA_CURENTA_O >= 40);
  assert.ok((VERSIUNE_SCHEMA as number) >= 40);
  assert.equal(SCHEMA_V40_O, 40);
});

test('(o) documentele v40 valide: contractul și ușa v40 le primesc neschimbate; ușa v39 le refuză', () => {
  const rele: string[] = [];
  for (const { nume, doc } of VALIDE_V40) {
    const p = verificaVnO(doc, 40);
    if (p.length > 0) rele.push(`${nume}: contractul v40 îl refuză (${p.slice(0, 3).join('; ')})`);
    const u = usaV40(doc);
    if (u.length > 0) rele.push(`${nume}: ușa v40 îl refuză (${u.slice(0, 3).join('; ')})`);
    const d = diferenta(ridicaPanaLaO(doc, 40), doc);
    if (d !== undefined) rele.push(`${nume}: ușa v40 îl schimbă (${d})`);
    const c = verificaO(doc);
    if (c.length > 0) rele.push(`${nume}: ușa curentă îl refuză (${c.slice(0, 3).join('; ')})`);
    const v39 = categoriiO(verificaPanaLaV39O(doc));
    if (JSON.stringify(v39) !== JSON.stringify(['schema'])) rele.push(`${nume}: ușa v39 dă ${v39.join(', ') || 'primit'}, nu [schema]`);
  }
  assert.deepEqual(rele, []);
  assert.equal(VALIDE_V40.length, VALIDE_V39.length + 5);
});

test('(o) documentele v39 valide și cele mai vechi urcă la v40 doar cu numărul', () => {
  for (const { nume, doc } of VALIDE_V39) {
    assert.deepEqual(usaV40(doc), [], nume);
    assert.equal(diferenta(ridicaPanaLaO(doc, 40), cuSchema(doc, 40)), undefined, nume);
  }
  for (const { versiune, doc } of VECHI_NOI) {
    assert.deepEqual(usaV40(doc), [], `un v${versiune} la ușa v40`);
    assert.equal(diferenta(ridicaPanaLaO(doc, 40), cuSchema(doc, 40)), undefined, `un v${versiune} adus la v40: doar numărul`);
  }
});

test('(o) refuzurile v40: fiecare document stricat are exact categoria lui, iar motivul numește câmpul', () => {
  const rele: string[] = [];
  for (const r of REFUZATE_V40) {
    const p = usaV40(r.doc);
    // Un v39 cu finisarea unui model (MF0, MF1) încalcă două reguli v39: a modelelor și a reliefului (nu e un relief).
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
  assert.equal(REFUZATE_V40.filter((r) => /^MF\d+ /.test(r.nume)).length, 5);
});

test('(o) un v39 cu o operație pe un model nu e un v39 valid; aceeași operație într-un v40 e primită', () => {
  const dupa = (prefix: string): Liber => REFUZATE_V40.find((r) => r.nume.startsWith(prefix))!.doc as Liber;
  for (const p of ['MF0 ', 'MF1 ']) {
    assert.deepEqual([...categoriiO(verificaVnO(dupa(p), 39))].sort(), ['model', 'relief'], p);
    assert.deepEqual(verificaPanaLaV40O({ ...dupa(p), schema: 40 }), [], p);
  }
});

test('(a) ușa aplicației primește documentele v40 valide exact ca pe hârtie', () => {
  const rele: string[] = [];
  for (const { nume, doc } of VALIDE_V40) {
    const r = usa(doc);
    if (!r.ok) { rele.push(`${nume}: refuzat (${r.motiv})`); continue; }
    const d = diferenta(r.doc, laApp(doc));
    if (d !== undefined) rele.push(`${nume}: ${d}`);
  }
  assert.deepEqual(rele, []);
});

test('(a) ușa aplicației refuză fiecare operație pe un model care nu e a ei, cu motiv: calea operației, sau versiunea v39', () => {
  const rele: string[] = [];
  for (const c of REFUZATE_V40.filter((x) => esteNou(x.nume) && !primitDeApp((x.doc as Liber)['schema']))) {
    const r = usa(c.doc);
    if (r.ok) { rele.push(`${c.nume}: primit (${c.motiv})`); continue; }
    if (c.text !== undefined) {
      if (!r.motiv.includes(c.text)) rele.push(`${c.nume}: motivul „${r.motiv.slice(0, 200)}” nu spune „${c.text}”`);
      continue;
    }
    const s = (c.doc as Liber)['schema'];
    const bun = s === 39 ? /v39/.test(r.motiv) : /o2|operați/.test(r.motiv);
    if (!bun) rele.push(`${c.nume}: motivul „${r.motiv.slice(0, 240)}” nu ${s === 39 ? 'spune v39' : 'numește operația'}`);
  }
  assert.deepEqual(rele, []);
});

test('(a) ușa aplicației refuză și restul documentelor stricate ale versiunilor de dinainte (cu motiv)', () => {
  const rele: string[] = [];
  for (const c of REFUZATE_V40.filter((x) => !esteNou(x.nume))) {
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
    ...VALIDE_V40.map((c) => c.doc), ...REFUZATE_V40.map((c) => c.doc),
    { schema: 39, rev: 0 }, { schema: 40, rev: 0 }, { schema: 41, rev: 0 }, { schema: 39.5 }, { schema: '40' }, null, 'text',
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
  // Un v39 cu o operație pe un model e refuzat și de ușa întreagă, nu migrat pe tăcute, cu motivul migrării.
  for (const p of ['MF0 ', 'MF1 ']) {
    const c = REFUZATE_V40.find((r) => r.nume.startsWith(p));
    assert.ok(c, p);
    const r = usa(c.doc);
    assert.ok(!r.ok && /modelul 3D.*nu e un document v39 valid/.test(String(r.motiv)), `${p}: ${r.ok ? 'primit' : String(r.motiv)}`);
  }
});
