# ADR 0346: Cabina rotitoare a macaralelor și cele patru decizii rămase deschise după macaraua pe șenile

**Starea:** acceptat pe 12.12.2026, cu recomandările liniei atelierului, la cuvântul owner-ului din sesiunea principală
(12.12, verificat în transcrierea ei): „Poti sa pornesti toate sesiunile eventual cu ce recomandari au ele”. Sesiunea
principală l-a dat mai departe liniei: „cele patru decizii deschise ale liniei se iau cu recomandările tale; scrie-le în ADR
sau în nota liniei, cu citatul; pornești felia următoare”. Felia 3.Yc a liniei atelierului (ramura
`wip/3.Xh-biblioteca-ui`), din intervalul 0340–0349.
**Continuă:** ADR 0345 (macaraua pe șenile, „Nu face”), ADR 0284 (partea B, placa turnantă din 3.Ck-1; partea D,
verificarea din 3.Cg; partea E, construcțiile gata) și ADR 0344 (construcția ca fișier).

## Contextul

După 3.Yb și 3.Yb-2, nota liniei avea deschise, la cuvântul owner-ului, patru lucruri, lăsate de ADR 0345 și de 3.Ch:
1. **pinionul de 14 dinți** (LEGO 42529) pe macaraua pe șenile (ADR 0345 §3: „cere șasiul mai înalt și altă macara”);
2. **cabina rotitoare**: placa turnantă din 3.Ck-1 sub macara;
3. **contactul fără prindere în verificare**: azi, o piesă care stă pe alta, fără nicio prindere făcută, „plutește” (3.Cg;
   ADR 0345 l-a pus la alternative, iar întrebarea din 3.Cg, „o piesă care stă pe alta fără prindere să fie «plutește»?”, n-a
   primit răspuns);
4. **o construcție gata salvată de om ca șablon**: construcțiile gata sunt ale motorului, din parametri; omul își poate
   dubla o construcție și o poate salva ca fișier (ADR 0344), dar n-o poate pune printre cele gata.

## Decizia (cu recomandările aplicate)

1. **Pinionul de 14 dinți: nu acum.** Pinionul de 14 are Ø ~54 față de ~39: șinele, axele și macaraua ar urca, iar lungimile
   la care șenila se închide fără joc ar fi altele (D multiplu de 24 rămâne, dar zalele și solul se schimbă). E o construcție
   aproape nouă, cu foarte puțin în plus față de pinionul de 10. Se redeschide dacă owner-ul o cere.
   *Alternativa:* un câmp „Pinioanele: 10 / 14 dinți” pe macaraua pe șenile, cu șasiul ridicat (o felie întreagă).
2. **Cabina rotitoare: acum, felia 3.Yc** (mai jos). Folosește doar piese care există (placa turnantă, cu prinderea pivotului
   din 3.Ck-1), nu schimbă nicio plasă și dă macaralei ce-i lipsea: se rotește.
   *Alternativa:* nu, ca la pinion.
3. **Contactul fără prindere: o stare nouă în verificare, „stă pe”, într-o felie a ei (3.Cg-2), după 3.Yc.** O piesă a cărei
   față de jos atinge fața de sus a alteia (pe o arie, nu pe o muchie sau un punct), fără nicio prindere, nu mai „plutește”:
   e „stă pe <piesa>”, cu un semn neutru, nu cu avertismentul; „plutește” rămâne pentru ce nu atinge nimic și nu e prins.
   Grupul („toate piesele se țin între ele”) rămâne al prinderilor: o piesă care doar stă pe alta nu e legată de ea.
   *Alternativa a:* rămâne ca azi („plutește”). *Alternativa b:* contactul ține grupul, ca o prindere (o piesă pusă peste
   alta s-ar socoti legată, ceea ce nu e adevărat la tipărit și la mutat).
4. **Șablonul omului: „Salvează ca șablon”, într-o felie a ei (3.Yd), după 3.Cg-2.** În „Modelul”, construcția aleasă intră în
   „Construcții gata”, într-un grup „Ale mele”, ținută în stocarea extensiei, în formatul fișierului din ADR 0344; „Fă
   construcția” o pune ca pe cele gata (o construcție nouă, cu numele următor), iar „Scoate din ale mele” o șterge. E o copie,
   nu o construcție din parametri: n-are câmpuri.
   *Alternativa:* nu (ajung „Dublează construcția” și fișierul).

## Cabina rotitoare (felia 3.Yc)

