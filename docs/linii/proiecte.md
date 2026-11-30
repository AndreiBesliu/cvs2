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
- 29.11: **15.C↑a-1 gata** (`66ea018a`, PR-ul `AndreiBesliu/cvs2#90`): depozitul pe proiecte, proiectul filei
  (`src/app/proiectFila.ts`), curățarea care citește toate proiectele (`citesteVersiunile`). Probele: unitare 9, în
  browser 6; otrăvurile 32 / 32. Pornirea +0,3 kB, totalul +0,3 kB. Al doilea proiect se deschide deocamdată doar din
  adresă (`#proiect=<id>`). Urmează 15.C↑a-2 (lista și fereastra „Proiectele”), apoi a-3 (titlul filei, duplică, coșul
  de 30 de zile, refuzul schimbării cu o lucrare pornită pe mașină) și a-4 (miniatura).
- 29.11: **15.C↑a-2 gata** (`6c93f1c2`, `b4784ef7`): lista (`proiecteLista.ts`, pură; `proiecteBaza.ts`, baza
  `cncvs2-proiecte-lista`) și fereastra „Proiectele” (`Proiectele.tsx`, la cerere, mesajele `proiecte`), din meniul
  contului, din paletă și cu Ctrl+O. Probele: unitare 12, în browser 8; otrăvurile 50 / 50 (26 pe hârtie și 23 în browser din prima; numele lung care nu se rupe scăpase, fiindcă proba telefonului nu vedea un text ieșit din cutia lui: prinsă după întărirea probei). Pornirea +0,2 kB,
  totalul +4,0 kB.
- 29.11: **15.C↑a-1, a-2 și a-3, unite în `main`** (`63699ec3`, din `5b6b21b9`; a optzeci și treia unire).
- 29.11: **15.C↑a-3 gata** (`6445cdad`, `78ce364a`, pe `wip/15.C-proiecte-a3`, apoi adusă pe ramura PR-ului): numele
  proiectului în titlul filei, foaia activă pe proiect, proiectul filei neschimbat cu o lucrare pornită pe mașină.
  Probele: unitară 1, în browser 3; otrăvurile 18 / 18 (4 pe hârtie și 13 în browser din prima; motivul lucrării spus și fără lucrare scăpase, fiindcă proba nu cerea butoanele fără sfat cât nu e nicio lucrare: prinsă după întărirea probei). Pornirea +0,1 kB, totalul +0,4 kB. **Urmează, la rând:** 15.C↑a-4
  („Duplică”, „Șterge…” cu coșul de 30 de zile), 15.C↑a-5 (miniatura și foaia pe scurt), apoi b (fișierul `.cvs2`) și c
  (versiunile).
- 29.11: **15.C↑a-4 gata** (`cc751baa`, `ef58d68b`, `a0548173`, pe `wip/15.C-proiecte-a4`, din vârful lotului a-1…a-3):
  „Duplică”, „Șterge” cu „Proiecte șterse” („Readu-l”, „Șterge de tot…”), coșul golit la pornire după 30 de zile.
  Probele: unitare 5, în browser 9; otrăvurile 50 / 50 (13 pe hârtie și 36 în browser din prima; „orice ștergere mută «ultimul deschis»” scăpase, fiindcă în probă ultimul deschis era chiar proiectul filei: prinsă după ce proba a primit un al treilea proiect). Pornirea +0, totalul +1,1 kB. Două găuri găsite la
  alegerea otrăvurilor, reparate cu probele întâi (proiectul șters ca „ultimul deschis”; proiectul șters deschis din
  adresă). **La owner, cu recomandarea aplicată:** „Șterge” nu întreabă (se poate readuce); la „Șterge de tot…”,
  întrebarea poartă numele proiectului, fără ca omul să-l scrie. **Urmează:** 15.C↑a-5 (miniatura și foaia pe scurt),
  apoi b (fișierul `.cvs2`) și c (versiunile).
- 29.11: **15.C↑a-5 gata** (pe `wip/15.C-proiecte-a5`, din vârful lui a-4; PR-ul `AndreiBesliu/cvs2#92`, cu a-4): desenul foii active și foaia pe scurt pe
  fiecare proiect (`miniatura.ts`; `tineMiniatura` și `dupaSalvare` în `proiecteBaza.ts`), ținute la 3 s după ultima
  salvare și la deschiderea ferestrei, copiate la „Duplică”, păstrate la „Readu-l”. Probele: unitare 6, în browser 6 noi;
  otrăvurile 49 / 50 (26 pe hârtie și 23 în browser, toate din prima); a cincizecea, practic echivalentă: fără rândul care pune proiectul filei în listă înaintea desenului, cartonașul lui tot are desen, fiindcă proiectul intră în listă la pornire, prin titlul filei (a-3); rândul apără doar o fereastră deschisă înaintea aceleia. Pornirea +0, totalul +1,4 kB. Reparat în trecere: focusul
  la deschidere (pe proiectul filei, și când nu e primul). **Urmează:** b (fișierul `.cvs2`), apoi c (versiunile).

