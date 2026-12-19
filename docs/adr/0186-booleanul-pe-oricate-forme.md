# ADR 0186 — Booleanul pe oricâte forme

**Starea:** acceptat pe 16.12.2026: owner-ul, prin sesiunea principală, la propunerea din prag a liniei tăierii și
conversiei: „A, apoi B (Recomandat)” (booleanul pe mai multe forme întâi, apoi offsetul căilor deschise și colțurile ascuțite
în desen, felia 10.7↑b) și, la Scade, „Celelalte din prima (Recomandat)”. Implementat în felia 10.7↑a (mai jos,
„Implementarea”); partea B, pe 19.12, la reluarea după pauză („Pornește 10.7↑b […] cum ai propus”, prin sesiunea principală),
în felia 10.7↑b (§6–§8, „Implementarea (10.7↑b)”).
**Pornește de la:** ADR 0067, „Se redeschide dacă: se cere booleanul pe mai multe forme deodată”; rândul de prag „Vectori,
noduri, boolean, offset, aliniere” („rămân, la cerere: … booleanul pe mai multe forme”).
**Se face:** feliile 10.7↑a și 10.7↑b. **Nu se face aici:** booleanul pe piese cu mai multe contururi (un import, o formă cu găuri: se
degrupează întâi, ca în ADR 0067), „excluderea” (xor), păstrarea originalelor.
**Documentul:** neschimbat (rezultatul e căi obișnuite, ca în ADR 0067). **Programul:** neschimbat (doar geometria desenului, la
clicul omului). **Pornirea:** neschimbată (calculul trece în workerul CAM).

## Decizia

**1. Oricâte forme închise, cel puțin două** (cel mult 200, `FORME_BOOLEAN_MAXIM`), fiecare cu un singur contur, în ordinea
alegerii. Butoanele Boolean (extensia barei și meniul de clic dreapta) sunt active de la două forme alese.
- **Unește:** formele care se ating devin una (reuniunea lor); patru bare puse în pătrat dau o ramă cu o gaură. O formă care nu
  atinge nicio alta, sau care stă întreagă într-o gaură a rezultatului, rămâne cum era (nu se șterge și nu se reface).
- **Scade:** din **prima** formă aleasă se scot **toate celelalte** (răspunsul owner-ului: „Celelalte din prima”). Una care n-o
  atinge pe prima (sau stă întreagă într-o gaură a ei) rămâne cum era.
- **Intersectează:** rămâne partea comună **tuturor** formelor alese.

**2. Pașii, câte două contururi deodată** (`booleanContururi`, fațada lui cavalier, ADR 0067 §1), peste o mulțime de regiuni
(exteriorul și găurile):
- **unirea:** fiecare contur se alătură componentelor pe care le atinge (nu și celor în a căror gaură stă întreg); găurile
  vechi pierd ce acoperă noua parte, iar găurile noi vin din unirea exterioarelor;
- **scăderea:** golurile pe care un contur le atinge se unesc întâi cu el (două cercuri suprapuse dau o singură gaură), apoi
  golul se scoate din exterior; golurile neatinse rămân în bucata care le cuprinde;
- **intersecția:** fiecare pas taie bucățile de până atunci; intersecția a două regiuni fără găuri n-are găuri (complementul ei
  e unirea a două mulțimi nemărginite și conexe), deci bucățile rămân fără găuri.
Două cazuri rare, pe care pașii nu le pot ține, se refuză cu motiv (`complicat`: „fă booleanul în doi pași”): o formă care ar
rămâne ca insulă într-o gaură a rezultatului, și unirea a două goluri care ar lăsa între ele o insulă. Două găuri ale părților
unite care se suprapun (sau una întreagă în cealaltă) nu se mai refuză (10.7↑a-2, după recenzie): partea lor comună rămâne
gaură.

**3. Calculul, în workerul CAM** (cererea `boolean` a protocolului), pe documentul de la clic: rezultatul se aplică prin
`document.deseneaza` (cu `sterge`, ADR 0067 §4), doar dacă desenul nu s-a schimbat între timp (altfel: „Desenul s-a schimbat
cât se calcula booleanul: încearcă din nou.”). Pornirea nu primește nimic: bucata modelului booleanului de pe firul principal
pleacă.

