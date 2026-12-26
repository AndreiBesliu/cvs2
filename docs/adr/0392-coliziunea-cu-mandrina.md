# ADR 0392: Coliziunea cu mandrina și cu motorul

**Starea:** propus pe 07.12.2026, în sesiunea cloud a liniei frezelor (ramura `wip/16.B-etapa16`), la „Pornește (Recommended)” al
owner-ului (07.12, în sesiunea principală, transmis de ea), pe propunerea liniei. Rândul din prag (`ACOPERIRE-ARTCAM-DESKPROTO.md`,
rândul 100): „Detectarea coliziunii cu mandrina (collet) și cu motorul” (D, v1; etapa 21 în `PLAN.md`, „3D avansat”), adus
înainte. Documentul v42 e al acestui ADR (dat de sesiunea principală). **Linia merge înainte cu recomandările** (regula din 25.11 și
27.11); răspunsurile owner-ului pot schimba orice felie care nu e încă unită.

## Ce e azi

- **Tăișul** (ADR 0300 §5, felia 16.A↑b-1, `refuzTais` în `src/cam/regimFreza.ts`): o freză care coboară, față de fața plăcii
  (Z = 0), mai adânc decât tăișul ei e refuzată, ca să nu taie cu coada. E un refuz **pesimist**: presupune lemn la fața plăcii
  peste tot, deci refuză și un relief adânc cu pereții în pantă, unde coada n-atinge nimic. Fără tăiș (o freză scrisă de mână,
  una veche din proiect), nu se judecă nimic.
- **Nucleul simulării** (`src/sim/nucleu.ts`): scula e silueta h(r) până la raza R; peste ea, un cilindru vertical (peretele).
  Nimic nu știe de coadă, de mandrină sau de motor.
- **O observație care fixează forma deciziei:** semifabricatul nu trece niciodată de fața plăcii (Z = 0). Cu vârful la −d, o parte
  a ansamblului aflată la înălțimea H deasupra vârfului poate atinge lemn doar dacă d > H. Deci, cu tăișul judecat ca azi și cu
  mandrina mai sus decât tăișul, mandrina **nu poate** atinge nimic. Judecata nouă contează în trei cazuri:
  1. o freză fără tăiș (azi, nejudecată deloc);
  2. o freză prinsă cu o parte din tăiș în mandrină (lungimea liberă mai mică decât tăișul);
  3. lucrul adânc în 3D, unde refuzul pesimist al tăișului oprește tăieturi bune: o judecată exactă le lasă să treacă, dacă
     nimic n-atinge.

## Ce fac alții (referință funcțională)

Programele CAM 3D țin suportul sculei (mandrina, motorul) ca parte a definiției sculei sau a mașinii și judecă traseul cu el: spun
unde atinge piesa, iar unele ridică traseul ca s-o ocolească. Rândul din prag e „D”: DeskProto o are. Fără cod, texte sau
interfață copiate.

## Decizia (propusă)

### §1 Ansamblul: freza, coada, mandrina, motorul

Pe verticală, de la vârf în sus (înălțimea h deasupra vârfului):

- **freza**: silueta de azi, până la raza R, pe tăiș; ce atinge ea, taie (nu e coliziune);
- **coada**: cilindru de rază r_c, de la tăiș la lungimea liberă L (doar când L > tăiș și tăișul se știe);
- **mandrina** (piulița): **cilindru** de diametru D_m și înălțime H_m, de la L în sus; la alegere, **con** (trunchi de con, cu
  diametrul de jos și cel de sus);
- **motorul**: cilindru de diametru D_s, de la L + H_m în sus, fără capăt.

**Marja** m (implicit 1 mm) lărgește fiecare parte: lemnul la mai puțin de m de o parte e o atingere.

Unde stau valorile:

- **pe freză** (ale ei și ale felului în care e prinsă): **lungimea liberă** L (cât iese din mandrină, de la vârf la fața
  piuliței) și **diametrul cozii** (implicit, diametrul frezei). În „Frezele mele” ca două câmpuri opționale, în JSON, în CSV și
  în cont (fără schemă nouă acolo: sincronizarea îmbină orice câmp). Pe copia din proiect, ca `tais`: câmpurile opționale
  `lungimeLibera` și `coada` pe orice freză a unei operații (**documentul v42**; migrarea v41 → v42 schimbă doar numărul, iar un
  v41 care le are deja e o ciocnire). Ușa judecă doar marginile: `lungimeLibera` în (0, 1 000] (ca adâncimea unei operații),
  `coada` în (0, 100] (ca diametrul frezei); potrivirea lor (lungimea liberă față de tăiș, coada față de freză) e a judecății
  de la export;
