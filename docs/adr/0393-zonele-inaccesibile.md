# ADR 0393: Zonele inaccesibile ale unui model 3D

**Starea:** acceptat pe 12.12.2026, cu toate recomandările: „mergem cu recomandarile tale si la cele vechi” (owner-ul, pe
12.12, seara, transmis de sesiunea principală), adică 1a–6a: rămâne ce e implementat (întrebarea 6, harta pe planșă, e cuprinsă de „și la cele vechi”, confirmat de sesiunea principală). Propus pe 08.12.2026, în sesiunea cloud a liniei frezelor (ramura `wip/16.B-etapa16`), la „Zonele inaccesibile
(Recommended)” al owner-ului (08.12, în sesiunea liniei), pe propunerea liniei. Rândul din prag (`ACOPERIRE-ARTCAM-DESKPROTO.md`,
rândul 101): „Vizualizarea zonelor inaccesibile (undercut)” (D, v1; etapa 21 în `PLAN.md`, „3D avansat”, lângă coliziunea cu
mandrina, ADR 0392), adus înainte. **Doar se vede:** programul, documentul și serverul nu se schimbă. **Linia merge înainte cu
recomandările** (regula din 25.11 și 27.11); răspunsurile owner-ului pot schimba orice felie care nu e încă unită. Atinge vederea 3D
și modelele 3D, deci s-a anunțat linia „3D din modele” (ADR 0350, ADR 0351), prin sesiunea principală.

## Ce e azi

- **Câmpul conservativ** (ADR 0351 §3–§4, `src/model3d/camp.ts`): pe fiecare celulă, cea mai înaltă cotă a rețelei deasupra
  pătratului celulei. E suprafața văzută **de sus**: tot ce e sub ea, CAM-ul îl lasă plin (o freză de 3 axe nu intră sub o
  streașină). Finisarea și degroșarea unui model (ADR 0350 §4) taie acest câmp, iar vederea 3D („Modelul”, felia 20.1↑d-3) îl
  desenează. Deci ce e ascuns sub alte părți ale modelului **nu se vede nicăieri**: nici pe planșă, nici în vederea 3D, nici în
  program. Omul află abia după tăiere că ciuperca a ieșit cilindru.
- **Analiza reliefului** (ADR 0325 §6): culorile înălțimii și pantele, cu pragul după V-ul finisării. Pe un model, pantele spun
  unde nu urcă un V, dar nimic nu spune unde **nu intră** o bilă sau o freză plată: o vale mai îngustă decât freza rămâne plină
  după finisare, oricât de mic ar fi pasul lateral.

## Ce fac alții (referință funcțională)

Programele CAM 3D care pornesc din modele arată, pe model, părțile pe care scula nu le poate atinge din direcția de lucru și,
separat, restul de material lăsat de o sculă prea mare. Rândul din prag e „D”: DeskProto le are. Fără cod, texte sau interfață
copiate.

## Decizia

### §1 Două feluri de „nu ajunge”

1. **Ascuns de sus** (undercut), din rețea, nu din câmp: pe linia verticală prin centrul celulei, aerul de sub suprafața văzută de
   sus pe care modelul nu-l umple (sub borul unei ciuperci, sub tăblia unei mese, jumătatea de jos a unei sfere, o gaură
   orizontală). Acolo freza lasă lemn plin, cu orice freză. Mărimea celulei: **cât aer** (mm, suma golurilor de pe linie).
2. **Prea îngust pentru freză**, din câmp, cu freza finisării: unde suprafața pe care ar lăsa-o freza coborâtă **peste tot**
   (fără pas lateral, deci fără creastă) rămâne peste model. Acolo freza aleasă nu ajunge, oricât de mulți pași ar face: o vale mai
   îngustă decât freza, colțul dintre un perete și fund cu o bilă, un perete mai abrupt decât lasă un V. Mărimea celulei: **cât
   lemn rămâne** (mm).

Ce trece de **pragul de 0,05 mm** (pe foaie, deci împărțit la scara elementului pe model) se colorează. Sub prag, nimic: zgomotul
discretizării și golurile care nu se văd în lemn.

### §2 Ascunsul: numărul de înfășurare pe coloană, nu paritatea