- **Câmpurile**, la „Braț de macara” și la „Macara pe șenile”: „Cabina” („Fixă”, implicit, sau „Pe placă turnantă”) și
  „Rotirea cabinei (°)”, un întreg 0–359, oprit cât cabina e fixă (își ține valoarea). În motor: `cabina` („fixa” sau
  „rotitoare”) și `rotire`; o cabină necunoscută rămâne fixă, cu un avertisment; o rotire din afară se duce în 0–359 (modulo
  360, rotunjită), cu un avertisment.
- **Piesele:** sub stâlp, placa turnantă de 2 × 2 (3.Ck-1): baza pe placă (prinsă pe știfturi), partea de sus pe pivotul ei
  (prinderea `stiftTechnic` a bazei, gaura de jos a părții de sus), rotită cu `rotire` în jurul axei în sus a pivotului, în
  sens invers acelor de ceasornic privit de sus (unghiul obișnuit al unei prinderi cu axa în sus); stâlpul, pe partea de sus.
  Pivotul brațului și vârful lui urcă cu cele două plăci ale plăcii turnante (6,4 mm); raza rămâne.
- **La „Braț de macara”**, baza stă în mijlocul plăcii 4 × 4 (știfturile 1…2, 1…2), iar stâlpul pe primul rând al părții de
  sus: la rotirea 0, macaraua e cea fixă, cu 6,4 mm mai sus.
- **La „Macara pe șenile”**, baza stă pe știfturile (1…2, W − 4…W − 3), deci pivotul plăcii turnante e la trei știfturi de
  marginea din spate, iar stâlpul pe al doilea rând al părții de sus: la rotirea 0, cu un rând (8 mm) mai spre mijloc decât
  cel fix. De ce: la pinioane, zala (38,4 mm, mai lungă decât îi lasă axul) trece peste marginea plăcii cu ~5 mm, la ~7,7 mm
  deasupra ei, iar stâlpul rotit ajunge la 11,3 mm de pivot. Cu pivotul la doi știfturi de margine, stâlpul rotit la 45° intra
  în zală (măsurat pe plase, verificarea din 3.Cg).
- **Pe șenile, stâlpul are cel puțin 3 cărămizi cu cabina rotitoare** (un avertisment, dacă s-a cerut mai puțin; în atelier,
  câmpul urcă la 3). De ce: cu brațul culcat și rotit peste o șenilă, cu stâlpul de 2 fulia intră 8,4 mm în zală; cu 3, cel mai
  de jos punct al grinzii, axului, fuliei și bucșei rămâne la 0,79 mm deasupra celui mai de sus punct al zalelor, deci brațul
  trece peste șenile la orice rotire. Rotirile din 90 în 90 nu prindeau ciocnirea (o prindeau 240° și 255°).
- **Fără cabina rotitoare** (lipsă sau „fixa”), cele două construcții ies octet cu octet ca înainte (amprentele, în probă).
- **Ce iese pe hârtie:** cu cabina rotitoare, „…vârful brațului, la H mm înălțime și R mm de pivot. Cabina stă pe o placă
  turnantă, rotită cu r°.” (fără „în față” / „în spatele pivotului”: direcția depinde de rotire).

## Probele

- Unitare, `test/unit/trenulet.sabloane.cabina.test.ts` (7), scrise întâi (pe codul de dinainte cădeau cele care cer placa
  turnantă): amprentele construcțiilor fixe;
  piesele plăcii turnante și prinderile lor (baza pe placă, partea de sus pe pivot, cu `rotire`, stâlpul pe ea); pe plasă,
  gaura părții de sus pe axa pivotului; prima și ultima gaură a brațului, la rotirea 0 deasupra celor ale macaralei fixe (pe
  șenile, cu 8 mm spre mijloc) și cu 6,4 mm mai sus, iar la rotirea r rotite cu r în jurul pivotului, la aceeași înălțime;
  la 90°, vârful spre +y; verificarea (totul prins, nimic în altă piesă, un grup) din 45 în 45 de grade la valorile implicite
  și din 60 în 60 la marginile câmpurilor; brațul peste șenile (cel mai de jos punct al pieselor din vârf, peste cel mai de sus
  al zalelor); marginile și avertismentele.
- În browser, `trenulet.sabloane.spec.ts`: câmpurile, rotirea oprită și pornită, stâlpul care urcă la 3, ce iese pe hârtie,
  construcția pusă și verificată, cu rândurile ei; pasul cabinei din proba în engleză (`trenulet.spec.ts`).

