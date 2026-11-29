/**
 * Documentul v34 (felia 16.B↑b, ADR 0306 §1, „Documentul (v34)”: capetele canelurii, câmpul `canelura` al operației; ușa: ADR
 * 0024, 0070) judecat de oracolul documentului (partea v34 de la capătul lui `test/oracles/document.ts`, cu cazurile la capătul
 * lui `test/oracles/document.cazuri.ts`, scrise din ADR). Ca `document.v33.oracol.test.ts`, pe care îl continuă:
 * - „(o) …”: oracolul singur, pe hârtie: documentele v34 valide trec neschimbate, cele v33 și mai vechi urcă doar cu numărul,
 *   un v33 cu `canelura` e o ciocnire, refuzurile au categoria și câmpul lor;
 * - „(a) …”: ușa aplicației (`incarca`) pe aceleași cazuri: primește exact ce e pe hârtie, refuză ce e pe hârtie, cu motiv;
 * - „(u) …”: ușa documentului curent (ADR 0070 §2, `incarcaCurent`): migrările pe o versiune întreagă 1 … 33.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { incarca } from '../../src/model/incarcare.ts';
import { incarcaCurent } from '../../src/model/usaCurenta.ts';
import { VERSIUNE_SCHEMA } from '../../src/model/document.ts';
import {
  CAMPURI_NOI_O, categoriiO, diferenta, ridicaPanaLaO, SCHEMA_CURENTA_O, SCHEMA_V34_O, usaCurentaO, verificaO, verificaPanaLaO,
  verificaPanaLaV33O, verificaPanaLaV34O, verificaVnO, type Liber,
} from '../oracles/document.ts';
import { cuSchema, REFUZATE_V34, VALIDE_V33, VALIDE_V34, VECHI_NOI } from '../oracles/document.cazuri.ts';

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
const usaV34 = (d: unknown): string[] => verificaPanaLaV34O(d);
const esteNou = (nume: string): boolean => /^(R01|RK\d+) /.test(nume);
/** Un refuz „scris de o versiune mai nouă” al ușii v34 (R01, un v35) pe care o aplicație mai nouă l-ar primi. */
const primitDeApp = (s: unknown): boolean => typeof s === 'number' && Number.isInteger(s) && s > 34 && s <= (VERSIUNE_SCHEMA as number);

test('(o) versiunea: oracolul, aplicația și câmpul nou al operației (`canelura`, ciocnirea migrării)', () => {
  assert.ok(SCHEMA_CURENTA_O >= 34);
  assert.ok((VERSIUNE_SCHEMA as number) >= 34);
  assert.equal(SCHEMA_V34_O, 34);
  assert.deepEqual(CAMPURI_NOI_O[34], ['canelura']);
});

test('(o) documentele v34 valide: contractul și ușa v34 le primesc neschimbate; ușa v33 le refuză', () => {
  const rele: string[] = [];
  for (const { nume, doc } of VALIDE_V34) {
    const p = verificaVnO(doc, 34);
    if (p.length > 0) rele.push(`${nume}: contractul v34 îl refuză (${p.slice(0, 3).join('; ')})`);
    const u = usaV34(doc);
    if (u.length > 0) rele.push(`${nume}: ușa v34 îl refuză (${u.slice(0, 3).join('; ')})`);
    const d = diferenta(ridicaPanaLaO(doc, 34), doc);
    if (d !== undefined) rele.push(`${nume}: ușa v34 îl schimbă (${d})`);
    const c = verificaO(doc);
    if (c.length > 0) rele.push(`${nume}: ușa curentă îl refuză (${c.slice(0, 3).join('; ')})`);
    const v33 = categoriiO(verificaPanaLaV33O(doc));
    if (JSON.stringify(v33) !== JSON.stringify(['schema'])) rele.push(`${nume}: ușa v33 dă ${v33.join(', ') || 'primit'}, nu [schema]`);
  }
  assert.deepEqual(rele, []);
  assert.equal(VALIDE_V34.length, VALIDE_V33.length + 6);
});

test('(o) documentele v33 valide și cele mai vechi urcă la v34 doar cu numărul', () => {
  for (const { nume, doc } of VALIDE_V33) {
    assert.deepEqual(usaV34(doc), [], nume);
    assert.equal(diferenta(ridicaPanaLaO(doc, 34), cuSchema(doc, 34)), undefined, nume);
  }
  for (const { versiune, doc } of VECHI_NOI) {
    assert.deepEqual(usaV34(doc), [], `un v${versiune} la ușa v34`);
    assert.equal(diferenta(ridicaPanaLaO(doc, 34), cuSchema(doc, 34)), undefined, `un v${versiune} adus la v34: doar numărul`);
  }
});

