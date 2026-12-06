# ADR 0343: Fundul gol, cu tuburi, sub forma din cvs2

**Starea:** propus pe 05.12.2026 de linia atelierului, la cuvântul owner-ului „continua cu felia urmatoare din nota liniei”
(nota avea deschisă doar alternativa de la punctul 1 din ADR 0289); merge înainte cu recomandările de mai jos (regula din
27.11: o alegere a owner-ului se pune grupat, cu recomandarea în față, iar linia merge înainte cu recomandarea), până la
cuvântul lui. Felia 3.Cw a liniei atelierului (ramura `wip/3.Xh-biblioteca-ui`). Primul ADR al liniei din intervalul
0340–0349 după cel al pluginului (0280–0289, plin).
**Continuă:** ADR 0289 (alternativa de la 1: fundul gol, cu pereți și tuburi, ca la LEGO; „o felie a ei, dacă owner-ul o
vrea”).

## Contextul

Fila „Din cvs2” a atelierului ridică formele închise trimise din desenul cvs2 la o grosime, cu găurile lor; din 3.Cq (ADR
0288) le poate pune știfturi LEGO pe fața de sus, iar din 3.Cv (ADR 0289), locașuri rotunde în fața de jos („Dedesubt: Cu
locașuri”). Locașurile prind forma drept pe știfturile unei plăci LEGO, nu și decalat. Cărămizile atelierului au și fundul
„Gol, cu tuburi”, ca la LEGO: pereți pe contur, tuburi între patru știfturi, știfturi mici între două știfturi pe un rând
lat de unul; știftul piesei de dedesubt e prins între perete și tub, iar piesa se poate pune și peste altceva decât grila ei.
Pe o formă liberă trebuie hotărât unde e gol, cât de adânc și ce ține știftul lângă o margine care nu e pe grilă.

## Decizia (cu recomandările aplicate)

1. **Unde e gol:** sub formă se desenează **o cărămidă LEGO din celulele de 8 × 8 mm care încap întregi**: la fiecare loc
   al grilei unde pătratul celulei, cu jocul de 0,1 mm pe latură (7,8 × 7,8 mm), stă tot în material (în formă, nu într-o
   gaură). Sub celulele acestea, fundul e chiar al unei cărămizi a atelierului făcute din ele: golul e uniunea lor trasă
   înăuntru cu jocul și cu peretele (1,5 mm la profilul implicit, deci peretele atinge știftul de dedesubt), tuburi unde se
   întâlnesc patru celule, știfturi mici între două celule vecine fără tub alături. Restul formei (marginile curbe, în jurul
   găurilor) rămâne plin. Pe un dreptunghi cât o placă LEGO (15,8 × 31,8 mm), fundul iese chiar al plăcii 2 × 4 din
   atelier; fiecare știft de dedesubt e ținut ca la o cărămidă, iar forma se pune și decalat, ca o cărămidă.
   *Alternativa:* golul peste tot sub formă (forma trasă înăuntru cu grosimea peretelui), cu tuburi unde încap: mai puțin
   filament și forma stă peste orice, dar lângă o margine curbă peretele nu atinge știftul (e ținut doar dinspre tub), iar
   fața de sus face punți lungi peste golurile fără tuburi.
   *A doua alternativă:* locurile ca la locașuri (cercul știftului cu 0,8 mm în jur), cu pereții deschiși lângă margine, ca
   la pana atelierului: mai multe locuri, dar cele de lângă margine nu țin.
2. **Adâncimea:** golul urcă până la **1 mm sub fața de sus**, ca la cărămizi (capacul de 1 mm, `sus`), deci forma trebuie
   să aibă cel puțin adâncimea locașului din profil plus 1 mm: **3,1 mm** la profilul implicit (o placă LEGO de 3,2 intră).
   Mai subțire, forma rămâne plină, iar editorul spune grosimea cerută. Fiecare loc e o prindere `locas` în jos, adâncă cât
   golul.
   *Alternativa:* pe o formă groasă, golul doar cât la o placă (2,2 mm), restul plin: mai rezistentă, dar fără economia de
   filament a unei cărămizi.
3. **Grila:** aceeași cu a știfturilor de deasupra (o singură alegere, „Grila”), ca în ADR 0289. Cu grila centrată, dintre
   cele patru așezări e aleasă cea cu cele mai multe celule dedesubt, apoi cu cele mai multe știfturi (la egalitate, prima).
4. **În editor:** „Dedesubt” are a treia alegere: **Plin / Cu locașuri / Gol, cu tuburi**; implicit „Plin”, deci forma de
   azi iese la fel, octet cu octet, iar o listă salvată nu se schimbă. Câmpul din date își păstrează numele (`locasuri`, din
   18.58.0), cu a treia valoare, `"tuburi"`; o listă salvată cu locașuri se deschide la fel.
   *Alternativa:* un câmp nou, `fund` (ca la cărămizi), cu `locasuri: "da"` citit ca „locașuri”.

