# ADR 0332: Cotele de atelier (găurile numărate, notele operațiilor, distanța dintre forme)

**Starea:** acceptat pe 12.12.2026, cu recomandările (1a–5a): owner-ul, prin sesiunea principală, „mergem cu recomandarile
tale”. Propus în aceeași zi, în linia cotelor (ramura `wip/10.4-cote-z`, din `main` `5f27aaf3`; ADR-urile 0331–0339, canalul
`cote`). Adnotările, dacă vor fi cerute în export, iau v46 (v43 frezele, v44 pozițiile din ADR 0331 §4, v45 zonele de pe
linia „3D din modele”).
- **Cererea:** owner-ul, pe 12.12 (prin sesiunea principală): „Poti sa pornesti toate sesiunile eventual cu ce recomandari au
  ele”; despre cote, pe 09.12: „vreau sa fie chiar mai util si mai user friendly”. Sesiunea principală a adus două idei:
  cota unei găuri cu numărul și felul („4× Ø8 prin”) și nota operației pe desen („V-carve 3 mm”), care se ține singură la zi.
- **Completează:** ADR 0330 (cotele pe foaie, care nu ajung niciodată în program) și ADR 0331 (cota conducătoare, distanțele
  vii, ordinea, pozițiile, aria). §4 din ADR 0331 (pozițiile, v44) e pregătit pe `wip/10.4-cote-y` și așteaptă v43 în `main`.

## Ce e azi

- O placă cu opt găuri de Ø8 cere opt cote de diametru, puse una câte una, care spun doar „Ø8”. Nimic nu spune că sunt opt,
  nici dacă trec prin foaie. Pe un desen de atelier, gaura se notează o dată: „8× Ø8 prin”.
- Ce face mașina cu o formă (rolul, adâncimea) se vede doar în panou, cu forma aleasă, sau în fereastra exportului. Pe desen,
  un V-carve și un buzunar arată la fel. La o foaie cu zece piese, omul alege fiecare formă ca să afle ce i se face.
- Măsoară dă distanța între două puncte. Distanța cea mai mică dintre două piese (dacă încape freza între ele) se află doar
  ghicind punctele.
- După punerea unei cote, panoul rămâne pe forma aleasă. Ca s-o editezi, mai e un clic (auditul, constatarea 10).

## Decizia propusă

### §1. Găurile numărate („4× Ø8 prin”)

Cercurile cu același diametru (la 0,01 mm) și aceeași tăiere se numără împreună. Tăierea e operația cercului: găurirea,
profilul pe interior sau pe exterior, buzunarul, cu adâncimea ei; „prin” când tăietura merge prin toată grosimea foii (aceeași
regulă ca exportul, `catFoaia`), altfel adâncimea („adânc 6”). Un cerc fără operație e „fără tăiere” și se numără separat.

Textul: `N× ØD prin` sau `N× ØD adânc A`; la un singur cerc, fără „1×”. Pe desen stă lângă unul dintre cercuri (cel mai de
sus din stânga), cu o săgeată spre el.

### §2. Notele operațiilor

Pe fiecare piesă cu operații, o notă scurtă: felul tăieturii și adâncimea, de exemplu „V-carve 3 mm”, „Buzunar 6 mm”,
„Exterior prin”, „Pe linie 1 mm”, „Găurire Ø8 prin”. O piesă cu mai multe operații le înșiră, în ordinea tăierii, despărțite
prin „ · ”. Nota se calculează din operații la fiecare desen, deci e mereu la zi: nimic de șters sau de refăcut când se
schimbă rolul.

### §3. Distanța dintre două forme, în Măsoară

În Măsoară, Shift + clic pe o formă, apoi Shift + clic pe alta: distanța cea mai mică dintre contururile lor, cu linia ei pe
pânză. Dacă e sub diametrul frezei care taie pe acolo (profilul exterior al vreuneia), cipul o spune: „Sub freza T1 Ø6”.

### §4. Alege cota nouă după punere

O setare în Setări › Cotele: după ce pui o cotă, panoul trece pe ea (o poți edita fără încă un clic). Oprită implicit, ca
azi.

### Cum se arată §1 și §2

Două feluri, cu costuri diferite:

