# ADR 0382: Îmbinările reliefului și anvelopa pe relief

**Starea:** propus pe 26.12.2026, cu recomandările aplicate. Owner-ul, pe 26.12 („Vreau sa avansam mai repede pa partea de 3d in
general”), a pornit linia „Îmbinări pe relief”, cu „Cu recomandările (Recommended)” la întrebarea despre întrebările de
proiectare ale liniilor noi: linia nu așteaptă răspunsurile, implementează recomandarea și o spune. Linia 3D a îmbinărilor,
feliile **22.B↑a…** (etapa 22 din `PLAN.md` §5.3, „Relieful 3”).

**Închide:** rândul 72 din prag („Îmbinări: contour blend, 3D blend, mirror-merge, relief lipit pe vector, cookie cutter”) și
partea de relief a rândului 28 („Deformare în anvelopă (între două curbe), pentru vectori și reliefuri”; vectorii și textul,
ADR 0184). Pe 07.12, anvelopa pe relief fusese lăsată pe mai târziu (ADR 0184, „Nu e al liniei: 10.6↑c”); pe 26.12, owner-ul a
ales să intre acum, în linia aceasta.

**Continuă:**
- ADR 0310 (relieful: straturile, golul care nu atinge compusul, calculul în workere, determinist), ADR 0311 (dalele);
- ADR 0320 (straturile, editate prin `document.forma`, câte un pas de anulare);
- ADR 0325 §2–§5 (Zero, operațiile pe strat, estomparea): **răspunsul 2a, „o operație pe un strat îl coace”**, se aplică și
  aici: fiecare îmbinare scrie o hartă nouă, cu un pas de anulare, iar un strat cu rețetă devine copt, spus înainte;
- ADR 0184 (anvelopa vectorilor: ghidurile, ghidul de jos după media lui y pe lungime, ghidarea pe lungime sau pe X).

## Ce e azi

Relieful are straturi din imagine, din formă, din text, din simulare și din model, cu operațiile pe strat (scalarea, negativul,
limita, planul, netezirea, offsetul, pantele), Zero și Zero Rest și estomparea ca mască. Lipsesc: o jumătate oglindită peste
cealaltă, relieful tăiat după un contur cu marginea teșită, coborârea lină spre un contur, trecerea lină dintre două straturi,
anvelopa și relieful lipit pe un vector.

## Decizia (recomandarea, implementată)

Toate șase sunt operații pe **un strat ales** al reliefului ales (implicit cel de sus), în workerul reliefului, cu stratul
copt și un pas de anulare: o secțiune nouă a panoului, **Îmbinări și deformări**, sub Estomparea. Vectorii necesari sunt cei
aleși alături de relief, ca la Zero și la estompare. Fără schemă nouă: documentul rămâne v47.

### 1. Oglindirea (mirror-merge)

Jumătatea aleasă a stratului se copiază, oglindită, peste cealaltă, față de mijlocul grilei: **stânga peste dreapta**, dreapta
peste stânga, jos peste sus, sus peste jos (pe axele reliefului, deci și pe un relief rotit). Celula i a jumătății acoperite ia
valoarea celulei nx − 1 − i, bit cu bit (golul rămâne gol); cu un număr impar de coloane, coloana din mijloc rămâne. Jumătățile
se întâlnesc la axă fără treaptă, fiindcă sunt aceeași.

*Pe hârtie:* rampa z = u (centrele celulelor), stânga peste dreapta, dă acoperișul z = min(u, W − u).

### 2. Decuparea după contur (cookie cutter)

În afara regiunii vectorilor închiși aleși (par-impar), celulele devin goale. Marginea:
- **dreaptă:** înăuntru, stratul neatins (e Zero Rest cu golul, spus în panou);
- **teșită, cu unghiul α față de planul plăcii (implicit, recomandat 45°):** înăuntru, |z| cel mult d · tan α, cu semnul lui z,
  unde d e distanța exactă de la centrul celulei la contur (aceeași cu a stratului din formă, ADR 0325 §1, la scara foii).
  Marginea urcă din planul zero, la contur, ca un con.

*Pe hârtie:* platoul de H tăiat de cercul de rază R, teșit la 45°: z(r) = min(H, R − r).

### 3. Îmbinarea spre contur (contour blend)

Înăuntrul regiunii, pe o bandă de lățimea w de la contur, stratul se apropie lin de înălțimea h a conturului (implicit 0, planul
zero): z′ = h + (z − h) · f(min(1, d / w)). În afara regiunii și dincolo de bandă, stratul rămâne. h mai sus decât z ridică
relieful spre contur; mai jos, îl coboară. Profilul f:
- **liniar** f(t) = t;
- **lin (recomandat, implicit)** f(t) = t²(3 − 2t): fără treaptă de pantă nici la contur, nici la capătul benzii;
- **rotunjit** f(t) = √(1 − (1 − t)²): marginea racordată cu un sfert de cerc (în coordonatele benzii).

Golul rămâne gol. h are plafonul grosimii celei mai mari a foii din document (1 000 mm, în valoare absolută; 22.B↑-2): peste el,
cotele n-ar mai avea sens pentru CAM, iar de la ~3,4 · 10³⁸ n-ar mai încăpea într-o dală.

*Pe hârtie:* platoul de H pe cercul de rază R, liniar, cu h = 0: z(r) = H · min(1, (R − r) / w).

### 4. Trecerea între două straturi (3D blend)

Stratul ales devine, celulă cu celulă, z′ = t · A + (1 − t) · B, cu B un alt strat al reliefului ales (rămâne neatins) și
ponderea t în [0, 1] din aceeași regulă ca estomparea (ADR 0325 §5): **liniară** între două puncte (implicit de la mijlocul
laturii din stânga la cel din dreapta: A întreg la stânga, B la dreapta), **radială** din centru, sau **între două contururi**
(A întreg pe vectorii aleși, B pe ultimul ales). Profilul ponderii: liniar sau **lin (recomandat)**, t → t²(3 − 2t). Un gol al
unuia dintre straturi, cu celălalt plin, se ia 0 (trecerea coboară lin spre planul zero acolo); golul amândurora rămâne gol.

*Pe hârtie:* A = 0, B = H, liniar, implicit: z = H · (i + 0,5) / nx.

### 5. Anvelopa pe relief

Stratul ales se întinde între două ghiduri, ca vectorii în ADR 0184 §3: **ghidurile** sunt cei doi vectori deschiși aleși
alături de relief (fiecare o singură cale, cu lungime), în orice ordine; **jos** e cel cu media y mai mică pe lungime. Totul se
face **în sistemul grilei reliefului**, la scara foii (contururile duse ca la stratul din formă): pe un relief nerotit e foaia,
pe unul rotit, axele lui.
- **Cutia** e cea a celulelor pline ale stratului, [i₀ · c, (i₁ + 1) · c] × [j₀ · c, (j₁ + 1) · c] (un strat plin: tot relieful).
- **Harta** e a ADR 0184: P(u, v) = (1 − v) · J(u) + v · S(u), cu ghidarea **pe lungime (implicit)** sau **pe X** (ghidul doar
  într-un sens pe X și peste toată lățimea cutiei; altfel refuzul `ghid-x`).
