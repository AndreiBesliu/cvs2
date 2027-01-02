# ADR 0380: Relief din vectori: extrudarea, Spin, Turn și Two Rail Sweep

**Starea:** propus pe 26.12.2026 de linia 3D „Extrudare, Spin, Turn” (felia 21.E↑), la cererea owner-ului din 26.12 („Vreau sa
avansam mai repede pa partea de 3d in general”), transmisă de sesiunea principală, cu linia aleasă de owner („Extrudare,
Spin, Turn (Recommended)”). La întrebările de proiectare, owner-ul a hotărât dinainte „Cu recomandările”: linia nu așteaptă
răspunsurile, implementează recomandarea fiecărei întrebări și o spune aici. Rândurile 64 și 65 din prag
(`ACOPERIRE-ARTCAM-DESKPROTO.md`), etapa 21 din `PLAN.md` (placa: „profilul extrudat, rozeta”).

**Continuă:**
- ADR 0310 §1–§3 (straturile, golul, dalele după amprentă, calculul în workere, determinist) și ADR 0311 (contractul nucleului:
  se extinde cu o cerere nouă, cele de azi rămân);
- ADR 0325 §1 (stratul din formă: vectorii aleși alături de relief, duși în grila lui la scara foii, un strat nou într-un pas de
  anulare, înălțimea de start, scara și limita);
- ADR 0320 (straturile: numele, modul, ochiul).

## Ce e azi

Din vectori se face un strat doar cu „Strat din formă”: o regiune închisă, cu înălțimea după un profil din patru (plan, în
unghi, rotunjit, cupolă) al distanței la contur. Nu se poate:
- duce un profil desenat de-a lungul unei căi (o baghetă, o ramă, un cordon pe o curbă);
- roti un profil în jurul unei axe verticale (o rozetă, o cupolă cu profilul omului, un con) sau orizontale (un balustru, un
  mâner, o formă strunjită culcată pe placă);
- întinde un profil între două curbe (Two Rail Sweep).

## Ce propun

Secțiunea nouă **Relief din vectori** în panoul Proprietăți, lângă „Strat din formă”, cu relieful ales și vectorii aleși
alături. Patru feluri: **Extrudare**, **Spin**, **Turn**, **Două șine** (Two Rail Sweep). Fiecare face un strat nou, calculat în
workerul reliefului, vizibil, deasupra celorlalte, în modul ales, într-un pas de anulare (`document.forma`), ca stratul din
formă.

### 1. Profilul

Profilul e o cale **deschisă** desenată pe foaie, citită ca un **grafic**, așa cum se vede:
- **lățimea** e pe X-ul foii, de la capătul din stânga (u = 0) la cel din dreapta (u = W);
- **înălțimea** e pe Y-ul foii, deasupra punctului celui mai de jos al profilului (baza): h(u) ≥ 0, în mm, 1:1 cu desenul;
- fiecare X are o singură înălțime: profilul nu se întoarce pe X (o latură verticală e un salt); unul care se întoarce, unul
  închis sau unul fără lățime se refuză, cu motivul;
- liniile și arcele se citesc exact (arcul, despărțit la capetele lui de pe X, dă h = c_y ± √(r² − (u − c_x)²)), cubicele
  aplatizate la 0,001 mm (T2).

Înălțimea stratului e z = min(start + scara · h, limita), ca la stratul din formă; golul, unde profilul nu ajunge.

### 2. Extrudarea

**Ce se alege:** calea și profilul. **Profilul e ultima formă aleasă** (Shift + clic), calea e cea dinaintea lui (ca la
copierea pe curbă, ADR 0066, unde curba e ultima aleasă). Calea e o singură cale, deschisă sau închisă, din linii, arce și
cubice.

**Coordonata de-a curmezișul:** s, distanța semnată de la punctul celulei la cale, pozitivă la stânga căii (privind în sensul
ei); la o cale închisă, pozitivă înăuntru (regiunea par-impar a căii, ca la stratul din formă), oricare ar fi sensul desenului.
Unde două părți ale căii vin mai aproape decât lățimea, câștigă partea cea mai apropiată (pentru un profil mai înalt la mijloc,
e chiar unirea celor două).

**Precizarea din 26.12 (21.E↑-2, îndreptată în 21.E↑-3 după a doua recenzie): părțile căii și cine câștigă.** Stratul e unirea
benzilor părților căii; domeniul fiecărei părți e locul unde ea ține **punctul cel mai apropiat** de bucățile ei:
- **banda unei bucăți** (o linie sau un arc): punctele al căror punct cel mai apropiat de bucată e în interiorul ei (piciorul
  perpendicularei pe linie, raza pe arc, între capete); distanța la bucată, partea după produsul vectorial cu tangenta acolo;
- **vârful dintre două bucăți:** punctele al căror punct cel mai apropiat de amândouă e vârful, adică **unghiul din afară**,
  dincolo de capătul bucății care intră și înaintea începutului celei care iese (la linii, (p − V) · t_in ≥ 0 și
  (p − V) · t_out ≤ 0), **la ambele feluri de colțuri**: „în colț” (sub limita colțului), cu distanța
  max(|t_in × (p − V)|, |t_out × (p − V)|); „rotunjit” sau peste limită, cu distanța |p − V|. Partea: **cea din afara
  întoarcerii** (la dreapta pentru o întoarcere la stânga, la stânga pentru una la dreapta; în unghiul din afară, aceeași cu
  semnul sumei celor două produse); la o întoarcere nedeslușită (|t_in × t_out| sub 1e-12: drept înainte sau înapoi pe aceeași
  dreaptă), partea față de bucata care intră;
- **capătul unei căi deschise:** „rotunjit”, punctele al căror punct cel mai apropiat de bucata de la capăt e capătul
  (**semiplanul din spatele lui**, la o latură), cu distanța la capăt și partea după tangenta capătului; „drept”, nimic.

O parte **acoperă** o celulă când celula e în domeniul ei și profilul ajunge acolo (u în [0, W], cu u din distanța și partea
ei). **Dintre părțile care acoperă celula, câștigă cea mai apropiată; niciuna: gol.** Așa, un capăt drept nu golește o celulă pe
care o acoperă altă parte a căii, iar o parte apropiată, de partea pe care profilul nu ajunge (la o așezare pe o parte), nu
golește ce acoperă o parte mai depărtată. La o cale închisă, partea e regiunea par-impar. La egalitate (în 1e-12 relativ),
prima parte, în ordinea bucăților (banda, vârful de la capătul ei, apoi capătul de început): la o întoarcere completă, unde
două bucăți se suprapun, banda celei dinainte.

