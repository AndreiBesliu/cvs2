# ADR 0262 — Utilizarea aplicației: interacțiunile oamenilor, fila Utilizare și pașii dinaintea unei erori

**Starea:** acceptat pe 23.11.2026, cu răspunsurile owner-ului în formularul schiței (pagina privată din raportul
liniei): 1 după nota lui (colectarea pornită pentru toți, fără întrebare), 2a, 3b, 4a, 5a, 6a, 7a, cu nota „toate astea vin
cu mentiunea ca defapta vreau sa pot configura eu din admin cat mai multe setari” (§8). Propus în aceeași zi. Cererea
owner-ului, exactă: „in admin, vreau sa vad mai multe statistici/date despre comportamentul
utilizatorilor, vreau sa vad ce unelte folosesc cel mai des si care este cel mai comun workflow. vreau sa pot deduce care
parte a aplicatiei este cea mai utila si care nu, si vreau sa folosim asta si la troubleshooting. practic vreau sa stiu
fiecare interactiune pe care o are userul cu aplicatia, mai putin parolele lor sau date sensibile etc.” **Intră în:** linia
adminului (feliile A.8a–A.11 de mai jos), adusă din etapa 28: `PLAN.md` §5.6 pune acolo fila Analiză („pâlnia, adopția din
id-urile acțiunilor, perioada aleasă”), iar §3.2 spune deja că analiza din admin e o vedere a registrului de acțiuni.
**Continuă:** ADR 0039 (jurnalul de erori, scris de server), 0043 (raportorul din client), 0116 (conturile, nota de
confidențialitate, §18), 0260 (adminul reproiectat). **Schimbă:** o colecție nouă (`utilizare`), un callable nou, un job de
noapte, două permisiuni noi, setările utilizării în fila Setări și fraza ei în nota de confidențialitate.

## Problema

Azi aflăm ce face un om în aplicație doar când ceva se strică: din jurnalul de erori (ADR 0039) și din raportările lui
(tichetele). Nu știm ce unelte se folosesc, pe ce drum ajung oamenii la G-code, unde se opresc, ce butoane apasă când nu
merg și ce parte a aplicației nu folosește nimeni. La o eroare, vedem stiva, dar nu și pașii dinaintea ei.

Aplicația are deja locul de unde se pot citi toate acestea: **registrul de acțiuni** (`src/ui/actiuni.ts`, `PLAN.md` §3.2),
singura ușă a interfeței spre domeniu. Vreo 105 acțiuni (desenul, transformările, rolurile, importul, exportul, vederea,
foile, extensiile) trec prin el, iar barele, tastele, paleta și meniurile ajung toate la aceeași funcție (`executa` din
`src/app/App.tsx`). Un eveniment pe acțiune spune ce a făcut omul, fără să citească nimic din desenul lui.

## Decizia

1. **Ce se înregistrează: interacțiunile cu aplicația, nu desenul.** Un eveniment are doar câmpurile din contract
   (`shared/utilizare.ts`, o listă albă, verificată în client și din nou pe server: un câmp necunoscut e refuzat):
   - **acțiunea** (id-ul din registru, `document.roteste`, `export.gcode`…), **de unde** (bara, tasta, paleta, meniul de clic
     dreapta, panoul) și **rezultatul** (făcută, sau refuzată cu codul motivului: „motiv.nimic-ales”);
   - **ferestrele** (Proiectare, Mașina, Imprimanta, o extensie), **unealta aleasă**, **dialogurile** deschise și închise
     (cu „a renunțat” sau „a mers până la capăt”);
   - **calculele lungi** (exportul, traseul, importul, simularea): durata și mărimi rotunjite în trepte (câte forme, câte
     foi, mărimea fișierului: „sub 1 MB”), fără valori;
   - **mașina și imprimanta**: legată, lucrare pornită, pusă pe pauză, oprită, terminată, alarmă cu codul ei; fără G-code,
     fără adrese;
   - **sesiunea**: versiunea, instanța, limba, aranjamentul, tema, ecranul în trepte, familia browserului, offline / online,
     planul contului; un id de sesiune nou la fiecare încărcare;
   - **clicurile fine** (întrebarea 3, b; felia A.8c): fiecare clic pe orice control, după numele lui din cod (`data-testid`,
     `data-camp`, `id`…, cu cifrele scoase: „piesa-#”), plus zona din aranjament; derularea și zoom-ul, adunate pe gest (o
     derulare continuă e un eveniment). Un nume care nu e în catalogul generat la build din sursă nu pleacă (un nume făcut din
     textul omului n-are cum să fie acolo). De ~10 ori mai multe evenimente; se pot opri din Setări.
2. **Ce nu se înregistrează niciodată:** parolele și orice câmp al contului; textul scris (unealta Text, notele, raportările,
   care au drumul lor); geometria, conținutul documentului, numele fișierelor și ale proiectelor, G-code-ul; adresele
   mașinii și ale imprimantei, rețeaua WiFi; datele extensiilor; mișcarea mausului și tastele apăsate în afara registrului.
   O probă trece prin toate acțiunile registrului și cere ca evenimentul lor să aibă doar câmpurile contractului.
3. **Colectarea, pentru toți cei cu cont** (întrebarea 1, după nota owner-ului): pornită implicit pentru clienți, personal
   și instanța de test, fără întrebare la intrare și fără niciun rând sau buton în meniul contului; spusă doar în nota de
   confidențialitate (regulamentul). Evenimentele sunt legate de cont (uid-ul, ca jurnalul de erori), ca să le putem găsi la
   troubleshooting. Omul nu poate opri colectarea, dar poate cere **disocierea**, printr-un tichet: cine are dreptul o face
   din Utilizatori (felia A.11), iar loturile contului primesc un pseudonim aleator, la fel cele care vin după (serverul îl
   pune, nu clientul). Owner-ul o poate opri pentru toți din Setări (§8). Fără cont, nu pleacă nimic.
   - **De verificat juridic înaintea live-ului** (ca decizia 13 din `PLAN.md` §8.2): legate de un cont, evenimentele sunt date
     personale în sensul GDPR, chiar fără nume (pseudonime); temeiul (interesul legitim), dreptul de opoziție (art. 21) și
     regulile ePrivacy (Legea 506/2004) le judecă juristul. Pe live, colectarea pornește abia după ce nota de confidențialitate
     are operatorul și adresa de contact (ADR 0116 §18); comutatorul din Setări și disocierea sunt locul de unde se pornește
     dacă juristul cere altceva.
4. **Pașii dinaintea unei erori** (întrebarea 2, a): clientul ține în memorie ultimele 30 de evenimente (numărul, din
   Setări; 0 îi oprește), fără să le trimită singure. La o eroare, ele intră în raportul ei (ADR 0043), doar id-urile și
   rezultatele, pentru toți, ca jurnalul de erori, cu fraza în nota de confidențialitate. La o raportare, „Atașează pașii” e
   o bifă, ca proiectul.
5. **Unde stau și cât costă:** în Firestore, în aceeași bază, fără niciun serviciu din afară (Google Analytics ar trimite
   datele altcuiva, cu cookie-uri și cu CSP-ul lărgit, și n-ar cunoaște registrul):
   - clientul strânge evenimentele și le trimite **în loturi** (la 5 minute, la 200 de evenimente și la ascunderea paginii),
     prin callable-ul nou `utilizare`, cu App Check și plafoane pe cont, ca jurnalul de erori; offline, coada stă în
     IndexedDB (cel mult 2 000 de evenimente, cele mai vechi pleacă întâi) și pleacă la reconectare;
   - un lot e un document (`utilizare/{id}`), cu contul, sesiunea și evenimentele, șters singur după 90 de zile (TTL, ca
     `errorLogs`; zilele, din Setări, pentru loturile scrise de atunci); ștergerea unui cont (14.D↑, ADR 0116 §17) îi va
     șterge și loturile (după `uid`, pe indexul simplu);
   - **jobul de noapte** (`agregaUtilizarea`, cu marcajul lui de rulare, ADR 0041) adună loturile unei zile într-un document
     mic (`utilizareZi/{zi}`): de câte ori și câți oameni pe acțiune, de unde, refuzurile pe motiv, duratele pe trepte,
     secvențele cele mai dese, pâlnia; se păstrează 2 ani (întrebarea 4, a; din Setări). Adminul citește doar sumele zilelor, nu loturile;
   - socoteala, la 100 de oameni activi câte 4 ore pe zi: ~5 000 de scrieri pe zi, în cota gratuită a Firestore. Cu
     clicurile fine, loturile sunt mai pline, nu mai dese (plafonul de 200 de evenimente, apoi lotul pleacă mai devreme):
     ~10 000–15 000 de scrieri pe zi, tot în cotă.
