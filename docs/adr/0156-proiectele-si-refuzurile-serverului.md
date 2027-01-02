# ADR 0156: Curățarea proiectelor din cont, partea urcată, regula tichetelor și codurile refuzurilor

**Starea:** acceptat pe 26.12.2026. Felia 3.Bw, a șaptea din auditul din 21.12 (`docs/linii/audit-21-12.md`, „Proiectele în
cont și tichetele”), aprobată de owner. **Continuă:** ADR 0371 (proiectele în cont), ADR 0116 (tichetele), ADR 0400
(abonamentele). **Documentul:** neschimbat. **Mașina:** nimic.

## Problema

1. **Curățarea de noapte putea șterge un fișier pe care o salvare tocmai îl folosea.** `incepe` verifica ce fișiere are contul
   înainte de tranzacție, iar numărul urcărilor, care oprește curățarea, creștea abia la capăt. Un lot al curățării căzut
   între cele două lăsa o versiune care numește un fișier șters: „Adu aici” cădea pe alt calculator.
2. **Un fișier dintr-o singură parte se verifica mai puțin decât spune ADR 0371.** `trimite` judeca doar amprenta octeților
   primiți, fără să-i lege de lista salvării, iar `incheie` cerea doar ca partea să existe. Un fișier declarat de 1 octet cu
   amprenta unuia mare intra în cont socotit la 1 octet (spațiul de două ori peste plafon pe urcare) și nu se mai putea
   coborî; unul declarat într-o parte, trimis ca prima parte a unuia în două, intra cu conținut necontrolat.
3. **Regula tichetelor dădea autorului documentul întreg.** Editorul nu citește Firestore (ADR 0116, 15.B↑a), iar callable-ul
   `mele` nu spune cine din echipă a răspuns; documentul din Firestore o spune (`de`, `deEmail`).
4. **Refuzurile serverului ajungeau în română și în interfața în engleză** (proiectele și abonamentul).

## Decizia

1. **Numărul urcărilor crește de două ori:** în prima tranzacție a lui `incepe`, înaintea verificării fișierelor, și la punerea
   urcării, ca până acum. **Un refuz de dinaintea primei creșteri nu îl atinge** (3.Bw-7; unul de la punerea urcării, sub
   concurență, poate veni după ea): dreptul, versiunea, rata și plafonul proiectelor se
   judecă în aceeași tranzacție, înaintea creșterii, iar spațiul, când versiunea întreagă n-ar mai încăpea, după o privire
   la ce lipsește din cont. Altfel cereri refuzate la rând ar ține curățarea contului oprită, iar părțile urcărilor părăsite
   ar rămâne în Storage, în afara spațiului socotit. **`incheie` mai cere o dată** fișierele pe care urcarea le-a găsit în cont (toate cele numite, afară
   de cele de urcat) și, dacă lipsește vreunul, refuză (`aborted`); salvarea se pornește din nou și îl urcă. Cât urcarea e
   valabilă, curățarea o vede și nu mai atinge fișierele ei, deci reverificarea închide fereastra rămasă. O urcare care
   expiră chiar în timpul curățării e însă scoasă de ea, așa că loturile lui `incheie` citesc urcarea în tranzacția lor și nu
   mai pun fișiere dacă nu mai există: altfel rămâneau documente fără părți, pe care o salvare viitoare le-ar fi crezut în cont.
2. **`trimite` primește doar părți ale fișierelor lipsă din lista salvării, cu mărimea declarată la `incepe`** (citește lista
   din Storage). Cu mărimea și amprenta legate, verificarea unui fișier dintr-o parte e cea din ADR 0371. **O parte nu se
   mai rescrie de cum pornește `incheie`** (3.Bw-7): urcarea e marcată (`incheiere`), iar `trimite` o refuză; cât o parte se
   mai scrie, încheierea refuză. Fiecare `trimite` își pune un marcaj al lui (`scrieri.{id}`, cu clipa lui), ales înaintea
   tranzacției, și îl scoate după scriere (3.Bw-8): o tranzacție reîncercată de SDK pune același marcaj, iar unul rămas de la
   o funcție moartă expiră după 10 minute (termenul funcției e 300 s). Un contor nu ținea nici una, nici alta, iar urcarea
   rămânea blocată o zi. Altfel o parte trimisă în timpul verificării lăsa o versiune cu octeți care nu
   mai au amprenta lor. Emulatorul Storage nu respectă precondițiile de generație, de aceea marcajul stă în Firestore.
3. **`tichete/{id}` și poza lui le citesc doar `tichete.citeste`, `tichete.raspunde` și owner-ul.** Autorul le primește prin
   callable.
