# ADR 0184 — Anvelopa vectorilor

**Starea:** acceptat pe 07.12.2026, cu recomandările aplicate: owner-ul a ales „Pornește cu recomandările” la propunerea liniei
(transmis de sesiunea principală). Întrebările de mai jos rămân deschise, cu recomandarea implementată: owner-ul le poate
schimba oricând, fiecare cu felia ei. Linia tăierii și conversiei, ramura `wip/10.3p-legare` (din `main` `cc5ad3f`).
**Se face:** felia 10.6↑a (anvelopa pentru vectori). **Urmează:** 10.6↑b (textul în anvelopă), la raport. **Nu e al
liniei:** 10.6↑c (anvelopa unui relief, a liniei reliefului).
**Închide (în parte):** rândul de prag „Deformare în anvelopă (între două curbe), pentru vectori și reliefuri”
(`ACOPERIRE-ARTCAM-DESKPROTO.md`, rândul 28; `PLAN.md` §4, rândul 24, etapa 22): partea vectorilor.
**Documentul:** neschimbat (forma deformată e o cale obișnuită, din linii și cubice).

**Problema.** În ArtCAM, „Envelope Distortion” întinde vectorii aleși între două curbe: forma urmează curbele, ca un text pe
un arc, dar întreagă. Rândul de prag îl cere în v1, pentru vectori și pentru reliefuri. cvs2 are de la ADR 0180 conversiile
(Arce, Netezește, În cerc, În dreptunghi), toate în același panou și în același calcul din workerul CAM.

## Decizia

1. **Unde:** un bloc al panoului **Convertește** (ADR 0180 §8), „Anvelopă”, cu butonul **Deformează**. Nicio unealtă nouă,
   niciun buton nou în bară, nicio acțiune nouă: aplicarea trece prin `document.converteste` (un lot de `inlocuieste-piesa`),
   într-un pas de anulare, doar dacă desenul nu s-a schimbat cât s-a calculat. Pornirea: +0 kB.
2. **Ghidurile:** ultimele două forme alese (Shift + clic), ca la cuțitul-formă al tăierii (ADR 0180 §3). Fiecare trebuie să
   fie o singură cale deschisă, cu lungime (linii, arce, cubice). **Jos** e ghidul cu media y mai mică, pe lungime (integrala
   lui y pe parcurgere, împărțită la lungime; din 10.6↑a-2, deci nu depinde de felul segmentelor), iar pe el stă marginea de
   jos a cutiei formelor; ordinea alegerii lor nu contează. Ghidurile rămân neschimbate, și la «Desprinde și convertește»: un
   ghid pus de mai multe ori nu se desprinde (10.6↑a-2).
3. **Harta:** cutia comună a celorlalte forme alese, pe foaie, e [x0, x1] × [y0, y1]; un punct are u = (x − x0) / (x1 − x0) și
   v = (y − y0) / (y1 − y0) și ajunge în P = (1 − v) · J(u) + v · S(u). Două ghidări:
   - **Pe lungimea ghidurilor** (implicit): J(u) e punctul de la fracțiunea u din lungimea ghidului, pornit din capătul lui cu
     x mai mic (așa, un ghid desenat de la dreapta la stânga nu întoarce forma);
   - **Pe X:** J(u) e punctul ghidului de la x-ul punctului: fiecare punct urcă sau coboară, fără să se mute pe X; ghidul
     trebuie să meargă doar într-un sens pe X, fără să stea vertical în lățimea formelor (un semicerc cât cutia, la capete),
     și să acopere lățimea formelor (altfel refuzul `ghid-x`).
4. **Ieșirea:** fiecare segment al unei forme devine bucăți de cubică Hermite, cu capetele și tangentele hărții (derivata ei,
   prin regula lanțului); o bucată se primește doar dacă, în 12 puncte ale intervalului, stă la cel mult toleranța de punctul
   hărții cu același parametru (o margine de sus a abaterii Hausdorff), altfel se înjumătățește (cel mult 14 niveluri).
   Segmentele se taie întâi unde trec peste o îmbinare cu colț a unui ghid (acolo harta are colț, iar o cubică l-ar rotunji).
   O bucată cu mânerele pe coardă devine linie: cu două ghiduri drepte și paralele (harta afină), un dreptunghi rămâne patru
   linii. Colțurile formei rămân vârfuri. Toleranța: 0,001 … 1 mm (implicit 0,01). Peste 20 000 de segmente pe o formă,
   refuzul `prea-multe`.
