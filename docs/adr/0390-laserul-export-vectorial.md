# ADR 0390: Laserul ca export vectorial pentru LightBurn și RDWorks

**Starea:** propus pe 05.12.2026, în sesiunea cloud a liniei frezelor (ramura `wip/16.B-etapa16`), după burghiele multiple (ADR
0309), la „ok, continua” al owner-ului pentru restul etapei 17 (05.12, prin sesiunea principală). Primul număr al intervalului
0390–0399, dat liniei de sesiunea principală pe 05.12. **Linia merge înainte cu recomandările** (regula din 25.11 și 27.11);
răspunsurile owner-ului pot schimba orice felie care nu e încă unită. Rândul din prag (`ACOPERIRE-ARTCAM-DESKPROTO.md`):
„Laser: tăiere / gravare, plus laser 3D în felii pe Z”, cu decizia din 07.10 (`BRIEF.md` §12): laserul owner-ului e o mașină
separată, cu controler **Ruida (CO2)**, folosită cu RDWorks sau LightBurn, deci rândul din v1 e **un export vectorial**, cu
**straturi pe culori, câte una pentru fiecare setare de putere și viteză**, și feliile pe Z ca straturi sau fișiere. **Fără cod
Ruida propriu** (formatul nu e documentat public; regula exclude reverse engineering-ul). G-code-ul de laser pentru GRBL rămâne în
v1.x.

## Ce e azi

- **Exportul 2D** (ADR 0088, ADR 0089; fereastra „Exportă”, ADR 0294): DXF R2007, SVG, PDF și EPS, cu entitățile exacte (cercul,
  polilinia cu `bulge`, Bézier-ul ca SPLINE), în coordonatele foii, cu **straturile = rolurile** (EXTERIOR, INTERIOR, PE_LINIE,
  PE_O_PARTE, BUZUNAR, GAURIRE, FARA_OPERATIE; FOAIE și COTE la cerere), fiecare cu culoarea lui (`CULORI_SVG`, ACI în DXF).
- Culorile de azi sunt alese pentru citit în CAD, nu pentru un program de laser: LightBurn și RDWorks fac straturile **după
  culoare**, deci un fișier de azi intră acolo cu straturile amestecate sau cu culori care nu se potrivesc paletei.

## Ce fac alții (referință funcțională)

- **LightBurn** face câte un strat pe fiecare culoare a paletei lui (00, 01, …; plus straturile de unelte, T1 și T2). La import (SVG, DXF, AI), o culoare din fișier merge pe stratul paletei cu aceeași culoare; o culoare din afara paletei, pe
  cea mai apropiată (de aici ciocniri: două culori apropiate ajung pe același strat). Puterea, viteza, trecerile și felul stratului
  (linie, umplere, imagine) sunt ale stratului din LightBurn, nu ale fișierului; un atelier le ține în **biblioteca de materiale**
  a LightBurn. Decalajul razei fasciculului (kerf) e tot o setare a stratului. *Valorile RGB exacte ale paletei nu le-am putut citi
  din documentația LightBurn (gazda nu e accesibilă din container): se verifică pe LightBurn-ul owner-ului, înaintea feliei care le
  scrie (§3).*
- **RDWorks** (controlerele Ruida) face la fel: straturi pe culoare, cu puterea și viteza ale stratului; importă DXF și AI (SVG-ul,
  după versiune: de verificat pe RDWorks-ul owner-ului).
- **Programele CAM pentru lemn** exportă pentru laser doar vectori, iar „sensul” fiecărui vector (tăiere, marcare, gravare) îl dă
  culoarea.

## Decizia (propusă)

### §1 Laserul e un format al ferestrei „Exportă”

Lângă G-code, DXF, SVG, PDF și EPS, cartonașul **Laser**: un fișier de vectori pentru LightBurn sau RDWorks, nu un program. Aplicația
nu vorbește cu controlerul Ruida și nu scrie puterea în fișier: puterea, viteza și trecerile rămân ale programului laserului (§2).
Documentul nu se schimbă.

### §2 Straturile laserului, din rolul CNC

Fiecare formă a foii primește un strat al laserului după ce face pe lemn (rolul de azi, ADR 0112):

| Strat laser | Din rolurile | Ce face în programul laserului |
|---|---|---|
| **Tăiere** | exterior, interior, pe o parte (cât foaia sau mai adânc decât grosimea dată) | taie prin material |
| **Marcare** | pe linie (și gravarea pe linie cu freza în V) | o linie arsă, fără să taie |
| **Gravare** | buzunar, V-carve, teșire, textura, pernă | umplerea suprafeței dinăuntru |
| (nimic) | fără operație, găurire, relief, model 3D | nu iese în fișier |

**Precizarea din 17.D↑a-2 (recenzia 47577853477):** tabelul de mai sus nu spunea unde merge un profil mai puțin adânc decât
foaia. Regula e acum adâncimea, pentru orice profil: **prin foaie** (adâncimea scrisă cel puțin grosimea foii, ca „cât foaia”
din ADR 0177) **taie**, pe o parte sau pe linie (o despărțire prin foaie e și ea o tăietură); **mai puțin adânc, marchează**
(o linie arsă la locul ei: pe lemn e o treaptă sau o canelură, nu o tăietură). **Buzunarul prin foaie e o gaură, deci taie;**
mai puțin adânc gravează. Gaura unei incrustații cu pereți drepți (ADR 0175) trece prin foaie oricum ar fi scrisă, deci taie.
V-carve-ul, teșirea (cu perna) și textura gravează la orice adâncime. Găurirea rămâne afară (o gaură pentru cep se face pe CNC).

Fereastra arată tabelul straturilor (culoarea, numele, câte forme), cu schimbarea stratului unei forme sau a unui rol întreg doar
pentru export (nu intră în document). **Puterea și viteza nu se scriu în fișier:** fereastra spune, lângă fiecare culoare, ce
înseamnă; omul își pune o dată setarea în LightBurn (biblioteca de materiale) sau în RDWorks.

### §3 Culorile

