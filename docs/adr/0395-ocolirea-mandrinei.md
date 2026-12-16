# ADR 0395: Ocolirea mandrinei: traseul ridicat unde ar atinge

**Starea:** acceptat pe 10.12.2026, cu toate recomandările: „mergem cu recomandarile tale” (owner-ul, pe 10.12, ~08:00,
transmis de sesiunea principală), adică 1a–5a. Propus în aceeași zi, în sesiunea cloud a liniei frezelor (ramura
`wip/16.B-etapa16`). Ocolirea a fost lăsată pe dinafară în ADR 0392 §6 („ar schimba ce face mașina; mai târziu, cu un ADR al
ei”); pe 09.12, owner-ul hotărâse că „ocolirea rămâne doar ADR”. Feliile 21.D↑a–d pornesc pe aceeași ramură, peste lotul ei.
**Mișcă mașina:** întâi oracolul cu invariantele din §2, apoi codul; la sfârșitul fiecărei felii, proba owner-ului pe mașină,
întâi în aer. Ocolirea nu are rând în prag (rândul 100 spune „fără ocolire”); e o adăugire peste el.

## Ce e azi

- **Judecata coliziunii** (ADR 0392 §2, `judecaColiziunea` în `src/sim/coliziune.ts`): la export, în workerul CAM, mutările de
  sub prag se taie pe câmpul foii în bucăți de cel mult 4 celule (1 mm la celula de 0,25). Înaintea fiecărei bucăți, ansamblul
  (coada, mandrina, motorul, cu marja) se judecă pe lemnul de atunci. Verdictul spune, pe operație, freză și parte, prima
  atingere și pe cea mai mare: locul și **cât lipsește**.
- **Ce face verdictul** (ADR 0392 §3): pe relief și pe model, Exportă e oprit, fără „oricum”. Omul alege o freză care iese mai
  mult din mandrină, micșorează adâncimea sau verifică măsurile din Setări. Pe 2D, Exportă e oprit, dar are „Exportă oricum”.
- **Programul nu se schimbă niciodată**, cu sau fără judecată: G-code-ul iese octet cu octet.
- **Proprietatea care face ocolirea simplă:** pe o bucată, lipsa unei părți e v − (z + h_jos − m). Cu Z-ul de jos al bucății
  ridicat cu L, lipsa scade exact cu L. Deci o bucată ridicată cu cea mai mare lipsă a ei nu mai atinge, pe lemnul de atunci.

## Ce fac alții (referință funcțională)

Programele CAM 3D care țin suportul sculei nu doar semnalează atingerea. Unele ridică sau taie traseul acolo unde suportul ar
atinge, lasă lemn în locul acela și îl arată ca suprafață netăiată. Altele propun o sculă scoasă mai lung. Fără cod, texte sau
interfață copiate.

## Decizia

### §1 Ce face ocolirea (întrebarea 1)

**Bucata care ar atinge urcă pe Z exact cât lipsește, pe lemnul de atunci, apoi se taie ridicată.** Pe o operație ocolită,
programul se parcurge în ordinea lui, ca în judecata din ADR 0392 §2:

1. pe fiecare bucată, L_b = cea mai mare lipsă a ei (0 când nu atinge), rotunjită în sus la zecimalele postului (0,001 mm), ca
   valoarea scrisă să nu coboare sub cea socotită;
2. bucata devine z′ = z + L_b la ambele capete, adică urcă întreagă cu aceeași valoare;
3. bucata ridicată se taie pe câmp, iar bucata următoare se judecă pe lemnul de după ea.

Bucățile cu L_b = 0 rămân cum sunt. Două bucăți vecine ridicate diferit se leagă printr-o mutare de tăiere pe același XY:
urcarea, cu avansul de tăiere, iar coborârea, cu avansul de plonjare (regula din ADR 0312, existentă). Ce n-a fost atins rămâne
pe mutările lui de azi, iar o mutare întreagă fără nicio bucată ridicată se scrie neîmpărțită.

**Ridicarea lasă lemn.** Acolo, suprafața tăiată nu e modelul: e mai sus, cu cel mult ridicarea. §5 spune cum se arată.

### §2 Invariantele (oracolul le judecă pe programul ocolit)