- **Calculul, invers și exact:** ghidurile se aplatizează, deterministic (arcele înjumătățite din bulge, cubicele cu de
  Casteljau până când controalele stau la 0,001 mm de coardă, segmentul, nu dreapta ei, 22.B↑-6; doar + − × ÷ √), sub 0,001 mm;
  cu punctele lor de rupere puse în comun, fâșia dintre ele e un șir de patrulatere în care harta e chiar biliniară. Pentru
  fiecare celulă din cutia unui patrulater, (u, v) se află exact (ecuația de gradul doi a inversei biliniare), iar valoarea vine
  din strat, biliniar, de la (x₀ + u · W, y₀ + v · H). Celulele în afara fâșiei devin goale; ce iese din grilă se pierde.
- **Pliul se refuză** (`pliu`): două patrulatere întoarse unul față de altul (ghidurile încrucișate) ar da aceeași celulă de
  două ori. **La fel suprapunerea fără pliu** (22.B↑-2): o celulă luată de două patrulatere care nu sunt vecine în șir, strict
  înăuntrul unuia dintre ele (vectorul care se încrucișează cu el însuși, două arce de peste o tură); pe muchia comună a două
  patrulatere nevecine (cusătura unei ture întregi, vârful comun al unui evantai), se primește. **Capetele fâșiei** se judecă pe
  geometrie (22.B↑-4): primul și ultimul patrulater nu au voie să se suprapună cu arie (testul axelor despărțitoare pe laturile
  amândurora, peste 10⁻⁷ mm), afară de o tură întreagă; altfel refuzul: cu capetele căii aproape (mijloacele laturilor de capăt,
  pe vector chiar capetele căii, la cel mult 1 mm, pragul implicit al lui „Închide”, 22.B↑-6), motivul capetelor, care trimite
  la „Închide” din Verifică vectorii doar dacă, închisă cu linia dintre capăt și început, calea (ori ghidurile aproape închise)
  ar fi primită; altfel spune că nici închisă nu încape (22.B↑-7); capete mai depărtate, al suprapunerii. Așa, o cale aproape
  închisă e primită ori refuzată după geometrie, nu după cum cad centrele celulelor.
- **O cale închisă** (un cerc, un dreptunghi, o cale închisă cu „Închide”) e o tură întreagă, cu segmentul ultimului vârf dus în
  primul (22.B↑-6). Înainte se primeau doar căile deschise: „Închide”, spus de motivul capetelor, ducea la refuzul ghidurilor.
  Pe vector, una cu **latura de închidere** (segmentul ultimului vârf, o linie) **sub pragul implicit al lui „Închide”**, care
  se pliază așa cum e desenată, se încearcă fără latură: tura cu capătul mutat în început, apoi calea deschisă (treptele turii,
  22.B↑-7); doar pentru un inel (calea se depărtează de început mai mult de două ori cât latura), iar un arc desenat ca latură
  de închidere rămâne.
- **O tură întreagă** (22.B↑-3, pragul din 22.B↑-4, lipirea din 22.B↑-5): un ghid deschis al cărui capăt stă la cel mult
  **jumătate de celulă** a reliefului de început (dar nu sub golul pe care îl închide importul, `REZOLUTIE`, 0,01 mm), iar calea
  se depărtează de început mai mult de o celulă (un inel deschis cu foarfeca, un arc cu capetele din cos / sin la a₀ și a₀ + 2π, un
  cerc importat din SVG / PDF cu golul lăsat de importul care închide doar până la 0,01 mm), e închis: capătul devine chiar
  începutul, iar vârfurile **lipite** de început (la cel mult toleranța ghidului, 0,001 mm), dinaintea capătului și de după
  început, pleacă (deci și un vârf final dublat până la zgomot), ca și vârfurile de la capăt trecute de început, până la prag, în
  sensul primei laturi (capătul dus puțin peste început, 22.B↑-6); un vârf nelipit dinaintea începutului, chiar sub prag, e
  geometrie și rămâne (pe un cerc aplatizat, laturile de lângă tăietură au ~0,25 mm). Sensul rămâne cel desenat („capătul cu x
  mai mic” ar ieși din zgomotul de rotunjire, iar două ghiduri cu sensuri diferite ar da pliul). La fel, **o cale deschisă care
  aproape se închide** (capătul la cel mult 1 mm de început, departe de el mai mult de 2 mm), fără să fie o tură, merge în sensul
  desenat (22.B↑-7). **Pe vector, o tură deschisă
  care se pliază** (banda atât de lată încât marginea dinăuntru aproape se strânge într-un punct) se încearcă închisă cu linia
  dintre capăt și început, ca de „Închide”, apoi ca o cale deschisă, cum era înainte de tură (22.B↑-6), în sensul desenat
  (22.B↑-7). Două inele (ture ori căi aproape închise, 22.B↑-7) desenate în același sens dau fâșia de pe toată tura, cu cusătura pe latura comună a primului și ultimului patrulater;
  **jos e inelul din dreapta sensului desenat** (ca pe vector: exteriorul la sensul trigonometric, interiorul la cel orar), nu cel
  cu media lui y mai mică, egală la inelele concentrice. Desenate în sensuri opuse, pliul; tăiate în locuri prea depărtate (harta
  pe lungime leagă tăietură de tăietură, deci segmentele J(u) S(u) se strâmbă și se încrucișează, pe la 60° și peste), refuzul
  spune tăieturile, nu „ghidurile se încrucișează” (doar în același sens; în sensuri opuse, pliul).
- **Un punct nefinit** (NaN, infinit) al unei căi, al unui bulge ori al punctului de control al unei cubice dă refuzul pe loc,
  înaintea aplatizării, cu motivul lui (22.B↑-5).
- **Pliul pe vector** are motivul lui (22.B↑-6): vectorul cotește mai strâns decât jumătatea benzii, ori o latură de lângă un colț
  e mai scurtă decât jumătatea benzii (de pildă începutul pus aproape de un colț: pe un pătrat pornit la d după un colț, banda de
  peste 2 · d se pliază lângă el, și pe `main`).
- Doar + − × ÷ √: aceeași hartă în Node și în browser (harta vectorilor din `src/model/anvelopa.ts` folosește `Math.hypot` și
  `Math.cos`, deci nu se refolosește ca atare; se refolosește regula ei).

*Pe hârtie:* două linii paralele pe marginile cutiei dau stratul neschimbat (identitatea); două arce concentrice de raze R₁ < R₂,
pe lungime, dau harta polară: punctul (u, v) ajunge la raza R₁ + v · (R₂ − R₁), pe unghiul de la fracțiunea u a arcului.

