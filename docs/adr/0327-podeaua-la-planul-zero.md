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

Câmpul cere o schemă nouă: un client vechi l-ar ignora și ar tăia până la `adancime`. **Documentul e v45** (după v43 al frezelor
și v44 al zonelor; pe ramură, până la 15.12, v43), cu migrarea v44 → v45 care schimbă doar numărul și refuză un v44 care are
deja `podea` într-unul din câmpuri (ciocnirea, `CAMPURI_NOI_O[45]`). Oracolul documentului judecă valoarea oriunde apare
`finisare` sau `degrosare`; potrivirea perechii și adâncimea care rezultă sunt ale lucrării.

### Renumerotarea la unire (v43 → v47), lista completă

Cerută de recenzia lui 19.1↑l (14.12.2026): pe lângă migrare, număr, corpus și `schema: N`, numărul 43 stă în locurile de mai
jos. Două pot trece pe tăcute dacă rămân la 43 (sunt marcate **tăcut**); restul se ciocnesc textual cu v43–v46 de pe `main`, deci
ies la unire. Lista întreagă a fișierelor se scoate cu `git diff origin/main -- . | grep '^+' | grep -nE '\b43\b|V43|43O|v43'`
(peste 50 de fișiere de probă, cele mai multe cu un singur `schema: 43`).

- **Aplicația:** `VERSIUNE_SCHEMA` și tipurile (`src/model/document.ts`), schema (`src/model/schemaDocument.ts`), migrarea
  v42 → v43 (`src/model/migrari.ts`), cu textul refuzului ei („… pe care v43 îl folosește: nu e un document v42 valid”, cerut cu
  regex în probe: devine „v46 valid” și „v47”).
- **Oracolul documentului** (`test/oracles/document.ts`): **tăcut**, condiția `if (versiune >= 43)` din `problemeOperatieO`
  (rămasă la 43, ar judeca `podea` și în v43–v46); familia `SCHEMA_V43_O`, `DocV43O`, `verificaV43`, `verificaPanaLaV43O`,
  `ridicaV43O`, `usaCurentaV43O`, `migreazaV1V43O`, `migreazaV42V43O` (devin V47 și `migreazaV46V47O`); `CAMPURI_NOI_O[43]`;
  `SCHEMA_CURENTA_O` și `ridicaO` (`DocV43O`).
- **Cazurile pe hârtie** (`test/oracles/document.cazuri.ts`): **tăcut**, cazurile v43 rămase pe listele `VALIDE_V42` și
  `REFUZATE_V42` în loc de `VALIDE_V46` și `REFUZATE_V46`; `VALIDE_V43`, `REFUZATE_V43` (devin V47).
- **Probele:** `test/unit/document.v43.oracol.test.ts` (devine `v47`, pe `VALIDE_V46` și `REFUZATE_V46`, cu `primitDeApp` pe
  `s > 47`); `test/unit/ajutor-document-oracol.ts` (`PE_V43`, `verificaSchemaApp`, `vNPentruApp` și `d.schema === 43` din
  `taieturileOracolului`, linia 331); `test/oracles/regiune.ts` (`DocV43O`, ramura `doc.schema === 43`);
  `test/oracles/document.v9.cazuri.ts`, `document.oracol.test.ts`, `document.v1…v23.oracol.test.ts`, `document.v10.test.ts`,
  `model.test.ts` (versiunea curentă și „mai nouă” = 44 → 48).
- **Corpusul de aur:** rândul v43 din `scripts/corpus-documente-reteta.ts` (`ADAUGIRI`) și din `ISTORIE`
  (`scripts/corpus-documente.ts`), apoi `--istorie` și ieșirile așteptate, cu diferența citită.
- **Restul probelor** cu `schema: 43` (rolurile, relieful, buzunarul, urechile, V-carve-ul și celelalte): `schema: 47`.
- **Otrăvurile** `test/otravuri/19.1l.py`: ancorele cu 43.

