# ADR 0413: Limita de 15° a căutării vecinelor, socotită exact, în verificarea din „Modelul”

**Starea:** propus pe 20.12.2026 de linia atelierului, cu recomandarea aplicată în cod, la cuvântul owner-ului „Pornește
limita exactă” (20.12, în sesiunea liniei). Felia 3.Cg-10 (ramura `wip/3.Xh-biblioteca-ui`). Întrebarea de mai jos e a
owner-ului și o poate întoarce. Completat pe 20.12 de felia 3.Cg-11, după recenzia lui 3.Cg-10: plafonul de un sfert de
tură (decizia 2) și motivul alternativei din decizia 1.
**Schimbă:** ADR 0349, decizia căutării („cel mult cât mai e până la 15°”), și ADR 0412, „Ce nu face” (limita poate opri
căutarea prea devreme).

## Recomandarea, întâi

**La fiecare pas al aplecării, vecinele se caută până la unghiul la care înclinarea bucății ajunge chiar la 15° în jurul
axei pasului**, nu doar „cât mai e” din înclinarea de acum (15° minus înclinarea).

## De ce

„Cât mai e” e doar o margine de jos. Rotită în jurul unei axe care nu e paralelă cu cea de dinainte, verticala bucății se
înclină mai încet decât unghiul de rotire. Căutarea se oprea atunci înaintea unei vecine pe care bucata o atinge înainte de
15°. Verificarea spunea „ar cădea” sau „se răstoarnă” despre o piesă care stă, sprijinită pe vecina aceea.

## Decizia (cu recomandarea aplicată)

1. **Unghiul de căutare e primul unghi pozitiv la care componenta pe z a verticalei, rotită în jurul axei pasului, ajunge la
   cos 15°.** Componenta e c + a·cos φ + b·sin φ, deci unghiul se socotește dintr-o formulă, ca unghiul la care un vârf
   ajunge pe masă. La primul pas, cu verticala dreaptă și axa orizontală, unghiul e chiar 15°, ca până acum.
   *Alternativele:* cum era (o margine de jos, care scapă vecine); sau căutarea mereu până la un sfert de tură. Aceasta din
   urmă a dat aceleași verdicte pe toate scenele încercate. O limită mai mare decât cea adevărată schimbă un verdict doar
   dacă bucata, oprită pe vecina de dincolo de 15°, ar fi trecut altfel de cea mai mare înclinare și s-ar fi întors sub 15°
   înainte să se oprească. Pe axa orizontală nu se poate: înclinarea crește până dincolo de un sfert de tură, iar masa o
   oprește înainte. Pe o axă înclinată se poate doar dacă axa e aproape verticală (precizat în 3.Cg-11; la 3.Cg-10 scria
   „dincolo de 15° înclinarea tot crește”, adevărat doar pe axa orizontală). Costă însă timp: pe 1 000 de scene cu bucăți
   pe un bloc, vreo 20 s, față de 12 s cu limita exactă (cât cu cea veche).
2. **Dacă înclinarea nu ajunge niciodată la 15° în jurul axei** (o axă aproape verticală), căutarea merge până la un sfert
   de tură. **Sfertul de tură e plafonul și când rădăcina e mai departe de el** (precizat în 3.Cg-11). O rădăcină peste 90°
   cere tot o axă abruptă, pe care înclinarea abia crește. O vecină atinsă între sfertul de tură și rădăcină nu se vede;
   măsurat, n-a schimbat niciun verdict: pe 48 000 de scene cu un stâlp sprijinit de o vecină (rădăcini peste 90° la vreo 7
   pași din 2 000), rădăcina folosită și dincolo de 90° dă aceleași verdicte. Nu e o demonstrație: verificarea de după
   rotire se uită doar la înclinarea de la capăt, iar pe o axă abruptă înclinarea poate trece de 15° și coborî la loc
   înainte de masă. O rotire de peste un sfert de tură în jurul unei axe aproape verticale e bucata răsucită pe sprijinele
   ei, pe care aplecarea peste o margine (fără frecare, fără alunecare) nu o descrie oricum.
   *Alternativele:* plafonul doar fără rădăcină, cu rădăcina folosită și peste 90° (n-are probă: nicio scenă încercată nu
   arată deosebirea); o jumătate de tură sau o tură întreagă fără rădăcină (o tură întreagă a schimbat 2 verdicte din
   16 000, în ambele sensuri).
3. **Restul rămâne:** după aplecare, o înclinare de peste 15° înseamnă tot „se răstoarnă” sau „ar cădea”. Niciun text nou,
   doar avertisment, nimic ținut în model.

## Ce nu face

- Frecarea pe un sprijin înclinat, greutatea dată vecinelor și o vecină deja atinsă rămân cum erau (ADR 0411).
- Ciocnirea cere tot un sfert de milimetru de lemn comun: o vecină atinsă în ultimul grad dinaintea limitei poate rămâne
  negăsită, ca până acum.
- O vecină atinsă după un sfert de tură, pe o axă aproape verticală, nu se vede, chiar dacă înclinarea n-a ajuns la 15°
  (decizia 2).

## Implementarea (3.Cg-10)

