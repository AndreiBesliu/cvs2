# ADR 0352: Decuparea 3D: profilul pe dinafară pe silueta unei piese sculptate

**Starea:** propus pe 26.12.2026, în linia „Decupare 3D” (felia 20.2↑a, ramura `wip/20.2-decupare-3d`), cerută de owner pe
26.12 („Vreau sa avansam mai repede pa partea de 3d in general”), cu hotărârea lui pentru toate liniile 3D noi: „Cu
recomandările”. Deci codul feliei implementează recomandarea fiecărei întrebări de mai jos, fără să aștepte răspunsul; un
răspuns altfel se face într-o felie a lui. Rândul 102 din prag („Decupare 3D: profil cu Z absolut în jurul piesei sculptate,
cu punți și intrări / ieșiri”). Pornește de la ADR 0350 §7 (răspunsul 7a: un rol al modelului, cu silueta refăcută la fiecare
export) și îl precizează pentru felia de acum. **Documentul v48**, dat de sesiunea principală pe 26.12. **Mișcă mașina:**
oracolul a fost scris întâi; proba owner-ului pe mașină, întâi în aer.

## Ce era

- **Un relief sau un model 3D se taie doar de sus** (ADR 0312, 0313, 0350 §4): finisarea și degroșarea, în golul lor din
  placă. Orice altă operație pe un element `relief` sau `model` era refuzată de ușa documentului și de lucrare („fără
  contur”): piesa sculptată rămânea în placă, iar omul trebuia să deseneze de mână un contur în jurul ei și să-l decupeze ca
  piesă separată, fără nicio legătură cu modelul (mutat sau scalat, conturul rămânea în urmă).
- **ADR 0350 §7** hotărâse direcția (rolul „Decupare 3D”, silueta la fiecare export, „De la Z”, „Fă conturul vector”), fără
  felia ei.

## Decizia

### §1 Ce e decuparea 3D în document (documentul v48)

- O operație `profil` cu `latura: 'exterior'` pe nodurile unui element `relief` sau `model`. **Nimic altceva nou:** profilul
  de azi, cu adâncimea, pasul, sensul, urechile, rampa și intrările lui. Restul profilelor pe 3D (interior, stânga, dreapta,
  pe linie) și orice alt fel de operație (buzunar, V-carve, găurire…) rămân refuzate.
- **Migrarea v47 → v48 schimbă doar numărul.** Un v47 care are deja o operație în afară de finisare și degroșare pe un
  element 3D e o ciocnire (nu era un document v47 valid).
- **Adâncimea e Z absolut:** se măsoară de la fața plăcii (Z0 al foii), nu de la relief, ca la orice profil. Trecerile pornesc
  de la fața plăcii; cele care trec prin aer, unde degroșarea a scos deja lemnul, se taie în aer (vezi §5, întrebarea 1).

### §2 Conturul: silueta văzută de sus, refăcută la fiecare calcul

- **Celulele pline** ale grilei elementului (aceeași grilă cu a finisării, `reliefElement`): la un model (și la un relief cu
  stratul conservativ), celulele cu rețea; la un relief, celulele în care câmpul conservativ (maximul pe cele 9 puncte ale
  celulei) urcă peste cea mai joasă valoare a reliefului. Coada frezei e un cilindru vertical, deci o freză al cărei disc nu
  atinge nicio celulă plină nu atinge piesa la nicio adâncime. Felia 20.2↑a-2 le socotește fără câmpul întreg, ca o dilatare
  pe grilă: celula e plină dacă ea, cele 4 vecine sau vecinele pe antidiagonală, (i + 1, j − 1) și (i − 1, j + 1), urcă peste
  minim (mijloacele laturilor și colțurile celulei sunt medii ale acestora); egal cu câmpul pe 400 de câmpuri la întâmplare,
  iar unde rotunjirea mediei ar coborî sub minim (1 + ε lângă 1), mai prudent. Conturul se socotește o dată pe export (pe
  resursele lui), nu la fiecare cerere: la 4000², de la 13,7–16,8 s la ~7,9 s prima dată (din care ~4 s, decodarea și
  compunerea dalelor, comune cu finisarea) și 0 la a doua.
- **Un relief cu praf pe bază** (sutimi peste minim, pe toată grila) are toate celulele pline: se decupează pe tot
  dreptunghiul lui. E regula, nu un prag: un prag ar tăia și marginea abia ridicată a unei piese line (un con de 2 mm pe raza de
  20 are lângă margine sutimi, și e piesă). Baza se curăță întâi cu „Zero și Zero Rest” (ADR 0325 §2), iar refuzul „mai multe
  bucăți separate” trimite acolo.
- **Colțurile lipite** (două celule pline care se ating doar într-un colț) se leagă cu o celulă în plus, ca inelul să rămână
  simplu.
- **Inelul exterior** al celulelor pline (`inelePeCelule`), simplificat **spre afară**: colțurile convexe ale treptelor mutate
  cu o jumătate de celulă în afară, coarde care lasă vârfurile treptelor spre piesă, la cel mult 1,5 celule de ele. Conturul
  ales se verifică întreg (simplu, cu fiecare vârf și fiecare latură a treptelor înăuntru sau pe el, și, din 20.2↑a-2, trecut
  de garda offsetului, `curataIntrare`: o țepușă de o celulă pe care conturul se atinge singur cădea la offset); dacă nu trece,
  rămân treptele (mereu bune). Rezultatul: **niciodată înăuntru**, cel mult ~1,6 celule ale preciziei în afară (măsurat: cel
  mult 1,58 pe ~12 000 de măști la întâmplare; proba cere sub 2).
