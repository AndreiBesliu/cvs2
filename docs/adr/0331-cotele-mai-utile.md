# ADR 0331: Cotele mai utile (cota conducătoare, distanțele vii, ordinea, pozițiile, aria)

**Starea:** acceptat pe 09.12.2026 de owner, cu recomandările („mergem cu recomandarile”: 1a, 2a, 3a, 4a, 5a). Propus pe
09.12.2026, în linia cotelor (ramura `wip/10.4-cote-o`, din `main` `41876bc4`; ADR-urile 0331–0339,
canalul `cote`), după auditul din aceeași zi (`docs/linii/audit-cote.md`).
- **Cererea:** a owner-ului, prin sesiunea principală: „dar la cote chiar vreau sa dezvoltam mai departe sistemul, vreau sa
  fie chiar mai util si mai user friendly”.
- **Completează:** ADR 0330 (cotele pe desen, legate de formă, pe foaie, fără să ajungă în program), 0052 și 0240
  (mânerele, ancora, scalarea pe o axă), 0053 (forma parametrică editată din panou), 0050 și 0055 (lipirea).
- **Schița**, cu capturile și întrebările: <https://claude.ai/artifact/4QsQefctsP53xjBKTNTttc>.
- **Codul:** frecările fără decizie sunt deja în felia 10.4↑o (audit, constatările 1–3). Restul pornește la răspunsurile de
  mai jos.

## Ce e azi

Cotele se pun bine:
- lipite de vârfuri, mijloace, centre și cadrane;
- legate de formă, deci urmează mutarea, scalarea și ștergerea;
- cu sfatul pas cu pas și cu tastele în bara de jos;
- cu 48 de setări în Setări › Cotele.

Dar o cotă doar arată. Nu schimbă desenul, nu ajută cât desenezi, iar mai multe cote nu se țin în ordine singure. Auditul
le măsoară pe fiecare.

## Decizia propusă

### §1. Cota conducătoare

Dublu clic pe cifra unei cote legate (sau „Schimbă valoarea…” în panoul cotei) deschide un câmp peste cifră, cu valoarea
exactă. Scrii valoarea și apeși Enter; Escape renunță.

- **Liniară sau aliniată, cu capetele pe forme diferite:** forma (piesa) legată de capătul al doilea se mută de-a lungul
  axei cotei, cât să ajungă la valoarea scrisă. Capătul întâi rămâne pe loc. Mutarea trece prin `document.transforma`
  (aceeași comandă ca săgețile), într-un singur pas de anulare.
- **Cu ambele capete pe aceeași formă (o lățime):** forma se întinde pe axa cotei, ca la un mâner, cu capătul întâi fix
  (ancora). Trece prin scalarea de azi, cu refuzurile ei: arcele pe o axă (ADR 0240), o piesă cu mai multe instanțe
  (`piesa-impartita`).
- **Raza și diametrul:** cercul (forma parametrică, ADR 0053) primește raza nouă, cu centrul pe loc. Pe un arc dintr-o cale,
  refuzul spune de ce.
- **Unghiul:** mai târziu (rotirea în jurul vârfului), după primele două. Făcut în felia 10.4↑z-9 (mai jos).
- **Refuzurile au motiv, în câmp:** cota liberă, o valoare ≤ 0, o formă blocată sau doar de citit. Valoarea se scrie în
  unitatea cotelor (mm sau inch); inch în fracții se citește și ca zecimal.
- **Cotele nu devin constrângeri ținute:** după Enter, cota rămâne o cotă obișnuită, legată. Nu ține desenul la valoare
  când altceva îl mută (un sistem de constrângeri ar cere schemă nouă, un rezolvitor și reguli de conflict; nu în v1).

### §2. Distanțele vii