**Granițele (îndreptate în 21.E↑-4).** Rotunjirea coordonatelor unei celule e zero = 1e-12 · (1 + |x| + |y|). Domeniile vecine
se suprapun cu **4 · zero, ca distanță** (pe latură, de la raza capătului unui arc, la distanța față de un capăt), deci o celulă
chiar pe granița dintre o bandă și un vârf nu scapă din amândouă, iar dincolo de suprapunere granița e exactă. (În 21.E↑-3,
suprapunerea era 1e-9 relativ la lungimea laturii: la o latură de 7 990 mm, 8e-6 mm, de o mie de ori peste rotunjire, deci o
coloană de celule chiar lângă un vârf se umplea dincolo de el.) O distanță sub zero e 0: celula e pe cale, deci la u = 0,
oricare ar fi semnul rotunjirii; o celulă chiar pe linia care desparte părțile unei părți (prelungirea căii în spatele unui
capăt rotunjit, dreapta unei întoarceri complete) ia partea așezării: banda pe o parte e închisă. **Pe o parte, la o cale
deschisă, în suprapunerea de dincolo de capătul unei bucăți** (mai departe de normala capătului decât zero), banda ei nu
umple o celulă aflată strict (peste zero) de partea greșită a bucății vecine (dreapta laturii, cercul arcului): altfel, la un
colț întors spre partea așezării, banda primei bucăți ar pune un perete lat de o celulă, lung cât lățimea profilului, dincolo
de dreapta celei de-a doua (unde punctul cel mai apropiat e banda acesteia, de partea greșită, deci gol). **O celulă chiar pe
normala capătului** (în zero de ea: t = 1 calculat 1 ± ulp, ori chiar pe raza capătului unui arc) rămâne a benzii: domeniul ei
e închis (21.E↑-5, după a doua recenzie a lui 21.E↑-4). Centrat sau la o cale închisă nu e nevoie de regulă: acolo bucata vecină e mai
aproape și acoperă ea celula.

**Prima formă a precizării (21.E↑-2)** dădea vârfului rotunjit și capătului rotunjit **tot planul**, cu partea după suma
produselor (la capăt, după tangenta lui): la o așezare pe o parte, un vârf sau un capăt câștiga celule de **partea greșită** a
căii, unde latura cea mai apropiată nu acoperă (la o întoarcere de 90°, 46 mm², ca o lobă la dreapta căii; la un semicerc cu
capete rotunjite, 15 mm² în afara arcului). Unghiul din afară e exact locul unde vârful e punctul cel mai apropiat de cele două
bucăți, deci nu lasă goluri, iar partea lui e una singură.

**Pe o parte, unde calea se întoarce aproape de ea însăși** (un ac de păr, mai strâmt decât lățimea), banda unei bucăți trece și
dincolo de bucata vecină, pe partea cealaltă a ei: e unirea benzilor, ca un profil tras de-a lungul fiecărei bucăți. **Exemplul**
(măsurat la recenzia lui 21.E↑-3): calea (5; 20) → (30; 20) → (5; 22), un ac de păr de 2 mm, cu profilul de 8 mm la stânga.
La stânga, cele două benzi merg una spre alta: banda primei laturi (în sus, 8 mm) trece peste latura de întoarcere și umple
deasupra ei, iar banda laturii de întoarcere (care merge înapoi, deci stânga ei e în jos) trece peste prima latură și umple sub
ea. Împreună, ~350 mm² stau la **dreapta** laturii celei mai apropiate (pe hârtie, 175 mm² din banda primei laturi și 200,64 − 25,16 ≈ 175,5
din a laturii de întoarcere; măsurat pe celule la a doua recenzie a lui 21.E↑-4, 350,5), deși profilul e „la stânga”. La dreapta, benzile merg
în afară (prima în jos, a doua în sus) și nimic nu trece. Cine vrea profilul doar de partea fiecărei laturi cea mai apropiată
desenează acul mai larg decât lățimea (sau alege „centrat”). Cealaltă cale, banda tăiată la mijlocul dintre bucăți (punctul cel mai apropiat de toată
calea), ar goli ce acoperă bucata mai depărtată; rămâne o opțiune, dacă se cere.

**Așezarea profilului față de cale:**
- **centrat** (implicit): mijlocul profilului pe cale, u = W/2 − s; privind în sensul căii, profilul se vede ca pe foaie (la o
  cale închisă, jumătatea din stânga a profilului înăuntru);
- **pe o parte:** capătul din stânga al profilului stă pe cale, iar profilul se întinde spre partea aleasă: la stânga (u = s),
  ori la dreapta (u = −s). La o cale închisă, părțile se numesc **înăuntru** și **în afară**.

**Colțurile căii:**
- **în colț** (implicit): pe partea din afară a unui colț, profilul merge pe fiecare latură până la bisectoare, ca o ramă îmbinată
  la 45°: punctul ține de latura pe a cărei parte a bisectoarei cade, adică de cea a cărei dreaptă e mai departe, deci distanța
  e max(|t_in × (p − V)|, |t_out × (p − V)|) (colțul ramei e un pătrat, nu un sfert de cerc); pe partea dinăuntru, bisectoarea
  iese singură din distanță. La un colț mai ascuțit de ~11,5° (lungimea colțului peste 10 lățimi, ca limita din SVG),
  colțul se rotunjește, ca să nu iasă un vârf fără capăt;
- **rotunjite:** profilul se întoarce în jurul vârfului (distanța la vârf).

**Capetele unei căi deschise:**
- **drepte** (implicit): tăiate perpendicular pe cale (gol în spatele capătului);
- **rotunjite:** profilul se întoarce în jurul capătului; un profil nesimetric se rupe pe prelungirea căii (o parte a lui de o
  parte, cealaltă de cealaltă).

### 3. Spin (axa verticală)

**Ce se alege:** doar profilul (ultima formă aleasă). Axa trece prin **capătul din stânga al bazei** profilului, (x_min, y_min)
pe foaie: profilul e o rază a discului. z = h(r), r = distanța la axă, pentru r ≤ W.
- **pe 360°** (implicit), ori **între două unghiuri** (în grade, de la X-ul foii, în sens trigonometric, ca restul aplicației);
  în afara sectorului, gol.

Un profil în linie de la (0, H) la (R, 0) dă un con; un sfert de cerc, o cupolă; o linie frântă, o rozetă în trepte.

