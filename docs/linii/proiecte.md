# Proiectele (15.C↑, ADR 0370–0379)

_cncvs2, mai multe proiecte și fișierul `.cvs2`, felia 15.C↑ adusă din etapa 15 („…șabloanele, copiile în cloud”):
ramura `wip/15.C-proiecte` (din `main`, 29.11), ADR-urile 0370–0379, canalul `proiecte`; PORNITĂ pe 29.11, la cuvântul
owner-ului, în sesiunea principală; întâi ADR 0370 propus, cu întrebările, apoi codul_

Pornită pe 29.11.2026, la „ok, ridica plafonul la 1200 kB si porneste cele patru si poti incepe 4.Proiectele” al
owner-ului. Linia fusese hotărâtă pe 13.11 („Da la toate”, ADR 0250, „Completarea din 13.11”: „Mai multe proiecte,
fișierul `.cvs2`, lista versiunilor […] sunt o linie a depozitului”), fără ADR până acum. O lucrează sesiunea
principală, pe ramura ei, între uniri.

## Ce cere

- **Mai multe proiecte în browser**, cu lista lor (numele, când a fost schimbat, o miniatură), proiect nou, duplicare,
  redenumire, ștergere.
- **Fișierul `.cvs2`**, ca document al proiectului: „Salvează ca fișier…” și deschiderea unui fișier (și lăsat pe
  planșă). Butonul „Salvează ca fișier…” din stările aranjamentelor (ADR 0250) vine de aici.
- **Lista versiunilor** unui proiect și deschiderea unei versiuni ca proiect nou.
- Mai târziu, pe aceeași linie: proiectele în cont (etapa 15, „copiile în cloud”; capabilitatea `cloud`) și fluxul
  telefonului, „proiectele mele → Trimite la mașină” (ADR 0250 §7, schimbat pe 18.11).

## Ce există și se refolosește

- **Depozitul de azi** (`src/app/proiectLocal.ts`, felia 1.7, ADR 0016): baza IndexedDB `cncvs2-proiecte`, magazinul
  `versiuni` cu cheia `[proiect, rev]`, unde `proiect` e azi o constantă (`'proiect'`), ultimele 20 de versiuni, un
  singur scriitor între file (Web Locks, blocarea `cncvs2-proiect-scriitor`), a doua filă doar citește
  (BroadcastChannel). Cheia are deja loc de id-ul proiectului.
- **Ușa documentului** (`src/model/usaCurenta.ts`, migrările la cerere, ADR 0070) și JSON-ul canonic
  (`src/model/jsonCanonic.ts`): un fișier deschis trece prin aceeași ușă ca proiectul salvat.
- **Ce ține documentul doar ca amprentă, cu octeții în browser:** imaginile de pe foaie (`cncvs2-imagini`, ADR 0272),
  dalele reliefului (`cncvs2-relief`, ADR 0310). Fonturile omului (`cncvs2-fonturi`) sunt cerute doar la editarea
  textului: contururile literelor stau în document. Frezele au copia lor în proiect (ADR 0300).
- **Arhiva:** scriitorul `.zip` cu aceiași octeți (`src/io/scrieZip.ts`, intrări stocate) și cititorul
  (`src/extensii/zip.ts`).
- **Fișierele lăsate pe planșă** (felia 2.8b) și fereastra „Importă…”: locul în care ajunge azi un fișier.
- **Proiectul atașat unei raportări** (15.B↑b): JSON-ul canonic, gzip; fără resurse.

## Prima livrare

**ADR 0370, propus**, cu întrebările pentru owner, cu recomandarea în față. Fără cod de produs până la răspunsuri.

## Starea

- 29.11: nota și ramura; **ADR 0370 propus**, cu patru întrebări la owner (ce conține fișierul, unde „trăiește”
  proiectul, ce face „Șterge”, când vin proiectele în cont). Schița: tabla „Proiectele” de pe canvas-ul aranjamentelor
  (două file: „Proiectele mele”, „Versiunile proiectului deschis”). Codul, după răspunsuri, cu 15.C↑a-1 întâi.
- 29.11: **ADR 0370 acceptat de owner, cu 1c, 2a, 3a, 4a** (formularul întrebărilor): „Tot, cu bifă” (arhiva întreagă,
  cu bifa „Fără imagini și reliefuri” la salvare); „În browser, fișier legat mai târziu”; „Coș de 30 de zile”;
  proiectele în cont, „Imediat după”. În lucru: 15.C↑a-1 (depozitul pe proiecte, fără interfață).

## Capcanele găsite la cercetare

- **Curățarea resurselor citește doar proiectul `proiect`** (`texteVersiuni`, `INTERVAL()` în `proiectLocal.ts`;
  chemată de `curataLaPornire` din `imaginiFoaie.ts` și `reliefStocare.ts`): cu al doilea proiect, ar șterge imaginile
  și dalele lui după o zi. Se repară în a-1, înaintea oricărei interfețe.
- **`proiectLocal.ts` e în pornire** (7,1 kB rămași sub plafon): lista, fișierul și versiunile stau la cerere.
- **Baza nu-și schimbă versiunea:** `deschideBaza` face din `onblocked` o eroare, deci o filă veche deschisă ar trimite
  fila nouă „în memorie”. Lista stă în altă bază.
- **Schița spune „fișierul e documentul canonic”**: de atunci, imaginile (ADR 0272) și relieful (ADR 0310) țin octeții
  în afara documentului. De aici întrebarea 1.
- **Un rând nou în meniul contului** e numărat în `cont.spec.ts`, `tutorial.spec.ts` și `tichete.emulator.spec.ts`; o
  fereastră nouă își ia Escape-ul din `useEscapeFereastra`; un prefix nou de acțiuni cere grupul lui în paletă.
