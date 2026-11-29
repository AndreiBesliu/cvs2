# ADR 0370: Proiectele: mai multe proiecte în browser, fișierul `.cvs2`, lista versiunilor

**Starea:** acceptat pe 29.11.2026, de owner, cu răspunsurile 1c, 2a, 3a, 4a (formularul întrebărilor, în sesiunea
principală: „Tot, cu bifă”; „În browser, fișier legat mai târziu”; „Coș de 30 de zile”; „Imediat după”). Propus în
aceeași zi de sesiunea principală, pe ramura `wip/15.C-proiecte` (felia 15.C↑, adusă din etapa 15). Linia a fost hotărâtă de owner pe 13.11 („Da la toate”, ADR 0250, „Completarea din 13.11”: „Mai multe proiecte,
fișierul `.cvs2`, lista versiunilor […] sunt o linie a depozitului”) și pornită pe 29.11 („ok, ridica plafonul la 1200 kB
si porneste cele patru si poti incepe 4.Proiectele”). Schița e tabla „Proiectele” a canvas-ului aranjamentelor.
**Întrebările și răspunsurile owner-ului sunt la capăt.**

## Problema

Browserul ține azi un singur proiect (`src/app/proiectLocal.ts`, felia 1.7): baza IndexedDB `cncvs2-proiecte`, magazinul
`versiuni`, cheia `[proiect, rev]`, unde `proiect` e o constantă, cu ultimele 20 de versiuni. Omul nu poate:

- ține două lucrări deodată: una nouă o acoperă pe cea veche (rămân doar versiunile ei, fără nicio listă);
- duce un proiect pe alt calculator, nici păstra o copie în afara browserului. Singurul fișier al proiectului e cel
  atașat unei raportări (15.B↑b);
- vedea versiunile păstrate și deschide una veche.

De la schiță încoace, documentul nu mai e tot proiectul: imaginile de pe foaie (ADR 0272) și dalele reliefului (ADR
0310) stau în browser, în bazele lor, iar documentul ține doar amprenta lor. Un fișier care ar purta doar documentul ar
pierde, pe alt calculator, imaginile și reliefurile.

## Decizia propusă

### 1. Proiectul și lista

- Un proiect are un **id** (`p` și 12 cifre hexa, la întâmplare), un **nume** dat de om, data creării și a ultimei
  schimbări. **Proiectul de azi rămâne exact unde e:** id-ul lui e `proiect`, constanta de până acum, deci cheile lui nu
  se mută.
- **Versiunile** rămân în `cncvs2-proiecte` / `versiuni`, cu cheia `[id, rev]` și valoarea text (JSON-ul canonic), câte
  20 pe proiect. **Baza nu-și schimbă versiunea**: o filă rămasă pe aplicația veche n-o poate bloca.
- **Lista** stă într-o bază nouă, `cncvs2-proiecte-lista` (magazinul `proiecte`: id, nume, creat, schimbat, foaia pe
  scurt, miniatura; magazinul `versiuni`: când a fost scrisă fiecare versiune și de ce acțiune). E doar un catalog: dacă
  lipsește sau e stricată, se reface din cheile versiunilor, cu numele „Proiect N”. Nimic din ea nu e cerut la pornire.
- **Miniatura** e un SVG mic al foii active, făcut la salvare, cel mult o dată la câteva secunde, în afara pornirii.

### 2. Proiectul deschis într-o filă

- O filă are deschis un proiect. La pornire, id-ul vine, în ordine, din adresa `#proiect=<id>`, din `sessionStorage`
  (fila își ține proiectul la reîncărcare), din `localStorage` (`cncvs2.proiect`: ultimul deschis în browser), altfel
  `proiect`. În pornire intră doar citirea aceasta.
- **Un singur scriitor pe proiect**, nu pe browser: blocarea Web Locks poartă id-ul (`cncvs2-proiect-scriitor` pentru
  `proiect`, ca azi; `cncvs2-proiect-scriitor:<id>` pentru celelalte). Două file pot lucra la două proiecte; a doua filă
  a aceluiași proiect doar citește, ca azi.
- **Schimbarea proiectului reîncarcă fila** pe proiectul ales (totul e salvat la fiecare schimbare; stiva de anulare,
  workerele și memoriile pornesc curate). Cu o lucrare pornită pe mașină din fila aceasta, schimbarea se refuză, cu
  motivul, și rămâne „Deschide în filă nouă”.

### 3. Fișierul `.cvs2`

Fișierul e o **arhivă ZIP** (scriitorul `src/io/scrieZip.ts`, cititorul `src/extensii/zip.ts`), cu:

- `cvs2.json`, manifestul: formatul (`cncvs2-proiect`), versiunea lui (1), versiunea aplicației, schema documentului,
  numele proiectului, data, lista resurselor (calea, felul, amprenta, mărimea);
- `document.json`: JSON-ul canonic, aceiași octeți pe care îi ține browserul;
- `resurse/…`: octeții pe care documentul îi ține doar ca amprentă (imaginile de pe foaie, dalele reliefului), fiecare
  sub amprenta lui SHA-256. **La salvare, bifa „Fără imagini și reliefuri” le lasă afară** (răspunsul 1c): fișierul
  iese mic, iar fereastra spune mărimea în ambele feluri și că, pe alt calculator, acelea vor lipsi;
- `miniatura.svg`.

**Deschiderea** trece documentul prin aceeași ușă ca proiectul salvat (ușa curentă, apoi migrările), verifică amprenta
fiecărei resurse și le pune în bazele lor, apoi adaugă proiectul în listă. Refuzurile au motiv: nu e o arhivă, lipsește
manifestul, formatul e mai nou, documentul e refuzat de ușă (cu motivul ei), o resursă are altă amprentă, fișierul e
prea mare. O resursă care lipsește din fișier nu oprește deschiderea: proiectul are stările de azi („lipsă din browser”).