### 4. Turn (axa orizontală, forma strunjită)

**Ce se alege:** doar profilul. Axa e **baza** profilului, linia orizontală y = y_min de la x_min la x_max: profilul e
silueta jumătății de sus a unei forme strunjite, culcată pe placă. z = √(r(u)² − v²), cu r(u) = h(u) raza la u și v distanța la
axă; jumătatea de jos a siluetei iese în oglindă, deci forma văzută de sus e exact profilul desenat și oglinda lui.

**Spin față de Turn:** Spin rotește profilul în jurul unei axe verticale (o rozetă văzută de sus, rotundă); Turn în jurul unei axe
din planul foii (un corp strunjit, culcat: un semicerc dă o sferă, o linie orizontală cu capetele coborâte pe axă, un cilindru
culcat).

### 5. Două șine (Two Rail Sweep)

**Ce se alege:** cele două șine și profilul: **profilul e ultima formă aleasă**, șinele cele două dinaintea lui, fiecare o cale
deschisă. Punctul de pe fiecare șină se ia după **lungimea parcursă, ca fracție** (t de la 0 la 1, pe amândouă la fel), iar
secțiunea la t e segmentul dintre cele două puncte: profilul se întinde pe lungimea lui, u = w · W, w de la 0 (prima șină) la 1
(a doua).
- **Înălțimea:** scalată odată cu lățimea locală (implicit, ca forma să-și păstreze proporțiile: h · L(t) / W), ori păstrată.
- **Sensul:** a doua șină se întoarce singură când e desenată în sens opus (capetele ei mai aproape de capetele opuse ale
  primei), deci nu contează în ce sens a fost trasă.
- **Marginile:** banda e închisă: o celulă cu centrul chiar pe o șină, pe prima sau pe ultima secțiune ori pe secțiunea dintre
  două patrulatere vecine e plină (21.E↑-2). Marja intervalelor (1e-9 · (1 + |z|) celule) e echivalentă cu una fixă de 1e-9 pe
  orice relief îngăduit: z e cel mult 8 192 (latura maximă), deci rotunjirea (~2⁻⁵² · z ≈ 2e-12) rămâne mult sub 1e-9. Marja
  doar lărgește intervalele (și tăietura unei laturi îngrădită la capetele ei, la fel): celula o primește sau o refuză tot
  inversa hărții biliniare, deci o marjă mai largă (chiar de 0,4 celule) dă aceleași valori, doar mai încet.
- **Limita: faldurile.** Unde secțiunile se întorc peste ele însele (șine care se încrucișează așa că patrulaterele se răsucesc),
  inversa hărții biliniare a unui patrulater răsucit poate să nu găsească o celulă de pe o secțiune: banda pierde câteva celule
  în falduri (cazul 375 al recenziei lui 21.E↑-2: o celulă din cele 134 de pe secțiuni). Nu e reparat; șinele care se
  încrucișează o dată (secțiunea de lungime 0) și evantaiul (o șină mult mai scurtă) sunt probate.
- Unde secțiunile se suprapun (șine care se încrucișează), câștigă cea mai înaltă.

### 6. Ce ține stratul

**Copt**, în prima felie: dalele, după amprentă, ca un strat din imagine; numele lui spune felul („Extrudare”, „Spin”…).
Documentul nu se schimbă (rămâne v47). Rețeta editabilă (calea, profilul și opțiunile, ca la stratul din formă, ADR 0325 §1)
vine după, cu un câmp nou al documentului, cerut sesiunii principale.

### 7. Ce nu se schimbă

- **CAM-ul:** stratul nou schimbă compusul, deci ce se taie, pe drumul de azi (finisarea, degroșarea, câmpul conservativ).
- **Pornirea:** codul nou e în workerul reliefului și în panoul Proprietăți (adus la cerere); pornirea +0.
- **Contractul nucleului:** cererea nouă `din-vectori`; refuzul ei e `forma`, cu motivul nucleului.
- **Determinismul:** doar + − × ÷ √ și comparații în `src/relief/`, sin și cos din seriile nucleului (`sinCosGrade`): aceeași
  hartă în Node și în browser.

## Feliile

| Felia | Ce face | Mișcă mașina? |
|---|---|---|
| 21.E↑a | ADR-ul, oracolul pe hârtie (cilindrul culcat, torul, conul, sfera), profilul ca grafic, extrudarea, Spin și Turn, pure, cererea `din-vectori` a workerului | prin compus (tăiat pe drumul de azi; finisarea pe cilindrul culcat, judecată de oracolul 3D) |
| 21.E↑b | secțiunea „Relief din vectori” în panoul Proprietăți: rolurile din ordinea alegerii, câmpurile, stratul nou într-un pas de anulare | prin compus |
| 21.E↑c | Două șine (Two Rail Sweep) | prin compus |
| mai târziu | rețeta editabilă (document nou); profilul de început și cel de capăt, cu trecerea dintre ele; centrul Spin-ului dintr-un cerc ales | — |

## Probele

- **Oracolul** (`test/oracles/reliefVectori.ts`, fără importuri din `src/`), scris din acest text: profilul eșantionat, distanța la
  cale prin forță brută (rotunjite) și prin benzile dintre bisectoare (în colț), regiunea par-impar a căii închise, Spin, Turn.
- **Pe hârtie:** extrudarea unui semicerc pe o linie = cilindrul culcat √(R² − s²); pe un cerc = jumătatea de sus a unui tor; Spin
  cu profilul în linie = un con H(1 − r / R); Turn cu un semicerc = o sferă; Turn cu un dreptunghi = un cilindru culcat.
- **Pe relief rotit, oglindit și mărit:** fiecare celulă față de oracol, la distanța de pe foaie.
- **Tăiat:** finisarea pe cilindrul culcat, judecată de oracolul 3D (nicio scobitură în model, podeaua, pasul pe material).

## Întrebările (recomandarea întâi; implementată, „Cu recomandările”)

1. **Cum se aleg vectorii:** **a) după ordinea alegerii: profilul e ultima formă aleasă (recomandat, implementat)**; b) un mod
   al pânzei cu „Alege calea” și „Alege profilul”; c) după fel (închisă = cale).
2. **Cum se citește profilul:** **a) ca grafic pe foaie, în axele foii, cu baza în punctul cel mai de jos (recomandat,
   implementat)**; b) față de coarda dintre capete (ca în unele programe: un con sau o cupolă desenate de pe axă n-ar mai ieși);
   c) din profilurile de azi (plan, unghi, rotunjit, cupolă), fără desen.