- **Ca vedere** (fără schemă): notele și găurile numărate se desenează pe pânză, dintr-un comutator („Arată notele
  operațiilor”, „Numără găurile”), în Setări › Cotele și în bara uneltei Cote. Nu stau în document, nu se mută cu mâna, nu
  ies în export. Mereu la zi.
- **Ca adnotare** (cu schemă): o cotă nouă a foii (`fel: 'gauri'` și `fel: 'nota'`), legată de forme, pusă unde vrea omul și
  ieșită în exportul vectorilor, în raport și în DXF. Cere v46 (după v44 al pozițiilor și v45 al zonelor), cu oracolul documentului, corpusul de
  aur și oracolul Python al exportului.

## Întrebările, cu recomandarea în față

1. **Găurile numărate și notele (§1, §2): cum se arată?**
   - **a (recomandat):** întâi ca vedere, fără schemă, acum; adnotarea cu v46, doar dacă e nevoie de ea în export.
   - b: direct ca adnotare (v46), după pozițiile din ADR 0331 §4.
   - c: doar ca vedere, fără adnotare deloc.
2. **Care cercuri sunt „aceeași gaură”?**
   - **a (recomandat):** același diametru și aceeași tăiere (operația și adâncimea).
   - b: doar același diametru.
3. **Notele: unde se văd?**
   - **a (recomandat):** pe pânză, cu comutatorul; în raportul foilor, cu bifa lui.
   - b: doar pe pânză.
4. **Distanța dintre forme (§3): pragul avertismentului.**
   - **a (recomandat):** diametrul frezei profilului exterior al uneia dintre cele două piese (cea mai mare).
   - b: un prag scris în Setări.
5. **Alege cota nouă după punere (§4): implicit?**
   - **a (recomandat):** oprită, ca azi.
   - b: pornită.

## Feliile

| # | Felia | Ce | Schemă |
|---|---|---|---|
| 10.4↑z | Notele operațiilor, ca vedere | §2, comutatorul, textul fiecărei piese | nu |
| 10.4↑z-2 | Găurile numărate, ca vedere | §1, gruparea cercurilor, textul și locul | nu |
| 10.4↑z-3 | Distanța dintre forme | §3, în Măsoară, cu avertismentul frezei | nu |
| 10.4↑z-4 | Alege cota nouă după punere | §4, setarea | nu |
| 10.4↑z-5 | Notele și găurile în raportul foilor | răspunsul 3a, bifa raportului | nu |
| 10.4↑z-6 | Notele și găurile în exportul vectorilor | completarea din 14.12, bifa exportului | nu |
| 10.4↑z-7 | Literele românești exacte în PDF și EPS | completarea din 14.12, codarea Helveticii | nu |
| 10.4↑z-8 | Notele ca trăsături, la alegere | completarea din 14.12, „Notele: Text / Trăsături” | nu |
| — | Adnotările | `gauri` și `nota` ca cote ale foii | v46, la cerere (răspunsul 1a) |

## Ce nu intră

- **Notele ajunse în G-code:** cotele și notele nu ajung niciodată în program (ADR 0330, regula `cam-fara-cote`).
- **Toleranțele găurilor** (H7 și altele): cotele au deja toleranțe (10.4↑e-1); o gaură numărată le va primi cu adnotarea.

## Felia 10.4↑z (12.12): notele operațiilor, ca vedere (§2)

Cu recomandarea 1a aplicată: notele se desenează pe pânză, din bifa **Notele operațiilor pe pânză** (Setări › Cotele ›
Comportament, `comportament.note`, oprită implicit), deasupra fiecărei piese cu operații, centrate pe cutia ei. Textul,
`Fel adâncime` sau `Fel prin`, înșiră operațiile piesei în ordinea lor, o notă la fel o singură dată (două interioare la
aceeași adâncime). „Prin”: un profil, un buzunar sau o găurire scrise cel puțin cât grosimea foii. Calculul e pur
(`noteFoaie`, `src/model/noteOperatii.ts`), din document, la fiecare desen; stratul cotelor se pune și pe o foaie fără cote cât
bifa e pornită. Sub pragul cifrelor (Setări › Cotele › Comportament), notele se ascund, ca cifrele cotelor.