1. **Nimic nu atinge.** Judecata din ADR 0392 §2, pe programul ocolit, nu găsește nicio atingere.
2. **Niciodată sub traseul de azi.** Pe fiecare punct, z′ ≥ z. Finisarea nu taie în model, iar degroșarea nu taie din adaos.
3. **Niciodată mai adânc decât pasul pe trecere, pe lemnul de atunci.** O trecere ridicată lasă lemnul mai sus decât îl
   așteaptă trecerea următoare. Dacă acolo partea nu mai atinge (lemnul care o oprea a fost tăiat între timp), freza ar coborî
   cu mai mult decât pasul. Deci o bucată care trece pe lângă lemn lăsat de o ridicare se ține și la z′ ≥ v_max − p, unde v_max
   e cel mai înalt lemn de sub freză și p, pasul operației. Regula se aplică doar unde lemnul e mai sus decât ar fi fost fără
   ocolire: pe un program fără ridicări, nimic nu se mută.
4. **Nicio rapidă prin lemn.** O rapidă de sub fața plăcii care ar trece prin lemnul lăsat (o legătură între două linii ale
   finisării) se scrie altfel: urcarea la Z sigur, rapida sus, coborârea cu avansul de plonjare.
5. **Ce nu se atinge iese octet cu octet.** O operație fără atingeri iese ca azi. Fără ocolire aleasă, tot programul iese ca
   azi, la fel ca verdictele.

### §3 Unde (întrebarea 2)

**Doar pe finisarea și degroșarea pe relief și pe model.** Programul lor are doar linii (G1), deci o bucată ridicată rămâne o
linie, iar ridicarea lasă lemn pe o suprafață care oricum nu e exactă (câmpul conservativ). Pe 2D (profil, buzunar, V-carve,
găurire), ocolirea nu se oferă: un profil prin foaie ridicat nu mai desprinde piesa, iar un buzunar ridicat are fundul strâmb.
Acolo rămân refuzul și „Exportă oricum”.

### §4 Cum se cere (întrebarea 3)

**În verdictul exportului, la export, fără să intre în document.** Lângă refuzul de pe relief și model, butonul **„Ocolește
(lasă lemn)”**. Alegerea ține doar de exportul acela, ca „Exportă oricum” pe 2D. La exportul următor, verdictul vine din nou,
deci un program ocolit nu iese niciodată fără ca omul să fi văzut lista. **Fără schemă nouă.** Antetul G-code-ului spune
ocolirea: „(ocolire: N locuri, cel mult X mm)”.

### §5 Ce se spune (întrebarea 4)

- În Rezultat, **lista locurilor ocolite**, pe operație, freză și parte: ridicarea cea mai mare, unde (X, Y) și lungimea
  traseului ridicat, cu „Du-mă la …” la operație.
- În vederea 3D, **„Tăiat” arată lemnul lăsat**, fiindcă simularea e a programului ocolit.
- În raportul foilor: „atenție”, nu greșeală.

### §6 Lungimea liberă propusă (întrebarea 5)

**Pe fiecare freză atinsă, verdictul spune și ce ar ajunge**, fără să schimbe nimic:

- la mandrină și la motor: „scoate freza cu încă X mm”, unde X e cea mai mare lipsă a părții;
- la coadă: „o freză cu tăișul mai lung cu X mm”.

Nu mută mașina, deci e prima felie și poate veni și fără ocolire.

### §7 Ce nu se face

- Înclinarea sculei (axa a 4-a sau a 5-a).
- Ocolirea pe 2D și pe prinderi (cleme, menghine).
- Ridicarea lină, cu rampe între bucăți: bucățile au cel mult 1 mm, iar coborârea merge cu avansul de plonjare.
- Săritul peste loc la Z sigur (§1 ridică doar cât lipsește).
- Programul ocolit, ținut în blocurile de tăieri (ADR 0324). Când ocolirea schimbă ceva, programul reliefului iese desfăcut,
  mișcare cu mișcare: același G-code, dar fără blocuri, deci mai mare în memorie. Când nu e nimic de ocolit, iese chiar
  programul dat, cu blocurile lui (21.D↑b-4). Notat la citirea lui 21.D↑b-4 de sesiunea principală (15.12), fără reparație
  acum.

## Întrebările (recomandarea în față; răspunsul: 1a–5a)

1. **Ce face ocolirea:** a) ridică bucata exact cât lipsește, pe lemnul de atunci (recomandat); b) sare peste loc: urcă la Z
   sigur, trece, coboară (mai mult lemn lăsat, mai mult aer); c) nimic automat, doar lungimea liberă propusă (§6).
