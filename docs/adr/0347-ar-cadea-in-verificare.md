# ADR 0347: „Ar cădea”, stabilitatea în verificarea din „Modelul”

**Starea:** acceptat pe 12.12.2026, cu recomandările liniei atelierului, la cuvântul owner-ului din sesiunea principală
(12.12): „Poti sa pornesti toate sesiunile eventual cu ce recomandari au ele”. Sesiunea principală a pornit felia din
propunerea liniei (candidata recomandată din trei): „pornește 3.Cg-3 („ar cădea”). Scrie ADR 0347 cu alegerile tale, cu
recomandarea aplicată: judecata pe fiecare piesă singură; semnul galben; doar avertisment, nimic ținut în model.” Felia
3.Cg-3 a liniei atelierului (ramura `wip/3.Xh-biblioteca-ui`), din intervalul 0340–0349. Easy 3Draw 18.73.0.
**Continuă:** ADR 0346 §3 („stă pe”, felia 3.Cg-2; la „Ce nu face”: stabilitatea nu e judecată) și ADR 0284, partea D
(verificarea din 3.Cg: avertisment, nu refuz, răspunsul 2a).

## Contextul

Din 3.Cg-2, o piesă a cărei față de jos atinge fața de sus a alteia, pe cel puțin 1 mm², fără prindere, „stă pe” ea, cu un
semn neutru. Nu se judeca dacă stă cu adevărat: o scândură pusă cu trei sferturi în afara mesei, un braț de macara pus de
mână pe vârful stâlpului, o punte peste un singur arc „stăteau” toate, deși la montaj ar fi căzut. E cazul care încă scăpa
verificării, la orice consolă pusă de mână.

## Decizia (cu recomandările aplicate)

1. **O stare nouă, „ar cădea”.** O bucată (o piesă, cu piesele prinse de ea: se mișcă împreună) care nu stă pe masă, ci doar
   pe alte piese, fără prindere, ar cădea când centrul ei de greutate, văzut de sus, iese din locul pe care se sprijină.
   *Alternativa:* nimic (rămâne „stă pe”).
2. **Fiecare bucată judecată singură, fără ce stă pe ea.** Greutatea pieselor puse deasupra (o cutie grea pe capătul unei
   console) nu se adună: asta ar cere o judecată statică pe mai multe corpuri, din aproape în aproape, cu forțele de contact.
   *Alternativa:* bucata împreună cu tot ce stă pe ea (o felie a ei, dacă o cere owner-ul).
3. **Semnul galben, ca „plutește”.** În listă, „ar cădea”, cu culorile atenției; în vedere, vălul și conturul galben; în
   rezumat, „o piesă ar cădea” / „N piese ar cădea”. *Alternativa:* un semn al lui (alt galben, alt contur).
4. **Doar avertisment, nimic ținut în model** (ca 3.Cg, răspunsul 2a): piesa rămâne unde a fost pusă. *Alternativa:* un
   refuz la „Pune construcția în lista de printat”.

## Implementarea (3.Cg-3)

- **Locul de sprijin** e învelitoarea convexă (văzută de sus) a tuturor ariilor de contact ale bucății cu piesele pe care stă:
  pentru fiecare pereche din `staPe` (3.Cg-2), părțile comune, cu arie, ale fețelor cu fața în jos ale piesei și ale fețelor
  cu fața în sus ale celeilalte, la cel mult PE_MASA (0,05 mm) pe verticală (`sprijinPe`), apoi învelitoarea tuturor
  (`invelitoare`, lanțul monoton al lui Andrew). O punte peste două mese stă, deși centrul ei e deasupra golului.
- **Centrul de greutate** e al lemnului (aceeași densitate peste tot), din plasele închise ale pieselor bucății: suma
  tetraedrelor din origine, cu semn (`centruPlasa`, ținut minte pe plasă), dus în lume cu așezarea piesei, cântărit cu
  volumul fiecărei piese. Corpurile care se suprapun într-o plasă (motorul face piesele din corpuri închise care se
  suprapun puțin) se socotesc fiecare: suprapunerile sunt mici.
