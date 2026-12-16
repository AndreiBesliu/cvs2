# ADR 0186 — Booleanul pe oricâte forme

**Starea:** acceptat pe 16.12.2026: owner-ul, prin sesiunea principală, la propunerea din prag a liniei tăierii și
conversiei: „A, apoi B (Recomandat)” (booleanul pe mai multe forme întâi, apoi offsetul căilor deschise și colțurile ascuțite
în desen, felia 10.7↑b) și, la Scade, „Celelalte din prima (Recomandat)”. Implementat în felia 10.7↑a (mai jos,
„Implementarea”).
**Pornește de la:** ADR 0067, „Se redeschide dacă: se cere booleanul pe mai multe forme deodată”; rândul de prag „Vectori,
noduri, boolean, offset, aliniere” („rămân, la cerere: … booleanul pe mai multe forme”).
**Se face:** felia 10.7↑a. **Nu se face aici:** booleanul pe piese cu mai multe contururi (un import, o formă cu găuri: se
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
Două cazuri rare, pe care pașii nu le pot ține, se refuză cu motiv (`complicat`: „fă booleanul în doi pași”): găurile a două
părți unite care s-ar suprapune, și unirea a două goluri care ar lăsa între ele o insulă.

**3. Calculul, în workerul CAM** (cererea `boolean` a protocolului), pe documentul de la clic: rezultatul se aplică prin
`document.deseneaza` (cu `sterge`, ADR 0067 §4), doar dacă desenul nu s-a schimbat între timp (altfel: „Desenul s-a schimbat
cât se calcula booleanul: încearcă din nou.”). Pornirea nu primește nimic: bucata modelului booleanului de pe firul principal
pleacă.

**4. Ce se șterge:** doar formele care au contat: la unire, componentele cu cel puțin două forme; la scădere, prima formă și cele
care au atins-o; la intersecție, toate. Totul într-un singur pas de anulare, cu rezultatul ales.

**5. Refuzurile** rămân ale ADR 0067 (deschisă, compusă, relief, nu se ating, nimic comun, nimic rămas, motorul a refuzat), cu
textele la plural, plus `multe` (peste 200) și `complicat`.

## Respinse

- **Piesa = cea mai mare formă aleasă** (a doua variantă a întrebării de la Scade): ordinea alegerii e cea de până acum, iar
  „prima aleasă” se vede în listă.
- **Pe piese cu mai multe contururi**: ar cere ca o piesă cu găuri să intre ca regiune; degruparea e la un clic.
- **Un singur boolean peste toate contururile** (cu un alt motor): cavalier e motorul ADR 0005 / 0067, păstrează arcele; un al
  doilea motor ar dubla geometria.

## Se redeschide dacă

- se cere booleanul pe piese cu mai multe contururi, xor, sau păstrarea originalelor;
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
