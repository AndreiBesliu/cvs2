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
   (ar putea ascunde un suport care nu ține). **Din 3.Cg-13, un suport atins de bucata aplecată nu primește nimic lateral**
   (o piesă în L, cu bucata pe o parte a ei, aplecată pe alta): îi primește deja toată greutatea, așa că o parte în plus ar
   fi aceeași greutate a doua oară. Locul lui atins rămâne în împărțire, ca loc pe care stă bucata. **Din 3.Cg-14, nici
   suporturile de mai jos** (suportul suportului, din aproape în aproape, până la piesele de pe masă): fiecare își dă mai
   departe toată greutatea, cu sarcinile ei, deci și pe a bucății.
5. **O bucată care cade nu apasă** (ADR 0348, decizia 3), nici pe vecine.
6. **Textul spune cauza:** „Se răstoarnă sub greutatea pieselor sprijinite de ea…” / „Ar cădea de pe …, sub greutatea
   pieselor sprijinite de ea…” (și cu piesele prinse), cu semnul galben de până acum; textul de ajutor are o propoziție nouă.
   *Alternativa:* textul greutății de deasupra (înșelător: piesa sprijinită stă de obicei alături, nu deasupra).
7. **Doar avertisment, nimic ținut în model** (ca în ADR 0347, decizia 4).
8. **O bucată care stătea doar sprijinită de o vecină care nu mai ține partea primită cade și ea** (din 3.Cg-13, după
   recenzia lui 3.Cg-12): cu felul ei (de pe piese „ar cădea”, de pe masă „se răstoarnă”), iar rândul ei spune cauza:
   „Ar cădea de pe …: piesa vecină de care se sprijină nu ține greutatea pe care i-o dă.” / „Se răstoarnă: piesa vecină de
   care se sprijină nu ține greutatea pe care i-o dă.” (și cu piesele prinse); textul de ajutor are o propoziție nouă. Nu
   se mai caută alt sprijin, iar căderea ei nu merge mai departe. Până la 3.Cg-13, bucata rămânea „stă”, deși „De ce” spune
   că brațul cade odată cu stâlpul. *Alternativa:* judecată din nou fără vecina care nu ține (stă dacă o ține alt loc atins
   la aceeași aplecare; n-am găsit o scenă în care să conteze, iar fără ea codul n-ar fi probat).

## Ce nu face

- **Nu știe de forțele orizontale.** Ca peste tot în verificare, un punct atins e un sprijin de dedesubt: un braț care se
  reazemă de fața unui stâlp drept îi dă o parte în talpa lui, deci stâlpul nu se răstoarnă, deși brațul l-ar împinge.
- Partea primită nu merge mai departe (decizia 3), iar suportul nu primește mai puțin (decizia 4).
- O vecină care cade din alte cauze (singură, sau sub piesele de deasupra) nu trage după ea bucata sprijinită de ea, cum nici
  piesele de deasupra unei piese care cade nu sunt marcate (decizia 8 privește doar vecina care nu ține partea primită).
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

## Implementarea (3.Cg-13, după recenzia lui 3.Cg-12)

Recenzia independentă a lui 3.Cg-12 (rularea 50658794177) a găsit **suportul primind aceeași greutate de două ori**: bucata de
pe piese, aplecată până pe o altă parte a piesei pe care stă (o piesă în L), îi dădea suportului partea laterală
(`laterale`) și apoi toată greutatea (`sarcinaPe`). Lângă limită, suportul primea fals „Se răstoarnă sub greutatea pieselor
sprijinite de ea”. A mai găsit martorul probei din browser schimbând două lucruri și bucata sprijinită care rămânea „stă”
lângă o vecină care nu ține.

- **Motorul:** `daVecinelor` primește grupul care dă și, pentru bucățile de pe piese, suporturile lor (`suporturi.get(g)`),
  cărora nu le dă nimic lateral; `dela` ține cine a dat fiecărei vecine. După judecata din nou, fiecare bucată care a dat o
  parte unei vecine care nu mai ține primește felul ei și `vecinaCade` (câmp nou în răspunsul lui `verificaModel`).
- **Atelierul:** `data-vecina` și cele patru texte noi (și în engleză); propoziția din textul de ajutor, în ambele limbi.
- **Probele** (scrise întâi, roșii pe motorul de dinainte): suportul în L (talpa x −10 … 10, puntea până la 30, turnul la
  26 … 30; V = 4 800, centrul la 8) cu bucata cu brațul gros de 3 (V = 900, centrul la 16,73), care se apleacă cu 3,90° până
  pe turn, la x = 29,40: S, cu toată greutatea bucății o singură dată, are centrul la 9,38, în talpă, și stă; cu partea de pe
  turn a doua oară (0,251 din 900), ajungea la 10,14 și „se răstoarna”. Martorii: S singur stă, fără turn bucata ar cădea, iar
  cu brațul gros de 6 (centrul comun la 10,14) S se răstoarnă sub greutatea pieselor de deasupra (suportul primește tot ce
  primea). Aceeași scenă pe un bloc (S de pe piese). În probele de până acum, bucata sprijinită de un stâlp care se răstoarnă
  sub ea se răstoarnă (sau ar cădea) odată cu el. În browser, piesa sprijinită are rândul ei, cu `data-vecina`; martorul
  schimbă doar consola (de la 3 la 2), cu același braț.