**Se deschide și documentul simplu:** un fișier care e doar JSON-ul canonic (sau `.json.gz`, cum îl atașează
raportarea), ca echipa să poată deschide proiectul unui client din fila Tichete.

**Fonturile omului și „Frezele mele” nu intră în fișier:** contururile literelor și copia frezei stau deja în document.
Pe alt calculator, textul se vede și se taie la fel; se editează doar cu fontul instalat și acolo (ca azi).

### 4. Salvarea

Browserul rămâne locul proiectului: fiecare schimbare se salvează singură, ca azi. **„Salvează ca fișier…” descarcă o
copie** (`<nume>.cvs2`). **„Deschide un fișier…” aduce fișierul ca proiect nou în listă**, fără să acopere nimic (un
nume deja folosit primește „(2)”). Un `.cvs2` lăsat pe planșă se deschide la fel, după o întrebare.

### 5. Versiunile

Fila „Versiunile proiectului deschis”: revizia, când, ce acțiune a scris-o (din registrul de acțiuni, în limba de
acum), „cea de acum” și **„Deschide ca proiect nou”**. O versiune veche nu se pune niciodată peste proiect: se deschide
alături. Versiunile scrise înaintea acestei felii n-au dată și acțiune: se văd doar cu revizia.

### 6. Fereastra „Proiectele”

`src/app/Proiectele.tsx`, adusă la cerere, cu mesajele ei ca date (`mesaje/proiecte.json`). Se deschide din meniul
contului (rândul „Proiectele…”), din paletă (`vedere.proiecte`) și cu Ctrl+O; în Clasic, din Fișier › Deschide, când
vine Clasicul. Ca în schiță: cartonașele proiectelor (miniatura, numele, foaia, când, „deschis”), cu Deschide, „În filă
nouă”, Redenumește, Duplică, „Salvează ca fișier…”, Șterge…; alături, „Proiect nou” și „Din afara browserului”. Numele
proiectului deschis stă și în titlul filei browserului.

### 7. Resursele și curățarea

Curățarea de la pornire a imaginilor și a dalelor (`curataLaPornire`) citește azi doar versiunile proiectului `proiect`.
**Cu mai multe proiecte, trebuie să le citească pe toate**, altfel ar șterge imaginile și reliefurile celorlalte. De
aceea prima felie (a-1) schimbă întâi curățarea și depozitul, fără nicio interfață, și intră în `main` înaintea feliei
care lasă omul să facă al doilea proiect: o întoarcere cu o versiune a aplicației rămâne sigură.

### 8. Ștergerea

„Șterge…” mută proiectul în **„Proiecte șterse”** (răspunsul 3a): nu se mai vede în listă, dar versiunile și resursele
lui rămân. De acolo se poate readuce 30 de zile („Readu-l”) sau șterge de tot („Șterge de tot…”, cu confirmarea pe
numele lui). După 30 de zile pleacă singur, la curățarea de la pornire, cu versiunile lui; resursele pe care nu le mai
folosește niciun proiect pleacă la curățarea lor obișnuită. Un proiect deschis în altă filă nu se șterge („e deschis
în altă filă”).

## Feliile

| Felia | Ce aduce | Proba |
|---|---|---|
| 15.C↑a-1 | Depozitul pe proiecte: id-ul în chei, proiectul filei, blocarea și canalul pe proiect, curățarea care citește toate proiectele. Fără interfață. | unitare pe depozit (două proiecte, două file); proiectul de azi se deschide neschimbat, octet cu octet |
| 15.C↑a-2 | Lista și fereastra „Proiectele”: proiect nou, deschide, în filă nouă, redenumește; rândul din meniul contului, paleta, Ctrl+O; manualul. | e2e: două proiecte, fiecare cu desenul lui, după reîncărcare |
| 15.C↑a-3 | Numele proiectului în titlul filei; foaia activă pe proiect; proiectul filei neschimbat cu o lucrare pornită pe mașină. | e2e, cu mașina simulată pentru refuz |
| 15.C↑a-4 | „Duplică”; „Șterge” cu „Proiecte șterse” (coșul de 30 de zile, §8). | unitare (coșul pe hârtie), e2e |
| 15.C↑a-5 | Miniatura și foaia pe scurt, pe cartonașul fiecărui proiect. | e2e |
| 15.C↑b | Fișierul `.cvs2`: „Salvează ca fișier…”, „Deschide un fișier…”, lăsat pe planșă, cu resursele; documentul simplu și `.json.gz`. | oracol independent (Python: `zipfile`, `hashlib`) pe fișierul scris; dus-întors pe aceiași octeți ai documentului; un proiect cu imagine și relief, deschis într-un browser gol |
| 15.C↑c | Versiunile: lista, data, acțiunea, „Deschide ca proiect nou”. | e2e: o versiune veche deschisă alături, proiectul de acum neatins |
| 15.C↑d | Proiectul legat de un fișier, în Chrome și Edge: Ctrl+S scrie înapoi în fișierul din care a fost deschis (răspunsul 2a: „mai târziu”, după c). | — |
| 15.C↑e… | Proiectele în cont și fluxul telefonului, imediat după (răspunsul 4a), cu ADR 0371 și întrebările lor. | — |

**Mărimea, estimată:** pornirea +0,2…0,4 kB (doar id-ul proiectului filei); totalul +10…14 kB (fereastra, fișierul,
miniatura; mesajele sunt date). Documentul rămâne v32: nimic din proiect nu intră în schemă. Nimic pe server până la
15.C↑e.

## Ce am respins

- **Fișierul ca JSON simplu** (cum spunea schița din 13.11): mic și ușor de citit, dar fără imagini și reliefuri pe alt
  calculator. Rămâne citit la deschidere, nu și scris.
- **Baza `cncvs2-proiecte` la versiunea 2**, cu lista în ea: o filă deschisă pe aplicația veche ar bloca deschiderea
  bazei, iar fila nouă ar lucra doar în memorie.