2. **Unde:** a) doar pe finisarea și degroșarea pe relief și pe model (recomandat); b) și pe 2D.
3. **Cum se cere:** a) în verdict, pe exportul acela, fără document (recomandat); b) un câmp pe operație, în document (o schemă
   nouă, după v44); c) mereu, singură, cât freza are lungimea liberă.
4. **Ce se spune:** a) lista din Rezultat, vederea 3D și antetul (recomandat); b) doar antetul.
5. **Lungimea liberă propusă în verdict:** a) da, ca primă felie, fără să mute mașina (recomandat); b) nu.

## Feliile

| Felia | Ce | Mișcă mașina |
| --- | --- | --- |
| 21.D↑a | Lungimea liberă propusă în verdict (§6): pe fiecare freză atinsă, cât ar trebui scoasă sau cât de lung ar trebui tăișul | nu |
| 21.D↑b | Oracolul independent al ocolirii (`test/oracles/ocolire.ts`, scris întâi, fără importuri din `src/`), cu cazurile pe hârtie: valea îngustă și adâncă cu mandrina Ø32, peretele înalt lângă o finisare, degroșarea ridicată și finisarea de după ea, legătura dintre linii prin lemnul lăsat; ocolirea pură (`src/sim/ocolire.ts`, peste judecata din `coliziune.ts`), fără interfață | nu (doar programe în probe) |
| 21.D↑c | În export: „Ocolește (lasă lemn)” în verdict, workerul, antetul, lista din Rezultat, simularea programului ocolit, manualul, e2e | da: proba pe mașină, întâi în aer |
| 21.D↑d | Partea ocolirii pe o placă: o vale îngustă tăiată cu o freză scoasă scurt, cu lemnul lăsat prezis de oracolul simulării și măsurat | da |
| 21.D↑b-2 | Recenzia lotului (a doua jumătate): garda coborârii nejudecate după un capăt ridicat; L_p, margine de sus (comentariile și nota) | nu (doar programe în probe) |
| 21.D↑b-3 | Recenzia reparațiilor (2): garda doar sub față; deasupra, legătura coboară prin aer la față | nu (doar programe în probe) |
| 21.D↑b-4 | După unirea lui `main` cu blocurile de tăieri (ADR 0324): ocolirea parcurge programul desfăcut | da, prin exportul din 21.D↑c (aceeași probă pe mașină) |

### Implementarea

- **21.D↑a** (10.12): sub lista atingerilor din verdict, **Ce ar ajunge, pe lemnul din proiect**, câte un rând pe freză
  atinsă, în ordinea numerelor T: „scoate freza din mandrină cu încă X mm” (X = cea mai mare lipsă a mandrinei și a motorului,
  pe toate operațiile frezei: ridicarea lor cu X scade exact cu X lipsa amândurora), „ia o freză cu tăișul mai lung cu Y mm”
  (Y = cea mai mare lipsă a cozii), sau amândouă. Rotunjite în sus la 0,1 mm, ca valoarea spusă să ajungă; un rest sub 1e-7 mm
  (zgomotul calculului) nu urcă la zecimea următoare. Pe o freză judecată pesimist (copii cu lungimi diferite pe același T,
  ADR 0392), X e față de lungimea cea mai mică. Calculul, pur, în `src/ui/propuneriColiziune.ts`; programul nu se schimbă.
  Probele întâi: pe hârtie (`coliziune.propuneri.test.ts`) și în fereastră (`coliziune.export.spec.ts`: 6 mm la mandrină, 24
  la motor; `coliziune.relief.spec.ts`). Otrăvurile `21.D-a.py`, 10 / 10, plus martorul.
