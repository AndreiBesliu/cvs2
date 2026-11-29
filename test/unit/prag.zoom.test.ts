import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SETARI_APLICATIE_IMPLICITE } from '../../shared/setariAplicatie.ts';
import type { CererePreferinte, RaspunsCitestePreferinte, RaspunsScriePreferinte } from '../../shared/preferinte.ts';
import { ascultaPragZoomCote, CHEIE_PRAG_ZOOM_COTE, citestePragZoomCote, pragZoomCote, textPragZoomCote, tinePragZoomCote } from '../../src/app/pragZoomCote.ts';
import { treceSetarile, type DepPreferinte } from '../../src/app/preferinteSincronizare.ts';
import { PRAG_ZOOM_COTE } from '../../src/app/setariCote.ts';

/**
 * Pragul de zoom al cotelor, hotărât de owner din `/admin` (ADR 0330, cererile owner-ului din 29.11.2026, felia 10.4↑l), în
 * editor: vine cu citirea setărilor din cont și se ține în browser; fără el (fără cont, înaintea primei citiri), implicitul.
 */

test('ce ține browserul: pragul venit din cont; lipsă, stricat sau în afara marginilor, implicitul (6 %)', () => {
  assert.equal(CHEIE_PRAG_ZOOM_COTE, 'cncvs2.cote.prag-zoom');
  assert.equal(PRAG_ZOOM_COTE, SETARI_APLICATIE_IMPLICITE.pragZoomCote, 'implicitul editorului e cel al serverului');
  assert.equal(citestePragZoomCote(null), 6);
  assert.equal(citestePragZoomCote('{"v":1,"pragZoomCote":20}'), 20);
  assert.equal(citestePragZoomCote('{"v":1,"pragZoomCote":8.5}'), 8.5);
  assert.equal(citestePragZoomCote('{'), 6);
  assert.equal(citestePragZoomCote('20'), 6);
  assert.equal(citestePragZoomCote('{"v":1,"pragZoomCote":500}'), 6);
  assert.equal(citestePragZoomCote('{"v":1,"pragZoomCote":"20"}'), 6);
  assert.equal(textPragZoomCote(8.5), '{"v":1,"pragZoomCote":8.5}');
  assert.equal(citestePragZoomCote(textPragZoomCote(12)), 12);
});

type Raspuns = RaspunsCitestePreferinte | RaspunsScriePreferinte;
/** O trecere cu un server care răspunde la citire cu `r` (setările cotelor: implicite, la zi). */
function trecere(r: Partial<RaspunsCitestePreferinte>): { readonly dep: DepPreferinte; readonly venite: unknown[] } {
  const venite: unknown[] = [];
  const dep: DepPreferinte = {
    uid: 'ana', cheie: 'cote',
    cheama: async (c: CererePreferinte): Promise<Raspuns> => {
      if (c.actiune !== 'citeste') throw new Error('nu trebuia scris nimic');
      return { ok: true, versiune: 0, json: null, poateScrie: true, ...r };
    },
    aici: () => '{}', pune: () => { throw new Error('nimic de pus'); }, normal: () => '{}', stare: () => null, tine: () => undefined,
    aplicatie: (s) => { venite.push(s); },
  };
  return { dep, venite };
}

test('citirea setărilor din cont aduce și setările aplicației: pragul hotărât de owner ajunge la editor', async () => {
  const { dep, venite } = trecere({ aplicatie: { pragZoomCote: 12.5 } });
  assert.equal(await treceSetarile(dep), 'la-zi');
  assert.deepEqual(venite, [{ pragZoomCote: 12.5 }]);
});

test('un server mai vechi nu trimite setările aplicației: editorul rămâne cu ce are; unele stricate vin ca implicitele', async () => {
  const vechi = trecere({});
  assert.equal(await treceSetarile(vechi.dep), 'la-zi');
  assert.deepEqual(vechi.venite, []);
  const stricat = trecere({ aplicatie: { pragZoomCote: 900 } });
  assert.equal(await treceSetarile(stricat.dep), 'la-zi');
  assert.deepEqual(stricat.venite, [{ pragZoomCote: 6 }]);
});

test('pragul venit din cont se vede pe loc: ascultătorii sunt anunțați o dată; același prag nu anunță nimic; unul stricat cade pe implicit', () => {
  // În Node nu e stocare: pragul ține cât pagina (ramura „fără stocare”).
  assert.equal(pragZoomCote(), 6);
  let anunturi = 0;
  const opreste = ascultaPragZoomCote(() => { anunturi += 1; });
  tinePragZoomCote(20);
  assert.equal(pragZoomCote(), 20);
  assert.equal(anunturi, 1);
  tinePragZoomCote(20);
  assert.equal(anunturi, 1, 'același prag: nimic de anunțat');
  tinePragZoomCote(8.5);
  assert.deepEqual([pragZoomCote(), anunturi], [8.5, 2]);
  // Un prag în afara marginilor (un server stricat): implicitul.
  tinePragZoomCote(900);
  assert.deepEqual([pragZoomCote(), anunturi], [6, 3]);
  opreste();
  tinePragZoomCote(12);
  assert.deepEqual([pragZoomCote(), anunturi], [12, 3], 'după oprire, ascultătorul nu mai e anunțat');
});

