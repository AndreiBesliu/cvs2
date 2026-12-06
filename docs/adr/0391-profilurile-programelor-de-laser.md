# ADR 0391: Profilurile programelor de laser

**Starea:** propus pe 06.12.2026, în sesiunea cloud a liniei frezelor (ramura `wip/16.B-etapa16`), la răspunsul owner-ului la
întrebările laserului, adus de sesiunea principală: **„Vreau sa pot exporta pentru laser pentru orice soft.”** Al doilea număr
al intervalului 0390–0399. **Linia merge înainte cu recomandările** (regula din 25.11 și 27.11); răspunsurile owner-ului pot
schimba orice felie care nu e încă unită. Lărgește ADR 0390: exportul laserului nu mai e legat de LightBurn și RDWorks.

## Ce e azi

- **ADR 0390:** cartonașul „Laser” din fereastra „Exportă” scrie un SVG (pentru LightBurn) sau un DXF (pentru RDWorks), cu trei
  straturi, pe culori pure: tăierea roșie (`#ff0000`), marcarea albastră (`#0000ff`), gravarea neagră (`#000000`), cu numele
  `TAIERE`, `MARCARE`, `GRAVARE`, linii de 0,1 mm, fără umplere, totul într-un fișier.
- Alt program de laser citește fișierul altfel: unele fac straturile după culoare, altele după umplere, altele după grosimea
  liniei, iar unele nu fac deloc straturi.

## Ce citesc programele (referință funcțională)

Doar ce spune documentația sau ce spun atelierele care le folosesc; ce n-am putut citi din container rămâne **de verificat pe
programul owner-ului**, nu ghicit.

- **LightBurn:** un strat pe fiecare culoare a paletei; la import (SVG, DXF, PDF, AI), o culoare merge pe stratul paletei cu
  aceeași culoare, una din afara paletei pe cea mai apropiată (ADR 0390). Umplerea e felul stratului, nu al fișierului.
  *De verificat:* valorile RGB exacte ale paletei.