### 6. Relieful lipit pe vector

Stratul ales se întinde de-a lungul **unui vector deschis** ales: lățimea cutiei pe lungimea lui, înălțimea cutiei de-a
curmezișul, centrată pe el (v = ½ pe vector), ca o anvelopă cu ghidurile la ± H / 2 pe normala lui (normala de la vârfuri, pe
bisectoare, cu lungimea care ține lățimea benzii). Partea de sus a stratului e la stânga vectorului, parcurs din capătul cu x mai
mic. **Păstrează proporțiile** (oprit implicit): banda are H · L / W, cu L lungimea vectorului. Cu raza curbei sub jumătatea
benzii, banda s-ar plia: refuzul `pliu`.

**Un vector închis** (22.B↑-3: o cale deschisă cu capătul în început, ca un cerc deschis cu foarfeca, la cel mult jumătate de
celulă, ca în §5) e o tură întreagă: sensul desenat rămâne, iar la ambele capete normala e bisectoarea dintre ultima și prima latură, ca
la orice vârf. Primul și ultimul patrulater au aceeași latură, cusătura, pe care se ating: banda merge pe toată tura, oriunde ar
fi tăietura, cu stratul de la stânga la dreapta în sensul desenat. (Până la 22.B↑-3, capetele luau normala primei, respectiv a
ultimei laturi, iar cele două patrulatere se suprapuneau într-o pană: refuzul `de două ori`, după locul tăieturii.)

*Pe hârtie:* o linie dreaptă orizontală prin mijlocul cutiei, cât lățimea ei, dă stratul neschimbat; un cerc de rază R, deschis la
unghiul a₀, dă banda dintre razele R ∓ H / 2, cu sursa de la u = φ / 2π, φ măsurat de la tăietură în sensul desenat.

## Ce nu se schimbă

- **CAM-ul:** îmbinările schimbă compusul, deci ce se taie, pe drumul de azi (finisarea, degroșarea, câmpul conservativ).
  Oracolul 3D judecă programul pe compus, ca acum.
- **Pornirea:** totul la cerere (panoul Proprietăți și workerul reliefului). Ținta: pornirea +0, totalul sub +15 kB.
- **Contractul nucleului** (ADR 0311): se extinde cu funcții noi, cele de azi rămân.
- **Documentul:** v47, neschimbat.

## Feliile

| Felia | Ce face | Mișcă mașina? |
|---|---|---|
| 22.B↑a | oglindirea: nucleul, cererea `imbinare` a workerului, secțiunea din panou | da, prin compus |
| 22.B↑b | decuparea după contur, dreaptă sau teșită | da, prin compus |
| 22.B↑c | îmbinarea spre contur (liniar, lin, rotunjit) | da, prin compus |
| 22.B↑d | anvelopa pe relief (pe lungime, pe X) | da, prin compus |
| 22.B↑e | relieful lipit pe vector | da, prin compus |
| 22.B↑f | trecerea între două straturi | da, prin compus |

## Probele

- **Oracolul îmbinărilor** e independent (`test/oracles/imbinari.ts`, fără importuri din `src/`): fiecare operație pe hârtie,
  pe forme cu răspuns cunoscut (rampa și acoperișul, platoul și cercul, banda, cele două plăci), iar anvelopa cu inversa ei
  căutată altfel (pe arce exacte, prin înjumătățire pe unghi și pe rază).
- Fiecare operație în worker, pe un relief rotit și mărit, celulă cu celulă, în toleranța cuantizării dalei.
- **Pe mașină:** un platou decupat teșit, tăiat, judecat de oracolul 3D (nicio scobitură în model, pasul pe trecere).
- e2e pe drumul omului, cu harta din Node; otrăvurile pe fiecare felie (`test/otravuri/22.B.py`).

## Întrebările (recomandarea întâi; implementată)

1. **Unde stau:** a) o secțiune nouă, „Îmbinări și deformări”, sub Estomparea, pe un strat ales (implementat); b) în „Operațiile
   pe strat” (secțiunea ar crește, iar vectorii nu se cer acolo); c) o fereastră a lor.
2. **Ce scrie o îmbinare:** a) coace stratul ales, un pas de anulare (implementat, ca ADR 0325 2a); b) un strat nou deasupra,
   originalul ascuns (de două ori mai multe straturi, iar 32 e plafonul).
3. **Marginea decupării:** a) dreaptă sau teșită cu un unghi față de planul plăcii, implicit 45° (implementat); b) teșită cu o
   lățime (ar fi îmbinarea spre contur, cu h = 0, liniar).
4. **Profilul îmbinării spre contur:** a) liniar, lin (implicit) sau rotunjit (implementat); b) doar liniar.
5. **Anvelopa:** a) în sistemul grilei reliefului, pe lungime implicit și pe X la alegere, cutia celulelor pline (implementat);
   b) și pe normală (ADR 0185), ca o felie a ei; c) cutia întregului relief.
6. **Relieful pe vector:** a) banda cât înălțimea stratului, proporțiile la alegere (implementat); b) mereu cu proporțiile.
7. **Oglindirea:** a) față de mijlocul grilei, una din patru direcții, jumătatea acoperită înlocuită (implementat, ca ArtCAM);
   b) față de o axă aleasă, cu modurile compusului (adună, păstrează înalt) la unire.

## Implementarea (22.B↑a–f, 26.12)

- **Codul:** `src/relief/imbinari.ts` (oglindirea, decuparea, îmbinarea spre contur, trecerea și dispecerul `aplicaImbinare`)
  și `src/relief/anvelopaRelief.ts` (anvelopa și relieful pe vector), în cererea nouă `imbinare` a workerului reliefului
  (`src/jobs/calculRelief.ts`, cu al doilea strat `cu` la trecere); în aplicație, `src/app/reliefImbinari.ts` (vectorii aleși
  duși în grilă, stratul citit sau refăcut, harta nouă păstrată, stratul copt) și secțiunea `src/app/ImbinariRelief.tsx`,
  sub Estomparea, adusă cu panoul. **Fără schemă nouă:** documentul rămâne v47.
- **Citirea sursei la anvelopă și pe vector** (precizarea lui §5): biliniar între centrele celulelor stratului, cu punctul
  ținut între centrele celulelor de la marginea cutiei (spre margine, ultima celulă plină); dacă celula cea mai apropiată e
  goală, gol; golul unei vecine nu intră în medie (ponderile celor pline, împărțite la suma lor). Fâșia se desenează rând cu
  rând pe fiecare patrulater convex (un patrulater neconvex sau întors e pliul); pe muchia comună a două patrulatere
  câștigă primul (din 22.B↑-2, o celulă luată strict de două patrulatere nevecine e suprapunerea, refuzată).