- **pe mașină**: mandrina (cilindru sau con, diametrele, înălțimea), motorul (diametrul) și marja, în **Setări › Mandrina și
  motorul**, ținute în browser (`cncvs2.mandrina`), ca banca de burghie (ADR 0309 §2): aceeași piesă se taie pe mașini diferite.
  Valorile de pornire (mandrina Ø 32 × 20 mm, motorul Ø 80 mm, marja 1 mm) sunt doar de început: **se măsoară pe mașina omului**,
  iar secțiunea o spune.

**Judecata pornește doar pe o freză cu lungimea liberă.** Fără ea, nimic nu se schimbă: același program, aceleași refuzuri (și
tăișul ca azi). Deci documentele de azi rămân octet cu octet, și ca verdicte.

### §2 Judecata: exactă, pe lemnul de atunci

1. **Filtrul ieftin.** Pe fiecare freză cu lungimea liberă, partea cea mai joasă judecată are înălțimea h_min (coada: tăișul;
   altfel, L). O mutare poate atinge doar dacă vârful coboară sub −(h_min − m). Un program fără asemenea mutări nu se simulează
   deloc (cazul obișnuit: costul e zero).
2. **Simularea, mutare cu mutare.** Altfel, nucleul simulării taie câmpul foii în ordinea programului (cu schimbările de sculă),
   pe o fereastră din jurul mutărilor de sub prag, lărgită cu raza motorului și marja, la 0,25 mm (dublată sub plafonul de celule,
   ca la proba urechilor, `src/sim/desprinse.ts`). O mutare de sub prag se împarte în bucăți scurte (cel mult 4 celule); înaintea
   fiecărei bucăți, ansamblul se judecă pe lemnul de atunci (tot ce au tăiat mutările și bucățile dinainte), apoi bucata se taie.
3. **Atingerea.** O celulă cu Z-ul v, la distanța orizontală d de bucată, atinge partea p dacă d ≤ r_p(v) + m + c·√2 / 2
   (raza părții la înălțimea lemnului, plus marja, plus jumătatea diagonalei celulei c) și v > z + h_jos(p) − m, unde z e Z-ul
   cel mai jos al vârfului pe porțiunea bucății aflată la d. Pe con, r_p(v) e raza conului la înălțimea min(v − z, L + H_m).
4. **Verdictul:** pe fiecare operație, freză și parte, prima atingere în ordinea programului și cea mai mare: locul (X, Y și Z-ul
   vârfului), partea (coada, mandrina, motorul) și **cât lipsește** (v − (z + h_jos − m): cât ar trebui să urce partea, sau cât
   ar trebui să fie freza mai lungă).
5. **Ce nu se judecă:** mutările rapide de deasupra feței (nu pot atinge), banca de burghie (capul ei are altă geometrie,
   nemăsurată), prinderile (cleme, menghine: nu sunt în document).
6. **Unde:** în workerul CAM, la export, după program (ca proba urechilor). „Arată traseul”, timpul și vederea 3D nu o cer.
   **Programul nu se schimbă:** G-code octet cu octet, cu sau fără judecată.

### §3 Ce face verdictul (întrebarea 1)

**Refuz.** Pe operațiile pe relief și pe model (finisarea, degroșarea): Exportă oprit, cu motivul pe înțeles și „Du-mă la …”. Pe
celelalte (2D): Exportă oprit, cu bifa **„Exportă oricum (știu că atinge)”**, legată de lista văzută (ca la plăcuțe, ADR 0210):
în 2D, lemnul real poate fi altul decât cel din document (o placă tăiată dinainte, o placă mai subțire), iar omul o știe.

### §4 Mandrina: cilindru sau con (întrebarea 2)

**Cilindru**, implicit (o piuliță ER e aproape un cilindru, și e cea mai prudentă formă pentru același diametru); **conul la
alegere**, cu diametrul de jos și cel de sus, pentru piulițele subțiate spre vârf.

### §5 Tăișul, când freza are lungimea liberă (întrebarea 3)