**4. Ce se șterge:** doar formele care au contat: la unire, componentele cu cel puțin două forme; la scădere, prima formă și cele
care au atins-o; la intersecție, toate. Totul într-un singur pas de anulare, cu rezultatul ales.

**5. Refuzurile** rămân ale ADR 0067 (deschisă, compusă, relief, nu se ating, nimic comun, nimic rămas, motorul a refuzat), cu
textele la plural, plus `multe` (peste 200) și `complicat`.

### Partea B: offsetul căilor deschise și colțurile ascuțite în desen (felia 10.7↑b)

Owner-ul a pornit-o „cum ai propus” (propunerea din prag: „o cale paralelă, pe stânga sau pe dreapta, sau conturul ei închis
în jur (o bandă)”; „colțurile pot fi și ascuțite (miter), cu o limită”), deci alegerile de mai jos sunt ale liniei, spuse
owner-ului la raport.

**6. Căile deschise în panoul Offset** (ADR 0064 le sărea): rândul nou **Căile deschise**, cu **Bandă** (implicit),
**Stânga**, **Dreapta**.
- **Stânga / Dreapta:** calea paralelă, deschisă, din `offsetDeschis` (motorul tăierii pe o parte, ADR 0037 §5), în sensul în
  care a fost desenată calea; o cale care se rupe în bucăți dă mai multe forme.
- **Bandă:** conturul închis din jurul căii: partea din stânga, semicercul de rază d în jurul capătului de sfârșit, partea din
  dreapta, înapoi, și semicercul capătului de început (urma unei freze de diametru 2d). Se face doar când fiecare parte e
  dintr-o bucată și capetele ei stau pe normalele capetelor căii; altfel (un U mai îngust decât 2d, un cârlig) refuzul nou
  `banda`, cu motivul. Unirea capsulelor fiecărei laturi ar face orice bandă, dar e pătratică pe firul principal: amânată.
- Sensul (exterior / interior) contează doar pe formele închise; pe o cale deschisă, doar mărimea distanței.
- **Nimic pe jumătate** (ca la formele închise, ADR 0064): o cale deschisă pe care motorul n-o primește (se atinge singură, are
  capetele în același punct, e sub rezoluție) oprește tot offsetul, cu motivul ei (`cale`: scoate-o din selecție sau repar-o),
  și lângă alte forme. Înainte de felie, calea se sărea, numărată, iar formele închise de lângă ea se decalau; acum o cale e o
  formă ca oricare. Pe Stânga sau Dreapta, o parte fără loc pentru distanță are motivul ei (`nu-incape-deschisa`, fără „spre
  interior”); la Bandă, o parte fără loc dă `banda`, iar alt refuz al motorului, `esuat`. Banda primește și părțile celei de-a
  doua încercări a motorului (|d| + 1e-4).
- Cubicele intră ca biarce, la toleranța proiectului (0,001 mm), ca în CAM (și pe formele închise: înainte, o formă cu o
  cubică dădea „a eșuat”).

**7. Colțurile „Ascuțite”**, lângă „Ca originalul” și „Rotunjite”: ca originalul (laturile prelungite până se întâlnesc), cu
**limita** aleasă (câmpul „Limita, × distanța”, între 1 și 100, implicit 4, ca limita colțului din desenul vectorial: taie
colțurile mai ascuțite de ~29°). Un colț al cărui vârf ar ajunge mai departe de limita·d se **taie drept** acolo: o linie
perpendiculară pe bisectoare, la limita·d de vârf, cu capetele pe prelungiri (toată la cel puțin d de original). „Ca
originalul” rămâne cu limita 10 și cu colțul rotunjit peste ea. Tăietura se face între două linii; cu un arc vecin, colțul
rămâne arcul motorului.

**8. Colțurile pe căile deschise:** cele trei feluri merg și pe calea paralelă și pe bandă (capetele căii nu sunt colțuri).

**Respinse (B):** o setare a capetelor benzii (drepte, pătrate): o freză lasă capete rotunde, iar o cale dreaptă se poate
tăia după; „ambele părți” ca două căi separate: banda le are pe amândouă, iar o cale paralelă se face de două ori; implicitul
Stânga: banda e ce se cere de obicei dintr-o linie.

## Respinse

- **Piesa = cea mai mare formă aleasă** (a doua variantă a întrebării de la Scade): ordinea alegerii e cea de până acum, iar
  „prima aleasă” se vede în listă.