- **Pe vector:** ghidurile sunt curba ∓ h / 2 pe normala de la fiecare vârf, bisectoarea (n1 + n2) / (1 + n1 · n2); un colț
  care se întoarce cu peste ~143° (1 + n1 · n2 < 0,2) și o curbă mai strânsă decât h / 2 se refuză ca pliu.
- **Trecerea:** reperele ponderii sunt cele implicite, din chenarul reliefului (liniară: mijlocul laturii din stânga și al
  celei din dreapta; radială: centrul, plină 0, raza jumătatea laturii mici), nu puncte trase pe pânză: o felie a lor, dacă
  se cer. Între contururi, ca la estompare: vectorii închiși aleși, fără ultimul, apoi ultimul.
- **Panoul:** butonul e oprit fără regiune (decupare, spre contur), cu alt număr de căi deschise decât cere felul (anvelopa
  două, pe vector una), la trecere fără al doilea strat sau, între contururi, fără cele două grupuri. O piesă cu mai multe
  forme nu e un ghid: panoul o numără, dar aplicația refuză cu motivul ghidurilor (proba din browser).
- **Determinismul:** doar + − × ÷ √ în `src/relief/`; arcele ghidurilor se aplatizează prin înjumătățirea bulge-ului
  (β′ = β / (1 + √(1 + β²))), cubicele prin de Casteljau, sub 0,001 mm. Amprenta hărții din browser e cea din Node
  (oglindirea, decuparea, anvelopa, în e2e).
- **Timpii la 4000²**, într-un worker, măsurați pe containerul de lucru cu încărcarea ~44 pe 4 nuclee (deci mai mari decât pe
  un calculator liber): oglindirea 0,2 s, decuparea 1,4 s, îmbinarea spre contur 1,6 s, anvelopa 5,6 s (1,8 s la o încărcare
  mai mică, după desenarea pe rânduri), trecerea între contururi 6,8 s (aproape tot masca estompării între contururi, aceeași
  ca la estompare). Pragul de 2 s se judecă pe un calculator liber.
- **Commit-urile:** b și c împreună, d și e împreună (aceleași fișiere comune).
- **Probele, scrise întâi și văzute căzând** (cererea `imbinare` lipsă, apoi felurile necunoscute ale dispecerului):
  `relief.imbinari.test.ts` (16: oglindirea bit cu bit, decuparea, spre contur pe cinci profiluri și înălțimi, trecerea, toate
  față de oracol și pe hârtie, și în worker pe reliefuri rotite și mărite), `relief.anvelopa.test.ts` (9: aplatizarea,
  identitatea, trapezul, cortul pe lungime și pe X, arcele concentrice pe hârtie, stratul cu gaură, refuzurile, pe vector,
  worker-ul), `relief.imbinari.taiat.test.ts` (un platou decupat teșit, tăiat cu bila Ø4 și judecat de oracolul 3D),
  `relief.imbinari.spec.ts` (2, în browser).
- **Otrăvurile** (`test/otravuri/22.B.py`): 40 și martorul. La prima rulare au scăpat trei: B02 era echivalentă (coloana din
  mijloc a unei laturi impare se oglindește în ea însăși), mutată pe coloana de lângă mijloc; B31 (gaura din sursă umplută)
  și B50 (refuzul ghidurilor din aplicație) au primit câte o probă nouă. Acum 40 / 40 prinse, martorul a scăpat.

## Recenzia și 22.B↑-2 (26.12)

Recenzia independentă a lui 22.B↑ (`0aabeb384`) n-a găsit nimic important; mărunțișurile, făcute în 22.B↑-2, cu probele întâi:
- **Suprapunerea fără pliu**, refuzată (§5): `intinde` ține, pe fiecare celulă, patrulaterul care a luat-o și dacă centrul e strict
  înăuntru (la peste 10⁻⁶ în parametri de laturi, mult peste toleranța inversei). O a doua luare de un patrulater nevecin,
  strictă în oricare dintre ele, e refuzul cu motivul lui. Probele: vectorul care trece de două ori prin (30, 30), arcele
  concentrice de 400° (refuzate); arcele de 350°, tura întreagă cu cusătura pe centrele celulelor și 40 de perechi de ghiduri
  frânte la întâmplare, față de oracol (primite).
- **Codul aplicației, probat:** cererea către worker se face acum din document de o funcție pură (`cerereImbinare`), deci se
  probează în Node, pe un relief mărit și rotit, prin worker: trecerea liniară cu reperele implicite (rampa din §4, și întoarsă),
  radială, între contururi (ordinea grupurilor), îmbinarea spre contur și relieful pe vector, pe hârtie.
- **Oracolul, independent:** oglindirea e o permutare de indici (min / max dintre indice și oglinda lui), cu valori scrise de mână
  pe grile pare și impare; trecerea, din definiție, cu ponderea din distanțe (proiecția pe reperele liniare, distanța la centru),
  față de nucleu prin `aplicaImbinare`.
- **Proba tăiată** judecă și fundul trecerii (planul zero) și, pe material (`materialO`), pasul pe trecere (2 mm) și rapidele.
- **Plafonul înălțimii la contur** (§3), în nucleu și în panou, cu mesajul lui; **unghiul teșiturii** are mesajul lui (între 0°
  și 90°, fără capete), nu „sub 90°”.
- **Rămâne, propus:** scara și planul din „Operațiile pe strat” (ADR 0325, `motivOperatie`) n-au plafon; nu sunt aceeași funcție
  de judecată, deci nu s-au atins aici (o felie a liniei reliefului, cu același plafon).
- **Otrăvurile** noi (B60–B71): suprapunerea (primită, orice atingere refuzată, fiecare luare „strictă”), reperele, centrul și
  raza trecerii, grupurile între contururi, celula pe foaie fără scară, plafonul (nucleu și panou), mesajul unghiului, finisarea
  fără treceri. Toate 12 prinse; B61 și B62 au scăpat întâi (cusătura orizontală nu ajungea la ultimul patrulater), prinse după
  ce cusătura a devenit verticală.

## Recenzia lui 22.B↑-2 și 22.B↑-3 (26.12)

Recenzia lui 22.B↑-2 (`79381f64f`) a spus că se poate uni, dar a găsit o regresie față de `main`, făcută în 22.B↑-3, cu probele
întâi:
- **Relieful pe un vector închis, refuzat la întâmplare** (important): pe un cerc R = 20 pornit la fiecare din cele 360 de grade,
  refuzate 4, ~212 și ~324 din 360 la benzile de 2, 10 și 20 mm (540 / 1 080 în probă), pătratul închis pornit dintr-un colț
  (suprapunerea reală de 5 × 5 mm), refuzat; pe `main`, primite. Reparat ca în §6 („Un vector închis”), cu tura întreagă
  recunoscută în `polilinie` (§5); probele, roșii pe `79381f64f`: cercul la 360 de unghiuri × trei benzi, cu harta polară pe
  hârtie la 0°, 135° și 271°, și pătratul.
