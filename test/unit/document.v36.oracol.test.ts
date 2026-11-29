/**
 * Documentul v36 (felia 16.B↑d, ADR 0306 §3, „Documentul (v36)”: teșirea cu profil, felul `tesire` cu câmpul `tesire`; ușa: ADR
 * 0024, 0070) judecat de oracolul documentului (partea v36 de la capătul lui `test/oracles/document.ts`, cu cazurile la capătul
 * lui `test/oracles/document.cazuri.ts`, scrise din ADR). Ca `document.v35.oracol.test.ts`, pe care îl continuă:
 * - „(o) …”: oracolul singur, pe hârtie: documentele v36 valide trec neschimbate, cele v35 și mai vechi urcă doar cu numărul,
 *   un v35 cu `tesire` e o ciocnire, refuzurile au categoria și câmpul lor;
 * - „(a) …”: ușa aplicației (`incarca`) pe aceleași cazuri: primește exact ce e pe hârtie, refuză ce e pe hârtie, cu motiv;
 * - „(u) …”: ușa documentului curent (ADR 0070 §2, `incarcaCurent`): migrările pe o versiune întreagă 1 … 35.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { incarca } from '../../src/model/incarcare.ts';
import { incarcaCurent } from '../../src/model/usaCurenta.ts';
import { VERSIUNE_SCHEMA } from '../../src/model/document.ts';
import {
  CAMPURI_NOI_O, categoriiO, diferenta, ridicaPanaLaO, SCHEMA_CURENTA_O, SCHEMA_V36_O, usaCurentaO, verificaO, verificaPanaLaO,
  verificaPanaLaV35O, verificaPanaLaV36O, verificaVnO, type Liber,
} from '../oracles/document.ts';
import { cuSchema, REFUZATE_V36, VALIDE_V35, VALIDE_V36, VECHI_NOI } from '../oracles/document.cazuri.ts';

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
const usaV36 = (d: unknown): string[] => verificaPanaLaV36O(d);
const esteNou = (nume: string): boolean => /^(R01|RS\d+) /.test(nume);
/** Un refuz „scris de o versiune mai nouă” al ușii v36 (R01, un v37) pe care o aplicație mai nouă l-ar primi. */
const primitDeApp = (s: unknown): boolean => typeof s === 'number' && Number.isInteger(s) && s > 36 && s <= (VERSIUNE_SCHEMA as number);

test('(o) versiunea: oracolul, aplicația și câmpul nou al operației (`tesire`, ciocnirea migrării)', () => {
  assert.ok(SCHEMA_CURENTA_O >= 36);
  assert.ok((VERSIUNE_SCHEMA as number) >= 36);
  assert.equal(SCHEMA_V36_O, 36);
  assert.deepEqual(CAMPURI_NOI_O[36], ['tesire']);
});

test('(o) documentele v36 valide: contractul și ușa v36 le primesc neschimbate; ușa v35 le refuză', () => {
  const rele: string[] = [];
  for (const { nume, doc } of VALIDE_V36) {
    const p = verificaVnO(doc, 36);
    if (p.length > 0) rele.push(`${nume}: contractul v36 îl refuză (${p.slice(0, 3).join('; ')})`);
    const u = usaV36(doc);
    if (u.length > 0) rele.push(`${nume}: ușa v36 îl refuză (${u.slice(0, 3).join('; ')})`);
    const d = diferenta(ridicaPanaLaO(doc, 36), doc);
    if (d !== undefined) rele.push(`${nume}: ușa v36 îl schimbă (${d})`);
    const c = verificaO(doc);
    if (c.length > 0) rele.push(`${nume}: ușa curentă îl refuză (${c.slice(0, 3).join('; ')})`);
    const v35 = categoriiO(verificaPanaLaV35O(doc));
    if (JSON.stringify(v35) !== JSON.stringify(['schema'])) rele.push(`${nume}: ușa v35 dă ${v35.join(', ') || 'primit'}, nu [schema]`);
  }
  assert.deepEqual(rele, []);
  assert.equal(VALIDE_V36.length, VALIDE_V35.length + 7);
});

test('(o) documentele v35 valide și cele mai vechi urcă la v36 doar cu numărul', () => {
  for (const { nume, doc } of VALIDE_V35) {
    assert.deepEqual(usaV36(doc), [], nume);
    assert.equal(diferenta(ridicaPanaLaO(doc, 36), cuSchema(doc, 36)), undefined, nume);
  }
  for (const { versiune, doc } of VECHI_NOI) {
    assert.deepEqual(usaV36(doc), [], `un v${versiune} la ușa v36`);
    assert.equal(diferenta(ridicaPanaLaO(doc, 36), cuSchema(doc, 36)), undefined, `un v${versiune} adus la v36: doar numărul`);
  }
});

