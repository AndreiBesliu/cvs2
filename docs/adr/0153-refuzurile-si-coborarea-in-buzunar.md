# ADR 0153: Încrucișările cu urechi, coborârea pe o buclă scurtă și câmpurile buzunarului incrustației drepte

**Starea:** acceptat pe 24.12.2026. Felia 3.Bt, a patra din auditul din 21.12 (`docs/linii/audit-21-12.md`, constatările 8 și 9
și minora despre buzunarul incrustației cu pereți drepți), la cuvântul owner-ului: „4 și 5 (Recommended)”. **Continuă:** ADR
0028 (urechile), ADR 0069 și 0076 (buzunarul și coborârea lui), ADR 0171 (incrustația cu pereți drepți), ADR 0306 §2
(încrucișările împletite). **Documentul:** neschimbat. **Mișcă mașina:** da; probat pe oracolul buzunarului și pe oracolul
simulării; proba pe mașină, întâi în aer, e a owner-ului.

**Problema.** Auditul a găsit trei locuri în care lucrarea trecea peste ce scria documentul fără să spună:

- **Încrucișările împletite cu urechi.** Drumul încrucișărilor (`traseuIncrucisari`) taie fiecare trecere pe bucăți și nu pune
  urechile. Un profil pe linie, prin foaie, cu urechi și cu încrucișări ieșea fără nicio ureche, fără avertisment: piesa se
  putea desprinde la ultima trecere.
- **Coborârea pe un inel aproape punct.** Inelele buzunarului stau la R + k·s de perete (ADR 0069). Când ultimul inel cade la
  câteva miimi de mm de centru, bucla lui are lungimea aproape zero, iar rampa sau zigzagul, care cer o lungime orizontală
  (10 mm implicit), se înfășurau pe ea. Măsurat pe `main`: cercul R 12,601 cu freza Ø6 și pasul 2,4 dă un inel de 0,001 mm și
  36 491 de mișcări cu rampa (36 481 cu zigzagul); R 12,6001 dă 364 471; cercul R 3,0005 (inelul la 0,0005 mm) dă 72 901 cu
  rampa, zigzagul și elicea. Programul de câțiva MB stă în fișier, iar freza stă pe loc, coborând foarte încet, până la
  adâncime: lemnul se arde, iar senderul trimite sute de mii de linii.
- **Buzunarul incrustației cu pereți drepți.** Un buzunar cu incrustație dreaptă (ADR 0171) e regiunea lui și se tăia înaintea
  verificării pe care o face orice buzunar: urechile, rampa, intrările, degajările, despărțirea și latura (altă latură decât
  interiorul) treceau pe tăcute. Câmpurile acestea nu le pune aplicația pe un asemenea buzunar; vin doar dintr-un document adus
  din afară.

## Decizia

**1. Încrucișările nu merg cu urechile.** Lucrarea refuză un profil cu încrucișări și cu urechi (`job.ts`, lângă refuzul
despărțirii foii), cu motivul spus („încrucișările împletite nu merg cu urechile: trecerile se taie pe bucăți, iar urechile nu
se pun pe ele”). Fereastra exportului îl judecă tot fără desen (`motivIncrucisariRand` primește `urechi`), deci grupul
„Încrucișările” arată greșeala, iar Exportă rămâne oprit până se scot urechile sau încrucișările. Urechile puse pe trecerile
încrucișărilor (cu flancurile pe fiecare bucată) ar fi o felie a lor, la cuvântul owner-ului.

**2. Coborârea nu se face pe o buclă mai scurtă decât π mm.** Pragul este circumferința elicei celei mai mici pe care o primește
documentul: `BUCLA_COBORARE_MINIMA = 2π · COBORARE_MINIME.raza` = π mm (cu `raza` minimă 0,5 mm). Pe fiecare trecere:

- o buclă care cere o intrare (prima, sau una la care nu se ajunge legat) și e mai scurtă decât pragul nu primește rampă, zigzag
  sau elice: se amână;
- coborârea se face pe primul inel destul de lung (dinăuntru în afară), cu metoda cerută, ca până acum;
- buclele amânate se taie imediat după acel inel, la adâncime, printr-o legătură liberă (`legaturaLibera`, aceeași judecată ca
  între inele: drumul frezei nu iese din regiune). Avertismentul spune bucla, lungimea ei și inelul pe care s-a coborât;
