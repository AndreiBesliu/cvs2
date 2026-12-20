# ADR 0414: Greutatea dată vecinelor în verificarea din „Modelul”

**Starea:** propus pe 20.12.2026 de linia atelierului, cu recomandarea aplicată în cod, la cuvântul owner-ului „continua cu
felia urmatoare din nota liniei” (20.12, în sesiunea liniei). Nota avea deschise, după 3.Cg-11: frecarea, greutatea dată
vecinelor, vecina deja atinsă și atingerea din ultimul grad dinaintea limitei. Felia 3.Cg-12 (ramura
`wip/3.Xh-biblioteca-ui`), din intervalul 0410–0419. Întrebările de mai jos sunt ale owner-ului și le poate întoarce.
**Schimbă:** ADR 0410, decizia 5 („vecina de care se sprijină nu primește nimic”), și ADR 0349, „Ce nu face”.

## Recomandarea, întâi

**O bucată care stă doar fiindcă s-a sprijinit de o piesă vecină îi dă vecinei o parte din greutatea ei, ca o pârghie, iar
vecina e judecată din nou cu ea.**

## De ce aceasta, dintre cele rămase

- **E singura care mai poate face verificarea să tacă despre o piesă care cade.** Până acum, un stâlp subțire cu o consolă,
  de care se reazemă brațul altei piese, „stătea”: brațul îi punea pe consolă o parte din greutate, într-un loc din afara
  tălpii stâlpului, dar verificarea nu i-o dădea. La montaj, stâlpul se răstoarnă, iar brațul cade odată cu el.
- Celelalte greșesc mai ales în partea sigură sau n-au un model bun: vecina deja atinsă dă de cele mai multe ori „se
  răstoarnă” în loc de „stă” (ADR 0412); frecarea cere coeficienții materialului; atingerea din ultimul grad e sub un grad.

## Decizia (cu recomandarea aplicată)

1. **O bucată care stă doar sprijinită de vecine le dă o parte din greutatea ei, cu tot ce poartă.** Doar când a stat
   după ce s-a aplecat și s-a oprit pe o vecină (ADR 0349, ADR 0410, ADR 0411), la judecata ei cu sarcinile (ADR 0348):
   singură, dacă n-are sarcini; altfel, cea cu ele. Una care stă fără să se aplece nu dă nimic lateral. *Alternativa:*
   nimic (cum era până la 3.Cg-12).
2. **Împărțirea e cea a pârghiei din ADR 0348** (normă minimă, fără părți negative), între locurile pe care stă la capătul
   aplecării: **restul locului**, un singur loc (vârfurile de pe masă și contactele de la început rămase în loc), și
   **locul fiecărei vecine atinse** (o bucată vecină = un loc), fiecare în mijlocul ariei punctelor lui văzute de sus.
   Partea vecinei se pune în mijlocul locului ei, la înălțimea centrului bucății (ca în ADR 0348). Pe două locuri, e
   chiar regula pârghiei. *Alternativele:* toată greutatea pe vecină (strigă la orice sprijin ușor); câte un loc pe fiecare
   punct atins (părțile ar depinde de câte puncte dă ciocnirea, nu de geometrie).
3. **Vecina e judecată din nou, cu partea primită și cu sarcinile ei de deasupra** (cele cu care a fost judecată), la fel ca
   înainte: „se răstoarnă” de pe masă sau „ar cădea” de pe piese, cu aplecarea ei. Dacă nu mai stă, rândul ei spune cauza.
   **Ce primește nu merge mai departe**: nici la piesele de sub ea, nici la vecinele de care s-ar sprijini ea, aplecată.
   *Alternativa:* din aproape în aproape (cere o ordine a judecății care să cuprindă și sprijinul lateral, cu cercurile lui;
   o felie a ei).
4. **Greutatea dată pieselor pe care stă bucata rămâne toată** (ADR 0348): partea vecinei nu se scade din ea. Verdictele de
   până acum nu se schimbă, iar suportul primește cel mult cât ar primi dacă vecina n-ar fi acolo. *Alternativa:* scăzută
   (ar putea ascunde un suport care nu ține).
5. **O bucată care cade nu apasă** (ADR 0348, decizia 3), nici pe vecine.
6. **Textul spune cauza:** „Se răstoarnă sub greutatea pieselor sprijinite de ea…” / „Ar cădea de pe …, sub greutatea
   pieselor sprijinite de ea…” (și cu piesele prinse), cu semnul galben de până acum; textul de ajutor are o propoziție nouă.
   *Alternativa:* textul greutății de deasupra (înșelător: piesa sprijinită stă de obicei alături, nu deasupra).
7. **Doar avertisment, nimic ținut în model** (ca în ADR 0347, decizia 4).

## Ce nu face

- **Nu știe de forțele orizontale.** Ca peste tot în verificare, un punct atins e un sprijin de dedesubt: un braț care se
  reazemă de fața unui stâlp drept îi dă o parte în talpa lui, deci stâlpul nu se răstoarnă, deși brațul l-ar împinge.