- **Schimbarea proiectului fără reîncărcare:** stiva de anulare, workerele, memoriile de calcul și fereastra Mașina ar
  trebui toate golite corect; o reîncărcare o face sigur și durează sub o secundă.
- **O versiune veche pusă peste proiect („restaurare”):** ar acoperi lucrul de după ea. „Deschide ca proiect nou” nu
  acoperă nimic.
- **Fonturile și frezele în fișier:** documentul are deja ce îi trebuie ca să se vadă și să se taie la fel.

## Se redeschide dacă

- fișierele ies prea mari pentru a fi trimise (reliefuri de 4000²): atunci compresia sau salvarea fără resurse, la
  alegere;
- owner-ul vrea fișierul ca loc al proiectului, nu browserul (întrebarea 2, varianta c);
- două file ale aceluiași proiect trebuie să poată scrie pe rând („Scrie aici”, ADR 0250): o felie a depozitului.

## Întrebările pentru owner

1. **Ce conține fișierul `.cvs2`?**
   a) (recomandat) arhiva cu documentul și resursele lui (imaginile de pe foaie, reliefurile): se deschide întreg pe
   alt calculator; poate fi mare la reliefuri mari, iar fereastra spune mărimea înaintea salvării;
   b) doar documentul: mic, dar fără imagini și reliefuri pe alt calculator;
   c) arhiva, cu bifa „fără imagini și reliefuri” la salvare.
2. **Unde „trăiește” proiectul?**
   a) (recomandat) în browser, ca azi; fișierul e o copie pe care o salvezi când vrei; mai târziu, în Chrome și Edge,
   „legat de fișier”: Ctrl+S scrie înapoi în fișierul din care l-ai deschis (15.C↑d);
   b) doar a: fără legarea de fișier, nici mai târziu;
   c) în fișier: aplicația îți cere de la început unde îl salvează (merge doar în Chrome și Edge).
3. **Ce face „Șterge”?**
   a) (recomandat) îl mută în „Proiecte șterse”, de unde se poate readuce 30 de zile, apoi pleacă singur;
   b) îl șterge de tot, după confirmarea cu numele lui.
4. **Proiectele în cont** (lista din cont, pe orice calculator; apoi telefonul: „proiectele mele → Trimite la mașină”):
   a) (recomandat) imediat după feliile de mai sus, tot pe linia aceasta, cu ADR-ul și întrebările lor (cât spațiu, ce
   plan le are);
   b) mai târziu, odată cu facturarea;
   c) înaintea fișierului `.cvs2`.

**Răspunsurile owner-ului (29.11): 1c, 2a, 3a, 4a.** Fișierul e arhiva întreagă, cu bifa „Fără imagini și reliefuri”
la salvare; proiectul stă în browser, iar legarea de fișier vine mai târziu (15.C↑d); „Șterge” duce în coșul de 30 de
zile; proiectele în cont vin imediat după feliile a–c, cu ADR-ul lor.

## Implementarea (15.C↑a-1, 29.11.2026)

- **`src/app/proiectFila.ts`** (în pornire, pur): id-ul unui proiect (`proiect`, sau `p` și 12 cifre hexa mici), ancora
  `#proiect=<id>`, treptele (ancora, fila, browserul, altfel `proiect`), numele blocării și al canalului, citirea și
  ținerea de minte a proiectului filei (`proiectulFileiAcum`; cheia `cncvs2.proiect`, în `sessionStorage` și în
  `localStorage`). Un browser care refuză memoria nu oprește pornirea.
- **`src/app/proiectLocal.ts`:** `deschideProiect(id)`. Cheile `[id, rev]`, ultima versiune, cele 20 păstrate, conflictul
  de scriere, blocarea și canalul sunt toate ale proiectului. Baza rămâne la versiunea 1.
- **Curățarea resurselor** citește versiunile tuturor proiectelor (`citesteVersiunile`, în locul lui `texteVersiuni`),
  pe rând, cu un cursor: cu multe proiecte, toate textele deodată ar ține zeci de MB. Capcana din §7 e dovedită: pe
  aplicația dinainte, proba vede imaginea, harta și dala folosite doar de alt proiect șterse la zece secunde după
  pornire.
- **Fără interfață:** un al doilea proiect se deschide deocamdată doar din adresă (`#proiect=<id>`). Lista, fereastra și
  miniatura vin în 15.C↑a-2.

**Abaterea de la tabelul feliilor.** „Unitare pe depozit (două proiecte, două file)” nu se pot scrie: Node n-are
IndexedDB și Web Locks, iar proiectul nu ține un înlocuitor al lor. Unitare sunt regulile pure (9 probe). Depozitul e
probat în browser (`test/e2e/proiecte.depozit.spec.ts`, 6 probe): două proiecte scrise deodată din două file; fila își
ține proiectul la reîncărcare, iar o filă nouă îl deschide pe ultimul; a doua filă a aceluiași proiect doar citește, îi
primește versiunile și preia scrierea, fără să atingă fila altui proiect; ultimele 20 de versiuni se țin pe proiect; o
ancoră care nu e un id nu deschide și nu creează nimic; curățarea. „Proiectul de azi se deschide neschimbat” îl țin
probele de până acum (`proiect.spec.ts`, cu cheile `['proiect', rev]`), neatinse.

**De știut pentru 15.C↑a-2:**

- ancora se citește o singură dată, la pornire. Aplicația o schimbă pentru altele (`#biblioteca`, `#primeste-lucrare`),
  iar fila rămâne pe proiectul ei prin `sessionStorage`. Schimbarea proiectului din fereastră scrie proiectul filei și
  reîncarcă;
- foaia activă e ținută în browser sub o singură cheie (`cncvs2.foaia`), pentru toate proiectele. Un id necunoscut dă
  prima foaie, deci nu strică nimic, dar cu al doilea proiect cheia trebuie să poarte id-ul lui;