- **În lume**, cu matricea elementului: conturul urmează piesa mutată, rotită, oglindită, scalată sau reașezată, fără nicio
  scriere în document.
- **Ce se refuză, cu motivul:** silueta goală; mai multe bucăți separate („fiecare bucată, ca piesă a ei”); o felie (ADR 0394:
  felia are conturul ei, din „Taie în felii…”); grila care lipsește din browser (motivul lui `reliefElement`); degajările
  (colțurile siluetei sunt treptele grilei, nu colțuri desenate); despărțirea foii; decalarea, capetele canelurii,
  încrucișările.
- **Golurile siluetei** (un inel, un „O”) rămân netăiate.

### §3 Lucrarea

- **Profilul de azi** (`src/cam/job.ts`), pe conturul de la §2: drumul frezei pe dinafară, trecerile cel mult cât pasul,
  urechile (ADR 0028), rampa (ADR 0029), intrările și ieșirile (ADR 0030, 0031). Eticheta în program: „<element>: decupare
  3D, <adâncime> mm”.
- **Urechile se pun mereu „unde ține”** (felia 20.2↑a-3, ADR 0211 b; schimbă ce spunea 20.2↑a-2): silueta nu e un contur
  desenat, deci fantele, cavitățile, insulele și colțurile ei concave se văd doar pe drumul adevărat al frezei. Programul foii
  se face în două treceri (`programFoii`, ca la 11.3↑e): decuparea întâi fără urechi; fundul foii la capătul ei
  (`fundFoii`) spune lemnul legat de marginea plăcii; apoi urechile, câte cere numărul, pe locurile bune
  (`src/cam/urechiDecupare.ts`). **Ce garantează fiecare ureche pusă:**
  - palierul ei, dus cât freza spre deșeu, cade tot pe lemn legat de marginea plăcii (ca la 2D; o insulă rămasă într-o
    cavitate sau lemnul dintr-o fantă scos de celălalt perete nu e lemn legat), iar legătura trece doar prin **lemn gros cel
    puțin cât freza** (felia 20.2↑a-4, `fundDecupare`): miezul lemnului legat (celulele în care discul de rază D / 2 nu atinge
    nicio celulă tăiată), umplut din marginea foii, apoi lărgit înapoi cu D / 2. O fâșie mai îngustă decât freza (între cele
    două treceri din gura unui inel, între tăietură și marginea foii) nu ține o insulă, iar un colț ascuțit al lemnului, în
    care discul nu încape, nu ține o ureche (de partea sigură: doar mai puține locuri bune). Marginea foii ține ca lemnul (de
    ea se prinde foaia); doar tăieturile subțiază. Pe 2D, fundul de azi (ADR 0211, limita știută din 20.2↑a-4);
  - **puntea la grosimea plină** (punctele la cel mult R de palier și la mai mult de R de orice poziție sub vârf, flancurile
    și drumul de jos ale tuturor urechilor) are o bucată legată care atinge ambii pereți ai tăieturii, cu cel puțin jumătate
    din aria de pe o latură dreaptă, (2RW − πR²) / 2 (la Ø6, W = 8: ~9,9 mm²). De care parte a tăieturii e un punct o spune
    piciorul perpendicularei pe cel mai apropiat segment al drumului, iar la un vârf, bisectoarea celor două segmente (felia
    20.2↑a-4; înainte, partea se socotea față de dreapta segmentului celui mai apropiat, prin mijlocul porțiunii lui: lângă un
    vârf, un punct de dincolo de capătul segmentului ieșea de partea cealaltă, deci o punte care atingea un singur perete
    trecea drept punte întreagă);
  - **nu se unește cu alta:** lemnul nestrăpuns din banda ei (la cel mult R de zona ei, palierul cu flancurile, fără niciun
    punct la cel mult R de drumul de jos) nu ajunge, din vecin în vecin, în banda altei urechi. Pe o latură dreaptă, drumul
    de jos dintre două zone vecine le desparte mereu; la gura unei fante, la un colț concav sau într-o cavitate, nu.
  Locurile: întâi cele la distanțe egale (toate bune: modul „egale”, ca la 2D, octet cu octet); apoi `alegeIndici` (cât mai
  multe, cât mai departe pe buclă); dacă vreuna nu trece, **cele mai depărtate în plan** dintre locurile bune (prima, cea mai
  depărtată de mijlocul buclei; apoi, pe rând, cea mai depărtată de cele alese), cu golul pe buclă de cel puțin W / 0,9 și
  fiecare judecată când se adaugă; rămâne setul cu mai multe urechi. Unde nu încap toate, mai puține, cu avertismentul
  decupării (nimic nu se micșorează pe tăcute), care spune motivul adevărat (felia 20.2↑a-4): lemnul gros legat de placă
  lipsește sau, unde el este, puntea urechii s-ar tăia ori s-ar uni cu a altei urechi. Cu intrări, la fel (fără locurile la
  distanțe egale, care s-ar număra de la pornirea intrării).