- **21.D↑b** (10.12): **oracolul întâi, apoi ocolirea pură, fără interfață.**
  - **Oracolul** (`test/oracles/ocolire.ts`, fără importuri din `src/`, doar oracolele coliziunii și simulării) primește
    perechile (programul de azi, programul ocolit) și judecă cele cinci invariante din §2: atingerile, pe judecata lui;
    z′ ≥ z, pe drumul XY de azi; mușcătura pe lemnul lăsat, nu mai mult decât pasul; rapidele prin lemnul lăsat; programul
    neschimbat unde nu atingea.
  - **Mușcătura e a mutării întregi**, ca în oracolul reliefului: lemnul de dinaintea mutării de azi, nu al bucății de dinainte.
    Altfel o plonjare de 6 mm în lemnul lăsat, tăiată în bucăți de 1 mm, ar mușca „doar” câte 1 mm. Mutările doar pe Z dintr-un
    loc, la rând, sunt o singură mutare, ca două coborâri de câte 3 să nu facă împreună 6.
  - **O rapidă se judecă pe lemnul de acum:** orice lemn atins e o greșeală. Judecată pe lemnul de dinaintea grupului, rapida
    care urcă din gaura tăiată chiar de coborârea dinainte ar fi părut că mușcă (găsit de proba coborârii întoarse).
  - **Ocolirea** (`src/sim/ocolire.ts`) folosește bucățile și lipsa judecății (`lipsaPeBucata`, scoasă din `coliziune.ts`, cu
    judecata neschimbată). Parcurge programul pe două câmpuri: lemnul ocolit și lemnul de azi. L_p (§2.3) se socotește doar pe
    celulele unde ocolirea a lăsat lemn: o margine de sus a mușcăturii (z(t) ≥ z_min și h(d(t)) ≥ h(d_min) pe bucată), deci
    ridicarea nu iese mai mică decât trebuie; exactă la freza plată. (Până la recenzia lotului, textul spunea greșit „de jos”.)
  - **Forma programului ocolit:**
    - o coborâre ridicată se scrie dreaptă, cu avansul de plonjare al operației;
    - două bucăți ridicate diferit se leagă pe Z;
    - o rapidă de sub față care ar atinge sau ar trece prin lemnul lăsat urcă la Z sigur;
    - un arc pe o operație ocolită se refuză, cu motiv;
    - după un capăt ridicat, o mutare neocolită de sub față (alt fel de operație) s-ar lega pe Z coborând la Z-ul de azi fără
      judecata coliziunii și a pasului, iar o atingere ar ieși pe eticheta ei (poate una 2D, confirmabilă). Azi nu se întâmplă:
      orice operație de relief se încheie ridicând freza. Garda (recenzia lotului, 14.12) o refuză cu motiv, ca un CAM viitor
      care n-ar ridica să nu treacă nejudecat; o operație care începe ridicând freza din același loc trece. Proba în
      `ocolire.test.ts`; otrăvurile `21.D-b2.py`. Garda e doar sub față (z < 0, felia 21.D↑b-3, recenzia reparațiilor din
      15.12): ultima bucată a unei urcări din lemn până la față se ridică întreagă (ridicarea se socotește pe capătul ei de
      jos), deci tăierea se poate încheia cu freza deasupra feței (cz > z ≥ 0); în finisarea reliefului, linia care continua pe
      față era refuzată. Acolo nu e lemn sub freză, iar legătura coboară freza prin aer la față, cu plonjarea operației.
      Otrăvurile `21.D-b3.py` (garda și deasupra feței, scoasă întâi din `21.D-b2.py` ca echivalentă, nu era).
  - **Rezultatul:** programul, locurile (freza, operația, elementul, părțile, ridicarea cea mai mare, X, Y, lungimea XY
    ridicată) și fereastra.
  - **Rejudecarea** pe aceeași fereastră (`fereastra`, câmp nou, opțional, al cererii judecății) găsește atingeri de cel mult
    1e-6 mm.
  - **Cazurile pe hârtie** (`ocolire.test.ts`):
    - plonjarea la −30 urcă la −24;
    - valea îngustă (panta 3) urcă cu 6 doar pe ultima treaptă; valea largă rămâne aceeași;
    - buzunarul adânc: ultima trecere, întreagă;
    - degroșarea ridicată și finisarea cu bila urcă amândouă cu 6;
    - regula pasului: finisarea cu o freză lungă, după degroșarea ridicată cu 6, urcă cu 3 (fără ea, oracolul vede o mușcătură
      de 6);
    - rapida rescrisă, și când doar mușcătura o cere (freza următoare, cu L 40, nu atinge);
    - coborârea întoarsă în același loc după o mutare în XY: lemnul e cel de dinaintea ei, nu al primei coborâri de acolo.
  - **Grila oracolului e cea a aplicației (0,25 mm).** La 0,5 mm, discul mai mare al oracolului vede pe pereții cu panta 3 o
    atingere de 0,42 mm. Toleranța atingerii în probele ocolirii e 0,1 mm (marginea discretizării, ~3 · 0,0625).
  - **Otrăvurile** `21.D-b.py`: 26 / 26 (B09 și B16 scăpaseră întâi: rapida prin lemnul lăsat fără nicio atingere și coborârea
    întoarsă în același loc; prinse de cele două probe noi, iar C10, de proba rapidei pe lemnul de acum), plus martorul.
    Ancorele A06–A08 și A14–A16 din `21.A-a.py` s-au mutat pe codul judecății (lipsa pe bucată, fereastra, pragul); lista ei,
    rulată din nou: 22 / 22.
