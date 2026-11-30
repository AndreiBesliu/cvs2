# ADR 0306: Canelurile cu capete în rampă și încrucișări împletite, teșirea cu profil, Raised Round, roundover cu decalare

**Starea:** acceptat pe 29.11.2026, cu toate recomandările (1a–6a: salvate de owner în schiță la 12:06 și confirmate în sesiunea
liniei: „am răspuns la întrebări, mergem cu recomandările”). Propus tot pe 29.11, în sesiunea cloud a liniei frezelor (după 16.A↑f-6, ramura `wip/16.A-freze-f6`), la cuvântul
owner-ului transmis de sesiunea principală pe 29.11 („ok, ridica plafonul la 1200 kB si porneste cele patru si poti incepe
4.Proiectele”): „restul etapei 16 din PLAN.md §5.3: canelurile (cu încrucișări împletite), teșirea (bevel carving) și Raised
Round (adâncitura cu profil), plus „roundover cu offset față de interior””. **Codul pornește doar după răspunsurile
owner-ului** la întrebările de la capăt (spre deosebire de ADR 0303–0305, nu merg singur cu recomandările: feliile mișcă mașina
și două dintre ele ating linia reliefului); răspunsurile au venit în aceeași zi (mai jos). **Completează:** ADR 0304 §4 (marginea profilată, 16.A↑f-4) și §3 (canelura cu
profilul, 16.A↑f-2), ADR 0090–0091 (V-carve-ul cu fundul plat), ADR 0312–0313 (finisarea și degroșarea reliefului). Rândurile
din prag (`ACOPERIRE-ARTCAM-DESKPROTO.md`, secțiunea B): „Caneluri (cu încrucișări împletite), teșire (bevel carving), Raised
Round (adâncitură cu profil)” și „Freze de profil desenate de utilizator; roundover cu offset față de interior”. Placa etapei
(PLAN.md §5.3, săptămâna 17): canelura, încrucișarea, roundover.

## Ce e azi

- **Canelura** e un profil pe linie (ADR 0034): centrul frezei merge pe cale, la aceeași adâncime de la un capăt la altul, cu
  trecerile pe Z. Merge cu freza plată, în V, bila, toroidala (16.A↑e-3) și cu profilul desenat (16.A↑f-2). Capetele sunt
  tăiate drept: freza coboară pe loc (sau pe rampa intrării, ADR 0029, care e un drum de coborâre, nu o formă a canelurii).
- **Marginea profilată** (16.A↑f-4) pune centrul frezei la r(0) de desen (fundul plat al siluetei), deci muchia de sus se
  retrage după siluetă. Nu se poate muta drumul: nici în afară (un umăr, „quirk”-ul unui roundover lăsat pe piesă), nici
  înăuntru.
- **V-carve-ul cu fundul plat** (ADR 0090–0091) face deja o teșire în V cu adâncimea plafonată: pereții la unghiul frezei, iar
  dincolo de plafon, fundul plat cu freza dreaptă. O teșire cu altă formă (rotundă, ogee) nu există.
- **Relieful** (ADR 0310–0313) se taie cu finisarea (bila, plata, V-ul, toroidala) și cu degroșarea, pe un câmp de înălțimi pe
  celule. Relieful 2 (etapa 19, linia reliefului) va aduce editorul de forme (cupola, rotunjitul, planul înclinat) ca straturi de
  relief.
- **Axa medială** (`src/cam/axaMediala.ts`) și decalarea exactă a contururilor (`src/geom/offset.ts`) există și sunt probate.

## Ce fac alții (referință funcțională)

- **Canelura (fluting):** Vectric și ArtCAM taie o canelură pe un vector, cu freza bilă sau în V, cu adâncimea care crește de
  la zero la un capăt și scade la celălalt, pe o lungime de rampă, liniar sau lin; opțiunile: rampă la început, la sfârșit, la
  amândouă, sau toată lungimea „ca un fus”.
- **Încrucișările împletite:** în sculptura cu noduri (celtice), la fiecare încrucișare o bandă trece „pe deasupra” (rămâne
  întreagă) și cealaltă „pe dedesubt” (se oprește la marginea celei de deasupra, cu un mic joc, și pornește din nou dincolo),
  alternând de-a lungul fiecărei benzi. Programele CAD cer de obicei omului să le taie de mână.
- **Teșirea (bevel carving):** conturul închis e tăiat cu o secțiune aleasă (unghi, rotundă, ogee, desenată) dinspre margine
  spre interior, până la o lățime sau o adâncime; dincolo, fundul plat. Se taie cu o freză de degroșare și apoi cu bila.
- **Raised Round:** o formă rotunjită ridicată (sau adâncită) din contur, pe toată lățimea ei, ca o pernă: înălțimea vine din
  distanța la margine.
- **Roundover cu offset:** freza de rotunjire mutată față de muchie, ca să lase un umăr plat pe piesă (sau să intre mai adânc).

## Decizia (propusă)

### §1 Canelura cu capetele în rampă

Pe un profil pe linie, câmpul nou `canelura` (document nou: numărul îl dă sesiunea principală):
`{ capete: 'drept' | 'inceput' | 'sfarsit' | 'amandoua' | 'fus', lungimeRampa, forma: 'liniar' | 'lin' }`. Adâncimea în lungul
căii, d(s), crește de la 0 la adâncimea operației pe lungimea rampei (la „fus”, pe toată lungimea, până la mijloc), liniar sau
după un sfert de cosinus (lin, fără muchie la capătul rampei). Freza merge pe cale cu Z = −d(s), fiecare trecere tăind cel
mult pasul pe trecere sub cea de dinainte (invarianta pasului: trecerea k merge la max(−d(s), −k·pas)). Cu freza bilă, în V
sau profilată, lățimea la față urmează adâncimea, deci canelura se îngustează la capete. Fără câmp, programul de azi, octet cu
octet.

**Documentul (v34, dat de sesiunea principală pe 29.11):** `canelura` e un câmp opțional al operației, pe orice fel, un obiect:
`capete`, unul dintre `drept`, `inceput`, `sfarsit`, `amandoua`, `fus` (cerut); `lungimeRampa`, opțional, un număr finit în
(0, 10 000] mm (plafonul laturii); `forma`, opțional, `liniar` sau `lin` (lipsă = `liniar`); alte chei rămân, neatinse, ca
la celelalte obiecte ale documentului. Orice altceva (alt fel de valoare, un `capete` necunoscut, o lungime de 0, negativă, NaN,
infinită sau peste plafon, o formă necunoscută) e refuzat la ușă. Lipsa câmpului înseamnă capete drepte. Potrivirea cu
operația și cu calea (doar pe un profil pe linie, pe o cale deschisă, lungimea cerută la un capăt în rampă, rampele care încap,
fără rampa intrării și fără despărțirea foii) o judecă lucrarea, cu motiv, nu ușa: un document cu capete pe un buzunar se
deschide, dar nu se taie. Migrarea v33 → v34 schimbă doar numărul; un document marcat v33 care are deja `canelura` pe o
operație (un câmp necunoscut atunci) e refuzat, ca ciocnire. (Numărul: v35 la început, apoi schimbat cu linia „3D din modele”
de sesiunea principală, fiindcă 16.B↑b a fost gata prima.)

### §2 Încrucișările împletite

Între canelurile aceleiași operații (sau ale unei piese, după întrebarea 3), fiecare încrucișare are o bandă deasupra și una
dedesubt. Banda de dedesubt nu taie în discul de rază w/2 + joc din jurul liniei celei de deasupra (w, lățimea ei la față la
adâncimea de acolo): adâncimea ei coboară la 0 înaintea marginii și urcă la loc dincolo, pe rampa de la §1, deci pare să treacă
pe sub. Implicit, pe fiecare canelură, încrucișările alternează deasupra / dedesubt (ca un nod), iar omul poate întoarce una
singură („Inversează încrucișarea”, pe desen). Încrucișările se găsesc exact pe geometrie (intersecțiile căilor), nu pe
celule. Câmpul `incrucisari` ține doar abaterile de la alternarea implicită (locul și cine e deasupra), ca o cale schimbată să
nu lase încrucișări moarte.

**Precizarea (29.11, înaintea feliei 16.B↑c; de aici scrie oracolul independent):**

- **Unde:** pe o operație de profil pe linie (canelura), cu câmpul nou `incrucisari` (mai jos). Căile operației sunt, în ordine,
  contururile elementelor ei, în ordinea nodurilor (o cale deschisă sau închisă, orice freză). Fără câmp, programul de azi, octet
  cu octet.
- **Încrucișările** sunt punctele în care două căi ale operației (sau aceeași cale, cu ea însăși: un nod celtic e adesea o
  singură cale închisă) se taie, găsite exact pe geometrie (linii și arce), nu pe celule. Fiecare încrucișare are **două treceri**:
  câte una pe fiecare cale (pe aceeași cale, două poziții s diferite). Se refuză, cu motiv: o atingere fără tăiere (tangentă), un
  unghi mai mic de 10° între căi, un punct prin care trec mai mult de două treceri (o încrucișare triplă), o încrucișare la mai
  puțin de 0,01 mm de capătul unei căi deschise.
- **Alternarea implicită** (răspunsul 3a), deterministă: căile se iau în ordinea lor; pe fiecare cale, trecerile ei se iau în
  ordinea poziției s (de la începutul căii; la o cale închisă, de la primul ei vârf), cu „următoarea” = deasupra la începutul
  fiecărei căi. Pe fiecare trecere: dacă încrucișarea ei n-are încă un sus, trecerea ia „următoarea”, iar cealaltă trecere a
  încrucișării ia opusul; dacă are, trecerea își păstrează ce i s-a dat. Apoi „următoarea” devine opusul trecerii de acum. (Pe o
  singură cale închisă, alternarea iese perfectă: între două treceri ale aceleiași încrucișări sunt mereu un număr par de treceri.)
- **Inversările** (`incrucisari.inversate`): o listă de puncte, în coordonatele piesei; fiecare întoarce încrucișarea cea mai
  apropiată de el, dacă e la cel mult 0,5 mm (cine era dedesubt trece deasupra), după alternare. Un punct fără încrucișare la
  0,5 mm nu schimbă nimic și se spune ca avertisment („încrucișarea de la (x, y) nu mai e pe desen”): o cale schimbată nu lasă
  încrucișări moarte în program.