- **Pe piese cu mai multe contururi**: ar cere ca o piesă cu găuri să intre ca regiune; degruparea e la un clic.
- **Un singur boolean peste toate contururile** (cu un alt motor): cavalier e motorul ADR 0005 / 0067, păstrează arcele; un al
  doilea motor ar dubla geometria.

## Se redeschide dacă

- se cere booleanul pe piese cu mai multe contururi, xor, sau păstrarea originalelor;
- refuzul `banda` apare des pe căi reale (atunci, banda din unirea capsulelor, în workerul CAM);
- refuzul `complicat` apare des în desene reale (atunci, o algebră completă a regiunilor cu găuri și insule).

## Implementarea (10.7↑a)

- `src/model/boolean.ts`: `booleanSelectie` pe oricâte forme (`uneste`, `scade`, `intersecteaza`, `regiuneMinus`, `golMinus`),
  `RezultatBoolean`, `FORME_BOOLEAN_MAXIM`; motivele `multe` și `complicat`.
- Workerul CAM: cererea `boolean` (`src/jobs/protocolCam.ts`, `calculCam.ts`), `booleanInBazin` (`bazinCam.ts`, fără să fie
  spus utilizării: un fel nou ar cere lista albă a serverului), `booleanVectori` (`src/ui/actiuniExportCalcul.ts`).
- `src/app/Editare.tsx`: butoanele și rândurile meniului active de la două forme; calculul prin worker; garda desenului schimbat.
- Probele: `test/unit/boolean.multe.test.ts` (pe hârtie: rama din patru bare în orice ordine, cercul din gaura ramei, placa minus
  trei cercuri, două cercuri suprapuse, crestătura, bara care taie placa în două, trei pătrate); `boolean.test.ts` (trei forme
  acum primite); oracolul independent `test/oracles/boolean.ts` (punct cu punct, după definiția de la §1, pe o rețea care
  acoperă formele; refuzurile verificate), pe un corpus din sămânță de 150 de cazuri (`boolean.oracol.test.ts`); e2e
  (`boolean.spec.ts`: dreptunghiul minus două cercuri dintr-un clic).
- Manualul, în ambele limbi (capitolul booleanului, meniul de clic dreapta).
- Mărimea: pornirea −0,1 kB (116,9; cu ușa și cu Atelierul 124,2 / 125), totalul +0,5 kB (1 200,2 / 1 400).

## Implementarea (10.7↑b)

- `src/app/offsetCalcul.ts`: căile deschise (`OffsetDeschise`, `OptiuniOffset`, `bandaDin`), cubicele ca biarce (`faraCubice`),
  motivele `banda` și `fara-contur` (în locul lui `deschise`: acum se sar doar reliefurile și modelele 3D).
- `src/geom/colturi.ts`: `Colturi` are `ascutite`; `colturiAscutite` (limita, `LIMITA_ASCUTITE` 4, marginile 1–100) și
  tăietura dreaptă (`taiat`); prelungirea și racordarea merg și pe contururi deschise (`varfLa`, `inlocuieste`,
  `varfuriInterioare`), pe un contur închis exact ca înainte. `src/geom/offset.ts`: `curataIntrareDeschisa` exportată.
- `src/app/Editare.tsx`: rândul „Căile deschise”, „Ascuțite” și câmpul limitei; motivul `limita`; formularul ținut în browser
  (unul salvat înaintea feliei pornește pe Bandă). Textele, în ambele limbi; manualul (capitolul offsetului).
- Probele: `test/unit/offset-desen.deschise.test.ts` (pe hârtie: linia pe stânga, pe dreapta și ca bandă, cu aria
  2·5·√2600 + 25π; L-ul cu colțurile (145, 15) și (135, 25); vârful V-ului la 6 distanțe sau tăiat la 4, din (23 / √35, −1) față de colț;
  triunghiul închis; cubica; U-ul și cârligul fără bandă; relieful); oracolul independent `test/oracles/offsetDesen.ts`
  (banda pe o rețea, după distanța la cale; calea paralelă la distanță și pe partea cerută), pe un corpus din sămânță de 90 de
  căi (`offset-desen.deschise.oracol.test.ts`: 89 de benzi judecate, una refuzată, 180 de căi paralele); e2e
  (`offset.spec.ts`: banda și calea paralelă dintr-o cale Pen, limita, formularul vechi). Otrăvurile `10.7b` 15 / 15.