6. **Fila Utilizare** (grupul Produs, după Sugestii; întrebarea 5, a), cu **„Utilizare: citește”** pentru sume și **„Utilizare: sesiuni”**
   pentru cronologia unui om (date despre o persoană, deci separată; întrebarea 5):
   - **perioada** (7, 30, 90 de zile; instanța) și **cifrele**: oameni activi, sesiuni, durata unei sesiuni, programe G-code
     exportate;
   - **uneltele**: acțiunile cele mai folosite (de câte ori, câți oameni), cu felul în care sunt pornite (bara, tasta,
     paleta): se vede și cine folosește scurtăturile;
   - **ce nu se folosește**: acțiunile registrului cu puțini oameni sau deloc în perioadă (catalogul acțiunilor e generat la
     build, cu etichetele lor, deci o acțiune nefolosită apare și ea);
   - **fluxurile**: secvențele de 3–4 acțiuni cele mai dese și drumul principal, ca pâlnie: deschiderea, desenul sau
     importul, rolul de tăiere, exportul, mașina, cu câți ajung la fiecare pas și unde se opresc;
   - **frecările**: acțiunile cele mai des refuzate, cu motivul (butoane apăsate când nu merg), și dialogurile închise fără
     rezultat;
   - **duratele**: exportul, traseul, importul (mediana și cele mai lente 5 %);
   - **cronologia unui om** (troubleshooting): din Utilizatori (contul ales, „Activitatea”), din Tichete (raportarea, cu
     sesiunea ei) și din Erori (eroarea, cu pașii dinaintea ei).
7. **Mărimea** (întrebarea 6, a): în pornire, doar înregistratorul (inelul de 30, coada, legătura cu `executa`), ~0,8 kB (cu
   ușa ~113,1 / 115); trimiterea vine la cerere, în bucata raportorului (aceeași conexiune). Fila Utilizare e o bucată a ei,
   adusă la deschidere, cu plafonul ei de 25 kB, în afara pachetului `/admin` de la intrare (127,5 / 200).
8. **Setările, din admin** (nota de la întrebarea 7): în fila Setări, secțiunea „Utilizarea aplicației”, doar a owner-ului,
   cu istoricul ei (ca celelalte setări, ADR 0260 §9), în `setari/utilizare`, scrisă prin callable-ul `utilizare` (pe
   versiunea văzută, cu auditul în tranzacție, ca răspunsurile rapide):
   - **colectarea**: pornită / oprită, pentru toți (oprită, serverul nu mai scrie nimic, iar clientul golește coada);
   - **clicurile fine**: pornite / oprite (A.8c);
   - **lotul**: la câte minute pleacă (1–60, implicit 5);
   - **păstrarea evenimentelor**: 7–365 de zile (implicit 90), pentru loturile scrise de la schimbare;
   - **păstrarea sumelor zilei**: 90–1 095 de zile (implicit 730; A.9);
   - **pașii dinaintea unei erori**: 0–100 (implicit 30; 0 îi oprește; A.11).

   Editorul nu citește Firestore: află setările din răspunsul fiecărui lot (și dintr-o cerere fără evenimente la începutul
   sesiunii, cât colectarea e oprită) și le ține în browser pentru sesiunea următoare.

## Feliile

| # | Felia |
| --- | --- |
| A.8a | Contractul evenimentelor (lista albă) și setările (`shared/utilizare.ts`), callable-ul `utilizare` (lotul, plafoanele pe cont, setările owner-ului cu auditul), colecția cu TTL, regulile, secțiunea „Utilizarea aplicației” din Setări, cu istoricul. |
| A.8b | Înregistratorul din client (registrul, ferestrele, unealta, sesiunea; inelul pașilor, coada), trimiterea în loturi, fraza din nota de confidențialitate. |
| A.8c | Dialogurile, clicurile fine (catalogul numelor din sursă), derularea și zoom-ul. |
| A.8d | Calculele lungi (durata, mărimile în trepte), mașina și imprimanta. |
| A.9a | Jobul de noapte și sumele zilei (`utilizareZi`), cu permisiunea „Utilizare: citește” și regula lor. |
| A.9b | Fila Utilizare: perioada, cifrele, uneltele, ce nu se folosește, frecările, duratele. |
| A.10 | Fluxurile: secvențele cele mai dese și pâlnia drumului principal. |
| A.11a | Pașii dinaintea unei erori: în raportul ei (clientul, serverul) și în fila Erori. |
| A.11b | Bifa „Atașează pașii” la o raportare, cu pașii în fila Tichete. |
| A.11c | Cronologia unui om, cu „Utilizare: sesiuni”, din Utilizatori („Activitatea”). |
| A.11d | Sesiunea raportării în Tichete: raportarea ține sesiunea de utilizare, iar fila o deschide în cronologie. |
| A.11e | Disocierea unui cont (din Utilizatori, la cererea omului printr-un tichet), cu pseudonimul pus de server. |

Estimarea: ~8 felii (A.8c s-a despărțit în A.8c și A.8d pe 23.11, A.9 în A.9a și A.9b pe 24.11, A.11 în A.11a–A.11e pe 24.11). A.7 (telefonul) vine după A.11 (întrebarea 7, a).

## Implementarea

- **A.8a** (23.11, `3.Ag` în fișa etapei 3): `shared/utilizare.ts` (lista albă: `evenimentDin`, `contextDin`, `lotDin`; setările:
  `setariUtilizareCerute`, `setariUtilizareDin`, `setariPublice`), callable-ul `utilizare` (`functions/src/utilizare/actiuni.ts`:
  acțiunile `lot` și `setari`), colecțiile `utilizare` (id-ul lotului: sesiunea și numărul) și `limiteUtilizare` (contorul pe cont
  și pe oră), fără regulă (le scrie doar serverul); TTL pe `expiraLa` al amândurora, iar `evenimente` și `context` neindexate;
  `setari/utilizare` citit doar de owner. În fila Setări, „Utilizarea aplicației” (`src/admin/setari/SetariUtilizarii.tsx`), cu
  istoricul din audit (`setari.utilizare`). Un lot nu e o acțiune a personalului: n-are rând de audit. Alegeri: colectarea oprită
  nu numără la plafon; o salvare a setărilor egală cu cele în vigoare (și implicitele, fără document) nu scrie nimic.
- **A.8b** (23.11, `3.Ah`): în pornire stau doar sursa gestului (`src/app/utilizare.ts`: `sursaDin`, ascultătorii din faza de
  captură, înaintea celor ai editării, care pot opri propagarea) și un tampon de cel mult 500 de evenimente; registrul spune
  fiecare rulare (`observaRularile` în `src/ui/actiuni.ts`), aplicația ferestrele și refuzurile din bară și din taste, editarea
  unealta. Înregistratorul (`src/app/utilizareLot.ts`) vine într-o bucată a lui, adusă imediat după pornire, în precache.
  Trimiterea (`src/app/utilizareTrimitere.ts`, `trimiteUtilizarea` din `PanouCont.tsx`, `trimiteLotul` din `contEditor.ts`)
  trece prin bucata contului. Pornirea: +0,7 kB (cu ușa 113,7 / 115). Trei abateri de la propunere:
  - **coada din browser e în `localStorage`** (`cncvs2.utilizare.loturi`, cu contul fiecărui lot), nu în IndexedDB: se scrie
    sincron, deci un lot închis la ascunderea paginii nu se pierde la închiderea filei; plafonul rămâne 2 000 de evenimente;
  - **trimiterea o pune editarea** (`seteazaTrimiterea`), pe drumul ei de azi spre bucata contului: un import din pornire
    scotea o bucată nouă, comună cu ea; până vine editarea, loturile așteaptă, ca fără rețea;
  - **dialogurile** (deschise, gata, renunțate) trec în A.8c, cu clicurile fine: amândouă se prind din pagină, nu din registru.

  Un lot gol întreabă setările cât colectarea e oprită (o dată, la pornirea pompei, după 5 s); serverul nu-l scrie. Un lot al
  altui cont, rămas în același browser, se scoate fără să plece; un cont fără drept golește coada; fără token, coada așteaptă.
