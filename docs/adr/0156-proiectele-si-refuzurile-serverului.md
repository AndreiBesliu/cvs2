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
   urcării, ca până acum. **`incheie` mai cere o dată** fișierele pe care urcarea le-a găsit în cont (toate cele numite, afară
   de cele de urcat) și, dacă lipsește vreunul, refuză (`aborted`); salvarea se pornește din nou și îl urcă. După punerea
   urcării, curățarea o vede și nu mai atinge fișierele ei, deci reverificarea închide fereastra rămasă.
2. **`trimite` primește doar părți ale fișierelor lipsă din lista salvării, cu mărimea declarată la `incepe`** (citește lista
   din Storage). Cu mărimea și amprenta legate, verificarea unui fișier dintr-o parte e cea din ADR 0371.
3. **`tichete/{id}` și poza lui le citesc doar `tichete.citeste`, `tichete.raspunde` și owner-ul.** Autorul le primește prin
   callable.
4. **Codul refuzului în `details`** (`shared/refuzuri.ts`, doar tipuri); mesajul în română rămâne, pentru clienții de
   dinainte. Aplicația alege textul (`src/app/refuzProiecte.ts`, `refuzAbonament.ts`), în limba omului; un cod necunoscut
   sau lipsă primește un mesaj general, iar o eroare care nu vine de la server rămâne a locului ei. Modulele sunt două, ca
   fiecare fereastră să aibă al ei, fără o bucată comună în pornire.

**Ordinea publicării:** serverul întâi (funcțiile `proiecte` și `abonament`, regulile Firestore), apoi site-ul. Indexuri: nimic.

## Ce am respins

- **Doar creșterea numărului înaintea verificării:** un instantaneu făcut între ea și punerea urcării tot trecea.
- **Doar reverificarea la încheiere:** ar fi fost de ajuns pentru corectitudine; creșterea dinainte scade cât de des vede omul
  refuzul.
- **Citirea la `incheie` a fiecărui fișier dintr-o singură parte:** mii de dale de relief citite din nou.
- **Coduri în mesaj sau în `code`:** `code` e al Firebase, iar mesajul e pentru clienții vechi.

## Se redeschide dacă

- proiectele cu zeci de mii de resurse fac citirea listei la fiecare `trimite` sau reverificarea la `incheie` prea scumpe.