Probele: `test/unit/note.operatii.test.ts` (4, pe hârtie) și `test/e2e/note.operatii.spec.ts` (3, în română și în engleză).
Otrăvurile: `test/otravuri/10.4z.py`, 11 / 11 (N11, notele pornite implicit, scăpase cât proba „oprite” se uita înainte să
fie pus stratul cotelor; proba deschide acum unealta Cote). Bifa în raportul foilor (răspunsul 3a) rămâne pentru o felie următoare.

## Felia 10.4↑z-2 (12.12): găurile numărate, ca vedere (§1)

Cu recomandările 1a și 2a: bifa **Găurile numărate pe pânză** (`comportament.gauri`, oprită implicit). Un cerc e un element cu
contur închis numai din arce, cu același centru și aceeași rază; tăierea lui e prima operație a piesei care îl cuprinde
(`notaOperatie`, ca la note). Grupul: același diametru la 0,01 mm și aceeași tăiere; textul stă lângă cercul cel mai de sus
(apoi cel mai din stânga), cu săgeata din cerc la 45°, prefixul diametrului din Setări › Cotele (implicit „Ø”). Pur în
`gauriFoaie` (`src/model/gauriNumarate.ts`).

Probele: `test/unit/gauri.numarate.test.ts` (4, pe hârtie) și `test/e2e/gauri.numarate.spec.ts` (3). Otrăvurile:
`test/otravuri/10.4z2.py`, 9 / 9 (H05, cel mai din stânga la aceeași înălțime, scăpase cât proba punea cercul din stânga
primul; prinsă cu ordinea întoarsă).

## Felia 10.4↑z-3 (12.12): distanța dintre două forme (§3)

Cu recomandarea 4a: în Măsoară, Shift + clic pe o formă (un contur la cel mult toleranța lipirii, altfel cea mai mică formă
închisă care cuprinde punctul, `instantaLa`), apoi pe alta. Distanța e cea mai mică dintre contururile lor: pe fiecare contur
al uneia, eșantioane la cel mult 0,5 mm (64–4 000), distanța exactă până la celălalt (`distantaLaContur`), apoi secțiunea de
aur pe lungimea curbei, în jurul celui mai bun; la fel invers, și se ține cea mai mică (`distantaContururi`). Freza:
cea mai mare a profilelor exterioare ale celor două (`frezaIntre`); sub ea, cipul spune „Sub freza T{n} Ø{d}”. Esc, un clic
obișnuit, alt fel sau ieșirea din unealtă o șterg.

Probele: `test/unit/distanta.forme.test.ts` (8, pe hârtie: laturi paralele, colț la colț 3-4-5, două cercuri, pe linia
centrelor și pe o direcție între eșantioane, un cerc într-o placă, contururi care se taie, freza, instanța de sub punct) și `test/e2e/cote.serie.spec.ts` (+1). Otrăvurile:
`test/otravuri/10.4z3.py`, 10 / 10 (J01 și J06 prinse după cazurile noi, cercul pe o direcție între eșantioane și freza interioară a plăcii; J10 după ce proba cere unealta deschisă după primul Escape). J02 (eșantioane rare) e scoasă, practic echivalentă: rafinarea prin secțiunea de aur și trecerea în ambele sensuri găsesc minimul și cu două eșantioane, inclusiv pe piepteni întrepătrunși și pe un singur minim adânc.

## Felia 10.4↑z-4

În Setări › Cotele › Comportament, bifa „Alege cota nouă după punere” (`comportament.alege`, oprită implicit; răspunsul 5a).
Pornită, o cotă pusă cu unealta Cote, „Păstrează” sau „Păstrează unghiul” din Măsoară devine cota aleasă, cu panoul ei. Nu
în lanț și nici în linia de bază, unde clicul următor pune cota următoare; cu „După o cotă: Înapoi la Selecție”, unealta
pleacă oricum, deci nimic nu rămâne ales. Nimic în document.

Probele: `test/unit/cote.setari.test.ts` (setarea) și `test/e2e/cote.alege.spec.ts` (4: pornită, oprită, în lanț, bifa).
Otrăvurile: `test/otravuri/10.4z4.py`, 6 / 6, din prima.

## Felia 10.4↑z-5

