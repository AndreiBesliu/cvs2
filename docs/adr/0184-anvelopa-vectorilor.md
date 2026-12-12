# ADR 0184 — Anvelopa vectorilor

**Starea:** acceptat pe 07.12.2026, cu recomandările aplicate: owner-ul a ales „Pornește cu recomandările” la propunerea liniei
(transmis de sesiunea principală). Întrebările 1–7 de mai jos sunt **hotărâte pe 12.12.2026**, cum sunt implementate: owner-ul,
la lista întrebărilor deschise, „mergem cu recomandarile tale si la cele vechi” (transmis de sesiunea principală). Linia tăierii și conversiei, ramura `wip/10.3p-legare` (din `main` `cc5ad3f`).
**Se face:** felia 10.6↑a (anvelopa pentru vectori), apoi 10.6↑b (textul în anvelopă, mai jos), tot cu recomandările
aplicate. **Nu e al liniei:** 10.6↑c (anvelopa unui relief, a liniei reliefului).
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
  la «Desprinde și convertește», întrebarea surorilor numără doar formele (ghidul pus de 5 ori, forma de 2 ori: „toate cele
  2”). Oracolul alege ghidul de jos tot după media pe lungime, cu 12 cazuri din sămânță cu ghidurile apropiate, de feluri
  diferite (o linie deasupra unei polilinii cu laturi inegale sau a unei cubice cu mânerele la început), unde media simplă a
  eșantioanelor ar alege celălalt ghid.
- **În browser** (`test/e2e/conversie.spec.ts`): un dreptunghi și două linii dintr-un DXF; cu două forme alese, butonul stă
  oprit; cu trei, dreptunghiul ajunge între linii (vârfurile din documentul salvat); Anulează îl pune la loc.

## Întrebările (hotărâte pe 12.12.2026: rămâne ce e implementat)

Owner-ul, pe 12.12.2026: „mergem cu recomandarile tale si la cele vechi”. Deci 1a, 2a, 3a, 4a.

1. **Unde stă anvelopa?** a) un bloc în panoul Convertește (implementat: pornirea +0, aceeași aplicare); b) o unealtă a ei,
   cu ghidurile trase pe pânză (cere loc în bară și o felie de interfață); c) în meniul de clic dreapta.
2. **Cum se aleg ghidurile?** a) ultimele două forme alese (implementat, ca la cuțitul-formă); b) un mod al pânzei în care
   omul dă clic pe ghiduri după ce a ales formele; c) ghidurile ca obiecte ale anvelopei, păstrate și editabile după
   (anvelopa „vie”, cu documentul nou: v43, cerut sesiunii principale).
3. **Cum se parcurg ghidurile?** a) pe lungime implicit și pe X la alegere (implementat); b) doar pe lungime; c) și „pe
   proiecție” (fiecare punct pe normala ghidului), ca o felie nouă.
4. **Ce iese?** a) linii și cubice, sub toleranță (implementat); b) și arce, unde se poate (Arce, după, face asta deja);
   c) o polilinie deasă (mai simplu, dar fișiere mari și noduri multe).

## Textul în anvelopă (felia 10.6↑b, 07.12.2026)

Pornită la cuvântul sesiunii principale, după recenzia lui 10.6↑a („cu recomandările tale aplicate”); întrebările de mai jos
au rămas la owner, cu recomandarea implementată, până pe 12.12.2026.

1. **Ce face:** un text ales **singur** (în afară de cele două ghiduri) și deformat cu **Deformează** rămâne **text**: blocul
   lui (ADR 0105 §4) primește câmpul `anvelopa` (ghidurile de jos și de sus, copiate, în **sistemul așezării textului**, plus
   ghidarea și toleranța) și amprenta contururilor deformate. La editare (unealta Text, **Aplică**), textul se așază drept și
   trece prin aceeași hartă (`text/inAnvelopa.ts`): cutia e a textului drept nou, deci un text mai lung se întinde tot între
   ghiduri. Panoul Text o spune, iar **Scoate din anvelopă** îl pune drept la Aplică (blocul pierde câmpul).