- **Inelul închis până la zgomot** (mai vechi, și pe `main`): pliul în 60 din 360 de unghiuri (`polilinie` alegea sensul ghidului
  din zgomot); reparat de aceeași toleranță de închidere, cu proba roșie pe `79381f64f`.
- **Marja fixată de probe** (`MARJA`, 10⁻⁶ în parametri): un inel închis exact, din (50,25, 50,25), pornit la 135°, cu 4 arce pe
  ghid (cusătura trece prin centrele celulelor: cu marja 0 iese refuzat), și spirala care trece peste ea însăși cu 0,05 mm (cu
  marja 0,2 iese primită); refuzată, iar cu un gol de 0,05 mm, primită.
- **Suprapunerea doar pe marginea unuia:** o spirală dreptunghiulară, pe vector, a cărei ultimă latură trece cu 0,25 mm peste
  prima, cu singurele celule comune chiar pe marginea ultimei (strict înăuntrul primei), e refuzată: o luare strictă ajunge.
  Proba prinde M2 (refuzul doar cu ambele luări stricte) și M3 (prima luare mereu ne-strictă) ale recenziei.
- **M4 (și patrulaterul vecin se judecă) și M6 (atingerea mută proprietarul), practic echivalente:** două patrulatere vecine au
  aceeași latură J[q + 1] S[q + 1] și sunt convexe, de aceeași parte (altfel, pliul), deci o celulă luată de amândouă stă pe
  latura comună, ne-strictă pentru amândouă; iar o celulă de pe marginea unui patrulater B nu poate fi strict înăuntrul vecinului
  lui. Nicio probă nu le deosebește; nu sunt pe listă.
- **Evantaiul adevărat:** un semicerc de rază 15 și un ghid de ε = 0,01, 10⁻⁴ și 10⁻⁶ mm în centrul lui, pe centrul unei celule
  (peste 100 de patrulatere care se ating toate în vârf), primit, cu vârful plin, față de oracol (afară de vârf).
- **Costul suprapunerii** (măsurat de recenzie): `luat` e un `Int32Array` pe celulă (la 4 000², 64 MB, cu 48 MB peste un
  `Uint8Array`) și ~+16 % timp la 1 500²; acceptat.
- **Jos la inelele concentrice** („jos” după media lui y, egală pe amândouă) îl dădea zgomotul de rotunjire; regula, în 22.B↑-4.
- **Otrăvurile** noi (B72–B81): tura nerecunoscută, fără capătul lipit, cu sensul din zgomot, doar exact închisă, fără
  bisectoarea la capete, cu bisectoarea la un singur capăt; M2, M3; marja 0 și 0,2. Toate 10 prinse; B34 mutată pe codul nou,
  prinsă.

## Recenzia lui 22.B↑-3 și 22.B↑-4 (27.12)

Recenzia lui 22.B↑-3 a cerut o felie mică înaintea unirii, făcută în 22.B↑-4, cu probele întâi (roșii pe `463ff13f2`):
- **B, o tură cu ultimul vârf dublat până la zgomot** (…, A, A + ε, regresie față de `79381f64f` și de `main`, unde se refuza ca
  pliu): lipirea făcea din ea …, A, A, cu o latură fără lungime și normala NaN, iar `NaN < COLT_MINIM` nu refuza; patrulaterele
  degenerate se săreau, deci pătratul de 20 mm, cu banda de 10, ieșea cu 1 620 de celule în loc de 3 200, colțul de pornire gol.
  Acum vârfurile de lângă început, la capăt și după el, pleacă la lipire (§5), iar o normală sau un colț nefinit dă refuzul
  (`!(numitor ≥ COLT_MINIM)`, ca și un punct nefinit al ghidurilor). Proba: pătratul și cercul cu ε de la 10⁻⁷ la 0,1 mm, pe vector
  și la anvelopă, cu aceleași celule ca tura închisă exact.
- **A, o cale aproape închisă, refuzată după locul celulelor:** pe un cerc R 20, la 360 de unghiuri, golul de 0,002 mm se refuza la
  4 / 200 / 324 de unghiuri (benzile 2 / 10 / 20 mm), cel de 0,1 mm la 0 / 0 / 200; pe `main`, la 0. Pana dintre capete
  (normalele primei și ultimei laturi) prindea ori nu un centru de celulă. **Alegerea, două reguli care nu țin de celule:**
  1. pragul turii, de la toleranța ghidului la **jumătate de celulă**: un gol pe care relieful nu-l poate arăta face tura (golurile
     de 0,01–0,25 mm vin chiar din importul SVG / PDF, care închide doar până la 0,01);
  2. peste prag, **capetele fâșiei pe geometrie** (§5): primul și ultimul patrulater, suprapuse cu arie, dau refuzul, oriunde ar
     cădea celulele.

  Alternativa recenziei, doar refuzul cu un motiv al lui („capetele căii aproape se ating”), ar fi adus în `main` un refuz pe
  golurile mici care azi trec (un cerc importat cu golul de 0,05 mm, care face tura de la celula de 0,1 mm în sus; la celule mai
  fine, vezi 22.B↑-5); lipirea până la o fracțiune de celulă singură ar fi lăsat,
  peste prag, o pană care prinde ori nu un centru (la banda de 30, golul de 0,7 mm: o pană de câteva sutimi). Motivul refuzului
  e cel al suprapunerii, cu „capetele prea aproape” adăugat: motivele nucleului rămân în română, ca celelalte (fraza din jur e
  tradusă), deci n-am pus unul nou doar pentru capete. Proba: golurile de 0,002 și 0,1 mm la benzile de 2, 10 și 20, la 360 de
  unghiuri, primite la toate; peste prag, la 120 de unghiuri, 0,3 mm primit la benzile de 2, 10, 20, iar la banda de 30, 0,3 și
  0,7 refuzate la toate, 1 mm primit la toate.
- **Pragul, probat:** golul de 0,24 mm (la celula de 0,5) face tura, cel de 0,26 nu (pătratul cu banda de 10 se refuză, colțul
  suprapus 5 × 5); fără celulă, 0,0009 face tura, 0,0011 nu (O1, O2 ale recenziei).
- **Căile închise până la zgomot, pe vector** (proba 8): cercul cu capătul din cos / sin la a₀ + 2π, la 360 de unghiuri × trei
  benzi, primit (B72 refuza 183 din 360, pe care doar proba 9 o prindea).
- **O10** (tura recunoscută în `peVectorStrat` până la 0,5 mm): pătratul cu golul de 0,4 trebuie refuzat. **O9** (marja 10⁻³): o
  suprapunere de 0,005 mm chiar pe un rând de centre, la 0,0025 mm înăuntrul ambelor laturi, se refuză (cu 10⁻³ ar trece).
  Spirala dreptunghiulară are acum un capăt de intrare, ca primul și ultimul patrulater să nu se atingă: refuzul ei vine din
  celule (M2, M3), nu din capete.
