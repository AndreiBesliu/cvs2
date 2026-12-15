/**
 * Documentul v45 (felia 19.1↑l, ADR 0327: podeaua reliefului la planul zero, `podea: 'plan-zero'` în `finisare` și în
 * `degrosare`; ușa: ADR 0024, 0070) judecat de oracolul documentului (partea v45 de la capătul lui `test/oracles/document.ts`,
 * cu cazurile la capătul lui `test/oracles/document.cazuri.ts`, scrise din ADR). Ca `document.v44.oracol.test.ts`, pe care îl
 * continuă:
 * - „(o) …”: oracolul singur, pe hârtie: documentele v45 valide trec neschimbate, cele v44 și mai vechi urcă doar cu numărul,
 *   un v44 cu `podea` în `finisare` sau în `degrosare` e o ciocnire, refuzurile au categoria și câmpul lor;
 * - „(a) …”: ușa aplicației (`incarca`) pe aceleași cazuri: primește exact ce e pe hârtie, refuză ce e pe hârtie, cu motiv;
 * - „(u) …”: ușa documentului curent (ADR 0070 §2, `incarcaCurent`): migrările pe o versiune întreagă 1 … 44.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { incarca } from '../../src/model/incarcare.ts';
import { incarcaCurent } from '../../src/model/usaCurenta.ts';
import { VERSIUNE_SCHEMA } from '../../src/model/document.ts';
import {
  CAMPURI_NOI_O, categoriiO, diferenta, PODEA_PLAN_ZERO_O, ridicaPanaLaO, SCHEMA_CURENTA_O, SCHEMA_V45_O, usaCurentaO, verificaO,
  verificaPanaLaO, verificaPanaLaV44O, verificaPanaLaV45O, verificaVnO, type Liber,
} from '../oracles/document.ts';
import { cuSchema, REFUZATE_V45, VALIDE_V44, VALIDE_V45, VECHI_NOI } from '../oracles/document.cazuri.ts';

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
const usaV45 = (d: unknown): string[] => verificaPanaLaV45O(d);
const esteNou = (nume: string): boolean => /^(R01|MP\d+) /.test(nume);
/** Un refuz „scris de o versiune mai nouă” al ușii v45 (R01, un v46) pe care o aplicație mai nouă l-ar primi. */
const primitDeApp = (s: unknown): boolean => typeof s === 'number' && Number.isInteger(s) && s > 45 && s <= (VERSIUNE_SCHEMA as number);

test('(o) versiunea: oracolul, aplicația și câmpul nou al podelei (`podea`, ciocnirea migrării)', () => {
  assert.ok(SCHEMA_CURENTA_O >= 45);
  assert.ok((VERSIUNE_SCHEMA as number) >= 45);
  assert.equal(SCHEMA_V45_O, 45);
  assert.equal(PODEA_PLAN_ZERO_O, 'plan-zero');
  assert.deepEqual(CAMPURI_NOI_O[45], ['finisare.podea', 'degrosare.podea']);
});

test('(o) documentele v45 valide: contractul și ușa v45 le primesc neschimbate; ușa v44 le refuză', () => {
  const rele: string[] = [];
  for (const { nume, doc } of VALIDE_V45) {
    const p = verificaVnO(doc, 45);
    if (p.length > 0) rele.push(`${nume}: contractul v45 îl refuză (${p.slice(0, 3).join('; ')})`);
    const u = usaV45(doc);
    if (u.length > 0) rele.push(`${nume}: ușa v45 îl refuză (${u.slice(0, 3).join('; ')})`);
    const d = diferenta(ridicaPanaLaO(doc, 45), doc);
    if (d !== undefined) rele.push(`${nume}: ușa v45 îl schimbă (${d})`);
    const c = verificaO(doc);
    if (c.length > 0) rele.push(`${nume}: ușa curentă îl refuză (${c.slice(0, 3).join('; ')})`);
    const v44 = categoriiO(verificaPanaLaV44O(doc));
    if (JSON.stringify(v44) !== JSON.stringify(['schema'])) rele.push(`${nume}: ușa v44 dă ${v44.join(', ') || 'primit'}, nu [schema]`);
  }
  assert.deepEqual(rele, []);
  assert.equal(VALIDE_V45.length, VALIDE_V44.length + 7);
});

