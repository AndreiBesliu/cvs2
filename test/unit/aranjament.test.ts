/**
 * Aranjamentul carcasei (felia 2.8a, `src/ui/aranjament.ts`): barele și panourile vin din date, după id-urile din
 * registrul de acțiuni. Testul probează aranjamentul implicit (șablonul modern) și, cu controale negative, verificarea
 * pe care o va folosi un aranjament salvat de om sau un șablon nou: o plasă care nu prinde nimic ar fi vidă.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ACTIUNI_DOCUMENT } from '../../src/ui/actiuniDocument.ts';
import { ACTIUNI_EXPORT } from '../../src/ui/actiuniExport.ts';
import { ACTIUNI_IMPORT } from '../../src/ui/actiuniImport.ts';
import { ACTIUNI_VEDERE } from '../../src/ui/actiuniVedere.ts';
import { ACTIUNI_EXTENSII } from '../../src/ui/actiuniExtensii.ts';
import {
  ARANJAMENT_MODERN, CIPURI, CIPURI_GLOBALE, COMUTA_PANOU, DESCHIDE_FEREASTRA, DOCURI, FERESTRE, PANOURI, verificaAranjament, ZONE,
  ZONE_CU_DATA_ACTIUNE, type Aranjament, type Grup, type IdFereastra, type IdZona,
} from '../../src/ui/aranjament.ts';

/** Toate id-urile registrului: cele patru registre ale aplicației, ca în paletă. */
const REGISTRU = new Set([...ACTIUNI_DOCUMENT, ...ACTIUNI_EXPORT, ...ACTIUNI_IMPORT, ...ACTIUNI_VEDERE, ...ACTIUNI_EXTENSII].map((a) => a.id));

/** Acțiunile unei zone, în ordine, cu dublurile lor (scrise aici din nou, fără funcția din aplicație). */
const actiuniZona = (a: Aranjament, z: IdZona): string[] => a.zone[z].flatMap((g) => g.intrari.flatMap((x) => ('actiune' in x ? [x.actiune] : [])));

/** O copie a aranjamentului implicit cu o zonă înlocuită. */
const cuZona = (z: IdZona, grupuri: readonly Grup[]): Aranjament => ({ ...ARANJAMENT_MODERN, zone: { ...ARANJAMENT_MODERN.zone, [z]: grupuri } });

test('aranjamentul implicit: fiecare acțiune din el există în registru și apare cel mult o dată pe zonă', () => {
  let numarate = 0;
  for (const z of ZONE) {
    const ids = actiuniZona(ARANJAMENT_MODERN, z);
    numarate += ids.length;
    for (const id of ids) assert.ok(REGISTRU.has(id), `zona ${z}: „${id}” nu e în registru`);
    assert.equal(new Set(ids).size, ids.length, `zona ${z} are o acțiune de două ori: ${ids.join(', ')}`);
  }
  // Plasa nu e vidă: meniul global, bara de sus, bara selecției și cea de jos au, împreună, acțiunile prototipului B, plus
  // „Arată traseul” în bara de jos (2.8d), fără „Adaugă dreptunghi / cerc” (ADR 0052: locul uneltelor de desen). Căutarea și
  // tema au trecut din colțul barei în meniul global (ADR 0132). Bara selecției are și „Trimite la <extensie>” (ADR 0166);
  // bara de jos, „Toate foile pe pânză” (ADR 0210 §1, felia 11.1↑b). Pe planșă, insula zoomului (felia 28.5↑): +, − și
  // „Arată toată foaia”, care a plecat din bara de jos.
  assert.equal(numarate, 2 + 4 + 0 + 4 + 2 + 3);
  for (const p of PANOURI) assert.ok(REGISTRU.has(COMUTA_PANOU[p]), `panoul ${p}: comutatorul lipsește din registru`);
  for (const f of FERESTRE) assert.ok(REGISTRU.has(DESCHIDE_FEREASTRA[f]), `fereastra ${f}: fila ei lipsește din registru`);
  assert.deepEqual(verificaAranjament(ARANJAMENT_MODERN, REGISTRU), []);
});

test('aranjamentul implicit e cel al prototipului B: bara de sus în aceeași ordine, panourile la locul lor', () => {
  // Primul grup e locul uneltelor de desen (ADR 0052); „Adaugă dreptunghi / cerc” au ieșit din bară (rămân în paletă).
  assert.deepEqual(ARANJAMENT_MODERN.zone.sus[0], { id: 'forme', intrari: [{ control: 'unelte' }] });
  assert.deepEqual(actiuniZona(ARANJAMENT_MODERN, 'sus'), [
    'istoric.anuleaza', 'istoric.reface', 'import.svg', 'export.gcode',
  ]);
  assert.deepEqual(actiuniZona(ARANJAMENT_MODERN, 'selectie'), ['document.duplica-selectia', 'document.sterge-selectia', 'vedere.proprietati', 'extensii.trimite-selectia']);
  // Mașina e o fereastră (ADR 0132), nu un panou: docul din dreapta are doar proprietățile.
  assert.deepEqual(ARANJAMENT_MODERN.docuri, { stanga: ['lista'], dreapta: ['proprietati'] });
  // Fiecare panou stă undeva: altfel nu s-ar mai putea deschide.
  assert.deepEqual(DOCURI.flatMap((d) => ARANJAMENT_MODERN.docuri[d]).sort(), [...PANOURI].sort());
});

