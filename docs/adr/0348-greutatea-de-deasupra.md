# ADR 0348: Greutatea pieselor de deasupra în verificarea din „Modelul”

**Starea:** acceptat pe 14.12.2026, cu recomandările liniei atelierului, la cuvântul owner-ului „mergem cu recomandarile
tale”, dat mai departe de sesiunea principală: „Greutatea de deasupra: după pinion. Întâi ADR-ul nou (următorul liber din
intervalul tău), cu întrebările și recomandarea ta. Apoi codul, cu recomandările aplicate, fără să aștepți răspunsurile.”
Felia 3.Cg-5 a liniei atelierului (ramura `wip/3.Xh-biblioteca-ui`), din intervalul 0340–0349. Întrebările de mai jos rămân
ale owner-ului: le poate întoarce.
**Schimbă:** ADR 0347, decizia 2 („fiecare bucată judecată singură, fără ce stă pe ea”), pentru „ar cădea” și pentru „se
răstoarnă”.

## Contextul

Din 3.Cg-3 și 3.Cg-4, verificarea din „Modelul” spune ce ar cădea de pe alte piese și ce se răstoarnă de pe masă, dar
judecă fiecare bucată (o piesă, cu piesele prinse de ea) singură, fără ce stă pe ea fără prindere. O cutie grea pusă pe
capătul unei console, o cărămidă lăsată pe vârful brațului unei macarale: consola și macaraua „stau”, deși la montaj s-ar
răsturna. Cazul e cel lăsat deschis în ADR 0347 („Ce nu face”) și propus de linie după 3.Cx-3.

O judecată statică întreagă (forțele de contact pe mai multe corpuri, cu frecare) nu e de făcut aici: piesele sunt rigide,
contactele sunt arii, iar sarcina unei piese puse pe două suporturi se împarte în moduri pe care geometria singură nu le
hotărăște. Trebuie o regulă simplă, aceeași de fiecare dată, care să prindă consolele încărcate fără să strige la poduri.

## Decizia (cu recomandările aplicate)

1. **Sarcina unei bucăți care stă pe alta se adaugă celei de dedesubt.** O bucată U care nu stă pe masă, ci pe alte piese,
   fără prindere, și care stă (nu plutește, nu ar cădea, nu se răstoarnă), își dă greutatea, cu tot ce poartă la rândul ei,
   bucăților pe care stă. Bucata de dedesubt e judecată (ar cădea sau se răstoarnă) cu centrul ei de greutate împreună cu
   sarcinile primite, ca niște greutăți prinse de ea: la răsturnare, se înclină odată cu ea. Ordinea e de sus în jos.
   *Alternativa:* nimic (cum era până la 3.Cg-5).
2. **Pe un singur suport, toată greutatea, în centrul ei; pe mai multe, împărțită ca o pârghie.** Când U stă pe o singură
   bucată, aceasta primește toată greutatea lui U, în centrul de greutate al lui U. Când stă pe mai multe locuri de contact
   (pe una sau pe mai multe bucăți), greutatea se împarte între ele: fiecare loc primește o parte, în mijlocul ariei de
   contact, așa încât suma să fie toată greutatea, momentul să fie al centrului lui U (echilibrul), iar părțile să fie cât
   mai egale (soluția de normă minimă, fără părți negative: un loc care ar primi o parte negativă iese, iar împărțirea se
   face din nou între celelalte; când centrul nu cade între mijloacele contactelor, se ia punctul cel mai apropiat dintre
   ele). Pe două suporturi, e chiar regula pârghiei. *Alternativele:* (b) toată greutatea pe fiecare suport, în punctul
   contactului cel mai apropiat de centrul lui U (mai simplu, dar strigă când o punte stă pe o consolă și pe un stâlp);
   (c) părți egale (greșit la o sarcină pusă descentrat).
3. **O sarcină care cade ea însăși nu apasă.** O bucată care ar cădea sau se răstoarnă (judecată cu sarcinile ei) nu dă
   greutate mai jos: avertismentul rămâne pe ea, nu și pe ce o ține. *Alternativa:* dă greutatea oricum (două avertismente
   pentru aceeași cauză).