- **Motorul** (`lego.ts`, `seAsaza`): funcția `panaLaInclinare` dă unghiul la care înclinarea ajunge la 15°, pe axa pasului.
  Pentru axa orizontală, direcția ei e [−uy, ux, 0]; pentru axa oarecare, direcția ei. Unghiul intră în locul diferenței de
  dinainte, cu aceeași toleranță de 1e−9.
- **Proba** (`test/unit/trenulet.verificare.limita.test.ts`, scrisă întâi, roșie pe codul de dinainte): o piesă pe masă,
  cu un picior scurt care o oprește întâi la 9,93°. A doua aplecare are loc în jurul unei margini orizontale, aproape
  perpendiculară pe prima. Limita veche lăsa 5,07°, iar înclinarea ajunge la 15° abia la 9,53°. Un stâlp înalt de 6,5,
  atins între cele două, o ține: stă (până acum, „se răstoarnă”). Martorii, cu valorile pe hârtie: fără stâlp se răstoarnă;
  un stâlp atins înaintea limitei vechi o ținea și până acum; unul atins după 15° n-o ține. Pe un bloc, două scene din cele
  la întâmplare, cu axa a doua înclinată, cu unghiurile măsurate pe motor: una „stă pe” (până acum, „ar cădea”); cealaltă
  ține termenul constant al formulei (fără el, limita ar ieși 9,59°, înaintea vecinei atinse la 12,28°).
- **Proba lui 3.Cg-8** (`trenulet.verificare.aplecare2.test.ts`): pragul măsurat al stâlpului B era între 15,70 și 15,75 și
  e acum între 15,25 și 15,26. Limita veche oprea căutarea prea devreme și acolo. Valorile probei (15,9 stă; 15,26 stă; 15,23
  se răstoarnă) prind în continuare cele două alternative ale axei din ADR 0411. Cu limita exactă, pragul lor e peste 16,07
  pentru axa orizontală la cota mesei și sub 15,21 pentru cea prin capătul de pe masă.
- **Pe scene la întâmplare, distincte** (aceleași ca la 3.Cg-9, cu 4 semințe): din 8 000 de bucăți pe un bloc, 53 de
  verdicte schimbate, toate din „ar cădea” în „stă pe”. Din 8 000 de bucăți pe masă, cu brațul pe un stâlp, 2 schimbate,
  din „se răstoarnă” în „stă”. Construcțiile gata dau aceleași verdicte, piesă cu piesă, în cam același timp (în jur de 9 s
  toate șapte pe mașina de azi, cu ambele variante).
- **Otrăvurile** (`test/otravuri/3.Cg-10.py`): cele care micșorează limita sunt prinse; cele care o pot doar mări (rădăcina
  greșită, una singură, ultima) sunt echivalente pentru verdict pe axa orizontală și practic pe cea înclinată (precizat în
  3.Cg-11), cu motivul în listă.
- Doar pachetul extensiei: Easy 3Draw 18.83.0.

## Implementarea (3.Cg-11)

- **De ce:** recenzia lui 3.Cg-10 (50612124294) n-a găsit nicio greșeală în motor, dar două lucruri. Ramura fără rădăcină
  (decizia 2) n-avea probă: nicio scenă din `trenulet.verificare.limita.test.ts` n-avea o axă fără rădăcină, iar otrava
  M11 din `3.Cg-10.py` punea limita 0 peste tot, deci o prindeau probele vechi. Plafonul de 90° tăia și o rădăcină care
  există, iar decizia 2 spunea „doar dacă nu ajunge niciodată”.
- **Proba** (`trenulet.verificare.limita.test.ts`, trei teste noi): un stâlp subțire, 3,5 × 3,5, înalt de 28,5, cu o placă
  sus (−2 … 23 × 1 … 6,5, groasă de 3), se apleacă peste marginea x = 3,5 și se reazemă de vecina N1, lipită de el doar pe
  0 … 0,5 în y. Pe hârtie: o atinge după 3,02°; centrul iese din noul loc peste latura de la N1 la colțul (3,5; 3,5) de pe
  masă. Axa prin ele e la 7,17° de verticală, iar înclinarea cea mai mare pe o tură e 13,67°, deci formula n-are rădăcină.
  Placa, rotită, atinge stâlpul P (11 … 13 × −7 … −5) după 37,79° și stâlpul Q (0 … 2 × −17 … −15) abia după 101,91°. Pe
  motor, cu oprirea de pe N1 la 3,88° (un sfert de milimetru după atingere): 13,9°, 41,8° și 104,2°. Cu P stă (și cu P
  mutat cu un milimetru în fiecare parte); fără P și cu Q se răstoarnă. Scena e și o probă a lui 3.Cg-10: limita veche
  (15° − 3,88°) n-ar fi văzut P.
- **Otrăvurile** (`test/otravuri/3.Cg-11.py`): doar ramura fără rădăcină, cu plafonul 0, 30°, o jumătate de tură și o
  tură întreagă, 4 / 4, fiecare prinsă doar de proba nouă; martorul scapă.
- **Plafonul de 90°:** rămâne mereu (decizia 2, precizată). Pe 48 000 de scene cu un stâlp sprijinit (cu rădăcini peste
  90°), rădăcina folosită și dincolo de 90° dă aceleași verdicte; fără o scenă care să le deosebească, schimbarea n-ar avea
  probă.
- Codul nu se schimbă: pachetul rămâne Easy 3Draw 18.83.0.