Cât se trage o formă (mutare, mâner, desen nou), pe pânză apar cel mult patru linii scurte, punctate, cu cifra, de la cutia
ei:
- până la marginea foii, în stânga și jos (unde stă originea);
- până la cel mai apropiat vecin, pe X și pe Y, doar dacă e mai aproape de 50 mm pe ecran (setare).

Nu intră nimic în document. Comutatorul și pragul stau în Setări › Cotele › „Cât desenezi” (pornit implicit). Cifrele au
stilul cotelor de pe pânză (12 px). Stratul vine cu bucata editării, nu în pornire.

### §3. Ordinea cotelor

- **„Cotează selecția”** sare cotele care există deja: aceleași capete legate și același fel.
- **„Aliniază cotele”** (meniul de clic dreapta, cu cel puțin două cote alese): aceeași distanță a liniei față de formă, cea
  a primei alese.
- **„Depărtează cotele”:** pe cotele paralele alese, liniile la pasul liniilor de bază (două înălțimi de cifră), de la formă
  în afară.
- **Cifrele care s-ar suprapune** pe pânză (aceeași foaie, cutiile cifrelor se ating) se mută pe linia lor, una lângă
  alta, doar în desen. În export, la fel.

### §4. Cotele de poziție (ordinate) și „Cotează găurile”

Felul nou „Poziție” (`fel: 'pozitie'`): un punct legat, axa (X sau Y) și zero, care e originea foii (implicit) sau un punct
ales al foii. Zero-ul ales e **al doilea punct al cotei** (`puncte: [punct, zero]`), nu un câmp separat: se leagă de o formă
ca orice ancoră și urmează forma la fel; fără al doilea punct, zero e originea foii (răspunsul 4a). Se desenează ca o linie de extensie cu cifra la capăt, fără linie de cotă. În DXF iese ca DIMENSION ordinate
(felul 6), ca linii și cifre în celelalte.

„Cotează găurile”, în meniul de clic dreapta, pe cercurile alese: X și Y ale fiecărui centru, cu liniile la pas, fără
suprapuneri (§3).

Cere schemă nouă (felul în `Cota`): **v46** (v43 l-a luat linia frezelor, ADR 0394; v44 zonele modelelor, v45 podeaua reliefului; numărul
dat de sesiunea principală pe 15.12, după regula „felia gata prima ia numărul mai mic”; pe 09.12 fusese v44). Oracolul documentului, corpusul de aur și
oracolul Python al exportului primesc felul nou.

### §5. Aria și perimetrul în Măsoară

La Măsoară, un clic în interiorul unei forme închise arată aria (cu găurile scăzute, din regiunea par-impar), perimetrul și
cutia, cu „Copiază”. Pe o cale deschisă, lungimea.

### §6. Numele felului în bară

Lângă iconițele felurilor, numele felului ales, cât încape la 1280 px cu fontul lat, în ambele limbi. Altfel numele stă la
începutul sfatului („Orizontală: alege primul punct”).

### Ce nu intră

- **Constrângerile ținute** (o cotă care ține desenul la valoare oricând): §1 e o mutare o dată, nu o regulă ținută.
- **Stilurile cu nume (preseturi):** Setări › Cotele are deja totul. Se redeschide la două stiluri în același proiect.
- **Cotele în 3D** și **cotele unui relief.**

## Întrebările, cu recomandarea în față

1. **Cota conducătoare (§1): ce se mișcă la valoarea scrisă?**
   - **a (recomandat):** forma de la capătul al doilea (cel pus al doilea), cu piesa ei. Pe aceeași formă, ea se întinde.
   - b: omul alege de fiecare dată, cu două butoane („mută stânga” / „mută dreapta”).
   - c: forma aleasă înainte se mișcă; fără formă aleasă, refuzul.
2. **Ordinea feliilor:**
   - **a (recomandat):** §1 (cota conducătoare), §2 (distanțele vii), §3 (ordinea), §5 (aria), §6 (numele), apoi §4 (pozițiile, cu v44).
   - b: întâi §4 (pozițiile și „Cotează găurile”), cele mai utile pentru plăci cu găuri.
   - c: întâi §2 (distanțele vii), cele mai simțite la fiecare mutare.