- **Liniile**: câte una pe centrul fiecărei celule a câmpului ((i + ½)·c, (j + ½)·c), la grila câmpului (aceeași celulă, aceeași
  așezare, aceeași origine ca `campBanda`), pe benzi de rânduri, ca el. Fără stare; aceeași valoare în Node și în browser.
- **Trecerile**: un triunghi (vârfurile așezate, ca la câmp) se ia doar dacă proiecția lui pe XY are arie nenulă și conține centrul
  după **regula marginii**: semnul lui `orient2d` (exact, `robust-predicates`), iar un centru aflat chiar pe o muchie sau într-un
  vârf e al triunghiului doar dacă ar fi strict înăuntru deplasat infinitezimal cu (ε, η), 0 < η ≪ ε. Așa, pe o rețea închisă,
  fiecare strat al suprafeței e trecut **exact o dată** (vârfurile comune sunt aceleași numere, deci triunghiurile vecine judecă la
  fel), iar marginea de contur (silueta) se trece de două ori sau deloc.
- **Înfășurarea**: un triunghi văzut de sus în sens trigonometric (normala în sus) e o **intrare** (+1), unul în sens orar o
  **ieșire** (−1). Coborând de la cel mai înalt punct, plinul e unde suma e > 0. Așa merg și corpurile închise care se suprapun
  (piesele Easy 3Draw, felia 3.Ct): paritatea ar lua suprapunerea drept aer.
- **Verificarea pe coloană**: suma trebuie să pornească de la 0, să nu fie negativă și să revină la 0 sub ultimul punct. O rețea
  întoarsă (toate normalele înăuntru) dă suma oglindită: se ia cu semnul schimbat. Altfel (o rețea deschisă, normale amestecate),
  coloana e **nejudecată** și se vede gri (§4): rețeaua se citește fără reparații (ADR 0351 §1), deci nu se ghicește.
- **Aerul**: de la cea mai înaltă trecere în jos, lungimea în care suma e 0, până la **baza modelului** (Z = 0 după așezare, fundul
  cutiei lui): sub tăblia unei mese, până jos. Fundul plat al unui model nu e aer (ultima trecere e chiar pe bază).

### §3 Prea îngust: deschiderea câmpului cu silueta frezei

- **Freza**: a **finisării** modelului (fiecare finisare a lui pe foaie; o celulă ajunsă de una e ajunsă), cu forma ei: plata,
  bila, V-ul (cu vârful), toroidala (`urcare`, `src/cam/reliefFinisare.ts`). Fără finisare, doar ascunsul (vederea o spune).
- **Calculul**, pe o grilă de lucru: CL(q) = max_d [f(q + d) − h(|d|)] (freza coborâtă în q până atinge), apoi C(p) = min_q [CL(q) +
  h(|p − q|)] (cel mai jos punct al frezei peste p, din toate pozițiile), cu |d| ≤ R; restul e C − f. Celulele fără rețea stau la
  baza modelului (ca în CAM, `reliefDinModel`); în afara grilei nu e nimic, deci freza poate ieși (marginea nu se colorează).
- **Grila de lucru**: celula câmpului, mărită de q ori (q întreg) cât să fie cel puțin R / 12 și să aibă cel mult ~1 000 000 de
  celule; câmpul se reduce cu **maximul** blocului (rămâne o margine de sus, ca în vedere). O vale mai îngustă decât celula de lucru
  nu se judecă: banda vederii spune pasul („judecat la 0,25 mm”). Costul: cel mult ~450 de puncte ale siluetei pe celulă, de două
  ori, deci câteva secunde, în workerul CAM, la cerere.

### §4 Unde se vede

- **În vederea 3D**, pe „Modelul”: un comutator nou pe banda vederii, **„Unde nu ajunge freza”**, doar cu un model 3D pe foaie
  (din 21.B↑d, și cu un relief care are o finisare).
  Pornit, suprafața modelului primește culorile: **violet**, ascuns de sus; **roșu** (`CULOARE_PESTE`, ca pragul pantelor), prea
  îngust pentru freza finisării; **gri**, nejudecat. Ordinea, la o celulă cu mai multe: ascuns, apoi îngust, apoi nejudecat. Restul
  rămâne cum îl arată harta aleasă (umbrită, înălțimile, pantele).
- **Numerele**, pe bandă: aria ascunsă și volumul ascuns, aria prea îngustă și freza judecată („T2 · bilă Ø6”), aria nejudecată;
  „Se socotește…” cât lucrează workerele.
