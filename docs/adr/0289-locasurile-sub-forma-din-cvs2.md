# ADR 0289: Locașurile dedesubt pe forma din cvs2

**Starea:** acceptat pe 05.12.2026 de owner (mai jos); propus pe 05.12.2026 de linia atelierului, la cuvântul owner-ului adus de sesiunea principală („porneste si
celelalte sesiuni”, apoi, despre sesiunea liniei, „si astea 3?”); merge înainte cu recomandările de mai jos (regula din 27.11:
o alegere a owner-ului se pune grupat, cu recomandarea în față, iar linia merge înainte cu recomandarea), până la cuvântul
lui. **Acceptat de owner pe 05.12.2026, în sesiunea liniei: „ok, mergem cu recomandările”** (toate cinci, cum sunt
implementate). Felia 3.Cv a liniei atelierului (ramura `wip/3.Xh-biblioteca-ui`). Ultimul număr al intervalului 0280–0289 al pluginului.
**Continuă:** ADR 0288 („Ce nu face”: piesa nu se prinde ea peste știfturi; locașurile dedesubt, o felie a lor).

## Contextul

Fila „Din cvs2” a atelierului ridică formele închise trimise din desenul cvs2 la o grosime, cu găurile lor; din 3.Cq (ADR
0288) le poate pune și știfturi LEGO pe fața de sus. Dedesubt, forma e plină: primește piese LEGO deasupra, dar nu se prinde
ea peste o placă LEGO. Cărămizile atelierului au două feluri de fund: „Gol, cu tuburi” (ca la LEGO: pereți pe contur, tuburi
între știfturi; se prinde și decalat) și „Plin, cu locașuri” (câte un locaș rotund sub fiecare știft; mai rezistentă, se
tipărește mai ușor, dar se prinde doar drept pe știfturi). Pe o formă liberă trebuie hotărât felul fundului, unde stau
locașurile și ce grosime le ajunge.

## Decizia (cu recomandările aplicate)

1. **Felul fundului:** **locașuri rotunde în fața de jos**, ca la „Plin, cu locașuri” al cărămizilor de aici: câte un locaș
   sub fiecare loc al grilei de 8 mm unde încape întreg. Forma se prinde drept pe știfturile unei plăci LEGO, nu și decalat.
   Locașul are diametrul știftului LEGO (4,8 mm) plus jocul de locaș din calibrare (implicit 0,1 pe rază, deci Ø5), ca la
   cărămizi, deci ține știftul cum îl țin ele.
   *Alternativa:* golită pe dedesubt, cu pereți și tuburi, ca la LEGO (se prinde și decalat). Pe o formă liberă cere pereții
   după contur și după fiecare gaură, tuburile doar unde încap între patru știfturi, iar o formă îngustă rămâne fără tuburi,
   deci ține doar din pereți; o felie a ei, dacă owner-ul o vrea.
2. **Ce locașuri încap:** doar cele care stau întregi în material, cu **0,8 mm** de material în jur (doi pereți de 0,4), ca
   știfturile din ADR 0288: centrul locașului e pe material (în formă, nu într-o gaură) și la cel puțin raza locașului + 0,8 mm
   de orice margine, și de marginile găurilor. La profilul implicit, raza e 2,5, deci un locaș cere un loc de
   2 · (2,5 + 0,8) = 6,6 mm.
   *Alternative:* 1,4 mm (cât rămâne în jurul locașului la cărămizile pline de aici; o placă 2 × 2 desenată cu jocul de 0,1 mm
   pe margini și-ar pierde locașurile de pe margine); 0,4 (un singur perete, se rupe ușor).
3. **Grosimea:** locașul are **adâncimea din profilul imprimantei** (implicit 2,1 mm: știftul + 0,2, ADR 0168) și cere
   **0,8 mm de material deasupra**, deci forma trebuie să aibă cel puțin 2,9 mm la profilul implicit. Mai subțire, niciun
   locaș, iar editorul spune grosimea cerută.
   *Alternativa:* locașul mai scurt pe o formă subțire (adâncimea, dar cel mult grosimea fără 0,8 mm), ca la cărămizi; ține
   mai puțin, iar sub ~1 mm nu mai ține deloc.
4. **Grila:** **aceeași cu a știfturilor** (o singură alegere, „Grila”: centrată pe formă sau ca în foaia cvs2), deci un știft
   de deasupra stă exact peste locașul de dedesubt și două forme se pun una peste alta. Cu grila centrată, dintre cele patru
   așezări e aleasă **cea cu cele mai multe locașuri, iar la egalitate cea cu cele mai multe știfturi** (la egalitate și aici,
   prima, ca în ADR 0288). Fără locașuri, alegerea e cea de azi, deci piesa de azi.
   *Alternativa:* întâi știfturile, apoi locașurile (atunci o fâșie de 14,5 mm ar avea două știfturi și niciun locaș: nu s-ar
   mai prinde de nimic).
5. **Implicit:** **„Dedesubt: Plin”**, deci forma de azi iese la fel, octet cu octet, iar o listă salvată nu se schimbă; „Cu
   locașuri” le pune. Când nu încape niciunul, editorul o spune, cu cât loc cere un locaș.
   *Alternativa:* „Cu locașuri” implicit.

Forma se tipărește cu fața de jos pe masă, deci tavanul fiecărui locaș e o punte de Ø5, ca la cărămizile pline de aici; nu
cere suport.

## Ce se probează (pe plase, întâi)

- Locurile, pe hârtie: dreptunghiul 16 × 32 are 8 locașuri, chiar sub cele 8 știfturi (ca o placă 2 × 4), oriunde în foaie;
  fiecare e o prindere `locas` pe fața de jos, în jos, adâncă de 2,1 mm, oarbă.
- Marginea: un pătrat de 6,61 mm are un locaș, unul de 6,59 niciunul, cu avertismentul; pe un pătrat de 6,5, cu știfturi și cu
  locașuri, un știft și niciun locaș.
- Grila: fâșia de 14,5 × 6,7: doar cu știfturi, două (așezarea „între”); doar cu locașuri, unul în mijloc; cu amândouă, un
  locaș și un știft, unul peste altul.
- Calibrarea: cu varianta de locaș 5 (jocul 0,2), raza e 2,6, iar pătratul de 6,61 nu mai are niciun locaș.
- Grosimea: la 2,9 mm forma are locașuri, la 2,8 niciunul, cu avertismentul; locașul are 2,1 mm la orice grosime peste.
- Găurile: pătratul 40 cu gaura 16 în mijloc are 16 locașuri, niciunul la mai puțin de 3,3 mm de gaură; o insulă din gaură își
  are locașul ei.
- Plasa: închisă, fără fețe întoarse.
- Prinderile, întrebate pe plasă: fiecare locaș e gol cât știftul plus jocul, de la gură până la fund, cu lemn deasupra, și
  ține știftul din două părți.
- Fără „Cu locașuri”, piesa e cea de azi (aceleași triunghiuri, aceleași prinderi).

## Nedovedit fără tipărire

Dacă o formă tipărită cu locașurile la 0,8 mm de margine se prinde peste o placă LEGO și ține ca o placă LEGO plină (jocul de
locaș din calibrare e cel care ține cărămizile pline de aici).

## Ce nu face

Nu face fundul gol, cu tuburi (alternativa de la 1). Nu schimbă nicio altă piesă. Nimic în aplicație, nimic pe server: doar
pachetul extensiei (Easy 3Draw 18.58.0).
