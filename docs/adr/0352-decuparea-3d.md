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
  atinge nicio celulă plină nu atinge piesa la nicio adâncime.
- **Colțurile lipite** (două celule pline care se ating doar într-un colț) se leagă cu o celulă în plus, ca inelul să rămână
  simplu.
- **Inelul exterior** al celulelor pline (`inelePeCelule`), simplificat **spre afară**: colțurile convexe ale treptelor mutate
  cu o jumătate de celulă în afară, coarde care lasă vârfurile treptelor spre piesă, la cel mult 1,5 celule de ele. Conturul
  ales se verifică întreg (simplu, cu fiecare vârf și fiecare latură a treptelor înăuntru sau pe el); dacă nu trece, rămân
  treptele (mereu bune). Rezultatul: **niciodată înăuntru**, cel mult ~3 celule ale preciziei în afară.
- **În lume**, cu matricea elementului: conturul urmează piesa mutată, rotită, oglindită, scalată sau reașezată, fără nicio
  scriere în document.
- **Ce se refuză, cu motivul:** silueta goală; mai multe bucăți separate („fiecare bucată, ca piesă a ei”); o felie (ADR 0394:
  felia are conturul ei, din „Taie în felii…”); grila care lipsește din browser (motivul lui `reliefElement`); degajările
  (colțurile siluetei sunt treptele grilei, nu colțuri desenate); despărțirea foii; decalarea, capetele canelurii,
  încrucișările.
- **Golurile siluetei** (un inel, un „O”) rămân netăiate.

### §3 Lucrarea

- **Profilul de azi** (`src/cam/job.ts`), pe conturul de la §2: drumul frezei pe dinafară, trecerile cel mult cât pasul,
  urechile (ADR 0028; probate pe decupare la distanțe egale, modul implicit; celelalte moduri din ADR 0211 trec prin același
  cod, neprobate încă aici), rampa (ADR 0029), intrările și ieșirile (ADR 0030, 0031). Eticheta în program: „<element>:
  decupare 3D, <adâncime> mm”.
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
  schimbare de sculă în plus), **adâncimea = grosimea foii** pe care stă piesa, **pasul degroșării**, urechile implicite
  **4 × 8 × 2 mm** (câte, lățimea, grosimea). O decupare pe care piesa o are deja își păstrează valorile. Ca „Relief 3D”, rolul
  nu se salvează ca rol personalizat.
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
   - **a) Cel mult ~3 celule în afară, niciodată înăuntru (recomandat):** la precizia implicită a modelului (0,25–0,5 mm), sub
     1,5 mm de lemn în jurul piesei, de șlefuit.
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

## Proba (oracolul întâi)

`test/oracles/decupare3d.ts`, fără importuri din `src/`, scris înaintea lucrării, judecă programul exportat:

1. **piesa:** nicio mutare de tăiere a decupării, sub fața plăcii, nu aduce discul frezei peste amprenta piesei (poligoane pe
   hârtie: dreptunghiul, poligonul înscris, triunghiurile reliefului care urcă peste bază);
2. **strânsă:** fiecare punct al marginii amprentei are o poziție a trecerii de jos la cel mult R + marja;
3. **pasul:** simulatorul de material al reliefului (`relief3d.ts`), pe tot programul (degroșarea, finisarea, decuparea),
   nu ia la nicio tăiere mai mult decât pasul, iar o rapidă nu atinge lemnul;
4. **străpunsă:** coloanele tăiate până la fund stau toate lângă drumul de jos al decupării, niciuna în amprentă;
5. **urechile:** sub drumul decupării, punțile de lemn dintre piesă și placă au cel puțin grosimea cerută, iar piesa e
   legată de marginea ferestrei prin lemnul de la fund (nu cade).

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