## Probele

- Pe hârtie (`test/unit/relief.podea.test.ts`): adâncimea la planul zero pe grile mici, cu două reliefuri în ambele ordini, cu
  un relief ridicat (planul zero sub cel mai jos punct), cu groapa negativă; pe o calotă cu marginea „trece”, programul de azi
  coboară sub planul zero, cu podeaua nu.
- Pe program (`test/unit/relief.podea.program.test.ts`): placa 19 cu adâncimea cât foaia (18) și podeaua la planul zero dă
  exact fișierele de aur, octet cu octet; fără câmp, colțurile coboară sub planul zero; feliile laserului, neschimbate; relieful
  plat la față, refuzat; vârful la față: aceeași podea ca adâncimea scrisă la cel mai jos punct; perechea cu podele diferite,
  refuzată.
- Documentul: `test/unit/document.v45.oracol.test.ts` (7 valide, 8 refuzate), corpusul de aur la v45.
- Otrăvurile: `test/otravuri/19.1l.py`.

## Recenzia lui 19.1↑l, reparată în felia 19.1↑l-2 (14.12.2026)

Recenzia (un recenzent separat, doar citire, pe `cc73668e4`) n-a găsit nicio greșeală care să schimbe G-code-ul.
- **Desenul și rândul „Podeaua”** din fereastra exportului (important, doar interfața): cu podeaua la planul zero, desenul
  arăta podeaua la adâncime și un număr de treceri pe care programul nu-l taie (ADR 0291: desenele spun ce taie programul), iar
  rândul din listă scria adâncimea în mm. Acum desenul arată podeaua la fundul modelului, cu „planul zero”, adâncimea ca margine
  de jos și „treceri la câte P mm, până la planul zero”, fără număr de treceri; rândul spune „până la planul zero”. La
  adâncime, ca înainte. Numărul planului zero rămâne neștiut de fereastră (vezi „Ce nu se face acum”).
- **Eticheta programului** (comentariul finisării și al degroșării) scria podeaua socotită nerotunjită (5.493000030517578),
  peste linia postului de 70 de caractere, deci „mm)” se pierdea. Acum e rotunjită la 1e-4, ca pasul lateral. Doar comentariul:
  mișcările, aceleași; fișierele de aur, neschimbate (toate au adâncimi rotunde).
- **Lista renumerotării**, completată mai sus.
- **Rămas, ca înainte:** `nepotrivireDegrosare` (`src/model/finisare.ts`) compară câmpul `podea`, nu podeaua socotită. Nou e
  doar cazul cu două reliefuri diferite pe aceeași pereche, fiecare cu vârful la față, la care se ajunge doar cu un document
  scris de mână.
- **Probele, întâi, roșii pe codul de dinainte:** `relief.desene.spec.ts` (desenul fără funduri și fără „treceri, la câte”,
  cu podeaua la planul zero, pe finisare și pe degroșare; rândurile din listă; la adâncime, trecerile și milimetrii) și
  `relief.podea.program.test.ts` (eticheta, pe un relief cu podeaua socotită π, cu comentariul întreg în fișier). Otrăvurile:
  `test/otravuri/19.1l-2.py`.

## Recenzia lui 19.1↑l-2, reparată în felia 19.1↑l-3 (15.12.2026)

Recenzia (un recenzent separat, pe `555a597f`) a găsit reparațiile lui 19.1↑l-2 corecte pentru ce vede fereastra, cu trei
lucruri de făcut înaintea unirii:
- **Eticheta rotunjea și fără câmp** (obligatoriu): 19.1↑l-2 rotunjea adâncimea din etichetă pentru orice document, deci o
  adâncime scrisă de om cu mai mult de patru zecimale (0.79375, adică 1/32″) ieșea „0.7938 mm”, cu alți octeți și altă amprentă,
  fără niciun câmp nou. Acum rotunjirea e doar cu `podea: 'plan-zero'`; fără câmp, eticheta scrie `adancime` din document, ca pe
  `main`.