3. **Distanțele vii (§2): pornite implicit?**
   - **a (recomandat):** da, cu comutatorul în Setări.
   - b: oprite, pornite doar cu o tastă ținută (de pildă, Alt cât tragi).
4. **Cotele de poziție (§4): zero?**
   - **a (recomandat):** originea foii (colțul stânga-jos, ca în program), cu un punct ales la cerere.
   - b: mereu un punct ales, pus de om la prima cotă de poziție.
5. **Cifrele care s-ar suprapune (§3):** se mută singure, pe pânză și în export?
   - **a (recomandat):** da, pe pânză și în export.
   - b: doar pe pânză; în export, cum sunt.
   - c: niciodată singure; doar „Depărtează cotele”, la cerere.

## Mărimea

Totul stă în bucata cotelor, adusă la cerere. §2 în bucata editării: pornirea, ~0. Totalul: ~+3 kB pentru §1, ~+2 kB
pentru §2, ~+1,5 kB pentru §3, ~+2 kB pentru §4, ~+0,5 kB pentru §5. Estimări, de măsurat la fiecare felie.

## Felia 10.4↑o (09.12): frecările găsite de audit

Fără decizie, cu proba întâi, văzută căzând (`test/e2e/cote.frecari.spec.ts`):

- **Bara selecției ascunsă în unealta Cote** (`src/app/cote.css`): un clic pus pe un punct de sub ea apăsa „Duplică”.
- **Cipul Măsoară deasupra sfatului** (`useInZona(ref, jos)`, `src/app/inZona.ts`; 48 px în `src/app/Cote.tsx`).
- **Etichetele panoului cotei ținute** (`.prop-cota .prop-rand`, `src/app/stil.css`), iar câmpul textului nu mai iese din
  panou (`border-box`).

Otrăvurile sunt în `test/otravuri/10.4o.py`, 7 / 7. Documentul nu se schimbă (v42), nimic nu ajunge pe server, iar pornirea
rămâne neatinsă (CSS-ul cotelor e în bucata lor; `inZona.ts` și `stil.css` cu câțiva octeți).

## Felia 10.4↑r (09.12): cota conducătoare (§1)

Prima felie după acceptare (ordinea 2a): §1, fără unghi. Calculul e pur, în `src/model/coteConducere.ts`:

- `conducere(cota, puncte, v, lume)` spune ce se schimbă: `muta` (instanța capătului al doilea, pe axa cotei: orizontala pe
  X, verticala pe Y, aliniata pe direcția ei), `transforma` (scalarea instanței, din capătul întâi; aliniata doar pe o axă
  a foii, altfel `oblica`; raza și diametrul doar pe un cerc singur în instanța lui, cu centrul ca ancoră), `nimic` (aceeași
  valoare) sau `refuz`, cu motivul: `fel` (unghiul, lungimea), `libera`, `dezlegata`, `valoare` (≤ 0), `zero`, `oblica`,
  `cerc`.
- „Aceeași formă” înseamnă aceeași instanță: două elemente ale aceleiași piese nu se pot depărta prin mutarea instanței.
- `valoareScrisa(text, unitate)` citește câmpul în unitatea cifrelor (virgula și punctul; în inch, și „1 1/2”, „1-1/2”,
  „3/4”; unitatea scrisă la capăt se sare).

În unealta Cote, dublul clic pe o cotă (sau „Schimbă valoarea…” din panoul ei) deschide câmpul peste cifră, cu valoarea
exactă; Enter aplică, Escape renunță (fără să dezaleagă cota), un refuz rămâne sub câmp. Din altă unealtă, dublul clic
alege cota, ca înainte. Mutarea trece prin `document.muta-instantele`, întinderea prin `document.transforma`, cu selecția
dată de cotă (`selectie` în contextul acțiunii), deci fiecare e un singur pas de anulare, cu refuzurile acțiunii (doar de
citit, plăcuțele, piesa pusă de mai multe ori).