- **Ținut în browser** (`cncvs2.model3d-inaccesibil`, `v: 1`), ca analiza reliefului: o vedere, nu ceva din proiect.
- **Pe un relief** (precizarea din 21.B↑e-2): doar roșul, deci titlul comutatorului și al bifei din panou vorbesc doar de el
  (fără violet și gri), iar grupul de pe bandă e „Analiza reliefului” când pe foaie sunt doar reliefuri. Banda spune doar ce
  s-a judecat: fără „Nimic ascuns de sus” pe un relief (n-are ascuns) și nici pe un model cu rețeaua lipsă (ascunsul nu s-a
  citit); ce lipsește din browser se spune pe nume, rețeaua unui model sau straturile unui relief (`partiBanda`).
- **Pe planșă** (din 21.B↑e): același comutator, arătat și în panou (secțiunea Modelul; la un relief, doar cu o finisare care
  se judecă, adică nu cu o freză-profil, ca `frezeInaccesibil`).
  Pornit, culorile stau și pe planșă, peste imaginea modelului sau a reliefului (umbrită ori harta aleasă), la 70 %, ca
  umbrirea să se vadă dedesubt. Masca e aceeași cu a vederii 3D (`judecaModel`, `judecaRelief`, din aceeași memorie), redusă
  cât latura să fie cel mult 1 024 (ca previzualizarea modelului). Numerele rămân pe banda vederii 3D.
- **Nu în program:** exportul, traseul și simularea nu citesc nimic din analiză (o probă o cere, ca la cote).

### §5 Probele

- **Ascunsul**, pe hârtie: ciuperca (aerul de sub bor = înălțimea borului, aria = inelul), masa (aerul de sub tăblie), sfera pe bază
  (aerul la raza ρ: R − √(R² − ρ²)), gaura orizontală (2·√(r² − y²)), două cutii suprapuse (fără aer: suma, nu paritatea), cutia
  întoarsă (aceeași), foaia deschisă (nejudecată); plus un **oracol independent** (`test/oracles/ascunse.ts`, fără importuri din
  `src/`: raza verticală cu Möller–Trumbore, un decalaj mic al razei în locul regulii marginii) pe rețele la întâmplare, și
  **volumul** fiecărei rețele închise din corpusul STL (Σ plinul · c² față de volumul dat de `trimesh`, în `asteptat.json`).
- **Prea îngustul**, pe hârtie: fanta cu freza plată (Ø > lățimea: tot fundul; Ø ≤ lățimea: nimic), colțul perete–fund cu bila (restul
  R − √(R² − (R − x)²)), canelura semirotundă cu bila mai mare și mai mică decât ea, peretele mai abrupt decât V-ul; plus un **oracol
  independent** (`test/oracles/neajuns.ts`: forța brută după definiție, pe grile mici, cu silueta pe hârtie).
- **Vederea**: e2e pe un model cu streașină și o vale îngustă (culorile pe pânză, numerele pe bandă, comutatorul ținut), plus proba
  că programul exportat e același, octet cu octet, cu analiza pornită.

### §6 Ce nu se face acum

- Pe **planșă** (o hartă a analizei pentru modele): făcută în 21.B↑e, cu comutatorul din §4. Pe **reliefuri** (prea
  îngustul, cu aceeași deschidere): făcut în 21.B↑d (răspunsul 5a).
- **Ocolirea** (o finisare de rest cu o freză mai mică doar unde a rămas lemn): o felie a CAM-ului 3D, cu ADR-ul ei.
- **Răsturnarea** modelului ca să dispară ascunsul (tăierea pe două fețe): etapa 22, „lucrul pe două fețe”.

## Feliile