- **RDWorks** (Ruida): straturi pe culoare, DXF și AI. *De verificat:* SVG-ul, după versiune.
- **LaserGRBL:** citește SVG, dar nu face straturi sigure după culoare: un ghid Creality spune că nu are straturi, iar atelierele
  despart fișierul pe culori și pornesc câte o lucrare pe fiecare ([wiki Creality][creality], [LaserGRBL #2114][lgrbl]).
  *De verificat:* ce face versiunea owner-ului cu culorile unui SVG.
- **xTool Creative Space:** la importul unui fișier vectorial cu mai multe culori face un strat pe fiecare culoare, cu 8 culori
  ale lui ([note de versiune V1.3][xtool13], [straturile][xtoolstr]); straturile se taie de sus în jos. *De verificat:* cele 8
  culori și dacă xTool Studio (noul nume) face la fel.
- **Glowforge:** o formă umplută, fără linie, se gravează; o linie fără umplere se taie; culorile diferite ale liniilor fac pași
  separați ([forumul Glowforge][gf1], [ghidul FGCU][gf2]). Marcarea („score”) se alege în aplicația lui, nu prin culoare.
  *De verificat:* cum arată pașii în aplicația de azi.
- **Driverele de imprimare** (Epilog, Trotec JobControl, Universal): programul de desen „tipărește” spre laser; o linie
  „hairline” (la Epilog, 0,001″ = 0,0254 mm = 0,072 pt) e o tăietură vectorială, iar o linie mai groasă sau o umplere se
  gravează ca imagine; culoarea RGB exactă alege setarea din „Color Mapping” ([Epilog][ep1], [grosimile Epilog][ep2]).
  *De verificat:* pragul hairline la Trotec JobControl și la Universal (sursele spun 0,01 mm, respectiv 0,001″) și paletele lor.
  **Trotec Ruby** nu mai cere hairline: face straturile după culoare ([Ruby][ruby]).
- **Inkscape, Illustrator, CorelDraw:** citesc SVG (cu straturile Inkscape ca grupuri) și PDF; omul face apoi ce cere driverul
  sau programul lui.

## Decizia (propusă)

### §1 Profilul programului

Un profil spune cum arată fișierul laserului pentru un program; lucrul de dinainte (straturile din ADR 0390 §2, ordinea din §4,
schimbarea unui fel doar pentru export) rămâne același. Câmpurile:

| Câmpul | Ce spune |
|---|---|
| **formatul** | SVG, DXF sau PDF (scriitorii exportului 2D, ADR 0088, ADR 0089) |
| **culorile** | culoarea fiecăruia dintre cele trei straturi, `#rrggbb` |
| **numele straturilor** | numele fiecărui strat în fișier (grupul SVG, stratul DXF, stratul PDF); ASCII, 1–31 de caractere: litere, cifre, `_` și `-` |
| **grosimea liniei** | în mm, 0,001–1; „hairline” e 0,0254 (0,001″) |
| **fișierele** | un fișier, sau câte unul pe strat, într-o arhivă (pentru programele care nu despart straturile după culoare) |
| **gravarea** | ca linie (conturul) sau ca suprafață umplută (pentru programele care gravează umplerea); umplută doar în SVG și PDF |

Nu e nevoie de alt format: SVG, DXF și PDF acoperă programele de mai sus (EPS-ul exportului 2D rămâne la cerere, întrebarea 6).

### §2 Profilurile gata

| Profilul | Formatul | Linia | Fișierele | Gravarea | Pentru |
|---|---|---|---|---|---|
| **LightBurn** (implicit) | SVG | 0,1 | unul | linie | LightBurn; octet cu octet exportul SVG de azi |
| **RDWorks** | DXF | — | unul | linie | RDWorks (Ruida); octet cu octet DXF-ul de azi |
| **LaserGRBL** | SVG | 0,1 | câte unul pe strat | linie | LaserGRBL, LaserWeb și alte programe fără straturi pe culori |
| **xTool Creative Space** | SVG | 0,1 | unul | linie | xTool (straturile după culoare) |
| **Glowforge** | SVG | 0,1 | unul | umplută | Glowforge (umplerea se gravează) |
| **Drivere de imprimare** | PDF | hairline (0,0254) | unul | umplută | Epilog, Trotec JobControl, Universal, din programul de desen |
| **SVG general** | SVG | 0,1 | unul | linie | Inkscape, Illustrator, CorelDraw, Trotec Ruby și orice program care citește SVG |
| **Personalizat** | la alegere | la alegere | la alegere | la alegere | orice alt program (§3) |

Toate pornesc cu aceleași culori (roșu, albastru, negru) și aceleași nume (`TAIERE`, `MARCARE`, `GRAVARE`): convenția
atelierelor și chiar culorile cerute de driverele de imprimare ([Epilog][ep1]); paletele exacte rămân de verificat.

### §3 Personalizat

Omul reglează toate câmpurile din §1, pornind de la profilul ales înainte. Personalizatul e ținut în browser
(`cncvs2.laser.personalizat`, `v: 1`), iar profilul ales, la fel (`cncvs2.laser.profil`); nu intră în document și nu pleacă pe
server (întrebarea 4). O valoare greșită (o culoare care nu e `#rrggbb`, două straturi cu aceeași culoare sau același nume, un
nume cu alte caractere, o grosime în afara marginilor) se spune lângă câmp și oprește „Exportă”. Cu DXF, gravarea e doar linie.

### §4 Scriitorii

Vectorii laserului primesc **stilul straturilor** (`stilLaser`: culorile, numele, grosimea, gravarea umplută), citit de
scriitorii SVG, DXF și PDF doar pentru straturile laserului. Fără stil, exportul 2D rămâne octet cu octet. Cu profilurile
LightBurn și RDWorks, fișierele sunt chiar cele de azi (aurul plăcii 17, corpusul laserului).

### §5 Gravarea umplută

Contururile gravării se scriu ca **câte o cale pe operație, umplută par-impar**, fără linie: un buzunar cu insule se gravează
fără ele, ca în CNC. În SVG, `fill-rule="evenodd"` (cercul, ca două arce); în PDF, `f*`. Tăierea și marcarea rămân linii.

**Precizare (recenzia 47633004840):** par-impar doar înăuntrul unei operații (cu insulele ei), în instanța ei, nu peste tot
stratul. Două operații care se suprapun (un V-carve într-un buzunar, un buzunar în trepte, două buzunare care se ating) se
anulau în locul comun, într-o singură cale par-impar: textul ieșea gol exact unde CNC-ul taie mai adânc. Acum fiecare operație e
calea ei, deci locul comun se umple de două ori (ca în CNC, unde ambele operații trec pe acolo). Grupa vine din vectorii
laserului (`grupeUmplere`: operația elementului, aceeași care îi dă stratul), iar scriitorii o citesc (`peGrupeUmplere`).

**LightBurn** (profilul lui scrie gravarea ca linie: fiecare entitate a stratului e un `<path>` sau un `<circle>` al ei, în grupul
stratului, fără nicio grupare pe operație; umplerea o pune omul pe strat). **Ce e sigur, din fișier, nu din LightBurn:** o insulă
a unui buzunar și o formă gravată în același buzunar (pe `CORPUS_LASER_SUPRAPUSE`: cercul `ins`, R5, și V-carve-ul `lit`, 8 × 6)
sunt amândouă contururi închise, pe același strat, de aceeași culoare, cuprinse întregi în buzunar. Nimic din fișier nu le
deosebește, deci orice regulă a lui LightBurn le tratează la fel: ori iese și V-carve-ul gol, ori se gravează și insula. Cu
exportul de azi, LightBurn **nu poate** da rezultatul CNC-ului pe o gravare care are și insule, și forme gravate peste altele.
**Ce se știe din documentația și forumul lui** ([lbfill], [lbforum]; gazda documentației nu se poate citi din container, deci
sunt citite înainte, nu acum): „Fill All Shapes at Once” (implicit) umple tot stratul deodată și lasă gol unde două forme se
suprapun; „Fill Shapes Individually” umple fiecare formă singură; „Fill Groups Together” umple formele grupate împreună.
**De verificat pe programul owner-ului:** ce face „Fill Shapes Individually” cu o formă cuprinsă întreagă în alta (gaură sau
formă umplută); dacă un `<g>` din SVG devine grup în LightBurn; dacă „Fill Groups Together” umple fiecare grup după regula
par-impar, separat de celelalte. **Ce spune manualul** (recenzia 47641725680): ce nu poate face LightBurn cu exportul de azi;
„Fill All Shapes at Once” pentru gravările cu insule, fără forme gravate peste altele; „Fill Shapes Individually” pentru forme
care se suprapun doar în parte; pentru gravările cu amândouă, profilurile care primesc umplerea gata făcută, pe operație
(Glowforge și driverele de imprimare: fișierul lor e chiar rezultatul CNC-ului, probat de oracolul Python pe
`laser-suprapuse-*`).

**Propunerea, nu în 17.D↑f (întrebarea 7):** în SVG-ul LightBurn, formele fiecărei operații într-un `<g>` al lor, în grupul
stratului, pentru „Fill Groups Together”: buzunarul cu insula lui ar fi un grup (umplut par-impar), iar V-carve-ul alt grup,
deci fiecare ca pe CNC. Merge doar dacă LightBurn face din `<g>` un grup și umple grupele separat (de verificat, mai sus).
Schimbă octeții profilului LightBurn (azi chiar exportul din ADR 0390) și aurul plăcii 17, deci are felia ei, după ce owner-ul
încearcă LightBurn.

### §6 Câte un fișier pe strat

O arhivă stocată (`scrieZip`, aceeași cu „Toate foile”), cu câte un fișier pe stratul care are forme, numerotat în ordinea în
care le face laserul: `1-GRAVARE.svg`, `2-MARCARE.svg`, `3-TAIERE.svg` (cu numele straturilor profilului). Fiecare are aceeași
pagină, deci se suprapun exact.

### §7 Probele

- **Pe hârtie**, pe fiecare profil: culorile, numele, grosimea, felul gravării, formatul, numărul fișierelor, citite din fișier.
- **Octet cu octet:** LightBurn și RDWorks față de exportul de azi (aurul plăcii 17 și corpusul laserului); exportul 2D fără
  stil, neschimbat.
- **Oracolul Python** (`test/oracles-py/export2d_laser.py`): corpusul laserului scris și cu profilurile cu gravarea umplută și
  hairline (PDF, prin PyMuPDF: culorile, grosimea, umplerea par-impar) și cu cel pe straturi (arhiva: un fișier pe strat, aceleași
  forme ca fișierul întreg).

### §8 Feliile

| Felia | Ce aduce | Documentul |
|---|---|---|
| 17.D↑f | profilurile (§1–§6), alegerea în fereastră, Personalizat, manualul, probele; fișa plăcii laserului (17.D↑c) pe profiluri | neschimbat |

## Implementarea (17.D↑f)

Gata pe 06.12.2026, pe ramura liniei, cu recomandările aplicate (1a–6a):
- **Modelul** e pur, în `src/io/profilLaser.ts`: `PROFILURI_LASER` (§2, LightBurn primul), `problemeProfil` (§3, câte o problemă
  pe câmp), `stilDinProfil` (umplerea doar în SVG și PDF), `textPersonalizat` / `personalizatDin` (`v: 1`).
- **Scriitorii** (`svgExport.ts`, `dxfExport.ts`, `pdfExport.ts`) citesc `VectoriFoaie.stilLaser` doar pe cele trei straturi
  ale laserului; fără el (exportul 2D, cotele), aceiași octeți ca înainte. LightBurn și RDWorks scriu fișierele de dinainte,
  octet cu octet (aurul plăcii 17 neschimbat).
- **Gravarea umplută** (§5): câte o cale par-impar pe operație (`grupeUmplere`, `peGrupeUmplere`); bucățile la rând ale unui
  element care se leagă cap la cap fac o sub-cale (`subcai`), deci un contur amestecat, scris în bucăți, se umple întreg; cercul
  e două arce; o cale deschisă rămâne linie. Oracolul Python are și corpusul gravării suprapuse (`laser-suprapuse-*`), cu puncte
  de pe hârtie judecate par-impar pe fiecare cale.
- **Arhiva** (§6): `scrieZip` (stocată), `1-GRAVARE.svg`… numerotate printre straturile cu forme.
- **Fereastra:** lista „Programul laserului” în cartonașul „Laser”, cu rezumatul (formatul, linia, fișierele, gravarea) și
  nota programului; Personalizat pornește de la programul ales până atunci, cu câmpurile lui și cu culoarea și numele fiecărui
  strat în tabelul straturilor; o problemă stă lângă câmpul ei și oprește Exportă; în DXF, gravarea și linia sunt oprite.
  Alegerea: `cncvs2.laser.profil` și `cncvs2.laser.personalizat`, în browser (`src/app/profilLaserTinut.ts`).
- **Probele:** `test/unit/laser.profiluri.test.ts` (pe hârtie, octet cu octet, Personalizat în cele trei formate, umplerea, PDF-ul,
  arhiva citită cu un cititor al probei, problemele, textul ținut); oracolul Python (`verifica_profiluri`: Glowforge, driverele
  prin PyMuPDF, arhiva LaserGRBL); `test/e2e/export.laser.spec.ts` (lista, PDF-ul, arhiva, Personalizat, problemele, alegerea
  ținută după reîncărcare, telefonul). Otrăvurile: `test/otravuri/17.D-f.py`, 40 / 40, plus șase date de mână oracolului Python (două pe gravarea suprapusă: totul într-o umplere, câte o umplere pe element).
- **Fișa plăcii 17** (partea laserului): fișierele de aur sunt ale profilurilor LightBurn și RDWorks; cu alt program, aceleași
  forme, alt fișier.

## Ce am respins

- **Un profil pentru fiecare model de laser.** Programul decide cum citește fișierul, nu mașina.
- **Formatele proprii ale programelor** (`.lbrn`, `.rld`, `.xcs`, formatul Glowforge): nedocumentate public sau închise (regula
  fără reverse engineering, ADR 0390).
- **Puterea și viteza în profil.** Rămân ale programului laserului (ADR 0390 §2).

## Întrebările pentru owner (cu recomandarea întâi)

1. **Profilurile gata:** a) cele șapte din §2, plus Personalizat; b) mai puține (doar LightBurn, RDWorks și Personalizat);
   c) altele (spune-le). *Recomandat: a.*