test('(o) documentele v44 valide și cele mai vechi urcă la v45 doar cu numărul', () => {
  for (const { nume, doc } of VALIDE_V44) {
    assert.deepEqual(usaV45(doc), [], nume);
    assert.equal(diferenta(ridicaPanaLaO(doc, 45), cuSchema(doc, 45)), undefined, nume);
  }
  for (const { versiune, doc } of VECHI_NOI) {
    assert.deepEqual(usaV45(doc), [], `un v${versiune} la ușa v45`);
    assert.equal(diferenta(ridicaPanaLaO(doc, 45), cuSchema(doc, 45)), undefined, `un v${versiune} adus la v45: doar numărul`);
  }
});

test('(o) refuzurile v45: fiecare document stricat are exact categoria lui, iar motivul numește câmpul', () => {
  const rele: string[] = [];
  for (const r of REFUZATE_V45) {
    const p = usaV45(r.doc);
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
  assert.equal(REFUZATE_V45.filter((r) => /^MP\d+ /.test(r.nume)).length, 8);
});

test('(o) ciocnirea v44 → v45 (ADR 0327): `podea` e necunoscut (deci permis) la v44, iar migrarea îl refuză', () => {
  const dupa = (prefix: string): Liber => REFUZATE_V45.find((r) => r.nume.startsWith(prefix))!.doc as Liber;
  for (const p of ['MP0 ', 'MP1 ', 'MP2 ']) {
    assert.deepEqual(verificaVnO(dupa(p), 44), [], p);
    assert.deepEqual(verificaPanaLaO(dupa(p), 44), [], p);
    assert.deepEqual(categoriiO(verificaPanaLaO(dupa(p), 45)), ['ciocnire'], p);
  }
  // Același câmp într-un v45 e primit: doar versiunea îl face nevalid (MP2 are `podea: null`, refuzat și la v45).
  for (const p of ['MP0 ', 'MP1 ']) assert.deepEqual(verificaPanaLaO({ ...dupa(p), schema: 45 }, 45), [], p);
  assert.deepEqual(categoriiO(verificaPanaLaO({ ...dupa('MP2 '), schema: 45 }, 45)), ['finisare']);
});

test('(a) ușa aplicației primește documentele v45 valide exact ca pe hârtie', () => {
  const rele: string[] = [];
  for (const { nume, doc } of VALIDE_V45) {
    const r = usa(doc);
    if (!r.ok) { rele.push(`${nume}: refuzat (${r.motiv})`); continue; }
    const d = diferenta(r.doc, laApp(doc));
    if (d !== undefined) rele.push(`${nume}: ${d}`);
  }
  assert.deepEqual(rele, []);
});

test('(a) ușa aplicației refuză fiecare podea stricată, cu motiv: calea câmpului, sau versiunea v44', () => {
  const rele: string[] = [];
  for (const c of REFUZATE_V45.filter((x) => esteNou(x.nume) && !primitDeApp((x.doc as Liber)['schema']))) {
    const r = usa(c.doc);
    if (r.ok) { rele.push(`${c.nume}: primit (${c.motiv})`); continue; }
    if (c.text !== undefined) {
      if (!r.motiv.includes(c.text)) rele.push(`${c.nume}: motivul „${r.motiv.slice(0, 200)}” nu spune „${c.text}”`);
      continue;
    }
    const s = (c.doc as Liber)['schema'];
    const bun = s === 44 ? /v44/.test(r.motiv) : r.motiv.includes(c.camp.split('.').at(-1)!);
    if (!bun) rele.push(`${c.nume}: motivul „${r.motiv.slice(0, 240)}” nu ${s === 44 ? 'spune v44' : `numește ${c.camp}`}`);
  }
  assert.deepEqual(rele, []);
});

test('(u) ușa documentului curent: null pe o versiune întreagă de la 1 până sub a ei (migrările), altfel exact ce dă ușa întreagă', () => {
  const rele: string[] = [];
  const toate: unknown[] = [
    ...VALIDE_V45.map((c) => c.doc), ...REFUZATE_V45.map((c) => c.doc),
    { schema: 44, rev: 0 }, { schema: 45, rev: 0 }, { schema: 46, rev: 0 }, { schema: 44.5 }, { schema: '45' }, null, 'text',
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
  // Un v44 cu `podea` e refuzat și de ușa întreagă, nu migrat pe tăcute, cu motivul migrării.
  for (const p of ['MP0 ', 'MP1 ', 'MP2 ']) {
    const c = REFUZATE_V45.find((r) => r.nume.startsWith(p));
    assert.ok(c, p);
    const r = usa(c.doc);
    assert.ok(!r.ok && /v45 îl folosește: nu e un document v44 valid/.test(String(r.motiv)), `${p}: ${r.ok ? 'primit' : String(r.motiv)}`);
  }
});