- **Trecerea de deasupra** se taie neschimbată (cu adâncimea ei, inclusiv capetele de la §1). Lățimea ei la față, `w`, e
  lățimea frezei la **adâncimea operației** D (plata: diametrul; V-ul: 2·D·tan(θ/2), cu vârful plat adunat; bila și toroidala:
  din rază; profilul: 2·r(D)). Nu la adâncimea de acolo: pe rampa unui capăt (§1), canelura e mai adâncă, deci mai lată, la
  câțiva milimetri de încrucișare; la D, nicio bucată a ei nu e mai lată decât w. (Precizat pe 29.11, cât scria oracolul.)
- **Trecerea de dedesubt** nu taie în banda de deasupra: pe calea ei, **intervalul oprit** e componenta conexă, care conține
  poziția încrucișării, a mulțimii {s : distanța de la punctul căii în s la bucata de deasupra < R}, cu R = w/2 + joc + R_d,
  unde `R_d` e jumătatea lățimii la față a frezei de dedesubt la adâncimea operației (deci și la adâncimi mai mici freza rămâne
  în afara benzii lărgite cu jocul). **Bucata de deasupra** e arcul căii de deasupra din jurul poziției ei, de lungime
  h = R / sin 10° de fiecare parte (tăiat la capetele unei căi deschise; pe o cale închisă, peste primul vârf): o încrucișare a
  unei căi cu ea însăși nu-și măsoară distanța până la ea însăși. Pe intervalul oprit, adâncimea e 0 (freza nu taie); de la
  capetele lui, adâncimea urcă la loc pe
  `incrucisari.lungimeRampa`, cu forma `incrucisari.forma` (liniar sau lin, ca la §1), până la adâncimea operației, adică
  d(s) = D·rampa(dist(s, interval) / L) pe fiecare parte. Două intervale oprite care se ating sau se suprapun pe aceeași cale se
  unesc. Adâncimea finală a căii e minimul dintre aceasta și cea de la §1 (capetele în rampă). **Se refuză**, cu motiv
  („încrucișările de la (x, y) și (x, y) sunt prea aproape”), o trecere de deasupra a cărei poziție cade într-un interval oprit al
  căii ei, lărgit cu rampa de fiecare parte: altfel n-ar mai fi tăiată neschimbată. (Și o buclă prea mică a unei căi cu ea însăși
  ajunge aici: intervalul trecerii de dedesubt atinge trecerea de deasupra a aceleiași încrucișări.)
- **Trecerile pe Z:** ca la §1, fiecare trecere k merge la max(−d(s), −a_k), doar unde d(s) > a_{k−1}; o cale cu intervale oprite
  are deci mai multe bucăți pe trecere, fiecare pornind în aer, pe fundul trecerii dinainte (la prima, fața plăcii).
- **Câmpul `incrucisari`** (documentul nou: numărul îl dă sesiunea principală): un obiect pe operație, `joc` (mm, finit, în
  [0, 50]), `lungimeRampa` (mm, finit, în (0, 10 000]), `forma` opțional (`liniar` sau `lin`; lipsă = `liniar`) și `inversate`
  opțional (o listă de cel mult 10 000 de puncte `{ x, y }`, finite); alte chei rămân. Potrivirea cu operația (doar profilul pe
  linie) și refuzurile geometrice sunt ale lucrării, nu ale ușii.
- **Ce verifică oracolul** (pe programul scris, cu simularea): în inelul dintre w/2 și w/2 + joc de calea de deasupra, în jurul
  fiecărei încrucișări (pe o lungime de w de o parte și de alta a ei), nimic tăiat; pe calea de dedesubt, în afara intervalului
  oprit lărgit cu rampa, adâncimea operației (sau a capetelor de la §1); pe intervalul oprit, nimic tăiat de trecerea de dedesubt;
  pasul pe trecere; alternarea și inversările, pe hârtie.

### §3 Teșirea cu profil

O operație nouă (`tip: 'tesire'`) pe contururi închise, citite par-impar ca la V-carve: suprafața dorită e
z(p) = −min(D, S(dist(p, margine))), unde S e secțiunea aleasă (unghiul, raza, ogee-ul, o siluetă desenată din „Frezele mele”),
D adâncimea, iar unde S atinge D, fundul plat. **Recomandat:** traseul pe geometria exactă, nu pe un câmp de relief: inelele
decalate ale conturului (`offsetRegiune`), cu Z calculat pentru forma frezei (bila, toroidala, V, profilul) față de suprafața
exactă (freza coborâtă pe suprafață, „drop-cutter” pe distanța la margine), plus fundul plat cu freza dreaptă (ca la V-carve).
Așa teșirea rămâne un traseu din vectori, fără relief, și nu se suprapune cu editorul de forme al Reliefului 2.

**Precizarea (16.B↑d, 29.11).** Ce înseamnă §3 pe geometrie, scris înaintea probelor:

- **Secțiunea** S(d), adâncimea peretelui la distanța d ≥ 0 de contur, spre interior: nedescrescătoare, cu S(0) = 0. Trei feluri:
  `{ fel: 'v', unghi }`, S(d) = d·cot(θ/2), θ în (0°, 180°) (unghiul inclus, ca la freza în V: 90° dă un perete la 45°);
  `{ fel: 'rotund', raza, spre }`, un sfert de cerc de rază ρ > 0, `convex` (muchia rotunjită: S(d) = ρ − √(ρ² − d²)) sau
  `concav` (scobit: S(d) = √(ρ² − (ρ − d)²)), pe d în [0, ρ]; `{ fel: 'puncte', puncte }`, o linie frântă de 2–200 de puncte
  (d, z), de la (0, 0), cu d și z nedescrescătoare (un pas vertical sau orizontal e voie), S fiind z-ul ei. **După capătul
  secțiunii, peretele coboară vertical** (S = ∞), deci fundul plat începe unde S atinge D, sau la capătul secțiunii.
  Ogee-ul și silueta din „Frezele mele” ajung în document ca `puncte` (felia interfeței).
- **Ținta:** în regiune (contururile închise, citite par-impar), z = −min(D, S(d)), cu d distanța exactă la contur; în afara ei,
  fața (0). Nimic tăiat sub țintă, peste toleranța simulării.
- **Cota pe un inel:** centrul frezei merge pe inelele regiunii decalate cu δ (`offsetRegiune`). Toate punctele unui inel stau
  la δ de contur, deci cota e una pe inel: Z(δ) = max pe r în [0, R] de −min(D, S(max(0, δ − r))) − h(r), cu h silueta frezei
  (plata, bila, toroidala, V-ul, profilul) și R raza ei. E exact cota cea mai joasă la care freza nu trece sub țintă: distanța la
  contur scade cu cel mult 1 pe mm, deci nicio țintă nu e mai sus, iar pe drumul spre cel mai apropiat punct al conturului scade
  exact cu 1, deci maximul e atins. Funcția are o parte crescătoare în r (ținta) și una descrescătoare (silueta), deci maximul se
  găsește prin înjumătățire cu margini sigure (pe [a, b], cel mult ținta în b plus silueta în a): cota luată e marginea de sus,
  la cel mult 0,0005 mm peste maxim (sub rotunjirea G-code-ului), niciodată sub el: pe un palier (V-ul pe un perete cu același
  unghi), marginea se strânge doar cu lățimea bucății, deci o toleranță mai mică ar cere milioane de bucăți.
- **Inelele:** la δ = j·s (s, pasul lateral, în (0, R]), j = 1, 2, …, până la δ_D, cel mai mic δ cu Z(δ) = −D (prin înjumătățire),
  inclusiv el. Cu freza dreaptă, ele se opresc acolo; fără ea, continuă la −D, la s unul de altul, cât există (creasta fundului,
  cel mult h(s), ca la buzunar). Pe fiecare trecere k (nivelurile `adancimiTreceri`), un inel se taie doar dacă Z(δ) e sub
  nivelul k − 1, la max(Z(δ), −nivel k): fiecare trecere scoate cel mult pasul. Ordinea pe trecere: dinăuntru în afară; fiecare
  buclă, coborâtă din Z-ul de siguranță cu avansul de plonjare. Sensul ca la buzunar (urcare: exteriorul trigonometric, găurile
  orar; opoziție: invers).
- **Fundul plat cu freza dreaptă** (ca la V-carve, ADR 0091): pe fiecare nivel L, buzunarul ei în regiunea decalată cu
  w(L) + 0,002 mm, w(L) cel mai mic d cu S(d) ≥ L; întâi ea, apoi freza teșirii.
- **Refuzurile:** o secțiune greșită, adâncimea, pasul, pasul lateral în afara (0, R], un contur deschis; freza în V sau
  profilată mai scurtă decât D (conul sau silueta: coada ar freca peretele, ca la V-carve); o regiune în care nici primul inel nu
  încape; peste 2 000 de bucle pe o trecere.

**Documentul (v36, dat de sesiunea principală pe 29.11, la 22:05: după v35, felia gata prima ia numărul mai mic).** O operație `tip: 'tesire'`, cu `tesire:
{ sectiune }` și `pasLateral` cerute; `latura: 'interior'`, fără urechi, rampă, intrări, degajări sau despărțire; `fundPlat`
(o singură freză dreaptă, fără frezele de rest) e voie, ca la V-carve. Ușa judecă forma secțiunii (unghiul în (0°, 180°), raza
pozitivă, 2–200 de puncte de la (0, 0), cu d și z care nu scad); potrivirea cu desenul (contururile închise, conul, profilul)
e a lucrării, care refuză și câmpurile altor operații pe o teșire (`coborare`, `retragereCompleta`, `directie`, `rest`,
`strategie`, `incrustatie`) și `tesire` pe alt fel. Migrarea v35 → v36 schimbă doar numărul și refuză un v35 cu o teșire sau
cu `tesire`. Regulile comune atinse: regiunea păstrată nu judecă teșirea ca inel (`regiune.ts`, ca V-carve-ul), „cât foaia”
n-o duce prin foaie (`catFoaia`), freza teșirii poate avea orice formă (`motivFormaPeOperatie`: plata, V-ul, bila,
toroidala, profilul), iar fereastra exportului n-are încă rândul ei (`operatieCuRand`; vine în 16.B↑d-4, după rolul din Tăierea, 16.B↑d-3). În program, întâi
fundul plat (dacă taie ceva), cu eticheta „teșire, fundul plat cu T…”, apoi freza teșirii, „teșire, până la … mm”; aceeași
teșire pe mai multe contururi ale piesei e o singură regiune.

