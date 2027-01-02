# Manualul CNC Vector Studio

## Primii pași
%% capitol: pornire
%% acopera: vedere.paleta, vedere.lista, vedere.proprietati, vedere.proiectare, vedere.tema, editare.manual

CNC Vector Studio desenează piese pentru o freză CNC și scrie programul (G-code) pe care îl taie mașina. Lucrezi pe o
**foaie** (placa de material), pui pe ea forme, fiecare cu **operația** ei de tăiere, apoi exporți G-code-ul.

**Ecranul.** Sus de tot stă **meniul aplicației**, în toate ferestrele: marca, filele ferestrelor (**Proiectare** și
**Mașina**), indicatorul lucrării (cu mașina conectată, vezi [Mașina](#masina)), apoi „Caută o comandă”, limba (RO / EN),
tema și butonul **Cont**. Fila apăsată e fereastra de acum; aplicația se redeschide în ea la pornirea următoare. Pe telefon,
meniul are două rânduri: sus marca și celelalte butoane, dedesubt filele și indicatorul; fila deschisă își arată numele,
celelalte doar iconița.

În fereastra **Proiectare**, pânza ține tot ecranul; deasupra ei plutesc:
- **bara de sus**: uneltele de desen, Lipire și Grilă, Anulează și Reface și, la capăt, fișierele: **Importă** și
  **Exportă**;
- **extensia barei**, dedesubt: alinierea, oglindirea, copierea, offsetul, booleanul, iar împreună „Verifică vectorii”, „Arată traseul” și vederea 3D;
- în stânga, panoul **Pe foaie**: formele foii, cu piesa și operațiile fiecăreia; în dreapta, panoul **Proprietăți**;
- jos: ce e selectat, cursorul pe foaie (în mm, din colțul stânga-jos al foii), zoomul și jurnalul de erori (pe telefon, și „Arată traseul”);
- pe planșă, în colțul de jos, din dreapta: **+** (Mărește), **−** (Micșorează) și **Arată toată foaia**, doar cu
  iconițele (numele, în sfatul fiecăruia).

Fiecare panou se strânge și se deschide din butonul din colțul lui („Panoul listei”, „Panoul de proprietăți”). Butonul
„Tema” trece prin temele luminoasă, întunecată și după sistem.

**Caută o comandă** (`Ctrl+K`): paleta de comenzi. Scrii câteva litere, alegi cu săgețile și apeși Enter; Esc o închide.
Paleta arată toate comenzile, cu tasta fiecăreia; la cele care se fac cu mausul spune cum.

**Manualul** se deschide din meniul **Cont**, din colțul din dreapta-sus (rândul **Manualul**), sau cu `F1`. Cu F1 se
deschide la capitolul a ce faci acum
(unealta aleasă, vederea 3D, fereastra deschisă, Mașina). În manual poți căuta după cuvinte, cu sau fără diacritice.

**Unde se salvează.** Proiectul se salvează singur, în browserul ăsta, la fiecare schimbare. Vezi [Proiectul și
salvarea](#proiect).

## Aspectul interfeței
%% capitol: aspect
%% acopera: vedere.aspect

Fereastra **Aspectul** se deschide din meniul **Cont** (rândul **Aspectul…**, care arată și aranjamentul de acum) sau din
paleta de comenzi („Aspectul interfeței”). Ce alegi se vede pe loc; **Păstrează** ține alegerea, iar **Renunță** (sau Esc)
pune la loc ce era când ai deschis fereastra.

**Aranjamentul** e felul în care stau barele și panourile în jurul pânzei:
- **Insule** (implicit): pânza pe tot ecranul, barele plutesc deasupra ei;
- **Clasic**: bara de meniuri și bara de stare, ca în programele de birou;
- **Atelier**: butoane mari, pentru tabletă și lângă mașină;
- **Pas cu pas**: te duce de la desen la mașină, pas cu pas.

Deocamdată se pot alege Insule, [Clasicul](#clasic) și [Atelierul](#atelier); Pas cu pas apare în fereastră cu „în curând”
și vine mai târziu.

**Tema** e aceeași cu a butonului „Tema” din bară: după sistem, luminoasă sau întunecată. **Butoane mari** face butoanele
mai înalte (48 px; 56 pe un ecran tactil), cu orice aranjament: se nimeresc mai ușor pe tabletă sau cu mănuși.

Alegerea rămâne pe dispozitivul ăsta (în browser): tableta din atelier poate arăta altfel decât calculatorul din birou.

## Atelierul
%% capitol: atelier
%% acopera: export.trimite

**Atelierul** e aranjamentul pentru tabletă și pentru ecranul de lângă mașină. Îl alegi din fereastra **Aspectul** (meniul
**Cont**, rândul **Aspectul…**). La prima alegere pornește cu tema întunecată și cu **Butoane mari**; le poți schimba din
aceeași fereastră, înainte de **Păstrează**.

- **Uneltele de desen** stau într-o coloană, în stânga, cu numele la vedere și cu tasta fiecăreia (Selecție `V`,
  Dreptunghi `R`…).
- **Pe planșă**: **Lipire** și **Grilă**, cu numele, în colțul de sus, din stânga (cu pasul grilei lângă ele, cât e
  pornită); zoomul, în colțul de jos, din dreapta: **+** (Mărește), **−** (Micșorează) și **Arată toată foaia**. Foaia
  încadrată stă, cu riglele ei, pe lângă Lipire și Grilă, nu sub ele. Cu două degete muți și apropii planșa.
- **Bara de sus** are Anulează și Reface cu numele lor, apoi **Importă** și **Exportă**. Extensia
  barei (alinierea, oglindirea, copierea, offsetul, booleanul, 3D) stă dedesubt, pe mai multe rânduri când nu încape.
- **Panourile** stau împreună, în dreapta: **Proprietăți** sus, **Pe foaie** dedesubt.
- **Tăierea** formei alese stă prima în **Proprietăți**: felul ei din butoane mari (**Exterior**, **Interior**, **Pe linie**,
  **Buzunar**, **V-carve**, **Găurire**…, apoi rolurile tale), adâncimea și pasul cu **−** și **+** (câte 0,5 mm; le poți și
  scrie) și cartela frezei (de pildă **T1**, **Freză plată Ø6**). **Schimbă** deschide fereastra **Exportă G-code**, unde se
  alege freza.
- **Trimite la mașină** stă la capătul panoului, la vedere oricât îl derulezi. Deschide fereastra exportului cu butonul
  **Trimite la mașină**: programul se descarcă, ca la export, apoi intră în fereastra **Mașina**, fără să pornească. Cu un
  controler pe care aplicația nu-l vorbește (NcStudio, RichAuto), butonul e **Exportă**, iar programul doar se descarcă.
- Pe o tabletă ținută în picioare și pe telefon, uneltele trec într-un rând jos, sub pânză, care se derulează cu degetul;
  panourile stau unul lângă altul, dedesubt.

Comenzile sunt aceleași ca în Insule: oricare se găsește și în paleta de comenzi (`Ctrl+K`). **Trimite la mașină** e în
paletă și în Insule.

## Clasicul
%% capitol: clasic

**Clasicul** e aranjamentul pentru cine vine din programele de birou sau din alte programe CAD: comenzile stau în meniuri,
iar starea vederii, într-o bară jos. Se alege din fereastra **Aspectul** (meniul **Cont**, rândul **Aspectul…**). Pe un
ecran îngust (telefonul), arată ca Insulele.

- **Bara de meniuri**, sub meniul de sus: **Fișier**, **Editare**, **Vectori**, **Trasee**, **Mașina**, **Extensii**,
  **Ajutor**. Fiecare rând e o comandă a aplicației, cu tasta ei alături; un rând care nu se poate folosi acum e stins,
  iar mausul ținut pe el spune de ce. `Alt` sau `F10` duc focusul pe bară, săgețile trec între meniuri și rânduri, `Enter`
  rulează, iar `Esc` închide meniul.
- **Bara de stare**, deasupra rândului de jos: **Lipire**, **Grilă** și **Ghidaje** (cât foaia are ghidaje), cu numele, și
  pasul grilei cât e pornită; starea traseului și timpul jobului; cursorul; **Toate foile pe pânză** și **Arată traseul**;
  la capăt, **zoomul ca listă**: zoomul de acum, treptele (de la 10 % la 400 %) și **Toată foaia**.
- **Rândul de jos** păstrează starea proiectului: foaia activă, selecția, avertismentele, salvarea și jurnalul.
- **Docul din stânga are file**: **Proiect** e lista de azi (foile, piesele și operațiile lor), iar **Vectori** arată
  straturile foii active, după felul tăieturii (exterior, interior, buzunar, găurire, V-carve…; o piesă fără operații e
  „Fără operație”), cu câte piese are fiecare. **Ochiul** ascunde un strat de pe planșă, iar **lacătul** îl lasă la vedere,
  dar clicul și dreptunghiul de selecție nu-l mai aleg. Amândouă țin doar de ecran: documentul, traseul și G-code-ul rămân
  aceleași, iar ce se taie hotărăsc rolurile. O formă aleasă care ajunge într-un strat ascuns sau blocat iese din selecție.
  Săgețile stânga și dreapta trec între file. Un strat ascuns nu mai dă nici puncte de lipire; unul blocat le dă.
- **Fila Trasee** arată ordinea în care se taie operațiile foii active, cu timpul fiecăreia, totalul (același cu timpul de
  lângă traseu) și frezele, fiecare cu timpul ei. Fără traseu, butonul **Arată traseul** îl calculează (ca tasta T); după o
  schimbare a desenului, fila spune „Se calculează…”, iar un traseu care nu se poate face își spune motivul. Un clic pe
  numele unei operații alege piesa ei, iar **Animează** pornește animația traseului. Un strat ascuns sau blocat nu se
  poate alege nici din arbore: forma rămâne nealeasă, iar mesajul de jos spune de ce.
- **Filele foilor**, sub planșă, ca foile unui tabel: o filă pe foaie, cu numele ei (mărimea, materialul și piesele, în
  sfat). Un clic face foaia activă, **+** adaugă o foaie, iar clic dreapta pe o filă (sau tasta Meniu) dă meniul foii:
  proprietățile, „Așază pe foi…”, copia, mutarea în listă și ștergerea. Săgețile stânga și dreapta, Home și End trec între
  file. Cu multe foi, rândul se derulează, cu fila activă la vedere.
- **Docul din dreapta** are două file: **Proprietăți** (grila de azi) și **Unealta**, cu opțiunile uneltei alese. Cu unealta
  **Transformare**, fila Unealta ține ancora (unul din cele 9 puncte ale cutiei), colțurile rotunjite la scalare, „Ce ține fix
  Alt” și **Înclină…**, care deschide înclinarea chiar în filă; în Clasic, ele nu mai stau în bara de sus. Cu altă unealtă,
  fila spune că unealta n-are opțiuni aici. Săgețile stânga și dreapta trec între file, iar `Esc` închide înclinarea. Cu docul
  strâns, opțiunile Transformării și înclinarea stau în bara de sus și în extensia ei, ca în Insule. Alegerea Transformării
  (și intrarea în Clasic cu ea aleasă) aduce singură fila Unealta; o unealtă fără opțiuni duce fila pe Proprietăți și închide
  înclinarea, fără s-o aplice.

- **Bara de context**, sub bara de sus, cu unealta **Transformare** și ceva ales: lățimea și înălțimea cutiei selecției,
  lacătul proporției și **Rotește cu (°)**. Scrii valoarea și apeși Enter: selecția se scalează sau se rotește față de
  ancoră (centrul cutiei, dacă n-ai mutat-o), ca mânerele, într-un singur pas de anulare. Cu lacătul închis, lățimea și
  înălțimea se schimbă împreună; deschis, doar latura scrisă. Un unghi pozitiv rotește în sens trigonometric. Escape pune
  valoarea la loc, iar un text care nu e număr e refuzat, cu motivul jos. Lacătul rămâne cum l-ai lăsat.

- **Panoul Proprietăți ca grilă:** aceleași câmpuri ca în Insule, pe rânduri cu eticheta în stânga și valoarea în dreapta,
  cu linia dintre ele și aceeași coloană pe tot panoul; titlul fiecărei secțiuni e o bară de grup.
- **Nodul ales, în grilă:** cu unealta Noduri, nodul ales are secțiunea lui, „Nodul ales”: X și Y ale nodului, în
  coordonatele foii, și ale mânerelor lui, unde are. O valoare scrisă (Enter) mută nodul sau mânerul, cu un pas de anulare;
  „Scoate nodul” face ce face Delete.
- **Textul, în grilă:** cu unealta Text, panoul textului stă în Proprietăți, nu peste planșă, pe trei grupuri: **Textul**
  (textul, spațierea literelor alese, fontul), **Forma literelor** (aldin, cursiv, mărimea, proporțiile, crenarea) și
  **Așezarea** (vertical, caseta, curba, spațierea, interlinia, alinierea). Câmpurile și butoanele sunt aceleași ca în
  Insule; Escape închide unealta.

Ancora și înclinarea, în fila Unealta, și linia de comandă vin în feliile următoare.

## Pânza: zoom, deplasare, rigle și grilă
%% capitol: panza
%% acopera: vedere.potriveste, vedere.mareste, vedere.micsoreaza, foaie.ghidaje, vedere.lipire, vedere.grila, editare.ghidaje

- **Zoom**: rotița mausului, în jurul cursorului. **Mărește** și **Micșorează** (din paleta de comenzi și
  butoanele **+** și **−** din colțul de jos, din dreapta al planșei; în [Atelier](#atelier), mai mari) schimbă zoomul cu un pas, în jurul
  mijlocului zonei libere dintre panouri.
- **Deplasare**: tragi cu butonul din mijloc, sau ții Space și tragi.
- **Două degete** (pe tabletă sau pe un ecran tactil): mută planșa și, depărtate sau apropiate, o măresc sau o micșorează.
- **Arată toată foaia** (`Home`): încadrează foaia în spațiul dintre panouri.

**Riglele**, în mm, stau pe marginea foii: cea de sus deasupra ei, cea din stânga la stânga ei, lungi cât foaia. Fiecare își
scrie și capătul: lățimea, respectiv înălțimea foii, chiar dacă nu cad pe o gradație rotundă. La
deplasare și la zoom se mută odată cu foaia, și pe sub bare și panouri. Dacă formele ies din foaie, o **linie de cotă** continuă rigla și arată cu câți mm ies, pe fiecare parte.

**Ghidajele foii** se fac trăgând dintr-o riglă: din cea de sus iese un
ghidaj orizontal, din cea din stânga unul vertical. Un ghidaj se mută trăgându-l și se șterge lăsându-l înapoi pe riglă;
cu dublu clic pe el îi scrii poziția exactă (Enter, Tab sau un clic oriunde în afara câmpului o aplică, `Esc` renunță). Ghidajele se salvează cu proiectul. **Ghidaje** (butonul de lângă Lipire și Grilă,
cât foaia are ghidaje) le ascunde doar pe ecran: rămân în proiect, dar nu se mai văd și nu se mai lipește nimic de ele.
Alegerea se ține în browser, pe proiect; un ghidaj nou tras din riglă le arată din nou.

**Grilă**: butonul cu grila din bara de sus o arată pe foaie; pasul ei (între 0,1 și 1000 mm) se scrie în câmpul de lângă.

**Lipire**: cât e pornită, ce tragi (o formă, un mâner, capătul unei forme noi, un ghidaj) se lipește de ghidaje, de
marginile și centrul foii, de celelalte forme și de grilă; liniile de aliniere arată de ce s-a lipit. `Shift+L` o pornește
sau o oprește, și cât tragi (butonul arată starea). Când muți o formă, un ghidaj sau un nod, ține apăsat `Alt` cât tragi ca
s-o inversezi; la mânere și la desen, `Alt` înseamnă „din centru” (vezi [Transformările](#transformari)).

## Foaia
%% capitol: foaia
%% acopera: foaie.stoc

Foaia e placa de material. Când nu e nimic selectat, panoul Proprietăți arată **Mărimea foii**: lățimea, înălțimea și
grosimea, în mm (lățimea și înălțimea până la 10 000 mm, grosimea până la 1 000 mm). Scrii valoarea și apeși Enter (sau ieși
din câmp); Escape revine la valoarea veche.

Toate pozițiile se măsoară din **colțul stânga-jos** al foii, cu X spre dreapta și Y în sus, ca pe mașină. Grosimea contează
la tăiere: o operație nu coboară sub fața de jos a foii, iar vederea 3D arată ce trece prin ea.

O formă care iese din foaie e semnalată în panoul Pe foaie, jos, în bara de stare, și pe riglă, cu linia de cotă (cu câți mm
iese). Un proiect poate avea mai multe foi: vezi [Foile](#foile).

## Foile
%% capitol: foile
%% acopera: foaie.adauga, foaie.duplica, foaie.sterge, foaie.muta-sus, foaie.muta-jos, foaie.eticheta, selectie.muta-pe-foaie, vedere.foaia-anterioara, vedere.foaia-urmatoare, vedere.toate-foile, foaie.aseaza, selectie.muta-si-aseaza, document.ghilotina

Un proiect poate avea mai multe foi de material: plăci diferite (alt material, altă grosime) sau piese care nu încap pe una.
Fiecare foaie are mărimea ei, piesele ei și, dacă vrei, un nume și un material.

**Foaia activă.** Lucrezi pe o singură foaie odată, foaia activă: ale ei sunt pânza, uneltele, panoul Proprietăți,
verificarea, traseul, timpul, vederea 3D și [exportul](#export). Panoul **Pe foaie** arată toate foile, una sub alta, cu
mărimea, materialul și câte piese are fiecare; piesele se văd doar sub foaia activă. Un clic pe rândul unei foi o face activă
(selecția se golește); `PageUp` (**Foaia de dinainte**) și `PageDown` (**Foaia următoare**) trec prin listă. Cu mai multe foi,
bara de jos arată foaia activă și locul ei („Foaia 2 · 2 din 3”). Aplicația ține minte foaia activă în browser: la
redeschidere, proiectul pornește pe ea.

**Toate foile pe pânză.** Foile stau pe pânză una lângă alta, în ordinea listei, la 100 mm una de alta, fiecare cu numele
deasupra. Cea activă e vie, cu riglele ei; celelalte sunt estompate și nu se pot edita. **Dublu-clic** pe o foaie estompată o
face activă, fără ca pânza să sară. Butonul **Toate foile pe pânză**, din dreapta-jos, oprește și pornește foile estompate:
pornit, le încadrează pe toate; oprit, rămâne doar foaia activă, încadrată. Alegerea se ține minte în browser. `Home`
încadrează foaia activă.

**Foaie nouă.** Butonul **+ Foaie nouă**, sub listă, adaugă o foaie după cea activă, cu aceeași mărime și același material,
și o face activă. O foaie fără nume se cheamă după numărul ei („Foaia 2”); numărul rămâne și când muți sau ștergi alte foi.

**Meniul foii** (butonul ⋯ de pe rândul ei, sau clic dreapta pe rând):
- **Nume, mărime și material…** face foaia activă și deschide panoul Proprietăți, unde scrii **Numele și materialul foii**
  (până la 200 de caractere; un câmp gol le șterge) și mărimea ei. Materialul e o etichetă („MDF alb 18”): nu schimbă
  tăierea.
- **Duplică foaia** face o foaie nouă după ea, cu aceeași mărime, același material și copii separate ale pieselor ei (ca
  `Ctrl+D`).
- **Duplică foaia cu aceleași piese** face la fel, dar cu aceleași piese: vezi [Piesele puse de mai multe ori](#piese-legate).
- **Mută foaia mai sus** și **Mută foaia mai jos** schimbă ordinea foilor în listă.
- **Șterge foaia** o scoate, cu piesele ei; dacă are piese, meniul întreabă întâi. Ultima foaie a proiectului rămâne.

**Comenzile foii, pe pânză.** Aceleași comenzi stau și sub fiecare foaie de pe pânză, ca un rând de iconițe, la stânga, sub
marginea ei de jos: **Nume, mărime și material…**, **Așază pe foi…**, **Duplică foaia**, **Duplică foaia cu aceleași piese**,
**Mută foaia mai sus** (săgeata spre stânga: pe pânză, foaia trece înaintea vecinei), **Mută foaia mai jos** (săgeata spre
dreapta) și **Șterge foaia**. Numele fiecăreia apare când ții mausul pe iconiță; una care nu se poate folosi e stinsă, cu
motivul lângă nume. Rândul foii active se vede mereu; al unei foi estompate apare cât ții mausul pe ea sau pe rând. La
ștergerea unei foi cu piese, rândul întreabă întâi: **Șterge foaia** sau **Renunță**. Pe un ecran cu atingere se vede doar
rândul foii active. Rândul nu trece de lățimea foii lui: cu pânza micșorată, când cele șapte iconițe nu mai încap sub foaie, rândul
se strânge într-un singur buton, **⋯** („Arată comenzile foii”), care îl desface; mausul plecat de pe rând sau Escape îl
strâng la loc, iar sub o foaie foarte mică pe ecran rândul nu se mai arată. Cu cursorul pe rând, rotița mărește și micșorează
pânza, ca peste tot pe ea.

**Mută pe altă foaie.** Piesele alese trec pe altă foaie din [meniul de clic dreapta](#meniu) al pânzei: **Mută pe** și numele
foii, sau **Mută pe o foaie nouă**. Sau tragi rândul unei piese din listă peste altă foaie (dacă e în selecție, pleacă toată
selecția). Fiecare piesă își păstrează locul și rotirea; dacă iese din foaia nouă, apare avertismentul obișnuit. Cotele cu toate
capetele pe piesele mutate pleacă odată cu ele, legate; o cotă spre o piesă rămasă stă pe foaia veche, dezlegată. Foaia
activă rămâne aceeași.

**Așază pe foi.** **Așază pe foi…** (din meniul de clic dreapta al pânzei sau din meniul foii) deschide fereastra
așezării. Alegi ce se așază (piesele alese sau toate de pe foaie), colțul de pornire (implicit stânga-sus), marginea foii și
distanța dintre piese, pe X și pe Y (cu **Aceeași pe X și pe Y** bifată, un singur număr). Piesele se pun după cutia
fiecăreia, cu rotirea ei, rând cu rând; cele care rămân pe foaie se ocolesc. Ce nu mai încape trece pe foaia următoare, dacă
e goală, apoi pe foi noi, ca foaia activă. O piesă mai mare decât foaia rămâne pe loc. Nicio mărime nu se schimbă. Distanța
e cel puțin freza profilului exterior (altfel tăietura unei piese ar intra în vecina ei), iar fereastra spune minimul. Cu
urechi pe profilul exterior, fereastra pornește de la 2 × freza + 3 mm, rotunjită în sus (10 mm cu freza de 3,175), și spune
de ce: sub 2 × freza, tăieturile a două piese vecine se unesc, iar urechile dinspre vecini nu mai au lemn de care să se țină.
O distanță mai mică, dar cel puțin cât freza, se primește, cu un avertisment. La export, aplicația verifică oricum, pe
program, dacă urechile țin (vezi [Exportul G-code](#export)).
**Ordinea**: ca în listă (implicit) sau cele mari întâi. **Așezarea**: liberă, rând cu rând (implicit), sau **pe benzi
(ghilotină)**: benzile merg de-a lungul laturii lungi a foii, piesele cele mai groase vin întâi, fiecare în prima bandă în
care încape, iar piesele rămase pe foaie ocupă o bandă întreagă. Așa, foaia se desparte cu tăieturi drepte, de la o margine
la alta: întâi între benzi, apoi între piesele fiecărei benzi. **Rotirea**: fără (implicit) sau cu 90°, culcate, doar când așa
încap mai multe. Înainte de **Așază**, fereastra spune rezultatul („25 de piese pe 2 foi: 15 + 10.”). Alegerile se țin
minte în browser.

**Taie cu ghilotina.** Pe dreptunghiuri așezate pe benzi (vezi **Așază pe foi**), **Taie cu ghilotina** din meniul de clic
dreapta (sau din paletă) le desparte cu tăieturi drepte, de la o margine la alta: fiecare dreptunghi ales își pierde profilul
exterior (ce taie înăuntru rămâne), iar liniile vin pe foaie ca o piesă nouă, cu un profil pe linie, prin toată foaia, marcat
despărțire. Două margini la distanța cât freza au o singură linie, pe mijlocul golului: o tăietură în loc de două. Întâi se taie
liniile scurte, din benzi, la urmă conturul din afară. Merge doar pe dreptunghiuri paralele cu foaia, tăiate pe dinafară prin
toată foaia cu aceeași freză plată și același pas, fără urechi, la cel puțin freza unul de altul; altfel bara de jos spune de ce.
Anularea pune totul la loc, într-un pas.

**Mută și așază la capăt.** În meniul de clic dreapta, lângă **Mută pe**, **Mută și așază la capăt pe** și numele foii mută
piesele alese pe ea și le așază după piesele ei, cu alegerile ultimei așezări (distanța urcă singură la freză, iar cu urechi
la 2 × freza + 3 mm); **Mută și așază pe o foaie nouă** le așază pe o foaie nouă, ca foaia activă. Ce nu încape trece, ca
mai sus, pe foile următoare.

Fiecare gest (o foaie nouă, una ștearsă, mutată sau redenumită, o mutare între foi, o așezare) e un singur pas de anulare
(`Ctrl+Z`).

## Piesele puse de mai multe ori
%% capitol: piese-legate
%% acopera: piesa.inca, piesa.plus-unu, piesa.desprinde, foaie.duplica-legat

O piesă se poate pune de mai multe ori: aceeași formă, cu aceleași operații, în mai multe locuri, pe aceeași foaie sau pe
altele. Fiecare loc e o instanță a piesei, cu locul și rotirea ei; forma și operațiile sunt ale piesei, deci o schimbare a lor
se vede la toate.

**Încă și +1.** Cu o singură piesă aleasă, panoul Proprietăți arată, la **Piesa**, de câte ori e pusă și pe ce foi.
**Încă…** cere **Câte în total** (mai multe decât acum, cel mult 1 000) și arată, înainte să adaugi, unde ajung cele noi: pe
rândul piesei, la dreapta ei, apoi pe rânduri dedesubt, de la marginea foii (10 mm), ocolind piesele de pe foaie. Între
piese rămân cel puțin 5 mm, sau diametrul celei mai mari freze a profilelor exterioare, dacă e mai mare; cu urechi pe un
profil exterior, cel puțin 2 × freza + 3 mm, rotunjită în sus (vezi „Așază pe foi”). Ce nu încape trece
pe foaia următoare, dacă e goală, apoi pe foi noi, ca foaia piesei. **+1** pune încă una după ultima. `Ctrl+D` rămâne o copie
separată, cu piesa ei.

**Cum se văd.** Rândul unei piese puse de mai multe ori are în listă, violet, al câtelea e („(3 din 12)”). Cât e aleasă una,
o bandă violet, jos pe pânză, spune de câte ori e pusă piesa (cu panoul textului deschis, o spune panoul): o schimbare a formei, a nodurilor, a textului, a scării, a
oglindirii, a înclinării sau a operațiilor se face pentru toate. Locul și rotirea rămân ale fiecăreia. Două instanțe alese ale
aceleiași piese, rotite altfel, s-ar schimba diferit la o scalare neuniformă, o oglindire sau o înclinare: atunci schimbarea
se refuză, cu motivul.

**Desprinde.** **Desprinde** (în panou, sau **Desprinde-o doar pe aceasta**, din bandă) dă fiecărei instanțe alese o piesă a
ei, o copie, în același loc: de acum se schimbă singură. Ultima instanță păstrează piesa. [Degruparea](#degrupare) și
reparațiile [verificării](#verificare) nu schimbă o piesă pusă de mai multe ori: întâi o desprinzi. [Tăierea](#taiere) și
conversia întreabă (mai jos). O instanță ștearsă pleacă singură; piesa pleacă odată cu ultima ei instanță.

**Gruparea.** Cu o piesă pusă de mai multe ori printre formele alese, **Grupează** întreabă: **Doar aceasta** (o desprinde,
apoi grupează) sau **În toate cele N** (formele celelalte intră în piesă, deci apar lângă fiecare instanță a ei; merge cu o
singură piesă de felul acesta printre cele alese). Bifa **Ține minte alegerea** o păstrează în browser: gruparea nu mai
întreabă. Meniul de clic dreapta are amândouă rândurile, **Grupează doar aceasta** și **Grupează în toată piesa**.

**Tăierea și conversia.** Când o tăiere ([Taie vectorii](#taiere), Cuțitul, Taie în panouri, Taie la intersecții, Decupează)
sau o conversie (Arce, În cerc, În dreptunghi, Netezește) ar schimba o piesă pusă de mai multe ori, sus apare întrebarea:
**Desprinde și taie** (principal: fiecare formă tăiată primește piesa ei, iar celelalte rămân legate între ele) sau **Taie
piesa (toate cele N)** (tăietura trece în piesă: fiecare instanță a ei, de pe orice foaie, se taie în același loc, iar
bucățile rămân puse de tot atâtea ori). **Taie piesa** e doar la tăieturile care nu depind de ce e în jurul fiecărei instanțe
(linia, ghidajul, ultima formă aleasă, Cuțitul cu Linie, Pen, Liber, Formă și Foarfecă); la Decupează, Taie la intersecții,
Retează și Taie în panouri, doar **Desprinde și taie**. Două instanțe alese ale aceleiași piese, tăiate în locuri diferite
ale ei, și șablonul unor plăcuțe (fiecare cu literele ei) nu se pot tăia ca piesă: motivul o spune. La conversie, **Desprinde
și convertește** sau **Convertește piesa**. **Ține minte alegerea** o păstrează în browser; rândul **Piese puse de mai multe
ori** din opțiunile tăierii și din panoul conversiei o arată, o schimbă sau o uită (**întreabă**). **Renunță** nu schimbă
nimic. Fiecare operație rămâne un singur pas de anulare.

**Duplică foaia cu aceleași piese**, din meniul foii, face o foaie nouă după ea, cu aceleași piese (instanțe noi, în aceleași
locuri): o schimbare a unei piese se vede pe ambele foi. **Duplică foaia** face, ca înainte, copii separate.

**Plăcuțele.** Un câmp se scrie în textul unei piese între acolade: `{nume}`, `Masa {nr}`. Piesa devine un șablon: forma,
fontul și mărimea sunt ale ei, iar fiecare instanță e o plăcuță cu valorile ei. Cu una aleasă, panoul Proprietăți arată
**Pe această plăcuță**, cu un rând pe câmp; o valoare scrisă (`Enter`) face literele plăcuței din fontul textului (pe
calculatorul acesta trebuie să fie fontul; altfel panoul spune de ce nu). Un câmp fără valoare rămâne gol. Pe foaie, la
tăiere și la export, plăcuța are textul ei; lista o numește după el. Operațiile șablonului care îi taie textul (profilul pe
exterior, pe interior, gravura) taie la fel literele fiecărei plăcuțe; rama și găurile rămân ale șablonului. **Încă…** și **+1**
pun copii cu aceleași valori. Textul șablonului se editează cu unealta Text, pe oricare plăcuță: **Aplică** reface literele
tuturor plăcuțelor, cu valorile lor (panoul spune câte). Rolul de tăiere și scalarea piesei se fac pentru toate. Literele
șablonului nu se editează ca noduri și nu se înclină: plăcuțele ar rămâne cu textul vechi (motivul o spune). **Desprinde** pe
o plăcuță (și pe una singură) îi dă o piesă a ei, cu textul ei obișnuit; gruparea și degruparea o desprind la fel.

**Din CSV.** Pe o piesă cu un text (și una grupată, cu ramă), **Din CSV…** (în panou, la **Piesa**) face câte o plăcuță pe
rândul unui tabel: un fișier `.csv` sau `.txt` (**Alege fișierul…**), sau celulele lipite din Excel. Separatorul (`;`, `,`
sau tab) și codarea (UTF-8 sau Windows-1250, cum salvează Excel în română) se găsesc singure și se pot schimba; bifa
**Primul rând are numele coloanelor** dă numele coloanelor. Fiecare câmp ia coloana cu același nume (fără litere mari și
diacritice: **potrivit singur**) sau, la alegere, altă coloană, **o valoare** scrisă sau **numerotarea** (de la, pasul,
cifrele). Un text fără câmp: alegi în **Textul piesei** bucata care se schimbă de la o plăcuță la alta și apeși **Fă din
textul ales câmpul {Nume}** (numele e al coloanei, sau cel scris). **Rândurile de la … până la** aleg rândurile. Sub ele,
unde ajung plăcuțele („6 plăcuțe pe 3 foi: 2 + 2 + 2”), cu marginea și distanța lui „Așază pe foi” (**Schimbă…**; distanța e
cel puțin freza profilului exterior; cu urechi, pornește de la 2 × freza + 3 mm, iar mai jos apare avertismentul). **Fă plăcuțele**: primul rând pe plăcuța aleasă, celelalte plăcuțe noi, toate așezate
pe foi (ca „Așază pe foi”), într-un singur pas. Cu caseta **Limitat de casetă** pe text, panoul spune câte plăcuțe s-au
micșorat și cât.

**Textul care iese din plăcuță.** Plăcuța e conturul închis cel mai mare al piesei, în afara textelor (rama, marginea plăcii).
Când textul unei plăcuțe trece de el (un nume prea lung, fără casetă), plăcuța e roșie în listă, bara de jos o spune, iar
panoul o spune la **Pe această plăcuță**: scurtează textul, micșorează-l sau pune-l într-o casetă. În fereastra **Din CSV…**,
**Dacă textul iese din plăcuță** alege ce se întâmplă: **avertisment** (implicit) sau **avertisment și confirmare la export**;
cu a doua, fereastra exportului arată plăcuțele și **Exportă** pornește abia după bifă.

**Textul unei rame.** Pe un șablon cu ramă (textul grupat cu alte forme), unealta Text alege textul la clic pe literele lui;
**Aplică** îl schimbă și lasă rama și locul lui pe ea, iar plăcuțele se refac.

Fiecare gest e un singur pas de anulare (`Ctrl+Z`).

## Desenul
%% capitol: desen
%% acopera: unealta.dreptunghi, unealta.cerc, unealta.elipsa, unealta.linie, unealta.arc, unealta.poligon, document.deseneaza, document.adauga-dreptunghi, document.adauga-cerc

Uneltele de desen stau în bara de sus; fiecare are o tastă. Alegi unealta, apoi tragi pe pânză. **Desenează** o formă
nouă, cu operația ei implicită; unealta rămâne aleasă pentru forma următoare.

| Unealta | Tasta | Cum se trage | Cu Shift | Cu Ctrl | Cu Alt |
|---|---|---|---|---|---|
| Dreptunghi | `R` | din colț în colț | pătrat | ca fără tastă | din centru |
| Cerc | `O` | din centru; tragerea dă raza | — | elipsă, cu cursorul în colțul cutiei ei | — (pornește oricum din centru) |
| Elipsă | `E` | din colț în colț | cerc | ca fără tastă | din centru |
| Linie | `L` | din capăt în capăt | pași de 15° | — | din mijloc |
| Poligon | `P` | din centru (poligon regulat) | pași de 15° | întins: vârfurile pe elipsa cutiei, primul sus | — |

- Tastele se pot ține împreună (Alt + Shift: pătrat sau cerc din centru); cu Shift și Ctrl, câștigă Shift. Se pot apăsa și
  în timpul tragerii, cu mausul pe loc. Lângă cursor, eticheta arată mărimea formei și ce fac tastele. Pe Mac, `Ctrl` e `⌘`.
  În bara de jos, **rândul tastelor** spune ce fac Shift, Ctrl și Alt cu unealta aleasă; tasta ținută se umple.
- La **Cerc**, un clic fără tragere pune un cerc cu raza din câmpul de lângă unealtă; o tragere scrie raza ei în câmp. Lista
  de lângă rază alege de unde pornește cercul: **Cercul: din centru** (implicit, ca în tabel) sau **Cercul: din colț**: cercul
  din cutia trasă, ca elipsa cu Shift; cu Alt, din centru (cursorul în colțul cutiei), cu Ctrl, elipsă. Lista se ține în
  browser.
- Poligonul **întins** (Ctrl) nu mai e regulat: panoul îl arată ca pe o cale, fără laturi și rază.
- La **Poligon**, numărul de laturi (3–64) se scrie în câmpul de lângă unealtă.
- Capetele formei se lipesc ca orice altceva (vezi Lipire în [Pânza](#panza)).
- `Esc` anulează forma începută; încă un Esc întoarce la Selecție.

**Arcul** (`A`) nu se trage: se pune din trei clicuri. Lista de lângă unealtă îi alege felul. **Arcul: prin trei
puncte** (implicit): un capăt, celălalt capăt, apoi un punct de pe arc; cu Shift, semicercul de partea cursorului.
**Arcul: din centru**: centrul, începutul (raza), apoi sfârșitul; arcul urmează mausul în jurul centrului, în sensul în
care îl duci, și poate trece de o jumătate de cerc; cu Shift, din 15° în 15°. Punctele se lipesc ca orice altceva;
`Backspace` scoate ultimul punct pus, `Esc` renunță la arcul început. Arcul e o cale deschisă, ca linia; peste o
jumătate de cerc are un nod la mijloc. Felul se ține în browser.

**Operația implicită** a unei forme noi: cercul e o gaură (profil interior, 8 mm în două treceri), dreptunghiul, elipsa,
poligonul și conturul închis sunt insule (profil exterior, 3 mm), iar linia și arcul se taie pe linie, un canal de cel mult 1 mm.
Freza e cea a foii (la început, freza plată Ø6); fiecare operație poate avea alta, în fereastra exportului: vezi [Operațiile](#operatii).

În paleta de comenzi mai sunt **Adaugă dreptunghi** (100 × 60 mm) și **Adaugă cerc** (raza 15 mm), care pun forma într-un
loc fix pe foaie.

## Unealta Pen
%% capitol: pen
%% acopera: unealta.pen

Unealta **Pen** (`B`) desenează o cale nod cu nod, cu linii și curbe. Fiecare nod e un **colț** sau face **curbă**, pe ambele
părți sau doar pe o parte; tipurile sunt aceleași ca în unealta [Noduri](#noduri), unde se pot schimba oricând.
- **Clic**: un colț (segmentul până la el e drept, dacă nici nodul dinainte n-are mâner spre el).
- **Tragere**: un nod cu **curbă pe ambele părți**; tragi mânerul de înainte, iar cel de înapoi stă în oglindă (nodul e neted).
- **Shift + tragere**: **curbă pe o parte**, doar înainte: linia care vine intră dreaptă în nod, segmentul următor face curbă.
- **Clic pe ultimul nod**: îi scoate mânerul de înainte (curba rămâne doar înapoi); o tragere din el îi pune unul nou.
- **Clic pe primul nod** închide calea. O tragere de acolo îi pune mânerele primului nod, cu calea închisă arătată cât tragi;
  cu **Shift**, se schimbă doar curba care închide (primul segment rămâne cum l-ai desenat). O cale închisă are cel puțin trei
  noduri, sau două cu o curbă între ele.
- **Dublu clic** pune ultimul nod și închide calea pe primul (cu prea puține noduri ca să se închidă, o termină deschisă);
  **Enter** termină calea deschisă; **Backspace** (sau Delete) scoate ultimul nod pus; **Esc** renunță la calea începută (încă
  un Esc întoarce la Selecție).
- **Ctrl+Z** cât desenezi anulează ultimul pas al căii (un nod, o tragere), nu ce era pe planșă înainte; **Ctrl+Y** (sau
  Ctrl+Shift+Z) îl reface. După ce ai terminat, Ctrl+Z anulează pe planșă, ca de obicei. **Ctrl+Shift+Z imediat după** ce ai
  terminat o cale (fără nimic de refăcut pe planșă) o redeschide, cu pașii ei: Ctrl+Z îi anulează pe rând, iar terminarea o pune
  din nou. Lăsată cu Esc, calea redeschisă se întoarce cu Ctrl+Y.

Nodurile se lipesc ca orice altceva (vezi Lipire în [Pânza](#panza)); mânerele nu. Segmentul următor se vede punctat până la
maus. Forma terminată e aleasă, cu operația implicită a unei căi (vezi [Desenul](#desen)): închisă, o insulă; deschisă, tăiată
pe linie. Pen-ul rămâne ales pentru calea următoare.

## Textul
%% capitol: text
%% acopera: unealta.text, document.text, editare.text.fonturi, editare.text.aldin, editare.text.cursiv, editare.text.vertical, editare.text.caseta, editare.text.unitate, editare.text.proportii.latime, editare.text.proportii.inaltime, editare.text.crenare, editare.text.spatieri, editare.text.anvelopa.scoate

Unealta **Text** (`X`; `T` e „Arată traseul”) scrie text de tăiat. Cu ea aleasă:
- un **clic pe foaie** pune ancora (o cruce): acolo începe linia de bază a primului rând (aliniat la stânga), îi stă
  mijlocul (centrat) sau capătul (la dreapta);
- un **clic lângă conturul unei forme** (un cerc, un arc, o curbă, un dreptunghi) pune ancora pe contur, în punctul cel mai
  apropiat, iar textul **urmează curba** (mai jos);
- un **clic pe un text** îl alege, ca să-l editezi.

În panoul uneltei scrii textul (Enter: rând nou) și alegi:
- **fontul**: cele **incluse** (Roboto, Droid Serif și Relief SingleLine, un font cu o singură linie, de gravură),
  **Fonturile mele** (încărcate de tine sau descărcate din Google Fonts) și, după ce permiți accesul, cele **ale
  sistemului**; sub câmpuri se vede textul, cum se va tăia;
- **înălțimea majusculelor**, cu **unitatea mărimii** alături: în mm (la „20 mm”, H, N sau E au exact 20 mm; literele
  rotunde, ca O sau C, trec puțin peste linie, ca în orice font), în inch (tot majusculele: 1 in sunt 25,4 mm) sau în pt,
  unde numărul e **mărimea fontului**, ca în Word sau CorelDRAW (72 pt = un em de 1 inch; sub câmp, panoul spune ce
  majuscule dă, de exemplu 18,06 mm cu Roboto). Schimbarea unității nu schimbă textul: numărul se convertește;
- **lățimea literelor** și **înălțimea literelor**, în procente (100 %: literele fontului): la 70 % lățime, textul
  devine îngust, cu aceleași majuscule; la altă înălțime, sub câmpuri apar majusculele tăiate, de exemplu 30 mm la 20 mm
  și 150 %;
- **crenarea fontului**: pornită, perechile ca „AV” sau „Te” se strâng după tabelul fontului; oprită, fiecare literă
  stă la avansul ei (textul vertical n-o folosește);
- **spațiul dintre litere** (în mm; negativ, mai strâns), **distanța dintre rânduri** (ca multiplu al rândului fontului) și
  **alinierea** față de ancoră;
- **între literele alese**, chiar sub text: alegi câteva litere în text (cu mausul sau cu Shift + săgeți) și le schimbi
  spațiul dintre ele, toate deodată, în câmp (mm; negativ, mai strâns), cu − / + sau cu `Alt+←` / `Alt+→` chiar în text
  (0,1 mm); cu cursorul între două litere, doar perechea lor. Câmpul e gol când spațiile alese diferă. Spațiul se adaugă la
  spațiul dintre litere (pe o curbă, de-a lungul ei; la textul vertical, între literele coloanei) și rămâne pe literele lui
  când scrii în altă parte a textului; **Fără spațieri** le scoate pe toate;
- **Aldin** și **Cursiv**, pentru orice font, chiar fără fețele lui îngroșate sau înclinate, **Vertical**, literele una
  sub alta, și **Caseta**, textul încadrat într-o lățime și o înălțime (mai jos).

**Aldin** îngroașă literele: bifat, cere **Îngroșarea pe fiecare parte** (mm; propune 3 % din înălțime, de exemplu 0,6 la
20 mm; cel mult o cincime din înălțime). Fiecare trăsătură crește cu dublul ei, golurile mici se strâng (pot dispărea), iar
bucățile apropiate ale unei litere (virgula lui ș, punctul lui i) se pot uni. Înălțimea rămâne cea cerută: H de 20 mm are tot
20 mm, cu colțurile de afară rotunjite cu raza îngroșării, și spațiul dintre litere rămâne același. Literele îngroșate se
taie din linii și arce, la cel mult 0,001 mm de forma exactă. **Cursiv** înclină literele: bifat, cere **Înclinarea** (°;
propune 12°; negativă, spre stânga; cel mult 45°), fiecare literă față de linia ei de bază, exact. Cu amândouă, literele se
înclină întâi și se îngroașă apoi, deci trăsăturile se îngroașă la fel în toate direcțiile. Textul își ține aldinul și
cursivul: se redeschide cu ele, iar scalarea uniformă crește și îngroșarea.

Lățimea și înălțimea literelor scalează literele înaintea oricărui alt pas: spațiul dintre litere, aldinul și distanța
de curbă rămân în mm, iar cursivul înclină litera deja scalată. Trasă cu mânerele doar în lățime (sau doar în înălțime),
un text drept fără aldin rămâne text: i se schimbă lățimea literelor (și mărimea, când tragi în înălțime). Un text pe o
curbă sau unul aldin devine vectori (arcele aldinului, curbe), iar eticheta mânerelor o spune; scalarea uniformă le crește
pe toate.

**Vertical** pune literele una sub alta, drepte: fiecare rând devine o coloană, iar coloanele merg de la stânga la dreapta,
la **distanța dintre coloane** (ca multiplu al rândului fontului). Fiecare literă stă centrată pe axa coloanei, iar între două
litere vecine rămâne același gol: cât lasă em-ul fontului sub o majusculă (între două majuscule, pasul e chiar un em), plus
**spațiul dintre litere**. Căciula lui Ă sau virgula lui Ș își primesc locul, deci literele nu se ating; un spațiu ține locul
unei majuscule. **Alinierea** devine **Sus** (coloana pornește din ancoră în jos), **Mijloc** sau **Jos** (coloana se termină
în ancoră). Textul vertical stă drept: pus pe o curbă, nu o urmează. Aldinul, cursivul și fonturile cu o singură linie merg
la fel, iar textul se redeschide vertical.

**Caseta** încadrează textul: **Limitat de casetă** păstrează înălțimea majusculelor scrisă și o micșorează doar cât să
încapă; **Scalat la casetă** face textul cât mai mare încât să încapă, iar înălțimea o dă caseta (câmpul ei se oprește). Se
încadrează literele tăiate (nu spațiul din jurul lor), în **Lățimea casetei** și **Înălțimea casetei** (mm); spațiul dintre
litere și aldinul rămân cum le-ai scris, în mm. Sub câmpuri, panoul spune înălțimea care a încăput și mărimea textului; dacă
textul nu încape nici la cea mai mică înălțime (de pildă, cu un spațiu dintre litere prea mare), o spune și nu-l pune pe
foaie. Caseta nu mută textul: el pornește tot din ancoră. Textul în casetă stă drept (nu urmează o curbă), poate fi vertical,
iar scalarea uniformă crește și caseta.

**Textul în anvelopă**: un text ales singur cu două ghiduri și deformat cu **Anvelopă** (în panoul Convertește, mai jos)
rămâne text, dacă stă drept pe foaie (neîntors, neoglindit) și nu urmează o curbă. Panoul spune că textul stă într-o anvelopă:
la **Aplică**, textul nou se așază drept și se întinde din nou între ghidurile de atunci (copiate în text, deci ghidurile de
pe foaie se pot muta sau șterge), cu aceeași ghidare și aceeași toleranță. **Scoate din anvelopă** îl pune drept, la
**Aplică**. Scalarea uniformă crește și ghidurile; trasă doar în lățime sau doar în înălțime, ca și o rotire înaintea
deformării, textul devine vectori.

**Fonturile cu o singură linie** (de gravură, „stick”) n-au litere pline, ci trăsături: freza merge o dată pe fiecare linie.
Relief SingleLine e inclus; unul încărcat de tine în Fonturile mele (TTF, OTF sau un font SVG, formatul fonturilor de
gravură Hershey și EMS) se recunoaște singur, fie că își scrie trăsăturile dus-întors, fie deschise, ca fonturile pentru CAD
și cele SVG. Cu un asemenea font, previzualizarea arată liniile, **Aldin**
e oprit (o trăsătură n-are ce îngroșa; **Cursiv** merge), iar textul pus pe foaie e făcut din linii deschise (o buclă
închisă rămâne buclă), gravate pe linie la adâncimea liniilor importate (1 mm, cel mult jumătate din grosimea foii, într-o
trecere). Freza și adâncimea le schimbi în fereastra exportului, de exemplu cu freza în V.

**Adaugă** pune textul pe foaie ca o piesă: fiecare literă e un grup, cu golurile ei, tăiată ca un import (profilul pe
exterior pe contururile de afară, pe interior pe goluri; le schimbi în fereastra exportului, de exemplu în V-carve).
**Aplică** înlocuiește textul ales cu cel din panou, într-un singur pas de anulare; operațiile lui rămân, mutate pe literele
noi (profilul pe exterior pe contururile de afară, cel pe interior pe goluri, restul pe toate). În paletă, comanda e
**Scrie textul**.

Pe o curbă, panoul arată secțiunea **Pe curbă** (cu lungimea curbei), cu:
- **Poziția față de curbă**: **Deasupra** (literele stau peste curbă, cu coborârile pe ea), **Pe linia de bază**, **Centrat
  pe curbă** (mijlocul majusculelor pe curbă) sau **Dedesubt** (vârful majusculelor pe curbă);
- **Distanța de curbă** (mm), în plus, în sus (negativă: spre curbă și dincolo de ea);
- **Pe partea cealaltă**: textul trece de partea cealaltă a curbei (pe un cerc, înăuntru);
- **Literele verticale**: literele stau drepte, nu se rotesc după curbă;
- **Întins pe toată curba**: spațiul dintre litere crește cât textul să acopere curba (una deschisă de la un capăt la
  altul, una închisă tot ocolul, cu același spațiu și între ultima literă și prima).

Pe un cerc sau pe altă formă închisă, textul stă pe dinafară și se citește de la stânga la dreapta; ancora rămâne unde ai
dat clic, iar textul se aliniază față de ea (la stânga, centrat sau la dreapta). Mai lung decât o curbă deschisă, textul
continuă drept după capete; pe una închisă se reia. Literele se mută întregi, nu se îndoaie, deci contururile rămân exacte.
**Pe linie dreaptă** scrie textul drept, din ancoră (curba rămâne aleasă: **Pe curbă** îl pune înapoi). Curba se ține în
text: dacă schimbi sau ștergi forma, textul rămâne cum era; ca să urmeze forma nouă, dai din nou clic lângă ea.

**Adaugă fonturi…**, sub font, deschide fereastra fonturilor. Sus, **Textul de probă** (primul rând din panou sau, gol, o
probă cu diacriticele) se vede scris cu fiecare font din listă: în Fonturile mele și în cele ale sistemului, desenat din
contururile fontului, cum se va tăia (literele care lipsesc din font sunt numite); în Google Fonts, cu fiecare familie, în
stilul ales, **înainte de descărcare** (browserul aduce de la Google doar alfabetele textului de probă, iar ce se taie vine
din fișierul descărcat). Filele:
- **Fonturile mele**: **Încarcă fonturi…** primește TTF, OTF (și cele cu contururi CFF, ca fonturile Adobe), TTC (toate
  fețele), WOFF și fonturile SVG (cele de gravură, Hershey sau EMS); fonturile rămân în browserul ăsta, merg și fără rețea și nu pleacă nicăieri. Un font variabil (ca Roboto
  Flex) dă câte un rând pe fiecare stil numit al lui (Thin, Bold, Bold Italic…), ca fețe separate. **Folosește** alege fontul
  în panou, **Șterge** îl scoate (un text făcut cu el rămâne, doar nu se mai editează aici până nu-l încarci din nou);
- **Google Fonts**: cauți o familie (după nume, după categorie, doar cu diacriticele românești), alegi stilul și
  **Descarcă**: fontul vine o dată și intră în Fonturile mele. Pe alt calculator, un text cu un font Google îl cere din
  nou dintr-un clic (**Descarcă din nou**);
- **Ale sistemului**: **Permite accesul la fonturile sistemului** (Chrome și Edge, pe calculator) pune fonturile
  instalate în lista din panou și în fereastră, cu căutarea, proba fiecăruia și **Folosește**. Nu se copiază nicăieri:
  textul se editează doar unde fontul e instalat.

Înălțimea în mm se măsoară pe litera **H** a fontului (vârful ei e la „20 mm”); un font fără H folosește înălțimea
majusculelor scrisă în el. Un font variabil (ca Bahnschrift) se taie în stilul ales (SemiBold, Condensed…), cu contururile,
lățimile și crenarea lui; textul ține stilul și se redeschide cu el. Un WOFF2 se încarcă întâi convertit în TTF sau OTF.

Textul rămâne editabil și după salvare, cât timp contururile lui nu se schimbă pe altă cale: mutarea, rotirea, oglindirea și
scalarea uniformă îl păstrează (scalarea crește și înălțimea din panou), la fel scalarea pe o axă a unui text drept fără
aldin; scalarea pe o axă a unui text pe curbă sau aldin, o înclinare sau o editare de noduri îl fac vectori obișnuiți. **Degrupează** îl desface în litere, ca vectori. Ș și Ț se scriu cu virgulă (Ș ș Ț ț), ca
în română. Un caracter pe care fontul nu-l are nu se desenează, iar panoul îl spune.

## Selecția și editarea
%% capitol: selectie
%% acopera: unealta.selectie, selectie.la-punct, selectie.din-lista, document.muta-selectia, document.duplica-selectia, document.decupeaza, document.copiaza, document.lipeste, document.lipeste-pe-loc, document.sterge-selectia, istoric.anuleaza, istoric.reface, document.pozitioneaza, document.roteste, document.forma

Cu unealta **Selecție** (`V`), un clic pe o formă o **selectează**; un clic pe un rând din panoul Pe foaie face la fel. Un
clic pe pânza goală golește selecția. O piesă importată dintr-un fișier e o singură formă, cu toate contururile ei.

**Mai multe forme** se aleg cu un dreptunghi tras pe pânză, pornit de pe un loc gol, ca în programele de CAD:
- **de la stânga la dreapta** (cadru albastru, cu linie plină): se aleg doar formele cuprinse **în întregime** în dreptunghi;
- **de la dreapta la stânga** (cadru verde, punctat): se aleg toate formele pe care dreptunghiul le **atinge** (conturul lor,
  nu interiorul: un dreptunghi tras în mijlocul unui cerc, fără să-i atingă marginea, nu-l alege);
- **Shift + clic** pe o formă o adaugă la selecție sau o scoate; **Shift + tragere** adaugă formele prinse la cele alese deja;
- un clic pe o formă dintr-o selecție de mai multe le păstrează pe toate, iar tragerea care urmează le mută împreună;
- `Esc` renunță la dreptunghiul început.

Dreptunghiul merge și cu unealta Transformare, în afara mânerelor.

- **Mută selecția**: tragi forma pe pânză (se lipește, dacă Lipire e pornită), sau apeși săgețile: 1 mm, cu Shift 10 mm, cu
  Alt 0,1 mm.
- **Decupează** (`Ctrl+X`), **Copiază** (`Ctrl+C`), **Lipește** (`Ctrl+V`) și **Lipește pe loc** (`Ctrl+Shift+V`): piesele
  alese, cu formele, rolurile și operațiile lor, trec prin clipboardul aplicației, care se vede din toate filele aplicației din
  același browser (deci și în alt proiect). Lipește pune piese noi pe foaia activă, mutate ca la Duplică (20 mm la dreapta și
  20 mm mai jos), alese; Lipește pe loc le pune exact unde erau. O piesă pusă de mai multe ori vine ca o piesă nouă, a ei.
  Decupează le și șterge, iar Ctrl+Z le întoarce. Un SVG copiat din alt program (Inkscape, un editor de text) și lipit cu
  `Ctrl+V` pe desen deschide fereastra Importă cu el; la fel o imagine sau un fișier lipit. Cotele nu trec prin clipboard.
  Piesele copiate de o versiune mai veche a aplicației se copiază din nou.
- **Duplică** (`Ctrl+D`): o copie alături (20 mm la dreapta și 20 mm mai jos), selectată. Cotele care au toate capetele pe piesele duplicate se copiază și ele, legate de copie; Ctrl+Z le scoate odată cu ea.
- **Șterge selecția** (`Delete`).
- **Anulează** (`Ctrl+Z`) și **Reface** (`Ctrl+Y`, sau `Ctrl+Shift+Z`): fiecare schimbare a proiectului se poate anula.
  După fiecare schimbare, jos, în mijlocul planșei, apare câteva secunde numele ei (de exemplu „Adaugă dreptunghi”), cu
  **Anulează** lângă el.

Lângă selecție apare bara ei, cu Duplică, Șterge și panoul de proprietăți.

**Panoul Proprietăți**, pentru forma selectată:
- **Poziționează selecția**: X și Y ale colțului stânga-jos al cutiei ei;
- **Rotește**: unghiul, în grade (pe o singură formă);
- **Schimbă forma**: mărimile formei, după fel: dreptunghiul (lățimea, înălțimea, raza colțurilor), cercul (raza),
  poligonul regulat (raza, laturile), elipsa (raza pe X, raza pe Y). Forma se recunoaște și după ce a fost scalată sau
  rotită. O piesă folosită de mai multe forme nu se schimbă de aici.
- operațiile formei, doar de citit: se schimbă din fereastra Exportă G-code.

Valoarea se aplică la Enter sau când ieși din câmp; Escape revine. O valoare care nu se poate aplica își spune motivul sub
câmp.

## Transformările, oglindirea, copierea și offsetul
%% capitol: transformari
%% acopera: unealta.transformare, document.transforma, vectori.oglindeste-orizontal, vectori.oglindeste-vertical, vectori.inclinare, document.copiaza-in-retea, foaie.chenar, foaie.guilloche, vectori.offset

Unealta **Transformare** (`S`) arată mânerele pe cutia selecției și **transformă** forma exact (arcele rămân arce cât
scalarea e proporțională):
- **colțurile** scalează proporțional, cu colțul opus fix; **laturile** scalează pe o singură axă, cu latura opusă fixă;
- **Shift**: proporțional pe orice mâner (și pe o latură: cealaltă axă crește la fel, simetric față de mijloc);
- **Ctrl** (`⌘` pe Mac): liber pe orice mâner (și pe un colț, fiecare axă cu tragerea ei);
- **Alt**: față de **ancoră** (implicit centrul cutiei): ancora rămâne pe loc, nu mânerul opus;
- tastele se pot ține împreună (Alt + Shift: proporțional față de ancoră; Alt + Ctrl: liber față de ancoră); cu Shift și
  Ctrl, câștigă Shift. Se pot apăsa și în timpul tragerii, cu mausul pe loc;
- **mânerul rotund de deasupra** rotește în jurul ancorei; cu Shift, în pași de 15°.

**Ancora** e punctul fix al transformărilor: rotirea e în jurul ei, Alt scalează față de ea, oglindirea și înclinarea o
folosesc. Pe pânză e ținta albastră, un cerc cu cruce. Pornește dintr-unul din cele 9 puncte ale cutiei (colțurile, mijloacele
laturilor, centrul), ales în **selectorul** de lângă unealtă și ținut în browser. O tragi cu mâna oriunde, și în afara cutiei:
se lipește de cele 9 puncte ale cutiei și de ținte (`Alt` inversează lipirea); **dublu clic** pe ea o întoarce în punctul
ales. Când ancora stă pe un mâner (un colț ales în selector), mânerul are întâietate, iar ancora o muți din selector. Merge cu
selecția când o muți sau o scalezi din alt mâner; după o rotire, o scalare cu Alt, o oglindire sau o înclinare în jurul ei,
rămâne pe loc. O selecție nouă o întoarce în punctul ales; ancora nu se salvează în proiect. În panoul de proprietăți, rândul
**Ancora transformării** îi arată locul, cu X / Y: scrise acolo, mută ancora, nu formele.

Lista **Ce ține fix Alt**, de lângă selector, ținută în browser: **Alt: ancora** (implicit) sau **Alt: centrul**: atunci Alt
scalează față de centrul cutiei, oriunde ar sta ancora, iar rotirea e și ea în jurul centrului (ancora rămâne pentru oglindire
și înclinare).

Cât tragi, forma se desenează punctat cum ar ieși, iar cotele legate de ea își arată măsura de atunci (**previzualizarea
vie**; se oprește din **Setări › Pânza**, și atunci se vede doar conturul cutiei). Eticheta de deasupra arată mărimea și ce
fac tastele (de exemplu „50 × 40 mm · pe o axă · față de latura
opusă”), iar un punct albastru arată ce rămâne pe loc. Mânerele se lipesc de ghidaje, foaie, celelalte forme și grilă, doar
pe axa pe care o scalează, cât e pornită lipirea (`Shift+L` o comută). Un **cerc** scalat pe o singură axă devine **elipsă**:
aceeași elipsă ca una desenată cu Elipsa, cu razele editabile în panou. Arcele unei căi (colțurile unui offset, arcele
importate) scalate pe o axă devin **curbe**, la cel mult 0,001 mm de arcul întins; eticheta spune „arcele devin curbe”, iar
`Ctrl+Z` le readuce.

**Colțurile rotunjite** ale unui dreptunghi urmează lista de lângă selectorul ancorei, ținută în browser:
- **Colțuri: rămân la întindere** (implicit): trasă pe o axă, raza rămâne aceeași, iar dreptunghiul rămâne dreptunghi,
  cu raza editabilă în panou; scalată proporțional, raza crește cu forma;
- **Colțuri: rămân mereu**: raza rămâne și la scalarea proporțională;
- **Colțuri: se scalează**: raza crește mereu cu forma; trasă pe o axă, colțurile devin sferturi de elipsă, din curbe (forma
  devine o cale).

Un colț care nu mai încape în latura scalată (de exemplu R 10 într-o latură de 15 mm) se refuză, cu motivul spus jos, în mijlocul
pânzei. O formă **rotită
oblic** (altfel decât cu 90°), trasă pe o axă, se scalează în axele foii prin geometrie, ca înclinarea: devine o cale (un
dreptunghi rotit iese un paralelogram), arcele devin curbe, iar locul și rotirea ei rămân; eticheta spune „formele rotite
oblic devin căi”. Rămâne refuzată, cu motivul, schimbarea unei piese folosite și de alte forme. În bara de jos, **rândul
tastelor** spune ce fac Shift, Ctrl și Alt cu Transformarea; tasta ținută se umple.

**Oglindirea** stă în extensia barei: **Oglindește orizontal** (`Shift+H`, stânga ↔ dreapta) și **Oglindește vertical**
(`Shift+V`, sus ↔ jos), față de ancoră (implicit centrul cutiei selecției). Se taie oglinda, cu același sens de tăiere.

**Înclină** (lângă oglindire, butonul cu un pătrat și paralelogramul lui) deschide un panou cu două unghiuri, în grade, între
−75° și 75° (gol = 0): **Orizontal** mută punctele spre dreapta cu cât sunt mai sus (un unghi negativ, spre stânga), apoi
**Vertical** le ridică cu cât sunt mai la dreapta, față de ancoră (implicit centrul cutiei selecției). Aria rămâne aceeași. Cât panoul e deschis,
cutia înclinată se vede pe pânză, punctat. Înclinarea intră exact în geometrie: liniile și curbele rămân linii și curbe, iar un
dreptunghi devine o cale (un paralelogram). O formă cu arce (un cerc, un dreptunghi cu colțuri rotunjite, o cale cu arce) se
înclină doar cu bifa **Arcele devin curbe (cercul devine elipsă)**, care apare în panou doar atunci: arcele devin curbe Bézier,
la cel mult 0,001 mm de arcul înclinat, iar cercul iese o elipsă (o cale). Fără bifă, panoul spune de ce nu, iar Înclină rămâne
inactiv: cercul rămâne cerc dacă nu ceri altfel. Bifa pornește scoasă la fiecare deschidere a panoului. Un singur pas de anulare.

**Copiază în rețea** (secțiunea Copiere din extensia barei, butonul cu patru pătrate) face copii ale selecției, într-un
singur pas de anulare. Copiile sunt piese independente (ca la Duplică): fiecare se poate schimba sau transforma separat.
- **Rânduri și coloane**: câte coloane și câte rânduri (cu originalul în colțul stânga-jos, cel mult 1000 de forme), și
  spațiul dintre copii pe fiecare direcție (mm, între cutiile lor). Copiile merg spre dreapta și în sus.
- **Pe cerc**: câte forme, cu originalul; unghiul (360°: cercul întreg, la pas egal; mai puțin: de la original până la
  ultima copie); centrul cercului (gol: centrul foii); **Rotește copiile** le rotește odată cu poziția, altfel doar le mută.
- **Pe curbă**: alege formele de copiat, apoi curba (o linie, o cale, un cerc, un dreptunghi), cu Shift + clic: curba e ultima
  formă aleasă. **Câte copii pe curbă** (1–1000) se așază la distanțe egale pe lungimea ei, cu centrul cutiei formelor pe
  curbă: pe o curbă deschisă, de la un capăt la celălalt; pe una închisă, de jur împrejur, de la primul ei vârf. **Rotește
  copiile după curbă** le întoarce după direcția curbei în fiecare loc (o formă desenată „spre dreapta” o urmează). **Față de
  curbă**: **Pe ea** (centrul pe curbă; o distanță îl mută spre stânga mersului curbei, una negativă spre dreapta), **La stânga**
  sau **La dreapta** (formele lângă curbă, de acea parte, privind în sensul ei, cu punctul cel mai apropiat la distanța scrisă:
  0 = tangente). Un dreptunghi sau un cerc desenat merge în sens trigonometric, deci „la stânga” e înăuntru. Originalele și
  curba rămân pe loc; curba nu se copiază. Curba trebuie să fie o singură formă (nu o piesă cu mai multe contururi).
- **Chenar**: un motiv repetat de jur împrejurul unui contur, ca rama unei plăcuțe sau bordura unui tablou. Alege întâi
  motivul de latură, apoi (opțional, cu Shift + clic) motivul de colț, iar la urmă conturul (un dreptunghi, un cerc, o cale
  închisă sau deschisă, o singură formă). Conturul se împarte în laturi la colțurile lui (unde se rupe cu peste **Colț peste**
  grade, implicit 30°). **Pe margini curbe**: **Îndoit** (implicit: motivul urmează curba, deci motivele vecine se ating mereu)
  sau **Rigid** (motivul doar se rotește). **Pe fiecare latură**: **Umplut exact** (implicit: cel mai apropiat număr întreg de
  motive, întinse sau strânse cu cel mult 50 % ca să umple latura), **Lățimea păstrată** (golul rămas se împarte egal) sau
  **Număr ales** (același pe toate laturile). **Partea**: **În afară**, **Înăuntru** sau **Pe contur**, cu **Depărtat de
  contur** în mm. Motivul de colț stă în fiecare colț; fără el, laturile se întâlnesc tăiate pe bisectoare. **Toleranța**
  (implicit 0,01 mm) e cât se pot abate curbele chenarului de forma exactă. Cât panoul e deschis, chenarul se vede pe pânză,
  punctat, iar panoul spune câte motive, laturi și colțuri ies, sau de ce nu se poate (o curbă mai strânsă decât motivul,
  motivele întinse peste 50 %, un vârf care ar lăsa un gol). **Fă chenarul** pune motivele într-o piesă nouă, grupată, fără
  operații, aleasă, într-un pas de anulare; motivele și conturul rămân.
- **Guilloche**: modelul de linii împletite de pe bancnote, diplome și cadrane, de gravat cu o freză în V. **Hipotrohoidă**
  (un cerc mic, de rază **r**, se rostogolește pe dinăuntrul unui cerc fix de rază **R**: o floare cu petale spre centru) sau
  **Epitrohoidă** (pe dinafară: bucle spre exterior); **d** e cât de departe de centrul cercului mic stă punctul urmărit.
  Curba se închide singură, după atâtea ture câte cer R și r (peste 500, refuz). **Straturi** (1–5) pune mai multe curbe, cu d
  crescut de la una la alta cu **pasul lui d**, ca să se împletească; **Rotirea** o întoarce. Fără formă aleasă, spirograful
  stă în centrul foii; cu o formă închisă aleasă, în centrul ei, și se decupează la ea (rămâne doar ce e înăuntru, în bucăți
  deschise). **Rozetă**: forma aleasă se repetă de **Copii** ori în jurul centrului ei (sau, cu o a doua formă închisă aleasă
  cu Shift + clic, în jurul centrului acesteia, decupată la ea), pe tot cercul sau pe **Unghiul** scris, micșorată treptat
  până la **Scala** ultimei copii și răsucită cu **Răsucirea** pe fiecare copie. **Toleranța** (implicit 0,01 mm) e cât se
  poate abate curba de cea exactă. Cât panoul e deschis, guilloche-ul se vede pe pânză, punctat, iar panoul spune câte căi
  ies; **Fă guilloche-ul** le pune într-o piesă nouă, grupată, fără operații, aleasă, într-un pas de anulare.

Cât panoul e deschis, copiile se văd pe pânză, punctat. Dacă rețeaua nu se poate face (valori greșite, nimic ales, proiectul
la plafon, copii prea departe), panoul spune de ce, iar Copiază rămâne inactiv. După copiere sunt alese originalul și copiile.

**Offset** (în extensia barei, lângă Copiere, butonul cu un pătrat într-un contur punctat) desenează un contur paralel cu
fiecare formă aleasă, la distanța scrisă (mm, între 0,01 și 1000), **spre exterior** sau **spre interior**. Conturul
vine din același motor ca tăierea, exact, din linii și arce. **Colțurile:**
- **Ca originalul** (implicit): un colț ascuțit rămâne ascuțit, cu laturile prelungite până se întâlnesc. Un colț mai ascuțit
  de ~11° rămâne rotunjit (altfel vârful ar fugi departe de formă), la fel unul care s-ar apropia de altă parte a formei.
- **Rotunjite**: fiecare colț se rotunjește cu raza egală cu distanța, în ambele sensuri. Pe un dreptunghi, și spre interior.
- **Ascuțite**: ca originalul, dar cu limita aleasă de tine (câmpul **Limita, × distanța**, între 1 și 100, implicit 4):
  un colț al cărui vârf ar ajunge mai departe de limită ori distanța se taie drept acolo, în loc să rămână rotunjit. Cu
  limita 4 se taie colțurile mai ascuțite de ~29°, ca în programele de desen vectorial.

**Căile deschise** (o linie, o cale desenată cu Pen sau importată) au rândul lor în panou, **Căile deschise**:
- **Bandă** (implicit): conturul închis din jurul căii, la distanța aleasă de ambele părți, cu capetele rotunde (ca urma
  unei freze de lățime dublă). Colțurile căii urmează alegerea de mai sus.
- **Stânga** / **Dreapta**: o cale paralelă, deschisă, pe stânga sau pe dreapta sensului în care a fost desenată calea.

Sensul (spre exterior / spre interior) contează doar pe formele închise. Banda nu se poate face când calea se apropie de ea
însăși mai mult decât dublul distanței (un U îngust, de exemplu): panoul spune de ce; încearcă o distanță mai mică sau o cale
paralelă. Curbele (cubicele) intră ca arce, la 0,001 mm, ca la tăiere. O cale care se atinge singură (sau are capetele în
același punct) oprește tot offsetul, și al formelor alese lângă ea: panoul o spune; scoate-o din selecție sau repar-o cu
Verifică vectorii.

Fiecare formă se decalează după interiorul ei (la o piesă cu mai multe contururi, fiecare contur separat), iar un contur care se rupe în bucăți dă mai multe forme. Formele noi sunt căi independente, cu operația lor
implicită, alese după Aplică; originalele rămân, iar totul e un singur pas de anulare.
- Cât panoul e deschis, contururile noi se văd pe pânză, punctat.
- Reliefurile și modelele 3D alese se sar (panoul spune câte); doar ele, offsetul n-are ce decala.
- Spre interior, o formă prea mică pentru distanța cerută oprește tot, cu motivul: nimic nu se face pe jumătate.

## Booleanul: unirea, scăderea, intersecția
%% capitol: boolean
%% acopera: vectori.boolean-uneste, vectori.boolean-scade, vectori.boolean-intersecteaza

Secțiunea Boolean din extensia barei lucrează pe **două sau mai multe forme închise** (cel mult 200), alese în ordine: întâi
una, apoi celelalte cu Shift + clic pe pânză. Rezultatul înlocuiește formele care au contat, într-un singur pas de anulare, și
rămâne ales.
- **Unește**: formele care se ating devin una (reuniunea lor). Un dreptunghi și un cerc cu centrul într-un colț al lui dau un
  singur contur, cu arcul cercului rămas în afară; patru bare puse în pătrat dau o ramă cu o gaură. O formă care nu atinge
  nicio alta (sau stă întreagă într-o gaură a ramei) rămâne cum era.
- **Scade**: din **prima** formă aleasă se scot **toate celelalte**. Cele dinăuntrul ei devin găuri, două care se suprapun
  devin o singură gaură, una care trece peste margine face o crestătură. O formă care n-o atinge pe prima rămâne cum era.
- **Intersectează**: rămâne doar partea comună tuturor formelor alese.

Contururile sunt cele pe care le-ar tăia freza, iar rezultatul e exact: liniile rămân linii, arcele rămân arce din aceleași
cercuri. O curbă (desenată cu Pen sau importată) intră ca arce, la toleranța proiectului (0,001 mm), ca la tăiere. Un rezultat
cu găuri rămâne o singură piesă: conturul cu profil exterior, găurile cu profil interior (ca la import). Dacă rezultatul are
mai multe bucăți separate, fiecare e o formă nouă.

Butoanele sunt active de la două forme alese. Calculul se face în fundal; dacă desenul se schimbă între timp, booleanul nu se
aplică și îți spune s-o iei de la capăt. Booleanul se refuză, cu motivul spus jos, în mijlocul pânzei, dacă o formă e deschisă
(o linie) sau are mai multe contururi (o piesă importată), dacă nicio formă nu le atinge pe celelalte (unirea și scăderea nu le-ar
schimba), dacă nu au nimic în comun (intersecția), dacă din prima nu rămâne nimic (scăderea) sau, rar, dacă rezultatul ar avea
o formă rămasă într-o gaură a ei (atunci fă-l în doi pași). Două rame unite, cu găurile suprapuse sau una în alta, dau găurile
lor comune, în orice ordine le-ai ales.

## Legarea căilor
%% capitol: legare
%% acopera: document.leaga-caile, editare.legare.optiuni

**Leagă căile** (butonul de lângă boolean, meniul de clic dreapta, `Ctrl+J`) face din căile deschise alese o singură cale,
într-un pas de anulare: liniile unui SVG scrise separat, un contur desenat din două căi cu Pen-ul, ce rămâne după Retează.
Formele închise și cele care nu sunt căi, printre cele alese, nu se ating.

- Capetele care se ating (la cel mult 0,01 mm) devin un nod: capătul căii care e mai devreme în proiect. Doar câte două capete
  într-un punct: trei capete (un T) rămân nelegate, iar mesajul spune câte.
- Când după lipire rămân exact două căi, cele mai apropiate capete ale lor se leagă cu o linie dreaptă, oricât de departe ar fi.
  Cu mai multe căi și goluri între ele, leagă-le câte două. O singură cale deschisă aleasă se închide cu o linie (deci `Ctrl+J`
  din nou, după o legare, o închide).
- O cale ale cărei capete se întâlnesc devine închisă; operația ei rămâne cea de dinainte (o gravare pe linie rămâne pe linie
  până o schimbi).
- Calea legată ia locul primei căi (aceeași piesă, același nume, același sens); celelalte pleacă.

Ce s-a legat (câte căi, câte închise) se spune câteva secunde jos, în mijlocul pânzei, cu **Anulează** alături. Legarea se
refuză, cu motivul spus în același loc, dacă nu e aleasă nicio cale deschisă, dacă golul e mai mare decât lasă
opțiunile, dacă **căile au operații diferite**, dacă o cale e într-o piesă cu mai multe forme și alta nu (degrupează întâi) sau
dacă piesa e pusă de mai multe ori.

**Opțiunile legării** (săgeata de lângă buton) se țin în browser, aceleași și în Verificarea vectorilor:

- **Lipește sub**: distanța sub care două capete devin un nod (implicit 0,01 mm);
- **Golul dintre două căi**: **Cu linie** (implicit), **Linie, până la** un gol dat (implicit 1 mm) sau **Doar lipire**;
- **Legătura peste gol**: **Linie** (implicit, dreaptă); **Curbă netedă**, tangentă la ambele capete; **Prelungire**: capetele
  merg pe direcția lor până se întâlnesc (un capăt pe o linie se mută pe ea, unul pe un arc sau pe o curbă primește o linie
  nouă); **Racordare**, un arc de raza dată (implicit 2 mm), tangent la capetele prelungite; **Teșitură**, o latură la distanța
  dată (implicit 2 mm) de colțul capetelor prelungite. Ultimele trei se refuză dacă capetele prelungite nu se întâlnesc în fața
  lor (paralele, sau întoarse) ori dacă racordarea sau teșitura nu încape în ele;
- **Capetele lipite**: **Pe capătul primei** (implicit: prima cale rămâne exactă) sau **La mijloc** (ambele capete se mută cu
  jumătate);
- **Operații diferite**: **Nu leagă** (implicit) sau **Ia operația primei căi**.

## Degruparea
%% capitol: degrupare
%% acopera: document.degrupeaza

Un import (SVG, DXF, PDF) e o singură piesă, cu toate contururile fișierului; la fel o formă cu găuri, făcută de boolean.
**Degrupează** (butonul de lângă boolean, meniul de clic dreapta, `Ctrl+Shift+G`) o desface: fiecare contur devine o piesă a
lui, care se alege, se mută, se scalează și se șterge singură. Desfacerea e pe un singur nivel: un subgrup (o literă cu golul
ei) rămâne întreg.

Fiecare parte stă exact unde era și își păstrează operația (latura, adâncimea, freza): **ce se taie rămâne același**. Ordinea
tăierii păstrează clasele (întâi interioarele, apoi liniile, la urmă exterioarele); o piesă cu mai multe operații pe aceleași
contururi (degroșare și finisare) le taie, după degrupare, contur cu contur. După degrupare, alese sunt toate părțile, iar un
singur `Ctrl+Z` le adună la loc.

Degruparea se refuză, cu motivul spus jos, în mijlocul pânzei (și la `Ctrl+Shift+G`), dacă un **V-carve** își sapă contururile împreună
(literele cu golurile lor: despărțite, golurile s-ar săpa și ele), dacă piesa e pusă de mai multe ori (întâi o desprinzi,
vezi [Piesele puse de mai multe ori](#piese-legate)) sau dacă nicio formă aleasă nu e un grup.

## Gruparea
%% capitol: grupare
%% acopera: document.grupeaza

**Grupează** (butonul de lângă Degrupează, meniul de clic dreapta, `Ctrl+G`) face din formele alese, cel puțin două, o singură
piesă: se alege, se mută, se rotește și se aliniază ca un bloc, deci formele ei nu se mai suprapun la aliniere. O piesă care era
deja un grup (un import, un text, o formă cu găuri) intră întreagă, ca un nivel al grupului nou; **Degrupează** desface doar
acel nivel.

Fiecare formă stă exact unde era și își păstrează operația (latura, adâncimea, freza): **ce se taie rămâne același**. Grupul ia
locul primei forme alese în ordinea tăierii; dacă între formele alese erau altele, ele se taie, în aceeași clasă, după grup.
Într-un grup, un text e doar vectori; după degrupare, se editează din nou. După grupare, ales e grupul, iar un singur `Ctrl+Z`
desface gruparea, cu fiecare formă la locul ei.

Două texte (sau forme) cu câte un **V-carve** cu aceleași valori se grupează: freza le sapă într-un singur drum, iar fiecare
literă iese la fel. Gruparea se refuză, cu motivul spus jos, în mijlocul pânzei (și la `Ctrl+G`), dacă e aleasă o singură formă, dacă două
forme cu același V-carve se ating sau se suprapun (grupate, s-ar săpa ca o singură regiune, iar suprapunerea ar rămâne nesăpată).
Cu o piesă pusă de mai multe ori printre cele alese, gruparea întreabă întâi: vezi [Piesele puse de mai multe
ori](#piese-legate).

## Meniul de clic dreapta
%% capitol: meniu
%% acopera: editare.meniu

Clicul dreapta pe pânză deschide **meniul de clic dreapta**, cu ce se poate face pe selecție: **Grupează** și **Degrupează**, apoi **Unește**,
**Scade** și **Intersectează** (booleanul), apoi **Duplică** și **Șterge selecția**, fiecare cu tasta lui. Pe o formă care nu e
aleasă, clicul dreapta o alege întâi; pe gol, selecția rămâne. Un rând e activ doar când se poate (booleanul, cu cel puțin două forme;
gruparea, cu cel puțin două; degruparea, cu un grup ales); un refuz își spune motivul în meniu. Cu mai multe foi, la capăt:
**Mută pe** fiecare altă foaie și **Mută pe o foaie nouă** (vezi [Foile](#foile)).

Meniul se deschide lângă clic și plutește peste bare și panouri, deci își arată toate rândurile; doar dacă e mai înalt decât
fereastra, derulează. Săgețile trec între rânduri, `Enter` rulează rândul, `Esc` închide meniul; se închide și la un clic în
afara lui, la rotiță sau după o comandă făcută. În vederea 3D, clicul dreapta nu deschide meniul.

## Nodurile
%% capitol: noduri
%% acopera: unealta.noduri

Unealta **Noduri** (`N`) arată nodurile (vârfurile) formei alese și le schimbă:
- **trage un nod** ca să-l muți; se lipește ca orice altceva (vezi Lipire în [Pânza](#panza)), iar punctele de control ale
  curbelor vecine se mută odată cu el;
- **dublu clic pe o latură** adaugă un nod acolo, fără să schimbe forma (o linie, un arc sau o curbă se împart exact);
- un **clic pe un nod** îl alege; **Delete** (sau Backspace) îl scoate, `Esc` îl lasă. Deocamdată se scot doar nodurile dintre
  două linii; o formă închisă păstrează cel puțin trei noduri. Un refuz (de pildă literele șablonului unor plăcuțe) se spune
  jos, iar nodul rămâne ales.

**Tipul nodului.** Un nod e un colț (pătrat pe pânză) sau face curbă (rotund), pe ambele părți sau doar pe o parte, ca în
unealta [Pen](#pen). Nodul ales își arată mânerele; butoanele din bara de sus, de lângă unelte, îi schimbă tipul:
- **Colț**: scoate mânerele (o curbă rămasă fără mânere redevine linie);
- **Curbă pe ambele părți**: pune mânerele pe aceeași dreaptă, pe bisectoarea direcțiilor din nod, și cu aceeași lungime
  (nodul devine neted): media celor două, lungimea celui care există, sau, fără niciunul, câte o treime din segmentul lui. Pe un
  nod cu mânerele despărțite, le unește din nou;
- **Curbă pe o parte**: păstrează mânerul de înainte (sau pune unul în prelungirea liniei care vine, ca linia să intre lin în
  curbă) și îl scoate pe celălalt; încă un clic trece curba pe cealaltă parte;
- **Desparte**: taie forma chiar în nodul ales, ca [foarfeca cuțitului](#cutit): o cale închisă se deschide acolo, una deschisă
  devine două forme (rămâne aleasă prima). Capătul unei căi deschise nu se desparte.
- **Leagă**: pe capătul unei căi deschise, tras peste capătul altei căi deschise (lipirea îl pune exact acolo), leagă cele două
  căi într-una, cu regulile și [opțiunile legării](#legare) (capetele le alegi tu, nu cele mai apropiate; aici nu se trag
  linii peste goluri). Tras peste începutul aceleiași căi, o închide. Când acolo se întâlnesc mai multe capete, butonul rămâne
  oprit: nu se știe cu care.

**Trage un mâner** ca să schimbi curba; pe un nod neted, mânerul de pe cealaltă parte se rotește odată cu el (își păstrează
lungimea). Cu `Alt`, mânerele se despart (nodul rămâne curbă pe ambele părți, dar cu un colț); pe mânerele despărțite, `Alt`
le unește din nou: celălalt devine oglinda celui tras, pe aceeași dreaptă și cu aceeași lungime. Capătul unei căi deschise are
o singură parte.

**Orice nod, din orice unealtă.** Un nod de pe un arc (cercul, colțurile rotunjite, rezultatele offsetului și ale booleanului) e
și el o curbă (rotund), iar mânerele lui sunt tangentele arcului. Când îi schimbi tipul sau îi tragi un mâner, arcul vecin
devine întâi curbe ale aceluiași cerc, cu noduri noi între ele (un semicerc de rază 15 devine 3 curbe), abătute de cerc cu cel
mult 0,001 mm, cât toleranța de tăiere: forma nu se schimbă până n-o schimbi tu.

Nodurile se editează pe o singură formă, a cărei piesă nu e folosită și de alte forme. La o piesă cu mai multe contururi (un
import, un boolean cu găuri), fiecare contur își arată nodurile și se editează separat. Un dreptunghi sau un cerc devine la
prima schimbare o **cale** cu același contur (colțurile rotunjite rămân arce), iar câmpurile lui din panou nu mai apar. Fiecare schimbare se poate anula cu `Ctrl+Z`.
Jos, un sfat spune ce se poate face sau de ce forma aleasă nu se poate edita. Când o cerere pe nod nu se poate face (un nod
prea puțin, capătul unei căi deschise), motivul se spune jos, în mijlocul pânzei.

## Alinierea
%% capitol: aliniere
%% acopera: editare.aliniere, editare.aliniere-bloc, document.muta-instantele, vectori.aliniaza-stanga, vectori.aliniaza-centru-x, vectori.aliniaza-dreapta, vectori.aliniaza-sus, vectori.aliniaza-centru-y, vectori.aliniaza-jos, vectori.aliniaza-centru-foaie, vectori.aliniaza-distribuie-x, vectori.aliniaza-distribuie-y

Secțiunea **Aliniere** din extensia barei e mereu acolo; butonul ei o strânge spre stânga și o deschide la loc. Butoanele
**aliniază** cutiile formelor alese:

| Butonul | Ce face |
|---|---|
| Aliniază la stânga / Aliniază la dreapta | marginile din stânga / din dreapta, pe aceeași linie |
| Aliniază centrele pe orizontală | centrele, pe aceeași verticală |
| Aliniază sus / Aliniază jos | marginile de sus / de jos, pe aceeași linie |
| Aliniază centrele pe verticală | centrele, pe aceeași orizontală |
| Centrează pe foaie | centrul formelor alese în centrul foii, pe ambele axe, într-un clic; mai multe forme se mută împreună, ca un bloc |
| Distribuie pe orizontală / Distribuie pe verticală | goluri egale între forme (cel puțin trei) |

Cu o singură formă aleasă, alinierea o pune față de foaie (de exemplu, „Aliniază la stânga” o duce la marginea din stânga a
foii). **Centrează pe foaie** lucrează mereu față de foaie: mută toate formele alese cu aceeași deplasare, deci așezarea
dintre ele rămâne, iar cutia lor comună ajunge în mijlocul foii. Mai multe forme se aleg cu dreptunghiul de selecție sau cu Shift + clic (vezi [Selecția și editarea](#selectie)).

Comutatorul **Ca bloc** (primul buton după cel care strânge secțiunea) mută formele alese împreună, față de foaie: cutia lor
comună se aliniază la marginea sau la mijlocul foii, iar așezarea dintre ele rămâne, deci nu ajung una peste alta. Fără el,
fiecare formă se aliniază la cutia comună și se pot suprapune. Comutatorul se ține în browser, ca Lipirea; distribuirea și
centrarea pe foaie lucrează la fel cu el sau fără. Ca niște forme să se miște mereu împreună, grupează-le (vezi
[Gruparea](#grupare)).
Fiecare aliniere se poate anula cu `Ctrl+Z`.

## Importul SVG, DXF, PDF, AI, EPS, WMF și al imaginilor
%% capitol: import
%% acopera: import.svg, document.importa

Butonul **Importă** din bara de sus (primul dintre fișiere, lângă **Exportă**; în sfat și în paletă, numele lui întreg:
**Importă SVG / DXF / PDF / AI / EPS / WMF / imagine**) deschide fereastra de fișiere (poți alege mai multe). Sau tragi fișierele direct pe pânză: fiecare cade cu
centrul unde îl lași.

Pentru fiecare fișier se deschide o fereastră care arată mărimea desenului și cum se va tăia:
- **contururile închise**: cele din afară pe exterior, găurile din ele pe interior (după imbricare);
- **căile deschise**: pe linie, un canal de cel mult 1 mm (jumătate din foaie, dacă e mai subțire), într-o trecere; grosimea
  liniei din fișier nu contează, canalul are diametrul frezei;
- la un SVG, **cât înseamnă un px**: 1/96 țol (standardul CSS, Inkscape) sau 1/72 țol (Illustrator); un fișier scris de
  Illustrator e recunoscut;
- la un DXF, **unitățile**: cele declarate de fișier se folosesc ca atare; unul care nu le declară (de exemplu un R12) se
  citește în mm, iar fereastra te lasă să alegi mm, cm, m, țol sau picior (mărimea desenului se schimbă pe loc);
- la un WMF fără antet placeable, **unitatea**: 1/96 țol (px, ca LibreOffice), 1/1440 țol (twip), 0,01 mm, 0,1 mm sau mm
  (vezi mai jos);
- la un PDF cu mai multe pagini, **pagina** de importat (vezi mai jos);
- la un SVG și la un PDF cu căi deschise, bifa **Leagă capetele căilor** (oprită implicit: fișierul spune ce e; ținută pentru
  importurile următoare): căile deschise ale căror capete se ating (la cel mult 0,01 mm; la PDF, doar pe același strat) devin
  o cale, ca la [Legarea căilor](#legare), doar prin lipire; una care se întoarce în ea însăși intră închisă, deci pe
  exterior sau pe interior, nu pe linie; unde se întâlnesc trei capete (un T), nu se leagă; golurile mai mari rămân.
  Fereastra spune câte căi s-au legat;
- la o imagine, **trasarea**: cum devine desenul din pixeli contururi (vezi mai jos); cu **Relief**, sus în fereastră, din
  imagine se face un relief (vezi [Relieful din imagine](#relief));
- ce nu se importă sau se citește altfel, cu numărul lor (la un SVG: textele, clonele `<use>`, imaginile, formele ascunse).

**Importă** pune desenul pe foaie ca o singură formă, selectată; **Sari peste** trece la fișierul următor, **Renunță** și
**Renunță la toate** închid fereastra. Se importă fișierele SVG, DXF, PDF, AI, EPS și WMF, precum și imaginile PNG, JPEG,
WebP, GIF, BMP și TIFF, de cel mult 16 MB, nearhivate (nu `.svgz`). Textul trebuie transformat în contururi în programul de desen înainte de
export.

Un **DXF** se citește așa:
- DXF-ul text (ASCII), de la R12 la cele noi; unul binar e refuzat (salvează-l ca ASCII);
- desenul ajunge pe foaie unde e în fișier: originea DXF-ului e colțul foii (lăsat pe pânză, cade unde îl lași);
- fiecare formă își păstrează numele stratului;
- liniile, arcele, cercurile, poliliniile cu arce, elipsele și curbele (spline) intră exact: cercul rămâne cerc, curbele devin
  curbe Bézier; blocurile se desfac, cu scara, rotirea și matricea lor;
- bucățile deschise de pe același strat care se ating (capetele la cel mult 0,01 mm) se leagă: patru linii care fac un
  dreptunghi devin un contur închis; unde se întâlnesc trei capete (un T), nu se leagă;
- se sar, numărate: textele, hașurile, cotele, punctele, entitățile 3D, imaginile, straturile oprite sau înghețate și spațiul
  hârtiei (layout-urile).

Un **PDF** se citește așa (un **AI** salvat de Illustrator 9 sau mai nou e tot un PDF și se citește la fel):
- se importă o singură pagină: fereastra o citește pe prima, iar la un fișier cu mai multe pagini alegi alta din lista
  **Pagina**, și după un refuz (o copertă doar cu text n-are nimic de importat);
- desenul ajunge pe foaie unde era pe pagină: colțul stânga-jos al paginii afișate (cu decuparea și rotirea ei) e colțul
  foii;
- liniile și curbele intră exact, la scara 1:1 (curbele rămân curbe Bézier); o formă umplută după regula nonzero se
  redesenează ca la SVG;
- fiecare formă își păstrează numele stratului (OCG), dacă fișierul are straturi; formele de pe straturile oprite se sar;
- se sar, numărate: textele, imaginile și umbririle (gradientele); măștile de tăiere nu se aplică (ce decupează se importă
  întreg);
- o **pagină scanată** (fără vectori, cu o imagine: de la scanerul de birou sau de la o aplicație de telefon) se
  **trasează** singură, ca o imagine (mai jos), la mărimea de pe hârtie; la o pagină cu vectori și cu imagini, butonul
  **Trasează imaginea paginii** trasează imaginea cea mai mare în locul vectorilor, iar **Vectorii paginii** te întoarce;
- un fișier protejat (cu parolă sau cu restricții de editare) e refuzat: salvează o copie fără protecție. Un AI salvat fără
  „Create PDF Compatible File” arată doar o notă de text, iar fereastra îți spune s-o bifezi.

Un **EPS** (și un **AI** de dinainte de Illustrator 9, care e PostScript, nu PDF) se citește așa; dacă e AI sau EPS, decide
începutul fișierului, nu extensia:
- desenul ajunge pe foaie unde e în fișier: originea PostScript e colțul foii, la scara 1:1 (un EPS binar, cu
  previzualizarea lui, se citește la fel);
- liniile și curbele intră exact, cu transformările lor (mutare, scară, rotire, înclinare); o formă umplută după regula
  nonzero se redesenează ca la SVG;
- la un AI, fiecare formă își păstrează numele stratului; formele de pe straturile ascunse se sar;
- se sar, numărate: textele, imaginile și umbririle; măștile de tăiere nu se aplică;
- cititorul e limitat: citește desenele scrise pas cu pas, cu procedurile lor simple. Un fișier care folosește bucle sau
  condiții (de exemplu un EPS din CorelDRAW), un operator pe care cititorul nu-l are (de exemplu `arc`) sau un EPS salvat de
  Illustrator 9 ori mai nou e refuzat, iar fereastra spune de ce: salvează-l ca PDF, SVG sau AI compatibil PDF.

Un **WMF** (metafișierul Windows: clipartul vechi, exporturile din CorelDRAW, Office sau AutoCAD) se citește așa:
- cu antetul placeable (aproape orice WMF de pe disc), desenul ajunge pe foaie unde e în cadrul lui: colțul stânga-jos al
  cadrului e colțul foii, iar mărimea vine din antet (unitățile pe țol, arătate în fereastră);
- fără antet, fișierul nu-și spune mărimea: fereastra te lasă să alegi unitatea (implicit 1/96 țol, cum îl arată LibreOffice),
  iar desenul vine în colțul foii; un fișier desenat într-un mod metric (de exemplu în 0,01 mm) își spune singur unitățile;
- poliliniile, poligoanele (și cele cu mai multe contururi), dreptunghiurile, dreptunghiurile rotunjite, elipsele, arcele
  (și cele închise cu o coardă sau cu două raze) și liniile trase din punct în punct intră cum le desenează Windows, cu
  fereastra, vizorul și modul de mapare ale fișierului: cercul rămâne cerc, elipsele devin curbe Bézier;
- o formă umplută după regula „winding” se redesenează ca la SVG; una nevăzută (fără contur și fără umplere) se sare;
- se sar, numărate: textele, imaginile și operațiile raster, regiunile pictate, înregistrările necunoscute; decupajele nu
  se aplică;
- un WMF nu are curbe Bézier: un cerc desenat liber de un program ajunge un poligon, și așa se importă;
- un EMF (metafișierul pe 32 de biți) e refuzat: salvează-l ca WMF, SVG sau PDF.

O **imagine** (PNG, JPEG, WebP, GIF, BMP sau TIFF: un logo, un desen scanat, o semnătură) se **trasează**: aplicația găsește
marginea desenului și o scrie ca vectori, în alb-negru. Fereastra ține cât ecranul și nu se derulează ea: reglajele stau în
stânga (coloana lor se derulează singură), previzualizarea în dreapta (crește cu fereastra), iar jos, mereu la vedere,
raportul pe scurt și butoanele. Sus stau **Sursa** și **Rezultatul**; restul reglajelor stau în patru grupuri, în ordinea
lucrului: **Imaginea** (lumina, foaia, scanarea, marginea), **Trasarea** (pragul sau culorile, opțiunile liniilor
mediane), **Curățarea** (netezimea, petele, golurile) și **Mărimea**. Un clic pe titlul unui grup îl deschide sau îl
strânge; strâns, titlul arată pe scurt ce e ales (de exemplu „Echilibrat · pete sub 0,3 mm · goluri sub 0,3 mm”). La
prima deschidere, Imaginea și Curățarea stau strânse; fereastra ține minte, în browser, ce grupuri ai deschis. Bifa
**Simplu**, sub grupuri, ascunde de tot Imaginea și Curățarea (valorile lor rămân cum sunt). Reglajele:
- **Sursa**: ce e desen. **Aleasă singură** ia **Transparența** la o imagine cu fundal transparent (desenul e tot ce nu e
  transparent, oricare i-ar fi culoarea) și **Luminozitatea** la una opacă (fundalul are culoarea marginii imaginii);
  rândul de sub listă spune ce a ales;
- **Rezultatul**: **Contururi** (marginea desenului) sau **Linii mediane** (mijlocul fiecărei trăsături, tăiat pe linie:
  vezi mai jos; pe Culorile, ale fiecărei culori);
- **Pragul**: unde se desparte desenul de fundal. **Automat** îl alege din imagine, între cele două tonuri ale ei; fără el,
  glisorul îl mută;
- **Inversează**: fundalul devine desen și invers (de exemplu, la un text alb pe o placă neagră);
- **Lumina** (la Luminozitatea; la Culorile, mai jos): **Uniformă** (implicit) ia un singur prag pe toată imaginea,
  pentru o scanare curată sau un logo; **Neuniformă** raportează hârtia la o suprafață netedă potrivită pe ea, pentru o
  poză luminată dintr-o parte, cu colțurile întunecate sau cu pete pline; **Cu umbre** o raportează la fundalul din
  jurul fiecărui punct, pentru umbra telefonului sau a mâinii (o pată plină mai lată decât o douăsprezecime din imagine
  iese golită: atunci, Neuniformă). La amândouă, desenul e ce iese din hârtie, oricum ar fi marginea imaginii (o foaie
  pozată pe masă); dacă iese totuși întors, **Inversează**. Când hârtia variază mult la Uniformă, raportul îți propune
  Neuniformă;
- **Netezimea**: **Fidel** urmează marginea de aproape și păstrează colțurile mici, **Echilibrat** netezește treptele
  pixelilor, **Neted** rotunjește colțurile mici și dă mai puține noduri;
- **Ignoră petele sub** și **Umple golurile sub** (în mm, cu pixelii alături): petele de desen și golurile din el mai mici de
  atât dispar (praful unei scanări, zgomotul unei fotografii); o formă lipită de marginea imaginii rămâne;
- **Ignoră ce atinge marginea**: o bucată de desen lipită de marginea imaginii (sau a zonei) se șterge, oricât de mare: masa
  din jurul unei foi pozate, o literă tăiată de zonă; raportul le numără. Merge și pe culori;
- **Îndreaptă foaia** (pe o imagine opacă; implicit oprită): pentru o foaie pozată oblic, pe o masă mai închisă decât ea.
  Aplicația îi găsește singură colțurile și o face dreptunghi; de aici încolo, imaginea trasată e foaia îndreptată (zona,
  lumina, pragul și culorile lucrează pe ea). **Formatul** îi dă mărimea: **A4** (implicit), **A5**, **A3**, **Letter** sau
  **Alt format** (lățimea și înălțimea foii, în mm), culcat sau în picioare după poză; atunci desenul are mărimea lui
  adevărată. **Din poză** ia proporțiile foii din perspectivă, iar mărimea vine ca fără foaie (DPI-ul, 96 px pe țol sau
  Lățimea); când poza nu le fixează bine (înclinată doar într-o parte, sau mică), raportul spune că sunt nesigure. Raportul
  arată formatul, de unde vin colțurile și proporțiile din poză, spune când nu se potrivesc cu formatul și, fără îndreptare,
  ți-o propune când vede o foaie oblică. Dacă foaia nu se găsește (un scan, o foaie pe o masă albă), colțurile stau lângă
  marginile pozei: mută-le cu butonul **Colțurile**;
- **Îndreaptă scanarea** (pe o imagine opacă; implicit oprită): pentru o scanare strâmbă (foaia pusă oblic pe geamul
  scanerului sau trasă strâmb de alimentator). Aplicația găsește unghiul din liniile, rândurile de text și marginile
  formelor desenului (până la 10° într-o parte și în alta) și rotește imaginea înapoi, pe o pânză mărită cât să nu se piardă
  nimic; colțurile noi iau culoarea hârtiei, iar cu **Ignoră ce atinge marginea**, ce atingea marginea scanării o atinge și
  pe cea nouă. Mărimea pixelului nu se schimbă. **Unghiul (°)** arată unghiul găsit; scrie altul dacă vrei (pozitiv:
  desenul e rotit în sens invers acelor de ceasornic; cel mult 45°), iar gol îl caută din nou. Raportul spune cu cât s-a
  îndreptat și de unde vine unghiul; fără îndreptare, ți-o propune când scanarea pare rotită cu cel puțin 0,1°. Un desen
  fără linii drepte (cercuri, o schiță) n-are un unghi sigur: raportul îți cere să-l scrii. Cu **Îndreaptă foaia** bifată,
  se îndreaptă desenul de pe foaia îndreptată; zona se trage pe imaginea îndreptată;
- **Mărimea**: **Scrii mărimea** **Desenului** (implicit) sau a **Imaginii**. La desen, **Lățimea desenului** și
  **Înălțimea desenului** (în mm) sunt ale cutiei vectorilor și sunt legate: scrii una, cealaltă urmează, fiindcă desenul nu
  se întinde; goale, arată mărimea de acum. **Când schimbi setările, rămâne**: **Mărimea scrisă** (implicit: după alt prag
  sau altă curățare, desenul rămâne cât ai scris, cu încă o trasare dacă trebuie) sau **Scara** (scara din clipa în care ai
  scris; desenul se poate schimba cu fracțiuni de mm, iar câmpurile arată mărimea nouă). La imagine, **Lățimea imaginii
  (mm)** e a imaginii întregi (sau a zonei). Fără nicio mărime scrisă, ea vine din formatul foii îndreptate, din DPI-ul scris
  în fișier, iar fără ele din 96 px pe țol, ca la un SVG; rândul de sub ea arată înălțimea, mărimea pixelului și de unde
  vine scara. Pe previzualizare, un chenar punctat arată cutia desenului, cu mărimea ei.

Previzualizarea arată **Imaginea**, **Vectorii** sau **Amândouă** (cu **Estompează imaginea**, ca vectorii să se vadă peste
ea); rotița mărește în jurul mausului, tragerea mută imaginea, **Mărește** și **Micșorează** fac la fel din butoane, iar
**Încadrează** arată toată imaginea. **Zona** alege doar o parte din ea: cât e apăsat butonul, tragerea pe previzualizare
desenează dreptunghiul, îl mută sau îl întinde de laturi și colțuri (Shift + tragere îl desenează și fără buton), iar
**Toată imaginea** îl scoate. Se trasează doar zona, ca și cum ar fi imaginea: pragul automat și lumina nu mai văd ce e în
afara ei, colțul ei stânga-jos ajunge în colțul foii, iar **Lățimea imaginii** e a ei. Cu foaia îndreptată, previzualizarea arată
foaia îndreptată, cu vectorii; **Colțurile** arată poza, cu marginea foii și patru mânere pe care le tragi pe colțurile ei
(Zona și Colțurile nu stau apăsate împreună), iar **Găsește singur** le caută din nou; colțuri noi sau alt format scot
zona. Jos, raportul pe scurt: câte contururi (sau linii mediane), **Desenul** (mărimea lui, cu virgula zecimală) și
abaterea. Sub el, sugestiile, fiecare cu butonul ei: **Aplică „Neuniformă”** (hârtia luminată inegal), **Îndreaptă foaia**
(o foaie pozată oblic), **Îndreaptă scanarea** (o scanare rotită), **Treci pe Contururi** (punctele fără linie mediană);
butonul schimbă reglajul și deschide grupul lui, iar titlul grupului Imaginea are un punct cât e o sugestie pentru el.
**Detalii** (ținute deschise, dacă le deschizi) arată restul: **abaterea maximă** a vectorilor față de marginea din
imagine (în mm și în pixeli, măsurată pe fiecare contur), mărimea imaginii, câte pete și goluri s-au curățat, dacă
marginile erau dure (fără nuanțe: atunci treptele pixelilor se netezesc), contururile pe laturi și ce s-a sărit. Fiecare
schimbare trasează imaginea din nou, deoparte: fereastra rămâne vie, iar o schimbare nouă o oprește pe cea începută.

Cu **Sursa: Culorile**, imaginea se trasează pe culori: fiecare culoare devine o formă a ei, iar două culori vecine au
exact aceeași margine (fără fâșie și fără suprapunere între ele), ca să le poți săpa la adâncimi diferite sau să le
incrustezi. Pragul și **Inversează** se ascund; restul reglajelor rămân. **Lumina** (pe o imagine opacă) raportează fiecare
canal al culorii la hârtie: cu **Neuniformă**, hârtia devine albă peste tot, iar paleta arată culorile desenului, oricare ar
fi lumina sau dominanta pozei (și creta colorată pe tablă); **Cu umbre** repară și umbra telefonului pe un desen cu linii,
dar golește formele pline mai late decât o douăsprezecime din imagine (atunci, Neuniformă). O umbră tare peste forme pline
n-o repară niciuna. Apoi:
- **Numărul culorilor**: **Automat** găsește singur culorile deosebite ale imaginii (umbrirea unei suprafețe rămâne o
  singură culoare, iar o culoare mică dar clară, ca o linie subțire, rămâne a ei); fără el, glisorul alege de la 2 la 16.
  Un număr nou face culorile din nou, fără legăturile și bifele de dinainte;
- **pastilele**: fiecare culoare, cu cât din desen are și bifa **Se trasează**. La o imagine opacă, culoarea marginii e
  **fundalul**, nebifată (o poți bifa); la una transparentă, transparentul nu e o culoare;
- **legarea**: trage o pastilă peste alta și cele două devin o singură culoare (de exemplu, umbra unei litere și litera);
  **Leagă de…** face același lucru de la tastatură, iar pastila legată are **Dezleagă**;
- mausul pe o pastilă îi arată regiunea în previzualizare; **Imaginea** e aici imaginea pictată în culorile găsite.

**Importă** pune câte o formă pe culoare bifată, toate aliniate ca în imagine, într-un singur pas (un Ctrl+Z le scoate pe
toate); numele fiecăreia are culoarea ei (de exemplu „logo #0c619c”). Rolul fiecăreia (buzunar, V-carve, incrustație) îl
alegi apoi din panou.

Cu **Rezultatul: Linii mediane**, fiecare trăsătură devine linia ei de mijloc, nu conturul: un scris de mână, o semnătură,
un desen cu linii. O linie se termină în centrul capătului rotund al trăsăturii (acolo se oprește o freză cât trăsătura);
unde se întâlnesc trăsături, liniile se întâlnesc într-un punct, iar cele care se continuă (bara unui T, un X, o buclă care
se încrucișează) rămân o singură linie; un O sau un inel devine o buclă. O pată plină dă linia ei de mijloc (un dreptunghi
lung, o linie; un disc, doar un punct): punctele, adică trăsăturile mai scurte decât grosimea lor, nu au linie, iar raportul
le numără. Raportul spune și **grosimea obișnuită a trăsăturilor**, în mm, iar dacă foaia are o singură freză, cum stă ea
față de trăsătură: mai lată (gravura ar mânca din jur), mai îngustă (ar ieși mai subțire) sau cât ea. **Arată grosimea**
desenează, sub linii, banda pe care ar tăia-o o freză cât trăsătura. **Importă** pune liniile într-o formă, toate tăiate
pe linie (și buclele), ca liniile deschise ale unui SVG.

Sub **Rezultatul: Linii mediane** stau opțiunile lor:
- **Capetele:** **Centrul capătului** (implicit) sau **Vârful trăsăturii**: linia merge până la marginea trăsăturii, pentru o
  freză în V care trebuie să ajungă până în vârf;
- **Părțile late:** **Linii mediane** (implicit: o pată plină dă linia ei de mijloc) sau **Contururi**: părțile mai late
  decât pragul rămân contururi închise, tăiate pe exterior (golurile lor pe interior), iar liniile care ajung la ele se
  opresc pe conturul lor, fără punte; **Mai late de**: **Automat** (de două ori grosimea obișnuită) sau o valoare în mm;
- **Arată părțile late** (pornită implicit): previzualizarea le colorează, iar raportul spune câte sunt și ce parte din
  cerneală, ca să vezi că desenul are părți pline înainte să imporți;
- **Buclele:** **Pe linie** (implicit) sau **Vectori închiși**: un O sau un inel devine un contur închis, tăiat pe exterior,
  iar o buclă aflată în alta, pe interior.

Pe **Culorile**, cu **Rezultatul: Linii mediane**, fiecare culoare bifată își are liniile ei mediane (culorile legate,
împreună), cu aceleași opțiuni pentru toate: o schemă, un desen cu carioci. Pragul automat al părților late vine din
grosimea obișnuită a desenului întreg, deci o culoare plină (un fond, o pată) iese „lată”. **Leagă peste alte culori**
(bifată implicit): o linie întreruptă de o culoare desenată peste ea (o încrucișare) continuă peste ea, într-o singură
cale: două capete ale aceleiași culori, față în față, la cel mult trei grosimi ale ei, cu drumul dintre ele peste altă
culoare (nu peste hârtie); raportul numără legăturile. Fiecare pastilă spune grosimea trăsăturilor culorii ei și, dacă
foaia are o singură freză, cum stă ea față de trăsătură; **Arată grosimea** desenează banda fiecărei culori cu grosimea
ei. **Importă** pune câte o formă pe culoare, cu liniile ei tăiate pe linie.

**Rezultatul fiecărei culori:** sub „Se trasează”, fiecare pastilă are lista ei: **Ca Rezultatul** (implicit: felul ales
sus), **Contururi** sau **Linii mediane**. Așa, un logo cu forme pline într-o culoare și linii în alta iese dintr-o
singură trasare: formele pline pe contururi (de buzunărit sau de incrustat), liniile pe linii mediane (tăiate pe linie).
O culoare legată ia felul primei. Opțiunile liniilor mediane apar cât măcar o culoare e pe linii și sunt comune lor;
pragul automat al părților late vine atunci doar din grosimea lor, iar legarea trece și peste culorile pe contururi. Un
număr nou de culori șterge alegerile, ca pe bife și pe legături. **Importă** pune câte o formă pe culoare, fiecare cu
felul ei.

Desenul trasat intră ca o formă, cu imaginea drept pagină (sau zona): colțul stânga-jos al imaginii e colțul foii.
Contururile din afară se taie pe exterior, golurile pe interior, după sensul fiecărui contur. Deocamdată:
- imaginea însăși poate rămâne pe foaie, sub desen, ca ajutor: vezi [Imaginile pe foaie](#imagini-foaie);
- o imagine de peste 16 megapixeli se micșorează întâi (raportul o spune); una cu peste 20 000 de contururi e refuzată, cu
  numărul lor, la fel ca o trasare de peste 30 de secunde: mărește **Ignoră petele sub** sau mută pragul;
- o fotografie se citește întoarsă cum o arată telefonul (orientarea din fișier);
- TIFF-ul (al scanerelor, al faxurilor, al programelor de CAD) îl citește aplicația singură: necomprimat, LZW, Deflate,
  PackBits sau CCITT (G3, G4: scanările alb-negru), cu DPI-ul lui; la unul cu mai multe pagini, fereastra îți dă alegerea
  paginii, ca la PDF. Un TIFF cu JPEG în el (sau BigTIFF, culori în virgulă mobilă, YCbCr, CIELab) e refuzat, cu numele a
  ce nu citește: salvează-l atunci ca PNG. Imaginile din SVG-uri se sar, ca până acum;
- imaginea unui PDF scanat (JPEG, CCITT G3 / G4 sau necomprimată) se trasează la DPI-ul ei de pe pagină, întoarsă cum o
  arată pagina; una JBIG2 sau JPEG 2000 e refuzată, cu numele ei: salvează atunci pagina ca PNG.

## Imaginile pe foaie
%% capitol: imagini-foaie
%% acopera: foaie.imagini

O imagine (o poză, o scanare, o schiță făcută de mână) poate rămâne pe foaie, sub desen, estompată: un ajutor de desen,
pe care îl urmărești cu uneltele de desen ori îl compari cu vectorii trasați din el. Nu se taie și nu se exportă.

**Cum o pui:** din „Importă…”, în fereastra trasării:
- bifa **Păstrează imaginea pe foaie** (implicit oprită; alegerea se ține minte până reîncarci pagina): **Importă** pune
  vectorii și, sub ei, imaginea, exact una peste alta, într-un singur pas de anulare;
- butonul **Doar imaginea** o pune fără vectori; merge și când trasarea nu iese (o poză cu prea multe contururi). Lăsată
  pe planșă, imaginea are centrul în punctul lăsat.

Pe foaie ajunge imaginea din fereastră: cu foaia sau scanarea îndreptată, dacă le-ai bifat, la scara din fereastră (DPI-ul,
lățimea, formatul foii), iar una de peste 16 megapixeli, micșorată. Stă sub desen cu opacitatea de 40 %.

**Imaginile foii:** cu nimic selectat, panoul Proprietăți are, sub câmpurile foii, lista **Imaginile foii**. Fiecare imagine
are miniatura și numele ei, ochiul (vizibilă sau ascunsă), lacătul (fixată sau desfăcută), coșul (o scoate de pe foaie) și
**Opacitatea**, în procente (1–100). Fiecare schimbare e un pas de anulare.

**Fixată** (implicit), imaginea nu se alege: clicurile ajung la desen, iar uneltele desenează peste ea. **Desfăcută**
(lacătul deschis), cu unealta Selecție sau Transformare, are un contur punctat și mânere:
- o tragi de interior ca s-o muți;
- de un colț ca s-o scalezi, proporțional, cu colțul opus pe loc;
- de mânerul de deasupra ca s-o rotești (cu Shift, din 15 în 15°).

Pe o linie a desenului, clicul rămâne al formei; înăuntrul formelor, al imaginii. Escape renunță la o tragere.

**Calibrează** (sub opacitate) aduce imaginea la mărimea adevărată, după o lungime cunoscută din ea (o riglă pozată, o
cotă): clic pe imagine pe primul capăt, apoi pe al doilea (cu Shift, pe orizontala sau verticala imaginii). Capetele se
pot trage apoi unde trebuie, iar banda de sus arată distanța de acum. Scrie **Distanța adevărată (mm)** și apasă
**Aplică** (ori Enter): imaginea se scalează la fel pe ambele laturi, în jurul primului capăt, care rămâne pe loc, într-un
pas de anulare. Escape ori **Renunță** ies fără nimic schimbat.

**Trasează…** trasează din imaginea de pe foaie: trage peste ea zona de trasat (pe o imagine rotită, dreptunghiul se
rotește cu ea), ori alege **Toată imaginea** (ori Enter). Se deschide fereastra trasării, cu imaginea și zona aleasă
(zona se poate schimba și acolo), iar **Importă** pune vectorii exact peste imagine: la scara, locul și rotirea ei, într-un
pas de anulare. Aici fereastra n-are Mărimea (scara e a imaginii) și nu îndreaptă foaia sau scanarea: pentru asta, pune
imaginea din nou, îndreptată, din „Importă…”. Ambele butoane merg doar pe o imagine vizibilă, citită în browser.

Raportul foilor (din fereastra exportului) spune, la fiecare foaie, numele imaginilor ei.

Imaginile se țin în browser, lângă proiect, nu în document: pe alt calculator ori în alt browser, foaia arată doar locul
lor, punctat, iar lista spune că lipsesc. O imagine pe care n-o mai folosește nicio versiune păstrată a proiectului se
șterge la o pornire, după cel puțin o zi. Pe telefon, imaginile se văd, dar nu se pun și nu se schimbă.

## Modelul 3D
%% capitol: model3d
%% acopera: document.taie-felii

Un **model 3D** (o rețea de triunghiuri, din fișiere **STL**, binare sau text, **OBJ**, **3MF**, **3DS**, **VRML** 2.0 sau **DXF** 3D) devine o formă 3D a
piesei, văzută de sus.
Pe planșă se vede umbrit, sub vectori, cu chenarul lui; se alege, se mută, se rotește și se oglindește ca orice formă.
Se taie ca un relief: în secțiunea **Tăierea**, rolul **Relief 3D** (degroșarea, apoi finisarea), ca la un
relief, sau doar finisarea.
Freza urmează câmpul modelului (cel mai înalt punct al rețelei în fiecare celulă a preciziei), deci nu intră niciodată în
model; cu vârful lui la fața plăcii, dacă nu scrii planul zero. Rândurile lor din fereastra exportului sunt cele ale
reliefului.

**Cum îl deschizi:** din „Importă…”, alege un fișier `.stl`, `.obj`, `.3mf`, `.3ds` sau `.wrl` (și `.wrz`, comprimat). Un `.dxf` se deschide întâi ca vectori; dacă are fețe 3D (`3DFACE`, polilinii
  polyface sau mesh), fereastra vectorilor are **Deschide ca model 3D**, iar unitatea vine din fișier, dacă o scrie. Fereastra **Model 3D** are, în stânga:
- **Unitatea fișierului**: mm (implicit), inch, cm sau m. STL-ul, OBJ-ul și 3DS-ul nu își spun unitatea, iar VRML-ul spune metri, dar e scris des în milimetri: alege-o după programul
  care l-a scris. Alegerea se ține minte până reîncarci pagina. Un 3MF își scrie unitatea: modelul se citește în mm, iar
  alegerea e oprită;
- **Fața de sus**: care parte a modelului ajunge sus (Sus, Jos, Față, Spate, Stânga, Dreapta), cu **Rotește 90°** în jurul
  verticalei, și **Oglindește pe X** / **pe Y**;
- **Mărimea (%)**: modelul mărit sau micșorat la fel pe toate axele;
- **Precizia (celula)**: latura pătratelor pe care modelul se citește de sus. Aleasă singură din mărime (latura mare /
  4000, cel puțin 0,05 mm, rotunjită la 0,05, 0,1, 0,2, 0,25, 0,5 …), se poate scrie de mână. Lângă ea, cât material lasă
  în plus pe o pantă de 30° (niciodată mai puțin decât modelul).

În dreapta, modelul văzut de sus, umbrit; dedesubt triunghiurile (și câte s-au scos, fără arie sau cu numere stricate),
ce s-a sărit (liniile și punctele unui OBJ, suporturile unui 3MF, luminile și camerele unui 3DS, cutiile, sferele și liniile unui VRML), mărimea așezată și câmpul (celulele). Dintr-un OBJ se
citește doar geometria (fețele cu mai mult de trei vârfuri se împart în triunghiuri); dintr-un 3MF, obiectele construcției,
cu componentele și mutările lor, și cele din alte fișiere ale arhivei (ca la Bambu Studio și OrcaSlicer). Formatul se
recunoaște după conținut, nu doar după nume: un 3MF salvat ca `.stl` se citește tot ca 3MF. Culorile, materialele și
texturile se sar. Un fișier care nu se poate citi, unul fără
niciun triunghi cu arie sau unul peste 5 000 000 de triunghiuri (300 MB) e refuzat, cu motivul.

**Importă** pune piesa pe planșă, într-un pas de anulare. Cu piesa aleasă, panoul **Proprietăți** are secțiunea **Modelul
3D**: fișierul, triunghiurile, mărimea așezată și precizia. Rețeaua se ține în browser, lângă proiect, nu în document: pe alt
calculator, modelul ajunge doar prin fișierul proiectului (`.cvs2`), altfel planșa arată doar locul lui, punctat. Mânerele îl
scalează doar la fel pe toate axele. La export, câmpul se face din rețeaua din browser: fără ea (un proiect adus fără
fișierul lui), exportul spune că rețeaua lipsește.

**Vectori din model.** Sus în fereastră, **Vectori** în loc de **Model 3D** pune piesa în foaie ca vectori, de modificat ca
oricare altul (cercurile vin ca linii scurte; **Convertește → Arce** le face arce). Ce se pierde: piesa 3D și valorile ei.
Alegi **Ce vectori**:
- **Câte un contur pe fiecare treaptă** (implicit): piesa se taie felie cu felie, la mijlocul fiecărui strat (**Înălțimea
  unui strat**, implicit 0,2 mm, ca la imprimantă); straturile la rând cu același contur fac o treaptă, iar fiecare treaptă
  devine o piesă, cu înălțimile ei în nume („rotita 0–2,4 mm”). Toate stau aliniate, una peste alta, și intră într-un pas
  de anulare;
- **Conturul văzut de sus**: o singură piesă, umbra piesei pe foaie;
- **Secțiunea la o înălțime**: conturul piesei la înălțimea scrisă (implicit, la mijlocul ei).

Fața de sus, rotirea, mărimea și, la un STL, unitatea lucrează ca la modelul 3D. În dreapta, vectorii văzuți de sus;
dedesubt, câte piese ies și mărimea lor. O plasă care nu se închide la o înălțime se refuză, cu înălțimea; atunci rămâne
**Model 3D**.

O piesă trimisă din **Easy 3Draw** („În desenul cvs2”, lângă „Descarcă STL”) vine ca o plasă `.cvd` (în dublă precizie,
ca să i se unească bine corpurile) și se deschide pe **Vectori**, fără unitate de ales; poate trece și pe **Model 3D**.

**Fă relief din model.** Cu modelul ales, în secțiunea **Modelul 3D**, **Fă relief din model** îl face, în același loc, un
relief cu aceeași grilă (celula modelului) și un singur strat, **Din model**, făcut din câmpul modelului (ce vede freza de
sus). Operațiile piesei rămân. De aici se lucrează ca pe orice relief: straturi noi, operațiile pe strat, analiza. Ce se
pierde: modelul 3D (fața de sus, rotirea), pe care un pas de anulare (Ctrl+Z) îl aduce înapoi. Rețeaua trebuie să fie în
browser; fără ea, butonul spune că lipsește. Înălțimile reliefului se țin pe dale, rotunjite cu cel mult a 131 068-a
parte din diferența de înălțime a dalei (sub 0,0001 mm la 12 mm).

**Taie în felii.** Un model 3D sau un relief mai înalt decât placa (sau decât freza) se taie din felii lipite. Cu piesa
aleasă, în secțiunea **Modelul 3D** sau **Relieful**, **Taie în felii…** deschide fereastra: **După grosime** (implicit
grosimea foii; ultima felie e cât rămâne) sau **După număr** (felii egale, până la vârful modelului), **Pielea de la fund**
(implicit 0,5 mm) și, la alegere, **Găurile de centrare** (două, cu diametrul diblului, implicit Ø6). Fereastra spune câte
felii ies și grosimea fiecăreia. **Taie în felii** face, într-un pas de anulare, câte o foaie nouă pe felie, după foaia de
acum, cu grosimea feliei și materialul foii, iar pe fiecare o piesă la același loc („Cupola 1/3”, „Cupola 2/3”…): felia
modelului, cu degroșarea și finisarea lui (planul zero la fundul feliei, adâncimea până la piele), și **conturul feliei**,
tăiat prin foaie cu urechi, la urmă (golurile urmei, pe dinăuntru, fără urechi). Pielea ține felia prinsă cât se finisează;
conturul o desprinde. Urechile sunt cel mult patru pe fiecare contur (pe un contur mic, câte încap), late de 8 mm și cel puțin
cât freza plus 2. Degroșarea și finisarea nu ating locurile lor: de la fiecare, un culoar spre marginea foii rămâne la vârful
urechii (se oprește înaintea altei insule a feliei), deci urechile (de 2 mm) țin felia și după contur, fără bandă; lângă ele,
în piesă, poate rămâne puțin lemn peste model, de scos la șlefuire. Unde locul unei urechi intră pe altă insulă a feliei,
partea de acolo nu se ocolește: insula se taie ca fără urechi, afară de o fâșie lângă gol, cel mult cât raza frezei (la o
degroșare fără finisare, raza plus adaosul), pe care exportul o spune, cu lemnul rămas. Doar urechile „alese pe desen” se ocolesc: cu alte locuri
(„la distanțe egale”, „unde ține”…), rămân cât pielea, iar exportul o spune. Găurile de centrare stau în afara conturului, pe diagonala lui, în aceleași locuri pe fiecare foaie, și
se găuresc înaintea conturului, cu freza lui (diametrul, între al frezei și dublul lui): cu foile puse una peste alta pe
dibluri, feliile se lipesc la locul lor. Modelul întreg pleacă de pe foaia lui (anularea îl aduce înapoi). Feliile se taie
și se lipesc de jos în sus: felia de jos e prima. O felie nu se mai feliază, iar o schimbare a modelului nu reface feliile:
se taie din nou în felii din modelul întreg. O felie se vede ca piesa ei: pe planșă, umbrită doar pe fereastra ei (ce e sub
fundul ei e plat, ce e peste ea, la fața plăcii), iar în vederea 3D, **Modelul** o arată cu vârful la fața plăcii ei și cu
adâncimea cel mult cât grosimea ei; analiza reliefului (înălțimile, pantele, numerele) e tot a ferestrei ei. **Unde nu ajunge
freza** judecă și el felia: ascuns de sus e doar aerul din grosimea ei, iar prea îngustul e al pereților ei (o felie subțire are
pereți mai joși, deci mai puțin lemn de lângă ei).

## Relieful din imagine
%% capitol: relief
%% acopera: editare.text.relief, foaie.contur-relief

Dintr-o imagine (o poză, un logo, o hartă a înălțimilor în gri) se poate face un **relief**: o formă 3D a piesei, cu câte o
celulă pentru fiecare pixel, a cărei înălțime vine din griul pixelului. Pe planșă, relieful se vede umbrit (lumina din
stânga-sus), sub vectori, cu chenarul lui; se alege, se mută, se rotește și se oglindește ca orice formă, iar piesa cu relief
se pune de mai multe ori și pe alte foi. În [vederea 3D](#vedere-3d), butonul **Modelul** îl arată în trei dimensiuni, în
golul lui din placă. Relieful se taie cu **finisarea** și, înaintea ei, cu **degroșarea** (mai jos).

**Cum îl faci:** din „Importă…”, alege o imagine (PNG, JPEG, WebP, GIF sau BMP), apoi, sus în fereastră, **Relief** în loc
de **Vectori**. Alegerea se ține minte până reîncarci pagina. Fereastra are, în stânga:
- **Înălțimea din**: luminanța (implicit) sau un singur canal (roșu, verde, albastru);
- sensul: **Alb = sus** (implicit) sau **Negru = sus**;
- **Înălțimea** (mm): cât urcă albul (sau negrul) față de bază; **Baza (planul zero)**: înălțimea griului cel mai închis
  (sau deschis);
- **Lățimea** (mm): o celulă e un pixel, deci lățimea dă celula; nescrisă, vine din DPI-ul fișierului sau, fără el, din 96 px
  pe țol;
- **Netezirea** (σ, în celule): 0 = fără; pixelii transparenți rămân goi, iar netezirea îi sare.

În dreapta, relieful umbrit, iar dedesubt grila (celulele, celula, mărimea în mm) și înălțimile, de la cea mai mică la cea
mai mare. Ce vezi e calculat din relieful salvat, deci e exact ce se păstrează. **Importă** pune piesa pe foaie, selectată,
într-un pas de anulare; lăsată pe planșă, cu centrul în punctul lăsat. Un pixel transparent nu are înălțime: acolo relieful e
planul zero. O imagine toată transparentă, una mai mare de 8192 × 8192 pixeli sau o lățime care dă o celulă în afara
marginilor (0,001 … 100 mm, cel mult 10 m pe latură) sunt refuzate, cu motivul.

**Litofania:** alege **Litofanie** în locul lui **Relief**. O litofanie e o placă translucidă a cărei grosime urmează
imaginea: subțire unde imaginea e deschisă, groasă unde e închisă, deci cu lumina din spate placa arată imaginea. Relieful e
harta grosimilor rămase (lumina liniară): **Grosimea minimă (alb)** (implicit 0,8 mm) și **Grosimea maximă (negru)**
(implicit 3 mm); un pixel transparent e la grosimea maximă. **Rama** (mm, implicit 0) adaugă în jur o bandă la grosimea
maximă; **Se taie**: **Din față** (implicit) sau **Din spate (oglindită)**, ca imaginea să se citească drept dinspre fața
netăiată. Previzualizarea arată litofania cu lumina din spate. Se taie cu finisarea (și degroșarea) cu **planul zero la
grosimea plăcii** (în Tăierea, „Relieful pe Z”): sub suprafață rămân atunci exact grosimile de aici, iar cu „Peretele rămâne”
placa din jur e rama. Placa trebuie să fie cel puțin cât grosimea maximă.

**În panou:** cu piesa aleasă, secțiunea **Relieful** arată mărimea, celula, celulele, înălțimile și **straturile**, de sus
în jos, ca în compus. Relieful e suma straturilor lui, de jos în sus, fiecare cu modul lui: **adună**, **scade**, **păstrează
înalt** (cel mai înalt dintre strat și ce e sub el), **păstrează jos**, **înlocuiește** sau **înmulțește**; un pixel gol al
unui strat nu schimbă nimic acolo. Fiecare strat are:
- ochiul: un strat ascuns nu intră în relief, deci nici în ce se taie (fereastra exportului o spune pe rândul reliefului);
- numele (gol = arătat după id) și modul;
- **↑** / **↓**: mai sus sau mai jos în compus; **×**: îl șterge (ultimul strat rămâne).

Fiecare schimbare e un pas de anulare, iar anularea pune la loc stratul exact cum era.

**Strat din simulare:** în secțiunea **Relieful**, butonul simulează tăierea foii (ca vederea 3D, „Tăiat”) pe locul reliefului,
la celula lui, și o pune ca strat nou, ascuns, „înlocuiește”, numit „Tăietura simulată”: ce se taie nu se schimbă. Arătat cu
ochiul, relieful arată ce rămâne după tăiere (de exemplu lemnul lăsat de bilă lângă un perete); exportat ca imagine pe 16 biți,
tăietura poate pleca în alt program. Fără operații pe foaie, nimic nu se taie, deci nici stratul nu se face.

**Strat din formă:** alege relieful și, cu Shift + clic, vectorii care îi dau regiunea (contururile închise, citite par-impar:
un „O” are gol; cele deschise sunt sărite). Secțiunea **Strat din formă** face din ele un strat nou, vizibil, deasupra celorlalte,
care se taie de îndată. Înălțimea în fiecare celulă vine din distanța d până la contur, pe foaie (un relief mărit o ia la scara
lui), după **profil**: **Plan** (H peste tot), **În unghi** (d · tan α: un con pe cerc, o piramidă pe pătrat), **Rotunjit**
(marginea racordată cu raza ρ, apoi platou la H) sau **Cupolă** (H · √(1 − (1 − d / D)²), cu D cea mai mare distanță: pe un cerc
de rază R, cu H = R, o semisferă). Peste profil: **Înălțimea de start** (adăugată), **Scara** (înmulțește profilul) și
**Limita** (înălțimea nu trece de ea; gol: fără). **Cum se combină** e modul stratului: „adună” îl pune peste relief, „scade”
sapă același profil. Stratul e un pas de anulare; în afara regiunii e gol, deci nu atinge restul reliefului.

**Rețeta unui strat din formă:** stratul își ține rețeta în proiect (contururile, profilul și valorile). Pe rândul lui din
**Straturile**, **✎** o redeschide: alt profil sau altă înălțime, cu aceleași contururi, iar **Refă stratul** pune harta nouă în
același strat (numele, modul și ochiul rămân), într-un pas de anulare. Deschis pe alt calculator, unde dalele stratului nu sunt
în browser, stratul se reface singur din rețetă, cu exact aceeași hartă.

**Zero și Zero Rest:** cu relieful și vectorii aleși, ca la stratul din formă, secțiunea **Zero și Zero Rest** schimbă un
strat ales (implicit cel de sus) în regiunea vectorilor: **Înăuntrul regiunii (Zero)** sau **În afara regiunii (Zero Rest)**.
Celulele de acolo devin **goale** (nu mai ating relieful: se vede ce e sub strat) sau **0** (atinge relieful după modul
stratului: la „adună” nu schimbă nimic, la „înlocuiește” coboară relieful la planul zero). E un pas de anulare. Un strat cu
rețetă își pierde rețeta (panoul o spune înainte): devine copt și nu se mai redeschide din ✎.

**Relief din text:** un text pus cu unealta Text se face relief cu literele lui. În panoul textului, pe un text ales, **Relief din
text** alege textul și relieful foii (când foaia are un singur relief; cu mai multe, alege-le cu Shift + clic) și te duce în
panoul Proprietăți, unde secțiunea se numește **Relief din text**. Profilul pornește pe **Rotunjit**, cu **Raza: jumătate din
grosimea cea mai mare a literei**: cea mai groasă trăsătură se rotunjește până la mijlocul ei, cele mai subțiri urcă mai puțin.
Fără bifă, scrii raza; celelalte profiluri merg la fel ca la stratul din formă. Literele sunt cele care se taie (cu aldinul,
cursivul, pe curbă). Stratul primește numele textului, iar raza folosită intră în rețeta lui. Un text cu un font cu o singură
linie (de gravură) n-are regiune: nu face relief, iar panoul spune de ce.

**Relief din vectori:** un profil desenat (o cale deschisă) se duce de-a lungul unei căi, între două căi sau se rotește. Alege relieful, apoi, cu
Shift + clic, vectorii, **profilul ultimul**: secțiunea **Relief din vectori** spune ce a luat drept profil și drept cale.
Profilul se citește cum îl vezi pe foaie: X e lățimea, de la capătul din stânga la cel din dreapta; Y e înălțimea, deasupra
punctului lui celui mai de jos, în mm, 1:1 (un semicerc de rază 3 dă 3 mm). Fiecare X are o singură înălțime: o latură
verticală e un salt, iar un profil care se întoarce pe X e refuzat, cu motivul. **Felul:**
- **Extrudare:** profilul de-a lungul căii, forma aleasă înaintea lui (deschisă sau închisă). **Profilul față de cale:**
  **Centrat** (privind în sensul căii, profilul se vede ca pe foaie; la o cale închisă, jumătatea din stânga a profilului e
  înăuntru) sau pe o parte, **La stânga căii** / **La dreapta căii** (la o cale închisă, **Înăuntru** / **În afară**), cu
  capătul din stânga al profilului pe cale. **Colțurile căii:** **În colț (ca o ramă)**, îmbinate pe bisectoare (un colț mai
  ascuțit de vreo 11° se rotunjește), sau **Rotunjite**. **Capetele căii** (la o cale deschisă): **Drepte** sau **Rotunjite**.
  Un semicerc pe o linie dă un cilindru culcat; pe un cerc, jumătatea de sus a unui tor; un profil de baghetă pe un
  dreptunghi, o ramă. Unde calea trece aproape de ea însăși, fiecare loc ia profilul de la partea căii cea mai apropiată
  care ajunge până acolo: un capăt drept nu taie din profilul altei laturi. Pe o parte, un colț se rotunjește (ori se
  îmbină) doar în afara lui, iar un capăt rotunjit doar în spatele lui: nimic nu trece pe partea cealaltă a căii.
- **Spin:** profilul rotit în jurul unei axe verticale prin capătul din stânga al bazei lui: o linie de la (0, H) la (R, 0) dă
  un con, un sfert de cerc o cupolă. **Pe 360°**, sau, fără bifă, **De la unghiul** / **Până la unghiul** (în grade, de la
  X-ul foii, în sens trigonometric): doar sectorul acela.
- **Turn:** forma strunjită, culcată pe placă, cu axa pe baza profilului: profilul e silueta jumătății de sus, deci văzută de
  sus forma e chiar profilul și oglinda lui. Un semicerc dă o sferă; o linie cu capetele coborâte pe axă, un cilindru culcat.
- **Două șine:** profilul întins între două căi deschise, **șinele**, alese înaintea lui: la fiecare pas de-a lungul lor (după
  lungimea parcursă, aceeași fracție pe amândouă), profilul se întinde de la prima șină la a doua. Sensul în care au fost
  trase nu contează. **Înălțimea profilului:** **Scalată cu lățimea dintre șine** (forma își păstrează proporțiile: unde șinele
  se depărtează, crește) sau **Păstrată**. Două șine paralele cu un semicerc dau un cilindru culcat; două arce concentrice, o
  bucată de tor.

Peste profil: **Înălțimea de start**, **Scara** și **Limita**, ca la stratul din formă; **Cum se combină** e modul stratului.
**Fă stratul** pune un strat nou, vizibil, deasupra celorlalte, numit după fel („Extrudare”, „Spin”, „Turn”), într-un pas de
anulare; în afara lui e gol. Stratul e copt: o schimbare înseamnă un strat nou.

**Operațiile pe strat:** cu un singur relief ales, sub straturi, secțiunea **Operațiile pe strat** schimbă un strat ales (implicit
cel de sus): **Scalează înălțimea** (de câte ori, față de planul zero), **Negativul** (înălțimile întoarse: forma „mamă” din cea
„tată”), **Limita** (cel mult o înălțime, cel puțin alta, sau amândouă) și **Plan înclinat**, adunat la strat sau **În locul
valorilor stratului**. Planul se dă prin **Unghi și direcție** (cât urcă, încotro, de la X spre Y, și înălțimea la centrul
reliefului) sau prin **Trei puncte de pe foaie** (X, Y și înălțimea fiecăruia): planul trece exact prin ele, iar trei puncte pe o
dreaptă nu fac un plan. Celulele goale ale stratului rămân goale. **Netezirea** e gaussiană: **Raza** e cât ajunge (pe o celulă
cel puțin), **De câte ori** o repetă (de la 1 la 20), iar volumul stratului rămâne același. **Golul stratului** fie **Se umple
(ca 0)**, deci marginea unei forme se înmoaie în jur, fie **Rămâne gol**; implicit se umple pe un strat care adună sau scade.
**Îngroșarea sau subțierea** mută suprafața stratului cu **Distanța**, ca o sferă rostogolită pe ea: un platou urcă sau coboară
exact cu ea, o calotă de rază R devine una de rază R plus sau minus distanța, iar conturul stratului crește la îngroșare și scade
la subțiere. **Pantele pereților** nu lasă niciun perete al stratului mai abrupt decât **Unghiul față de verticală**: un perete
mai abrupt se întinde în afară până la unghi, ca piesa să iasă din matriță, iar vârfurile rămân; golul, ca la netezire. Pe un
relief foarte mare, o rază sau un unghi prea mare se refuză, cu cea mai mare valoare care încape. E un pas de anulare; un strat
cu rețetă își pierde rețeta, spus înainte.

**Estomparea:** cu un relief ales, secțiunea **Estomparea** pune o mască (un strat nou, **Estompare**, în modul „înmulțește”)
**Deasupra stratului** ales, care coboară lin relieful de sub ea spre planul zero: întreg la primul reper, șters la al doilea.
**Liniară, între două puncte** (întreg în primul, șters în al doilea), **Radială, din centru** (întreg până la raza plină, șters
de la rază) sau **Între două contururi**: întreg pe vectorii aleși alături de relief, șters pe ultimul ales (Shift + clic), cu
contururile unul în celălalt sau separate. Un reper lăsat gol ia valoarea implicită: de la mijlocul laturii din stânga a
reliefului la cel din dreapta, sau din centrul lui până la jumătatea laturii mai mici. **Întoarce** schimbă reperele între ele.
E un pas de anulare.

**Îmbinări și deformări:** cu un relief ales, secțiunea **Îmbinări și deformări** schimbă un strat ales (implicit cel de sus).
**Oglindirea la mijloc** copiază jumătatea aleasă, oglindită, peste cealaltă, față de mijlocul reliefului (**Ce jumătate**:
**Stânga peste dreapta**, **Dreapta peste stânga**, **Jos peste sus** sau **Sus peste jos**, pe axele reliefului, deci și pe un
relief rotit); jumătățile se întâlnesc la mijloc fără treaptă. **Aplică îmbinarea** face un pas de anulare; un strat cu rețetă își
pierde rețeta, spus înainte.
**Decuparea după contur** și **Îmbinarea spre contur** cer vectori închiși aleși alături de relief (regiunea lor, par-impar).
Decuparea golește stratul în afara regiunii; **Marginea** e **Dreaptă (ca Zero Rest)** sau **Teșită**, cu **Unghiul teșiturii (°)**
față de placă: lângă contur, relieful nu urcă mai sus decât un con care pleacă din planul zero, la contur. Îmbinarea spre contur
apropie lin stratul, pe o bandă de **Lățimea benzii (mm)** dinăuntrul conturului, de **Înălțimea la contur (mm)** (0 e planul
zero; mai sus ridică relieful spre contur), cu **Profilul** **Liniar**, **Lin** (fără muchie la capetele benzii) sau **Rotunjit**;
în afara regiunii, stratul rămâne cum era.
**Trecerea spre alt strat** îmbină lin stratul ales cu altul (**Spre stratul**; implicit cel de sub el): stratul ales rămâne
întreg la primul reper, celălalt la al doilea, cu **Trecerea** **Liniară, de la stânga la dreapta**, **Radială, din centru** (până
la jumătatea laturii mai mici) sau **Între două contururi** (stratul ales pe vectorii închiși aleși alături, celălalt pe ultimul
ales, Shift + clic). **Profilul** **Lin** pornește și se oprește fără muchie; **Întoarce** schimbă reperele între ele. Unde un strat
e gol, iar celălalt nu, golul se ia ca planul zero. Celălalt strat rămâne cum era.
**Anvelopa între două ghiduri** întinde stratul între două căi deschise alese alături de relief (fiecare o singură cale; jos e
cea cu media y mai mică), ca anvelopa vectorilor: cutia celulelor pline ale stratului ajunge între ghiduri, cu **Ghidarea** **Pe
lungimea ghidurilor** sau **Pe X** (fiecare punct urcă sau coboară, fără să se mute pe X; ghidurile merg atunci doar spre dreapta,
peste toată lățimea cutiei). **Lipit pe vector** întinde stratul de-a lungul unei singure căi deschise alese: lățimea lui pe
lungimea căii, înălțimea de-a curmezișul, centrată pe ea, cu partea de sus la stânga căii (parcursă din capătul din stânga);
**Păstrează proporțiile** mărește și banda cât lungimea. Totul se face pe axele reliefului; în afara fâșiei, stratul rămâne gol.
Ghidurile care se încrucișează sau o curbă mai strânsă decât jumătatea benzii se refuză, cu motivul.

**Analiza:** în secțiunea **Relieful**, **Pe planșă** alege ce arată planșa (și vederea 3D) pentru reliefuri: **Umbrit**,
**Culorile înălțimii** (de la cel mai jos punct, albastru, la cel mai înalt, roșu-portocaliu, cu scara dedesubt) sau **Pantele**
(unghiul pantei față de orizontală, de la 0°, aproape alb, la 90°, albastru închis). La pante, **Pragul pantei**: **După freza
finisării** (o freză V de unghi α urmează pantele până la 90° − α / 2; bila, toroidala și plata urmează orice pantă, deci nimic
nu e marcat), **Scris** (un unghi strict între 0° și 90°) sau **Fără**; ce trece de prag e roșu. Pantele sunt ale suprafeței care
se taie: un gol al reliefului e planul zero, deci peretele spre el se vede. Dedesubt, **Panta cea mai mare**, **Aria plină** (a
celulelor acoperite de cel puțin un strat vizibil) și, cu prag, cât e **Peste prag**. Alegerea rămâne în acest browser, pentru
toate proiectele; nu schimbă nimic din proiect sau din ce se taie.

**Suprafața, volumul și greutatea:** tot în secțiunea **Relieful**, date pentru ofertă, pentru **Relieful întreg** (straturile
vizibile, compuse) sau, la **Pentru**, pentru un strat vizibil măsurat singur (golul lui e planul zero). **Aria proiectată** e
a celulelor pline; **Aria suprafeței** e a suprafeței care se taie, din triunghiurile dintre centrele celulelor; **Volumul
piesei** e lemnul de deasupra planului zero; **Lemnul scos** e cât scoate finisarea de la fața plăcii, pe tot dreptunghiul
reliefului. Fața plăcii e la vârful reliefului, ori, dacă finisarea (sau degroșarea) are un plan zero, la atâția mm deasupra lui;
ce trece de față se taie la ea, iar panoul o spune. **Greutatea** e volumul piesei înmulțit cu **Densitatea**: din materialul
foii, după nume (MDF, PAL, pin, molid, tei, fag, stejar, nuc, plexi), sau scrisă de tine; o densitate scrisă rămâne în acest
browser pentru materialul acela, iar câmpul golit o ia din nou din listă. Densitatea se scrie fără separator de mii (1190, nu
1.190): forma cu puncte sau virgule pentru mii e refuzată, cu motivul lângă câmp. Lemnul real diferă de valorile din listă cu până la
15 %, deci greutatea e o estimare. Pe o felie (din **Taie în felii…**), se măsoară doar felia, cum o taie lucrarea: aria e a
urmei ei, iar volumul și lemnul scos sunt cele dintre fundul și fața ei; panoul spune ce felie e. Nimic de aici nu schimbă
proiectul sau ce se taie.

**Contur din relief:** tot în secțiunea **Relieful**, conturul vectorial al celulelor cu înălțimea între **De la** și **Până
la** (mm, ca în rândul Z al panoului; **Până la** gol: fără limită de sus). **Fă conturul** îl pune pe foaie ca o **piesă nouă,
fără operații**, aleasă, într-un pas de anulare, peste relief, oriunde ar fi el mutat sau rotit: conturul unui platou, al unei
terase între două înălțimi (un inel, pe un deal), al tuturor zonelor de deasupra unei înălțimi. Curbele sunt netezite ca la
trasare, aproape de nivelul adevărat, iar panoul spune abaterea; un contur lipit de marginea reliefului se
închide pe ea. Rolul de tăiere îl alegi apoi, ca pentru orice formă (de pildă un buzunar pe terasă, ori un profil pe exterior).
Pe o felie se folosesc tot înălțimile reliefului întreg. Un interval fără nicio celulă e refuzat, cu motivul.
**Bagheta…** (cu **Toleranța baghetei**, mm, implicit 0,5) pornește un mod al pânzei, cu banda lui sus: un clic pe relief ia
zona legată de punctul apăsat, cu înălțimea la cel mult ± toleranța de cea din punct, și îi pune conturul pe foaie, tot ca o
piesă nouă, fără operații; modul rămâne, pentru alte zone. Un clic în afara reliefului e refuzat; **Gata** sau Escape ies.

**Relieful ca imagine pe 16 biți:** în secțiunea **Relieful**, **Exportă ca imagine pe 16 biți…** descarcă relieful (straturile
vizibile, compuse) ca PNG gri pe 16 biți: 65 536 de trepte între cea mai joasă și cea mai înaltă celulă, cu Z-ul și celula
scrise în fișier, ca relieful să poată pleca pe alt calculator sau în alt program. Adus înapoi prin „Importă…” ca relief,
fereastra oferă **Z-ul și celula din fișier** (bifată implicit): relieful revine cum a plecat, iar exportat din nou dă exact
același fișier. Orice PNG pe 16 biți (de la un scaner 3D sau alt program) se citește pe 16 biți, nu pe 8; fără Z în fișier,
înălțimea și baza vin din fereastră. La fel un **TIFF** (pe 8 sau 16 biți, prima pagină, cu DPI-ul lui): browserul nu-l
decodează, deci îl citește aplicația, cu toate treptele griului; ce nu știe citi încă (de exemplu JPEG în TIFF) spune de ce.

**Relieful ca STL sau OBJ:** tot în secțiunea **Relieful**, **Exportă ca STL / OBJ** descarcă relieful (straturile vizibile,
compuse) ca plasă 3D, pentru o imprimantă 3D, alt program de CAM sau un client. **Fișierul** e STL (binar) sau OBJ; **Forma**
e **Închisă, cu bază** (implicit: suprafața, pereții până la o bază plană și baza, bună de tipărit) sau **Doar suprafața**.
Baza stă la **Grosimea bazei** (implicit 2 mm) sub cel mai jos punct dintre planul zero și relief. **Toleranța** (implicit
0,02 mm) e cât poate sta suprafața, pe verticală, de orice punct al reliefului: plasa se simplifică doar cât fiecare punct
rămâne în toleranță (pe un relief neted ies puține triunghiuri, pe unul zgomotos multe); la 0, suprafața trece prin fiecare
punct al reliefului (se scot doar punctele care stau pe un plan cu vecinele lor). În
fișier, în mm: X și Y de la colțul reliefului, la mărimea de pe foaie, Z = 0 la planul zero; vârfurile stau în centrele
celulelor, deci plasa are cu o jumătate de celulă mai puțin pe fiecare margine. Rotirea și locul de pe foaie nu intră. O
plasă de peste 10 milioane de triunghiuri (~500 MB de STL) se refuză, cu sfatul de a mări toleranța.

**Un strat nou din imagine:** cu un relief ales, fereastra „Relief din imagine” are și **Un strat nou pe „…”**, lângă **O piesă
nouă** (implicit). Imaginea stă centrată pe relief, la **Lățimea imaginii pe relief** (implicit cât relieful): fiecare celulă
ia pixelul în care îi cade centrul, ce iese din relief se taie, iar în jurul imaginii stratul e gol. **Importă** îl pune
deasupra, cu modul „adună”, schimbat apoi din panou. Un relief are cel mult 32 de straturi.

Relieful se ține în browser, lângă proiect, nu în document (documentul ține doar amprenta lui), ca imaginile foii: pe alt
calculator ori în alt browser, panoul spune că straturile lipsesc. Ce nu mai folosește nicio versiune păstrată a proiectului
se șterge la o pornire, după cel puțin o zi.

**Finisarea:** cu piesa reliefului aleasă, secțiunea **Tăierea** oferă rolul **finisarea reliefului** (pe o piesă doar cu
reliefuri). Freza urmează relieful pe linii paralele, la pasul lateral, coborând în treceri de cel mult **pasul**, ultima pe
model; nu coboară niciodată sub suprafața reliefului și nici sub **adâncime** (podeaua, implicit cât placa). Câmpurile:
- **Freza**: bilă (implicit), plată, în V sau **toroidală** (fundul plat cu colțurile rotunjite), și **diametrul ei**; la
  toroidală, și **Raza colțului** (peste 0 și sub jumătatea diametrului; implicit 1 mm, cel mult un sfert din diametru). Pe un
  plan, toroidala nu lasă creastă cât pasul lateral e cel mult cât fundul ei plat (diametrul minus de două ori raza
  colțului), deci pe pantele line ajung linii mai rare decât cu bila; pe pantele abrupte și în văile înguste, colțul ei
  rotunjit lucrează ca o bilă mică;
- **Pasul lateral** (implicit 10 % din freză): distanța dintre linii; prin centrele celulelor, se rotunjește în jos la celule
  întregi (cel puțin una), deci liniile nu stau mai rar decât ai cerut; o celulă mai lată decât freza se refuză;
- **Unghiul liniilor** (0° … 180°) și **Liniile**: prin centrele celulelor (la 0° și 90°) sau nealiniate, unde pot apărea riduri
  pe detaliile fine;
- **Marginea reliefului**: **peretele rămâne** (în afara reliefului e fața plăcii, deci freza nu taie acolo) sau **freza
  trece de margine** (iese cu raza ei, iar în afară coboară până la podea);
- **Relieful pe Z**: **vârful la fața plăcii** (implicit) sau **planul zero sub față**, la adâncimea scrisă; ce ar ieși
  deasupra feței se taie la față, iar exportul o spune;
- **Podeaua**: **la planul zero** (implicit pentru un rol pus acum) sau **la adâncimea tăierii**. La planul zero, exportul
  socotește podeaua din relief: planul zero, dar niciodată mai sus de cel mai jos punct al reliefului (o groapă sub planul zero
  se taie întreagă). Așa, cu **freza trece de margine**, freza nu coboară la colțurile reliefului mai jos de planul zero.
  Adâncimea din secțiunea Tăierea rămâne marginea de jos: freza nu coboară niciodată sub ea. Un relief plat, la fața plăcii,
  n-are ce tăia la planul zero, iar exportul îl refuză, cu motivul.

**Degroșarea:** rolul **Relief 3D (degroșare și finisare)** pune pe piesa reliefului două operații: întâi degroșarea, apoi
finisarea (cu câmpurile de mai sus). Degroșarea scoate cea mai mare parte a lemnului cu o freză plată, în treceri de cel mult
**pasul**, și lasă deasupra reliefului **adaosul**, pe orice direcție, pentru finisare; ultima ei trecere urmează suprafața
adaosului. Câmpurile ei:
- **Freza degroșării (plată)**: diametrul; degroșarea merge doar cu o freză plată;
- **Pasul lateral al degroșării** (implicit 40 % din freză): distanța dintre linii;
- **Adaosul pentru finisare** (implicit 0,5 mm, cel mult 10 mm): cât lemn rămâne deasupra reliefului; pe o pantă rămâne
  puțin mai mult pe verticală;
- **Unghiul liniilor degroșării** (0° … 180°).

**Marginea reliefului**, **Relieful pe Z** și **Podeaua** sunt comune celor două operații: le schimbi o dată, pentru amândouă. Unde freza
plată nu încape (o vale mai îngustă decât ea), degroșarea lasă lemnul, iar finisarea îl scoate în trecerile ei.

**Zona** taie doar o parte din relief sau din model, pe degroșare și pe finisare deodată:
- **Tot elementul** (implicit): ca până acum;
- **Un dreptunghi**: pornește de la cutia elementului; îi scrii colțul (X, Y), lățimea, înălțimea și unghiul, în sistemul
  piesei, deci se mută și se rotește cu piesa;
- **Contururile piesei**: contururile închise din aceeași piesă (desenează unul și grupează-l cu modelul); o cale deschisă nu
  merge;
- **În jurul modelului**: silueta modelului (sau, la un relief, tot ce e peste baza lui), lărgită cu **distanța în jur**; doar
  pe o operație cu un singur model sau relief.

**Marginea zonei** spune unde se oprește freza: **rămâne înăuntru** (implicit), **centrul ei pe margine** sau **trece de
margine** cât raza ei. **În jurul modelului** spune cât coboară freza unde nu e model: **până la podea** (ca până acum), **până la
un nivel** sub față, pe care îl scrii, sau **nu coborî** deloc.

Cu piesa aleasă, dreptunghiul și contururile zonei se văd punctate pe planșă (zona din jurul modelului nu se desenează: e
silueta lui). În fereastra exportului, fișa operației spune ce zonă are; zona se schimbă din panou.

Degroșarea și finisarea se fac înaintea tăieturilor pe contur, fiecare cu freza ei, degroșarea prima. Cu **Ordinea tăierii: A
mea**, dacă muți finisarea înaintea degroșării aceluiași relief, exportul o spune printre avertismente: programul e bun, dar
finisarea scoate tot lemnul cu freza ei, iar degroșarea taie aproape doar aer. În fereastra **Exportă G-code**, fiecare are rândul ei, la locul
ei în ordinea tăierii, cu o fișă în care le schimbi și acolo: freza (numărul, diametrul, forma; degroșarea, doar plată),
liniile (pasul lateral, unghiul, prin centrele celulelor sau nealiniate), adaosul la degroșare, marginea și înălțimea, podeaua
(la planul zero sau la adâncime), adâncimea și pasul pe trecere. Fișa spune pasul folosit (cu liniile prin centrele celulelor, rotunjit în jos la celule întregi) și, la
finisare, creasta pe un plan. Marginea și înălțimea, schimbate pe un rând, se schimbă și pe celălalt rând al aceluiași relief;
**Exportă** scrie valorile în proiect, iar secțiunea Tăierea le arată apoi. Freza o poți lua și **Din frezele mele**: la
finisare, o plată, o freză în V, o bilă sau o toroidală (cu raza colțului ei); la degroșare, doar o plată. Aleasă, freza își aduce numărul (cât e liber), diametrul,
forma, pasul pe trecere și pasul lateral ei (o bilă de finisare are de obicei unul mic); schimbată apoi în bibliotecă, rândul
spune ce diferă, cu **Ia valorile noi**, ca la celelalte rânduri. Fiecare grup al fișei are desenul lui, din valorile tale:
freza, liniile văzute de sus (prin centrele celulelor, la pasul folosit), adaosul în secțiune, marginea și înălțimea, podeaua cu
trecerile pe Z (fundurile la câte un pas, ultima pe model); cota câmpului pe care stai se aprinde. Cu **Ordinea tăierii: A mea**, rândul ei se mută ca oricare altul. În [vederea 3D](#vedere-3d), **Tăiat** arată
placa după program. Freza rămâne puțin deasupra suprafeței ideale pe pante (cam 0,1 mm pe o pantă de 45°): e partea sigură a calculului,
care nu sapă niciodată în relief. Exportul cere dalele reliefului din acest browser; pe alt calculator, le spune lipsă.

## Tăierea vectorilor
%% capitol: taiere
%% acopera: editare.taiere, document.taie

**Taie** (butonul cu foarfeca, după boolean și degrupare, în extensia barei) împarte formele alese, **Taie cu**:
- **Linia verticală X =** sau **Linia orizontală Y =**, poziția în mm ai foii (pornește din mijlocul formelor alese);
- **Linia printr-un punct, la un unghi**: punctul (X, Y, în mm ai foii) și unghiul (0° e orizontala, 90° verticala), tot
  exactă;
- **Ghidajul**: unul dintre ghidajele foii, tras din riglă;
- **Ultima formă aleasă (Shift + clic)**: cuțitul e o formă a ta. Alege formele de tăiat, apoi, ultimul, cuțitul, cu
  Shift + clic; cuțitul rămâne neschimbat, iar cu **și șterge-o după tăiere** pleacă în același pas cu tăierea.

Cât panoul e deschis, linia se vede pe pânză, punctată. **Taie** face din fiecare formă prin care trece linia două forme:
ce e de o parte a liniei și ce e de cealaltă, fiecare aleasă după tăiere, la locul ei. O formă prin care linia nu trece
rămâne cum e. Tăierea e exactă: un arc se taie în două arce ale aceluiași cerc, o curbă rămâne pe curba ei, iar nodurile pe
care linia nu le atinge rămân neschimbate. Doar o trecere taie: un cerc tangent la linie sau un vârf care doar atinge linia
nu se taie.

Un cuțit închis (un cerc, un dreptunghi) lasă din fiecare formă două forme: ce e înăuntrul lui și ce e în afara lui. Un cuțit
închis pus tot înăuntrul unei forme, fără să-i atingă marginea (un text pe o placă), o taie și el, cu **Închide
bucățile**: din placă ies literele, iar placa rămâne cu golurile lor. Un
cuțit deschis (o linie frântă, o curbă) face din fiecare bucată o formă; contururile pe care nu le trece rămân împreună, iar
o gaură netăiată merge cu bucata în care stă. Cuțitul taie unde trece prin formă și unde capătul lui intră în ea dintr-o
latură; un cuțit care doar atinge forma nu o taie.

**Închide bucățile** (bifată implicit; aplicația își amintește alegerea): fiecare parte a unei forme închise se închide pe
tăietură: cu o linie dreaptă, la linie și la ghidaj, sau pe drumul cuțitului, cu nodurile lui. O formă cu găuri se citește
ca regiune: un inel tăiat în două dă două forme în „U”, închise. Fără bifă, bucățile rămân deschise: un cerc tăiat prin
centru dă două semicercuri, fiecare un singur arc. Cu bifă, un cuțit care se oprește înăuntrul unei forme sau care se
încrucișează în ea nu se poate folosi (panoul spune de ce): prelungește-l (sau alege „până ies din formă”, mai jos) ori taie
fără bifă.

**Prelungește capetele** (doar la un cuțit-formă deschis; liniile sunt deja întregi): **nu** (implicit); **până ies din
formă**: un capăt oprit înăuntrul unei forme de tăiat merge mai departe pe tangenta lui (linia, arcul sau curba de la capăt)
până iese din ea, și din formele în care intră așa, ca tăietura să treacă de tot; **linia întreagă**: capetele merg pe
tangentă dincolo de toate formele de tăiat (la o linie dreaptă, linia fără capete).

**Păstrează**: **ambele părți** (implicit), **stânga** sau **dreapta** tăieturii, față de sensul ei: la linia verticală,
stânga e x mai mic; la cea orizontală, părțile se cheamă **deasupra** și **dedesubt**; la linia la unghi, stânga sensului dat
de unghi; la un cuțit-formă deschis, a sensului în care a fost desenat; la unul închis, **înăuntru** sau **în afară**. Partea
cealaltă a formelor tăiate pleacă în același pas; o formă pe care tăietura n-o atinge rămâne, chiar dacă e de partea
cealaltă. Aplicația își amintește alegerile, aceleași și în bara [Cuțitului](#cutit).

**Între bucăți** (cere **Închide bucățile**): **nimic** (implicit), **spațiu** sau **suprapunere**, de **lățimea** dată
(în mm, implicit 3, de la 0,01 la 1 000), centrate pe tăietură. Fiecare parte se taie cu tăietura mutată cu jumătate din
lățime: la spațiu, spre ea, deci între bucăți rămâne o fâșie goală, ca tăietura unei pânze (pătratul 100 × 100 tăiat la
X = 50 cu spațiul 6 dă două dreptunghiuri de 47 × 100); la suprapunere, spre cealaltă, deci bucățile se suprapun pe toată
lățimea (53 × 100 fiecare). La un cuțit-formă deschis, tăietura mutată e drumul lui mutat paralel (colțurile ies rotunjite
pe partea dinafară); la unul închis, înăuntru se strânge, iar în afară crește. Cât panoul e deschis, fâșia se vede pe pânză,
cu două linii punctate mai rar. Se taie doar formele prin care trece tăietura: una de lângă ea rămâne, chiar dacă fâșia ar
atinge-o. Un spațiu care ar mânca o bucată întreagă de partea păstrată (o fâșie mai îngustă decât el, o insulă din fâșie)
nu se face, iar mesajul de jos spune de ce; o gaură din fâșie pleacă odată cu ea. Nici un cuțit care nu se poate muta (se rupe într-o
curbă mai strânsă decât jumătatea lățimii) nu se poate folosi.

**Îmbinarea** (cere **Închide bucățile**; doar la tăieturile drepte: liniile din panou, ghidajul și felul Linie al
[Cuțitului](#cutit)): marginea nouă a bucăților urmează un model, ca ele să se prindă una de alta: **dreaptă** (implicit,
fără model), **zigzag**, **val**, **dinți drepți**, **coadă de rândunică** sau **puzzle**, cu **pasul** (lungimea unui
dinte, implicit 40 mm), **înălțimea** (de la vârful de jos la cel de sus, implicit 20 mm) și **raza** colțurilor (implicit 3
mm; 0 lasă colțurile ascuțite). Pe fiecare bucată de tăietură care trece printr-o formă, dinții întregi stau la mijloc, iar
la fiecare capăt rămâne o margine dreaptă de cel puțin o jumătate de pas, deci niciun dinte nu e tăiat de marginea formei:
pătratul 100 × 100 tăiat la X = 50 în zigzag cu pasul 20 și înălțimea 10 are patru dinți, cu câte 10 mm drepți la capete,
iar fiecare bucată are 55 × 100. Fiecare colț e al ambelor bucăți (scobit într-una, bombat în cealaltă), deci se rotunjește
cu raza dată, ca o freză de raza aceea să le taie pe amândouă; valul și puzzle-ul sunt făcute din arce, iar arcele lor
trebuie să aibă cel puțin raza dată. Coada de rândunică are laturile înclinate 1 : 6, iar puzzle-ul, capul mai lat decât
gâtul (cât timp înălțimea trece de patru raze): amândouă țin bucățile prinse și pe lungime. Modelele sunt simetrice față de
mijlocul lor, deci cele două bucăți ale unei forme simetrice au aceeași arie. Cu **Între bucăți**, dinții se taie cu spațiul
dat între ei (jocul, ca bucățile să intre una în alta) sau cu suprapunerea dată. Cât panoul e deschis, dinții se văd pe
pânză, pe formele alese, în locul fâșiei. Nu se face, iar mesajul de jos spune de ce, o tăietură în care nu încape niciun dinte, un
model care nu iese cu mărimile date (o rotunjire care nu încape în dinte, o rază a valului sau a puzzle-ului sub cea dată)
și dinții care ar atinge marginea unei forme (o latură oblică sau o gaură prea aproape de tăietură).

**Taie în panouri** (un bloc al panoului): o firmă mai mare decât masa mașinii se taie în panouri, care se prind apoi unul de
altul. Se taie formele alese (fără nimic ales, toate formele foii), pe o grilă peste cutia lor: cu **Mărimea panoului**,
lățimea × înălțimea în mm, sau cu **Numărul de panouri**, pe lățime × pe înălțime. Cu mărimea, **Panourile** sunt **egale**
(implicit: cel mai mic număr care încape, toate de aceeași mărime) sau **din colț** (panouri pline de la colțul din
stânga-jos, plus ce rămâne): firma de 2 400 × 1 000 mm, cu panoul de 1 200 × 900, dă patru panouri de 1 200 × 500, respectiv
două de 1 200 × 900 și două de 1 200 × 100. Implicit, mărimea e cât încape un panou pe foaie la **Așază pe foi**: foaia fără
marginile așezării (cele ținute de la ultima așezare, fiecare cel puțin raza frezei profilului exterior) și fără dinții,
jocul sau suprapunerea de pe ambele laturi; pe o foaie de 1 200 × 900 cu marginile de 10 mm, 1 180 × 880, iar cu dinții de
20, 1 160 × 860 (firma de mai sus iese atunci în șase panouri de 800 × 500). Mărimea implicită urmează opțiunile până scrii
alta; **Cât încape pe foaie** o pune la loc. Dacă cel mai mare panou, cu dinții, n-ar încăpea pe foaie (cum e sau, cu rotirea
ținută a așezării, culcat), blocul o spune înaintea tăierii. Sub câmpuri, panoul spune câte panouri ies, iar cât lucrezi în
bloc, grila se vede pe pânză. Tăieturile sunt ale liniilor din panou, cu **Închide bucățile**, **Între bucăți** și
**Îmbinarea** de mai sus: dinții prind panourile între ele, iar jocul le lasă să intre unul în altul. Dinții fiecărei
tăieturi stau între liniile celeilalte axe: la încrucișarea a patru panouri, laturile sunt drepte cel puțin o jumătate de
pas, deci niciun dinte nu e tăiat de tăietura vecină. Bucățile fiecărui panou devin un grup, **Panoul 1**, **Panoul 2** …
(rând cu rând, de jos, de la stânga), stau unde erau și rămân alese: **Așază pe foi…**, din bloc, deschide fereastra așezării
pe ele (marginile, distanța, ordinea și rotirea ei), ca să le pună pe foi, câte încap pe fiecare; un panou cu o singură
bucată e chiar ea, cu numele panoului, iar o celulă goală a grilei nu primește număr. Un text cu literele de o parte și de
alta a unei linii care nu le atinge se desparte și el, fiecare literă în panoul ei. Peste 100 de panouri nu se taie; o formă
pusă de mai multe ori întreabă întâi (doar **Desprinde și taie**). Cu **Gravează numărul fiecărui panou** (oprită implicit:
cifrele se văd pe față), fiecare panou primește numărul lui („3”), cu fontul cu o singură linie (Relief SingleLine), gravat
pe linie, lângă colțul din stânga-jos, înăuntru, la cel puțin un sfert din înălțimea cifrelor (cel puțin 2 mm) de margini,
tăieturi, dinți și litere; **Înălțimea cifrelor** e implicit 10 mm. Numărul intră în grupul panoului (un text, editabil apoi
în panoul Text); un panou fără loc rămâne fără număr, iar mesajul de jos spune câte. **Taie în panouri** e un singur pas de anulare,
cu numere cu tot.

**Decupează la ultima formă aleasă**: granița e forma aleasă ultima (cu Shift + clic), închisă, și rămâne. **Păstrează**
**înăuntru** sau **în afară**: fiecare formă aleasă păstrează doar ce e de partea aleasă, iar una fără nimic acolo pleacă. **Formele care trec granița** se taie (implicit), se șterg sau rămân întregi. Cu **Închide bucățile**, o formă închisă
tăiată rămâne închisă pe graniță: un dreptunghi decupat la un cerc devine partea lor comună; fără bifă, rămân doar bucățile
lui dinăuntru, deschise. **Decupează** e și ea un singur pas de anulare.

**Taie la intersecții** (butonul din partea de jos a panoului, sau din meniul de clic dreapta) taie formele alese între
ele, în toate locurile lor comune: unde se trec, unde se ating și la capetele unei laturi comune. Fiecare bucată devine o
formă, aleasă, ca s-o poți șterge pe cea de prisos. O formă care se taie singură nu se desparte de aici (asta e treaba
verificării), iar un contur închis cu un singur loc comun rămâne întreg.

Bucățile își păstrează rolul de tăiere: un pătrat tăiat pe exterior dă două dreptunghiuri tăiate tot pe exterior. O bucată
deschisă dintr-o formă închisă e tăiată pe aceeași parte a frezei (pe afară sau pe dinăuntru, după sensul desenului).
Buzunarul, V-carve-ul și găurirea cer o formă închisă, deci pleacă de pe bucățile deschise, iar mesajul de jos spune câte. O formă
pusă de mai multe ori întreabă întâi: vezi [Piesele puse de mai multe ori](#piese-legate). Fiecare tăiere (**Taie vectorii**,
din panou) e un singur pas de anulare (Ctrl+Z). Ce a tăiat (sau de ce nu) se spune jos, în mijlocul pânzei, cu
**Anulează** alături după o tăiere reușită; panoul arată doar cât lucrează.

## Unealta Cuțit
%% capitol: cutit
%% acopera: unealta.cutit

Unealta **Cuțit** (`K`, după Noduri) taie direct pe pânză formele pe care le trece. Taie formele alese; fără nimic ales, toate
formele foii. Cuțitul tras nu rămâne în desen, iar tăierea e cea din [Tăierea vectorilor](#taiere): exactă, cu bucățile la
locul lor și cu rolul lor de tăiere. Selecția rămâne cum era: fără nimic ales, rămâne nimic ales (tăieturile următoare au tot
toate formele foii), iar o formă aleasă care se taie e înlocuită de bucățile ei. Felul cuțitului se alege în bară:
- **Linie**: o tragere peste forme, din capăt în capăt; **Shift** dă pași de 15°, iar capetele se lipesc ca la desen (Alt
  inversează lipirea).
- **Pen**: nodurile cuțitului, ca în unealta [Pen](#pen) (clic = colț, tragere = curbă); **Enter** sau dublu clic taie,
  **Backspace** scoate ultimul nod, **Esc** renunță.
- **Liber**: tragi cu mâna; urma se netezește când ridici mausul, mai fin la zoom mare, cu colțurile ascuțite păstrate.
- **Formă**: un clic pe o formă care există deja (un text, un cerc, o piesă cu mai multe contururi) și ea devine cuțitul;
  rămâne neschimbată. Un text taie din placa de sub el literele și placa cu golurile lor (mijlocul unui „O” rămâne în placă).
  **Shift + clic** adaugă forme la cuțit (contururile lor se citesc împreună); clicul fără Shift, sau **Enter**, taie cu toate;
  **Esc** le lasă.
- **Foarfecă**: un clic pe conturul unei forme îl desparte acolo (lângă un nod, chiar în el): o cale închisă se deschide în
  punctul acela, una deschisă devine două forme. Un cerc deschis rămâne cerc, ca drum: două semicercuri. Capătul unei căi
  deschise nu se desparte.
- **Retează**: bucata conturului de sub maus, între cele mai apropiate două locuri unde îl trec alte contururi (ale formelor
  alese sau, fără nimic ales, ale tuturor formelor foii; și celelalte contururi ale aceleiași piese), se vede cu roșu, iar
  clicul o scoate. Cu ceva ales, formele alese sunt marginile, iar sub maus poate fi orice formă, chiar nealeasă. Ce rămâne
  stă în aceeași formă, ca un DXF cu liniile prelungite să rămână, după curățat, o singură formă: cele opt capete ale unui
  „#” lasă pătratul din mijloc. Un contur fără două locuri comune (o cale deschisă: fără niciunul) pleacă tot. Unde se trece
  singur un contur nu e un loc comun: acolo e treaba verificării. Liniile rămase nu se unesc între ele.

Cât tragi, urma e punctată, iar locurile unde taie se văd cu roșu. Tăierea se face când ridici mausul (la Pen, la Enter),
într-un singur pas de anulare (Ctrl+Z). Ce s-a tăiat (sau de ce nu) se spune în colțul pânzei.

Butonul **Opțiunile tăierii** (glisoarele de după felurile cuțitului; la Foarfecă și Retează nu e, ele n-au opțiuni)
deschide **Închide bucățile**, aceeași bifă ca în panoul Taie, apoi **Prelungește capetele**, **Păstrează**, **Între
bucăți** și **Îmbinarea**, aceleași ca în [panoul Taie](#taiere): un capăt oprit înăuntrul unei forme merge pe tangentă până
iese din ea, partea din dreapta sau din stânga sensului în care tragi pleacă în același pas, spațiul (sau suprapunerea) mută
cuțitul cu jumătate din lățime pentru fiecare parte, iar îmbinarea, doar la felul Linie (o tăietură dreaptă), pune modelul
ei pe tăietură. La felul Formă, părțile se cheamă **înăuntru** și **în afară**, iar **Șterge cuțitul** scoate formele-cuțit
după tăiere. Când o opțiune nu e cea implicită (și bucățile lăsate deschise), butonul are un punct roșu, iar sfatul din
colțul pânzei o spune. Cât tragi (Linie, Liber), capetele prelungite se văd punctate, iar partea care pleacă e estompată, cu
o nuanță roșie, peste formele pe care cuțitul le împarte de tot; cu spațiu sau suprapunere, fâșia lor se vede de o parte și
de alta a urmei, punctată mai rar; cu îmbinare, în locul fâșiei se văd dinții, pe formele pe care urma le trece de tot.

## Cotele și măsurarea
%% capitol: cote
%% acopera: unealta.cote, foaie.cote, vedere.cote, foaie.desen-din-cota

Unealta **Cote** (`D`; butonul ei stă în extensia barei, după Convertește) pune pe desen cote care arată o mărime: lungimea unei laturi, distanța dintre două puncte
pe X, pe Y sau dreaptă, raza sau diametrul unui cerc ori al unui arc, unghiul dintre două laturi. O cotă **nu se taie niciodată**: G-code-ul exportat e același cu și fără cote. Cotele sunt ale foii
pe care au fost puse (**Cotele foii**), se salvează cu proiectul și au culoarea lor pe pânză. Felul se alege în bara care se
deschide chiar lângă butonul Cote, în extensie:
- **Automată** (la început): un clic pe o latură dreaptă îi ia lungimea, iar un clic pe altă latură, înainte de locul liniei,
  face unghiul dintre ele (sau, la două laturi paralele, distanța dintre ele); un clic pe un cerc îi ia diametrul, pe un arc
  raza; altfel, două puncte, iar cota e orizontală dacă duci linia deasupra sau dedesubt, verticală dacă o duci la stânga sau
  la dreapta, aliniată dacă o duci între ele (**Shift**: aliniată oricum). Centrul unui cerc sau al unui arc și un punct numit
  de pe el (un cadran, un vârf, un mijloc) dau raza, care rămâne aceeași când rotești cercul (cu **Shift**, tot aliniata);
  cu **Cotele noi sunt legate de forme** pornită (în Setări › Cotele), un punct pus pe contur cu Ctrl dă cota obișnuită,
  iar cu ea oprită, centrul și un punct pus pe contur cu Ctrl dau tot raza. Un clic chiar pe un vârf sau pe mijlocul
  unei laturi începe o cotă din două puncte (pe o formă rotită, o orizontală între două vârfuri arată proiecția; lungimea
  adevărată o dă un clic pe latură); pe cadranul unui cerc, la fel, iar **Shift** + clic pe cadran ia cercul (diametrul);
- **Orizontală**, **Verticală**, **Aliniată**: două puncte, apoi locul liniei de cotă;
- **Rază**, **Diametru**: un clic pe un cerc sau pe un arc, apoi locul cifrei, înăuntru sau afară; linia trece prin punctul
  numit al cercului (vârf, mijloc, cadran) cel mai apropiat de cursor, legat. Pe o linie, o elipsă sau o curbă, refuzat, cu
  motivul în mesajul de jos (ca orice refuz al uneltei);
- **Unghi**: un clic pe o latură, apoi pe a doua; sau trei puncte: vârful, apoi câte unul pe fiecare latură. Apoi duci arcul în
  unghiul pe care îl vrei (dintre cele patru ale celor două drepte) și dai clic;
- **Lanț**: întâi o cotă din două puncte, ca la Automată (orizontală, verticală sau aliniată, după unde duci linia); apoi
  fiecare clic pe un punct pune o cotă nouă din capătul celei dinainte, cu linia pe aceeași dreaptă (la aliniată, la aceeași
  distanță de drumul ei). **Esc** încheie lanțul;
- **Linie de bază**: ca Lanțul, dar toate cotele pleacă din primul punct, iar fiecare linie nouă stă mai departe de formă cu
  două înălțimi de cifră, cât se văd pe ecran când o pui, de aceeași parte cu prima. Lanțul și linia de bază pornesc și dintr-o
  cotă orizontală, verticală sau aliniată deja pusă: o alegi, apoi alegi felul. Fiecare cotă e un pas de anulare;
- **Poziție**: X-ul sau Y-ul unui punct față de zero (cote ordinate, ca la găurile unei plăci). Clic pe punct, apoi duci
  linia: în sus sau în jos dă X-ul, la stânga sau la dreapta dă Y-ul; cifra stă la capătul liniei, fără săgeți. Zero-ul e
  originea foii, colțul din stânga-jos: cu XY0 al exportului tot acolo (implicit), cifrele sunt chiar coordonatele din
  program; cu alt colț sau cu centrul foii ca XY0, programul le are mutate cu cât e XY0 de colțul din stânga-jos, iar ca să
  le citești ca în program, pune zero-ul acolo. **Shift** + clic pe alt punct îl face zero pentru cotele de poziție pe care
  le pui după aceea (pe pânză se vede o cruce în cerc), iar **Shift** + clic din nou pe el te întoarce la originea foii; o
  cotă de poziție pusă ține zero-ul ei, iar o foaie nouă pornește iar de la originea ei. Cifra poate fi negativă (un punct
  la stânga sau sub zero). O linie prea scurtă se desenează totuși, la lungimea ei cea mai mică, deci cota nu dispare. În DXF, cu „Cote (DIMENSION)”, iese ca o cotă ordinate;
- **Măsoară** (`M`): două puncte, fără urmă. Distanța, Δx, Δy și unghiul față de orizontală se văd lângă cursor și în bara de
  jos; **Enter** (sau **Păstrează**) o face cotă aliniată, **Esc** o șterge. Cu **Toate foile pe pânză**, Măsoară se lipește și
  de punctele celorlalte foi, în așezarea lor de pe pânză; o măsură cu un capăt pe altă foaie nu se păstrează („Între foi: doar
  măsura”): foile sunt plăci separate, iar locul lor pe rând se schimbă cu ordinea din listă.
  **Unghiurile**, tot din Măsoară: ține cursorul pe un colț al unei forme (două laturi drepte care se întâlnesc) și îi vezi
  unghiul, fără niciun clic („Colțul: 90°”); **Enter** îl păstrează ca o cotă a unghiului. Pentru unghiul dintre două laturi
  oarecare, dă clic pe una, apoi pe cealaltă: lângă distanța dintre cele două puncte, măsura spune „Între laturi: …”, de
  partea în care ai dat clic (30° sau 150°, după caz), iar **Păstrează unghiul** îl face cotă. Dacă laturile sunt paralele,
  măsura spune distanța dintre ele. Un clic chiar într-un vârf măsoară punctul, nu latura.

**Distanțele vii:** cât tragi o formă aleasă, cât tragi de un mâner al uneltei Transformare (cu previzualizarea vie pornită,
în Setări › Pânza) sau cât desenezi o formă nouă, pe pânză apar linii punctate, cu cifra lor, de la cutia ei până la marginea
foii, în stânga și jos (unde e originea), și până la forma cea mai apropiată de ea pe orizontală și pe verticală, dacă e
destul de aproape pe ecran (implicit 50 px). La eliberare pleacă; nu intră în desen și nu se taie. Le oprești, sau schimbi
cât de aproape trebuie să fie vecinul, în Setări › Cotele › Măsurarea › **Cât desenezi**.

**Lungimea** (în meniul de clic dreapta): clic dreapta chiar pe conturul unei forme, apoi **Cotează lungimea laturii** (latura
de sub cursor: o linie, un arc sau o curbă, măsurată pe ea) sau **Cotează lungimea conturului** (tot conturul, deschis sau
închis, cu „L ” înaintea cifrei); unealta Cote pornește, cu cota nouă aleasă. Cota e o etichetă cu săgeată: săgeata atinge
latura la mijlocul ei, iar cifra stă pe un umăr orizontal, spre afara formei; trage de etichetă ca s-o muți. Pe un arc sau pe o
curbă, deasupra cifrei apare simbolul arcului. Cota rămâne legată de formă (cifra se schimbă cu ea); ștearsă forma, sau cu
**Dezleagă**, rămâne la ultima lungime văzută. În DXF, cu „Cote (DIMENSION)”, lungimea iese ca linii și cifre.

**Cotează selecția** (în meniul de clic dreapta): alegi piesele cu Selecția, clic dreapta, **Cotează selecția**; unealta Cote
pornește singură. Fiecare
piesă aleasă primește lățimea (dedesubt) și înălțimea (la dreapta) cutiei ei, legate de colțurile cutiei, deci o urmează la
mutare, rotire și scalare; liniile stau la distanța liniei de cotă din Setări. Toate cotele noi intră într-un singur pas de
anulare. O linie dreaptă primește doar lățimea sau doar înălțimea. O cotă care există deja (același fel, între aceleași puncte)
nu se pune din nou: dacă piesele alese le au pe toate, nu se schimbă nimic, iar mesajul de jos spune asta.

**Cotează găurile** (în meniul de clic dreapta): alegi cercurile cu Selecția (și piese care au cercuri), clic dreapta,
**Cotează găurile**; unealta Cote pornește singură. Centrul fiecărui cerc primește o cotă de poziție pe X (liniile în sus,
deasupra celui mai de sus cerc) și una pe Y (liniile la stânga celui mai din stânga), față de originea foii, legate de cerc,
toate într-un singur pas de anulare. Când două cifre s-ar atinge, linia face un mic cot. Două cercuri cu același centru
primesc o singură pereche; o gaură deja cotată nu se cotează din nou. Un „D” sau o formă care nu e cerc se sare.

Pusul: clic pe primul punct, clic pe al doilea, apoi duci linia de cotă unde vrei și dai al treilea clic; **Esc** renunță la
cota începută. Între primul și al doilea punct, lângă linia punctată, se vede valoarea pe care o va avea cota (la Automată, Δx
și Δy). Punctele se lipesc de vârfuri (un pătrat lângă cursor), de mijlocul laturilor (un triunghi), de centrele
cercurilor și ale arcelor (un cerc), de cadranele cercurilor (un romb), de colțurile și mijloacele cutiei unei forme, de
colțurile, mijloacele și centrul foii și de grila pornită. Cu **Ctrl**, cel mai apropiat punct de pe contur; **Alt**
inversează lipirea, ca peste tot.

O cotă pusă pe punctele unei forme e **legată** de ea: mutată, rotită, scalată, oglindită sau înclinată forma (și din
panou), cota o urmează și își schimbă cifra. **Ștearsă forma, cotele puse pe ea se șterg odată cu ea** (și cele dintre
ea și altă formă), în același pas de anulare: Ctrl+Z le întoarce pe toate, legate ca înainte. Mutată forma pe altă
foaie, cu alte noduri (un nod adăugat sau scos) ori înlocuită de altă formă (unită, scăzută, tăiată), cota se
**dezleagă**: rămâne în ultimul loc văzut, punctată, în roșu, în același pas de anulare (Ctrl+Z le întoarce pe
amândouă). „Duplică foaia” copiază și cotele, legate de formele copiei.

Cu unealta Cote, un clic pe linia unei cote o alege: capetele ei se trag pe alt punct (se leagă din nou de el), linia se
trage (lipită la 1 mm; cu **Alt**, liberă) sau se mută cu săgețile (1 mm; Shift: 10 mm, Alt: 0,1 mm; la rază, diametru și unghi, sus și dreapta duc cifra sau
arcul mai departe, jos și stânga mai aproape), **Delete** o șterge. Tras, arcul unui unghi trece și în alt unghi dintre laturi. Cu Selecția și cu celelalte unelte,
cotele nu se aleg: clicul trece la forma de sub ele. Un dublu clic pe o cotă, cu orice unealtă, trece la Cote, cu ea aleasă.

Cu o cotă aleasă, **panoul de proprietăți** arată doar ce e al ei: felul; **valoarea exactă**, cu toate cifrele, și
**Copiază** (o pune în clipboard); legătura (legată de formă, liberă sau dezlegată, cu motivul) și **Dezleagă** (capetele
rămân unde sunt, iar cota nu mai urmează forma); la o cotă dezlegată (după un boolean, o tăiere sau o reparație), **Leagă din
nou** leagă fiecare capăt de punctul formei aflat exact unde a rămas, iar un capăt fără punct acolo rămâne dezlegat; **textul**, în care `<>` e valoarea, cu prefixul ei (de exemplu „4× <>” dă
„4× Ø10”; gol, se vede doar valoarea); **distanța liniei** de cotă, în mm (la rază și diametru, **locul cifrei** față de cerc,
pozitiv afară; la unghi, **raza arcului**); **Șterge**. Distanța dintre două laturi paralele oblice e o cotă liberă: un desen
fix, fiindcă piciorul ei pe a doua latură nu e un punct al formei.

**Cota schimbă desenul** (cota conducătoare): cu unealta Cote, dublu clic pe o cotă (sau **Schimbă valoarea…** în panoul ei)
deschide un câmp peste cifră, cu valoarea exactă; scrii valoarea nouă și apeși **Enter** (**Esc** renunță). Între două forme
(o orizontală, o verticală sau o aliniată), forma de la capătul pus al doilea se mută pe direcția cotei, iar cea de la
capătul întâi rămâne pe loc. Cu ambele capete pe aceeași formă (o lățime, o înălțime), forma se întinde, cu capătul întâi
fix. La rază și diametru, cercul crește sau scade, cu centrul pe loc. La unghi, forma laturii a doua (cea pusă a doua) se
rotește în jurul vârfului, cât să ajungă la unghiul scris, pe aceeași parte; latura întâi rămâne pe loc, deci latura a
doua trebuie să fie pe o singură formă, alta decât a laturii întâi. Unghiul se scrie în grade, între 0° și 180°, zecimal
(„22,5”) sau în grade-minute-secunde („30°15'”). Totul e un singur pas de anulare. Valoarea se scrie în unitatea cifrelor
(în inch, și ca fracție: „1 1/2”). La lungime, forma crește sau scade la fel pe toate direcțiile, deci latura (dreaptă
sau curbă) ori conturul ajunge exact la valoare: la o latură, capătul ei întâi rămâne pe loc; la contur, mijlocul formei.
Cota trebuie să aibă toate punctele legate de forme; cota de poziție nu schimbă desenul, iar o aliniată oblică pe aceeași
formă nu o poate întinde: motivul apare sub câmp. După
Enter, cota rămâne o cotă obișnuită: nu ține desenul la valoare când altceva îl mută.

**Sfatul de jos** începe cu numele felului ales („Orizontală: Alege primul punct…”), ca să știi ce cotă pui fără să cauți
iconița aprinsă.

**Aria unei forme:** în Măsoară, un clic liber (nu pe un punct, o latură sau o curbă) în interiorul unei forme închise
arată aria ei (fără găuri), perimetrul (cu găurile) și cutia, cu **Copiază**; Esc o șterge. Cu **Alt**, același clic pune
primul punct al unei măsuri obișnuite. Lungimea unei căi deschise o dă **Cotează lungimea conturului**, din clic dreapta.

**Distanța dintre două forme:** în Măsoară, **Shift + clic** pe o formă (pe conturul ei sau în ea), apoi **Shift + clic**
pe alta: distanța cea mai mică dintre contururile lor, cu linia ei pe pânză. Dacă una dintre ele are un profil exterior, iar
distanța e mai mică decât freza lui (cea mai mare, dacă au amândouă), măsura spune „Sub freza T1 Ø6”: freza nu încape între
ele. Esc sau un clic obișnuit o șterg; nu rămâne nimic în proiect.

**Mai multe cote deodată:** cu unealta Cote, un clic alege o cotă, iar **Shift + clic** adaugă alta la cele alese (sau o
scoate). Prima aleasă e referința; panoul ei spune câte sunt alese și are două butoane, pentru cotele orizontale, verticale
și aliniate: **Aliniază cotele** pune linia fiecăreia la aceeași distanță de punctele ei ca prima, iar **Depărtează
cotele** (doar paralele) le așază una după alta, de la formă în afară, la pasul liniilor de bază (două înălțimi de cifră),
cea mai apropiată de formă rămânând pe loc. Fiecare e un pas de anulare.

**Cifrele care s-ar suprapune** se mută singure pe linia lor, una lângă alta (doar la cotele orizontale, verticale și
aliniate), pe pânză și în export; liniile rămân unde sunt, iar în desen nu se schimbă nimic. Când nu e loc pe linie,
cifra rămâne pe loc.

**Toleranța** (în panoul cotei alese): **Fără** (implicit), **Simetrică (±)**, cu abaterea ei (implicit 0,1), sau **Cu abateri
(+ / −)**: abaterea de sus și cea de jos, cu semnul lor (cea de sus nu poate fi sub cea de jos). Abaterile sunt în mm (la
unghi, în grade), cel mult 100, și se scriu după cifră, în unitatea și cu zecimalele cifrelor din Setări: „100 ±0,1”,
„100 +0,2 -0,1” (zero, fără semn); cu unitatea arătată, ea vine la capăt („100 ±0,1 mm”). În textul cotei, toleranța stă
lângă valoare, în locul lui `<>`. Ca orice cotă, nu se taie; la export intră în cifrele cotei (și în textul cotei DIMENSION).

**Fă desen din cotă** (în panoul cotei alese): desenul cotei devine o piesă obișnuită, exact unde era cota: liniile și cifrele
ca trăsături (cifrele cu fontul cu o singură linie), capetele ca mici contururi închise. Piesa nouă n-are nicio tăiere: e
aleasă, cu Selecția, iar în secțiunea **Tăierea** îi dai un rol (gravura pe linie, de exemplu); de acolo merge ca orice
formă. Cu bifa **Șterge cota**, cota pleacă odată cu desenul, în același pas de anulare; fără ea, cota rămâne.

În **listă**, sub piesele foii active, rândul **Cote (N)**: deschis, arată cotele foii (valoarea, felul, „dezlegată”), iar un
clic pe una trece la unealta Cote, cu ea aleasă. **Ochiul** de pe rândul unei foi cu cote (lângă numele ei, înaintea lui
**⋯**) ascunde toate cotele foii pe pânză, și ale unei foi care nu e cea activă (nu le șterge; cu unealta Cote se văd
oricum). **Arată cotele** (din **Caută o comandă**) le ascunde sau le arată pe toate, ca setarea „Cotele
pe pânză”. Cu **Toate foile pe pânză**, cotele foilor vecine se văd estompate, lângă foile lor (sau ascunse, din Setări).

Cum arată cotele (cifrele, unitatea, capetele, liniile de extensie, culoarea) și cum se comportă unealta se alege în
fereastra **Setări**, secțiunea **Cotele**: din ⚙ al barei uneltei, din meniul contului sau cu `Ctrl+,`.

## Setările
%% capitol: setari
%% acopera: vedere.setari

Fereastra **Setări** (`Ctrl+,`; și din meniul contului, „Setări…”, din **Caută o comandă** și din ⚙ al uneltei Cote) ține
setările aplicației, nu ale unui proiect: fiecare schimbare se aplică pe loc și se ține în acest browser. Secțiunile stau în
stânga: **Cotele**, **Pânza**, **Bara**, **Mașina mea**, **Banca de burghie** și **Mandrina și motorul**. În **Pânza**, **Previzualizarea vie la scalare și rotire** (pornită implicit): cât tragi de
un mâner al uneltei Transformare, forma se desenează cum ar ieși, iar cotele legate de ea își arată măsura; oprită, se vede
doar conturul cutiei, iar forma și cotele se schimbă la eliberare (de folosit pe desene foarte mari, dacă pânza se mișcă
greu). În **Cotele**, sus stă **cota de probă**, desenată cu setările de acum; fiecare grup are **Înapoi la
implicit**. Un număr se scrie cu virgulă sau cu punct; unul în afara marginilor rămâne în câmp, spus în roșu, și nu se ține.
**Închide** (sau Esc) închide fereastra.

În **Bara** stau **culorile categoriilor**. Rândul de sub bara de unelte are șapte grupuri de butoane, despărțite de linii:
alinierea și distribuirea; oglindirea și înclinarea; copierea și offsetul; formele (unirea, scăderea, legarea căilor,
gruparea); tăierea, conversia și cotele; verificarea vectorilor; vederea 3D. Cu **Culori pe categorii** (pornită implicit),
fiecare grup are un fundal de culoarea lui, ca să-l găsești dintr-o privire. Pentru fiecare categorie alegi culoarea din
listă (albastru, turcoaz, verde, galben, portocaliu, roșu, roz, violet, gri) sau **Fără culoare**; mostra de lângă nume o
arată. **Tăria culorilor** (discretă, normală, puternică) schimbă cât de tare e fundalul, la toate deodată. Cu bifa oprită,
bara rămâne fără fundaluri, iar alegerile se păstrează pentru când o pornești la loc. **Înapoi la implicit** pune culorile
de la început. Culorile se țin în acest browser.

În **Mașina mea** stau alegerile exportului care sunt ale mașinii tale, aceleași ca în fereastra exportului (vezi [Mașina
mea](#export)): **Postul**, **Unitățile**, **Originea XY0**, **Z0**, **Z-ul sigur**, ce face mașina **La final** (cu X și Y
pentru un punct), **Supracursa** cu bifa ei și **Setările $$ ale controlerului**, lipite. O schimbare de aici o vede fereastra
exportului la deschiderea următoare, iar una din fereastră se vede aici. **Înapoi la implicit** pune valorile de pornire (GRBL
1.1, mm, colțul stânga-jos, Z0 sus, Z sigur 5 mm, fără parcare și fără supracursă). Schimbarea frezei se alege doar în fereastra
exportului (depinde de post și de frezele programului) și se ține și ea.

Cu **contul deschis**, Mașina mea stă și în cont: pe alt calculator, cu același cont, vine singură, la câteva secunde după ce
intri în cont (fără să deschizi Setările), deci fereastra exportului pornește cu ea. O schimbare (din fereastra exportului, de
aici sau citită de la mașină) pleacă în cont la 2 secunde după ultima, iar rândul de sub titlu spune cum stau valorile, ca la
cote. Dacă aceeași valoare s-a schimbat altfel aici și pe alt calculator, o bandă întreabă: **Păstrează-le pe ale mele** sau
**Ia-le pe cele din cont**; până alegi, rămân cele de aici și nu pleacă nimic. Fără cont, Mașina mea stă doar în acest browser.

Setările $$ nu trebuie lipite de mână: cu mașina legată în fereastra [Mașina](#masina), **Citește setările de la mașină** îi cere
controlerului `$$` și pune liniile primite (`$0=…`, `$110=…`) în câmpul lor, în locul celor de acolo; sub buton scrie câte setări
a pus. E doar o citire: controlerului îi pleacă doar `$$` (o vezi în jurnalul Mașinii, cu răspunsul ei), iar în setările lui nu se
schimbă nimic. Fără fereastra Mașina deschisă, fără legătură, cu o lucrare pornită, în alarmă, cât mașina n-a spus încă că stă
pe loc (Idle; și imediat după legare, până la primul ei raport) sau cât răspunde la altă comandă, butonul e oprit și spune de ce;
pornește singur când mașina e gata. Citirea pleacă pe loc sau deloc, deci nu stă niciodată în fața lui **Deblochează**. Dacă
legătura cade înaintea răspunsului sau controlerul răspunde cu o eroare, câmpul rămâne cum era.

În **Banca de burghie** descrii capul de găurire al mașinii, dacă are unul: burghiele de lângă ax, coborâte fiecare de un
piston. **Adaugă un burghiu** pune unul nou la 32 mm după ultimul (pasul băncilor de mobilier), Ø5 la 118°, cu codurile
`M64 P<n>` și `M65 P<n>` (ieșirile digitale imediate ale grblHAL și FluidNC; programul oprește întâi mașina, cu `G4 P0`); le
schimbi după mașina ta. Pentru fiecare: numărul în bancă, decalajul pe X și pe Y față de ax (și negativ, cu „-” în față), vârful coborât față de vârful
sculei din ax (Z), diametrul, unghiul vârfului (de la 100°) și codurile care îl coboară și îl ridică. Banca are și codurile
motorului ei (goale, dacă n-are un motor al ei) și pauza după coborâre, cât coboară pistoanele. Un cod e un `M` cu 1–3 cifre,
cel mult cu `P`, `Q` sau `E` întregi (de pildă `M64 P1`), dar nu unul care oprește programul, axul sau scula (`M0`–`M6`,
`M30`, `M60`, `M61`): altceva e spus în roșu și oprește banca. Două burghie cu același număr sau în același loc se refuză. Cu
**Folosește banca de burghie la export**, găurile în centru cât un burghiu al ei se fac cu banca (vezi [Găurirea](#export));
oprită, ca până acum. Banca e a mașinii, nu a proiectului: se ține în acest browser.

În **Mandrina și motorul** descrii piulița care strânge freza și motorul mașinii, ca exportul să spună dacă ar atinge lemnul
într-o tăietură adâncă (doar pe frezele cu **lungimea liberă** scrisă în „Frezele mele”). **Forma mandrinei** e un
**Cilindru** (o piuliță ER, cu **Diametrul mandrinei**) sau un **Con** (o piuliță subțiată spre freză, cu **Diametrul de jos**,
la fața piuliței, și **Diametrul de sus**); apoi **Înălțimea mandrinei** (de la fața piuliței până la motor), **Diametrul
motorului** (partea cea mai lată de deasupra) și **Marja** (lemnul mai aproape decât atât e socotit atingere). Desenul de
deasupra câmpurilor le arată din lateral. Valorile de pornire (cilindru Ø32 × 20 mm, motorul Ø80 mm, marja 1 mm) sunt doar
de început: **se măsoară pe mașina ta**, cu un șubler, cu piulița strânsă. **Înapoi la implicit** le pune la loc. Sunt ale
mașinii, nu ale proiectului: se țin în acest browser.

Cu **contul deschis**, setările cotelor stau și în cont: pe alt calculator, cu același cont, vin singure, la deschiderea
ferestrei Setări sau a uneltei Cote. O schimbare pleacă în cont la 2 secunde după ultima, iar rândul de sub titlu spune cum
stau (în cont, fără rețea, sau doar în acest browser, dacă planul contului nu scrie în cont). Dacă aceeași setare s-a
schimbat altfel aici și pe alt calculator, o bandă întreabă: **Păstrează-le pe ale mele** sau **Ia-le pe cele din cont**;
până alegi, rămân cele de aici și nu pleacă nimic. Fără cont, setările stau doar în acest browser, ca până acum.

- **Cifrele:** unitatea (mm, cm, inch, inch în fracții; desenul rămâne în mm), zecimalele (automat: 2, în inch 3; sau 0–6),
  în fracții fracția cea mai mică (1/2 … 1/64; cifra se scrie simplificată: 1 1/2, 3/8), zerourile de la
  coadă (tăiate sau păstrate), rotunjirea (la zecimale sau la un pas, de exemplu 0,5), separatorul zecimal (după limba
  aplicației, virgula sau punctul), unitatea scrisă după cifră, înălțimea pe ecran (8–32 px), înălțimea pe hârtie (1–20 mm) și
  locul cifrei (deasupra liniei, în linie, cu linia întreruptă, sau mereu orizontală). **Pe pânză, cotele au aceeași mărime
  pe ecran la orice zoom:** cifra are înălțimea pe ecran, iar săgețile și golurile o urmează, deci se citesc și pe o foaie de
  câțiva metri. Privite de foarte departe (sub pragul de zoom al aplicației, 6 % din fabrică), se micșorează odată cu desenul, ca să nu acopere foile. Înălțimea pe
  hârtie e a exportului, a raportului foilor și a lui **Fă desen din cotă**.
- **Liniile și capetele:** capetele (săgeată plină, săgeată deschisă, bară oblică, punct sau fără) și mărimea lor, liniile de
  extensie (arătate sau ascunse), golul lor față de formă, depășirea liniei de cotă și distanța liniei de cotă la
  **Păstrează** din Măsoară și la **Cotează selecția**. Mărimile se dau în mm pentru cifrele de pe hârtie; pe pânză se
  păstrează proporția lor față de cifră (distanța de 10 mm, la cifrele de 3,5 mm, e de aproape trei înălțimi de cifră).
- **Raza, diametrul, unghiul:** prefixele razei și diametrului (implicit „R” și „Ø”; cel mult 8 semne, gol: fără), unghiurile
  în grade zecimale (30,5°) sau în grade, minute și secunde (30°30′0″), zecimalele unghiului (0–4; în grade-minute-secunde, ale
  secundelor) și linia razei (din centru, din afară, sau după locul cifrei: din centru cu cifra înăuntru, din afară cu cifra
  afară).
- **Comportamentul:** dacă cotele noi sunt legate de forme, cu ce fel pornește unealta (Automată sau ultimul folosit), ce
  urmează după o cotă (rămâne unealta Cote sau înapoi la Selecție), dacă se văd cotele pe pânză (ascunse, se văd doar cu
  unealta Cote), cotele foilor vecine (estompate sau ascunse), sub câți pixeli pe ecran se ascund cifrele și culoarea cotelor
  (a temei sau aleasă). **Notele operațiilor pe pânză** (oprite implicit) scriu deasupra fiecărei piese ce îi face mașina și
  cât de adânc, de pildă „V-carve 3 mm” sau „Exterior prin” (o tăietură cel puțin cât foaia). Se citesc din operații la
  fiecare desen, deci se schimbă singure odată cu rolul; nu stau în proiect și nu ies în export. **Găurile numărate pe pânză**
  (oprite implicit) scriu o dată cercurile cu același diametru și aceeași tăiere, lângă cel mai de sus dintre ele, cu o
  săgeată spre el: „4× Ø8 prin”, „Ø6 adânc 5 mm”; un cerc fără operație e doar „Ø10”. **Alege cota nouă după punere** (oprită implicit): după ce pui o cotă,
  panoul trece pe ea, ca s-o editezi fără încă un clic; nu în lanț și nici în linia de bază.
- **Lipirea:** punctele de care se lipesc capetele (vârfurile, mijloacele, centrele, cadranele, cutia, foaia, grila),
  toleranța în pixeli și punctul cel mai apropiat de pe contur (cu Ctrl, mereu sau niciodată).
- **Măsurarea:** ce arată Măsoară (distanța, Δx și Δy, unghiul) și unde (lângă cursor, în bara de jos).
- **Exportul:** dacă bifa „Cu cotele” din [exportul vectorilor](#vectori) pornește pusă, numele stratului cotelor (litere fără diacritice,
  cifre, „_” și „-”, cel mult 31, nu numele altui strat; implicit COTE), culoarea lui (în DXF, și cea mai apropiată dintre
  culorile AutoCAD de bază), grosimea liniilor cotelor în PDF și SVG (0,05–1 mm, implicit 0,1), **Cotele în DXF** (**Cote
  (DIMENSION)**, implicit: în AutoCAD și LibreCAD rămân cote; sau **Linii și cifre**, pentru programele care nu știu cotele) și
  **Cifrele** (**Trăsături**, implicit: aceleași în orice program, fără fonturi; sau **Text**, de editat în alt program, dar
  desenat cu fontul lui), apoi dacă bifa „Cu notele operațiilor” din exportul vectorilor pornește pusă (implicit, nu) și
  **Notele** (**Text**, implicit; sau **Trăsături**, cu fontul cu o singură linie al cifrelor).
- **Raportul foilor:** dacă bifele „Cu cotele” și „Cu notele operațiilor” din [raportul foilor](#raport) pornesc puse
  (implicit, nu).

## Conversia vectorilor
%% capitol: conversie
%% acopera: editare.conversie, document.converteste

**Convertește** (butonul cu poligonul care devine cerc, lângă Taie, în extensia barei) schimbă forma formelor alese, fără să
le schimbe locul, numele sau operațiile. Panoul are cinci blocuri, fiecare cu butonul lui:
- **Arce în locul curbelor**: fiecare curbă devine arce și linii, fără să se abată de ea mai mult decât **toleranța**
  (implicit 0,01 mm); liniile și arcele rămân. Cu **și liniile scurte care stau pe un cerc** (bifată implicit), un șir de
  linii scurte ale căror vârfuri stau pe un cerc (o polilinie dintr-un DXF) devine un arc, de cel mult o jumătate de cerc;
  colțurile (unde drumul se întoarce cu peste 30°) și liniile lungi rămân.
- **Netezește**: șirurile de linii scurte (o polilinie dintr-un DXF, treptele unei trasări) devin curbe netede, fără să se
  abată de ele mai mult decât **toleranța** (implicit 0,01 mm). Liniile mai lungi de **Păstrează liniile mai lungi de**
  (implicit 5 mm), arcele și curbele rămân, iar curba nouă se leagă de ele fără frântură; colțurile ascuțite (unde drumul se
  întoarce cu peste 60°) rămân colțuri. Treptele mai mici decât de patru ori toleranța nu sunt colțuri: ca o trasare în
  trepte să devină o curbă, alege o toleranță cât treptele.
- **Anvelopă**: formele alese se întind între două curbe-ghid, ca un text pe un arc, dar întregi. Ghidurile sunt **ultimele
  două forme alese** (Shift + clic), fiecare o singură cale deschisă (o linie, un arc, o curbă): cea mai de jos ține marginea de
  jos a formelor, cealaltă marginea de sus, oricare ai ales-o întâi; ghidurile rămân. **Pe lungimea ghidurilor** (implicit),
  lățimea formelor se întinde pe toată lungimea fiecărui ghid, pornind din capătul lui din stânga; **Pe X**, fiecare punct
  rămâne la x-ul lui și doar urcă sau coboară între ghiduri (ghidurile trebuie să meargă doar spre dreapta și să acopere
  lățimea formelor); **Pe normală**, fiecare coloană a formelor rămâne perpendiculară pe ghidul de jos, iar ghidul de sus
  dă doar înălțimea ei, oricât de lung ar fi (literele stau drepte pe un arc; ghidul de jos n-are voie colțuri, iar
  perpendiculara lui trebuie să întâlnească peste tot ghidul de sus). **Deformează** face din fiecare formă linii și curbe, fără să se abată de forma întinsă mai mult decât
  **toleranța** (implicit 0,01 mm); un cerc sau un dreptunghi devin căi. Cu două linii drepte și paralele, un dreptunghi
  rămâne patru linii. Un text ales singur rămâne text (vezi [Textul](#text)).
- **În cerc**: **doar dacă e cerc** (toleranța implicită 0,1 mm), forma devine cercul care trece prin nodurile ei, dacă stă
  toată la cel mult toleranța de el: un cerc Ø100 desenat cu 64 de laturi rămâne Ø100 (laturile lui se abat de cerc cu
  0,06 mm). **Cu diametrul** dat (implicit 8 mm), orice formă închisă devine cercul acela, în centrul cutiei ei: semnele de
  găurire dintr-un DXF devin cercuri, pe care le poți găuri.
- **În dreptunghi**: **doar dacă e dreptunghi** (0,1 mm), forma devine cel mai mic dreptunghi din jurul ei, oricât de rotit,
  cu colțurile rotunjite dacă le are. **Cu mărimea** dată (implicit 40 × 20 mm), orice formă închisă devine dreptunghiul
  acela, drept pe foaie, în centrul cutiei ei. O formă găurită nu devine dreptunghi: găurirea cere un cerc.

Abaterea se măsoară pe toată forma, la noduri și pe laturi, în ambele sensuri. O formă întinsă inegal (mai mult pe o axă
decât pe cealaltă) nu primește arce. Mesajul de jos, în mijlocul pânzei, spune ce s-a făcut (formele, curbele înlocuite, arcele și liniile noi, abaterea
cea mai mare; cu **Anulează**) sau de ce nu s-a schimbat nimic: cât de departe e cea mai apropiată de un cerc sau de un dreptunghi, câte erau căi
deschise (doar formele închise devin cerc sau dreptunghi). O formă pusă de mai multe ori întreabă întâi: vezi [Piesele puse
de mai multe ori](#piese-legate). Fiecare conversie (**Convertește vectorii**, din panou) e un singur pas de anulare
(Ctrl+Z).

## Verificarea vectorilor
%% capitol: verificare
%% acopera: vectori.verifica, document.repara

**Verifică vectorii** (butonul cu nodul încercuit, după boolean și degrupare, în extensia barei) caută ce poate strica o
tăietură, fără să schimbe nimic în proiect:
- **duplicate**: aceeași formă pusă de mai multe ori în același loc (și între piese): prima rămâne, celelalte sunt copii;
  freza le-ar tăia pe toate, iar exportul refuză contururile care se ating;
- **intersecții**: două forme care se taie, se ating sau au o bucată comună (o latură comună e o suprapunere);
- **autointersecții și bucle**: o formă care se taie singură, cu aria buclei mai mici și cât e ea din formă; sub pragul
  „Bucla mică” (implicit 1 %), bucla e „mică”, ca nodurile încurcate dintr-un import;
- **noduri prea apropiate**: un segment mai scurt decât toleranța, sau nodurile a două forme mai apropiate de atât (de
  exemplu capetele a două căi care ar trebui să fie una);
- **forme deschise**: fiecare cale deschisă, cu distanța dintre capete.

**Toleranța** (implicit 0,01 mm) e distanța sub care două noduri sunt același loc, iar două forme sunt aceeași. Cu forme
alese și bifa **Doar formele alese**, verificarea le cercetează doar pe ele, între ele; altfel, toată foaia. Cât panoul e
deschis, lista se reface singură după fiecare schimbare. Merge la fel pe vectorii desenați și pe cei importați.

Pe pânză, fiecare problemă are un cerc, de aceeași mărime la orice apropiere: **roșu** în aceeași formă, **verde** între
forme; o suprapunere e o linie groasă, iar golul unei căi deschise o linie punctată. Un clic pe un rând alege formele lui
și îi mărește cercul.

Verificarea te ajută întâi să găsești greșelile; desenul rămâne al tău. Câteva se pot repara din panou
(**Repară vectorii**), fiecare cu un singur pas de anulare (Ctrl+Z). Ce s-a reparat (sau de ce nu) se spune jos, în
mijlocul pânzei, cu **Anulează** lângă o reparație făcută:
- **Scoate toate copiile**, sub lista duplicatelor: rămâne prima formă din fiecare grup, cu operația ei. O copie cu o
  operație pe care prima n-o are rămâne și ea, iar rândul spune câte au rămas;
- **Închide**, pe o cale deschisă cu capetele la cel mult **Închide sub** (implicit 1 mm): sub toleranță capetele se
  lipesc, peste ea se adaugă o linie dreaptă între ele. Operația rămâne aceeași; rolul îl schimbi din panoul de
  proprietăți. O cale cu capetele mai departe (o linie de gravat) rămâne deschisă, fără buton;
- **Scoate** sau **Desparte**, pe bucla unei forme închise: sub pragul „Bucla mică” bucla se scoate, iar conturul trece
  drept prin încrucișare; peste prag, bucla devine o formă separată, în aceeași piesă și cu aceeași operație (un „8”
  devine două forme, care se ating în punctul de încrucișare). **Repară toate buclele** le face pe toate deodată;
- **Unește**, pe nodurile prea apropiate din aceeași formă: șirul de segmente scurte devine un singur nod. **Unește toate
  nodurile** le face pe toate. Capetele a două căi se leagă, pe rândul lor, cu **Leagă** (prin lipire: devin o singură cale),
  iar **Leagă toate căile** le leagă pe toate (vezi Legarea căilor); celelalte noduri a două forme doar se arată.

În aranjamentul Atelier, fiecare problemă e un card: textul sus, dedesubt **Arată** (alege formele și mărește cercul
problemei, ca un clic pe rând) și reparațiile ei, ca butoane mari.

Intersecțiile dintre forme doar se arată: pot fi voite, fiindcă freza urmează fiecare formă cu rolul ei, iar exportul
spune ce nu se poate tăia. O formă dintr-o piesă pusă de mai multe ori nu se repară de aici, fiindcă reparația le-ar
schimba pe toate: rândul spune de câte ori e pusă.

## Frezele mele
%% capitol: freze
%% acopera: vedere.freze

Fereastra **Frezele mele** ține frezele tale. Se deschide din meniul **Cont** (rândul **Frezele mele…**) sau din paleta de
comenzi. Merge și fără cont și fără rețea: fără cont, biblioteca stă în acest browser; cu contul deschis, stă în contul tău
și o ai pe orice calculator pe care intri în cont (vezi mai jos). O freză din bibliotecă o alegi pentru formele alese în
secțiunea Tăierea a panoului de proprietăți (vezi [Operațiile de tăiere](#operatii)) și, pe fiecare operație, în fereastra
exportului (lista **Din frezele mele**, vezi [Exportul G-code](#export)).

**Lista**, în stânga, are frezele pe feluri (Plate, În V, Gravare), fiecare cu silueta mică, T-ul preferat, turația și
avansul. **Caută o freză** filtrează după nume, iar butoanele **Toate**, **Plate**, **În V** și **Gravare** arată un singur
fel. O freză aleasă își arată în dreapta **fișa**, doar de citit: felul, silueta la scară, geometria, valorile de lucru și
nota, cu butoanele **Editează**, **Duplică** și **Șterge…**. Pe telefon, lista vine întâi; fișa unei freze se deschide pe tot
ecranul, iar **Frezele** te întoarce la listă.

**Listă** și **Configurator**, lângă filtre, aleg cum lucrează fereastra: în **Listă** (cum pornește), editorul se deschide
doar la **Editează** și la **Freză nouă**, iar după **Salvează** sau **Renunță la schimbări** te întorci la fișă (pe telefon,
**Fișa** face același lucru); în **Configurator**, o freză aleasă se deschide direct în editor, cu **Duplică** și **Șterge…**
acolo. Alegerea rămâne ținută în acest browser.

**Grupurile** sunt ale tale. O freză fără grup stă pe felul ei (Plate, În V, Gravare), ca la început. Lista **Grupul** din
fișă o mută: în alt grup, înapoi **Fără grup (pe fel)** sau, cu **Grup nou…**, într-un grup nou, cu numele scris (cel mult
40 de caractere). Grupurile tale vin primele în listă, după nume; **✎** de lângă titlul unui grup îl redenumește, cu toate
frezele lui (un nume care e deja al altui grup le unește, iar un nume gol le întoarce pe felurile lor). Grupul merge cu
freza în fișier și în cont.

**Catalogul**, sub frezele tale (**Catalogul (149)**, strâns la început), are frezele obișnuite: plate de la Ø1 la Ø19,05,
de planare de la Ø19,05 la Ø50,8, în V (30°–150°), de gravare (10°–60°, cu vârful de 0,1–0,5), bile, toroidale, conice cu
vârf rotund, burghie, rotunjiri, ogee, ogee roman și panouri ridicate, cu mărimile în milimetri și în țoli (nota „1/4"”). Valorile lor de lucru sunt de pornire, din diametru, de verificat pe materialul tău. O freză din
catalog își arată fișa; **Pune în frezele mele** o copiază în bibliotecă, cu primul T liber, iar **Pune toate**, lângă un
grup, și **Pune tot ce vezi**, lângă titlu (după căutare și filtru), pun mai multe deodată. O freză care e deja la tine
(același fel, diametru, unghi, vârf, rază și treaptă) nu se pune a doua oară: fișa spune **E deja în frezele mele.**

**Bila, toroidala și profilurile** (rotunjirea, ogee-ul, ogee-ul roman, panoul ridicat) se aleg și în proiect: bila și
toroidala pe linie, în buzunar și pe o parte, profilurile pe linie (o canelură) și pe o parte (o margine profilată). **Conica și burghiul** stau
în biblioteca ta și în catalog, cu **în curând în proiect**: în secțiunea Tăierea se aleg abia când aplicația le va putea
tăia. O freză de canelură (cu vârful rotund, „core box”) e o **Bilă**.

**Desenată** e o freză cu silueta desenată de tine, punct cu punct: o freză de profil pe care n-o are catalogul (o margine
făcută la comandă, o freză cu trepte). Se alege în proiect ca profilurile: pe linie (o canelură) și pe o parte (o margine
profilată, cu fundul plat). În editor, **Silueta desenată** are desenul la scară, lista **Pornește de la…** și tabelul
punctelor:
- fiecare punct are **r**, distanța de la axa frezei, și **h**, înălțimea de la vârf, în mm. Primul punct e vârful frezei, fix
  în (0, 0); r crește de la un punct la altul, iar h nu scade (silueta nu coboară). Ultimul punct dă diametrul: r-ul lui e
  jumătatea diametrului. Între 2 și 200 de puncte;
- **+** adaugă un punct după cel de pe rând (la mijloc între două puncte; după ultimul, cu 1 mm mai departe), iar **✕** scoate
  punctul;
- pe desen, un punct se trage cu mausul (sau cu degetul): se lipește la 0,1 mm și rămâne între vecinii lui. Cu focusul pe un
  punct, săgețile îl mută cu 0,1 mm, iar cu Shift, cu 1 mm;
- **Pornește de la…** copiază silueta unei freze din biblioteca ta sau a unui profil din catalog (rotunjire, ogee, ogee roman,
  panou ridicat), pe care o schimbi apoi. Un arc devine linii, la cel mult 0,001 mm de el;
- o greșeală (r care nu crește, h care scade) se spune sub tabel, cu numărul punctului, iar rândul lui e roșu.

Punctele se țin la 0,0001 mm. Fișa unei freze desenate arată diametrul, **Înălțimea siluetei** și **Punctele siluetei**.

**Freză nouă** deschide editorul, cu câmpurile:
- **Numele**: gol, freza primește numele propus din fel și diametru („Plată Ø6”, „V60 Ø6”, „Gravare 30° vârf 0,2 Ø3,175”).
  Două freze nu pot avea același nume (fără deosebire de majuscule);
- **Felul**: **Plată**, **În V** (cu **Unghiul inclus**, între 1° și 179°), **Gravare** (o freză în V cu **Vârful plat**,
  mai mic decât diametrul), **Bilă**, **Toroidală** (cu **Raza colțului**), **Conică** (cu vârful rotund: **Unghiul inclus**
  și **Raza vârfului**), **Burghiu** (cu **Unghiul vârfului**, 118° de obicei), **Rotunjire** (cu **Raza rotunjirii**),
  **Ogee** (două arce de aceeași rază, **Raza arcelor**, sub un sfert din diametru), **Ogee roman** (ogee-ul cu o
  **Treaptă** jos și sus) sau **Panou ridicat** (**Fundul plat**, **Teșitura**, față de fața plăcii, sub 90°, și, dacă are,
  **Raza scobiturii**); în rest, o rază e peste 0 și sub jumătatea diametrului. La un profil, diametrul se schimbă singur
  doar dacă cel scris nu-l cuprinde;
- **Diametrul** (cel mult 100 mm), **Lungimea tăișului** (dacă o știi; la V și la gravare, cel puțin cât conul),
  **Tăișuri** (dacă le știi) și **T preferat** (1–999, numărul de pe portscule);
- **Prinderea în mandrină**: **Lungimea liberă** (cât iese freza din mandrină, de la vârf la piuliță, cel mult 1 000 mm) și
  **Diametrul cozii** (gol: al frezei). Amândouă sunt opționale; cu lungimea liberă scrisă, exportul verifică dacă mandrina
  sau motorul ar atinge lemnul. Se copiază pe freza din proiect odată cu tăișul, iar nota „s-a schimbat în bibliotecă” le
  compară ca pe celelalte valori;
- **Valorile de lucru**: **Turația** (rot/min), **Avansul** și **Plonjarea** (mm/min), **Pasul pe trecere** (mm) și
  **Pasul lateral** (% din diametru, cel mult 50);
- **Nota**: producătorul, codul, de unde e;
- **Grupul**: gol, freza stă pe felul ei; lista de sub câmp are grupurile tale.

Silueta din dreapta e la scară. Numerele se scriu cu virgulă sau cu punct; turația, avansul și plonjarea, fără punct sau virgulă
între mii: „18.000” e o greșeală pe câmp, iar motivul spune ambele citiri („scrie 18000 sau 18, după cum ai vrut”). O valoare
cu exact trei zecimale („98,425” mm/min, un avans din inch) se scrie „98,4250” și așa o arată și fereastra. O turație sub o zecime din `$30` (din setările ținute în **Setări ›
Mașina mea**), sau sub 1000 rot/min fără ele, cere bifa **Turația e cea pe care o vreau** înainte de **Salvează**. **Salvează** păstrează freza, iar **Renunță la
schimbări** pune la loc ce era (în **Listă**, și închide editorul). Dacă alegi altă freză sau închizi fereastra cu schimbări nesalvate, ele se salvează singure
când sunt bune; altfel fereastra rămâne și arată câmpurile de reparat. **Duplică** face o copie a frezei, iar **Șterge…**
cere confirmarea; proiectele care o folosesc își păstrează copia ei.

**Valorile pe material**: pe lângă valorile de lucru, o freză poate avea câte un set pe material (cel mult 16). **Un set pe
material** adaugă unul, pornit de la valorile de lucru de acum, cu materialul de scris; **✕** îl scoate. Pe o foaie al cărei
material (din **Nume, mărime și material…**) are toate cuvintele unui set, freza taie cu valorile setului: „MDF” se potrivește
cu „MDF alb 18” și cu „mdf 16”, „Lemn tare” cu „lemn tare stejar”, dar nu cu „lemn moale”; majusculele, diacriticele și
ordinea cuvintelor nu contează. Dacă se potrivesc mai multe, câștigă cel cu cele mai multe cuvinte („MDF alb” înaintea lui
„MDF”), iar la egalitate primul din listă. Pe o foaie fără material sau fără potrivire, freza taie cu valorile de lucru. Fișa
arată seturile într-un tabel.

**Calculatorul avansului**, strâns sub valorile de lucru și în fiecare set, scrie avansul din **Avansul pe dinte (fz)**:
avansul = turația × tăișurile × fz, rotunjit la 1 mm/min. Cu **Viteza de așchiere (Vc)** scrisă, scrie și turația, din
diametru: turația = Vc × 1000 / (π × diametrul), rotunjită la 10 rot/min (Vc = 300 m/min pe Ø6 dă 15 920 rot/min; cu 2 tăișuri
și fz = 0,05 mm, avansul 1 592 mm/min). Plonjarea rămâne a ta. Fără numărul de tăișuri (la Geometria) sau cu un rezultat în
afara marginilor, spune de ce și nu scrie nimic; fz și Vc nu se țin.

**Frezele standard** vin singure: la prima deschidere a ferestrei sau a panoului de proprietăți, biblioteca primește șase
freze obișnuite (plate Ø3,175, Ø6 și Ø12, V60 Ø6, V90 Ø12 și gravare 30° cu vârful 0,2 și Ø3,175), cu valorile implicite ale
aplicației (18000 rot/min, avansul 1000 mm/min, plonjarea 300 mm/min). Le schimbi apoi după frezele tale. Se pun o singură
dată: una ștearsă nu revine singură. Cu biblioteca goală, **Adaugă frezele standard** le pune la loc pe cele care lipsesc.

**Exportă…** salvează biblioteca în fișierul `frezele-mele.cvs2freze.json`, pe care îl aduci cu **Importă…** pe alt
calculator. **Importă…** citește și un CSV (salvat, de exemplu, din Excel), cu un rând de antet și coloanele `nume`, `fel`
(`plata`, `v`, `gravare`, `bila`, `toroidala`, `conica`, `burghiu`, `rotunjire`, `ogee`, `ogee-roman`, `panou` sau `desenata`), `diametru`, `unghi`, `varf`, `raza`, `treapta`, `numar` (T-ul), `turatie`, `avans`, `plonjare`, `pas`,
`pas_lateral`, `tais`, `taisuri`, `nota`, `grup`, `puncte`, `lungime_libera` și `coada`, în orice ordine (`raza` la toroidală, conică și profiluri, `treapta` la ogee-ul roman, `varf` la gravare și panou). O freză desenată (`fel` `desenata`) își are punctele în `puncte`, perechi r și h despărțite de „|” (de exemplu `0 0 | 2 0 | 3 1,5 | 6 4`); diametrul ei, lipsă, vine din ultimul punct. Doar `nume`, `fel` și `diametru` sunt necesare; fără celelalte,
T-ul e 1, turația 18000, avansul 1000, plonjarea 300, pasul cât raza (la freza plată) sau 1 mm, iar pasul lateral 40 %.
Separatorul (`;`, `,` sau tab) se găsește singur; numerele pot avea virgula zecimală, iar cu `,` ca separator doar între
ghilimele („"98,4250"”). Cu `,`, un număr cu virgulă fără ghilimele se rupe în două celule: un rând cu mai multe celule decât
coloanele cu nume ale antetului se sare, chiar dacă celulele în plus sunt goale (separatorul de la capătul rândului), oricum
s-ar termina antetul (nu intră cu valorile mutate pe coloana vecină). Cu orice separator, un rând cu o valoare sub o coloană fără nume se sare și el. Fereastra
spune câte s-au sărit așa. Turația, avansul și plonjarea se scriu fără punct sau virgulă
între mii (și cu semn): un rând cu „18.000” sau „1.000” se sare (nu devine 18 rot/min sau 1 mm/min), iar fereastra spune
câte s-au sărit așa; un avans cu exact trei zecimale se scrie „98.4250”, cu punct, care se citește bine cu orice separator.
Înainte de import alegi ce se
întâmplă cu un nume care există deja: **Păstrează-le pe amândouă** (implicit; cea nouă primește „(2)”), **Înlocuiește** sau
**Sari**. Rândurile greșite se sar și se numără. Seturile pe material merg doar în fișierul JSON: un CSV nu le are, iar importat peste o freză cu
seturi, i le lasă.

Jos, fereastra spune unde stă biblioteca: **Doar în acest browser** (fără cont). Într-o fereastră privată sau cu datele
site-ului blocate, frezele țin doar cât fila, iar fereastra o spune. O bibliotecă scrisă de o versiune mai nouă a aplicației
doar se citește.

**Cu contul deschis**, fereastra lucrează pe biblioteca contului, ținută și în acest browser, deci merge și fără rețea. Se
sincronizează cu contul când deschizi fereastra, la câteva secunde după fiecare schimbare și când revine rețeaua; butonul
**Sincronizează**, jos, o face pe loc. Jos scrie **În cont, la zi**, **Se sincronizează cu contul…** sau **Fără rețea: se
trimite la reconectare**. Contul ține cel mult 500 de freze; una care nu mai are loc rămâne în acest browser, iar fereastra
le numără. Cu proba încheiată sau cu contul dezactivat, biblioteca din cont doar se citește: schimbările rămân aici.

Un cont care n-a avut niciodată freze primește frezele standard la prima sincronizare; un cont cu frezele șterse nu le mai
primește. La prima deschidere cu contul, dacă în acest browser ai freze pe care contul nu le are (în afara celor standard),
fereastra întreabă **Adaugi cele N freze din acest browser în cont?**: **Da, adaugă-le** le copiază în cont (o freză cu un nume luat primește „(2)”), iar **Nu
acum** te mai întreabă la o deschidere următoare. Biblioteca fără cont rămâne neatinsă: o vezi din nou după ieșirea din cont.

Dacă aceeași freză s-a schimbat pe două calculatoare între două sincronizări, câmpurile schimbate doar pe unul se adună
singure. Un câmp schimbat pe amândouă (sau o freză ștearsă pe unul și schimbată pe altul) e un **conflict**: o bandă
deasupra listei spune freza și câmpurile, cu **Păstrează-o pe a mea**, **Păstrează-o pe cea din cont** și **Păstrează-le pe
amândouă** (a ta rămâne ca o freză nouă, cu „(2)”).

## Operațiile de tăiere
%% capitol: operatii
%% acopera: document.aplica-operatii, document.rol, taiere.salveaza-rol

Fiecare formă are o operație: un **profil** (freza merge de-a lungul conturului, în treceri, până la adâncime), un
**buzunar** (freza scoate tot materialul dinăuntrul unui contur închis, până la adâncime), pe cercuri o **găurire**
(gaura cât cercul, vezi mai jos) sau un **V-carve** (freza în V sapă forma pe mijlocul ei, vezi mai jos). Operațiile se schimbă din
fereastra **Exportă G-code**, câte o fișă pe operație (vezi [Exportul G-code](#export)); la export, fereastra **aplică operațiile** în proiect.

**Rolul de tăiere** se alege și din panoul de proprietăți, în secțiunea **Tăierea**, pentru oricâte forme alese: **exterior**,
**interior**, **pe linie**, **stânga** sau **dreapta** (pe o cale deschisă), **buzunar**, **găurire** (doar cercuri),
**V-carve**, **teșire**, **pernă** sau **textură** (vezi mai jos), **incrustație în V** (vezi [Incrustația în V](#incrustatie)) sau **incrustație cu
pereți drepți** (vezi [Incrustația cu pereți drepți](#incrustatie-drept)). Lista arată doar rolurile care se potrivesc tuturor formelor alese; „—”, când au roluri diferite. Rolul e al formei
întregi: pe o literă cu goluri, exteriorul taie conturul pe afară și golurile pe dinăuntru, iar buzunarul și V-carve-ul sapă
litera cu golurile ei, dintr-o dată. La schimbarea rolului rămân freza, sensul, adâncimea și pasul; restul revine la
implicit. Freza în V merge doar pe linie și în V-carve: la V-carve, o freză plată devine una V60 cu același diametru, iar la
alt rol, o freză în V devine plată. La V-carve, adâncimea e cel mult cât conul frezei (la V60 Ø6, 5,196 mm). Sub rol, **Adâncimea** și **Pasul** se scriu pe toate operațiile formelor alese (cu valori
diferite, câmpul e gol). O piesă cu mai multe copii își schimbă rolul pentru toate. Traseul arătat se reface singur.

**Teșirea** sapă înăuntrul contururilor închise ale formei (ca V-carve-ul, cu golurile ei) un perete cu secțiunea aleasă, până
la adâncime, cu orice freză (plată, bilă, toroidală, în V sau profilată): freza coboară inel cu inel spre interior, iar fiecare
trecere taie cel mult pasul. Sub rol, **Peretele**: **Drept, în unghi (V)**, cu **Unghiul inclus al peretelui** (90° dă un perete
la 45°), **Rotunjit (muchia rotundă)** sau **Scobit**, cu **Raza peretelui** (implicit cât adâncimea); unde peretele ajunge la
adâncime, fundul e plat. **Pasul lateral al teșirii** e distanța dintre inele (implicit 10 % din freză; mai mic, peretele iese mai
neted). La teșire, freza rămâne cea de dinainte; o freză în V cu același unghi ca peretele îl taie exact, iar adâncimea e cel
mult cât conul ei. Fundul plat al unui V-carve rămâne, ca freză dreaptă a fundului. Un perete desenat din puncte vine doar
dintr-un proiect care îl are deja. În fereastra exportului, teșirea e un cartonaș al **Tăieturii**: fișa ei are grupul
**Peretele** (felul, unghiul sau raza, pasul lateral, cu secțiunea desenată) și **Fundul plat**, cu freza dreaptă (fără frezele
de rest); trecut pe teșire acolo, un rând primește peretele în V la 90° și pasul de 10 % din freză.

**Perna** (Raised Round) e o teșire cu perna ei: forma rămâne în relief ca o pernă, cu peretele teșirii pe margine. Sub rol,
**Perna**: **Ridicată (insula rămâne sus)** (operația coboară și o bandă de jur împrejur, de lățimea din **Lățimea benzii din
jur**, cel puțin cât freza; implicit 2 × freza, rotunjit în sus la mm) sau **Adâncită (scobită în formă)** (forma se scobește,
ca o teșire până la axă; banda nu e). **Înălțimea pernei**: **Pe lățimea locală (creasta la față peste tot)** (implicit: secțiunea
se întinde pe toată semilățimea fiecărei părți, deci o parte îngustă iese la fel de înaltă ca una lată) sau **Din distanța la
margine** (secțiunea se ia de la contur, deci o parte mai îngustă decât peretele iese mai joasă). Peretele, pasul lateral și
fundul plat sunt ai teșirii. Banda pernei ridicate nu intră în altă piesă: lucrarea o refuză, cu locul. Trecută pe **teșire**,
forma își pierde perna (peretele rămâne); trecută pe alt rol, și peretele. În fereastra exportului, fișa teșirii are grupul
**Perna**, înaintea peretelui: **fără**, **ridicată** sau **adâncită**, **Înălțimea** și, la ridicată, **Lățimea benzii (mm)**; o
bandă mai îngustă decât freza oprește Exportă, cu motivul în grup.

**Textura** umple înăuntrul contururilor închise ale formei (ca teșirea, cu golurile ei) cu scobituri scurte, ca urmele unei
dălți: rânduri paralele, la **Unghiul rândurilor**, la **Distanța dintre rânduri** una de alta; pe fiecare rând, scobituri una
după alta, fiecare cu lungimea la întâmplare între **Scobitura cea mai scurtă** și **Scobitura cea mai lungă**, pornită înaintea
capătului celei de dinainte cu cel mult **Suprapunerea cea mai mare**, și adâncă la întâmplare între **Adâncimea cea mai mică** și
adâncimea operației. **Scobitura**: **Rotunjită (în arc)** (implicit) sau **În V**. **Marginea**: **Toată tăietura înăuntru**
(implicit: nimic nu iese din desen) sau **Centrul frezei pe desen** (textura iese peste margine cu jumătatea tăieturii, pentru o
zonă decupată apoi pe contur; nu intră în altă piesă: lucrarea o refuză, cu locul). Cu aceleași valori, textura iese la fel de
fiecare dată; **Altă variantă** dă alt model de scobituri, cu aceleași valori (un pas de anulare). Textura e o singură trecere
de la față: adâncimea e cel mult pasul (implicit 1 mm, cel mult pasul), cu orice freză afară de cea profilată (bila e cea
recomandată; o freză profilată devine o bilă de același diametru). Implicit, scobiturile au între 2 și 4 diametre ale frezei,
suprapunerea jumătate de diametru, rândurile la două treimi de diametru, iar adâncimea cea mai mică e jumătate din adâncime. Cu
lungimile egale, suprapunerea 0 și adâncimea cea mai mică egală cu adâncimea, textura e regulată (scobituri egale, aliniate).
Trecută pe alt rol, forma își pierde textura. În fereastra exportului, fișa texturii are, sub **Tăietura** (cartonașul
**textură**), grupurile **Rândurile** (unghiul și distanța dintre ele, desenate de sus), **Scobiturile** (forma în arc sau în V,
lungimile, suprapunerea, adâncimea cea mai mică și **Altă variantă**, desenate din lateral) și **Marginea**; o operație trecută
acolo pe textură primește valorile rolului din Tăierea. Un câmp greșit oprește Exportă, cu motivul în grupul lui.

**Freza**, sub pas (cât biblioteca [Frezele mele](#freze) are freze), arată frezele din bibliotecă care merg pe toate formele
alese: freza în V și cea de gravare doar pe linie și în V-carve, freza plată în rest (nu și în V-carve). Aleasă, freza trece
pe toate operațiile formelor alese, într-un pas de anulare, cu valorile ei de lucru (turația, avansul, plonjarea), lungimea
tăișului, pasul pe trecere și, la buzunar, pasul lateral (din procentul ei); adâncimea, fundul plat și frezele de rest
rămân. Numărul T e cel din bibliotecă, dacă e liber în proiect; altfel al unei freze identice (același diametru, aceeași
formă, aceeași turație), altfel cel mai mic liber, iar o notă sub listă îl spune. Lista arată freza din bibliotecă a formelor
alese, **Scrisă de mână** când au aceeași freză scrisă în fereastra exportului, sau „—” când au freze diferite. Pe o foaie cu
material, freza aleasă ia valorile setului ei potrivit (vezi **Valorile pe material** în [Frezele mele](#freze)), iar o notă
sub listă spune setul.

**Rolurile mele.** Un rol cu toate valorile lui (freza, sensul, adâncimea, pasul, urechile, rampa, intrările, degajările,
coborârea, traseul buzunarului, frezele de rest, fundul plat) se păstrează cu **Salvează ca rol…**, sub câmpurile Tăierii:
scrii numele (cel mult 40 de caractere; e propus din rol, freză și adâncime) și apeși Enter. Merge când formele alese au
același rol și aceleași valori. Rolurile salvate apar în lista Rolului, sub cele de bază, în grupul **Rolurile mele**: doar
cele care se potrivesc formelor alese. Alegerea unuia dă formelor exact valorile lui, într-un pas de anulare; la exterior și
interior, golurile primesc valorile lor, dacă erau altele la salvare. Freza își păstrează numărul (T) cât nicio altă freză din
proiect nu-l are; altfel ia numărul unei freze identice, sau cel mai mic liber. Lista **Rolurile mele (N)** le arată pe toate,
cu **Redenumește** și **Șterge**. Formele își păstrează operațiile (valorile se copiază), iar după o valoare schimbată de mână,
lista Rolului arată rolul de bază. Rolurile stau în browserul acesta, pentru toate proiectele: alt calculator, alt browser sau
adresa de test față de cea live au lista lor.

| Câmpul | Ce înseamnă |
|---|---|
| Tăietura | **exterior** (piesa rămâne înăuntru), **interior** (o gaură), **pe linie** (freza pe contur), **buzunar** (golește conturul, vezi mai jos), **găurire** (doar pe o operație numai cu cercuri), **V-carve** (sapă forma cu freza în V, vezi mai jos), **incrustație în V** (locașul și dopul lui, vezi [Incrustația în V](#incrustatie)), **incrustație cu pereți drepți** (un buzunar cu dopul lui, vezi [Incrustația cu pereți drepți](#incrustatie-drept)); pe o cale deschisă: pe linie, **stânga** sau **dreapta** (partea pe care merge freza, privind în sensul săgeții de pe planșă) |
| Sens | **urcare**: materialul care rămâne e în dreapta sensului de mers (ax M3); **opoziție**: invers. Pe linie nu contează; acolo, alături, **Direcția**: **ca desenul**, **invers** sau **cel mai scurt drum** (o cale deschisă pornește din capătul mai apropiat de locul în care a rămas freza; o buclă închisă rămâne cum e desenată) |
| Adâncimea, Pasul | cât de adânc se taie și cât coboară o trecere (mm) |
| Urechi | punți care țin piesa în foaie pe ultimele treceri: câte pe buclă, lungimea și grosimea punții (de la fața de jos); **Locurile**: la distanțe egale, alese pe desen, unde ține sau pe laturi (vezi [Urechile alese pe desen](#export)). Urechile care n-ar exista (tăietura nu ajunge la vârful lor, mai groase decât foaia, mai scurte decât freza) se spun în grupul lor, înainte de Exportă |
| Rampă | freza coboară de-a lungul buclei, nu drept în material; lungimea rampei (cel puțin 1 mm) |
| Intrări | freza intră pe contur și iese pe câte un sfert de cerc, prin deșeu, ca peretele piesei să nu păstreze urma |
| Colțuri | degajarea colțurilor în care freza nu intră: **dog-bone** (pe diagonală) sau **T-bone** (în peretele mai lung). Un colț a cărui degajare ar lăsa sub 1 mm de material până la alt perete al piesei, sau până la degajarea altui colț (la baza unei limbi sau a unui deget subțire), rămâne fără ea, cu un avertisment. Și colțurile cu o latură curbă (un „D”, un umăr rotund, o lentilă, o curbă importată) primesc degajarea; unde freza nu ajunge deloc în colț, avertismentul o spune |
| Despărțire | o cale deschisă, tăiată prin toată foaia, în afara pieselor: se taie la urmă, ca să despartă foaia |
| Pasul lateral | doar pe un buzunar: distanța dintre inele, cel mult jumătate din diametrul frezei (implicit 40 %) |
| Coborârea | doar pe un buzunar: cum intră freza în material la fiecare trecere: **plonjare** (implicit), **rampă pe inel**, **zigzag** sau **elice**, cu valorile lor (vezi mai jos) |
| Iese la fiecare al … pas | doar pe o găurire: după câți pași iese freza din gaură ca să scoată așchia (1–100, implicit 1) |

**Buzunarul** scoate materialul în inele paralele cu conturul: primul la o rază de freză de perete, fiecare următor cu un pas
lateral mai înăuntru, tăiate dinăuntru spre perete, pe fiecare trecere. Freza trece de la un inel la următorul fără să se
ridice cât drumul rămâne în buzunar. Cu pasul lateral de cel mult jumătate din diametru, fundul iese neted peste tot; rămân
doar colțurile pe care nicio freză rotundă nu le atinge (cu raza frezei). Unde buzunarul e mai îngust decât freza, ea nu
intră. Pe un buzunar nu există urechi, intrări sau degajări, iar rampa profilului e înlocuită de coborâre.

**Traseul buzunarului.** Pe fișa unui buzunar, la **Golirea**, **Traseul** alege între **inele (paralele cu conturul)**, implicit, și
**linii paralele**, la **Unghiul** dat față de X (de la 0 până sub 180°), cu pasul lateral între ele. Pe fiecare trecere, freza
trece întâi pe linii, legate la adâncime doar cu linia vecină și doar dacă drumul rămâne în buzunar (altfel se ridică), apoi pe
o **trecere de profil** de-a lungul marginii, ca peretele să iasă exact pe vector, nu în trepte. Liniile coboară prin plonjare
(rampa, zigzagul și elicea sunt ale inelelor); pe linii, freza taie dus-întors, deci alternativ în urcare și în opoziție, iar
trecerea de profil urmează sensul operației. Insulele și frezele de rest merg la fel ca la inele.

**Frezele de rest.** Pe fișa unui buzunar, **Adaugă o freză de rest** pune după freza operației una mai mică (implicit
jumătate din diametru, cu T-ul următor liber și pasul de 40 %); se pot pune mai multe, fiecare mai mică decât cea dinainte, și
se scot cu ×. Fiecare taie doar unde cea dinainte n-a ajuns: colțurile și fâșiile mai înguste decât ea, pe aceleași treceri;
nu mai trece pe lângă pereții pe care cea mare i-a tăiat deja. Colțurile rămân cu raza celei mai mici. De exemplu, un buzunar
de 80 × 40 cu Ø12 și apoi Ø3: Ø12 scoate aproape tot, Ø3 doar cele patru colțuri, rotunjite cu 1,5 mm în loc de 6. O freză de
rest care n-are ce scoate (un cerc pe care cea mare îl golește întreg) nu se montează, iar exportul o spune. Fiecare freză
cere numărul ei (T); programul o schimbă după cea dinainte. Ele coboară drept, pe o adâncime de cel mult un pas.

**Coborârea.** La fiecare trecere, freza intră în buzunar la începutul primului inel (și acolo unde trebuie să se ridice
între inele). Felul se alege la **Coborârea**:

- **Plonjare (fără rampă)**, implicit: drept în jos, cu avansul de plonjare.
- **Rampă pe inel**: freza coboară de-a lungul inelului, cu panta dată de **unghi** (între 0,5° și 45°, implicit 3°), apoi
  mai face o tură întreagă la adâncime, peste tot ce a tăiat rampa mai sus.
- **Zigzag**: dus-întors pe primii milimetri ai inelului (**lungimea**, implicit 20 mm), cu panta cel mult unghiul; fereastra
  arată câte rampe ies pe o trecere (din unghi, lungime și pasul pe trecere). Apoi o tură întreagă la adâncime.
- **Elice**: pe un cerc de **raza** dată (implicit jumătate din diametrul frezei), cu centrul ales de aplicație acolo unde
  încape; după elice, un cerc plin la adâncime, apoi inelul. Unde elicea nu încape, freza coboară pe inel, cu același unghi,
  iar rezumatul exportului spune asta.

Rampa și zigzagul (și elicea care nu încape) nu coboară pe un inel mai scurt de π mm (de pildă cel din mijlocul unui buzunar
care abia îl cuprinde pe al frezei): coborârea se face pe primul inel destul de lung, iar inelul scurt se taie după, la adâncime,
legat de el în linie dreaptă. Dacă din locul în care a rămas freza nu se ajunge la el, freza merge mai departe pe inelul tăiat
deja (fără să scoată material nou) până la primul punct de unde se ajunge, și îl leagă de acolo. Dacă nici de pe acel inel nu
se ajunge, îl leagă de pe oricare alt inel tăiat în trecere: freza se ridică, vine deasupra lui și coboară pe drumul tăiat deja,
cu avansul de plonjare, apoi merge drept la inelul scurt. Inelul scurt se leagă doar de pe inele din aceeași bucată a
buzunarului: un canal mai îngust decât freza (cu mai mult de 0,0002 mm) desparte bucățile, iar unul lat exact cât ea, nu. Un
inel lung de după un asemenea canal mai îngust primește coborârea lui, ca la începutul trecerii (cu plonjarea, o coborâre în
plus), afară de cazul în care se ajunge la el și pe alt drum, printr-un canal lat cât freza: atunci legătura poate trece și
prin canalul mai îngust (cu cel mult 0,01 mm), intrând în pereții lui cel mult 0,005 mm, cât orice legătură. Un inel scurt la care nu se ajunge de pe niciun inel tăiat (o gaură izolată abia mai mare decât freza, un lob mic de după
un canal mai îngust decât freza) oprește exportul, oricare ar fi unghiul: pe el, coborârea ar fi o plonjare. Motivul spune unde
e (X și Y pe foaie, ca pe rigle) și ce se poate face: alege plonjarea sau o freză mai mică.

Fiecare coboară întâi, cu avansul de plonjare, până la fundul trecerii de dinainte (acolo materialul e deja scos), apoi taie
în pantă cu un avans ales așa încât freza să nu coboare mai repede decât la plonjare. Drumurile coborârii stau în buzunar:
pe inel sau pe cercul elicei, în bucata lui. Pe fiecare trecere, rampa, zigzagul și elicea au aceeași lungime (cea pentru cea
mai mare coborâre dintre treceri), deci fiecare trecere merge pe același drum, doar mai adânc: nicio mutare nu taie mai mult
decât pasul. Deschiderea de sub umărul unei incrustații în trepte coboară întâi până la umăr.

Un canal lat cât freza (6,000 mm cu Ø6, sau mai îngust cu mai puțin de 0,01 mm: 5,9905 mm, da; 5,990 mm, nu) nu-l taie niciun inel: între două camere, între o
insulă și perete, între două insule sau ca fantă oarbă, freza trece prin el doar dacă o legătură îl străbate. La fel un canal lat
cât o freză de rest. Când nicio freză a operației nu-l scoate, programul rămâne același, iar exportul spune unde e canalul (X și
Y pe foaie) printre avertismentele buzunarului, cel mult cinci locuri pe tăietură, apoi câte mai sunt: lărgește-l în desen peste
diametrul frezei (la 6,001 mm cu Ø6; la deschiderea de sub umărul unei incrustații în trepte, plus de două ori lățimea
umărului), adaugă o freză de rest mai mică sau alege o freză mai mică. Un vârf foarte ascuțit (sub ~3°) e și el un canal care
se îngustează sub freză.

**Insulele.** Buzunarele de pe foaie cu aceeași adâncime sunt un singur buzunar, oricare ar fi piesa lor: o formă cu
buzunar aflată în întregime în alta e o **insulă** (rămâne în picioare, iar freza o ocolește, cu peretele ei tăiat ca al
buzunarului), iar una aflată într-o insulă e iar buzunar. De exemplu, un dreptunghi și un text, amândouă cu buzunar de 3 mm:
literele rămân în relief, iar golurile lor (din „O”, „A”) se golesc. Pasul lateral și sensul vin de la conturul din afară;
ale insulei nu contează. Cu altă adâncime, fiecare buzunar se taie întreg: un buzunar mai adânc în altul face o treaptă.
Două contururi de aceeași adâncime care se ating sau se intersectează sunt refuzate (unește-le întâi cu booleanul sau dă-le
adâncimi diferite). Între o insulă și perete, un loc mai îngust decât freza rămâne netăiat.

**Găurirea.** Pe o operație numai cu cercuri, Tăietura are și **găurire**: gaura iese cât cercul din desen, cu freza plată a
operației, scrisă doar cu mișcări simple (G0, G1, G2, G3), fără ciclurile de găurire G81–G83 pe care GRBL nu le are.
- Un **cerc cât freza** (diametrul ei, ± 0,02 mm) se găurește în centru, **cu ciocănire**: freza coboară cu pasul pe trecere,
  cu avansul de plonjare; după fiecare pas se ridică 1 mm (rupe așchia), iar la fiecare al câtelea pas scris la **Iese la
  fiecare al … pas** iese până la Z sigur (scoate așchia) și coboară repede până la 0,5 mm deasupra fundului.
- Un **cerc mai mare**, până la două diametre ale frezei, se face **în elice** pe perete: ture de cel mult un pas pe trecere,
  apoi un cerc plin la fund, ca fundul să iasă neted. Sensul: la urcare, trigonometric; la opoziție, orar. Freza nu coboară
  mai repede decât la plonjare.
- Un cerc mai mic decât freza sau peste două diametre ale ei nu se poate găuri (peste două diametre, în mijloc ar rămâne un
  miez: folosește buzunarul). Fereastra o spune lângă freză, cu cea mai mică freză bună, și oprește **Exportă** până o
  schimbi. Pe o găurire nu există urechi, rampă, intrări, degajări sau despărțire; găurile se taie cu interioarele.
- Desenul găuririi arată cum o face aplicația cu cercurile și freza ta: ciocănirea pas cu pas, sau elicea din lateral, cu
  turele și cercul pe care merge freza. **Iese la fiecare al … pas** apare doar unde se ciocănește.
- **Cu burghiul:** alege forma **în V** cu unghiul vârfului burghiului (de cel puțin 100°; burghiele au de obicei 118°), sau un
  burghiu din **Frezele mele**. Burghiul găurește doar în centru, cu ciocănirea de mai sus, pe un cerc cât el; un cerc mai
  mare e refuzat lângă freză (un burghiu nu taie lateral, deci nu merge în elice). **Adâncimea e a vârfului:** partea plină a
  găurii e adâncimea minus conul vârfului (la 118°, raza · 0,6).
- **Cu banca de burghie** (pornită din **Setări › Banca de burghie**): fereastra o spune lângă post și spune, înainte de
  **Exportă**, câte găuri merg la bancă și în câte coborâri (de pildă „10 găuri merg la bancă, în 2 coborâri.”), refăcut pe loc
  când schimbi freza, adâncimea sau supracursa; cu **Toate foile**, pe toate foile. Dacă două găuri stau una peste alta cu altă
  adâncime, alt pas sau altă ieșire, coborârile le știe abia programul, deci fereastra spune doar găurile. O bancă cu greșeli e
  spusă acolo: exportul se oprește până o repari. Găurile în centru cât un
  burghiu al băncii se fac cu ea, întâi, înaintea frezelor, cât mai multe deodată: unde burghiele cad peste găuri cu aceeași
  adâncime, coboară împreună, iar capul coboară o dată (cu pașii găuririi). Niciun burghiu nu coboară peste un loc fără gaura
  lui, iar scula din ax rămâne deasupra feței; o gaură prea adâncă pentru bancă rămâne frezei. Restul găurilor, cu freza
  rândului. Banca cere ieșirile controlerului: pe **grblHAL** și **FluidNC** merge, pe celelalte posturi fereastra te
  avertizează, iar dacă măcar o gaură ajunge la bancă, **Exportă** spune de ce nu. Cu câte un fișier pe freză, banca are
  fișierul ei, primul.

**V-carve-ul.** Pe contururi închise, Tăietura are și **V-carve**: freza în V merge pe mijlocul formei (axa ei medială) și
coboară în fiecare punct cât încape între pereți: adâncimea e distanța până la cel mai apropiat perete împărțită la
tan(θ/2), unde θ e unghiul frezei (la 90°, cât distanța; la 60°, de 1,73 ori mai mult). Pereții ies înclinați, exact pe
contur, iar colțurile ascuțite rămân ascuțite: literele, ornamentele, conturul unui logo.
- Contururile operației se citesc împreună, par-impar: un „O” e inelul dintre cele două contururi, nu două forme. La fel
  operațiile V-carve ale aceleiași forme cu aceleași valori (freza, adâncimea, pasul, fundul plat): un text pus pe V-carve, operație
  cu operație, se sapă cu golurile lui. Cu valori diferite, fiecare operație e o regiune separată.
- **Adâncimea** e cea maximă. Unde forma e mai lată decât freza la acea adâncime, freza merge la ea pe mijloc și pe un contur
  paralel cu peretele, iar între ele rămâne un **fund plat**.
- **Fundul plat cu freza dreaptă**: bifa de pe fișa V-carve-ului (grupul **Fundul plat**), cu freza dreaptă (numărul ei, alt T decât V-ul; implicit
  T-ul V-ului + 1, Ø3,175) și pasul ei lateral (cel mult jumătate din diametru, implicit 40 %). Întâi freza dreaptă scoate
  fundul, nivel cu nivel, fără să atingă pereții; apoi freza în V taie pereții și colțurile în care cea dreaptă nu ajunge
  (colțurile ascuțite ale fundului și canalele mai înguste decât ea), cu inele dese: acolo rămâne o creastă de cel mult
  0,05 mm. Programul are o schimbare de freză între ele. Fără bifă, fundul rămâne netăiat, iar exportul o spune, ca
  avertisment; o formă fără fund plat nu montează freza dreaptă deloc. Sub freza dreaptă, **Adaugă o freză de rest** pune
  după ea alte freze drepte, tot mai mici, care scot fundul doar unde cea dinainte n-a ajuns (ca la buzunar); freza în V
  vine după toate, doar unde n-a ajuns cea mai mică.
- **Pasul**: la fiecare trecere, freza coboară cel mult cu pasul față de trecerea de dinainte.
- Freza operației trebuie să fie **în V** (vezi [Exportul G-code](#export)), iar conul ei, ((diametrul − vârful) / 2) / tan(θ/2),
  trebuie să ajungă la adâncimea cerută; altfel exportul e refuzat, cu motivul. Pe un V-carve nu există urechi, rampă, intrări,
  degajări sau despărțire, iar o cale deschisă e refuzată.

**Freza în V cu vârf plat (freza de gravare).** La freza în V, lângă unghi, **Vârful** e diametrul platoului de la vârful ei,
în mm: 0 = vârful ascuțit (implicit), altfel sub diametrul frezei. Simularea și exportul țin cont de el: pe linie, fundul
canalului e lat cât vârful; în V-carve, freza coboară doar unde forma e mai lată decât vârful, iar colțurile ascuțite rămân
rotunjite cu jumătate din vârf (o regiune peste tot mai îngustă decât vârful e refuzată, cu motivul). Două freze cu același
T, același unghi și alt vârf sunt două freze: exportul cere numere diferite.

**Gravarea pe linie.** Pe linie, freza poate fi și în V: centrul ei merge exact pe vector, la adâncimea operației, iar canalul
iese lat de vârful + 2 · adâncimea · tan(θ/2) (la V90 și 1 mm: 2 mm), cu pereții înclinați. Conul frezei trebuie să ajungă la
adâncime, ca la V-carve. **Pe o parte** (exterior, interior, stânga, dreapta), **într-un buzunar** sau **la găurire** (afară
de burghiul de cel puțin 100°, vezi [Găurirea](#export)), freza în V e refuzată, cu motivul: acolo lucrarea ar decala-o ca pe o freză plată, iar peretele n-ar ieși unde e desenat (teșirea
pe contur vine mai târziu).

**Gravarea inteligentă** (smart engrave) e un V-carve cu fund plat și o freză de gravare: freza dreaptă golește interiorul
literelor, apoi freza în V cu vârf plat (de obicei 15° pe flanc, adică 30° la Unghiul V) face pereții înclinați și urcă în
colțuri ca să le ascută. De exemplu, un pătrat de 20 mm la 2 mm, cu freza dreaptă Ø2 și freza de gravare de 30° cu vârful de
0,25 mm: pereții ies la 15°, iar colțurile la suprafață au raza de 0,13 mm (cu Ø2 singură ar fi 1 mm). Fundul îl pot
scoate și mai multe freze drepte, de la cea mai mare la cea mai mică (frezele de rest).

Fiecare operație își are freza ei (vezi [Exportul G-code](#export)). Fără valori scrise pe freză (turația, avansul și
plonjarea), axul merge la 18000 rot/min (cu 3 s de așteptare), avansul e 1000 mm/min și plonjarea 300 mm/min; Z-ul sigur e
5 mm până îl schimbi în **Mașina și fișierul**. Interioarele se taie primele.

## Incrustația în V
%% capitol: incrustatie

O **incrustație în V** pune un dop dintr-un lemn în locașul săpat în altul: locașul e un V-carve al desenului, iar dopul e
același desen, oglindit, săpat în V pe semifabricatul lui, ca să intre în locaș și să se oprească înainte de fund. Se alege ca
rol: **incrustație în V**, din secțiunea **Tăierea** a panoului de proprietăți sau din lista Tăietura a ferestrei **Exportă
G-code**. Freza operației e în V, ascuțită (fără vârf plat), iar fundul plat cu freza dreaptă e pus: el scoate fundul locașului
și lemnul din jurul dopului.

**Fără freză dreaptă**, scoate bifa **Fundul plat cu freza dreaptă** de pe fișa incrustației: atunci freza în V face tot.
Fundul locașului îl scoate cu inele dese, la jocul pentru clei · tan(θ/2) unul de altul (creasta cel mult jumătate din joc,
deci sub dop rămâne cel puțin jumătate pentru clei), iar fața coborâtă a dopului sau fundul benzii, cu inele la spațiul pentru
fierăstrău · tan(θ/2) (creasta cel mult jumătate din el, între plăci). E mai lent decât cu o freză dreaptă: avertismentul
spune câte inele face; peste 400 într-o regiune, exportul e refuzat, cu sfatul. Cu banda, decuparea din placă cere atunci
**Altă freză pentru decupare** (o freză dreaptă); fără ea, scoate decuparea.

Valorile incrustației, sub Adâncime și Pas în panou și pe fișa ei din fereastra exportului:

- **Jocul pentru clei** (g; implicit 0,5 mm, cel puțin 0,1): cât rămâne sub dop. Dopul se sapă de la adâncimea locașului
  minus jocul (S = D − g), deci se oprește pe pereți, cu g deasupra fundului.
- **Spațiul pentru fierăstrău** (H; implicit 2 mm): cât rămâne între cele două plăci după lipire, ca să tai cu fierăstrăul
  spatele semifabricatului dopului sau să-l rindeluiești. În fereastra exportului, **Același spațiu pentru clei și
  fierăstrău** ține o singură valoare pentru amândouă.
- **Marginea dopului** (implicit 5 mm): cât lemn rămâne în jurul desenului pe semifabricatul dopului (cu banda, dincolo de
  ea și de șanțul ei).

**Lemnul din jurul dopului**, ales în secțiunea **Tăierea** a panoului (pentru toate formele alese) sau pe fișa
incrustației din fereastra exportului; valorile benzii se aleg în fereastră:

- **fața coborâtă toată** (implicit): freza dreaptă coboară toată fața semifabricatului dopului, până dincolo de margini, deci
  semifabricatul se prinde fără cleme pe margini (de exemplu cu bandă dublu adezivă), iar spatele lui se taie după lipire;
- **banda îngustă**: doar o bandă în jurul dopului, săpată cu V-ul și cu fundul plat, iar marginile semifabricatului rămân
  întregi, pentru cleme. Valorile ei, fiecare la alegerea ta:
  - **Lățimea benzii**: goală, cea mai mică, socotită de aplicație și arătată lângă câmp: 2 · H · tan(θ/2) (pereții dopului
    și ai benzii) plus freza fundului plat (sau, cu decuparea, cea mai lată dintre ea și freza decupării) plus 2 · 0,5 mm
    rezervă. O poți lărgi; mai îngustă, fereastra o refuză.
  - **Decupează dopul din placă, cu punți** (pusă implicit): la urmă, freza decupării taie dopul prin toată placa, pe fundul
    benzii, la H · tan(θ/2) + 0,5 mm de desen, și lasă punțile. Fără bifă, rămâne doar banda, iar dopul îl tai tu cu
    fierăstrăul, pe fundul ei.
  - **Grosimea plăcii dopului**: goală, adâncimea − jocul + fierăstrăul + 1 mm (S + H + 1). Tăietura trece prin toată placa,
    deci grosimea trebuie să fie exactă; cel puțin fundul benzii plus grosimea punților.
  - **Punți pe buclă**, **Lățimea punții**, **Grosimea punții** (implicit 4, 4 mm și 1 mm): ca urechile; grosimea se măsoară
    de la fundul plăcii, deci după așezare punțile stau deasupra plăcii și se rindeluiesc odată cu restul.
  - **Altă freză pentru decupare**: implicit, freza dreaptă a fundului plat; cu bifa, numărul și diametrul alteia (un număr
    nou, ca orice freză).

**Pe hârtie**, panoul arată, pentru formele alese cu aceleași valori: cât intră dopul în locaș (S), pe cât se ating pereții de
la contur (S · tan(θ/2)), jocul de sub dop, spațiul dintre plăci, cât din conul frezei folosesc locașul și dopul, și grosimea
cea mai mică a semifabricatului dopului (S + H + 1 mm). De exemplu, cu V60 Ø6, adâncimea 3, jocul 0,5 și fierăstrăul 2: dopul
intră 2,5 mm, pereții se ating pe 1,44 mm, dopul se sapă până la 4,5 mm din conul de 5,20 mm, iar semifabricatul are cel puțin
5,5 mm. Cu banda (de îndată ce o alegi, și înainte de primul export), arată și lățimea ei (și pe cea mai mică), semifabricatul în plan (cutia desenului plus banda, șanțul de la
față și marginea, pe fiecare parte) și decuparea: placa și punțile, sau unde tai de mână. În exemplu, cu fundul plat Ø6, banda
are cel puțin 9,31 mm, iar semifabricatul, cutia desenului plus 15,75 mm pe fiecare parte.

**Exportul.** La **Exportă**, pe lângă programul foii (cu locașul), se descarcă un fișier pentru fiecare dop: numele
programului foii cu „-dop-1”, „-dop-2”… (pe numele scurte, DOP1…). Fereastra arată, pentru fiecare, semifabricatul: lățimea ×
înălțimea (cutia desenului, plus marginea pe fiecare parte) și grosimea cea mai mică. Dopul e desenul oglindit stânga–dreapta;
XY0 e în colțul ales pentru foaie, pe semifabricatul dopului, iar Z0 pe fața lui. Programul coboară întâi fața
semifabricatului cu freza dreaptă, până la S + H (lemnul din jurul dopului), apoi freza în V taie pereții dopului de la S în
jos; schimbarea frezei e cea aleasă în fereastră, ca la foaie. Cu banda, freza dreaptă scoate doar fundul benzii, iar cu
decuparea, la urmă, freza decupării taie dopul prin placă; fereastra arată atunci placa „groasă de exact” grosimea aleasă.

**Lipirea.** Întoarce dopul cu fața în jos peste locaș (oglindirea îl aduce la desen) și apasă-l cu clei: se oprește pe pereți,
cu jocul sub el și spațiul dintre plăci. Apoi taie sau rindeluiește spatele lui până la fața plăcii. Cu decuparea, întâi
taie punțile și curăță-le la nivelul pereților, ca dopul să intre întreg.

**Refuzurile**, cu motivul, la export: o freză plată sau cu vârf plat; jocul sub 0,1 mm (crestele din colțurile locașului ar
ține dopul) sau cel puțin cât adâncimea; dopul săpat (adâncimea − jocul + fierăstrăul) mai adânc decât conul frezei; peste
400 de inele cu fundul doar cu freza V. Cu banda: mai îngustă decât cea mai mică; cu
decuparea, o placă mai subțire decât fundul benzii plus punțile, o freză a decupării în V, sau cu numărul altei freze și alt
diametru, ori, fără freză dreaptă, fără freza decupării. Dopul în vederea 3D vine într-o felie următoare; pereții drepți au capitolul lor ([Incrustația cu pereți
drepți](#incrustatie-drept)).

## Incrustația cu pereți drepți
%% capitol: incrustatie-drept

O **incrustație cu pereți drepți** pune un dop cu pereți verticali în locașul săpat în altă placă: locașul e un buzunar al
desenului, iar dopul e același contur, tăiat cu freza plată pe semifabricatul lui, mai mic cu un joc lateral pe toată
lungimea. Se alege ca rol: **incrustație cu pereți drepți**, din secțiunea **Tăierea** a panoului de proprietăți sau din lista
Tăietura a ferestrei **Exportă G-code**. Freza operației e plată; buzunarul își păstrează frezele de rest, strategia și
coborârea.

**Colțurile le potrivește aplicația.** Freza e rotundă: în locaș, vârfurile desenului ies rotunjite cu raza ei (R), iar la dop,
pe care freza îl ocolește pe dinafară, se rotunjesc unghiurile intrânde (cu raza frezei dopului, r). Aplicația rotunjește deci
și unghiurile locașului, cu r minus jocul, iar dopul e conturul tăiat al locașului micșorat cu jocul: arcele perechi sunt
concentrice, iar jocul e același pe tot conturul, și în colțuri. Cât se retrage cel mai ascuțit vârf față de desen apare ca
avertisment după export. O parte a desenului mai îngustă decât freza nu încape în locaș: exportul o refuză.

Valorile incrustației, în panou (sub Adâncime și Pas) și pe fișa ei din fereastra exportului:

- **Jocul lateral** (c; implicit 0,1 mm): cât rămâne între pereții dopului și ai locașului, pe fiecare parte. Locașul rămâne
  cât desenul, dopul se micșorează cu c. Trebuie să fie sub raza celei mai mici freze a locașului.
- **Locașul** (doar în fereastra exportului): **buzunar**, cu fund, la adâncimea operației; sau **gaură prin foaie**: locașul
  trece prin placă, ca buzunar pe toată grosimea, iar adâncimea e grosimea foii (plus supracursa), ținută la zi cu foaia (pe
  fișă și în panou apare „prin foaie”). Gaura n-are fund: dopul decupat stă la nivel cu fața de jos (îl apeși pe o suprafață
  plană la lipire, iar partea de deasupra, H, se rindeluiește), iar cel ridicat se sprijină cu fața pe placă, înalt cât ea.
- **Treapta** (doar în fereastra exportului): **fără**; **spre interior**: locașul are un umăr, cu nivelul de sus cât desenul,
  până la **Adâncimea umărului** (d; implicit jumătate din adâncimea locașului, la gaură din grosimea foii), iar sub el o
  deschidere mai îngustă cu **Lățimea umărului** (s; implicit 3 mm) pe fiecare parte, până la fund (sau prin foaie); sau
  **spre exterior**: desenul e deschiderea, iar nivelul de sus e mai lat cu s pe fiecare parte (ca falțul unui geam).
  Ambele niveluri au colțurile potrivite ca locașul simplu, cu același joc lateral. Dopul are o **flanșă** pe nivelul de sus
  și o **tijă** pe deschidere, și se taie mereu oglindit, cu tija în sus, apoi îl întorci în locaș. Fără treaptă, câmpurile
  umărului se ascund (valorile rămân pe fișă).
- **Dopul** (doar în fereastra exportului): **ridicat pe semifabricat**: dopul rămâne în picioare pe semifabricatul lui
  (desenul oglindit, fața coborâtă în jur), îl întorci în locaș și tai spatele; sau **decupat prin placă**: dopul se taie prin
  toată placa lui, cu punți (desenul neoglindit), și intră în locaș fără întoarcere.
- **Se sprijină** (la dopul ridicat; cu treaptă, și la cel decupat): **pe fundul locașului**: dopul e înalt cât adâncimea plus
  **spațiul pentru fierăstrău** (H; implicit 2 mm), care rămâne între plăci; sau **pe fața plăcii**: fața coborâtă a
  semifabricatului stă pe placă, iar dopul e înalt cât adâncimea minus **jocul pentru clei** (g; implicit 0,5 mm, cel puțin 0,1
  și sub adâncime). Cu treaptă: **pe umăr** (implicit): flanșa stă pe umăr, iar sub tijă rămâne **jocul de sub tijă** (g):
  tija are D − d − g, flanșa d + H; sau **pe fundul locașului**: tija stă pe fund, iar deasupra umărului rămâne **jocul de
  deasupra umărului** (g): tija are D − d + g, flanșa d − g + H. La gaura în trepte, dopul stă pe umăr, cu tija la nivel cu
  fața de jos (T − d), fără joc. „Pe față” e doar al dopului fără treaptă.
- **Cât iese peste placă** (la dopul decupat; tot H): placa dopului e groasă cât adâncimea plus H, iar partea care iese peste
  placă se rindeluiește după lipire.
- **Marginea dopului** (implicit 5 mm): cât lemn rămâne în jurul desenului pe semifabricatul dopului; la cel decupat, cel puțin
  cât cea mai mică freză a lui (în trepte, prima freză plus 0,5 mm). La alegerea dopului decupat, fereastra urcă o margine prea
  mică la cea mai mică bună (cu Ø6, 6 mm); una scrisă apoi prea mică se spune în grupul Dopul, înainte de Exportă. În panoul de
  proprietăți, sub **Marginea dopului**, o margine prea mică pentru frezele dopului decupat se spune cu aceeași regulă.
- **Punți pe buclă**, **Lățimea punții**, **Grosimea punții** (doar în fereastra exportului, la dopul decupat; implicit 4, 4 mm
  și 1 mm): ca urechile; grosimea se măsoară de la fața de jos a plăcii dopului. Pe o buclă mică (punctul unui „i”) încap mai
  puține, cu avertisment. Valorile implicite nu se scriu în proiect până nu le schimbi.
- **Altă freză pentru dop** (doar în fereastra exportului): implicit, dopul se taie cu frezele locașului; cu bifa, cu o freză a
  lui (T, Ø, pasul lateral) și frezele ei de rest. O freză mai mică ascute unghiurile intrânde: locașul le rotunjește cu raza
  ei minus jocul. Același T înseamnă aceeași freză și în fișierul dopului.

**Pe hârtie**, panoul arată, pentru formele alese cu aceleași valori: colțurile locașului (vârfurile R, unghiurile r − c) și ale
dopului (vârfurile R − c, unghiurile r), jocul pe contur, înălțimea dopului și grosimea semifabricatului (cea mai mică la dopul
ridicat, înălțimea plus 1 mm; exactă la cel decupat) și, la dopul decupat, punțile lui. De exemplu, cu freza Ø6, adâncimea 6, jocul 0,1 și dopul ridicat pe
fund: vârfurile locașului R3, unghiurile R2,9, ale dopului R2,9 și R3; dopul e înalt de 8 mm, iar semifabricatul are cel
puțin 9 mm. Cu treaptă, panoul arată și umărul (încotro, d, s) și dopul în trepte (tija și flanșa): dreptunghiul de 40 × 30
cu Ø6, adâncimea 8, umărul spre interior la 3 mm, lat de 5, pe umăr, g 0,5 și H 2 are deschiderea de 30 × 20, tija de 4,5 mm
și flanșa de 5 mm; dopul e înalt de 9,5 mm, pe un semifabricat de cel puțin 10,5 mm.

**Exportul.** Ca la incrustația în V, se descarcă și un fișier pentru fiecare dop („-dop-1”…), cu semifabricatul lui: XY0 în
colțul ales, Z0 pe fața lui. La dopul ridicat, fața se coboară în jur cu frezele dopului, până dincolo de marginile
semifabricatului: fixează-l fără cleme pe margini, de exemplu cu bandă dublu adezivă. La dopul decupat, conturul se taie ca
exterior, prin placă, cu punțile alese (implicit 4 pe buclă, late de 4 mm și groase de 1 mm), iar golurile desenului ca
interioare; taie punțile și curăță-le la nivelul pereților înainte de lipire. Cu treaptă, locașul se taie în două niveluri:
întâi nivelul de sus, până la umăr, apoi deschiderea, de sub umăr până la fund. Dopul în trepte e mereu oglindit, cu tija în
sus: în jurul tijei, freza coboară până la flanșă; apoi, la dopul ridicat, fața se coboară în jurul flanșei, iar la cel
decupat flanșa se taie prin placă, cu punți. Spre exterior, semifabricatul e cutia desenului lărgită cu s, plus marginea.

**Refuzurile**, cu motivul, la export: incrustația pe altceva decât un buzunar; o freză în V la dop; jocul lateral cel puțin cât
raza celei mai mici freze a locașului; pe față, jocul de sub dop sub 0,1 mm sau cel puțin cât adâncimea; o parte a desenului
mai îngustă decât freza; marginea dopului decupat mai mică decât freza lui; punți cel puțin cât placa dopului de groase; o buclă
pe care nu încape nicio punte (lățimea plus freza); la o gaură, dopul ridicat sprijinit pe fund (n-are fund). Marginea dopului decupat se judecă deja în fereastră, înainte de clic. Cu treaptă:
dopul pe față, sau pe fund la o gaură; umărul la fund sau mai jos (la gaură, la fața de jos); umărul cel mult cât jocul
lateral de lat; jocul g sub 0,1 mm, pe umăr cel puțin D − d, pe fund cel puțin d; o deschidere care dispare sub umăr (o parte
mai îngustă decât freza, cu elementul ei); la dopul decupat, marginea mai mică decât prima lui freză plus 0,5 mm, sau flanșa
cel mult cât punțile de groasă. Fără treaptă, sprijinul pe umăr.

## Traseul pe pânză
%% capitol: traseu
%% acopera: vedere.traseu, editare.traseu, trasee.animeaza

**Arată traseul** (`T`, sau butonul din extensia barei de sus, lângă „Verifică vectorii” și 3D; în Atelier și pe telefon, din bara de jos; în Clasic, din bara de stare) calculează programul documentului și desenează pe pânză drumul frezei:
tăierile cu verde, mișcările rapide cu gri. Lângă el apare **timpul jobului**, estimat pentru setările mașinii (cele din
fabrică ale GRBL 1.1h, sau setările `$$` lipite în fereastra exportului).

Cât e arătat, traseul se reface singur după fiecare schimbare (desenul, rolul de tăiere, adâncimea, o anulare): traseul vechi
se stinge sub „se calculează”, apoi apare cel nou. `T`, pe traseul arătat, îl ascunde. Dacă programul nu se poate calcula,
semnul de jos spune de ce. Traseul cere WebGL2 în browser.

Cu traseul arătat, un **clic pe traseu** alege piesa căreia îi aparține (un contur de lângă clic câștigă, ca de obicei), iar
sub bara selecției apare **bara traseului**: **Mută** (unealta Transformare, cu mânerele), **Rotește 90°** (față de ancoră),
oglindirea orizontală și verticală, **Copiază…** (panoul de copiere în rețea, pe cerc sau pe o curbă) și **Unește cu freza
lui**. Fiecare schimbă piesa, iar traseul se calculează din nou, exact, cu toate regulile (urechile, intrările, degajările).
**Oglindirea păstrează sensul de tăiere**: urcarea rămâne urcare, deci traseul oglindit nu e imaginea în oglindă a celui vechi
(ordinea pe buclă și intrările se pun din nou). **Unește cu freza lui** trece traseele piesei, în [ordinea tăierii](#export),
imediat după celelalte tăiate cu aceeași freză, fără o schimbare a sculei între ele; ordinea devine „A mea”. O operație se
mută doar printre cele de felul ei (interioarele, pe linie, exterioarele), deci un exterior nu trece înaintea unei găuri din
el; în ordinea automată, traseele cu aceeași freză stau deja împreună. Ce s-a unit, sau de ce nu, se spune jos, în
mijlocul pânzei (o unire, cu **Anulează** alături). Copiile care se ating și cele care ies din foaie se spun
ca până acum: semnul traseului, de jos, și avertismentul ieșirii din foaie.

Calculul (traseul, timpul, exportul, vederea 3D) rulează separat de desen: pe un proiect mare, pânza nu se oprește cât se
calculează. Dacă schimbi desenul înainte să fie gata traseul, calculul lui se oprește și pornește din nou, pe desenul de acum.

**Animează**, lângă timpul jobului, deschide animația traseului: freza merge pe traseu în timpul mașinii (aceeași estimare
ca timpul jobului), iar drumul parcurs se colorează pe pânză. În panou: **Rulează** / **Pauză**, **Pasul anterior** și
**Pasul următor** (câte o mișcare a programului), **Viteza** (1× înseamnă timpul real; implicit, toată animația ține cam un
minut) și glisorul (`Home` la început, `End` la final). Dedesubt: timpul din total, pasul, ce face freza (deplasare, tăiere
cu avansul, arc, pauză, schimbarea sculei) și lucrarea ei, poziția X Y Z și freza montată. Cercul frezei e cât diametrul ei,
plin cât e în material. `Esc` sau **×** închid animația; dacă schimbi desenul, se închide singură.

## Exportul G-code
%% capitol: export
%% acopera: export.gcode, export.program, export.vectori, export.ordine, masina.deschide-program

**Exportă** (în bara de sus; în paletă, **Exportă G-code / DXF / SVG / PDF / EPS / laser**) deschide fereastra exportului, pentru
foaia activă (cu mai multe [foi](#foile), titlul ferestrei spune care). Sus, lângă titlu, alegi ce exporți: **G-code**,
pentru mașină, sau vectorii foii, ca **DXF**, **SVG**, **PDF** ori **EPS**, ori pentru **Laser** ([exportul vectorilor](#vectori)). Fereastra se
deschide pe ce ai ales ultima oară; **Exportă G-code** din paletă, „Trimite la mașină” și „Editează în Exportă G-code” o
deschid pe G-code. Din paletă, **Exportă vectori** o deschide pe vectori (pe DXF), **Ordinea tăierii** pe G-code, cu lista în ordinea tăierii, iar **Deschide programul în Mașina** duce ultimul export
în fereastra Mașina, fără să-l pornească. „Exportă” se apasă cu forme pe foaie (pe foaia activă sau, pentru **Toate foile**, pe
alta); vectorii sunt ai foii active, deci pe o foaie activă fără forme fereastra o spune și nu scrie un fișier gol. Un program G-code cere în plus o operație și un plan care îl
include: fără ele, cu G-code ales, fereastra spune de ce, iar vectorii merg; când motivul e planul, **Abonamentul…** deschide
panoul abonamentului. Cu G-code, fereastra are trei părți:
- **lista**, în stânga: **Foaia și originea**, **Mașina și fișierul**, apoi [operațiile](#operatii), în ordinea în care se
  taie. Rândul unei operații are pe primul rând numele piesei, dacă i l-ai dat (o piesă importată își ia numele din fișier),
  altfel forma și mărimea ei; dedesubt, mai mic, locul ei pe foaie; apoi ce taie, freza și adâncimea. Fișa operației are în
  titlu numele întreg, cu locul. După export, și **Rezultatul**, cu timpul estimat și câte avertismente are (un
  punct colorat, dacă are). Fișa lui are, în ordine: **De văzut înainte de tăiere** (avertismentele, doar când sunt: cu numele
  elementelor ca în listă și, la cele care vorbesc despre o operație, cu **Du-mă la …**), **Fișierele**
  (cu **Deschide în Mașina**, cu **Tipărește fișa de lucru** și cu **începutul fiecărui fișier**: primele lui linii, cum le
  citește controlerul, până la prima mișcare de tăiere, întocmai ca în fișierul descărcat, cel mult 40; un rând pe fișier,
  primul desfăcut), **Rezumatul jobului** și **Simularea**. **Tipărește fișa de lucru** deschide tipărirea browserului (de
  acolo, pe hârtie sau ca PDF) cu o pagină de ținut lângă mașină: foaia (mărimea, materialul) și desenul ei, XY0, Z0, Z-ul
  sigur, postul și unitățile, fișierul de încărcat cu începutul amprentei lui (12 caractere, de comparat cu cel din mașină),
  frezele în ordinea montării și operațiile în ordinea tăierii, fiecare cu freza, adâncimea tăiată și timpul ei, din
  rezumatul jobului. Cu **Toate foile**, fișa are câte o pagină pe fiecare foaie (foile identice o dată, numite în titlu),
  fiecare cu foaia și desenul ei, cu frezele, operațiile și timpul ei și cu fișierele ei din arhivă, fiecare cu amprenta lui;
  fiecare foaie începe pe o pagină nouă, iar doar unele se aleg din fereastra de tipărire. Cu o incrustație, după pagina foii
  vine câte o pagină pe dop: semifabricatul lui, Z0 pe fața lui (oricare ar fi Z0 al foii), fișierele lui cu amprentele lor
  și frezele și timpul programului lui. Pe ecran nu se schimbă nimic; după
  tipărire, butonul rămâne, pentru încă o fișă. Un clic aduce sus fișa aleasă; cât derulezi,
  lista marchează fișa la care ai ajuns. Din tastatură, Enter pe un rând duce focusul pe titlul fișei, iar Tab merge apoi
  în câmpurile ei; un cititor de ecran spune la fiecare câmp explicația grupului lui, întreagă, și greșelile lui. Pe un ecran îngust, lista stă sus, pe un rând care se derulează, cu ordinea tăierii
  la capăt; cu **Butoane mari** (vezi [Aspectul](#aspect)), câmpurile și bifele ferestrei au și ele ținta mare;
- **fișele**, în dreapta, una sub alta. Fiecare are câmpurile grupate pe întrebări (Tăietura, Freza, Cât de adânc, Sensul de
  tăiere, Rampa, Intrările, Colțurile, Urechile; la un buzunar, Golirea, Coborârea, Frezele de rest; la un V-carve,
  Fundul plat; la o incrustație, ale ei). În stânga fiecărui grup, explicația lui; când treci cu mausul peste un câmp sau intri
  în el, explicația câmpului. O explicație lungă se vede până la capătul primei propoziții, cu „…”: **Mai mult**, sub ea, le
  arată întregi pe toate ale grupului (și pe ale câmpurilor pe care treci apoi), iar **Mai puțin** le strânge la loc; la fel
  nota ordinii automate și notele dopului. Deasupra explicației, la originea XY0, la Z0 și supracursă, la freză, adâncime, sens, rampă,
  intrări și urechi, desenul întrebării, făcut din valorile tale: foaia cu colțul ales (un clic pe alt colț din desen îl alege),
  secțiunea foii pe masă cu Z0 și tăieturile care trec în masă, profilul frezei, secțiunea tăieturii cu trecerile, drumul
  frezei în jurul piesei sau al găurii (ce rămâne stă în dreapta drumului la urcare), rampa din lateral, intrările de sus,
  urechile la locurile regulii alese și secțiunea lor. La un buzunar: trecerile văzute de sus, cu urma frezei, la pasul lateral
  (prima la raza frezei de perete, iar două vecine se suprapun cât scrie dedesubt; pe linii paralele, rotite la unghiul lor),
  coborârea din lateral, pe o trecere (rampa, zigzagul cu rampele lui, elicea cu turele ei; o valoare greșită nu se
  desenează) și colțul în care freza lasă raza ei, iar freza de rest cea mai mică, pe a ei. La o găurire: ciocănirea pas cu
  pas (cât coboară, ridicarea de 1 mm, ieșirea din gaură la al câtelea pas). La un V-carve: secțiunea cu pereții tăiați de freza V
  până la adâncimea maximă și, între ei, fundul plat al frezei drepte (de la ce lățime începe), inelele V ale unei incrustații
  fără ea sau lemnul care rămâne fără fund plat. La o incrustație în V: locașul și dopul întors, cu cât intră dopul, jocul de
  sub el, spațiul dintre plăci, unde se ating pereții și marginea dopului; cu banda îngustă, grupul ei arată semifabricatul dopului
  în secțiune, cu banda, decuparea prin placă (la ce distanță de desen) și puntea. La o incrustație cu pereți drepți: locașul cu fund sau prin foaie, cu jocul lateral (mărit în desen); treapta, spre interior (desenul rămâne pe față) sau spre exterior (desenul coboară la umăr); dopul așezat pe sprijinul ales (fund, față, umăr), cu jocul de sub el, cât de înalt iese (cu tija și flanșa, la treaptă) și cât de gros trebuie să fie semifabricatul sau placa. Valorile stau pe cote, iar cota câmpului pe care
  stai e colorată. Câte rampe face zigzagul pe o trecere se socotește pe trecerea egală, ca în program. Sub
  pas, câte treceri ies și cât scoate fiecare: trecerile sunt egale (10 mm cu pasul 4 dau 3 treceri de 3,33 mm), la fel și în
  desen. Tăietura și alegerile cu puține variante (colțurile, locurile urechilor, direcția pe linie, traseul și coborârea
  buzunarului, lemnul din jurul dopului, locașul, treapta, dopul și sprijinul incrustației cu pereți drepți, unitățile, schimbarea frezei, foile) sunt cartonașe cu poza fiecărei variante; găurirea stă printre tăieturi și pe un rând fără cercuri, oprită,
  cu „doar pe cercuri”, iar în listă, sub numele operației, e poza tăieturii ei. Pe cartonașe: clic oriunde pe cartonaș, sau săgețile, după ce ai intrat în grup; cel ales are
  marginea colorată, iar unul care nu se poate alege acum spune de ce (de exemplu „nu pe linie”). Despărțirea foii are și ea
  poza ei, lângă bifă. Ce nu se aplică operației nu apare: pe un buzunar, o găurire sau un V-carve, rampa, intrările, colțurile
  și urechile profilului lipsesc, iar o notă sub Tăietura spune de ce;
- **jos**, mereu la vedere: **Exportă**, **Închide**, **Raportul foilor…**, confirmările și, cât o valoare e greșită, motivul,
  cu **Du-mă la …**, care aduce fișa ei, cu greșeala în vedere, și intră în câmpul de reparat. Valoarea greșită se spune și în grupul câmpului, iar
  fișa ei are un punct roșu în listă. Fereastra se închide cu **Închide**, cu Esc sau cu un clic în afara ei; valorile
  operațiilor schimbate în ea se scriu în proiect doar la **Exportă**.

În fișele foii și mașinii alegi:
- **originea XY0**: unde e zero-ul X/Y pe mașină, într-un colț al foii (stânga-jos, dreapta-jos, dreapta-sus, stânga-sus)
  sau în **centrul foii**. Se alege din listă sau cu un clic pe punctul din desen. Cu centrul, programul are coordonate
  negative în jumătatea din stânga și în cea de jos; pe mașină, pune zero-ul X/Y în mijlocul foii (unde se întâlnesc
  diagonalele, sau la jumătatea fiecărei laturi măsurate). Programul spune în antet unde e originea, iar panoul Mașina o
  arată lângă zero;
- **Z0**: fața de sus a materialului sau fața de jos (masa de sacrificiu);
- **Supracursa** (mm, între 0 și 2, implicit 0): cât coboară tăieturile prin placă sub fața ei de jos, în masa de sacrificiu,
  ca pe o placă puțin mai groasă decât cea scrisă să nu rămână o piele. [Gaura](#incrustatie-drept) incrustației și
  decupările dopurilor merg cu atât mai jos, singure. Cu o supracursă peste 0 apare bifa **și tăieturile cât foaia** (implicit
  pusă; la 0 nu se vede, fiindcă n-ar schimba nimic): cu ea, un profil, un
  buzunar sau o găurire scrise cât grosimea foii merg și ele cu atât mai jos, ca și cum ai fi scris grosimea plus supracursa
  (în proiect, adâncimea rămâne cum e scrisă); V-carve-urile și incrustațiile nu se schimbă. Desenul adâncimii și nota de
  lângă pas arată atunci adâncimea și trecerile tăiate (de exemplu, 18 mm cu pasul 6 și supracursa 0,3: 4 treceri de 4,58 mm,
  până la 18,3 mm). Debifată, tăieturile rămân cât sunt scrise. Oricum, o adâncime scrisă de tine poate trece de grosimea foii cu cel mult supracursa (de exemplu 18,3 pe foaia
  de 18, cu supracursa 0,5). Punțile și urechile își păstrează grosimea, măsurată de la fața de jos a plăcii. Supracursa și bifa
  le ține **Mașina mea** (mai jos) și nu intră în proiect; traseul și vederea 3D le lasă deoparte;
- **Postul**: controlerul mașinii. Familia GRBL (GRBL 1.1, grblHAL, FluidNC) vorbește cu senderul aplicației; **NcStudio,
  RichAuto, Syntec, Mach3** și **Mach4** primesc un fișier pe care îl rulezi de pe controlerul lor (în panoul mașinii nu
  ajunge). Un post scris doar după documentația controlerului, încă neprobat pe o mașină, poartă o notă: urmărește primul
  program în aer;
- **Unitățile**: mm (implicit) sau inch (cu 5 zecimale și avansul în inch/min); antetul rămâne în mm. RichAuto citește doar mm;
- **Numele fișierului**, fără extensie: implicit cel al foii, dacă i-ai scris unul în proprietățile ei (fără diacritice,
  cu liniuțe: „Ușă Țarc 2” dă `usa-tarc-2`), altfel `cncvs2-` și originea (colțul, de exemplu `stanga-jos`, sau `centru`). Îl poți schimba înainte de **Exportă**;
  sub câmp scrie ce se descarcă, iar fișierele pe freză, ale dopurilor și arhiva foilor îl iau și ele în față. Nu merge gol,
  mai lung de 80 de caractere, cu `< > : " / \ | ? *`, cu spațiu sau punct la capete, nici un nume rezervat de Windows
  (CON, PRN, AUX, NUL, COM1…, LPT1…). Pe RichAuto, care citește de pe stick doar nume scurte, numele e al controlerului
  (`CNCVS2.NC`), iar câmpul e oprit. Rezultatul spune numele fișierului descărcat;
- **Schimbarea frezei**, doar când operațiile au freze diferite: **oprire în senderul aplicației** (implicit pe familia GRBL:
  lucrarea se oprește la `T… M6`, scoți freza, o pui pe următoarea, palpezi Z și **Continui**), **M6 la controler** (grblHAL,
  FluidNC, cu schimbarea configurată acolo; implicit pe Syntec, Mach3 și Mach4), **M0, cu freza în comentariu** sau **câte un
  fișier pe freză** (se descarcă toate; implicit pe NcStudio și RichAuto, care n-au M06);
- **Z-ul sigur și parcarea**: **Z sigur** (mm, între 1 și 100, implicit 5) e înălțimea la care trece freza peste foaie între
  tăieturi, față de fața ei de sus. Din el coboară freza în fiecare tăietură, cu avansul de plonjare: un Z sigur mai mare ocolește
  clemele, dar fiecare coborâre ține mai mult. Cu Z0 jos, programul îl scrie peste grosimea foii. **La final** alegi unde merge
  mașina după ultima tăietură: **Rămâne sus** (implicit: deasupra ultimei tăieturi, ca până acum), **La XY0** sau **Într-un
  punct**, cu X și Y față de XY0, cum le arată mașina (pot fi și în afara foii, cu minus spre stânga sau în jos; cel mult
  10 000 mm pe fiecare axă). Freza urcă întâi la Z-ul sigur, axul se oprește (`M5`), apoi mașina pleacă, tot la Z-ul sigur, în
  punctul ales; în fiecare fișier (pe freză, ale dopurilor, ale foilor). Ca supracursa, le ține **Mașina mea** și nu intră în
  proiect. Cu valorile implicite, programul e cel de dinainte. Un Z sigur nou sau o parcare nouă se încearcă întâi în aer.

**Mașina mea.** Ce ține de mașină și de felul în care lucrezi la ea se ține în browser, pentru toate proiectele: postul,
unitățile, schimbarea frezei, originea XY0, Z0, Z-ul sigur și parcarea, supracursa cu bifa ei și setările `$$` lipite.
Fereastra pornește cu ultimele tale alegeri, și după ce închizi aplicația; o notă din „Mașina și fișierul” o spune, iar
valorile le găsești și în [Setări › Mașina mea](#setari). Se ține doar o valoare bună: cât un câmp e greșit
(un Z sigur gol, o supracursă de 3 mm), rămâne ultima lui valoare bună. Nimic nu intră în proiect. Fără cont, valorile stau
doar în acest browser: pe alt calculator sau în alt browser, fereastra pornește cu valorile implicite. Cu **contul deschis**, stau
și în cont: pe alt calculator, cu același cont, vin singure, la câteva secunde după ce intri, iar nota din fereastră spune „în
acest browser și în cont”, cât planul contului le scrie în cont (vezi [Setări › Mașina mea](#setari)). Cu fereastra deschisă, o
valoare schimbată între timp în Setări, în altă filă sau venită din cont se vede pe loc în ea, iar rezultatul unui export de
dinainte dispare (era al valorilor vechi). Programul, pentru aceleași valori,
are aceiași octeți; verifică totuși originea, Z0 și postul înainte de fiecare export, fiindcă acum nu mai pornesc din colțul
stânga-jos și GRBL 1.1.

Posturile atelierelor scriu ce cere documentația controlerului. Setările de care depinde fișierul apar în fereastră și în
antetul programului: verifică-le pe controler înainte de pornire.
- **NcStudio**: comentariul începe cu apostrof, pauza `G4 P` e în milisecunde, fără `G94`. Setările: **N4063 = 1** (arcele
  cu I/J față de start), **N4034 = 0** și **N4035 = 0** (avansul și turația din fișier);
- **RichAuto**: fără comentarii, fără unități și fără WCS (lucrează în sistemul activ pe controler), fără `G4` (după
  pornirea axului așteaptă controlerul), elicea în segmente, nume scurte pentru stick-ul FAT (`CNCVS2.NC`, `CV2T3.NC`). O
  ieșire din foaie confirmată nu se poate scrie în program, deci exportul o refuză. Setările: **F Read = Read**, **AbsCntr =
  Off** și întârzierea axului la pornire de cel puțin 3 s;
- **Syntec**: programul începe cu `%` și `O0001`, unitățile sunt `G71` (mm) sau `G70` (inch), pauza e în milisecunde. La
  început și la fiecare schimbare, `T… M6`, apoi `G43 H…`: lungimea frezei din tabela de scule (0, dacă faci Z pe fiecare
  freză);
- **Mach3**: `G91.1` (arcele cu I/J față de start), `T…` pe linia dinaintea lui `M6`, pauza în secunde. Setările profilului:
  **G04 Dwell param in Milliseconds** nebifat și **Tool Change = Stop Spindle. Wait for Cycle Start**;
- **Mach4**: ca Mach3, cu `%` după `M30`; pauza `G4 P3.000` înseamnă 3 s în ambele ediții ale manualului Mach4.

Pe aceste cinci posturi, o deplasare rapidă care schimbă și XY, și Z se scrie în două linii (urcarea întâi, coborârea la
urmă): acolo, `G0` poate merge pe fiecare axă cu viteza ei.

Fiecare operație are **freza** ei (grupul **Freza** al fișei): numărul sculei (T), diametrul (mm) și forma: **plată** sau **în V**, cu unghiul inclus al
vârfului (între 1° și 179°, implicit 60°; la V, diametrul e cel al părții tăietoare). Operațiile cu freze diferite se taie cu o
schimbare între ele: în ordinea automată, în fiecare clasă (interioarele, apoi pe linie, apoi exterioarele), întâi freza deja
montată, ca schimbările să fie cât mai puține. Același număr cu două diametre sau două forme e refuzat: fiecare freză cere
numărul ei. Lângă greșeală, **Dă-i T{n}** îi dă frezei alt număr: al aceleiași freze, dacă stă deja pe un alt T, altfel cel mai
mic liber. Roșii sunt doar frezele cu numărul ciocnit.

**Bila și toroidala pe linie.** Pe o tăietură **pe linie** (o canelură), forma poate fi și **bilă** sau **toroidală**; la
toroidală, **Raza colțului (mm)** e raza colțului rotunjit, peste 0 și sub jumătatea diametrului (cu raza cât jumătatea
diametrului, freza e o bilă). Centrul frezei merge pe linie, ca la freza plată, iar canelura iese cu fundul rotund (la bilă) sau
plat, cu colțurile rotunjite (la toroidală). La găurire și în V-carve, bila și toroidala nu se taie încă: alege „pe linie”
sau altă freză. Raportul foilor numește freza („bilă”, „toroidală r1,5”), ca la mașină să se monteze cea potrivită.

**Bila și toroidala în buzunar.** Și pe un **buzunar**, forma poate fi **bilă** sau **toroidală**. Inelele sunt ale frezei plate
de același diametru (centrul la jumătatea diametrului de perete), deci pereții nu trec de desen, iar la fund rămâne colțul rotunjit
al frezei. Fundul nu iese plat: între inele rămâne o creastă, spusă sub **Pasul lateral**, ca „Creasta pe fund: 0,25 mm între
inele, cel mult 1,2 mm”. Pe colțurile inelelor și pe mijlocul buzunarului creasta e mai mare, până la valoarea a doua. Un pas
lateral mai mic micșorează creasta. Cu o freză de rest sau cu o incrustație cu pereți drepți, exportul se oprește: frezele de rest
și dopul cer o freză plată.

**Freza profilată pe linie.** O rotunjire, un ogee, un ogee roman sau un panou ridicat din **Frezele mele** se alege pe o
tăietură **pe linie**, din lista **Din frezele mele**: forma devine **profilată (din „Frezele mele”)**, iar desenul frezei îi
arată silueta. Silueta și diametrul sunt ale frezei din bibliotecă: diametrul nu se schimbă de mână, iar altă formă aleasă
scoate profilul. Centrul frezei merge pe linie, ca la freza plată, iar canelura iese cu secțiunea siluetei, în oglindă: la
adâncimea scrisă, cât silueta ajunge sub fața plăcii; mai adânc decât înălțimea profilului, pereții coboară drept, cu
diametrul frezei. În buzunar, la găurire și în V-carve, exportul se oprește, cu motivul. Raportul foilor numește freza
„profilată”.

**Bila și toroidala pe o parte.** Și pe un profil **pe o parte** (exterior, interior, stânga, dreapta), forma poate fi **bilă**
sau **toroidală**, dacă adâncimea e cel puțin raza colțului (la bilă, jumătatea diametrului). Drumul e al frezei plate de
același diametru, cu urechile, rampa, intrările și degajările lui, deci nimic nu intră în piesă. Peretele iese drept doar
până la adâncimea minus raza colțului: sub **Adâncimea**, nota spune, de exemplu, „Peretele e vertical de la față până la 1 mm;
la fund rămâne racordarea de rază 3 mm”. Pe o tăietură prin foaie, cu supracursa sub raza colțului, racordarea rămâne pe
muchia de jos a piesei, iar nota o spune. Mai puțin adânc decât raza colțului, exportul se oprește: peretele n-ar ajunge la
desen.

**Marginea profilată.** Pe un profil **pe o parte** (exterior, interior, stânga, dreapta), freza profilată face o margine: o
rotunjire, un ogee pe muchia piesei. Centrul frezei stă de desen cât fundul plat al siluetei (la o rotunjire, raza vârfului de
sub arc), deci la fund peretele cade exact pe desen, iar mai sus se retrage după silueta frezei; sub **Adâncimea**, nota spune
cât, de exemplu „La fund, peretele cade pe desen; muchia de sus se retrage cu 0,76 mm, după silueta frezei”. Adâncimea e cel
mult înălțimea profilului (la o rotunjire, raza ei): mai adânc, cilindrul frezei ar tăia o treaptă în piesă, iar exportul se
oprește, cu înălțimea în motiv. Lista **Din frezele mele** oferă pe o parte doar profilurile destul de înalte pentru adâncimea
scrisă. Silueta fără fund plat (care urcă de la axă), urechile, degajările, intrările și despărțirea foii nu merg încă pe o
margine profilată: exportul se oprește, cu motivul.

**Decalarea marginii.** Pe o margine profilată, sub **Adâncimea**, câmpul **Decalarea (mm)** mută drumul frezei față de
margine (0 = marginea de mai sus). **Cu minus, spre piesă**: fundul plat al frezei intră în piesă și lasă la adâncime un umăr
plat, lat cât decalarea, iar rotunjirea începe de la el; de exemplu −1 dă un umăr de 1 mm. **Fără minus, spre deșeu**: freza
taie doar partea de sus a siluetei, deci rotunjirea iese mai mică. Nota de sub adâncime spune umărul și cât se retrage muchia
de sus. Spre piesă, decalarea rămâne sub fundul plat al siluetei (altfel centrul frezei ar ajunge pe desen), iar spre deșeu
sub cât se retrage muchia la adâncimea scrisă (altfel freza ar rămâne toată în deșeu; la înălțimea plină a profilului, raza
frezei minus fundul plat): peste ele, câmpul se înroșește și exportul se oprește, cu limita în motiv. Decalarea merge doar cu freza profilată, pe o parte.

**Capetele canelurii.** Pe un profil **pe linie**, cu toate căile deschise, grupul **Capetele canelurii** spune cum intră și
cum iese freza: **Drepte** (coboară drept la fiecare capăt, ca până acum), **La început**, **La sfârșit**, **La amândouă**
sau **Fus** (adâncimea urcă la 0 spre ambele capete, pe toată lungimea). Pe o rampă, adâncimea crește de la 0 la adâncimea
canelurii pe **Lungimea rampei (mm)**, **Liniară** (aceeași pantă) sau **Lină** (fără muchie unde se termină rampa); cu o
freză în V, bilă sau profilată, canelura se subțiază spre capăt. Începutul e capătul de unde pornește freza, deci
**Direcția** îl schimbă. Fiecare trecere taie cel mult pasul sub cea de dinainte, iar desenul grupului arată fundul și
trecerile. Rampele trebuie să încapă pe cea mai scurtă cale a rândului (la „La amândouă”, două rampe), iar capetele în rampă
nu merg cu despărțirea foii: altfel câmpul se înroșește și exportul se oprește, cu motivul.

**Încrucișările împletite.** Pe un profil **pe linie**, cu căi deschise sau închise, bifa **Încrucișări împletite** face din
căile operației o împletitură: unde două căi se taie (sau o cale cu ea însăși, ca un nod), una trece pe deasupra, neschimbată,
iar cealaltă nu taie lângă ea. Pe fiecare cale, încrucișările alternează (deasupra, dedesubt, deasupra), în ordinea căilor
în operație. Calea de dedesubt se oprește la **Jocul (mm)** de canelura de deasupra (adâncimea 0 acolo) și coboară la loc pe
**Lungimea rampei (mm)**, **Liniară** sau **Lină**; fiecare trecere taie cel mult pasul sub cea de dinainte. Încrucișările se
găsesc exact pe desen; la Exportă, lucrarea refuză, cu motivul și locul: căile care doar se ating, cele care se taie sub 10°,
un punct prin care trec trei căi, o încrucișare lângă capătul unei căi și două încrucișări prea apropiate (trecerea de
deasupra a uneia ar cădea pe rampa celeilalte). Încrucișările nu merg cu rampa intrării, cu despărțirea foii și nici cu urechile: cu urechile bifate, grupul „Încrucișările”
arată greșeala, iar Exportă rămâne oprit.

**Inversează pe desen…**, sub forma rampei, ascunde fereastra și arată căile operației pe pânză, ca o împletitură: la fiecare
încrucișare, calea de dedesubt e întreruptă, iar cea de deasupra trece peste gol. Un clic pe o încrucișare o întoarce (calea de
dedesubt trece pe deasupra), pe toate copiile piesei de pe foaie; un al doilea clic o pune la loc. Cele întoarse au cercul plin,
iar banda de sus spune câte sunt. **Gata** (sau Enter) le scrie în proiect, într-un singur pas (Ctrl+Z le scoate), și aduce
fereastra înapoi; **Renunță** (sau Escape) le lasă cum erau. Lângă buton, fereastra spune câte puncte întoarse are operația; un
punct rămas fără încrucișare (după ce ai schimbat desenul) pleacă la Gata.

Lista **Din frezele mele**, în grupul Freza, are frezele din biblioteca ta (vezi [Frezele mele](#freze)) care merg pe tăietura
operației: plate pe un profil, un buzunar sau o găurire, în V la V-carve. Aleasă, freza își pune pe operație numărul T (al ei,
dacă nicio altă freză a ferestrei nu-l are; altfel al aceleiași freze, dacă e; altfel cel mai mic liber), diametrul, forma,
pasul pe trecere și, la buzunar, pasul lateral; **Exportă** o scrie în proiect cu valorile ei de lucru (turația, avansul,
plonjarea) și cu tăișul. Un diametru sau o formă schimbate de mână o fac **Scrisă de mână**: proiectul nu mai ține că e din
bibliotecă. Numărul T îl poți schimba fără să o pierzi. Pe o foaie cu material, lista dă valorile setului potrivit al frezei
(„Cu valorile pentru „MDF”, materialul foii.”). Cu **Toate foile**, fiecare rând ia setul foii lui: pe o foaie de fag, valorile
pentru fag, oricare ar fi foaia activă. Un material schimbat după alegere nu schimbă freza singur: nota „s-a schimbat în
bibliotecă” arată diferența, cu **Ia valorile noi**.

O freză **Scrisă de mână** are în grupul Freza, chiar sub lista **Din frezele mele**, un rând strâns care spune cu ce turație,
avans și plonjare taie (de pildă „Turația, avansul și plonjarea: ale lucrării (18000 rot/min, 1000 și 300 mm/min)”). Desfăcut cu
un clic, are câmpurile **Turația** (rot/min, un număr întreg), **Avansul** și **Plonjarea** (mm/min). Un câmp gol ia valoarea cu
care taie orice freză fără valorile ei (18000 rot/min, 1000 și 300 mm/min), arătată în el fără punct între mii, deci o poți
scrie cum o vezi; cu toate trei goale, programul e cel de dinainte. Vitezele se scriu fără punct sau virgulă între mii:
„18.000” sau „18,000” e o greșeală pe câmp, cu ambele citiri în motiv („Turația: nu se știe dacă „18.000” înseamnă mii sau
zecimale. Scrie 18000 sau 18, după cum ai vrut.”); „1,5” sau „1.5” rămân 1,5. O valoare cu exact trei zecimale, venită din
proiect sau din bibliotecă („98,425” mm/min, un avans din inch), se arată „98,4250”: neatinsă, rămâne bună. O turație sub o zecime din turația maximă a mașinii (`$30` din setările lipite sub **Setările
mașinii**), sau sub 1000 rot/min fără ele, cere bifa **Turația e cea pe care o vreau** lângă **Exportă**: o freză care se
învârte prea încet se poate rupe în lemn, dar pe un controler cu turația ca scară (`$30=1000`) o valoare mică e bună. Cu una scrisă, **Exportă** le scrie pe toate trei în proiect, pe freza operației, și
programul taie cu ele: axul pornește cu turația ei, iar tăieturile și coborârile merg cu avansul și plonjarea ei. O freză
montată (un T) are o singură turație: două operații cu același T și turații diferite sunt refuzate. O freză din bibliotecă își
are valorile ei, deci câmpurile apar doar după **Scrisă de mână**. Cu valori scrise, lista spune „Scrisă de mână (ca „…”)”
doar când o freză din bibliotecă are, pe lângă diametru și formă, și aceleași valori.

Frezele în plus ale unei operații au și ele lista lor **Din frezele mele**, doar cu frezele plate: freza fundului plat (la
V-carve și la incrustația în V), fiecare freză de rest (doar cele mai mici decât freza dinainte), prima freză a dopului cu
pereți drepți și freza decupării benzii. Aleasă, freza își pune numărul T (după aceeași regulă, printre toate frezele
ferestrei), diametrul și pasul lateral; **Exportă** o scrie cu valorile ei de lucru. Un diametru schimbat de mână o face
**Scrisă de mână** doar pe freza aceea.

Proiectul ține o copie a fiecărei freze alese din bibliotecă. Dacă freza se schimbă apoi în **Frezele mele**, rândul spune ce
s-a schimbat (de pildă „În bibliotecă, „Plată Ø6” are acum avansul 1400 (aici 1000).”), cu **Ia valorile noi** pentru freza
aceea și, dacă și alte freze ale ferestrei vin din ea, **Pe toate (N)**; numărul T și pașii rămân, iar **Exportă** scrie valorile
noi. O freză ștearsă din bibliotecă rămâne în proiect, cu nota „nu mai e în bibliotecă” și cu **Pune-o înapoi în bibliotecă**:
freza intră la loc în **Frezele mele** din copia proiectului (numele, numărul T, diametrul, forma, valorile de lucru, tăișul și
pașii operației; numărul de tăișuri, nota și grupul nu le mai știe), iar cu contul deschis pleacă și în cont. Dacă numele ei e
luat între timp de altă freză, intră cu un nume liber (de pildă „Plată Ø12 (2)”), pe care îl iau și operațiile cu aceeași copie;
**Exportă** îl scrie. O freză profilată (rotunjire, ogee, ogee roman, panou ridicat) intră la loc ca freză **Desenată**, cu
silueta din proiect: proiectul îi știe punctele, nu felul și valorile profilului. Punctele se țin la 0,0001 mm, iar rândul rămâne
cu silueta lui, deci programul nu se schimbă; freza pusă înapoi și copia din proiect sunt aceeași freză, pe același T. O
freză scrisă de mână, la fel cu una din bibliotecă (același diametru, aceeași formă), apare ca **Scrisă
de mână (ca „…”)**, fără să schimbe nimic în proiect.

**Ordinea tăierii** stă în listă, deasupra operațiilor. Operațiile apar în ordinea în care se taie, cu locul lor în stânga (fișa
spune „locul N din M”):
- **Automată** (implicit): interioarele întâi, apoi liniile, la urmă exterioarele și despărțirile foii; în fiecare, grupate pe
  freză. O latură sau o freză schimbată în fereastră reface ordinea la export;
- **A mea**: se taie de sus în jos. Muți o operație trăgând de mânerul ei (cele șase puncte) sau cu săgețile **↑** / **↓**. Lista
  pornește din ordinea automată, iar **Înapoi la ordinea automată** o readuce. Ordinea se scrie în proiect la **Exportă**:
  fereastra redeschisă o arată, iar traseul, timpul, animația și vederea 3D o urmează. O operație nouă (o formă desenată, un
  import, un text) vine la capăt. Schimbările de freză urmează ordinea ta, deci pot fi mai multe decât în cea automată.

V-carve-urile aceleiași piese, cu aceleași valori (freza, adâncimea, pasul, sensul, fundul plat), se sapă ca o singură
regiune: în listă, operația de după prima arată **cu N**, adică se sapă odată cu locul N. Buzunarele nu se unesc: fiecare se taie la
locul lui. Dacă în ordinea ta exteriorul unei piese vine înaintea altei operații a ei sau a unei forme din interiorul ei (un
cerc desenat în dreptunghi), sau o despărțire a foii înaintea altei operații, piesa se poate desprinde înainte să fie gata:
fereastra numește operațiile, iar **Exportă** cere bifa **Taie în ordinea mea**. Riscul numește fiecare operație pusă în pericol
(„înaintea rândurilor 2 și 3”). Bifa e a riscurilor pe care le-ai văzut: orice mutare o șterge, la fel un risc nou (de pildă o
latură trecută pe exterior după ce ai bifat) sau încă o operație pusă în pericol de același exterior (un cerc trecut de pe
exterior pe interior); o schimbare care nu atinge riscurile (adâncimea) o lasă.

Butonul **Exportă** descarcă fișierul și arată câte linii are și amprenta lui SHA-256 (cu ea verifici că pe mașină ajunge
exact fișierul ăsta). Cât se calculează programul, fereastra spune „Se calculează programul…”, **Exportă** e oprit, iar
rezultatul exportului de dinainte nu mai stă la vedere; o valoare schimbată în timpul calculului îl oprește, iar fereastra spune
„Exportul s-a oprit la schimbare; apasă din nou Exportă.”: până atunci nu se descarcă nimic. Dacă freza ar ieși din foaie, fereastra spune cu cât și unde, iar exportul cere confirmarea ta că acolo
nu e nimic în cale (cleme, șuruburi); confirmarea se scrie în antetul programului. După un export pe care îl trimite
senderul aplicației (familia GRBL), **Deschide în Mașina** închide fereastra și încarcă programul în [Mașina](#masina), fără
să-l pornească. Cu mai multe foi, butonul spune foaia al cărei program îl încarcă („Deschide în Mașina: Foaia 2”), la fel
**Trimite la mașină** („Trimite la mașină: Foaia 2”).

**Coada, mandrina sau motorul care ar atinge lemnul.** O freză care are în proiect lungimea liberă (cât iese din
mandrină, din [Frezele mele](#freze)) e judecată la export cu mandrina și motorul din [Setări › Mandrina și motorul](#setari):
unde coada, mandrina sau motorul ar intra în lemnul rămas, exportul se oprește. Fereastra arată fiecare atingere: operația,
ce ar atinge (coada, mandrina sau motorul), freza T, cu câți milimetri e prea jos și unde ar atinge prima dată, cu „Du-mă la
…” la operația ei. Sub listă, **Ce ar ajunge**: pe fiecare freză atinsă, cu câți milimetri s-o scoți în plus din mandrină
(pentru mandrină și motor) sau cât de lung ar trebui tăișul (pentru coadă), rotunjit în sus la o zecime, pe lemnul din
proiect. Freza care iese mai mult din mandrină, o adâncime mai mică sau o mandrină măsurată din nou o rezolvă. Pe o
tăietură 2D, bifa **Exportă oricum** lasă exportul să treacă (programul nu se schimbă, octet cu octet); pe un relief sau un
model 3D, nu: acolo lemnul atins e chiar cel din desen. În locul ei, pe relief și pe model, **Ocolește (lasă lemn)** ridică
finisarea și degroșarea exact cât lipsește, doar unde ar atinge, apoi judecă din nou programul ridicat și îl scrie: acolo
rămâne lemn deasupra modelului, cel mult cât ridicarea, iar o trecere de după o ridicare nu coboară cu mai mult decât pasul
pe lemnul lăsat. Antetul programului spune ocolirea („(ocolire: 3 locuri, cel mult 6.000 mm)”), iar în Rezultat, **Locurile
ocolite** arată fiecare loc (operația, freza, ce atingea, cât urcă, unde și pe cât drum), cu „Du-mă la …”. Dacă pe aceeași
foaie rămân și atingeri pe 2D, fereastra le arată după ocolire și trec cu **Exportă oricum**. Cât documentul rămâne cel
exportat, **Tăiat** din vederea 3D simulează chiar programul ocolit și spune că lemnul lăsat se vede, iar raportul foilor pune
pe foaia aceea o **Atenție** cu locurile și ridicarea cea mai mare. Tot pe un relief sau un model, cu lungimea liberă și tăișul știute, refuzul
tăișului (tăietura mai adâncă decât tăișul) nu mai apare: coada e judecată exact, pe lemnul rămas, deci un relief adânc cu pereții
în pantă se taie și cu o freză mai scurtă decât adâncimea, dacă nimic n-atinge. O freză fără lungimea liberă nu e judecată.

**Piesele care se desprind.** La fiecare export, aplicația urmărește programul până la fața de jos a foii: unde trece freza
prin toată foaia și ce lemn rămâne pe fund, legat de marginea foii. O piesă tăiată pe dinafară cu urechi, la care nu mai
ajunge niciun pic de lemn legat (de obicei fiindcă tăieturile pieselor vecine se unesc, iar urechile ei dau în gol), s-ar
desprinde cât freza încă taie lângă ea. Exportul o spune printre avertismente, cu valorile plăcuței sau numele piesei și
locul ei pe foaie („lângă X 70, Y 119”); cu **Toate foile**, pe fiecare foaie. Programul se descarcă oricum: e un
avertisment, nu un refuz. Proba e a programului, deci prinde orice așezare, și pe cea mutată de mână.

**Urechile alese pe desen.** La urechile unei operații, **Locurile: la distanțe egale / alese pe desen**. Cu
**alese pe desen**, câmpul „Câte, pe buclă” se oprește (numărul e câte ai pus), iar **Alege pe desen…** ascunde fereastra și
pune pânza în modul urechilor operației: conturul ei apare pe fiecare copie a piesei de pe foaie, cu urechile alese ca puncte
mici. Un clic pe contur pune o ureche, pe cel mai apropiat punct al lui; un clic pe o ureche o scoate; trasă, urechea alunecă
pe contur. Două urechi nu se apropie sub lungimea lor împărțită la 0,9, între centre (banda de sus spune de ce). Locurile se
țin pe piesă, deci toate copiile le au, cu rotirea lor. **Gata** (sau Enter) le scrie, într-un singur pas (Ctrl+Z îl scoate),
și aduce fereastra înapoi, cu tot ce scriseseși în ea; **Renunță** (sau Escape) lasă urechile cum erau. La export, fiecare
ureche aleasă cade pe cel mai apropiat punct al drumului frezei, iar bucla pornește din mijlocul celui mai lung gol dintre
urechi (cu intrări, intrarea se alege în afara urechilor), ca freza să nu intre în lemn pe o ureche. Două urechi prea apropiate
pe drumul frezei, sau una pe o buclă prea scurtă, opresc exportul, cu locul. Un element fără nicio ureche aleasă se taie fără
urechi. Cu **Arată traseul**, urechile alese apar ca puncte pe contur. Așa le pui spre marginea foii sau spre o fâșie lată,
acolo unde țin, ori le ocolești pe o latură unde ar strica piesa.

**Urechile unde țin.** A treia alegere a locurilor, **unde ține**, le lasă aplicației, la fiecare export și pe fiecare copie
(două copii ale aceleiași piese au vecini diferiți). Aplicația taie întâi programul cu aceste operații fără urechi și se uită
la fundul foii: unde e lemn legat de marginea ei. Un loc e bun când toată urechea, dusă cât freza dincolo de tăietură, cade pe
lemnul acesta (pe un profil pe dinăuntru, pe lemnul piesei: urechea ține miezul de piesă). Apoi pune câte cere „Câte, pe
buclă”, cât mai departe una de alta; cu lemn de jur împrejur, ies chiar cele de la distanțe egale, octet cu octet. Dacă nu
încap toate, le pune pe cele găsite și spune pe ce piese; o piesă fără niciun loc rămâne printre cele care se desprind (de
obicei, una înconjurată de vecine prea apropiate). Pe linie nu merge: freza n-are o parte de deșeu. Cu **Arată traseul**,
urechile puse de aplicație apar pe drumul frezei, ca inele mici. Lângă avertismentul pieselor care se desprind, **Pune urechile
unde țin** trece pe „unde ține” operațiile lor din fereastră; apoi exporți din nou.

**Urechile pe laturi.** Trei reguli simple, pentru plăcuțe și dreptunghiuri: **pe laturile lungi**, **pe laturile scurte** și
**la mijlocul laturilor**. Laturile sunt bucățile drepte ale drumului frezei pe care încape o ureche (lungimea urechii împărțită
la 0,9); colțurile rotunjite, arcele și teșiturile mici nu sunt laturi. „Lungi” înseamnă laturile cele mai lungi (și cele cu cel
mult 1 % mai scurte), „scurte”, cele mai scurte. Numărul din „Câte, pe buclă” se împarte pe laturile regulii, la distanțe egale
pe fiecare: două urechi pe laturile lungi ale unui dreptunghi stau la mijlocul lor, patru, la un sfert și la trei sferturi din
latură; pe un pătrat, două urechi stau pe laturi opuse. Dacă nu încap toate, le pune pe cele care încap, iar exportul spune
câte. **La mijlocul laturilor** pune câte o ureche la mijlocul fiecărei laturi, oricare ar fi numărul (câmpul lui se oprește).
Pe un contur fără laturi drepte (un cerc), urechile rămân la distanțe egale. Pe plăcuțele așezate în rânduri și coloane,
urechile de la mijlocul laturilor cad față în față cu ale vecinelor: și când tăieturile vecine se unesc, plăcuțele se țin una
de alta prin ele. Cu **Arată traseul**, urechile puse după regulă apar pe drumul frezei, ca inele mici.

**Toate foile.** Cu mai multe [foi](#foile), fereastra întreabă **Ce exporți: Foaia activă / Toate foile (N)**. Dacă foaia
activă n-are nimic de tăiat, iar alte foi au, **Exportă** din bară merge oricum și deschide fereastra pe **Toate foile**:
fereastra spune că foaia activă e goală și că Mașina nu primește niciun program (nici **Trimite la mașină** nu trimite altă
foaie); pe **Foaia activă**, **Exportă** e oprit, cu motivul. **Toate
foile** face câte un program pe foaie, fiecare exact cel pe care l-ai exporta din foaia lui singură, și le descarcă într-o
arhivă `.zip` (`cncvs2-stanga-jos-foile.zip`), cu foaia în numele fiecărui fișier (`cncvs2-stanga-jos-foaia-2.nc`); pe
RichAuto, `CNCVS2.ZIP`, cu fiecare foaie în dosarul ei (`F2/CNCVS2.NC`). Foile identice (aceleași piese în aceleași locuri,
cu aceleași operații, ca după „Duplică foaia cu aceleași piese”) ies o dată, cu ×N în nume (`…-foaia-1-x3.nc`: se taie de
trei ori), iar o foaie fără nimic de tăiat nu intră. Cu **Toate foile**, lista și fișele arată operațiile fiecărei foi, sub
numele ei, și le poți schimba de aici: **Exportă** le scrie pe toate. O piesă pusă pe mai multe foi (o copie legată, plăcuțele
din CSV) are aceleași operații pe toate: fișa ei stă o singură dată, la prima foaie pe care e pusă, iar rândul ei stă pe fiecare
foaie, la locul lui, cu „fișa pe Foaia 1” (un clic pe el duce la fișă); capul foii spune „Cu N operații ale pieselor de pe Foaia
1, marcate în listă”. Numerele ordinii pornesc de la 1 pe fiecare foaie, iar în **A mea** un rând se mută doar în foaia lui
(fiecare foaie e un program al ei). Pe fiecare foaie se taie chiar ordinea arătată, cu piesele comune la locul lor, iar riscul
foii (un exterior înaintea unei operații din el) se socotește pe ea, cu formele ei: un dreptunghi comun mutat înaintea cercului
desenat în el doar pe Foaia 2 e un risc al Foii 2. Ordinea unei piese e una singură, pe toate foile ei: dacă pui două piese
comune într-o ordine pe o foaie și în cea opusă pe alta, foaia care nu se poate tăia așa spune „Nu se poate tăia în ordinea
arătată”, iar **Exportă** cere bifa; riscul spune și ordinea în care se taie de fapt (rândurile foii, de exemplu „2, 1, 3”).
Aplicația taie atunci în ordinea care strică cele mai puține foi, iar la egalitate în ordinea foii de mai sus (prima foaie);
pune-le în aceeași ordine. **A mea** pornește din ordinea în care se pot tăia toate foile: unde ordinea automată pune piesele
comune altfel pe două foi, una dintre ele le arată mutate, cum se taie, fără niciun conflict cât timp nu muți nimic. Rândurile
pornesc din ordinea de la deschidere: o freză schimbată în fereastră nu le regrupează. Urechile unei piese comune se judecă pe grosimea fiecărei foi
a ei: dacă nu încap pe una, greșeala spune foaia. O greșeală pe altă foaie oprește doar **Toate foile**. Ordinea **A mea** a foii
active trece în **Toate foile** și înapoi: ce ai mutat pe ea se taie și în arhivă, iar o mutare pe altă foaie n-o atinge (rămâne
pe **Automată**, dacă era). Cu **Foaia activă**, fereastra arată, ca înainte, doar foaia activă. După export, fereastra arată foile, fișierele și timpul fiecăreia,
apoi timpul tuturor, iar sub **Timpul** rezumatul fiecărei foi (al foii active, deschis); simularea e a foii active. O foaie din care iese
freza (alta decât cea activă, a cărei confirmare o dai aici) se exportă singură, cu confirmarea ei. **Deschide în Mașina**
(și **Trimite la mașină**) încarcă programul foii active, chiar fișierul din arhivă, cu numele lui de acolo
(`cncvs2-stanga-jos-foaia-2.nc`; o foaie identică cu una de dinainte primește fișierul aceleia, `…-foaia-1-x2.nc`, cu aceeași
amprentă ca pe fișa de lucru): butonul și Mașina spun foaia. Plăcuțele din care iese textul sunt, aici, ale tuturor foilor: dacă ai ales confirmarea în
**Din CSV…**, **Exportă** așteaptă bifa.

**Rezumatul jobului** arată timpul estimat, pe operații și pe scule, pe orice post: programul e citit cum îl scrie
controlerul (pe RichAuto, care nu primește pauza în program, se socotesc cele 3 s cât axul își ia turația, din setarea
controlerului). Pentru timpii mașinii tale, lipește la „Setările
mașinii” răspunsul controlerului la `$$` (din consola senderului); programul nu se schimbă. Cu setările GRBL din fabrică, un
avans peste viteza lor maximă se spune ca notă; cu `$$`-ul tău lipit, ca avertisment: atunci e chiar mașina ta.

După descărcare, fereastra **simulează** programul: harta adâncimilor pe foaie, materialul scos, cea mai adâncă tăietură și
dacă freza trece prin foaie. Pentru placa văzută în 3D, vezi [Vederea 3D](#vedere-3d).

## Raportul foilor și lista de tăiere
%% capitol: raport
%% acopera: export.raport

**Raportul foilor și lista de tăiere** se deschide din fereastra [exportului](#export), cu **Raportul foilor…**, sau din
paleta de comenzi (Ctrl+K). Arată tot proiectul, nu doar foaia activă.

Pe fiecare foaie: previzualizarea (formele, colorate pe operații, ca la [exportul vectorilor](#vectori)), materialul, mărimea
foii, cât din ea folosesc piesele (aria cutiilor lor față de a foii) și operațiile (felul, freza, adâncimea cu trecerile,
urechile). Apoi piesele: numele (pentru o piesă fără nume, felul formei), câte sunt, mărimea, rotirile și valorile din CSV
ale [plăcuțelor](#piese-legate). Foile identice (aceleași piese, în aceleași locuri, cu aceleași operații) se spun o dată, cu
×N, ca la export. La capăt, **Totalurile pe piesă** (câte în tot proiectul, cu materialul și foile pe care stau) și **Foile,
pe material** (câte foi de fiecare mărime și material: ce cumperi).

**Mărimea pieselor:** **tăiată** (implicit) e cutia conturului care decupează piesa din placă (profilul exterior prin toată
grosimea foii), în axele piesei: rotirea ei pe foaie n-o schimbă. O piesă fără un astfel de profil primește mărimea
desenului, marcată „(desen)”. Cu **desen**, toate primesc cutia întregului lor desen. Z0 și colțul de origine sunt ale
exportului: cele alese în fereastra lui, când raportul vine de acolo.

**Cu cotele (N)** apare când o foaie a raportului are [cote](#cote). Bifată, fiecare foaie cu cote le arată pe desenul ei,
cu culoarea și cifrele din [Setări](#setari) › Cotele › Exportul, iar desenul ia tot rândul, deasupra datelor foii. Cifrele, săgețile și
golurile se măresc cât să se citească (cel puțin a 60-a parte din latura mare a foii); linia fiecărei cote rămâne unde ai
pus-o. O cotă care iese din foaie lărgește desenul, ca să nu se taie. Foile identice arată cotele primei. Bifa pornește după
Setări › Cotele › Raportul foilor (implicit oprită); CSV-ul n-are cote (e lista de tăiere), iar **Tipărește** ia desenele
așa cum le vezi.

**Cu notele operațiilor (N)** apare când o foaie are piese cu operații sau găuri; N numără notele și grupurile de găuri.
Bifată, desenul fiecărei foi scrie deasupra fiecărei piese ce îi face mașina („Exterior 3 mm”, „V-carve prin”) și, lângă
cel mai de sus cerc al fiecărui grup, găurile numărate („4× Ø8 prin”), ca pe pânză, cu culoarea cotelor din export și la
mărimea cifrelor raportului. Bifa pornește după Setări › Cotele › Raportul foilor (implicit oprită).

**Descarcă CSV** scrie lista în `cncvs2-lista-de-taiere.csv`, în UTF-8, cu trei tabele unul sub altul: foile (un rând pe
piesă, cu foaia, de câte ori se taie și cât e folosită), totalurile pe piesă și foile pe material. **CSV cu `;`**
(implicit) are virgula zecimală, ca Excel în română să-l deschidă direct; cu **`,`**, punctul, pentru Excel în engleză.
**Tipărește** deschide tipărirea browserului (și „Salvează ca PDF”), doar cu raportul, pe oricâte pagini.

## Exportul vectorilor
%% capitol: vectori

**Exportă** (în bara de sus) deschide fereastra exportului; acolo, sus, alegi **DXF**, **SVG**, **PDF** sau **EPS** în loc
de G-code, iar fereastra arată doar ce ține de vectori. **Exportă** scrie atunci foaia activă ca fișier de desen, pentru alte
programe (ArtCAM, Inkscape, Illustrator / Corel, AutoCAD / LibreCAD) sau pentru laser:
- **DXF** (R2007), **SVG**, **PDF** sau **EPS**;
- în mm, la scara 1:1, din colțul stânga-jos al foii (în SVG, foaia are mărimea ei în mm);
- **cercurile, arcele și curbele rămân ce sunt**: cercul e cerc (CIRCLE), liniile și arcele unei forme sunt o polilinie cu
  arce, curbele sunt curbe (SPLINE în DXF, `C` în SVG), fără puncte aproximate. PDF-ul și EPS-ul n-au arce: acolo cercurile
  și arcele ies din câteva curbe, la cel mult 0,001 mm de ele (cercul R50 din 7);
- **un strat pe rol**, după prima operație care taie forma: EXTERIOR, INTERIOR, PE_LINIE, PE_O_PARTE (o cale tăiată pe
  stânga sau pe dreapta), BUZUNAR, GAURIRE și FARA_OPERATIE, fiecare cu culoarea lui; scrise doar straturile folosite. În PDF
  sunt straturi PDF (le vezi și le ascunzi în cititor); EPS-ul n-are straturi, deci rolul rămâne doar în culoare;
- **Cu conturul foii** adaugă dreptunghiul foii, pe stratul FOAIE;
- **Cu cotele (N)**, pe o foaie cu cote, le adaugă pe un strat al lor (COTE, sau numele din **Setări** › Cotele › Exportul,
  cu culoarea de acolo): liniile de cotă și de extensie, arcele unghiurilor (arce adevărate în DXF și SVG), capetele (săgețile
  pline sunt triunghiuri umplute, punctele discuri) și cifrele, ca trăsăturile fontului cu o singură linie al aplicației, deci
  arată la fel în orice program, fără fonturi. Bifa pornește cum spun Setările (implicit oprită: vectorii pentru laser sau
  pentru alt CAM rămân doar formele); sub ea, fraza spune stratul și felul cotelor, cu legătura **Setările cotelor**. Cotele
  nu intră niciodată în G-code.
  - **În DXF**, după **Cotele în DXF** din Setări: implicit, fiecare cotă e o **cotă** (entitatea DIMENSION, cu stilul
    CNCVS2: înălțimea cifrei, capetele, golurile, zecimalele și separatorul din Setări), iar desenul ei, cum îl vezi în
    aplicație, stă într-un bloc al ei: AutoCAD și LibreCAD o citesc ca cotă (o mută, o redesenează), un program care știe doar
    blocurile o desenează. Cifra e scrisă în cotă, deci arată la fel, dar nu se schimbă singură când muți punctele în alt
    program (scrie acolo `<>` în locul ei, ca să fie măsurată). Cu **Linii și cifre**, desenul iese direct, fără cote.
  - **Cifrele ca text** (**Cifrele: Text** în Setări): în DXF ca MTEXT, în SVG ca text, în PDF și EPS cu Helvetica (fără
    font în fișier); se pot edita în alt program, dar se desenează cu fontul lui. Locul cifrei e cel al trăsăturilor, iar
    Helvetica e cu vreo 30 % mai lată, deci o cifră în linie atinge mai ușor capetele liniei. În PDF și EPS, literele românești
    (ă, â, î, ș, ț și majusculele lor) se scriu cu glifele lui Helvetica, iar un semn pe care Helvetica nu-l are se scrie „?”
    și se spune după export; minutul și secunda (′ ″) se scriu ' și ".
- **Cu notele operațiilor (N)**, pe o foaie cu piese cu operații sau cu găuri, adaugă pe stratul cotelor (același nume și
  aceeași culoare) aceleași note ca [raportul foilor](#raport): deasupra fiecărei piese ce i se face („Exterior 3 mm”), iar la
  găurile numărate textul cu săgeata lor („2× Ø8 prin”). Notele ies ca text, în limba aplicației, la înălțimea cifrelor
  cotelor: MTEXT în DXF, text în SVG, Helvetica în PDF și EPS, cu literele românești. Cu **Notele: Trăsături** (Setări ›
  Cotele › Exportul), ies în schimb ca trăsăturile fontului cu o singură linie al cifrelor: aceleași în orice program, fără
  fonturi, și se pot grava; nu se mai pot edita ca text. Bifa pornește cum spun **Setările** › Cotele › Exportul (implicit
  oprită); oprită, fișierul e cel de dinainte. Notele nu intră niciodată în G-code.

**Exportă** descarcă fișierul și spune câte entități și câte straturi are (cu cotele, și câte cote; notele intră în
entități). O formă cu și linii, și
curbe iese în bucăți legate cap la cap (o polilinie, apoi o curbă).

### Laserul

Cartonașul **Laser** scrie foaia activă pentru programul unui laser: un fișier de vectori, nu un program. Aplicația nu
vorbește cu laserul și nu scrie puterea în fișier. Formele sunt aceleași forme exacte ca la vectori, pe linia desenului
(decalajul fasciculului e setarea stratului în programul laserului).
- **Programul laserului** alege cum arată fișierul: formatul, culoarea și numele fiecărui strat, grosimea liniei, un fișier
  sau câte unul pe strat și gravarea ca linie sau umplută. Rândul de sub listă le spune pe scurt, iar nota de sub el spune
  ce citește programul și ce e de verificat pe al tău:
  - **LightBurn** (implicit): SVG, linia de 0,1 mm, un fișier;
  - **RDWorks (Ruida)**: DXF, cu culoarea exactă a fiecărui strat;
  - **LaserGRBL**: o arhivă `.zip` cu câte un fișier pe strat (`1-GRAVARE.svg`, `2-MARCARE.svg`, `3-TAIERE.svg`, doar
    straturile cu forme), de pornit pe rând: el nu desparte straturile după culoare;
  - **xTool Creative Space**: SVG, câte un strat pe culoare;
  - **Glowforge**: SVG, cu gravarea umplută (fiecare operație ca o suprafață, fără insulele ei), fiindcă Glowforge gravează
    umplerea; două operații care se suprapun rămân suprafețe separate, deci locul comun se gravează, nu iese gol;
  - **Driver de imprimare (Epilog, Trotec, Universal)**: PDF, cu liniile „hairline” (0,001″) și gravarea umplută; îl
    deschizi în programul de desen și îl „tipărești” spre laser;
  - **SVG general (Inkscape, Illustrator, CorelDraw)**: SVG, cu straturile ca grupuri Inkscape;
  - **Personalizat**: reglezi tu **Formatul** (SVG, DXF, PDF), **Fișierele**, **Gravarea** (ca linie sau umplută; DXF-ul doar
    ca linie), **Grosimea liniei (mm)** și, în tabelul straturilor, culoarea și numele fiecărui strat în fișier. O valoare
    greșită se spune lângă câmp și oprește **Exportă**: culoarea e `#rrggbb`, numele are 1–31 de litere, cifre, `_` sau `-`,
    două straturi nu pot avea aceeași culoare sau același nume, numele `FELIA-` urmat de cifre e al feliilor pe Z, grosimea e
    între 0,001 și 1 mm.
  Programul ales și Personalizatul rămân în acest browser, pentru toate proiectele; nu intră în proiect.
- **Straturile laserului**, fiecare cu culoarea și numele din profilul programului (implicit, culorile pure): **Tăiere** (roșu, taie prin
  material), **Marcare** (albastru, o linie arsă, fără să taie) și **Gravare** (negru, umple suprafața dinăuntru). Tabelul
  spune câte forme are fiecare. În fișier vin în ordinea asta: gravarea, marcarea, apoi tăierea, iar la tăiere contururile
  dinăuntru înaintea celor de afară (ce cade dintr-o piesă se taie întâi; și o fantă care intră din margine).
- **Pe ce strat merge fiecare fel de formă**, după operația ei: profilul **prin foaie** (adâncimea cel puțin grosimea foii)
  taie, unul **mai puțin adânc** marchează; buzunarul prin foaie (o gaură) taie, unul mai puțin adânc gravează; V-carve-ul,
  teșirea și textura gravează. Lista de lângă fiecare fel îl mută pe alt strat sau îl scoate (**Nu iese**), **doar pentru
  acest export**: proiectul nu se schimbă. **Înapoi la straturile implicite** le pune la loc. Găurirea și formele fără operație
  nu ies; relieful și modelul 3D ies doar ca felii pe Z (mai jos).
- **Feliile pe Z** (doar cu un relief sau un model 3D care are o finisare sau o degroșare): laserul nu sapă în adâncime, deci
  relieful se gravează în felii, ca niște curbe de nivel. Adâncimea fiecărui punct e cea pe care o taie CNC-ul (planul zero
  al operației, cel mult adâncimea ei); cu **Pasul pe Z (mm)** (implicit 0,5), felia k e locul unde adâncimea e cel puțin
  (k − ½) × pasul, deci un punct adânc de 2 mm, cu pasul 0,5, e gravat de patru ori, iar abaterea e cel mult jumătate de pas.
  Rândul de sub pas spune câte felii ies. Fiecare felie are stratul ei (**FELIA-01**, **FELIA-02**…), cu o culoare a ei,
  gravat ca stratul gravării (umplut în Glowforge și în Driver de imprimare, ca linie în rest). În fișier, feliile vin chiar
  după gravare, înaintea marcării și a tăierii: tăierea rămâne ultima, ca piesa să nu cadă înainte să fie gravată. În programul
  laserului reglezi gravarea fiecărui strat să ardă cât pasul. Fiecare felie are o culoare a ei, deci peste 27 de felii (mai
  puține, dacă un Personalizat ia o culoare a feliilor) nu încap într-un fișier: vine o arhivă, câte un fișier pe strat,
  numerotate în ordinea în care se taie (`1-GRAVARE.svg`, `2-FELIA-01.svg`…, tăierea ultima), ca la LaserGRBL.
  Dacă relieful sau modelul nu sunt în acest browser, fereastra spune care și **Exportă** e oprit: deschide proiectul unde au
  fost făcute. Pasul e al exportului, nu intră în proiect.
- **Puterea, viteza și trecerile** le pui o dată în programul laserului (de pildă în biblioteca lui de materiale), pe
  culoarea fiecărui strat.
- **Gravarea umplută în LightBurn:** profilul LightBurn scrie fiecare formă a gravării ca o linie, iar umplerea o alegi tu pe
  stratul gravării. LightBurn vede formele, nu operațiile din care vin. O insulă a unui buzunar (pe CNC rămâne neatinsă) și o
  formă gravată în același buzunar (un V-carve, pe CNC săpat mai adânc) sunt pentru el la fel: două contururi închise, pe
  același strat, unul în altul. Ies deci la fel, ori amândouă goale, ori amândouă gravate, oricum ai regla stratul. Ce se
  știe:
  - **Fill All Shapes at Once** (implicit) lasă gol unde două forme ale stratului se suprapun. Dă ce taie CNC-ul când
    gravarea are insule (literele unui text, un buzunar cu insulă), dar nicio formă gravată peste alta.
  - **Fill Shapes Individually** umple fiecare formă singură. E pentru forme care se suprapun doar în parte (două buzunare
    care se ating); ce face cu o formă cuprinsă întreagă în alta e încă de verificat.
  - Când gravarea are și insule, și forme gravate una peste alta, rezultatul de pe CNC îl dau azi doar programele care
    primesc umplerea gata făcută, pe fiecare operație: **Glowforge** și **Driver de imprimare** (PDF).

**Exportă** descarcă fișierul (`cncvs2-laser-foaia-N.svg`, `.dxf`, `.pdf` sau `.zip`) și spune câte entități are și pe câte straturi. O formă
făcută din curbe și linii poate ieși în mai multe entități, deci numărul poate trece de cel din tabel.

## Mașina
%% capitol: masina
%% acopera: vedere.masina, masina.conecteaza-usb, masina.conecteaza-wifi, masina.porneste, masina.pauza, masina.opreste

Fila **Mașina** din meniul aplicației deschide fereastra mașinii, pe tot ecranul, sub meniu: ea trimite programul la mașină,
prin cablul USB sau prin WiFi, și îi arată starea. Pe un ecran lat stă pe trei coloane: mașina (conexiunea, starea și poziția,
cu cifre mari, poziționarea), lucrarea (faza cu butoanele ei și programul) și consola (comanda și jurnalul). Pe un laptop,
consola coboară dedesubt; pe telefon, totul stă pe o coloană, în ordinea urgenței.

- **Desenul rămâne la un clic.** Fila **Proiectare** te întoarce la desen oricând, iar lucrarea continuă. Cât ești în Mașina,
  tastele desenului (Delete, Ctrl+Z, săgețile, uneltele) nu ating desenul acoperit; `Ctrl+K` merge, iar o comandă a desenului
  aleasă din paletă te duce întâi în Proiectare. `F1` deschide capitolul ăsta. **Escape** închide doar ce e deschis
  (alegerea WiFi, o confirmare): nu schimbă fereastra și nu trimite nimic la mașină.
- **Indicatorul lucrării** stă în meniul aplicației, după prima deschidere a Mașinii, și se vede din orice fereastră: „Mașina
  conectată”, „Rulează 42 %” (verde, cu **Pauză** alături), „Pauză 42 %” (portocaliu, cu **Reia**), „Oprită la M6”, „Oprită la
  linia …” sau „Oprită pe o eroare” (portocaliu), „Alarmă” sau „Lucrare întreruptă” (roșu), „Lucrare gata”. Un clic pe el
  deschide Mașina. Cât mașina se mișcă (o lucrare, un jog, homing-ul, o palpare, axul pornit), lângă el stă și **Oprește**,
  roșu, în orice fereastră (Proiectarea, Imprimanta, fereastra unei extensii): aceeași oprire ca în fereastra Mașina (resetul;
  poziția se pierde, dar mișcarea se oprește pe loc). Cu mașina oprită nu se vede. Pe telefon, cât e acolo, filele rămân doar
  cu iconița, ca Pauză și Oprește să încapă. Cât rulează lucrarea, titlul filei browserului începe cu procentul.
- **Cu o lucrare pornită**, închiderea sau reîncărcarea paginii cere întâi confirmarea browserului: legătura s-ar tăia, iar
  lucrarea s-ar opri la mijloc. Tot atunci, „Versiune nouă gata” arată **Reîncarcă după lucrare**, dezactivat, până se termină.

- **Conectează (USB)** te lasă să alegi portul mașinii (GRBL, 115 200 baud). Merge doar în Chrome sau Edge pe un calculator
  (Web Serial); altfel, panoul spune asta. Pe instanța de test mai e și **Mașină simulată**: un controler GRBL simulat, ca să
  încerci panoul fără CNC, cu **Viteza** 1×, 10× sau 100×. **Deconectează** închide portul. O legătură pierdută cât mașina
  putea încă să se miște (o lucrare, o comandă în drum, axul pornit) ține cererile extensiilor în bandă (de acolo pleacă doar
  la clicul tău) până o reconectezi cu mașina oprită, ori până apeși **Mașina s-a oprit**, după ce o vezi oprită. Reconectată,
  mașina spune singură că s-a oprit printr-un raport Idle cu axul oprit (axul îl spune raportul sau, pentru controlerele care
  nu-l trimit, starea citită la legare); până atunci, panoul spune de ce așteaptă (raportul și axul) și ce poți face:
  **Oprește** (resetul) o oprește și o face să-și spună axul. Nu apăsa **Continuă** în Hold sau la ușă: după o reconectare,
  Continuă reia restul lucrării întrerupte, din bufferul mașinii. Ieșirea care merge mereu: **Deconectează**, apoi **Mașina
  s-a oprit**. **Deconectează** apăsat de tine, cu mașina oprită, nu ține nimic în bandă.
- **Conectează (WiFi)** leagă panoul de un controler din rețeaua locală, printr-un WebSocket (Chrome și Edge, de la versiunea
  147: prima dată, browserul cere voie pentru dispozitivele din rețeaua locală, iar un refuz se schimbă din setările site-ului).
  Fereastra arată conexiunile ținute în browser, fiecare cu rețeaua ei: **prin rețeaua** atelierului (după nume, de exemplu
  `esp3d.local`, cu ultimul IP ca rezervă), **direct**, prin rețeaua proprie a mașinii (podul ESP3D, la `192.168.0.1`), sau o
  adresă scrisă de mână. Alegi tu la care te legi, cu **Conectează**: fereastra nu se conectează singură. **Uită** scoate o
  conexiune din listă, iar **Renunță** închide alegerea. Dacă nu merge, panoul spune ce a încercat (numele, apoi ultimul IP) și
  ce verifici: mașina pornită, calculatorul în aceeași rețea, pagina controlerului (cu un link spre ea).
- **Caută mașina** încearcă deodată conexiunile ținute, numele obișnuite ale controlerelor (`esp3d.local`, `fluidnc.local`,
  `grblhal.local`) și rețeaua proprie a podului; controlerul se deduce din cine răspunde, iar o mașină găsită se leagă cu
  **Conectează**. **Caută în toată rețeaua**, doar la clic, încearcă fiecare adresă a rețelelor obișnuite (192.168.0.x,
  192.168.1.x, sau rețeaua ultimului IP), întâi pe portul 8282 (podul ESP3D), apoi pe 81, cu bara de progres; browserul
  încetinește încercările fără răspuns, deci durează cam un minut pe rețea și port. Se oprește la prima mașină găsită, sau cu
  **Oprește căutarea**. Unui controler i se trimite doar `?` (o cerere de stare, fără răspuns `ok`), deci nu încurcă un alt
  program care-i trimite deja o lucrare. **Înapoi** te întoarce la listă.
- **Altă adresă…** e formularul de mână: **Controlerul** (FluidNC, grblHAL sau un pod ESP3D pe un GRBL clasic, care-și aduce
  portul implicit), **Adresa** (un IP local, de exemplu `192.168.1.50`, sau un nume care se termină în `.local`) și **Portul**,
  apoi **Conectează**. Ultima adresă rămâne în formular. O adresă pe care browserul n-ar lăsa-o (un nume obișnuit, un IP din
  afara rețelei locale) se refuză înainte de conectare, cu motivul.
- **Configurează un pod nou** pune podul ESP3D în rețeaua atelierului, în trei pași, fără terminalul lui:
  1. legi calculatorul la rețeaua podului (ESP3D, cu parola din fabrică, 12345678), apoi **Verifică** (**Adresa podului** e
     implicit `192.168.0.1:8282`): podul își spune versiunea și ținta, iar drumul direct, prin rețeaua lui, rămâne ținut;
     **Continuă**;
  2. din **Rețelele văzute de pod** (cu semnalul; **Caută din nou** le recitește) alegi rețeaua atelierului, sau **Altă rețea**
     pentru una ascunsă, scrii **Parola rețelei** și o **Parolă nouă pentru rețeaua podului** (cea din fabrică e publică), apoi
     **Trimite podului**. Parolele merg doar de la browser la pod și nu se țin nicăieri;
  3. legi calculatorul înapoi la rețeaua atelierului, iar aplicația caută podul la `esp3d.local` până răspunde, apoi îl ține,
     cu rețeaua lui: **Conectează** sau **Gata**. Dacă nu apare, podul s-a întors în rețeaua lui (cu parola nouă): **Reia de la
     pasul 1**, sau caută-l în toată rețeaua.
- **Prin WiFi, legătura poate cădea.** Atunci mașina termină ce are în memorie și se oprește, iar panoul nu mai poate trimite
  Pauză sau Oprește, ca la un cablu scos. De aceea, la prima pornire a unui program prin WiFi, panoul spune asta întâi:
  **Pornește oricum** sau **Renunță**. Avertismentul revine până pornește o lucrare: un **Pornește oricum**, sau un **Pornește**
  dintr-o confirmare, care n-a pornit nimic (planul, o confirmare refuzată, mașina pusă în pauză sau cu ușa deschisă) îl arată
  din nou la **Pornește**-ul următor. Oprirea de urgență a mașinii rămâne cea fizică.
- **Starea** vine din rapoartele mașinii (de 5 ori pe secundă): Idle, Run, Hold:0 (oprită), Hold:1 (încă frânează), Alarm, și
  poziția (de lucru, când se știe; altfel a mașinii).
- **Programul**: **Ultimul export** încarcă exact fișierul ultimului Exportă G-code (amprenta SHA-256 e aceeași cu cea din
  fereastra exportului); **Fișier…** încarcă un G-code din alt program, verificat întâi. Un program se refuză, cu linia, dacă are
  caractere în afara ASCII (la GRBL, „ș” și „ț” ar schimba turația axului), capete de linie Windows (`\r`), linii de peste 70 de
  octeți, nu alege un sistem de coordonate (`G54`–`G59`) înaintea primei mișcări, schimbă scula (`M6`) fără să fie exportat de
  aici sau n-are capăt de linie la sfârșit; motivul stă sub butoane până la încărcarea sau pornirea următoare. Cu câte un fișier pe freză, **Fișierul ultimului export** alege care se încarcă. Din fereastra exportului, după un
  export reușit, **Deschide în Mașina** aduce aici primul fișier al exportului, încărcat, fără să-l pornească. Cu o lucrare
  pornită, nu încarcă nimic: motivul rămâne sub butoane și după capătul lucrării, și
  când planul refuză o pornire, până apeși din nou **Deschide în Mașina** (sau încarci ori pornești alt program).
  Cât se încarcă un program (i se socotește amprenta), **Pornește**, **Reia** și celelalte încărcări (**Ultimul export**,
  **Fișier…**, **Încarcă lucrarea**, **Deschide în Mașina**) așteaptă, cu motivul „Se încarcă un program” scris sub butoane.
  Cât o lucrare e pornită și neterminată (rulează, stă oprită pe o eroare sau la o oprire din program), **Ultimul export**,
  **Fișier…** și **Încarcă lucrarea** (mai jos) sunt oprite, iar motivul stă scris sub butoane: alt program se încarcă după ce
  lucrarea se termină sau după **Oprește**, când motivul pleacă.
- **Lucrarea primită**: o aplicație care trimite lucrări (de exemplu Easy 3Draw, cu „Trimite la cvs2”) deschide
  cvs2 într-o filă nouă. Dialogul **Lucrare primită** spune cine trimite, de unde (o adresă, sau o pagină deschisă din fișier,
  de pe calculatorul tău) și ce fișiere, cu placa, freza și timpul. **Primește** verifică fiecare fișier la fel ca unul adus
  cu **Fișier…** și deschide fereastra Mașina; **Nu** îi răspunde aplicației că n-ai vrut lucrarea. Fișierele bune stau sub butoane, în
  ordinea de tăiere: alegi unul din **Fișierul lucrării primite** și apeși **Încarcă lucrarea**; cele refuzate stau dedesubt,
  fiecare cu motivul. Nimic nu pornește singur, iar lucrarea se pierde la reîncărcarea paginii (aplicația o poate trimite din
  nou). Cât mașina se mișcă, dialogul nu se deschide: lucrarea așteaptă în banda extensiilor, jos, cu numele aplicației și
  „(aplicația care a deschis fila)” și **Vezi lucrarea primită** (capitolul Extensiile). Pe instanța live, primirea e oprită
  deocamdată.
- **De la o extensie** (capitolul Extensiile): un program încărcat de o extensie are lângă nume „de la” ea. O pornire sau o
  reluare cerută de o extensie te întreabă întâi, într-o fereastră a aplicației: **Pornește** (sau **Reia**) se poate apăsa
  după o secundă, iar **Nu** și Escape nu trimit nimic. Peste un program încărcat de tine (sau de altă extensie), extensia îți
  cere întâi voie: fereastra arată programul de acum și pe cel nou, **Înlocuiește** se poate apăsa după o secundă, iar **Nu** și
  Escape îl lasă pe al tău. Prima dată când apeși **Pornește** pe un program venit de la o extensie, fereastra îți arată de la
  cine e (cu semnul extensiilor și „(extensie)” lângă nume), numele, liniile și începutul amprentei (prin WiFi, și
  avertismentul legăturii); după ce **Pornește** l-a pornit,
  același program nu te mai întreabă (dacă mașina n-a primit pornirea, de pildă stătea în pauză, te întreabă din nou). O extensie închisă își ia cu ea cererile: niciuna încă pe drum nu mai deschide o fereastră (nici dialogul
  **Lucrare primită**) și nu mai pune un program. Cât mașina se mișcă, întrebările acestea nu se deschid peste fereastra Mașina:
  așteaptă în banda extensiilor, jos, cu **Vezi cererea** (capitolul Extensiile); o pornire cerută atunci se refuză.
- Dacă planul contului nu include pornirea unei lucrări, **Pornește** e oprit, iar deasupra lui butonul **Abonamentul…** deschide
  panoul abonamentului.
  Dacă planul expiră cu fereastra Mașina deschisă, **Pornește** dintr-o confirmare și **Pornește oricum** din avertismentul
  WiFi nu mai pornesc nimic, iar nota de deasupra lui **Pornește** spune de ce. Când planul revine, nota pleacă.
- **Pornește** trimite programul linie cu linie, cât încape în memoria mașinii. Lucrarea arată faza și linia. **Pauză** oprește
  mișcarea (Hold), **Reia** o continuă. O eroare a mașinii pe o linie oprește lucrarea în pauză și o arată în listă; **Reia după
  eroare** continuă de la prima linie netrimisă. La o schimbare de sculă (`M6`) sau o pauză din program (`M0`), lucrarea se
  oprește după ce mașina termină mișcările (la sculă, cu axul oprit); muți, palpezi, faci zero, apoi **Continuă**. La o schimbare
  de freză, lucrarea spune ce freză se montează (de exemplu „montează T2 freza plata D3.000”); ridică freza cu jog înainte de
  palpare: la Z sigur e sub fața plăcii.
- **Pornește**, **Continuă** și **Reia după eroare** se aprind abia când mașina s-a oprit (după un jog, o clipă mai târziu): până
  atunci, GRBL ar refuza programul. O pauză din program (`M0`, `M1`) venită cu axul pornit oprește lucrarea cu axul pornit: jog-ul,
  palparea și zero-ul Z așteaptă **Continuă**. Un program adus cu **Fișier…** în care o pauză (`M0`, `M1`) stă pe aceeași linie cu
  alte comenzi e refuzat, cu linia: pune pauza singură pe linia ei.
- **Oprește** e repornirea mașinii (Ctrl-X): se oprește pe loc, iar lucrarea nu se mai poate relua (se pornește din nou de la
  început). Comenzile care așteptau nu mai pleacă. La fel după o alarmă sau dacă se pierde cablul. **Deblochează ($X)** apare
  când mașina e în alarmă.
- **Comanda** trimite o linie la mașină (de exemplu `$G`, `$#`, `G0 X10`), doar când nu merge o lucrare; răspunsul apare în
  **jurnal**. Citirile `$` pleacă doar când mașina stă (altfel GRBL le refuză), și în alarmă. Cât lucrarea e oprită la mijloc
  (la o pauză sau după o eroare), comanda primește doar citirile (și jog-ul, la o oprire cu axul oprit): o mutare de zero sau
  `G91` ar strica restul programului.

Lucrarea e „gata” abia după ultimul răspuns al mașinii și după ce raportează Idle: o pauză nu o încheie.

**Erorile și alarmele mașinii.** Când mașina răspunde cu un cod (`error:N`, o linie refuzată; `ALARM:N`, mașina s-a oprit), sub
stare apare explicația lui: ce s-a întâmplat, unde (linia programului, comanda, jog-ul, palparea) și **Ce faci**, cu butoanele
care ajută: **Oprește** (când mașina cere repornirea, „Reset to continue”), **Deblochează ($X)**, **Reia** (după ușa de
siguranță), **Mergi la jog** și **Mergi la palpare** (te duc la butoanele lor). **Am înțeles** ascunde explicația până la codul
următor; lista erorilor și jurnalul arată și ele titlul fiecărui cod.
- Explicația vine din tabelul controlerului tău, după cum se prezintă la conectare: GRBL 1.1, grblHAL sau FluidNC (până atunci,
  GRBL 1.1, scris sub explicație). Același număr înseamnă altceva la fiecare: `ALARM:10` e al doilea limitator al unei axe duble
  la GRBL, oprirea de urgență la grblHAL. Un cod pe care tabelul nu-l are se arată ca atare, fără o explicație ghicită.
- După o alarmă care pierde poziția (un limitator atins, o repornire în mișcare, un homing eșuat), **Deblochează** cere întâi
  confirmarea: poziția nu mai e sigură, deci fă homing (`$H`) sau refă zero-ul X, Y și Z. **Deblochează oricum** trimite `$X`,
  **Renunță** nu trimite nimic.
- Explicațiile merg și fără rețea, după prima încărcare a aplicației.

**Poziționarea** (cu mașina conectată):
- **Coordonatele de lucru**: sistemul activ al mașinii (G54–G59), citit de la ea; poziția de lucru se arată în el. Dacă
  programul încărcat taie în altul, panoul o spune și oferă **Treci pe** acela.
- **Jog**: săgețile mută freza cu **Pasul** ales (0,1, 1, 10 sau 100 mm) și cu **Avansul** dat; diagonalele sunt o singură
  mișcare, în linie dreaptă; Z+ și Z− în dreapta. **Oprește jog-ul** apare cât mașina e în Jog.
- **Zero XY** și **Zero Z** fac poziția de acum 0 în sistemul programului încărcat (altfel în cel activ), scris pe buton.
  Dedesubt: unde e Z0 pentru programul exportat de aici (fața de sus a materialului sau cea de jos, pe masă) și originea
  XY (colțul foii sau centrul ei).
- **Palparea Z**: pune placa de contact sub freză (pe material, dacă Z0 e sus; pe masă, dacă e jos), prinde clema și apasă
  **Palpează Z**. Freza coboară până atinge placa (cel mult **Distanța de căutare**, cu **Avansul căutării**), se ridică 2 mm,
  atinge din nou încet, scrie Z0 (atingerea minus **Grosimea plăcii**) și se ridică 5 mm. După palpare, mașina e în modul de
  dinainte (de obicei G90, în mm). Fără atingere, mașina intră în alarmă (ALARM:5); dacă freza atingea deja placa, ALARM:4:
  deblochează ($X) și încearcă din nou. Înainte să coboare, palparea citește în ce unitate raportează controlerul (`$13`, sau
  `$Report/Inches` la FluidNC), ca Z0 să iasă la fel și când rapoartele vin în inch; dacă nu poate afla, nu scrie nimic.
  Poziția de pe ecran e tot în mm, cât unitatea e știută (după o palpare, un `$$` citit sau un `$13=` trimis de tine).
- Ce nu se poate acum e dezactivat, cu motivul alături („Nu acum: mașina e în alarmă…”): în alarmă, cât merge o lucrare sau o
  procedură. Oprit la o schimbare de sculă, merg jog-ul, palparea și zero-ul Z, nu și zero-ul XY.

## Imprimanta
%% capitol: imprimanta
%% acopera: vedere.imprimanta

Fila **Imprimanta** din meniul aplicației deschide fereastra imprimantei 3D, pe tot ecranul, sub meniu. Deocamdată lucrează cu
imprimantele Creality din familia K1 (K1C și K1C 2025), prin WiFi, pe protocolul lor din fabrică: fără root și fără nicio
setare pe imprimantă. Imprimanta lucrează în paralel cu CNC-ul, deci fereastra Mașina rămâne a lui. `F1` deschide capitolul ăsta.

- **Conectarea.** Scrie **Adresa imprimantei** (o vezi pe ecranul ei: Setări → Rețea, de exemplu 192.168.1.50) și apasă
  **Conectează**. Prima dată, browserul întreabă dacă pagina poate ajunge la dispozitivele din rețeaua locală: alege
  **Permite**. Merge în Chrome și Edge, pe calculator. O imprimantă legată rămâne în listă, cu numele ei (de exemplu
  „K1C-8578”): data viitoare o alegi de acolo, cu **Conectează**, iar **Uită** o scoate din listă. Fereastra nu se leagă
  singură când o deschizi.
- **Caută în toată rețeaua** încearcă portul 9999 pe fiecare adresă a rețelei, doar când apeși, cam un minut; **Oprește
  căutarea** o oprește. Prima imprimantă care răspunde se leagă.
- **Când nu merge,** fereastra spune ce s-a întâmplat (nu răspunde nimic, permisiunea refuzată, răspunde altceva decât o
  imprimantă) și ce verifici: imprimanta pornită, calculatorul în aceeași rețea cu ea (nu într-o rețea de oaspeți), adresa
  de pe ecranul ei.
- **Starea.** Sus stă banda imprimantei: starea (Liberă, Se pregătește, Imprimă, Pauză, Oprită, Gata), numele, adresa și
  firmware-ul. Dedesubt: lucrarea (fișierul, progresul, timpul trecut și cel rămas, stratul), **Temperaturile** duzei, ale
  patului și din carcasă și eroarea semnalată de imprimantă, explicată: codul de pe ecranul ei (de exemplu CX2585), dacă e
  gravă sau obișnuită, ce s-a întâmplat și **Ce faci**, iar unde Creality are o pagină a codului, **Pagina Creality ↗**
  (o filă nouă). Un cod pe care cvs2 nu-l cunoaște se spune ca atare, cu **Lista codurilor ↗** din wiki-ul Creality; textul
  lui e pe ecranul imprimantei. Dicționarul (familia K1: K1, K1C, K1 Max) vine la prima eroare și merge și fără internet.
  După o pană de curent, cardul spune că imprimanta te întreabă pe ecran dacă reia imprimarea; răspunsul îl dai acolo.
- **Placa**, cât imprimă sau stă în pauză, în cardul lucrării: patul văzut de sus, mărit pe piese, cu fața imprimantei jos.
  Arată piesele (conturul lor; **piesa de acum**, cu un contur turcoaz; una **anulată**, tăiată), **duza** (un punct alb,
  doar cât imprimă) și, pentru fișierele trimise din cvs2, **stratul de acum** (portocaliu) peste cel de dedesubt. Lângă ea,
  bara straturilor (cele făcute, stratul de acum, pauzele din fișier) și „Stratul 6 / 10 · 1,2 mm”: imprimanta K1C amestecă
  două numărători ale stratului, deci fereastra îl ia după filamentul folosit (pentru fișierele trimise din cvs2) sau pe cel
  care se potrivește cu progresul. Dedesubt, **Piesele**, cu numele din cvs2. Cât imprimanta stă într-o pauză a fișierului,
  placa spune pauza și nota ei. Fișierele trimise din cvs2 se țin în browser (ultimele 5), ca să li se poată desena
  straturile; pentru altele, placa arată doar piesele, duza și numărul stratului.
- **Anularea unei piese** (doar ce are imprimanta legată; azi familia K1), cât imprimă sau stă în pauză: **Anulează…** lângă
  o piesă din listă (sau un clic pe ea, pe placă) deschide confirmarea: **Anulează piesa** sau **Renunță**. Restul pieselor
  merg mai departe, iar piesa anulată nu se mai reia. Rândul piesei arată „→ se anulează · așteaptă imprimanta” până
  imprimanta o trece printre cele anulate; fără ea în 6 s, „imprimanta n-a confirmat”. K1 nu anulează piesa la care lucrează
  chiar atunci: cererea rămâne la vedere, cu **Renunță**, și se retrimite până o primește imprimanta, cel mult 2 minute.
  Ultima piesă rămasă n-are buton: pentru ea, Oprește. La imprimantă ajunge doar un nume din lista ei, din litere, cifre,
  _ . -; nimic scris de mână.
- **Notificările** (cardul lor, în fereastra Imprimanta): **Pornește notificările** cere o dată permisiunea browserului. Sub
  **Anunță-mă când** alegi evenimentele: s-a terminat, s-a oprit, pauza din fișier (cu nota ei), altă pauză, fără filament,
  o eroare (cu codul și ce faci), o pană de curent, legătura pierdută cât imprimă și primul strat gata (oprit de la început).
  Cât cvs2 e ascuns, vine o notificare
  a sistemului (clic pe ea: fereastra Imprimanta); cât e în față, o bandă sus, cu **Deschide Imprimanta** și **Închide**.
  **Cu sunet**: câteva tonuri scurte. **Și notificarea sistemului cât cvs2 e în față**, dacă o vrei și atunci. **Procentul
  în titlul filei**: „45 % · CNC Vector Studio”. Pe butonul Imprimanta din bara de sus, un punct și procentul, oriunde ai
  fi în aplicație, după ce ai deschis fereastra o dată; cu **Leagă imprimanta ținută la deschiderea cvs2**, și fără. Vin
  cât cvs2 e deschis, și în fundal; pe telefon, doar cât e în față. Pe Edge, o filă inactivă doarme după 2 ore: pune cvs2
  la „Nu pune niciodată aceste site-uri în repaus”.
- **Istoricul** (cardul lui, în fereastra Imprimanta): imprimările, cele mai noi sus, din două locuri: istoricul imprimantei
  (toate, și cele pornite de pe ecran sau din Creality Print) și istoricul cvs2, ținut în acest browser (ultimele 500), cu
  numele pieselor, estimarea și materialul. Pentru fiecare: data, fișierul, rezultatul (✓ gata, ⏹ oprită, ⚠ eroare), durata
  față de estimare („19 min · estimat 18 min, +6 %”), filamentul în metri și în grame, costul și **Filmul**: dacă imprimanta
  a filmat lucrarea (timelapse-ul pornit pe ecranul ei), „Filmul ↗” îl deschide de pe ea, într-o filă nouă, de unde îl
  salvezi (nimic din cvs2 nu pleacă spre imprimantă); altfel, „—”. Dedesubt, totalurile lunii,
  **Exportă CSV** și **Golește istoricul cvs2…**, cu o confirmare: **Golește** sau **Păstrează-l** (istoricul imprimantei
  rămâne în ea). **Prețul pe kg** al fiecărui material îl pui tu; până atunci, costul e „—”. Curentul intră în cost după ce
  pui **Puterea medie** a imprimantei (W) și **Prețul kWh**. În „Din desen…”, **Corectează estimarea după istoric** (pornită)
  arată estimarea învățată din imprimările duse la capăt ale fișierelor feliate în cvs2, pe aceeași imprimantă și cu același
  material (mediana ultimelor, cel puțin 3): „~21m după 5 imprimări pe K1C-8578 (feliatorul: 18m)”. Fișierul nu se schimbă.
- **Pauză**, **Reia** și **Oprește** stau sus, în bandă, cât imprimă. Pauza pleacă pe loc. Oprește cere o confirmare, fiindcă o
  imprimare oprită nu se mai poate relua: **Oprește imprimarea** sau **Lasă-o să meargă**. **Deconectează** închide doar
  legătura; imprimanta nu e atinsă.
- **Comenzile din timpul imprimării** (doar ce are imprimanta legată; azi familia K1). O valoare cerută se vede
  „→ 120 % · așteaptă imprimanta” până o raportează imprimanta; dacă nu vine în 6 s, fereastra revine la valoarea ei, cu
  „imprimanta n-a confirmat”. Un glisor trimite când îl lași, un câmp la `Enter` sau când ieși din el; un număr în afara
  intervalului nu pleacă.
  - **Temperaturile:** **Ținta duzei** și **Ținta patului** se scriu direct, în grade întregi, între 0 și maximul spus de
    imprimantă (320 și 115 °C pe K1C). Cu imprimanta liberă, **Preîncălzește** deschide lista materialelor felierului
    (aceeași ca în „Din desen…”), cu temperaturile primului strat, iar **Răcește** pune țintele la 0. Cât o țintă e pornită
    fără o lucrare, banda spune **Încălzește**, cu **Răcește** lângă. **Răcește singură după** 30 **min fără imprimare**
    (bifată din fabrică, cu minutele de schimbat): după o preîncălzire din aplicație, dacă nu pornește nicio imprimare,
    fereastra pune țintele la 0 și spune ora; merge doar cât fereastra e deschisă și legată. Cât imprimă, fișierul poate
    schimba țintele la straturile următoare.
  - **Viteza** și **Debitul**, cât imprimă sau stă în pauză: între 1 și 200 %, cu glisorul, câmpul și **100 %**, care le
    readuce.
  - **Ventilatoarele și lumina:** **Lumina**, aprinsă sau stinsă; ventilatorul piesei, al carcasei și cel lateral, între 0
    și 100 % (pe K1 pleacă un `M106` scris doar de aplicație: fereastra n-are consolă de G-code). **Homing (X, Y, Z)**,
    doar cu imprimanta liberă, după bifa **Patul e gol**: capul merge întâi pe X și Y, apoi duza coboară spre pat, pentru
    Z; **Renunță** închide confirmarea.
- **Fișierele din imprimantă** (trimise din Creality Print sau OrcaSlicer): **Pornește** deschide confirmarea, cu fișierul,
  materialul și timpul estimat. **Pornește imprimarea** se aprinde abia după bifa **Patul e gol** (nicio piesă rămasă sub
  duză); **Renunță** închide confirmarea. Imprimanta se încălzește și își face singură verificările; imediat după pornire
  închide legătura, iar fereastra se leagă singură din nou. **Reîmprospătează** cere din nou lista.
- **Trimite un fișier…** (sub listă) trimite la imprimantă un `.gcode` de pe calculator, gata feliat în Creality Print sau
  OrcaSlicer. Întâi fereastra îl verifică pe calculator: pentru ce imprimantă a fost feliat, duza, materialul, temperaturile,
  timpul estimat și miniatura, apoi dacă toate mișcările încap în patul imprimantei (220 × 220 × 250 mm la K1C). O mișcare în
  afara patului (cu linia ei) sau un fișier feliat pentru altă imprimantă dau un avertisment, iar butonul devine **Trimite
  oricum**; altfel e **Trimite**. **Alt fișier…** alege altul; **Renunță** (sau `Escape`) închide fereastra și oprește o
  trimitere începută. Numele pierde spațiile, iar un fișier care e deja în imprimantă nu se înlocuiește: cel nou primește
  „-2” la nume. După trimitere, fereastra îl caută în lista imprimantei (și, dacă lista are mărimile, cu aceeași mărime);
  când îl găsește, **Pornește imprimarea…** deschide
  confirmarea de mai sus (cu bifa **Patul e gol**), iar **Închide** îl lasă în imprimantă. Dacă nu ajunge, fereastra spune
  de ce (imprimanta nu răspunde pe portul 80, fișierul nu apare în lista ei sau are altă mărime), cu **Încearcă din nou**.
- **Din desen…** (sub listă; fără imprimantă legată, sub textul de început) feliază aici, fără Creality Print, piesele plate
  din desen: o placă, un distanțier, un șablon, un cub de calibrare, adică un contur închis ridicat la o grosime. Golurile vin
  din desen (o formă cuprinsă în alta e gaură, una cuprinsă într-o gaură e insulă), formele suprapuse se unesc, textul se
  imprimă și el, iar căile deschise sunt lăsate deoparte, cu un mesaj. În fereastra **Piesă plată pentru imprimantă**:
  - **Ce se imprimă:** **Piesele foii**, **Piesele selectate** sau **O singură piesă**, aleasă din listă. Piesele își păstrează
    așezarea de pe foaie și se centrează pe pat; ce nu încape (220 × 220 mm la K1C, cu 5 mm margine pe fiecare latură) e spus.
  - **După CNC: buzunarele, găuririle și profilele parțiale ca trepte** (bifa de sub „Ce se imprimă”): fiecare piesă se
    imprimă cum o lasă freza, din operațiile ei, nu din formele desenate. Marginea și golurile vin din profilele prin tot (pe
    exterior sau pe interior, cel puțin cât grosimea foii); un buzunar, o găurire sau un profil parțial (cât lățimea frezei, pe
    partea tăieturii) coboară zona lor la înălțimea minus adâncime, iar adâncimea rămâne în mm, măsurată de sus, oricare ar fi
    înălțimea aleasă; ce trece prin tot (sau mai adânc decât înălțimea) e gol. Pe fiecare treaptă vin straturile pline de sus,
    ca pe fața piesei. Urechile, rampele și intrările nu contează; V-carve-ul și gravura cu freza în V nu se imprimă (o gravură
    în V n-are trepte drepte), iar fereastra spune câte sunt. O piesă fără profil exterior prin tot n-are margine: fereastra
    spune asta.
  - **Înălțimea:** **Una pentru toate** (câmpul **Înălțimea pentru toate**, implicit grosimea foii) sau **A fiecărei piese,
    ținută în proiect**: lista pieselor alese, fiecare cu înălțimea ei, scrisă în piesă (în proiect, cu anularea obișnuită),
    deci data viitoare vine singură; o piesă fără ea ia înălțimea pentru toate (cu proiectul deschis doar pentru citit, lista
    nu se poate schimba).
  - **Materialul** (PLA, PLA High Speed, PLA Matte, PLA Silk, PLA-CF, PETG, ABS, ASA,
    PC, PA-CF, TPU, cu valorile profilelor Creality K1 din OrcaSlicer), **Calitatea** (straturi de 0,08, 0,12, 0,16, 0,20 sau
    0,24 mm), temperaturile **Duza** și **Patul**, **Pereții**, **Umplerea** (procentul umplerii rare) și **Brim**
    (Automat: pentru piesele înguste sau înalte; Da; Nu).
  - **Avansat** arată restul setărilor, pe grupuri. Straturile: Înălțimea stratului, Înălțimea primului strat, Straturile pline
    de sus, Grosimea de sus, cel puțin, Straturile pline de jos, Grosimea verticală a pereților (Toată (și sub pereții
    treptelor), implicit: la o piesă cu trepte, plinul se pune și sub pereții de deasupra unei trepte, ca ei să nu stea pe
    umplerea rară; Moderată; Doar ce e critic; Fără: plinul doar sub fețele de sus, cu regiunile pline înguste lățite sau,
    la Fără și Doar ce e critic, scoase cele foarte înguste). Temperaturile primului strat: Duza, pe primul strat; Patul, pe
    primul strat. Lățimile liniilor: Lățimea peretelui exterior, Lățimea pereților interiori, Lățimea umplerii pline, Lățimea
    umplerii rare, Lățimea suprafeței de sus, Lățimea pe primul strat. Vitezele: Viteza peretelui exterior, Viteza pereților
    interiori, Viteza umplerii pline, Viteza umplerii rare, Viteza suprafeței de sus, Viteza primului strat, Viteza umplerii pe
    primul strat, Viteza deplasărilor. Accelerațiile: Accelerația pereților, Accelerația suprafeței de sus, Accelerația
    umplerii, Accelerația primului strat, Accelerația deplasărilor. Retragerea: Lungimea retragerii, Viteza retragerii,
    Ridicarea pe Z. Răcirea: Ventilatorul piesei, minim; Ventilatorul piesei, maxim; Ventilatorul oprit pe primele straturi;
    Ventilatorul auxiliar; Timpul minim al unui strat (un strat mai scurt se imprimă mai încet, ca să se răcească); Viteza
    minimă la răcire. Debitul materialului: Debitul, Debitul volumic maxim (vitezele se taie ca materialul să încapă prin duză).
    Marginile: Compensarea piciorului de elefant (primul strat, strâns puțin), Suprapunerea umplerii rare pe pereți,
    Suprapunerea umplerii pline pe pereți, Lățimea brim-ului, Golul brim-ului. Modelele umplerii: Modelul umplerii rare
    (Grilă, implicit; Dreptunghiular, întors cu 90° de la un strat la altul; Dreptunghiular aliniat; Linii, una din două
    ușor înclinată; Triunghiuri; Tri-hexagon; Cubic, Hașură în cruce și Giroid, care se schimbă cu înălțimea, ca o umplere
    în spațiu; Fagure; Concentric; Curba Hilbert; Coardele lui Arhimede; Spirala octogramă; la 0,12 mm, profilul pornește cu
    Hașură în cruce), Direcția umplerii rare, Modelul plinului dinăuntru, Modelul suprafeței de sus și Modelul suprafeței de
    jos (Monoton, pe linii, implicit sus; Monoton, implicit jos și dinăuntru: liniile, mereu în aceeași ordine, pentru o
    față netedă; Dreptunghiular; Dreptunghiular aliniat; Concentric; Curba Hilbert; Coardele lui Arhimede; Spirala
    octogramă), Direcția plinului. Ștergerea: Șterge la retragere (pornită în profilul K1C: înaintea unei deplasări, duza
    merge puțin pe linia abia făcută, ca să nu lase o picătură), Distanța ștergerii, Retragerea dinaintea ștergerii (restul
    retragerii se face pe drum), Viteza ștergerii după rol (cu viteza ultimei linii), Viteza ștergerii, din a deplasării.
    Cusătura: Locul cusăturii (Aliniată, implicit: în colțul cel mai ascuns, la fel pe fiecare strat; Aliniată, în spate; În
    spate; Cea mai apropiată, de duză; Aleatoare), Cusăturile dinăuntru decalate (fiecare perete dinăuntru pornește puțin
    mai departe, ca cusăturile să nu stea una peste alta), Golul cusăturii. Călcarea: Ce se calcă (Fără călcare, implicit;
    Toate suprafețele de sus; Doar suprafața cea mai de sus; Toate straturile pline): o trecere în plus, cu debit mic, peste
    față, ca s-o netezească; Modelul călcării (Dreptunghiular, Concentric), Debitul călcării, Pasul călcării, Viteza
    călcării, Marginea călcării (0: jumătate de duză), Unghiul călcării (față de liniile feței). Fusta: Buclele fustei (0:
    fără fustă, implicit), Distanța fustei (față de piese sau de brim), Straturile fustei, Viteza fustei, Felul fustei (Una
    pentru toate piesele; Câte una pe piesă), Filamentul minim al fustei (buclele se adaugă până ajung la el), Scutul (fusta
    pe toată înălțimea), contra curentului de aer, la ABS sau ASA, Începutul fustei (unghiul, față de centrul pieselor), O
    singură buclă după primul strat. Fusta se trage prima, pe primul strat: amorsează duza și arată dacă patul e bine
    nivelat. **Valorile profilului** le pune înapoi pe cele ale materialului și calității alese. Setările alese se țin în
    browser, pentru data viitoare.
  - În dreapta, stratul ales, văzut de sus, cu liniile colorate după rol (peretele exterior, pereții interiori, plin, suprafața
    de sus, umplere rară, brim, călcarea, fusta) peste conturul piesei, subțire și roșu: unde se vede doar roșul, piesa e mai îngustă decât o
    linie și acolo nu iese nimic (fereastra spune și aria). Glisorul **Stratul** alege stratul; dedesubt stau rolul lui (la o piesă cu trepte, un strat poate avea mai multe:
    **cu o treaptă:** suprafața de sus a treptei, plinul de sub o față, umplerea rară), apoi
    straturile, timpul estimat (fără încălzire) și filamentul, în metri și grame. Bifa **deplasările** arată, punctat, și
    drumurile duzei dintre linii.
  - **Pauză înaintea acestui strat** (sub glisor) pune o pauză la stratul arătat: imprimanta se oprește după stratul de
    dedesubt, de exemplu ca să schimbi filamentul pentru o a doua culoare de la o înălțime în sus (un text sau un desen
    adâncit), sau ca să pui ceva într-un locaș deschis; apoi apeși **Reia** în fereastra Imprimanta sau pe ecranul ei. Un
    nou clic pe buton o scoate. Pauzele apar ca semne roșii pe glisor și în lista **Pauzele**, fiecare cu stratul și
    înălțimea ei (un clic pe ea arată stratul), cu o **Nota pauzei** (de exemplu „filament negru”) și cu **Scoate pauza**.
    O pauză ține înălțimea până la care s-a imprimat: la altă grosime a straturilor rămâne în același loc al piesei, iar
    peste piese nu intră în fișier. Pauzele se țin în browser pentru aceleași piese (revin când redeschizi fereastra pe
    ele), iar rezumatul le numără. În fișier, pauza e comanda `PAUSE` a imprimantei, înaintea primei piese a stratului;
    timpul estimat nu cuprinde cât stă imprimanta în ea. Înaintea primului strat nu se pune pauză.
  - **Duza** și **Patul** din „Simplu” schimbă și temperaturile primului strat (cu aceeași diferență față de ele cât are
    profilul materialului: PC pornește cu 10 °C mai jos). Brim-ul e unul pentru toate piesele: ocolește piesele vecine. Tot ce
    se extrudează, brim-ul inclus, trebuie să încapă în pat cu marginea de 5 mm, iar ultimul strat sub 250 mm; altfel
    fișierul nu se face, iar fereastra spune cât iese. Dacă desenul se schimbă în Proiectare cât fereastra e deschisă,
    piesele se citesc din nou.
  - **Trimite la imprimantă** (doar cu imprimanta legată) trece fișierul prin aceeași verificare și trimitere ca **Trimite un
    fișier…**, cu aceeași bifă **Patul e gol** la pornire. **Salvează .gcode** îl descarcă, de pus pe stick sau de trimis mai
    târziu; **Renunță** (sau `Escape`) închide fereastra. Fișierul folosește doar comenzile pe care OrcaSlicer le scrie pentru
    K1C: începutul (`START_PRINT`) și sfârșitul (`END_PRINT`) rămân ale imprimantei, cu nivelarea, linia de curățare și răcirea
    lor; fiecare piesă e un obiect pe care imprimanta îl poate sări, dacă se dezlipește.
- **Din Easy 3Draw:** piesele din lista de printat a extensiei Easy 3Draw (cu permisiunea **Piesele la imprimantă**) vin
  aici în două feluri: cu **Trimite la imprimantă**, sub lista ei de printat, sau cu **Din Easy 3Draw…**, lângă „Din desen…”,
  care i le cere (o pornește dacă e închisă; cu lista goală, ți-o arată pe ea, la lista de printat; neinstalată, îți deschide
  pagina ei din bibliotecă). Ele deschid fereastra **Din Easy 3Draw**, aceeași ca „Din desen…”: materialul, calitatea,
  setările, straturile, salvarea și trimiterea.
  Sus stă lista pieselor, fiecare cu câte bucăți și verdictul ei: **în trepte: se feliază aici** (fiecare strat stă pe cel de
  dedesubt, cu cel mult un strat și jumătate în afară), sau **o consolă la … mm** (o punte, o boltă, o paletă în aer), cu
  **Descarcă STL**, ca s-o feliezi în OrcaSlicer, cu suport. Piesele în trepte se așază singure pe pat, în rânduri, cu loc
  între ele pentru brim. Nimic nu pleacă la imprimantă fără tine. Piesele trimise de o extensie care se închide între timp nu
  mai deschid fereastra. O cerere **Din Easy 3Draw…** făcută cât Easy 3Draw pornește e doar a pornirii aceleia: dacă îl închizi,
  deschizi altă extensie sau pornirea lui eșuează, cererea se uită, iar o deschidere de mai târziu nu-i mai cere piesele. Cu
  Easy 3Draw deja eșuat, **Din Easy 3Draw…** îți arată starea lui, fără să țină cererea. Cât mașina se mișcă,
  piesele trimise de o extensie nu schimbă fereastra și nu deschid dialogul, nici cu fereastra Imprimanta în față: așteaptă în
  banda extensiilor, jos, „… (extensie) a trimis piese la imprimantă”, cu **Deschide Imprimanta** și **×**, iar fila Imprimanta
  are un semn (capitolul Extensiile). La fel un răspuns gol venit târziu la **Din Easy 3Draw…**.
- **O legătură căzută nu oprește imprimarea:** imprimanta merge mai departe din memoria ei. Fereastra spune „Legătura s-a
  pierdut” și încearcă singură s-o refacă; cât lipsește, butoanele sunt oprite. Oprirea de urgență rămâne ecranul imprimantei.
  O imprimantă care tace mai mult de 20 s e luată drept pierdută (legătura poate muri fără să se închidă), iar una care nu mai
  răspunde la adresa ei e căutată singură în rețea, după nume (de exemplu „K1C-8578”), și ținută la noua adresă.
- **Jurnalul cadrelor** arată ce a trimis fereastra și ce a primit; **Copiază jurnalul** îl pune în clipboard, pentru o
  raportare.
- Singură, fereastra doar citește starea și răspunde imprimantei că e acolo; orice comandă pleacă dintr-un clic al tău. Portul
  9999 n-are parolă: oricine din rețeaua atelierului poate comanda imprimanta, deci ține-o într-o rețea doar a ta.

## Vederea 3D
%% capitol: vedere-3d
%% acopera: trasee.vedere-3d

Butonul **3D** din extensia barei (**Vedere 3D**) pune în locul pânzei placa tăiată, văzută în trei dimensiuni. La deschidere, programul documentului
de acum se simulează pe toată placa (fără export), la 0,25 mm; pe o foaie mare, desenul e pe blocuri (cel mai adânc punct al
fiecăruia), iar starea din colț o spune.

- **Trage** ca să rotești; **butonul drept** (sau Shift + tragere) mută placa; **rotița** apropie spre punctul de sub
  cursor; **dublu clic** sau „Încadrează placa” o pune la loc în fereastră.
- Cât e deschisă vederea, rândul de comenzi de sub fiecare foaie nu se arată; revine când o închizi.
- De la tastatură: săgețile rotesc, `+` și `-` apropie și depărtează, `0` încadrează.
- **0,1 mm la apropiere**: când te apropii destul, zona din jurul centrului (cel mult 204,8 × 204,8 mm) se simulează din nou
  la 0,1 mm și se desenează peste placă; restul rămâne la 0,25 mm.
- **Foaia sau un dop**: dacă foaia are [incrustații](#incrustatie), sus apar butoanele „Foaia”, „Dopul 1”, „Dopul 2” …, în
  ordinea fișierelor dopurilor din export (titlul fiecăruia spune incrustația, ca bara de jos, și semifabricatul). „Dopul N”
  simulează programul dopului pe semifabricatul lui (fața la 0, fundul la grosimea lui) și îl încadrează: vezi dopul în
  picioare, fața coborâtă sau decuparea, înainte să-l tai. „Foaia” te întoarce la placă. Dacă un dop nu se poate tăia, placa
  se vede tot, iar starea spune de ce lipsesc dopurile.
- **Împreună (secțiunea)**: pe un dop ales, butonul de după dopuri arată dopul așezat în locașul lui (întors; cel decupat cu
  pereți drepți, cum a fost tăiat), în secțiune pe orizontală, prin mijlocul desenului. Lângă ea, tabelul pune valorile pe hârtie (ca în panou)
  alături de cele simulate la 0,1 mm. La dopul în V: cât intră dopul, cât din pereți se atinge, jocul cu clei de sub dop și
  spațiul dintre plăci, pentru fierăstrău. La dopul cu pereți drepți: jocul lateral, măsurat exact pe trecerile frezei
  (mediana pe tot conturul; titlul spune intervalul), dopul în locaș (niciun punct al peretelui lui în afara locașului),
  adâncimea locașului, înălțimea dopului și sprijinul: spațiul dintre plăci (pe fund), jocul cu clei de sub dop (pe față) sau
  cât iese dopul decupat peste placă, de rindeluit. Un rând care iese cu peste 0,05 mm din valoarea pe hârtie (jocul lateral,
  cu peste 0,02 mm; pereții atinși, sub 95 %) e roșu, cu locul lui, iar secțiunea trece prin primul rând roșu. În desen,
  cleiul e albastru (la pereții drepți, jocul lateral și, pe față, cel de sub dop: doar în locaș, sub fața plăcii), ce se
  atinge e verde, iar linia întreruptă e tăietura cu fierăstrăul (la dopul decupat, fața plăcii, până la care se
  rindeluiește). La gaura prin foaie, placa e desenată cât foaia: sub gaură nu e lemn. Dacă secțiunea nu încape pe ecran,
  butoanele rămân sus, iar ea se derulează. Dopul în trepte intră întors, oricum ar fi fost tăiat, iar tabelul are jocul
  lateral pe ambele niveluri (la flanșă și la tijă), dopul în locaș, flanșa pe umăr (cât trece peretele flanșei de
  deschiderea de sub umăr, pe tot conturul; un punct unde nu trece face rândul roșu), adâncimea umărului și a locașului,
  lungimea tijei, înălțimea dopului, cleiul de sub tijă (pe umăr; la gaura prin foaie, tija e la nivel cu fața de jos, deci 0)
  sau de deasupra umărului (pe fund) și spațiul dintre plăci sau cât iese dopul decupat peste placă.

- **Modelul / Tăiat**: pe o foaie cu [reliefuri](#relief) sau modele 3D, sus apar două butoane. **Modelul** (implicit) arată reliefurile
  foii din dalele lor, fără simulare: fiecare relief stă în golul lui din placă, cu vârful la fața plăcii (cum se va tăia,
  dacă operația nu spune altfel), cu marginea până la fața plăcii; suprafața e chiar relieful salvat, cu o valoare în centrul
  fiecărei celule. Starea spune cât de adânc e cel mai adânc punct; un relief prea mare pentru placa video se desenează mai
  rar (o valoare pe 2 × 2, 4 × 4 … celule), iar starea o spune. Modelul urmează documentul: mutat, rotit ori oglindit,
  relieful se mută pe loc, fără să se încarce din nou, iar un relief schimbat își încarcă doar dalele schimbate. Dacă
  straturile lui lipsesc din browser, starea o spune, iar fața plăcii rămâne întreagă acolo. **Tăiat** simulează placa,
  ca mai jos, cu [finisarea](#relief) reliefului, dacă o are. Un **model 3D** pus pe foaie apare tot aici, ca un relief:
  desenat din câmpul lui (ce poate tăia freza de sus; dedesubturile nu se văd), cu vârful la fața plăcii, mărit sau
  micșorat odată cu el; un model prea mare pentru placa video se desenează mai rar, cu punctul cel mai înalt din fiecare
  bloc. Dacă rețeaua lui lipsește din browser, starea o spune.
- **Cu placa / Doar piesa**: pe o foaie cu reliefuri sau modele 3D, sub ele. **Cu placa** (implicit) arată piesa în blocul din
  placă, cum iese din freză: vezi ce material rămâne în jur. **Doar piesa** ascunde tot ce e în afara conturului piesei,
  văzut de sus: la un model 3D, silueta lui; la un relief, tot chenarul lui. Marginea are pereți până jos (pe **Modelul**, până
  la baza piesei; pe **Tăiat**, până la fundul plăcii). Dacă rețeaua unui model lipsește din browser (ori nu poate fi citită),
  pe **Tăiat** rămâne lemnul din tot chenarul lui, iar starea o spune. Merge pe **Modelul** și pe **Tăiat** (pe foaie, nu pe un dop), iar celelalte piese de pe foaie se ascund
  odată cu placa. Alegerea rămâne după reîncărcare. E doar vedere: programul nu se schimbă. Vederea 3D nu se deschide cât alegi
  locurile urechilor sau încrucișările, calibrezi ori trasezi o imagine de pe foaie sau folosești bagheta: termină întâi (butonul
  spune de ce).
- **Unde nu ajunge freza**: pe „Modelul”, cu un model 3D sau un relief cu finisare pe foaie, butonul colorează ce rămâne netăiat. **Violet**:
  ascuns de sus (sub o streașină, sub tăblia unei mese, într-o gaură orizontală): freza vine de sus și nu ajunge acolo.
  **Roșu**: prea îngust pentru freza [finisării](#relief) modelului (o vale sau un colț în care freza nu încape până la fund).
  **Gri**: ce nu s-a putut judeca (o rețea deschisă). Sub butoane, numerele foii (un model pus de două ori se numără de două ori): aria ascunsă și volumul de sub ea, aria prea
  îngustă și frezele judecate („T2 · bilă Ø6”), pasul la care s-a judecat (o vale mai îngustă decât el nu se vede) și aria
  nejudecată. Fără finisare pe model, se arată doar ascunsul. Pe un **relief** cu finisare, butonul arată doar roșul (un relief
  n-are ascuns): văile și colțurile în care freza finisării lui nu încape; un relief fără finisare (sau doar cu o freză
  profilată) n-are ce arăta. Dacă straturile unui relief sau rețeaua unui model lipsesc din browser, banda o spune pe nume. Pragul e
  0,05 mm pe foaie. Calculul se face în fundal, câteva
  secunde, iar butonul rămâne ținut în browser; exportul, traseul și simularea nu se schimbă. **Pe planșă:** același
  comutator stă și în panoul **Proprietăți** (secțiunea **Modelul**; la un relief, doar cu o finisare care nu e cu o freză profilată), ca bifa „Unde nu
  ajunge freza (pe planșă și în vederea 3D)”; pornit, aceleași culori se văd și pe planșă, puțin transparente, peste imaginea
  modelului sau a reliefului. Numerele rămân aici, sub butoane.

Culorile: fața plăcii, tăieturile (mai închise cu adâncimea) și, albastru-gri, masa de sacrificiu acolo unde freza a trecut
prin foaie; în model, relieful are culorile tăieturilor. Dacă schimbi documentul cât vederea e deschisă, starea o spune; „Simulează din nou” îl simulează, cu placa
rămasă cum ai rotit-o. `Esc`, butonul 3D sau o unealtă de desen întorc la pânză. Vederea 3D cere WebGL2.

## Proiectul și salvarea
%% capitol: proiect

- Proiectul se **salvează singur**, în browserul ăsta (memoria locală), la fiecare schimbare; nu e nevoie de cont.
- Deschis în **două file**, proiectul se scrie doar dintr-una; cealaltă îl arată, doar de citit, și o spune jos.
- Dacă altă filă a salvat între timp, fila de aici se oprește din salvat și îți cere să reîncarci pagina.
- **Muncă nesalvată.** Dacă închizi sau reîncarci fila cu modificări care nu au ajuns în memoria browserului, browserul
  întreabă înainte: cât o salvare e pe drum, după una căzută, într-o filă care nu scrie (conflict, fără memorie) sau când
  proiectul vechi nu s-a putut deschide și ai primit unul nou („Am pornit unul nou”, care nu se salvează). La o versiune
  nouă, „Reîncarcă” așteaptă salvarea și întreabă dacă rămâne ceva nesalvat.
- Aplicația merge și **fără rețea**, după prima încărcare (și manualul). La prima vizită, jos apare „Pregătesc lucrul offline”,
  cu procentul; când dispare, aplicația merge și fără rețea. Când apare o versiune nouă, jos apare întâi „Se descarcă versiunea
  nouă”, cu procentul, apoi „Versiune nouă gata”; se încarcă la clicul tău, nu în mijlocul lucrului.
- **Jurnalul de erori**: jos, cipul spune câte erori are jurnalul local al browserului. Dacă ceva se strică, aplicația arată
  „Ceva n-a mers”, cu „Copiază raportul” (îl poți trimite) și „Reîncarcă”.

## Proiectele
%% capitol: proiecte
%% acopera: vedere.proiecte, vedere.salveaza-fisier

Browserul ține **mai multe proiecte**, fiecare cu desenul și versiunile lui. Fereastra **Proiectele** (`Ctrl+O`; și din
meniul contului, „Proiectele…”, și din **Caută o comandă**) le arată pe toate; cel deschis în fila de acum are semnul
„deschis aici”.

- Fiecare proiect își arată **desenul foii active** și, sub nume, foaia pe scurt: numele ei, mărimea, câte piese are;
  cu mai multe foi, și câte are proiectul. Desenul e cel de la ultima salvare (al proiectului deschis aici, cel de
  acum); un desen foarte mare se arată pe cutiile formelor. Un proiect nedeschis de când există desenul are locul gol.
- **Deschide** trece fila pe proiectul ales: pagina se reîncarcă pe el, cu istoricul de anulare gol. Nu pierzi nimic:
  fiecare schimbare e deja salvată. Dacă ceva nu s-a putut salva (o salvare căzută, o filă care nu scrie), fereastra
  întreabă întâi: **Deschide oricum** pleacă fără acele modificări, **Renunță** rămâne. „Înapoi la el”, pe proiectul
  deschis aici, doar închide fereastra.
- **În filă nouă** deschide proiectul în altă filă a browserului; fila de acum rămâne pe al ei. Două file pot lucra la
  două proiecte în același timp; același proiect, deschis în două file, se scrie doar dintr-una.
- **Redenumește** schimbă numele (cel mult 80 de caractere). Dacă alt proiect îl poartă deja, numele primește „(2)”.
- **Proiect nou**: scrie un nume (sau lasă-l pe cel propus, „Proiect N”) și apasă „Creează și deschide”. Proiectul nou se
  deschide gol, în fila de acum; cel dinainte rămâne în listă, cu tot ce e în el.
- **Duplică** face o copie a proiectului, cu ultima lui stare (fără versiunile mai vechi) și cu numele lui urmat de
  „(2)”. Copia e un proiect de sine stătător; imaginile, reliefurile și modelele 3D nu se dublează în browser.
- **Șterge** mută proiectul în **Proiecte șterse**, sub listă, fără să întrebe: de acolo, **Readu-l** îl pune înapoi,
  timp de 30 de zile (rândul spune câte au rămas). **Șterge de tot…** îl șterge pe loc, după o întrebare, și nu se mai
  poate readuce; după 30 de zile, proiectul pleacă singur, la o pornire a aplicației.
- **Salvează ca fișier…** descarcă o copie a proiectului, `<nume>.cvs2`: documentul, desenul de pe cartonaș și, sub
  amprenta lor, imaginile de pe foi, reliefurile și modelele 3D. Panoul spune mărimea în ambele feluri; cu **Fără
  imagini, reliefuri și modele 3D**, fișierul iese mic, dar pe alt calculator acelea vor lipsi. Proiectul rămâne și în
  browser: fișierul e o copie, de pus la păstrare sau de dus pe alt calculator. Fonturile tale și „Frezele mele” nu
  intră în el (literele și frezele folosite sunt deja în document). Dacă arhiva cu resurse ar ieși prea mare ca să
  se mai poată deschide, panoul o spune și se salvează fără ele.
- **Deschide un fișier…** aduce un fișier `.cvs2` în listă, ca proiect nou, cu imaginile, reliefurile și modelele 3D
  ale lui puse în browser; nu acoperă nimic (un nume deja folosit primește „(2)”). Un fișier care nu e un proiect, unul stricat sau
  unul salvat de o versiune mai nouă a aplicației e refuzat, cu motivul. Un `.cvs2` **lăsat pe planșă** deschide
  fereastra cu întrebarea „Aduci … în listă?”: **Adu-l** face același lucru. Se deschide și **documentul simplu** al
  unui proiect (`.json`, sau `.json.gz`, cum îl atașează o raportare): intră în listă cu numele fișierului, fără
  imagini, reliefuri și modele 3D.
- **Proiectul legat de un fișier** (în Chrome și Edge). „Salvează ca fișier…” deschide fereastra de salvare a
  browserului: alegi unde stă fișierul, iar proiectul rămâne **legat** de el. La fel un `.cvs2` adus cu „Deschide un
  fișier…”. De atunci, **`Ctrl+S`** („Salvează în fișier”, și din **Caută o comandă**) scrie proiectul din nou în
  fișierul lui, fără nicio fereastră; bara de jos spune „Salvat în …”. Proiectul stă tot în browser și se salvează
  singur: fișierul e copia lui la zi, pe disc.
  - Cartonașul spune fișierul și dacă e **la zi** sau proiectul **are schimbări mai noi decât fișierul**. **Dezleagă**
    rupe legătura; fișierul rămâne pe disc, cum era.
  - Pe un proiect legat, panoul are **Salvează în „…”** (fișierul lui, cu bifa de acum) și **Salvează ca alt fișier…**
    (legătura trece la fișierul nou; cel vechi rămâne).
  - După o reîncărcare, browserul poate cere din nou voia de a scrie în fișier: alege „Permite”. Fără ea, nimic nu se
    scrie, iar bara de jos o spune.
  - Dacă fișierul **s-a schimbat pe disc** de la ultima salvare făcută de aici (alt program, alt calculator), `Ctrl+S`
    nu-l acoperă: întreabă. **Scrie peste** îl înlocuiește; ca să vezi întâi ce e în el, adu-l cu „Deschide un
    fișier…”. Un fișier șters de pe disc se scrie din nou.
  - Dacă o imagine, un relief sau un model 3D al proiectului **lipsește din browser**, `Ctrl+S` și „Salvează în…” îl iau
    din fișierul legat. Dacă nu e nici acolo, întreabă înainte de a scrie: **Salvează fără ele** scrie copia fără ce
    lipsește, **Renunță** lasă fișierul cum era. Aceeași lipsă nu se mai întreabă la `Ctrl+S`-ul următor. La fel la
    „Salvează în cont”, care ia din cont ce contul are deja.
  - Pe un proiect nelegat, `Ctrl+S` deschide panoul „Salvează ca fișier…”. Copia unui proiect („Duplică”), o versiune
    veche deschisă alături și un document simplu (`.json`) nu sunt legate. În Firefox și Safari nu există legătura:
    fișierul se descarcă, ca înainte.
- **Versiunile**, pe proiectul deschis în fila aceasta, arată versiunile lui păstrate (browserul le ține pe ultimele
  20), cea mai nouă sus, cu semnul **cea de acum**: numărul versiunii, când a fost scrisă și ce acțiune a scris-o
  (Adaugă dreptunghi, Anulează…). **Deschide ca proiect nou** aduce o versiune veche în listă, alături, ca
  „<nume> (versiunea N)”; proiectul de acum rămâne cum era. O versiune veche nu se pune niciodată peste proiect. O
  versiune scrisă înainte ca aplicația să țină aceste note se vede doar cu numărul ei.
- **Proiectele în cont.** Cu contul deschis, fereastra are secțiunea **În cont**: proiectele salvate acolo, cu versiunea
  și mărimea fiecăruia, și spațiul folosit din cel al contului. Nimic nu se sincronizează singur.
  - **Salvează în cont**, pe un proiect, urcă starea lui de acum ca versiune nouă a proiectului din cont (prima dată, un
    proiect nou acolo). Se urcă documentul cu desenul de pe cartonaș și doar imaginile, reliefurile și modelele 3D pe care
    contul nu le are încă: un relief folosit de mai multe proiecte se urcă o singură dată. Contul ține ultimele 10 versiuni
    ale fiecărui proiect.
  - **Adu aici** aduce un proiect din cont în acest browser, ca proiect nou (nu acoperă nimic), cu resursele care nu sunt
    încă aici. Proiectul adus e **legat** de cel din cont: „Salvează în cont” scrie de acum versiunea următoare acolo.
  - Cartonașul unui proiect legat spune dacă e **la zi**, dacă **aici e mai nou** (ai lucrat de la ultima salvare în
    cont), dacă **acolo e o versiune mai nouă** (s-a lucrat pe alt calculator) sau amândouă.
  - Dacă în cont e o versiune mai nouă decât cea văzută aici, „Salvează în cont” întreabă: **Scrie ca versiune nouă**
    (cea de acolo rămâne în lista versiunilor din cont) sau **Adu-o pe cea din cont ca proiect nou**. Nimic nu se îmbină.
  - Fără dreptul de a scrie în cont (de pildă cu planul expirat), proiectele din cont se pot doar aduce.
  - **Versiunile (N)**, pe un proiect din cont, arată versiunile păstrate acolo, cea mai nouă întâi. **Adu ca proiect nou**,
    pe una mai veche, o aduce alături, ca „<nume> (versiunea N din cont)”, **nelegată** de cont: proiectul din cont nu se
    schimbă.
  - **Șterge din cont** duce proiectul în **Coșul contului**, de unde se poate **readuce** 30 de zile; după aceea pleacă
    singur. **Șterge de tot…**, după o întrebare, îl scoate din cont pe loc. Proiectul din browser rămâne: salvat din nou
    în cont, devine acolo versiunea 1.
  - Cât spațiu are fiecare cont pentru proiecte stabilește operatorul (implicit 500 MB).
  - **Pe telefon**, cu contul deschis, aplicația pornește cu proiectele din cont (dacă planșa e goală). Un proiect adus
    din cont e acolo doar de citit (îl schimbi pe calculator), iar **Trimite la mașină**, pe cartonașul lui, calculează
    programul și îl duce în fereastra Mașina, de unde te legi prin WiFi și pornești. Programul e același cu cel de pe
    calculator.
- Un proiect deschis nu se șterge: cel al filei de acum are „Șterge” oprit (deschide întâi alt proiect), iar pentru unul
  deschis în altă filă fereastra spune să-l închizi acolo.
- Un proiect din Proiecte șterse, deschis din nou (din adresa lui sau dintr-o filă readusă de browser), se întoarce
  singur în listă: un proiect în care lucrezi nu e șters.
- Lista stă în **acest browser**, ca proiectele: nu pleacă nicăieri. Dacă se pierde, se reface singură din versiunile
  păstrate, cu numele „Proiect N”.
- O filă își ține proiectul la reîncărcare; o filă nouă îl deschide pe ultimul deschis în browser. Adresa
  `…#proiect=<id>` deschide direct un proiect.
- **Numele proiectului** stă în titlul filei browserului („Raft · CNC Vector Studio”), deci le deosebești între file.
  Fiecare proiect își ține și foaia activă.
- **Cu o lucrare pornită pe mașină** din fila de acum, proiectul filei nu se schimbă (reîncărcarea ar opri lucrarea):
  „Deschide” și „Creează și deschide” sunt oprite, cu motivul scris sus; „În filă nouă” merge.

## Testul pas cu pas
%% capitol: test

Pe instanța de test, adresa aplicației cu `?test` la capăt deschide testul uneltelor de desen într-un panou plutitor, pe care
îl muți trăgând de titlu și îl strângi cu ▾. Fiecare pas spune ce faci și
ce trebuie să vezi; marchezi **Bine**, **Nu** sau **Sărit** și poți scrie o notă. **Poză** salvează imaginea planșei
(desenul, riglele, ghidajele, mânerele, traseul) în browser: nimic nu pleacă pe server. **Descarcă raportul** scrie un singur
fișier HTML, cu rezultatele, notele și pozele, de trimis mai departe. Lista de sus duce la orice pas. Rezultatele rămân și
după reîncărcare; **Începe din nou** le șterge, după o confirmare.

Tot pe instanța de test, o sugestie pentru owner, cu poza planșei, se trimite din meniul **Cont** (vezi
[Contul](#cont)).

## Contul
%% capitol: cont
%% acopera: editare.cont, editare.sugestie, editare.admin

Butonul **Cont** din colțul din dreapta-sus, lângă butonul temei (titlul lui: „Contul: logarea, planul, raportările și
manualul”), deschide meniul contului. Logat, butonul arată inițialele și primul nume. Sus în meniu stau numele și planul de
azi, cu zilele de probă rămase; fără cont, „Nu ești logat”. Rândurile:

- **Contul meu…** (logat) sau **Intră sau creează cont…** (fără cont) deschide panoul contului, de mai jos;
- **Abonamentul…** (cu contul deschis) deschide panoul abonamentului: planul de acum (proba cu zilele rămase, nivelul, data
  reînnoirii sau a sfârșitului, plata eșuată și până când mai ține), planurile de vânzare cu ce conțin, cu prețul lunar sau
  anual, **Alege** (plata, la Stripe) și **Gestionează plata și facturile** (cardul, facturile, schimbarea planului,
  anularea, tot la Stripe). Cât plata e de probă, panoul spune **MOD DE TEST**: se plătește cu cardurile de test ale Stripe
  și nu se încasează nimic. Unde plata nu e pornită încă, panoul spune „Plata vine în curând”, iar proba și planurile date
  de echipă merg mai departe. Panoul cere internet;
- **Raportările mele** (cu contul deschis) arată raportările tale, cele mai noi întâi, cu starea lor (trimisă, în lucru,
  rezolvată) și răspunsurile echipei, mai jos;
- **Manualul** (`F1`) deschide manualul acesta;
- **Raportează o problemă…** (cu contul deschis) trimite echipei o problemă, o idee sau o întrebare, mai jos;
- **Trimite o sugestie…**, doar pe instanța de test (titlul lui: „Trimite o sugestie: pentru owner, cu poza planșei”), face
  poza planșei, o ține în browser și deschide pagina `/admin` pe fila **Sugestii**, într-o filă nouă. Intri cu contul tău de
  personal și scrii sugestia, iar poza pleacă odată cu ea; înainte s-o trimiți, o poți scoate. Dacă browserul nu deschide
  fila, un mesaj îți dă legătura spre ea;
- **Ieși din cont** (logat) închide contul în browserul acesta.

Meniul merge și din tastatură: săgețile trec între rânduri, Enter alege, Escape îl închide. Panoul contului și raportările cer
internet: fără rețea nu se deschid, dar aplicația merge mai departe cu ultimul drept primit.

**Admin.** Cu un cont al personalului, în meniul de sus, între filele ferestrelor și căutare, apare butonul **Admin** (titlul
lui: „Administrarea, într-o filă nouă (doar pentru personal)”). Deschide pagina de administrare într-o filă nouă, iar proiectul
rămâne deschis în fila de acum. Cu un cont de client sau fără cont, butonul nu apare; pe telefon, nici atât.

- **Raportează o problemă…:** alegi ce trimiți (o problemă, o idee sau o întrebare), scrii ce s-a întâmplat și, dacă vrei,
  bifezi **Atașează poza planșei**. Cu **Atașează proiectul (ca echipa să-l deschidă)** pleacă și proiectul deschis, exact cum
  îl ai, comprimat; sub bifă se vede cât are. Se pot atașa cel mult 10 MB: un proiect mai mare nu pleacă, iar fără bifă nu
  pleacă deloc. Cu **Atașează ultimii pași din aplicație** pleacă și ce ai făcut chiar înainte să deschizi raportarea
  (acțiunile, ferestrele, uneltele și dialogurile, cu rezultatul lor, fără desen și fără ce ai scris), ca echipa să poată
  reface pașii. Sub text, **Ce mai pleacă odată cu raportarea** arată tot ce pleacă în plus: versiunea aplicației, limba,
  planul, browserul, amprentele erorilor din sesiunea asta (doar amprentele, fără conținutul erorilor, ca echipa să le
  găsească în jurnalul ei) și, cu bifele, pașii și proiectul. **Trimite** o trimite; un cont trimite cel mult 10 raportări pe zi.
- **Raportările mele:** un răspuns nou al echipei pune un punct pe butonul **Cont** și numărul raportărilor cu răspuns nou pe
  rândul **Raportările mele**. Când deschizi lista, răspunsurile noi sunt marcate, iar semnul se stinge. O raportare cu
  proiectul atașat îi arată mărimea. Raportările rezolvate se șterg singure, cu poza și proiectul lor, după perioada de
  păstrare (implicit un an de la rezolvare; vezi nota de confidențialitate din panoul contului).

- **Logarea:** **Intră cu Google**, sau adresa de e-mail și parola, cu **Intră**. **Creează cont** face un cont nou cu parolă
  și trimite un e-mail de confirmare; după ce deschizi linkul din el, apeși **Am confirmat**. **Am uitat parola** trimite un
  e-mail de resetare.
- **Proba:** un cont nou are 14 zile de probă, fără card, cu toate funcțiile. Pornește la prima logare cu adresa confirmată
  (cu Google, adresa e deja confirmată). Panoul arată câte zile au rămas.
- **După probă:** exportul G-code și pornirea programului din panoul mașinii se opresc; desenul, operațiile, traseul și
  exportul vectorial rămân. Echipa poate da un plan gratuit. Comenzile manuale ale mașinii (jog, zero, oprirea) rămân mereu.
- **Fără internet:** aplicația ține dreptul primit 7 zile (cât setează echipa) de la ultima confirmare, apoi cere o conexiune
  ca să-l reconfirme. La fiecare pornire cu rețea, dreptul se reconfirmă singur.
- **Numele** afișat se schimbă din panou, iar **Ieși** închide contul în browserul acesta.

Fără cont, aplicația merge ca până acum. Dedesubt, **Ce date ținem** spune ce păstrăm despre cont (și despre raportări) și
de ce.

## Extensiile
%% capitol: extensii
%% acopera: extensii.buton, extensii.trimite-selectia, extensii.biblioteca, extensii.din-fisier, extensii.easy3draw

O extensie adaugă aplicației o fereastră a ei, de exemplu Easy 3Draw. Nu face parte din aplicație: o instalezi
tu, iar interfața aplicației rămâne aceeași.

- Butonul **Extensii** (piesa de puzzle de lângă numele instanței) deschide meniul: extensiile instalate, fiecare cu semnul
  ei (una fără semn are piesa de puzzle), apoi **Biblioteca extensiilor…**. Un clic pe o extensie îi deschide fereastra, iar
  semnul ei stă și pe fila ei. O extensie instalată se deschide și din **Caută o comandă** (Ctrl+K): „Deschide Easy
  3Draw”. Un punct pe buton spune că o extensie instalată are o versiune nouă în bibliotecă: aplicația o știe de când ai
  deschis ultima dată meniul sau biblioteca (la pornire nu cere nimic), iar punctul pleacă după actualizare sau scoatere. Când biblioteca are o versiune mai nouă a unei extensii instalate, rândul ei arată versiunile
  („18.6.0 → 18.20.0”) și **Actualizează**: o aduce dintr-un clic, cu datele ei. O extensie deschisă își salvează întâi
  lucrul, apoi se redeschide singură la versiunea nouă, fără să-ți schimbe fereastra (dacă ai instalat-o din fereastra
  Mașina, rămâi în Mașina); dacă are modificări pe care nu le poate salva, te întreabă înainte,
  iar **Rămân** oprește actualizarea. Dacă versiunea nouă cere ceva în plus, o
  fereastră spune întâi ce cere și ce e nou de la versiunea ta, iar acolo **Actualizează** o instalează; la capăt, **Deschide** îi deschide fereastra, iar
  **Închide** o lasă pentru mai târziu.
- **Biblioteca extensiilor** e o fereastră, deschisă din meniu sau din **Caută o comandă** (Ctrl+K), de oriunde: în stânga
  lista, în dreapta pagina extensiei alese. **Din bibliotecă** arată extensiile
  noastre, publicate odată cu aplicația, de exemplu Easy 3Draw; **Instalate**, pe cele din browserul acesta, și pe cele
  venite din afara bibliotecii. Pagina unei extensii are semnul și numele ei, cine o publică, versiunea și mărimea, câteva
  capturi (la birou, un clic pe una o mărește: ← și → trec la celelalte, Escape o închide), descrierea, **Ce poate face** (câte un rând pentru fiecare lucru pe care îl cere extensia, cu cel mai sensibil,
  mașina, primul și marcat) și **Ce e nou** (cu data fiecărei versiuni, unde e scrisă). Gestul
  stă sus, în pagină: **Instalează** descarcă pachetul, îl verifică după amprenta lui din bibliotecă și îl pune în browserul
  acesta (merge și offline); **Actualizează la …** aduce versiunea nouă, cu datele ei, iar „Ce e nou” arată atunci doar ce a
  apărut de la versiunea ta; **Deschide** îi deschide fereastra; **Scoate** o șterge, după o întrebare (și când biblioteca are o versiune nouă). Pe telefon, lista și
  pagina vin pe rând: un rând deschide pagina lui, iar **Înapoi la listă** (‹) te întoarce. De la tastatură: ← și →
  schimbă fila, ↑ și ↓ mută între rândurile listei, Enter deschide pagina rândului, iar Escape închide biblioteca. Biblioteca se citește la fiecare
  deschidere și are nevoie de internet; fără el, fereastra trece singură pe **Instalate** (extensiile instalate merg ca
  până acum), iar **Reîncearcă** cere biblioteca din nou. Fără nicio extensie instalată, pagina îți arată cele două
  drumuri din afara bibliotecii. Un link de forma `…/#biblioteca=trenulet` deschide biblioteca pe pagina lui Easy
  3Draw; nimic nu se descarcă fără clicul tău.
- Sub capul ferestrei, **Caută o extensie** filtrează lista la fiecare literă: caută în numele extensiei (oriunde în el),
  apoi în descriere, în autor și în categorii (la început de cuvânt), fără diacritice și fără majuscule; cu mai multe
  cuvinte, trebuie găsite toate. Lângă câmp vezi câte au rămas („2 din 5”). „/” duce în câmp, ↓ trece în listă, Enter
  deschide prima extensie găsită, iar Escape golește întâi câmpul. Alături, **Categorii**: rafturile pe care stau extensiile
  listei, fiecare cu numărul ei (Desen și forme, CNC și trasee, Imprimare 3D, Mașina, Jucării și modele); un clic pe una
  arată doar extensiile ei, iar **Toate** le arată din nou. O extensie poate sta pe cel mult trei rafturi: pagina ei le
  spune sub nume, iar un clic pe unul îl alege. Când căutarea nu găsește nimic pe raftul ales, dar ar găsi pe altele,
  **Caută în toate categoriile** o spune, cu numărul lor; **Arată toate extensiile** șterge și căutarea, și raftul. Amândouă
  țin cât e deschisă fereastra, iar textul căutat nu pleacă din browser. O extensie din afara bibliotecii nu stă pe niciun
  raft; fără internet, categoriile lipsesc (vin odată cu biblioteca), dar căutarea merge pe numele extensiilor instalate.
- La capătul listei, „Din afara bibliotecii”: **Instalează din fișier (.zip)…** primește un pachet `.zip`, iar **Instalează
  din adresă…** cere **Adresa pachetului** (HTTPS), apoi **Descarcă**; gazda trebuie să permită descărcarea din alte pagini,
  altfel descarci tu fișierul și îl instalezi din fișier. Un link de forma `…/#instaleaza=<adresa>` deschide aceeași
  fereastră, cu adresa completată; nimic nu se descarcă fără clicul tău. Un pachet instalat așa vine din afara bibliotecii,
  iar fereastra îl spune. Un pachet `.zip` de extensie lăsat pe planșă deschide aceeași fereastră de confirmare; altă arhivă
  `.zip` rămâne la Import, care spune că arhivele nu se importă.
- Înainte de instalarea unui astfel de pachet, fereastra te întreabă cu numele extensiei („Instalezi „Easy 3Draw”?”) și
  arată semnul ei, versiunea, de unde vine pachetul, fișierele și mărimea lor și, dacă e cazul, versiunea pe care o
  înlocuiește. Sub **Ce poate face**
  stă câte un rând pentru fiecare lucru pe care îl cere extensia (de exemplu, **Datele în browser**: își ține datele în
  browserul acesta). La o versiune nouă care cere ceva în plus, lista **Versiunea nouă poate și** stă prima, evidențiată.
  **Instalează** o pune în browserul acesta (merge și offline); **Renunță** nu schimbă nimic. Fereastra spune și ce nu poate
  opri browserul: legăturile directe între browsere (WebRTC) ale extensiei; de aceea, instalează doar extensii în care ai
  încredere.
- Un pachet stricat sau greșit se refuză într-o fereastră a lui, „Pachetul nu se poate instala”, cu numele fișierului (sau
  adresa) și motivul, pe înțeles. **Alege alt fișier…** deschide din nou alegerea fișierului, **Altă adresă…** te întoarce
  la adresă, iar **Închide** nu schimbă nimic. Când un pachet din bibliotecă nu s-a putut descărca, **Încearcă din nou** îl
  cere iar.
- O extensie care a cerut asta își ține datele (de exemplu, circuitele ei) în browserul acesta, cel mult 16 MB. O versiune
  nouă a ei le păstrează.
- O extensie care a cerut asta poate salva fișiere (de exemplu, G-code-ul sau piesele de printat) ca descărcări obișnuite
  ale browserului: doar date și desene (`.zip`, `.json`, `.gcode`, `.stl` și altele asemenea), cel mult 64 MB unul, nu
  programe sau pagini.
- O extensie care a cerut asta vede dacă ești conectat la cvs2, cu ce nume și ce plan, doar pentru citire: nu vede adresa,
  parola sau proiectele. Easy 3Draw îl arată la **Circuite**; intrarea sau ieșirea din cont (și din altă filă)
  ajunge în extensie pe loc.
- Extensia ia tema aplicației: luminoasă sau întunecată (cea aleasă cu **Tema**), culorile și fonturile; o temă schimbată
  ajunge în extensie pe loc. Easy 3Draw își păstrează doar culorile lui: masa, lemnul, cărămizile, verdele de
  semnal.
- Extensia primește și limba aplicației. Easy 3Draw vorbește română sau engleză, după **Limba** din bara de sus;
  la o limbă schimbată, repornește singur, după ce își salvează lucrul (circuitul, setările, atelierul). Comentariile din
  G-code rămân în română, ca în exportul aplicației.
- Un clic pe o extensie din meniu îi deschide fereastra: lângă **Proiectare** și **Mașina** apare o filă cu numele ei (un
  nume lung e tăiat cu „…”), iar în meniu rândul ei e marcat cu un punct și „deschisă”. Dedesubt,
  pe tot ecranul, stă extensia. Treci oricând la altă fereastră: extensia rămâne deschisă, cu ce ai lucrat în ea, iar
  o comandă a desenului aleasă din **Caută o comandă** te duce întâi la Proiectare. **×**, lângă numele ei, închide
  extensia: întâi îi lasă câteva secunde să salveze ce avea de salvat (Easy 3Draw își salvează atunci circuitul,
  setările și atelierul). Dacă tot rămân modificări nesalvate, te întreabă: **Rămân** (sau Escape) o lasă deschisă, **Închide
  oricum** o închide, iar modificările se pierd. La fel, cât extensia are modificări nesalvate, reîncărcarea sau închiderea
  filei te întreabă, prin fereastra browserului. După o reîncărcare a paginii, aplicația redeschide extensia în care erai;
  una pe care ai închis-o, sau care n-a pornit, nu se redeschide. F1 deschide capitolul acesta.
- Dacă o extensie nu pornește, fereastra ei o spune („… n-a pornit”) și îți dă trei ieșiri: **Încearcă din nou** o pornește
  iar, **Vezi în bibliotecă** îi deschide pagina (de unde o poți actualiza sau scoate), iar **Închide** o închide. Desenul și
  proiectele tale nu sunt atinse. Sub **Detalii** stau eroarea, versiunea și de unde a venit pachetul, de trimis autorului
  ei (**Copiază**). Aceleași ieșiri apar și când pornirea trece de 10 secunde („… pornește greu…”), fără ca pornirea să se
  oprească.
- O extensie care a cerut asta poate folosi mașina, prin fereastra **Mașina**: vede starea ei (legătura, lucrarea cu
  procentul, programul încărcat), încarcă un program G-code, verificat la fel ca unul adus cu **Fișier…** (fereastra Mașina
  scrie lângă el de la cine e), pune pauză și oprește lucrarea. Ca să pornească sau să reia lucrarea, te întreabă întâi,
  într-o fereastră a aplicației: ce extensie cere, ce program (numele, liniile, începutul amprentei) și ce se reia. Butonul
  care mișcă mașina se poate apăsa abia după o secundă, iar **Nu** sau Escape nu trimit nimic. Conectarea, jog-ul, zero-ul,
  palparea, deblocarea, comenzile manuale și continuarea după o oprire din program rămân în fereastra Mașina. Pe instanța
  live, deocamdată, extensiile nu folosesc mașina.
- O astfel de extensie poate trimite și o lucrare întreagă (de exemplu, „Trimite la cvs2” din Easy 3Draw): vine
  în dialogul **Lucrare primită**, ca de la o aplicație deschisă alături, cu extensia drept origine.
- O extensie cu permisiunea **Piesele la imprimantă** trimite piese la imprimanta 3D (capitolul Imprimanta).
- **Cât mașina se mișcă** (o lucrare pornită, și în pauză, la o oprire din program sau la o schimbare de sculă; ori o procedură
  pornită de tine: palparea, jog-ul, homing-ul; și cât axul merge, ori o comandă încă n-a primit răspuns, iar mașina nu și-a
  trimis starea de după ea; și după o legătură pierdută cât mașina putea încă să se miște, până o reconectezi oprită sau
  apeși **Mașina s-a oprit** în fereastra Mașina), nicio cerere a unei extensii nu schimbă fereastra și nu deschide un dialog:
  **Oprește** și **Pauza** rămân sub mână. La fel un link al extensiilor deschis în fila aceasta (instalarea, o pagină a
  bibliotecii): așteaptă în bandă, „Link”, cu **Deschide**. Cererile așteaptă în banda extensiilor, în bara de jos, fiecare cu
  „Extensie” (cu semnul ei, dacă e instalată), „Aplicație” sau „Link” înaintea textului, întregi, apoi numele extensiei și
  „(extensie)”: piesele trimise la imprimantă (**Deschide Imprimanta**; fila Imprimanta are și
  ea un semn), un desen propus (**Deschide Importul**), o lucrare trimisă (**Vezi lucrarea primită**), o pornire, o reluare sau
  o înlocuire a programului care cere confirmarea (**Vezi cererea**), întrebarea de la închiderea ei, când are lucru nesalvat
  (**Vezi întrebarea**; **×** e **Rămâne deschisă**), un fișier pe care vrea să-l descarce (**Descarcă**: browserul poate
  deschide atunci fereastra „Salvează ca”, peste pagină; **×** e **Renunță la fișier**), sau fereastra ei, când n-a trimis
  nicio piesă la **Din Easy 3Draw…** (**Arată extensia**). Tot acolo așteaptă o lucrare trimisă de aplicația care a deschis
  fila (capitolul Mașina), cu numele ei și „(aplicația care a deschis fila)”. Din fiecare fel stă doar ultima cerere: una nouă o înlocuiește pe cea de dinainte și o spune („a
  trimis din nou”). **×** renunță la ea (de exemplu, **Renunță la piese**). Banda stă pe un singur rând și nu mută și nu
  acoperă nimic din fereastra Mașina: cu o cerere, textul ei e tăiat cu „…” (întreg când ții mausul pe el); de la două cereri,
  sau pe telefon, banda e un singur buton, „N cereri ale extensiilor”, care desface lista deasupra, fără să acopere
  **Oprește**, **Pauza** sau butoanele conectării (lista stă între ele și bara de jos, ori deasupra lor); Escape sau un clic în
  afară o strâng. Desenul și fișierul rămân în bandă și după ce extensia se închide; lucrarea, confirmarea, întrebarea și
  cererea de a o arăta pleacă odată cu ea, iar piesele ei, cu o veste: extensia s-a închis, deci piesele n-au mai ajuns la
  imprimantă (**Am înțeles**; deschide-o din nou și trimite-le încă o dată). Când extensia pornește din nou (cere ea asta, ori
  instalezi o versiune nouă peste ea), vestea spune „a pornit din nou”. Vestile stau câte una pe extensie, una lângă alta, și
  rămân până le închizi. O cerere pe care aplicația n-o mai poate deschide la clicul tău (de exemplu, desenul propus,
  cu fila trecută între timp doar pe citire) pleacă fără nimic altceva. Piesele trimise la imprimantă cât e deschis un alt
  dialog așteaptă și ele în bandă, ca să nu se piardă. Cât dialogul **Lucrare primită** e deschis, o lucrare nouă a extensiei nu-l schimbă (extensia primește
  „ocupat”), iar **Nu** și Escape îl închid oricum, și cât se verifică fișierele. Un program trimis de o extensie peste altul se
  citește abia la clicul tău pe **Vezi cererea**; cât mașina se mișcă, unul pus într-un sender gol se refuză („in-miscare”),
  iar dacă pornești mașina cât se citește ori cât se verifică, nu se mai pune. Clicul pe **Vezi cererea** (ori pe **Deschide
  Imprimanta**) pornește doar citirea și verificarea programului (ori a plaselor): cât durează, butonul spune „Se pregătește…”,
  iar verificarea nu ține pagina blocată. La capăt, dacă mașina stă, confirmarea (ori fereastra Imprimanta) se deschide
  singură; dacă se mișcă, ori nu se știe încă dacă stă (imediat după o comandă), cererea rămâne în bandă, gata, iar clicul
  următor o deschide pe loc. Orice fereastră deschisă din bandă (confirmarea, lucrarea primită, întrebarea de la închidere,
  **Importă**, instalarea, biblioteca, „Din Easy 3Draw”) are sus, cât mașina se mișcă, **Oprește**, roșu: aceeași oprire ca în
  fereastra Mașina; Escape rămâne **Nu** (ori închiderea ferestrei), iar focusul stă tot pe **Nu**. Cât rulează o lucrare,
  clicul nu mai citește programul: extensia primește „in-lucru”. Imediat după o comandă, cererea așteaptă cel mult o secundă
  starea următoare a mașinii.
  Un program pe care tu îl încarci cu **Fișier…** cât extensia își citește programul rămâne al tău: cererea extensiei se
  refuză („schimbat”), iar dacă o trimite din nou, îți cere voie. La fel, plasele trimise la imprimantă se citesc abia când
  cererea se deschide, iar fereastra Imprimanta se deschide singură doar dacă mașina stă încă și după citire; altfel piesele
  așteaptă în bandă. Plasele care, citite, nu se pot citi (o plasă stricată) se spun în bandă. Cât mașina se mișcă, nicio extensie nu se instalează și nu se actualizează: din meniu,
  din bibliotecă, dintr-un fișier sau dintr-un link vine refuzul, „după lucrare”, cu **Închide** și Escape; o actualizare
  începută cu mașina oprită se oprește dacă între timp pornești o lucrare, iar extensia deschisă trece pe versiunea nouă abia
  data viitoare când o deschizi. Fereastra unei instalări (și pagina bibliotecii) se închide cu **Renunță** și Escape în orice
  pas, și cât se descarcă pachetul, cât își salvează extensia deschisă lucrul ori cât se scrie: scrierea se oprește, deci
  extensia nu se instalează; doar în câteva milisecunde de la capătul scrierii, Renunță nu o mai poate întoarce. Cu mașina oprită, cererea trece direct, ca înainte, iar una de același fel din bandă pleacă. O extensie care se
  închide singură cât mașina se mișcă, cu fereastra ei în față, te lasă în fereastra Mașina.
- O extensie care a cerut asta primește forme din desen și îți propune forme pentru desen. Alege forme pe planșă: în bara
  selecției apare **Trimite la extensie**, cu numele extensiei deschise (de exemplu, **Trimite la Easy 3Draw**;
  și în **Caută o comandă**). Contururile alese pleacă spre extensie, în mm, iar fereastra ei se deschide; Easy 3Draw le
  ridică în 3D, în atelier, la **Din cvs2**. Extensia nu vede desenul altfel. Invers, o extensie îți poate
  propune un fișier SVG sau DXF (Easy 3Draw: o placă din exportul CNC, cu **În desenul cvs2**): se deschide
  fereastra **Importă**, cu „Propus de” și numele extensiei, iar nimic nu intră în desen până nu apeși **Importă**.
- Easy 3Draw folosește mașina și din exportul lui CNC, la „Pe mașină, prin cvs2”: încarcă un fișier, îl pornește
  (cu întrebarea de mai sus), pune pauză, îl reia și îl oprește. Starea mașinii stă deasupra butoanelor.
- Extensia rulează izolată: nu vede proiectele sau portul mașinii și nu iese pe internet; din cont vede doar ce i-ai dat voie
  (mai sus); vorbește cu aplicația doar prin ce îi dă aceasta. Numele ei apare mereu cu „(extensie)” lângă el, iar un pachet
  al cărui nume are ghilimele, caractere invizibile sau care întorc textul se refuză la instalare: o extensie nu poate scrie
  în numele aplicației.
- Pagina unei extensii instalate spune de unde a venit, când și cât ocupă datele ei. **Scoate** te întreabă întâi și spune
  ce se pierde: extensia și datele ei din browserul acesta (de exemplu, circuitele salvate), care nu se pot aduce înapoi.
  Acolo, **Scoate** o șterge, iar **Păstrează** (sau Escape) te întoarce la pagină.

## Scurtăturile
%% capitol: scurtaturi

O fereastră deschisă din tastatură (o tastă, sau Enter pe un rând al paletei sau al unui meniu) întoarce, la închidere,
focusul pe butonul de pe care ai deschis-o, ca Tab să continue de acolo. Deschisă cu mausul, lasă focusul pe pagină, deci
tastele desenului (R, săgețile) merg imediat.

| Tasta | Ce face |
|---|---|
| `Ctrl+Z` | Anulează |
| `Ctrl+Y`, `Ctrl+Shift+Z`, `Ctrl+Shift+Y` | Reface |
| `Ctrl+D` | Duplică |
| `Ctrl+X` | Decupează |
| `Ctrl+C` | Copiază |
| `Ctrl+V` | Lipește |
| `Ctrl+Shift+V` | Lipește pe loc |
| `Ctrl+G` | Grupează |
| `Ctrl+Shift+G` | Degrupează |
| `Ctrl+J` | Leagă căile |
| `Delete` | Șterge selecția |
| `Ctrl+K` | Caută o comandă |
| `Ctrl+,` | Setări |
| `Ctrl+O` | Proiectele |
| `Ctrl+S` | Salvează în fișier (proiectul legat de un fișier; altfel, panoul „Salvează ca fișier…”) |
| `Home` | Arată toată foaia |
| `PageUp`, `PageDown` | Foaia de dinainte, Foaia următoare (foaia activă, după lista foilor) |
| `T` | Arată traseul |
| `V` `S` `N` `K` `B` `R` `O` `E` `L` `A` `P` `X` `D` | uneltele: Selecție, Transformare, Noduri, Cuțit, Pen, Dreptunghi, Cerc, Elipsă, Linie, Arc, Poligon, Text, Cote (tasta e scrisă și în colțul butonului; Cote stă în extensia barei) |
| `M` | unealta Cote, pe Măsoară |
| `Shift+H`, `Shift+V` | Oglindește orizontal, Oglindește vertical |
| săgețile | mută selecția 1 mm (Shift: 10 mm, Alt: 0,1 mm); în vederea 3D, rotesc placa |
| `Alt+←`, `Alt+→` (în textul uneltei Text) | spațiul între literele alese, cu 0,1 mm mai strâns / mai larg |
| `Shift` + clic, `Shift` + tragere | adaugă la selecție (la clic, o formă aleasă deja iese din ea) |
| `Shift+L` | pornește sau oprește lipirea, și cât tragi |
| `Alt`, cât tragi o formă, un ghidaj sau un nod (și cu Pen) | inversează lipirea |
| `Shift` / `Ctrl` / `Alt`, cât tragi un mâner (unealta Transformare) | proporțional pe orice mâner / liber pe orice mâner / față de ancoră (implicit centrul); se pot ține împreună, iar cu Shift și Ctrl câștigă Shift |
| dublu clic pe ținta ancorei (unealta Transformare) | ancora înapoi în punctul ales în selector |
| `Shift` / `Ctrl` / `Alt`, cât desenezi | pătrat, cerc, pași de 15° / fără proporție (cercul devine elipsă) / din centru (linia, din mijloc) |
| `Delete`, `Backspace` (cu unealta Noduri și un nod ales) | scoate nodul ales |
| `Delete`, săgețile, `Esc` (cu unealta Cote și o cotă aleasă) | șterge cota / îi mută linia / o lasă |
| `Enter` (cu unealta Cote, pe Măsoară) | păstrează măsura ca o cotă aliniată; cu cursorul pe un colț, unghiul lui |
| `Enter` (cu unealta Pen) | termină calea începută |
| `Ctrl+Z`, `Ctrl+Y` (cu unealta Pen și o cale începută) | anulează / reface ultimul pas al căii |
| `Ctrl+Shift+Z` (imediat după o cale terminată cu Pen) | redeschide calea, cu pașii ei |
| `Backspace`, `Delete` (cu unealta Pen și o cale începută) | scoate ultimul nod pus |
| `Alt`, cât tragi un mâner (unealta Noduri) | desparte mânerele nodului; pe cele despărțite, le unește din nou |
| `Esc` | anulează forma sau calea începută, lasă nodul ales, întoarce la Selecție, închide vederea 3D și ferestrele |
| `F1` | manualul, la capitolul de acum |
| `F6`, `Shift+F6` | trece prin zonele ecranului, înainte sau înapoi: meniul de sus, bara de sus, extensia ei, uneltele (în Atelier), desenul, butoanele de pe planșă (în Atelier), bara selecției, panourile, bara de jos; în Mașina, meniul și fereastra. Focusul stă pe primul buton al zonei; în desen, tastele editării merg din nou. O zonă care nu se vede se sare |
| `Shift+F10`, tasta Meniu | meniul de clic dreapta, pe selecție (fără selecție, în mijlocul foii); săgețile trec între rânduri, Enter alege, Esc îl închide. Dintr-un câmp, tasta rămâne a câmpului |

Pe Mac, `Ctrl` e `⌘`.