- Mărimea: pornirea neschimbată (116,9; cu ușa și cu Atelierul 124,2 / 125), totalul +1,9 kB (1 202,1 / 1 400): doar bucata
  offsetului, adusă la deschiderea panoului.

## Implementarea (10.7↑a-2, recenzia lui 10.7↑a)

Recenzia independentă (50480758100) a găsit un refuz fals la unire: garda „două găuri care se ating = `complicat`” refuza și
când o gaură stătea întreagă în cealaltă (două rame concentrice legate de o punte, alese „exterioarele, interioarele, puntea”),
deci rezultatul depindea de ordinea alegerii. Garda era acolo fiindcă `golMinus(g, exteriorul celeilalte)` ar fi șters gaura pe
tăcute; acum gaura unirii se socotește după definiție: din fiecare gaură, partea din afara exteriorului celeilalte componente,
plus partea comună a două găuri (o singură dată; partea comună a două contururi simple n-are găuri). Tot din recenzie: o eroare
a calculului din worker (o excepție, termenul) are textul ei (`editare.boolean.eroare`), nu „nu s-a încărcat”; comentariul
probei intersecției cu rama spune ce face proba. Probele noi (`boolean.multe.test.ts`): ramele concentrice în cinci ordini, cu
același rezultat (o formă, două găuri, aria 4 380), roșie pe codul de dinainte; două rame suprapuse, cu găurile suprapuse
(trei găuri, aria 3 400), în trei ordini.

## Implementarea (10.7↑b-2, recenzia lui 10.7↑b)

Recenzia independentă (50496709032) n-a găsit nimic important; două mărunțișuri la motive, făcute aici: o cale deschisă
nepotrivită dădea „încearcă altă distanță” (acum `cale`, cu regula „nimic pe jumătate” scrisă la §6); pe Stânga / Dreapta, o
parte fără loc spunea „spre interior” (acum `nu-incape-deschisa`); la Bandă, orice refuz al motorului dădea `banda` (acum doar
lipsa de loc; restul `esuat`), iar capetele unei benzi făcute din a doua încercare a motorului (|d| + 1e-4) erau refuzate de
toleranța 1e-6·d (acum `PAS_REINCERCARE` + 1e-6). Probele întâi, roșii pe codul de dinainte (`offset-desen.deschise.test.ts`:
calea în opt, singură și lângă un dreptunghi; V-ul îngust pe stânga, pe dreapta și ca bandă; `bandaDin` cu părțile la d + 1e-4
și la d + 1e-3). Otrăvurile `10.7b-2`.

Tot aici, cele două mărunțișuri ale recenziei lui 10.7↑a-2 (50499865346): comentariul lui `MotivBoolean` spune acum de unde
vine `complicat` (doar insula într-o gaură și gaura într-un gol); iar un worker CAM care n-a putut fi adus sau citit
(`LucratorCazut` cu `fel: 'cazut'`: rețeaua, o versiune nouă) arată textul despre încărcare, nu „încearcă cu mai puține forme”,
păstrat pentru eroarea calculului și pentru termen (`fel: 'termen'`). Proba întâi, roșie pe codul de dinainte
(`boolean.spec.ts`, workerul refuzat de rețea).

## Implementarea (10.7↑b-3, recenzia lui 10.7↑b-2)

Recenzia independentă (50511063142) n-a găsit nimic important; un mărunțiș, puțin probabil în practică: `fel: 'cazut'` venea
și de la un worker care căzuse în mijlocul calculului (`onerror` vine și atunci, nu doar la încărcare), deci booleanul spunea
„nu s-a încărcat” despre memoria terminată. Acum workerul CAM trimite întâi „am primit cererea” (`{ id, primit: true }` în
`RaspunsMesajCam`); o cădere de după are `fel: 'calcul'` și textul erorii de calcul (`editare.boolean.eroare`), iar `cazut`
rămâne pentru workerul care n-a ajuns să primească cererea sau a trimis un mesaj necitibil. Proba întâi, roșie pe codul de
dinainte (`cam.bazin.test.ts`: workerul fals spune că a primit cererea, apoi cade; iar prin workerul adevărat, fiecare worker
spune întâi că a primit-o). Otrăvurile `10.7b-3`.