## Ce nu face

- Nu schimbă nicio plasă și nicio prindere: placa turnantă e cea din 3.Ck-1.
- Nu rotește brațul în „Modelul”, după ce construcția a fost pusă: rotirea e a construcției gata (în model, partea de sus a
  plăcii turnante se poate roti ca orice piesă prinsă, cu „Rotește ↻”).
- Nu face pinionul de 14, contactul fără prindere sau șablonul omului (decizia, mai sus).

## Contactul fără prindere (felia 3.Cg-2)

Decizia 3, implementată (Easy 3Draw 18.71.0), cu cuvântul owner-ului din 12.12 („Poti sa pornesti toate sesiunile eventual cu
ce recomandari au ele”, spus în sesiunea principală și transmis liniei).

- **În motor**, `verificaModel` dă pentru fiecare piesă și `staPe`: piesele pe care stă fără prindere. A stă pe B când
  fețele lui A cu fața în jos (normala la cel mult ~0,8° de verticală, în lume) ating fețe ale lui B cu fața în sus, la cel
  mult 0,05 mm pe verticală (PE_MASA, ca la masă), pe o arie de cel puțin 1 mm² (ARIE_PE; aria comună a triunghiurilor, în
  planul mesei). O muchie, un colț sau un contact mai mic nu țin. Se socotește doar pentru piesele al căror grup nu stă jos
  și doar față de piesele vecine (cutiile lor se ating), din alt grup, în care nu intră.
- **Plutește** o piesă al cărei grup nu stă jos (masa sau, fără nimic pe ea, piesa cea mai de jos) și nici nu stă, din
  aproape în aproape, pe o piesă a unui grup care stă jos. O piesă care stă pe una care plutește plutește și ea (cu `staPe`
  spus). **Grupul rămâne al prinderilor:** `bucati` nu se schimbă, deci „stă pe” nu leagă piesele.
- **Două piese care intră una în alta nu stau una pe alta.** Precizare găsită la probă: plasele motorului sunt corpuri
  suprapuse, deci au și fețe dinăuntru, în lemn (tavanul golului unei plăci, vârful tuburilor unei cărămizi, amândouă la 8,6).
  O placă scufundată în cărămidă avea astfel o „față de jos” peste o „față de sus” a cărămizii; o pereche care se ciocnește e
  deci sărită (o față dinăuntru peste alta înseamnă lemn comun, deci ciocnire).
- **Ținerea de minte:** contactele judecate se țin în `memoPe` (al treilea argument), separat de ciocniri, după cheile celor
  două piese, așezarea uneia față de cealaltă și rotirea primei în lume (contactul ține de verticală).
- **În atelier:** rândul piesei alese spune „Stă pe X, fără prindere.” (un rând liniștit, ca „Prinsă de …”); o piesă care
  plutește stând pe piese care nu ajung la masă: „Plutește: stă pe piese care nu ajung la masă.”. În listă, semnul „stă pe
  alta” e neutru (fundalul panoului, textul slab, cu margine), după „intră în alta” și „plutește”; în vederea 3D n-are nici
  văl, nici contur. Rezumatul, fără probleme, spune și „O piesă stă pe alta, fără prindere.” / „N piese stau pe altele, fără
  prindere.”, înaintea bucăților. Textul de ajutor al vederii „Modelul” spune și starea nouă.
- **Cât costă:** un turn de 30 de cărămizi puse decalat pe vârful știfturilor, niciuna prinsă: prima verificare ~200 ms (cu
  ciocnirile de dinainte), a doua ~5 ms (din ținerea de minte).

### Probele (3.Cg-2)

- Unitare, `test/unit/trenulet.verificare.stape.test.ts` (8), scrise întâi (cădeau toate pe codul de dinainte): o cutie pe
  alta, ridicată cu 0,1, la 0,04, scufundată cu 0,03, ieșită peste margine; muchia, colțul, 0,25 mm² față de 1,21 mm²; turnul
  în ambele ordini, pe o piesă care plutește, pe două piese; grupul prins care stă jos prin piesa lui; cărămida pe vârful
  știfturilor, la o jumătate de știft (și ridicată cu 0,1); placa scufundată în cărămidă și cutia scufundată în masă; cutia
  culcată și răsturnată, tot modelul mutat și rotit; `memoPe`.
