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

- **06.12: ADR 0400 propus, apoi acceptat** (unirea 145): Q1 a, Q2 a (cu `3d`, `planse`, `posturi-atelier`), Q3 a, **Q4: 1 zi
  de grație, setabilă din admin**, Q5 a, Q6 a. La Q7, owner-ul vrea să facă reducerile, prețurile și nivelurile noi din
  `/admin`, fără Stripe: catalogul stă în Firestore, scris doar de owner, dus în Stripe de server (ADR 0400 §G), cu
  întrebările Q8–Q11 (abonații existenți la un preț nou, un nivel cu abonați, reducerile, cine scrie catalogul).
- **Pașii owner-ului** (în ADR, „Ce face owner-ul”): cheia restrânsă de test (cu Products, Prices, Coupons, Promotion Codes)
  și secretul webhook-ului în Secret Manager pe `cncvectorstudio-test`, portalul clientului configurat; prețurile nu se mai
  fac de mână în Stripe.
- **Nesigur, de citit:** dacă proiectul de test are extensia Stripe și produsele ediției întâi (sesiunea cloud n-are
  acreditări Firebase).

## Ce rămâne

- **06.12: 29.A↑a gata** (pur, în `shared/`): catalogul, judecata lui, catalogul de pornire, planul cu abonamentul și grația,
  capabilitățile noi; otrăvurile 26 / 26.
- **06.12: Q8–Q11 au răspuns** (unirea 146): Q8 a, Q9: abonații anunțați de schimbare (ADR 0400 §G 21a), Q10 a, Q11 b
  (`abonamente.administreaza`).

- **06.12: 29.A↑b-1 gata**: dreptul pe server cu abonamentul (`functions/src/conturi/drept.ts`), reparațiile recenziei;
  otrăvurile 11 / 11 (seturile de pe emulatoare, câte un fișier).

- **06.12: 29.A↑b-2 gata**: catalogul pe server (`administreazaAbonamentele`), cu Stripe fals; otrăvurile 18 / 18.
  Recenzia 47688529399: abonații din Stripe, „de reluat” după o cădere, cheile din conținut, lista albă; otrăvurile
  `29.A-b2r`, 14 / 14.
  Recenzia 47700698257: rezervarea dinaintea pașilor din Stripe (două salvări deodată), generația în chei (o reducere sau un
  nivel puse la loc); otrăvurile `29.A-b2c`, 9 / 9.

- **07.12: 29.A↑c gata, cu Stripe fals** (la „ok, continua” al owner-ului, adus de sesiunea principală): webhook-ul
  `stripeWebhook` (semnătura, evenimentele o dată, abonamentul citit din Stripe, dreptul) și callable-ul `abonament`
  (catalogul pentru panou, plata cu prețul din catalog, portalul); otrăvurile `29.A-c1`, 20 / 20, și `29.A-c2`, 14 / 14.
  Mărunțișurile recenziei 47711638101, făcute (K05 pe generații; `rezervare` scos din citirea permisiunii).

- **07.12: 29.A↑c-3 gata**: reparațiile recenziei 47820404420 (a doua plată nu se dă, două abonamente vii nu fac contul să
  sară, perioada în secunde, cheile cu toți parametrii); otrăvurile `29.A-c3`, 11 / 11.
- **07.12: 29.A↑c-4 gata**: reparațiile recenziei 47855801559 (dublul clic se uită din nou în Stripe; abonamentul ținut
  încheiat lasă locul altuia viu al clientului); otrăvurile `29.A-c4`, 10 / 10.
- **07.12: 29.A↑d gata**: fila Abonamente din `/admin` (nivelurile, prețurile, reducerile, confirmarea cu abonații,
  istoricul); otrăvurile `29.A-d`, 15 / 15.
- **07.12: 29.A↑c-5 gata**: mărunțișurile recenziei 47897299759 (înlocuitorul ales întâi după drept, limita reverificării
  ca invariantă, orele din fișă); otrăvurile `29.A-c5`, 4 / 4.
- **07.12: 29.A↑d-2 gata**: reparațiile recenziei 47930612569 (cheile rândurilor noi unice, pluralul abonaților, „Ordinea”
  și „Luni” golibile, „Salvează” oprit până la citirea de după); otrăvurile `29.A-d2`, 12 / 12.

- **08.12: 29.A↑d-3 gata**: mărunțișurile recenziei 47959268906 (ordinea nivelului nou din câmpuri, formularul oprit cât se
  salvează); otrăvurile `29.A-d3`, 3 / 3.
- **08.12: 29.A↑e-1 gata**: panoul „Abonamentul…” din editor (linia planului, nivelurile cu prețul lunar / anual, „Alege”,
  portalul, plata în curând), catalogul care spune abonamentul și portalul contului; otrăvurile `29.A-e1`, 12 / 12.