Răspunsul 3a: notele și găurile și în raportul foilor, cu bifa lui. În raport, „Cu notele operațiilor (N)” apare când o foaie
are piese cu operații sau găuri (N: notele și grupurile de găuri); bifată, desenul fiecărei foi le scrie pe stratul cotelor,
cu culoarea din export, la înălțimea cifrelor raportului (cel puțin a 60-a parte din latura mare a foii), ca pe pânză: nota
deasupra piesei, centrată; găurile cu săgeata din cercul ales. Implicitul bifei e în Setări › Cotele › Raportul foilor
(`raport.cuNote`, oprit). Textele sunt comune pânzei și raportului (`src/app/textNote.ts`); desenul, pur
(`entitatiNote`, `svgFoaieRaport` în `src/io/raportCote.ts`), cu desenul de dinainte, octet cu octet, fără note.

Tot aici, o greșeală din 10.4↑z, găsită de `setari.spec.ts:53`: Comportamentul citit punea `note` pe alt loc decât
implicitele, iar „Înapoi la implicit” compară textele lor, deci butonul rămânea activ la implicite. Reparată în 10.4↑z
(cheile în ordinea implicitelor), cu proba unitară care cere fiecare grup „la implicit” după citire.

Probele: `test/unit/cote.raport.note.test.ts` (4, pe hârtie), `test/unit/cote.setari.test.ts` și
`test/e2e/cote.raport.note.spec.ts` (4). Otrăvurile: `test/otravuri/10.4z5.py`, 11 / 11 (L08 după proba cu cotele
bifate și notele nu).

## Completarea din 14.12.2026: notele în exportul vectorilor (felia 10.4↑z-6)

Propusă de linie după z-5 și pornită de sesiunea principală pe 14.12, după „ok, continua” al owner-ului, cu recomandarea liniei
ca hotărâre provizorie (owner-ul a cerut ca liniile să pornească cu recomandările lor; o poate schimba):

- **Ce:** în fereastra exportului, pe un format de vectori (DXF, SVG, PDF, EPS), bifa „Cu notele operațiilor (N)” (doar când
  foaia are piese cu operații sau găuri; N: notele și grupurile de găuri), cu implicitul în Setări › Cotele › Exportul
  (`export.cuNote`, **oprit**). Bifată, fișierul are aceleași note ca raportul foilor (`entitatiNote`), pe stratul cotelor
  (numele, culoarea și grosimea din Setări), la înălțimea cifrelor cotelor (3,5 mm implicit), cu textele scrise de aplicație
  în limba ei (`noteScrise`, comun raportului și exportului). Fără bifă, sau fără note, fișierul de dinainte, octet cu octet.
- **Ca text, oricare ar fi „Cifrele”:** notele sunt cuvinte („Găurire”, „adânc”), iar fontul cu o singură linie al cifrelor
  nu e pentru ele; ies MTEXT în DXF (de editat acolo), text în SVG, Helvetica în PDF și EPS. Alternativa (trăsăturile fontului
  cu o singură linie, ca cifrele) rămâne de cerut.
- **Helvetica și literele românești:** â, î, Â, Î au loc în Helvetica (WinAnsi și ISOLatin1, aceleași coduri) și se scriu ca
  atare; ă, ș, ț (și cu sedilă) nu, deci se scriu fără semn (a, s, t) și se spun după export; orice alt semn rămâne „?”. Până
  acum, în PDF și EPS, toate acestea deveneau „?”; schimbarea atinge și cifrele cotelor scrise ca text, unde aceste litere apar
  doar într-un text scris de om. Scrierea lor exactă cere o codare proprie (`/Differences`), nu acum.
- **Nu intră:** nicio schemă (răspunsul 1a: notele rămân o vedere, socotite la export); nimic în G-code (`cam-fara-cote`);
  nimic în exportul laserului.

Probele: `test/unit/export.vectori.note.test.ts` (5, pe hârtie), `test/unit/cote.export.test.ts` (Helvetica, cu literele
românești), `test/unit/cote.setari.test.ts`, `test/e2e/export.vectori.note.spec.ts` (4) și oracolul Python independent
`test/oracles-py/export2d_note.py` (pas în jobul `oracol-export2d`): corpusul `NOTE_COTE` din `scripts/export2d-corpus.ts`,
scris ca `note.dxf`, `note.svg`, `note.pdf`, recitit cu ezdxf, ElementTree și PyMuPDF, cu textele, locul lor și săgeata
găurilor pe hârtie. Otrăvurile: `test/otravuri/10.4z6.py`, 17 / 17 (10 unitare, 2 ale oracolului, 5 în browser).