2. **Unde se scrie blocul:** pe firul principal, în acțiunea `document.converteste` (`model/anvelopaText.ts`), după ce workerul
   a deformat contururile ca la orice formă: blocul se citește cu valibot, iar workerul CAM nu-l are (în worker, +4,1 kB;
   măsurat). Panoul trimite acțiunii cererea anvelopei (`ConversieCalculata.anvelopa`). Harta e una singură, comună conversiei
   și textului (`hartaGhiduri`, `conturGhid`), deci textul reașezat iese ca cel deformat întâi (la rotunjirea dublelor).
3. **Rămâne text doar** cu blocul valid, fără curbă (ADR 0108) și fără altă anvelopă, nu o plăcuță, cu instanța neîntoarsă și
   rădăcina fără matrice (sistemul așezării e atunci al foii, mutat), și cu **fiecare contur deformat** (din 10.6↑b-2: un
   contur pe care conversia l-a sărit pe tăcute, rămas neschimbat, ar fi lăsat o literă dreaptă într-un text cu anvelopă, pe
   care reașezarea l-ar fi refuzat, cu „Aplică” oprit). Altfel textul devine vectori, ca în 10.6↑a (blocul nu se mai
   potrivește cu contururile). Un text în anvelopă nu stă și pe o curbă (schema o refuză).
4. **Transformările:** mutarea și rotirea instanței după deformare țin textul (ghidurile sunt în sistemul lui); scalarea
   uniformă crește și ghidurile (`blocScalat`); cea neuniformă îl face vectori (`textNeuniformPosibil`). Plăcuțele unui șablon
   cu un text în anvelopă își așază literele prin ea (refuzul nou `anvelopa`, dacă nu se poate).
5. **Documentul:** neschimbat (blocul de text nu e o schemă a documentului: un câmp necunoscut al lui se păstrează și de o
   versiune care nu-l știe, care taie la fel). Programul nu se schimbă: textul taie contururile, ca înainte.
6. **Proba:** `test/unit/anvelopa.text.test.ts` (Roboto, pe hârtie: blocul, ghidurile mutate cu (−300, −300), oracolul
   independent pe contururi, pe lungime și pe X; reașezarea dă aceleași contururi la 1e-9 mm, un text nou e judecat de oracol
   între ghidurile din bloc; întors, oglindit, ales cu altă formă, deja în anvelopă sau cu un contur sărit (10.6↑b-2, forțat
   în probă: recenzia n-a găsit o intrare care să-l dea): vectori; scalarea; schema);
   `test/e2e/conversie.spec.ts` („HI” între două linii, prin interfață: blocul salvat, panoul Text, Scoate din anvelopă).

### Întrebările textului (hotărâte pe 12.12.2026: rămâne ce e implementat)

Owner-ul, pe 12.12.2026: „mergem cu recomandarile tale si la cele vechi”. Deci 5a, 6a, 7a.

5. **Când rămâne text?** a) doar ales singur, drept pe foaie (implementat: harta în sistemul textului e atunci harta de pe
   foaie); b) și întors (harta în sistemul textului, deci altă deformare decât cea văzută pe foaie); c) și cu alte forme alese
   (cutia comună ar trebui ținută în bloc).
6. **Ghidurile:** a) copiate în text la Deformează (implementat: ghidurile de pe foaie se pot muta sau șterge); b) legate de
   ghidurile de pe foaie (anvelopa „vie”, întrebarea 2c, cu documentul nou).
7. **Un text deja în anvelopă, deformat din nou:** a) devine vectori (implementat); b) i se înlocuiește anvelopa (textul drept
   s-ar reface din bloc, cu fontul, pe firul principal).

## Se redeschide dacă

- owner-ul cere, mai târziu, anvelopa „vie” (2c) sau altă ghidare (3c): o felie nouă, cu un ADR nou;
- un desen real arată noduri prea multe (pragul de 12 puncte sau toleranța implicită).