- **Eticheta degroșării** trece de cele 68 de caractere ale comentariului cu orice id real, și fără câmp: pe `main` și în
  fișierul de aur al plăcii 19, „pasul lateral 2.5” rămâne fără „mm”. Deci nu podeaua la planul zero o taie, iar fraza de mai sus
  („acum e rotunjită… «mm)» se pierdea”) era adevărată doar pentru finisare. O etichetă mai scurtă numai la planul zero ar strica
  proba principală a feliei (podeaua la planul zero dă octet cu octet fișierele de aur ale podelei scrise la 6), iar una mai
  scurtă pentru toate documentele ar schimba octeții și amprentele oricărui program cu degroșare: e o decizie separată, nu a
  acestei felii. Proba spune acum ce e: cu podeaua socotită, comentariul degroșării e octet cu octet cel al podelei scrise de mână
  la valoarea rotunjită; al finisării încape întreg.
- **Desenul de la planul zero** spunea „până la planul zero” și când relieful coboară mai jos de adâncime, unde podeaua se
  oprește la ea (`podeaOperatiei`). Acum: „până la planul zero, cel mult la adâncime” (pasul stă pe cota lui), iar rândul din
  listă: „până la planul zero, cel mult la A mm”.
- **Numărul schemei:** la unire, felia ia **v45** (după v43 al frezelor și v44 al zonelor), nu v47; lista de mai sus rămâne,
  cu 45 în locul lui 47 (hotărât de sesiunea principală pe 15.12).
- **Probele, întâi:** `relief.podea.program.test.ts` (un document fără câmp, cu adâncimea 0.79375, pe degroșare și pe
  finisare, cu id-ul `e1/e1`: eticheta de pe `main`, roșie pe codul lui 19.1↑l-2; cu podeaua socotită, comentariul degroșării ca
  la podeaua scrisă de mână) și `relief.desene.spec.ts` („cel mult la adâncime”, pe desen și pe rând). Otrăvurile:
  `test/otravuri/19.1l-3.py`; ancorele P01, P02, P05, P06 din `19.1l-2.py`, mutate pe codul nou.

## Unirea pe v45 (15.12.2026, felia 19.1↑l-4)

`main` (`a4894d12`, cu v43 al frezelor și v44 al zonelor) adus în ramură; felia trece de pe v43 pe v45, după lista de mai sus,
cu 45 în locul lui 47 și cu migrarea v44 → v45 în locul lui v42 → v43. Ce s-a mai hotărât la unire:

- **Podeaua și zona (ADR 0350, v44):** în lucrare (`parametriRelief`, `src/cam/job.ts`), podeaua se socotește din grilele de
  după nivelul din jur al zonei (`cuNivelulDinJur`). Cu `inJur: 'nivel'` mai adânc decât planul zero, podeaua coboară cel mult
  până la nivel (niciodată sub `adancime`); cu `inJur: 'fata'`, celulele goale stau la față și nu schimbă podeaua. Zona se judecă
  întâi; o zonă refuzată refuză operația înaintea podelei.
- **Podeaua și felia (ADR 0394, v43):** pe o felie, grila e fereastra ei, deci planul zero e al ferestrei; podeaua rămâne în
  marginile ei (cel mult `adancime`).
- **Ordinea în corpusul de aur:** v45 adaugă podeaua pe degroșarea și pe finisarea vazei, după zona din v44; `ISTORIE` ține v44
  la `fc25ec1` și v45 la commit-ul unirii (`3c59ce3`). Versiunile v1 … v44 ies octet cu octet ca pe `main`.

## Ce nu se face acum

- Podeaua nu se arată pe planșă și nu se citește în fișa operației ca număr (lucrarea o socotește la export); dacă owner-ul o
  vrea văzută, o felie a ei.
- Rolul nu schimbă finisările și degroșările care există deja: doar cele noi primesc câmpul.