- **Urechile mai scurte de D + 0,5 mm se refuză pe decupare** (felia 20.2↑a-4, `PUNTE_MIN_DECUPARE`; în fereastra exportului,
  aceeași margine, lângă câmp): cu W = D, puntea ar ține grosimea doar pe W − D = 0 de-a lungul drumului, deci ar exista doar
  din aliasul grilei, iar judecata n-ar găsi niciun loc bun (0 urechi, cu piesa căzută). Pe 2D rămâne pragul de azi (W ≥ D).
- **O buclă a decupării rămasă fără nicio ureche oprește exportul**, cu confirmarea omului (felia 20.2↑a-4): fereastra spune
  buclele, iar „Exportă oricum” (bifa „Am înțeles…”) trimite confirmarea, ca la coliziune (ADR 0392): o confirmare veche, pe
  alte bucle, nu trece. **Abaterea de la ADR 0211 b** (acolo, 0 urechi e doar un avertisment): pe decupare, piesa sculptată
  cade la ultima trecere, iar o piesă căzută lângă o freză care se rotește e o pagubă, nu o neplăcere; o hotărâre de adus
  owner-ului (recomandarea: confirmarea, aplicată; alternativa: avertismentul, ca la 2D).
- **Modurile pe laturi și alese pe desen** (ADR 0211) se refuză pe decupare, cu motivul (silueta, din treptele grilei, n-are
  laturi desenate și nu se alege pe desen); în fereastra exportului, rândul decupării n-are cartonașele locurilor, ci nota
  „se pun singure unde țin”, iar un mod pe laturi sau ales venit din document se scrie înapoi ca cel implicit. Rolul dat din
  nou scoate și el modul (§4).
- **Freza:** plată, bilă sau toroidală (partea de jos e cea mai lată); una profilată se refuză (lucrarea, lista „Freza” a
  rândului și cea din Tăierea), fiindcă partea ei de sus, mai lată decât fundul, ar intra în piesă; în V, refuzată ca la orice
  profil pe o parte.
- **Ordinea:** finisările și degroșările întâi (ADR 0313 §5), apoi tăieturile, cu decuparea pe dinafară la urmă pe piesa ei
  (regula exteriorului din ADR 0026).
- **Resursele CAM-ului:** decuparea cere grila elementului ca finisarea (dalele reliefului, câmpul modelului), deci intră în
  aceleași liste (`decupariFoaie`, în `src/model/finisare.ts`): exportul, traseul și vederea 3D le încarcă singure.
- **Proba urechilor la export** (11.3↑c, `src/sim/desprinse.ts`) vede și decuparea: piesa decupată fără urechi e spusă la
  export, ca la orice profil exterior.
- **Exportul pentru laser** nu ia decuparea 3D (feliile pe Z sunt ale lui, ADR 0390 §5).

### §4 Interfața

- **În Tăierea, rolul „Relief 3D decupat (degroșare, finisare și decupare)”**, după „Relief 3D”, pe o piesă doar cu reliefuri
  sau modele: pune degroșarea și finisarea ca „Relief 3D”, apoi decuparea, cu **freza plată a degroșării** (același T: nicio
  freză nouă de montat; cu decuparea la urmă, după finisare, ordinea T1, T2, T1 are totuși o schimbare de sculă în plus față
  de degroșare și finisare singure, prețul ordinii „decuparea la urmă”), **adâncimea = grosimea foii** pe care stă piesa,
  **pasul degroșării**, urechile implicite **4 × 8 × 2 mm** (câte, lățimea, grosimea). O decupare pe care piesa o are deja își
  păstrează valorile, și freza aleasă de om (din 20.2↑a-2; numărul ei rămâne cât nu e al altei freze, altfel cel mai mic
  liber), dacă lucrarea o primește pe decupare (din 20.2↑a-3; una în V sau profilată, primită de un profil 2D pe dinafară,
  lasă locul plății degroșării); urechile ei pe laturi sau alese își pierd modul (se pun unde țin). Ca „Relief 3D”, rolul nu
  se salvează ca rol personalizat.
- **În fereastra exportului**, rândul decupării are fișa profilului (freza, trecerile, urechile, rampa, intrările), cu un
  singur cartonaș al laturii („Decupare 3D”, pe dinafară), nota care spune ce e, și fără grupul degajărilor.
- **Manualul**, în ambele limbi, la relief și la modele.

### §5 Întrebările, cu recomandarea în față (implementată)

1. **De unde pornesc trecerile.**
   - **a) De la fața plăcii, ca la orice profil (recomandat, în felie):** fără câmp nou; trecerile din aer (unde degroșarea a
     scos lemnul) costă timp, nu risc: freza nu atinge piesa la nicio adâncime (§2), iar simulatorul de material vede pasul pe
     lemnul de atunci.
   - b) „De la Z” (`deLa`, ADR 0350 §7): automat, cel mai jos nivel lăsat de degroșare pe conturul frezei, sau scris. Cere un
     câmp nou (o versiune a documentului) și o judecată a lemnului rămas pe drum; vine în **20.2↑b**, dacă timpul contează.
