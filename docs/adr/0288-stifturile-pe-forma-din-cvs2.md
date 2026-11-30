# ADR 0288: Știfturile LEGO pe forma din cvs2

**Starea:** propus pe 29.11.2026 de linia atelierului, la cuvântul owner-ului „ok, continua cu felia urmatoare din nota
liniei”; merge înainte cu recomandările de mai jos (regula din 27.11: o alegere a owner-ului se pune grupat, cu
recomandarea în față, iar linia merge înainte cu recomandarea), până la cuvântul lui. Felia 3.Cq a liniei atelierului
(ramura `wip/3.Xh-biblioteca-ui`).
**Continuă:** ADR 0166 §D (fila „Din cvs2”), care lăsa „știfturile LEGO pe o formă liberă” pentru o felie viitoare.

## Contextul

Fila „Din cvs2” a atelierului ridică formele închise trimise din desenul cvs2 la o grosime (implicit 3,2 mm, cât o placă
LEGO), cu găurile lor. Piesa iese netedă: nu se prinde de nimic. Pe o placă LEGO, știfturile stau pe o grilă de 8 mm, la
4 mm de margine; o formă liberă n-are margini pe grilă, deci trebuie hotărât unde cade grila și ce știfturi încap.

## Decizia (cu recomandările aplicate)

1. **Unde cade grila:** **centrată pe formă**. Grila de 8 mm stă simetric față de mijlocul cutiei formei, pe fiecare axă cu
   un știft în mijloc sau cu mijlocul între două știfturi, iar dintre cele patru așezări e aleasă cea cu cele mai multe
   știfturi (la egalitate, prima din: între, între; în mijloc, între; între, în mijloc; în mijloc, în mijloc). Un dreptunghi
   de 16 × 32 mm iese ca o placă 2 × 4, unul de 24 × 24 ca o placă 3 × 3, oriunde ar fi în foaie.
   *A doua alegere, în editor:* **ca în foaia cvs2**: știfturile stau la 4 + 8k mm de colțul foii, ca o grilă de 8 mm din
   desen; o formă desenată pe grilă iese cu știfturile unde le-a gândit omul, iar două forme trimise separat se potrivesc.
   *Alternativa:* grila mutată de mână (două câmpuri, în mm).
2. **Ce știfturi încap:** doar cele care stau întregi pe material, cu **0,8 mm** de material în jur (doi pereți de 0,4):
   centrul știftului e pe material (în formă, nu într-o gaură) și la cel puțin raza știftului + 0,8 mm de orice margine,
   și de marginile găurilor. Știftul are diametrul și înălțimea din profilul imprimantei, ca la celelalte piese.
   *Alternative:* 1,5 mm (peretele pieselor LEGO de aici; atunci o placă 2 × 2 desenată cu jocul de 0,1 mm pe margini își
   pierde știfturile la variantele de calibrare mai groase); 0 (știftul până la margine, greu de tipărit).
3. **Implicit:** **„Știfturi: Fără”**, deci forma de azi iese la fel, octet cu octet, iar o listă salvată nu se schimbă;
   „Pe grilă” le pune. Când nu încape niciunul, editorul o spune, cu cât loc cere un știft.
   *Alternativa:* „Pe grilă” implicit.

## Ce se probează (pe plase, întâi)

- Locurile, pe hârtie: dreptunghiul 16 × 32 (8 știfturi, ca 2 × 4), 24 × 24 (9, ca 3 × 3), oriunde în foaie; aceeași
  formă mutată cu 3 mm: centrată, tot 8; ca în foaie, 6.
- Marginea: o fâșie de 6,41 mm are un știft, una de 6,39 mm niciunul (2 · (2,4 + 0,8) = 6,4).
- Găurile: pătratul 40 cu gaura 16 în mijloc; niciun știft în gaură sau la mai puțin de 3,2 mm de marginea ei; o insulă din
  gaură își are știftul ei.
- Plasa: închisă, fără fețe întoarse; știfturile ca la placa LEGO (cilindrul de pe fața de sus, cât profilul).
- Prinderile: câte un știft pe fața de sus, la locul lui; fără știfturi, niciuna.
- Fără „Pe grilă”, piesa e cea de azi (aceleași triunghiuri).

## Nedovedit fără tipărire

Dacă o placă tipărită cu știfturile la 0,8 mm de margine ține piesele LEGO puse peste ea ca o placă LEGO.

## Ce nu face

Nu pune locașuri dedesubt: piesa stă cu fața de jos plină, ca o placă de bază, deci primește piese LEGO deasupra, dar nu se
prinde ea peste știfturi. Locașurile dedesubt (cu tuburile, pe o grosime de cel puțin o placă) rămân o felie a lor, la
cuvântul owner-ului. Nu schimbă nicio altă piesă. Nimic în aplicație, nimic pe server: doar pachetul extensiei (Easy 3Draw
18.54.0).