Probele: `test/unit/cote.conducere.test.ts` (dus-întors: valoarea citită din documentul schimbat e cea scrisă, capătul
întâi pe loc; refuzurile; forma rotită) și `test/e2e/cote.conducere.spec.ts` (4). Otrăvurile: `test/otravuri/10.4r.py`, 13 / 13.
Documentul nu se schimbă (v42), nimic pe server; totul stă în bucata cotelor, plus câteva rânduri în editare și panou.

## Felia 10.4↑s (09.12): distanțele vii (§2), la mutare

Cât se trage selecția pe pânză, cel mult patru linii punctate, cu cifra lor: până la marginea foii în stânga și jos (pe
mijlocul cutiei) și până la cutia vecină cea mai apropiată pe X și pe Y, care se suprapune cu ea pe cealaltă axă, la cel mult
pragul din Setări (50 px pe ecran, împărțiți la scara vederii). O distanță zero nu se arată. Calculul e pur, în
`src/model/distanteVii.ts`; desenul, în `src/app/DistanteVii.tsx`, o bucată adusă la cerere cât e ceva ales (pornirea
neatinsă). Pânza dă deplasarea de acum stratului de deasupra (`suprapunere`, al patrulea argument), iar `App.tsx` o trece
editării.

Setările: `masurare.vii` (pornite implicit, răspunsul 3a) și `masurare.pragVii` (10–200 px, implicit 50), în grupul
Măsurarea, sub „Cât desenezi”; se țin cu celelalte setări ale cotelor (și în cont).

**Rămân pentru felia următoare (10.4↑s-2):** mânerele (scalarea) și desenul unei forme noi; acum, doar mutarea.

Probele: `test/unit/distanteVii.test.ts` (7, pe hârtie) și `test/e2e/cote.vii.spec.ts` (3). Otrăvurile: `test/otravuri/10.4s.py`, 11 / 11.

## Felia 10.4↑s-2 (09.12): distanțele vii la mânere și la desenul nou (§2)

Aceleași linii apar și cât se trage de un mâner al uneltei Transformare și cât se desenează o formă nouă. Componenta primește
acum cutia de acum, gata făcută; o alege `cutieVie` (`src/app/distanteViiCalcul.ts`, pură), în ordinea: desenul (cutia formei
desenate, fără nicio selecție: toate formele foii sunt vecini), mânerele (unirea cutiilor formelor alese din documentul
gestului, `docPreviz`), mutarea (cutia mutată, ca în 10.4↑s). La mânere se văd doar cu previzualizarea vie pornită (Setări ›
Pânza, implicit pornită): fără ea, editorul nu are forma de atunci. Desenul folosește minimul gestului (`MINIM_DESEN_PX`): la
apăsare, o formă de 0 × 0 ar fi stricat pagina (găsit de proba din browser, înaintea unirii).

Probele: `test/unit/distanteVii.cutie.test.ts` (5) și `test/e2e/cote.vii.spec.ts` (+2, 5 în total). Otrăvurile:
`test/otravuri/10.4s2.py`.

## Felia 10.4↑t (10.12): „Cotează selecția” sare cotele care există deja (§3, primul punct)

§3 se face în trei felii: 10.4↑t (acesta), apoi „Aliniază cotele” și „Depărtează cotele”, apoi cifrele care s-ar suprapune.
O cotă nouă a selecției nu se pune când pe foaie (sau printre cele puse în același pas) e deja una de același fel, cu
aceleași două capete, în orice ordine. Un capăt e același dacă e legat de același loc (felul și indicii lui) al aceluiași
element, cu același număr de segmente, sau dacă amândouă sunt libere, în același punct (la 1e-6 mm). Un capăt legat și unul
liber, în același punct, nu sunt același capăt: legătura schimbă ce face cota la mutare. Linia cotei nu contează. Dacă nimic
nu e nou, nu se scrie nimic, iar sfatul spune „Piesele alese au deja cotele lor.” (`editare.cote.motiv.selectie-cotata`).