3. **Unde stă profilul față de cale:** **a) centrat implicit, cu „pe o parte” la alegere (recomandat, implementat)**; b) doar
   centrat.
4. **Colțurile căii:** **a) în colț (ca o ramă) implicit, rotunjite la alegere (recomandat, implementat)**; b) doar rotunjite
   (distanța la cale).
5. **Capetele:** **a) drepte implicit, rotunjite la alegere (recomandat, implementat)**; b) doar drepte.
6. **Spin:** **a) axa în capătul din stânga al bazei profilului, pe 360° sau între unghiuri (recomandat, implementat)**; b) axa
   în centrul unui cerc ales alături (mai târziu, ca opțiune).
7. **Turn:** **a) axa pe baza profilului, corpul culcat pe placă, jumătatea de sus (recomandat, implementat)**; b) Turn ca Spin
   cu profilul citit vertical.
8. **Ce ține stratul:** **a) copt acum, rețeta după (recomandat, implementat)**; b) rețeta din prima felie (document nou).
9. **Două șine, înălțimea:** **a) scalată cu lățimea, cu „păstrată” la alegere (recomandat, implementat)**; b) doar păstrată.

## Se redeschide dacă

- calculul pe 4000² trece de ~2 s într-un worker (ca la stratul din formă): se măsoară și se propune alt algoritm, aici (la
  21.E↑-4: zigzagul de 5 000 de laturi „în colț”, la stânga, e la prag; vezi acolo măsurătoarea și algoritmul propus);
- owner-ul vrea rețeta editabilă mai devreme (întrebarea 8, b).

## Implementarea 21.E↑a (partea pură și workerul)

- **Profilul** (`src/relief/profilGrafic.ts`): bucățile monotone pe X (liniile; arcele despărțite la capetele cercului de pe X,
  fiecare pe jumătatea de sus sau de jos; cubicele aplatizate la 0,001 mm), toate în același sens; baza e cel mai de jos punct
  al bucăților și al vârfurilor (o latură verticală coborâtă pe axă face baza, deși nu e o bucată). Originea, (x_min, y_min),
  e capătul din stânga al bazei.
- **Extrudarea, Spin, Turn** (`src/relief/vectori.ts`): vectorii, de pe foaie, intră în grila reliefului la scara foii prin
  G = s · M⁻¹ (`spreGrila`), o mișcare rigidă (oglinda întoarce bulge-ul și, la o cale deschisă, stânga). Cea mai apropiată
  latură a căii, cu un arbore de candidați pe blocuri, ca la stratul din formă, tăiat la cât poate ajunge profilul (în colț,
  de `LIMITA_COLT` = 10 ori). La o cale închisă, semnul lui s vine din regiunea par-impar a căii (`mascaForma`), nu din sensul
  desenului.
- **În colț, pe partea din afară:** punctul ține de latura pe a cărei parte a bisectoarei cade, deci distanța e cea mai mare
  dintre distanțele la cele două tangente (colțul ramei e un pătrat). Prima formă scrisă în acest ADR, „cea mai mică”, era
  greșită: oracolul (benzile dintre bisectoare) a prins-o, cu o fâșie care ieșea din colț la nesfârșit.
- **Sectorul Spin-ului:** direcțiile de la `sinCosGrade`, duse prin G; sensul se întoarce sub o oglindă; apartenența, din
  produse vectoriale (fără unghiuri).
- **Workerul:** cererea `din-vectori` (vectorii pe foaie, G, grila la scara foii); un refuz e `forma`, cu detaliul **codul**
  nucleului (`CodVectori`: `profil-intors`, `profil-latime`, `gol`…), tradus de panou.
- **Probele** (`relief.vectori.test.ts`, `relief.vectori.strat.test.ts`): pe hârtie cilindrul culcat (aria exactă, 30 × 6 mm),
  torul (calea din arce), conul și sfertul lui, sfera și cilindrul strunjit; pe relieful drept, rotit și oglindit, rotit și
  mărit, fiecare celulă față de oracol, pentru o cale în L, un zigzag de 60° și un pătrat orar, trei profiluri (o rampă
  nesimetrică, un V, un semicerc) și patru așezări; un S din arce; Spin în patru sectoare (și peste 0°) și Turn; refuzurile;
  prin worker, în toleranța cuantizării; cilindrul culcat tăiat cu bila, judecat de oracolul 3D.

## Implementarea 21.E↑b (secțiunea din panou)

- **Rolurile** (`src/model/vectoriRelief.ts`, pur): instanțele alese, în ordinea alegerii, fără cele cu relief; profilul e
  ultima (un singur contur, deschis), calea extrudării cea dinainte (un singur contur); restul, sărite și spuse.
- **Secțiunea** (`src/app/VectoriRelief.tsx`, în bucata panoului Proprietăți): felul, rolurile spuse, așezarea (la o cale
  închisă, „Înăuntru” / „În afară”), colțurile, capetele (doar la o cale deschisă), sectorul Spin-ului, startul, limita, scara,
  modul; câmpurile citite la „Fă stratul”, cu greșeala spusă înainte. Calculul, adus la primul clic (`src/app/reliefVectori.ts`),
  trece prin workerul reliefului; stratul (copt, numit după fel) intră prin `document.forma`, într-un pas de anulare.
- **Proba din browser** (`relief.vectori.spec.ts`): extrudarea și Spin-ul pe relieful din imagine, cu harta din browser egală cu
  cea din Node, din documentul salvat; refuzul unui Turn care nu atinge relieful; anularea.

## Implementarea 21.E↑c (două șine)

- **Calculul** (`src/relief/sine.ts`, pur): șinele, duse în grilă prin G, ca bucăți: liniile și **arcele exact** (punctul de pe
  arc din unghi, cu `sinCosGrade`; prima formă aplatiza și arcele, iar pe sfertul de tor eroarea trecea de cuantizare),
  cubicele aplatizate la 0,001 mm. Pe fiecare șină, n + 1 puncte la aceleași fracții de lungime, cu n = ⌈2 · L_max / c⌉ (cel
  mult 200 000); între două secțiuni vecine, un patrulater umplut rând cu rând, cu (t, w) din inversa hărții biliniare (o ecuație
  de gradul doi în t). Pe o șină curbă, secțiunile vecine se unesc prin corzi: un punct al stratului stă la cel mult
  h² / (8R) de locul lui pe hârtie (h, pasul eșantioanelor; R, raza șinei), sub 1,3e-4 mm în probe.