- **Inelele concentrice:** jos e cel din dreapta sensului desenat (§5), deci nu mai depinde de zgomot (era 200 / 160 de unghiuri);
  tăiate la 60° și peste unul de altul, refuzul spune tăieturile (harta pe lungime, ADR 0184), nu „ghidurile se încrucișează”.
- **Otrăvurile** noi (B82–B92): vârfurile de lângă început păstrate (la capăt, după început), fără garda punctelor nefinite, fără
  capetele fâșiei, pragul turii înapoi la toleranță (pe vector, la anvelopă) și la 10 · toleranța (O1), tura până la 0,5 mm în
  `peVectorStrat` (O10), marja 10⁻³ (O9), jos după media lui y, motivul tăieturilor. Toate 11 prinse; B24 și B72–B76, mutate pe
  codul nou, prinse, ca toate cele 41 ale anvelopei. Garda colțului nefinit pe vector n-are otrava ei: o acoperă garda punctelor
  nefinite din `intinde`.
- **Probele vârfului nefinit** s-au scris odată cu garda (nu înainte); fără garda din `intinde`, anvelopa cu un vârf NaN ieșea
  primită, cu 0 celule pline.

## Recenzia lui 22.B↑-4 și 22.B↑-5 (27.12)

Recenzia lui 22.B↑-4 a spus „nu încă”: vârful dublat (B) era reparat (1 728 de cazuri), dar lipirea aducea o regresie. Făcut în
22.B↑-5, cu probele întâi (roșii pe `a859f6078`):
- **Banda lată pe o tură, refuzată ca pliu, chiar cu golul 0** (regresie față de `main` și de -3): ștergerea vârfurilor până la
  jumătate de celulă de început lovea geometria adevărată; pe un cerc R 20 aplatizat la ~0,245 mm, cele două laturi de lângă
  tăietură deveneau o coardă de 0,49 mm (c 0,5), cu cotitura dublă, iar patrulaterul de lângă ea se răsucea de la jumătatea de
  bandă de ~16 mm (R 20, banda 32–38; R 5, banda 7–8; R 40, c 1–2, banda 50–60). Acum pleacă doar vârfurile lipite de început, la
  cel mult toleranța ghidului, iar un capăt până la prag se mută în început (varianta recenziei, ca în -3 pentru capăt). Proba:
  benzile late pe cercuri de raze și celule diferite, cu banda plină (aria inelului, la 2 %). Aserțiunea `q2` din -4 (un vârf
  coliniar la 0,1 mm după început, cerut să plece) nu cerea ceva necesar: vârful e geometrie (o latură de 0,1 mm are direcția ei),
  deci rămâne; pleacă doar cei lipiți (`q3`, doi la 0,0003 și 0,0006 mm).
- **Golurile din import, la celulele fine:** pragul turii e jumătate de celulă, cu podeaua golului pe care îl închide importul
  (`REZOLUTIE`, 0,01 mm, `src/io/caleImport.ts`); alta, mai mare, n-are importul: „Leagă capetele la import” leagă tot până la
  0,01, iar „Închide” din Verifică vectorii e un gest al omului (implicit până la 1 mm), nu o toleranță a importului. Deci un cerc
  importat cu golul g face tura de la celula 2 · g în sus (golul de 0,05 mm, de la celula de 0,1 mm); la celule mai fine, dacă
  banda e destul de lată ca să i se suprapună capetele (proba: R 5, golul de 0,05 mm, banda de 4 mm, celula de 0,05, la 24 de
  unghiuri), se refuză, la toate unghiurile, cu motivul capetelor, care spune ce e de făcut (calea închisă cu „Închide”). Pe `main`
  capetele benzii se suprapuneau într-o pană, iar primul patrulater o lua. Refuzul e o schimbare voită, după geometrie, nu după
  celule.
- **Un vârf NaN la capăt** se arunca pe tăcute (`NaN > prag` e fals), iar calea ieșea închisă și primită (pătratul cu (NaN, 40) la
  capăt, cu 3 200 de celule). Acum orice punct nefinit (vârf, bulge, control al cubicei) dă refuzul pe loc, înaintea aplatizării:
  un bulge nefinit nu mai devine linie dreaptă, iar o cubică cu un control NaN nu mai coboară la adâncimea 24 (13,9 s, 3,3 GB).
  Garda punctelor nefinite ale fâșiei din `intinde` rămâne pentru depășiri: la coordonate finite, dar uriașe (±1,7·10³⁰⁸), fâșia
  pe lungime are puncte nefinite, iar fără gardă ar ieși goală (otrava B84, prinsă de proba lor). Coordonatele acestea nu pot veni
  dintr-un document (`PLAFON.translatie`, ±10⁷ mm); pe vector, o cale dusă până la 1,7·10³⁰⁸ și înapoi iese azi goală, fără refuz,
  și nu e judecată mai departe.
- **Inelele în sensuri opuse:** pliul, nu motivul tăieturilor (acela doar pentru ariile de același semn).
- **Fraza „la toate unghiurile ori la niciunul”** ține departe de praguri: golul chiar cât pragul turii (c 0,1 cu golul 0,05: 1 /
  8 primite) ori capetele benzii care chiar se ating (c 0,5, golul 0,25 și banda 30: 6 / 8) le alege zgomotul de rotunjire.
- **Otrăvurile scăpate ale recenziei:** R3 (axele doar din primul patrulater), R14 (laturile sub 0,001 mm sărite) și R1 / R2, prin
  probele directe ale testului axelor (exportat: `seSuprapun`); R4 (de la patru patrulatere), prin o cale de trei laturi a cărei
  ultimă latură trece cu 0,2 mm peste prima, între rândurile de centre (doar geometria o vede); R5 (tura doar după J), prin un inel
  închis și unul deschis care trece de tăietură cu 0,3 mm, cu pana între coloanele de centre; R11, prin doi vârfuri lipite după
  început; R13 (pragul o celulă la anvelopă), prin un inel pătrat deschis cu golul de 0,3 și 0,4 (pana goală dintre capete, cu un
  centru în ea, față de 0,24, care face tura). R6 (un vârf mai departe de prag, nu de 2 · prag): practic echivalent (o cale aflată
  toată la cel mult o celulă de început se pliază cu orice bandă). Tăierea de după început e una singură (`splice`), nu o buclă.
- **Otrăvurile** noi (B93–B105): ștergerea până la prag (ca în -4), punctele nefinite fără motivul lor (pe vector, la anvelopă,
  controlul cubicei, bulge-ul), pragul fără podeaua importului, capetele fără motivul lor, R3, R14, R4, R5, R13, R11. B72, B82,
  B83, B86, B87, B92, mutate pe codul nou.

## Recenzia lui 22.B↑-5 și 22.B↑-6 (02.01.2027)