Probele: `test/unit/cote.selectie.test.ts` (+2) și `test/e2e/cote.serie.spec.ts` (+1). Otrăvurile: `test/otravuri/10.4t.py`.

## Felia 10.4↑u (10.12): „Aliniază cotele” și „Depărtează cotele” (§3, al doilea și al treilea punct)

**Mai multe cote alese:** în unealta Cote, Shift + clic pe o cotă o adaugă la cele alese (sau o scoate); cea dintâi rămâne
`aleasa` din depozitul cotelor, celelalte stau în `alteAlese` (`src/ui/coteVedere.ts`, `comutaCota`); un clic simplu le
uită. Butoanele stau **în panoul cotei alese**, nu în meniul de clic dreapta, cât sunt alese cel puțin două (abatere de la
textul de mai sus: meniul de clic dreapta al pânzei e al formelor, iar panoul e unde se lucrează deja cu cota aleasă).

Calculul e pur (`src/model/coteOrdine.ts`), doar pe cotele liniare (orizontală, verticală, aliniată); celelalte alese rămân.
**Aliniază** dă fiecăreia `linie.d` a primei. **Depărtează** cere cote paralele; „în afară” e partea în care stă linia primei
față de punctele ei; cotele se ordonează după locul liniei pe normala comună (la egalitate, ordinea alegerii), cea mai
apropiată rămâne, iar fiecare următoare stă la pasul liniilor de bază (`2 × înălțimea cifrei`, pe ecran) după cea dinainte,
dar niciodată mai înăuntru decât capătul ei cel mai dinafară. Refuzurile: mai puțin de două cote liniare, ori neparalele.

Probele: `test/unit/cote.ordine.test.ts` (6, pe hârtie) și `test/e2e/cote.serie.spec.ts` (+1). Otrăvurile:
`test/otravuri/10.4u.py`.

## Felia 10.4↑v (10.12): cifrele care s-ar suprapune (§3, al patrulea punct; răspunsul 5a)

Pur, în `src/model/cifreSuprapuse.ts` (`mutariCifre`): în ordinea cotelor foii, cutia fiecărei cifre (lățimea
`latimeText`, înălțimea cifrei, cu un gol de 0,15 × înălțimea de jur împrejur) se pune lângă cele deja puse; o cifră a unei
cote liniare care s-ar suprapune peste una (axe separatoare, pe dreptunghiurile rotite) se mută pe linia ei, în sensul
citirii, cu pași de o jumătate de înălțime, întâi spre +, apoi spre −, cel mai puțin, cel mult jumătate din lungimea liniei
plus lățimea cifrei. Raza, diametrul, unghiul și lungimea nu se mută, dar țin locul pentru celelalte; una fără loc rămâne,
și ține locul. `desenCota` primește `mutare` (mm, în sensul citirii): cifra se mută, iar întreruperea liniei („în linie”) o
urmează. Pe pânză, după stilul de pe ecran; în export (și „Fă desen din cotă”), după stilul în mm: cutiile au alte mărimi,
deci mutările pot fi altele, fiecare după mărimea cifrelor ei. Fără suprapuneri, desenul de dinainte, octet cu octet:
corpusul exportului 2D iese identic.

Probele: `test/unit/cote.cifre.test.ts` (7), `test/unit/cote.export.test.ts` (+1), `test/e2e/cote.serie.spec.ts` (+1).
Otrăvurile: `test/otravuri/10.4v.py`. Cu ea, §3 e întreg.

## Felia 10.4↑w (10.12): numele felului, în fața sfatului (§6)