- o buclă amânată la care nu se ajunge liber până la capătul trecerii (un lob închis după un canal îngust, buzunarul cât freza)
  oprește programul, cu motivul spus și cu ce se poate face („alege plonjarea sau o freză mai mică”).

Plonjarea nu are nevoie de lungime: rămâne neschimbată. **Un program fără bucle de sub π mm care să ceară intrare iese octet cu
octet ca înainte** (suita unitară: aurul plăcilor, corpusul CAM, corpusurile oracolelor). Pragul nu atinge un inel care e doar
mic (un cerc R 10,8 lasă inelul de 0,6 mm, adică 3,77 mm, peste prag: coborârea rămâne pe el).

**3. Buzunarul incrustației drepte trece prin aceeași verificare ca orice buzunar.** În `buzunareSiInsule`, verificarea câmpurilor
profilului (latura interioară, fără urechi, rampă, intrări, degajări sau despărțire) vine înaintea lui `aparte(t)`. Mesajul e cel
al oricărui buzunar.

## Probele

- `test/unit/incrucisari.test.ts`: refuzul cu urechile, lângă celelalte refuzuri; profilul pe linie, prin foaie, cu urechi, are
  mișcări la palierul urechilor fără încrucișări, iar cu încrucișări e refuzat. Căzute pe codul de dinainte.
- `test/unit/export.incrucisari.test.ts`: `motivIncrucisariRand` dă `urechi`; fără încrucișări, nimic; `motivLucrare` refuză.
- `test/e2e/export.incrucisari.spec.ts`: cu urechile bifate, grupul arată greșeala și Exportă e oprit; fără ele, pornit.
- `test/unit/buzunar.inelMic.test.ts`: cercurile R 12,601 și R 12,6001 cu rampa și zigzagul (sub 1 000 de mișcări, coborârea pe
  inelul de 2,401, bucla scurtă tăiată la −3 și −6, avertismentul întreg); R 3,0005 refuzat cu rampa, zigzagul și elicea, iar cu
  plonjarea merge; R 10,8 neschimbat; elicea care nu încape lângă amânare (cele două avertismente, fiecare pe inelul lui);
  „ganterele” (un lob de 6,002 mm, un canal de 2 mm, un lob de 40 × 40) refuzat cu rampa, cu plonjarea bun; R 12,9 (bucla de
  0,3 mm, 1,885 mm) trecut prin oracolul buzunarului și prin oracolul simulării, fără nicio problemă. Cinci din șase, căzute pe
  codul de dinainte; a șasea (R 10,8) păzește pragul.
- `test/unit/incrustatieDreapta.refuzuri.test.ts`: buzunarul incrustației, cu fiecare câmp al profilului și cu latura exterioară,
  refuzat cu mesajul buzunarului. Căzută pe codul de dinainte. Lângă un buzunar obișnuit de aceeași adâncime, lipit de el,
  buzunarul incrustației nu intră în par-impar (programul iese); proba scrisă după otrava D02, care scăpase.
- Suita unitară întreagă, verde: nimic altceva nu s-a schimbat.
- Otrăvurile: `test/otravuri/3.Bt.py`, 16 / 16 (D02 prinsă abia după proba de mai sus); ancora F04 din `16.B-c.py`, mutată pe codul nou.

**De știut:** oracolul buzunarului judecă sensul fiecărei bucle din G-code. Pe o buclă sub rezoluția lui (0,001 mm) sensul nu se
poate citi, iar oracolul o semnalează și pe codul de dinainte; de aceea proba prin oracol folosește o buclă de 0,3 mm.

## Ce rămâne

- Proba pe mașina owner-ului, întâi în aer: un buzunar circular de R 12,6 cu Ø6 și pasul 2,4, cu rampa.
- Urechile pe trecerile încrucișărilor, dacă owner-ul le vrea.
- Pragul de π mm e al documentului (raza minimă a elicei). Dacă o mașină are nevoie de altă lungime minimă de coborâre, devine
  un câmp al coborârii, cu document nou.