- În browser, `trenulet.verificare.spec.ts` (+2): cărămida pe vârful știfturilor (lista, semnul neutru, rândul, rezumatul,
  fără văl în 3D; ridicată, plutește; pusă la loc, stă; nimic în model); turnul de trei cu piesa de sus pe una care plutește,
  apoi coborâte, cu trei bucăți. Textul de ajutor, în română și în engleză (`trenulet.spec.ts`).

### Ce nu face (3.Cg-2)

- Nu judecă stabilitatea (centrul de greutate, o piesă care ar cădea de pe muchia alteia): „stă pe” e doar contactul. Din
  3.Cg-3, ADR 0347 o judecă: „ar cădea”.
- Nu spune „stă pe” pentru piesele unui grup care stă jos (n-au nevoie): o piesă prinsă de bază nu primește rândul.

## Construcțiile tale printre cele gata (felia 3.Yd)

Decizia 4, implementată (Easy 3Draw 18.72.0), cu același cuvânt al owner-ului din 12.12.

- **În motor**, regulile șabloanelor, fără stocare: `sablonNou(lista, nume, piese, idNou)` face din construcția aleasă un
  șablon nou, la capătul listei (o listă nouă), cu fișierul din ADR 0344 (`constructieInFisier`) și primul nume liber printre
  ale șabloanelor; refuzul spune de ce: fără nume, fără piese, peste 24 de șabloane (`SABLOANE_MAX`) sau peste 2 MB cu toatele
  (`SABLOANE_OCTETI_MAX`). `curataSabloane(x, idNou)` citește ce era în stocare: doar intrările cu fișierul text, nevid, cel
  mult cât un fișier de construcție, în ordine; un id lipsă, dublat sau prea lung primește unul nou, iar numele, primul liber;
  de la primul care nu mai încape (24, 2 MB), restul rămân afară. Fișierul nu se citește la pornire: un șablon dintr-o
  versiune mai nouă rămâne în listă, iar „Fă construcția” spune de ce nu se face.
- **În atelier**, „Salvează ca șablon” (sub construcțiile din „Modelul”, oprit cât construcția n-are piese) pune construcția
  aleasă în „Construcții gata”, în grupul „Ale mele” al listei „Felul”. Ales, un șablon n-are câmpuri: rândul de dedesubt
  spune „O construcție a ta, cu N piese: se face cum ai salvat-o, fără câmpuri.”. „Fă construcția” îl pune ca pe cele gata (o
  construcție nouă, după cele de acum, cu numele șablonului sau, luat, cu următorul), iar „Scoate din ale mele” îl șterge,
  după „Sigur?” („Da, scoate”); construcțiile făcute din el rămân. Un șablon care nu se poate face (o versiune mai nouă, o
  piesă necunoscută) are „Fă construcția” oprit și motivul fișierului, ca la „Deschide un fișier…”.
- **Stocarea:** în `localStorage` (`atelier.sabloane.v1`, `{ v: 1, sabloane }`) și în baza extensiei (`atelier/sabloane`),
  scrisă amânat (ca restul atelierului); la pornire, întâi cea locală, apoi cea din bază, fiecare trecută prin
  `curataSabloane`. Nimic din aplicație: doar pachetul extensiei.

### Probele (3.Yd)

- Unitare, `test/unit/trenulet.sabloane.mele.test.ts` (5), scrise întâi: șablonul are fișierul din ADR 0344 și se citește
  înapoi în aceleași piese; numele liber, cel gol refuzat, id-ul nou care nu ciocnește; fără piese, al 25-lea, trecerea de
  2 MB; stocarea stricată (intrări fără fișier, ids dublate sau prea lungi, nume lipsă, un fișier prea lung sărit fără să
  oprească restul); cele 24 și cei 2 MB.
- În browser, `trenulet.sabloaneMele.spec.ts` (2): salvarea, grupul „Ale mele”, „Fă construcția” (aceleași piese, numele
  următor), reîncărcarea, „Scoate din ale mele” cu „Sigur?”; un șablon dintr-o versiune mai nouă, cu „Fă construcția” oprit
  și motivul. Pasul în engleză, în `trenulet.spec.ts`.

### Ce nu face (3.Yd)

- Nu redenumește un șablon și nu-i schimbă ordinea (se scoate și se pune din nou). Le face felia 3.Yd-2, mai jos.
- Nu face un șablon cu câmpuri: e o copie a construcției, nu una din parametri.
- Nu-l trimite altcuiva: pentru asta e fișierul (ADR 0344).

## Redenumirea și ordinea șabloanelor (felia 3.Yd-2)

