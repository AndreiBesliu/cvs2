# ADR 0411: A doua aplecare, după contactul cu o vecină, în verificarea din „Modelul”

**Starea:** propus pe 14.12.2026 de linia atelierului, cu recomandările aplicate în cod, la cuvântul owner-ului „mergem cu
recomandarile tale” (14.12, seara), dat mai departe de sesiunea principală: „Întâi a doua aplecare. După ce atinge o
vecină, bucata se mai apleacă o dată, în jurul noului sprijin. Scrii un ADR scurt din 0410–0419, cu recomandarea ta,
apoi codul, cu recomandarea aplicată.” (Aplecarea bucăților de pe piese, a doua din mesaj, era deja gata ca 3.Cg-7, ADR
0410, la cuvântul owner-ului din sesiunea liniei.) Felia 3.Cg-8 (ramura `wip/3.Xh-biblioteca-ui`). Întrebările de mai jos
sunt ale owner-ului: le poate întoarce.
**Schimbă:** ADR 0349, decizia 4 („oprită pe o vecină, stă doar dacă centrul cade în noul loc; altfel se răstoarnă, fără
să mai caute o a doua aplecare”).

## Contextul

Din 3.Cg-6, o bucată care se apleacă și atinge o vecină se oprește acolo: dacă centrul ei nu cade în noul loc (masa,
sprijinul și punctele de contact cu vecina), se răstoarnă. Dar la montaj nu se oprește: se mai rostogolește, în jurul
noului sprijin, până ajunge pe alt loc sau cade de tot. Un braț lat, care atinge întâi un stâlp îngust sub un colț, s-ar
roti în jurul liniei dintre marginea piciorului și stâlp și ar ajunge pe un al doilea stâlp, sub celălalt colț: stă,
strâmb. Azi, „se răstoarnă”.

## Decizia (cu recomandările aplicate)

1. **După ce atinge o vecină, dacă centrul iese din noul loc, se mai apleacă.** Peste marginea noului loc cea mai
   apropiată de centru, până atinge masa sau o altă vecină; și tot așa, cât timp înclinarea totală e de cel mult 15°.
   *Alternativa:* oprirea la prima vecină (cum era în 3.Cg-6).
2. **Axa trece prin cele două puncte de sprijin ale marginii, la înălțimea lor.** Un vârf de pe masă e la cota mesei,
   un punct de contact cu o vecină, la cota lui; deci axa poate fi înclinată (de la masă până pe vârful stâlpului).
   Contactele „stă pe” de la început rămân, ca până acum, la cota aplecării. Când centrul e cel mai aproape de un singur
   punct (un colț al locului), axa e orizontală, prin el, de-a curmezișul spre centru. *Alternativa:* axa mereu
   orizontală, la cota mesei (mai simplu, dar o margine înclinată s-ar roti în jurul unei linii pe care nu stă nimic).
3. **Înclinarea totală, oricare ar fi axele, e de cel mult 15°** (unghiul dintre verticala bucății și verticală, ca în
   ADR 0347, decizia 8).
4. **O vecină atinsă la începutul unei aplecări n-o oprește:** e sprijinul în jurul căruia se apleacă.
5. **La fel pentru bucățile de pe piese** (ADR 0410).
6. **Niciun text nou; doar avertisment, nimic ținut în model.**
7. **Capetele axei de pe vecine rămân sprijin la pasul următor.** Sunt pe axă, deci nu s-au mișcat; ciocnirea lor (lemnul
   comun de un sfert de milimetru, ADR 0349) se poate micșora sub prag la rotire, dar bucata tot stă pe ele. Fără asta,
   o vecină pe care se sprijină ar ieși din loc, iar pasul următor s-ar apleca peste o margine pe care nu stă nimic.
8. **Cel mult 32 de pași de aplecare;** peste ei, se răstoarnă. Pe 1 800 de scene la întâmplare (un L sau o scândură pe
   un picior, cu 1–4 stâlpi), o bucată a avut cel mult 4 pași.

## Ce nu face

- Nu ține seama de frecare sau de alunecare: o bucată nu alunecă de pe un sprijin înclinat.
- Vecinele rămân nemișcate și nu primesc greutatea.
- Contactele „stă pe” de la început rămân în loc, și când se ridică la aplecare (ca până acum). Din 3.Cg-9 (ADR 0412),
  ies din loc când se ridică și se întorc când coboară înapoi pe piesa lor.