2. **Conturul: silueta refăcută sau un contur vector în piesă.**
   - **a) Silueta refăcută la fiecare calcul (recomandat, în felie):** urmează piesa, nimic de ținut în pas.
   - b) „Fă conturul vector” (ADR 0350 §7), un contur obișnuit în piesă, de editat de mână: vine după, cu „De la Z” al oricărui
     profil (o felie a ei). Respinsă pentru felia de acum: conturul ar rămâne în urmă la o reașezare.
3. **Cât de strânsă e silueta.**
   - **a) Cel mult ~1,6 celule în afară, niciodată înăuntru (recomandat):** la precizia implicită a modelului (0,25–0,5 mm),
     sub 1 mm de lemn în jurul piesei, de șlefuit.
   - b) Conturul exact al rețelei (intersecția cu un plan sau umbra triunghiurilor): mai strâns, dar alt calcul, fără grila
     comună cu finisarea; după placa 20, dacă lemnul rămas deranjează.
4. **Golurile și bucățile.**
   - **a) Golurile rămân, mai multe bucăți se refuză (recomandat):** un gol tăiat cere urechi și o ordine a lui (ca un
     interior); mai multe bucăți sunt mai multe piese (fiecare cu decuparea ei).
   - b) Golurile tăiate ca interior și bucățile decupate toate: o felie a ei.
5. **Unde se alege.**
   - **a) Un rol în Tăierea (recomandat):** un clic dă toate cele trei operații, cu frezele și ordinea bune.
   - b) O bifă „Decupează piesa” lângă „Relief 3D”: același efect, un control nou.
6. **Urechile implicite.**
   - **a) 4 urechi de 8 × 2 mm (recomandat):** pe o piesă de câțiva centimetri, piesa nu se mișcă la ultima trecere; se rup
     ușor cu dalta.
   - b) Fără urechi implicit (cu avertismentul probei urechilor), ori „unde ține” implicit.
7. **Adâncimea implicită.**
   - **a) Grosimea foii pe care stă piesa (recomandat):** prin toată placa; cu supracursa ferestrei exportului (ADR 0176,
     0177), și sub ea.
   - b) Adâncimea degroșării: n-ar decupa nimic.

### §6 Limitele știute (spuse în manual)

- **Urechile sub degroșare:** degroșarea lucrează în dreptunghiul elementului. Dacă podeaua ei coboară sub vârful urechilor
  acolo unde trece drumul decupării, urechile ies mai subțiri. Sfatul din manual: podeaua degroșării deasupra urechilor. O
  judecată a lor în export cere ce lasă degroșarea pe drum (vine cu „De la Z”, 20.2↑b).
- **Subtăierile modelului** (un model mai lat jos decât sus) nu contează: silueta văzută de sus le cuprinde.
- **Felia** se decupează pe conturul ei (ADR 0394), nu aici.
- **Prima trecere nu e chiar programul** (felia 20.2↑a-4): cu intrări, pornirea buclei se mută după urechi (în cel mai lung
  gol), deci intrarea taie din fundul pe care prima trecere l-a socotit lemn legat (20–67 mm² pe probele recenziei). Nicio
  ureche nu se pierde cât raza intrării e cel mult R: intrarea ține drumul la cel puțin D de coloana punții fiecărei urechi
  (ADR 0030 §3 c), iar sfertul ei de cerc, cu discul frezei, taie lemnul doar până la r + R ≤ 2R = D de drum, sub miezul
  lemnului gros (care începe la D de drum): legătura plăcii prin lemn gros e aceeași în prima trecere și în program. Cu o
  rază mai mare decât R, intrarea poate tăia din miez; dacă acolo e singurul drum gros al lemnului unei urechi spre placă,
  urechea rămâne legată doar în prima trecere. Nejudecat azi (proba urechilor la export, 11.3↑c, simulează programul
  întreg, dar spune piesa desprinsă doar dacă n-o mai ține niciun lemn, oricât de subțire); o felie a ei, dacă apare pe o
  placă (sau intrarea limitată la R pe decupare).
- **Urechile copiilor diferite** se judecă pe bucle separate (unirea se caută doar printre urechile aceleiași bucle). O unire
  peste copii ar cere ca drumurile a două copii să fie la cel mult D unul de altul (benzile au raza R); atunci tăieturile lor
  acoperă tot lemnul dintre ele, iar în fundul primei treceri (cu toate copiile tăiate) acolo nu e lemn gros legat: nicio
  ureche nu se pune. Pe grila recenziei (nouă pătrate de 10 mm, la 8 mm: înainte 16 urechi și 12 punți), nicio ureche între
  copii, iar copia din mijloc rămâne fără urechi, cu confirmarea (`decupare3d.urechi.gros2.test.ts`).
- **Rezoluția judecății:** grila punții și a unirii are 0,25 mm. O unire printr-o fâșie mai îngustă decât o celulă (de pildă
  la fundul unei fante de 12,2 mm) nu se vede; o așa fâșie, la grosimea plină, nu ține nimic, deci cele două urechi au fiecare
  puntea ei.

## Proba (oracolul întâi)

`test/oracles/decupare3d.ts`, fără importuri din `src/`, scris înaintea lucrării, judecă programul exportat:

1. **piesa:** nicio mutare de tăiere a decupării, sub fața plăcii, nu aduce discul frezei peste amprenta piesei (poligoane pe
   hârtie: dreptunghiul, poligonul înscris, triunghiurile reliefului care urcă peste bază);
