/**
 * Felia 10.9↑g-12 (ADR 0032 §5 a): ce schimbă pragul cu intrările vecinei, cu aceeași freză, în corpusul degajărilor 2.6
 * (`corpusDegajari(0x2600, 110)`, toate cu o singură freză). Restul corpusului rămâne octet cu octet (amprentele din
 * `degajari.bucla.oracol.test.ts` și `poarta-cale.octeti.oracol.test.ts`); aurul plăcilor nu se schimbă.
 *
 * De ce: o vecină cu intrări (sferturi de cerc de rază ρ, ADR 0030 §2) le poate porni oriunde pe bucla ei, deci până la ρ√2
 * peste ea; pragul degajării față de ea e acum (D + D) / 2 + 1 + ρ√2 și cu aceeași freză. Măsurat pe programele de pe g-11
 * (oracolul `test/oracles/degajariMasura.ts`, între drumurile degajărilor piesei și intrările vecinelor, cum ieșiseră acolo),
 * colțurile celor 5 programe schimbate lăsau 1,19–5 mm: intrările căzuseră în altă parte a buclei (în C73 colțurile erau
 * deja omise, cu alt motiv; acum motivul întâi e acesta, programul e același). Pragul nu știe locul lor (îl alege
 * programul, după degajări), deci se omit: costul regulii, scris în ADR 0032.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { corpusDegajari } from '../oracles/degajari.cazuri.ts';
import { programulAplicatiei } from './ajutor-lipire.ts';
import { AVERTISMENTE_SCHIMBATE_G12, PROGRAME_SCHIMBATE_G12, sha } from './ajutor-degajari.ts';

/** Avertismentele noi ale fiecărui caz schimbat (pe g-11, colțurile rămâneau, afară de C73, unde motivul era altul). */
const NOI: Readonly<Record<number, readonly string[]>> = {
  3: ['g00/g00: degajarea omisă la colțul (56.880, 24.171): prea aproape de altă buclă',
    'g00/g00: degajarea omisă la colțul (56.880, 55.586): prea aproape de altă buclă'],
  53: ['g11/g11: degajarea omisă la colțul (145.206, 112.892): prea aproape de altă buclă',
    'g11/g11: degajarea omisă la colțul (145.206, 79.191): prea aproape de altă buclă'],
  72: ['g01/g01: degajarea omisă la colțul (54.357, 133.326): prea aproape de altă buclă',
    'g01/g01: degajarea omisă la colțul (54.357, 88.544): prea aproape de altă buclă',
    'g01b/g01b: degajarea omisă la colțul (58.357, 133.326): prea aproape de altă buclă',
    'g01b/g01b: degajarea omisă la colțul (58.357, 88.544): prea aproape de altă buclă'],
  103: ['g11b/g11b: degajarea omisă la colțul (156.195, 117.693): prea aproape de altă buclă',
    'g11b/g11b: degajarea omisă la colțul (156.195, 87.200): prea aproape de altă buclă'],
  106: ['g10b/g10b: degajarea omisă la colțul (141.816, 36.783): prea aproape de altă buclă',
    'g10b/g10b: degajarea omisă la colțul (141.816, 70.627): prea aproape de altă buclă'],
  107: ['g00/g00: degajarea omisă la colțul (33.373, 31.134): prea aproape de altă buclă',
    'g00/g00: degajarea omisă la colțul (68.571, 31.134): prea aproape de altă buclă'],
};

/** Amprenta celor 6 programe de acum (textul, apoi avertismentele), ca o schimbare următoare să se vadă. */
const AMPRENTA_G12 = '0d20ee3f960ad9a6a9c154870d78235d98d4658cb70b359d3dfd3a73c4cd9e53';

test('felia 10.9↑g-12: în corpusul 2.6 se schimbă exact 6 cazuri, cu colțurile de pe listă omise de pragul cu intrări', async () => {
  const corpus = corpusDegajari(0x2600, 110);
  const cazuri = [...PROGRAME_SCHIMBATE_G12, ...AVERTISMENTE_SCHIMBATE_G12].sort((a, b) => a - b);
  assert.deepEqual(cazuri, Object.keys(NOI).map(Number));
  const rele: string[] = [], amprente: string[] = [];
  for (const k of cazuri) {
    const c = corpus[k]!;
    const r = await programulAplicatiei(c.doc, { origine: c.origine, z0: c.z0 });
    if (!r.ok) { rele.push(`#${k}: refuz: ${r.motiv}`); continue; }
    const av = r.avertismente ?? [];
    for (const w of NOI[k]!) if (!av.includes(w)) rele.push(`#${k}: lipsește „${w}”`);
    amprente.push(sha(`${r.text}\n--\n${av.join('\n')}`));
  }
  assert.deepEqual(rele, []);
  assert.equal(sha(amprente.join('\n')), AMPRENTA_G12);
});
