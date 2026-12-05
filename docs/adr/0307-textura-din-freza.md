# ADR 0307: Textura din freză (traseul de textură direct din forma frezei, fără relief)

**Starea:** propus pe 05.12.2026, în sesiunea cloud a liniei frezelor (ramura `wip/16.B-etapa16`), la cuvântul owner-ului spus
în sesiunea liniei: „continua, testez mai tarziu”. Etapa 16 e gata în cod (rămâne calibrarea, 16.A↑d, după placa 4), deci linia ia
primul lucru din etapa 17 (PLAN.md §5.3, săptămâna 18) pe care nu-l ține altă linie. **Linia merge înainte cu recomandările**
(regula din 25.11 și 27.11: o alegere a owner-ului se pune grupat, cu recomandarea în față, iar linia lucrează pe ea); răspunsurile
lui pot schimba orice felie care nu e încă unită. Ghilotina, burghiele multiple și laserul din etapa 17 nu intră aici. Rândul din
prag (`ACOPERIRE-ARTCAM-DESKPROTO.md`, secțiunea B): „Traseu de textură direct din forma frezei, fără relief”. Placa etapei
(propunerea de simplitate, etapa 17): „textura cu pasul 10: 10 perioade pe 100,0 ±0,3; adâncimea texturii 1,00 ±0,1”.

## Ce e azi

- O suprafață texturată (scobituri de daltă, „hand-hewn”) se poate face doar ca relief (etapa 18–19), apoi finisat cu bila. Nu
  există un traseu care să facă textura direct, din tăieturi scurte ale frezei.
- Există ce trebuie dedesubt: regiunea par-impar din contururi închise (`grupeRegiune`), decalarea exactă a regiunii spre interior
  (`offsetRegiune`, `offsetDepartat`), înălțimea frezei pe rază (`inaltimeFreza`: plată, bilă, V, toroidală), simularea exactă a
  liniei înclinate cu toate felurile (nucleul, ADR 0047, 0303), regula avansului pe o coborâre abruptă (ADR 0313, finisarea).

## Ce fac alții (referință funcțională)

- **ArtCAM** (2018): traseul de textură prelucrează o textură pe toată suprafața sau într-o zonă aleasă, folosind doar geometria și
  valorile unei freze din bibliotecă (exemplul lor: bila Ø6).
- **Vectric** (VCarve, Aspire): scobituri pe rânduri, cu lungimea fiecărei tăieturi aleasă la întâmplare între o lungime minimă și
  una maximă, suprapunerea pe direcția rândului (cât din tăietura de dinainte acoperă cea nouă, cu variația ei), adâncimea la
  întâmplare între o adâncime minimă și una maximă, distanța dintre rânduri și unghiul lor; recomandă bila mare și V-ul. Adâncimea
  pe trecere nu se folosește: adâncimea maximă trebuie ținută de om sub ce suportă freza. Textura iese **altfel la fiecare calcul**.
- **Carbide Create**: aceleași câmpuri (pasul lateral cu variația lui, lungimile, suprapunerile, unghiul).

## Decizia (propusă)

### §1 Ce e o textură

O operație nouă, `tip: 'textura'`, pe contururi închise (regiunea par-impar, ca V-carve-ul și teșirea). Regiunea se umple cu
**rânduri** paralele, la unghiul θ, la distanța s una de alta (pasul lateral al operației). Fiecare rând, tăiat de regiune, dă
intervale; pe fiecare interval stau **tăieturi** scurte, una după alta:

- lungimea fiecărei tăieturi, la întâmplare în [L_min, L_max];
- tăietura următoare pornește înaintea capătului celei de dinainte, cu o suprapunere la întâmplare în [0, o_max];
- adâncimea fiecărei tăieturi, la întâmplare în [d_min, d_max] (d_max e adâncimea operației);
- prima tăietură a fiecărui interval are lungimea (1 − u)·L, cu u la întâmplare în [0, 1) (faza), deci pe rânduri vecine
  scobiturile nu stau aliniate; ultima se oprește la capătul intervalului.

O tăietură mai scurtă decât L_min (la capetele intervalelor) e mai puțin adâncă, cu adâncimea înmulțită cu L / L_min, deci panta ei
nu trece de a uneia întregi; una mai scurtă decât L_min / 2 nu se taie. Cu L_min = L_max, o_max = 0 și d_min = d_max, textura e
**regulată**: pe un interval de 100 cu L = 10, exact 10 scobituri (placa etapei).