- **Refuzurile:** o șină închisă (`sina-inchisa`), o șină fără lungime (`sina-lungime`); rolurile spun întâi dacă lipsesc
  șinele, dacă una are mai multe contururi sau e închisă.
- **Rolurile** (`roluriVectori`): profilul e ultima formă aleasă, șinele cele două dinainte, în ordinea alegerii; restul, sărite.
- **Panoul:** felul „Două șine”, cu „Înălțimea profilului” (scalată cu lățimea / păstrată); restul câmpurilor, ca la celelalte.
- **Probele:** pe hârtie, două șine paralele = cilindrul culcat; depărtate (a doua desenată invers) = un cilindru care crește,
  cu înălțimea scalată; cu înălțimea păstrată, o semi-elipsă; două arce concentrice (R 10 și 16, un sfert) = un sfert de tor,
  cu toleranța de poziție a corzilor; pe relieful drept și pe cel rotit și oglindit; refuzurile.
- **Otrăvurile** (`test/otravuri/21.E.py`, 37 cu martorul, pe toată felia): 35 prinse (32 unitare, șase dintre ele după
  probele țintite: colțul mai ascuțit decât limita, suprapunerea secțiunilor, profilul nesimetric între șine, a doua șină
  închisă, workerul pe un relief mărit, o piesă cu relief și o linie; trei ale panoului, prin browser), martorul scăpat, una
  practic echivalentă (paza înălțimii negative a profilului).
- **Proba din browser** are și cele două șine (`relief.vectori.spec.ts`: stratul „Două șine”, cu harta din Node și înălțimea
  scalată pe hârtie).
- **Mărimea** (pe toată felia, din CI): totalul 1 250,3 → 1 257,5 / 1 400 kB (+7,2); pornirea neschimbată (117,3 kB; cu ușa și
  cu Atelierul 124,6 / 125).

## Implementarea 21.E↑-2 (după recenzia lui 21.E↑)

Recenzia (pe `880fc1db3`) a găsit două lucruri importante, reproduse, și trei mărunțișuri:
- **Celule goale izolate în „Două șine”:** două patrulatere vecine își socotesc secțiunea comună din capete opuse, cu rotunjiri
  diferite; o celulă cu centrul chiar pe ea scăpa din amândouă (pe 599 de perechi cu coordonate rotunde, 5 găuri). La fel o
  celulă chiar pe o șină sau pe prima ori pe ultima secțiune (un rând întreg, pe o șină orizontală, când 1,9 / 0,2 − 0,5 iese
  8,999999999999998), și cele 8–9 celule de lângă secțiunea de lungime 0 a două șine care se încrucișează sau se ating. Acum
  intervalul de celule al unui patrulater (pe rânduri, pe coloane și tăieturile laturilor pe Y) are o marjă de 1e-9 · (1 + |z|)
  celule, z fiind coordonata în celule: cu mult peste rotunjirea dublelor (2⁻⁵² · |z|; la 2 000 mm cu celula de 0,1 mm, z = 20 000,
  rotunjirea ~4e-12), cu mult sub o celulă. O marjă fixă de 1e-9 ar fi ajuns până pe la un milion de celule; relativă, ajunge
  oricând. Marja doar lărgește intervalul: celula o primește sau o refuză tot inversa hărții biliniare, după (t, w).
- **Groapa în spatele unui capăt drept**, cu setările implicite (calea care pornește în banda altei laturi a ei): extrudarea
  e acum unirea părților căii, cu „cea mai apropiată dintre părțile care acoperă celula” (precizarea din §2). Oracolul spune
  aceeași regulă, scrisă din nou din ADR (forța brută peste părți, cu limita colțului), deci și combinația „în colț” cu capete
  rotunjite e acum comparată cu el.
- **Oracolul „în colț”** folosea altă regulă (banda cea mai mică dintre bisectoare, fără limita colțului) decât implementarea;
  se potriveau doar pe laturi lungi și profile înguste. Acum, pe trasee la întâmplare cu un profil de 8 mm, cu toate felurile
  de colțuri, capete și așezări, nicio celulă nu diferă.
- **Otrăvurile** (`test/otravuri/21.E-2.py`): 12 cu martorul, 11 / 11 prinse din prima; cele șapte ale extrudării din 21.E↑
  (E09–E15), mutate pe codul nou, 7 / 7.

## Implementarea 21.E↑-3 (după recenzia lui 21.E↑-2)

Recenzia (pe `7be934a10`) a găsit două lucruri importante, unul mediu și câteva mărunțișuri:
- **Partea greșită, pe o parte:** vârful rotunjit (și cel peste limita colțului) și capetele rotunjite acopereau tot planul, deci
  câștigau celule de partea greșită a căii (§2, prima formă a precizării). Acum vârful are doar unghiul din afară, cu partea
  din afara întoarcerii, iar capătul rotunjit doar semiplanul din spatele lui; un arc are aceleași domenii, după punctul cel
  mai apropiat de el. Proba independentă: punctul cel mai apropiat de polilinie, prin forța brută, partea din latura lui, doar
  unde e fără echivoc: zero celule pe partea greșită la întoarcerea de 90° (1 204 înainte), la zigzag (2 344), la latura scurtă
  după o întoarcere, la semicercul cu capete rotunjite (384), pe ambele părți, cu toate felurile de colțuri și capete.
- **Oracolul**, scris din nou din ADR, nu mai copiază algoritmul: pentru fiecare bucată ia punctul cel mai apropiat (proiecția
  pe latură; pe arc, prin unghiul din `atan2`, cu arcele exacte, din bulge), banda unde punctul acela e în interior (sau pe
  normala capătului), vârful unde e vârful pentru amândouă bucățile, partea vârfului din sensul întoarcerii. Prinde și
  pe probele vechi ce scăpase: 13 combinații „pe o parte, rotunjit” din `relief.vectori.test.ts` cădeau pe codul dinainte.
