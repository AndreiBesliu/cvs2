# Auditul cotelor (ADR 0330), 09.12.2026

- **Cererea:** owner-ul, prin sesiunea principală, pe 09.12: „ok, continua cu frezele si ce mai este la cote. dar la cote
  chiar vreau sa dezvoltam mai departe sistemul, vreau sa fie chiar mai util si mai user friendly”. Din ADR 0330 era făcut
  tot (10.4↑a–n-2), deci lucrul nou e o direcție, nu o listă de restanțe.
- **Baza:** `main` `41876bc4`, pe ramura `wip/10.4-cote-o`.
- **Metoda:** aplicația construită (`npm run build`), parcursă cu Playwright, în Chromium, din scripturi care rămân doar local
  (`.tmp/audit/`, ignorat).
  - **Unde:** 1280 × 720, în română și în engleză, cu fontul lat (Verdana / DejaVu Sans), și telefonul (390 × 844).
  - **Ce fluxuri:**
    - punerea fiecărui fel de cotă: Automată pe vârfuri, pe o latură și pe un cerc; orizontală, verticală, aliniată, lanțul,
      raza și diametrul, „Cotează selecția”;
    - editarea: alegerea, panoul, textul, toleranța, distanța liniei, tragerea cifrei, dublul clic pe cifră;
    - legătura la mutare, rotire, scalare și ștergere;
    - lista și ochiul, Setări › Cotele, Măsoară (și unghiurile);
    - exportul DXF cu cote;
    - anularea, Escape, tastele.
  - **Pentru fiecare flux:** câți pași cere, ce nu se găsește, ce nu se vede, unde greșește omul și ce mesaje lipsesc.
- **Comparația:** funcțională, cu practica din CAD și CAM (AutoCAD, Fusion, VCarve / Aspire, LibreCAD), fără interfață sau
  texte copiate.
- **Schița pentru owner** (capturile înainte și după, machetele propunerilor, întrebările): <https://claude.ai/artifact/4QsQefctsP53xjBKTNTttc>.

## Pe scurt

1. **Trei frecări clare, reparate în această felie** (10.4↑o, fără decizie), cu proba întâi, văzută căzând
   (`test/e2e/cote.frecari.spec.ts`):
   - bara plutitoare a selecției rămânea peste pânză în unealta Cote și fura clicurile (constatarea 1);
   - cipul Măsoară cădea sub sfat (constatarea 2);
   - în panoul cotei, etichetele erau acoperite de valori (constatarea 3).
2. **Cotele de azi sunt bune la desenat și la citit, dar nu lucrează pentru om.** O cotă arată o distanță, dar nu o poate
   schimba. Ca să pui o gaură la exact 30 mm de margine, faci socoteala în panoul formei: cota doar confirmă (constatarea 4).
   E cea mai mare diferență față de practica din CAD (Fusion, LibreCAD cu constrângeri, cota „condusă” din AutoCAD).
3. **Nimic nu ajută cât desenezi sau muți:** nicio distanță vie până la vecini sau la marginea foii (constatarea 5). Aspire
   și Fusion le arată; aici omul pune o cotă, o citește, o șterge.
4. **Mai multe cote nu se țin în ordine singure:** „Cotează selecția” dată de două ori pune cotele de două ori, una peste
   alta. Cotele vecine nu se aliniază și nu se depărtează (constatarea 6).
5. **Lipsesc felurile de atelier:** cotele de poziție față de origine (ordinate), cu „Cotează găurile”, și aria și
   perimetrul în Măsoară (constatările 7 și 8).

## Constatările, cele mai importante întâi

Costul e estimat în felii de ~½ zi. „Pornire” e cât ar adăuga la pornire: totul stă în bucata cotelor, adusă la cerere, deci
0 dacă nu se spune altfel.

### 1. Bara plutitoare a selecției fura clicurile în unealta Cote (reparată, 10.4↑o)

- **Ce se vede:** cu o formă aleasă, apeși D. Bara selecției (Duplică, Șterge, Proprietăți) rămâne sub formă, peste pânză.
  - Acoperă sfatul uneltei („Alege primul p…”, capturile 01, 04).
  - Un clic pus pe un punct de sub ea apasă butonul. În audit, o cotă în lanț pusă pe latura de jos a dreptunghiului a
    **duplicat cercul ales** (captura 17: o piesă în plus, cu „Duplică” focalizat), iar cota s-a pus pe jumătate.