test('(o) refuzurile v34: fiecare document stricat are exact categoria lui, iar motivul numește câmpul', () => {
  const rele: string[] = [];
  for (const r of REFUZATE_V34) {
    const p = usaV34(r.doc);
    if (JSON.stringify(categoriiO(p)) !== JSON.stringify([r.categorie])) {
      rele.push(`${r.nume}: ${p.length === 0 ? 'primit' : `categoriile ${categoriiO(p).join(', ')} (${p.slice(0, 3).join('; ')})`}, nu ${r.categorie}`);
      continue;
    }
    if (!esteNou(r.nume) || r.camp === 'schema' || r.text !== undefined) continue;
    const loc = cuParanteze(r.camp);
    if (!p.some((m) => m.includes(loc))) rele.push(`${r.nume}: niciun motiv nu numește ${loc} (${p.join('; ')})`);
  }
  assert.deepEqual(rele, []);
  assert.equal(REFUZATE_V34.filter((r) => /^RK\d+ /.test(r.nume)).length, 13);
});

test('(o) ciocnirea v33 → v34 (ADR 0306 §1): `canelura` e necunoscut (deci permis) la v33, iar migrarea îl refuză', () => {
  const dupa = (prefix: string): Liber => REFUZATE_V34.find((r) => r.nume.startsWith(prefix))!.doc as Liber;
  for (const p of ['RK0 ', 'RK1 ']) {
    assert.deepEqual(verificaVnO(dupa(p), 33), [], p);
    assert.deepEqual(verificaPanaLaO(dupa(p), 33), [], p);
    assert.deepEqual(categoriiO(verificaPanaLaO(dupa(p), 34)), ['ciocnire'], p);
  }
  // Aceeași operație într-un v34 e primită: doar versiunea o face nevalidă.
  assert.deepEqual(verificaPanaLaO({ ...dupa('RK0 '), schema: 34 }, 34), []);
});

test('(a) ușa aplicației primește documentele v34 valide exact ca pe hârtie', () => {
  const rele: string[] = [];
  for (const { nume, doc } of VALIDE_V34) {
    const r = usa(doc);
    if (!r.ok) { rele.push(`${nume}: refuzat (${r.motiv})`); continue; }
    const d = diferenta(r.doc, laApp(doc));
    if (d !== undefined) rele.push(`${nume}: ${d}`);
  }
  assert.deepEqual(rele, []);
});

test('(a) ușa aplicației refuză fiecare `canelura` stricată, cu motiv: calea câmpului, sau versiunea v33', () => {
  const rele: string[] = [];
  for (const c of REFUZATE_V34.filter((x) => esteNou(x.nume) && !primitDeApp((x.doc as Liber)['schema']))) {
    const r = usa(c.doc);
    if (r.ok) { rele.push(`${c.nume}: primit (${c.motiv})`); continue; }
    if (c.text !== undefined) {
      if (!r.motiv.includes(c.text)) rele.push(`${c.nume}: motivul „${r.motiv.slice(0, 200)}” nu spune „${c.text}”`);
      continue;
    }
    const s = (c.doc as Liber)['schema'];
    const bun = s === 33 ? /v33/.test(r.motiv) : r.motiv.includes(c.camp);
    if (!bun) rele.push(`${c.nume}: motivul „${r.motiv.slice(0, 240)}” nu ${s === 33 ? 'spune v33' : `numește ${c.camp}`}`);
  }
  assert.deepEqual(rele, []);
});

test('(a) ușa aplicației refuză și restul documentelor stricate ale versiunilor de dinainte (cu motiv)', () => {
  const rele: string[] = [];
  for (const c of REFUZATE_V34.filter((x) => !esteNou(x.nume))) {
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
    ...VALIDE_V34.map((c) => c.doc), ...REFUZATE_V34.map((c) => c.doc),
    { schema: 33, rev: 0 }, { schema: 34, rev: 0 }, { schema: 35, rev: 0 }, { schema: 33.5 }, { schema: '34' }, null, 'text',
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
  // Un v33 cu `canelura` e refuzat și de ușa întreagă, nu migrat pe tăcute, cu motivul migrării.
  for (const p of ['RK0 ', 'RK1 ']) {
    const c = REFUZATE_V34.find((r) => r.nume.startsWith(p));
    assert.ok(c, p);
    const r = usa(c.doc);
    assert.ok(!r.ok && /are deja `canelura`.*v34 îl aduce: nu e un document v33 valid/.test(String(r.motiv)), `${p}: ${r.ok ? 'primit' : String(r.motiv)}`);
  }
});