4. **Avertismentul spune că e din cauza sarcinii.** Când o bucată ar sta singură, dar nu cu ce stă pe ea, rândul ei spune
   asta: „Ar cădea sub greutatea pieselor de deasupra…” / „Se răstoarnă sub greutatea pieselor de deasupra…”, cu semnul
   galben de până acum și același rezumat. *Alternativa:* textul de până acum, fără cauză.
5. **Doar avertisment, nimic ținut în model** (ca în ADR 0347, decizia 4).

## Ce nu face

- O sarcină care stă și pe masă (o scândură cu un capăt pe masă și celălalt pe un bloc) nu apasă pe bloc: e o bucată de pe
  masă, judecată singură.
- Sarcinile care se sprijină una pe alta în cerc (A pe B și B pe A, la piese care se întrepătrund) nu se adună.
- Nu ține seama de frecare, de alunecare sau de materialul real; sarcina nu se mută în timpul înclinării.
- Vârfurile sarcinii nu ating masa în timpul înclinării: doar centrul de greutate se schimbă.

## Implementarea (3.Cg-5)

- **Motorul** (`lego.ts`): `verificaModel` judecă bucățile care stau doar pe alte piese de sus în jos: o bucată vine
  după toate cele care stau pe ea (la un cerc, întâi cea mai de sus, fără să apese pe cele deja judecate). Fiecare e
  judecată întâi singură (ADR 0347), apoi cu sarcinile primite (`masaGrup`, `centruGrup` cu sarcini); dacă stă, își dă
  greutatea, cu ce poartă, mai jos: pe un singur grup, toată, în centrul ei; altfel `imparteSarcina` între mijloacele
  ariilor de contact (centrul învelitorii fiecărui contact), la înălțimea centrului ei. Bucățile de pe masă sunt
  judecate singure, apoi cu sarcinile (`seAsaza` cu sarcini: doar centrul de greutate se schimbă la înclinare).
  `greutate: true` pe o bucată care ar sta singură, dar nu cu sarcinile.
- **`imparteSarcina`** (pură, exportată): soluția de normă minimă a lui Σ w = 1, Σ w·p = c, cu scoaterea, câte unul, a
  locului cu partea cea mai negativă; pe o dreaptă, centrul proiectat pe ea; același loc de mai multe ori, părți egale.
- **Atelierul:** câmpul `greutate` al stării, `data-greutate` pe rândurile „ar cădea” și „se răstoarnă”, cu textul „sub
  greutatea pieselor de deasupra” (și pentru bucățile cu piese prinse); textul de ajutor are o propoziție nouă, în
  ambele limbi.
- **Probele:** `trenulet.verificare.greutate.test.ts` (nouă, pe hârtie, scrise întâi și văzute căzând; trei dintre ele,
  consola-trapez, banca cu piciorul scurt și cutia de pe punte, adăugate după otrăvurile scăpate), proba lui 3.Cg-3
  adusă la regula nouă (cu martorul fără sarcină), +2 în `trenulet.verificare.spec.ts`, textul de ajutor în engleză.
  Construcțiile gata trec mai departe verificarea, fără avertismente.
- **Otrăvurile:** `test/otravuri/3.Cg-5.py`, 21 / 21 (14 în motor, 5 în atelier, 2 în engleză), plus martorul, scăpat.
  Au scăpat întâi M04 (părți egale: în proba punții, centrul punții cădea la mijloc între contacte), M09 (media
  colțurilor contactului: contactele erau dreptunghiuri) și M14 (sarcina împărțită la înălțimea 0: nicio probă nu
  înclina o bucată cu o sarcină împărțită), prinse după trei probe noi (cutia de pe punte, consola-trapez, banca cu
  piciorul scurt). M15 (la un cerc, sarcina dată și unui grup deja judecat) era echivalentă: un grup odată judecat nu-și
  mai citește sarcinile; paza a fost scoasă din motor, cu otrava.
- Easy 3Draw 18.78.0; aplicația, neschimbată (doar pachetul extensiei).
