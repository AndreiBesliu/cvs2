# ADR 0051: Uneltele de desen prin tragere, cu lipirea

**Starea:** acceptat pe 20.10.2026, odată cu felia 6.B↑. Cererea owner-ului: „Da, fă acum uneltele de desen prin tragere (dreptunghi, cerc,
elipsă, linie, poligon), cu lipirea, fără agenți.” **Intră în:** etapa 6 („Editorul de vectori”), adusă în etapa 3, fără
mașină (6.B↑). **Continuă:** ADR 0050 (lipirea, modulul editării la cerere).

**Problema.** „Adaugă dreptunghi / cerc” pun o formă fixă (100 × 60 mm, R15) într-un colț; nu se poate desena o formă
unde și cât trebuie, nici o elipsă, o linie sau un poligon.

## Decizia

**1. Uneltele** stau în bara editării (ADR 0050 §5), la cerere: Selecție (V), Dreptunghi (R), Cerc (O), Elipsă (E), Linie
(L), Poligon (P, cu numărul de laturi 3…64, implicit 6). O unealtă rămâne aleasă după o formă (se desenează mai multe la
rând); Escape sau V întoarce la selecție. Butoanele „Adaugă dreptunghi / cerc” din bara de sus rămân cum erau (ADR 0052: din 20.10 stau doar în paleta de comenzi, iar uneltele trec în bara de sus).

**2. Gestul:** apăsat și tras pe pânză, cu previzualizarea conturului; la eliberare, forma intră în document printr-o
singură acțiune (`document.deseneaza`, un pas de anulare) și rămâne aleasă. O tragere sub 3 px nu face nimic. Fiecare
capăt al gestului se lipește ca un punct (ADR 0050 §2: ghidajele, foaia, celelalte forme, grila; Alt: liber), cu liniile
de aliniere arătate. Un capăt nelipit se rotunjește la 0,001 mm (pixelii mausului dau 60,000002661).
- Dreptunghiul și elipsa: din colț în colț (Shift: pătrat, cerc). Cercul și poligonul: din centru (raza = distanța;
  poligonul are primul vârf în direcția tragerii, Shift: unghiul în pași de 15°). Linia: din capăt în capăt (Shift: pași
  de 15°).

**3. Geometria rămâne exactă** (BRIEF §16.2): dreptunghiul e `dreptunghi`, cercul e `cerc`, elipsa e o cale închisă din
cubice cu aceeași funcție și toleranță ca importul SVG (`arcEliptic`, `TOLERANTA_IMPORT`; o elipsă cu razele egale e un
`cerc`), linia o cale deschisă, poligonul o cale închisă din linii. Operația implicită: a dreptunghiului pentru formele
închise, a liniilor deschise din import pentru linie (pe linie, `adancimeDeschise(grosime)`, o trecere; ADR 0037 §11).

**4. Ușa:** documentul de după trebuie să treacă de plafoane și de schemele documentului, cu judecata lor de ansamblu:
ce se desenează se și redeschide (migrările și arcele în lume ale ușii nu privesc o formă nouă; ușa întreagă importată
aici ar fi lipit schemele de ea într-o singură bucată la cerere). Pornirea primește doar cârligul gestului în pânză și acțiunea în registru (calculul ei vine la cerere).

## Probele

`test/unit/unelte-desen.test.ts` (fiecare unealtă, cu valori pe hârtie: colțurile, raza, Shift, unghiul, elipsa sub toleranță,
tragerea prea scurtă), `test/unit/actiuni.editare.test.ts` (acțiunea: un pas, ușa, plafonul, doar-citirea),
`test/e2e/editare.spec.ts` (fiecare unealtă pe pânză, lipirea de un ghidaj, Escape).

## Completarea din 30.11.2026: unealta Arc (felia 6.X↑)

