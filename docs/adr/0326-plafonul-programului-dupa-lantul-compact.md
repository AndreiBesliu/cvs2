# ADR 0326: Plafonul programului, după lanțul compact

**Starea:** acceptat pe 12.12.2026, cu **b) 12 000 000, cu condiția din recomandare**. Owner-ul, prin sesiunea principală:
„mergem cu recomandarile tale”. Propus tot pe 12.12, la cererea sesiunii principale, după 18.1↑h-16 („Scrie ADR-ul nou al
plafonului ca propunere […]: cifrele din CI; un loc gol pentru măsura owner-ului […]; întrebarea plafonului, cu recomandarea
ta”). **În cod, plafonul rămâne 2 000 000 de linii** până la cele trei condiții de la „Decizia”. Doar documente. Linia
reliefului.

**Continuă:** ADR 0324 („După 5, cu cifrele măsurate în browser și pe calculatorul tău, plafonul programului (și al punctelor)
poate urca, la cuvântul tău, într-un ADR nou”); ADR 0023 (plafoanele stau pe artefact, T23: „se reglează cu capacitatea
senderului, în etapa 3”); ADR 0310 (condiția de lucru: relieful de 4000², pasul lateral 0,3, adică ~10,6 M de linii).

## Ce s-a schimbat de la ADR 0324

Lanțul compact e întreg (feliile 18.1↑h-11 … h-16, pe ramura `wip/19.1-relief2`, vârful `33e37409`, completul 48992996828 verde):
relieful scrie blocuri de tăieri, iar simularea, traseul, animația, coliziunea, ieșirea din foaie, tăișul, postul, estimarea și
senderul le citesc fără să le desfacă, pe octeți, fără un obiect pe linie. Programul scris e același, octet cu octet.

## Cifrele

**Măsurate în CI** (completul 48992996828, pe `33e37409`, `sender.milioane.test.ts`): senderul trece programul la emulatorul GRBL,
exact, fără pierderi, cu suma niciodată peste 128 de octeți:

| Liniile | Timpul în CI |
|---:|---:|
| 1 M | 11,2 s |
| 10 M | 101 s |
| 20 M | 210 s |

**Măsurate în containerul liniei** (Node 26, `node --expose-gc scripts/masura-blocuri.ts 3`; memoria = `heapUsed` + `arrayBuffers`,
la capăt, cu rezultatul ținut). Coloanele de la 10,6 M (4000², pasul 0,3), 12 M și 20 M sunt socotite din costul pe mișcare:

| Consumatorul | măsurat | pe mișcare | 10,6 M | 12 M | 20 M |
|---|---|---:|---:|---:|---:|
| programul în IR (blocurile) | 32 B pe tăiere | 32 B | 0,32 GiB | 0,36 GiB | 0,60 GiB |
| postul (`posteaza`, GRBL 1.1) | 1,5 M: 2 098 ms, +123 MiB | 86 B, 1,4 µs | 0,87 GiB, 15 s | 0,98 GiB, 17 s | 1,6 GiB, 28 s |
| G-code-ul scris (în rezultatul postului) | 1,5 M: 40 MiB | 28 B | 0,28 GiB | 0,32 GiB | 0,52 GiB |
| estimarea (o limită pe mișcare) | 1,5 M: 4 941 ms, +108 MiB | 75 B, 3,3 µs | 0,76 GiB, 35 s | 0,86 GiB, 40 s | 1,4 GiB, 66 s |
| simularea (`pregatesteProgram`) | 3 M: 567 ms, +244 MiB | 85 B, 0,2 µs | 0,86 GiB, 2 s | 0,97 GiB, 2 s | 1,6 GiB, 4 s |
| traseul (`siruriDinProgram`) | 3 M: 318 ms, +61 MiB | 21 B, 0,1 µs | 0,21 GiB | 0,24 GiB | 0,40 GiB |
| încărcarea senderului | 1,5 M: 237 ms, +6 MiB | 4 B, 0,2 µs | 0,04 GiB, 2 s | 0,05 GiB, 2 s | 0,08 GiB, 3 s |

Rândul postului cuprinde și G-code-ul scris (rândul de sub el e partea lui). Înainte de lanț, aceleași măsuri erau: postul 3 722 ms
și +447 MiB, estimarea 9 173 ms și +294 MiB, simularea 1 600 ms și +1 508 MiB, traseul 859 ms și +586 MiB, încărcarea senderului
6 115 ms și +181 MiB.

**Ieșirea din foaie are o limită care nu e de memorie** (recenzia lanțului, 14.12.2026). Când programul iese din foaie,
`iesireDinFoaie` (`src/cam/iesire.ts`) face amprenta cu `JSON.stringify` pe tot programul desfăcut: 83,1 caractere pe mișcare
(măsurat pe placa 19: 29 661 de mișcări, 2 464 663 de caractere). Un șir V8 are cel mult ~537 M de caractere, deci peste ~6,4 M
de mișcări care ies din foaie, exportul cade cu `RangeError`. La plafonul de azi (2 M) merge. La 10,6 M sau 12 M, nu. Partea de
`desfaMiscari` mai ține, pe deasupra, câte un obiect pe mișcare. Felia 18.1↑h-17 o repară întâi (mai jos).

**Vârful workerului CAM la export** (socotit, ca margine de sus: programul în IR, rezultatul postului și estimarea, ținute deodată):
~1,95 GiB la 10,6 M, ~2,2 GiB la 12 M, ~3,6 GiB la 20 M. Cotele se socotesc înainte, pe bazinul de workere (18.1↑h-8), și se
eliberează; la 4000², pasul 0,3, refuzul de azi vine după ele, în 84 s, într-un fir (18.1↑h-10).

