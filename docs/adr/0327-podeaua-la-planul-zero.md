# ADR 0327: Podeaua rolului „Relief 3D” la planul zero

**Starea:** acceptat pe 12.12.2026. Owner-ul a răspuns „a, a” la întrebările plăcii 19 („mergem cu recomandarile tale”, în
sesiunea principală): podeaua „Relief 3D” stă la planul zero, iar materialul e MDF cu martorul C. Sesiunea principală a dat
felia liniei reliefului, cu id-ul **19.1↑l**: „Mișcă mașina, deci o scrii acum pe o ramură separată din `main`, cu oracolul și
proba „octet cu octet” pe documentele care își au podeaua scrisă. […] Intră după recenzie, ca lanțul.” Felul câmpului e
recomandarea (a) a liniei: „mergi pe (a)”. Groapa unui strat negativ: „de acord, se taie toată groapa. […] Refuzul rămâne doar
pentru relieful plat la fața plăcii, cu motivul spus. Scrie asta în ADR.”

**Continuă:** ADR 0312 §2 (finisarea, `adancime` = podeaua, `planZero`), ADR 0313 §2 și §6 (degroșarea, rolul „Relief 3D”,
perechea potrivită), fișa plăcii 19 (`docs/etape/placa-19.md`, „Hotărât pe 12.12”).

**Nu redeschide:** dalele Float32 de 256 × 256, calculul în workere, fără GPU în v1, CAM-ul 3D doar pe câmpul conservativ
(ADR 0310, 0311). Drumul finisării și al degroșării nu se schimbă: se schimbă doar adâncimea de la care pleacă.

## Contextul

Până acum, podeaua unei finisări sau a unei degroșări de relief era `adancime`, scrisă în operație. Rolul „Relief 3D” o punea
cât placa (sub ea nu se coboară), fiindcă rolul nu știe cât de adânc e relieful: adâncimea aceea vine din dale, pe care le
citește lucrarea, nu documentul. Cu marginea „trece”, freza merge până la podea și în afara dreptunghiului reliefului, deci pe
placa 19, cu podeaua la 18, colțurile foii s-ar fi tăiat prin placă. Placa a fost generată cu podeaua scrisă de mână la planul
zero (6 mm). Răspunsul „a” al owner-ului cere ca rolul să facă singur asta.

## Decizia

1. **Câmpul `podea`.** În `finisare` și în `degrosare`, câmpul opțional `podea`, cu o singură valoare, `'plan-zero'`. Lipsa
   lui = podeaua la `adancime`, ca până acum, deci documentele de azi taie octet cu octet la fel.
2. **Adâncimea socotită în lucrare** (`podeaOperatiei`, `adancimeLaPlanulZero`, `src/cam/reliefElement.ts`). Pentru fiecare
   relief (sau model 3D) al operației, cel mai jos punct e `m = min(dz, cel mai jos z finit al grilei)`, unde `dz` e fața
   compusului (planul zero sub fața plăcii, ca `planZero` din ADR 0312). Podeaua e `min(adancime, −min m)`: cel mai jos punct
   al tuturor reliefurilor operației, dar niciodată sub `adancime`, care rămâne marginea de jos. Rolul lasă `adancime` cât
   placa.
3. **Groapa unui strat negativ se taie toată.** Un relief care coboară sub planul zero (un strat negativ, o scobitură) duce
   podeaua până la fundul lui, nu se taie doar până la planul zero.
4. **Refuzul rămâne doar pentru relieful plat la fața plăcii.** Dacă podeaua socotită e la cel mult 0,001 mm de față, lucrarea
   refuză operația, cu motivul „podeaua la planul zero ar sta la fața plăcii: relieful n-are nimic de tăiat”
   (`MOTIV_PODEA_LA_FATA`).
5. **Rolul.** „Finisarea reliefului” și „Relief 3D” pun `podea: 'plan-zero'` pe o finisare nouă (o finisare care exista
   rămâne cu valorile ei), iar degroșarea ia podeaua finisării, ca marginea și planul zero.
6. **Perechea.** Degroșarea și finisarea aceluiași relief trebuie să aibă aceeași podea; altfel lucrarea le refuză
   (`nepotrivireDegrosare`, `src/model/finisare.ts`), fiindcă adaosul degroșării ar sta deasupra altei podele.
7. **Interfața.** În panou, în câmpurile comune ale reliefului, „Podeaua”: la planul zero sau la adâncime (`fin-podea`); în
   fereastra exportului, grupul „Podeaua” al rândului reliefului, cu două cartonașe și nota (`relief-podea`). Exportă scrie
   podeaua doar când s-a schimbat. Manualul o spune în ambele limbi.
8. **Feliile laserului** (ADR 0390 §5) nu se schimbă: se opresc oricum la cel mai jos punct al reliefului, deci o podea mai
   adâncă nu le adaugă nimic.

## Documentul

Câmpul cere o schemă nouă: un client vechi l-ar ignora și ar tăia până la `adancime`. **Pe ramură, documentul e v43** (versiunea
de după `main`), cu migrarea v42 → v43 care schimbă doar numărul și refuză un v42 care are deja `podea` într-unul din câmpuri
(ciocnirea, `CAMPURI_NOI_O[43]`). **Numărul rezervat la sesiunea principală e v47**: la unire, felia se renumerotează după
celelalte (migrarea, numărul, rândul din corpusul de aur, `schema: N` în probe), fără migrări goale. Oracolul documentului
judecă valoarea oriunde apare `finisare` sau `degrosare`; potrivirea perechii și adâncimea care rezultă sunt ale lucrării.

## Probele

- Pe hârtie (`test/unit/relief.podea.test.ts`): adâncimea la planul zero pe grile mici, cu două reliefuri în ambele ordini, cu
  un relief ridicat (planul zero sub cel mai jos punct), cu groapa negativă; pe o calotă cu marginea „trece”, programul de azi
  coboară sub planul zero, cu podeaua nu.
- Pe program (`test/unit/relief.podea.program.test.ts`): placa 19 cu adâncimea cât foaia (18) și podeaua la planul zero dă
  exact fișierele de aur, octet cu octet; fără câmp, colțurile coboară sub planul zero; feliile laserului, neschimbate; relieful
  plat la față, refuzat; vârful la față: aceeași podea ca adâncimea scrisă la cel mai jos punct; perechea cu podele diferite,
  refuzată.
- Documentul: `test/unit/document.v43.oracol.test.ts` (7 valide, 8 refuzate), corpusul de aur la v43.
- Otrăvurile: `test/otravuri/19.1l.py`.

## Ce nu se face acum

- Podeaua nu se arată pe planșă și nu se citește în fișa operației ca număr (lucrarea o socotește la export); dacă owner-ul o
  vrea văzută, o felie a ei.
- Rolul nu schimbă finisările și degroșările care există deja: doar cele noi primesc câmpul.
