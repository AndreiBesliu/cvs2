/**
 * Documentul v39 (felia 16.B↑e-4, ADR 0306 §4, „Documentul (v39)”: perna (Raised Round), câmpul `perna` al operației; ușa: ADR
 * 0024, 0070) judecat de oracolul documentului (partea v39 de la capătul lui `test/oracles/document.ts`, cu cazurile la capătul
 * lui `test/oracles/document.cazuri.ts`, scrise din ADR). Ca `document.v35.oracol.test.ts` (și v38, pe care îl continuă):
 * - „(o) …”: oracolul singur, pe hârtie: documentele v39 valide trec neschimbate, cele v38 și mai vechi urcă doar cu numărul,
 *   un v38 cu `perna` e o ciocnire, refuzurile au categoria și câmpul lor;
 * - „(a) …”: ușa aplicației (`incarca`) pe aceleași cazuri: primește exact ce e pe hârtie, refuză ce e pe hârtie, cu motiv;
 * - „(u) …”: ușa documentului curent (ADR 0070 §2, `incarcaCurent`): migrările pe o versiune întreagă 1 … 38.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { incarca } from '../../src/model/incarcare.ts';
import { incarcaCurent } from '../../src/model/usaCurenta.ts';
import { VERSIUNE_SCHEMA } from '../../src/model/document.ts';
import {
  CAMPURI_NOI_O, categoriiO, diferenta, ridicaPanaLaO, SCHEMA_CURENTA_O, SCHEMA_V39_O, usaCurentaO, verificaO, verificaPanaLaO,
  verificaPanaLaV38O, verificaPanaLaV39O, verificaVnO, type Liber,
} from '../oracles/document.ts';
import { cuSchema, REFUZATE_V39, VALIDE_V38, VALIDE_V39, VECHI_NOI } from '../oracles/document.cazuri.ts';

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
const usaV39 = (d: unknown): string[] => verificaPanaLaV39O(d);
const esteNou = (nume: string): boolean => /^(R01|PR\d+) /.test(nume);
/** Un refuz „scris de o versiune mai nouă” al ușii v39 (R01, un v40) pe care o aplicație mai nouă l-ar primi. */
const primitDeApp = (s: unknown): boolean => typeof s === 'number' && Number.isInteger(s) && s > 39 && s <= (VERSIUNE_SCHEMA as number);

test('(o) versiunea: oracolul, aplicația și câmpul nou al operației (`perna`, ciocnirea migrării)', () => {
  assert.ok(SCHEMA_CURENTA_O >= 39);
  assert.ok((VERSIUNE_SCHEMA as number) >= 39);
  assert.equal(SCHEMA_V39_O, 39);
  assert.deepEqual(CAMPURI_NOI_O[39], ['perna']);
});

test('(o) documentele v39 valide: contractul și ușa v39 le primesc neschimbate; ușa v38 le refuză', () => {
  const rele: string[] = [];
  for (const { nume, doc } of VALIDE_V39) {
    const p = verificaVnO(doc, 39);
    if (p.length > 0) rele.push(`${nume}: contractul v39 îl refuză (${p.slice(0, 3).join('; ')})`);
    const u = usaV39(doc);
    if (u.length > 0) rele.push(`${nume}: ușa v39 îl refuză (${u.slice(0, 3).join('; ')})`);
    const d = diferenta(ridicaPanaLaO(doc, 39), doc);
    if (d !== undefined) rele.push(`${nume}: ușa v39 îl schimbă (${d})`);
    const c = verificaO(doc);
    if (c.length > 0) rele.push(`${nume}: ușa curentă îl refuză (${c.slice(0, 3).join('; ')})`);
    const v38 = categoriiO(verificaPanaLaV38O(doc));
    if (JSON.stringify(v38) !== JSON.stringify(['schema'])) rele.push(`${nume}: ușa v38 dă ${v38.join(', ') || 'primit'}, nu [schema]`);
  }
  assert.deepEqual(rele, []);
  assert.equal(VALIDE_V39.length, VALIDE_V38.length + 7);
});

test('(o) documentele v38 valide și cele mai vechi urcă la v39 doar cu numărul', () => {
  for (const { nume, doc } of VALIDE_V38) {
    assert.deepEqual(usaV39(doc), [], nume);
    assert.equal(diferenta(ridicaPanaLaO(doc, 39), cuSchema(doc, 39)), undefined, nume);
  }
  for (const { versiune, doc } of VECHI_NOI) {
    assert.deepEqual(usaV39(doc), [], `un v${versiune} la ușa v39`);
    assert.equal(diferenta(ridicaPanaLaO(doc, 39), cuSchema(doc, 39)), undefined, `un v${versiune} adus la v39: doar numărul`);
  }
});