Varianta a doua a lui §6: bara uneltei nu mai are loc la 1280 px cu fontul lat (proba barei, `cote.bara.spec.ts`), deci
numele felului ales stă la începutul sfatului, „{nume}: {sfat}” (`editare.cote.sfat.cu-nume`, numele în
`editare.cote.nume.*`, aceleași ca în titlurile butoanelor). Un motiv (un refuz, „Între foi…”) se arată cum e.

Proba: `test/e2e/cote.serie.spec.ts` (+1). Otrăvurile: `test/otravuri/10.4w.py`.

## Felia 10.4↑x (10.12): aria și perimetrul în Măsoară (§5)

În Măsoară, un clic liber (fără nicio lipire, ori doar pe grilă; nu pe o latură sau o curbă; fără Alt), cu nicio măsură
începută, în interiorul unei forme închise arată aria regiunii ei (contururile închise ale piesei, citite par-impar: fiecare
cu semnul după câte alte contururi îl cuprind), perimetrul (suma tuturor contururilor închise, cu ale găurilor) și cutia, cu
„Copiază”. Dintre mai multe piese care cuprind punctul, cea cu aria cea mai mică. Pur în `src/model/masuraForma.ts`; aria
scrisă cu `scrieArie` (în pătratul unității cifrelor, cu unitatea mereu). **Alt** păstrează clicul liber ca prim punct al
unei măsuri. **Lungimea unei căi deschise nu intră aici:** un clic pe o cale începe deja o măsură din ea, iar lungimea o dă
„Cotează lungimea conturului” (felia 10.4↑e-2).

Probele: `test/unit/cote.arie.test.ts` (7, pe hârtie) și `test/e2e/cote.serie.spec.ts` (+1). Otrăvurile:
`test/otravuri/10.4x.py`, 9 / 9 (trei scăpate la prima rulare: piesele suprapuse, o cale deschisă în piesă,
contururile în altă ordine; prinse după probele întărite).

## Felia 10.4↑y (15.12): cotele de poziție și „Cotează găurile” (§4)

Pornită la cuvântul sesiunii principale din 15.12, după ce v43 a intrat în `main`, cu răspunsul 4a (zero-ul: originea foii,
un punct ales la cerere).

- **Felul `pozitie`** (`src/model/cote.ts`): 1 sau 2 puncte (punctul și, la cerere, zero-ul); valoarea e coordonata
  punctului pe axă față de zero, **cu semn** (un punct la stânga sau sub zero dă o cifră negativă). Ușa (`judecataCote.ts`)
  cere axa `x` sau `y` și, la cerere, cotul liniei (`linie.u`, mm pe axă) un număr finit în plafon.
- **Desenul** (`desenPozitie`, în `src/model/desenCota.ts`, lângă celelalte desene): liniile stau în `bucati`, nu în
  extensii, deci se desenează și cu extensiile oprite din setări (ele sunt toată cota) și se aleg cu clicul.
- **DXF:** DIMENSION ordinate (felul 6, subclasa `AcDbOrdinateDimension`), cu zero-ul (10), punctul (13) și capătul liniei
  (14); 64 la o poziție pe X; măsura, coordonata cu semn. În celelalte formate, linii și cifre.
- **Unealta Cote:** felul **Poziție**, după Unghi: un clic pe punct, apoi linia; cursorul mai sus sau mai jos decât punctul
  dă X (linia verticală), la stânga sau la dreapta, Y. **Shift + clic** pe un punct îl face zero-ul cotelor de poziție puse
  după aceea (o cruce în cerc pe pânză); Shift + clic din nou pe el te întoarce la originea foii. Zero-ul ales ține de
  unealtă, nu de proiect: la ieșirea din unealtă, înapoi la origine.
