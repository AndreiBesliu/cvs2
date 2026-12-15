/**
 * Documentul v44 (felia 20.1↑f-3, ADR 0350, „Forma în document (20.1↑f-3)”: zona finisării și a degroșării; ușa: ADR 0024,
 * 0070) judecat de oracolul documentului (partea v44 de la capătul lui `test/oracles/document.ts`, cu cazurile la capătul lui
 * `test/oracles/document.cazuri.ts`, scrise din ADR). Ca `document.v43.oracol.test.ts`, pe care îl continuă:
 * - „(o) …”: oracolul singur, pe hârtie: documentele v44 valide trec neschimbate, cele v43 și mai vechi urcă doar cu numărul,
 *   un v43 cu `zona` e o ciocnire, refuzurile au categoria și câmpul lor;
 * - „(a) …”: ușa aplicației (`incarca`) pe aceleași cazuri: primește exact ce e pe hârtie, refuză ce e pe hârtie, cu motiv;
 * - „(u) …”: ușa documentului curent (ADR 0070 §2, `incarcaCurent`): migrările pe o versiune întreagă 1 … 43.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { incarca } from '../../src/model/incarcare.ts';
import { incarcaCurent } from '../../src/model/usaCurenta.ts';
import { VERSIUNE_SCHEMA } from '../../src/model/document.ts';
import {
  CAMPURI_NOI_O, categoriiO, diferenta, ridicaPanaLaO, SCHEMA_CURENTA_O, SCHEMA_V44_O, usaCurentaO, verificaO,
  verificaPanaLaO, verificaPanaLaV43O, verificaPanaLaV44O, verificaVnO, type Liber,
} from '../oracles/document.ts';
import { cuSchema, REFUZATE_V44, VALIDE_V43, VALIDE_V44, VECHI_NOI } from '../oracles/document.cazuri.ts';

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
const usaV44 = (d: unknown): string[] => verificaPanaLaV44O(d);
const esteNou = (nume: string): boolean => /^(R01|Z[CN]\d+) /.test(nume);
const primitDeApp = (s: unknown): boolean => typeof s === 'number' && Number.isInteger(s) && s > 44 && s <= (VERSIUNE_SCHEMA as number);

test('(o) versiunea: oracolul, aplicația și câmpul nou al operației (`zona`, ciocnirea migrării)', () => {
  assert.ok(SCHEMA_CURENTA_O >= 44);
  assert.ok((VERSIUNE_SCHEMA as number) >= 44);
  assert.equal(SCHEMA_V44_O, 44);
  assert.deepEqual(CAMPURI_NOI_O[44], ['zona']);
});

test('(o) documentele v44 valide: contractul și ușa v44 le primesc neschimbate; ușa v43 le refuză', () => {
  const rele: string[] = [];
  for (const { nume, doc } of VALIDE_V44) {
    const p = verificaVnO(doc, 44);
    if (p.length > 0) rele.push(`${nume}: contractul v44 îl refuză (${p.slice(0, 3).join('; ')})`);
    const u = usaV44(doc);
    if (u.length > 0) rele.push(`${nume}: ușa v44 îl refuză (${u.slice(0, 3).join('; ')})`);
    const d = diferenta(ridicaPanaLaO(doc, 44), doc);
    if (d !== undefined) rele.push(`${nume}: ușa v44 îl schimbă (${d})`);
    const c = verificaO(doc);
    if (c.length > 0) rele.push(`${nume}: ușa curentă îl refuză (${c.slice(0, 3).join('; ')})`);
    const v43 = categoriiO(verificaPanaLaV43O(doc));
    if (JSON.stringify(v43) !== JSON.stringify(['schema'])) rele.push(`${nume}: ușa v43 dă ${v43.join(', ') || 'primit'}, nu [schema]`);
  }
  assert.deepEqual(rele, []);
  assert.equal(VALIDE_V44.length, VALIDE_V43.length + 9);
});

test('(o) documentele v43 valide și cele mai vechi urcă la v44 doar cu numărul', () => {
  for (const { nume, doc } of VALIDE_V43) {
    assert.deepEqual(usaV44(doc), [], nume);
    assert.equal(diferenta(ridicaPanaLaO(doc, 44), cuSchema(doc, 44)), undefined, nume);
  }
  for (const { versiune, doc } of VECHI_NOI) {
    assert.deepEqual(usaV44(doc), [], `un v${versiune} la ușa v44`);
    assert.equal(diferenta(ridicaPanaLaO(doc, 44), cuSchema(doc, 44)), undefined, `un v${versiune} adus la v44: doar numărul`);
  }
});

test('(o) refuzurile v44: fiecare document stricat are exact categoria lui, iar motivul numește câmpul', () => {
  const rele: string[] = [];
  for (const r of REFUZATE_V44) {
    const p = usaV44(r.doc);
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
  assert.equal(REFUZATE_V44.filter((r) => /^Z[CN]\d+ /.test(r.nume)).length, 24);
});

test('(o) ciocnirea v43 → v44 (ADR 0350): `zona` e necunoscută (deci permisă) la v43, iar migrarea o refuză', () => {
  const dupa = (prefix: string): Liber => REFUZATE_V44.find((r) => r.nume.startsWith(prefix))!.doc as Liber;
  for (const p of ['ZC0 ', 'ZC1 ']) {
    assert.deepEqual(verificaVnO(dupa(p), 43), [], p);
    assert.deepEqual(verificaPanaLaO(dupa(p), 43), [], p);
    assert.deepEqual(categoriiO(verificaPanaLaO(dupa(p), 44)), ['ciocnire'], p);
  }
  // Aceeași zonă într-un v44 e primită (ZC1 are o zonă text, refuzată și la v44).
  assert.deepEqual(verificaPanaLaO({ ...dupa('ZC0 '), schema: 44 }, 44), []);
  assert.deepEqual(categoriiO(verificaPanaLaO({ ...dupa('ZC1 '), schema: 44 }, 44)), ['zona']);
});

test('(a) ușa aplicației primește documentele v44 valide exact ca pe hârtie', () => {
  const rele: string[] = [];
  for (const { nume, doc } of VALIDE_V44) {
    const r = usa(doc);
    if (!r.ok) { rele.push(`${nume}: refuzat (${r.motiv})`); continue; }
    const d = diferenta(r.doc, laApp(doc));
    if (d !== undefined) rele.push(`${nume}: ${d}`);
  }
  assert.deepEqual(rele, []);
});

test('(a) ușa aplicației refuză fiecare zonă stricată, cu motiv: zona, sau versiunea v43', () => {
  const rele: string[] = [];
  for (const c of REFUZATE_V44.filter((x) => esteNou(x.nume) && !primitDeApp((x.doc as Liber)['schema']))) {
    const r = usa(c.doc);
    if (r.ok) { rele.push(`${c.nume}: primit (${c.motiv})`); continue; }
    if (c.text !== undefined) {
      if (!r.motiv.includes(c.text)) rele.push(`${c.nume}: motivul „${r.motiv.slice(0, 200)}” nu spune „${c.text}”`);
      continue;
    }
    const s = (c.doc as Liber)['schema'];
    const bun = s === 43 ? /v43/.test(r.motiv) : /zona/.test(r.motiv);
    if (!bun) rele.push(`${c.nume}: motivul „${r.motiv.slice(0, 240)}” nu ${s === 43 ? 'spune v43' : 'numește zona'}`);
  }
  assert.deepEqual(rele, []);
});

test('(u) ușa documentului curent: null pe o versiune întreagă de la 1 până sub a ei (migrările), altfel exact ce dă ușa întreagă', () => {
  const rele: string[] = [];
  const toate: unknown[] = [
    ...VALIDE_V44.map((c) => c.doc), ...REFUZATE_V44.map((c) => c.doc),
    { schema: 43, rev: 0 }, { schema: 44, rev: 0 }, { schema: 45, rev: 0 }, { schema: 43.5 }, { schema: '44' }, null, 'text',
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
  // Un v43 cu `zona` e refuzat și de ușa întreagă, nu migrat pe tăcute, cu motivul migrării.
  for (const p of ['ZC0 ', 'ZC1 ']) {
    const c = REFUZATE_V44.find((r) => r.nume.startsWith(p));
    assert.ok(c, p);
    const r = usa(c.doc);
    assert.ok(!r.ok && /are deja `zona`, pe care v44 o aduce: nu e un document v43 valid/.test(String(r.motiv)), `${p}: ${r.ok ? 'primit' : String(r.motiv)}`);
  }
});