- Vecinele atinse la începutul unui pas nu-l opresc, deci aplecarea nu vede dacă bucata intră mai departe în ele (în
  afara axei, partea lor coboară doar dacă e de partea centrului, ceea ce nu se poate: contactele sunt în loc).

## Implementarea (3.Cg-8)

- **Motorul** (`lego.ts`, `seAsaza`): bucla de aplecare nu se mai oprește la prima vecină. După o oprire pe o vecină, la
  fiecare pas locul are și punctele în care bucata atinge vecinele, cu cota lor (`atinge` le dă acum cu z, față de cota
  aplecării), plus capetele axei de la pasul dinainte (decizia 7). Axa e prin capetele muchiei celei mai apropiate de
  centru, la cota lor, sau, la un colț, orizontală prin el; când toate sunt la cota 0, rămâne drumul de până acum, cu
  aceleași formule (deci aceleași verdicte la bucățile care nu ating nicio vecină). Pe o axă oarecare: rotirea lui
  Rodrigues (`matriceAxa`, `rotatieAxa`), unghiul la care un vârf ajunge pe masă din `c + a·cos φ + b·sin φ = 0`, raza
  fiecărui vârf față de axă pentru cutia măturată, înclinarea totală din verticala bucății rotită la fel. Sensul axei se
  alege după centru (o învelitoare de două puncte are muchia în ambele sensuri). Cel mult 32 de pași (`PASI_ASEZARE`).
- **Atelierul:** nimic nou; textul de ajutor („aplecată cu cel mult 15° nu se sprijină…”) rămâne adevărat.
- **Probele:** `trenulet.verificare.aplecare2.test.ts` (nouă; scrise întâi, cinci din șase văzute căzând pe motorul de
  dinainte, a șasea păzește limita de 15°): un L lat cu brațul pe doi stâlpi (A sub colțul din față, B sub cel din spate;
  fiecare singur nu-l ține), cu pragul lui B (15,6 se răstoarnă, 15,9 stă; pragul, măsurat pe motor, e între 15,70 și
  15,75, iar cu axa orizontală la cota mesei ar fi peste 16,05); un loc de numai două puncte; un singur stâlp sub colțul
  din spate, pe a cărui linie se apleacă a doua oară până pe masă; un stâlp scund, apoi masa; înclinarea totală; același L
  pe un bloc (decizia 5). În browser, +1 în `trenulet.verificare.spec.ts`: un stâlp 1 × 2 cu o placă 6 × 4 prinsă
  deasupra, doi stâlpi 1 × 1 mai scunzi sub margini; cu amândoi stă, cu fiecare singur se răstoarnă.
- **Pe scene la întâmplare** (1 800: un L sau o scândură pe un picior, cu 1–4 stâlpi): față de motorul de dinainte, doar
  „se răstoarnă” sau „ar cădea” au devenit „stă” (75 din 500 la prima sămânță), niciodată invers; cel mult 4 pași.
  Capetele purtate (decizia 7) n-au schimbat niciun verdict acolo (o vecină pierdută sub prag e atinsă iar la primul pas,
  apăsată de partea care coboară); le păstrăm fiindcă fără ele pasul acela s-ar apleca peste o margine pe care nu stă
  nimic. Cele 7 construcții gata, aceleași verdicte.
- **Otrăvurile:** `test/otravuri/3.Cg-8.py`, 12 / 12 (11 în motor, 1 în browser), plus martorul, scăpat. La prima rulare
  au scăpat cinci: axa orizontală la cota mesei, axa orizontală prin capătul de pe masă, contactele fără cotă, sensul axei
  și vecina atinsă care oprește; prinse după cele trei probe noi (pragul lui B, locul de două puncte, un singur stâlp). În
  `3.Cg-6.py` și `3.Cg-7.py`, ancorele mutate pe codul nou; în `3.Cg-7.py`, M08 și M09 (sarcinile ca vecine) au ieșit, ca
  practic echivalente din 3.Cg-8 (o sarcină nemișcată poate opri doar un prim pas mic, de partea care urcă; apoi, atinsă,
  nu mai oprește), cu motivul în listă.
- Easy 3Draw 18.81.0; aplicația, neschimbată (doar pachetul extensiei).
