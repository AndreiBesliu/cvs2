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
8. **Piesele care stau pe o bucată nu sunt vecinele ei**, nici cele din treptele următoare (sarcinile ei, ADR 0348): se
   apleacă odată cu ea, deci n-o pot opri. Și pentru bucățile de pe masă (completează ADR 0349, decizia 2): înainte, o
   cutie pusă pe partea care urcă a unei bucăți de pe masă o oprea după câteva grade, cu un „se răstoarnă” fals.
   *Alternativa:* nu există una cu sens (cutia s-ar apleca odată cu bucata și i-ar sta totodată în cale).

## Ce nu face

- Vecina e luată așa cum e pusă: dacă ea însăși ar cădea sau plutește, sprijinul tot contează.
- După ce atinge o vecină, nu se mai apleacă (ca în ADR 0349, decizia 4).
- Contactele de la început rămân în locul nou, și cele care se ridică la aplecare (ca la masă, ADR 0347).

## Implementarea (3.Cg-7)

- **Motorul** (`lego.ts`): `seAsaza` primește `masa` (implicit adevărat). Fals, pentru o bucată de pe piese: locul de
  pornire e doar al contactelor ei (fără vârfurile ei de jos), nu caută unghiul la care ar atinge un plan și, oprită pe o
  vecină, locul nou e al contactelor și al punctelor de contact. În bucla bucăților de pe piese (de sus în jos), cu centrul
  în afara contactelor, `sta` încearcă aplecarea, la cota vârfului celui mai de jos (`josRotit`), întâi fără sarcini,
  apoi cu ele.
- **Sarcinile nu sunt vecine** (`vecineDe`, comună bucăților de pe masă și celor de pe piese): grupurile care stau pe
  bucată, direct sau prin altele (din `suporturi`), ies din vecine. Găsit la scrierea probelor: înainte, la o bucată de pe
  masă, o cutie pusă pe partea care urcă o oprea după câteva grade, cu centrul în afara locului, deci „se răstoarnă”, deși
  bucata ar fi ajuns pe o vecină mai încolo (ADR 0349, „Implementarea”, completat).
- **Atelierul:** doar textul de ajutor, în ambele limbi („…care ar cădea de pe ea (…, iar aplecată cu cel mult 15° nu se
  sprijină pe o piesă vecină)”).
- **Probele:** `trenulet.verificare.aplecare.test.ts` (nouă, pe hârtie, cu un bloc și o scândură; scrise întâi, patru
  văzute căzând): sprijinul pe un stâlp, cu martorul peste 15°; decizia 1 (stâlpul îngust; martorul lat); nicio masă la
  cota ei; cu greutatea de deasupra; sarcinile directe și cele din a doua treaptă, care nu opresc aplecarea; cota axei. În
  browser, +1 în `trenulet.verificare.spec.ts`: o cărămidă de pe știfturi, care ar cădea, se sprijină pe două plăci de
  alături și stă; martorul cu o placă. Construcțiile gata ies cu aceleași verdicte, în același timp.
- **Otrăvurile:** `test/otravuri/3.Cg-7.py`, 11 / 11 (9 în motor, 2 texte de ajutor), plus martorul, scăpat. La prima
  rulare au scăpat două: M06 (axa cu 5 mm mai jos), prinsă după proba cotei axei (un stâlp lipit de capătul scândurii);
  M04 (oprirea pe un plan imaginar) era echivalentă: doar împărțea aplecarea în pași, iar căutarea vecinelor continua.
  A ieșit din listă.
- Easy 3Draw 18.80.0; aplicația, neschimbată (doar pachetul extensiei).