Forma se tipărește cu fața de jos pe masă, deci capacul face punți peste gol, ca la cărămizile goale de aici (cel mult
~5 mm între tuburi și pereți); nu cere suport.

## Ce se probează (pe plase, întâi)

- Placa: un dreptunghi de 15,8 × 31,8 mm, gros de 3,2, cu știfturi, e **chiar placa 2 × 4 a atelierului**: în puncte luate
  prin toată piesa, lemnul e același; cele 8 locuri sunt prinderi `locas`, adânci de 2,2 mm.
- Desenat la 16 × 32: aceleași 8 celule, golul de la 1,5 la 14,5 și de la 1,5 la 30,5, trei tuburi; fiecare prindere ține
  știftul din două părți.
- Pragul: un pătrat de 7,8 mm are o celulă (golul, un pătrat de 5 mm, cu știftul atins de toți pereții), unul de 7,79
  niciuna, cu avertismentul.
- Fâșia: 7,8 × 31,8 are 4 celule, cu știfturi mici între ele, ca placa 1 × 4.
- Grosimea: la 3,1 mm golul are 2,1, la 3,0 forma e plină, cu avertismentul; la 9,6, golul are 8,6.
- Calibrarea: cu varianta de locaș 5 (jocul 0,2), peretele și tuburile se subțiază cu jocul, ca la cărămizi.
- Găurile: un pătrat de 40 cu o gaură de 16 în mijloc: niciun gol peste gaură, gaura trece, cu perete în jurul ei; o
  insulă din gaură își are celulele ei.
- Plasa: închisă, fără fețe întoarse; fără „Gol, cu tuburi”, piesa e cea de azi (aceleași triunghiuri, aceleași prinderi).

## Nedovedit fără tipărire

Dacă o formă tipărită cu fundul gol se prinde peste o placă LEGO și ține ca o cărămidă (pereții și tuburile au jocul de
locaș din calibrare, cel care ține cărămizile goale de aici).

## Ce nu face

Nu pune locașuri și gol împreună (o singură alegere, „Dedesubt”). Nu schimbă nicio altă piesă. Nimic în aplicație, nimic pe
server: doar pachetul extensiei (Easy 3Draw 18.59.0).

## Precizarea din 06.12.2026 (felia 3.Cw-2, după recenzia lui 3.Cw)

La punctul 1, pătratul fiecărei celule e în material, dar golul a două celule vecine trece și peste fâșia de 0,2 mm dintre
pătratele lor, pe care nu o judeca nimeni. O fantă sau o gaură mai îngustă de 0,2 mm pe linia dintre două celule (de
exemplu dintr-un SVG) scăpa, iar golul ieșea din formă: plasa rămânea deschisă, iar o gaură mică de acolo ieșea plină jos.
Găsit de recenzia independentă a lui 3.Cw. De acum (Easy 3Draw 18.60.0):

- **două celule vecine își unesc golul doar unde bucata lui dintre ele e toată în material** (dreptunghiul de la un perete
  la celălalt, lat de doi pereți, cât e golul acolo); altfel între ele rămâne peretele, ca între două cărămizi puse alături,
  fără știftul mic;
- **patru celule au tub doar unde toate patru sunt unite două câte două și pătratul golului din jurul nodului e în
  material**; altfel acolo rămâne un stâlp, iar între celulele unite stau știfturile mici (fiecare știft de dedesubt e ținut
  tot din două părți);
- celulele, prinderile și grosimea cerută nu se schimbă;
- **fără nicio bucată tăiată, piesa e cea din 18.59.0, octet cu octet:** golul se face ca înainte (uniunea celulelor trasă
  înăuntru); doar cu o bucată tăiată, pe o grilă de două ori mai deasă. Grila deasă dă același gol și fără tăieturi, dar la
  celulele care se ating doar în colț conturul pornește din alt vârf, deci alți octeți: de aceea rămân două drumuri.

*Alternativa:* o celulă care ar duce golul peste o tăietură să fie scoasă. Mai puține locuri sub formă, deși pătratul
fiecăreia e în material; peretele dintre celule le păstrează pe toate.

Probele: fantele de 0,1 și 0,01 mm și gaura de 0,1 mm pe linia dintre două celule (pe ambele axe), gaura din nodul a patru
celule, fanta doar pe un rând (peretele doar acolo, tubul din nodul întreg rămâne), 40 de forme la întâmplare (plasa
închisă, fiecare tăietură goală de jos până sus, capacul plin); amprentele formelor de probă față de motorul din 18.59.0 (și
din 18.58.0, pentru „Plin” și „Cu locașuri”), luat din git. Sonda locală: 600 de forme la întâmplare fără tăieturi ies octet
cu octet ca în 18.59.0, iar 1 200 cu tăieturi au plasa închisă.