- **Costul:** arborele dădea fiecărui bloc toate bucățile până la 10 lățimi (limita colțului), deci „în colț” judeca de 12–39 de
  ori mai mult. Acum o bucată intră într-un bloc doar dacă vreo parte a ei îl poate acoperi (banda, în fâșia ei; vârful, în
  unghiul lui din afară și, în colț, cu cele două distanțe la tangente cel mult W/2 sau W; capetele, în semiplanul lor; pe o
  parte, la o cale deschisă, nu cu blocul întreg de partea cealaltă), cu o margine de jos a distanței; în bloc, bucățile se
  judecă în ordinea marginii până când marginea trece de cea mai apropiată parte găsită, iar o latură a cărei dreaptă e mai
  departe se sare dintr-o singură înmulțire. Numărat (laturi judecate pe celulă, centrat, rotunjit / în colț): cercul de 2 000
  de laturi 14,4 / 15,0 (înainte 75,6 / 961), zigzagul de 5 000 117,9 / 37,7 (514,8 / 3 412), S-ul din cubice 6,0 / 6,0
  (34,9 / 733). Cronometrat (1 000 × 1 000, celula 0,1 mm, W 10, centrat, sondele recenziei), față de codul de dinaintea lui
  21.E↑-2: cercul 0,85–1,05 × rotunjit și 0,2–0,25 × în colț, zigzagul 0,95–1,2 × și 0,12–0,15 ×, S-ul 0,8–0,95 × și 0,25–0,3 ×,
  relieful de 2 000 × 200 mm 1,0–1,1 × și 0,4–0,5 × (pe o mașină încărcată, deci cu zgomot; înălțimea profilului se citește o
  singură dată pe celulă, pentru partea care câștigă).
  Pe o parte, la o cale deschisă, fără scurtătura celei mai apropiate laturi (o parte mai depărtată poate acoperi): cercul
  închis la stânga 15,7 laturi pe celulă, zigzagul 125,8 / 38,5.
- **Crăpăturile** (mediu): o celulă chiar pe perpendiculara dintr-un vârf scăpa și din bandă, și din vârf (rotunjirea lui t,
  cazul 34: t = −5,4e-16); acum domeniile se suprapun (§2, granițele). Tot de acolo: celulele chiar pe cale, pe o parte (u = ±0
  după rotunjire), și cele chiar pe prelungirea căii în spatele unui capăt rotunjit. Pe căile cu vârfurile pe grila de 0,5 / 1 mm
  (40, 4 feluri) și pe 160 de căi cu vârfurile în centrele celulelor și pante raționale (și la 1 990 mm de origine), zero.
- **Întoarcerea completă** (t_out = −t_in, pe o latură oblică): partea vârfului se hotăra din semnul unei rotunjiri (29 de goluri
  în fața vârfului); acum, față de bucata care intră, iar unde cele două bucăți se suprapun câștigă banda celei dinainte.
- **Mărunțișurile:** arcele pe o cale deschisă, cu un profil nesimetric și pe o parte, și centrul unui arc chiar pe o celulă
  sunt acum probate față de oracol; marjele din „Două șine” (relativă față de fixă, 0,4 celule, tăietura neîngrădită) sunt
  echivalente pe orice relief îngăduit (§5), iar proba „la coordonate mari” (care trecea și pe codul dinainte) a ieșit; faldurile
  șinelor, scrise ca limită (§5). Comparația cu oracolul iartă o nepotrivire doar pe o discontinuitate a lui (o mutare de 1e-6
  mm îi schimbă răspunsul), niciodată ca gol izolat, și doar câteva (cel mult 1 % din celulele pline).
- **Otrăvurile** (`test/otravuri/21.E-3.py`, rulate într-o clonă pe codul final, după baza verde): 30 cu martorul; 27 / 29 prinse
  (domeniile, partea vârfului, întoarcerea completă, granițele, arborele și oprirea, cinci în oracol: o greșeală a oracolului face
  probele să cadă), martorul scăpat; G21 și G22 (semiplanul capetelor, în arbore, îngustat cu h) practic echivalente, cu dovada în
  listă: unde semiplanul îngustat pierde un bloc, banda aceleiași laturi îl ține, cu aceeași margine și aceeași parte. Cele 13
  rămase fără țintă în `21.E.py` și `21.E-2.py`, mutate pe codul nou cu același înțeles (și E13, E14, F01 după ultima schimbare):
  F01–F08 8 / 8 și E09, E11–E14 5 / 5, martorii scăpați. Poarta: 0 VOID.
- **Mărimea:** pornirea neschimbată (codul e în workerul reliefului); totalul +1,1 kB (extrudarea, minificată și gzip: 3,45 →
  4,56 kB), 1 269,0 / 1 400 kB cu `main` adus.

## Implementarea 21.E↑-4 (după recenzia lui 21.E↑-3)

Recenzia (pe `154a8a493`) a spus că se poate uni (partea, viteza și crăpăturile, reparate; codul și oracolul, nicio celulă
diferită pe 1 578 de combinații); linia a intrat în `main` ca unirea 376. A găsit un lucru important, rar, și cinci
mărunțișuri:
- **Suprapunerea domeniilor** (important, rar): banda unei laturi era lungită cu 1e-9 · L (la arc, 1e-9 rad), mult peste
  rotunjirea coordonatelor; la un colț întors spre partea așezării, banda primei laturi trecea dincolo de dreapta celei de-a
  doua și umplea, cu toată înălțimea profilului, o coloană de celule de partea greșită (la 8 000 mm, cu vârful la 4e-6 … 1e-8
  mm de centrul coloanei: 0,25 … 2,00 în loc de gol; la 100 mm, cu vârful la 5e-8 mm; simetric, banda celei de-a doua, lungită
  înapoi, punea un rând sub prima). Acum suprapunerea e **4 · zero**, ca distanță (pe latură, de la raza capătului unui arc, la
  domeniul unui capăt), iar în suprapunerea de dincolo de un capăt, **pe o parte, banda nu umple o celulă strict de partea
  greșită a bucății vecine** (§2, granițele). Vârful și capătul de început se judecă cu t-ul benzii bucății (la o latură,
  aceeași formulă), deci între ele nu rămâne crăpătură. Probele, roșii întâi: reproducerile recenziei (în cod și în oracol),
  o întoarcere ascuțită de 150°, chiar în suprapunere (vârful la 2,5 rotunjiri de centrul celulei: latură → latură, înapoi,
  latură → arc, arc → latură, începutul arcului; roșie fără regula vecinei), capătul drept la 5,5 rotunjiri (roșie cu 6 · zero
  și cu 1e-9 · L). Pe corpusul de crăpături al recenziei (1 248 de extrudări cu vârfuri pe grilă, la 8 192 de celule), nicio
  nepotrivire și nicio gaură, iar celulele iertate pe discontinuități scad de la 988 la 226.