- **„Cotează găurile”**, în meniul de clic dreapta, după „Cotează selecția”: `coteGauri` pe instanțele alese, într-un pas de
  anulare; fără cercuri, refuzul „Nicio gaură rotundă…”; cu toate deja cotate, „Găurile alese au deja cotele lor de poziție”.
- Oracolul Python al exportului are al șaselea document (`cote-pozitie.dxf`, `.svg`), scris din descrierea corpusului.
- Otrăvurile: `test/otravuri/10.4y.py`, 29 / 29 (13 ale părții pure, 9 ale felului, 3 ale oracolului, 4 în browser).
- Mărimea: pornirea neschimbată (117,2 kB; cu ușa 123,7; cu Atelierul 124,2 / 125), totalul +1,5 kB (1 179,1 / 1 200).
- **Schema (v46)** se scrie abia după ce v44 și v45 sunt în `main`: migrarea v45 → v46 (doar numărul; un v45 cu o cotă de
  poziție e o ciocnire), oracolul documentului, corpusul de aur.


### Recenzia independentă (15.12) și reparațiile ei

Un recenzent separat a citit `09ceaf0b` (doar codul și diferența). Două lucruri importante, șase mărunțișuri:

- **Compatibilitatea cu v46** (important): ușa de pe `09ceaf0b` primește `pozitie` și sub v46, iar unealta scrie astfel de
  cote. Se rezolvă doar la pasul schemei: ușa recunoaște `pozitie` de la v46, iar un document mai vechi care o are deja e
  refuzat ca ciocnire, cu probele pe amândouă cazurile. De aceea felia nu intră în `main` înaintea lui v46.
- **O cotă de poziție putea dispărea** (important): `desenPozitie` întorcea null când |d| ≤ golul. Golul pânzei e fix în
  pixeli, deci la zoom mic (10 %) trece de 9 mm, iar o cotă cu d = 5 nu se mai vedea, nu se alegea și nu se exporta (la fel
  pe hârtie pentru d ≤ 1, la un dublu clic pe punct sau cu d = 0 din panou). Acum linia are cel puțin golul plus capătul, în
  sensul semnului (d = 0, ca pozitiv), ca la lungime.
- Zero-ul ales și cota începută se golesc și la schimbarea foii active (erau în coordonatele foii dinainte).
- Shift + clic pe zero îl scoate la toleranța clicului (6 px), nu doar exact pe același punct: un zero liber nu se mai putea
  scoate.
- Regula `cam-fara-cote` cuprinde toate modulele cotelor (`cote*`, `serieCote`, `cifreSuprapuse`), probată cu capcana pe
  fiecare.
- „Cotează găurile”: o singură cotă pe coordonată pe fiecare axă (o grilă 2 × 2 dă două cote X, nu patru cu liniile
  suprapuse); un cerc care cuprinde întreg alt cerc ales, cu alt centru (placa rotundă), se sare; o coordonată deja cotată
  față de originea foii nu se mai pune.
- Probele au și semnul în DXF: o cotă cu măsura negativă în proba unitară și în oracolul Python (al treilea caz al
  corpusului, `N`).
- Textele: „X-ul sau Y-ul lui” în sfat; manualul spune ce se întâmplă cu alt XY0 al exportului.

### Ce nu face

- **Măsura recalculată de alt program.** AutoCAD pare să arate cotele ordinate fără semn (neconfirmat aici). Textul cotei e
  scris în ea (cu semnul), deci desenul iese bun; un program care ignoră textul și refolosește măsura (codul 42) ar putea
  arăta valoarea pozitivă.

## Cota conducătoare pe unghi (felia 10.4↑z-9, 15.12)

Lăsată „mai târziu” în §1, pornită de sesiunea principală pe 15.12 („da, pornește 10.4↑z-9”), fără schemă nouă (documentul
rămâne v46) și fără să atingă programul (`cote.neatinse`).