Straturile laserului iau **primele culori ale paletei LightBurn** (00 Tăiere, 01 Marcare, 02 Gravare, în ordinea paletei), cu
valorile RGB exacte ale paletei, ca LightBurn să le pună fiecare pe stratul ei fără potrivirea „cea mai apropiată”. Valorile se
scriu în cod abia după ce sunt citite din LightBurn-ul owner-ului (paleta exportată ca fișier, sau citite în fereastra stratului),
cu sursa lângă ele; până atunci, proba judecă doar că straturile au culori diferite și stabile. În DXF, culoarea exactă (codul 420)
și ACI-ul cel mai apropiat (codul 62), ca la cote.

**Precizarea din 17.D↑a:** culorile sunt cele pure, **tăierea roșie (#ff0000), marcarea albastră (#0000ff), gravarea neagră
(#000000)**. Sunt convenția obișnuită a atelierelor cu laser (roșu taie, albastru marchează, negru gravează) și chiar primele trei
culori ale paletei LightBurn (00 negru, 01 albastru, 02 roșu), deci se potrivesc fără „cea mai apropiată” chiar dacă valorile
exacte ale paletei nu se pot citi de aici; ordinea „00 Tăiere, 01 Marcare, 02 Gravare” de mai sus a plecat. Rămân de văzut pe
programul laserului owner-ului: culorile citite din SVG și din DXF, iar în DXF negrul, al cărui ACI (7) e „alb sau negru” în
AutoCAD (culoarea exactă, 420, e neagră).

### §4 Geometria și formatele

- **Aceleași entități exacte ca exportul 2D** (ADR 0088): cercul ca cerc, arcele ca arce, Bézier-ul exact; în mm, cu originea foii.
  Laserul taie **pe linia desenului**: nu decalăm cu raza fasciculului (e setarea stratului în LightBurn, „Kerf offset”).
- **SVG implicit** (LightBurn), **DXF** la alegere (RDWorks; și LightBurn), cu un grup sau un strat pe stratul laserului; liniile
  fără umplere (felul „umplere” e al stratului în programul laserului).
- **Ordinea:** pe fiecare piesă, contururile dinăuntru înaintea celui de afară (ce cade din piesă se taie întâi), deși LightBurn are
  și opțiunea lui pentru asta.
  **Precizarea din 17.D↑a-3 (recenzia 47585778322):** un contur închis e „dinăuntru” după primul lui vârf; o cale deschisă,
  după tot ce taie: e înăuntrul unui contur închis dacă îi trece marginea sau dacă stă toată în el. Așa, o fantă care intră
  în piesă din margine, desenată de afară spre înăuntru, și o tăietură care traversează piesa cu ambele capete afară se taie
  înaintea conturului piesei (înainte, după primul vârf, primeau adâncimea 0, ca rama, iar la egalitate rama se tăia întâi).
  Marginea se trece exact pe laturile drepte; arcele și cubicele căii se judecă pe corzile lor, la cel mult 0,001 mm de curbă.
  **Precizarea din recenzia 47599617696:** fără nicio trecere, partea o spune mijlocul unei corzi, nu primul punct al căii: o
  fantă care pornește chiar de pe marginea piesei, pe oricare latură, e înăuntru. **Și din recenzia 47606396836:** mijlocul
  poate atinge și el marginea (vârful unei crestături), deci partea o spune primul punct al coardei care nu e pe margine:
  mijlocul, apoi sferturile, apoi optimile; o coardă toată pe margine (lipită de o latură) nu taie în contur.
  **Regula de acum (recenzia 47614420078, felia 17.D↑b-3), aceeași în ambele sensuri:** fiecare coardă a căii se împarte în
  toți parametrii în care atinge marginea (trecerile, atingerile în vârfuri, capetele bucăților coliniare cu o latură); o
  bucată dintre doi parametri vecini stă toată de o parte a marginii sau toată pe ea, deci mijlocul ei o judecă: calea taie în
  contur dacă vreo bucată are mijlocul la peste 1e-6 mm de margine și înăuntru. Bucățile de pe margine se sar. „Pe margine”
  e judecat pe mijloc, nu pe toată bucata: o cale care merge la câteva micrometri de o latură, cu un vârf al conturului la
  puțin peste 1e-6 de dreapta ei, poate ieși „pe margine” deși atinge interiorul cu câțiva micrometri (recenzia 47622009955);
  ordinea pe laser e aceeași, fiindcă tăietura fasciculului e de o mie de ori mai lată.
- **Contururile amestecate (o limită, de dinainte, a exportului 2D):** un contur închis făcut din cubice și din linii sau arce
  iese în bucăți deschise (o SPLINE și o LWPOLYLINE în DXF, două căi în SVG), una lângă alta. Decalajul fasciculului cere o formă
  închisă: în LightBurn, bucățile se unesc la import („Close paths with tolerance” / „Auto-join”) sau după, cu „Auto-join”. Un
  contur închis scris ca o singură formă (în SVG o cale cu `C` și `Z`; în DXF cubicele ca biarce, într-o LWPOLYLINE închisă, sub
  0,001 mm, ADR 0033) e o felie a lui, de pus în fața owner-ului odată cu proba pe laser.
- Foaia (contur) și cotele nu ies decât la cerere, pe un strat al lor, „fără ieșire” (ca LightBurn să nu le taie).

### §5 Laserul 3D în felii pe Z (mai târziu)

Feliile unui relief sau ale unui model 3D la pași pe Z, ca straturi ale laserului (câte o culoare pe felie) sau câte un fișier pe
felie, vin într-o felie a lor, după primele trei, cu secțiunile din `src/model3d/sectiuni.ts` (ADR 0342) și din relief. Ce alege
owner-ul hotărăște forma (întrebarea 5).

**Precizarea (06.12, felia 17.D↑d, cu recomandarea 5a; linia merge înainte cu recomandările):**

1. **Ce se feliază:** reliefurile și modelele 3D de pe foaie care au o finisare sau o degroșare (rolul „Relief 3D” / „Model 3D”),
   adică exact ce taie CNC-ul. Un relief sau un model fără operație nu iese, ca orice formă fără operație.
2. **Adâncimea:** grila suprafeței e chiar cea a CAM-ului: cotele compusului (relieful) sau câmpul conservativ (modelul), puse
   cu planul zero al operației (lipsă: vârful la fața plăcii) și cu matricea elementului. Adâncimea fiecărei celule e
   d = min(podeaua, max(0, −z)), unde podeaua e adâncimea operației (finisarea; fără ea, degroșarea). În afara grilei, nimic
   (marginea „perete” a CAM-ului).
3. **Feliile:** cu pasul Δ (mm), felia k (k = 1…K) e regiunea {d ≥ (k − ½)·Δ} (pragul inclus), iar K = numărul de felii cu
   arie: o felie care ar fi doar centre izolate sau o linie de centre chiar la prag nu iese.
   Un punct e ars de n = round(d / Δ) ori, deci abaterea față de adâncime e cel mult Δ / 2 (cu puterea fiecărei treceri
   reglată în programul laserului să ardă Δ). Feliile sunt imbricate: felia k + 1 e cuprinsă în felia k.
4. **Conturul:** izolinia pragului pe grila celulelor (marching squares propriu, fără bibliotecă: `marchingsquares` e AGPL), cu
   un inel de celule „în afară” de jur împrejur, deci orice contur e închis; un vârf stă pe latura dintre două celule, la
   interpolarea liniară a pragului; șaua se hotărăște după media celor patru colțuri. Proprietatea pe care o probează oracolul:
   **fiecare centru de celulă e în felia k exact când d ≥ prag** (par-impar pe contururile feliei), iar fiecare vârf stă la
   prag pe latura lui. Vârfurile coliniare se unesc.
5. **Straturile:** feliile sunt straturi ale laserului (`FELIA-01`, `FELIA-02`…), scrise chiar după gravare, înaintea marcării și
   a tăierii (corectura din 17.D↑d-4: întâi erau după cele trei, deci tăierea venea înaintea feliilor, contra §4), gravate
   umplut în profilurile cu gravarea umplută și ca linie în celelalte (ca stratul GRAVARE), cu culori dintr-o listă fixă de
   culori distincte, alta decât a celor trei straturi. Într-un singur fișier intră câte felii are profilul culori rămase în listă:
   **27** la profilurile gata (30 de culori ale paletei LightBurn, fără cele trei), mai puține la un Personalizat care ia una
   dintre ele (corectura din 17.D↑d-5: întâi limita era 27 pentru orice profil, deci a 27-a felie a unui astfel de Personalizat
   lua culoarea primei și cădea pe stratul ei); peste ele, sau cu un profil „câte un fișier pe strat”, câte un fișier pe strat,
   într-o arhivă, numerotate în ordinea tăierii (5b; tot din 17.D↑d-4: întâi, fișierul celor trei straturi și câte unul pe
   felie, fără ordine). Un strat al profilului nu se poate numi `FELIA-` cu cifre (17.D↑d-5). Culorile exacte pe paleta fiecărui
   program rămân de verificat (ADR 0391).
6. **Fereastra:** în cartonașul „Laser”, cu un relief sau un model pe foaie, „Feliile pe Z”: pasul Δ (implicit 0,5 mm) și câte
   felii ies; fără document nou (pasul e al exportului, ca schimbarea straturilor). Grilele vin din browser, ca la CAM.

Sub-feliile: **17.D↑d-1** feliile pure (`src/io/feliiZ.ts`, cu probele pe hârtie și proprietatea §5.4), **17.D↑d-2** feliile în
exportul laserului (straturile, culorile, arhiva, grilele din browser, fereastra, oracolul Python pe fișier; și manualul, adus din
d-3), **17.D↑d-3** partea feliilor din fișa plăcii, **17.D↑d-4** corectura ordinii (feliile înaintea marcării și a tăierii,
arhiva numerotată), găsită pregătind d-3.

### §6 Probele

- **Oracolul independent e Python** (ca exportul 2D: ezdxf pentru DXF, un cititor SVG), pe corpusul exportului 2D cu rolurile
  amestecate: fiecare formă cu rol iese o dată, pe stratul laserului din tabelul §2, cu geometria egală cu cea a exportului 2D
  (aceleași entități, în aceeași poziție); fără operație, găurire, relief, model: absente; contururile dinăuntru înaintea celui
  de afară; culorile straturilor diferite între ele.
- **Fără laser:** exportul 2D de azi, octet cu octet (DXF, SVG, PDF, EPS).
- **Pe laserul owner-ului:** placa laserului (placaj de 3 mm: o piesă tăiată cu o gaură, o marcare, o gravare), cu fișa ei; tăierea e
  a owner-ului.

### §7 Feliile

| Felia | Ce aduce | Documentul |
|---|---|---|
| 17.D↑a | straturile laserului (§2, pur), SVG și DXF cu culorile lor (§3, §4), oracolul Python | neschimbat |
| 17.D↑b | cartonașul „Laser” în fereastra „Exportă”, tabelul straturilor, schimbarea stratului pentru export, manualul | neschimbat |
| 17.D↑c | fișa plăcii laserului (fără mașină; tăierea e a owner-ului): partea laserului a plăcii 17, gata pe 06.12 | neschimbat |
| 17.D↑e (propusă, nepornită) | schimbarea stratului **unei forme anume** doar pentru export (§2; în 17.D↑b doar a unui fel întreg); owner-ul a răspuns la întrebarea 6 cu „a” (06.12): nu se face până nu o cere un desen | neschimbat |
| 17.D↑f | profilurile programelor de laser (ADR 0391), la „orice soft” al owner-ului; înaintea fișei plăcii | neschimbat |
| 17.D↑d | feliile pe Z (§5, precizarea din 06.12, cu recomandarea 5a): d-1 pur, d-2 în export și manualul, d-3 placa, d-4 ordinea (feliile înaintea tăierii) | neschimbat |

## Implementarea (17.D↑d-1, 06.12)

`src/io/feliiZ.ts`, pur (importă doar geometria): `feliiPeZ(grila, podeaua, pasul)` dă feliile de sus în jos, fiecare cu pragul
ei și contururile închise, în sistemul foii. Grila are forma `ReliefCam` a CAM-ului (`nx`, `ny`, `celula`, `z` rând cu rând,
matricea), fără să-l importe (`src/io` nu importă `src/cam`). Marching squares pe grila cu inel: laturile se numesc după centrul
din stânga-jos, fiecare pătrat leagă latura „dinăuntru spre afară” de cea „dinafară spre înăuntru” (interiorul în stânga), șaua
după media colțurilor; vârfurile duble și cele coliniare în același sens se unesc, iar un contur rămas sub trei vârfuri (centre
chiar la prag, izolate sau pe o linie) nu iese. Un pătrat cu trei colțuri la prag dă un triunghi (aria ½ celulă²), cum cere
interpolarea liniară. Pe 4000 × 4000 de celule, 12 felii: 2,1 s și 40 MB (local), deci felierea merge într-un worker în d-2.
Probele (`test/unit/feliiZ.test.ts`), scrise întâi: platoul (octogonul cu vârfurile și aria pe hârtie), podeaua, pragul la
jumătate și inclus (platoul la prag, centrul izolat, „L”-ul), șaua în ambele sensuri, gaura (orientarea), matricea și oglindirea,
pasul greșit, plus proprietatea §5.4 pe 60 de grile la întâmplare (centrele în felie exact când d ≥ prag, cu un par-impar al
probei; fiecare vârf la prag pe latura lui; fără vârfuri coliniare; fiecare contur cu arie). Otrăvurile: `test/otravuri/17.D-d1.py`,
15 / 15.

## Implementarea (17.D↑d-2, 06.12)

- **Grila:** cea a finisării, scoasă din `job.ts` în `src/cam/reliefElement.ts` (relieful din compusul straturilor vizibile, cu
  planul zero; modelul din câmpul lui), cu aceleași motive; `src/cam/feliiLaser.ts` (`feliiLaserFoaie`, pur) ia fiecare relief
  sau model cu o finisare sau o degroșare o singură dată, finisarea întâi (podeaua și planul zero ei), și îl feliază. Rulează în
  workerul CAM (cererea `felii-laser`), pe documentul văzut din foaie, cu dalele și câmpurile aduse de firul principal, ca exportul
  (`feliiLaser`, `src/ui/actiuniExportCalcul.ts`). `src/io` nu importă `src/cam`: feliile intră în export ca date (`FeliiLaser`).
- **Straturile:** `exportaLaser(…, felii)` adaugă câte o polilinie închisă pe contur, pe stratul gravării, cu numărul feliei
  (`felie` pe entitate), puse chiar după entitățile gravării (sortarea stabilă din `cuFelii`: DXF-ul scrie entitățile în ordinea
  lor); scriitorii parcurg `straturiScrise` (gravarea, feliile, marcarea, tăierea), deci fără felii fișierele de azi, octet cu
  octet, pe toate profilurile. Numele `FELIA-NN`, culorile din `PALETA_FELII` (27, fără culorile celor trei straturi ale
  profilului; la nevoie se reiau, doar în arhivă). Peste culorile rămase (`feliiPeFisier(profil)`: 27 la profilurile gata), sau
  cu „câte un fișier pe strat”: arhiva, câte un fișier pe strat, `k-NUME.<format>`, în ordinea tăierii.
- **Fereastra:** în cartonașul „Laser”, cu un relief sau un model cu operație pe foaie, „Feliile pe Z”: pasul (0,05–10 mm, implicit
  0,5; al exportului, nu intră în proiect), câte felii ies (calculate la fiecare schimbare, cu anularea celei de dinainte), nota
  arhivei. Cât se calculează, cu un pas greșit sau cu relieful lipsă din browser (motivul spus), **Exportă** e oprit: un fișier
  fără feliile cerute nu pleacă pe tăcute. Nota „nu ies” s-a schimbat: relieful și modelul ies doar ca felii.
- **Probele:** `laser.felii.test.ts` (8: fără felii octet cu octet pe fiecare profil, LightBurn, culorile și Personalizatul,
  Glowforge umplut, RDWorks, PDF, LaserGRBL, peste 27), `feliiLaser.foaie.test.ts` (5, pe documentul plăcii 18: gaura calotei la
  raza de pe hârtie, felia cu felia; dalele lipsă; podeaua finisării înaintea degroșării; planul zero; `reliefuriLaser`),
  `export.laser.felii.spec.ts` (3: pasul, numărul, SVG-ul cu cinci straturi de 32 × 32, arhiva de 50, pasul greșit; fără relief,
  nimic; pe telefon, cu fontul lat). **Oracolul independent e Python** (`test/oracles-py/export2d_laser_felii.py`, pas în
  rapid), pe grila dată pe hârtie în corpusul exportului 2D (`GRILA_FELII`, rotită cu 90°): par-impar pe toate centrele (și pe
  inel), fiecare vârf la interpolarea pragului pe latura lui, orientarea, fără coliniare, culorile distincte și altele decât ale
  celor trei, SVG = DXF, ordinea (feliile înaintea tăierii, în DXF și în SVG), arhiva de 30 de felii, numerotată. Prinde de mână
  pragul la capătul pasului și vârful la mijlocul laturii.
- **Corectura 17.D↑d-4 (06.12, înaintea unirii):** pregătind fișa plăcii, feliile ieșeau după stratul tăierii (și în DXF, după
  entitatea conturului), iar arhiva de peste 27 punea fișierul celor trei straturi alături de felii, fără ordine: la LaserGRBL
  (`3-TAIERE`, apoi `4-FELIA-01`) sau într-un program care urmează ordinea fișierului, piesa s-ar fi decupat înainte să fie
  gravată. Acum: gravarea, feliile, marcarea, tăierea, și arhiva câte un fișier pe strat, numerotate. Probele întâi: ordinea
  grupurilor, a grupurilor PDF, a entităților DXF, numele arhivei; oracolul Python, roșu pe codul de dinainte.
- **Corectura 17.D↑d-5 (06.12, recenzia 47662658644, înaintea unirii):** limita fișierului unic era 27 pentru orice profil, dar
  culorile feliilor sunt paleta fără culorile profilului; un Personalizat cu GRAVAREA `#00e000` (prima din listă) rămânea cu 26,
  iar a 27-a felie lua culoarea primei: în LightBurn și Glowforge, două felii pe un strat, deci, cu umplerea par-impar, zona cea
  mai adâncă ardea mai rar decât round(d / Δ), contra §5.3. Acum limita e a profilului (`feliiPeFisier`, culorile rămase), în
  export și în nota ferestrei; `problemeProfil` refuză un nume de strat `FELIA-` cu cifre (fără majuscule: în SVG ar fi fost
  două grupuri cu același id, în DXF un singur strat). Probele întâi, văzute căzând: exact cazul recenziei (26 de felii într-un
  fișier, 27 în arhivă), toate profilurile la limita lor, cu culori diferite; în fereastră, nota „Peste 26 de felii” la un
  Personalizat și niciuna la LightBurn, cu 27 de felii; numele `FELIA-01` refuzat, cu Exportă oprit.

## Implementarea (17.D↑d-3, 06.12)

Partea feliilor din fișa plăcii 17 (`docs/etape/placa-17.md`, „Partea laserului, feliile pe Z”): o bucată de placaj de 3 mm,
60 × 60, cu o pâlnie conică (centrul în (30, 30), raza 15, adâncă de 1,5), gravată în șase felii cu pasul 0,25, cu diametrele
27,5 … 2,5 pe hârtie, apoi pătratul de 50 × 50 decupat, ultimul. Generatorul (`test/placi/placa-17/felii.ts`) merge pe drumul
aplicației (stratul din grilă, rolul „finisarea reliefului”, ușa, `feliiLaserFoaie`, `exportaLaser`); fișierele de aur SVG și
DXF, cu amprentele în fișă; `test/unit/placa17.felii.test.ts` le cere octet cu octet și le citește cu un cititor al lui:
straturile, ordinea (feliile, apoi tăierea), culorile, fiecare vârf la cel mult 0,01 de cercul de pe hârtie (măsurat: 0,005).
Otrăvurile `test/otravuri/17.D-d3.py`, 7 / 7. Tăierea e a owner-ului: din ea iese cât arde o trecere pe placaj.

## Implementarea (17.D↑a)

Gata pe 05.12, pe `wip/16.B-etapa16` (repornită din `main` după unirea 137), cu recomandările:

- **Straturile** (`src/io/laser.ts`, pur): `stratLaser` din operația formei (prima care o taie, ca exportul 2D): profilul pe o parte
  → TAIERE, pe linie → MARCARE; buzunarul, V-carve-ul, teșirea (și perna ei) și textura → GRAVARE; găurirea, finisarea și
  degroșarea (relieful, modelul 3D) și forma fără operație → nimic (din 17.D↑a-2, după adâncime: precizarea din §2).
  `vectoriLaser` ia vectorii exportului 2D cu stratul laserului (`vectoriFoaie` primește funcția stratului; implicit, rolul de
  azi) și îi pune în ordinea §4: gravarea, marcarea, apoi tăierea dinăuntru în afară (`ordineTaiere`, mai jos). Fără foaie și
  fără cote.
- **Scriitorii:** straturile GRAVARE, MARCARE, TAIERE stau la capătul lui `STRATURI` (în ordinea în care le face laserul), cu
  culorile lor (`CULORI_SVG`, `CULORI_DXF`); în SVG, fiecare formă a unui strat al laserului își poartă și ea culoarea (un program
  care nu moștenește stilul grupului o vede la fel); în DXF, straturile laserului au și culoarea exactă (420). **Exportul 2D
  rămâne octet cu octet** (corpusul exportului 2D și al cotelor, comparate pe
  octeți cu `main`): nu folosește straturile noi, iar scriitorii scriu doar straturile folosite.
- **Fișierul:** `exportaLaser(doc, foaie, 'svg' | 'dxf')`, `cncvs2-laser-foaia-N.svg` / `.dxf`; cartonașul din fereastra „Exportă”
  vine în 17.D↑b.
- **Probele:** `laser.test.ts` (12, după 17.D↑a-3; 10 după 17.D↑a-2: straturile pe toate felurile și adâncimile, ordinea corpusului, cutia fără
  formele care nu ies, geometria egală cu a exportului 2D pe toate bucățile, ordinea tăierii cu calea deschisă și peste buget,
  culorile, SVG-ul, DXF-ul, foaia fără nimic de tăiat și exportul 2D fără straturile laserului, numele cotelor; din 17.D↑a-3, căile
  deschise care intră din margine sau traversează, pe linii, arce și cubice, și munca lor în buget); **oracolul independent
  Python** (`test/oracles-py/export2d_laser.py`, pas în jobul `oracol-export2d`), pe corpusul laserului (`CORPUS_LASER`, scris de
  `scripts/export2d-corpus.ts` ca `laser.svg` și `laser.dxf`): straturile, culorile (420 și 62; `stroke` pe grup și pe formă),
  geometria pe hârtie, absențele, tăierea dinăuntru în afară. 5 otrăvuri date de mână oracolului (ordinea, culoarea gravării,
  culoarea pe formă, 420, găurirea ieșită), toate prinse.
- **Otrăvurile:** `test/otravuri/17.D-a.py`.
- Documentul nu se schimbă; nimic pe server; nicio interfață nouă.

**Reparațiile din recenzia 47577853477 (05.12, felia 17.D↑a-2):**

- **Adâncimea profilului:** `stratLaser(o, grosime)` (precizarea din §2): pe foaia de 18, un profil de 3 (implicitul) nu mai iese
  roșu, tăiat de tot, ci albastru, marcat.
- **Ordinea tăierii** (`ordineTaiere`, pur): adâncimea fiecărui contur tăiat, **închis sau deschis**, e câte contururi închise îi
  conțin primul vârf; înainte, o cale deschisă (de pildă o fantă pe o parte, înăuntrul ramei și după ea în arbore) primea −1,
  deci se tăia în piesa deja căzută. Candidații, după cutii; munca (fiecare cutie comparată și vârfurile măsurate), sub un buget
  (`BUGET_LASER`, 20 000 000). **Peste buget, ordinea după aria cutiei**, crescătoare: un contur cuprins de altul are cutia
  înăuntrul cutiei lui, deci tot dinăuntru în afară (nu ordinea documentului).
- **Numele cotelor:** straturile laserului nu mai sunt rezervate pentru cote. Exportul laserului nu scrie cote, iar un strat al
  cotelor ținut deja cu un nume ca TAIERE ar fi căzut pe implicit fără niciun mesaj.
- **Corpusul** are acum o foaie unde adâncimea contează (6 mm): profile prin foaie (6) și puțin adânci (3), o fantă deschisă
  pe o parte înăuntrul ramei, o tăietură pe linie prin foaie și un buzunar prin foaie; oracolul Python le judecă pe toate
  (12 entități). Trei otrăvuri noi date de mână oracolului (adâncimea ignorată, calea deschisă fără adâncime, buzunarul prin
  foaie gravat), prinse.
- **Proba geometriei** compară toate bucățile fiecărui element, în ordinea lor (înainte, doar ultima), pe un contur amestecat.
- **Contururile amestecate** ies în bucăți deschise (o limită de dinainte a exportului 2D): spusă în §4, cu felia ei propusă.

**Reparația din recenzia 47585778322 (06.12, felia 17.D↑a-3):**

- **Fanta din margine:** adâncimea unei căi deschise se lua numai după primul vârf, deci o fantă care intră în ramă din margine,
  desenată de afară (ramă (20, 20)–(140, 100), calea (0, 50) → (60, 50), scrisă după ramă), primea 0, ca rama, și se tăia după
  ea. Acum (`ordineTaiere`, precizarea din §4) o cale deschisă e înăuntrul fiecărui contur închis pe care îl taie: o coardă a
  ei îi trece marginea (conturul rotit în sistemul coardei, trecerile numărate pe raza orizontală ridicată a lui `inRegiune`,
  cele dintre capete) sau, fără nicio trecere, primul ei punct e înăuntru. Arcele și cubicele căii, pe corzi
  (`ABATERE_COARDA`, 0,001 mm: săgeata arcului; la cubică, max|B''| / 8n²), cel mult 4 096 pe segment. Candidații, contururile
  cu cutia peste cutia căii; munca, corzile × vârfurile conturului, în același buget (peste el, rezerva după aria cutiei).
- **Corpusul** are două căi noi, `margine` și `traversa` (14 entități); oracolul Python judecă acum și căile deschise: niciuna
  nu vine după un contur închis în care taie (Liang–Barsky pe dreptunghiuri, distanța la centru pe cercuri), cu martorul că
  judecata le vede intrând în ramă.

**Reparația din recenzia 47599617696 (06.12, după 17.D↑b):**

- **Fanta pornită de pe margine:** fără nicio trecere, partea căii se lua după primul ei punct. Pe un punct chiar de pe
  margine, raza orizontală ridicată a lui `inRegiune` dă „înăuntru” pe latura de jos și pe cea din stânga a unui dreptunghi,
  dar „afară” pe cea de sus și pe cea din dreapta: o fantă (100, 100) → (100, 85), pornită de pe latura de sus a ramei
  (20, 20)–(140, 100), se tăia după ramă. Acum o cale deschisă taie în contur dacă o coardă îi trece marginea **sau mijlocul
  unei corzi e înăuntru**: fără trecere între capete, interiorul coardei stă de o singură parte a marginii, deci mijlocul ei
  spune partea, oricare ar fi capătul de pe margine. O cale dintr-un singur punct, după punctul ei. Munca unei căi deschise
  față de un candidat, de două ori corzile × vârfurile (trecerea și mijlocul), în același buget.
- **Corpusul** are două fante noi, `sus` și `dreapta`, pornite de pe latura de sus și de pe cea din dreapta a ramei (16
  entități); oracolul Python le judecă (cu martorul că le vede intrând în ramă) și prinde codul de dinainte. Probele unitare:
  câte o fantă pornită de pe fiecare latură, în ambele sensuri, colțul, și două căi pornite de pe margine spre afară, care
  rămân după ramă.
- **O limită rămasă, spusă aici:** peste buget, rezerva ordonează după aria cutiei. Pentru contururile închise ține (un contur
  cuprins de altul are cutia mai mică), dar nu și pentru o cale deschisă care traversează piesa: cutia ei poate fi mai mare
  decât a ramei, deci se taie după ea. Bugetul (20 000 000) e atins doar pe foi uriașe; o rezervă mai bună pentru căile
  deschise e o felie a ei, dacă o cere un desen adevărat.

**Reparațiile din recenziile 47606396836 și 47606388826 (06.12, felia 17.D↑b-2):**

- **Crestătura (47606396836, regresie a lui 17.D↑a-4; regula de aici, înlocuită în 17.D↑b-3):** mijlocul unei corzi poate cădea
  chiar pe margine: o piesă cu o crestătură în V din latura de sus până în (50, 50) și o tăietură (80, 50) → (20, 50), cu
  capetele înăuntru, care atinge vârful crestăturii exact la mijloc; nicio trecere, iar `inRegiune` pe vârf (raza ridicată, în
  crestătură) dă „afară”, deci tăietura venea după piesă, și numai într-un sens. Acum (`taieIn`), fără trecere, partea o spune
  primul punct al coardei la peste `PE_MARGINE` (1e-6 mm) de margine: mijlocul, apoi sferturile, apoi optimile; o coardă toată
  pe margine nu taie în contur. Munca unei căi deschise față de un candidat, de trei ori corzile × vârfurile (trecerea,
  depărtarea de margine, partea), în buget. Corpusul are piesa concavă R, cu tăietura prin vârful crestăturii (18 entități);
  oracolul Python o judecă ca poligon (par-impar, pe 2 000 de puncte ale fiecărei coarde, la peste 1e-6 de laturi), cu martorul,
  și prinde codul de dinainte.
- **Cartonașele pe telefonul culcat (47606388826):** ieșeau de 38–40 px, sub ținta de atingere; acum cel puțin `--tinta`.
  Proba țintelor (`tinteMici`, `export.privire.spec.ts`) cere și lățimea; ea a găsit și mânerul și săgețile ordinii mele, cu
  densitatea mare, de 44 px din 48 (în listă, un `nav`, butoanele ieșeau cu 4 px mai înguste), acum cât ținta.
- **Abaterea de la §2:** spusă în „Implementarea (17.D↑b)”, cu felia 17.D↑e propusă (§7) și întrebarea 6.
- **Mărunțișurile:** mesajul exportului spune „entități”, ca la vectori (un contur amestecat iese în mai multe), iar manualul
  la fel; proba „proiectul nu s-a schimbat” compară latura și adâncimea fiecărei operații înainte și după laser; mesajul unui
  G-code oprit spune că merg și vectorii, și laserul.

**Reparația din recenzia 47614420078 (06.12, felia 17.D↑b-3): judecata rescrisă, aceeași în ambele sensuri.**

- **Cazul:** piesa în S, (0, 0), (50, 0), (50, 50), (100, 50), (100, 100), (0, 100), și calea (45, 50) → (95, 50): înăuntru pe
  x ∈ (45, 50), apoi pe latura (50, 50)–(100, 50). În sensul 45 → 95, raza ridicată nu vedea nicio trecere, iar toate punctele
  încercate cădeau pe latură, deci calea se tăia după piesă; invers, bine. Oglinda ei (interiorul sub latură) greșea în celălalt
  sens, și în codul lui 17.D↑a-4. Era a treia reparație a aceleiași funcții, fiecare cu alt caz de margine, toate din aceeași
  cauză: o judecată care depindea de sensul coardei (raza ridicată, punctele de probă).
- **Regula de acum** (`atingeri`, `taieIn`, precizarea din §4): fiecare coardă se împarte în parametrii tuturor punctelor în care
  atinge marginea: laturile exact (trecerea; un vârf la cel mult 1e-6 mm de dreaptă e o atingere, deci și capetele bucăților
  coliniare), arcele exact (dreapta cu cercul, apoi unghiul pe arc, cu o toleranță la capete), cubicele pe bucăți monotone față
  de dreapta coardei, prin înjumătățire. Între doi parametri vecini bucata nu atinge marginea, deci mijlocul ei o judecă: la peste
  1e-6 mm de margine și înăuntru (`inRegiune`, sigur la acea depărtare), calea taie; pe margine, se sare. Nimic nu mai depinde de
  sens: parametrii și mijloacele sunt aceleași pe cale și pe inversa ei. Arcele și cubicele căii rămân pe corzi, ca până acum.
- **Munca, socotită după ce face regula:** o unitate pe fiecare pereche; pe o cale deschisă, o unitate pe coardă (cutia ei față
  de a conturului; o coardă în afara ei se sare), apoi câte un segment al conturului la atingeri (plus pașii înjumătățirii pe
  cubice) și două treceri prin contur pe fiecare bucată judecată, scăzute pe măsură ce se fac (peste buget, rezerva). Pe hârtie:
  pătratul (0, 0)–(10, 10) și calea (−5, 5) → (15, 5) → (15, 30) costă 25 de unități (cu 24, rezerva).
- **Probele:** cazul S și oglinda lui, în ambele sensuri, și căile doar pe latură; **o probă pe proprietăți**: 300 de poligoane,
  cercuri și lentile din cubice, la întâmplare, pe grila de 0,5 mm, cu căi prin vârfurile lor, prin mijloacele laturilor (deci și
  de-a lungul lor) și prin puncte oarecare: aceeași judecată pe cale și pe inversa ei, și aceeași ca un eșantionaj dens (4 000 de
  puncte pe coardă, la peste 1e-6 de margine). Pe codul de dinainte cade (cazul 3, alt rezultat pe inversă); ar fi prins toate
  cele trei regresii. Corpusul are piesele S și O (oglinda), cu tăieturile lor în sensul în care codul de dinainte greșea (22 de
  entități); oracolul Python le judecă și prinde codurile lui 17.D↑b-2 și 17.D↑a-4.

**Mărunțișurile recenziei 47622009955 (06.12, cu felia 17.D↑c):**

- Comentariul lui `BUGET_LASER` spune acum munca de mai sus, nu „corzile înmulțite cu vârfurile conturului”.
- Eșantionajul dens din proba pe proprietăți judecă poligoanele (par-impar și distanța exactă la latură) și cercurile (distanța
  la centru) cu funcțiile probei, nu cu `distantaLaContur` și `inRegiune`; doar lentilele din cubice, un caz din cinci, trec
  încă prin ele (sunt judecate și de oracolul Python, pe piesele corpusului).
- **O limită spusă, nu reparată:** „pe margine” e judecat pe mijlocul bucății, deci o cale care merge aproape de o latură, la
  o depărtare care trece de 1e-6 mm doar într-un vârf (un vârf la 1,9e-6 de dreaptă nu împarte coarda, iar mijlocul bucății e
  la ~1e-6), e judecată pe margine, deși un eșantionaj dens ar găsi câteva puncte înăuntru. Calea e atunci, practic, pe latură:
  diferența e de ordinul micronului, de o mie de ori sub tăietura fasciculului, iar ordinea pe laser e aceeași.

## Implementarea (17.D↑b, 06.12)

- **Cartonașul „Laser”** în fereastra „Exportă”, al șaselea, după EPS (`FORMATE_EXPORT`); titlul „Exportă vectori (Laser)”;
  acțiunea din paletă se numește acum „Exportă G-code / DXF / SVG / PDF / EPS / laser…”. Fișa (`src/app/FisaLaser.tsx`) aduce
  modulul laserului la cerere, la deschidere: nu stă nici în pornire, nici în bucata ferestrei.
- **Fișierul:** SVG (LightBurn), implicit, sau DXF (RDWorks) (§4, întrebarea 4, cu recomandarea aplicată).
- **Tabelul straturilor** (§2): culoarea (cu codul ei), numele, ce face și câte forme are fiecare strat.
- **Felurile** (`FelLaser`, `felLaser`, `STRAT_IMPLICIT`; pure, în `src/io/laser.ts`): profilul prin foaie sau mai puțin adânc,
  buzunarul prin foaie (și gaura unei incrustații) sau mai puțin adânc, V-carve-ul, teșirea, textura. Tabelul felurilor
  prezente pe foaie (`rezumatLaser`) are, pe fiecare rând, câte forme și o listă cu stratul: alt strat sau „Nu iese”,
  **doar pentru acest export** (`SchimbariLaser`, ținute în fereastră, nu în document; „Înapoi la straturile implicite” le
  scoate). Schimbarea e a unui fel întreg; o formă anume, pe alt strat, rămâne o felie a ei, dacă o cere cineva.
  **Abaterea de la §2, spusă aici (recenzia 47606388826):** §2 cere schimbarea și pentru o formă anume, nu doar pentru un rol
  întreg; felia aduce doar felul întreg (felul e mai fin decât rolul: desparte profilul prin foaie de cel mai puțin adânc).
  Schimbarea unei forme anume e felia 17.D↑e, propusă în §7, cu întrebarea 6 pentru owner.
- **Puterea și viteza** nu se scriu: fereastra spune unde se pun (§2, întrebarea 2a).
- Pe telefonul culcat (640 × 360), titlul și cele șase cartonașe stau tot pe un rând: cartonașele, cât textul lor.
- **Probele:** `laser.straturi.test.ts` (felurile, schimbările, rezumatul, vectorii și fișierul cu schimbări); în browser,
  `export.laser.spec.ts` (cartonașul, straturile și numerele, un fel mutat, SVG-ul și DXF-ul descărcate, „Nu iese”, înapoi la
  implicit, proiectul neschimbat, telefonul) și `export.privire.spec.ts`. Otrăvurile: `test/otravuri/17.D-b.py`.
- Documentul nu se schimbă; nimic pe server. Totalul +3,4 kB (1 099,8 / 1 200), pornirea neschimbată (115,1).

## Implementarea (17.D↑c, 06.12)

- **Partea laserului a plăcii 17** (`docs/etape/placa-17.md`, „Partea laserului”; §6): o bucată de placaj de 3 mm, 100 × 80, cu
  o etichetă de 60 × 40: conturul și gaura Ø20 (tăiere), o fantă care intră 10 în piesă din latura de jos (tăiere, înaintea
  conturului: proba ordinii din §4), un marcaj de 12 × 10 (marcare) și o gravură de 10 × 10 (gravare). Laserul taie pe linie,
  fără decalaj, deci placa măsoară lățimea tăieturii `k` de două ori (piesa iese cu `k` mai mică, gaura cu `k` mai mare), de unde
  „Kerf offset” al stratului roșu; marginile egale ale găurii și lungimea fantei spun dacă ordinea s-a păstrat.
- **Fișierele**, scrise pe drumul aplicației (`test/placi/placa-17/laser.ts`: ușa documentului, apoi `exportaLaser`, fără
  schimbări de strat): `placa-17-laser.svg` (LightBurn) și `placa-17-laser.dxf` (RDWorks), cu amprentele în fișă.
- **Proba** (`test/unit/placa17.laser.test.ts`): exportul de acum e aurul, octet cu octet; fișierele se citesc cu un cititor al
  probei (SVG: grupurile, culorile, căile și cercurile, cu Y întors; DXF: perechile, tabelul straturilor cu ACI și culoarea
  exactă, entitățile), față de valorile pe hârtie ale fișei: straturile în ordine, ce iese pe fiecare, geometria, gaura și fanta
  înaintea conturului; cotele pe hârtie ale fișei (marginile găurii, fanta în piesă, marcajul și gravura departe de tăieturi).
- Aplicația, documentul și serverul, neschimbate. Tăierea plăcii e a owner-ului.

## Ce am respins

- **Un fișier de proiect LightBurn (`.lbrn`) cu puterea și viteza:** formatul nu e documentat public; l-am scrie ghicind (regula
  exclude reverse engineering-ul), iar o versiune nouă de LightBurn l-ar putea strica.
- **Cod Ruida (`.rd`) propriu:** decizia din 07.10.
- **Un rol „laser” nou în Tăierea, în document (v42):** aceeași piesă se face pe CNC sau pe laser; rolul CNC spune deja ce face
  fiecare formă, iar o schimbare pentru laser ține doar de export. Se redeschide dacă un atelier lucrează doar cu laserul.

## Întrebările pentru owner (cu recomandarea întâi)

1. **De unde vin straturile laserului:** a) din rolul CNC al fiecărei forme (tabelul §2), cu schimbarea în fereastră doar pentru
   export; b) un rol laser nou în Tăierea, ținut în document (v42). *Recomandat: a.*