## Capcanele găsite la cercetare

- **Curățarea resurselor citea doar proiectul `proiect`** (`texteVersiuni`, `INTERVAL()` în `proiectLocal.ts`;
  chemată de `curataLaPornire` din `imaginiFoaie.ts` și `reliefStocare.ts`): cu al doilea proiect, îi ștergea imaginile
  și dalele. Reparată în a-1 (`citesteVersiunile`, toate proiectele), cu proba care o dovedește. **O bază nouă de
  resurse ținute după amprentă își face curățarea tot cu `citesteVersiunile`.**
- **Node n-are IndexedDB și Web Locks:** depozitul se probează în browser (e2e), nu unitar. Unitare sunt doar regulile
  pure (`proiectFila.ts`, `proiecteLista.ts`).
- **O probă e2e care citește `cncvs2-proiecte` cu `openCursor(null, 'prev')`** (ca `documentSalvat`) ia ultima cheie din
  toată baza: cu mai multe proiecte, e a proiectului `proiect` doar fiindcă id-urile celorlalte (`p` și cifre hexa) stau
  înaintea lui. O probă cu două proiecte își citește cheile pe id.
- **Foaia activă era o singură cheie pentru toate proiectele** (`cncvs2.foaia`), iar foile au aceleași id-uri în proiecte
  diferite; din a-3 e pe proiect (`cheieFoaie`). O altă vedere ținută în browser care ține de un proiect (cotele ascunse,
  pauzele imprimării) face la fel când o cere cineva.
- **Titlul filei are acum și numele proiectului:** o probă care citește titlul îl cere cu el („Proiect 1 · CNC Vector
  Studio”; cu o lucrare, „45 % · Proiect 1 · CNC Vector Studio”).
- **Proiectul filei, încă nesalvat, n-are versiuni:** lista îl primește de la fereastră (`citesteLista(prefix,
  idProiect)`), altfel un browser proaspăt ar arăta lista goală (primele probe au căzut așa).
- **Rândul nou din meniul contului** a cerut: `meniuCont.test.ts`, `manual.test.ts` (rândul și numărul ușilor, 121),
  `cont.spec.ts`, `tichete.emulator.spec.ts`, `manual.spec.ts` (45 de capitole) și catalogul controalelor
  (`node scripts/catalog-controale.ts --scrie`).
- **O probă „nimic nu iese din fereastră” care compară doar cutiile nu vede un text care nu se rupe:** textul iese din
  cutia lui fără s-o lățească. Proba cere și `scrollWidth ≤ clientWidth` pe nume și pe fereastră (otrava E24 din a-2).
- **Un proiect șters are încă versiuni și poate fi încă „ultimul deschis”** (`cncvs2.proiect`, în `localStorage`): o
  filă nouă s-ar fi deschis pe el. `sterge` mută „ultimul deschis” pe proiectul filei, iar un proiect șters deschis din
  adresă se întoarce în listă (a-4). **Cine ține ceva pe proiect (versiuni numite, miniaturi, legătura cu un fișier)
  își șterge partea în `stergeDeTot` și nu se bazează pe faptul că un id din listă e al unui proiect neșters: lista se
  citește prin `active(...)`.**
- **Un selector care nu nimerește niciodată trece neobservat cât are o rezervă** (focusul la deschidere, a-2: semnul
  „deschis aici” stă în capul cartonașului, nu lângă butoane; rezerva punea focusul pe primul proiect). O probă de focus
  se face cu proiectul filei pe alt loc decât primul.
- **O miniatură e o imagine (`<img>` cu `data:`), cu textul codat (`encodeURIComponent`):** „#” din culori taie altfel
  adresa, iar imaginea rămâne goală fără nicio eroare. Proba cere `naturalWidth > 0`.
- **O probă cu o singură versiune nu deosebește „ultima versiune” de „prima”:** proba copiei desenează de două ori
  înainte de „Duplică” (otrava E03 din a-4 a cerut-o).
- **Fiecare împingere pe ramură oprește rapidul commit-ului dinainte** (`cancel-in-progress`): hârtiile unei felii și
  felia următoare se împing împreună, o dată, când se cere rapidul pe commit-ul de unit.
- **`proiectLocal.ts` e în pornire** (7,1 kB rămași sub plafon): lista, fișierul și versiunile stau la cerere.
- **Baza nu-și schimbă versiunea:** `deschideBaza` face din `onblocked` o eroare, deci o filă veche deschisă ar trimite
  fila nouă „în memorie”. Lista stă în altă bază.
- **Schița spune „fișierul e documentul canonic”**: de atunci, imaginile (ADR 0272) și relieful (ADR 0310) țin octeții
  în afara documentului. De aici întrebarea 1.