2. **strânsă:** pe trecerea de jos, axa stă lângă piesă și o înconjură (20.2↑a-2), iar fiecare punct al marginii amprentei
   are o poziție a ei la cel mult R√2 + marja (acoperirea, 20.2↑a-3);
3. **pasul:** simulatorul de material al reliefului (`relief3d.ts`), pe tot programul (degroșarea, finisarea, decuparea),
   nu ia la nicio tăiere mai mult decât pasul, iar o rapidă nu atinge lemnul;
4. **străpunsă:** coloanele tăiate până la fund stau toate lângă drumul de jos al decupării, niciuna în amprentă;
5. **urechile:** sub drumul decupării, punțile de lemn dintre piesă și placa legată de marginea ferestrei (nu o insulă) au
   cel puțin grosimea cerută și, cerută, aria la grosimea plină (20.2↑a-3), iar piesa e legată de marginea ferestrei prin
   lemnul de la fund (nu cade). Din 20.2↑a-4, placa e legată de marginea ferestrei doar prin lemn gros cel puțin cât freza
   (o fâșie mai îngustă nu ține o insulă), iar piesa, doar prin placă, urechi și ea însăși.

Pe un dreptunghi la 0° și la 30°, pe o semisferă (cu degroșare și finisare înainte) și pe un relief rotit cu 20°. Probele
lucrării (`decupare3d.program.test.ts`), ale rolului, ale fișei exportului, ale ușii v48 și una în browser (un model STL pus
pe foaie, rolul, rândul exportului, G-code-ul judecat) au fost scrise întâi și văzute căzând. **Fără decupare, programul de
azi, octet cu octet:** corpusul CAM și aurul plăcilor, neschimbate.

## Feliile

| Felia | Ce | Proba |
|---|---|---|
| 20.2↑a | Documentul v48, silueta, decuparea în lucrare, rolul „Relief 3D decupat”, rândul exportului, manualul | oracolul decupării, corpusul de aur v48 |
| 20.2↑b | „De la Z” (`deLa`, automat din degroșare sau scris), judecata urechilor sub degroșare | oracolul, cu lemnul rămas pe drum |
| 20.2↑c | „Fă conturul vector”: silueta pusă în piesă, de editat; „De la Z” al oricărui profil | proba ușii, oracolul |
| 20.2↑d | Golurile siluetei tăiate ca interior; mai multe bucăți decupate | oracolul, cu golurile |

## Se redeschide dacă

- placa 20 arată lemn prea mult în jurul piesei (§5, întrebarea 3) sau urechi subțiate de degroșare (§6);
- owner-ul alege alt răspuns la una din întrebările de la §5.

## Implementarea (20.2↑a)

Gata pe 26.12.2026, pe ramura `wip/20.2-decupare-3d`, neunită.

- **Fișierele:** silueta, pură (`src/cam/silueta3d.ts`); conturul elementului din grila lui (`src/cam/decupare3d.ts`); lucrarea
  (`refuzDecupare` și ramura contururilor în `src/cam/job.ts`); resursele (`decupariFoaie`, în `src/model/finisare.ts`); proba
  urechilor (`src/cam/partiUrechi.ts`, `src/jobs/calculCam.ts`); ușa și migrarea v47 → v48 (`src/model/schemaDocument.ts`,
  `src/model/migrari.ts`); rolul (`src/model/rol.ts`, `src/model/rolPersonal.ts`); fișa exportului (`src/ui/exportGrupuri.ts`,
  `src/ui/FisaOperatie.tsx`, `src/app/ExportConectat.tsx`); textele, în ambele limbi; manualul.
- **Oracolul documentului** la v48 (`test/oracles/document.ts`, cazurile DC01–DC06 valide, R01 și DC0–DC4 refuzate) și
  **corpusul de aur** (v48, piesa „brosa”: un model degroșat și decupat); probele care țin versiunea curentă, pe 48.
- **Probele:** oracolul independent (`decupare3d.oracol.test.ts`, 4), lucrarea (`decupare3d.program.test.ts`, 8: cutia la 0° și
  30°, semisfera degroșată, finisată și decupată, calota de relief rotită, ușa v48, refuzurile lucrării, proba urechilor,
  resursele), silueta (`silueta3d.test.ts`, 7), rolul (4), fișa (1), una în browser (`decupare3d.spec.ts`: un STL pus pe foaie,
  rolul, rândul exportului, G-code-ul cu decuparea după finisare, cel mai jos Z la −18, urechile la −16, nimic în piesă).
- **Otrăvurile** (`test/otravuri/20.2.py`): 30 / 30 prinse, martorul scapă. Trei scăpaseră la prima rulare (colțurile lipite
  nelegate, coarda fără limită, verificarea fără sens): prinse după probele siluetei întărite. Plus R05 din `18.1d.py`, mutată
  pe refuzul nou al rolului personalizat.
- **Fără decupare, programul de azi, octet cu octet:** corpusul CAM și aurul plăcilor, neschimbate (suita unitară, verde).
- **Mărimea:** pornirea neschimbată (117,4 kB; aceeași lungime a bucății de pornire, doar numele bucăților din lista de
  preîncărcare diferă), cu ușa 124,2, cu Clasicul 124,6, cu Atelierul 124,7 / 125; totalul 1 250,3 → 1 252,7 / 1 400 kB
  (+2,4: workerul CAM +1,9).