2. **Puterea și viteza:** a) rămân în LightBurn / RDWorks (biblioteca de materiale), iar fereastra spune ce înseamnă fiecare
   culoare; b) și o fișă tipărită cu culorile și valorile scrise de om. *Recomandat: a (b, mai târziu, dacă e nevoie).*
3. **Culorile:** a) paleta LightBurn, cu valorile citite din LightBurn-ul tău; b) culorile de azi ale exportului 2D. *Recomandat: a.*
4. **Formatul implicit:** a) SVG (LightBurn), cu DXF la alegere (RDWorks); b) doar DXF. *Recomandat: a.* Folosești LightBurn sau
   RDWorks pe laserul tău?
5. **Feliile pe Z:** a) câte un strat (o culoare) pe felie, într-un singur fișier; b) câte un fișier pe felie. *Recomandat: a, cât
   încap în paleta programului laserului, altfel b.*
6. **Stratul unei forme anume (recenzia 47606388826):** §2 cere schimbarea stratului unei forme sau a unui rol întreg doar pentru
   export, iar 17.D↑b aduce doar felul întreg (de pildă toate profilele mai puțin adânci, pe Tăiere). a) ajunge felul întreg;
   b) și o formă anume, aleasă din listă sau pe pânză, ținută tot în fereastră (felia 17.D↑e, propusă). *Recomandat: a, până
   când un desen adevărat cere o formă pe alt strat decât felul ei.*

**Răspunsurile owner-ului (06.12, prin sesiunea principală):**

- La întrebarea 4 (și la toată legarea de LightBurn și RDWorks): „Vreau sa pot exporta pentru laser pentru orice soft.”
  Exportul laserului primește profilurile programelor (ADR 0391, felia 17.D↑f): LightBurn și RDWorks rămân două dintre ele,
  cu fișierele de azi.
- La întrebarea 6: „Cum recomanzi”, deci **a**: ajunge schimbarea stratului unui fel întreg; 17.D↑e rămâne propusă, nepornită.

## Se redeschide dacă

- owner-ul răspunde altfel la întrebări;
- LightBurn sau RDWorks citesc altfel culorile decât spune §3 (atunci, culorile după ce vede laserul lui);
- un atelier cere puterea în fișier, cu un format documentat.