Pe operațiile pe **relief și model**, cu lungimea liberă și tăișul știute, coada se judecă exact (§2) **în locul** refuzului
pesimist al tăișului: un relief adânc cu pereții în pantă se poate tăia cu o freză mai scurtă decât adâncimea, dacă nimic
n-atinge. Pe **2D**, refuzul tăișului rămâne ca azi (pereții verticali ating coada oricum, deci judecata exactă ar da același
lucru, iar refuzul rămâne fără „oricum”). Fără lungimea liberă, tăișul ca azi, peste tot.

### §6 Ce nu se face acum

- **Ocolirea** (traseul ridicat unde ar atinge): ar schimba ce face mașina. Mai târziu, cu un ADR al ei.
- **Prinderile** (cleme, menghine) și **axa a 4-a**.

## Feliile

| Felia | Ce | Mișcă mașina |
| --- | --- | --- |
| 21.A↑a | Oracolul independent (`test/oracles/coliziune.ts`, scris întâi, fără importuri din `src/`), cu cazurile pe hârtie (buzunarul adânc, peretele înalt, valea îngustă și adâncă, valea largă care trece); judecata pură (`src/sim/coliziune.ts`): ansamblul, filtrul, simularea pe bucăți, verdictul; fără interfață | nu (doar verdicte) |
| 21.A↑b-1 | Documentul v42 (`lungimeLibera`, `coada`): schema, migrarea, oracolul documentului, corpusul de aur | nu |
| 21.A↑b-2 | „Frezele mele” (câmpurile, CSV, JSON), copia în proiect (Tăierea, rândurile exportului, nota bibliotecii, „Pune-o înapoi”) | nu |
| 21.A↑b-3 | Setări › Mandrina și motorul (ținute în browser, `cncvs2.mandrina`) | nu |
| 21.A↑c-1 | Verdictul în export (workerul, fereastra, „Exportă oricum” în 2D, „Du-mă la …”, „Toate foile”), manualul, e2e | nu (programul, octet cu octet) |
| 21.A↑c-2 | Tăișul exact pe relief și model (§5): coada judecată în locul refuzului tăișului; proba e2e pe relief, fără „Exportă oricum” | nu (programul, octet cu octet) |
| 21.A↑c-3 | Tăișul operațiilor scutite, judecat ori de câte ori judecata exactă nu se poate face (și cu mașina, pe un program pe care simularea nu-l primește); judecata exactă pe degroșare, probată la export (recenzia 47886163259) | nu (programul, octet cu octet) |

## Implementarea (21.A↑a, 21.A↑b-1…b-3, 21.A↑c-1…c-3)

- **21.A↑a** (07.12): oracolul independent `test/oracles/coliziune.ts`, apoi judecata pură `src/sim/coliziune.ts` (§2), fără
  interfață.
- **21.A↑b-1** (07.12): documentul v42, ca în §1. Câmpurile stau pe orice freză a unei operații (scula, frezele de rest, fundul
  plat și frezele lui de rest, frezele dopului, freza benzii), ca `tais`.
- **21.A↑b-2** (07.12): în „Frezele mele”, grupul „Prinderea în mandrină” (lungimea liberă și diametrul cozii, opționale, cu
  marginile ușii și nota „se măsoară pe mașina ta”), pe fișă, în JSON și în CSV (`lungime_libera`, `coada`). Copiate pe freza din
  proiect odată cu tăișul, la fel scoase („Scrisă de mână”, o freză fără ele), comparate de nota bibliotecii și păstrate de
  „Pune-o înapoi”. Potrivirea lor (lungimea liberă față de tăiș, coada față de freză) rămâne a exportului (21.A↑c).
- **21.A↑b-3** (07.12): Setări › Mandrina și motorul (`cncvs2.mandrina`): forma (cilindru sau con), diametrele, înălțimea,
  motorul și marja, cu marginile închise (diametrele 1–300, înălțimea 1–200, motorul 1–500, marja 0–10 mm) și un desen din
  lateral. Valorile de pornire ale conului (Ø22 jos, Ø32 sus) sunt și ele doar de început. Modelul (`src/model/mandrina.ts`)
  dă mașina judecății cu forma lui `MasinaSim`, fără import din simulare.