test('(o) refuzurile v36: fiecare document stricat are exact categoria lui, iar motivul numește câmpul', () => {
  const rele: string[] = [];
  for (const r of REFUZATE_V36) {
    const p = usaV36(r.doc);
    if (JSON.stringify(categoriiO(p)) !== JSON.stringify([r.categorie])) {
      rele.push(`${r.nume}: ${p.length === 0 ? 'primit' : `categoriile ${categoriiO(p).join(', ')} (${p.slice(0, 3).join('; ')})`}, nu ${r.categorie}`);
      continue;
    }
    if (!esteNou(r.nume) || r.camp === 'schema' || r.text !== undefined) continue;
    const loc = cuParanteze(r.camp);
    if (!p.some((m) => m.includes(loc))) rele.push(`${r.nume}: niciun motiv nu numește ${loc} (${p.join('; ')})`);
  }
  assert.deepEqual(rele, []);
  assert.equal(REFUZATE_V36.filter((r) => /^RS\d+ /.test(r.nume)).length, 19);
});

test('(o) ciocnirea v35 → v36 (ADR 0306 §3): `tesire` e necunoscut (deci permis) la v35, iar migrarea îl refuză', () => {
  const dupa = (prefix: string): Liber => REFUZATE_V36.find((r) => r.nume.startsWith(prefix))!.doc as Liber;
  assert.deepEqual(verificaVnO(dupa('RS0 '), 35), []);
  assert.deepEqual(verificaPanaLaO(dupa('RS0 '), 35), []);
  assert.deepEqual(categoriiO(verificaPanaLaO(dupa('RS0 '), 36)), ['ciocnire']);
  // Aceeași operație într-un v36 e primită: doar versiunea o face nevalidă.
  assert.deepEqual(verificaPanaLaO({ ...dupa('RS0 '), schema: 36 }, 36), []);
  // Felul `tesire` îl refuză chiar contractul v35 (un fel necunoscut).
  const fel = verificaVnO({ ...(VALIDE_V36.find((c) => c.nume.startsWith('TS01 '))!.doc as Liber), schema: 35 }, 35);
  assert.deepEqual(categoriiO(fel), ['operatie']);
});

test('(a) ușa aplicației primește documentele v36 valide exact ca pe hârtie', () => {
  const rele: string[] = [];
  for (const { nume, doc } of VALIDE_V36) {
    const r = usa(doc);
    if (!r.ok) { rele.push(`${nume}: refuzat (${r.motiv})`); continue; }
    const d = diferenta(r.doc, laApp(doc));
    if (d !== undefined) rele.push(`${nume}: ${d}`);
  }
  assert.deepEqual(rele, []);
});

test('(a) ușa aplicației refuză fiecare `tesire` stricat, cu motiv: calea câmpului, sau versiunea v35', () => {
  const rele: string[] = [];
  for (const c of REFUZATE_V36.filter((x) => esteNou(x.nume) && !primitDeApp((x.doc as Liber)['schema']))) {
    const r = usa(c.doc);
    if (r.ok) { rele.push(`${c.nume}: primit (${c.motiv})`); continue; }
    if (c.text !== undefined) {
      if (!r.motiv.includes(c.text)) rele.push(`${c.nume}: motivul „${r.motiv.slice(0, 200)}” nu spune „${c.text}”`);
      continue;
    }
    const s = (c.doc as Liber)['schema'];
    const bun = s === 35 ? /v35/.test(r.motiv) : r.motiv.includes(c.camp);
    if (!bun) rele.push(`${c.nume}: motivul „${r.motiv.slice(0, 240)}” nu ${s === 35 ? 'spune v35' : `numește ${c.camp}`}`);
  }
  assert.deepEqual(rele, []);
});

test('(a) ușa aplicației refuză și restul documentelor stricate ale versiunilor de dinainte (cu motiv)', () => {
  const rele: string[] = [];
  for (const c of REFUZATE_V36.filter((x) => !esteNou(x.nume))) {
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
    ...VALIDE_V36.map((c) => c.doc), ...REFUZATE_V36.map((c) => c.doc),
    { schema: 35, rev: 0 }, { schema: 36, rev: 0 }, { schema: 37, rev: 0 }, { schema: 35.5 }, { schema: '36' }, null, 'text',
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
  // Un v35 cu `tesire` e refuzat și de ușa întreagă, nu migrat pe tăcute, cu motivul migrării.
  const c = REFUZATE_V36.find((r) => r.nume.startsWith('RS0 '));
  assert.ok(c);
  const r = usa(c.doc);
  assert.ok(!r.ok && /are deja `tesire`.*v36 îl aduce: nu e un document v35 valid/.test(String(r.motiv)), `RS0: ${r.ok ? 'primit' : String(r.motiv)}`);
  // Un v35 cu o operație de felul `tesire`, fără câmpul ei: tot migrarea îl refuză, cu motivul ei (felul, nu câmpul).
  const fel = copie(VALIDE_V36.find((x) => x.nume.startsWith('TS01 '))!.doc) as { schema: number; piese: Array<{ operatii: Array<Record<string, unknown>> }> };
  fel.schema = 35;
  for (const p of fel.piese) for (const o of p.operatii) if (o['tip'] === 'tesire') delete o['tesire'];
  const rf = usa(fel);
  assert.ok(!rf.ok && /e o teșire, pe care v36 o aduce: nu e un document v35 valid/.test(String(rf.motiv)), `felul: ${rf.ok ? 'primit' : String(rf.motiv)}`);
});
