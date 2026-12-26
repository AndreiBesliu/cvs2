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
   cele expirate și pe cele mai vechi peste plafon, apoi părțile și lista lor din Storage (fără ale fișierelor puse deja în
   cont din ele); curățarea face la fel cu cele expirate, la pasul 1, deci oprirea ei la pasul 4 nu le mai lasă. Ce ține
   Storage pe un cont e cel mult ~3 × spațiul (~1,5 GB). O salvare din alt browser scoasă așa cade cu „pornește din nou”.
   Am ales asta în locul rezervării spațiului: nu cere contor de eliberat pe fiecare drum și nu refuză pe nimeni, iar o
   salvare reîncercată după o cădere nu se blochează de propria urcare părăsită.
5. **Codul refuzului în `details`** (`shared/refuzuri.ts`, doar tipuri); mesajul în română rămâne, pentru clienții de
   dinainte. Aplicația alege textul (`src/app/refuzProiecte.ts`, `refuzAbonament.ts`), în limba omului; un cod necunoscut
   sau lipsă primește un mesaj general, iar o eroare care nu vine de la server rămâne a locului ei. Modulele sunt două, ca
   fiecare fereastră să aibă al ei, fără o bucată comună în pornire.
6. **Încheierea are în client termenul serverului plus o margine** (3.Bw-8): 320 s, față de 300 s pe funcție; celelalte
   cereri, 120 s, ca până acum. Cu 120 s, o încheiere mare putea pune versiunea după ce omul văzuse „Nu e legătură cu
   contul”: rămânea nelegată, iar salvarea următoare ieșea conflict. Am respins un `incheie` reluat care să recunoască
   versiunea deja pusă (clientul nu reîncearcă azi, iar urcarea e ștearsă la succes).

**Ordinea publicării:** serverul întâi (funcțiile `proiecte` și `abonament`, regulile Firestore), apoi site-ul. Indexuri: nimic.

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
- **Scoaterea părților în `incepe`** e sincronă: o urcare mare scoasă (zeci de mii de dale) lungește cererea; clientul
  așteaptă 120 s. O cădere a ștergerii trece în jurnal, iar obiectele rămase pleacă la curățarea de noapte.
- **Pasul Storage al curățării** își verifică `nrUrcari` în afara unei tranzacții (`curatare.ts`, pasul 4): o salvare începută
  chiar atunci își poate pierde lista; cade curat, cu „pornește din nou” (`intrerupta`).
- **Spațiul cu K urcări deodată** poate trece de plafon cu cel mult K − 1 dintre ele (K ≤ 3).
- **O încheiere căzută lasă urcarea marcată:** părțile ei nu se mai trimit, salvarea se pornește din nou. La fel, o
  funcție oprită între tranzacția lui `trimite` și scoaterea marcajului oprește încheierea cel mult 10 minute.
- **Fără semn în Diagnoză** pentru un cont a cărui curățare se oprește mai multe nopți la rând: jobul numără conturile oprite
  (`oprite`), dar nu le ține minte de la o noapte la alta. Cu un `incepe` refuzat fără efect, rămâne doar un cont care
  salvează chiar în minutul curățării, noapte de noapte.

## Se redeschide dacă

- proiectele cu zeci de mii de resurse fac citirea listei la fiecare `trimite` sau reverificarea la `incheie` prea scumpe.