test('meniul global (ADR 0132): filele ferestrelor, locul lucrării, apoi căutarea, limba, tema și contul; ferestrele în ordine', () => {
  assert.deepEqual(ARANJAMENT_MODERN.zone.meniu, [
    { id: 'ferestre', intrari: [{ control: 'ferestre' }] },
    // Locul butonului Admin, doar pentru personal (cererea owner-ului din 24.11): între file și locul lucrării.
    { id: 'personal', intrari: [{ control: 'admin' }] },
    { id: 'lucrare', intrari: [{ control: 'lucrare' }] },
    { id: 'vedere', intrari: [{ actiune: 'vedere.paleta', aspect: 'cauta' }, { control: 'limba' }, { actiune: 'vedere.tema' }, { control: 'cont' }] },
  ]);
  // Colțul din dreapta al barei de desen a rămas gol: tot ce era acolo e al aplicației întregi, deci în meniu.
  assert.deepEqual(ARANJAMENT_MODERN.zone.unelte, []);
  assert.deepEqual(ARANJAMENT_MODERN.ferestre, ['proiectare', 'masina', 'imprimanta']);
  assert.deepEqual(DESCHIDE_FEREASTRA, { proiectare: 'vedere.proiectare', masina: 'vedere.masina', imprimanta: 'vedere.imprimanta' });
  // Cipurile care rămân și în Mașina sunt ale aplicației; cele ale desenului (selecția, ieșirea din foaie, traseul, cursorul,
  // zoomul, foaia activă: ADR 0210 §1) se văd doar în Proiectare.
  assert.deepEqual([...CIPURI_GLOBALE].sort(), ['actualizare', 'config', 'jurnal', 'proiect']);
  assert.deepEqual(CIPURI.filter((c) => !CIPURI_GLOBALE.has(c)), ['selectie', 'avertisment', 'cursor', 'zoom', 'traseu', 'foaia']);
});

test('localizatorii e2e `[data-actiune=…]` rămân unici: o acțiune stă cel mult o dată în zonele care o poartă așa', () => {
  const ids = [
    ...ZONE_CU_DATA_ACTIUNE.flatMap((z) => actiuniZona(ARANJAMENT_MODERN, z)),
    // Comutatorul fiecărui panou pus într-un doc stă în colțul panoului, tot cu `data-actiune`.
    ...DOCURI.flatMap((d) => ARANJAMENT_MODERN.docuri[d].map((p) => COMUTA_PANOU[p])),
    // Filele ferestrelor, în meniul global, tot cu `data-actiune`.
    ...ARANJAMENT_MODERN.ferestre.map((f) => DESCHIDE_FEREASTRA[f]),
  ];
  assert.equal(new Set(ids).size, ids.length, ids.join(', '));
  // Bara selecției (`data-context`) e singura care repetă acțiuni din bara de sus.
  assert.ok(!ZONE_CU_DATA_ACTIUNE.includes('selectie'));
});

test('verificarea prinde ce ar strica un aranjament salvat sau un șablon nou (controalele negative)', () => {
  const sus = ARANJAMENT_MODERN.zone.sus;
  // O acțiune care nu e în registru (un id vechi, după o redenumire).
  assert.match(verificaAranjament(cuZona('sus', [...sus, { id: 'x', intrari: [{ actiune: 'document.nu-exista' }] }]), REGISTRU).join('\n'),
    /zona sus: acțiunea „document\.nu-exista” nu e în registru/);
  // Aceeași acțiune de două ori în zonă, chiar și în grupuri diferite.
  assert.match(verificaAranjament(cuZona('sus', [...sus, { id: 'x', intrari: [{ actiune: 'istoric.anuleaza' }] }]), REGISTRU).join('\n'),
    /zona sus: actiune:istoric\.anuleaza apare de două ori/);
  // Același id de grup de două ori (cheia React a grupului).
  assert.match(verificaAranjament(cuZona('jos', [...ARANJAMENT_MODERN.zone.jos, { id: 'stare', intrari: [] }]), REGISTRU).join('\n'),
    /zona jos: grupul „stare” apare de două ori/);
  // Un cip, un control sau un aspect necunoscut (un JSON salvat de altă versiune).
  const necunoscute = [
    { cip: 'nu-exista' }, { control: 'nu-exista' }, { actiune: 'istoric.reface', aspect: 'nu-exista' },
  ] as unknown as Grup['intrari'];
  const probleme = verificaAranjament(cuZona('jos', [{ id: 'x', intrari: necunoscute }]), REGISTRU).join('\n');
  assert.match(probleme, /cipul „nu-exista” nu există/);
  assert.match(probleme, /controlul „nu-exista” nu există/);
  assert.match(probleme, /aspectul „nu-exista” nu există/);
  // Același panou în ambele docuri, și un panou necunoscut.
  assert.match(verificaAranjament({ ...ARANJAMENT_MODERN, docuri: { stanga: ['lista'], dreapta: ['lista'] } }, REGISTRU).join('\n'),
    /panoul „lista” e pus de două ori/);
  assert.match(verificaAranjament({ ...ARANJAMENT_MODERN, docuri: { stanga: ['nu-exista' as 'lista'], dreapta: [] } }, REGISTRU).join('\n'),
    /docul stanga: panoul „nu-exista” nu există/);
  // Un registru fără comutatorul unui panou pus într-un doc: panoul n-ar mai avea buton.
  const faraLista = new Set([...REGISTRU].filter((id) => id !== 'vedere.lista'));
  assert.match(verificaAranjament(ARANJAMENT_MODERN, faraLista).join('\n'), /panoul „lista”: acțiunea „vedere\.lista” nu e în registru/);
});