- **Oracolul par-impar** (mărunțiș 1): la arce, ambele capete se numărau, iar laturile sunt semideschise, deci un rând care
  trece printr-un capăt de arc se număra de două ori (3 312 diferențe pe 60 de căi față de poligonul eșantionat, codul niciuna).
  Acum arcul se desparte în bucăți monotone pe Y (la punctele lui cel mai de sus și cel mai de jos), cu capetele lui chiar
  vârfurile căii, numărate ca laturile. Probe: înăuntrul oracolului ca al poligonului eșantionat, pe rândurile prin vârfuri, 60
  de căi închise cu arce; codul și oracolul pe exemplul recenziei și pe cazurile 40 și 66 ale corpusului ei.
- **G21 și G22** (mărunțiș 2) nu sunt practic echivalente (cum scria 21.E↑-3): lângă un arc mic la capătul unei căi deschise,
  pe o parte, cu capete rotunjite și W mult mai mare decât calea, banda arcului nu ține blocul pierdut de semiplanul îngustat
  (72 din 5 984 de extrudări la recenzie). Proba nouă (260 de căi din sămânță, arce la capete, ambele părți, ambele feluri de
  colțuri) le prinde pe amândouă; în listă, setul lor o are.
- **Acul de păr** (mărunțiș 3), mai strâmt decât W, pe o parte: banda fiecărei laturi trece peste cealaltă (~350 mm² la
  dreapta laturii celei mai apropiate, la stânga: 175 + ≈ 175,5 pe hârtie; nimic la dreapta; îndreptat la a doua recenzie, scria
  330,5, din celulele numărate cu o margine). E decizia din §2 (unirea benzilor), scrisă acum cu
  exemplul, și în manual.
- **Două șine la coordonate mari** (mărunțiș 4): proba pusă înapoi, ca pază (trecea și pe codul dinainte).
- **Costul** (mărunțiș 5). Arborele dădea banda unui arc oricărui bloc de lângă cercul lui, și unde domeniul arcului (între
  razele capetelor) nu-l atinge; acum doar blocurilor care îl ating. Pe o spirală de 4 000 de arce dese (~740 de spire): 416 →
  100 de laturi pe celulă (400², centrat), 3,6–4,8 s → 0,16–0,19 s CPU (1 000², centrat; la stânga, 0,8–1,1 s → 0,33–0,41 s).
  Candidații unui bloc se sortează cu sortarea numerică a motorului (`ordineDupaMargine`: marginea, cu numărul în biții de jos ai
  mantisei), nu prin inserție (cât pătratul lor: 150 pe bloc la zigzag), iar bucla pe celule citește tablouri de numere.
  Oprirea pe celulă (marginea minus distanța la centrul blocului) a rămas: blocuri mai mici, până la 2 × 2, coborau arcele dese
  la ~20 de laturi pe celulă, dar arborele costa mai mult decât câștiga (0,55 s față de 0,23 s; la zigzag, de 1,5 ori mai
  încet). **Pe 4000² (c 0,05, W 10, semicercul), cronometrat** (cel mai bun din 3, pe aceeași mașină încărcată, load ~20 pe 4
  nuclee, deci cu zgomot), față de 21.E↑-3: cercul de 2 000 de laturi 0,41–0,76 s (0,51–0,63 s); zigzagul de 5 000, centrat
  rotunjit 0,70–0,98 s (0,66–0,94 s), centrat în colț 1,4–1,9 s (1,5–2,7 s), **la stânga în colț 1,9–2,5 s (2,4–3,9 s)**.
  Ultimul e la pragul din „Se redeschide dacă”: ~4,3 M celule pline în coroanele colțurilor, ~5 laturi judecate pe celulă,
  arborele ~22 % din timp. **Algoritmul propus**, dacă trece de prag pe calculatorul owner-ului: fiecare parte își umple direct
  domeniul (fâșia benzii, unghiul din afară, semiplanul capătului), cu distanța și u, într-o hartă a celei mai apropiate părți
  (ca un z-buffer), apoi o singură trecere pe celule; costul e suma ariilor domeniilor, fără arbore și fără sortare.
- **Otrăvurile** (`test/otravuri/21.E-4.py`, rulate într-o clonă pe codul final, după baza verde): 21, cu martorul; cele 20
  prinse (H12, cuvântul de jos al cheii luat greșit, scăpase la prima rulare: oprirea are marjă, iar probele pe hărți n-o simt;
  prinsă de proba ordinii, adăugată), martorul scăpat. Cele rămase fără țintă în `21.E-2.py` și `21.E-3.py`, mutate cu același
  înțeles și rulate din nou: F02–F04, G01, G02, G06–G08, G11, G25 prinse, martorii F00 și G00 scăpați; G21 și G22, pe setul cu
  proba capetelor, prinse. Poarta: 0 VOID.
- **Mărimea**: pornirea neschimbată (117,5 kB; cu ușa 124,4, cu Atelierul 124,8 / 125), totalul +0,4 kB (workerul
  reliefului +0,3, bucata reliefului din vectori +0,05), 1 275,9 / 1 400. Documentul rămâne v47.

## Implementarea 21.E↑-5 (a doua recenzie a lui 21.E↑-4, pe `7dd705a0c`)

Recenzia: „nu așa, dar reparația e mică și verificată”. Regula vecinei face ce promite în suprapunere, iar căile centrate și
cele închise n-au niciun perete (77 592 de celule). Dar:
- **Regresia pe normala exactă a unui capăt** (important, măsurat): regula vecinei se aplica și unei celule chiar pe normala
  capătului (t = 1, calculat 1 + ulp) sau chiar pe raza capătului unui arc; acolo banda era sărită, vârful nu acoperă (e de
  partea dinăuntru a întoarcerii), iar banda vecinei e de partea greșită: celula rămânea goală sau lua o parte mai depărtată.
  Main o acoperea mereu (domeniul închis). Apare la direcții oblice raționale (45°) cu vârfuri pe grilă: pe calea (20; 20) →
  (30; 30) → (10; 30), cu rampa de 8 mm la stânga, 38 din cele 57 de celule de pe normala din (30; 30) erau goale; (7,55; 6,65)
  după latura (4; 6) → (7; 5) și un arc orar lua 0,838 în loc de 0,435. **Acum regula vecinei se aplică doar dincolo de
  rotunjire** (la latură, t > 1 + zero / L sau t < −zero / L; la arc, direcția în afara domeniului lui chiar cu toleranța zero);
  oracolul, la fel (|(p − P) · t| > zero). Pe corpusul recenziei (3 × 200 de căi cu vârfuri pe grilă și arce, ~6 100 de
  extrudări), aceleași celule ca main. Probele, roșii întâi: cele două reproduceri, cu h pe hârtie, și corpusul pe normalele
  capetelor, fără iertare (16 celule altfel).