## Măsura owner-ului (de completat)

Cifrele de sus sunt din Node, într-un container. În browser memoria și timpul pot fi altele, deci decizia cere măsura ta:

1. **Pe calculatorul tău, în repo** (Node 26, după `npm ci`):

   ```
   node --expose-gc scripts/masura-blocuri.ts 3
   ```

   | Consumatorul | timpul | memoria |
   |---|---|---|
   | simularea, pe blocuri | | |
   | traseul, pe blocuri | | |
   | postul | | |
   | estimarea | | |
   | încărcarea senderului, pe octeți | | |

2. **În browser, pe instanța de test** (după ce lanțul e unit în `main` și publicat): un relief de 4000² (o imagine de 4000 × 4000
   px, celula 0,1 mm, deci 400 mm), finisarea cu bila Ø3, **pasul lateral 1,7 mm** (sub plafonul de azi; refuzul de la pasul 0,3
   spune în jurul cărui pas încape), apoi „Exportă G-code”. În Managerul de activități al browserului (Shift + Esc, în Chrome și
   Edge), vârful memoriei filei și al workerului ei; apoi aceeași finisare cu pasul 0,3, până la refuz.

   | Ce | timpul | memoria la vârf (fila, workerul) | liniile |
   |---|---|---|---|
   | exportul cu pasul 1,7 mm | | | |
   | pasul 0,3, până la refuz | | | — |

## Întrebarea: la cât urcă plafonul programului

- **a) Rămâne 2 000 000.** Relieful mare se taie în mai multe programe (sau cu pasul mai mare); nimic nu se schimbă.
- **b) 12 000 000 (recomandat):** cuprinde condiția din ADR 0310 (4000², pasul 0,3, ~10,6 M de linii), cu loc de vreo 13 %. Senderul
  e probat la 20 M, peste el. Vârful workerului CAM, socotit, ~2,2 GiB. **Cu o condiție:** măsura ta din browser, cu pasul 1,7 mm
  (~2 M de linii), înmulțită cu 6, să rămână sub ~3 GiB pe worker și sub câteva minute la export. Dacă iese mai mult, plafonul ia
  cea mai mare valoare care încape în ~2,5 GiB, socotită din costul pe linie măsurat de tine.
- **c) 20 000 000** (cât e probat senderul și cât e plafonul punctelor): vârful workerului CAM, ~3,6 GiB, aproape de cât ține un
  worker în browser. Nu-l recomand fără o măsură în browser care să arate loc.

Plafonul punctelor (`PUNCTE_FINISARE_MAXIM`, 20 M) rămâne o pază a memoriei înaintea cotelor, neschimbat la toate trei.

**De știut, la oricare:** un program de milioane de linii scurte cere și firul senderului. La 115 200 baud trec ~11 500 de octeți
pe secundă, adică ~400 de linii de 28 de octeți. 10,6 M de linii înseamnă deci cel puțin ~7 ore doar de transfer. La pași de
0,05 mm și un avans peste ~1 200 mm/min, linia vine mai încet decât o taie mașina, iar mașina poate sacada. Asta nu ține de
plafon (e la fel și sub 2 M) și nu se decide aici: o arată placa 18 tăiată cu pasul fin, pe mașina ta.

## Decizia (12.12.2026)

**b) 12 000 000**, cu condiția din recomandare: măsura owner-ului din browser, cu pasul 1,7 mm (~2 M de linii), înmulțită cu 6,
rămâne sub ~3 GiB pe worker și sub câteva minute la export. Dacă iese mai mult, plafonul ia cea mai mare valoare care încape în
~2,5 GiB, socotită din costul pe linie măsurat de owner.

`PLAFON_LINII` se schimbă în cod (felia 18.1↑h-17) abia când sunt îndeplinite toate trei:
1. lanțul 18.1↑h-11 … h-16 e în `main` și pe instanța de test, după recenzie;
2. owner-ul a completat cele două tabele de la „Măsura owner-ului”;
3. condiția de mai sus e îndeplinită de măsura lui.

Până atunci, plafonul rămâne 2 000 000. Felia 18.1↑h-17 nu pornește înainte, iar dacă măsura nu îndeplinește condiția, valoarea
plafonului se socotește din ea, ca mai sus.

## Felia 18.1↑h-17 (după cele trei condiții)

- **Întâi, amprenta ieșirii din foaie fără șirul întreg:** pe bucăți, peste mișcările citite pe loc (ca postul și estimarea), fără
  `desfaMiscari` și fără `JSON.stringify` pe tot programul. Proba: amprentele de azi, aceleași, pe corpus și pe plăcile 18 și
  19, plus un program care iese din foaie peste ~6,4 M de mișcări. Fără ea, plafonul nu urcă peste ~6 M, oricare ar fi măsura.
- `PLAFON_LINII` (`src/ir/ir.ts`) ia valoarea aleasă; postul o reexportă, iar refuzul devreme al reliefului (18.1↑h-10) o citește
  de acolo. Probele plafonului (`reliefFinisare.plafonLinii.test.ts`) îl citesc simbolic, deci rămân.
- Proba senderului din complet rămâne la cel puțin plafonul nou (azi, 20 M).
- Programele care ies azi, octet cu octet: plafonul doar lasă să treacă programe mai mari.

## Se redeschide dacă

- măsura din browser arată un vârf peste ~3 GiB pe worker la plafonul ales;
- proba senderului pe emulator nu mai trece la plafon;
- placa 18 tăiată cu pasul fin arată că mașina sacadează la avansul de lucru: atunci întâi rărirea punctelor (ADR 0324, „Mai
  puține puncte pe linie”), nu un plafon mai mare.