O completare a deciziei 4, fără decizie nouă (Easy 3Draw 18.74.0), la cuvântul owner-ului din 12.12, „mergem cu
recomandarile tale”, spus în sesiunea principală la propunerea liniei de după 3.Cg-3.

- **În motor**, două funcții pure, lângă `sablonNou`: `redenumesteSablon(lista, id, nume)` dă același șablon, pe același
  loc, cu numele curățat, primul liber printre ale celorlalte (al lui însuși nu contează: „POD” pentru „Pod” rămâne „POD”);
  id-ul și fișierul rămân; refuzul spune de ce: un nume gol (`nume`) sau un id care nu e în listă (`lipsa`).
  `mutaSablon(lista, id, pas)` dă lista cu șablonul mutat cu un loc mai sus (−1) sau mai jos (+1); la capăt sau lipsă,
  `null`. Lista primită nu se schimbă.
- **În atelier**, cu un șablon din „Ale mele” ales, lângă „Fă construcția”: **„Redenumește”** deschide sub rând câmpul
  „Numele”, cu numele de acum selectat; Enter sau „Gata” îl scrie (unul gol se refuză, cu mesajul „Un șablon are nevoie de
  un nume.”, iar câmpul rămâne deschis), iar Escape îl închide fără să schimbe nimic. **↑** și **↓** mută șablonul cu un loc
  în grup (oprite la capete); șablonul rămâne ales, iar focusul rămâne pe buton sau, la capăt, trece pe celălalt. Ordinea și
  numele se scriu în stocare, ca la „Salvează ca șablon”.
- **Fișierul șablonului nu se rescrie:** își păstrează numele cu care a fost salvat; „Fă construcția” ia numele din listă.

### Probele (3.Yd-2)

- Unitare, în `test/unit/trenulet.sabloane.mele.test.ts` (+4, scrise întâi și văzute căzând): redenumirea (același loc,
  lista primită neschimbată), numele liber printre celelalte și al lui însuși, refuzurile; mutarea în ambele sensuri, la
  capete și pe un id lipsă.
- În browser, `trenulet.sabloaneMele.spec.ts` (+1): trei șabloane, ↑ și ↓ cu butoanele oprite la capete și focusul,
  „Redenumește” cu numele selectat, Escape, numele gol, numele altuia („a 2”), reîncărcarea, „Fă construcția” cu numele
  nou; pasul în engleză, în `trenulet.spec.ts`.

## Pinioanele de 14 dinți (felia 3.Ye)

**Redeschisă** pe 14.12.2026, la cuvântul owner-ului „mergem cu recomandarile tale”, dat mai departe de sesiunea principală:
„Pinionul de 14 dinți la macaraua pe șenile: pornește-l acum, ca felie a ta, cu proba întâi. Easy 3Draw 18.77.0.” Decizia 1
de mai sus („nu acum”) devine alternativa ei: un câmp „Pinioanele: 10 / 14 dinți” pe macaraua pe șenile. Alegerile de mai
jos sunt ale liniei, cu recomandarea aplicată.

1. **Șasiul nu urcă.** Decizia 1 presupunea un șasiu mai înalt; nu trebuie. Șasiul stă tot pe axe, în găurile șinelor,
   iar totul urcă odată cu solul: R = 6 / sin(π / 14) = 26,96 față de 19,42, deci solul la 33,05 mm sub axe, față de 25,61
   (pivotul și vârful brațului, cu 7,44 mm mai sus). Pe lățime, nimic nu se schimbă: pinionul e tot la capătul axului, iar
   șenila de sus trece tot pe lângă placă. Verificarea din 3.Cg o spune pe toate lungimile, lățimile și macaralele încercate:
   nimic nu intră în altceva, nu plutește, nu cade și nu se răstoarnă. *Alternativa:* un șasiu ridicat (o cărămidă sub
   placă): mai multe piese, fără folos.
2. **Lungimile, 11, 14 sau 17 știfturi.** Șenila se închide tot fără joc la D multiplu de 24, cu n = 14 + D / 6 zale (26,
   30, 34). La 8 știfturi (D = 48), vârfurile a două pinioane de 14 s-ar atinge: cer axele la peste 2 · (R + 1) = 55,9 mm.
   O lungime de 8 cerută cu 14 dinți ia 11, cu un avertisment, iar în atelier lista nu mai arată 8. *Alternativa:* 20 de
   știfturi în plus (D = 144): o macara mai lungă decât placa de imprimare, fără cerere.