- **Otrăvurile scăpate, dovedite neechivalente**, prinse acum: Q06 (partea față de arcul vecin fără sensul lui: cu un arc vecin
  orar, peretele revine, 19 celule) și Q08 (zona arcului mai mare de 180° cu capetele inversate: un asemenea arc care se termină
  în suprapunere) de cazurile noi din proba „chiar în suprapunere”; Q01 (suprapunerea cât o rotunjire), legată și de jos:
  capătul drept la 2,5 rotunjiri, plin (cea de sus, la 5,5, gol); Q05 și Q11 (banda și capătul arcului fără suprapunere) de un
  corpus cu vârfurile în centrele celulelor, pe 8 direcții, cu arce de 53°–254°, pe razele capetelor de arc, fără iertare (afară
  de celulele chiar la marginea profilului, u = 0 sau W, numărate; în 21.E↑-6, strânsă: doar golul față de un plin la margine,
  unde oracolul sare, cel mult 50 de celule).
- **Acul de păr**: ~350 mm² (175 + ≈ 175,5 pe hârtie; în 21.E↑-5 scris „≈ 175,4”, îndreptat în 21.E↑-6), nu 330,5
  (numărat cu o margine); îndreptat în §2 și în manual.
- **Costul pe formele simple** (dreptunghiul de 4000²: 2,01 → 2,29 s la recenzie, în zgomot): până la 8 candidați, ordinea se
  face prin inserție (fără `subarray().sort()`), iar suprapunerea celulei se socotește pe loc din zero, nu într-o a doua variabilă
  a închiderii scrisă la fiecare celulă (un număr alocat pe celulă: colectorul, 18 % → 8 % din timpul extrudării). Cronometrat
  pe mașina încărcată (load ~40 pe 4 nuclee; cel mai bun din 6, alternate): dreptunghiul 1,99 s (main), 2,47 s (`7dd705a0c`),
  2,51 s (acum); rama cu colțuri-arc 3,91 / 3,01 / 2,83 s; cercul din două arce 5,79 / 4,35 / 3,74 s. Pe dreptunghi, profilul
  arată aceleași linii fierbinți ca main, iar o buclă identică în amândouă (numărarea celulelor pline) ia cu ~17 % mai multe
  eșantioane în rularea nouă. **Măsurat pe o mașină încărcată:** variația dintre rulări e mai mare decât diferența dintre
  versiuni, deci nu se poate spune dacă diferența rămasă pe dreptunghi e zgomot (recenzia lui 21.E↑-5 n-a putut confirma nici ea).
  Lăsat așa, cu cifrele; o măsură pe o mașină liniștită o poate lămuri.
- **`ordineDupaMargine` cu −0**: nu schimbă rezultatul (aceeași margine); notă în cod.
- **Otrăvurile** (`21.E-4.py`, H30–H41: pragul nou la latură și la arc, în cod și în oracol, în ambele sensuri; Q01, Q05, Q06,
  Q08, Q11; inserția descrescătoare) și ancorele mutate în `21.E-2.py`, `21.E-3.py` și `21.E-4.py` (F03, F04, G06, G07, G25,
  H03, H04, H20), rulate într-o clonă pe codul final, după baza verde: toate prinse, martorii scăpați. Poarta: 0 VOID.
  Pornirea, neschimbată; documentul rămâne v47.

## Implementarea 21.E↑-6 (după recenzia lui 21.E↑-5)

Recenzia (pe `a707b94b3`): „se poate uni” (21.E↑-4…-5 au intrat ca unirea 388). Patru mărunțișuri:
- **Suprapunerea arcului n-avea probă de jos:** banda arcului cu 1 · zero în loc de 4 · zero trecea de toate probele. Proba nouă,
  ca Q01 la latură: un arc de 90° cu capătul drept la 2,5 rotunjiri de centrul coloanei 1000 o umple (h pe hârtie), iar la 5,5
  rotunjiri coloana e goală; cu otrava, coloana rămâne goală.
- **Iertarea din corpusul razelor de arc** ierta orice nepotrivire cu valoarea plină la marginea profilului, și două valori pline
  diferite (otrava M12 a recenziei, centrat, u tăiat la 0 dincolo de profil: 8 344 de celule greșite, prinse doar de prag). Acum
  se iartă doar golul față de un plin chiar la marginea profilului, unde oracolul sare la ±1e-6 (ca în `fataDeOracol`), cel mult
  50 de celule (iertate: 21 din 82 314, toate la u = W, ca în main).
- **Laturile foarte lungi, lângă originea grilei:** t se socotea din începutul îndepărtat, iar pragul folosea zero-ul celulei;
  la L = 30 000 mm, eroarea lui (t − 1) · L ajungea la 6 · zero, iar celule chiar pe normala capătului ieșeau goale (main și
  oracolul le umpleau). Acum cât e celula dincolo de început și de capăt se socotește fiecare din capătul lui (banda, regula
  vecinei și domeniul vârfului). **Oracolul avea aceeași slăbiciune** (piciorul pe latură din capătul îndepărtat: 8 celule greșite
  pe laturi de 30 000 mm, pe 20 de direcții); acum ia piciorul din capătul mai apropiat. Probele, roșii pe `30a8530ab` (codul, și
  oracolul pe a doua): latura de 30 000 mm cu capătul lângă origine, calea întoarsă (începutul lângă origine) și laturi de
  12 … 30 000 mm care se termină lângă origine, pe 20 de direcții, fiecare celulă de pe normala capătului ca pe hârtie, în cod și
  în oracol. Pe corpusul recenziei (~6 100 de extrudări), aceleași celule ca main.
- **ADR-ul:** aria acului de păr, 175 + 200,64 − 25,16 ≈ 350,5 mm² (nu „≈ 175,4”); la cost, scris că e măsurat pe o mașină
  încărcată, fără să promită că diferența e zgomot.
- **Otrăvurile** (`21.E-6.py`: suprapunerea arcului de jos și de sus, M12, distanța de dincolo de capăt și de început socotită din
  capătul îndepărtat, piciorul și capătul de început în oracol, plus martorul) și ancorele mutate (F03, H03, H35, H37), rulate
  într-o clonă, după baza verde: toate prinse, martorii scăpați. Poarta: 0 VOID. Pornirea, neschimbată; documentul rămâne v47.