- un singur canal pentru toate proiectele ar fi arătat la fel (fila care citește își recitește doar proiectul ei);
  canalul pe proiect scutește citirile în plus. De aceea n-are otravă.

**Mărimea:** pornirea 112,1 → 112,4 kB (cu ușa și cu Atelierul 117,9 → 118,2 / 125), totalul 967,5 → 967,8 / 1 200.
**Otrăvurile:** `test/otravuri/15.Ca1.py`, 32 / 32 din prima (20 pe hârtie, 12 în browser).

## Implementarea (15.C↑a-2, 29.11.2026)

- **Lista** e un catalog într-o bază a ei (`cncvs2-proiecte-lista`, `src/app/proiecteBaza.ts`): o înregistrare pe
  proiect (id-ul, numele, când a fost făcut, când a fost salvat ultima oară). Se reface din cheile versiunilor: un
  proiect cu versiuni, dar fără înregistrare, primește „Proiect N” și se scrie în listă, ca numele să nu se schimbe de
  la o deschidere la alta. Proiectul deschis în filă stă în listă și înaintea primei lui salvări. Regulile pure (numele,
  „(2)”, „Proiect N”, id-ul nou, ordinea) sunt în `src/app/proiecteLista.ts`.
- **Fereastra** (`src/app/Proiectele.tsx`, la cerere, cu mesajele ei, `mesaje/proiecte.json`): din meniul contului
  („Proiectele…”, înaintea frezelor), din paletă (`vedere.proiecte`, de oriunde) și cu Ctrl+O. Cartonașul fiecărui
  proiect: numele, „deschis aici”, când a fost schimbat sau făcut; „Deschide” (pe cel deschis aici, „Înapoi la el”, care
  doar închide fereastra), „În filă nouă”, „Redenumește”. Alături, „Proiect nou”, cu numele propus.
- **Schimbarea proiectului** așteaptă ultima salvare pornită, apoi pune proiectul în adresă (`#proiect=<id>`), îl ține
  minte în filă și în browser și reîncarcă. Adresa urmează proiectul: o filă deschisă cu ancoră nu se întoarce pe cel
  vechi.
- **Ordinea:** întâi proiectul atins cel mai de curând (salvat, altfel abia făcut). Aplicația îi spune listei fiecare
  salvare (`noteazaSalvarea`, adusă la cerere după prima salvare, o singură tranzacție).
- **Manualul:** capitolul „Proiectele”, în ambele limbi; Ctrl+O în tabelul scurtăturilor.

**Împărțită față de tabelul de la început:** titlul filei și refuzul schimbării cu o lucrare pornită pe mașină au
trecut în 15.C↑a-3; „Duplică” și coșul, în 15.C↑a-4; miniatura, în 15.C↑a-5.

**Abaterea de la §4:** un nume deja folosit primește „(2)” fără deosebire de majuscule și diacritice („raft” și „Raft”
s-ar confunda în listă), iar copia unei copii nu adună paranteze („Raft (2)” dă „Raft (3)”).

**Mărimea:** pornirea 112,4 → 112,6 kB (acțiunea, tasta, legăturile din `App`; cu ușa și cu Atelierul 118,2 → 118,4 /
125), totalul 967,8 → 971,8 / 1 200. **Otrăvurile:** `test/otravuri/15.Ca2.py`, 50 / 50 (26 pe hârtie și 23 în browser din prima; numele lung care nu se rupe scăpase, fiindcă proba telefonului nu vedea un text ieșit din cutia lui: prinsă după întărirea probei).

## Implementarea (15.C↑a-3, 29.11.2026)

- **Titlul filei** poartă numele proiectului, după părțile lucrărilor („45 % · Raft · CNC Vector Studio”;
  `titluFila.ts`, sursa `proiect`). Aplicația îl citește din listă după prima randare (`puneTitlulProiectului`, adus la
  cerere), iar fereastra îl schimbă pe loc la redenumirea proiectului filei.
- **Foaia activă se ține pe proiect** (`cheieFoaie`, `foaiaActiva.ts`): proiectul de până acum sub cheia veche
  (`cncvs2.foaia`), fiecare alt proiect sub `cncvs2.foaia:<id>`. Foile au aceleași id-uri în proiecte diferite (f1,
  f2…), deci o singură cheie le-ar fi amestecat.
- **Cu o lucrare pornită pe mașină din filă** (`lucrarePornita`), fereastra spune sus de ce și oprește „Deschide” (pe
  alt proiect) și „Creează și deschide”, cu motivul în sfat; „Înapoi la el”, „Redenumește” și „În filă nouă” rămân.
  Reîncărcarea ar fi oprit lucrarea; până acum o oprea doar întrebarea browserului (ADR 0132).

**Probele:** unitară 1 (cheia foii, pe proiect), în browser 3 (`proiecte.spec.ts`: titlul la pornire, după redenumire și
pe alt proiect; lucrarea pornită pe mașina simulată; foaia activă a fiecărui proiect, și după reîncărcare). Cele șase
probe care citeau titlul filei (`fereastra.spec.ts`, `imprimanta.spec.ts`) cer acum și numele proiectului.

**Mărimea:** pornirea 112,6 → 112,7 kB (cu ușa și cu Atelierul 118,4 → 118,5 / 125), totalul 971,8 → 972,2 / 1 200.
**Otrăvurile:** `test/otravuri/15.Ca3.py`, 18 / 18 (4 pe hârtie și 13 în browser din prima; motivul lucrării spus și fără lucrare scăpase, fiindcă proba nu cerea butoanele fără sfat cât nu e nicio lucrare: prinsă după întărirea probei).

## Implementarea (15.C↑a-4, 29.11.2026)