- **Pe scene la întâmplare, distincte, cu suportul în L** (talpa, puntea și turnul la întâmplare, bucata pe punte cu brațul
  spre turn, plus până la două vecine cu consolă): din 4 000 pe masă, 222 de suporturi „se răstoarnă” devin „stă” (partea a
  doua), iar 48 de bucăți sprijinite cad odată cu vecina (una dintre ele „se răsturna” înainte sub partea a doua, ca
  suport); din 4 000 pe un bloc, 220 de suporturi „ar cădea” devin „stă”, iar
  40 de bucăți cad odată cu vecina. Altfel, nimic schimbat. Construcțiile gata trec mai departe verificarea, fără avertismente.
- **Otrăvurile** (`test/otravuri/3.Cg-13.py`): 16 / 16, plus martorul, scăpat: partea dată din nou suporturilor (de pe piese,
  fără oprire), oprită pentru toate, cine a dat partea, bucata sprijinită care nu cade (fără felul ei, fără eticheta ei, cu
  alt fel, și când vecina ține), iar în atelier atributul, rândul, legarea stării, textul de ajutor în ambele limbi și o
  traducere. Ancorele mutate din `3.Cg-12.py` și `3.Cg-5.py`, rulate din nou: toate prinse.
- Doar pachetul extensiei: Easy 3Draw 18.85.0.

## Implementarea (3.Cg-14, după recenzia lui 3.Cg-12 și 3.Cg-13)

Recenzia independentă a lui 3.Cg-12 cu reparațiile (rularea 50681757003) a găsit **aceeași dublare, un nivel mai jos**:
`daVecinelor` primea doar suporturile directe ale bucății (`suporturi.get(g)`). O bucată B pe o cărămidă X, X pe o piesă în
L, S, aplecată până pe turnul lui S, îi dădea lui S o parte laterală, deși greutatea ei ajungea deja toată în S, prin X.
Lângă limită, S primea fals „Se răstoarnă sub greutatea pieselor sprijinite de ea”, iar B, prin decizia 8, „cade odată cu
vecina”.

- **Motorul:** `daVecinelor` primește, pentru o bucată de pe piese, toate piesele de sub ea (`dedesubt`: suporturile lor,
  ale lor și tot așa), nu doar suporturile directe. Pe lângă asta, `verificaModel` are un al șaselea argument, opțional,
  `jurnal`: la fiecare judecată cu sarcini, grupul, sarcinile de deasupra și părțile laterale, fiecare cu bucata care a
  dat-o (în `Sarcina`, câmpul `de`). Îl folosesc doar probele; atelierul nu-l dă.
- **Probele** (scrise întâi, roșii pe motorul de dinainte):
  - **Scena:** S, piesa în L cu turnul până la 40 (talpa x −12 … 10; V = 5 280, centrul la 7,45), X, o cărămidă x 11 … 25
    pe punte (560 mm³ la x = 18), și B pe X, cu talpa x 12 … 14 și brațul până la 28, gros de 4 (V = 1 060, centrul la 17,23).
    B se apleacă peste x = 14 cu 3,90°, până pe turn, la x = 29,40. Cu greutatea lui B o singură dată (prin X: 1 620 la
    17,49), S are centrul la 9,81, în talpă, și stă; pragul e 67 mm³ în plus pe turn. Cu partea de pe turn a doua oară
    (0,289 din 1 060, adică 306 mm³ pe hârtie), ajungea la 10,64 și „se răstoarna”. Martorii: S singur și cu cărămida stă,
    fără turn B ar cădea, iar cu brațul gros de 6 S se răstoarnă sub greutatea pieselor de deasupra (greutatea lui B
    ajunge la S prin X). Aceeași scenă pe un bloc (trei niveluri sub bucată).
  - **Proprietatea**, pe 400 de scene din sămânță: piesa în L pe masă sau pe un bloc, 0–2 cărămizi una peste alta pe punte,
    bucata deasupra, aplecată pe turn sau, fără turn, pe consola unui stâlp vecin, uneori un al doilea stâlp cu consolă.
    **Nicio piesă nu e judecată cu mai mult decât greutatea pieselor care chiar apasă pe ea**: suma greutăților a tot ce stă
    pe ea, direct sau prin alții (din `staPe`, între piesele care nu plutesc), plus părțile laterale doar de la bucăți care
    nu stau deja pe ea; o bucată nu-și dă singură o parte laterală. Proba socotește greutățile și cine stă pe cine din ce
    întoarce verificarea, iar judecățile le ia din `jurnal`. Pe motorul de dinainte, 132 de scene încalcă regula. Pe cel de
    acum, niciuna: 1 027 de judecăți cu sarcini, 151 de părți laterale și 244 de bucăți care stau doar sprijinite de turnul
    suportului lor de jos (pazele probei, ca să nu treacă goală).
- **Pe 4 000 de scene din sămânță** (aceeași rețetă), se schimbă doar verdictele reparației: 339 de piese în L de pe masă nu
  se mai răstoarnă, 208 de pe un bloc nu mai cad, iar 547 de bucăți sprijinite nu mai cad odată cu ele. Altfel, nimic
  schimbat. Construcțiile gata trec mai departe verificarea, fără avertismente.
- **Otrăvurile** (`test/otravuri/3.Cg-14.py`): 7 / 7, plus martorul, scăpat: doar suporturile directe, doar un nivel, în sus
  în loc de jos, fără suporturile directe, fără piesele de pe masă, iar în jurnal bucata care a dat partea și judecata din
  nou. Ancorele mutate din `3.Cg-12.py` (M02, M03, M04, M06, M07) și `3.Cg-13.py` (M01, M03), rulate din nou: prinse, afară
  de M07 din `3.Cg-12.py`, practic echivalentă, ca înainte.
- Doar pachetul extensiei: Easy 3Draw 18.86.0.