Cererea owner-ului: „Si vreau si o unealta care sa faca arc de cerc.” Până acum, un arc se obținea doar pe ocolite: un cerc
tăiat, un colț rotunjit, un import.
- **Unealta Arc (A)** stă în bară, după Linie. **Nu se trage: se pune din trei clicuri**, ca să se vadă arcul înainte de
  ultimul. Fiecare punct se lipește ca la celelalte unelte (Alt inversează lipirea); `Backspace` scoate ultimul punct, `Esc`
  renunță la arcul început (unealta rămâne aleasă), iar un al treilea punct din care nu iese un arc lasă arcul început, pentru
  alt clic.
- **Două feluri**, alese din lista de lângă unealtă și ținute în browser (`cncvs2.arc-fel`):
  - **prin trei puncte** (implicit): un capăt, celălalt capăt, un punct de pe arc; cu Shift, semicercul de partea cursorului;
  - **din centru**: centrul, începutul (raza), sfârșitul. Arcul urmează mausul în jurul centrului, în sensul în care se mișcă:
    baleiajul se strânge din mișcare (diferența cea mai scurtă de unghi, adunată), deci trece de o jumătate de cerc fără să
    sară și scade când mausul se întoarce; se oprește la un cerc fără un grad (cercul întreg e al uneltei Cerc). Cu Shift,
    din 15° în 15°.
- **Geometria rămâne exactă** (BRIEF §16.2): arcul e o cale deschisă cu un segment-arc (`bulge` = tan(baleiaj / 4), pozitiv
  în sens trigonometric), cu originea piesei în primul capăt, ca linia și ca Pen-ul. **Peste 180°, calea are două arce egale**,
  pe același cerc: bulge-ul rămâne cel mult 1, iar cercul se regăsește bine din capete și la un arc aproape închis. Un arc prea
  mic (coarda și săgeata sub 3 px) sau cu raza peste plafonul documentului (aproape o dreaptă) nu se pune.
- **Operația implicită** e a liniilor deschise (pe linie, `adancimeDeschise(grosime)`, o trecere), ca la Linie; forma intră
  prin `document.deseneaza`, într-un pas de anulare, și trece de aceeași ușă.
- **Codul:** partea pură în `src/app/arcCalcul.ts` (`bulgePrinTrei`, `formaArc`, `formaArcTrei`, `arcDinCentru`,
  `baleiajUrmator`, `formaArcCentru`), gestul în `src/app/UnealtaArc.tsx`, montat de `Editare.tsx` cât unealta e aleasă (ca
  Pen-ul: ascultă pe `window`, la captură, și se oprește cât editorul nu e activ).
- **Alegerile făcute de sesiunea principală, la owner:** trei clicuri, nu o tragere; felul implicit „prin trei puncte”, cu
  „din centru” ca al doilea (alternativele: „început, sfârșit, rază” scrisă, ori arcul tangent la ultima linie, ca în Pen);
  tasta A; arcul rămâne o cale deschisă, nu o formă parametrică nouă (raza și unghiurile lui nu se editează în panou; se
  editează cu unealta Noduri, ca orice cale). O formă `arc` cu rază și unghiuri în panou ar cere o schemă nouă a documentului.
- **Proba:** `test/unit/arc.unealta.test.ts` (11 teste, pe hârtie: sfertul și trei sferturi de cerc în ambele sensuri, 400
  de arce la întâmplare regăsite din cele trei puncte, coliniarele, arcul mare din două arce pe același cerc, limitele, Shift,
  baleiajul strâns în ambele sensuri) și `test/e2e/arc.spec.ts` (trei probe în browser: tasta, clicurile, forma salvată,
  anularea, Shift, Backspace, Delete cu un arc ales, Esc, felul din centru cu trei sferturi de cerc, felul ținut după
  reîncărcare). Probele care numără uneltele barei știu și Arcul (`taste-unelte.spec.ts`, `atelier.spec.ts`,
  `manual.test.ts`: 124 de uși). Otrăvurile: `test/otravuri/6.X.py`, 33 / 33 (30 la prima rulare; una a arătat o pază de
  prisos, scoasă: coliniarele acoperă și două puncte în același loc; două, prinse după probe mai tari).
