/**
 * Documentul v35 (felia 16.B↑c, ADR 0306 §2, „Documentul (v35)”: încrucișările împletite, câmpul `incrucisari` al operației; ușa: ADR
 * 0024, 0070) judecat de oracolul documentului (partea v35 de la capătul lui `test/oracles/document.ts`, cu cazurile la capătul
 * lui `test/oracles/document.cazuri.ts`, scrise din ADR). Ca `document.v34.oracol.test.ts`, pe care îl continuă:
 * - „(o) …”: oracolul singur, pe hârtie: documentele v35 valide trec neschimbate, cele v34 și mai vechi urcă doar cu numărul,
 *   un v34 cu `incrucisari` e o ciocnire, refuzurile au categoria și câmpul lor;
 * - „(a) …”: ușa aplicației (`incarca`) pe aceleași cazuri: primește exact ce e pe hârtie, refuză ce e pe hârtie, cu motiv;
 * - „(u) …”: ușa documentului curent (ADR 0070 §2, `incarcaCurent`): migrările pe o versiune întreagă 1 … 34.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { incarca } from '../../src/model/incarcare.ts';
import { incarcaCurent } from '../../src/model/usaCurenta.ts';
import { VERSIUNE_SCHEMA } from '../../src/model/document.ts';
import {
  CAMPURI_NOI_O, categoriiO, diferenta, ridicaPanaLaO, SCHEMA_CURENTA_O, SCHEMA_V35_O, usaCurentaO, verificaO, verificaPanaLaO,
  verificaPanaLaV34O, verificaPanaLaV35O, verificaVnO, type Liber,
} from '../oracles/document.ts';
import { cuSchema, REFUZATE_V35, VALIDE_V34, VALIDE_V35, VECHI_NOI } from '../oracles/document.cazuri.ts';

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
const usaV35 = (d: unknown): string[] => verificaPanaLaV35O(d);
const esteNou = (nume: string): boolean => /^(R01|RI\d+) /.test(nume);
/** Un refuz „scris de o versiune mai nouă” al ușii v35 (R01, un v36) pe care o aplicație mai nouă l-ar primi. */
const primitDeApp = (s: unknown): boolean => typeof s === 'number' && Number.isInteger(s) && s > 35 && s <= (VERSIUNE_SCHEMA as number);

test('(o) versiunea: oracolul, aplicația și câmpul nou al operației (`incrucisari`, ciocnirea migrării)', () => {
  assert.ok(SCHEMA_CURENTA_O >= 35);
  assert.ok((VERSIUNE_SCHEMA as number) >= 35);
  assert.equal(SCHEMA_V35_O, 35);
  assert.deepEqual(CAMPURI_NOI_O[35], ['incrucisari']);
});

test('(o) documentele v35 valide: contractul și ușa v35 le primesc neschimbate; ușa v34 le refuză', () => {
  const rele: string[] = [];
  for (const { nume, doc } of VALIDE_V35) {
    const p = verificaVnO(doc, 35);
    if (p.length > 0) rele.push(`${nume}: contractul v35 îl refuză (${p.slice(0, 3).join('; ')})`);
    const u = usaV35(doc);
    if (u.length > 0) rele.push(`${nume}: ușa v35 îl refuză (${u.slice(0, 3).join('; ')})`);
    const d = diferenta(ridicaPanaLaO(doc, 35), doc);
    if (d !== undefined) rele.push(`${nume}: ușa v35 îl schimbă (${d})`);
    const c = verificaO(doc);
    if (c.length > 0) rele.push(`${nume}: ușa curentă îl refuză (${c.slice(0, 3).join('; ')})`);
    const v34 = categoriiO(verificaPanaLaV34O(doc));
    if (JSON.stringify(v34) !== JSON.stringify(['schema'])) rele.push(`${nume}: ușa v34 dă ${v34.join(', ') || 'primit'}, nu [schema]`);
  }
  assert.deepEqual(rele, []);
  assert.equal(VALIDE_V35.length, VALIDE_V34.length + 7);
});

test('(o) documentele v34 valide și cele mai vechi urcă la v35 doar cu numărul', () => {
  for (const { nume, doc } of VALIDE_V34) {
    assert.deepEqual(usaV35(doc), [], nume);
    assert.equal(diferenta(ridicaPanaLaO(doc, 35), cuSchema(doc, 35)), undefined, nume);
  }
  for (const { versiune, doc } of VECHI_NOI) {
    assert.deepEqual(usaV35(doc), [], `un v${versiune} la ușa v35`);
    assert.equal(diferenta(ridicaPanaLaO(doc, 35), cuSchema(doc, 35)), undefined, `un v${versiune} adus la v35: doar numărul`);
  }
});