## Completarea din 14.12.2026: literele românești exacte în PDF și EPS (felia 10.4↑z-7)

Ce lăsase z-6 „nu acum”, recomandat de linie și pornit de sesiunea principală pe 14.12 (aceleași condiții: fără schemă, nimic
în program, pornirea +0). Hotărârea, provizorie, a liniei:

- **ă, ș, ț și majusculele lor** se scriu în PDF și EPS cu glifele Helveticii standard (abreve, Abreve, scommaaccent,
  Scommaaccent, tcommaaccent, Tcommaaccent; lățimile din AFM-ul Adobe), pe codurile 128–133, pe care nu le folosim altfel.
  PDF-ul pune în fontul F1 codarea WinAnsi cu `/Differences [128 …]`; EPS-ul, o copie a lui ISOLatin1 cu glifele puse pe
  aceleași coduri. Nimic nu intră în fișier ca font. Sedila (ş, ţ) se scrie ca virgulă, forma corectă în română.
- **Doar când trebuie:** un fișier fără aceste litere (cote cu cifre, note fără ă, ș, ț) rămâne octet cu octet cel de dinainte.
- **Regula din z-6 („fără semn”) a plecat;** un semn pe care Helvetica nu-l are rămâne „?”, spus după export.

Probele: `test/unit/export.vectori.note.test.ts` (codarea doar cu literele, sedila ca virgulă, aceiași octeți fără ele),
`test/unit/cote.export.test.ts` (codurile și lățimile) și oracolul Python, cu încă o notă, „Degroșare 2 mm”: PyMuPDF o citește
din PDF, iar EPS-ul trece prin Ghostscript (`note-eps.pdf`, pas nou în `oracol-export2d`). Otrăvurile: `test/otravuri/10.4z7.py`, 10 / 10 (R03 după proba unui text doar cu ă).

## Completarea din 14.12.2026: notele ca trăsăturile fontului cu o singură linie (felia 10.4↑z-8)

Ce lăsase z-6 „de cerut” (alternativa notelor ca text), pornit după „publică pe canal si continua” al owner-ului, cu aceleași
condiții (fără schemă, nimic în program, pornirea +0). Hotărârea, provizorie, a liniei:

- **O alegere, nu o schimbare:** în Setări › Cotele › Exportul, **Notele** (`export.note`): **Text** (implicit, ca în z-6 și
  z-7: MTEXT, `<text>`, Helvetica) sau **Trăsături**. Implicitul rămâne text, deci fișierele de azi ies octet cu octet ca
  înainte; cine vrea notele gravate sau un fișier fără fonturi le alege.
- **Trăsăturile** sunt ale fontului cifrelor cotelor (Relief SingleLine, ADR 0140), care are ă, â, î, ș, ț, Ø și ×: aceleași în
  fiecare format, fără font în fișier și fără Helvetica, puse în locul textului (mijlocul bazei; la găuri, după umăr, cu
  lățimea lor). Nu mai sunt de editat ca text în alt program. Un semn pe care fontul nu-l are rămâne nedesenat și se spune
  după export, ca la cifrele cotelor.
- **Doar exportul vectorilor:** raportul foilor, pânza și exportul laserului rămân neatinse; nimic în G-code (`cam-fara-cote`).

Probele: `test/unit/export.vectori.note.trasaturi.test.ts` (fără text în fișier, locul notei și al textului găurilor, semnele
lipsă), `test/unit/cote.setari.test.ts`, `test/e2e/export.vectori.note.spec.ts` (alegerea din Setări, apoi DXF-ul fără MTEXT)
și oracolul Python `test/oracles-py/export2d_note.py`, pe `note-trasaturi.dxf` scris de `scripts/export2d-corpus.ts`:
marginile fiecărei note, din glifele fontului citite cu fontTools, pe hârtie. Otrăvurile: `test/otravuri/10.4z8.py`, 11 / 11.

## Mărimea

Totul în bucata cotelor, adusă la cerere. Pornirea: 0. Totalul: ~+1,5 kB pentru §2, ~+1,5 kB pentru §1, ~+1 kB pentru §3,
~+0,2 kB pentru §4. Estimări, de măsurat la fiecare felie.