- **Unde greșește omul:** fără să știe; duplicatul apare suprapus, iar lista spune „3 piese”.
- **Cauza:** bara se arată după selecție, oricare ar fi unealta (`src/app/App.tsx`, `src/canvas/Panza.tsx`). La fel la
  Dreptunghi, Linie și Text: proba E din audit a găsit bara vizibilă în toate.
- **Reparația:** cât e aleasă unealta Cote (`.strat-cote[data-fel]`), bara nu se arată (`src/app/cote.css`, ca la vederea 3D).
  La celelalte unelte de desen, frecarea rămâne: e a liniei desenului, nu a cotelor (spusă sesiunii principale).
- **Cost:** 0,1 felie. Pornirea: 0.

### 2. Cipul Măsoară cădea sub sfatul uneltei (reparată, 10.4↑o)

- **Ce se vede:** a doua apăsare, jos pe foaie, pune cipul sub cursor. Acolo e rândul sfatului, care îl acoperă. Se vede doar
  „Păstrează”, pe jumătate, nu și „116,619 mm · Δx 100 · Δy −60” (captura 30).
- **Reparația:** cipul ține deasupra fâșiei sfatului (`useInZona(ref, jos)`, `src/app/inZona.ts`; 48 px, din
  `top: zona.h − 44`).
- **Cost:** 0,1 felie. Pornirea: 0.

### 3. Etichetele panoului cotei, acoperite (reparată, 10.4↑o)

- **Ce se vede:** „Legătura” apare sub „Legată de formă”, iar „Textul” e ciuntit („Te[4× <>]”, captura 11).
- **Cauza:** grila rândului (`minmax(0, 1fr) auto`) strângea eticheta la zero când valoarea era lată.
- **Reparația:** în panoul cotei, eticheta își ține cuvântul (`max-content`), iar valoarea ia restul și se rupe pe rânduri
  (`src/app/stil.css`). Pe captura de după s-a mai văzut că și câmpul textului ieșea din panou cu 8 px: avea `width: 100%`
  în `content-box`, deci umplutura și marginea lui treceau peste rând. Acum e `border-box`.
- **Cost:** 0,1 felie.

### 4. O cotă nu poate schimba desenul (cota conducătoare)

- **Ce se vede:** dublul clic pe cifră nu face nimic (captura 13; focusul rămâne pe buton). „Scrisă ca” din panou e doar de
  citit, iar „Textul” schimbă doar ce scrie, nu desenul.
- **Fluxul de azi** pentru „gaura la 30 mm de margine”:
  1. alegi cercul;
  2. citești centrul în panou;
  3. socotești X = 20 + 30;
  4. scrii X;
  5. pui o cotă ca să verifici.

  Cinci pași și o socoteală, deci o greșeală posibilă la fiecare piesă.
- **Practica:** în CAD, cota poate fi „condusă”: scrii valoarea și se mișcă geometria (Fusion și LibreCAD, cu constrângeri;
  AutoCAD, cu constrângerile dimensionale). În CAM-ul de atelier (Aspire), se scrie poziția exactă în câmpuri.
- **Propunerea (ADR 0331 §1):** dublu clic pe cifră (sau „Schimbă valoarea” în panou), scrii valoarea, Enter. Se mută forma
  legată de capătul al doilea, cu tot cu piesa ei, cât să ajungă la valoarea scrisă; capătul întâi rămâne pe loc.
  - Pe o cotă cu ambele capete pe aceeași formă (lățimea), forma se întinde: o scalare pe axa cotei, ca la mânere.
  - Raza și diametrul schimbă cercul.
  - Un singur pas de anulare.
  - Refuzul are motiv: cota liberă, o formă cu mai multe instanțe (`piesa-impartita`), un arc pe care scalarea nu-l poate
    duce.
- **Cost:** 2–3 felii (mutarea și întinderea, apoi raza și diametrul, apoi unghiul). Fără schemă nouă: schimbă forma prin
  comenzile de azi (`document.transforma`, `document.forma`). Pornirea: 0.

### 5. Nicio distanță vie cât desenezi sau muți