Recenzia lui 22.B↑-5 (`c537d7761`) a spus „nu încă, aproape”: regresia principală a lui -4 e reparată, măsurat. Făcut în 22.B↑-6,
cu probele întâi (roșii pe `c537d7761`):
- **„Închide” nu mai e o fundătură la benzile obișnuite** (la benzile late, cu golul între pragul turii și 1 mm, rămăsese una:
  reparat în 22.B↑-7, mai jos). Motivul capetelor, manualul și ADR-ul trimiteau la „Închide”, dar „Închide” face calea
  închisă, iar relieful pe vector și anvelopa primeau doar căi deschise (`caiDeschise`, `!c.inchis`): cercul cu golul de 0,05 era
  primit, același cerc închis dădea refuzul ghidurilor. Acum o cale închisă e o tură întreagă, pe vector și la anvelopă
  (`polilinie`, `caiAlese`, panoul numără și căile închise); și cercurile și dreptunghiurile desenate sunt acum vectori și
  ghiduri. Proba prin aplicație: un cerc și o cale închisă cu 64 de laturi, pe vector, două cercuri la anvelopă, cu inelul plin.
- **Banda lată pe un cerc cu golul de la ~0,1 mm până la pragul turii, refuzată ca pliu; pe `main`, primită** (R 20, c 0,5, banda
  34–38, golul 0,1–0,24; R 5, c 0,25, banda 9, golul 0,06; R 2, c 0,5, banda 3, golul 0,2). Cauza: mutarea capătului în început
  lungește ultima latură, deci colțul de dinaintea ei cotește mai mult, iar latura de lângă el se pliază când marginea dinăuntru
  e aproape un punct. Pe un poligon înscris, o latură scurtă g lângă laturile s se pliază la banda h când g < s · k / (1 − k),
  cu k = h / (4R) (la R 20 și banda 38, k = 0,475, deci orice latură sub ~0,9 · s). Reparația, în trepte, doar pe vector:
  1. tura cu capătul mutat în început (ca în -5: vârful final dublat rămâne reparat);
  2. dacă se pliază, tura închisă cu linia dintre capăt și început, ca de „Închide” (banda 34, golul 0,24 trece aici);
  3. dacă și aceea se pliază, calea deschisă, ca pe `main` înainte de tură, cu capetele fâșiei judecate doar pe celule, iar o
     celulă a patrulaterelor de la capăt (pe o lățime de bandă, pe lungime) luată deja de cele de la început rămâne a lor: acolo
     capetele benzii se suprapun pe o fâșie de o zecime sau două de milimetru (măsurat: 0,07–0,23 mm la marginea dinăuntru), cum
     făcea `main`, fără regula suprapunerii din -2. Pasul al treilea e o limită primită: lângă cusătură, valoarea e a începutului
     benzii, iar pana golului, între capete, rămâne goală, tot ca pe `main` (la R 20, banda 36, golul 0,2: ~33 de celule de
     0,5 mm; la banda 38, golul 0,1: până la 39). Probele cer inelul fără nicio celulă goală unde ajunge linia de închidere.

  Probat pe tabelul recenziei, la 12 unghiuri, cu inelul plin la 2,5 %. **Trepte respinse:** doar calea deschisă, cum recomanda
  recenzia (cu testul axelor din -4, capetele ei se suprapun, deci refuzul; fără el, regula suprapunerii din -2 le refuză tot la
  întâmplare, după cum cad centrele celulelor în pană: 4 / 24); închiderea prin deplasarea tuturor vârfurilor pe lungime
  (păstrează cotitura la cusătură: 0 / 24); doar linia de închidere (0 / 24 la banda 36 cu golul 0,2 și la banda 38 cu golul 0,1
  și 0,2). La anvelopă, mutarea capătului unui ghid nu pliază fâșia pe inele (căutat pe 6 raze × 5 distanțe × 14 perechi de
  goluri × 8 unghiuri: niciun caz), deci anvelopa nu are treptele.
- **Probele lipsă** (otrăvurile recenziei): R6, controlul `c2` al cubicei (cu `c2.y` NaN, 40,8 s și 3,3 GB fără verificare):
  refuzul pe loc, sub 0,5 s; R2, podeaua 0,01 a pragului (la celula de 0,01, golul 0,009 e o tură, cu pana plină, golul 0,018 nu);
  R14, trei vârfuri lipite la capăt, pe direcții diferite; R3, R4, R17, R18, pragul dintre motivul capetelor și al suprapunerii,
  acum 1 mm (d de 0,5 și 0,9: capetele; 1,2 și 3: suprapunerea).
- **„Aproape se ating”** nu mai numește capete depărtate cu jumătate de bandă (5 mm la banda 10), pe care „Închide” (1 mm) nu le
  închide: pragul e acum pragul implicit al lui „Închide” (`PRAG_INCHIDERE`); din 22.B↑-7, fără cifra lui în motiv (pragul lui
  „Închide” se alege în Verifică vectorii, de la 0,001 la 10 mm).
- **Capătul dus peste început** cu mai mult de o latură, până la prag: vârfurile lui trecute de început pleacă (în sensul primei
  laturi), deci tura e plină (pe `c537d7761`, cercul R 5 dus cu 0,15 și 0,24 mm peste început, cu banda 4 ori 6, dădea pliul; pe
  `main`, primit; sonda recenziei avea banda 10, la care marginea dinăuntru a cercului R 5 e un punct, deci pliul e adevărat).
  Când ultimul vârf rămas dinaintea începutului e la câteva sutimi de el (la 0,24 mm, la unele unghiuri), tura se pliază lângă
  cusătură ca la banda lată, iar treptele duc la calea deschisă, ca pe `main` (stratul întins și pe bucata trecută). Proba cere
  la 0,05 și 0,15 mm stratul întins pe tura adevărată, celulă cu celulă. Peste prag (0,4 mm), refuzul suprapunerii; pe `main`,
  primit cu banda peste ea însăși, fără regula din -2.
- **O cale închisă cu vârfuri lipite de început** (un capăt dublat la închidere, la câteva zecimi de micron): pleacă, ca la o tură
  deschisă; proba, cu unul și cu două vârfuri, înaintea capătului și după început.
- **O cubică cu controalele coliniare dincolo de coardă** se aplatiza la o linie din 2 puncte (distanța măsurată la dreapta
  corzii, nu la coardă): geometria se pierdea pe tăcute. Acum distanța e la coardă (segmentul), deci cubica merge până la
  controale și înapoi, iar pe vector banda se pliază, cu motivul.
- **Pliul pe vector** are motivul lui, cu latura scurtă de lângă colț: pătratul pornit la d după un colț (de la 0,002 la 3 mm,
  banda 10) se pliază și pe `main`, iar „curba e mai strânsă…” nu spunea de ce. Rămâne o limită: începutul lângă colț îl mută
  omul.