- **Un rând nou în meniul contului** e numărat în `cont.spec.ts`, `tutorial.spec.ts` și `tichete.emulator.spec.ts`; o
  fereastră nouă își ia Escape-ul din `useEscapeFereastra`; un prefix nou de acțiuni cere grupul lui în paletă.
- 29.11: **15.C↑b gata** (b-1, b-2, b-3, pe `wip/15.C-proiecte-b`): fișierul `.cvs2`. Formatul pur în
  `src/app/fisierCvs2.ts`, partea din browser în `src/app/proiectFisier.ts`; „Salvează ca fișier…” și „Deschide un
  fișier…” în fereastră, fișierul lăsat pe planșă, documentul simplu și `.json.gz`. Oracolul Python:
  `test/oracles-py/cvs2_fisier.py`, cu corpusul din `scripts/cvs2-corpus.ts`. **O resursă nouă ținută după amprentă
  (rețelele modelelor 3D, linia „3D din modele”) trebuie adăugată în fișier: felul, calea, strângerea, punerea la loc,
  corpusul și oracolul.** Urmează 15.C↑c (versiunile), apoi d (fișierul legat) și e (proiectele în cont).
- 29.11: **15.C↑c gata** (pe `wip/15.C-proiecte-c`, peste 15.C↑b): nota fiecărei versiuni (clipa și acțiunea) în
  magazinul `versiuni` al listei, panoul „Versiunile” pe proiectul filei, „Deschide ca proiect nou”. Probele: unitare 7,
  în browser 10; otrăvurile 41 / 41 (una, prinsă după proba întărită). Pornirea +0,1 kB, totalul +1,0 kB. Urmează 15.C↑d (proiectul legat de un fișier:
  Ctrl+S scrie înapoi, în Chrome și Edge) și 15.C↑e (proiectele în cont, cu ADR 0371 și întrebările lui).
- 30.11: **15.C↑d gata** (pe `wip/15.C-proiecte-d`, din `main` cu frezele): proiectul legat de un fișier. Regulile pure
  în `legaturaFisier.ts`, baza `cncvs2-proiecte-fisiere` (făcută abia la prima legătură) în `legaturiBaza.ts`, ferestrele
  browserului și scrierea în `proiectLegat.ts` (la cerere; și judecata lui Ctrl+S, ca pornirea să nu crească). Probele:
  unitare 5, în browser 23, cu fișiere adevărate din OPFS în locul ferestrelor native (`cuFerestre`); otrăvurile 15 / 15
  și 53 / 53. Toate, din prima; controlul pe codul curat, 23 / 23. Pornirea +0,2 kB, totalul +2,8 kB. **De ținut minte:** o probă care apasă „Salvează” din panou sau
  „Deschide un fișier…” își alege drumul (șterge ferestrele browserului din pagină, ori le pune pe OPFS); voia de scriere
  se cere înaintea oricărei alte așteptări; un test care ascultă o tastă își pune ascultătorul înaintea ei. **Ce n-a
  intrat** (la cuvântul owner-ului): același fișier deschis a doua oară, un `.cvs2` lăsat pe planșă legat și el, semnul
  „nesalvat în fișier” în titlul filei, salvarea singură în fișier. **De făcut într-o felie mică:** Ctrl+S pregătește azi
  ambele arhive (cu și fără resurse, ca panoul); pe un proiect cu reliefuri mari ajunge una (`pregatesteFisier` cu felul
  cerut, iar fără resurse nici nu le mai citește). Urmează 15.C↑e (proiectele în cont): întâi ADR 0371, cu întrebările
  lui.
- 30.11: **ADR 0371 propus** (proiectele în cont și fluxul telefonului, felia 15.C↑e): copie în cont la cerere, cu
  versiuni, fără sincronizare; scheletul versiunii și resursele o singură dată pe cont; totul prin callable, cu
  capabilitatea `cloud`; pe telefon, „Proiectele mele” și „Trimite la mașină”. Șapte întrebări la owner (salvarea
  singură, spațiul, cine poate, ce rămâne la expirare, cine calculează pe telefon, drumul fișierelor, ce vede
  personalul). **Nicio felie nu pornește fără răspunsuri.**
- 30.11: **15.C↑d-2 gata** (pe `wip/15.C-proiecte-d2`, din `main` cu documentul v38): bifa din „Salvează ca fișier…” e
  „Fără imagini, reliefuri și modele 3D”, iar mesajele despre ce lipsește numesc și modelele 3D (linia „3D din modele”
  a pus rețelele în fișier în 20.1↑c-6). Doar texte și manualul. **De ținut minte:** un fel nou de resursă în `.cvs2`
  își cere locul și în textele acestea (`proiecte.fisier.fara`, `.marime-cu`, `.fara.nota`, `.lipsa`, `.adus.fara`,
  `.adus.lipsa`) și în manual.