- Partea primită nu merge mai departe (decizia 3), iar suportul nu primește mai puțin (decizia 4).
- Două bucăți sprijinite una de alta își dau una alteia câte o parte; fiecare e judecată o dată, cu ce primește.
- Frecarea, vecina deja atinsă și atingerea din ultimul grad rămân cum erau (ADR 0411, ADR 0413).

## Implementarea (3.Cg-12)

- **Motorul** (`lego.ts`): `seAsaza` primește un `Sprijin` și, când bucata stă, îl umple cu centrul ei aplecat, cu punctele
  atinse ale fiecărei vecine (din `ale`, cheia punctului) și cu restul locului. După judecata fiecărei bucăți care stă (pe
  piese și pe masă), `daVecinelor` face locurile (`centruLoc`, mijlocul ariei învelitorii, folosit acum și de împărțirea din
  ADR 0348) și pune partea fiecărei vecine în `laterale`; `judecaCu` ține, pentru fiecare bucată, felul ei („ar cădea” sau
  „se răstoarnă”), sarcinile de deasupra și judecata. La capăt, fiecare vecină care a primit ceva e judecată din nou; dacă
  nu mai stă, are `sprijinita` (câmp nou în răspunsul lui `verificaModel`).
- **Atelierul:** `data-sprijinita` pe rândurile „ar cădea” și „se răstoarnă”, cu cele patru texte noi (și în engleză);
  propoziția din textul de ajutor, în ambele limbi.
- **Probele:** `trenulet.verificare.sprijinite.test.ts` (nouă, șase teste scrise întâi și văzute căzând pe motorul de
  dinainte; al șaptelea caz, după otrăvuri, mai jos), cu valorile pe hârtie: un stâlp 4 × 20 cu o consolă de 8 (centrul la 3,71) și o piesă cu talpa îngustă și un
  braț greu (V = 900, centrul la 18,33) care se apleacă cu 5,23° până pe consolă, la x = 8,13; consola primește 0,272 din
  greutate (244,5 mm³), iar stâlpul ajunge la 4,51, în afara tălpii. Martorii: stâlpul de 5 și cel de 4,2 cu brațul subțire
  țin (pragul stâlpului de 4,2: 139 mm³; brațul subțire dă 58,8), ca și toată greutatea, părțile egale sau partea pusă în
  centrul piesei, care l-ar răsturna; aceeași piesă ridicată pe un bloc (ADR 0410); vecina pe un bloc „ar cădea”; o cutie pe
  stâlp îl ține (sarcinile de deasupra intră în judecata din nou); o contragreutate pe piesa sprijinită o face să stea fără
  aplecare, deci stâlpul nu primește nimic; la fel pe piese: pe un bloc lat, piesa cu brațul gros de 2 dă consolei 120 mm³ și
  stâlpul de pe bloc ar cădea, iar cu o cutie pe talpă stă dreaptă și nu-i dă nimic (cazul acesta prinde o judecată care ar
  lua sprijinul de la judecata piesei singure, nu de la cea cu sarcinile ei). Pe motor, aplecarea merge până la sfertul de milimetru al ciocnirii, cu vreo 1,4°
  mai departe: consola primește 0,303 din greutate (272 mm³) la 7,95; verdictele sunt aceleași. În browser, +1 în
  `trenulet.verificare.spec.ts`: un stâlp 1 × 1 de șase plăci cu o consolă 3 × 1 se răstoarnă sub stâlpul vecin cu un braț
  4 × 1 sprijinit de consolă; cu consola de 2, ține. Textul de ajutor, în probele în română și în engleză.
- **Pe scene la întâmplare, distincte** (generatorul lui 3.Cg-10): cu vecinele stâlpi drepți, niciun verdict schimbat (o parte
  pusă pe vârful unui stâlp cade în talpa lui). Cu vecinele stâlpi cu consolă, din 8 000 de scene pe masă, 138 de verdicte
  schimbate, din 8 000 pe un bloc, 1 221, toate dintr-o vecină care stătea în una care se răstoarnă sub piesele sprijinite de
  ea, niciunul invers; pe bloc sunt multe fiindcă scândurile generatorului sunt grele, iar stâlpii mici. Construcțiile gata
  trec mai departe verificarea, fără avertismente.
- **Otrăvurile** (`test/otravuri/3.Cg-12.py`): 19 / 20, plus martorul, scăpat. Scapă M07, partea primită pusă la înălțimea
  0: practic echivalentă, fiindcă înălțimea contează doar cât vecina se apleacă și se oprește pe ceva în 15° (decizia 1 din
  ADR 0348, la fel). M14, sprijinul luat de la judecata piesei singure și ținut după cea cu sarcinile ei, scăpa întâi și e
  prinsă de cazul contragreutății pe blocul lat. Ancorele mutate din `3.Cg-5.py`, `3.Cg-7.py` și `3.Cg-9.py`, rulate din nou:
  toate prinse.
- Doar pachetul extensiei: Easy 3Draw 18.84.0.