- **A.8c** (23.11, `3.Ai`): ce se prinde din pagină stă în bucata înregistratorului (`src/app/utilizareDom.ts`), nu în pornire:
  - **clicul** pe un control, din faza de captură, cu numele lui (`src/app/numeControl.ts`): primul atribut de nume
    (`data-actiune`, `data-unealta`, `data-testid`, `data-buton`, `data-camp`… până la `id` și `aria-labelledby`) cu o valoare
    din catalogul scos din sursă, și zona gestului;
  - **rotița**: zoom pe pânză (și pe straturile ei, `.panza-cutie`), derulare în rest; treptele unui gest, fără o pauză mai
    lungă de 600 ms între ele, se numără într-un singur eveniment;
  - **dialogurile** (tot ce are `role="dialog"`, văzute cu un `MutationObserver`): deschis, apoi „gata” dacă între timp a
    reușit o acțiune a registrului sau s-a apăsat butonul principal (`.principal`, `type="submit"`), altfel „renunțat”.

  Catalogul (`scripts/catalog-controale.ts` scrie `src/app/catalogControale.ts`: 565 de nume, ~3 kB gzip) are doar valorile
  scrise de mână ale atributelor de nume, de pe controale și ferestre, fără `src/admin/`. **Un atribut de nume nou, scris de
  mână pe un control, cere `node scripts/catalog-controale.ts --scrie`** (altfel cade `test/unit/utilizare.catalog.test.ts`, din
  poarta rapidă). Clicurile, derularea și zoom-ul urmează comutatorul „clicuri” din Setări; dialogurile intră mereu. Trei abateri:
  - **fără „cifrele scoase”** (§1): o valoare calculată (`data-testid={…}`, un nume de foaie, de font) nu pleacă deloc, nici cu
    cifrele înlocuite; pleacă doar numele scrise în sursă;
  - **un clic pe un buton al registrului sau pe o unealtă nu pleacă**: acțiunea și unealta lui se înregistrează deja, cu sursa;
    două evenimente pe un clic ar fi rupt și numărarea repetărilor (clic, acțiune, clic, acțiune);
  - **calculele lungi, mașina și imprimanta trec în A.8d**: vin pe drumurile lor (workerul CAM, senderul, driverul imprimantei),
    nu din pagină.
- **A.8d** (23.11, `3.Aj`): trei feluri noi în lista albă, fiecare cu câmpurile lui și doar acolo unde au sens:
  - **`calcul`**: calculele bazinului CAM (`export`, `traseu`, `simulare`, `potrivire`, `timp`, `verificare`, `reparare`,
    `taiere`, `panouri`, `conversie`, `legare`) și citirea importului (`import`); durata în trepte (`TREPTE_MS`: marginea de
    sus, de la 0,1 s la peste 5 minute), cum s-a încheiat (`ok`, `eroare`, `anulat`), formele documentului la calculele CAM și
    octeții și formatul fișierului la import, tot în trepte (`TREPTE_MARIME`); niciun nume și nicio valoare exactă;
  - **`masina`**: legată (cu felul legăturii: serial, rețea, simulată), lucrarea pornită, pusă pe pauză, reluată, oprită de
    program, anulată de om, terminată, întreruptă, codurile controlerului (eroarea și alarma cu numărul lor, blocarea) și
    deconectată; fără G-code, adrese sau poziții;
  - **`imprimanta`**: legată, lucrarea pornită aici, evenimentele imprimării (ADR 0194 §A: finalul, oprirea, pauzele, lipsa
    filamentului, eroarea cu cheia ei, pana de curent, legătura pierdută, primul strat) și deconectată; fără fișiere, adrese
    sau temperaturi.

  Bazinul spune fiecare calcul unui observator (`src/jobs/observatorCalcul.ts`; bazinul nu importă interfața), pus din
  pornire; un ascultător care aruncă și un document stricat nu schimbă calculul. Mașina și imprimanta se citesc din stările
  lor la rând, pure (`src/app/utilizareMasina.ts`, prin indicatorul lucrării; `src/app/utilizareImprimanta.ts`, prin
  evenimentele notificărilor, toate, oricare ar fi setările lor). Valorile vin brute; înregistratorul face treptele, lasă
  deoparte un cod din afara marginilor și trece evenimentul prin lista albă, ca serverul. Două alegeri: o lucrare a
  imprimantei găsită în curs la legare nu e „pornită” (a pornit-o altcineva, altundeva), iar o legătură pierdută care revine
  nu e o legare nouă.
- **A.9a** (24.11, `3.Ak`): sumele unei zile sunt pure și comune jobului și filei (`shared/utilizareZi.ts`, `SumatorZi`), pe
  două segmente, clienții și personalul (din `personal` al lotului): acțiunile (de câte ori, cu repetările, câte reușite, de
  unde, motivele refuzurilor, câți oameni), uneltele, ferestrele, dialogurile (deschise, gata, renunțate), clicurile,
  derularea și zoom-ul, calculele (cum s-au încheiat, câte pe fiecare treaptă a duratei), mașina și imprimanta (cu codurile),
  sesiunile (câte, cu durata lor în zi în trepte, de la 1 minut la peste 8 ore). Jobul `agregaUtilizarea` (02:30, cu
  marcajul, `functions/src/utilizare/agregare.ts`) adună ieri și alaltăieri (o noapte căzută se acoperă la următoarea), după
  ora primirii lotului, în fusul României (zilele de 23 și 25 de ore incluse), pe pagini de 500, și scrie din nou întreg
  `utilizareZi/{zi}` (o rulare repetată dă aceleași sume), cu ștergerea singură după `zileSume` (TTL) și cu `segmente`
  neindexate. Regula: sumele le citește „Utilizare: citește” (permisiunea nouă din catalog), loturile tot nimeni. Două
  abateri:
  - **oamenii distincți se țin într-o schiță HyperLogLog**, nu ca listă de conturi: sumele se păstrează 2 ani fără cont
    (§5), iar oamenii unei perioade se unesc pe zile (maximul pe registru). Numărul e aproape exact pe numerele mici
    (numărarea liniară) și aproximativ pe cele mari: ~3 % pentru oamenii zilei (1 024 de registre), ~13 % pentru oamenii
    unei acțiuni (64), deci fila îl arată cu „≈”;
  - **„Utilizare: sesiuni”** (cronologia unui om) vine cu A.11, unde e folosită; aici, doar citirea sumelor.
- **A.9b** (24.11, `3.Al`): fila **Utilizare** din `/admin`, în grupul Produs (după Sugestii), cu „Utilizare: citește”.
  Citește doar sumele zilelor (`utilizareZi`, o singură cerere pe perioadă: `zi` în [prima zi, azi)), niciodată loturile:
  perioada (7, 30 sau 90 de zile, ziua de azi neîncheiată lăsată afară) și cine (clienții, personalul, toți). Arată cifrele
  (oamenii activi, aproximativ; sesiunile; programele G-code exportate, din calculele de export reușite; acțiunile
  refuzate), cele mai folosite acțiuni (de câte ori, câți oameni, cu partea pornită din taste și din paletă), ce nu se
  folosește (acțiunile registrului și uneltele, cei mai puțini oameni întâi, și cele pe care nu le-a folosit nimeni),
  frecările (refuzurile pe acțiune și motiv; dialogurile închise fără rezultat) și duratele calculelor (mediana și cele mai
  lente 5 %, ca trepte; erorile). Partea pură e `src/admin/utilizare/date.ts` (o zi fără formă se sare). Numele vin din
  **catalogul acțiunilor, generat la build** (`scripts/catalogActiuni.ts`, în `documentatie/actiuni.json`, adus ca restul
  documentației): acțiunile celor cinci registre și uneltele, cu numele scurt din manual în ambele limbi; o etichetă care nu
  e un text simplu oprește build-ul. Motivul unui refuz se arată în cuvinte când e o cheie a mesajelor de bază; ale
  editorului rămân chei (mesajele lui nu vin în `/admin`), ca și numele dialogurilor. Fila vine într-o bucată a ei, la
  deschidere, doar online (`FilaUtilizare`, plafonul ei de 25 kB în poarta mărimii, exact o bucată). Fără bibliotecă de
  grafice: barele sunt CSS. Fără reguli, permisiuni, indexuri sau funcții noi.
