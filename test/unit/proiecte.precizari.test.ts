import assert from 'node:assert/strict';
import { test } from 'node:test';
import { verificari, type DateDiagnoza } from '../../src/admin/diagnoza/verificari.ts';
import { cerereProiecteDin, PARTI_CERUTE, PARTI_TRIMISE_MAX } from '../../shared/proiecteCont.ts';
import { planTrimite } from '../../src/app/proiectContCalcul.ts';

/** Precizările 3.Bw-11 (ADR 0371): lista lipsă se vede în Diagnoză; o cerere `trimite` nu duce oricâte părți. */

const ACUM = Date.UTC(2026, 11, 26, 12);
const t = (ms: number): { toMillis(): number } => ({ toMillis: () => ms });
const marcaj = (detaliu: unknown): Record<string, unknown> => ({ ultimaPornire: t(ACUM - 8 * 3_600_000), ultimulFinal: t(ACUM - 8 * 3_600_000 + 1000), ultimulSucces: t(ACUM - 8 * 3_600_000 + 1000), esecuriLaRand: 0, detaliu });
const job = (detaliu: unknown, extra: Record<string, unknown> = {}) => {
  const d: DateDiagnoza = {
    instanta: 'test', proiect: 'cncvectorstudio-test', build: 'abc123def456', appCheck: 'recaptcha', rol: 'owner',
    nerezolvate: { ok: true, valoare: 0 }, marcaje: { ok: true, valoare: { curataProiectele: { ...marcaj(detaliu), ...extra } } }, amprenta: { ok: true, valoare: null }, acum: ACUM,
  };
  return verificari(d).find((x) => x.id === 'job:curataProiectele')!;
};

test('o listă de versiune lipsă se vede în Diagnoză (atenție, cu numărul conturilor)', () => {
  const r = job({ conturi: 3, faraLista: 2 });
  assert.equal(r.stare, 'atentie');
  assert.deepEqual(r.masura, { cheie: 'admin.diag.job.fara-lista', param: { n: 2 } });
  for (const d of [{ conturi: 3, faraLista: 0 }, { conturi: 3 }, undefined, { faraLista: 'x' }]) assert.equal(job(d).stare, 'bine', JSON.stringify(d));
});

test('un job căzut rămâne eșec, nu doar atenție, chiar cu liste lipsă', () => {
  const r = job({ faraLista: 2 }, { esecuriLaRand: 3, ultimaEroare: 'x' });
  assert.equal(r.stare, 'esec');
});

const sha = (i: number): string => i.toString(16).padStart(64, '0');

test('planul de trimitere pune cel mult atâtea părți pe cerere cât se cer o dată, iar serverul judecă peste plafon', () => {
  const mici = Array.from({ length: PARTI_CERUTE * 2 + 5 }, (_, i) => ({ sha256: sha(i), marime: 1 }));
  assert.deepEqual(planTrimite(mici).map((l) => l.length), [PARTI_CERUTE, PARTI_CERUTE, 5]);
  const cerere = (n: number) => cerereProiecteDin({ actiune: 'trimite', urcare: 'u', parti: Array.from({ length: n }, (_, i) => ({ sha256: sha(i), marime: 3, n: 0, date: 'AAAA' })) });
  assert.ok(cerere(PARTI_TRIMISE_MAX));
  assert.equal(cerere(PARTI_TRIMISE_MAX + 1), null);
});
