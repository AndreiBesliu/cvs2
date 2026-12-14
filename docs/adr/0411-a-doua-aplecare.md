# ADR 0411: A doua aplecare, după contactul cu o vecină, în verificarea din „Modelul”

**Starea:** propus pe 14.12.2026 de linia atelierului, cu recomandările aplicate în cod, la cuvântul owner-ului „mergem cu
recomandarile tale” (14.12, seara), dat mai departe de sesiunea principală: „Întâi a doua aplecare. După ce atinge o
vecină, bucata se mai apleacă o dată, în jurul noului sprijin. Scrii un ADR scurt din 0410–0419, cu recomandarea ta,
apoi codul, cu recomandarea aplicată.” (Aplecarea bucăților de pe piese, a doua din mesaj, era deja gata ca 3.Cg-7, ADR
0410, la cuvântul owner-ului din sesiunea liniei.) Felia 3.Cg-8 (ramura `wip/3.Xh-biblioteca-ui`). Întrebările de mai jos
sunt ale owner-ului: le poate întoarce.
**Schimbă:** ADR 0349, decizia 4 („oprită pe o vecină, stă doar dacă centrul cade în noul loc; altfel se răstoarnă, fără
să mai caute o a doua aplecare”).

## Contextul

Din 3.Cg-6, o bucată care se apleacă și atinge o vecină se oprește acolo: dacă centrul ei nu cade în noul loc (masa,
sprijinul și punctele de contact cu vecina), se răstoarnă. Dar la montaj nu se oprește: se mai rostogolește, în jurul
noului sprijin, până ajunge pe alt loc sau cade de tot. Un braț lat, care atinge întâi un stâlp îngust sub un colț, s-ar
roti în jurul liniei dintre marginea piciorului și stâlp și ar ajunge pe un al doilea stâlp, sub celălalt colț: stă,
strâmb. Azi, „se răstoarnă”.

## Decizia (cu recomandările aplicate)

1. **După ce atinge o vecină, dacă centrul iese din noul loc, se mai apleacă.** Peste marginea noului loc cea mai
   apropiată de centru, până atinge masa sau o altă vecină; și tot așa, cât timp înclinarea totală e de cel mult 15°.
   *Alternativa:* oprirea la prima vecină (cum era în 3.Cg-6).
2. **Axa trece prin cele două puncte de sprijin ale marginii, la înălțimea lor.** Un vârf de pe masă e la cota mesei,
   un punct de contact cu o vecină, la cota lui; deci axa poate fi înclinată (de la masă până pe vârful stâlpului).
   Contactele „stă pe” de la început rămân, ca până acum, la cota aplecării. Când centrul e cel mai aproape de un singur
   punct (un colț al locului), axa e orizontală, prin el, de-a curmezișul spre centru. *Alternativa:* axa mereu
   orizontală, la cota mesei (mai simplu, dar o margine înclinată s-ar roti în jurul unei linii pe care nu stă nimic).
3. **Înclinarea totală, oricare ar fi axele, e de cel mult 15°** (unghiul dintre verticala bucății și verticală, ca în
   ADR 0347, decizia 8).
4. **O vecină atinsă la începutul unei aplecări n-o oprește:** e sprijinul în jurul căruia se apleacă.
5. **La fel pentru bucățile de pe piese** (ADR 0410).
6. **Niciun text nou; doar avertisment, nimic ținut în model.**
7. **Capetele axei de pe vecine rămân sprijin la pasul următor.** Sunt pe axă, deci nu s-au mișcat; ciocnirea lor (lemnul
   comun de un sfert de milimetru, ADR 0349) se poate micșora sub prag la rotire, dar bucata tot stă pe ele. Fără asta,
   o vecină pe care se sprijină ar ieși din loc, iar pasul următor s-ar apleca peste o margine pe care nu stă nimic.
8. **Cel mult 32 de pași de aplecare;** peste ei, se răstoarnă. Pe 1 800 de scene la întâmplare (un L sau o scândură pe
   un picior, cu 1–4 stâlpi), o bucată a avut cel mult 4 pași.

## Ce nu face

- Nu ține seama de frecare sau de alunecare: o bucată nu alunecă de pe un sprijin înclinat.
- Vecinele rămân nemișcate și nu primesc greutatea.
- Contactele „stă pe” de la început rămân în loc, și când se ridică la aplecare (ca până acum).