- **A.10** (24.11, `3.Am`): **fluxurile**, scrise de același job în sumele zilei (`fluxuri` din `shared/utilizareZi.ts`), pe
  fiecare segment:
  - **secvențele**: acțiunile reușite ale unei sesiuni, în ordinea timpului (și peste loturi), cu repetările la rând lipite;
    selecția și navigarea (`selectie.*`, `vedere.*`, afară de traseu, mașină, imprimantă și freze) nu sunt pași ai lucrului.
    Ferestrele de 3 și 4 acțiuni se numără de câte ori apar și în câte sesiuni (o buclă numără sesiunea o dată); pe zi se
    păstrează cele 150 din cele mai multe sesiuni, pe fiecare lungime (documentul zilei rămâne mic). Fila le arată pe cele
    din cele mai multe sesiuni ale perioadei, cu numele din catalog;
  - **pâlnia drumului principal**: deschiderea, desenul sau importul (`document.adauga-*`, `deseneaza`, `importa`, `text`),
    rolul (`document.rol`, `aplica-operatii`), exportul (calculul `export` reușit, nu butonul, care doar deschide
    fereastra), lucrarea pornită pe mașină. **Abaterea față de o pâlnie în ordine:** o sesiune ajunge până la pasul cel mai
    departe pe care l-a făcut, oricare ar fi ordinea, deci una care deschide un proiect salvat și exportă trece și de desen
    și de rol (făcute în altă zi); altfel, cine lucrează pe proiecte vechi ar părea oprit la deschidere. Pe pas: sesiunile și
    oamenii (schița, ca oamenii zilei). Fila arată pâlnia ca bare și, la fiecare pas, câte sesiuni se opresc acolo.

  Tot aici, cifra care lipsea din A.9b: **durata unei sesiuni** (mediana, ca treaptă). Barele filei stau pe o grilă comună
  (subgrid), ca lungimile să se poată compara între rânduri. Fără reguli, permisiuni, indexuri sau funcții noi (jobul își
  schimbă doar sumele; la unire se publică odată cu A.9a).
- **A.11a** (24.11, `3.An`): **pașii dinaintea unei erori**. Partea din pornire a raportorului (`raportorPornire.ts`) ia, în
  clipa în care eroarea intră în coadă, o copie a inelului înregistratorului (`pasiAcum` din `src/app/utilizare.ts`, pe care
  înregistratorul îl dă la `preiaUtilizarea`), nu la trimitere: ce face omul între eroare și trimitere nu intră. Bucata
  raportorului face din fiecare eveniment un pas (`pasDin`, `shared/pasiEroare.ts`): felul, id-ul (la derulare și zoom,
  zona), rezultatul (la mașină și imprimantă, codul) și cât înainte de eroare; fără pași, raportul n-are câmpul. Serverul
  (`logClientError`) îi verifică pas cu pas (`pasiDin`, `shared/pasiEroareVerificare.ts`, după contractul utilizării; ultimii
  100) și aruncă ce nu e un pas, nu raportul; îi scrie în `ultima` a grupului și în apariție. Fila Erori îi arată sub detaliu,
  cel mai vechi primul, cu numele acțiunilor și ale uneltelor din catalog și cu rezultatul doar când nu e „ok”. Verificarea
  stă în modulul ei, ca bucata raportorului să nu aducă tot contractul utilizării (18,5 / 25 kB la prima eroare). Fraza în
  nota de confidențialitate. Pornirea crește cu ~0,2 kB (copia inelului, captura).
- **A.11b** (24.11, `3.Ao`): **pașii atașați la o raportare**. Fereastra raportării (`Raportari.tsx`) ia pașii la deschidere
  (`pasiAcum`, apoi `pasDin`: ce spune bifa e ce pleacă) și îi trimite doar cu bifa **Atașează ultimii pași din aplicație**
  (nebifată implicit; fără pași, oprită), numărați în „Ce mai pleacă”. Callable-ul `tichete` îi verifică pas cu pas
  (`pasiDin`), ca la raportul unei erori, îi scrie în tichet (`pasi`, doar când sunt) și pune în audit doar câți. Fila Tichete
  îi arată în raportare, cu numele din catalog; lista pașilor e o componentă comună cu fila Erori (`src/admin/pasi/Pasi.tsx`).
  Manualul spune bifa, în ambele limbi.
- **A.11c** (24.11, `3.Ap`): **cronologia unui om**. Permisiunea nouă **„Utilizare: sesiuni”** (date despre o persoană, deci
  separată de sume). Regulile rămân închise pe `utilizare`: cronologia trece prin callable-ul `utilizare` (acțiunea
  `cronologie`), care cere permisiunea, aduce loturile contului cele mai noi întâi, câte `PAGINA_CRONOLOGIE` (20), cu clipa
  ultimului lot drept cursor (indexul compus `uid` + `primit`), trece evenimentele încă o dată prin lista albă (un lot scris
  altfel nu scapă ce nu e în ea) și scrie fiecare citire în audit (`utilizare.cronologie`, cine, al cui, câte loturi). În
  Utilizatori, contul ales are **Activitatea**, doar cu permisiunea: nimic nu se citește până la clic (citirea costă și se
  auditează), apoi sesiunile, cele mai noi întâi (`src/admin/utilizatori/activitate.ts`), fiecare deschisă la cerere, cu
  pașii ei (clipa față de pornirea paginii, numele din catalog, felul, rezultatul) și „Mai vechi”. Descrierea unui pas e
  comună Erori, Tichete și Activității (`DescrierePas`).
- **A.11d** (24.11, `3.Aq`): **sesiunea raportării**. Înregistratorul își dă id-ul sesiunii odată cu inelul
  (`preiaUtilizarea`, `sesiuneaAcum`), iar raportarea îl trimite mereu, doar ca număr, spus în „Ce mai pleacă”; serverul
  tichetelor îl ține doar cu forma lui (`esteSesiune`). Cronologia primește un filtru pe sesiune (indexul compus `uid` +
  `sesiune` + `primit`), cu sesiunea în audit. În fila Tichete, cine are „Utilizare: sesiuni” vede **Sesiunea raportării**:
  aceeași Activitate, la cerere, doar cu sesiunea aceea a autorului. Loturile se strâng doar cu contul deschis, deci ce a
  făcut omul înainte să intre în cont nu e acolo (e în pașii atașați, A.11b).
- **A.11e** (24.11, `3.Ar`): **disocierea**, la cererea omului printr-un tichet, din Utilizatori, de cine are „Conturi:
  administrează” (cei care schimbă și planul), după un pas de confirmare. Acțiunea `disociaza` a callable-ului `utilizare`
  face un pseudonim aleator (`p` + 32 de cifre hexa), îl ține doar în `utilizareDisociate/{uid}` (nicio regulă: refuzată
  oricui din client, și owner-ului), îl pune pe loturile de până acum (pe pagini de 400, până nu mai rămâne niciunul) și, prin
  `lot`, pe cele care vin. Contul primește doar `disociatLa`; auditul, doar că s-a făcut (fără pseudonim). A doua oară nu
  schimbă nimic. După ea, cronologia contului (și sesiunea unei raportări) nu mai găsește nimic; sumele zilei rămân (oamenii
  se numără după pseudonim). Alegerea de aici: legătura cont → pseudonim rămâne pe server (pseudonimizare, nu anonimizare),
  ca loturile de după să aibă același pseudonim cu cele de dinainte, cum cere §3; dacă juristul cere ruperea ei, se șterge
  documentul și loturile noi primesc un pseudonim pe lot.

## Probele

- Lista albă: fiecare acțiune a registrului, rulată, dă un eveniment doar cu câmpurile contractului; un câmp în plus e
  refuzat și în client, și pe server (probe de emulatoare).
- Colectarea: cu un cont, lotul pleacă; fără cont, nicio cerere spre `utilizare` (proba numără cererile); oprită din Setări,
  serverul nu scrie nimic, iar clientul nu mai trimite evenimente și își golește coada.
- Setările: doar owner-ul le scrie, pe versiunea văzută, cu auditul; marginile fiecăreia refuzate pe server; istoricul lor în
  fila Setări.
- Regulile: din client nu se citește și nu se scrie nimic în `utilizare`; `utilizareZi` doar cu „Utilizare: citește”;
  cronologia unui om doar cu „Utilizare: sesiuni”.
- Jobul: sumele unei zile, pe hârtie, dintr-un set de loturi scris de probă (acțiunile, oamenii distincți, secvențele,
  pâlnia, duratele).
- Fila: cifrele, uneltele, ce nu se folosește și pâlnia, pe emulatoare, cu un rol cu și fără permisiuni.

## Se redeschide dacă

- juristul cere acordul dinainte sau oprirea colectării la cererea omului (atunci, comutatorul din Setări și disocierea sunt
  punctul de pornire);
- volumul trece de cota gratuită (atunci: loturi mai rare sau sume în timp real, pe bucăți);
- disocierea nu ajunge (de exemplu, omul cere să nu fie colectat deloc).

## Răspunsurile owner-ului (23.11.2026)

Formularul schiței, cu recomandarea prima la fiecare:

