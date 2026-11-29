/**
 * Documentul v33 (felia 16.B↑a, ADR 0306 §5, „Documentul (v33)”: decalarea marginii profilate, câmpul `decalare` al operației;
 * ușa: ADR 0024, 0070) judecat de oracolul documentului (partea v33 de la capătul lui `test/oracles/document.ts`, cu cazurile la
 * capătul lui `test/oracles/document.cazuri.ts`, scrise din ADR). Ca `document.v32.oracol.test.ts`, pe care îl continuă, cu
 * ciocnirea câmpului ca la v30:
 * - „(o) …”: oracolul singur, pe hârtie: documentele v33 valide trec neschimbate, cele v32 și mai vechi urcă doar cu numărul,
 *   un v32 cu `decalare` e o ciocnire, refuzurile au categoria și câmpul lor;
 * - „(a) …”: ușa aplicației (`incarca`) pe aceleași cazuri: primește exact ce e pe hârtie, refuză ce e pe hârtie, cu motiv;
 * - „(u) …”: ușa documentului curent (ADR 0070 §2, `incarcaCurent`): migrările pe o versiune întreagă 1 … 32.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { incarca } from '../../src/model/incarcare.ts';
import { incarcaCurent } from '../../src/model/usaCurenta.ts';
import { VERSIUNE_SCHEMA } from '../../src/model/document.ts';
import {
  CAMPURI_NOI_O, categoriiO, diferenta, ridicaPanaLaO, SCHEMA_CURENTA_O, SCHEMA_V33_O, usaCurentaO, verificaO, verificaPanaLaO,
  verificaPanaLaV32O, verificaPanaLaV33O, verificaVnO, type Liber,
} from '../oracles/document.ts';
import { cuSchema, REFUZATE_V33, VALIDE_V32, VALIDE_V33, VECHI_NOI } from '../oracles/document.cazuri.ts';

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
const usaV33 = (d: unknown): string[] => verificaPanaLaV33O(d);
const esteNou = (nume: string): boolean => /^(R01|RE\d+) /.test(nume);
/** Un refuz „scris de o versiune mai nouă” al ușii v33 (R01, un v34) pe care o aplicație mai nouă l-ar primi. */
const primitDeApp = (s: unknown): boolean => typeof s === 'number' && Number.isInteger(s) && s > 33 && s <= (VERSIUNE_SCHEMA as number);

test('(o) versiunea: oracolul, aplicația și câmpul nou al operației (`decalare`, ciocnirea migrării)', () => {
  assert.ok(SCHEMA_CURENTA_O >= 33);
  assert.ok((VERSIUNE_SCHEMA as number) >= 33);
  assert.equal(SCHEMA_V33_O, 33);
  assert.deepEqual(CAMPURI_NOI_O[33], ['decalare']);
});

test('(o) documentele v33 valide: contractul și ușa v33 le primesc neschimbate; ușa v32 le refuză', () => {
  const rele: string[] = [];
  for (const { nume, doc } of VALIDE_V33) {
    const p = verificaVnO(doc, 33);
    if (p.length > 0) rele.push(`${nume}: contractul v33 îl refuză (${p.slice(0, 3).join('; ')})`);
    const u = usaV33(doc);
    if (u.length > 0) rele.push(`${nume}: ușa v33 îl refuză (${u.slice(0, 3).join('; ')})`);
    const d = diferenta(ridicaPanaLaO(doc, 33), doc);
    if (d !== undefined) rele.push(`${nume}: ușa v33 îl schimbă (${d})`);
    const c = verificaO(doc);
    if (c.length > 0) rele.push(`${nume}: ușa curentă îl refuză (${c.slice(0, 3).join('; ')})`);
    const v32 = categoriiO(verificaPanaLaV32O(doc));
    if (JSON.stringify(v32) !== JSON.stringify(['schema'])) rele.push(`${nume}: ușa v32 dă ${v32.join(', ') || 'primit'}, nu [schema]`);
  }
  assert.deepEqual(rele, []);
  assert.equal(VALIDE_V33.length, VALIDE_V32.length + 6);
});

test('(o) documentele v32 valide și cele mai vechi urcă la v33 doar cu numărul', () => {
  for (const { nume, doc } of VALIDE_V32) {
    assert.deepEqual(usaV33(doc), [], nume);
    assert.equal(diferenta(ridicaPanaLaO(doc, 33), cuSchema(doc, 33)), undefined, nume);
  }
  for (const { versiune, doc } of VECHI_NOI) {
    assert.deepEqual(usaV33(doc), [], `un v${versiune} la ușa v33`);
    assert.equal(diferenta(ridicaPanaLaO(doc, 33), cuSchema(doc, 33)), undefined, `un v${versiune} adus la v33: doar numărul`);
  }
});