4. **Un cont are cel mult 3 urcări deschise** (`URCARI_DESCHISE`, 3.Bw-8). Spațiul se judeca doar față de fișierele încheiate,
   deci urcările neîncheiate (valabile 24 h, 60 pe oră) puteau ține ~1 440 × ~500 MB ≈ 700 GB pe cont, și pe planul gratuit,
   iar curățarea, oprită noapte de noapte cu `incepe` reușite, nu le mai scotea. Acum `incepe` scoate, în tranzacția lui, pe
   cele expirate și, peste plafon, întâi pe cele moarte (încheiere căzută de peste 10 minute), apoi pe cele mai vechi, cu
   părțile și lista lor (fără ale fișierelor puse deja în cont din ele). O salvare din alt browser scoasă așa cade cu
   „pornește din nou”. Am ales asta în locul rezervării spațiului: nu cere contor de eliberat pe fiecare drum și nu refuză pe
   nimeni, iar o salvare reîncercată după o cădere nu se blochează de propria urcare părăsită.
   - **Ștergerea are buget** (3.Bw-9): sincron cel mult 15 s, în paralel. Id-urile scoase intră, în aceeași tranzacție, în
     `curatareProiecte/{uid}.scoase` și ies de acolo când părțile au plecat; curățarea le termină la pasul 1, fără garda
     `nrUrcari` (documentul urcării e șters, deci nu mai pune fișiere). Fără buget, o urcare cu mii de dale ținea `incepe`
     peste cele 120 s ale clientului (măsurat: 5 000 de părți, 11,3 s pe emulator). Curățarea face la fel cu urcările expirate.
   - **O parte în drum** când urcarea e scoasă o șterge `trimite` însuși: când scoaterea marcajului găsește urcarea
     ștearsă, șterge părțile tocmai scrise, afară de cele ale fișierelor puse în cont din ea (ori, dacă nu poate, trece urcarea
     în `scoase`).
   - **Ce ține Storage pe un cont** e astfel cel mult spațiul (fișierele și listele) plus ~3 urcări deschise și, până
     noaptea, resturile. O urcare deschisă are obiecte vii cât îi lipsea (aceeași parte, rescrisă, își ține numele), dar
     `trimite` primește până la de două ori atât (o reîncercare întreagă): cu un bucket care ține obiectele suprascrise sau
     șterse (ștergere moale), ce se ocupă și se facturează e până la 2 × nevoie pe urcare, deci ~6 × spațiul pentru cele 3,
     iar cele scoase la rând (60 de urcări pe oră) se adună cât le ține bucket-ul. Resturile: copiile unui fișier pus între timp de altă urcare, listele
     conflictelor, versiunile ieșite din cele păstrate și ce n-a încăput în buget.
5. **Codul refuzului în `details`** (`shared/refuzuri.ts`, doar tipuri); mesajul în română rămâne, pentru clienții de
   dinainte. Aplicația alege textul (`src/app/refuzProiecte.ts`, `refuzAbonament.ts`), în limba omului; un cod necunoscut
   sau lipsă primește un mesaj general, iar o eroare care nu vine de la server rămâne a locului ei. Modulele sunt două, ca
   fiecare fereastră să aibă al ei, fără o bucată comună în pornire.
6. **Încheierea și trimiterea au în client termenul serverului plus o margine** (3.Bw-8, 3.Bw-12): 320 s, față de 300 s pe
   funcție; celelalte cereri, 120 s, ca până acum. Cu 120 s, o încheiere mare putea pune versiunea după ce omul văzuse „Nu e legătură cu
   contul”: rămânea nelegată, iar salvarea următoare ieșea conflict. Am respins un `incheie` reluat care să recunoască
   versiunea deja pusă (clientul nu reîncearcă azi, iar urcarea e ștearsă la succes).
7. **Listele versiunilor intră în spațiu** (3.Bw-9, existentă din 15.C↑e-1): o listă cu 50 000 de resurse are 4,24 MiB, deci
   200 de proiecte × 10 versiuni țineau ~8,3 GiB de liste cu `folosit` de ~50 KB. Versiunea ține `listaMarime`; la încheiere
   `folosit` crește cu ea și scade cu ale versiunilor ieșite din cele păstrate; la ștergerea de tot și la coșul vechi scad
   toate. Spațiul se judecă cu lista (la începere și la încheiere). **Tranziția:** versiunile puse înainte n-au `listaMarime`
   și nu se socotesc; ies cu vremea din cele păstrate (cel mult 10 pe proiect). Socotirea lor ar fi cerut o citire de
   metadate din Storage pe fiecare versiune veche.

**Ordinea publicării:** serverul întâi (funcțiile `proiecte`, `curataProiectele` și `abonament`, regulile Firestore, indexurile), apoi
site-ul. **Indexuri** (3.Bw-9): o excepție pe `urcariProiecte.scrieri` (harta marcajelor nu se indexează).