test('(o) refuzurile v35: fiecare document stricat are exact categoria lui, iar motivul numește câmpul', () => {
  const rele: string[] = [];
  for (const r of REFUZATE_V35) {
    const p = usaV35(r.doc);
    if (JSON.stringify(categoriiO(p)) !== JSON.stringify([r.categorie])) {
      rele.push(`${r.nume}: ${p.length === 0 ? 'primit' : `categoriile ${categoriiO(p).join(', ')} (${p.slice(0, 3).join('; ')})`}, nu ${r.categorie}`);
      continue;
    }
    if (!esteNou(r.nume) || r.camp === 'schema' || r.text !== undefined) continue;
    const loc = cuParanteze(r.camp);
    if (!p.some((m) => m.includes(loc))) rele.push(`${r.nume}: niciun motiv nu numește ${loc} (${p.join('; ')})`);
  }
  assert.deepEqual(rele, []);
  assert.equal(REFUZATE_V35.filter((r) => /^RI\d+ /.test(r.nume)).length, 19);
});

test('(o) ciocnirea v34 → v35 (ADR 0306 §2): `incrucisari` e necunoscut (deci permis) la v34, iar migrarea îl refuză', () => {
  const dupa = (prefix: string): Liber => REFUZATE_V35.find((r) => r.nume.startsWith(prefix))!.doc as Liber;
  for (const p of ['RI0 ', 'RI1 ']) {
    assert.deepEqual(verificaVnO(dupa(p), 34), [], p);
    assert.deepEqual(verificaPanaLaO(dupa(p), 34), [], p);
    assert.deepEqual(categoriiO(verificaPanaLaO(dupa(p), 35)), ['ciocnire'], p);
  }
  // Aceeași operație într-un v35 e primită: doar versiunea o face nevalidă.
  assert.deepEqual(verificaPanaLaO({ ...dupa('RI0 '), schema: 35 }, 35), []);
});

test('(a) ușa aplicației primește documentele v35 valide exact ca pe hârtie', () => {
  const rele: string[] = [];
  for (const { nume, doc } of VALIDE_V35) {
    const r = usa(doc);
    if (!r.ok) { rele.push(`${nume}: refuzat (${r.motiv})`); continue; }
    const d = diferenta(r.doc, laApp(doc));
    if (d !== undefined) rele.push(`${nume}: ${d}`);
  }
  assert.deepEqual(rele, []);
});

test('(a) ușa aplicației refuză fiecare `incrucisari` stricat, cu motiv: calea câmpului, sau versiunea v34', () => {
  const rele: string[] = [];
  for (const c of REFUZATE_V35.filter((x) => esteNou(x.nume) && !primitDeApp((x.doc as Liber)['schema']))) {
    const r = usa(c.doc);
    if (r.ok) { rele.push(`${c.nume}: primit (${c.motiv})`); continue; }
    if (c.text !== undefined) {
      if (!r.motiv.includes(c.text)) rele.push(`${c.nume}: motivul „${r.motiv.slice(0, 200)}” nu spune „${c.text}”`);
      continue;
    }
    const s = (c.doc as Liber)['schema'];
    const bun = s === 34 ? /v34/.test(r.motiv) : r.motiv.includes(c.camp);
    if (!bun) rele.push(`${c.nume}: motivul „${r.motiv.slice(0, 240)}” nu ${s === 34 ? 'spune v34' : `numește ${c.camp}`}`);
  }
  assert.deepEqual(rele, []);
});

test('(a) ușa aplicației refuză și restul documentelor stricate ale versiunilor de dinainte (cu motiv)', () => {
  const rele: string[] = [];
  for (const c of REFUZATE_V35.filter((x) => !esteNou(x.nume))) {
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
    ...VALIDE_V35.map((c) => c.doc), ...REFUZATE_V35.map((c) => c.doc),
    { schema: 34, rev: 0 }, { schema: 35, rev: 0 }, { schema: 36, rev: 0 }, { schema: 34.5 }, { schema: '35' }, null, 'text',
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
  // Un v34 cu `incrucisari` e refuzat și de ușa întreagă, nu migrat pe tăcute, cu motivul migrării.
  for (const p of ['RI0 ', 'RI1 ']) {
    const c = REFUZATE_V35.find((r) => r.nume.startsWith(p));
    assert.ok(c, p);
    const r = usa(c.doc);
    assert.ok(!r.ok && /are deja `incrucisari`.*v35 îl aduce: nu e un document v34 valid/.test(String(r.motiv)), `${p}: ${r.ok ? 'primit' : String(r.motiv)}`);
  }
});