1. **Acordul clienților:** a ales „c”, cu nota care o înlocuiește: „Nu luam date personale prin acest sistem, doar colectam
   date de lucru pentru statistica. pentru troubleshooting doar se atribuie datele respective contului de user si el poate
   alege sa aleaga doar disocierea, dar nu si colectarea. dar, default este pornit totul. daca userul vrea disociere trebuie
   sa faca ticket. nu vreau sectiune sau buton dedicat in meniu contului. asta scrie doar in regulament” (§3).
2. **Pașii dinaintea unei erori:** a) ultimele 30 de evenimente în raportul erorii, pentru toți (§4).
3. **Cât de fin:** b) și fiecare clic pe orice control, derularea și zoom-ul (§1, A.8c).
4. **Cât se păstrează:** a) evenimentele 90 de zile, sumele pe zi 2 ani (§5, §8).
5. **Cine vede:** a) „Utilizare: citește” pentru sume, „Utilizare: sesiuni” pentru cronologia unui om (§6).
6. **Mărimea:** a) fila Utilizare, bucată separată, cu plafonul ei de 25 kB; pornirea, ~0,8 kB în plus (§7).
7. **Ordinea:** a) A.8–A.11 acum, apoi A.7, cu nota „toate astea vin cu mentiunea ca defapta vreau sa pot configura eu din
   admin cat mai multe setari” (§8).

## Felia 10.9↑d (21.12.2026): expresiile, refuzate fără excepție

Recenzia lui 10.9↑c a găsit că un atribut de nume scris ca expresie (`data-retea={k}`) scotea controlul din catalog fără să
spună nimic: generatorul citește doar valorile scrise de mână. Acum `scripts/catalog-controale.ts` caută pe controalele
editorului (aceeași judecată `peControl` ca a catalogului) fiecare atribut de nume scris ca expresie, cu expresia întreagă
(peste șiruri și șabloane cu `${…}`), și iese cu eroare, cu fișierul și rândul, pentru oricare care nu e în
`scripts/catalog-exceptii.ts`. Cheia unei excepții e fișierul, atributul și expresia cu spațiile strânse, nu rândul (care se
mută); o excepție fără expresia ei în sursă e refuzată și ea, deci lista rămâne exactă. Proba e
`test/unit/utilizare.catalog.test.ts`, din poarta rapidă.

Motivele: `conditie` (o alegere între texte scrise: se poate scrie literal, pe fiecare ramură), `cod` (făcut din valorile
codului: o listă, o cheie, o proprietate primită), `generat` (`useId`), `date` (din datele omului sau ale documentului: nu
pleacă niciodată, §2), `referinta` (`aria-labelledby`). La 21.12: 135 de expresii, 157 de apariții, în 40 de fișiere (64
`generat`, 58 `cod`, 7 `conditie`, 3 `date`, 3 `referinta`; „61” scris aici întâi era greșit, recenzia lui 10.9↑d). Felia următoare scrie literal cele 7 `conditie` și caută, la
`cod`, unde lista valorilor se poate declara lângă excepție, ca numele să intre în catalog.

Limita știută: un atribut pus printr-o împrăștiere (`{...{ 'data-imprimanta': x }}`) nu e văzut nici de catalog, nici de
judecata expresiilor.

## Felia 10.9↑e (21.12.2026): valorile citite din sursă și rândul excepției în refuz

Partea a doua a catalogului (cerută de sesiunea principală la unirea lui 10.9↑d). În loc să rescrie cele 7 `conditie` pe
ramuri și să țină liste de valori lângă excepții (liste care ar rămâne în urma codului), scriptul citește singur valorile
unei expresii când se văd în același fișier (`valoriExpresie`, pură):

- un șir scris sau o condiție între șiruri scrise, și înlănțuită (`c ? 'a' : d ? 'b' : 'c'`);
- o variabilă `v` după cea mai apropiată declarație de dinainte: o listă scrisă parcursă cu `.map((v) =>`, o constantă din
  fișier cu o listă scrisă, parcursă la fel, sau un parametru `v: 'a' | 'b'`; o altă parcurgere sau declarație a lui `v`,
  mai apropiată, fără listă de văzut (`lista.map((v) =>`, `const v = …`), lasă valorile necunoscute;
- un șablon din acestea (toate combinațiile, cel mult 200).

Valorile citite intră în catalog cu prefixul atributului, fără excepție; o excepție rămasă pentru o expresie care se citește
oprește scriptul („se citește din sursă: scoate excepția”). La 21.12: 20 de expresii citite (19 excepții scoase: toate cele 7
`conditie`, deci motivul a plecat, și 12 `cod`), 85 de nume noi în catalog (951). Rămân 117 excepții: 64 `generat`, 47 `cod`
(cu cea pusă la unire pentru `fila-stanga-${f}`, pe care linia aranjamentelor o scrie literal), 3 `date`, 3 `referinta`.

Refuzul unei expresii care nu se citește spune ce se poate face și dă rândul gata de lipit în `EXCEPTII`
(`["fișier","atribut","expresie","cod"]`, cu motivul de schimbat dacă nu e `cod`). Proba duplicatelor din
`utilizare.catalog.test.ts` compară cheile cu spațiile strânse, ca scriptul (recenzia lui 10.9↑d).

Limita știută: citirea e după text, nu după tipuri. ~~O umbră a numelui […] (nume în plus în catalog, nu un clic fără
nume).~~ Îndreptat în 10.9↑e-2: o citire greșită nu dă doar nume în plus, ci un clic fără nume, fără refuz.

## Felia 10.9↑e-2 (22.12.2026): o legare a numelui fără listă lasă valorile necunoscute

Recenzia lui 10.9↑e (un lucru important, latent: niciun caz greșit în sursa de azi) a arătat că limita era spusă greșit.
Dacă o legare mai apropiată a numelui nu se vede, câștigă o listă scrisă mai sus, chiar dintr-un alt domeniu: expresia
primește valorile ei, nu mai cere excepție, în catalog intră nume care nu sunt ale clicului, iar clicul real pleacă fără
nume. Scena recenzentului: `{(['a','b'] as const).map((k) => …)}`, apoi `const camp = (k: string) => <input
data-camp={k} />` chemat cu `camp('x')`: se citeau `a` și `b`, clicul era `camp.x`.

Acum orice legare a lui `v` care nu e o listă de văzut, dacă e cea mai apropiată, lasă valorile necunoscute (deci excepția
e cerută): parametrii unei funcții săgeată, ai unei metode (`m(v) {`) sau `function` (și destructurările din ei: `({ v
})`, `(x, [v])`), parametrul
unic fără paranteze (`v =>`), orice parcurgere (`.forEach((v`, `.filter((v, i)`), `const` / `let` / `var v` și
destructurarea lor (`const { v } = …`). Parametrii lui `.map(` de după o listă văzută sunt chiar legarea ei și nu o ascund.
Tipul din șiruri al unui parametru se citește doar încheiat (după ultimul șir vine `,`, `)` sau `=`): la `v: 'a' | 'b' |
string` valorile sunt necunoscute.

Regula metodei prinde și `if (v) {` sau `while (v) {`: acolo ar fi o citire mai puțin (excepția cerută), niciodată una
greșită. Sursa de azi nu se schimbă: catalogul rămâne cu aceleași 951 de nume, iar excepțiile, aceleași 117. Limita
rămasă: o legare pe care niciuna dintre aceste forme n-o prinde (de exemplu parametrii unei funcții cu
paranteze în tipuri, `(f: (x: T) => U, v)`) tot nu se vede; o regulă nouă de citire vine cu cazul ei în
`utilizare.catalog.test.ts`.

## Felia 10.9↑e-3 (22.12.2026): valorile citite pe arborele sintactic, după domeniu

A doua recenzie (pe 10.9↑e și e-2) a găsit încă două lucruri importante, tot latente: o legare din afară pierdea în fața
unei liste dintr-un domeniu închis aflate mai jos în text (`function P({ k }) { … (['a','b']).map((k) => …) …
data-camp={k} }`), iar lista se citea fără să se uite ce o înconjoară (`BAZA.concat(['extra']).map(`,
`cuPrefix(['a','b']).map(`, un `const` cu o listă prelucrată, prima declarație `const NUME` din fișier, chiar locală altei
funcții). După două runde de expresii regulate cârpite, **cititorul s-a rescris pe arborele sintactic**
(`scripts/catalog-valori.ts`, cu `@swc/core`, deja între dependențele de dezvoltare). Calea cealaltă, renunțarea la citire
(înapoi la 10.9↑d, cu excepțiile explicite și cele 7 `conditie` scrise pe ramuri), era la fel de corectă, dar mai puțin
folositoare: 20 de expresii ar fi cerut din nou excepții, iar 85 de nume ar fi ieșit din catalog.