## Ce am respins

- **Doar creșterea numărului înaintea verificării:** un instantaneu făcut între ea și punerea urcării tot trecea.
- **Doar reverificarea la încheiere:** ar fi fost de ajuns pentru corectitudine; creșterea dinainte scade cât de des vede omul
  refuzul.
- **Citirea la `incheie` a fiecărui fișier dintr-o singură parte:** mii de dale de relief citite din nou.
- **Coduri în mesaj sau în `code`:** `code` e al Firebase, iar mesajul e pentru clienții vechi.

## Limite știute

- **Costul citirilor.** `trimite` citește și parsează lista întreagă a salvării la fiecare cerere: ~170 de citiri pe o versiune
  de 1 GiB. `incheie` face 2 × 50 000 de citiri de documente la un proiect mare fără nicio schimbare (`incepe` și reverificarea).
  Pe calea strâmtă (versiunea întreagă n-ar mai încăpea), `incepe` citește documentele fișierelor de două ori, până la
  2 × 50 000, plus o tranzacție.
- **O scriere începută nu se poate opri din cod** (3.Bw-12, măsurat pe emulator): `File.save` / `createWriteStream` din
  `@google-cloud/storage` 8.4.0 nu primesc un semnal, `timeout`-ul lor nu ajunge la cerere (node-fetch 3.3.2 nu-l are), iar
  `destroy()` pe flux nu oprește obiectul să fie scris. Iar platforma răspunde 504 la termenul funcției, dar nu oprește codul.
  Deci cele 10 minute ale marcajului nu sunt o garanție: o scriere agățată n-are margine (bugetul oprește doar pornirea
  scrierilor noi, peste 240 s). Ce acoperă totuși (3.Bw-13): un client cinstit rescrie aceiași octeți pe aceeași cale; o
  scriere târzie, după ce curățarea a scos urcarea, o șterge `finally`-ul lui `trimite`; un obiect rămas după o funcție moartă
  între punere și `finally` îl scoate doar o curățare cerută mai târziu pe acel cont (o altă salvare ori o ștergere a
  omului), deci „curățarea de noapte îl scoate” e adevărat doar atunci. Costul e doar în Storage, nu în spațiul omului.
- **Listele și `scoase` (3.Bw-10):** curățarea șterge din `scoase` doar părțile. Acolo ajunge și o urcare care a pus o
  versiune (o parte întârziată cu ștergerea căzută; o expirare în cursă cu `incheie`), iar lista ei e a versiunii. Listele
  nenumite pleacă la pasul 4, pe instantaneu. Dacă o listă de versiune lipsește totuși din Storage, curățarea o spune în
  jurnal în fiecare noapte și **nu scoate niciun fișier** al contului (nu știe ce folosește versiunea), dar șterge urcările și
  obiectele nenumite; spațiul eliberat de versiuni ieșite nu se mai întoarce până nu se repară de mână.
- **O funcție moartă între scrierea unei părți și scoaterea marcajului**, cu urcarea scoasă între timp: părțile rămân până
  le mătură curățarea (urcarea rămâne în `scoase` cât avea un marcaj proaspăt la scoatere); dacă n-avea, pleacă la pasul 4.
- **Fișierele unei urcări scoase în mijlocul încheierii** rămân socotite în spațiu până la curățare (nu le numește nicio
  versiune).
- **Pasul Storage al curățării** își verifică `nrUrcari` în afara unei tranzacții (`curatare.ts`, pasul 4): o salvare începută
  chiar atunci își poate pierde lista; cade curat, cu „pornește din nou” (`intrerupta`).
- **Spațiul cu K urcări deodată** poate trece de plafon cu cel mult K − 1 dintre ele (K ≤ 3), iar o salvare a unui cont
  exact plin e refuzată și când ar scoate o versiune mai veche (lista ei nu se scade din judecată).
- **O încheiere căzută lasă urcarea marcată:** părțile ei nu se mai trimit, salvarea se pornește din nou. La fel, o
  funcție oprită între tranzacția lui `trimite` și scoaterea marcajului oprește încheierea cel mult 10 minute.
- **Fără semn în Diagnoză** pentru un cont a cărui curățare se oprește mai multe nopți la rând: jobul numără conturile oprite
  (`oprite`), dar nu le ține minte de la o noapte la alta. Cu un `incepe` refuzat fără efect, rămâne doar un cont care
  salvează chiar în minutul curățării, noapte de noapte.

## Se redeschide dacă

- proiectele cu zeci de mii de resurse fac citirea listei la fiecare `trimite` sau reverificarea la `incheie` prea scumpe.