## Implementarea (20.2↑a-2): reparațiile recenziilor

Gata pe 27.12.2026, pe aceeași ramură, din cele două recenzii ale lui 20.2↑a (`56b6848f7`), înaintea unirii. Mișcă mașina:
fiecare punct cu proba întâi, văzută căzând.

- **Freza profilată refuzată** pe decupare (lucrarea, lista „Freza” a rândului și din Tăierea; motivul `profil-decupare`, în
  ambele limbi); bila și toroidala rămân.
- **Silueta cu țepușă:** conturul simplificat se ia doar dacă trece și de garda offsetului (`curataIntrare`); proba proprietății
  o cere pe fiecare mască; masca țepușei, probă a ei.
- **Viteza la 4000²:** celulele pline ca dilatare pe grilă (§2) și conturul ținut pe resursele exportului (cerut de lucrare și
  de proba urechilor): ~7,9 s prima dată, 0 a doua (înainte 13,7–16,8 s la fiecare cerere).
- **Oracolul reliefului:** freza plată coboară coloanele la R − 0,002 și măsoară adâncimea la R − 0,005: o coloană de pe
  marginea discului, ratată la limită de o trecere din cauza rotunjirii G-code-ului (un arc al aceleiași bucle are raza 2,9995
  la o trecere și 3,0003 la alta), nu mai e o tăiere falsă de 4–18 mm cu rampă sau urechi. Probele finisării și degroșării,
  verzi pe el.
- **Oracolul decupării, regula „strânsă”:** axa trecerii de jos stă lângă piesă pe fiecare bucată (intrarea și ieșirea din
  deșeu, la capete) și drumul înconjură piesa (numărul de înfășurare); regula veche cădea la orice colț concav (la un L, 1,10
  față de marja 1). Cazuri concave (L, C, U, drepte și rotite) printre probele programului.
- **Urechile în fante** (§3): găsite de cazurile U și C (3 urechi care țin, din 4); mutate pe cel mai apropiat loc bun.
  Înlocuit în 20.2↑a-3 (recenziile au găsit fantele înguste nerecunoscute, urechile lipite de vecine și insulele).
- **Probele noi:** conul lin (2 mm pe raza de 20), legarea colțurilor pe antidiagonală, proba urechilor de la export cu o a doua
  decupare care le taie (desprinsă cu resursele), `ADANC_SARIT` strâns la 2 celule (măsurat 1,58), sensul decupării, sensul și
  freza păstrate la rolul dat din nou, urechile alese refuzate.
- **Textele:** refuzul „mai multe bucăți separate” trimite la „Zero și Zero Rest”; manualul, în ambele limbi.

## Implementarea (20.2↑a-3): urechile „unde ține”

Gata pe 27.12.2026, pe aceeași ramură, din cele două recenzii ale lui 20.2↑a-2 (`87e22cf10`), înaintea unirii. Mișcă mașina:
probele întâi, văzute căzând pe `87e22cf10`.

- **De ce nu încă o regulă a fantelor:** mutarea urechilor din 20.2↑a-2 judeca un singur fel de loc rău (lemnul tăiat de
  celălalt perete, la 1 mm) și muta urechea „la limită”: fantele de 6,75–7,5 mm nu se recunoșteau, urechile mutate se lipeau
  de vecina de peste fantă (un singur pod, două urechi numărate), ajungeau pe insula unei cavități (C-inelele cu gura sub 4R)
  sau rămâneau cu puntea mâncată (5,3 mm² față de ~17). Mecanismul „unde ține” (11.3↑e) știe deja lemnul legat de placă din
  fundul foii; lipsea judecata punții pe drumul frezei, pe care o face acum `urechiDecupare.ts` (§3). Pe 2D nu se schimbă
  nimic: profilele desenate rămân pe `urechiLemn.ts`, octet cu octet.
- **Modurile pe laturi** nu trec prin judecată (s-ar fi pus pe „laturile drepte” ale unei siluete în trepte), deci se refuză pe
  decupare, cu motiv; „egale” și „unde ține” dau același lucru (unde ține).
- **Fișierele:** `src/cam/urechiDecupare.ts` (pur: mostrele și centrele bune din `urechiLemn.ts`, segmentele buclei pe găleți,
  intervalele zonelor și palierelor pe segmente, judecata pe grila de 0,25 mm, alegerea); `job.ts` (decuparea trece mereu pe
  „unde ține”; refuzul modurilor pe laturi; `urechiFante.ts`, scos); `jobs/calculCam.ts` (`cuUrechiLemn` cuprinde decuparea
  cu urechi); `model/rol.ts` (freza veche rămâne doar dacă trece de `motivFormaPeOperatie` pe decupare, iar modurile pe laturi
  și alese pleacă); `model/alegereFreza.ts` (`frezePotrivitePiese`: lista „Freza” din Tăierea, cu decuparea judecată pe piese);
  `app/ExportConectat.tsx` (rândul e decupare cu `eDecupare3d`, aceeași regulă ca lucrarea și Tăierea: un nod 3D ajunge, nu
  toate); `ui/FisaOperatie.tsx` și `ui/DialogExport.tsx` (fără cartonașele locurilor pe decupare, nota, modul scris înapoi,
  „Pune urechile unde țin” neoferit pe decupare).