### §4 Raised Round

Aceeași operație ca teșirea (§3), cu forma „rotund”: secțiunea acoperă toată lățimea formei, până la axa medială, iar suprafața
urcă de la margine (ridicat) sau coboară (adâncit), ca o pernă. Două moduri pentru înălțime (întrebarea 5): din distanța la
margine (o parte îngustă iese mai joasă) sau scalată pe lățimea locală (aceeași înălțime pe toată forma, prin axa medială).
Ridicat înseamnă că restul foii coboară în jur: operația taie și fundul de jur împrejur, până la o margine aleasă.

**Precizarea (16.B↑e, 30.11).** Ce înseamnă §4 pe geometrie, scris înaintea probelor:

- **Secțiunea e cea a teșirii** (§3: V-ul, sfertul de cerc convex sau concav, linia frântă), citită **de la față**: la teșire
  descrie muchia de sus a găurii; la perna ridicată, muchia de sus a insulei. Așa „convex” e mereu materialul bombat (gaura cu
  muchia rotunjită, perna rotunjită), iar „concav” e scobit (gaura ca un bol, perna cu muchia scobită). H e înălțimea pernei
  (adâncimea operației), w = w(H) lățimea secțiunii până la H (la V, H·tan(θ/2); la un sfert de cerc mai mic decât H sau la o
  linie frântă care nu ajunge la H, capătul ei, după care peretele e vertical).
- **Distanța cu semn** σ(p): distanța exactă la contur, pozitivă în regiune (contururile închise, citite par-impar, ca la
  teșire), negativă în afara ei.
- **Ținta pernei ridicate, înălțimea din distanță:** adâncimea sub față e min(H, S(w − σ)) pentru 0 < σ < w (secțiunea
  oglindită: (0, 0) la σ = w, unde începe fața neatinsă a insulei), 0 pentru σ ≥ w, H pe bandă (−M ≤ σ ≤ 0) și 0 dincolo de ea
  (foaia rămâne). M, **marginea**, e lățimea benzii coborâte de jur împrejur, cel puțin diametrul frezei. Pe un sfert de cerc
  convex de rază H, perna urcă vertical de la contur și ajunge plată la σ = H, ca o jumătate de cilindru; o parte mai îngustă
  decât 2w iese mai joasă (creasta ei sub față), cum spune §4.
- **Perna adâncită, înălțimea din distanță, e chiar teșirea (§3)**: adâncimea min(H, S(σ)), până la axa medială.
- **Cota pe un inel la δ** (cu semn: înăuntru, conturul, banda): Z(δ) = max pe r în [0, R] de T(δ + r) − h(r), cu T(σ) = minus
  adâncimea țintei (nedescrescătoare în σ pe σ ≥ −M). E o margine de sus sigură (σ crește cu cel mult 1 pe mm, deci nicio țintă
  din discul frezei nu e mai sus) și e exactă cât pe normala spre interior σ crește chiar cu 1 pe mm până la punctul maximului,
  adică departe de axa medială. Lângă creasta unei părți mai înguste decât 2w, inelele de lângă axă rămân deasupra (niciodată
  sub suprafață), dar suprafața tot iese: un punct de pe ea, la σ, e atins exact de inelul la δ = σ − r* (r*, raza la care se
  ia maximul), al cărui drum spre el merge pe normală înaintea axei mediale; deci pe o parte îngustă rămâne doar creasta dintre
  inele, ca pe una lată (proba pe o fâșie mai îngustă decât 2w). Maximul se ia ca la teșire (aceeași înjumătățire cu margini
  sigure, cel mult 0,0005 mm peste el).
- **Inelele:** de la creastă în afară, la δ = w − j·s (s, pasul lateral, în (0, R]), cât Z(δ) e sub față; apoi δ_H, cel mai mare
  δ cu Z(δ) = −H (prin înjumătățire, între −R și w), inclusiv el; apoi banda, la δ_H − j·s, până la −(M − R), inclusiv el (freza
  atinge marginea benzii, nu foaia de dincolo). Înăuntru, inelele regiunii decalate (`offsetRegiune`); pe contur (|δ| sub
  rezoluție), conturul însuși; în afară, figura decalată în afară (`offsetFigura`, care umple și găurile mai mici decât banda).
  Un inel gol (o parte mai îngustă decât δ) se sare.
- **Trecerile și ordinea** ca la teșire: pe trecerea k, un inel doar dacă Z e sub nivelul k − 1, la max(Z, −nivel k); pe
  trecere, inelele în ordinea δ descrescător (de la creastă spre banda din afară), fiecare buclă coborâtă din Z-ul de siguranță
  cu avansul de plonjare. **Sensul e întors față de teșire:** materialul care rămâne e insula, deci la urcare buclele merg cu
  regiunea în dreapta (exteriorul orar, găurile trigonometric), iar la opoziție invers.
- **Fundul plat cu freza dreaptă** (răspunsul 4a): pe fiecare nivel L, buzunarul ei în banda lărgită până unde ținta trece de L,
  {−M ≤ σ ≤ w − w(L) − 0,002}; apoi freza pernei, iar pe banda de la −H (inelele dincolo de δ_H) doar bucățile pe care freza
  dreaptă nu le-a atins (ca la teșire: zona centrelor ei la −H, {−M + R_f ≤ σ ≤ a(H) − R_f}, lărgită cu R_f − s/2). Zonele
  dintre două curbe de nivel sunt buclele celor două margini citite par-impar (curbele de nivel nu se ating). Freza dreaptă care
  nu încape în bandă nu se montează, cu avertisment; banda o face atunci freza pernei. Felia 16.B↑e-2.
- **Înălțimea scalată pe lățimea locală** (implicită, răspunsul 5a): σ se înlocuiește cu σ' = w·σ / (σ + e), e fiind distanța la
  axa medială curățată ca la V-carve (`taieRamuri`: ramurile reale spre colțurile ascuțite rămân, deci acolo creasta merge până
  în colț, ca o muchie de acoperiș), deci secțiunea se întinde pe toată semilățimea locală și creasta ajunge la față peste tot (la
  perna adâncită, la H). Ținta se definește pe axa calculată; e e distanța la o mulțime, deci crește cu cel mult 1 pe mm. Ținta
  nu mai e constantă pe inele, deci cota se ia pe puncte de-a lungul inelului: într-un punct la δ și la e de axă, marginea de
  sus max pe r de T(δ + r, e − r) − h(r) la ridicat (σ crește cu cel mult r, e scade cu cel mult r), max de T(δ − r, e + r) − h(r)
  la adâncit. Punctele stau la cel mult 0,02 mm unul de altul, iar e-ul fiecăruia se micșorează (ridicat) sau se mărește
  (adâncit) cu pasul dintre ele, apoi se rotunjește la grila de 0,01 mm în aceeași parte (cota unui nod al grilei se ia o dată pe
  inel): așa cota rămâne sigură pe toată bucata dintre două puncte, iar Z liniar între două cote sigure rămâne sigur. Profilul se
  simplifică (o linie de la ultimul nod păstrat cât trece peste toate punctele, la cel mult 0,005 mm peste ele). Inelele: la j·s
  de contur, cât încap, conturul, iar la perna ridicată banda; δ_H e −R (pe axă, e = 0, creasta e la față până la contur), deci
  inelele dintre −R și contur au și ele profil, iar dincolo de −R cota e −H. Freza dreaptă: doar banda, {−M ≤ σ ≤ −0,002}, pe
  fiecare nivel; perna adâncită scalată ajunge la H doar pe axă, deci n-are fund plat: freza dreaptă nu se montează, cu
  avertisment. Felia 16.B↑e-3.
- **Refuzurile** (pe lângă ale teșirii): marginea lipsă sau sub diametrul frezei la perna ridicată.
- **Sub-feliile:** e-1 lucrarea pură a pernei ridicate pe distanță (ținta, cota, inelele, banda, trecerile, sensul), cu probele pe
  hârtie și pe oracolul simulării întâi; e-2 freza dreaptă pe bandă; e-3
  înălțimea scalată; e-4 documentul (câmpul `perna` pe teșire: `{ sens: 'ridicat' | 'adancit', inaltime: 'latime' | 'distanta',
  margine }`, cu numărul schemei cerut sesiunii principale), legarea în lucrare, oracolul documentului, corpusul de aur; e-5 rolul
  în Tăierea și panoul; e-6 rândul din fereastra exportului. Fără câmpul `perna`, programul de azi, octet cu octet.

**Documentul (v39, dat de sesiunea principală pe 30.11, la 11:17).** `perna` e un câmp opțional al operației, pe orice fel, un
obiect: `sens` (cerut) `ridicat` sau `adancit`; `inaltime` (cerută) `latime` (scalată pe lățimea locală, implicitul ales în
interfață, răspunsul 5a) sau `distanta`; `margine` opțională, un număr finit în (0, 10 000] mm, lățimea benzii coborâte a pernei
ridicate; alte chei rămân. Ușa judecă doar forma câmpului. Potrivirea e a lucrării: `perna` doar pe o teșire (pe alt fel, refuz
cu motiv), marginea cerută la perna ridicată și cel puțin diametrul frezei (refuzurile de mai sus); la perna adâncită, marginea
nu schimbă nimic. Migrarea v38 → v39 schimbă doar numărul și refuză un v38 care are deja `perna` pe o operație (`v38v39`,
`src/model/migrari.ts`).

### §5 Roundover cu decalare