2. **Gravarea la Glowforge și la drivere:** a) umplută (cum o gravează ele); b) linie, cu umplerea pusă de om în programul lui.
   *Recomandat: a.*
3. **Linia „hairline” a driverelor:** a) 0,0254 mm (0,001″, pragul Epilog); b) 0,01 mm (mai sigur la Trotec, de verificat).
   *Recomandat: a, cu Personalizat pentru celelalte.*
4. **Personalizatul:** a) în browser; b) și în cont, ca setările cotelor (o felie a ei). *Recomandat: a, până se cere pe două
   calculatoare.*
5. **Numele straturilor:** a) `TAIERE`, `MARCARE`, `GRAVARE` în toate profilurile (ASCII, ca azi); b) în limba aplicației.
   *Recomandat: a: un fișier se citește la fel oriunde.*
6. **Alt format:** a) nimic peste SVG, DXF, PDF acum; b) și EPS sau AI, dacă le cere un program. *Recomandat: a.*
7. **Gravarea cu insule și forme gravate peste altele, în LightBurn** (§5, recenzia 47641725680): a) formele fiecărei operații
   într-un grup al lor în SVG-ul LightBurn, pentru „Fill Groups Together”, într-o felie a ei, după ce încerci în LightBurn că un
   `<g>` din SVG devine grup și că grupele se umplu separat; b) lăsat cum e, cu Glowforge sau driverele de imprimare pentru
   cazul acesta. *Recomandat: a, doar după încercarea în LightBurn (altfel b).*