- **21.D↑c-1** (10.12): **„Ocolește (lasă lemn)” în export.**
  - **Cererea** exportului poartă `ocolire`: atingerile văzute când omul a apăsat butonul, așa cum le-a primit. Contează doar
    dacă sunt exact cele calculate acum și dacă una e pe relief sau pe model. Atunci workerul CAM ocolește finisarea și
    degroșarea documentului (pasul operației, avansul de plonjare al frezei ei) și judecă din nou programul ocolit, pe
    fereastra ocolirii.
  - **După ocolire:**
    - o atingere 3D rămasă (peste 1e-6) oprește exportul, cu motiv (o greșeală a ocolirii, nu a omului);
    - atingerile 2D rămase vin înapoi ca refuz cu `ocolita`, confirmabile pe lista lor nouă, cu ocolirea tot cerută.
  - **Ce se scrie:** programul ocolit. Simularea, rezumatul și proba urechilor sunt ale lui.
  - **Antetul:** `(ocolire: N locuri, cel mult X mm)`, după ieșirea confirmată, cu pluralul limbii (1 loc, 20 de locuri) și
    ridicarea cu 3 zecimale. Un post fără comentarii o refuză, ca pe ieșire. Cu fișiere pe freză, fiecare fișier poartă linia
    întregului program.
  - **Fereastra:**
    - butonul „Ocolește (lasă lemn)” apare sub o atingere pe relief sau pe model;
    - în Rezultat, „Locurile ocolite”: un rând pe freză, operație și element, cu ce atingea (sau pasul pe lemnul lăsat), cât
      urcă, unde și pe cât drum, cu „Du-mă la …”;
    - „Du-mă la …” găsește și finisarea sau degroșarea reliefului: numele operației se caută și printre rândurile lor, nu
      doar printre operațiile 2D. Tot așa și butonul de sub o atingere (din 21.A↑c-1), care pe relief lipsea;
    - textul refuzului 3D o numește.
  - **Probele, scrise întâi:**
    - `ocolire.export.test.ts` (4), pe o cupolă de relief finisată cu bila (L 3), cu un buzunar adânc alături: programul
      exportat (antetul, ridicările) judecat de oracolul independent față de exportul fără judecată; o listă alta; 2D și 3D
      pe aceeași foaie; fără ocolire, refuzul de dinainte;
    - `post.grbl.test.ts`: linia din antet (pluralul, ordinea, refuzurile);
    - `coliziune.relief.spec.ts`: butonul, fișierul descărcat, locurile, „Du-mă la …” pe finisare.
  - **Otrăvurile** `21.D-c.py`: 13 / 13, plus martorul.
- **21.D↑c-2** (10.12): **vederea 3D și raportul foilor, după un export ocolit.**
  - **Exportul** dă, cu locurile ocolite, și programul scris (`ocolit`: foaia și mutările simulării, aceleași pe care le
    simulează Rezultatul). Aplicația îl ține cu documentul și foaia cererii și îl dă mai departe doar cât acestea rămân aceleași
    (același obiect): o schimbare a documentului îl scoate din joc, fără altă regulă.
  - **„Tăiat” din vederea 3D**, pe foaie, simulează acel program în locul celui al documentului (un dop, ca înainte), deci arată
    lemnul lăsat, și o spune: „„Tăiat” arată programul exportat, ocolit în N locuri…”. Programul vederii are și supracursa
    exportului (diferă doar sub fața de jos a foii). Un export ocolit venit după simulare o face „veche”, cu „Simulează din nou”.
  - **Raportul foilor** pune pe foaia exportată (sau pe grupul ei de foi identice) o **„Atenție”**, nu o greșeală: foaia,
    câte locuri, ridicarea cea mai mare, cu trei zecimale, ca în antet (cu două, „cel mult” ar putea spune mai puțin).
  - **Probele:** `coliziune.relief.spec.ts` (după „Ocolește”, nota raportului și cea a vederii, cu numărul locurilor și
    ridicarea din Rezultat) și `ocolire.vedere.test.ts` (ridicarea cea mai mare, în orice ordine a locurilor; foaia și
    mutările simulării neschimbate). Otrăvurile `21.D-c2.py`: 7 / 7 (F04 o prinde doar proba unitară: în browser, locurile au
    aceeași ridicare), plus martorul.