Pe un profil pe o parte cu o freză profilată, bilă sau toroidală (16.A↑e-6, 16.A↑f-4), câmpul nou `decalare` (mm, cu semn):
drumul frezei se mută cu atât față de cel de azi. Pozitiv, spre deșeu: rotunjirea se mută în afară și iese mai mică pe piesă
(arcul taie desenul mai sus, iar sub el rămâne peretele drept al piesei); negativ, spre piesă: rotunjirea se mută înăuntru, iar
fundul plat al siluetei lasă pe piesă un umăr plat, lat cât decalarea, la adâncimea operației, deasupra peretelui drept (cu refuz
când decalarea scoate material dincolo de desen mai mult decât silueta permite). Fără câmp, programul de azi, octet cu octet.

**Precizare (29.11, la pornirea feliei 16.B↑a):** în textul propus, semnele erau inversate (umărul pus la decalarea pozitivă).
Geometria, socotită pe hârtie pe rotunjirea R3 Ø12 (centrul la r(0) + decalare de desen): umărul apare doar spre piesă; spre
deșeu arcul taie desenul la înălțimea h(r(0) + decalare) peste fund. „Roundover cu offset față de interior” din prag e deci
decalarea negativă. Limitele: spre piesă, mai puțin de r(0) (centrul frezei nu trece de desen); spre deșeu, mai puțin de
retragerea muchiei la adâncimea operației, r(d) − r(0) (altfel freza rămâne toată în deșeu: la R3 Ø12, la 2 mm, decalarea +1
ar tăia doar aerul de lângă piesă; la înălțimea plină a profilului, limita e R − r(0)). Ambele limite sunt stricte: la −r(0)
centrul frezei ar ajunge pe desen (diametrul drumului ar fi zero), iar la r(d) − r(0) freza doar ar atinge muchia. Pe bilă și pe toroidală, decalarea ar fi doar un adaos (piesa mai mare sau mai mică pe tot
peretele), adică adaosul lateral din ADR 0291 (9a), al liniei exportului: în felia aceasta decalarea e doar a frezei profilate,
iar pe celelalte forme se refuză, cu motiv.

**Documentul (v33, dat de sesiunea principală pe 29.11):** `decalare` e un câmp opțional al operației, pe orice fel, un număr
finit în [−50, 50] mm (jumătate din plafonul diametrului sculei, ca raza colțului toroidalei); orice altceva (un text, NaN,
infinit, peste plafon) e refuzat la ușă. Lipsa înseamnă 0. Potrivirea cu freza, latura și silueta (doar freza profilată, pe o
parte, între limitele de mai sus) o judecă lucrarea, cu motiv, nu ușa: un document cu o decalare pe o canelură se deschide, dar
nu se taie. Migrarea v32 → v33 schimbă doar numărul; un document marcat v32 care are deja `decalare` pe o operație (un câmp
necunoscut atunci) e refuzat, ca ciocnire.

### §6 Probele (pentru toate feliile)

- **Oracolul întâi**, cu valorile pe hârtie: secțiunea canelurii la fiecare s (lățimea la față, fundul), încrucișarea (nimic
  tăiat de banda de dedesubt în discul benzii de deasupra), teșirea și Raised Round (suprafața exactă din distanța la margine,
  față de simularea programului, celulă cu celulă, cu creasta pe hârtie), umărul roundover-ului (lățimea și înălțimea lui).
- **Invariantele pe programul scris:** niciodată mai adânc decât pasul pe trecere; freza nu intră în regiunea păstrată (la
  teșire, nimic sub suprafața exactă, peste toleranță).
- **Independența oracolului** (PLAN.md §4.1): pentru canelurile împletite (rând R3 fără oracol de sondă), oracolul îl scrie o
  sesiune separată, fără acces la `src/`, doar din acest ADR (întrebarea 6).
- Fără operațiile noi, programul de azi, octet cu octet (corpusul CAM, aurul plăcilor și al atelierelor).

### §7 Feliile (ordinea recomandată)

| Felia | Ce | Document | Mișcă mașina |
|---|---|---|---|
| 16.B↑a | Roundover cu decalare (§5): umărul spre piesă, doar cu freza profilată (precizarea din §5) | câmp nou (v33, dacă e liber) | da |
| 16.B↑b | Canelura cu capetele în rampă (§1) | câmp nou | da |
| 16.B↑c | Încrucișările împletite (§2), cu oracolul independent întâi | câmp nou | da |
| 16.B↑d | Teșirea cu profil (§3) | fel nou de operație | da |
| 16.B↑e | Raised Round (§4), peste teșire | câmpul formei pe teșire | da |
| 16.B↑f | Fișa plăcii etapei (canelura, încrucișarea, roundover-ul), fără mașină | — | nu |

Fiecare felie: proba întâi, otrăvurile, creșterea de mărime spusă în raport (ținta: cel mult +3 kB pe felie; teșirea, cel mult
+6). Totalul are 1 200 kB din 29.11 (ADR 0147); pornirea rămâne neatinsă (totul stă în workerul CAM și în fereastra exportului).

## Ce am respins

- **Teșirea și Raised Round ca relief** (un câmp pe celule, tăiat cu finisarea reliefului): ar fi refolosit CAM-ul reliefului,
  dar ar fi dus vectorii pe o grilă (cu creasta celulelor) și s-ar fi suprapus cu editorul de forme din Relieful 2; rămâne
  alternativa întrebării 4.
- **Canelura ca operație separată de profilul pe linie:** canelura de azi e deja un profil pe linie, cu toate frezele; capetele
  în rampă sunt doar o adâncime variabilă pe aceeași cale.
- **Încrucișările găsite pe celule** (pe simulare): ar depinde de rezoluție; intersecțiile căilor sunt exacte.

## Răspunsurile owner-ului (29.11)

Toate „a”: ordinea feliilor de la §7 (roundover-ul cu decalare întâi); rampa la oricare capăt sau pe toată lungimea, liniară
sau lină; alternarea automată a încrucișărilor între canelurile aceleiași operații, cu „Inversează încrucișarea” pe desen;
teșirea și Raised Round ca traseu din vectori, pe geometria exactă, cu fundul plat cu freza dreaptă; la Raised Round, ambele
moduri ale înălțimii, implicit scalată pe lățimea locală; oracolul canelurilor împletite scris de o sesiune separată, fără
`src/`, înaintea feliei 16.B↑c (un agent, o dată). Schița: <https://claude.ai/artifact/HEdnjCoMmdwCHaNr4dp9uB>.

## Întrebările pentru owner (cu recomandarea întâi)

1. **Ordinea feliilor:**
   - **a (recomandat):** roundover-ul cu decalare întâi (cel mai mic, peste 16.A↑f-4), apoi canelura cu rampele, încrucișările,
     teșirea, Raised Round, fișa plăcii;
   - b: canelurile și încrucișările întâi (placa etapei), apoi roundover-ul, teșirea, Raised Round.
2. **Capetele canelurii:**
   - **a (recomandat):** rampa la început, la sfârșit, la amândouă sau „fus”, cu lungimea și forma (liniară sau lină);
   - b: doar rampa liniară, la amândouă capetele.
3. **Încrucișările împletite:**
   - **a (recomandat):** alternarea automată deasupra / dedesubt pe fiecare canelură, între canelurile aceleiași operații, cu
     „Inversează încrucișarea” pe desen;
   - b: între toate canelurile piesei, nu doar ale operației;
   - c: fără alternare: canelura desenată mai târziu trece dedesubt, iar omul le întoarce de mână.
4. **Cum se taie teșirea și Raised Round:**
   - **a (recomandat):** traseu din vectori, pe geometria exactă (inelele decalate, cu Z pentru forma frezei), plus fundul plat
     cu freza dreaptă;
   - b: ca relief (un strat din vectori, tăiat cu finisarea și degroșarea reliefului), împreună cu linia reliefului.
5. **Înălțimea la Raised Round:**
   - **a (recomandat):** amândouă, la alegere, implicit scalată pe lățimea locală (aceeași înălțime pe toată forma);
   - b: doar din distanța la margine.
6. **Oracolul canelurilor împletite** (PLAN.md §4.1):
   - **a (recomandat):** o sesiune separată, fără `src/`, scrie oracolul și valorile pe hârtie doar din ADR, înaintea feliei
     16.B↑c (un agent, câteva ore, o dată);
   - b: îl scriu eu, în aceeași sesiune, cu proba întâi.

## Implementarea (16.B↑a)

Pe 29.11, pe `wip/16.B-etapa16`, după răspunsurile owner-ului (1a–6a; felia întâi a ordinii de la §7). Mișcă mașina, deci
proba secțiunii pe hârtie a fost scrisă întâi. Documentul v33 l-a dat sesiunea principală.

- **Documentul v33** (§5, „Documentul (v33)”): `decalare` pe operație, opțional, un număr finit în [−50, 50] mm, judecat la
  ușă (`src/model/schemaDocument.ts`); migrarea v32 → v33 schimbă doar numărul și refuză un v32 care are deja câmpul
  (`v32v33`, `src/model/migrari.ts`). Lumea îl duce pe tăietură (`src/model/lume.ts`).
- **Drumul** e al frezei plate de 2·(r(0) + decalare), mișcare cu mișcare (`razaTraseu`, `src/cam/job.ts`): centrul la
  r(0) + decalare de desen. Spre piesă, fundul plat lasă umărul de |decalare| la adâncime; spre deșeu, arcul taie desenul la
  h(r(0) + decalare) peste fund. Invarianta 2 se judecă tot cu raza drumului.
- **Refuzurile lucrării**, cu T-ul frezei: spre piesă de la r(0) în sus (centrul ar ajunge pe desen); spre deșeu de la
  retragerea muchiei la adâncimea operației, r(d) − r(0) (freza ar rămâne toată în deșeu; limita a găsit-o proba e2e, vezi
  precizarea din §5); pe linie, cu altă freză decât profilată și pe alt fel de operație.
- **Fereastra exportului:** pe o margine profilată, câmpul „Decalarea (mm)” în grupul adâncimii, cu semnul citit
  (`citesteNumar(…, true)`) și refuzul pe rând la fel cu al lucrării (`motivDecalareRand`, `limitaDeseuRand`,
  `retragereProfilRand`, copia lui `retragereMuchie`); nota de sub adâncime spune umărul și retragerea muchiei („La fund,
  freza lasă un umăr plat de 1 mm…”, „Spre deșeu: …”); Exportă scrie decalarea la locul ei (0 sau gol: câmpul pleacă), iar
  buzunarul, găurirea și V-carve-ul n-o primesc (`operatieDinDialog`).
