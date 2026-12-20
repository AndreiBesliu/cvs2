# ADR 0412: Contactele „stă pe” de la început care se ridică la aplecare, în verificarea din „Modelul”

**Starea:** propus pe 16.12.2026 de linia atelierului, cu recomandarea aplicată în cod, la cuvântul owner-ului „Linia
propune una (Recommended)” (16.12, după-amiaza), dat mai departe de sesiunea principală: „alegi tu cea mai folositoare
dintre ele, scrii un ADR scurt din intervalul tău (0410–0419), cu recomandarea în față și motivul alegerii, apoi codul,
cu recomandarea aplicată.” Felia 3.Cg-9 (ramura `wip/3.Xh-biblioteca-ui`). Întrebările de mai jos sunt ale owner-ului:
le poate întoarce.
**Schimbă:** ADR 0411, „Ce nu face” („Contactele „stă pe” de la început rămân în loc, și când se ridică la aplecare”).

## Recomandarea, întâi

**Un contact „stă pe” de la început ține bucata doar cât punctul ei e încă pe piesa care îl ținea.** Ridicat de aplecare,
iese din loc; se întoarce în el abia când punctul coboară înapoi la cota la care stătea, ca vârfurile pe masă.

## De ce aceasta, dintre cele patru rămase după ADR 0411

Cele patru erau: frecarea pe un sprijin înclinat, greutatea dată vecinelor, contactele de la început care se ridică și o
vecină deja atinsă care nu mai oprește aplecarea.

- **Contactele ridicate sunt singurele care pot spune „stă” despre o piesă care cade.** Până acum, după o aplecare,
  locul ținea toate contactele de la început, și pe cele de care bucata s-a ridicat. La o aplecare peste un colț, locul
  ieșea mai lat decât e, iar centrul cădea în el: verificarea spunea „stă pe”, deși piesa se răstoarnă lateral. Un
  avertisment care tace exact unde trebuia să vorbească e cea mai rea greșeală a verificării.
- Celelalte greșesc mai ales în partea sigură sau cer mai mult: vecina deja atinsă dă de cele mai multe ori „se
  răstoarnă” în loc de „stă”; greutatea dată vecinelor cere altă ordine a judecății (de sus în jos, și în lateral);
  frecarea n-are un model bun fără coeficienții materialului.

## Decizia (cu recomandarea aplicată)

1. **Un contact de la început rămâne în loc doar cât punctul bucății din el e la cel mult PE_MASA (0,05 mm) deasupra
   cotei la care stătea** (cota fețelor de jos ale bucății, din care vine contactul). *Alternativa:* în loc la orice
   aplecare (cum era).
2. **Locul îl socotește unde a ajuns punctul,** nu unde era la început: centrul și contactele se mișcă la fel, deci
   verdictul ține de poziția lor una față de alta. *Alternativa:* locul de la început (aceeași greșeală, mai mică).
3. **Un contact ridicat se întoarce în loc când punctul lui coboară înapoi la cota lui,** cu unghiul socotit exact, ca la
   masă: e de cele mai multe ori chiar colțul care o oprește (marginea din spate a piciorului, care coboară înapoi pe
   bloc). *Alternativa:* doar iese din loc, iar piesa de sub el o prinde ca vecină (ADR 0349). Prinderea ca vecină cere
   un sfert de milimetru de lemn comun: lângă axă, punctul coboară încet, deci ar trece de 15° înainte să fie prins.
4. **Axa aplecării prin aceste contacte rămâne la cota aplecării** (ADR 0411, decizia 2): nu se schimbă nimic la
   bucățile care nu se ridică de pe ele.
5. **Niciun text nou; doar avertisment, nimic ținut în model.**

## Ce nu face

- Nu verifică dacă punctul întors a ajuns tot deasupra piesei care îl ținea (se mișcă puțin, odată cu bucata).
- O bucată de pe masă sprijinită și pe o piesă înaltă se rotește în jurul unei axe de la masă (ADR 0411, decizia 2), deci
  față de piesă se mută puțin pe orizontală; centrul și contactele se mută la fel.
- **Limita de 15° a căutării vecinelor poate opri căutarea prea devreme,** găsit la felia aceasta: ea lasă doar cât mai
  e până la 15° din înclinarea de acum, iar cu o axă neparalelă cu cea de dinainte înclinarea crește mai încet decât
  unghiul. Socotită exact, peste codul feliei, ar schimba 23 de verdicte din 2 000 de scene distincte cu bucăți pe un bloc,
  toate din „cade” în „stă pe” (o vecină atinsă înainte de 15°, pe care căutarea n-o mai vedea), și unul din 2 000 cu
  bucăți pe masă; independent de felia aceasta (peste codul de dinainte, tot 23 pe bloc). Rămâne o felie a ei, propusă.
  Din 3.Cg-10 (ADR 0413), limita e socotită exact.
- Frecarea, greutatea dată vecinelor și vecina deja atinsă rămân cum erau (ADR 0411).

## Implementarea (3.Cg-9)

- **Motorul** (`lego.ts`): sprijinul unei piese pe alta (`sprijinPe`) dă acum, pentru fiecare colț al învelitoarei,
  și cota la care stă (x, y, z), ținută minte față de locul piesei (`memoSprijin`, cu tot cu z). `seAsaza` primește
  cotele contactelor de la început (`cotePiese`) și le apleacă punctele odată cu bucata; un contact e în loc doar cât
  punctul lui e la cel mult PE_MASA peste cota lui, socotit unde a ajuns. La fiecare pas, unghiul la care un contact
  ridicat coboară înapoi la cota lui (aceeași formulă ca vârfurile pe masă, pe axa orizontală sau pe cea oarecare) intră
  în unghiul aplecării. Cele două legături (bucățile de pe masă, `cotePe`, și cele de pe piese, `cotePuncte`) dau cotele.
- **Probele** (`test/unit/trenulet.verificare.ridicate.test.ts`, scrise întâi, două roșii pe codul de dinainte):
  un L aplecat peste colțul blocului pe un stâlp se răstoarnă lateral (până acum, „stă pe”); unul jos stă, ținut de
  colțul din spate care coboară înapoi pe bloc; un L de pe masă cu brațul pe un stâlp se răstoarnă (până acum stătea,
  aplecat cu vreo 13°); unul cu stâlpul scund stă, ținut de colțul stâlpului care se întoarce. Valorile, pe hârtie, din
  cutii. Proba ținerii minte (`trenulet.verificare.cade.test.ts`) citește acum colțurile cu cota lor.
- **Pe scene la întâmplare, distincte** (un L sau o scândură pe un picior, cu 1–4 stâlpi): din 2 000 de bucăți pe un
  bloc, 31 de verdicte schimbate: 25 din „stă pe” în „cade” (stătea pe contacte ridicate) și 6 din „cade” în „stă pe” (se
  apleca în jurul unui punct ridicat; acum, unde chiar ajunge); din 2 000 de bucăți pe masă, cu brațul pe un stâlp, 5: 3
  din „se răstoarnă” în „stă”, 2 invers. Construcțiile gata, aceleași verdicte, piesă cu piesă, în cam același timp
  (3,5 s toate șapte).
- **Otrăvurile** (`test/otravuri/3.Cg-9.py`): 13 / 13 prinse, martorul scapă. Ancorele mutate: 3.Cg-3 M11, 3.Cg-4 M04
  (scăpa din setul lui de la 3.Cg-6: acum îl prinde și proba nouă), 3.Cg-7 M01, M02, M10, 3.Cg-8 M07, M08.
- Doar pachetul extensiei: Easy 3Draw 18.82.0.