- **„Duplică”** (`duplica`, `proiecteBaza.ts`): copia ia ultima versiune a proiectului, cu numărul ei, sub un id nou, și
  numele lui cu „(2)”. Pentru proiectul filei, fereastra așteaptă întâi salvarea în curs. Imaginile și dalele
  reliefului nu se copiază: stau în browser după amprentă, deci copia le folosește pe aceleași.
- **„Șterge”** mută proiectul în **„Proiecte șterse”**: înregistrarea lui din listă primește clipa ștergerii (`sters`),
  iar versiunile și resursele rămân. Fereastra spune sub listă unde a ajuns proiectul. Secțiunea „Proiecte șterse (N)”
  apare sub listă doar când are ceva, strânsă; fiecare rând spune câte zile mai poate fi readus.
- **„Readu-l”** îl pune înapoi în listă; un nume luat între timp primește „(2)”. **„Șterge de tot…”** întreabă pe rând
  („Ștergi de tot „…”? Nu se mai poate readuce.”), apoi șterge versiunile și înregistrarea.
- **Un proiect deschis nu se șterge.** Cel al filei are „Șterge” oprit, cu motivul în sfat. Pentru unul deschis în altă
  filă, fereastra spune să fie închis acolo (`eDeschis`: blocarea de scriitor a proiectului, citită cu Web Locks).
- **După 30 de zile** (`ZILE_COS`), proiectul pleacă singur la curățarea de la pornire (`golesteCosul`), înaintea
  curățării imaginilor și a reliefurilor, care le ia apoi pe cele rămase fără proiect.
- **Numele** sunt singure doar printre proiectele din listă (`active`): numele unui proiect șters e liber la
  redenumire, la un proiect nou și în numele propus.

**Abaterile de la §8.** „Șterge” nu întreabă și nu are „…”: proiectul se poate readuce, iar întrebarea ar fi un pas în
plus la fiecare ștergere. Confirmarea de la „Șterge de tot…” e o întrebare pe rând, cu numele proiectului în ea, nu
numele scris de om. Amândouă se pot întoarce la cuvântul owner-ului.

**Găsite la alegerea otrăvurilor și reparate în felie**, cu probele scrise întâi:

- Proiectul șters rămânea „ultimul deschis în browser” (`cncvs2.proiect`, în `localStorage`), deci o filă nouă s-ar fi
  deschis chiar pe el. Acum `sterge` trece „ultimul deschis” pe proiectul filei din care s-a șters.
- Un proiect din „Proiecte șterse”, deschis din adresa lui (un semn de carte, o filă readusă de browser), rămânea
  șters, cu fila pe el. Acum se întoarce în listă la pornirea filei (`puneTitlulProiectului`, prin `readu`): un proiect
  în care se lucrează nu e șters.

**Probele:** unitare 5 (`proiecte.lista.test.ts`: înregistrarea unui proiect șters, lista fără cele șterse, zilele
rămase, ce pleacă după 30 de zile, lista refăcută din versiuni), în browser 9 (`proiecte.spec.ts`: copia, cu ultima
versiune; ștergerea și readucerea; „Șterge de tot…”; proiectul deschis aici și în altă filă; cele 30 de zile, cu
ceasul bazei dat înapoi; „ultimul deschis”, mutat și nemutat; numele liber; proiectul șters deschis din adresă). Proba de pe telefon
măsoară și „Proiecte șterse”, cu întrebarea la vedere.

**Mărimea:** pornirea neschimbată (112,7 kB; cu ușa și cu Atelierul 118,5 / 125), totalul 972,7 → 973,8 / 1 200 (măsurat pe ramură, cu 16.A↑f-6 adusă din `main`).
**Otrăvurile:** `test/otravuri/15.Ca4.py`, 50 / 50 (13 pe hârtie și 36 în browser din prima; „orice ștergere mută «ultimul deschis»” scăpase, fiindcă în probă ultimul deschis era chiar proiectul filei: prinsă după ce proba a primit un al treilea proiect).

## Implementarea (15.C↑a-5, 29.11.2026)

- **Miniatura** (`src/app/miniatura.ts`, pură) e desenul foii active, ca SVG: `scrieSvg` peste `vectoriFoaie`, ca în
  raportul foilor, cu pagina cât foaia și linia groasă cât a 150-a parte din latura ei mare. Un relief apare ca
  chenarul lui. Un desen de peste `MINIATURA_MAXIMA` (100 000 de caractere) se arată pe cutii, câte una de formă; dacă
  nici așa nu încape, rămâne doar foaia.
- **Foaia pe scurt** (`FoaiePeScurt`): id-ul foii, numele scris de om, locul ei, mărimea, piesele de pe ea și câte foi
  are proiectul.
- Amândouă stau în înregistrarea proiectului din listă (`foaie`, `miniatura`), judecate de `esteProiectListat`.
- **Când se fac:** la 3 secunde după ultima salvare (`dupaSalvare`), din documentul și foaia activă ale salvării
  aceleia; și la deschiderea ferestrei, pentru proiectul filei, dacă fila îl scrie. Înregistrarea se schimbă într-o
  singură tranzacție (`tineMiniatura`), ca o salvare, o redenumire sau o ștergere venite între timp să nu se piardă.
- **Cartonașul** arată desenul ca imagine (`<img>` cu adresă `data:`, deci nimic din el nu rulează), pe „hârtie” albă
  în ambele teme, și rândul foii: „Foaia 1 · 300 × 200 × 18 mm · 2 piese”, cu „· N foi” când proiectul are mai multe.
  Un proiect fără desen ținut (nedeschis de când există miniatura) are locul gol. La fel, în „Proiecte șterse”.
- „Duplică” copiază foaia pe scurt și desenul; „Readu-l” le păstrează.

**Precizări față de §1.** „Cel mult o dată la câteva secunde” e o așteptare de 3 secunde după ultima salvare: cât omul
desenează, nu se lucrează nimic în plus. Imaginile de pe foaie (ADR 0272) și cotele nu intră în miniatură.