- **Probele:**
  - `test/unit/profil.decalare.test.ts`, scrisă întâi: documentul; drumul față de freza plată (spre piesă și spre deșeu, pe
    exterior și interior; decalarea 0 = drumul de azi); secțiunea marginii simulate față de hârtie, celulă cu celulă, cu
    umărul plat la −d și muchia retrasă cu r(d) − r(0) − decalare; refuzurile, chiar la limite și chiar sub ele.
  - `test/unit/export.decalare.test.ts`: unde se aplică; refuzul pe rând față de lucrare, pe o grilă de valori la 1, 2 și
    3 mm; ce scrie Exportă; nota „pe hârtie”; grupul.
  - `test/e2e/export.decalare.spec.ts`: rotunjirea R3 Ø12 pe exterior, la 2 mm: cu −1, nota (umărul de 1 mm, 1,764) și
    programul descărcat judecat de oracolul simulării (umărul plat la −2 între desen și 1 mm în piesă, nimic tăiat dincolo
    de muchie), decalarea citită înapoi din document; +0,5 (nota spre deșeu, 0,264); +1 și −3, refuzate cu limita.
  - Oracolul documentului: secțiunea v33 (`CAMPURI_NOI_O[33]`, judecata în `problemeOperatieO`), cazurile D01–D06 și
    RE0–RE8, `test/unit/document.v33.oracol.test.ts`, scrisă întâi; corpusul de aur la v33 (o margine cu decalarea −1).
  - Otrăvurile: `test/otravuri/16.B-a.py`, 24 / 24 prinse.
- **Neschimbate:** nimic pe server; programul fără decalare, octet cu octet.
- **Mărimea:** totalul 968,0 → 968,8 kB (+0,8, cu f-6 în bază; plafonul 1 200), pornirea neschimbată (112,1 / 125).

## Implementarea (16.B↑b)

Pe 29.11, pe `wip/16.B-etapa16`, la „continua cu 16.B↑b” al owner-ului (§1, răspunsul 2a). Mișcă mașina, deci proba pe
hârtie a fost scrisă întâi. Documentul: `canelura` ia **v34** (dat de sesiunea principală: întâi v35, apoi schimbat cu linia
„3D din modele”, fiindcă 16.B↑b a fost gata prima), lucrat la urmă, după lucrare și fereastră.

- **Adâncimea pe hârtie** (`src/cam/caneluraAdancime.ts`, pur, fără parcurgerea căii, deci și în fereastră): d(s) pe fiecare
  fel de capete; liniar, d = D·s / L; lin, d = D·sin(π·s / 2L) (un sfert de sinus: panta zero la capătul rampei, deci fără
  muchie acolo; textul de la §1 spunea „cosinus”, aceeași curbă privită de la celălalt capăt). La „fus”, L = P / 2.
- **Trecerile** (`noduriTrecere`): trecerea k merge la max(−d(s), −a_k), doar pe intervalul unde d(s) > a_{k−1}, deci
  pornește în aer, pe fundul trecerii dinainte, și nu taie niciodată mai mult decât pasul. Pe rampa lină, coardele au săgeata
  sub 0,001 mm (o coardă a sinusului concav stă deasupra lui: nu taie mai adânc decât d(s)).
- **Drumul** (`src/cam/canelura.ts`, `traseuCanelura`): pe fiecare trecere, rapid deasupra începutului intervalului, coborâre
  cu avansul de plonjare până la cota de acolo, drumul cu Z-ul nodurilor (elice pe arce, `parcurge`), ridicare la Z-ul sigur.
  Cu freza în V sau profilată, arcele căii devin coarde sub 0,001 mm (`cuCoarde`): simularea nu le judecă pe elice.
- **Începutul** e capătul de unde pornește freza: canelura se socotește după **Direcție** (inversul o schimbă). Pe linie,
  sensul desenului nu se vede pe pânză (decizia din 13.10), deci capetele urmează mersul frezei.
- **Refuzurile lucrării:** o buclă închisă (n-are capete); lungimea rampei lipsă sau nepozitivă; rampele care trec de calea
  lor (la „amândouă”, două rampe); canelura doar pe un profil pe linie, fără rampa intrării și fără despărțirea foii; o
  tăietură cu mai multe căi pe același element. Capetele drepte (sau lipsa câmpului) dau programul de azi, octet cu octet.
- **Fereastra exportului:** pe un profil pe linie cu toate căile deschise, grupul „Capetele canelurii”, după Sens: cartonașele
  capetelor, „Lungimea rampei (mm)” (nu la „fus”), cartonașele formei, cu desenul din trecerile lucrării (rândul „pe hârtie”,
  `hartieRand`, pe cea mai scurtă cale a rândului). Refuzul pe rând (`motivCaneluraRand`) e al lucrării (`motivCanelura`, prin
  `actiuniExportTipuri.ts`), pe lungimea celei mai scurte căi deschise, socotită în `ExportConectat` (`lungimeCurba`, egală cu
  `lungimeBucla` a lucrării; o probă le ține egale). Exportă scrie capetele la locul lor, îmbinate cu cele din document (un
  câmp necunoscut rămâne, forma liniară scrisă rămâne), iar capetele drepte pleacă.
- **Documentul v34** (§1, „Documentul (v34)”): `canelura` pe operație, judecată la ușă (`src/model/schemaDocument.ts`):
  `capete` cerut, `lungimeRampa` și `forma` opționale, alte chei păstrate; migrarea v33 → v34 schimbă doar numărul și refuză un
  v33 care are deja câmpul (`v33v34`, `src/model/migrari.ts`). Lumea îl duce pe tăietură (`src/model/lume.ts`).
- **Probele:**
  - `test/unit/canelura.rampa.test.ts`, scrisă întâi: d(s) pe hârtie; secțiunea simulată în lungul liniei cu freza plată Ø6 și
    cu bila Ø6, față de cea mai mare adâncime de sub freză; poarta pasului pe programul exportat; începutul trecerilor; capetele
    drepte octet cu octet; refuzurile, cu limitele exacte primite; freza în V pe un semicerc (nicio mișcare pe arc, coardele la
    sub 0,001 mm de cerc, adâncimea la mijloc).
  - `test/unit/export.canelura.test.ts`: unde se aplică; refuzul pe rând față de `programDinDocument`, pe o grilă de lungimi și
    capete; ce scrie Exportă și îmbinarea cu documentul; pe hârtie; lungimea căii ferestrei față de a lucrării; grupul.
  - `test/e2e/export.canelura.spec.ts`: o linie de 100 mm dintr-un SVG, cu rampele de 20 mm la amândouă capetele: programul
    descărcat judecat de oracolul simulării față de hârtie, capetele ținute în proiect și citite înapoi, rampele de 60 mm
    refuzate cu motivul, „Fus”, grupul absent pe o parte și pe o buclă închisă.
  - Oracolul documentului: secțiunea v34 (`CAMPURI_NOI_O[34]`, `problemeCaneluraO`), cazurile C01–C06 și RK0–RK12,
    `test/unit/document.v34.oracol.test.ts`, scrisă întâi (roșie pe aplicația v33); corpusul de aur la v34 (o canelură cu
    rampele line la amândouă capetele).
  - Otrăvurile: `test/otravuri/16.B-b.py`, 35 / 35 prinse (B14, capetele drepte trecute prin drumul canelurii, scăpase întâi:
    pe o linie dreaptă cele două drumuri ies la fel; prinsă de capetele drepte pe un semicerc, cu freza în V).
- **Neschimbate:** nimic pe server; fără capete în rampă, programul de azi, octet cu octet.
- **Mărimea:** totalul 968,8 → 972,6 kB (+3,8, peste ținta de +3: adâncimea pe hârtie stă și în workerul CAM, și în fereastră,
  cu desenul și cartonașele grupului), pornirea neschimbată (112,1 / 125).

## Implementarea (16.B↑c)

Pe 29.11, pe `wip/16.B-etapa16`, la „continua cu 16.B↑c” al owner-ului (§2, cu precizarea din 29.11). Mișcă mașina: întâi
probele pe hârtie și un **oracol independent**, scris de o sesiune nouă doar din acest ADR, fără `src/` (acordul owner-ului:
un agent, ~35 min). Cât îl scria, precizarea și-a completat trei goluri (w la D, bucata de deasupra, refuzul „prea aproape”),
trimise și lui. Documentul: `incrucisari` ia **v35** (numărul dat de sesiunea principală; „3D din modele” trece pe v36), lucrat
la urmă.

- **Încrucișările** (`src/cam/incrucisari.ts`, pur): punctele comune ale căilor operației, exact (linie × linie, linie × arc,
  arc × arc, și o cale cu ea însăși), fără vârful comun a două segmente vecine; o încrucișare găsită pe două segmente (la un
  vârf) e una singură. Refuzurile, cu locul: o atingere fără tăiere (punctele căii celeilalte, la ±0,0001 mm, de aceeași parte)
  și o bucată comună („se ating fără să se taie”); un unghi sub 10° (din tangentele segmentelor; exact 10° trece, cu toleranța
  de 1e-9° a oracolului); un punct cu mai mult de două treceri; o trecere la sub 0,01 mm de capătul căii ei (pe cale, nu în
  plan: oracolul măsoară în plan, până la capetele căilor; diferă doar când o cale se întoarce lângă propriul capăt).
- **Alternarea și inversările:** ca în precizare; inversările vin în lume prin matricea instanței (`src/model/lume.ts`), cu
  punctul scris de om păstrat pentru avertisment. Două inversări pe aceeași încrucișare o întorc de două ori.
- **Intervalul oprit:** pe calea de dedesubt, componenta lui {s : distanța la bucata de deasupra < R}, R = w/2 + joc + R_d (w
  și R_d la D, `latimeLaFata`: plata, V-ul cu vârful, bila, toroidala, profilul), bucata de deasupra fiind arcul de R / sin 10°
  de fiecare parte a trecerii de deasupra; distanța e 1-Lipschitz în s, deci se înaintează cu −g(s) și se înjumătățește la
  margine. Intervalele se unesc (pe o cale închisă, și peste primul vârf); o trecere de deasupra pe un interval lărgit cu rampa
  se refuză („prea aproape”, sau „bucla prea mică” când e aceeași încrucișare).
