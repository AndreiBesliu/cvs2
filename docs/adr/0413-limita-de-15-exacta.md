# ADR 0413: Limita de 15° a căutării vecinelor, socotită exact, în verificarea din „Modelul”

**Starea:** propus pe 20.12.2026 de linia atelierului, cu recomandarea aplicată în cod, la cuvântul owner-ului „Pornește
limita exactă” (20.12, în sesiunea liniei). Felia 3.Cg-10 (ramura `wip/3.Xh-biblioteca-ui`). Întrebarea de mai jos e a
owner-ului și o poate întoarce.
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
   urmă dă aceleași verdicte: o limită mai mare decât cea adevărată nu schimbă nimic, fiindcă dincolo de 15° înclinarea tot
   crește, deci bucata oprită acolo iese oricum „se răstoarnă” sau „ar cădea”. Costă însă timp: pe 1 000 de scene cu bucăți
   pe un bloc, vreo 20 s, față de 12 s cu limita exactă (cât cu cea veche).
2. **Dacă înclinarea nu ajunge niciodată la 15° în jurul axei** (o axă aproape verticală), căutarea merge până la un sfert
   de tură. *Alternativa:* o jumătate de tură.
3. **Restul rămâne:** după aplecare, o înclinare de peste 15° înseamnă tot „se răstoarnă” sau „ar cădea”. Niciun text nou,
   doar avertisment, nimic ținut în model.

## Ce nu face

- Frecarea pe un sprijin înclinat, greutatea dată vecinelor și o vecină deja atinsă rămân cum erau (ADR 0411).
- Ciocnirea cere tot un sfert de milimetru de lemn comun: o vecină atinsă în ultimul grad dinaintea limitei poate rămâne
  negăsită, ca până acum.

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
  greșită, una singură, ultima) sunt echivalente pentru verdict, cu motivul în listă.
- Doar pachetul extensiei: Easy 3Draw 18.83.0.
