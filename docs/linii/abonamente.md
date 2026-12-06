# Abonamentele și Stripe (29.A↑, ADR 0400–0409)

_cncvs2, legătura cu Stripe și panoul de abonamente, felia 29.A↑ adusă din etapa 29 („Facturarea (Stripe în mod de test)
și partea legală”): ramura `wip/29.A-abonamente` (din `main`, 06.12), ADR-urile 0400–0409, canalul `abonamente`; PORNITĂ pe
06.12, la cuvântul owner-ului; întâi ADR 0400 propus, cu întrebările, apoi codul_

Pornită pe 06.12.2026. Owner-ul a cerut publicarea pe live („merge pe live acum”), apoi, la întrebarea despre comutare:
„pentru live, vreau sa facem intai si legatura cu Stripe si panoul de abonamente”. Deci comutarea pe live (3.9) vine după
felia aceasta.

## Ce e deja hotărât

- **Modelul** (`BRIEF.md` §4): mai multe niveluri de la start, toate cu abonament; proba de 14 zile fără card.
- **Ce conține fiecare nivel:** se decide înaintea codului de facturare, fără implicit (`PLAN.md` §8.2, decizia 23). Linia
  propune, owner-ul hotărăște.
- **Stripe** (`BRIEF.md` §4, §7): aceleași produse ca în ediția întâi (catalogul de test: 9,99 / 19,99 / 49,99 pe lună și
  99,99 / 199 / 499 pe an); plata se construiește și se probează în modul de test; contul live e blocat pe CAEN, deci live-ul
  nu încasează până atunci.
- **Capabilitățile** (ADR 0116): planul dă capabilitățile, dintr-un singur catalog, calculat doar pe server (proba, gratuit,
  personal azi; `shared/conturi.ts`, `shared/conturiPlan.ts`). Exportul G-code și senderul se blochează prin convenție în
  client; cloud-ul și AI-ul, pe server.
- **Pe proiectul live** (inventarul din `docs/etape/etapa-03.md`): extensiile `firestore-stripe-payments` și
  `firestore-send-email` rămân, neatinse de publicarea noastră.
- **Adminul P3** (`docs/faza2/admin/RAPORT.md`): veniturile (MRR din catalogul unic, eticheta TEST), cozile de eșecuri,
  verificările Stripe.

## Starea

- **06.12: ADR 0400 propus** (`docs/adr/0400-abonamentele-si-stripe.md`), cu cercetarea (extensia față de o legătură
  proprie: recomandată legătura proprie, callable-ul `abonament` și webhook-ul `stripeWebhook`, cu lista albă pe server) și
  șapte întrebări la owner (nivelurile și prețurile, ce conține fiecare nivel, panoul, expirarea și grația, live-ul până la
  CAEN, factura fiscală, extensia de pe live). **Codul pornește doar după răspunsuri.**
- **Pașii owner-ului** (în ADR, „Ce face owner-ul”): prețurile de test în Stripe (doar id-urile `price_…` în repo), cheia
  restrânsă și secretul webhook-ului în Secret Manager pe `cncvectorstudio-test`, portalul clientului configurat.
- **Nesigur, de citit:** dacă proiectul de test are extensia Stripe și produsele ediției întâi (sesiunea cloud n-are
  acreditări Firebase).

## Ce rămâne

Feliile 29.A↑a–e din ADR 0400, după răspunsuri.
