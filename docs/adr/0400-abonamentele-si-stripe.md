# ADR 0400: Abonamentele și legătura cu Stripe

**Starea:** propus pe 06.12.2026, în sesiunea cloud a liniei „Abonamentele și Stripe” (felia 29.A↑, adusă din etapa 29;
ramura `wip/29.A-abonamente`), la decizia owner-ului din 06.12: „pentru live, vreau sa facem intai si legatura cu Stripe si
panoul de abonamente”. Primul număr al intervalului 0400–0409. **Codul pornește doar după răspunsurile owner-ului** la
întrebările de la §9: ce conține fiecare nivel se decide înaintea codului de facturare, fără implicit (`PLAN.md` §8.2,
decizia 23). **Completează:** ADR 0116 (planurile și dreptul de acces), `BRIEF.md` §4 și §7 (modelul și Stripe),
`docs/faza2/admin/RAPORT.md` (tranșa P3).

## Ce e azi

- **Planurile** (ADR 0116 §7, `shared/conturi.ts`, `shared/conturiPlan.ts`): `proba` (14 zile, toate capabilitățile),
  `gratuit` (dat din admin), `expirat`, `dezactivat`, `personal`. Fără `expirat` și `dezactivat` se opresc `export-gcode`,
  `masina` și `cloud`. Dreptul se calculează doar pe server (callable-ul `cont`), fără custom claims, ținut de aplicație 7
  zile offline.
- **Capabilitățile** (`shared/capabilitati.ts`): `desen`, `cam`, `export-gcode`, `export-vectori`, `masina`, `cloud`. Niciuna
  nu desparte azi niveluri: toate sunt ori pornite, ori oprite.
- **Pe proiectul live** (inventarul din `docs/etape/etapa-03.md`): extensia `firestore-stripe-payments` (Invertase 0.3.12),
  cu colecțiile `customers` și `products`, și trei secrete ale ei; contul Stripe live e blocat pe CAEN. Pe proiectul de test,
  starea extensiei și a produselor de test **nu e citită** (sesiunea cloud n-are acreditări Firebase și nici cheie Stripe):
  owner-ul o spune sau o citește sesiunea principală.
- **Ediția întâi:** catalogul de test, 3 niveluri, 9,99 / 19,99 / 49,99 pe lună și 99,99 / 199 / 499 pe an. Defectul ei cel
  mai scump la comerț (`LECTII.md` §1, tabelul defectelor): **un abonament plătit se putea obține fără plată**, ~3 luni,
  fiindcă extensia ia argumentele sesiunii de plată (prețul, cantitatea, cuponul) din documentul scris de client în
  `customers/{uid}/checkout_sessions`, iar regulile n-aveau listă albă. Prețurile stăteau în 4 copii, iar poarta exportului
  plătit rula doar pe client.

## Cercetarea: extensia sau o legătură proprie

| | Extensia „Run Payments with Stripe” | Legătura proprie (callable + webhook) |
|---|---|---|
| Plata | clientul scrie `customers/{uid}/checkout_sessions` și ascultă documentul până apare `url` | callable-ul `abonament` creează sesiunea Checkout pe server și întoarce adresa |
| Ce cere editorul | Firestore complet, cu ascultători (zeci de kB; editorul azi **nu citește Firestore**, doar callable-uri, ADR 0116) | doar callable-ul, prin bucata contului; nimic în pornire |
| Lista albă de prețuri | în regulile Firestore (fragil: argumentele vin tot din client) | în cod, pe server, din catalogul unic (`shared/abonamente.ts`); clientul trimite doar nivelul și perioada |
| Webhook-ul | al extensiei, în regiunea ei; oglindește `customers/*/subscriptions`, `products`, `prices` | `stripeWebhook` (HTTPS, `europe-central2`), semnătura verificată, idempotent pe id-ul evenimentului |
| Dreptul | custom claim `stripeRole` din metadata produsului, schimbat abia la următoarea logare | serverul scrie abonamentul în `conturi/{uid}` și recalculează dreptul, ca azi (ADR 0116 §6) |
| Portalul clientului | prin funcția extensiei, chemată din client | callable-ul creează sesiunea portalului |
| Probele | greu de pus pe emulatoare (extensia cheamă Stripe la fiecare trigger) | pe emulatoare, cu evenimente semnate local (`generateTestHeaderString` din `stripe`) și un Stripe fals pentru creare |

