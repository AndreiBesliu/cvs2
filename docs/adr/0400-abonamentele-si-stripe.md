# ADR 0400: Abonamentele și legătura cu Stripe

**Starea:** acceptat pe 06.12.2026 (Q1–Q7, apoi §G, cu Q8–Q11). Propus în
aceeași zi, în sesiunea cloud a liniei „Abonamentele și Stripe” (felia 29.A↑, adusă din etapa 29; ramura
`wip/29.A-abonamente`), la decizia owner-ului: „pentru live, vreau sa facem intai si legatura cu Stripe si panoul de
abonamente”. Primul număr al intervalului 0400–0409. **Răspunsurile owner-ului** (aduse de sesiunea principală): Q1 a, Q2 a
(cu capabilitățile noi `3d`, `planse`, `posturi-atelier`), Q3 a, **Q4: 1 zi de grație la plata eșuată, setabilă din admin**,
restul ca la a; Q5 a, Q6 a; la Q7, nici a, nici b: „Vreau o varianta prin care eu pot aplica ori reduceri ori alte modificari
de preturi, sau de adaugarea unor 'produse' noi. As vrea sa fac asta din adminul nostru, fara sa intru in Stripe de fiecare
data.” La §G (aduse tot de sesiunea principală): **Q8 a; Q9: „Li se modifica accesul si sunt atentionati ca planul lor
ofera altceva acum”** (schimbarea se aplică tuturor abonaților nivelului, care sunt anunțați, §G 21a); **Q10 a; Q11 b**
(permisiunea nouă `abonamente.administreaza`). Deci extensia de pe live rămâne neatinsă până la comutare (nu depindem de ea), iar catalogul nu mai stă în cod: stă în
Firestore, scris doar de owner din `/admin` și dus în Stripe de server (§G). **Completează:** ADR 0116 (planurile și dreptul
de acces), `BRIEF.md` §4 și §7 (modelul și Stripe), `docs/faza2/admin/RAPORT.md` (tranșa P3).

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

## Decizia

### A. Catalogul unic

1. Un singur catalog, al instanței, în Firestore (`abonamente/catalog`; după răspunsul la Q7, §G): nivelurile (id, numele și
   descrierea în ambele limbi, capabilitățile, ordinea, vizibil sau ascuns), prețurile fiecăruia (lună, an, în EUR) cu id-urile
   lor din Stripe, reducerile. În cod (`shared/abonamente.ts`) stau doar forma lui, judecata (ce e un nivel bun) și catalogul
   de pornire (Hobby, Pro, Atelier, Q1 a), pus o dată din admin.
