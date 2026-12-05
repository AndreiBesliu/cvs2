/**
 * Documentul v41 (felia 17.A↑b, ADR 0307, „Documentul (v41)”: textura din freză, felul `textura` și câmpul `textura` al operației; ușa: ADR
 * 0024, 0070) judecat de oracolul documentului (partea v41 de la capătul lui `test/oracles/document.ts`, cu cazurile la capătul
 * lui `test/oracles/document.cazuri.ts`, scrise din ADR). Ca `document.v39.oracol.test.ts` (și v40, pe care îl continuă):
 * - „(o) …”: oracolul singur, pe hârtie: documentele v41 valide trec neschimbate, cele v40 și mai vechi urcă doar cu numărul,
 *   un v40 cu `textura` e o ciocnire, refuzurile au categoria și câmpul lor;
 * - „(a) …”: ușa aplicației (`incarca`) pe aceleași cazuri: primește exact ce e pe hârtie, refuză ce e pe hârtie, cu motiv;
 * - „(u) …”: ușa documentului curent (ADR 0070 §2, `incarcaCurent`): migrările pe o versiune întreagă 1 … 40.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { incarca } from '../../src/model/incarcare.ts';
import { incarcaCurent } from '../../src/model/usaCurenta.ts';
import { VERSIUNE_SCHEMA } from '../../src/model/document.ts';
import {
  CAMPURI_NOI_O, categoriiO, diferenta, ridicaPanaLaO, SCHEMA_CURENTA_O, SCHEMA_V41_O, usaCurentaO, verificaO, verificaPanaLaO,
  verificaPanaLaV40O, verificaPanaLaV41O, verificaVnO, type Liber,
} from '../oracles/document.ts';
import { cuSchema, REFUZATE_V41, VALIDE_V40, VALIDE_V41, VECHI_NOI } from '../oracles/document.cazuri.ts';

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
const usaV41 = (d: unknown): string[] => verificaPanaLaV41O(d);
const esteNou = (nume: string): boolean => /^(R01|TX\d+) /.test(nume);
/** Un refuz „scris de o versiune mai nouă” al ușii v41 (R01, un v42) pe care o aplicație mai nouă l-ar primi. */
const primitDeApp = (s: unknown): boolean => typeof s === 'number' && Number.isInteger(s) && s > 41 && s <= (VERSIUNE_SCHEMA as number);

test('(o) versiunea: oracolul, aplicația și câmpul nou al operației (`textura`, ciocnirea migrării)', () => {
  assert.ok(SCHEMA_CURENTA_O >= 41);
  assert.ok((VERSIUNE_SCHEMA as number) >= 41);
  assert.equal(SCHEMA_V41_O, 41);
  assert.deepEqual(CAMPURI_NOI_O[41], ['textura']);
});

test('(o) documentele v41 valide: contractul și ușa v41 le primesc neschimbate; ușa v40 le refuză', () => {
  const rele: string[] = [];
  for (const { nume, doc } of VALIDE_V41) {
    const p = verificaVnO(doc, 41);
    if (p.length > 0) rele.push(`${nume}: contractul v41 îl refuză (${p.slice(0, 3).join('; ')})`);
    const u = usaV41(doc);
    if (u.length > 0) rele.push(`${nume}: ușa v41 îl refuză (${u.slice(0, 3).join('; ')})`);
    const d = diferenta(ridicaPanaLaO(doc, 41), doc);
    if (d !== undefined) rele.push(`${nume}: ușa v41 îl schimbă (${d})`);
    const c = verificaO(doc);
    if (c.length > 0) rele.push(`${nume}: ușa curentă îl refuză (${c.slice(0, 3).join('; ')})`);
    const v40 = categoriiO(verificaPanaLaV40O(doc));
    if (JSON.stringify(v40) !== JSON.stringify(['schema'])) rele.push(`${nume}: ușa v40 dă ${v40.join(', ') || 'primit'}, nu [schema]`);
  }
  assert.deepEqual(rele, []);
  assert.equal(VALIDE_V41.length, VALIDE_V40.length + 6);
});