- **Drumul** (`traseuIncrucisari`): d(s) = min(capetele de la §1, 0 pe intervale și rampa înapoi pe `lungimeRampa`, liniar
  sau lin), cu nodurile la marginile intervalelor și ale rampelor, la mijlocul dintre două intervale, la schimbarea dintre o
  rampă §1 și una a încrucișării și la nivelurile trecerilor; trecerea k merge la max(−d, −a_k), pe bucăți, doar unde
  d > a_{k−1}, fiecare pornind în aer, pe fundul trecerii dinainte. Pe o cale închisă, pozițiile se desfășoară de la capătul
  primului interval. Cu freza în V sau profilată, arcele devin coarde (sub 0,001 mm), ca la §1, și planul se face pe ele.
- **Lucrarea** (`src/cam/job.ts`): un plan pe fiecare operație a fiecărei instanțe, pe căile tăiate, în ordinea operației,
  înaintea oricărui traseu; refuzurile: altă latură decât pe linie, rampa intrării, despărțirea foii. O cale fără trecere de
  dedesubt se taie ca până acum, octet cu octet; pe calea inversată de Direcție, intervalele se oglindesc (s → P − s).
- **Fereastra exportului:** grupul „Încrucișările” pe un profil pe linie (căi deschise sau închise), după capete pe căile
  deschise, înaintea rampei pe cele închise: bifa, „Jocul (mm)” (0–50, implicit 0,5), „Lungimea rampei (mm)” (implicit 10),
  forma rampei, desenul de sus cu cotele lor. Refuzul pe rând (`motivIncrucisariRand`) e cel al lucrării care se judecă fără
  desen; încrucișările pe desen le judecă lucrarea la Exportă. Exportă scrie câmpul îmbinat cu documentul (inversările și un
  câmp necunoscut rămân), iar nebifat, câmpul pleacă.
- **Documentul v35** („Documentul (v35)”): `incrucisari` pe operație, pe orice fel, judecat la ușă
  (`src/model/schemaDocument.ts`): un obiect cu `joc` în [0, 50] și `lungimeRampa` în (0, 10 000] mm, ceruți, `forma` (liniar,
  lin) și `inversate` (cel mult 10 000 de puncte { x, y } finite, în coordonatele piesei) opționale, alte chei păstrate (și în
  punctele inversărilor). Potrivirea cu operația (profilul pe linie, fără rampa intrării și fără despărțirea foii) și refuzurile
  geometrice rămân ale lucrării. Migrarea v34 → v35 schimbă doar numărul și refuză un v34 care are deja câmpul, pe orice
  operație (`v34v35`, `src/model/migrari.ts`).
- **Probele:**
  - `test/unit/incrucisari.test.ts`, scrisă întâi: lățimile pe hârtie, planul la 90° și la 45°, alternarea (3 × 3 linii, cerc și
    linie, „opt”), inversările (și în coordonatele piesei, cu instanța mutată), programul la 90°, simularea (inelul neatins,
    adâncimea pe hârtie), trecerile pe bucăți, poarta, octet cu octet fără câmp, minimul cu §1, cercul dedesubt, refuzurile, V-ul.
  - Oracolul independent: `test/oracles/incrucisari.ts`, cazurile pe hârtie în `incrucisari.cazuri.ts` (K1–K13), proba lui pe
    programe scrise de mână în `incrucisari.oracol.test.ts`; puntea `incrucisari.lucrare.oracol.test.ts` face din fiecare caz un
    document și judecă programul exportat (inelul, adâncimea pe liniile căilor, freza sub hârtie, pasul, refuzurile): 31 / 31,
    după două reparații găsite așa (o recursie fără capăt pe o buclă mai scurtă decât fereastra, exact 10° refuzat).
  - `test/unit/export.incrucisari.test.ts` și `test/e2e/export.incrucisari.spec.ts` (simularea programului descărcat în
    inelul de deasupra, proiectul, citirea înapoi, refuzul jocului, bucla închisă).
  - Documentul: oracolul documentului (secțiunea v35, `problemeIncrucisariO`), cazurile pe hârtie (I01–I07, RI0–RI18), proba
    cu ușa aplicației (`document.v35.oracol.test.ts`, scrisă întâi: roșie pe aplicația v34); corpusul de aur la v35 (o cale
    deschisă care se taie pe ea însăși, la 90°, cu încrucișarea întoarsă).
  - Otrăvurile: `test/otravuri/16.B-c.py`, 47 / 47 (39 ale lucrării, ale lumii și ale ferestrei, 5 ale documentului, 3 e2e).
    La prima rulare scăpaseră șase, prinse cu probe noi: o bucată comună a două căi (refuzată cu motivul ei), unirea a două
    intervale care se suprapun și a două care se ating peste primul vârf al unei căi închise, rampele care se întâlnesc între
    două intervale apropiate ale aceleiași căi (freza coboară până la ele, nu rămâne sus) și Direcția inversă pe o cale
    nesimetrică. F03 (un joc negativ lăsat de fereastră) era practic echivalentă: cititorul numerelor nu citește semnul, deci
    verificarea în plus a plecat cu ea.
- **Neschimbate:** nimic pe server; fără câmp, sau pe o cale doar deasupra, programul de azi, octet cu octet. Inversarea pe
  pânză vine în 16.B↑c-2.
- **Mărimea:** totalul 977,8 → 983,2 kB (+5,4, peste ținta de +3: lucrarea încrucișărilor stă în workerul CAM, iar grupul
  ei, cu desenul, în fereastră), pornirea 112,7 → 112,8 kB (+0,1, tot sub plafonul de 125: lumea, care e în pornire, duce
  câmpul pe tăietură, cu inversările trecute prin matricea instanței).

## Implementarea (16.B↑c-2)

Pe 29.11, pe `wip/16.B-etapa16`, la „continua cu 16.B↑c-2” al owner-ului: „Inversează încrucișarea” pe desen (§2, răspunsul
3a). Nu schimbă lucrarea: inversările sunt punctele din v35 (`incrucisari.inversate`), iar pânza doar le scrie.

- **Încrucișările piesei** (`src/cam/incrucisariPiesei.ts`, în workerul CAM, cererea `incrucisari`): pe fiecare copie a
  piesei de pe foaia activă, căile operației în ordinea lucrării (`ordineTaieturi`, `conturDeTaiat`; cu freza în V sau
  profilată, pe coarde), planul cu aceeași funcție ca lucrarea (`planIncrucisari`, fără inversări), în lume, cu direcția
  fiecărei treceri și calea de deasupra a alternării implicite; un refuz al lucrării ajunge la mod cu motivul lui. Raportul
  calculelor nu îl numără (felul nu e în lista albă a utilizării).
- **Regula întoarcerii** (`src/app/incrucisariAleseCalcul.ts`, pură, fără cod din CAM): ca a lucrării, un punct întoarce
  încrucișarea cea mai apropiată, la cel mult 0,5 mm (cu toleranța de 1e-12), iar două puncte pe aceeași se anulează. Un clic
  pe o încrucișare scoate punctele care o țin; dacă erau un număr par, vine în locul lor punctul ei, dus în coordonatele piesei
  prin inversa matricei copiei, deci o încrucișare întoarsă pe o copie e întoarsă pe toate. La „Gata”, punctele care nu mai
  țin nicio încrucișare pleacă și se numără („moarte”), iar operația primește lista (fără niciun punct, `inversate` pleacă;
  cheile încrucișărilor din document rămân, iar o operație care încă nu le are le ia din rândul ferestrei).
- **Modul pânzei** (`src/app/ModIncrucisari.tsx`, la cerere, ca modul urechilor): „Inversează pe desen…” din grupul
  „Încrucișările” al fișei ascunde fereastra exportului (cu ce era scris în ea) și desenează căile pe fiecare copie, cu
  împletitura: calea de dedesubt întreruptă la fiecare încrucișare. Un clic la cel mult 10 px (pe ecran) de o încrucișare o
  întoarce; spațiul și rotița rămân ale pânzei. Banda spune câte încrucișări sunt și câte sunt întoarse, punctele moarte și
  refuzul lucrării; „Gata” (Enter) scrie operația ca o singură comandă (`document.aplica-operatii`), „Renunță” (Escape) lasă
  totul cum era. Fișa spune câte puncte întoarse de mână are operația.
- **Probele:** `test/unit/incrucisariAlese.test.ts` (scrisă întâi: grila 3 × 3 pe două copii, una rotită cu 90°; alternarea
  lucrării; întoarcerea pe copia rotită; paritatea și pragul razei; cea mai apropiată, nu prima; punctele moarte; operațiile de
  la „Gata”; acordul cu lucrarea: după întoarceri pe copii diferite, programul taie exact ce arată pânza; refuzul; bazinul
  CAM) și `test/e2e/incrucisari-desen.spec.ts` (Renunță, clicul lângă semn care nu prinde, clicul care întoarce și pune la loc,
  Gata, nota din fișă, programul exportat cu cealaltă linie deasupra, judecat de oracolul simulării).
- **Otrăvurile:** `test/otravuri/16.B-c2.py`, 18 / 18. La prima rulare scăpaseră două, prinse cu probe noi: prima încrucișare
  din rază în locul celei mai apropiate (R02: două încrucișări la 0,4 mm) și prinderea clicului în mm în locul pixelilor (M03:
  un clic la d px, cu 10 px < d < 9 mm).
- **Neschimbate:** documentul (v35), lucrarea, serverul; fără puncte, programul de azi, octet cu octet.
- **Mărimea:** totalul 987,8 → 991,1 kB (+3,3, la ținta de +3: workerul CAM și modul), pornirea 112,8 → 113,0 kB (+0,2: starea
  modului și ramura lui în aplicație; reconstrucția operației stă în modul adus la cerere).

## Implementarea (16.B↑d-3)

