# ADR 0296: Relieful exportat ca STL sau OBJ, închis cu bază sau deschis, cu toleranță

**Starea:** propus pe 21.12.2026 de linia exportului, la „ok, continua cu recomandarile liniilor” al owner-ului (21.12,
dimineața, în sesiunea principală: „exportul, felia pe care o recomandă din notă, din ADR 0295 sau din prag”). Alegerile de
mai jos sunt cu recomandarea aplicată; owner-ul le poate întoarce. Al șaselea număr al intervalului 0290–0299, al liniei
exportului (ramura `wip/28.8-export`, canalul `export`). Feliile sunt 24.1↑a… (aduse din etapa 24, „Relieful 5: texturi,
export STL, biblioteca, laserul 3D”).

## De ce

Rândul 70 din prag, „Export relief ca STL / OBJ (deschis sau închis cu bază plană), cu toleranță”, e v1 și e „de făcut”.
Relieful se face și se taie în aplicație (ADR 0310–0325), dar nu iese din ea decât ca imagine pe 16 biți (ADR 0322) sau ca
G-code. Un STL închis îl duce la o imprimantă 3D (o litofanie, o plăcuță în relief), la alt program de CAM sau la un client.
Un STL deschis (doar suprafața) e ce cer programele care pun singure baza.

Ales din rândurile rămase ale liniei pentru că e v1, nu atinge G-code-ul, documentul sau serverul, iar pornirea nu crește
(codul vine la primul clic). Mașinile cu nume (ADR 0295, 4b) rămân la cuvântul owner-ului: sunt un confort, nu un rând de
prag.

## Întrebările, cu recomandarea în față

1. **Unde se exportă.**
   - **a (aplicat):** în panoul reliefului ales, lângă „Exportă ca imagine pe 16 biți…”: relieful acela, cu straturile lui
     vizibile, ca la imagine.
   - b: și un cartonaș „STL” în fereastra „Exportă”, cu toate reliefurile foii active într-un fișier, la locul lor.
2. **Ce formă are plasa.**
   - **a (aplicat):** la alegere, „Închisă, cu bază” (implicit: suprafața, pereții până la o bază plană și baza; bună de
     tipărit sau de dat altui program) sau „Doar suprafața”. Baza stă la grosimea aleasă (implicit 2 mm) sub cel mai jos
     punct dintre planul zero și relief.
   - b: doar închisă.
3. **Ce înseamnă toleranța.**
   - **a (aplicat):** plasa se simplifică doar cât fiecare punct al grilei reliefului rămâne la cel mult toleranța (pe
     verticală) de suprafața exportată; implicit 0,02 mm. La toleranța 0, suprafața trece prin fiecare punct al grilei (se scot
     doar punctele care stau pe un plan cu vecinele lor).
   - b: o reducere a grilei (1/2, 1/4…), fără nicio garanție a abaterii.
4. **Cum stă relieful în fișier.**
   - **a (aplicat):** în sistemul reliefului: X și Y de la colțul grilei, în mm, la mărimea de pe foaie (cu scara piesei,
     ca lucrarea, `reliefElement.ts`), Z = 0 la planul zero, înălțimile neschimbate de scară (ca lucrarea); fără rotirea,
     oglindirea și locul de pe foaie.
   - b: cum stă pe foaie (rotit, oglindit, la X și Y ai foii).
5. **Ce fișiere.**
   - **a (aplicat):** STL binar și OBJ (text, cu vârfurile o singură dată).
   - b: și STL text (ASCII), de ~5 ori mai mare.

## Ce face

- **Plasa** (`src/relief/plasa.ts`, pură, în workerul reliefului, cererea `spre-plasa`): compusul straturilor vizibile (ca la
  imagine; felia reliefului, ADR 0394, nu se aplică: fișierul e relieful, nu ce se taie dintr-o felie), cu vârfurile în
  centrele celulelor: X = (i + ½) · c, Y = (j + ½) · c, Z = compusul. Plasa acoperă deci (nx − 1) · c × (ny − 1) · c, cu o
  jumătate de celulă mai puțin pe fiecare margine decât relieful.
- **Simplificarea**: o rețea de triunghiuri dreptunghice (RTIN, Evans, Kirkpatrick și Townsend, 2001), scrisă de noi, pe
  dale de 256 × 256 de celule (ca dalele reliefului), cu **eroarea adevărată** a fiecărui triunghi: cea mai mare abatere a
  punctelor grilei din el față de planul lui (nu eroarea ierarhică din literatură, care se poate aduna peste toleranță).
  Un vârf e la nivel cel mai mare dintre erorile celor două triunghiuri a căror ipotenuză o înjumătățește și ale copiilor lor,
  deci plasa n-are joncțiuni în T. Pe marginile comune ale dalelor, semnul „se împarte” al unui punct e pus dacă e pus în
  oricare dintre cele două dale, apoi urcă din nou în arborele fiecăreia, până nu se mai schimbă nimic: pe o margine comună
  rămân exact punctele cerute de una dintre dale, aceleași de ambele părți, deci dalele se lipesc fără găuri și fără
  joncțiuni în T. Triunghiurile care trec peste marginea grilei se despart până la celulă, iar cele din afară se lasă.
- **Închisă**: pereții urmează conturul suprafeței, de la fiecare punct al marginii până la bază; baza e un evantai din
  centrul ei. Fiecare muchie e a exact două triunghiuri, cu sensuri opuse; normalele ies în afară.
- **Plafonul**: 10 000 000 de triunghiuri (~500 MB de STL). Peste el, exportul se refuză, cu numărul și cu sfatul de a mări
  toleranța.
- **Fișierele** (`src/relief/fisierPlasa.ts`, pure; în `src/relief`, fiindcă workerul reliefului nu poate importa din `src/io`): STL binar (antetul de 80 de octeți „cncvs2 relief, mm”, normala fiecărei
  fețe, coordonatele Float32), OBJ (`v`, `f`, cu un comentariu de cap); numele, din numele reliefului.
- **În panou** (felia 24.1↑b): fișierul, forma, grosimea bazei, toleranța, „Exportă”; starea (se scrie, gata cu N triunghiuri,
  un strat lipsă din browser, peste plafon, o greșeală).

## Feliile

| # | Felia | Ce aduce |
| --- | --- | --- |
| 24.1↑a | Plasa și fișierele | Plasa reliefului (RTIN pe dale, eroarea adevărată, închisă sau deschisă), STL binar și OBJ, cererea `spre-plasa` a workerului reliefului; probele: abaterea fiecărui punct al grilei, etanșeitatea, sensul fețelor, volumul. Fără interfață. |
| 24.1↑b | În panoul reliefului | „Exportă ca STL / OBJ…”, cu alegerile și starea; proba din browser citește fișierul descărcat. |

## Ce nu se schimbă

- Documentul, serverul, regulile, G-code-ul: exportul doar citește relieful.
- Pornirea: plasa și scriitorii vin în workerul reliefului și în panou, aduse la cerere.
- Imaginea pe 16 biți (ADR 0322), neatinsă.

## Se redeschide dacă

- Owner-ul alege 1b (toate reliefurile foii, din fereastra „Exportă”), 2b, 4b sau 5b.
- Modelele 3D (ADR 0350) vor și ele un export: plasa lor e deja STL, deci altă felie, altă întrebare.
- Pregătirea pentru imprimare (rândul 134, v2: suporturi, puncte de contact) cere mai mult decât o plasă închisă.
