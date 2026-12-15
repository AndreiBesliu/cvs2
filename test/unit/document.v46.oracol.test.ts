/**
 * Documentul v46 (felia 10.4↑y, ADR 0331 §4: cotele de poziție, o cotă de pe foaie cu felul `pozitie`; ușa: ADR 0024, 0070)
 * judecat de oracolul documentului (partea v46 de la capătul lui `test/oracles/document.ts`, cu cazurile la capătul lui
 * `test/oracles/document.cazuri.ts`, scrise din ADR). Ca `document.v45.oracol.test.ts`, pe care îl continuă:
 * - „(o) …”: oracolul singur, pe hârtie: documentele v46 valide trec neschimbate, cele v45 și mai vechi urcă doar cu numărul,
 *   un v45 cu o cotă de poziție e o ciocnire;
 * - „(a) …”: ușa aplicației (`incarca`) pe aceleași cazuri: primește exact ce e pe hârtie, refuză ce e pe hârtie, cu motiv;
 * - „(u) …”: ușa documentului curent (ADR 0070 §2, `incarcaCurent`): migrările pe o versiune întreagă 1 … 45.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { incarca } from '../../src/model/incarcare.ts';
import { incarcaCurent } from '../../src/model/usaCurenta.ts';
import { VERSIUNE_SCHEMA } from '../../src/model/document.ts';
import {
  CAMPURI_NOI_O, categoriiO, diferenta, FEL_COTA_POZITIE_O, ridicaPanaLaO, SCHEMA_CURENTA_O, SCHEMA_V46_O, usaCurentaO, verificaO,
  verificaPanaLaO, verificaPanaLaV45O, verificaPanaLaV46O, verificaVnO, type Liber,
} from '../oracles/document.ts';
import { cuSchema, REFUZATE_V46, VALIDE_V45, VALIDE_V46, VECHI_NOI } from '../oracles/document.cazuri.ts';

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
const usaV46 = (d: unknown): string[] => verificaPanaLaV46O(d);
const esteNou = (nume: string): boolean => /^(R01|CP\d+) /.test(nume);
/** Un refuz „scris de o versiune mai nouă” al ușii v46 (R01, un v47) pe care o aplicație mai nouă l-ar primi. */
const primitDeApp = (s: unknown): boolean => typeof s === 'number' && Number.isInteger(s) && s > 46 && s <= (VERSIUNE_SCHEMA as number);

test('(o) versiunea: oracolul, aplicația și felul nou al cotei (`pozitie`, ciocnirea migrării)', () => {
  assert.ok(SCHEMA_CURENTA_O >= 46);
  assert.ok((VERSIUNE_SCHEMA as number) >= 46);
  assert.equal(SCHEMA_V46_O, 46);
  assert.equal(FEL_COTA_POZITIE_O, 'pozitie');
  assert.deepEqual(CAMPURI_NOI_O[46], ['cota-fel:pozitie']);
});

test('(o) documentele v46 valide: contractul și ușa v46 le primesc neschimbate; ușa v45 le refuză', () => {
  const rele: string[] = [];
  for (const { nume, doc } of VALIDE_V46) {
    const p = verificaVnO(doc, 46);
    if (p.length > 0) rele.push(`${nume}: contractul v46 îl refuză (${p.slice(0, 3).join('; ')})`);
    const u = usaV46(doc);
    if (u.length > 0) rele.push(`${nume}: ușa v46 îl refuză (${u.slice(0, 3).join('; ')})`);
    const d = diferenta(ridicaPanaLaO(doc, 46), doc);
    if (d !== undefined) rele.push(`${nume}: ușa v46 îl schimbă (${d})`);
    const c = verificaO(doc);
    if (c.length > 0) rele.push(`${nume}: ușa curentă îl refuză (${c.slice(0, 3).join('; ')})`);
    const v45 = categoriiO(verificaPanaLaV45O(doc));
    if (JSON.stringify(v45) !== JSON.stringify(['schema'])) rele.push(`${nume}: ușa v45 dă ${v45.join(', ') || 'primit'}, nu [schema]`);
  }
  assert.deepEqual(rele, []);
  assert.equal(VALIDE_V46.length, VALIDE_V45.length + 4);
});