| Felia | Ce aduce |
| --- | --- |
| 21.B↑a | Ascunsul, pur (`src/model3d/ascunse.ts`), cu probele pe hârtie, oracolul și volumul din corpus, întâi; cererea `ascunse` a workerului modelului, pe benzi |
| 21.B↑b | Prea îngustul, pur (`src/cam/neajuns.ts`), cu probele pe hârtie și oracolul întâi; cererea `neajuns` a workerului CAM |
| 21.B↑c | În vederea 3D: comutatorul, culorile, numerele, ținerea în browser, manualul, e2e |
| 21.B↑c-2 | Recenzia 48058245978: numerele pe fiecare instanță, numărul T în cheie, exportul cu analiza pornită în e2e |
| 21.B↑c-3 | Recenzia 48098117286: proba că un T nou pe aceeași freză (și o instanță nouă) nu socotește o mască nouă |
| 21.B↑d | Prea îngustul pe reliefuri (§6, răspunsul 5a): grila de lucru din workerul reliefului, restul din workerul CAM, masca pe textura reliefului |
| 21.B↑e | Harta pe planșă (§4, §6): același comutator, și în panou; masca peste imaginea modelului sau a reliefului, la 70 %; nimic în pornire |
| 21.B↑e-2 | Recenziile 48269304487 și 48274127672: banda pe un relief (lipsa pe nume, fără ascuns), titlul și grupul reliefului; semnul scurt al locurilor, masca veche scoasă la o judecată căzută, sursa măștii fără ascuns, bifa doar cu o finisare care se judecă |

## Întrebările (cu recomandarea în față)

1. **Unde se vede?** a) în vederea 3D, cu comutatorul pe banda ei (recomandat: e locul în care se vede modelul ca formă); b) și pe
   planșă, ca o hartă nouă a analizei; c) și în panoul „Modelul”, doar numerele.
2. **Ce freză judecă „prea îngust”?** a) freza finisării modelului; fără finisare, doar ascunsul (recomandat: e freza care lasă
   suprafața); b) o freză aleasă în vedere din „Frezele mele”; c) și freza degroșării, cu adaosul ei.
3. **Cât de fin?** a) grila de lucru (cel puțin R / 12, cel mult ~1 M celule), cu pasul spus pe bandă (recomandat: secunde, nu
   minute); b) la celula câmpului, oricât ar dura.
4. **Pragul?** a) 0,05 mm, fix (recomandat); b) scris de om, în Setări.
5. **Reliefurile?** a) doar modelele 3D acum; prea îngustul pe reliefuri, într-o felie a lui (recomandat); b) și reliefurile acum.
6. **Harta pe planșă (21.B↑e)?** a) același comutator, și în panou: pornit, culorile stau și în vederea 3D, și pe planșă
   (recomandat: un singur lucru de ținut minte, „Unde nu ajunge freza”); b) un comutator separat al planșei; c) o hartă nouă
   în lista hărților reliefului (doar pentru reliefuri). **Implementat: a**, cu culorile la 70 % peste imagine (alternativa:
   opace, ca în vederea 3D).

**Răspunsurile owner-ului (12.12): 1a–6a**, cu recomandarea, cum sunt implementate (la 6, a: același comutator, și pe planșă, cu culorile la 70 %) („mergem cu recomandarile tale si la cele
vechi”).

## Implementarea (21.B↑a, 21.B↑b, 21.B↑c, 21.B↑c-2, 21.B↑c-3, 21.B↑d, 21.B↑e, 21.B↑e-2)

- **21.B↑a** (08.12): ascunsul, pur (`src/model3d/ascunse.ts`): pe fiecare coloană, prin centrul celulei câmpului, trecerile prin
  triunghiuri, cu regula marginii exactă (`orient2d` din `robust-predicates`: un centru pe o muchie se socotește doar pe o parte,
  ca o perturbare infinitezimală), intrarea +1 și ieșirea −1 după sensul triunghiului văzut de sus, sortate după Z, intrările
  întâi la egalitate. Aerul e golul cu suma 0 de sub prima trecere, până la baza modelului; o coloană cu suma negativă sau care nu
  se închide la 0 se încearcă cu semnele întoarse, altfel e nejudecată (`NEJUDECAT`). Cererea `ascunse` a workerului modelului, pe
  benzi de rânduri. Oracolul independent (`test/oracles/ascunse.ts`, Möller–Trumbore cu un decalaj mic al razei) pe rețele la
  întâmplare și pe corpusul STL, iar volumul fiecărei rețele închise față de `trimesh`, sub 3 %. Otrăvurile `21.B-a.py`, 14 / 14
  (trei echivalente scoase).