**Recomandarea: legătura proprie.** Ține regula proiectului (dreptul doar pe server, fără custom claims), închide defectul
ediției întâi prin construcție (clientul nu alege prețul), nu adaugă Firestore în editor și se probează pe emulatoare.
Costul: ~2 callable-uri și un webhook, cu pachetul `stripe` doar în `functions/`. **Extensia rămâne instalată și neatinsă**
pe live (decizia din `BRIEF.md` §7); codul nostru nu depinde de ea, iar dezinstalarea ei e o decizie separată, la comutare.

## Decizia propusă

### A. Catalogul unic

1. Un singur catalog, în `shared/abonamente.ts`: nivelurile (id, numele în ambele limbi, capabilitățile), perioadele (lună,
   an) și prețurile afișate. Id-urile de preț Stripe stau pe instanță (`price_…` de test pe `cncvectorstudio-test`, de live
   după CAEN), în configurarea funcțiilor (`functions/.env.<proiect>`): **nu sunt secrete**, dar diferă între conturi.
2. Serverul refuză orice preț care nu e în catalogul instanței; MRR-ul din admin se socotește din același catalog (nu o copie).
3. Prețurile se scriu o dată în Stripe (de owner, în modul de test), iar catalogul le citește id-urile; o probă compară
   sumele din catalog cu ale prețurilor din Stripe (pe test, la publicare), ca să nu existe două cifre.

### B. Plata și portalul

4. **Callable-ul `abonament`** (`europe-central2`, App Check, contul deschis și adresa confirmată):
   - `plateste { nivel, perioada }`: creează (o dată) clientul Stripe al contului, ținut în `conturi/{uid}.stripe.client`, apoi o
     sesiune Checkout în modul `subscription`, cu prețul din catalog, `client_reference_id = uid`, adresele de întoarcere ale
     aplicației; întoarce adresa. Un cont cu abonament activ nu primește a doua sesiune: e trimis în portal;
   - `portal`: sesiunea portalului clientului (schimbarea cardului, a nivelului, anularea, facturile), întoarce adresa.
5. **Webhook-ul `stripeWebhook`** (HTTPS): verifică semnătura pe corpul brut, ține id-urile evenimentelor văzute (o
   colecție cu TTL, ca un eveniment repetat să nu schimbe nimic), citește din Stripe abonamentul curent (nu se bazează pe
   ordinea evenimentelor) și scrie în `conturi/{uid}.abonament`: nivelul, perioada, starea Stripe, sfârșitul perioadei,
   anularea la capăt; apoi dreptul, ca în `cont`. Evenimentele: `checkout.session.completed`,
   `customer.subscription.created|updated|deleted`, `invoice.paid`, `invoice.payment_failed`.
6. **Nimic nou în reguli pentru client:** `conturi/{uid}` rămâne scris doar de server; colecțiile noi (evenimentele văzute)
   sunt închise.

### C. Planul efectiv

7. Ordinea pe server: `personal` > `dezactivat` > **abonament în vigoare** (`active`, `trialing`, `past_due` în grație) >
   `gratuit` > `proba` > `expirat`. Dreptul primește `nivel` (null în afara unui abonament). Planul nou ținut e `abonament`;
   `gratuit` și proba rămân ca azi.
8. **La expirare** (anulat, perioada trecută, grația trecută): ca `expirat` azi (se opresc `export-gcode`, `masina`,
   `cloud`), proiectele și biblioteca rămân citibile. Grația la plata eșuată se socotește de la începutul perioadei neplătite
   (candidatul din `docs/PORTARE.md` §4, rescris și probat pe server).
9. Aplicația ține dreptul offline ca azi (7 zile, din admin); un abonament nou se vede la deschiderea contului sau la
   întoarcerea din Checkout (aplicația cere `cont` din nou).

### D. Ce vede omul (panoul de abonamente)

10. În meniul contului, „Abonamentul…” deschide panoul (o bucată a ei, la cerere, doar online): planul de acum (proba cu
    zilele rămase, nivelul, data reînnoirii sau a sfârșitului, „plata a eșuat” cu ce face), cele trei niveluri cu ce conțin,
    lună / an, „Alege” (Checkout), „Gestionează plata și facturile” (portalul). Eticheta „MOD DE TEST” cât cheia e de test.