3. **Cu cabina rotitoare, stâlpul are cel puțin 4 cărămizi.** Șenila de sus urcă cu 7,55 mm, deci cu stâlpul de 3, brațul
   culcat și rotit ar intra în ea (fulia, cu 6,8 mm sub zale); cu 4, rămâne cu 2,8 mm deasupra. Un stâlp mai mic urcă la 4,
   cu un avertisment, iar în atelier stâlpul nu coboară sub 4. *Alternativa:* stâlpul de 3, cu un avertisment de ciocnire.
4. **Cu pinioanele de 10, construcția de dinainte, la octet.** Pinionul de 10 n-are `dinti` în definiție, iar cotele nu
   primesc nimic nou: amprentele din `trenulet.sabloane.cabina.test.ts` rămân. Atelierul citește dinții din piesele
   construcției.

### Implementarea (3.Ye)

- **Motorul**, ramura „senile” din `constructieGata`: `dinti` din valori (10 sau 14; altceva, cel mai apropiat, cu un
  avertisment; un text care nu e număr, 10, fără avertisment, ca la lungime), lista lungimilor după el, pinionul cu
  `dinti: 14` doar pe 14, `pinionSenilaCote(dinti)` pentru raza, faza scobiturilor și îndoirile zalelor. `valoriMacara`
  primește dinții (0 la „Braț de macara”), cu marginea stâlpului: 2, 3 pe șenile cu cabina rotitoare, 4 pe 14 cu ea.
- **Atelierul:** câmpul „Pinioanele” (`dinti`, primul, înaintea lungimii), lista lungimilor fără 8 pe 14 (`alegeriGata`),
  marginea stâlpului (`margineGata`), editorul refăcut la schimbarea pinioanelor, ca la cabină (lungimea 8 trece la 11,
  stâlpul urcă la marginea nouă), textul cu dinții din piese („pe pinioane de 14 dinți”). Easy 3Draw 18.77.0.

### Probele (3.Ye)

- Unitare, scrise întâi și văzute căzând: în `trenulet.sabloane.senile.test.ts`, proba de până acum a devenit
  `verificaSenile(…, z)` (totul prins, fără ciocniri, șenilele închise pe pinioane, bolțurile pe raza R sau pe ramurile
  drepte, cotele pe hârtie și pe plasă) și rulează și pe 14 (11 × 6, 11 × 6 culcată, 14 × 8, 17 × 10); 52 de zale la
  11 × 6, restul pieselor ca pe 10; pivotul urcă exact cu solul; 10 cerut sau lipsă, la octet; 6, 11, 13, 40 duși la 10 sau 14,
  cu avertisment; lungimile 8, 9, 12, 13, 20 la 14 dinți, cu avertismentul lor. În `trenulet.sabloane.cabina.test.ts`, 14 cu
  cabina rotitoare la șase rotiri; brațul peste șenile la stâlpul de 4 și martorul (cu o cărămidă mai puțin, brațul culcat
  ar intra în șenile, și la 10 cu stâlpul de 3); stâlpul de 2 și 3 urcă la 4.
- În browser, `trenulet.sabloane.spec.ts` (+1): câmpul, lungimea 8 care trece la 11, lista fără 8, stâlpul care urcă la 4 și
  nu coboară sub el, textul pe hârtie (26 de zale, pivotul la 74,6, vârful la 119,9; 74 de piese), „Fă construcția”
  verificată, cu tabelul pieselor; înapoi la 10, lista întreagă. În engleză, eticheta și textul, în `trenulet.spec.ts`.
- Otrăvurile `3.Ye.py`: 20 / 20 (11 în motor, 7 în atelier, 2 în engleză), plus martorul, scăpat. M07 (pinionul de 10 cu
  `dinti` scris) a scăpat întâi: proba „la octet” compara construcția de 10 cu ea însăși, iar amprentele care l-ar fi
  prins stau în proba cabinei; prinsă după proba că pinionul de 10 n-are `dinti` și că cotele n-au nimic nou. 6 ancore
  din `3.Yb.py` (M02, M04, A02, N02) și `3.Yc.py` (A03, A06), rămase VOID pe liniile schimbate, mutate pe codul nou și
  rulate din nou: prinse.

### Ce nu face (3.Ye)

- Pinioane amestecate (10 în față, 14 în spate): șenila n-ar mai sta pe ramuri paralele cu placa.
- Placa de întindere (3.Cp) pe macara: lungimile rămân cele la care șenila se închide fără joc.