## Ce rămâne de verificat pe programul owner-ului

Paleta LightBurn (RGB-urile exacte), umplerea lui (§5: „Fill Shapes Individually” cu o formă cuprinsă în alta, `<g>` din SVG
ca grup, „Fill Groups Together” pe fiecare grup), culorile lui xTool, ce face LaserGRBL cu culorile unui SVG, pașii Glowforge de azi,
pragul hairline și paletele la Trotec JobControl și la Universal, SVG-ul în RDWorks. Se trec aici, cu sursa, când vin.

## Se redeschide dacă

- un program al owner-ului (sau al unui atelier din probă) citește fișierul altfel decât spune profilul lui;
- un program cere un format pe care SVG, DXF și PDF nu-l acoperă.

[creality]: https://wiki.creality.com/en/laser-engraver/creality-falcon2-series-troubleshooting/metallic-color-engraving-tutorial
[lgrbl]: https://github.com/arkypita/LaserGRBL/issues/2114
[xtool13]: https://support.xtool.com/article/1053
[xtoolstr]: https://support.xtool.com/article/778
[gf1]: https://community.glowforge.com/t/which-colours-for-cut-engrave-score/23707
[gf2]: https://library.fgcu.edu/glowforge/formatting
[ep1]: https://support.epiloglaser.com/laser-machine/zing/usage-and-operation/using-color-mapping/
[ep2]: https://epiloglaser.com/assets/img/knowledge-base/tl-line-weights.htm
[ruby]: https://troteclaser.com/en/helpcenter/software/ruby/setting-up-and-managing-material-parameters
[lbfill]: https://docs.lightburnsoftware.com/2.0/Reference/CutSettingsEditor/FillMode/
[lbforum]: https://forum.lightburnsoftware.com/t/overlapping-objects-turn-white/25202