- **Oracolul decupării** (`test/oracles/decupare3d.ts`), mai strict: (c) **acoperirea**, fiecare punct al marginii piesei la cel
  mult R√2 + marja de drumul de jos (un pătrat cu o latură netăiată pe trecerea de jos trecea); **placa e lemnul legat de
  marginea ferestrei**, prin coloanele cu lemn, fără partea piesei (o insulă dintr-o cavitate nu mai ține o ureche); **aria
  fiecărei urechi la grosimea plină**, cerută cu `ariaMin`.
- **Probele** (`decupare3d.urechi.test.ts`, 49, pe programul exportat, judecate de oracol, cu aria cel puțin 9 mm²): U-urile cu
  fanta de 8, 7,5, 7 și 6,75 mm și C-ul, cu 4 și 5 urechi, drepte, rotite cu 17° și oglindite rotite cu 33°; L-ul cu 2, 3 și 6
  urechi; pieptenele cu trei fante, 6 urechi, drept și oglindit; furca rotită cu 80°, 3 urechi; C-inelele cu gura de 7, 10 și
  11 mm, rotite cu 0°, 17° și 45°; intrările; mai puține urechi când nu încap (12 cerute pe un pătrat de 10 mm) și când lemnul
  lipsește (două piese la 8 mm), cu avertismentul; refuzul modurilor pe laturi și alese. Pe `87e22cf10`: 43 din 49 cad.
  Oracolul: acoperirea, insula, aria (cad pe oracolul de dinainte). Rolul (freza în V sau profilată înlocuită, bila păstrată,
  modurile scoase), lista Tăierii (`frezePotrivitePiese`), proba din browser (fără cartonașele locurilor, cu nota; „Din frezele
  mele” fără rotunjire pe rândul decupării). Judecata punții, singură, pe un fund tot legat: `urechiDecupare.test.ts` (nicio
  ureche în fanta unui U, golurile cel puțin W / 0,9, 2–6 urechi, cercul din două arce) și `urechiDecupare.punte.test.ts` (puntea
  fiecărei urechi socotită independent pe o grilă de 0,1 mm, pe un L și un pieptene cu 8–20 de urechi cerute: atinge ambii
  pereți, cu aria (2RW − πR²) / 2; golul dintre urechile vecine cel puțin W / 0,9).
- **Otrăvurile** (`test/otravuri/20.2.py`, D49–D68): toate prinse, afară de D53 (fără aria minimă a punții), socotită atunci
  practic echivalentă, pe 192 de cazuri (fante și crestături de 4–12 mm, triunghiuri ascuțite, 4–20 de urechi, egale și
  ocolite). **Îndreptat în 20.2↑a-4:** fraza „o punte care atinge ambii pereți are oricum aria cerută” era falsă. Pe grila
  de 0,25 mm, un șir de celule poate atinge ambii pereți doar din aliasul grilei (o punte de un rând, sub un colț concav);
  pragul ariei e cel care o refuză. Pieptenele rotit al recenziei (dinții de 2,1–5,4 mm, fantele de 6,1–11,4 mm, rotit cu
  −22°) o prinde acum (`urechiDecupare.punte.test.ts`).
- **Viteza:** o buclă de 42 m (un pieptene de 300 de dinți) cu 60 de urechi: ~2,4–4,4 s cu toate judecățile și ocolișul în plan
  (20.2↑a-2: 119 s pe 40 m). Pe piesele probelor, sub o secundă de piesă.

## Implementarea (20.2↑a-4): lemnul gros, partea peretelui, refuzul, confirmarea

Gata pe 02.01.2027, pe aceeași ramură (cu `main` `b62300565` adus), din cele două recenzii ale lui 20.2↑a-3 (`18bdd2f17`),
înaintea unirii. Mișcă mașina: probele întâi, văzute căzând (pe codul de dinainte sau cu otrava care îl reface).

- **Lemnul gros** (`fundDecupare`, în `src/cam/urechiDecupare.ts`): pe decupare, fundul primei treceri trece prin deschiderea
  cu discul de rază D / 2 (distanța euclidiană exactă pe grilă, Felzenszwalb–Huttenlocher, apoi umplerea miezului din marginea
  grilei și lărgirea înapoi, doar pe lemnul legat de dinainte), ținut în memorie pe fund și pe freză. Gura unui inel de
  12,75–14 mm (fâșia de 0,5–1,6 mm dintre treceri) nu mai ține insula din cavitate: la trei urechi, una cădea acolo, la toate
  rotirile (12,75 / 13 / 13,5 mm). Un inel la 6,5 mm de marginea foii (0,5 mm până la margine) rămâne fără urechi. Pe 2D,
  nimic schimbat: limita știută și felia propusă (11.3↑g) sunt în ADR 0211.
- **Partea peretelui** (`parte`): piciorul perpendicularei pe cel mai apropiat segment, cu bisectoarea la vârf (§3). Pe
  pieptenele rotit al recenziei (dinții de 2,1–5,4 mm, fantele de 6,1–11,4 mm, rotit cu −22°, 10 urechi) partea de
  dinainte alegea s = 111,48, unde puntea atingea un singur perete; la fel pe siluetele k17 și k29.