- **21.D↑d** (10.12): **partea a doua a plăcii 21** (`docs/etape/placa-21.md`, „Partea a doua: ocolirea mandrinei”).
  - **Placa:** un bloc de 60 × 40, înalt de 16, cu vârful la fața plăcii (MDF 18), cu un jgheab pe Y, lat de 14 și adânc de 14,
    tăiat cu plata Ø6 (degroșarea) și cu bila Ø6 (finisarea), amândouă scoase 10 mm din mandrina implicită (Ø32, marja 1). Pe mașină, frezele se scot 11 mm (owner-ul, 12.12, „mergem cu
    recomandarile tale si la cele vechi”): programele rămân aceleași, iar piulița stă la 2 mm deasupra feței.
    Jgheabul e mai îngust decât mandrina, iar în jurul lui fața e întreagă, deci pe hârtie vârful nu trece de 10 − 1 = 9. Fără
    ocolire, exportul e oprit: mandrina ar intra 4,5 mm la degroșare (fundul ei e la 13,5, cu adaosul) și 5 mm la finisare. Cu
    ocolirea, fundul jgheabului rămâne la 9, cu 5 mm de lemn lăsat, iar antetul spune `(ocolire: 2 locuri, cel mult 5.000 mm)`.
  - **Pe drumul aplicației** (`test/placi/placa-21/ocolire.ts`): modelul din rețea, rolul „Model 3D”, exportul cu mașina,
    refuzul, apoi exportul cerut din nou cu lista văzută, câte un fișier pe freză.
  - **Probele:** cotele fișei, prezise de oracolul simulării (`placa21.ocolire.test.ts`: fundul la 9, la 1 mm de pereți 7,58,
    jgheabul de 13,2 × 40,0 la față); programul ocolit, judecat de oracolul ocolirii față de cel fără judecată (nimic nu atinge,
    nicăieri sub el, nicio trecere peste 3, nicio rapidă prin lemn); aurul, octet cu octet (`placa21.aur.test.ts`).
  - **Găsit de placă, în oracol:** pe o coborâre de azi cu panta 50 (0,25 în XY, 12,5 în Z), tăiată în bucăți, oracolul vedea
    programul ocolit „sub traseul de azi” cu 0,012–0,023 mm. Postul rotunjește și X și Y la 0,001, iar pe o asemenea pantă
    0,0005 în X fac 0,025 în Z. Oracolul compară acum cu cel mai jos Z de azi de la cel mult 0,0005 · √2 de punct
    (`rotunjireXY`); proba lui: rotunjirea nu e semnalată, un punct cu 0,1 mm sub, da. Aplicația, neschimbată.
  - **Otrăvurile** `21.D-d.py`: 8 / 8, plus martorul; C02 din `21.D-b.py`, mutată pe linia nouă a oracolului.
  - **Mișcă mașina:** tăierea e a owner-ului, întâi în aer.
- **21.D↑b-4** (15.12): **ocolirea pe blocurile de tăieri.** La unirea lui `main` cu 18.1↑h-11…h-14 (ADR 0324), finisarea și
  degroșarea reliefului își scriu tăierile într-un bloc (`taieri`), iar ocolirea, scrisă înaintea lor, citea doar tăierile una
  câte una: un program cu blocuri ieșea neschimbat, deci ocolirea nu ridica nimic, iar exportul, care judecă din nou programul
  ocolit, se oprea cu „ocolirea n-a ajuns” (nimic greșit scris, dar ocolirea nu mai mergea pe relief).
  Acum ocolirea parcurge programul desfăcut (`desfa`, „pentru orice consumator, programul cu blocuri e programul desfăcut”),
  iar fără nimic de ocolit întoarce programul dat, cu blocurile lui. Proba întâi (`ocolire.test.ts`: buzunarul adânc, cu
  tăierile în blocuri, ocolit ca pe programul desfăcut; valea largă și programul fără operație ocolită, același obiect),
  roșie pe codul de dinainte. Otrăvurile `21.D-b4.py`: 3 / 3 (B03 scăpată întâi; proba fără operație ocolită, adăugată). Tot
  la unire, ajutoarele probelor feliilor citesc blocurile (`miscariPeRand`): șapte probe vedeau programul fără finisare.
