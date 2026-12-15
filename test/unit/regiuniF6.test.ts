/**
 * F6 prin zonele aranjamentului (ADR 0250, ideile turei a noua; felia 28.1↑g): ordinea stă în tipul `Aranjament`
 * (`regiuni`), iar alegerea regiunii următoare e pură (`regiuneaUrmatoare`). Verificarea aranjamentului cere ca fiecare
 * zonă cu ceva în ea să fie pe drumul lui F6, o singură dată.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ACTIUNI_DOCUMENT } from '../../src/ui/actiuniDocument.ts';
import { ACTIUNI_EXPORT } from '../../src/ui/actiuniExport.ts';
import { ACTIUNI_IMPORT } from '../../src/ui/actiuniImport.ts';
import { ACTIUNI_VEDERE } from '../../src/ui/actiuniVedere.ts';
import { ACTIUNI_EXTENSII } from '../../src/ui/actiuniExtensii.ts';
import { ARANJAMENT_MODERN, REGIUNI, verificaAranjament, type Aranjament, type IdRegiune } from '../../src/ui/aranjament.ts';
import { regiuneaUrmatoare } from '../../src/app/regiuniF6.ts';
import { ARANJAMENT_ATELIER } from '../../src/ui/aranjamentAtelier.ts';

const REGISTRU = new Set([...ACTIUNI_DOCUMENT, ...ACTIUNI_EXPORT, ...ACTIUNI_IMPORT, ...ACTIUNI_VEDERE, ...ACTIUNI_EXTENSII].map((a) => a.id));
const cu = (a: Aranjament, regiuni: readonly IdRegiune[]): Aranjament => ({ ...a, regiuni });

test('drumul lui F6 în cele două aranjamente: meniul întâi, desenul după bare, starea la urmă', () => {
  // Insulele au din felia 28.1↑u (rândul 28.5↑) zoomul pe planșă, deci și regiunea `panza`, după desen, ca în Atelier.
  assert.deepEqual(ARANJAMENT_MODERN.regiuni, ['meniu', 'fereastra', 'sus', 'extensie', 'desen', 'panza', 'selectie', 'stanga', 'dreapta', 'jos']);
  assert.deepEqual(ARANJAMENT_ATELIER.regiuni,
    ['meniu', 'fereastra', 'sus', 'extensie', 'unelte', 'desen', 'panza', 'selectie', 'dreapta', 'stanga', 'jos']);
  for (const a of [ARANJAMENT_MODERN, ARANJAMENT_ATELIER]) {
    for (const r of a.regiuni) assert.ok((REGIUNI as readonly string[]).includes(r), `${a.id}: regiunea „${r}” nu există`);
    assert.deepEqual(verificaAranjament(a, REGISTRU), []);
  }
});

test('regiunea următoare: înainte și înapoi, pe ocolite peste ce lipsește, cu întoarcere la capăt', () => {
  const ordine: readonly IdRegiune[] = ['meniu', 'sus', 'desen', 'selectie', 'stanga', 'jos'];
  const toate = new Set(ordine);
  assert.equal(regiuneaUrmatoare(ordine, toate, 'meniu', false), 'sus');
  assert.equal(regiuneaUrmatoare(ordine, toate, 'jos', false), 'meniu');
  assert.equal(regiuneaUrmatoare(ordine, toate, 'meniu', true), 'jos');
  assert.equal(regiuneaUrmatoare(ordine, toate, 'selectie', true), 'desen');
  // Fără bara selecției (nimic ales) și fără panoul din stânga (strâns), F6 sare peste ele.
  const fara = new Set<IdRegiune>(['meniu', 'sus', 'desen', 'jos']);
  assert.equal(regiuneaUrmatoare(ordine, fara, 'desen', false), 'jos');
  assert.equal(regiuneaUrmatoare(ordine, fara, 'jos', true), 'desen');
  // Focusul într-o regiune care tocmai a dispărut (bara selecției, după Delete): se pleacă de la locul ei din ordine.
  assert.equal(regiuneaUrmatoare(ordine, fara, 'selectie', false), 'jos');
  assert.equal(regiuneaUrmatoare(ordine, fara, 'selectie', true), 'desen');
  // Focusul în afara oricărei regiuni: F6 merge la prima, Shift + F6 la ultima.
  assert.equal(regiuneaUrmatoare(ordine, toate, null, false), 'meniu');
  assert.equal(regiuneaUrmatoare(ordine, toate, null, true), 'jos');
  // O singură regiune: rămâne acolo; niciuna: nimic.
  assert.equal(regiuneaUrmatoare(ordine, new Set<IdRegiune>(['meniu']), 'meniu', false), 'meniu');
  assert.equal(regiuneaUrmatoare(ordine, new Set<IdRegiune>(), 'meniu', false), null);
  // O regiune prezentă care nu e în ordine nu se atinge.
  assert.equal(regiuneaUrmatoare(['meniu', 'jos'], new Set<IdRegiune>(['meniu', 'jos', 'panza']), 'meniu', false), 'jos');
});

test('verificarea: drumul lui F6 are meniul și desenul, fiecare regiune o dată, și orice zonă cu ceva în ea', () => {
  const probleme = (a: Aranjament): string => verificaAranjament(a, REGISTRU).join('\n');
  assert.match(probleme(cu(ARANJAMENT_MODERN, ARANJAMENT_MODERN.regiuni.filter((r) => r !== 'meniu'))), /F6.*meniu/);
  assert.match(probleme(cu(ARANJAMENT_MODERN, ARANJAMENT_MODERN.regiuni.filter((r) => r !== 'desen'))), /F6.*desen/);
  assert.match(probleme(cu(ARANJAMENT_MODERN, [...ARANJAMENT_MODERN.regiuni, 'jos'])), /F6.*jos.*de două ori/);
  assert.match(probleme(cu(ARANJAMENT_MODERN, [...ARANJAMENT_MODERN.regiuni, 'nu-exista' as IdRegiune])), /F6.*nu-exista.*nu există/);
  // Zonele cu grupuri și docurile cu panouri: fiecare pe drum.
  assert.match(probleme(cu(ARANJAMENT_ATELIER, ARANJAMENT_ATELIER.regiuni.filter((r) => r !== 'unelte'))), /F6.*unelte/);
  assert.match(probleme(cu(ARANJAMENT_ATELIER, ARANJAMENT_ATELIER.regiuni.filter((r) => r !== 'panza'))), /F6.*panza/);
  assert.match(probleme(cu(ARANJAMENT_ATELIER, ARANJAMENT_ATELIER.regiuni.filter((r) => r !== 'dreapta'))), /F6.*dreapta/);
  assert.match(probleme(cu(ARANJAMENT_MODERN, ARANJAMENT_MODERN.regiuni.filter((r) => r !== 'stanga'))), /F6.*stanga/);
  assert.match(probleme(cu(ARANJAMENT_MODERN, ARANJAMENT_MODERN.regiuni.filter((r) => r !== 'selectie'))), /F6.*selectie/);
  assert.match(probleme(cu(ARANJAMENT_MODERN, ARANJAMENT_MODERN.regiuni.filter((r) => r !== 'fereastra'))), /F6.*fereastra/);
  // Un doc gol (stânga în Atelier) poate lipsi de pe drum.
  assert.deepEqual(verificaAranjament(cu(ARANJAMENT_ATELIER, ARANJAMENT_ATELIER.regiuni.filter((r) => r !== 'stanga')), REGISTRU), []);
});