- **Refuzul urechilor sub D + 0,5 mm** și **confirmarea buclei fără urechi** (§3): `PUNTE_MIN_DECUPARE` în lucrare și
  `PUNTE_MIN_DECUPARE_RAND` în fișă (o probă le ține egale); `faraUrechi` pe rezultatul lucrării, cererea
  `confirmareFaraUrechi` și refuzul cu lista în calcul (`jobs/calculCam.ts`), fereastra cu lista, textul și bifa „Exportă
  oricum: prind piesa altfel…” (`ui/DialogExport.tsx`); la „Toate foile”, refuzul spune foaia și cere exportul ei singure.
- **Motivul avertismentului** (§3): pe buclă nu încap mai multe (`incap`, golul dintre urechi; „(nu încap mai multe)” pe
  buclă), lipsește lemnul gros legat sau, unde el este, puntea cade (`respinse`, locurile cu lemn legat respinse la judecata
  punții). Înainte, avertismentul spunea lemnul și când urechile nu încăpeau pe buclă (12 cerute pe un pătrat de 10 mm) și
  când urechile erau prea scurte (W = D).
- **Oracolul** (`test/oracles/decupare3d.ts`): placa gros legată (miezul pe discul de rază D / 2, pe grilă, prin forță brută;
  în afara ferestrei, lemn), piesa ținută doar prin placă, urechi și ea; nota alarmei false a regulii (c) pe o crestătură
  puțin mai lată decât freza (6–6,7 mm cu Ø6).
- **Probele:** `fundDecupare.test.ts` (10: insula prin gâtul de 0,5 / 0,75 / 2 / 5,5 mm, nelegată, și de 6,5 / 8 mm, legată,
  cu colțurile ascuțite nelegate; fâșia de lângă marginea foii; tăietura dreaptă; 40 de grile din sămânță față de forța
  brută; memoria); `urechiDecupare.punte.test.ts` (pieptenele rotit, k17, k29, fanta U de 11 mm cu 4 / 8 / 14 urechi,
  pieptenele cazului 26 cu unirea judecată independent, motivul: locul și puntea); `urechiDecupare.test.ts` (U-ul cu fanta de
  12,1 mm, 24 și 40 mm lung, 6 / 8 / 10 urechi: nicio pereche față în față peste fantă); `decupare3d.urechi.gros.test.ts`
  (inelele cu gura de 12,5 / 12,75 / 13,5 / 14 mm, la 0°, 90°, 180°, 270°, 3 urechi: niciuna în cavitate, oracolul);
  `decupare3d.urechi.gros2.test.ts` (C-ul lung cu gura de 12,75 mm la opt așezări; inelul lângă marginea foii, cu confirmarea
  și motivul; W = 6 și 6,25 refuzate, 6,5 primit; grila de nouă copii la 8 mm); `decupare3d.oracol.gros.test.ts` (o ureche
  pusă de mână în cavitate nu e ureche pentru oracol); `export.urechiDecupare.test.ts` (fișa, la prag); proba din browser
  (foaia strânsă în jurul piesei: fereastra cere confirmarea, Exportă oprit până la bifă, programul fără urechi). Căzute pe
  codul de dinainte: pieptenele, k17, k29 (partea peretelui); fanta de 11 mm și pieptenele (O1); cazul 26 (O8); U-ul de
  12,1 mm (R5); inelele (fundul de dinainte, D74); restul, pe otrăvuri.
- **Otrăvurile** (`test/otravuri/20.2.py`, D69–D94, pe seturi strânse: „f”, „pu”, „g”, „g2”, „ex”, „og”, „gr”, „u”, „e2e”): prinse
  toate, afară de D90 (O3: puntea căutată până la 1,5 R de palier), echivalentă: o celulă din banda urechii (la cel mult R
  de palierul sau de flancurile ei) care nu e la cel mult R de nicio poziție sub vârf (flancurile și drumul de jos, ale
  tuturor urechilor) e la cel mult R de palier, deci pragul `dP > R2` nu mai scoate nicio celulă. Păstrat ca pază. Locurile respinse la punte se numără într-un singur loc
  (`judecata`), prins de D93. Mutate pe codul de azi, rulate din nou și prinse: 11.3e J04, 16.A-b1 C14, 28.9g-3 U10, 28.9g-6
  M07, 20.2 D50 și D58 (J04, U10, D58 și D53 pe fișierul sau testul țintă: seturile lor întregi trec, sub încărcare, de
  termenul uneltei, 300 s); D53 (fără aria minimă) e prinsă acum de pieptenele rotit.
- **Mărimea** (gzip -9, față de 20.2↑a-3 cu același `main`): totalul +1,4 kB (workerul CAM +1,16, fereastra exportului +0,23),
  pornirea +0 (117,1 kB; cu ușa 124,0, cu Atelierul 124,5 / 125); totalul 1 291,7 / 1 400 kB.
- **Îndreptările din 20.2↑a-3** (mărunțișurile recenziei): `decupare3d.urechi.test.ts` are 49 de probe, nu 50, iar pe
  `87e22cf10` cad 43 din 49; fraza despre D53 era falsă (mai sus, la „Otrăvurile” lui 20.2↑a-3).