test('(o) refuzurile v39: fiecare document stricat are exact categoria lui, iar motivul numește câmpul', () => {
  const rele: string[] = [];
  for (const r of REFUZATE_V39) {
    const p = usaV39(r.doc);
    if (JSON.stringify(categoriiO(p)) !== JSON.stringify([r.categorie])) {
      rele.push(`${r.nume}: ${p.length === 0 ? 'primit' : `categoriile ${categoriiO(p).join(', ')} (${p.slice(0, 3).join('; ')})`}, nu ${r.categorie}`);
      continue;
    }
    if (!esteNou(r.nume) || r.camp === 'schema' || r.text !== undefined) continue;
    const loc = cuParanteze(r.camp);
    if (!p.some((m) => m.includes(loc))) rele.push(`${r.nume}: niciun motiv nu numește ${loc} (${p.join('; ')})`);
  }
  assert.deepEqual(rele, []);
  assert.equal(REFUZATE_V39.filter((r) => /^PR\d+ /.test(r.nume)).length, 14);
});

test('(o) ciocnirea v38 → v39 (ADR 0306 §4): `perna` e necunoscut (deci permis) la v38, iar migrarea îl refuză', () => {
  const dupa = (prefix: string): Liber => REFUZATE_V39.find((r) => r.nume.startsWith(prefix))!.doc as Liber;
  for (const p of ['PR0 ', 'PR1 ']) {
    assert.deepEqual(verificaVnO(dupa(p), 38), [], p);
    assert.deepEqual(verificaPanaLaO(dupa(p), 38), [], p);
    assert.deepEqual(categoriiO(verificaPanaLaO(dupa(p), 39)), ['ciocnire'], p);
  }
  // Aceeași operație într-un v39 e primită: doar versiunea o face nevalidă.
  assert.deepEqual(verificaPanaLaO({ ...dupa('PR0 '), schema: 39 }, 39), []);
});

test('(a) ușa aplicației primește documentele v39 valide exact ca pe hârtie', () => {
  const rele: string[] = [];
  for (const { nume, doc } of VALIDE_V39) {
    const r = usa(doc);
    if (!r.ok) { rele.push(`${nume}: refuzat (${r.motiv})`); continue; }
    const d = diferenta(r.doc, laApp(doc));
    if (d !== undefined) rele.push(`${nume}: ${d}`);
  }
  assert.deepEqual(rele, []);
});

test('(a) ușa aplicației refuză fiecare `perna` stricată, cu motiv: calea câmpului, sau versiunea v38', () => {
  const rele: string[] = [];
  for (const c of REFUZATE_V39.filter((x) => esteNou(x.nume) && !primitDeApp((x.doc as Liber)['schema']))) {
    const r = usa(c.doc);
    if (r.ok) { rele.push(`${c.nume}: primit (${c.motiv})`); continue; }
    if (c.text !== undefined) {
      if (!r.motiv.includes(c.text)) rele.push(`${c.nume}: motivul „${r.motiv.slice(0, 200)}” nu spune „${c.text}”`);
      continue;
    }
    const s = (c.doc as Liber)['schema'];
    const bun = s === 38 ? /v38/.test(r.motiv) : r.motiv.includes(c.camp);
    if (!bun) rele.push(`${c.nume}: motivul „${r.motiv.slice(0, 240)}” nu ${s === 38 ? 'spune v38' : `numește ${c.camp}`}`);
  }
  assert.deepEqual(rele, []);
});

test('(a) ușa aplicației refuză și restul documentelor stricate ale versiunilor de dinainte (cu motiv)', () => {
  const rele: string[] = [];
  for (const c of REFUZATE_V39.filter((x) => !esteNou(x.nume))) {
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
    ...VALIDE_V39.map((c) => c.doc), ...REFUZATE_V39.map((c) => c.doc),
    { schema: 38, rev: 0 }, { schema: 39, rev: 0 }, { schema: 40, rev: 0 }, { schema: 38.5 }, { schema: '39' }, null, 'text',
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
  // Un v38 cu `perna` e refuzat și de ușa întreagă, nu migrat pe tăcute, cu motivul migrării.
  for (const p of ['PR0 ', 'PR1 ']) {
    const c = REFUZATE_V39.find((r) => r.nume.startsWith(p));
    assert.ok(c, p);
    const r = usa(c.doc);
    assert.ok(!r.ok && /are deja `perna`.*v39 îl aduce: nu e un document v38 valid/.test(String(r.motiv)), `${p}: ${r.ok ? 'primit' : String(r.motiv)}`);
  }
});