- **21.B↑b** (08.12): prea îngustul, pur (`src/cam/neajuns.ts`): grila de lucru (`factorLucru`, `reduceMaxim`, golul la baza
  modelului), silueta frezei pe celule, apoi CL și C pe benzi (`restBanda`, `restMinim`: cel mai mic rest dintre frezele
  finisării). Cererea `neajuns` a workerului CAM, nespusă în utilizare (nu e un calcul al omului). Oracolul independent
  (`test/oracles/neajuns.ts`, forța brută) și cazurile pe hârtie (fanta, colțul cu bila, valea în V, canelura semirotundă).
  Otrăvurile `21.B-b.py`, 14 / 14.
- **21.B↑c** (08.12): în vederea 3D, ca în §4. Masca e o textură R32F de mărimea texturii modelului (pe blocul k, ascuns peste
  îngust peste nejudecat), pe unitatea 1, citită de shader după locul în texeli (`v_t`) și refăcută la o placă video pierdută;
  culorile: violet (0,52; 0,32; 0,86), roșul pragului pantelor, gri (0,58; 0,58; 0,6). Calculul (`src/app/inaccesibileModel.ts`)
  merge pe benzi de 64 de rânduri (ascunsul) și 48 (restul), câte cel mult 4 deodată, cu anularea până la fiecare bandă, și se
  ține în memorie după câmp și freze (128 MiB), deci comutatorul oprit și pornit nu socotește iar. Partea pură
  (`src/app/inaccesibileCalcul.ts`): masca, numerele (pe foaie, cu scara elementului) și frezele finisărilor modelului (fiecare o
  dată, în mm ai modelului). Freza finisării din operație se ia cu `frezaFinisareDin` (`src/cam/reliefFinisare.ts`), comună
  lucrării și vederii: programul, octet cu octet. Numerele însumează toate modelele 3D ale foii; pasul spus e cel mai mare.
  Probele: unitare (masca, numerele, frezele; benzile prin workere, exact ca varianta pură pe toată grila) și e2e, pe un model
  scris în probă (o bază, două blocuri cu o fantă de 2 mm, o ciupercă): inelul pălăriei violet, 384 mm² și 3 072 mm³ pe hârtie;
  lemnul de lângă pereți roșu cu bila Ø20; fanta, mai îngustă decât celula de lucru (1 mm), nejudecată, cum spune §3; comutatorul
  ținut după reîncărcare; același G-code, octet cu octet, cu analiza pornită și oprită. Otrăvurile `21.B-c.py`, 22 / 22 (trei
  echivalente scoase: masca refăcută la o placă video pierdută și cele două opriri la un semnal anulat dinainte).
- **21.B↑c-2** (08.12), după recenzia 48058245978 a lui 21.B↑c:
  - **Numerele însumează fiecare instanță**, cum cerea textul de la 21.B↑c („toate modelele 3D ale foii”): o piesă-model pusă de
    două ori pe foaie are de două ori aria și volumul. Masca și calculul rămân câte unul pe loc (piesa / nod: instanțele împart
    textura); `modeleDeJudecat` (`src/app/inaccesibileCalcul.ts`) dă fiecare loc o dată, cu de câte ori e pus, iar
    `insumeazaInaccesibil` înmulțește numerele lui cu acel număr. Frezele de pe bandă rămân fiecare o dată; pasul, cel mai mare.
  - **Cheia ține numărul T și instanțele** (`cheieDeJudecat`). Frezele benzii („T2 · bilă Ø6”) vin din lista de judecat, nu din
    masca ținută, deci alt T pe aceeași bilă apare pe bandă fără un calcul nou (cheia măștii, fără T, rămâne aceeași).
  - **Proba e2e exportă și cu analiza pornită** (înainte, exporturile probei erau doar înainte de pornire și după oprire, deci o
    analiză care ar schimba câmpul ținut în comun cu exportul ar fi scăpat), apoi schimbă T-ul (T7 pe bandă) și pune piesa încă
    o dată pe foaie („+1”: numerele se dublează); programul cu analiza oprită e același cu cel cu ea pornită.
  - Otrăvurile `21.B-c2.py`, 13 / 13: F04 strică doar câmpul ținut în comun cu exportul, după ce analiza și-a luat copia, și o
    prinde doar exportul cu analiza pornită (prima ei variantă, o ridicare a întregului câmp, era echivalentă: `reliefDinModel`
    măsoară de la vârful modelului). `21.B-c.py`, din nou 22 / 22, cu ancorele E06 și E07 mutate (E07, acum în suma pură).