Pe 29.11, pe `wip/16.B-etapa16`, după 16.B↑d-2: rolul „teșire” în secțiunea Tăierea și peretele în panou. Nu schimbă
lucrarea și nici documentul (v36).

- **Rolul** (`src/model/rol.ts`): în lista Rolului, după V-carve, doar când toate formele piesei sunt contururi închise (și
  sub plafonul nodurilor unei operații). Face o singură teșire pe toate contururile (regiunea par-impar, ca V-carve-ul), pe
  latura `interior`. Freza rămâne cea de pe piesă, oricare ar fi forma ei (lucrarea o judecă). Peretele implicit urmează
  freza: o freză în V dă un V cu unghiul ei, altfel V-ul de 90° inclus (`UNGHI_PERETE_IMPLICIT`). Pasul lateral e 10 % din
  freză (`pasLateralFinisare`), iar o teșire refăcută își păstrează secțiunea și pasul (cât acesta e cel mult raza frezei).
  Adâncimea e cel mult conul frezei în V sau înălțimea profilului. Fundul plat vine doar dintr-un V-carve sau dintr-o teșire,
  fără frezele lui de rest (lucrarea le refuză la teșire); din alt fel, nu. La alt rol, `tesire` pleacă, cu `pasLateral`
  (regula de azi a rolurilor). Rolul personalizat (`rolPersonal.ts`) îl recunoaște ca pe V-carve.
- **Peretele în panou** (`src/app/CampuriTesire.tsx`, regulile pure în `src/model/tesireDoc.ts`): sub Tăierea, cât toate
  operațiile alese sunt teșiri, lista „Peretele” (în V, rotunjit, scobit; linia frântă doar arătată, când e deja), apoi
  unghiul (la V) sau raza (la sfertul de cerc) și pasul lateral. Între rotunjit și scobit, raza rămâne; un sfert nou pornește
  de la adâncime; un V nou, de la 90°. Fiecare câmp își arată refuzul lângă el, iar Escape pune la loc valoarea din document.
- **Probele:** `test/unit/rol.tesire.test.ts` și `test/unit/tesireDoc.test.ts` (scrise întâi), `test/e2e/tesire.spec.ts`
  (rolul ales, peretele în V la 90°, rotunjit cu raza 3, refuzul razei 0, programul exportat pe oracolul simulării: fâșia de
  lângă perete urmează sfertul de cerc, nimic sub țintă, fundul la −3). Listele rolurilor din probele vechi au „Teșire”.
- **Otrăvurile:** `test/otravuri/16.B-d3.py`, 26 / 26. T05 (secțiunea schimbată pe orice operație cu câmpul `tesire`) a
  scăpat întâi, prinsă cu o probă nouă; E02 (garda razei din panou) e echivalentă: acțiunea refuză singură raza 0, cu același
  motiv.
- **Mărimea:** totalul 996,4 → 997,0 kB (+0,6), pornirea 113,1 kB (+0). Fereastra exportului n-are încă rândul teșirii
  (`operatieCuRand`): vine într-o felie a ei, cu fundul plat editabil acolo.

## Implementarea (16.B↑d-4)

Pe 29.11, pe `wip/16.B-etapa16`, după 16.B↑d-3: rândul teșirii în fereastra exportului. Nu schimbă lucrarea, documentul (v36) sau
serverul; fără nicio schimbare în fereastră, Exportă scrie aceeași operație, octet cu octet.

- **Rândul** (`operatieCuRand`, `src/model/formaFrezei.ts`): o teșire are rând cu orice freză pe care rândul o poartă (plata,
  V-ul, bila, toroidala, profilul), cu fundul plat al unei freze drepte și fără frezele de rest (pe operație sau pe fund; lucrarea
  le refuză la teșire, iar rândul nu le poartă, deci Exportă le-ar scoate pe tăcute). O formă pe care rândul n-o poartă lasă
  operația fără rând, neatinsă de Exportă.
- **Fișa**: cartonașul „teșire” în „Tăietura” (pe un rând trecut pe teșire, pasul lateral 10 % din freză și peretele scris,
  implicit V-ul de 90°), apoi grupurile „Peretele” (felul: în V, rotunjit, scobit; linia frântă doar cât o are documentul;
  unghiul inclus sau raza; pasul lateral, `data-camp="pas-lateral-tesire"`) și „Fundul plat” (freza dreaptă, fără frezele de
  rest). Desenul ambelor grupuri e secțiunea (`DesenPerete`, din `pereteDesen` în `src/ui/exportDeseneCalcul.ts`, comparat în
  `export.desene.test.ts` cu `adancimeSectiune` și `latimeSectiune` ale lucrării), cu cota câmpului activ. Bila, toroidala și
  profilul (cât adâncimea e cel mult înălțimea lui) sunt voie pe teșire și în fișă.
- **Ce scrie Exportă** (`tesireScrisa`, `src/app/valoriOperatii.ts`): peretele (îmbinat: un câmp necunoscut din `tesire`
  rămâne), pasul lateral și fundul plat ale rândului (bifa scoasă: câmpul pleacă), cu latura interior și fără câmpurile altor
  feluri; cheile rămân la locul lor din document. Trecută pe alt fel, `tesire` pleacă (și pasul lateral, afară de buzunar).
- **Greșelile**: verdictul nou `perete` (unghiul sau raza de necitit, pasul lateral peste raza frezei) se spune în grupul
  peretelui și oprește Exportă, cu motivul printre cele de sub butoane.
- **Probele:** `test/unit/export.tesire.test.ts` (scrisă întâi: rândul, peretele scris, dus-întors, Exportă fără schimbare la
  octet, peretele și fundul scrise, trecerea pe alt fel, programul care trece de lucrare), `export.desene.test.ts` (desenul față de
  lucrare), `export.grupuri.test.ts` (grupurile teșirii), `test/e2e/export.tesire.spec.ts` (cartonașul, grupul, rotunjit cu raza 3,
  refuzul razei 0, programul exportat pe oracolul simulării, fereastra redeschisă), privirea ferestrei (`export.privire.spec.ts`,
  cu teșirea rotunjită și fundul plat, la 1280, 1024 și 390 px, în ambele limbi).

## Implementarea (16.B↑e-1, 16.B↑e-2)

Pe 30.11, pe `wip/16.B-etapa16`, după 16.B↑d-4, la „continua” al owner-ului: lucrarea pură a pernei ridicate cu înălțimea din
distanță (`src/cam/perna.ts`, `traseuPerna`), după precizarea din §4. Nu e legată încă de document (e-4), deci programul de azi
nu se schimbă.

- **Comune cu teșirea** (`src/cam/tesire.ts`, octet cu octet): maximul cu margini sigure (`maximSigur`, din `cotaInel`), verificările
  secțiunii, frezei și contururilor (`motivComun`) și ale frezei drepte (`motivFundPlat`), silueta frezei (`silueta`).
- **Cota crește cu δ la perna ridicată**, deci a doua încercare a unui offset se face mereu spre δ mai mic (înăuntru, mai aproape
  de contur; în afară, `offsetFigura` iese cu cel mult 0,0001 mm mai departe): acolo cota e cea de la δ sau mai jos. δ_H se caută
  cu pragul `PRAG_COTA` (cota calculată sare cu zecimi de micron pe palierul de la −H).
- **Freza dreaptă (e-2):** zonele {jos ≤ σ ≤ sus} sunt buclele celor două margini, citite par-impar (`zonaIntre`); bucățile
  benzii lăsate bilei sunt doar pe inelele dincolo de δ_H (unde cota e −H oricum, deci și coardele bucăților rămân sigure).
- **Probele:** `test/unit/perna.test.ts` (ținta, cota pe hârtie și față de o căutare densă, simulările pe oracol: nimic sub țintă,
  creasta pe peretele pernei, vârful și foaia neatinse, banda, perna rotundă, o fâșie mai îngustă decât 2w, o gaură, trecerile,
  inelele, sensul, refuzurile, freza dreaptă cu banda plată, nivelurile ei, cea care nu încape, colțul unui L). Otrăvurile:
  `test/otravuri/16.B-e1.py` și `16.B-e2.py`.

## Implementarea (16.B↑e-3)

Pe 30.11, după 16.B↑e-2: înălțimea scalată pe lățimea locală, ridicat și adâncit (`traseuPerna`, `cotaPernaScalata`,
`adancimePernaScalata`, `distantaAxa`), după precizarea din §4. Tot nelegată de document (e-4).

- **Axa** e cea a V-carve-ului (`axaMediala` pe eșantioane la 0,02 mm, `taieRamuri`); distanța la ea se caută întâi până puțin
  peste cea a punctului de dinainte, apoi dublat (un punct de pe bandă, din afara cutiei axei, ar fi cerut altfel toată grila:
  17 s în loc de 0,7 s pe fâșia probei).
- **Alegerea făcută aici, la owner:** la un colț ascuțit, axa curățată ca la V-carve păstrează ramura spre colț, deci perna
  scalată are acolo o muchie de acoperiș până în colț, la față. Alternativa: ramurile spre colțuri tăiate (capetele rotunjite).
- **Probele:** `test/unit/perna.scalata.test.ts` (ținta și cota pe hârtie, cota față de o căutare densă la ridicat și la adâncit;
  pe fâșia 24 × 6, cu axa pe hârtie: creasta la față pe toată lungimea, unde pe distanță ar fi la −1, nimic sub țintă, peretele cu
  creasta inelelor, banda, foaia neatinsă, trecerile, perna adâncită, freza dreaptă pe bandă; pe axa lucrării, fără toleranța
  axei, nimic sub țintă, pe fâșie și pe un L, ridicat și adâncit). Otrăvurile: `test/otravuri/16.B-e3.py`, 10 / 10;
  S05 și S07 (e-ul rotunjit la grilă în partea greșită) sunt practic echivalente, iar S11 echivalentă: `distanta(q, prag)` caută
  singură mai departe când nu găsește sub prag, deci bucla de dublare din `distantaAxa` era moartă și a fost scoasă (16.B↑e-4).

## Implementarea (16.B↑e-4)

Pe 30.11: documentul v39 („Documentul (v39)”, mai sus) și legarea în lucrare (`src/cam/job.ts`).