Regula e prudentă prin construcție. Pentru identificatorul din atribut, legarea se caută după domeniu, ca în JS (modulul,
funcțiile cu parametrii lor, blocurile, `for`, `catch`, clasele; `var` ridicat la funcție), nu după locul din text. Valorile
se citesc doar dacă legarea e:

- parametrul întâi, un nume simplu, al unei funcții date lui `.map(` chemat direct pe o listă scrisă doar din șiruri (și cu
  `as const` sau între paranteze);
- parametrul întâi al unei funcții date lui `.map(` chemat pe un nume legat de un `const` de la nivelul modulului (și
  exportat), inițializat direct cu o asemenea listă;
- un parametru cu tipul o uniune închisă de literali-șir (și cu o valoare implicită).

Orice altă legare (al doilea parametru, o destructurare, un `const` local, un import, un nume nedeclarat, altă parcurgere
decât `.map`) dă valori necunoscute, deci expresia își cere excepția. Peste ele rămân, pe noduri, șirul scris, condiția și
șablonul (cel mult 200 de combinații). A i-a apariție `atribut={` din text ia valorile celei de-a i-a din arbore doar cât
numărul lor se potrivește (o apariție dintr-un comentariu le lasă necunoscute pe toate ale atributului), iar un fișier care
nu se poate citi dă valori necunoscute peste tot.

Sursa de azi nu se schimbă: catalogul rămâne cu aceleași 951 de nume, iar excepțiile, aceleași 117 (`fila-stanga-${f}`, scoasă
de linia aranjamentelor în unirea 320, rămâne tot necitită: lista ei e locală). Scriptul catalogului ține acum ~3 s în loc de ~0,4 s (citește fiecare fișier al editorului). Probele:
scenele celor trei recenzii, toate roșii pe cititorul pe text, și cazurile care deosebesc ramurile. Otrăvurile sunt în
`test/otravuri/10.9e3.py`; listele `10.9e` și `10.9e2` au rămas fără cod de prins și sunt goale, cu nota lor.

Limita știută: citirea e prudentă, nu completă. O listă venită altfel decât scrisă direct sau dintr-un `const` de modul
(un import, o listă locală, `Object.keys(...)`) cere excepția, chiar dacă valorile se văd la o privire; o regulă nouă de
citire vine cu cazul ei în `utilizare.catalog.test.ts`.

## Felia 10.9↑e-4 (22.12.2026): „necunoscut din principiu”, cu oracolul care rulează fragmentele

A treia recenzie pe aceeași funcție (pe e + e-2 + e-3) a găsit încă două lucruri importante, tot latente: metodele și
setterii unui obiect literal (`{ m(k) { … } }`, `{ set m(k) { … } }`) nu-și legau parametrii, iar o legare atinsă după
declarare (`k = \`p-${k}\``, `FEL.push('b')`) își păstra valorile. Fiecare rundă găsise un caz nou de felul acesta, deci
regula s-a schimbat din „ce recunosc, leg” în **„necunoscut din principiu”**, și a primit un oracol care judecă clasa, nu
cazul:

- **Orice nod cu parametri e un domeniu de funcție** (și obiectele fără `type` ale swc, ca funcția unei metode, a unui
  getter sau setter), iar orice tip de nod pe care cititorul nu-l cunoaște (`TIPURI_CUNOSCUTE`, cele din sursa editorului
  plus câteva înrudite) face **tot fișierul** necunoscut; tipurile TypeScript sunt sărite, afară de cele care țin cod
  (`namespace`, `import x =`, `export =`), care fac și ele fișierul necunoscut. O probă enumeră felurile swc care leagă
  nume (funcțiile, săgețile, metodele de obiect și de clasă, private, constructorul și parametrii lui, getterul, setterul,
  blocul static, clasa și numele ei, `catch`, `for`, blocul, `switch`, `var`, `enum`) și cere fiecăruia necunoscut.
- **O legare atinsă altfel decât la declarare și la citire dă valori necunoscute:** ținta unei atribuiri (și compuse, și
  destructurate), `++` / `--`, ținta unui `for … of` / `for … in` fără declarație, `delete`, și oricare dintre ele dintr-o
  funcție dinăuntru. Evaluarea se face după parcurgerea întregului fișier, deci și o atingere scrisă mai jos contează.
  **Numele listei de modul, oriunde apare altfel decât ca obiect al unei metode care nu schimbă lista** (`NESCHIMBATOARE`:
  `map`, `forEach`, `filter`, `includes`, `slice`, `length` …), face lista necunoscută: `push`, `sort`, o scriere prin
  index, dată unei funcții, pusă într-un obiect, exportată sau copiată într-un alt nume.
- **Oracolul** (`test/unit/ajutor-catalog-oracol.ts`, proba `utilizare.catalog.oracol.test.ts`): fiecare fragment se
  rulează de fapt (transformat de swc, într-un `with` peste câteva nume libere, cu `x` adevărat și fals pe rând), cu un JSX
  care adună valorile fiecărei apariții `data-camp`. Pe fiecare apariție, cititorul dă fie „necunoscut”, fie **exact**
  mulțimea de la rulare (o apariție cu valori citite trebuie să fi rulat); pentru valorile venite din tipul unui
  parametru, o mulțime care le cuprinde pe cele de la rulare (tipul e mai larg decât apelurile din fragment). Corpusul:
  scenele celor patru recenzii și 400 de variante din sămânță (umbre, atingeri, liste de modul atinse sau nu, expresii
  cu condiții și șabloane), cu cel puțin 80 citite și 150 necunoscute, ca o regulă care dă mereu „necunoscut” să nu treacă
  gol. Pe cititorul din 10.9↑e-3, oracolul cade în ambele părți.

Acum fraza din antetul cititorului e adevărată: o citire greșită nu mai dă un clic fără nume, iar ce scapă de reguli
cere o excepție. Sursa de azi nu se schimbă: catalogul rămâne cu aceleași 951 de nume, iar excepțiile, aceleași 117.
Otrăvurile sunt în `test/otravuri/10.9e4.py`; lista `10.9e3` a rămas fără cod de prins și e goală, cu nota ei.

## Felia 10.9↑e-5 (22.12.2026): lista albă a formelor, doar parametrii obligatorii

A patra recenzie (pe e … e-4) a găsit trei lucruri importante, tot latente (sursa de azi rămâne la 951 de nume), pe
aceeași regulă: (1) lista unui `const` de modul scăpa prin al treilea parametru al funcției date unei metode
„neschimbătoare” (`FEL.forEach((k, i, arr) => arr.push('c'))`), și la fel printr-o funcție dată prin nume (`FEL.forEach(f)`),
care poate primi lista ca al treilea argument; (2) un parametru opțional (`k?: 'x' | 'y'`), cu valoare implicită sau rest
își dădea tipul, deși la apel poate lipsi (`c()` dă `c-undefined`); (3) o listă exportată (`export const FEL`) rămânea
citită, deși alt modul îi poate face `push`. A patra observație (getterul și setterul de obiect) n-a stat în picioare:
swc le dă câmpul `function`, iar cititorul le citea corpul; o probă fixează acum forma, ca o versiune nouă de swc să cadă
acolo, nu pe tăcute.

Fiind a patra rundă pe aceeași regulă, regula listelor s-a întors **pe o listă albă de forme**:

- **O listă de modul e citită doar dacă** e `const` la nivelul modulului, **neexportată**, cu elemente literale, și
  fiecare altă apariție a numelui ei e una dintre: `NUME.length` (citit), `NUME.includes(…)`, `indexOf`, `join`, `at`, sau
  `NUME.map` / `forEach` / `filter` / `some` / `every` / `find` / `findIndex` cu o **funcție-săgeată scrisă pe loc**, cu cel
  mult 2 parametri, fără rest (`reduce`: cel mult 3). Orice altă apariție o face necunoscută, inclusiv o funcție dată prin
  nume, o `function` (are `arguments`), o metodă din afara listei (`slice`, `concat` …) sau metoda luată fără apel
  (`const m = FEL.map`). `NESCHIMBATOARE` a plecat; locul ei îl țin `CU_FUNCTIE` și `FARA_FUNCTIE`.
- **Parametrii:** se citesc doar cei obligatorii (un nume simplu, fără `?`, fără valoare implicită, fără rest); altfel,
  necunoscut. Abaterea oracolului pentru tipul unui parametru (o mulțime care cuprinde rularea) rămâne.