test('verificarea ferestrelor (ADR 0132): necunoscută, de două ori, fără Proiectare, fără file, fără acțiunea filei', () => {
  const cu = (ferestre: readonly string[]): Aranjament => ({ ...ARANJAMENT_MODERN, ferestre: ferestre as readonly IdFereastra[] });
  assert.match(verificaAranjament(cu(['proiectare', 'nu-exista']), REGISTRU).join('\n'), /fereastra „nu-exista” nu există/);
  assert.match(verificaAranjament(cu(['proiectare', 'masina', 'masina']), REGISTRU).join('\n'), /fereastra „masina” e pusă de două ori/);
  // Desenul stă în Proiectare: fără ea, nu s-ar mai putea desena nimic.
  assert.match(verificaAranjament(cu(['masina']), REGISTRU).join('\n'), /fără fereastra „proiectare”/);
  // Mai multe ferestre, dar fără filele lor în vreo zonă: omul n-ar mai putea trece dintr-una în alta.
  const faraFile = { ...ARANJAMENT_MODERN, zone: { ...ARANJAMENT_MODERN.zone, meniu: ARANJAMENT_MODERN.zone.meniu.filter((g) => g.id !== 'ferestre') } };
  assert.match(verificaAranjament(faraFile, REGISTRU).join('\n'), /ferestrele n-au file/);
  // Cu o singură fereastră, filele nu-s necesare.
  assert.deepEqual(verificaAranjament({ ...faraFile, ferestre: ['proiectare'] }, REGISTRU), []);
  // Un registru fără acțiunea unei ferestre puse: fila ei n-ar face nimic.
  const faraMasina = new Set([...REGISTRU].filter((id) => id !== 'vedere.masina'));
  assert.match(verificaAranjament(ARANJAMENT_MODERN, faraMasina).join('\n'), /fereastra „masina”: acțiunea „vedere\.masina” nu e în registru/);
});

test('aceeași acțiune în zone diferite e permisă (Anulează și sus, și jos), doar nu de două ori în aceeași zonă', () => {
  const jos = [...ARANJAMENT_MODERN.zone.jos, { id: 'istoric', intrari: [{ actiune: 'istoric.anuleaza' }] }];
  assert.deepEqual(verificaAranjament(cuZona('jos', jos), REGISTRU), []);
});

test('tăierea din panou (felia 28.1↑d): Insulele o au din listă; un fel necunoscut e prins', () => {
  assert.equal(ARANJAMENT_MODERN.taierea, 'lista');
  assert.deepEqual(verificaAranjament(ARANJAMENT_MODERN, REGISTRU), []);
  assert.match(verificaAranjament({ ...ARANJAMENT_MODERN, taierea: 'nu-exista' as 'lista' }, REGISTRU).join('\n'), /tăierea „nu-exista” nu există/);
  // Un aranjament salvat ca JSON, fără câmp: tot prins (nu trece drept unul dintre feluri).
  const { taierea: _t, ...fara } = ARANJAMENT_MODERN;
  assert.match(verificaAranjament(fara as Aranjament, REGISTRU).join('\n'), /tăierea „undefined” nu există/);
});

test('uneltele puse în extensia barei (felia 28.2↑-39) se judecă: o acțiune necunoscută și o dublură se spun', () => {
  const cuExtensie = (extensie: NonNullable<Aranjament['extensie']>): Aranjament => ({ ...ARANJAMENT_MODERN, extensie });
  assert.deepEqual(verificaAranjament(cuExtensie([{ actiune: 'vedere.traseu' }]), REGISTRU), []);
  assert.match(verificaAranjament(cuExtensie([{ actiune: 'vedere.nu-exista' }]), REGISTRU).join('\n'), /extensia: acțiunea „vedere\.nu-exista” nu e în registru/);
  assert.match(verificaAranjament(cuExtensie([{ actiune: 'vedere.traseu' }, { actiune: 'vedere.traseu' }]), REGISTRU).join('\n'),
    /extensia: acțiunea „vedere\.traseu” apare de două ori/);
  assert.match(verificaAranjament(cuExtensie([{ actiune: 'vedere.traseu', aspect: 'nu-exista' as never }]), REGISTRU).join('\n'),
    /extensia: aspectul „nu-exista” nu există/);
});