- **Ce se vede:** la mutare, rotire sau desen, bara de jos arată doar cursorul. Distanța până la marginea foii sau la vecin se
  află punând o cotă sau cu Măsoară (două clicuri), apoi ștergând-o.
- **Practica:** Aspire arată, cât muți, distanțele din cutia formei până la marginile foii. Fusion arată cotele vii ale
  formei cât o desenezi.
- **Propunerea (ADR 0331 §2):** cât se trage o formă (mutare, mânere, desen), patru linii punctate scurte, cu cifra, de la
  cutia ei:
  - până la marginea foii, la stânga și jos;
  - până la cel mai apropiat vecin, pe fiecare axă.

  Doar desen pe pânză, fără nimic în document, cu comutatorul în Setări › Cotele.
- **Cost:** 1,5 felii. Pornirea: ~0,3 kB, dacă stratul trebuie să fie acolo înaintea primei trageri. Altfel stă în bucata
  editării, adusă la cerere.

### 6. Cotele multiple nu se țin în ordine

- **Ce se vede:**
  - „Cotează selecția” dată de două ori pune lățimea și înălțimea a doua oară, una peste alta (capturile 19, 20: din 4 cote,
    6).
  - Două cote vecine de pe aceeași latură își suprapun cifrele.
  - Lanțul pune cotele bine, dar o cotă pusă de mână lângă lanț nu se aliniază cu el.
- **Practica:** AutoCAD are spațierea și alinierea cotelor alese și ruperea liniilor care se taie. LibreCAD și Aspire pun
  liniile de bază la pas fix.
- **Propunerea (ADR 0331 §3):**
  - „Cotează selecția” sare cotele care există deja (aceleași capete și același fel).
  - „Aliniază cotele” și „Depărtează cotele”: pe cotele alese, aceeași distanță față de formă, respectiv pasul liniilor de
    bază.
  - Cifrele care s-ar suprapune se mută una lângă alta.
- **Cost:** 1,5 felii. Pornirea: 0.

### 7. Lipsesc cotele de poziție față de origine (ordinate)

- **Ce se vede:** pentru o placă cu găuri, fiecare gaură cere două cote (X și Y) din colț, adică ~6 clicuri pe gaură, iar
  liniile se încurcă.
- **Practica:** cota de poziție (ordinata) e uzuală pe desenele de atelier pentru CNC: un singur zero, apoi X sau Y la
  fiecare punct, fără linie de cotă. LibreCAD și AutoCAD o au.
- **Propunerea (ADR 0331 §4):**
  - felul nou „Poziție” în bara Cote: zero e originea foii sau un punct ales;
  - „Cotează găurile” în meniul de clic dreapta: X și Y ale centrului fiecărui cerc ales.

  Cere un fel nou de cotă în document: **v44** (v43 l-a luat linia frezelor), dat de sesiunea principală pe 09.12.
- **Cost:** 2 felii (modelul, desenul și exportul; apoi „Cotează găurile”). Pornirea: 0.

### 8. Măsoară nu știe aria și perimetrul

- **Ce se vede:** un clic în interiorul unei forme dă „0 mm · Δx 0 · Δy 0”. Măsoară măsoară doar între două puncte.
- **Practica:** VCarve / Aspire și Fusion dau aria și perimetrul unei forme alese (pentru material, timp și cost).
- **Propunerea (ADR 0331 §5):** la Măsoară, un clic în interiorul unei forme închise (sau pe conturul ei, cu Alt) arată aria,
  perimetrul și cutia, cu „Copiază”. Cu găurile scăzute, din regiunea par-impar (`src/geom/`).
- **Cost:** 0,5 felie. Pornirea: 0.

### 9. Felurile din bară sunt doar iconițe

- **Ce se vede:** zece iconițe, fără nume (capturile 01, la 1280 px, în ambele limbi). Numele vin doar din titlu, la hover;
  pe atingere nu există hover.
- **Propunerea (ADR 0331 §6):** numele felului ales scris lângă iconițe, ca la Atelier, cât încape. Bara de sus se probează
  la 1280 px cu fontul lat; dacă nu încape, numele stă pe rândul sfatului.
- **Cost:** 0,5 felie. Pornirea: 0.

### 10. Mărunte, fără decizie, de făcut la nevoie