În sursa editorului, singura listă de modul citită care era exportată (`FELURI_UNEALTA`, în `src/app/Cote.tsx`) nu era
importată de nimeni: `export` a plecat, iar catalogul a rămas cu aceleași 951 de nume. Oracolul are scenele noi (al
treilea parametru scris pe loc, prin nume, printr-o `function` cu `arguments`, prin `reduce` cu 4 parametri și prin rest;
parametrul opțional, cu valoare implicită și pe o metodă), iar variantele din sămânță au, printre atingerile listei,
`forEach` cu al treilea parametru și cu o funcție dată prin nume care schimbă lista. Pe cititorul din 10.9↑e-4, oracolul
și proba cititorului cad. Lista `export const` nu se poate rula într-un singur fragment (alt modul): o judecă proba
cititorului. Otrăvurile sunt în `test/otravuri/10.9e5.py`.

## Felia 10.9↑e-6 (22.12.2026): o singură regulă pentru funcția dată lui `.map`, pe orice listă

Recenzia lui e … e-5 a găsit o singură gaură, importantă și latentă: regula funcției (săgeată scrisă pe loc, cel mult 2
parametri, fără rest) se aplica doar listei de modul, iar o listă scrisă pe loc (`['a', 'b'].map((k, i, arr) => …)`, și cu
`as const`) își dădea mai departe valorile unei funcții care o putea schimba prin al treilea parametru, prin `arguments`
sau prin rest (`arr[1] = 'z'` dă `z` la rulare). Regula e acum **o singură funcție pură, `functieAdmisa(cb, metoda)`**,
folosită de lista albă a listelor de modul și de `dinLista`, singurul loc unde receptorul unei metode dă valori
parametrului: pe orice listă (de modul, scrisă pe loc, cu `as const`), o funcție care nu e admisă lasă parametrul
necunoscut. Sursa de azi nu se schimbă: 951 de nume, 117 excepții.

Oracolul are scenele noi (al treilea parametru, `function` cu `arguments` și rest, pe o listă scrisă și cu `as const`;
fiecare cade pe 10.9↑e-5), iar variantele din sămânță dau acum oricărei surse (scrisă, `as const`, de modul) și funcții
care schimbă lista: jumătate admise (1–2 parametri), jumătate cu al treilea parametru, `arguments` sau rest, cu cel puțin
două elemente, ca schimbarea să se vadă. Pe cititorul din 10.9↑e-5, 59 din cele 400 de variante sunt citite greșit; pe cel
nou, niciuna (80 citite, 320 necunoscute). O funcție dată prin nume nu leagă oricum parametrii (doar una scrisă pe loc o
face), deci n-are scenă. Otrăvurile sunt în `test/otravuri/10.9e6.py`; lista `10.9e5`, golită, cu nota.

## Felia 10.9↑e-7 (22.12.2026): aparițiile din arbore, potrivite după poziție

Recenzia lui e … e-6 a confirmat regula comună a funcției și a găsit alt fel de gaură, importantă și latentă: aparițiile
găsite în text (o expresie regulată) primeau valorile aparițiilor din arbore **după indice**, cât timp numerele erau
egale. Dar cele două nu vedeau aceleași lucruri: textul vedea și comentariile și textul din JSX, iar arborele vedea și
forma cu spații (`data-camp ={…}`, pe care JSX o primește). Un atribut cu spații și un comentariu cu atributul dădeau
același număr, deci un atribut scris corect, `data-camp={camp}`, lua pe tăcute valorile vecinului și scăpa de excepție.

- **Aparițiile se iau din arbore**, fiecare cu poziția numelui ei în text: comentariile și textul din JSX nu mai sunt
  apariții, iar forma cu spații e văzută (și cere excepție, ca orice expresie). Doar un fișier care nu se poate citi cade
  pe căutarea în text, acum și cu spații (`\s*=\s*\{`), cu toate valorile necunoscute.
- **Pozițiile swc sunt în octeți UTF-8, față de un început al fiecărei citiri:** textul se citește cu un `;` în față, al
  cărui început dă baza, iar octeții se întorc în indici JS. O poziție care nu cade pe numele atributului face fișierul
  necunoscut. Proba are diacritice și un emoji înaintea atributelor.
- **Mărunțișul:** o funcție dată unei metode a unei liste (de modul sau scrisă pe loc), în afara formei admise, are
  parametrii necunoscuți, oricare le-ar fi tipul (`(k: 'a' | 'b', i, arr) => …` dădea `a`, `b` din tip). Pe un receptor
  care nu e listă, tipul parametrului rămâne.
  Cu asta, `functieAdmisa` o cheamă cei doi apelanți ai lui `dinLista` (lista albă, pe lista de modul; `refuzata`, pe lista
  scrisă), iar verificarea din `dinLista`, rămasă de prisos, a plecat (otrava ei scăpa).

Fiecare scenă nouă (cea a recenziei, forma cu spații singură și pe mai multe rânduri, comentariul înaintea unui atribut
adevărat, diacriticele, funcția refuzată cu tip) dă altceva pe cititorul din 10.9↑e-6. Sursa de azi nu se schimbă: 951 de
nume, 117 excepții. Otrăvurile sunt în `test/otravuri/10.9e7.py`; lista `10.9e6`, golită, cu nota.

## Felia 10.9↑e-8 (22.12.2026): ciocnirile de nume, `var` din blocul static, `enum`, textele la zi

Două recenzii ale lui 10.9↑e-6 (cu alte modele) n-au regăsit gaura reparată în e-7, dar au găsit mărunțișuri, toate făcute:

- **Două valori scrise care dau același nume.** `numeDin` scrie numele cu litere mici, deci câmpurile `RGuilloche` și
  `rGuilloche` ale guilloche-ului dădeau amândouă `retea.rguilloche`, iar clicurile lor nu se mai deosebeau; catalogul le
  aduna într-o mulțime, fără niciun semn. Acum scriptul ține, pentru fiecare nume, valorile scrise care îl dau și refuză un
  nume venit din două valori diferite (`ciocniriNume`). Câmpul razei mari a devenit `razaMareGuilloche` (formularul ținut în
  browser își ia valoarea și de sub cheia veche); catalogul are acum 952 de nume (`retea.razamareguilloche`, nou).
- **`var` dintr-un bloc static de clasă** e al blocului (`class C { static { var FEL = …; FEL.map(…) } }`): blocul static e
  acum domeniul lui `var`, iar căutarea lui `var` din funcția din jur nu mai intră în el.
- **`enum`** e cod (inițializatorii lui pot schimba o listă), deci face fișierul necunoscut, ca `namespace`; în sursa
  editorului, `erasableSyntaxOnly` îl refuză oricum.
- **Otrava Y08** ștergea un rând după care urma un `else if`, deci modulul nu se mai încărca, iar „prinsă” venea din
  eroarea de sintaxă: acum lasă corpul gol, iar proba cu destructurarea `{ k }` o prinde.
- **Textele** (antetele lui `catalog-controale.ts`, `catalog-exceptii.ts`, `catalog-valori.ts` și refuzul scriptului) spun
  acum regula de azi: săgeata scrisă pe loc, cu cel mult 2 parametri, fără rest, parametrul obligatoriu, ciocnirile.
- **Cu `--scrie`, sursa se citește o singură dată** (înainte, de trei ori: ~9 s; acum ~2 s).

Scenele noi (`var` din blocul static, într-un bloc și direct; `enum` cu `FEL.push`) dau altceva pe cititorul din 10.9↑e-7.
Otrăvurile sunt în `test/otravuri/10.9e8.py`; lista `10.9e7`, golită, cu nota.

## Felia 10.9↑e-9 (22.12.2026): regula prudentă după nume, nu după domeniu

Recenzia Opus 5.5 a lui 10.9↑e-7 a găsit încă trei găuri latente ale citirii după domeniu: inițializatorii unui `enum`,
discriminantul unui `switch` (citit în domeniul cazurilor) și valorile implicite ale parametrilor (care vedeau `var`-urile
din corp). Recenzia Opus 5.6 era curată, cu un mărunțiș: `flatMap`, `findLast`, `reduceRight` și o funcție între paranteze
nu treceau prin regula funcției refuzate. La întrebarea sesiunii principale, owner-ul a ales „Unește și micșorează”: e-7
intră în `main`, iar cititorul trece pe o regulă prudentă, după nume. Câteva excepții în plus sunt prețul acceptat; nu mai
urmează runde de găuri reparate una câte una.

Regula (`scripts/catalog-valori.ts`, antetul):

