/**
 * Acțiunile editării în registru (ADR 0254 §2, felia 28.2↑-2): uneltele, alinierea, oglindirea, înclinarea, offsetul,
 * booleanul, verificarea, Lipire, Grilă și vederea 3D erau doar butoane; acum sunt acțiuni, cu id, etichetă și, cine are,
 * tasta lui. Proba pe listă: fiecare unealtă și fiecare fel de aliniere are acțiunea lui, id-urile sunt unice și nu se
 * bat cu ale celorlalte registre, iar etichetele și motivele noi sunt scurte, în ambele limbi.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { UNELTE } from '../../src/app/desenCalcul.ts';
import { ACTIUNI_EDITARE, idAliniere, idUnealta, MOTIVE_EDITARE } from '../../src/app/actiuniEditare.ts';
import { FELURI_ALINIERE } from '../../src/geom/aliniere.ts';
import { ACTIUNI_DOCUMENT } from '../../src/ui/actiuniDocument.ts';
import { ACTIUNI_EXPORT } from '../../src/ui/actiuniExport.ts';
import { ACTIUNI_EXTENSII } from '../../src/ui/actiuniExtensii.ts';
import { ACTIUNI_IMPORT } from '../../src/ui/actiuniImport.ts';
import { ACTIUNI_VEDERE } from '../../src/ui/actiuniVedere.ts';
import { enEditare } from '../../src/i18n/editare.en.ts';
import { roEditare } from '../../src/i18n/editare.ro.ts';

const ids = ACTIUNI_EDITARE.map((a) => a.id);

test('fiecare unealtă și fiecare fel de aliniere au acțiunea lor; oglindirea, booleanul și restul, câte una', () => {
  for (const u of UNELTE) assert.ok(ids.includes(idUnealta(u)), `lipsește unealta ${u}`);
  for (const f of FELURI_ALINIERE) assert.ok(ids.includes(idAliniere(f)), `lipsește alinierea ${f}`);
  for (const id of ['vectori.oglindeste-orizontal', 'vectori.oglindeste-vertical', 'vectori.inclinare', 'vectori.offset',
    'vectori.boolean-uneste', 'vectori.boolean-scade', 'vectori.boolean-intersecteaza', 'vectori.verifica',
    'vedere.lipire', 'vedere.grila', 'trasee.vedere-3d']) assert.ok(ids.includes(id), `lipsește ${id}`);
  assert.equal(ids.length, UNELTE.length + FELURI_ALINIERE.length + 11);
});

test('id-urile sunt unice și nu se bat cu ale celorlalte registre', () => {
  assert.equal(new Set(ids).size, ids.length);
  const altele = new Set([...ACTIUNI_DOCUMENT, ...ACTIUNI_VEDERE, ...ACTIUNI_IMPORT, ...ACTIUNI_EXPORT, ...ACTIUNI_EXTENSII].map((a) => a.id));
  for (const id of ids) assert.ok(!altele.has(id), `${id} e și în alt registru`);
});

test('etichetele și motivele, în ambele limbi, scurte (rânduri de meniu, nu sfaturi), fără tasta în text', () => {
  const ro = roEditare as unknown as Record<string, string | undefined>;
  const en = enEditare as unknown as Record<string, string | undefined>;
  for (const a of ACTIUNI_EDITARE) {
    for (const [limba, d] of [['ro', ro], ['en', en]] as const) {
      const text = d[a.eticheta];
      assert.ok(typeof text === 'string', `${a.eticheta} lipsește în ${limba}`);
      assert.ok(text.length <= 32, `${a.eticheta} (${limba}) e prea lung pentru un rând de meniu: „${text}”`);
      assert.ok(!/\(.+\)/.test(text), `${a.eticheta} (${limba}) are tasta sau o explicație în text: „${text}”`);
    }
  }
  for (const m of MOTIVE_EDITARE) {
    assert.ok(ro[m], `${m} lipsește în ro`);
    assert.ok(en[m], `${m} lipsește în en`);
  }
});