- **Lucrarea:** o teșire cu `perna` trece prin `traseuPerna` (altfel, ca până acum, prin `traseuTesire`: fără câmpul nou,
  programul de azi, octet cu octet); `perna` pe alt fel de operație se refuză („perna e doar a unei teșiri”). Etichetele
  programului spun „pernă ridicată” / „pernă adâncită”, iar fundul plat „pernă, fundul plat cu T…”. Perna adâncită din distanță
  e chiar teșirea: aceleași mișcări.
- **Banda pernei ridicate și regiunea păstrată (precizare, scrisă înaintea probelor):** banda scoate material în afara desenului,
  până la marginea ei, la adâncimea pernei. Ca la buzunar, nu desparte nimic de foaie, deci nu e un inel al regiunii păstrate
  (ADR 0026), dar discul frezei nu intră în altă piesă (invarianta 2). Un punct atins de bandă e voie dacă nu e în K sau dacă e
  în piesa în care stă perna (cel mai mic inel care cuprinde un punct strict înăuntrul desenului ei; `punctInauntru`); deci
  banda poate trece de conturul piesei ei în deșeu, poate sta într-o gaură, dar nu trece în altă piesă și nici din gaură în
  piesa din jurul ei. Se judecă pe buclele centrului frezei cu δ < 0 (`banda`, din `traseuPerna`): primul punct al fiecărei
  bucle (în ce regiune începe) și marginile care despart o regiune voie de una oprită, la R − ε, ca la orice traseu
  (`verificaBanda`, `src/cam/regiune.ts`); buclele sunt la cel mult pasul lateral (≤ R) una de alta, deci discurile lor acoperă
  toată banda. Motivul spune cât intră cel mai mult, pe toate buclele. Pereții tăieturilor pe o parte se judecă la fel.
- **Felul schimbat:** `perna` rămâne pe o teșire refăcută (rolul din Tăierea, Exportă fără schimbare: aceeași operație, octet cu
  octet); trecută pe alt fel (rolul, rândul exportului), pleacă (`operatiiPentruRol`, `operatieDinDialog`).
- **Probele:** `test/unit/document.v39.oracol.test.ts` (ușa, scrisă întâi: roșie pe aplicația v38); `test/unit/perna.program.test.ts`
  (programul exportat, simulat pe oracol: perna ridicată din distanță față de ținta pe hârtie, cea scalată cu banda la −H și
  creasta pe axă, foaia de dincolo de margine neatinsă; adâncita din distanță = teșirea; refuzurile; banda față de altă piesă,
  de piesa ei, de o piesă mică lângă contur și dintr-o gaură); `export.tesire.test.ts`, `rol.tesire.test.ts` (felul schimbat).
  Otrăvurile: `test/otravuri/16.B-e4.py`, 19 / 19 (B01, buclele benzii de lângă contur nejudecate, a scăpat la prima rulare:
  proba are acum o piesă subțire chiar lângă contur, pe care o ating doar buclele dinspre pernă, nu marginea benzii).

## Implementarea (16.B↑e-5)

Pe 30.11: rolul „pernă” în secțiunea Tăierea (`src/model/rol.ts`, `src/app/CampuriTesire.tsx`).

- **Rolul:** „pernă”, imediat după „teșire”, pe aceleași forme (doar contururi închise, cel mult plafonul nodurilor pe
  operație): o singură operație `tesire` pe toate contururile, cu `perna`. Grupa rolului își declară perna, deci recunoașterea
  (`rolPiesei`) deosebește o teșire cu pernă (rolul „pernă”) de una fără (rolul „teșire”). Secțiunea, pasul lateral, adâncimea
  (cel mult conul frezei în V sau înălțimea profilului), freza și fundul plat sunt ca la teșire.
- **Perna implicită (alegerea feliei, la owner):** ridicată, cu înălțimea scalată pe lățime (răspunsul 5a) și marginea benzii
  2·D rotunjită în sus la mm (Ø6 → 12, Ø3,175 → 7), deci cel puțin diametrul frezei, cum cere lucrarea. Alternative: D (cea mai
  îngustă bandă primită) sau un număr fix.
- **Felul schimbat:** perna refăcută își păstrează valorile (și cheile necunoscute); rolul „teșire” o scoate (peretele rămâne),
  iar celelalte roluri o scot cu tot cu teșirea. Rolul personalizat cu baza „pernă” ține perna pe operația-model, o teșire.
- **Panoul:** sub rol, **Perna** (ridicată / adâncită), **Înălțimea pernei** (pe lățimea locală / din distanța la margine) și,
  doar când toate pernele alese sunt ridicate, **Lățimea benzii din jur**; un câmp scris se îmbină în perna fiecărei operații
  alese. Arborele spune „Pernă ridicată / adâncită pe N contururi”. Rândul din fereastra exportului vine în 16.B↑e-6 (până
  atunci, Exportă fără schimbare păstrează perna, iar alt fel ales acolo o scoate).
- **Probele:** `test/unit/rol.perna.test.ts` (scrisă întâi, 7 / 7 roșie): rolul oferit, grupa, implicitele, perna refăcută,
  scoasă de teșire, freza, rolul personalizat cu citirea lui din browser; `test/e2e/perna.spec.ts`: câmpurile, refuzul marginii
  0, programul exportat pe oracolul simulării (banda la −3, nimic sub ținta pe hârtie, fața insulei și foaia de după bandă
  neatinse). Otrăvurile: `test/otravuri/16.B-e5.py`, 17 / 17 (R10, felul operației-model a rolului personalizat, a scăpat la
  prima rulare: un rol salvat s-ar fi pierdut la reîncărcare; proba cere acum și citirea lui).

## Implementarea (16.B↑e-6)

Pe 30.11: perna pe rândul teșirii din fereastra exportului (`src/ui/FisaOperatie.tsx`, `src/ui/exportRand.ts`,
`src/app/valoriOperatii.ts`).

- **Grupul „Perna”**, în fișa teșirii, înaintea peretelui: cartonașele **fără**, **ridicată**, **adâncită**; la o pernă,
  **Înălțimea** (pe lățime / din distanță); la ridicată, **Lățimea benzii (mm)**. Desenul grupului e secțiunea peretelui
  teșirii. Rândul pornește de la perna documentului, altfel fără, cu marginea implicită a rolului (2·D în sus la mm).
- **Greșeala:** o bandă de necitit, cel mult 0 sau mai îngustă decât freza (lucrarea ar refuza-o) e roșie pe câmp, cu motivul
  în grup, iar Exportă e oprit; la adâncită sau fără pernă, banda nu se judecă.
- **Scrierea:** Exportă îmbină perna rândului în cea din document: fără nicio schimbare, aceeași operație, octet cu octet; o
  cheie necunoscută și marginea unei perne trecute pe adâncită rămân; „fără” o scoate (rămâne teșirea, iar rolul din Tăierea
  devine „teșire”).
- **Probele:** `test/unit/export.perna.test.ts` (scrisă întâi, roșie: câmpurile, citirea, greșeala, scrierea, programul);
  `test/e2e/export.perna.spec.ts` (grupul, ordinea, câmpurile după sens, refuzul benzii sub freză, programul, panoul după
  export, „fără”); `export.privire.spec.ts`, cu perna ridicată. Otrăvurile: `test/otravuri/16.B-e6.py`, 12 / 12 (W03, ramura
  care punea perna înapoi fără valori din dialog, era moartă: scoasă din cod, cu otrava).

## Implementarea (16.B↑f)

Pe 30.11: fișa plăcii etapei 16, fără mașină (`docs/etape/placa-16.md`, `test/placi/placa-16/`).

- **Placa:** MDF 18, 200 × 150, cu frezele owner-ului (Ø6: plată T1, bilă T2, V90 T3), patru părți: A, canelura cu capetele în
  rampă (§1: 90 mm, bila, 3, rampe liniare de 20); B, încrucișările (§2: două linii în X la 90°, V90, 2, jocul 1, rampa 5); C,
  teșirea (§3: cercul Ø50, peretele la 45°, 2,5, fundul plat cu T1); D, perna ridicată (§4: 50 × 30, înălțimea 3 din distanță,
  muchia un sfert de cerc convex r3, banda de 12 cu T1). Ordinea tăierii e de mână (ADR 0133: teșirea, încrucișările, perna,
  canelura), ca programul să aibă patru fișiere (T1, T3, T1, T2) în loc de cinci: fundul plat al teșirii și al pernei e al
  operației lor, deci gruparea pe freză nu le poate strânge.
- **Marginea cu decalare (§5)** cere o freză de rotunjire, pe care owner-ul n-o are: rămâne în afara plăcii, cu întrebarea în
  fișă (ce rază și ce diametru), apoi partea ei, E, pe aceeași foaie.
- **Probele:** `test/unit/placa16.aur.test.ts` (exportul de acum e fișierele de aur, octet cu octet; fișa le poartă
  amprentele); `test/unit/placa16.test.ts` (fiecare cotă a fișei, prezisă de oracolul simulării pe exportul proaspăt, față de
  modelul pe hârtie scris din acest ADR: bila coborâtă pe d(s), V90 pe cele două căi cu banda oprită R = w/2 + joc + R_d,
  min(2,5, σ) la teșire, ținta pernei; plus nimic sub țintă, nimic în afara părților, pasul pe material, coborârile, timpul).
  Pe hârtie, două lucruri care nu sunt în ținte: bila taie pe axa unei rampe cu R(√(1 + g²) − 1) mai adânc decât calea
  (0,034 la panta 0,15), iar la baza muchiei pernei, sub σ = 3 − 3·cos 30° = 0,402, rămâne racordul bilei (deasupra țintei).
  Otrăvurile: `test/otravuri/16.B-f.py`, 14 / 14, plus martorul (P02 a scăpat cât proba pasului lua limita din generator: acum
  limitele fișei sunt scrise de mână; P14, inelele benzii pernei, e echivalentă pe placa asta, unde freza plată taie toată banda).

## Se redeschide dacă

- o placă arată că rampele, încrucișarea sau umărul roundover-ului nu ies ca pe hârtie;
- linia reliefului propune să facă editorul de forme din Relieful 2 același lucru ca teșirea (atunci, o singură cale);
- plafonul total nu mai lasă loc teșirii.