**Găsit în trecere și reparat, cu proba întâi:** la deschiderea ferestrei, focusul cădea pe primul proiect din listă, nu
pe cel al filei (selectorul din a-2 nu nimerea niciodată). Se vedea doar când proiectul filei nu era primul.

**Probele:** unitare 6 (`proiecte.miniatura.test.ts`: foaia pe scurt, desenul pe hârtie, relieful, cele trei trepte ale
mărimii, înregistrarea), în browser 6 noi (`proiecte.spec.ts`: cartonașul cu desenul și rândul foii; browserul proaspăt,
înaintea oricărei salvări; foaia activă a unui proiect cu două foi; desenul ținut singur după salvare; focusul; locul gol
al unui proiect mai vechi); probele copiei, ale
readucerii și cea de pe telefon cer și desenul.

**Mărimea:** pornirea neschimbată (112,7 kB; cu ușa și cu Atelierul 118,5 / 125), totalul 973,8 → 975,2 / 1 200.
**Otrăvurile:** `test/otravuri/15.Ca5.py`, 49 / 50 (26 pe hârtie și 23 în browser, toate din prima); a cincizecea, practic echivalentă: fără rândul care pune proiectul filei în listă înaintea desenului, cartonașul lui tot are desen, fiindcă proiectul intră în listă la pornire, prin titlul filei (a-3); rândul apără doar o fereastră deschisă înaintea aceleia.

## Implementarea (15.C↑b, 29.11.2026)

Pe `wip/15.C-proiecte-b`, din `main`, în trei pași: b-1 (formatul), b-2 (fereastra), b-3 (documentul simplu).

- **Formatul (b-1), pur:** `src/app/fisierCvs2.ts`. `scrieCvs2` scrie arhiva: `cvs2.json` (manifestul, ca JSON canonic),
  `document.json` (chiar octeții ținuți de browser), `miniatura.svg` (dacă e), apoi resursele în ordinea căilor:
  `resurse/imagini/<amprenta>`, `resurse/relief/harti/<amprenta>.json`, `resurse/relief/dale/<amprenta>`. Intrările sunt
  stocate, cu data fixă, deci aceleași intrări dau aceiași octeți; o resursă dată de două ori intră o dată. `citesteCvs2`
  verifică forma manifestului, calea fiecărei resurse (chiar cea a felului și a amprentei ei: manifestul nu poate trimite
  în afara dosarului) și amprenta octeților; refuzurile: `nu-e-arhiva`, `prea-mare`, `fara-manifest`, `manifest`,
  `mai-nou` (cu versiunea), `fara-document`, `amprenta` (cu calea). O resursă care lipsește din arhivă e numită în `lipsa`
  și nu oprește deschiderea. Limitele: 50 000 de intrări, 128 MB o intrare, 1 GB toate.
- **Rândul unei imagini din manifest are și tipul fișierului și mărimea în pixeli** (cum o ține baza imaginilor): fără
  ele, imaginea nu s-ar putea pune la loc în browser.
- **Fereastra (b-2):** pe fiecare proiect, **Salvează ca fișier…** deschide un panou sub listă cu mărimea în ambele feluri
  și bifa **Fără imagini și reliefuri** (doar când proiectul are resurse); „Salvează” descarcă `<nume>.cvs2` (numele
  proiectului, cu diacritice, fără semnele oprite de sistemul de fișiere). Pentru proiectul filei, întâi salvarea lui.
  **Deschide un fișier…** (lângă „Proiect nou”) aduce fișierul ca proiect nou: întâi arhiva și ușa documentului (aceeași ca
  a proiectului salvat, `documentDinText`; un refuz nu scrie nimic), apoi resursele în bazele lor (`cncvs2-imagini`,
  `cncvs2-relief`; ce e deja păstrat rămâne), apoi proiectul în listă, cu textul din fișier ca primă versiune, sub revizia
  lui, și cu desenul primei foi pe cartonaș. Un document de schemă mai veche rămâne cum e în fișier: îl migrează
  deschiderea proiectului, ca pe orice proiect salvat de o versiune mai veche. Fiecare refuz își spune motivul.
- **Lăsat pe planșă:** un `.cvs2` nu pornește importul de vectori; deschide fereastra cu întrebarea „Aduci … în listă, ca
  proiect nou?” („Adu-l”, „Renunță”). În pornire intră doar recunoașterea extensiei și fișierul ținut până la întrebare.
- **Documentul simplu (b-3):** un `.json` (JSON-ul canonic) sau un `.json.gz` (cum îl atașează o raportare) se deschide
  la fel, ca proiect nou, cu numele fișierului, fără resurse. Felul se alege după primii octeți (`felFisier`: „PK”, gzip,
  text), nu după nume; un gzip stricat sau un text care nu e un obiect JSON e „nu e un fișier de proiect”.
- **Oracolul independent** (`test/oracles-py/cvs2_fisier.py`: `zipfile`, `hashlib`, `json`, nimic din `src/`), pas în jobul
  `oracol-export2d` al rapidului: recitește trei fișiere scrise de aplicație (`scripts/cvs2-corpus.ts`) și le compară cu
  descrierea de pe hârtie (intrările stocate, data fixă, ordinea, manifestul canonic, documentul, fiecare resursă sub
  amprenta ei); apoi scrie el trei fișiere (comprimate, cu altă ordine a intrărilor și cu manifestul cu spații), pe care
  le deschide cititorul aplicației: unul bun, unul cu dala stricată (refuzat cu `amprenta`), unul fără dală (deschis, cu
  dala în `lipsa`). Controalele oracolului, de mână: manifestul necanonic (prins de Python) și amprenta neverificată
  (prinsă de `--verifica`).