- **21.A↑c-1** (07.12): judecata la export, în workerul CAM (`calculeazaExportul`), după confirmarea ieșirii din foaie și
  înaintea postului: frezele din document cu lungimea liberă (`frezeColiziune`: după T, de pe orice freză a unei operații; pe
  același T cu copii diferite, pesimist), mașina din Setări (`ParametriExport.masina`). Fără mașină în cerere (un apel vechi) sau
  fără nicio freză cu lungimea liberă, nicio judecată. Refuzul (`RaspunsExport` cu `coliziuni` și `confirmabil`) poartă fiecare
  atingere cu `treiD` (operația e o finisare sau o degroșare, `operatii3D`). Pe 2D, „Exportă oricum” trimite înapoi lista primită
  (`confirmareColiziuni`), iar exportul trece doar pe exact aceleași atingeri (JSON egal); programul nu se schimbă. Pe relief și
  pe model, `confirmabil` e fals și nicio listă nu trece. La „Toate foile”, refuzul spune foaia („exportă foaia singură, ca să
  vezi unde”), ca ieșirea din foaie. În fereastră, blocul `data-testid="coliziune"`: un rând pe atingere (`data-coliziune` =
  partea), „Du-mă la …” la prima operație, bifa doar pe 2D; Exportă oprit fără ea. Ieșirea din foaie bifată pleacă și după
  refuzul atingerilor (workerul judecă întâi ieșirea): altfel, o freză care și iese, și atinge alterna cele două refuzuri. **Pe 2D, coada nu poate atinge:** tăișul e
  judecat înainte (refuzul lui: adâncimea peste tăiș), deci sub tăiș coada stă deasupra feței; coada judecată exact vine în c-2,
  pe relief și model (§5).
- **21.A↑c-2** (07.12): §5. `refuzTais` primește operațiile scutite (`operatiiTaisExact`: finisările și degroșările ale căror
  freze au toate lungimea liberă și tăișul), după cheia `piesă/operație` a etichetei; orice etichetă schimbă operația curentă,
  iar una fără cheie (banca de burghie) o scoate, deci mutările de după ea se judecă pesimist. Lucrarea (`programDinDocument`)
  le scutește, deci „Arată traseul”, timpul și vederea 3D nu le mai refuză; exportul le judecă exact cu coada (§2). Un export
  fără mașină în cerere (un apel vechi) judecă din nou tăișul lor ca azi (`frezeDocument`), ca nimic să nu treacă nejudecat.
- **21.A↑c-3** (07.12, recenzia 47886163259): c-2 judeca din nou tăișul operațiilor scutite doar fără mașină în cerere. Cu
  mașina, un program pe care simularea nu-l primește (o elice cu V pe aceeași foaie, `src/sim/program.ts`) lăsa judecata
  coliziunii fără verdict, iar exportul mergea mai departe ca și cum n-ar fi atins nimic: finisarea scutită ieșea nejudecată.
  Acum `coliziuniFoii` spune dacă s-a judecat, iar orice drum fără judecată (fără mașină, fără freze cu lungimea liberă, program
  nesimulabil) judecă tăișul ca azi. Regula din §5 rămâne: tăișul unei operații 3D e scutit doar cât coada ei se judecă exact.
  Proba: elicea cu V lângă finisarea bolului (refuzul tăișului, cu mașina dată), cu martorul cu tăișul de 3; degroșarea, judecată
  exact la export (marja 0,2 trece; marja de pornire, 1, și tăișul de 0,5, refuz neconfirmabil: degroșarea coboară la 1,593, iar
  cu marja 1 coada de la vârf + 0,5 stă sub lemnul trecerii dinainte).

## Întrebările (cu recomandarea în față; linia merge înainte cu ea)

1. **La o atingere: refuz sau avertisment?** Recomand **refuz**, cu „Exportă oricum” doar pe 2D.
2. **Mandrina: cilindru sau con?** Recomand **cilindru**, cu conul la alegere.
3. **Coada judecată exact și pe 2D, în locul tăișului?** Recomand **nu**: doar pe relief și model.

## Mai multe file (3.Bz, 26.12.2026)

Mandrina și motorul din Setări (`cncvs2.mandrina`) urmează celelalte file ale aceluiași browser: o schimbare făcută într-o filă se vede pe loc în cealaltă, iar
aceea n-o mai acoperă cu valorile ei vechi. Reparația și probele: ADR 0330, „Mai multe file: celelalte setări ale aplicației”.

## Se redeschide dacă

- owner-ul își măsoară mașina și valorile de pornire nu se potrivesc nici ca formă (de exemplu, o mandrină care nu e nici
  cilindru, nici con);
- o placă tăiată arată o atingere pe care judecata n-a văzut-o (atunci marja sau celula se schimbă, cu proba întâi);
- vine ocolirea.