2. Serverul refuză orice preț care nu e în catalogul instanței; MRR-ul din admin se socotește din același catalog (nu o copie).
3. Catalogul îl scrie doar serverul, la cererea owner-ului din admin, care face și produsele și prețurile în Stripe (§G);
   owner-ul nu mai scrie prețuri în Stripe de mână.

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
8. **La expirare** (anulat, perioada trecută, grația trecută; **grația e 1 zi**, Q4, setabilă din fila Setări: `zileGratie`, 0–30,
   lângă zilele offline): ca `expirat` azi (se opresc `export-gcode`, `masina`,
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

### G. Catalogul din admin: niveluri, prețuri, reduceri (răspunsul la Q7)

17. **Unde stă:** `abonamente/catalog` (un document, cu versiune) și `abonamente/catalog/istoric/{n}` (fiecare versiune
    publicată). Regulile îl închid clientului; editorul îl primește prin callable-ul `abonament` (`catalog`: doar nivelurile
    vizibile, numele, capabilitățile, prețurile afișate), adminul prin callable-ul nou `administreazaAbonamentele`.
18. **Cine îl scrie:** owner-ul și cine are permisiunea nouă **„Abonamente: administrează”** (`abonamente.administreaza`, Q11 b,
    în catalogul permisiunilor, ADR 0049), prin `administreazaAbonamentele`, pe versiunea văzută
    (altfel ciocnire), cu auditul în aceeași tranzacție (`audit`, felul `abonamente.*`, valoarea de dinainte și de după).
19. **Cum ajunge în Stripe** (serverul, cu cheia din Secret Manager): un nivel nou face un Product (cu `metadata.nivel`), un
    preț nou face un Price (`recurring`, EUR, cu `lookup_key` `<nivel>_<perioada>`). **Un preț din Stripe nu se schimbă:** o
    schimbare de preț face un Price nou, mută `lookup_key` pe el (`transfer_lookup_key`) și îl arhivează pe cel vechi
    (`active: false`). Pașii sunt idempotenți (cheia de idempotență din versiunea catalogului), iar catalogul se scrie abia
    după ce Stripe a răspuns; o cădere la jumătate lasă versiunea veche și starea „de reluat”, arătată în admin.
20. **Abonații existenți la o schimbare de preț** (Q8 a): își păstrează prețul vechi (Price-ul arhivat merge mai departe
    pentru abonamentele care îl au) până își schimbă nivelul sau perioada; adminul arată câți au fiecare preț vechi, cu
    „Mută-i la prețul nou la reînnoire” ca acțiune separată, cu confirmare (Stripe o face fără proporționare, la capătul
    perioadei).
21. **Ce poate conține un nivel („produs”) nou:** numele și descrierea (ro, en), capabilitățile alese din catalogul din cod
    (`shared/capabilitati.ts`), prețul pe lună și pe an, ordinea, vizibil sau ascuns. **Nu cod nou:** o funcție nouă cere
    întâi o capabilitate nouă în cod (o felie a ei). Un nivel nu se șterge cât are abonați (Q9 a): se ascunde (nu mai e de
    ales, cei care îl au rămân pe el). O capabilitate scoasă dintr-un nivel cu abonați cere confirmarea, cu numărul lor, și se
    aplică tuturor la următorul calcul al dreptului.
21a. **Abonații anunțați** (Q9): o schimbare a capabilităților unui nivel crește `revizie` pe nivel; contul ține ultima revizie
    văzută (`conturi/{uid}.abonament.revizieVazuta`). Cât revizia nivelului e mai mare, `cont` întoarce ce s-a schimbat (ce
    s-a adăugat, ce s-a scos), iar aplicația arată o bandă la deschidere („Planul tău oferă acum altceva”, cu lista) și un
    rând în panoul „Abonamentul…”; „Am înțeles” o marchează văzută. Emailul, prin extensia „Trigger Email” deja instalată
    (un document în `mail`), doar după ce domeniul are SPF și DKIM (pasul owner-ului din `BRIEF.md` §7), oprit până atunci.
    În admin, schimbarea cere confirmarea, cu numărul abonaților nivelului și ce câștigă sau pierd.
22. **Reducerile** (Q10 a), făcute din admin, duse în Stripe ca Coupon și Promotion Code:
    - felul: procent sau sumă fixă (EUR); durata: o dată, N luni, pentru totdeauna; nivelurile pe care merge; data de sfârșit
      și numărul maxim de folosiri;
    - codul promoțional (de pildă `ATELIER20`), scris de om în Checkout (`allow_promotion_codes`), sau aplicat de owner pe
      abonamentul unui cont, din fila Utilizatori;
    - o reducere se oprește din admin (Promotion Code inactiv); cei care au primit-o o păstrează cât spune durata ei.
23. **Schimbări făcute direct în Stripe:** webhook-ul primește `product.*`, `price.*`, `coupon.*`; ce nu vine de la noi (alt preț
    pe un produs al nostru, un preț schimbat de mână) apare în Diagnoza ca „diferit de catalog”, cu „Ia-l în catalog” sau „Lasă”.
    Catalogul din Firestore rămâne sursa; Stripe nu-l suprascrie singur.
24. **Pe instanță:** fiecare proiect are catalogul lui (test și live); pe live, până la CAEN, catalogul se poate scrie, dar
    nu se duce în Stripe (Q5 a), iar plata spune „vine în curând”.
25. **Fila Abonamente** din `/admin` (lângă Venituri; o scrie cine are `abonamente.administreaza`, o vede și cine are
    `venituri.citeste`): nivelurile (editorul,
    cu capabilitățile ca bife și prețurile), reducerile, istoricul versiunilor, starea legăturii cu Stripe.

## Ce face owner-ul (sesiunea nu poate: n-are acreditări Firebase, nici cheie Stripe)

Niciuna nu se lipește în chat.
1. În Stripe, **modul de test**: nimic de creat de mână; produsele și prețurile le face serverul din catalog (§G). Spune doar
   dacă produsele ediției întâi mai sunt acolo (rămân, neatinse; le poți arhiva tu).
2. O **cheie restrânsă** de test (Checkout, Customers, Subscriptions, Billing Portal, Invoices, Products, Prices, Coupons,
   Promotion Codes: citire / scriere), pusă în
   Secret Manager pe `cncvectorstudio-test`: `firebase functions:secrets:set STRIPE_KEY --project cncvectorstudio-test`.
3. **Portalul clientului** configurat în Stripe (test): ce poate schimba omul (cardul, nivelul, anularea la capăt).
4. După prima publicare a funcțiilor pe test, **endpoint-ul webhook-ului** în Stripe (test), cu evenimentele de la §5 și
   `product.*`, `price.*`, `coupon.*` (§G, 23);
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

## 9. Întrebările owner-ului (toate au răspuns, în „Starea”)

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

**Q8. Abonații existenți, la o schimbare de preț.** a (recomandat): își păstrează prețul vechi până își schimbă nivelul sau
perioada; mutarea lor la prețul nou, la reînnoire, e o acțiune separată, cu confirmare. b: trec singuri la prețul nou la
următoarea reînnoire (Stripe le trimite factura nouă). c: trec imediat, cu proporționare.

**Q9. Un nivel cu abonați, schimbat sau scos.** a (recomandat): nu se șterge, doar se ascunde; o capabilitate scoasă se aplică
tuturor celor de pe nivel, după o confirmare cu numărul lor. b: o schimbare de capabilități face o versiune nouă a nivelului,
doar pentru abonații noi (cei vechi rămân pe versiunea lor).

**Q10. Reducerile.** a (recomandat): coduri promoționale scrise de om în Checkout și reduceri puse de tine pe un cont anume, din
fila Utilizatori. b: doar codurile.

**Q11. Cine scrie catalogul.** a (recomandat): doar owner-ul. b: o permisiune nouă, `abonamente.administreaza`, dată și altcuiva
din personal.

## Feliile

| Felia | Ce | Unde |
|---|---|---|
| 29.A↑a | forma catalogului și judecata lui (nivelurile, prețurile, reducerile), catalogul de pornire, planul efectiv cu abonamentul și grația (1 zi, setabilă), capabilitățile noi `3d`, `planse`, `posturi-atelier`; pur, cu probele pe hârtie | `shared/` |
| 29.A↑b | `administreazaAbonamentele`: catalogul în Firestore, cu versiunea și auditul, dus în Stripe (produse, prețuri noi, arhivarea celor vechi, reducerile), pe emulatoare, cu Stripe fals | `functions/` |
| 29.A↑c | webhook-ul și callable-ul `abonament` (catalogul, Checkout, portalul), dreptul cu nivelul | `functions/` |
| 29.A↑d | fila Abonamente din `/admin` (nivelurile, prețurile, reducerile, istoricul) | `src/admin/` |
| 29.A↑e | panoul „Abonamentul…” în editor, bucata la cerere; butoanele oprite duc în el | `src/app/` |
| 29.A↑f | fila Venituri și Diagnoza Stripe în `/admin`; reducerea pe un cont, din Utilizatori | `src/admin/` |
| 29.A↑g | proba cap-coadă pe test, cu cheile owner-ului și un card de test | instanța de test |

## Implementarea (29.A↑a, 06.12)

Felia pură, în `shared/` (Q8–Q11 n-o schimbă; revizia nivelului de la 21a intră cu 29.A↑b):
- `shared/abonamente.ts`: forma catalogului (nivelurile, prețurile în cenți EUR cu id-urile Stripe, reducerile) și
  `problemeCatalog` (fiecare greșeală cu codul ei: id-urile, dublurile, numele și descrierile, capabilitățile din catalogul din
  cod, prețurile întregi între 1 și 1 000 EUR, id-urile `prod_` / `price_` / `promo_`, codurile promoționale în majuscule,
  procentul 1–100, suma, durata în luni 1–36, nivelurile reducerii, limitele); `catalogDin` dă null pe un catalog stricat;
  `CATALOG_PORNIRE` (Hobby, Pro, Atelier, cu prețurile ediției întâi și capabilitățile din Q2 a); `sfarsitAbonament` și
  `abonamentInVigoare` (activ sau în probă: capătul perioadei plus grația, fără grație dacă e anulat la capăt; plata eșuată:
  grația de la începutul perioadei neplătite; restul stărilor: nu); `planCuAbonament` (personal > dezactivat > abonament în
  vigoare > gratuit > proba > expirat; capabilitățile nivelului, și ascuns; un nivel scos din catalog nu dă nimic).
- Capabilitățile noi `3d`, `planse`, `posturi-atelier` (proba, gratuitul și personalul le au; expiratul le păstrează, fiindcă
  exportul G-code e oprit oricum). Planul `abonament` în drept: `pana` e sfârșitul abonamentului, cu grația, iar aplicația îl
  poartă ca expirat după el (`dreptLaZi`); `dreptDin` primește capabilitățile nivelului. `planEfectiv` dă acum
  `PlanFaraAbonament`; fila Utilizatori nu are încă filtrul „Abonament” (vine cu 29.A↑f). Textele planului în ambele limbi
  și planul în API-ul extensiilor (`PlanCont`).
- Grația setabilă (`zileGratie`, 0–30, implicit 1) e aici doar ca parametru; câmpul în setările conturilor și în fila Setări
  vine cu serverul (29.A↑b–c).
- Proba: `test/unit/abonamente.test.ts` (6 teste, scrisă întâi). Otrăvurile: `test/otravuri/29.A-a.py`, 26 / 26, martorul
  scapă; `A.5` U01 mutată pe filtrul nou. Mărimea: nimic nou în pornire, în afara celor trei texte ale planului (dicționarele
  sunt date, ADR 0095); `shared/abonamente.ts` nu e importat de editor.

## Implementarea (29.A↑b-1, 06.12)

Prima bucată a lui 29.A↑b, cu reparațiile recenziei 47663770316 (pe 29.A↑a):
- **Dreptul pe server, într-un singur loc** (`functions/src/conturi/drept.ts`): planul ținut, proba, personalul și abonamentul
  din `conturi/{uid}.abonament` (timpii Firestore aduși la ms), cu capabilitățile nivelului din `abonamente/catalog` (lipsă
  sau stricat: niciun nivel, deci abonamentul nu ține) și grația din `setari/conturi.zileGratie`. Îl folosesc deschiderea
  contului, fila Utilizatori (schimbarea planului), frezele și preferințele: scrierea în cont judecă `cloud` din dreptul
  calculat, deci un abonat Hobby nu scrie (probat pe emulatoare, cu un Pro alături care scrie).
- **Capcana închisă:** `capabilitatiPlan('abonament')` e gol; capabilitățile unui abonament vin doar din nivel.
- **Nivelul în drept** (§C, 7): `Drept.nivel`, doar la abonament, cerut de `dreptBun`; aplicația îl ține și după ce poartă
  dreptul ca expirat, deci meniul contului și panoul spun „Abonamentul s-a încheiat”, nu „Proba s-a încheiat”.
- Proba întâi pe partea comună (`abonamente.test.ts`, `meniuCont.test.ts`); pe emulatoare, `freze.emulator.test.ts` și
  `conturi.emulator.test.ts`. Otrăvurile `29.A-b1`, 11 / 11.
- Urmează 29.A↑b-2: `administreazaAbonamentele` (catalogul pe server, cu versiunea și auditul, permisiunea
  `abonamente.administreaza`) și ducerea lui în Stripe, cu Stripe fals.

## Implementarea (29.A↑b-2, 06.12)

- **Permisiunea `abonamente.administreaza`** (Q11 b), în catalogul permisiunilor (14 bife în fila Personal), cu textele ei.
- **Partea pură** (`shared/abonamenteCatalog.ts`, `pregatesteCatalog`): din catalogul din bază și cel cerut, catalogul de scris
  și pașii din Stripe. Id-urile Stripe le pune doar serverul (cele trimise de admin se ignoră); un preț schimbat face un preț
  nou, cu cel vechi de arhivat (abonații rămân pe el, Q8 a); numele sau vizibilitatea schimbate duc produsul la zi; o reducere
  cu alte condiții face un cupon și un cod nou, iar codul vechi se oprește; „activă” doar pornește sau oprește codul; un nivel
  scos se arhivează, iar unul cu abonați se refuză (se ascunde, nu se șterge); capabilitățile schimbate cresc `revizie` (câmpul
  nou al nivelului, 21a) și, cu abonați, cer confirmarea cu numărul lor și cu ce câștigă sau pierd (Q9); versiunea crește.
- **Callable-ul `administreazaAbonamentele`** (`functions/src/abonamente/actiuni.ts`): `citeste` (catalogul, abonații în vigoare
  pe fiecare nivel, starea față de Stripe) și `scrie` (pe versiunea văzută, altfel `aborted`; confirmarea întoarsă fără
  nicio scriere; pașii Stripe prin `PortStripe`, înaintea scrierii, cu cheile de idempotență `cncvs2-catalog-<versiune>-<i>`,
  deci o reluare după o cădere refolosește ce s-a făcut; catalogul, istoricul `abonamente/catalog/istoric/<versiune>` și
  auditul `abonamente.catalog` într-o tranzacție). Același catalog nu face o versiune nouă.
- **Fără Stripe încă:** callable-ul rulează cu portul gol (`fara-stripe`): catalogul se scrie fără id-uri. Portul adevărat
  (API-ul Stripe prin `fetch`, cu secretul în Secret Manager) vine în 29.A↑b-3, după ce owner-ul pune cheia de test: un
  secret declarat înainte să existe ar opri publicarea funcțiilor.
- Proba întâi: `abonamente.catalog.test.ts` (7, pe hârtie) și, pe emulatoare, `abonamente.emulator.test.ts` (10, cu un Stripe
  fals care ține apelurile și cheile; și pe emulatorul de funcții: 401 fără App Check, 403 fără permisiune, 200 cu ea).
  Otrăvurile `29.A-b2`, 18 / 18, plus martorul (C04, id-ul produsului crezut, scăpase întâi: proba întărită).
- Mărimea: nimic în editor; `/admin` primește doar cele două texte ale permisiunii.
- **Reparațiile recenziei 47688529399** (pe același commit al feliei):
  - *Abonații* unui nivel sunt toți cei al căror abonament încă există în Stripe (`abonamentExistent`: orice stare în afară
    de `canceled` și `incomplete_expired`), nu doar cei cu drept acum: o abonată cu plata eșuată după grație ține nivelul (nu
    se șterge) și intră în numărul confirmării (Q9). Altfel, când plata ei reușește, ar plăti un nivel scos din catalog.
  - *„De reluat”* (§G 19): o cădere în Stripe scrie catalogul cu id-urile obținute până atunci, iar pașii rămași care poartă
    ce catalogul nu mai spune (prețul vechi de arhivat, codul vechi de oprit, actualizările, arhivările) se țin în
    `abonamente/sincronizare` și se refac la salvarea următoare (`combinaPasi`: prețul vechi trece pe prețul nou al aceluiași
    loc, sau în arhivarea produsului; codul vechi, pe reducerea nouă, sau se oprește). La fel fără port, peste un catalog care
    are deja id-uri. Starea (`sincronizat`, `de-reluat`, `fara-stripe`) vine din catalog și din pașii ținuți, nu din
    existența cheii; `citeste` o dă, cu eroarea ultimei scrieri.
  - *Cheile de idempotență* vin din conținutul pasului (ce trimite în Stripe), nu din poziție: o salvare schimbată după o
    cădere nu se ciocnește cu cheile de dinainte, iar un pas al cărui răspuns s-a pierdut se reia pe același obiect (probat pe
    Stripe-ul fals, care ține idempotența ca Stripe). Limita: fereastra Stripe e de 24 de ore. (Un produs scos și pus la loc
    în ea primea produsul de dinainte: reparat de generația din recenzia 47700698257, mai jos.)
  - *Lista albă* la scriere și la citire (`catalogCurat`): doar câmpurile știute, capabilitățile în ordinea catalogului din
    cod, nivelurile reducerilor sortate; aceeași listă în altă ordine e același catalog.
  - Probele: 12 pe hârtie, 15 pe emulatoare (o cădere la jumătate, apoi o salvare schimbată; un răspuns pierdut; prețul vechi
    după o cădere; pașii fără port; abonata cu plata eșuată; un câmp străin). Otrăvurile `29.A-b2r`, 14 / 14, plus martorul.
- **Reparațiile recenziei 47700698257:**
  - *Două salvări deodată.* Versiunea se verifica la citire și la scriere, iar pașii din Stripe stăteau între ele: o salvare
    care scria prima lăsa catalogul cu prețul arhivat de cealaltă, „sincronizat”. Acum salvarea își face înaintea pașilor o
    rezervare în `abonamente/sincronizare` (`rezervare`: catalogul de scris, pașii, generațiile, cine), în tranzacția care
    verifică versiunea; alta, cât rezervarea e în termen (5 minute, peste limita de 60 s a funcției), e oprită (`aborted`, „în
    lucru”), iar `citeste` dă atunci „de reluat”. Scrierea de la capăt cere ca rezervarea să fie încă a ei.
  - *O funcție moartă în Stripe.* O rezervare trecută de termen o preia salvarea următoare: o duce la capăt cu aceleași chei
    (deci cu obiectele făcute deja), cu auditul „dusă de” cel care a preluat-o, iar cererea ei e oprită (catalogul s-a
    schimbat). Funcția întârziată, dacă se trezește, nu mai scrie peste.
  - *Generația locului în cheie.* Pașii care fac un obiect nou (produsul, prețul, reducerea) poartă în cheie de câte ori s-a
    trecut în catalog un obiect pe locul lor (`generatii` în `abonamente/sincronizare`, crescută doar după răspuns): o
    reducere ștearsă și pusă la loc în 24 de ore primește un cupon și un cod nou, nu codul oprit; un nivel scos și pus la loc,
    un produs și prețuri noi, nu cele arhivate. Un răspuns pierdut (fără obiect trecut în catalog) păstrează generația, deci
    refolosește obiectul făcut.
  - Probele întâi: 4 noi pe emulatoare (două salvări deodată; cursa în care B citește înaintea rezervării lui A, cu un cârlig
    doar de probă; preluarea după termen, fără obiecte în plus; reducerea și nivelul puse la loc). Otrăvurile `29.A-b2c`,
    9 / 9, plus martorul (K01, verificarea rezervării la rezervare, scăpase întâi: proba cursei).

## Implementarea (29.A↑c, 07.12)

Fără cheile Stripe (owner-ul nu le-a pus încă): totul pe emulatoare, cu Stripe fals; portul adevărat și secretele vin în
29.A↑b-3.
- **Semnătura** (`functions/src/abonamente/semnatura.ts`): rețeta documentată de Stripe, fără pachetul `stripe`: HMAC-SHA256
  cu secretul endpoint-ului peste `<t>.<corpul brut>`, cel puțin un `v1` bun, comparat în timp constant; `v0` și alte scheme
  se ignoră; timpul în 5 minute, în ambele sensuri. Proba are o valoare calculată separat, în Python.
- **Webhook-ul `stripeWebhook`** (`functions/src/abonamente/webhook.ts`, HTTPS public, `europe-central2`): un eveniment văzut se
  ține în `stripeEvenimente/{id}` (cu `expiraLa`, TTL de 30 de zile; închis clientului), în tranzacția care scrie în cont, deci
  două livrări deodată scriu o dată. Abonamentul se citește din Stripe prin port (`PortStripeWebhook.abonament`), nu din
  eveniment: ordinea în care sosesc nu contează. Nivelul e cel al cărui produs din catalog e produsul prețului (un abonat pe
  un preț vechi, arhivat, Q8 a, rămâne recunoscut), perioada vine din intervalul prețului; altceva se refuză
  (`produs-necunoscut`, în jurnalul de erori), fără nicio scriere în cont. Omul: `client_reference_id` (Checkout), apoi
  `metadata.uid` al abonamentului, apoi contul cu `stripe.client` al lui. Un abonament al altui client decât cel din cont se
  refuză; un abonament care nu mai există în Stripe nu calcă peste altul care există. În cont: `abonament` (câmp cu câmp, deci
  `revizieVazuta`, §G 21a, rămâne), `stripe.client`, `stripe.abonament` și dreptul, ca la deschiderea contului. Fără secret
  (`STRIPE_WEBHOOK_SECRET`) sau fără cheia Stripe: 503 și nimic ținut, deci Stripe reia evenimentele după ce owner-ul le pune.
  Evenimentele `product.*`, `price.*`, `coupon.*` (§G 23) se țin deocamdată ca „ignorate”: Diagnoza lor vine cu 29.A↑f.
- **Callable-ul `abonament`** (`functions/src/abonamente/plata.ts`, contractul în `shared/abonamentCont.ts`): `catalog` (doar
  nivelurile vizibile, în ordine, fără id-urile Stripe, cu felul plății: `test`, `live` sau `indisponibila`), `plateste`
  (nivelul și perioada; prețul din catalog; adresa confirmată și contul deschis; clientul Stripe făcut o dată, cu cheia de
  idempotență a contului, și ținut în `conturi/{uid}.stripe.client`; un cont cu un abonament care încă există în Stripe e
  trimis în portal) și `portal`. Adresele de întoarcere (`/?abonament=platit`, `/?abonament=renuntat`, `/` din portal) sunt
  ale originii cererii doar dacă e o adresă a instanței (pe test, și canalele de previzualizare; pe live, niciodată test);
  altfel adresa principală. Fără cheia Stripe: catalogul se arată, `plateste` și `portal` răspund `unavailable` („Plata vine în
  curând”, Q5 a).
- **Ce cere portul adevărat** (29.A↑b-3): clientul (`customers`, cu `metadata.uid`), sesiunea Checkout (`mode: subscription`,
  `client_reference_id`, `subscription_data.metadata.uid`, `allow_promotion_codes`), sesiunea portalului și citirea
  abonamentului (starea, produsul și intervalul prețului, perioada curentă, care în API-ul din 2025 stă pe articolul
  abonamentului, anularea la capăt). Din 29.A↑c-3: capetele perioadei **în secunde**, cum le dă Stripe (`perioadaDeS`,
  `perioadaPanaS`); abonamentele vii ale clientului (`subscriptions.list`, fără `canceled` și `incomplete_expired`), sesiunea
  Checkout deschisă a clientului (`checkout.sessions.list`, `status: open`) și închiderea ei (`expire`); un răspuns 409 al
  cheii de idempotență încă în lucru (`idempotency_key_in_use`) se reia după o clipă, nu se întoarce omului.
- Probele întâi: `abonamente.semnatura.test.ts` (6), pe emulatoare `abonamente.webhook.emulator.test.ts` (12) și
  `abonament.emulator.test.ts` (8), amândouă și prin emulatorul de funcții, plus regulile (abonamentele și evenimentele,
  închise clientului). Otrăvurile `29.A-c1`, 20 / 20, și `29.A-c2`, 14 / 14, fiecare cu martorul.
- **Pasul owner-ului de la 4** („Ce face owner-ul”): adresa endpoint-ului e a funcției `stripeWebhook` de pe
  `cncvectorstudio-test`, în `europe-central2` (o spune consola Firebase după publicare); evenimentele: cele de la §5, plus
  `product.*`, `price.*`, `coupon.*`.

## Reparațiile recenziei lui 29.A↑c (29.A↑c-3, 07.12)

Recenzia independentă 47820404420 a găsit un lucru important și trei mărunțișuri; toate reparate, cu proba întâi.

- **A doua plată nu se dă (§B 4)**, nici cât abonamentul plătit încă n-a ajuns în cont. După client, `plateste` întreabă
  Stripe: cu un abonament viu al clientului, portalul; cu o sesiune Checkout deschisă pe același preț, aceeași sesiune
  (oricât mai târziu, din orice tab: cheia nu mai ține de minut); pe alt preț, o închide întâi. Cheia sesiunii ține de
  **seria sesiunilor contului** (`stripe.serieCheckout`), crescută într-o tranzacție doar de cine a văzut-o neschimbată, cu
  cererea lângă ea (`stripe.cerereCheckout`, amprenta) și clipa (`stripe.cerereCheckoutLa`); sesiunea întoarsă de Stripe își
  notează seria (`stripe.sesiuneCheckoutSerie`). O cerere care găsește seria crescută între timp, sau sesiunea seriei încă pe
  drum spre Stripe (cerută de sub un minut, neîntoarsă, nevăzută deschisă), ia aceeași cheie dacă cere același lucru (deci
  aceeași sesiune), altfel e refuzată (`aborted`, „o plată tocmai a început în altă fereastră”). O sesiune întoarsă și apoi
  expirată nu oprește nimic: următoarea cerere crește seria.
- **Webhook-ul, cu două abonamente vii ale aceluiași cont** (o cursă a Stripe pe care plata n-o mai lasă, dar care nu se
  poate exclude): contul rămâne pe cel ținut, fără să sară între ele; evenimentul e ținut ca `abonament-dublu`, iar dublura
  merge în jurnalul erorilor, pentru owner. Cel ținut se judecă după starea lui de acum din Stripe, nu după cea din cont: un
  abonament anulat în Stripe, a cărui anulare încă n-a sosit, nu-l oprește pe cel nou.
- **Perioada vine în secunde**, cum o dă Stripe (`AbonamentStripe.perioadaDeS` / `perioadaPanaS`); webhook-ul o înmulțește cu
  1 000. Proba: un moment exact pe hârtie (nici 1970, nici anul 58 000).
- Cheia clientului ține și adresa de e-mail, iar a sesiunii toată cererea (prețul, clientul, omul, adresele de întoarcere):
  aceeași cheie nu mai poate purta alți parametri.
- **Limitele știute:** (1) abonamentul se citește din Stripe în afara tranzacției, fără o comparație de ordine: două livrări
  deodată pentru același abonament, cu o schimbare de stare chiar între cele două citiri, pot lăsa în cont starea mai veche
  până la evenimentul următor al abonamentului (Stripe trimite unul la fiecare schimbare și la fiecare factură); o ordine după
  `created` al evenimentului ar respinge uneori citirea mai nouă, deci nu ajută. (2) O cerere din altă origine a aceleiași
  instanțe (alt canal de test), cu sesiunea primei pe drum, are altă amprentă și e refuzată, deși ar plăti același lucru:
  omul reîncearcă după un minut.
- Probele întâi: 3 + 1 noi pe `abonament.emulator.test.ts` (12 acum; între ele, o cerere ținută anume pe drum spre Stripe) și
  2 pe `abonamente.webhook.emulator.test.ts` (14). Otrăvurile `29.A-c3`, 11 / 11 (X05 și X06 scăpate întâi: proba cu cererea pe
  drum; ea a găsit și o a doua sesiune pe același preț, reparată), plus martorul; listele `29.A-c1` și `29.A-c2` rulate din nou
  pe ancorele mutate.

## Reparațiile recenziei lui 29.A↑c-3 (29.A↑c-4, 07.12)

Recenzia independentă 47855801559 a găsit două lucruri importante și un mărunțiș; toate reparate, cu proba întâi.

- **Dublul clic.** O cerere care citește contul cu seria crescută și Stripe înaintea sesiunii întoarse a celeilalte ferestre
  (deci nu vede nicio sesiune deschisă) ajungea în tranzacție după ce sesiunea se întorsese și lua „întoarsă, nevăzută
  deschisă” drept „întoarsă, apoi expirată”: creștea seria și cerea a doua sesiune. Acum, cu seria întoarsă și necăutată
  după întoarcere, tranzacția nu scrie nimic, iar cererea se uită din nou în Stripe (abonamentele vii, apoi sesiunea
  deschisă: același preț, aceeași sesiune; alt preț, o închide) și abia apoi crește seria, cu reverificarea ținută minte pe
  seria văzută. Reverificarea se cere cel mult o dată: după ea, a doua tranzacție vede fie aceeași serie, deja verificată
  (crește seria), fie alta (aceeași cheie sau refuzul de până acum, `aborted`); o a doua cerere ar fi o invariantă
  încălcată, deci o eroare internă, în jurnal (29.A↑c-5, recenzia 47897299759). Proba ține a doua cerere anume între
  citirea din Stripe și tranzacție, cu prima sesiune întoarsă între ele, pe același preț și pe alt preț.
- **Dublura „înghițită” rămânea fără drept.** Cu două abonamente vii, evenimentele celui ne-ținut se țin ca
  `abonament-dublu` și Stripe nu le mai trimite; la încheierea celui ținut, contul trecea pe încheiat, deși celălalt era viu
  (omul plătea fără drept până la următorul eveniment al celuilalt: la anual, până la un an). Acum, când abonamentul ținut se
  încheie, webhook-ul cere abonamentele clientului (`PortStripeWebhook.abonamenteleClientului`, `subscriptions.list` cu
  `status: 'all'` în 29.A↑b-3) și pune în cont pe cel încă viu, din catalog, al aceluiași client: întâi unul cu drept acum (activ
  sau în probă), apoi cu plata întârziată (are grația), apoi restul care încă există; între ei, cel cu capătul perioadei
  cel mai târziu, apoi după id (29.A↑c-5); evenimentul e ținut ca `inlocuit`, cu id-ul înlocuitorului. Fără unul, contul trece pe încheiat, ca
  înainte. Clientul fiecărui abonament se judecă și în webhook, nu doar în adaptor. Lista se cere doar la încheierea celui
  ținut, nu la fiecare eveniment.
- **Numărul otrăvurilor lui 29.A↑c-3** era 11 plus martorul, nu 12: îndreptat aici, în fișă, în `docs/otravuri.md` și în nota
  liniei.
- Probele întâi: 1 + 1 noi pe `abonament.emulator.test.ts` (14 acum: dublul clic; un abonament viu fără nicio sesiune a
  noastră, care păstrează prima întrebare din Stripe) și 2 pe `abonamente.webhook.emulator.test.ts` (16; proba dublurii
  închide acum chiar abonamentul ținut). Otrăvurile `29.A-c4`, 10 / 10, plus martorul; `29.A-c1` (20 / 20), `29.A-c2`
  (14 / 14) și `29.A-c3` (11 / 11) rulate din nou pe ancorele mutate.

## Implementarea (29.A↑d, 07.12)

- **Fila Abonamente** din `/admin` (`src/admin/abonamente/FilaAbonamente.tsx`, în grupul Clienți, după Utilizatori), pentru
  owner și cine are „Abonamente: administrează” (permisiunea `venituri.citeste` vine cu fila Venituri, 29.A↑f): starea față
  de Stripe (sincronizat, de reluat, fără Stripe, cu ultima eroare), nivelurile (numele și descrierea în ambele limbi,
  capabilitățile ca bife, prețul pe lună și pe an în euro, ordinea, vizibil; abonații fiecăruia; „Scoate” oprit cât are
  abonați), reducerile (codul, procent sau sumă, durata, nivelurile, ziua de sfârșit, folosirile, activă) și istoricul
  versiunilor. Fără catalog în bază: „Pornește de la catalogul de pornire”, nimic salvat fără „Salvează”. O schimbare de
  capabilități pe un nivel cu abonați întoarce confirmarea (numărul lor, ce câștigă și ce pierd; Q9) și se salvează abia
  după „Confirmă și salvează”. Fila stă în pagina `/admin` (nu o bucată a ei): `/admin` 147,7 / 200 kB.
- **Formularul** (`src/admin/abonamente/formular.ts`, pur): prețurile ca text în euro (virgula sau punctul, până la 2
  zecimale; arătate cu separatorul limbii), ziua de sfârșit (sfârșitul zilei, UTC), nivelul și reducerea noi (id liber,
  nivelul ascuns până e gata), catalogul cerut cu greșelile pe câmp și aceleași coduri ale judecății ca pe server, înainte de
  „Salvează”; id-urile Stripe rămân ale catalogului citit.
- **Istoricul în citire:** `citeste` întoarce și ultimele 20 de versiuni (`istoric`: versiunea, când, cine, starea față de
  Stripe, pașii rămași), după numărul versiunii, nu după ceas.
- Probele întâi: `admin.abonamente.test.ts` (7), filele și bara (`admin.personal.test.ts`, `admin.carcasa.test.ts`), istoricul
  pe emulatoare, iar fila în browser pe emulatoare (`fila-abonamente.emulator.spec.ts`, 3: catalogul de pornire, un preț
  schimbat și o greșeală pe câmp, confirmarea cu abonații, rolul). Otrăvurile `29.A-d`, 15 / 15, plus martorul (D11 scăpată
  întâi: proba ordinii bifelor).

## Mărunțișurile recenziei lui 29.A↑c-4 (29.A↑c-5, 07.12)

Recenzia 47897299759 n-a găsit nimic important; trei mărunțișuri, făcute aici:

- **Înlocuitorul ales după drept.** Abonamentul care ia locul celui ținut și încheiat se alegea doar după capătul perioadei,
  deci unul neplătit (`unpaid`), cu perioada mai lungă, trecea înaintea unuia activ. Acum: întâi activ sau în probă, apoi cu
  plata întârziată, apoi restul care încă există; între ei, capătul perioadei, apoi id-ul. Proba întâi, cu patru candidați
  (neplătit, plata întârziată, în probă, activ) și apoi fără niciunul cu drept.
- **Limita reverificării din plată.** „După trei încercări” nu se putea atinge: a doua tranzacție nu mai cere reverificarea
  (vezi mai sus). Limita e acum spusă ca invariantă: o a doua cerere e o eroare internă, în jurnal, nu un `aborted`.
- **Orele lui 29.A↑c-4 din fișă** se suprapuneau cu ale lui c-3; îndreptate (17:40–19:40). Lista `29.A-c4` spune de ce
  n-are Y04.

## Reparațiile recenziei lui 29.A↑d (29.A↑d-2, 07.12)

Recenzia 47930612569 a găsit două lucruri importante și două mărunțișuri, toate reparate aici, cu probele întâi:

- **Două niveluri noi primeau aceeași cheie.** Cheia unui rând nou era `nou:<id>`, fixată la creare, iar id-ul se schimbă
  din câmpul „Id”; primul id liber putea fi iar unul folosit deja ca cheie (un nivel nou redenumit, apoi încă unul). Atunci
  scrisul într-un card le înlocuia pe amândouă, „Scoate” le scotea pe amândouă, iar greșelile pe câmp se amestecau. Acum
  cheia unui rând nou e un contor (`nou-n:<k>`, `nou-r:<k>`), unic în formular, fără legătură cu id-ul.
- **„1 abonați”.** Numărul abonaților (pe card și în confirmarea Q9) are acum plural: „1 abonat”, „3 abonați”, „20 de
  abonați”; în engleză, „1 subscriber”.
- **„Ordinea” și „Luni” se pot goli.** Erau numere în formular, deci un câmp golit nu se schimba. Acum sunt text, ca
  prețurile; golul (sau altceva decât un număr) e o greșeală pe câmp și oprește „Salvează”.
- **„Salvează” oprit cât se recitește catalogul.** Mesajul salvării vine abia cu citirea de după (tiparul din 3.At,
  `useMesajDupaCitire`): până atunci butonul rămâne oprit, iar ce s-ar scrie nu mai e aruncat de citire. Proba din browser a
  arătat și pierderea: un nivel nou adăugat după mesaj, dar înaintea citirii, dispărea.

## Mărunțișurile recenziei lui 29.A↑d-2 (29.A↑d-3, 08.12)

Recenzia 47959268906 a găsit două mărunțișuri, reparate aici, cu probele întâi:

- **Ordinea unui nivel nou.** Se lua din ordinea citită, nu din câmpul „Ordinea” (text din 29.A↑d-2): cu Atelier schimbat la 10,
  un nivel nou primea 4, nu 11. Acum se ia din câmpuri; un câmp de neînțeles ia ordinea citită a rândului.
- **Pierderea de la salvare, închisă de-a binelea.** Secțiunea de mai sus promitea că ce s-ar scrie nu mai e aruncat de citire,
  dar cât timp citirea de după era ținută erau oprite doar „Salvează” și „Renunță”: un „Nivel nou” apărea, apoi dispărea la
  sosirea citirii. Acum, cât salvarea e în curs, tot formularul e oprit (un `fieldset` cu `disabled`: câmpurile, „Nivel nou”,
  „Reducere nouă”, „Scoate”) și „Pornește de la catalogul de pornire”; după citire, se scrie din nou.

## Implementarea (29.A↑e-1, 08.12)

Panoul „Abonamentul…” din editor (§D 10–11), ca bucată la cerere, doar online (`PanouAbonament`, plafonul ei 10 kB; măsurat
2,5 kB), deschis din meniul contului, după „Contul meu…”, doar cu contul deschis:

- **Linia planului** (pură, `src/app/abonamentPanou.ts`): proba cu zilele rămase, proba încheiată, gratuitul, personalul și
  contul dezactivat (înaintea oricărui abonament, ca pe server, §C 7); reînnoirea sau „se încheie” cu data, în ora României;
  plata eșuată cu sfârșitul grației (din drept), iar după grație „plata a eșuat”; o stare Stripe fără drept, „oprit”.
- **Nivelurile vizibile** din catalog, cu prețul lunar sau anual (comutatorul), capabilitățile și „Alege”, care cere plata și
  duce la adresa Checkout dată de server. Nivelul omului e marcat.
- **Ce se poate apăsa:** fără Stripe (ca pe live până la CAEN, Q5 a), „Plata vine în curând”, fără butoane; cu un abonament
  care încă există în Stripe, doar portalul (serverul n-ar da a doua plată, §B 4); personalul și un cont dezactivat, nimic de
  cumpărat (portalul, dacă există un client Stripe: îndreptat în 29.A↑e-3).
  Pe test, „MOD DE TEST” deasupra.
- **Acțiunea `catalog` a callable-ului spune acum și abonamentul contului și dacă are portal** (`abonament`, `portal` în
  `RaspunsCatalogCont`): portalul doar cu Stripe și cu un client Stripe ținut în cont. La publicare, serverul pleacă întâi.
- Regula „abonamentul încă există în Stripe” stă în `shared/abonamentStare.ts`, fără importuri: din `shared/abonamente.ts`, panoul
  ar fi făcut o bucată comună cu `/admin`.

Rămân pentru 29.A↑e-2 (mai jos): butoanele oprite din cauza dreptului și întoarcerea din Checkout.

## Implementarea (29.A↑e-2, 08.12)

- **Butoanele oprite de plan duc în panou** (§D 11). În fereastra exportului, cu G-code ales și programul oprit de plan
  (`motiv.fara-capabilitate`), lângă motiv stă **Abonamentul…**: fereastra se închide, panoul se deschide. În fereastra
  Mașina, fără dreptul senderului, deasupra lui **Pornește** (oprit) stă nota „Planul contului tău nu include pornirea unei
  lucrări.” cu același buton. Motivul comun al registrului spune acum „(vezi Abonamentul…, în meniul contului)”. Butoanele cer
  panoul printr-un eveniment pe `window` (`src/ui/cereAbonament.ts`), ascultat de aplicație; fără cont deschis nu se deschide
  nimic (un plan oprit vine doar dintr-un cont).
- **Întoarcerea din Checkout** (§D 10). La pornire, `?abonament=platit` sau `renuntat` (puse de server în adresele de
  întoarcere) se scot din adresă, cu restul căutării și ancora neatinse (o reîncărcare nu mai deschide nimic), iar cu contul
  deschis panoul se deschide singur. După plată, panoul spune „Plata s-a trimis…” și recitește catalogul la 3 s, de cel mult 10
  ori, până ajunge abonamentul activ sau în probă (webhook-ul); atunci spune „Plata a ajuns” și reconfirmă contul, ca exportul
  și senderul să se deschidă fără reîncărcare. Altfel, „Confirmarea plății întârzie…”. După renunțare, „Plata a fost anulată;
  nimic nu s-a schimbat.” Citirea adresei stă într-un modul fără importuri (`src/app/intoarcereAbonament.ts`), ca pornirea să
  nu aducă panoul.

## Reparațiile recenziei lui 29.A↑e-1 (29.A↑e-3, 08.12)

Recenzia 47983806219 a găsit un lucru important și un mărunțiș:

- **Portalul pentru personal și pentru un cont dezactivat.** Textul de la 29.A↑e-1 spunea „nimic”, dar panoul arată portalul
  cât serverul spune `portal` (un client Stripe în cont). Rămâne așa: cine are un client Stripe trebuie să-și poată anula
  abonamentul și să-și vadă facturile și cu contul dezactivat, ca să nu plătească fără ieșire. Deci „nimic de cumpărat;
  portalul, dacă există un client Stripe”: alegerea (`alegerea`) nu atinge portalul. Proba pe emulatoare cere portalul la
  personal și la dezactivat cu client și lipsa lui fără client; otrava care îl ascunde la `nimic` e prinsă.
- **Plata eșuată după grație:** proba cere textul întreg al liniei (`esuata-trecuta`), nu doar începutul comun cu `esuata`.

### Și reparațiile recenziei lui 29.A↑e-2 (tot în 29.A↑e-3)

Recenzia 47996759631 a lui 29.A↑e-2 a găsit un lucru important și două mărunțișuri de probă:

- **Dreptul ținut rămânea în urma plății (§C 9).** Contul se reconfirma doar cât panoul aștepta plata. Dacă webhook-ul ajungea
  după reconfirmarea de la pornire, iar omul închidea panoul (sau recitirile întârziau), panoul redeschis arăta abonamentul
  activ, dar exportul și Pornește rămâneau oprite până la o reîncărcare. Acum panoul reconfirmă contul o dată pe deschidere,
  ori de câte ori catalogul spune un abonament care dă drept (activ sau în probă) pe care dreptul ținut nu-l are încă (proba,
  expirat, gratuit, alt nivel; `dreptInUrma`, pură). Personalul, contul dezactivat și adresa neconfirmată n-au ce aduce la zi.
  Cu dreptul la zi, panoul nu mai cere contul.
- **Probele:** fereastra exportului, cu dreptul în regulă, n-are „Abonamentul…”, nici când exportul e oprit din alt motiv
  („Desenează întâi ceva.”); proba „fără cont… niciun panou” așteaptă rețeaua liniștită înainte să ceară lipsa panoului adus
  la cerere.

## Reparația recenziei lui 29.A↑e-3 (29.A↑e-4, 08.12)

Recenzia 48022679817 a găsit un lucru important: `dreptInUrma` judeca dreptul așa cum e ținut, nu cum îl vede poarta exportului
(`permite` trece prin `dreptLaZi`, care face dreptul `expirat` după `pana` sau după zilele offline). Un cont ținut `abonament`,
`pro`, dar expirat local (grația trecută cu fila deschisă, sau fila deschisă peste zilele offline), cu catalogul spunând `pro`,
activ (de pildă după un card schimbat din altă filă), nu se reconfirma: exportul și Pornește rămâneau oprite până la o
reîncărcare. Acum `dreptInUrma(r, drept, acum)` judecă pe `dreptLaZi(drept, acum)` (rămâne pură; panoul îi dă `Date.now()`),
deci și cazul „expirat” pe care îl numea secțiunea de mai sus e acoperit. Proba unitară (același nivel, expirat pe `pana` și pe
zilele offline, chiar înaintea pragului încă la zi) a căzut pe codul de dinainte; otrăvurile `29.A-e4`.

## Implementarea (29.A↑f-1, 08.12)

Felia 29.A↑f s-a împărțit în patru: **f-1** sumele și jobul lor, **f-2** fila Venituri (și Abonamente vizibilă cu
`venituri.citeste`, §G 25), **f-3** Diagnoza Stripe (§E 14, §G 23), **f-4** fila Utilizatori (nivelul și starea pe rând,
filtrul „Abonament”, reducerea pe un cont, §G 22).

- **Sumele** (`shared/venituri.ts`, pură, comună serverului și adminului): **MRR** în cenți EUR pe lună, din abonamentele
  active (și cele anulate la capăt: plătite până atunci), la prețul de acum din catalog pentru nivelul și perioada lor, anualul
  împărțit la 12; ținut în douăsprezecimi și rotunjit o singură dată, la capăt. Un abonat care își păstrează un preț vechi (Q8
  a) e socotit la prețul de acum: MRR-ul e al catalogului, cum cere §E 13, nu al facturilor. **ARPU** = MRR / plătitori (0
  fără). În probă (`trialing`), cu plata eșuată (`past_due` cu grația, `unpaid` după ea) și încheiate (restul stărilor):
  numărate, fără bani. Pe niveluri, în ordinea catalogului, și cele ascunse (au abonați). Un nivel care nu mai e în catalog:
  numărat în `necunoscute`, fără preț.
- **Jobul** `agregaVenituri` (02:45, ora României, după utilizare și înaintea backup-ului; cu marcajul lui, deci judecat de
  Diagnoza și de Azi): citește catalogul și conturile pe pagini de 500, doar câmpul `abonament` (scris de webhook), și scrie
  `venituriZi/{zi}` (ziua rulării, în fusul României), din nou întreg la o rulare repetată. Un abonament fără forma lui se
  sare, numărat (`sarite`). Fără conturi în document (doar numere), deci TTL de doi ani (`ZILE_PASTRARE_VENITURI`), ca la
  utilizare. Modul (`test` / `live`) e al instanței. Nicio cerere spre Stripe.
- **Permisiunea** nouă „Venituri: citește” (`venituri.citeste`, a 15-a în catalog, zona „Venituri” a matricei); regula
  `venituriZi` dă doar citirea, doar ei (și owner-ului); nu o scrie nimeni din client.
- Fără interfață încă: fila o aduce f-2. Plățile eșuate și ultimele plăți ca listă (nu doar numărul) cer sumele facturilor în
  evenimentele webhook-ului: vin cu f-3.

## Implementarea (29.A↑f-2, 08.12)

- **Fila Venituri** din `/admin`, în grupul Clienți, între Utilizatori și Abonamente, pentru owner și cine are „Venituri:
  citește”. Citește `venituriZi` din ultimele 62 de zile, nimic din conturi și nicio cerere spre Stripe. Ziua cea mai nouă dă
  cifrele: MRR, ARPU, plătitorii, proba, plata eșuată, cele anulate la capăt și cele încheiate; lângă MRR și plătitori,
  diferența față de cea mai nouă zi de acum cel puțin 30 de zile (o noapte lipsă ia ziua dinainte ei; fără o asemenea zi, nimic).
  Abonamentele pe niveluri, în ordinea catalogului, cu numele din catalog în limba omului (jobul le scrie acum în
  `numeNiveluri`; o zi de dinainte arată id-ul). Eticheta „MOD DE TEST” pe o instanță de test, data calculului, linkul spre
  panoul Stripe al modului.
- Partea pură e `src/admin/venituri/date.ts`: un document cu o cifră lipsă sau stricată e necitit, nu socotit 0, și se numără;
  doar zile stricate dau „sumele nu au forma așteptată”. Banii, în euro, cu virgula în română („2.657,33 €”) și cu € înainte în
  engleză.
- **Abonamente vizibilă pentru „Venituri: citește”** (§G 25) nu intră aici: fila Abonamente citește catalogul prin callable-ul
  `administreazaAbonamentele`, care cere „Abonamente: administrează”; o citire fără scriere, pe server, e o felie a ei.
- Nimic nou pe server în afara câmpului `numeNiveluri` al jobului (funcția `agregaVenituri` se publică din nou); regulile și
  indecșii, ca în f-1.

## Reparațiile recenziei lui 29.A↑f-1 + f-2 (29.A↑f-4, 08.12)

Felia ia numărul 4 (id-urile feliilor au doar cifre după cratimă), deci fila Utilizatori, anunțată ca f-4, devine **f-5**.

Recenzia 48051556799 a găsit două lucruri importante și un mărunțiș:

- **Nivelurile nu ieșeau în ordinea catalogului.** Jobul scria `peNivel` ca hartă, iar fila lua ordinea cheilor ei, care nu
  e garantată (după recenzie, Firestore le întoarce sortate după nume, deci Atelier, Hobby, Pro; emulatorul le-a păstrat în
  ordinea scrierii). Acum jobul scrie și `ordineNiveluri` (id-urile,
  în ordinea catalogului), iar fila le așază după ea; un nivel lipsă din ordine (sau o ordine stricată, o zi de dinainte) vine
  după cele din ordine, după nume.
- **„1 abonamente sunt…”:** textul abonamentelor din afara catalogului are acum pluralul limbii („Un abonament e…”, „2
  abonamente sunt…”, „20 de abonamente sunt…”; în engleză, „1 subscription is…”).
- **Proba zilei stricate** pune ziua stricată pe azi, deci ar deveni ultima zi dacă ar fi citită; cea bună e ieri.

## Implementarea (29.A↑f-3, 08.12)

- **Ce ține webhook-ul pentru Diagnoză** (`stripeDiagnoza/webhook`, `shared/stripeDiagnoza.ts`): ultimul eveniment cu semnătura
  bună (clipa, felul, rezultatul și modul lui, test sau live, din câmpul `livemode` al evenimentului: așa se vede ce cheie e
  pusă, fără să se citească vreun secret) și, pe motiv, clipa ultimului refuz: `neconfigurat` (secretul webhook-ului lipsește),
  `semnatura` (oricare motiv al verificării semnăturii), `eveniment` (corpul nu e un eveniment Stripe), `fara-stripe` (cheia
  lipsește), `produs-necunoscut`, `fara-cont`, `client-diferit`, `abonament-dublu`. Fără conturi și fără id-uri Stripe în
  document. Adresa e publică, deci trei refuzuri se scriu cel mult o dată pe minut pe motiv și pe instanță: `neconfigurat` și
  `semnatura`, înaintea semnăturii, și `eveniment`, după ea (semnătura bună, corpul nu e un eveniment Stripe: tot nu e o
  livrare obișnuită; precizat după recenzia 48081483086, în 29.A↑f-5). Celelalte (evenimente ale Stripe), de fiecare dată. O scriere căzută nu schimbă răspunsul către Stripe.
- **Regula:** doar documentul `webhook`, citit cu „Diagnoză: citește”; nimeni nu-l scrie din client.
- **Fila Diagnoză:** „Webhook-ul Stripe” (un eveniment în ultimele 24 h e bine, mai vechi e atenție, niciunul încă e
  informație), „Evenimentele refuzate” (motivele din ultimele 24 h; secretul lipsă e eșec) și „Cheia Stripe” (modul ultimului
  eveniment față de instanță: live pe test sau test pe live e eșec; instanța locală e de test).
- **Ce rămâne pentru o felie a ei** (§G 23): evenimentele `product.*`, `price.*`, `coupon.*` judecate față de catalog, cu
  „diferit de catalog”, „Ia-l în catalog” și „Lasă” (feliile 29.A↑f-7, f-8); și plățile eșuate și ultimele plăți ca liste
  (§E 13), care cer sumele facturilor ținute din evenimentele `invoice.*` (felia 29.A↑f-9).

## Implementarea (29.A↑f-5, 12.12)

- **Fila Utilizatori** citește din `conturi/{uid}` și abonamentul ținut de webhook (`abonamentDin`) și, din ultimul drept
  calculat de server, nivelul și capătul unui drept de abonament. **Planul „Abonament”** se arată cât dreptul de abonament nu
  s-a terminat, în ordinea serverului (§C 7: personal, dezactivat, abonament, apoi planul ținut). Pagina nu judecă singură
  abonamentul: n-are catalogul (închis clientului) și grația, iar webhook-ul reface dreptul la fiecare schimbare a
  abonamentului, deci dreptul serverului e judecata bună.
- **Pe rând:** nivelul (al dreptului, nu al abonamentului ținut) și starea, cu felurile din sumele veniturilor: activ, anulat
  la capăt, în probă, plata eșuată (`past_due`, `unpaid`), încheiat; capătul dreptului (cu grația). **Filtrul „Abonament”**,
  primul după „Toate”, cu numărul lui. **În panoul contului ales:** abonamentul (nivelul, perioada, starea, perioada curentă) și
  dreptul pe care l-a dat serverul; un abonament încheiat se arată și el, „fără drept acum”; un drept pe alt nivel decât cel
  ținut se spune.
- **Reducerea pe un cont** (cealaltă jumătate din §G 22) aplică un Coupon pe abonamentul din Stripe: o felie a ei, 29.A↑f-6,
  întâi pe Stripe-ul fals, ca restul.
- **Reparațiile recenziei 48081483086 a lui f-3 + f-4:** proba filei Venituri socotea ziua de comparat scăzând ore
  (`Date.now() − n · 24 h`, formatat în ora României): după trecerea la ora de iarnă, între sfârșitul lui octombrie și ~25
  noiembrie, între 23:00 și 24:00, ziua de acum 31 de zile ieșea cu una mai târziu, deci nicio zi de comparat. Acum zilele vin
  din calendar, iar proba fixează ceasul paginii într-o asemenea noapte (10.11.2026, 23:30); cu socoteala veche, aceeași probă
  cade. Refuzul `eveniment` vine după semnătură (semnătura bună, corpul nu e un eveniment Stripe), nu înaintea ei; descrierea
  din secțiunea lui f-3 și din `shared/stripeDiagnoza.ts`, îndreptată, iar constanta se numește acum `REFUZ_RARIT`. Rărirea la
  o scriere pe minut rămâne: nici el nu e o livrare obișnuită a Stripe.

## Implementarea (29.A↑f-6, 12.12)

- **Reducerea pe un cont** (cealaltă jumătate din §G 22, Q10 a): cine scrie catalogul (`abonamente.administreaza`; owner-ul
  are toate permisiunile) pune pe abonamentul unui cont, din fila Utilizatori, cuponul unei reduceri din catalog, sau îl
  scoate. Callable-ul `administreazaAbonamentele` are acțiunea `reducere-cont` (`{ cont, reducere }`, `reducere: null` =
  scoasă; o reducere lipsă din cerere e refuzată, nu luată drept „scoasă”). Serverul cere un abonament care încă există în
  Stripe (`abonamentExistent`, deci și cu plata întârziată) și o reducere din catalog pornită, dusă deja în Stripe, pe nivelul
  abonamentului (sau pe toate) și neexpirată (capătul exact e expirat). Regula stă o dată, în `shared/reducereCont.ts`
  (`motivReducereCont`), folosită și de fila care alege.
- **Contul nu se scrie la cerere:** Stripe trimite evenimentul abonamentului, iar webhook-ul ține reducerea în
  `abonament.reducere`, din cuponul citit de port (`AbonamentStripe.cupon`; lipsă = fără reducere): id-ul reducerii din
  catalog, `?` pentru un cupon din afara catalogului (pus de mână în Stripe, sau al unei reduceri scoase), `null` fără cupon.
  Stripe rămâne sursa, ca pentru restul abonamentului; fila spune „contul o arată după confirmarea Stripe” și se citește din
  nou. Portul catalogului (`PortStripe`) primește `cuponAbonament(abonament, cupon | null, cheie)` (adaptorul adevărat, în
  29.A↑b-3: `discounts` pe abonament).
- **Cheia de idempotență** poartă seria cererilor contului (`stripe.serieReducere`, crescută în tranzacția care judecă
  cererea), deci o reducere pusă, scoasă și pusă din nou nu primește răspunsul vechi al Stripe; o cerere repetată după un
  răspuns pierdut pune același cupon încă o dată, fără rău. **Auditul** (`abonamente.reducere-cont`, cu reducerea ținută
  înainte și cea cerută) se scrie după ce Stripe a primit cererea; o cădere în Stripe lasă doar rândul din jurnalul erorilor.
- **Fără Stripe** (cheia nepusă, pe live până la CAEN): „indisponibil”, după judecata cererii, deci o reducere greșită își
  spune motivul și fără Stripe. Pe emulatoare, funcția n-are port: proba din browser vede refuzul serverului, iar cele pe
  emulatorul Firestore folosesc un Stripe fals.
- **În fila Utilizatori**, în panoul abonamentului: reducerea ținută (codul, valoarea, durata, cu catalogul citit; altfel
  id-ul; „din afara catalogului”; „fără reducere”). Cu permisiunea: lista reducerilor care se pot pune pe nivelul
  abonamentului, „Pune reducerea” (oprit pe cea ținută deja) și „Scoate reducerea”; pe un abonament care nu mai e în Stripe,
  nota, fără butoane. Catalogul se citește doar cu permisiunea (callable-ul îl dă doar ei).
- **Alegeri făcute cu recomandarea liniei, la owner:** cine pune reducerea (`abonamente.administreaza`, nu
  `conturi.administreaza`: e o acțiune pe bani, a celor care scriu reducerile); contul aflat prin webhook, nu scris la cerere;
  doar reduceri din catalog (o reducere pentru un singur om se face întâi în catalog).

## Implementarea (29.A↑f-7, 12.12)

- **„Diferit de catalog”** (§G 23), partea întâi: webhook-ul primește și `product.*`, `price.*`, `coupon.*` (create, update,
  delete) și ține din fiecare doar o copie mică a obiectului, în `stripeObiecte/{id}`: felul, dacă e activ sau șters,
  produsul, suma, moneda și intervalul prețului, marcajul nostru, clipa evenimentului. Fără conturi, fără să citească Stripe
  (obiectul vine în evenimentul semnat); o copie mai veche nu calcă peste una mai nouă (Stripe nu trimite în ordine).
  Colecția e închisă clientului (proba regulilor o cere); o citește doar callable-ul.
- **Comparația se face la citire, nu la eveniment** (`shared/abonamenteDiferente.ts`, `diferente`): serverul face întâi
  obiectele în Stripe, apoi scrie catalogul, deci un obiect al nostru poate sosi înaintea catalogului; la citire, catalogul e
  scris. Citirea catalogului (`citeste`) dă acum și `diferente`: un preț activ pe un produs al nostru pe care catalogul nu-l
  ține; prețul sau produsul unui nivel, arhivat sau șters; un cupon valid din afara catalogului; cuponul unei reduceri, șters
  sau invalid. Un preț vechi arhivat de noi (Q8 a) nu e o diferență.
- **Marcajul nostru:** un obiect făcut de server poartă `metadata.cncvs2` (îl pune portul adevărat, 29.A↑b-3, pe produse,
  prețuri și cupoane) și nu e niciodată „străin”; o salvare căzută la jumătate rămâne „de reluat”, nu o diferență.
- **„Lasă”** (acțiunea `lasa-diferenta`, cu `abonamente.administreaza` și audit): copia rămâne, marcată; o schimbare nouă a
  obiectului în Stripe o arată din nou. **„Ia-l în catalog”** vine în felia următoare (29.A↑f-8, mai jos).
- **Unde se vede:** în fila Abonamente, sub starea legăturii cu Stripe, nu în Diagnoza: diferențele se socotesc față de
  catalog, pe care îl citesc doar cei cu `abonamente.administreaza`, iar acolo vor sta și butoanele care schimbă catalogul.
  E o abatere de la textul §G 23 („apare în Diagnoza”), luată cu recomandarea liniei; la owner.
- **Pentru 29.A↑b-3:** endpoint-ul webhook-ului din Stripe primește, pe lângă cele șase evenimente ale abonamentului, și
  `product.created`, `product.updated`, `product.deleted`, `price.created`, `price.updated`, `price.deleted`,
  `coupon.created`, `coupon.updated`, `coupon.deleted`.

## Implementarea (29.A↑f-8, 12.12)

- **„Ia-l în catalog”** (§G 23), doar pentru un **preț străin**: un preț activ, făcut de mână în Stripe pe produsul unui nivel,
  lunar sau anual, în euro, cu suma în marginile catalogului (`preluare`, `shared/abonamenteDiferente.ts`). Devine prețul
  nivelului pe perioada lui. Acțiunea nouă `ia-diferenta` (`{ id, vazuta }`, cu `abonamente.administreaza`) judecă din nou
  diferența pe server, pe copia ținută și pe catalogul din bază (una lăsată sau care nu mai e diferență se refuză, cu
  motivul), apoi trece prin scrierea catalogului: versiunea văzută, rezervarea, istoricul și auditul (`abonamente.catalog`, cu
  `preluat`). Pregătirea primește prețul luat: îl ține pe locul și suma lui și arhivează prețul de până acum în Stripe, fără
  să facă un preț nou (abonații prețului vechi rămân pe el, ca la orice schimbare de preț, Q8 a). Fără Stripe, catalogul ține
  prețul luat, iar arhivarea rămâne „de reluat”, ca orice pas.
- **Ce nu se ia:** un preț în altă monedă, cu alt interval (sau o plată unică), cu suma din afara marginilor, pe un nivel
  scos din catalog, își spune motivul lângă rând. **Cuponul străin** nu se ia: în catalog o reducere are un cod promoțional
  al nostru și condiții pe care cuponul nu le spune toate; se scrie ca reducere, de mână, apoi „Lasă”. **Un preț, un produs
  sau un cupon al nostru oprit în Stripe** nu se „ia” (catalogul ar pierde un nivel sau o reducere): se reface schimbând
  catalogul (o sumă nouă face un preț nou). **Hotărât de owner pe 12.12** („mergem cu recomandarile tale”, transmis de
  sesiunea principală): cuponul străin nu intră în catalog, rămâne doar cu „Lasă”, ca un obiect al nostru oprit în Stripe,
  care se reface din catalog.
- **În fila Abonamente:** butonul „Ia-l în catalog” pe rândul prețului, apoi o confirmare care spune ce se schimbă („Prețul
  lunar al nivelului pro devine 24,90 EUR… Prețul de acum se arhivează în Stripe; abonații de acum rămân pe prețul lor”),
  apoi mesajul salvării și catalogul citit din nou. E oprit cât formularul are schimbări nesalvate (citirea de după l-ar
  înlocui).

## Implementarea (29.A↑f-9, 14.12)

- **Plățile eșuate și ultimele plăți** (§E 13), în fila Venituri, sub cifrele zilei (și când jobul de noapte n-a rulat încă).
  Webhook-ul ține din `invoice.paid` și `invoice.payment_failed` o copie mică a facturii (`stripePlati/{factura}`,
  `shared/plati.ts`): plătită (suma plătită) sau eșuată (suma datorată), moneda, clipa evenimentului, modul (din
  `livemode`) și contul clientului, dacă e al nostru (după `stripe.client`). Fără să citească Stripe: copia se ține și fără
  cheia Stripe (factura vine în evenimentul semnat), înaintea abonamentului, care se reia ca înainte. O factură eșuată, plătită
  apoi la o reîncercare, devine plătită, deci lista eșuatelor arată doar facturile încă neplătite; o copie mai veche nu calcă
  peste una mai nouă. O scriere căzută ajunge în jurnal și nu oprește abonamentul.
- **Ce arată fila:** câte cel mult 20 de facturi pe listă, cele mai noi întâi: clipa (ora României), suma (în euro ca restul
  filei; altă monedă, cu codul ei), contul (uid-ul, sau „—”) și factura în panoul Stripe, în modul ei. Citirea, cu Firestore
  Lite, pe regula „Venituri: citește” (nimeni nu scrie din client; proba regulilor o cere), cu indexul compus `fel` + `la`.
- **Contul și păstrarea:** spre deosebire de sumele zilei (fără conturi), copia poartă contul omului, ca owner-ul să știe cui
  i-a eșuat plata; de aceea se șterge singură după 13 luni (TTL pe `expiraLa`), iar nota de confidențialitate spune acum, în
  ambele limbi, că ținem abonamentul (nivelul, starea, perioada, din Stripe) și o copie a fiecărei facturi, 13 luni.
  **Alegeri ale liniei, la owner:** uid-ul (nu adresa) în listă; 13 luni; lista în fila Venituri, cu aceeași permisiune.