- **Judecata:** ar cădea când centrul, văzut de sus, iese din învelitoare cu mai mult de PE_MASA (`inafaraInvelitoare`; chiar
  pe margine, stă). Se judecă doar bucățile care nu stau pe masă, dar stau jos prin piesele pe care stau (din aproape în
  aproape, 3.Cg-2); `cade` e pus pe toate piesele bucății. Ce plutește nu „ar cădea” (plutește).
- **Viteza:** fețele orizontale ale unei plase vin acum în ordinea cotei, iar perechile de fețe se caută prin înjumătățire pe
  cotă (`laCota`), și în „stă pe” (răspunsul lui, neschimbat). Sprijinul fiecărei perechi se ține minte (`memoSprijin`, al
  patrulea argument al lui `verificaModel`), după aceeași cheie ca `memoPe`, față de locul piesei de deasupra (cheia îi are
  rotirea, deci doar mutarea diferă). Turnul de 30 de cărămizi puse decalat pe vârful știfturilor: prima verificare 97 ms
  (538 ms înainte de felie), apoi ~8 ms; fără ținerea de minte, ~10 ms pe pereche.
- **În atelier:** semnul „ar cădea” (`semnM` dă „cade”, după „intra” și „pluteste”, înainte de „stape”), vălul și conturul
  galben, rândul piesei alese („Ar cădea de pe X: centrul ei de greutate iese din locul pe care stă.”; prinsă de altele:
  „Ar cădea, cu piesele de care e prinsă: centrul lor de greutate iese din locul pe care stau.”), în locul rândului „Stă pe
  …”; rezumatul; textul de ajutor al vederii „Modelul” (ro, en).

## Probele

- Unitare, `test/unit/trenulet.verificare.cade.test.ts` (9), scrise întâi (cădeau toate pe codul de dinainte): consola care
  stă și cea care cade, pe margine, la 0,04 și la 0,1 mm în afară; puntea peste două mese și peste una; stâlpul din colț și
  cei patru stâlpi; podul cu arce (puntea pe vârful știfturilor a două arce stă, cu un singur arc cade); bucata de două
  cărămizi prinse, care stă sau cade după centrul comun; volumele diferite (o placă și un cub prinse printr-un capăt de ax);
  ce nu se judecă (pe masă, în aer, greutatea de deasupra); o scară cu treptele scrise nu în ordine (fețele sortate);
  verticala, locul modelului și ținerea de minte.
- În browser, `trenulet.verificare.spec.ts` (+2): cărămida pe vârful știfturilor cu centrul în afara lor (lista, semnul,
  rezumatul, vălul galben, rândul; dusă înapoi, stă) și bucata de două cărămizi prinse, care stă, apoi cade, apoi stă.
  Textul de ajutor, în română și în engleză (`trenulet.spec.ts`).
- Otrăvurile `3.Cg-3.py`: 12 / 12 în motor (M12, fețele nesortate, a scăpat întâi: pe cutii toate fețele de sus sunt la
  aceeași cotă; prinsă după proba scării), 8 / 8 în browser, plus martorul, scăpat. 15 ancore din `3.Cg.py`, `3.Cg-2.py` și
  `3.Cg-en.py`, rămase VOID pe liniile schimbate, mutate pe codul nou și rulate din nou: prinse.

## Ce nu face

- Nu adună greutatea pieselor de deasupra (decizia 2): o cutie grea pe capătul unei console care stă singură nu o face să
  „cadă”.
- Nu judecă bucățile care stau pe masă: un braț lung prins de o cărămidă de pe masă, care s-ar răsturna, nu e spus. O felie
  a ei ar folosi aceeași judecată, cu fața de jos a bucății pe masă ca loc de sprijin.
- Nu ține seama de frecare, de prinderile slabe sau de materialul real (densitatea e aceeași peste tot).