### §2 Scobitura

Pe lungimea L, centrul frezei merge drept pe rând, iar Z coboară și urcă după o formă:

- **arc** (recomandat): z(u) = −d · 4u(1 − u), u în [0, 1], parabola care la capete e la față și la mijloc la −d; tăiată pe
  segmente, cu abaterea de la parabolă sub 0,005 mm (N = ⌈√(d / 0,005)⌉ segmente egale);
- **V**: două rampe drepte, în jos până la mijloc și în sus până la capăt.

Freza intră și iese din lemn la față (z = 0), pe drum, fără plonjare pe loc. O mutare care coboară mai abrupt decât lasă avansul de
plonjare merge cu avansul de plonjare (regula din ADR 0313).

### §3 Unde stă textura

- **„Înăuntru”** (recomandat, implicit): centrul frezei stă în regiunea decalată spre interior cu r(d_max), raza tăieturii la
  adâncimea cea mai mare (la bilă √(2Rd − d²) sub R; la V, vârful / 2 + d·tan(θ/2); la toroidală a + √(2ρd − d²) sub ρ; la
  plată, R). Tot ce taie textura stă în desen.
- **„Centrul pe desen”**: centrul stă în regiunea desenului, deci textura iese peste margine cu cel mult r(d_max). E pentru o
  zonă care se decupează apoi pe contur.

### §4 Întâmplarea, reproductibilă

Valorile la întâmplare vin dintr-un generator cu **sămânță** (un întreg, ținut în operație), cu operații întregi pe 32 de biți,
deci aceeași sămânță dă același program, octet cu octet, pe orice calculator (spre deosebire de Vectric, unde textura se schimbă la
fiecare calcul). „Altă variantă” (în panou și în fereastra exportului) pune o sămânță nouă, într-un pas de anulare.

### §5 Drumul între tăieturi

Între tăieturile aceluiași interval, freza urcă la **1 mm** deasupra feței și merge la începutul tăieturii următoare: drumul stă
deasupra desenului pe care textura îl taie, deci acolo nu poate fi nimic (nici o clemă). Între intervale și între rânduri, freza
urcă la Z-ul sigur. Rândurile merg în zigzag (sensul se întoarce la fiecare rând).

### §6 Adâncimea pe trecere

Textura e o singură trecere de la față: d_max cel mult pasul pe trecere al operației, altfel lucrarea o refuză cu motiv. Așa
invarianta „niciodată mai adânc decât pasul pe trecere” rămâne adevărată fără treceri pe Z.

### §7 Frezele

Bila (recomandată), V-ul, toroidala și plata; profilul desenat, refuzat deocamdată (cu motiv). Frezele în plus (fundul plat, de rest)
nu au sens aici.

### §8 Probele

- **Pe hârtie:** numărul rândurilor (⌊lățimea / s⌋ + 1 pe un dreptunghi aliniat), numărul scobiturilor pe un interval regulat
  (10 pe 100 cu L = 10), cota fiecărui vârf de segment pe parabolă, faza și suprapunerea în margini, scurtarea la capete.
- **Pe oracolul simulării** (independent): nicio celulă sub −d_max; cu „Înăuntru”, nimic tăiat în afara desenului; adâncimea
  fiecărei scobituri regulate, d, la mijloc, ±0,01; pasul pe material cel mult d_max ≤ pasul.
- **Reproductibil:** aceeași sămânță, același program; altă sămânță, alt program.
- **Otrăvuri** țintite (forma parabolei, faza, suprapunerea, decalarea, ridicarea, avansul pe coborâre).

### §9 Feliile

| Felia | Ce aduce | Documentul |
|---|---|---|
| 17.A↑a | lucrarea pură (`src/cam/textura.ts`): rândurile, tăieturile, sămânța, scobitura, drumul; probele pe hârtie și pe oracol | neschimbat |
| 17.A↑b | operația `textura` în document (v41), legată în lucrare; oracolul documentului, corpusul de aur | v41 |
| 17.A↑c | rolul „textură” în Tăierea, cu câmpurile în panou și „Altă variantă”; manualul | — |
| 17.A↑d | rândul texturii în fereastra exportului (grupurile, desenul scobiturii, „Altă variantă”) | — |
| 17.A↑e | partea texturii pe placa etapei 17 (fișa, generatorul, cotele pe oracol) | — |