- **21.B↑c-3** (09.12), după recenzia 48098117286 a lui 21.B↑c-2: proba verifica doar textul benzii după T2 → T7, deci un T
  pus în cheia măștii ar fi refăcut masca la fiecare schimbare, cu toate probele trecute (câmpul, ascunsul și restul vin din
  memorie, deci banda nu trece neapărat prin „se socotește”). Vederea numără acum măștile socotite de la montare
  (`data-masti-socotite` pe bandă), iar proba cere 1 după prima judecată, după alt T, după „+1” și după reîncărcare. Otrăvurile
  `21.B-c3.py` (T-ul sau instanțele în cheia măștii, masca ținută nefolosită, numărătoarea oprită), 4 / 4, cu martorul scăpat.
- **21.B↑d** (09.12), prea îngustul pe reliefuri (§6, răspunsul 5a), cu aceeași deschidere ca la modele:
  - **Grila de lucru** vine din workerul reliefului (cererea nouă `maxim`, `maximPeDala` în `src/relief/model.ts`): compusul
    straturilor vizibile, dală cu dală, cu maximul fiecărui bloc q × q, exact `reduceMaxim` pe compusul întreg; un
    relief de 8192² nu se compune pe firul principal. Compusul n-are goluri (`compune` pornește de la 0 și sare
    golul unui strat), deci nu e nevoie de regula golului de la model. Restul, din workerul CAM, pe benzi, ca la modele (`neajunsRelief`, ținut în
    memorie după compus, celulă și freze).
  - **Scara:** Z-ul unui relief nu se scalează cu piesa (ca în CAM, `reliefElement`), deci freza rămâne în mm adevărați, iar
    celula e cea de pe foaie (celula · s); la model, freza se împarte la s. Masca, numerele și pasul ies dintr-o singură funcție,
    `judecaRelief`, din locul de judecat (`modeleDeJudecat` dă și scara reliefului, din matrice).
  - **Ce se vede:** doar roșul (un relief n-are ascuns și nimic nejudecat); un relief fără finisare nu intră la judecat, deci
    comutatorul apare doar cu un model 3D sau cu un relief care are o finisare.
  - **Probele:** cererea `maxim` față de `reduceMaxim` pe compusul întreg (q de la 1 la 700, peste marginile dalelor; un strat cu
    gol dă un compus fără NaN); pe hârtie, groapa pătrată cu bila Ø20 (aria P² − (P − 2w)² + 4ρ²(1 − π/4), la scara 1 și la scara 2, o celulă
    de lucru pe perimetru); o fantă de 0,085 mm la scara 2, cu restul ≈ 0,035 mm (între pragul pe foaie, 0,05, și
    jumătatea lui), care nu e prea îngustă; memoria (și altă celulă cu aceeași grilă de lucru), lipsa din browser, cheia
    compusului; e2e pe relieful de probă (treapta de 5 mm, bila Ø6):
    roșu la piciorul treptei, nimic sus și departe de ea, aria între 52 și 96 mm² (măsurată: 90), programul același cu analiza
    pornită. Otrăvurile `21.B-d.py`, 17 / 17, cu martorul scăpat; trei scoase ca echivalente, fiecare cu motivul în listă
    (D02: golul la 0, de neatins; D05 și D09: același refuz sau aceeași „lipsa” pe alt drum).