*Făcute în felia 10.4↑p (09.12): linia trasă la 1 mm, sfatul și Shift + clic pe cadran, sfatul laturii după un vârf. Bifa
„alege cota nouă după punere” e o setare nouă, deci rămâne pentru ADR 0331.*

- **Distanța liniei după tragerea cifrei** iese cu zecimale lungi (29,216 mm, captura 14). Propunerea: lipită la 1 mm la
  tragere (cu Alt, liberă).
- **După punerea unei cote**, panoul rămâne pe forma aleasă. Ca s-o editezi, mai e un clic. În CAD e la fel; o bifă în
  Setări ar putea alege cota nouă.
- **La Automată, un clic pe cerc chiar pe cadran** ia cadranul (un punct numit bate cercul), deci dă o cotă liniară, nu
  diametrul. Sfatul spune „și un cerc”, fără să spună unde se dă clic. Propunerea: sfatul, la hover pe cadranul unui cerc:
  „Shift + clic: diametrul”, sau cercul să bată cadranul la Automată.
- **Rotită forma**, o cotă orizontală pusă pe două vârfuri arată proiecția (86,6 după 30°, captura 15). E corect pentru o
  orizontală, dar omul se așteaptă des la 100. Pe o latură, Automată dă aliniata, care rămâne 100. Propunerea: sfatul, la
  primul clic pe un vârf, să pomenească latura.
- **Pe telefon** (390 px), butonul Cote iese din ecran (x = 1 012 px). Pe telefon nu se lucrează la desen (ADR 0250 §7, din
  18.11), deci doar notat.
- **Exportul DXF**: bifa „Cu cotele (N)” e oprită implicit, și când foaia are cote. Implicitul vine din Setări › Cotele ›
  Exportul: e o alegere, nu o greșeală.

### Ce merge bine (neschimbat)

- Lipirea pe vârfuri și sfatul pas cu pas („Alege primul punct”, „Du linia de cotă unde vrei”), cu tastele în bara de jos.
- Legătura: la scalarea din panou, cota trece singură de la 100 la 150. Ștearsă forma, pleacă și cota, iar o singură
  anulare le întoarce pe amândouă.
- Săgețile ies singure în afară când nu încap (cota de 6 mm, captura 32).
- Setări › Cotele: 48 de setări în 12 grupuri, cu cota de probă vie.
- Exportul DXF cu cotele ca DIMENSION; anularea și Escape.

## Feliile propuse

| # | Felia | Ce | Cost | Decizie |
|---|---|---|---|---|
| 10.4↑o | Frecările (1–3) | bara selecției ascunsă în Cote, cipul Măsoară deasupra sfatului, etichetele panoului | 0,3 | nu (făcută) |
| 10.4↑p | Cota conducătoare, mutarea | dublu clic pe cifră: scrii valoarea, forma de la capătul al doilea se mută | 1 | ADR 0331 §1 |
| 10.4↑q | Cota conducătoare, întinderea, raza, diametrul | lățimea, raza și diametrul scrise schimbă forma | 1–2 | ADR 0331 §1 |
| 10.4↑r | Distanțele vii | cât se trage o formă: până la marginile foii și la vecini | 1,5 | ADR 0331 §2 |
| 10.4↑s | Ordinea cotelor | „Cotează selecția” fără dubluri; aliniază și depărtează; cifrele fără suprapuneri | 1,5 | ADR 0331 §3 |
| 10.4↑t | Cotele de poziție | felul „Poziție” (v44) și „Cotează găurile” | 2 | ADR 0331 §4 |
| 10.4↑u | Aria și perimetrul | Măsoară pe o formă | 0,5 | ADR 0331 §5 |
| 10.4↑v | Numele felurilor | felul ales scris în bară, cât încape | 0,5 | ADR 0331 §6 |

Stilurile (preseturile) cerute ca de judecat: **nu acum**. Setări › Cotele are deja totul, iar un preset cere un nume, o
listă și ștergerea lor, pentru un câștig mic la un atelier cu un singur stil. Se redeschide dacă owner-ul cere două stiluri în
același proiect (de pildă, unul pentru desenul de atelier și unul pentru client).

## Întrebările pentru owner

Sunt în ADR 0331, cu recomandarea în față.