## Ce am respins

- **Textura ca relief, apoi finisată:** cere relieful (alt drum, alt cost), iar scobitura n-ar mai avea forma frezei. Rămâne a
  liniei reliefului (texturile pe relief, alt rând din prag).
- **Textura altfel la fiecare calcul, ca la Vectric:** programul n-ar mai fi reproductibil (aurul, plăcile, „același program” între
  traseul de pe pânză și export). Sămânța dă aceeași libertate, la cerere.
- **Plonjarea pe loc la începutul fiecărei scobituri:** urme rotunde la capete și o mișcare pe Z la fiecare scobitură; intrarea pe
  drum e și scobitura însăși.

## Întrebările pentru owner (cu recomandarea întâi)

1. **Forma scobiturii:** a) arc (parabola), b) V (două rampe), c) amândouă, la alegere pe operație. *Recomandat: c, cu a implicit.*
2. **Marginea:** a) „Înăuntru” implicit, cu „Centrul pe desen” la alegere, b) doar „Înăuntru”. *Recomandat: a.*
3. **Întâmplarea:** a) cu sămânță, același program la fiecare calcul, „Altă variantă” la cerere, b) altfel la fiecare calcul.
   *Recomandat: a.*
4. **Drumul între scobituri:** a) la 1 mm deasupra feței în interval, la Z sigur între intervale, b) mereu la Z sigur (mai încet).
   *Recomandat: a.*
5. **Ce vine după textură în etapa 17:** a) ghilotina (grila de tăieturi drepte), b) burghiele multiple, c) exportul pentru laser,
   d) alta. *Recomandat: a, apoi b; laserul la cuvântul tău, după ce vezi textura.*

## Implementarea (17.A↑a)

Gata pe 05.12, pe `wip/16.B-etapa16`, după recomandările de mai sus: lucrarea pură, `src/cam/textura.ts` (`traseuTextura`,
`razaTaieturii`, `RIDICARE`, `ABATERE`, `TAIETURI_MAXIME`).

- **Rândurile:** ⌈H / s⌉, la distanța H / n (cel mult s), primul la jumătate de distanță de margine, deci niciun rând nu stă pe
  o latură a regiunii. Intervalele, cu regula semideschisă a lui `inRegiune` (un capăt contează o dată), pe linii, arce și cubice.
- **Scobiturile:** generatorul mulberry32 (doar operații întregi pe 32 de biți); valorile se trag în ordinea rândurilor, a
  intervalelor și a scobiturilor, de la stânga la dreapta în rândul rotit, deci zigzagul nu schimbă textura. O scobitură de lungime
  plină își păstrează adâncimea întreagă (o lungime de 9,9999999999 nu o scurtează). Faza nu se aplică texturii regulate.
- **Scobitura în arc:** N = 2·⌈√(d / 0,005) / 2⌉ segmente egale (par, deci mijlocul e la −d), abaterea de la parabolă d / N².
- **Drumul:** la fiecare scobitură, freza coboară de la 1 mm la față cu avansul de plonjare (prin aer), apoi taie scobitura;
  la capăt, Z sigur.
- **Probele:** `test/unit/textura.test.ts` (13): raza tăieturii pe hârtie; textura regulată pe 100 × 20 („Centrul pe desen”, 40
  de scobituri cu capetele exacte, zigzagul); „Înăuntru” cu r(1) = √5 (rândurile, capătul de 5,528 adânc de 0,5528); capătul
  lipit; vârfurile parabolei și ale V-ului; drumul și avansul; sămânța; marginile valorilor la întâmplare; pe oracolul simulării,
  nimic sub −d_max și nimic în afara desenului (bila, V-ul, toroidala; un inel cu gaură, din arce, rotit la 30°) și mijlocul
  scobiturii regulate la −d (±0,01).
- **Otrăvurile:** `test/otravuri/17.A-a.py`, 24 / 24, plus martorul.
- **Documentul nu se schimbă:** operația intră în document în 17.A↑b (v41, cerut sesiunii principale).

## Se redeschide dacă

- placa arată că scobitura cu parabola nu seamănă cu o daltă (atunci, un arc de cerc sau forma desenată de om);
- Vectric sau ArtCAM se dovedesc altfel la o funcție pe care owner-ul o cere (de pildă variația unghiului pe rând).
