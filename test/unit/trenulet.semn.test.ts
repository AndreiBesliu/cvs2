/**
 * Semnul din bara lui Easy 3Draw (felia 3.Cr; ADR 0231, alegerea 2a: semnul extensiei e cărămida). Până la 3.Cr, bara
 * planificatorului purta încă șina de lemn din v18, deși pachetul, biblioteca, meniul și fila din cvs2 arătau cărămida.
 * Semnul din bară e o copie a lui `pictograma.svg` (pagina de sine stătătoare n-are fișierele pachetului), deci proba ține
 * cele două desene la fel: aceleași forme, în aceeași ordine, cu aceleași culori; doar mărimea din pagină e a barei.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const body = readFileSync('extensii/trenulet/sursa/planificator/body.html', 'utf8');
const pictograma = readFileSync('extensii/trenulet/pictograma.svg', 'utf8');

/** Marcajul blocului `.marca` din bara de sus. */
function marca(): string {
  const m = /<div class="marca"[^>]*>([\s\S]*?)<\/div>/.exec(body);
  assert.ok(m, 'bara are blocul .marca');
  return m[1]!;
}

/** Deschiderea și interiorul singurului `<svg>` dintr-un text. */
function svg(text: string): { deschidere: string; interior: string } {
  const toate = [...text.matchAll(/<svg\b([^>]*)>([\s\S]*?)<\/svg>/g)];
  assert.equal(toate.length, 1, 'un singur desen');
  return { deschidere: toate[0]![1]!, interior: toate[0]![2]!.replace(/>\s+</g, '><').trim() };
}

const atribut = (deschidere: string, nume: string): string | undefined =>
  new RegExp(`\\b${nume}="([^"]*)"`).exec(deschidere)?.[1];

test('semnul din bară e cărămida din pictograma.svg: aceleași forme, în aceeași ordine, cu aceleași culori', () => {
  const dinBara = svg(marca());
  const dinPachet = svg(pictograma);
  assert.equal(dinBara.interior, dinPachet.interior);
  assert.equal(atribut(dinBara.deschidere, 'viewBox'), atribut(dinPachet.deschidere, 'viewBox'));
});

test('semnul din bară e pătrat, de cel puțin 20 px, și nu mai are șina de lemn', () => {
  const { deschidere, interior } = svg(marca());
  const latime = Number(atribut(deschidere, 'width'));
  const inaltime = Number(atribut(deschidere, 'height'));
  assert.equal(latime, inaltime);
  assert.ok(latime >= 20 && latime <= 32, `mărimea ${latime}`);
  assert.doesNotMatch(interior, /--fag|--sant/);
});

test('semnul din bară rămâne ascuns cititorului de ecran (numele stă în titlul paginii)', () => {
  assert.match(body, /<div class="marca" aria-hidden="true">/);
});