- **Fiecare identificator din fișier e o citire, o legare sau o scriere.** Legările sunt orice declarare: variabile,
  parametri, funcții, clase, `import`, `catch`, tipare destructurate (și cu valori implicite). Scrierile sunt atribuirea,
  `++` / `--`, `delete`, ținta unui `for … of` fără declarație și o proprietate scrisă a numelui (`L[0] = …`).
- **Un nume din atribut se citește doar dacă legarea lui e cea mai strâmtă funcție care îl leagă și cuprinde atributul, iar
  în ea nu e nicio altă legare a numelui și nicio scriere.** Nu mai e nevoie de domenii: un `let` din `switch`, un `var`
  dintr-un bloc static, o valoare implicită, o destructurare, un `catch` sau o funcție dinăuntru cu același nume îl fac
  necunoscut, iar găurile 2–3 nu mai au unde sta. Legările din afara funcției nu contează (parametrul le ascunde).
- **Tipul din șiruri al unui parametru se citește doar pe o funcție numită**: o declarație `function`, o metodă, ori o
  săgeată sau o `function` care inițializează direct o variabilă. O funcție scrisă pe loc ca argument (a unui apel, a unui
  atribut JSX) are parametrii necunoscuți, oricare ar fi metoda: mărunțișul Opus 5.6 se închide singur.
- **O listă de modul** se judecă pe tot fișierul, ca înainte: o singură legare, nicio scriere, fiecare altă apariție în
  lista albă. Doar `.map(` cu săgeata admisă dă lista parametrului întâi.
- **`eval` sau `arguments` oriunde în fișier opresc orice citire.** Un tipar găsit în afara locurilor în care cititorul știe
  că leagă sau scrie face fișierul necunoscut (o plasă: arborii swc nu-l dau acolo); `enum` rămâne în `TS_CU_COD`, din e-8.

Se scot domeniile, ridicarea lui `var` și tratarea separată a blocului static (din e-8 rămân ciocnirile de nume, `enum` și
textele). În sursa de azi, regula nu cere nicio excepție nouă: cele 20 de expresii citite sunt ternare cu ambele ramuri
șiruri, parametri ai lui `.map(` pe liste scrise sau constante și parametri cu tip din șiruri ai unor funcții din
variabile, niciunul legat altfel sau scris în funcția lui; catalogul rămâne cu 952 de nume.

Probele: o probă unitară nouă (legările și scrierile de orice fel, legările din afară, atributul în afara funcției, lista
scrisă printr-o proprietate, `eval`, `arguments`, `enum`) și două aduse la regula nouă (un `var` dintr-un bloc static face
acum numele necunoscut; o funcție scrisă pe loc nu-și mai dă tipul). Oracolul care execută fragmentele are scenele recenziei
(`switch`, valoarea implicită, `flatMap`, `reduceRight`, `findLast`, funcția între paranteze) și 400 de variante noi cu tipul
pe parametru: funcții numite sau scrise pe loc, cu legări și scrieri ale numelui, chemate cu o valoare din tip sau din
afara lui. Scenele și variantele dau altceva pe cititorul din e-8. Otrăvurile sunt în `test/otravuri/10.9e9.py`; lista
`10.9e8`, golită, cu nota.

## Felia 10.9↑e-10 (22.12.2026): antetul la regula codului, oracolul cheamă funcțiile scrise pe loc

Recenzia Opus 5.6 a lui 10.9↑e-8 și e-9 n-a găsit nimic important. Două mărunțișuri, făcute:

- **Antetul lui `catalog-valori.ts`** descria regula pe tot fișierul („două legări cu același nume, oriunde”, „nu e scris
  nicăieri”), dar `rezolva` judecă, cum spune secțiunea de mai sus, în cea mai strâmtă funcție care leagă numele: o legare
  sau o scriere din afara ei nu contează (`let k = 'z'; k = 'w'; function P(k: 'x' | 'y') { … }` dă `['x', 'y']`). Antetul
  spune acum regula codului; pe tot fișierul se judecă doar lista de modul.
- **Oracolul nu putea prinde o funcție scrisă pe loc într-un atribut JSX sau dată unui apel oarecare**: JSX-ul lui nu
  chema niciodată `onClick`, iar `f` din mediu nu-și chema argumentul, deci variantele acelea nu rulau și treceau orice ar
  fi spus cititorul. Acum un element își cheamă funcțiile din atributele `on…` cu `'atr'`, iar `f` își cheamă argumentele
  funcții cu `'f-arg'`: cu tipul citit pe o funcție scrisă pe loc (otrava W11), și scenele noi, și variantele cad. Proba
  unitară cere `null` pe amândouă formele, iar comentariul variantelor spune cine cheamă funcția.

Codul cititorului nu se schimbă (doar antetul); catalogul rămâne cu 952 de nume.

## Felia 10.9↑e-11 (22.12.2026): două mărunțișuri ale oracolului

Recenzia Opus 5.6 a lui 10.9↑e-10 n-a găsit nimic important; două mărunțișuri, doar în probe, făcute:

- **Varianta `f((k: T) => { # }); f2(V);`** chema `f2`, pe care mediul oracolului nu-l are, deci fragmentul se oprea cu
  `ReferenceError` înaintea comparației (și înainte de e-10): fraza de mai sus, după care doar `onClick` și `f` nu rulau,
  era doar pe jumătate adevărată. Șablonul e acum doar `f((k: T) => { # });`: cu otrava W11, varianta cade pe valori
  (`'f-arg'`), nu pe fragmentul care nu rulează.
- **„O apariție cu valori citite trebuie să fi rulat”** se cerea doar cu `exact`; acum și fără el (valorile din tipul unui
  parametru), cu o aserțiune pe o funcție numită pe care nimeni n-o cheamă, care dă o greșeală.

## Felia 10.9↑f (22.12.2026): excepțiile catalogului, mai puține, din sursă

Excepțiile catalogului se micșorează prin rescrierea sursei, ca regula de azi s-o citească. Regula nu se schimbă, iar
fiecare control face exact ce făcea. Șapte fișiere, zece excepții scoase:

- **Butoanele radio cu valoarea din `.map`**: funcții de modul, cu valoarea scrisă ca uniune de șiruri (`radioFata`,
  `radioUnitate`, `radioFel`). Le folosesc `FereastraModel`, `FereastraVectori3D` și `Raportari`.
- **`camp` cu cheia scrisă ca uniune**, în loc de `keyof`, de un alias sau de `string`: `DialogAsezare`,
  `EstompareRelief`, `PanouConversie` și `PanouriTaiere`.

Catalogul crește cu 51 de nume (962 → 1 013) și nu pierde niciunul. Proba fișierelor cere numele fiecăruia și lipsa
excepțiilor lor de `data-camp`. Oracolul primește fragmente cu aceleași forme și arată că valorile citite apar la
rulare. Pornirea nu se schimbă: niciun modul atins nu e în pornire, iar catalogul stă în bucata înregistratorului,
adusă la cerere.

Estimarea era 25–35 de excepții; au ieșit zece. Celelalte nu se pot citi fără o regulă nouă (motivele `date`, `generat`
și `referinta`; componentele generice; `DialogCsv`, ale cărui chei vin și din coloanele fișierului) sau stau în
`Editare.tsx`, `App.tsx` și `Panza.tsx`, unde lucrează linia aranjamentelor (28.2↑-42). Acelea se reiau după unirea ei.

## Felia 10.9↑f-2 (22.12.2026): trei mărunțișuri ale recenziei lui 10.9↑f

Recenzia Opus 5.6 a lui 10.9↑f n-a găsit nimic important. Cele trei mărunțișuri sunt făcute:

- **Oracolul formelor rescrise** le judeca fără `exact`, deci doar cuprinderea rulării, nu potrivirea pe care o spunea fraza
  de mai sus. Acum le judecă exact.
- **Fragmentul lui PanouConversie și PanouriTaiere** era o declarație `function` cu `data-camp`. Acum are forma din sursă:
  o săgeată numită, pe `data-conversie` și `data-taiere`. Pentru asta, oracolul primește atributul urmărit, opțional
  (implicit `data-camp`).
- **Verificarea „fără excepție rămasă”** căuta doar `data-camp`, deci era goală pentru cele două panouri. Acum caută
  atributul de nume al fiecărui fișier.
- **Funcțiile `radio…`** intraseră între un comentariu de documentație și funcția lui (Raportari, FereastraModel,
  FereastraVectori3D). Acum stau deasupra lui.

Codul aplicației nu se schimbă, doar locul a trei funcții. Catalogul rămâne cel din 10.9↑f.

