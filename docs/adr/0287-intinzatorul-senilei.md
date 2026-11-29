# ADR 0287: Întinzătorul șenilei

**Starea:** propus pe 29.11.2026 de linia atelierului, la cuvântul owner-ului „ok, continua cu felia urmatoare din nota
liniei”; merge înainte cu recomandările de mai jos (regula din 27.11: o alegere a owner-ului se pune grupat, cu
recomandarea în față, iar linia merge înainte cu recomandarea), până la cuvântul lui. Felia 3.Cp a liniei atelierului
(ramura `wip/3.Xh-biblioteca-ui`).
**Continuă:** ADR 0280 (șenila, 3.To), care avea în plan „întinzătorul”, și ADR 0286 (lanțul, 3.Co), care l-a lăsat pentru
felia următoare.

## Contextul

Azi, montajul șenilei pune axele celor două pinioane în găurile grinzilor (grila de 8 mm), iar șenila are un număr întreg
de zale de 12 mm. Cele două se potrivesc rar: montajul spune câți milimetri de joc rămân și la ce distanță ar sta axele cu
șenila întinsă. Pe toată plaja editorului (pinioanele de 6–40 de dinți, între axe 2–60 de știfturi: 60 137 de montaje care
nu se ating), distanța la care șenila stă întinsă e cu 0 până la 7,05 mm mai mare decât cea de pe grilă, aproape la fel de
des orice valoare din interval: doar ~17 % dintre montaje sunt sub 1 mm. Cu jocul acela șenila atârnă și poate sări de pe
pinion, iar un LEGO pe grilă nu are cum s-o întindă.

## Decizia (cu recomandările aplicate)

1. **Ce fel de întinzător:** **placa de întindere**. E o grindă groasă scurtă (7,8 mm, ca grinzile Technic), cu trei găuri.
   Două sunt găuri de știft pe grilă, la 8 mm. A treia e gaura axului, la 8 + s mm de a doua, unde s e cât lipsește grilei ca
   șenila să stea întinsă (plus strângerea). Placa se prinde cu două știfturi în ultimele două găuri ale grinzii (grinda se
   termină acolo), iar axul celui de-al doilea pinion trece prin gaura ei de capăt. Se pun două plăci, câte una de fiecare
   parte a pinionului; placa e simetrică, deci aceeași piesă merge pe ambele părți. Gaura axului e rotundă, ca o gaură de
   știft fără lamaj: axul se învârte în ea.
   *Alternative:* placa excentrică, rotită pe un știft, cu o roată de găuri de blocare (se reglează după tipar, în trepte,
   dar are mai multe piese și e mai greu de probat); rola de întindere pe un braț, ca la buldozerele LEGO (o roată care apasă
   șenila între pinioane; cere un braț pe pivot și depinde de cum atârnă zalele rigide).
2. **Strângerea:** un câmp de −1 … +1 mm (implicit 0: axul exact la distanța la care șenila stă întinsă). Cu o valoare
   negativă șenila stă lăsată, cu una pozitivă, strânsă.
   *Alternativa:* fără câmp, mereu exact întinsă.
3. **Unde e în atelier:** în editorul șenilei apare încă o piesă, „Piesa: Zala / Lanțul / Pinionul / Placa de întindere”, cu
   strângerea. Placa se face din montajul editorului: dinții, celălalt pinion și distanța dintre axe. Lângă „Fă șenila” vine
   o alegere nouă, „Întinderea: Fără / Cu plăcile”, implicit Fără, deci lista de azi nu se schimbă. Cu plăcile, „Fă șenila”
   pune în plus câte două plăci pe șenilă.
   *Alternativa:* „Fă șenila” pune plăcile singură, de câte ori rămâne joc.

## Ce se probează (pe plase, întâi)

- Corpul e închis, la montaje diferite și la marginile strângerii.
- Cotele, pe hârtie:
  - găurile la x = 0, 8 și 16 + s, pe axa plăcii;
  - lățimea 7,2, grosimea 7,8, capetele rotunde;
  - lamajul doar la găurile de știft;
  - gaura axului, cât gaura de știft, de sus până jos.
- s, pe hârtie: pinioanele de 10 cu 10 la 8 știfturi au 21 de zale (252 mm), iar șenila stă întinsă cu axele la 66 mm, deci
  s = 2 și gaura axului e la 18 mm de prima. La 9 știfturi sunt 22 de zale fără joc, deci s = 0. La perechile inegale,
  lungimea curelei deschise pe razele z · 12 / 2π, cu axele la 8k + s, e exact numărul de zale × 12.
- Strângerea mută gaura axului cu ea; marginile ei.
- Prinderile: cele trei găuri, pe ambele fețe, la locurile de pe hârtie (lamajul doar la găurile de știft).
- Când pinioanele s-ar atinge: avertismentul, iar placa nu mută axul.

## Nedovedit fără tipărire

Dacă două plăci țin axul destul de drept sub tragerea șenilei și dacă strângerea 0 e cea bună pentru zalele tipărite (de
aceea strângerea e un câmp).

## Ce nu face

Nu schimbă zala, lanțul, pinionul și nici lista de azi a lui „Fă șenila” (implicit „Fără”). Nimic în aplicație, nimic pe
server: doar pachetul extensiei (Easy 3Draw 18.53.0).

## Implementarea (3.Cp)

Felia 3.Cp, pe ramura `wip/3.Xh-biblioteca-ui`, Easy 3Draw 18.53.0:

- **Motorul** (`extensii/trenulet/sursa/lego/lego.ts`):
  - `montajSenila` e calculul de montaj de până acum, scos din API (`senilaMontaj` îl întoarce neschimbat);
  - `intindereCote` dă știfturile dintre axe (2–60, întregi), strângerea (−1 … +1, la zecime), s și gaura axului pe placă
    (`ax` = 16 + s); când pinioanele s-ar atinge, spune asta, iar s e 0;
  - `placaIntindere` e piesa `{ tip: "senila", piesa: "intindere", dinti, pereche, distanta, strangere }`: conturul, cu
    capetele rotunde, și cele trei găuri, cu lamaj de 0,8 mm doar la găurile de știft; prinderile sunt cele trei găuri, pe
    ambele fețe;
  - `senilaIntindere` (în API) dă cotele pentru atelier.
- **Atelierul**:
  - „Piesa: … / Placa de întindere” are explicația și „Strângerea (mm)”; dinții, celălalt pinion și distanța dintre axe
    refac placa, fiindcă ea se face din montaj;
  - textul montajului spune unde se prinde placa („în găurile grinzii de la k − 2 și k − 1 știfturi de axul primului pinion”)
    și unde ține axul, iar când șenila stă deja întinsă pe grilă, o spune;
  - lângă „Fă șenila”, „Întinderea: Fără / Cu plăcile”; cu plăcile, „Fă șenila” pune încă două plăci, ca placa din editor.
- **Probele** (scrise întâi):
  - `test/unit/trenulet.intindere.test.ts`: corpul închis la șase montaje și la patru strângeri; s pe hârtie; cureaua cu
    axele la 8k + s, egală cu zalele × 12 la opt perechi; cotele pe plasă (găurile, lamajul, capetele, grosimea);
    prinderile la locurile lor; marginile;
  - mostrele din `trenulet.prinderi.test.ts` și din `trenulet.model.test.ts`;
  - e2e: `test/e2e/trenulet.senila.spec.ts`, cu două teste noi.