test('(o) documentele v40 valide și cele mai vechi urcă la v41 doar cu numărul', () => {
  for (const { nume, doc } of VALIDE_V40) {
    assert.deepEqual(usaV41(doc), [], nume);
    assert.equal(diferenta(ridicaPanaLaO(doc, 41), cuSchema(doc, 41)), undefined, nume);
  }
  for (const { versiune, doc } of VECHI_NOI) {
    assert.deepEqual(usaV41(doc), [], `un v${versiune} la ușa v41`);
    assert.equal(diferenta(ridicaPanaLaO(doc, 41), cuSchema(doc, 41)), undefined, `un v${versiune} adus la v41: doar numărul`);
  }
});

test('(o) refuzurile v41: fiecare document stricat are exact categoria lui, iar motivul numește câmpul', () => {
  const rele: string[] = [];
  for (const r of REFUZATE_V41) {
    const p = usaV41(r.doc);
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
  assert.equal(REFUZATE_V41.filter((r) => /^TX\d+ /.test(r.nume)).length, 17);
});

test('(o) ciocnirea v40 → v41 (ADR 0307): `textura` e necunoscut (deci permis) la v40, iar migrarea îl refuză', () => {
  const dupa = (prefix: string): Liber => REFUZATE_V41.find((r) => r.nume.startsWith(prefix))!.doc as Liber;
  for (const p of ['TX0 ']) {
    assert.deepEqual(verificaVnO(dupa(p), 40), [], p);
    assert.deepEqual(verificaPanaLaO(dupa(p), 40), [], p);
    assert.deepEqual(categoriiO(verificaPanaLaO(dupa(p), 41)), ['ciocnire'], p);
  }
  // Aceeași operație într-un v41 e primită: doar versiunea o face nevalidă.
  assert.deepEqual(verificaPanaLaO({ ...dupa('TX0 '), schema: 41 }, 41), []);
});

test('(a) ușa aplicației primește documentele v41 valide exact ca pe hârtie', () => {
  const rele: string[] = [];
  for (const { nume, doc } of VALIDE_V41) {
    const r = usa(doc);
    if (!r.ok) { rele.push(`${nume}: refuzat (${r.motiv})`); continue; }
    const d = diferenta(r.doc, laApp(doc));
    if (d !== undefined) rele.push(`${nume}: ${d}`);
  }
  assert.deepEqual(rele, []);
});

test('(a) ușa aplicației refuză fiecare `textura` stricată, cu motiv: calea câmpului, sau versiunea v40', () => {
  const rele: string[] = [];
  for (const c of REFUZATE_V41.filter((x) => esteNou(x.nume) && !primitDeApp((x.doc as Liber)['schema']))) {
    const r = usa(c.doc);
    if (r.ok) { rele.push(`${c.nume}: primit (${c.motiv})`); continue; }
    if (c.text !== undefined) {
      if (!r.motiv.includes(c.text)) rele.push(`${c.nume}: motivul „${r.motiv.slice(0, 200)}” nu spune „${c.text}”`);
      continue;
    }
    const s = (c.doc as Liber)['schema'];
    const bun = s === 40 ? /v40/.test(r.motiv) : r.motiv.includes(c.camp);
    if (!bun) rele.push(`${c.nume}: motivul „${r.motiv.slice(0, 240)}” nu ${s === 40 ? 'spune v40' : `numește ${c.camp}`}`);
  }
  assert.deepEqual(rele, []);
});

test('(a) ușa aplicației refuză și restul documentelor stricate ale versiunilor de dinainte (cu motiv)', () => {
  const rele: string[] = [];
  for (const c of REFUZATE_V41.filter((x) => !esteNou(x.nume))) {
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
    ...VALIDE_V41.map((c) => c.doc), ...REFUZATE_V41.map((c) => c.doc),
    { schema: 40, rev: 0 }, { schema: 41, rev: 0 }, { schema: 42, rev: 0 }, { schema: 40.5 }, { schema: '41' }, null, 'text',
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
  // Un v40 cu `textura` e refuzat și de ușa întreagă, nu migrat pe tăcute, cu motivul migrării.
  for (const p of ['TX0 ']) {
    const c = REFUZATE_V41.find((r) => r.nume.startsWith(p));
    assert.ok(c, p);
    const r = usa(c.doc);
    assert.ok(!r.ok && /are deja `textura`.*v41 îl aduce: nu e un document v40 valid/.test(String(r.motiv)), `${p}: ${r.ok ? 'primit' : String(r.motiv)}`);
  }
});