- **08.12: 29.A↑e-2 gata**: butoanele oprite de plan duc în panou, întoarcerea din Checkout (adresa curățată, recitirea până
  ajunge abonamentul, contul reconfirmat); otrăvurile `29.A-e2`, 8 / 8, și `29.A-e2b`, 4 / 4.
- **08.12: 29.A↑e-3 gata**: reparațiile recenziei lui e-1: portalul rămâne la personal și la un cont dezactivat cu client
  Stripe (ADR îndreptat), proba plății eșuate după grație cere textul întreg; plus recenzia lui e-2: panoul reconfirmă
  contul cât dreptul ținut e în urma plății (`dreptInUrma`), și două probe întărite; otrăvurile `29.A-e3`, 8 / 8.
- **08.12: 29.A↑e-4 gata** (pe `wip/29.A-e4`, din `main`): reparația recenziei 48022679817 a lui e-3: dreptul ținut judecat
  cum îl vede poarta exportului (`dreptLaZi` la acum), deci și un abonament pe același nivel, expirat local, se reconfirmă;
  otrăvurile `29.A-e4`, 4 / 4.
- **08.12: 29.A↑f-1 gata** (pe `wip/29.A-f`): sumele veniturilor (`shared/venituri.ts`), jobul `agregaVenituri` (02:45) în
  `venituriZi/{zi}`, permisiunea `venituri.citeste`; otrăvurile `29.A-f1`, 17 / 17. 29.A↑f s-a împărțit în f-1…f-4 (ADR 0400,
  „Implementarea (29.A↑f-1)”).
- **08.12: 29.A↑f-2 gata** (pe `wip/29.A-f`): fila Venituri din `/admin` (cifrele ultimei zile, diferența față de acum 30 de
  zile, nivelurile cu numele din catalog, „MOD DE TEST”, linkul Stripe); otrăvurile `29.A-f2`, 14 / 14.
- **08.12: 29.A↑f-4 gata** (pe `wip/29.A-f`): reparațiile recenziei 48051556799 a lui f-1 + f-2: ordinea catalogului scrisă
  de job și citită de filă, pluralul abonamentelor din afara catalogului, ziua stricată pe ultima zi; otrăvurile `29.A-f4`, 7 / 7.
- **08.12: 29.A↑f-3 gata** (pe `wip/29.A-f`): Diagnoza Stripe (webhook-ul ține ultimul eveniment și refuzurile în
  `stripeDiagnoza/webhook`; fila Diagnoză: webhook-ul în 24 h, refuzurile, cheia față de instanță); otrăvurile `29.A-f3`, 14 / 14.

- **12.12: 29.A↑f-5 gata** (pe `wip/29.A-f5`, din `main`): fila Utilizatori cu abonamentele (planul „Abonament” din dreptul
  serverului, nivelul și starea pe rând, filtrul, abonamentul contului ales) și reparațiile recenziei 48081483086 a lui f-3 +
  f-4 (proba Veniturilor pe zile din calendar, cu ceasul fixat în noaptea orei de iarnă; refuzul `eveniment`, după semnătură);
  otrăvurile `29.A-f5`, 14 / 14.

- **12.12: 29.A↑f-6 gata** (pe `wip/29.A-f6`, peste f-5): reducerea pe un cont, din fila Utilizatori (acțiunea
  `reducere-cont`, cu `abonamente.administreaza`; contul o află din webhook, `abonament.reducere`); otrăvurile `29.A-f6`,
  22 / 22.

- **12.12: 29.A↑f-7 gata** (pe `wip/29.A-f7`, peste f-6): „diferit de catalog”, partea întâi (copiile obiectelor Stripe din
  webhook, diferențele la citire, în fila Abonamente, cu „Lasă”); otrăvurile `29.A-f7`, 22 / 22.

- **12.12: 29.A↑f-8 gata** (pe `wip/29.A-f8`, peste f-7): „Ia-l în catalog” pentru un preț străin (acțiunea `ia-diferenta`,
  prin scrierea catalogului; prețul vechi arhivat, fără preț nou); otrăvurile `29.A-f8`, 20 / 20. Cuponul străin rămâne cu
  „Lasă” (în catalog intră ca reducere, cu codul ei, scrisă de mână); un preț sau un produs al nostru oprit se reface din
  catalog.

- **14.12: 29.A↑f-9 gata** (pe `wip/29.A-f9`, din `main`, la „ok, continua” al owner-ului): plățile eșuate și ultimele plăți
  în fila Venituri (copiile facturilor din webhook, `stripePlati`, cu contul, TTL 13 luni); otrăvurile `29.A-f9`, 18 / 18.

Urmează 29.A↑g; 29.A↑b-3 (portul Stripe adevărat și secretele) după cheile de test ale owner-ului.
