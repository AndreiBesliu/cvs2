# ADR 0342: Piesele Easy 3Draw în foaie și „Din Easy 3Draw” la imprimantă

**Starea:** acceptat pe 30.11.2026 de owner, în sesiunea liniei atelierului, la cele patru întrebări de la capăt: 1c
(amândouă), 2 (câte un contur pe fiecare treaptă), 3B (feliatorul de azi) și 4, **din ambele locuri** (nu doar din
fereastra Imprimanta, cum recomandase linia). Propus în aceeași zi de linia atelierului, la două cereri ale owner-ului din
30.11, scrise în sesiunea principală (registrul din `main`, cererile 5 și 7): „O sa vreau sa pot importa in foaie orice
piesa din easy 3draw ca sa o pot modifica” și „Vreau ca optiunea 'from drawing' de la printer sa aiba langa ea 'from easy
3draw'.” Feliile 3.Cs–3.Cu pornesc de aici.
**Atinge:** ADR 0166 (formele între cvs2 și extensii), ADR 0191 (piesele plate pe imprimantă), ADR 0350 (modelele 3D
importate), ADR 0160 (fereastra extensiei).

## Contextul

- **Easy 3Draw face fiecare piesă ca o plasă de triunghiuri** (motorul, `extensii/trenulet/sursa/lego/lego.ts`) și o dă azi
  doar ca STL: „Descarcă STL” și lista de printat (`piese_de_printat.zip`, cu platourile). Felierea se face în afara cvs2
  (OrcaSlicer), apoi fișierul ajunge la imprimantă cu „Trimite un fișier…”.
- **Spre desen există un drum:** `host.forme.propune(nume, date)` (ADR 0166 §C) deschide fereastra „Importă” cu „Propus de
  <extensie>”, iar nimic nu intră în desen fără „Importă”. Azi primește doar SVG și DXF (`TIPURI_FORME`); îl folosește „În
  desenul cvs2” la plăcile CNC ale trenulețului. Înapoi, „Din cvs2” (ADR 0166 §D, ADR 0288) ridică o formă din desen la o
  grosime.
- **Feliatorul cvs2 (ADR 0191, `src/cam/feliere/`) feliază doar piese plate:** contururi ridicate la o înălțime, cu trepte
  care doar scad în sus (pe stratul k, piesa minus treptele terminate sub el). Fără punți, console sau suport. ADR 0191 a
  respins un feliator de modele STL, cu „Se redeschide dacă … owner-ul vrea și modele 3D în cvs2”: cererea a doua e acel
  cuvânt, cel puțin pentru piesele lui Easy 3Draw.
- **cvs2 citește deja STL-ul** (`src/model3d/stl.ts`, ADR 0350, în `main`). Modelul pus pe planșă (forma `model`) e pe PR-ul
  liniei „3D din modele” (`AndreiBesliu/cvs2#111`, felia 20.1↑c-7), neunit; tăierea lui (20.1↑d), nepornită.
- **Piesele atelierului (45 de tipuri) se împart, pentru ambele cereri, în două:**
  1. *în trepte:* fiecare strat stă în întregime pe cel de dedesubt. Probabil decorațiunile de Crăciun (fulgul, steaua,
     brăduțul plat, globul, ornamentul cu nume), rotița, cama, coroana, roata conică pe fața mare, roata cu palete;
  2. *cu goluri dedesubt, punți sau console:* cărămizile și plăcile cu locașuri, grinzile Technic, cadrul (puntea de peste
     gol), elicele, fulia, roata conică dublă, melcul, șenila, brăduțul LEGO.

  Lista de mai sus e estimarea liniei; cea exactă o dă proba pe mostrele fiecărui tip (felia 3.Cs de mai jos).

## Propunerea

Amândouă cererile au nevoie de același lucru: **secțiunile orizontale ale plasei unei piese**. O secțiune la înălțimea z e
conturul piesei tăiate acolo; secțiunile la rând, egale, fac o treaptă. Recomandarea liniei: **un singur modul în cvs2**
(`src/model3d/sectiuni.ts`, pur), care primește un STL (citit de `stl.ts`) și dă secțiunile, treptele și conturul văzut de
sus. Plugin-ul trimite STL-ul pe care îl face deja; cvs2 nu primește cod din plugin (regula `cvs2-fara-extensii`), iar
plugin-ul nu ia cod din cvs2 (`extensia-doar-api`). Același modul servește și orice STL importat, nu doar piesele Easy 3Draw.

### Cererea 1: piesa în foaie, ca s-o modifici

- **a) Ca vectori (recomandat acum).** „În desenul cvs2”, lângă „Descarcă STL” al piesei, trimite STL-ul prin
  `forme.propune` (`TIPURI_FORME` primește `stl`). Fereastra „Importă” întreabă ce iese din el:
  - *câte un contur pe fiecare treaptă* (implicit pentru piesele în trepte): un ornament cu nume în relief dă conturul
    plăcuței și conturul literelor, cu înălțimea în numele grupului; în foaie, ele se taie apoi pe CNC ca orice vector
    (literele ca buzunar sau V-carve);
  - *conturul văzut de sus* (umbra piesei);
  - *secțiunea la o înălțime* aleasă (de pildă, prin mijlocul unei cărămizi).

  Vectorii se editează ca oricare altul; cercurile vin ca linii scurte, iar „Convertește → Arce” (10.3↑d) le face arce.
  **Ce se pierde:** parametrii piesei. Odată în foaie, ea e desen; trimisă înapoi prin „Din cvs2”, e o formă liberă, nu
  rotița cu 24 de dinți.