- **Ce n-a intrat:** fișierul nu poartă versiunile mai vechi ale proiectului (doar ultima) și nici „Frezele mele” sau
  fonturile (ADR 0370 §3). Proiectul legat de un fișier (Ctrl+S scrie înapoi) e felia 15.C↑d.
- **Găsit pe drum:** un browser pornit fără UTF-8 (containerul de lucru) descarcă fișierul cu numele „download” când
  numele are diacritice; pe un calculator obișnuit numele rămâne. Regula numelui are proba ei unitară, iar proba din
  browser folosește un nume fără diacritice.
- **Cifrele:** unitare 14 (`fisierCvs2.test.ts`), în browser 7 (`proiecte.fisier.spec.ts`: salvarea cu relieful și bifa;
  deschiderea într-un browser gol; fișierul fără resurse; refuzurile; imaginea în ambele sensuri; lăsat pe planșă;
  documentul simplu și comprimat). Otrăvurile: `15.C-b1.py` 30 / 30; `15.C-b2.py` 25 / 26 (la prima rulare, 17 din 22: una era
  echivalentă cum era scrisă și a fost făcută adevărată; trei au scăpat fiindcă probele verificau „nimic lipsă” înainte ca
  relieful să se încarce și pierdeau eroarea la redeschiderea ferestrei, deci probele cer acum harta și dalele în baza
  browserului și țin fereastra deschisă; a cincea, salvarea neașteptată înaintea fișierului, e practic echivalentă:
  salvarea ține câteva milisecunde); `15.C-b3.py` 11 / 11 (unitare 6, în browser 5).
  Mărimea: pornirea +0,2 kB (113,0; cu ușa și cu Atelierul 118,8 / 125), totalul +4,1 kB (985,7 / 1 200).

## Implementarea (15.C↑c, 29.11.2026)

Pe `wip/15.C-proiecte-c`, peste 15.C↑b.

- **Nota unei versiuni:** la fiecare salvare a proiectului filei, lista proiectelor își scrie, în magazinul `versiuni` al
  bazei ei (făcut din a-2 pentru asta), sub cheia `[id, rev]`, **când** a fost scrisă versiunea și **ce acțiune** a
  scris-o (`{ la, actiune }`), în aceeași tranzacție în care ține minte clipa salvării (`noteazaSalvarea`). Notele se țin
  cât versiunile: din cele mai vechi decât ultimele 20, toate pleacă. Baza versiunilor (`cncvs2-proiecte`) nu se atinge.
- **Acțiunea** e cea în timpul căreia s-a scris documentul: registrul spune ce acțiune rulează acum (`actiuneInCurs`,
  `src/ui/actiuni.ts`; cea dinăuntru, dacă una rulează alta), iar aplicația o ține minte în clipa în care scrie istoricul
  (`actiuneScrisa`). Nu e „ultima acțiune rulată”: o acțiune a vederii, rulată după, n-ar trebui să ajungă pe versiune.
  Un document scris în afara oricărei acțiuni are nota fără acțiune. Se ține id-ul acțiunii; numele ei îl dă fereastra,
  din registre, în limba de acum (o acțiune pe care registrul n-o mai are nu se arată).
- **Cine așteaptă salvarea așteaptă și nota ei** (`salvare.current` e salvarea urmată de notă): fereastra citește lista
  versiunilor abia după ele.
- **Fereastra:** pe proiectul deschis în filă, butonul **Versiunile** deschide, sub listă, panoul „Versiunile proiectului
  „…””: versiunile păstrate, cea mai nouă sus, cu semnul „cea de acum”; pe fiecare, „Versiunea N”, clipa (cu secunde) și
  acțiunea. **Deschide ca proiect nou** (pe toate, în afară de cea de acum) aduce versiunea în listă ca
  „<nume> (versiunea N)” (`numeIncaput`: numele se scurtează, sufixul rămâne; un nume folosit primește „(2)”), prin ușa
  proiectului salvat (`deschideVersiunea`, în `proiectFisier.ts`: `documentDinText`, apoi `proiectDinDocument`).
  Proiectul filei nu se atinge. Refuzurile își spun motivul: versiunea nu mai e păstrată; documentul ei nu trece de ușă.
- **O versiune fără notă** (scrisă înaintea feliei) sau cu nota stricată se vede doar cu numărul ei și se poate deschide
  la fel. Un proiect fără nicio versiune o spune.
- **Un proiect șters de tot** își ia și notele (din a-4; acum cu proba ei).
- **Ce n-a intrat:** versiunile altui proiect decât cel deschis în filă (se deschide întâi proiectul); copia unui proiect
  („Duplică”) și proiectul adus dintr-un fișier sau dintr-o versiune pornesc fără note; versiunile numite de om.
- **Reparat pe drum:** panoul „Salvează ca fișier…” (b-2) n-avea chenar (`var(--margine)`, o culoare care nu există).
- **Cifrele:** unitare 7 (`proiecte.versiuni.test.ts`), în browser 10 (`proiecte.versiuni.spec.ts`: lista cu clipa și
  acțiunea; o versiune veche deschisă alături, cu bazele comparate octet cu octet; versiunea fără notă și proiectul gol;
  refuzurile; notele ținute cât versiunile; proiectul șters de tot; engleza; telefonul la 390, 360 și 320 px, cu fontul
  lat). Otrăvurile: `15.C-c.py` 41 / 41 (unitare 18, în browser 23; la prima rulare 40: a doua apăsare pe „Versiunile”, care redeschidea panoul, scăpa fiindcă proba prindea clipa în care era închis; proba cere acum să rămână închis). Mărimea: pornirea +0,1 kB (113,0; cu ușa și cu Atelierul 118,9 / 125),
  totalul +1,0 kB (986,7 / 1 200).

## Implementarea (15.C↑d, 30.11.2026)