- **Ce se rotește:** forma laturii a doua, adică instanța punctului al treilea al cotei (și al patrulea, la un unghi între
  două laturi, care trebuie să fie pe aceeași instanță), în jurul vârfului unghiului (punctul întâi, ori încrucișarea
  dreptelor la patru puncte). E regula cotei liniare: capătul pus al doilea se mișcă, întâiul rămâne. Prin
  `document.transforma` (`rotire`), un singur pas de anulare.
- **Refuzurile, cu motiv:** latura a doua pe forma laturii întâi (punctul al doilea, și vârful la patru puncte), ori cu
  capetele pe două forme (`aceeasi`: rotirea ar lua și latura întâi, sau nu se știe ce să se rotească); un punct liber
  (`libera`) sau dezlegat (`dezlegata`); laturi pe aceeași dreaptă (`zero`).
- **O piesă pusă de mai multe ori** nu cere „Desprinde-o întâi”: rotirea e a instanței (locul și rotirea ei), nu a piesei,
  deci celelalte instanțe rămân cum erau (proba o cere).
- **Unghiul scris:** în grade, strict între 0° și 180° (`unghi` altfel: la 0° și la 180° laturile ar fi pe aceeași
  dreaptă, deci unghiul n-ar mai avea vârf). Fără semn: unghiul cotei e cel arătat, între semidreptele alese (`s1`, `s2`);
  sensul de la latura întâi spre a doua (orar sau trigonometric) rămâne cel de dinainte, deci forma se rotește cât
  diferența, spre partea pe care stă. Se scrie zecimal („22,5”, cu „°” sau fără) sau în grade-minute-secunde („30°15'”,
  „30° 15' 20"”), oricare ar fi scrierea unghiurilor din Setări.
- **După rotire** cota rămâne legată, iar valoarea arătată e cea scrisă (proba citește unghiul din documentul rotit: la
  1e−9°, cu vârful pe loc la 1e−7 mm). Ca la celelalte, nu ține desenul la valoare după aceea.
- **Interfața:** „Schimbă valoarea…” din panou e activ și pe un unghi cu toate punctele legate; câmpul arată valoarea
  exactă în grade (șase zecimale).

## Cota conducătoare pe lungime (felia 10.4↑z-10, 15.12)

Ultima parte lăsată „mai târziu” în §1, pornită de sesiunea principală pe 15.12 („Pornește felia următoare din ADR 0331 cu
recomandarea ta”), fără schemă nouă (documentul rămâne v46) și fără program (`cote.neatinse`).

- **Ce se schimbă:** forma se scalează uniform (`document.transforma`, `scalare` cu sx = sy), cât latura cotată (dreaptă,
  arc sau cubică) sau conturul întreg să ajungă exact la valoare. Uniform, fiindcă o scalare uniformă înmulțește orice
  lungime cu același factor și păstrează felul fiecărei laturi (arcul rămâne arc); schimbarea unei singure laturi n-are o
  regulă unică (ce se întâmplă cu vecinele ei), deci nu se face.
- **Punctul fix:** la o latură, capătul ei întâi (vârful k al conturului), ca la cota liniară; la contur, centrul cutiei
  formei.
- **O piesă pusă de mai multe ori** se schimbă pentru toate instanțele ei, ca la întinderea mânerelor și a cotei liniare
  pe aceeași formă (scalarea e a piesei).
- **Refuzurile:** valoarea nu e un număr mai mare decât zero (`valoare`); cota liberă (`libera`) sau dezlegată
  (`dezlegata`: forma s-a dus sau are alt număr de laturi); o lungime zero (`zero`). Scalarea însăși își păstrează
  refuzurile (de pildă arcele care ar trece de 10 m).
- **Interfața:** „Schimbă valoarea…” și dublul clic merg și pe o cotă de lungime legată; câmpul e în unitatea cifrelor, ca
  la cotele liniare. Cu ea, toate felurile care măsoară ceva din formă pot conduce desenul; cota de poziție doar arată.