test('(o) documentele v45 valide și cele mai vechi urcă la v46 doar cu numărul', () => {
  for (const { nume, doc } of VALIDE_V45) {
    assert.deepEqual(usaV46(doc), [], nume);
    assert.equal(diferenta(ridicaPanaLaO(doc, 46), cuSchema(doc, 46)), undefined, nume);
  }
  for (const { versiune, doc } of VECHI_NOI) {
    assert.deepEqual(usaV46(doc), [], `un v${versiune} la ușa v46`);
    assert.equal(diferenta(ridicaPanaLaO(doc, 46), cuSchema(doc, 46)), undefined, `un v${versiune} adus la v46: doar numărul`);
  }
});

test('(o) refuzurile v46: fiecare document stricat are exact categoria lui, iar motivul numește câmpul', () => {
  const rele: string[] = [];
  for (const r of REFUZATE_V46) {
    const p = usaV46(r.doc);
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
  assert.equal(REFUZATE_V46.filter((r) => /^CP\d+ /.test(r.nume)).length, 3);
});

test('(o) ciocnirea v45 → v46 (ADR 0331 §4): `pozitie` e un fel necunoscut (deci permis) la v45, iar migrarea îl refuză', () => {
  const dupa = (prefix: string): Liber => REFUZATE_V46.find((r) => r.nume.startsWith(prefix))!.doc as Liber;
  for (const p of ['CP0 ', 'CP1 ', 'CP2 ']) {
    assert.deepEqual(verificaVnO(dupa(p), 45), [], p);
    assert.deepEqual(verificaPanaLaO(dupa(p), 45), [], p);
    assert.deepEqual(categoriiO(verificaPanaLaO(dupa(p), 46)), ['ciocnire'], p);
  }
  // Aceleași cote într-un v46 sunt primite: doar versiunea le face nevalide (forma cotei e a ușii aplicației).
  for (const p of ['CP0 ', 'CP1 ', 'CP2 ']) assert.deepEqual(verificaPanaLaO({ ...dupa(p), schema: 46 }, 46), [], p);
});

test('(a) ușa aplicației primește documentele v46 valide exact ca pe hârtie', () => {
  const rele: string[] = [];
  for (const { nume, doc } of VALIDE_V46) {
    const r = usa(doc);
    if (!r.ok) { rele.push(`${nume}: refuzat (${r.motiv})`); continue; }
    const d = diferenta(r.doc, laApp(doc));
    if (d !== undefined) rele.push(`${nume}: ${d}`);
  }
  assert.deepEqual(rele, []);
});

test('(a) ușa aplicației refuză fiecare cotă de poziție dintr-un v45, cu motivul migrării; în v46, o axă stricată o refuză ușa', () => {
  const rele: string[] = [];
  for (const c of REFUZATE_V46.filter((x) => esteNou(x.nume) && !primitDeApp((x.doc as Liber)['schema']))) {
    const r = usa(c.doc);
    if (r.ok) { rele.push(`${c.nume}: primit (${c.motiv})`); continue; }
    if (c.text !== undefined) {
      if (!r.motiv.includes(c.text)) rele.push(`${c.nume}: motivul „${r.motiv.slice(0, 200)}” nu spune „${c.text}”`);
      continue;
    }
    if (!/v46 îl folosește: nu e un document v45 valid/.test(r.motiv)) rele.push(`${c.nume}: motivul „${r.motiv.slice(0, 240)}” nu e al migrării`);
  }
  assert.deepEqual(rele, []);
  // CP2 adus la v46: oracolul nu judecă forma cotei, ușa aplicației da (axa x sau y).
  const cp2 = REFUZATE_V46.find((r) => r.nume.startsWith('CP2 '))!.doc as Liber;
  const r = usa({ ...cp2, schema: 46 });
  assert.ok(!r.ok && /axa unei cote de poziție/.test(String(r.motiv)), r.ok ? 'primit' : String(r.motiv));
});

test('(u) ușa documentului curent: null pe o versiune întreagă de la 1 până sub a ei (migrările), altfel exact ce dă ușa întreagă', () => {
  const rele: string[] = [];
  const toate: unknown[] = [
    ...VALIDE_V46.map((c) => c.doc), ...REFUZATE_V46.map((c) => c.doc),
    { schema: 45, rev: 0 }, { schema: 46, rev: 0 }, { schema: 47, rev: 0 }, { schema: 45.5 }, { schema: '46' }, null, 'text',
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
