import { test } from 'node:test';
import assert from 'node:assert/strict';
import { comparatie, euro, linkStripe, randuriNiveluri, sumeZiDin, ultimaZi } from '../../src/admin/venituri/date.ts';

/**
 * Fila Venituri din `/admin` (ADR 0400 §E 13, felia 29.A↑f-2), partea pură: documentul zilei citit cu îngăduință (o cifră
 * stricată nu trece drept 0), ultima zi, comparația cu ziua de acum ~30 de zile, rândurile nivelurilor cu numele lor, banii
 * în euro în limba omului și linkul spre panoul Stripe al modului.
 */

const zi = (z: string, o: Record<string, unknown> = {}): Record<string, unknown> => ({
  schema: 1, zi: z, mrr: 2657, arpu: 1329, platitori: 2, inProba: 1, esuate: 1, anulateLaCapat: 1, incheiate: 1, necunoscute: 0, sarite: 0,
  mod: 'test', calculatLa: { toMillis: () => Date.UTC(2026, 11, 8, 0, 45) },
  peNivel: {
    hobby: { activi: 1, inProba: 0, esuate: 0, anulateLaCapat: 0, lunar: 1, anual: 0, mrr: 999 },
    pro: { activi: 1, inProba: 1, esuate: 0, anulateLaCapat: 1, lunar: 0, anual: 1, mrr: 1658 },
  },
  numeNiveluri: { hobby: { ro: 'Hobby', en: 'Hobby' }, pro: { ro: 'Profesional', en: 'Professional' } },
  ...o,
});

test('documentul zilei: citit cu forma lui; o cifră lipsă sau stricată îl face necitit, nu 0', () => {
  const s = sumeZiDin(zi('2026-12-08'));
  assert.ok(s);
  assert.deepEqual([s.zi, s.mrr, s.arpu, s.platitori, s.mod, s.calculatLa], ['2026-12-08', 2657, 1329, 2, 'test', Date.UTC(2026, 11, 8, 0, 45)]);
  assert.equal(sumeZiDin(zi('2026-12-08', { mrr: '2657' })), null);
  assert.equal(sumeZiDin(zi('2026-12-08', { platitori: -1 })), null);
  assert.equal(sumeZiDin(zi('2026-12-08', { esuate: 1.5 })), null);
  assert.equal(sumeZiDin(zi('2026-12-08', { zi: '8.12.2026' })), null);
  assert.equal(sumeZiDin(zi('2026-12-08', { peNivel: { pro: { activi: 1 } } })), null);
  assert.equal(sumeZiDin(zi('2026-12-08', { mod: 'altul' })), null);
  assert.equal(sumeZiDin(null), null);
  // Numele lipsă (un document de dinainte de f-2): rândurile iau id-ul.
  const fara = sumeZiDin(zi('2026-12-08', { numeNiveluri: undefined }));
  assert.ok(fara);
  assert.deepEqual(randuriNiveluri(fara, 'ro').map((r) => r.nume), ['hobby', 'pro']);
});

test('ultima zi: cea mai nouă dintre cele citite, oricare ar fi ordinea; niciuna, null', () => {
  const zile = [zi('2026-12-06'), zi('2026-12-08'), zi('2026-12-07')].map(sumeZiDin).filter((x) => x !== null);
  assert.equal(ultimaZi(zile)?.zi, '2026-12-08');
  assert.equal(ultimaZi([]), null);
});

test('comparația cu acum 30 de zile: ziua cea mai apropiată, nu mai nouă de 30 de zile înainte; fără ea, nimic', () => {
  const zile = [zi('2026-11-05', { mrr: 1000, platitori: 1 }), zi('2026-11-08', { mrr: 2000, platitori: 2 }), zi('2026-11-10', { mrr: 9000 }), zi('2026-12-08')]
    .map(sumeZiDin).filter((x) => x !== null);
  const ult = ultimaZi(zile)!;
  // 08.11 e exact cu 30 de zile înainte; 10.11 e prea nouă.
  assert.deepEqual(comparatie(ult, zile), { zi: '2026-11-08', mrr: 657, platitori: 0 });
  // Doar zile mai noi de 30 de zile: nicio comparație.
  assert.equal(comparatie(ult, zile.filter((x) => x.zi >= '2026-11-10')), null);
});

test('rândurile nivelurilor: în ordinea documentului, cu numele în limba omului', () => {
  const s = sumeZiDin(zi('2026-12-08'))!;
  assert.deepEqual(randuriNiveluri(s, 'ro').map((r) => [r.id, r.nume, r.activi, r.mrr]), [['hobby', 'Hobby', 1, 999], ['pro', 'Profesional', 1, 1658]]);
  assert.deepEqual(randuriNiveluri(s, 'en').map((r) => r.nume), ['Hobby', 'Professional']);
});

test('banii: cenți în euro, cu virgula și € după în română, € înainte în engleză; semnul la diferențe', () => {
  assert.equal(euro(265733, 'ro'), '2.657,33 €');
  assert.equal(euro(999, 'ro'), '9,99 €');
  assert.equal(euro(0, 'ro'), '0,00 €');
  assert.equal(euro(265733, 'en'), '€2,657.33');
  assert.equal(euro(657, 'ro', true), '+6,57 €');
  assert.equal(euro(-657, 'ro', true), '−6,57 €');
  assert.equal(euro(0, 'ro', true), '0,00 €');
});

test('linkul spre panoul Stripe: al modului de test sau al celui live', () => {
  assert.equal(linkStripe('test'), 'https://dashboard.stripe.com/test/subscriptions');
  assert.equal(linkStripe('live'), 'https://dashboard.stripe.com/subscriptions');
});