Pe `wip/15.C-proiecte-d`, din `main` (`bad9e41e`). Răspunsul 2a al owner-ului: proiectul stă în browser, iar mai târziu,
în Chrome și Edge, „legat de fișier”: Ctrl+S scrie înapoi în fișierul din care a fost deschis. Alegerile de mai jos sunt
ale sesiunii principale, cu recomandarea aplicată; rămân la owner.

- **Legătura** e între un proiect și un fișier `.cvs2` de pe disc: mânerul fișierului (`FileSystemFileHandle`, File System
  Access), numele lui, felul în care a fost scris (cu sau fără imagini și reliefuri) și ce a lăsat ultima noastră scriere
  sau citire: versiunea proiectului, clipa modificării și mărimea fișierului. Regulile pure sunt în
  `src/app/legaturaFisier.ts`. Legăturile stau într-o bază a lor, `cncvs2-proiecte-fisiere` (`src/app/legaturiBaza.ts`),
  făcută abia la prima legătură: un magazin nou în baza listei ar fi cerut versiunea 2 a ei, pe care o filă rămasă pe
  aplicația veche ar fi blocat-o.
- **Cum se leagă.** Unde browserul are ferestrele lui de fișiere (Chrome, Edge), „Salvează ca fișier…” deschide fereastra
  de salvare (omul alege unde), scrie arhiva acolo și leagă proiectul de fișierul ales; „Deschide un fișier…” deschide
  fereastra de deschidere, iar proiectul adus dintr-o arhivă `.cvs2` rămâne legat de ea. Un document simplu (`.json`,
  `.json.gz`) se aduce, dar nu se leagă: Ctrl+S i-ar schimba felul. Unde ferestrele lipsesc (Firefox, Safari), totul rămâne
  ca în 15.C↑b: fișierul se descarcă și se alege din câmpul paginii, fără legătură.
- **Ctrl+S** e acțiunea `vedere.salveaza-fisier` („Salvează în fișier”; și în paletă; merge din orice fereastră). Pe
  proiectul filei, legat: cere întâi voia de scriere a browserului (cât gestul omului e proaspăt), așteaptă salvarea
  proiectului, face arhiva din ultima versiune și o scrie în fișier, cu bifa de la ultima scriere; bara de jos spune
  „Salvat în „…”” până la schimbarea următoare a documentului. Nelegat (sau fără nimic desenat): se deschide „Proiectele”,
  cu panoul „Salvează ca fișier…” al proiectului filei.
- **Fișierul schimbat pe disc nu se acoperă pe tăcute.** Înaintea scrierii, clipa modificării și mărimea fișierului se
  compară cu cele lăsate de ultima noastră scriere sau citire. Dacă diferă (alt program, alt calculator prin Drive),
  Ctrl+S nu scrie: fereastra întreabă, cu „Scrie peste” și „Renunță” (focusul pe „Renunță”). Un fișier care nu mai e pe
  disc se scrie din nou, fără întrebare: n-are ce acoperi.
- **Voia de scriere.** Browserul o ține pe sesiune; după o reîncărcare o cere din nou, la primul Ctrl+S. Refuzată, nimic
  nu se scrie, iar bara de jos spune ce e de făcut.
- **Fereastra.** Cartonașul unui proiect legat spune fișierul și dacă e la zi sau proiectul are schimbări mai noi (pentru
  proiectul filei, față de documentul de acum; pentru celelalte, față de ultima versiune păstrată), cu **Dezleagă**
  (fișierul rămâne pe disc). Panoul unui proiect legat are **Salvează în „…”** (cu bifa de acum, care devine cea a
  legăturii) și **Salvează ca alt fișier…** (legătura trece la fișierul nou). Omul care închide fereastra browserului
  fără să aleagă nu vede nicio eroare.
- **Ce nu e legat:** copia unui proiect („Duplică”) și o versiune veche deschisă alături (ar scrie peste fișierul
  celuilalt). Un proiect mutat în „Proiecte șterse” își ține legătura; șters de tot, o pierde (`stergeDeTot`); fișierul
  rămâne pe disc.
- **Ce n-a intrat** (o felie următoare, la cuvântul owner-ului): același fișier deschis a doua oară (azi vine ca proiect
  nou, legat și el: ultimul care scrie câștigă, dar celălalt e întrebat, fiindcă fișierul s-a schimbat pe disc); legarea
  unui `.cvs2` lăsat pe planșă; semnul „are schimbări nesalvate în fișier” în titlul filei; salvarea singură în fișier, la
  fiecare schimbare.
- **Ctrl+S și dintr-un câmp.** Celelalte taste ale aplicației rămân ale câmpului în care scrie omul; Ctrl+S salvează și
  de acolo, altfel browserul ar deschide „Salvează pagina”.
- **Pornirea.** Judecata lui Ctrl+S și textele ei stau în bucata la cerere (`laCtrlS`, în `proiectLegat.ts`): în pornire
  rămân acțiunea, tasta și starea mesajului din bara de jos (+0,2 kB; întâi fuseseră +0,5).
- **Cifrele:** unitare 5 (`proiecte.legatura.test.ts`), în browser 23 (`proiecte.legat.spec.ts`, cu fișiere adevărate din
  sistemul de fișiere privat al originii, OPFS, în locul ferestrelor native: salvarea și Ctrl+S; reîncărcarea și
  proiectul legat văzut din alt proiect; fișierul deschis și legat; proiectul nelegat; fișierul schimbat pe disc, la
  Ctrl+S și din panou; fișierul șters; voia cerută doar când lipsește și refuzul ei; „Dezleagă”; panoul proiectului
  legat; bifa „Fără imagini și reliefuri” ținută de legătură; o legătură stricată din bază; fereastra închisă fără
  alegere; documentul simplu; proiectul șters de tot; browserul fără ferestre; fereastra Mașina; un câmp al panoului;
  paleta; engleza; telefonul la 390, 360 și 320 px, cu fontul lat). `proiecte.fisier.spec.ts` (15.C↑b) ia acum drumul
  fără ferestre, și în Edge.