11. Un buton oprit din cauza dreptului (exportul G-code, senderul) spune de ce și duce în panou.
12. Factura: cea a Stripe, din portal. Factura fiscală românească (e-Factura) e o întrebare separată (§9, Q6): nu oprește
    modul de test.

### E. Ce vede owner-ul în `/admin` (P3)

13. Fila **Venituri** (permisiune nouă `venituri.citeste`): MRR și ARPU din catalogul unic; abonamentele pe niveluri și pe
    stări (active, în probă, cu plata eșuată, anulate la capăt); plățile eșuate; ultimele plăți; link-uri spre panoul Stripe;
    eticheta „MOD DE TEST”. Datele vin din `conturi/*.abonament` (scrise de webhook), printr-un job zilnic de sume, ca la
    utilizare (A.9), nu din citiri pe Stripe la fiecare deschidere.
14. În fila **Utilizatori**, rândul contului arată nivelul și starea abonamentului; „gratuit” din admin rămâne. În
    **Diagnoza**: webhook-ul primit în ultimele 24 h, evenimentele refuzate (semnătură, preț necunoscut), cheia de test sau live.

### F. Mărimea și probele

15. Editorul: nimic în pornire; panoul, într-o bucată doar online, cu plafonul ei (propus 10 kB), în afara totalului, ca
    bucățile `DOAR_ONLINE`; bucata contului mai are ~1,7 kB din 32, deci nu încape acolo.
16. Probele, înaintea codului: pe emulatoare, webhook-ul cu evenimente semnate local (unul bun, semnătura greșită, același
    eveniment de două ori, ordinea inversă, un preț din afara catalogului); planul efectiv pe hârtie (tabelul stărilor
    Stripe × planul ținut × timpul); callable-ul refuză orice preț din afara catalogului. Otrăvurile pe ce e critic:
    verificarea semnăturii, lista albă, idempotența, grația.

## Ce face owner-ul (sesiunea nu poate: n-are acreditări Firebase, nici cheie Stripe)

Niciuna nu se lipește în chat.
1. În Stripe, **modul de test**: produsele și cele 6 prețuri (sau spune dacă cele din ediția întâi sunt încă acolo); trimite
   doar id-urile `price_…` (nu sunt secrete).
2. O **cheie restrânsă** de test (Checkout, Customers, Subscriptions, Billing Portal, Invoices: citire / scriere), pusă în
   Secret Manager pe `cncvectorstudio-test`: `firebase functions:secrets:set STRIPE_KEY --project cncvectorstudio-test`.
3. **Portalul clientului** configurat în Stripe (test): ce poate schimba omul (cardul, nivelul, anularea la capăt).
4. După prima publicare a funcțiilor pe test, **endpoint-ul webhook-ului** în Stripe (test), cu cele 6 evenimente de la §5;
   secretul lui (`whsec_…`) în Secret Manager: `firebase functions:secrets:set STRIPE_WEBHOOK_SECRET --project
   cncvectorstudio-test`.
5. Pentru live, aceiași pași în contul live, abia după CAEN.

## Ce am respins

- **Extensia ca drum principal:** cere Firestore în editor, lista albă în reguli și custom claims (vezi tabelul).
- **Prețurile trimise de client** (chiar verificate): clientul trimite doar nivelul și perioada.
- **Dreptul citit din Stripe la fiecare deschidere a contului:** o cădere a Stripe ar opri aplicația; dreptul se scrie din
  webhook și se citește din `conturi/{uid}`.

## Limite

- Fără CAEN, live-ul nu încasează: plata se probează doar pe test (§9, Q5).
- Exportul G-code se oprește tot prin convenție în client (`BRIEF.md` §4): un nivel care desparte funcții de CAM (de exemplu
  3D) se poate ocoli la fel; ce rulează pe server (cloud, AI) se oprește real.

## Se redeschide dacă

- Stripe schimbă Checkout sau portalul astfel încât un callable nu mai ajunge;
- owner-ul vrea credite sau plată pe bucată (azi: fără credite de export, `PLAN.md` §8.2);
- facturarea fiscală cere alt furnizor decât Stripe.