- **b) Ca model 3D.** Același STL, ales în „Importă” ca model (forma `model`, ADR 0350): piesa întreagă, așezată, rotită și
  scalată pe foaie, apoi sculptată (20.1↑d). Nu se editează ca vectori. Vine singur, fără muncă în plus, când „3D din modele”
  unește 20.1↑c-7 (`AndreiBesliu/cvs2#111`) și primește STL-uri prin `propune`.
- **c) Amândouă**, alese în „Importă”: a acum, b când e gata. **Recomandarea.**

### Cererea 2: „Din Easy 3Draw” lângă „Din desen…” la imprimantă

- **B) Feliatorul de azi, pe treptele plasei (recomandat).** În fereastra Imprimanta, „Din Easy 3Draw…” stă lângă „Din
  desen…”. Ia lista de printat din Easy 3Draw (cu numărul de bucăți), face treptele fiecărei piese cu modulul de mai sus și
  le dă feliatorului de azi (ADR 0191), cu aceleași calități, materiale, pauze la strat și „Trimite la imprimantă”. Piesele
  cu goluri dedesubt, punți sau console nu intră: dialogul le arată cu motivul („puntea de la 5,4 mm”) și cu „Descarcă STL
  pentru OrcaSlicer”. O treaptă care iese peste cea de dedesubt cu cel mult jumătate din lățimea liniei trece (peretele
  stă pe jumătate pe stratul de jos), iar una mai mare e consolă.
- **A) Un feliator întreg**, cu punți, console și suport. Redeschide de tot ADR 0191: toate piesele și orice STL, dar e
  partea grea a unui feliator (suportul și punțile care să iasă ca la OrcaSlicer, măsurate pe K1C). **Recomandarea:** o
  decizie separată, după B și după câteva tipăriri.
- **C) Fără feliere în cvs2:** „Din Easy 3Draw…” doar descarcă STL-urile, iar felierea rămâne în OrcaSlicer. Ieftin (o
  jumătate de felie), dar nu e ce s-a cerut; rămâne drumul pentru piesele pe care B nu le primește.

**Cum ajung piesele (pentru B):** butonul din fereastra Imprimanta (cum ai cerut) cere lista de printat de la Easy 3Draw, dacă
e deschis (fereastra extensiei se ascunde, dar cadrul ei merge mai departe, ADR 0160). Dacă e închis, îl deschide la lista
de printat, cu „Trimite la imprimantă” la vedere; dacă nu e instalat, duce la biblioteca extensiilor. Plugin-ul primește
permisiunea nouă `imprimanta` („Trimite piese la imprimantă”), cu locul ei în `ORDINE_SENSIBILITATE`, după `forme`; nu vede
imprimanta, starea ei sau fișierele din ea, doar trimite plase spre dialog, unde omul alege și apasă. **Cu răspunsul 4
(din ambele locuri),** lista de printat din Easy 3Draw are și ea „Trimite la imprimantă”: cvs2 trece în fereastra
Imprimanta, cu același dialog deschis pe piesele trimise.

## Feliile (cu răspunsurile owner-ului)

| Felia | Ce face | Unde | Cât |
|---|---|---|---|
| 3.Cs | Modulul secțiunilor: plasa → secțiunile, treptele, conturul de sus; proba pe hârtie (cubul, cilindrul, piramida, plasele din corpuri suprapuse ale motorului) și oracolul independent în Python cu `trimesh` (deja în CI); lista exactă a pieselor în trepte, pe mostrele fiecărui tip | cvs2, pur | ~+4 kB în total, la cerere; pornirea +0 |
| 3.Ct | Cererea 1a: `stl` în `forme.propune`, alegerea din „Importă” (trepte / umbra / secțiunea), butonul din plugin | cvs2 și plugin (Easy 3Draw 18.56.0) | ~+2 kB; pornirea +0,1 kB |
| 3.Cu | Cererea 2B: permisiunea `imprimanta`, „Din Easy 3Draw…” lângă „Din desen…” și „Trimite la imprimantă” în lista de printat, dialogul cu piesele refuzate și STL-ul lor | cvs2 și plugin | ~+5 kB în bucata feliatorului; pornirea +0,1 kB |

Pornirea are acum 120,7 / 125 kB; feliile de mai sus adaugă cel mult ~0,2 kB în ea (numele acțiunilor), restul stă în
bucățile aduse la cerere. Cererea 1b nu cere nimic de la linie, iar A e o decizie viitoare. După 3.Cu, proba e a
owner-ului, pe K1C: o decorațiune și o rotiță tipărite din cvs2, alături de aceleași feliate în OrcaSlicer.

## Întrebările pentru owner (recomandarea în față; răspunsurile, în „Starea”)

1. **Piesa în foaie:** c) amândouă, alese în „Importă” (vectorii acum, modelul 3D când e gata) / a) doar vectori / b) doar
   model 3D.
2. **Ce vectori ies, implicit:** câte un contur pe fiecare treaptă / umbra piesei văzută de sus / secțiunea la o înălțime
   aleasă (celelalte rămân de ales în „Importă”).
3. **„Din Easy 3Draw” la imprimantă:** B) feliatorul de azi, doar piesele în trepte, restul ca STL pentru OrcaSlicer / A) un
   feliator întreg, cu punți și suport (redeschide ADR 0191, o decizie a ei) / C) doar descărcarea STL-urilor.
4. **De unde pleacă piesele:** butonul din fereastra Imprimanta, care deschide Easy 3Draw dacă e închis / doar din Easy 3Draw,
   „Trimite la imprimantă” în lista de printat / amândouă.
