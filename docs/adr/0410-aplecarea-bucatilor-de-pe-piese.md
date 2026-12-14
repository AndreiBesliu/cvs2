# ADR 0410: Aplecarea bucăților care stau doar pe alte piese, în verificarea din „Modelul”

**Starea:** propus pe 14.12.2026 de linia atelierului, cu recomandările aplicate în cod, la cuvântul owner-ului „continua cu
felia urmatoare din nota liniei”, spus în sesiunea liniei. Nota avea deschise, după 3.Cg-6, două lucruri: a doua
aplecare, după contactul cu o vecină, și aplecarea bucăților care stau doar pe alte piese. Linia o recomandă pe a doua
întâi: e cazul care se vede mai des la montaj și refolosește tot ce a adus 3.Cg-6. Felia 3.Cg-7 (ramura
`wip/3.Xh-biblioteca-ui`), primul număr din intervalul 0410–0419, dat de sesiunea principală pe 14.12. Întrebările de mai
jos sunt ale owner-ului: le poate întoarce.
**Continuă:** ADR 0349, decizia 5 („doar bucățile de pe masă se apleacă”), și ADR 0347, decizia 1 („ar cădea”).

## Contextul

Din 3.Cg-3, o bucată care stă doar pe alte piese, fără prindere, „ar cădea” când centrul ei de greutate iese din
învelitoarea contactelor ei. Din 3.Cg-4 și 3.Cg-6, o bucată de pe masă care ar cădea se apleacă întâi: se oprește pe masă
sau pe o piesă vecină și stă, dacă ajunge acolo în cel mult 15°. Bucățile de pe piese nu se apleacă: o scândură pusă pe un
bloc, cu capătul liber la câțiva milimetri deasupra unui stâlp de alături, „ar cădea”, deși la montaj s-ar opri pe stâlp,
puțin strâmbă. Avertismentul e fals, ca cel pe care l-a reparat 3.Cg-6 pentru bucățile de pe masă.

## Decizia (cu recomandările aplicate)

1. **O bucată de pe piese care ar cădea se apleacă întâi, ca una de pe masă.** Peste marginea învelitorii contactelor ei
   cea mai apropiată de centru, cu cel mult 15°, până atinge o piesă vecină (ADR 0349: a altei bucăți, fără cele în care
   intră; și piesele pe care stă, cu alte părți ale lor). Dacă o atinge, stă doar dacă centrul cade în învelitoarea
   contactelor ei și a punctelor în care atinge vecina; altfel ar cădea, ca până acum. *Alternativa:* fără aplecare (cum
   era până la 3.Cg-7).
2. **Nu e masă la înălțimea ei.** O bucată de pe piese se oprește doar pe o vecină: fața ei de jos nu e „pe masă”, iar
   aplecarea nu caută unghiul la care ar atinge un plan de sub ea. *Alternativa:* nu există una cu sens (planul ar fi
   imaginar).
3. **Marginea e la înălțimea punctului ei cel mai de jos.** Aplecarea se face în jurul unei axe orizontale, ca la masă:
   prin marginea învelitorii, la cota celui mai de jos vârf al bucății (la o cărămidă pusă pe știfturi, chiar vârful
   știfturilor). *Alternativa:* cota fiecărui contact (o axă care nu mai e orizontală când contactele sunt la cote diferite;
   o felie a ei, dacă o cere owner-ul).
4. **Cu greutatea de deasupra (ADR 0348), la fel:** întâi singură, apoi cu sarcinile, de fiecare dată cu aplecarea; dacă
   stă singură, dar cu sarcinile ar cădea și nicio vecină n-o oprește, rândul spune „sub greutatea pieselor de deasupra”.
5. **Greutatea ei merge tot la piesele pe care stă**, pe locurile de contact de la început (ADR 0348); vecina de care se
   sprijină nu primește nimic (ADR 0349, „Ce nu face”). *Alternativa:* o parte din greutate pe vecină (o felie a ei).
6. **Niciun text nou.** O bucată de pe piese sprijinită de o vecină „stă pe”, cu semnul neutru, ca până acum; textul de
   ajutor spune că și ea se poate sprijini de o piesă vecină.
7. **Doar avertisment, nimic ținut în model** (ca în ADR 0347, decizia 4).

## Ce nu face

- Vecina e luată așa cum e pusă: dacă ea însăși ar cădea sau plutește, sprijinul tot contează.
- După ce atinge o vecină, nu se mai apleacă (ca în ADR 0349, decizia 4).
- Contactele de la început rămân în locul nou, și cele care se ridică la aplecare (ca la masă, ADR 0347).