## 9. Întrebările owner-ului (recomandarea în față)

**Q1. Nivelurile și prețurile.**
- **a (recomandat):** trei niveluri, cu prețurile ediției întâi: **Hobby** 9,99 €/lună sau 99,99 €/an; **Pro** 19,99 / 199;
  **Atelier** 49,99 / 499 (anualul ≈ 10 luni). Moneda EUR.
- b: alte nume sau alte prețuri (scrie-le); c: doar două niveluri.

**Q2. Ce conține fiecare nivel** (decizia ta, fără implicit; propunerea mea). Ar cere capabilități noi în catalog (`3d`,
`planse`, `posturi-atelier`), fiecare probată pe server pentru ce rulează acolo și prin convenție în editor.
- **a (propunerea):**
  - **Hobby:** desenul, CAM-ul 2D (profil, buzunar, V-carve, găurire, gravare), exportul G-code pe familia GRBL, exportul
    vectorilor, senderul; o singură foaie pe export;
  - **Pro:** tot Hobby, plus relieful și 3D din modele, incrustațiile, mai multe foi și „Toate foile”, biblioteca în cont
    (`cloud`), toate posturile (NcStudio, RichAuto, Syntec, Mach3/4);
  - **Atelier:** tot Pro, plus mai multe mașini / locuri (mai mulți oameni pe un abonament, felie separată) și răspunsul
    prioritar la raportări;
  - **proba de 14 zile:** ca Atelier.
- b: toate nivelurile au aceleași funcții, diferă doar locurile (oamenii) sau mașinile;
- c: altă împărțire (scrie-o).

**Q3. Ce vede omul.**
- **a (recomandat):** „Abonamentul…” în meniul contului, cu planul de acum, cele trei niveluri, lună / an, Checkout-ul și
  portalul Stripe (cardul, facturile, anularea); un buton oprit duce în panou.
- b: și o pagină publică de prețuri (în afara aplicației), înainte de cont.

**Q4. La expirare și la plata eșuată.**
- **a (recomandat):** plata eșuată: Stripe reîncearcă, iar contul își păstrează nivelul **7 zile** de grație (setabile din
  admin), cu banda „plata a eșuat”; după aceea, și la anulare, ca `expirat` azi (fără export G-code, sender, scriere în cont;
  totul rămâne citibil). Anularea ține până la capătul perioadei plătite.
- b: grația 14 zile; c: fără grație.

**Q5. Live-ul, până la CAEN.**
- **a (recomandat):** pe live, panoul se vede, dar „Alege” spune „Plata vine în curând”; oamenii merg pe proba de 14 zile și
  pe planul gratuit dat din admin; modul de test (cardurile de test) **doar pe instanța de test**, altfel oricine ar lua un
  abonament cu un card de test.
- b: live fără panou, până la CAEN.

**Q6. Factura fiscală.** Stripe dă factura lui, dar în România factura către firme trece prin e-Factura (ANAF), iar
entitatea juridică e încă necunoscută (`BRIEF.md` §7).
- **a (recomandat):** acum doar factura Stripe (mod de test); legătura cu un program de facturare (SmartBill, Oblio) sau
  Stripe Tax se hotărăște odată cu firma, într-un ADR al ei, înaintea încasării pe live.
- b: o cercetez acum.

**Q7. Extensia Stripe de pe live.**
- **a (recomandat):** rămâne instalată și neatinsă până la comutare; acolo, cu lista funcțiilor vechi, decizi dacă o scoți
  (noi nu depindem de ea).
- b: o folosim totuși (vezi „Ce am respins”).

## Feliile (după răspunsuri)

| Felia | Ce | Unde |
|---|---|---|
| 29.A↑a | catalogul unic, planul efectiv cu abonamentul și grația (pur, cu probele pe hârtie) | `shared/` |
| 29.A↑b | webhook-ul și callable-ul `abonament`, pe emulatoare, cu Stripe fals; capabilitățile noi | `functions/` |
| 29.A↑c | panoul „Abonamentul…” în editor, bucata la cerere | `src/app/` |
| 29.A↑d | fila Venituri și Diagnoza Stripe în `/admin` | `src/admin/` |
| 29.A↑e | proba cap-coadă pe test, cu cheile owner-ului și un card de test | instanța de test |