5. **Forma deformată** e o cale pe foaie (elementul își păstrează id-ul, numele și operațiile; matricea lui o pune unde
   trebuie). Un cerc, un dreptunghi sau o elipsă devin căi. Rolul piesei rămâne.
6. **Piesele puse de mai multe ori** urmează regula conversiei (felia 10.3↑m): fără alegere se refuză (`impartita`), iar
   aplicația întreabă; cu «Convertește piesa», harta calculată pe instanța aleasă se aplică piesei, deci tuturor instanțelor.
7. **Programul nu se schimbă:** anvelopa schimbă doar geometria desenului, la clicul omului; nimic din CAM, post sau
   simulare nu s-a atins.
8. **Refuzurile:** `anvelopa-alese` (mai puțin de o formă și două ghiduri), `ghid`, `ghid-x`, `anvelopa-cutie` (formele n-au
   lățime sau înălțime), `prea-multe`, plus cele comune (`toleranta`, `impartita`).

## Proba

- **Oracolul independent** `test/oracles/anvelopa.ts` (scris înaintea modelului, fără nimic din `src/`): își citește formele
  cu cititorul oracolului tăierii, își eșantionează ghidurile des (4 096 de puncte pe segment), le parcurge cu tabelul lui și
  judecă după definiția din §3: imaginea fiecărui punct vechi stă la cel mult toleranța de formele noi, fiecare punct nou stă
  la cel mult toleranța de imaginea deasă a celor vechi (cu un vârf în plus unde forma veche trece peste o îmbinare a unui
  ghid), aceleași forme, cu aceeași închidere.
- **Corpusul din sămânță** (`test/unit/anvelopa.oracol.test.ts`): formele corpusurilor tăierii, cu instanțele rotite, între
  ghiduri din sămânță (linii, cubice, arce, polilinii, uneori scrise invers, alese în orice ordine), pe lungime și pe X, la
  0,005, 0,01 și 0,05 mm; documentul de după trece de ușă, ghidurile rămân neschimbate.
- **Pe hârtie** (`test/unit/anvelopa.test.ts`): dreptunghiul între ghiduri drepte paralele (pe lungime și pe X), pătratul
  sub un ghid înclinat (trapezul), dreptunghiul între semicercurile de 50 și 100 (laturile pe cercuri, prin (0, 50) și
  (0, 100)), refuzurile, piesa pusă de două ori. Din 10.6↑a-2 (`test/unit/anvelopa.recenzie.test.ts`, după recenzia
  independentă): media pe lungime a unei linii, a unei polilinii cu laturi inegale și a unui semicerc; acoperișul de jos sub o
  linie înclinată apropiată, ales în ambele ordini, cu orientarea citită pe primul colț; semicercul cât cutia, pe X, refuzat;
  la «Desprinde și convertește», ghidul pus de două ori rămâne aceeași piesă.
- **În browser** (`test/e2e/conversie.spec.ts`): un dreptunghi și două linii dintr-un DXF; cu două forme alese, butonul stă
  oprit; cu trei, dreptunghiul ajunge între linii (vârfurile din documentul salvat); Anulează îl pune la loc.

## Întrebările (cu recomandarea implementată)

1. **Unde stă anvelopa?** a) un bloc în panoul Convertește (implementat: pornirea +0, aceeași aplicare); b) o unealtă a ei,
   cu ghidurile trase pe pânză (cere loc în bară și o felie de interfață); c) în meniul de clic dreapta.
2. **Cum se aleg ghidurile?** a) ultimele două forme alese (implementat, ca la cuțitul-formă); b) un mod al pânzei în care
   omul dă clic pe ghiduri după ce a ales formele; c) ghidurile ca obiecte ale anvelopei, păstrate și editabile după
   (anvelopa „vie”, cu documentul nou: v43, cerut sesiunii principale).
3. **Cum se parcurg ghidurile?** a) pe lungime implicit și pe X la alegere (implementat); b) doar pe lungime; c) și „pe
   proiecție” (fiecare punct pe normala ghidului), ca o felie nouă.
4. **Ce iese?** a) linii și cubice, sub toleranță (implementat); b) și arce, unde se poate (Arce, după, face asta deja);
   c) o polilinie deasă (mai simplu, dar fișiere mari și noduri multe).

## Se redeschide dacă

- owner-ul vrea anvelopa „vie” (întrebarea 2c) sau altă ghidare (3c);
- un desen real arată noduri prea multe (pragul de 12 puncte sau toleranța implicită).