test('(o) refuzurile v33: fiecare document stricat are exact categoria lui, iar motivul numește câmpul', () => {
  const rele: string[] = [];
  for (const r of REFUZATE_V33) {
    const p = usaV33(r.doc);
    if (JSON.stringify(categoriiO(p)) !== JSON.stringify([r.categorie])) {
      rele.push(`${r.nume}: ${p.length === 0 ? 'primit' : `categoriile ${categoriiO(p).join(', ')} (${p.slice(0, 3).join('; ')})`}, nu ${r.categorie}`);
      continue;
    }
    if (!esteNou(r.nume) || r.camp === 'schema' || r.text !== undefined) continue;
    const loc = cuParanteze(r.camp);
    if (!p.some((m) => m.includes(loc))) rele.push(`${r.nume}: niciun motiv nu numește ${loc} (${p.join('; ')})`);
  }
  assert.deepEqual(rele, []);
  assert.equal(REFUZATE_V33.filter((r) => /^RE\d+ /.test(r.nume)).length, 9);
});

test('(o) ciocnirea v32 → v33 (ADR 0306 §5): `decalare` e necunoscut (deci permis) la v32, iar migrarea îl refuză', () => {
  const dupa = (prefix: string): Liber => REFUZATE_V33.find((r) => r.nume.startsWith(prefix))!.doc as Liber;
  for (const p of ['RE0 ', 'RE1 ']) {
    assert.deepEqual(verificaVnO(dupa(p), 32), [], p);
    assert.deepEqual(verificaPanaLaO(dupa(p), 32), [], p);
    assert.deepEqual(categoriiO(verificaPanaLaO(dupa(p), 33)), ['ciocnire'], p);
  }
  // Aceeași operație într-un v33 e primită: doar versiunea o face nevalidă.
  assert.deepEqual(verificaPanaLaO({ ...dupa('RE0 '), schema: 33 }, 33), []);
});

test('(a) ușa aplicației primește documentele v33 valide exact ca pe hârtie', () => {
  const rele: string[] = [];
  for (const { nume, doc } of VALIDE_V33) {
    const r = usa(doc);
    if (!r.ok) { rele.push(`${nume}: refuzat (${r.motiv})`); continue; }
    const d = diferenta(r.doc, laApp(doc));
    if (d !== undefined) rele.push(`${nume}: ${d}`);
  }
  assert.deepEqual(rele, []);
});

test('(a) ușa aplicației refuză fiecare decalare stricată, cu motiv: calea câmpului, sau versiunea v32', () => {
  const rele: string[] = [];
  for (const c of REFUZATE_V33.filter((x) => esteNou(x.nume) && !primitDeApp((x.doc as Liber)['schema']))) {
    const r = usa(c.doc);
    if (r.ok) { rele.push(`${c.nume}: primit (${c.motiv})`); continue; }
    if (c.text !== undefined) {
      if (!r.motiv.includes(c.text)) rele.push(`${c.nume}: motivul „${r.motiv.slice(0, 200)}” nu spune „${c.text}”`);
      continue;
    }
    const s = (c.doc as Liber)['schema'];
    const bun = s === 32 ? /v32/.test(r.motiv) : r.motiv.includes(c.camp);
    if (!bun) rele.push(`${c.nume}: motivul „${r.motiv.slice(0, 240)}” nu ${s === 32 ? 'spune v32' : `numește ${c.camp}`}`);
  }
  assert.deepEqual(rele, []);
});

test('(a) ușa aplicației refuză și restul documentelor stricate ale versiunilor de dinainte (cu motiv)', () => {
  const rele: string[] = [];
  for (const c of REFUZATE_V33.filter((x) => !esteNou(x.nume))) {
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
    ...VALIDE_V33.map((c) => c.doc), ...REFUZATE_V33.map((c) => c.doc),
    { schema: 32, rev: 0 }, { schema: 33, rev: 0 }, { schema: 34, rev: 0 }, { schema: 32.5 }, { schema: '33' }, null, 'text',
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
  // Un v32 cu `decalare` e refuzat și de ușa întreagă, nu migrat pe tăcute, cu motivul migrării.
  for (const p of ['RE0 ', 'RE1 ']) {
    const c = REFUZATE_V33.find((r) => r.nume.startsWith(p));
    assert.ok(c, p);
    const r = usa(c.doc);
    assert.ok(!r.ok && /are deja `decalare`.*v33 îl aduce: nu e un document v32 valid/.test(String(r.motiv)), `${p}: ${r.ok ? 'primit' : String(r.motiv)}`);
  }
});