- **Limite rămase, ca pe `main`:** la anvelopă, un inel închis (ori tură) și unul deschis, cu golul peste prag, se pliază la
  jumătate din unghiuri (inelul deschis pornește din capătul cu x mai mic, deci în sens opus la jumătate din tăieturi, iar jos se
  alege după media lui y, egală): închide-le pe amândouă. (Din 22.B↑-7, doar cu golul inelului deschis peste 1 mm.)
- Antetul lui `anvelopaRelief.ts`, manualul (pragul nu coboară sub 0,01 mm; capetele la cel mult 1 mm; căile închise) și acest
  ADR, la zi.

## Recenzia lui 22.B↑-6 și 22.B↑-7 (02.01.2027)

Recenzia lui 22.B↑-6 (`7816e2363`) a spus „nu încă”. Făcut în 22.B↑-7, cu probele întâi (roșii pe `7816e2363`, cinci; proba
negativă a lacrimei și cea a laturii de închidere desenate ca arc sunt verzi și înainte):
- **Treapta a treia ieșea întoarsă la jumătate din unghiurile de pornire.** Calea deschisă a treptei (`polilinie` fără pragul
  turii) nu mai era o tură, deci pornea din capătul cu x mai mic, nu în sensul desenat, cum spun treptele 1–2, manualul și
  panoul: pe cercurile deschise la 12 unghiuri (R 20, c 0,5, banda 36, golul 0,2), la unghiurile 6…11 sus ieșea afară, iar
  banda mergea invers; la fel o bandă obișnuită cu capătul dus 0,22–0,24 mm peste început. Acum calea deschisă a treptei se
  întoarce după primul ei vârf (reparația recenziei). **Aceeași cauză, dinainte:** la anvelopă, inelele deschise cu golul 0,3–0,9
  (peste pragul turii) se pliau la 0° și 180° (două inele la aceeași tăietură, primul pornit invers față de celălalt), iar jos-ul
  se alegea după media lui y, egală pe inelele concentrice. Regula, comună: **o cale deschisă care aproape se închide** (capătul
  la cel mult 1 mm, pragul implicit al lui „Închide”, departe de el mai mult de 2 mm) își păstrează sensul desenat, ca o tură; la
  anvelopă, două inele în același sens (ture ori căi aproape închise) își aleg jos-ul după arie (cel din dreapta sensului). Așa,
  și limita din 22.B↑-6 (un inel închis și unul deschis) rămâne doar cu golul peste 1 mm. Probele: stratul care variază de-a
  curmezișul benzii (sus la stânga căii) și de-a lungul ei (la 90° de început un sfert din drum), la 12 unghiuri, pe ambele
  sensuri; la celula de 3,25 mm (pragul turii 1,625), golul de 1,3 mm, peste 1 mm (doar întoarcerea după primul vârf îl prinde);
  inelele deschise ale anvelopei la 24 de unghiuri, în ambele sensuri, oricum ar fi alese.
- **„Închide” rămânea o fundătură la benzile late**, cu golul între pragul turii și 1 mm (R 20, c 0,5, banda 34–36, golul
  0,5–1): calea deschisă dădea motivul capetelor, care trimite la „Închide”, iar aceeași cale închisă se plia la toate
  unghiurile; invers la banda 30, golul 0,8–1 (deschisă primită, închisă refuzată). Cauza: latura scurtă de închidere pliază
  banda, ca mutarea capătului, iar o cale închisă n-avea treptele. Acum o cale închisă cu latura de închidere o linie sub pragul
  implicit al lui „Închide” trece prin treptele turii, fără latură: tura cu capătul mutat în început, apoi calea deschisă. Doar
  pentru un inel (un triunghi cu laturile sub 1 mm nu-și pierde latura), iar un arc desenat ca latură de închidere (o buclă la
  cusătură) rămâne geometrie. Pe tabelul recenziei (R 20 cu benzile 30–36, R 5 cu banda 9, R 2 cu banda 3, golurile 0,3–1, la
  12 unghiuri), închisă e primită peste tot; pătratul închis pornit la 0,002–0,9 mm după un colț, primit (la 3 mm, pliul, cu
  motivul laturii scurte). **Motivul capetelor** trimite la „Închide” doar dacă, închisă cu linia, calea (la anvelopă, ghidurile
  aproape închise) ar fi primită; altfel spune că nici închisă nu încape (lacrima cu vârful de 20° și 30°: închisă, vârful se
  pliază). Pragul „aproape” e cel implicit al lui „Închide”, cu zgomotul de rotunjire al unei coarde de exact 1 mm (10⁻⁹ mm).
- **Proba negativă a treptei a treia:** lacrima cu vârful de 20–36° și golul 0,02 / 0,1 se refuză (fereastra cusăturii nu
  primește o fâșie care trece de două ori; W3 al recenziei, fereastra cât toată calea, o primea).
- **Numărătoarea panoului** era a frunzelor (un model 3D și fiecare contur al unui text „închise”), nu a căilor: „Alese acum: 1”
  cu „Aplică” pornit, apoi refuzul ghidurilor. Acum panoul numără ca cererea (`caiAlese`): instanțele, afară de cea a reliefului,
  cu exact un element cu contur; proba, pe toate cele 64 de alegeri ale unei foi cu un cerc, o cale, un „text” din trei
  trăsături, o piesă cu o cale și un pătrat, un model singur și un model cu o cale.
- **Motivul capetelor** nu mai scrie „1 mm”: pragul lui „Închide” se alege în Verifică vectorii (0,001 … 10 mm).
- **Coordonatele uriașe, doar scris:** o cubică cu controalele la 10¹² mm se aplatizează în 16,7 milioane de puncte (43 s), dar
  ușa documentului ține orice punct (vârfurile și controalele) la cel mult 10⁷ mm (`PLAFON.translatie`, `coordonata` din
  `schemaDocument.ts`): acolo, 131 de mii de puncte, 0,37 s; `finita` refuză doar ce nu e finit.
- **Otrăvurile recenziei:** W3 (fereastra cusăturii cât toată calea) și W5 (treapta a treia întoarsă mereu) sunt prinse; W2
  (fereastra de cinci ori mai îngustă), W11 (fereastra măsurată la capătul patrulaterului) și W13 (doar celulele luate strict) sunt
  practic echivalente: pe treapta a treia, capetele fâșiei se suprapun doar între primul și ultimul patrulater, pe 0,07–0,23 mm
  la marginea dinăuntru, cu celulele strict înăuntrul lor (căutat pe 2 880 de căi: cercuri aplatizate și poligoane cu 6–24 de
  laturi, deschise și închise; nicio diferență).
- **Limită rămasă:** la anvelopă, un inel închis și unul deschis cu golul peste 1 mm se pliază la jumătate din unghiuri, ca pe
  `main`; la fel două inele deschise, peste 1 mm (nu mai sunt „aproape închise”): închide-le.

## Se redeschide dacă

- o îmbinare nu se poate face în timpul cerut (sub 2 s la 4000², într-un worker);
- owner-ul cere anvelopa pe normală sau o oglindire față de o axă aleasă.