- **21.B↑e** (09.12), harta pe planșă (§4, §6; întrebarea 6, implementat a):
  - **Același comutator**, și în panoul **Proprietăți** (secțiunea Modelul; la un relief, doar cu o finisare a lui). Pornit,
    `ReliefuriFoii` pune peste imaginile modelelor și ale reliefurilor câte o imagine a măștii pe fiecare instanță
    (`imaginiInaccesibil`, la locul elementului, cu selecția), la `OPACITATE_INACCESIBIL` = 0,7: umbrirea (ori harta aleasă a
    reliefului) se vede dedesubt. Pixelii (`rgbaInaccesibil`) au culorile vederii 3D, cu rândurile ca la imaginea umbrită.
  - **Judecata** e aceeași cu a vederii 3D: `judecaModel` (nou, comun: câmpul, ascunsul și restul, din aceeași memorie) și
    `judecaRelief`, la factorul k cât latura să fie cel mult `LATURA_HARTA` = 1 024. Vine la cerere
    (`inaccesibilPlansaCalcul.ts`), doar cu comutatorul pornit și cu un loc de judecat pe foaie; cheia unei măști ține câmpul,
    scara și frezele (nu numărul T, nu instanțele), deci o editare care nu le atinge nu reia nimic.
  - **Pornirea:** nimic nou înaintea primei randări; codurile și culorile măștii stau într-un modul mic
    (`inaccesibileCulori.ts`), ca desenul planșei să nu aducă CAM-ul. Cu ușa și cu Atelierul, 122,9 → 123,0 / 125 kB (numele
    bucăților noi în harta importurilor); totalul 1 132,0 → 1 135,0 / 1 200 kB.
  - **Probele:** partea pură (culorile și ordinea lor, rândurile întoarse, mărimea pe foaie cu k, o mască goală, scara,
    rotirea și oglinda, fiecare instanță, locurile foii, cheia măștii); e2e pe planșă, pe modelul cu ciupercă (inelul de sub
    pălărie: violet; lemnul din fața blocului: roșu; vârful blocului, neschimbat) și pe relieful de probă (piciorul treptei:
    roșu), cu culoarea așteptată socotită din cea de dedesubt (0,7 · culoarea + 0,3 · dedesubt, la câteva unități); comutatorul
    e cel al vederii 3D; oprit, planșa e ca înainte; la un relief fără finisare, comutatorul lipsește din panou. Otrăvurile
    `21.B-e.py`, 20 / 20, plus martorul.
- **21.B↑e-2** (09.12), reparațiile recenziilor lui 21.B↑d (48269304487) și 21.B↑e (48274127672):
  - **Banda pe un relief (important):** cu straturile reliefului lipsă, banda spunea „Nimic ascuns de sus · Fără finisare: doar
    ascunsul · rețeaua unui model lipsește din acest browser”. Acum `partiBanda` (pură, `inaccesibileCalcul.ts`) spune doar ce
    s-a judecat: ascunsul doar cât s-a citit la un model, „doar ascunsul” doar cât ascunsul s-a citit și nicio freză nu s-a
    judecat, apoi prea îngustul, pasul, nejudecatul și lipsa, pe nume (`lipsa-retea`, `lipsa-relief`). Cu straturile lipsă:
    „Straturile unui relief lipsesc din acest browser”. Masca ținută a vederii știe dacă are ascunsul (`faraAscuns`).
  - **Titlul și grupul pe un relief:** cu doar reliefuri de judecat, butonul spune doar roșul, iar grupul e „Analiza
    reliefului”; la fel bifa din panou, la un relief. Comentariul de lângă comutator spune și relieful.
  - **Planșa:** semnul locurilor (`semnLocuri`) ține cheia câmpului (`cheieRelief`, mutată într-un modul mic, și `cheieModel`),
    nu toată forma (o rețetă mare nu se mai serializează la fiecare desen); o judecată căzută scoate masca veche de pe planșă
    și se scrie în jurnal (`aduMasti`); masca socotită fără ascuns (rețeaua lipsă) are sursa ei (`…:fara-ascuns`), deci pânza o
    decodează din nou când rețeaua vine; bifa din panou, la un relief, doar cu o finisare care se judecă
    (`reliefCuFinisareJudecata`: nu cu o freză-profil).
  - **Probele, întâi, văzute căzând pe codul de dinainte:** e2e pe relieful de probă cu straturile șterse (banda, titlul,
    grupul), titlul bifei din panou; unitare pentru banda (relief lipsă, relief judecat, model fără finisare, model cu rețeaua
    lipsă), semnul (o rețetă de 4 000 de puncte nu intră; alt nume, același semn; altă hartă, alt semn), judecata căzută (masca
    scoasă; anularea și oprirea nu ating nimic), sursa măștii fără ascuns și bifa (freza-profil, alt relief, degroșarea).
  - **Mărimea:** pornirea neschimbată (cu ușa și cu Atelierul 123,1 / 125), totalul +0,5 kB (1 141,0 / 1 200).

## Consecințe

- O felie nouă care **schimbă câmpul** (`campBanda`) schimbă și grila ascunsului: amândouă iau aceeași celulă, așezare și origine.
- Workerul modelului primește o cerere nouă (`ascunse`), iar workerul CAM una (`neajuns`); niciuna nu stă în pornire.
- Vederea 3D (`src/app/Vedere3D.tsx`) primește o textură în plus (masca), cu varianta ei pentru o placă video pierdută.
