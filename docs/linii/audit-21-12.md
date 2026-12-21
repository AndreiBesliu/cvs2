# Auditul din 21.12.2026: buguri și îmbunătățiri care nu sunt încă în plan

Commit-ul auditat: `a9d365a9` (`main`). Opt zone, fiecare cu un căutător și un verificator separat. Raportul ține doar ce verificatorul a confirmat. Pentru fiecare constatare s-a căutat întâi în ACOPERIRE, PLAN, BRIEF, fișele etapelor, ADR-uri, notele liniilor și „Decizii luate”: niciuna nu era deja acolo. Unde un document spune că problema e rezolvată și codul nu o rezolvă, constatarea e trecută ca bug.

## Pe scurt

- Sunt **51 de constatări confirmate, adică 45 după unirea dublurilor**. **10 pot face mașina să se miște greșit.**
- **Cel mai urgent:** în fereastra exportului, câmpul gol al turației arată „18.000”. Dacă omul scrie exact „18.000”, programul iese cu **S18 (axul practic oprit)**, iar freza coboară în lemn cu plonjarea obișnuită. Nimic nu oprește asta: aplicația nu are o turație minimă.
- **Senderul are găuri la gărzi:**
  - „Pornește” și „Continuă” merg și cât mașina e încă în jog. Antetul, G54 și M3 se pierd, deci programul poate tăia fără ax.
  - Consola trece pe lângă refuzurile butoanelor (G10, G92, G91) la barieră și în pauza după o eroare.
  - „Oprește” lasă o comandă din coadă să plece imediat după reset.
  - O linie străină „G0 Z30 M5 M0” nu trimite nimic din ea: nici retragerea, nici oprirea axului.
- **Palparea Z0 iese greșită** (mult mai adânc sau în aer) când controlerul raportează în inch (`$13=1`).
- **În CAM:** încrucișările împletite șterg pe tăcute urechile. Rampa sau zigzagul unui buzunar pe un inel aproape punct face sute de mii de ture pe loc, adică o plonjare lentă.
- **Fără mașină:**
  - munca se poate pierde la închiderea filei, fără nicio întrebare (de pildă după „Am pornit unul nou”);
  - un `.cvs2` cu un model mare se scrie, dar aplicația nu-l mai poate deschide;
  - fișiere de câțiva KB (font, PDF, DXF, WOFF, TIFF) pot îngheța sau prăbuși fila.
- Am reverificat eu cinci dintre cele mai grave (turația, palparea, încrucișările, Web Serial, pornirea în jog). Toate au ținut.

---

## Ce mișcă mașina

### 1. Turația scrisă „18.000” devine 18 rot/min în G-code
- **Severitate:** important.
- **Ce se întâmplă:**
  - În română, freza e „Scrisă de mână”. Câmpul gol al turației arată „18.000”, fiindcă româna desparte miile cu punct, iar rezumatul scrie „18.000 rot/min, 1.000 mm/min”.
  - Omul scrie ce vede. Cititorul numerelor ia punctul drept virgulă zecimală, deci turația devine 18 (un întreg „valid”) și avansul 1.
  - Exportul scrie `M3 S18`, iar plonjarea rămâne 300 mm/min. Freza aproape oprită intră în lemn și se poate rupe.
  - În engleză, „18,000” dă tot 18.
  - Comentariul din `numar.ts` promite că un separator de mii e „refuzat cu motiv”, dar codul nu face asta.
- **Unde:** `src/ui/FisaOperatie.tsx:411-427`, `src/ui/DialogExport.tsx:888`, `src/ui/numar.ts:6-11`, `src/ui/exportRand.ts:1578-1615`.
- **Ce propunem:**
  - valorile sugerate în câmpuri să apară fără gruparea miilor;
  - în română, cititorul să refuze forma „cifre.3 cifre”, cu un motiv;
  - o turație minimă (de pildă sub 1 000 rot/min: refuz sau confirmare), și în „Frezele mele”.
- **Efort:** mic (S).

### 2. Palparea Z0 e greșită cu raportarea în inch (`$13=1`)
- **Severitate:** important.
- **Ce se întâmplă:**
  - Cu `$13=1` (la FluidNC, `$Report/Inches`), GRBL raportează atingerea, G92 și TLO în inch.
  - Aplicația scade grosimea plăcii, în mm, din aceste valori și scrie Z0 în mm. Exemplu: o atingere la +10 mm (raportată 0,3937) dă Z0 = −19,606 în loc de −10. Programul taie cu 9,6 mm mai adânc.
  - Semnul greșelii depinde de poziție, deci poate tăia și în aer.
  - Afișajul poziției arată inch drept mm.
- **Unde:** `src/machine/proceduri.ts:192` (`zScris = z - p.grosime - decalajZ`). Nicăieri în `src` nu se citește `$13`.
- **Ce propunem:** la conectare se citește `$13` (sau `$Report/Inches`). Dacă raportarea e în inch, valorile se convertesc, sau palparea și zero-ul se refuză cu motivul. Proba se face pe emulator.
- **Efort:** mediu (M).

### 3. „Pornește” și „Continuă” merg cât mașina e încă în jog
- **Severitate:** important.
- **Ce se întâmplă:**
  - La schimbarea sculei, omul ridică freza cu un jog și apasă imediat Continuă (sau pornește un jog lung și apasă Pornește).
  - Cât ține jog-ul, GRBL refuză orice G-code (error:9). Se pierd antetul, G54, `M3 S18000` și chiar `G1 Z-3`.
  - După „Reia”, programul continuă de la prima linie netrimisă: fără ax și fără WCS.
- **Unde:** `src/machine/flux.ts:116-120` (`refuzStart` se uită doar la fază) și `:218-223`; butoanele din `src/app/PanouMasina.tsx:443-446` nu citesc starea raportată.
- **Ce propunem:** pornirea, continuarea și reluarea să ceară un raport Idle proaspăt, ca procedurile (ADR 0082 §3). Butoanele stau oprite, cu motivul „mașina încă se mișcă”.
- **Efort:** mic (S).

### 4. O linie străină „G0 Z30 M5 M0” nu pleacă deloc, iar fluxul crede axul oprit
- **Severitate:** important.
- **Ce se întâmplă:**
  - Când o linie din fișier are M0 alături de alte cuvinte, senderul o tratează întreagă ca barieră. Nu pleacă nici retragerea la Z30, nici M5.
  - Freza rămâne în lemn, cu axul pornit, dar fluxul îl socotește oprit. Jog-ul și palparea sunt permise, cu freza învârtindu-se.
  - După Continuă, tăierea merge mai departe fără retragere.
- **Unde:** `src/machine/program.ts:46-50` (`bariereLinie`), `src/machine/flux.ts:153` (`ax: g.m6 ? 'de-oprit' : 'oprit'`).
- **Ce propunem:** la un program din fișier, o linie cu M0 sau M1 și alte cuvinte se refuză cu linia ei (ca la M6 străin), sau restul liniei se trimite înaintea barierei. La un M0 străin, axul nu mai e socotit oprit: se trimite M5, sau se verifică turația raportată.
- **Efort:** mic (S).

### 5. Consola trece pe lângă gărzile butoanelor
- **Severitate:** important.
- **Ce se întâmplă:**
  - (a) La barieră, butonul „Zero XY” e refuzat, fiindcă restul programului s-ar muta. Din consolă însă `G10 L20 P1 X0 Y0`, `G92` și `G91` trec.
  - (b) În pauza după o eroare, jog-ul e refuzat, dar consola primește `G91` și `G0 X-40`. După Reia, programul rulează în coordonate relative (în probă, X ajunge la 374 în loc de 39).
- **Unde:** `src/machine/flux.ts:296-300` și `:311-314`, `src/app/PanouMasina.tsx:533`.
- **Ce propunem:** cât lucrarea are un punct de reluare, consola primește doar citiri (`$G`, `$#`, `$$`) și ce permite judecata mișcării. Comenzile care schimbă coordonatele sau modul se refuză cu motivul butonului echivalent. La Reia după eroare, starea modală se retrimite.
- **Efort:** mediu (M).

### 6. „Oprește” nu golește coada comenzilor omului
- **Severitate:** important.
- **Ce se întâmplă:**
  - Un jog de 100 mm așteaptă în coadă (de pildă prin WiFi, sau după un `G4 P10` din consolă). Omul apasă Oprește.
  - În același pas pleacă Ctrl-X și, imediat după el, jog-ul din coadă. Dacă octeții ajung după ce GRBL și-a golit bufferul, mașina se mișcă după ce omul a cerut oprirea.
  - Rezultatul depinde de momentul exact, dar intenția omului e clară.
- **Unde:** `src/machine/flux.ts:225-228` și `:189-195` (`pierde` golește doar ce e deja trimis).
- **Ce propunem:** la Oprește (și la alarmă sau la un banner nou), comenzile din coadă primesc „pierdut”, ca la deconectare. Proba: după Oprește, nu pleacă nimic înaintea bannerului.
- **Efort:** mic (S).

### 7. Web Serial: o eroare de linie trecătoare închide sesiunea în mijlocul lucrării, iar portul rămâne blocat
- **Severitate:** important.
- **Ce se întâmplă:**
  - Pe USB-serial, interferențele axului pot da o eroare trecătoare (Buffer overrun, Framing, Break). După specificația Web Serial, citirea poate continua.
  - Codul n-are `catch` în bucla de citire, deci sesiunea trece pe „deconectat”. GRBL termină ce are în buffer și rămâne cu axul pornit.
  - Portul nu se închide, iar „Conectează” dă „The port is already open”. Din aplicație nu mai poți opri mașina până la reîncărcarea paginii.
- **Unde:** `src/machine/serial.ts:40-56`, `src/machine/sesiune.ts:312-315`.
- **Ce propunem:** un `catch` în buclă, care reia citirea la erorile trecătoare. Când transportul se închide singur, sesiunea închide portul. Proba se face cu un port fals.
- **Efort:** mic (S).

### 8. Încrucișările împletite șterg pe tăcute urechile
- **Severitate:** important.
- **Ce se întâmplă:**
  - Două cercuri care se taie, profil pe linie, prin foaie, cu 3 urechi. Fără încrucișări, urechile sunt la Z −14.
  - Cu încrucișări pe aceeași operație, urechile dispar din program, fără niciun avertisment. Fereastra exportului lasă combinația să fie aleasă.
  - În scenariul obișnuit piesele încă țin, prin bucățile netăiate de lângă încrucișări. La joc 0 și rampa 0,1 (valori permise), părți se desprind fără avertisment.
- **Unde:** `src/cam/job.ts:154-158` (refuzurile nu pomenesc urechile), `src/cam/job.ts:1626` (`traseuIncrucisari` nu primește urechile).
- **Ce propunem:** refuz cu motiv când o operație are și încrucișări, și urechi (ca la rampă). Proba cu cele două cercuri, plus otrava.
- **Efort:** mic (S).

### 9. Rampa sau zigzagul unui buzunar pe un inel aproape punct: zeci sau sute de mii de ture pe loc
- **Severitate:** important.
- **Ce se întâmplă:**
  - Coborârea se face pe inelul cel mai dinăuntru, oricât de mic ar fi el. La un cerc cu raza 12,401 (freza Ø6), inelul are ~0,001 mm.
  - Rampa de 344 mm se înfășoară pe el de ~10⁵ ori: 218 908 linii, 5,9 MB. Asta e de fapt o plonjare lentă pe loc, contrar scopului rampei (ADR 0076).
  - La raza 12,4001, programul trece de 2 000 000 de linii, iar postul refuză fără să spună cauza.
  - Chiar la raza 12,5, inelul are 0,1 mm.
- **Unde:** `src/cam/coborare.ts:57` și `:71`, `src/cam/buzunar.ts:259`.
- **Ce propunem:** rampa și zigzagul sar inelele cu perimetrul sub un prag (de pildă sub π·D) și coboară pe primul inel destul de mare, sau trec pe elice, cu avertisment. Plus o limită de ture, cu refuz pe înțeles.
- **Efort:** mediu (M).

### 10. O extensie poate înlocui programul verificat de om, iar „Pornește” îl rulează fără confirmare
- **Severitate:** important (azi serviciul e oprit pe live; e de reparat înainte să pornească acolo).
- **Ce se întâmplă:**
  - Omul deschide placa-1.nc în Mașina. O extensie cu permisiunea `masina` cheamă imediat `masina.incarca('placa-1.nc', altProgram)`.
  - Numele rămâne același; se schimbă doar numărul de linii, amprenta și un „de la <extensie>” mic.
  - Pornește din fereastră nu întreabă nimic.
- **Unde:** `src/app/masinaExtensii.ts:145-157`, `src/app/PanouMasina.tsx:214-217`.
- **Ce propunem:** peste un program încărcat de om, extensia cere confirmarea omului (sau primește un refuz cu cod). Primul Pornește după un program venit de la o extensie arată o confirmare cu numele extensiei și amprenta.
- **Efort:** mediu (M).

---

## Bugurile

### Senderul (fără mișcare greșită)

- **În Alarm, o citire din consolă (`$$`, `$#`) blochează „Deblochează”** (important). Citirile pleacă doar pe un raport Idle, care în Alarm nu vine niciodată, deci `$X` așteaptă în spatele lor. Nici Oprește nu golește coada. Mașina rămâne blocată până la reconectare.
  - **Unde:** `src/machine/flux.ts:290-293`.
  - **Propunem:** citirile pleacă și pe un raport Alarm proaspăt (cum le primește GRBL), iar `$X` nu mai așteaptă în spatele unei citiri.
  - **Efort:** S.

### Proiectele și salvarea

- **Munca nesalvată se pierde fără întrebare la închiderea sau reîncărcarea filei** (important).
  - Fila pornită în „Am pornit unul nou” (proiectul vechi stricat sau scris de o versiune mai nouă) nu salvează nimic, dar lasă omul să lucreze. La fel în „fără memorie”, „conflict” și după o salvare căzută.
  - Nu există niciun `beforeunload` pentru document. „Deschide” alt proiect și „Reîncarcă” din oferta de actualizare nu așteaptă și nu întreabă.
  - **Unde:** `src/app/App.tsx:963`, `:278`, `:1734`; `src/app/Proiectele.tsx:224-226`; `src/i18n/mesaje.ro.ts:138`.
  - **Propunem:** confirmarea browserului cât documentul nu e salvat. Mesajul „Am pornit unul nou” spune că nu se salvează nimic.
  - **Efort:** S.
- **Un `.cvs2` cu un model 3D mare se scrie, dar nu se mai deschide** (important). Un model de peste ~3,7 milioane de triunghiuri (plafonul importului e 5 milioane) face o intrare de peste 128 MB. „Salvează ca fișier…” o scrie, „Deschide un fișier…” răspunde „prea-mare”. Același dezacord apare la numărul de intrări și la mărimea totală.
  - **Unde:** `src/app/fisierCvs2.ts:24`, `src/model3d/retea.ts:11`, `src/io/scrieZip.ts:17,22`.
  - **Propunem:** limitele dintr-un singur loc, iar scrierea refuză din timp ce cititorul n-ar primi.
  - **Efort:** S.
- **Curățarea de la pornire, într-o altă filă, poate șterge un relief, un model sau o imagine pe care Ctrl+Z sau clipboardul le mai pot aduce înapoi** (minor; e dublura a două zone).
  - Fila care curăță socotește folosit doar documentul ei și versiunile păstrate. Stiva de anulare a altei file (500 de pași) și clipboardul ținut în browser nu intră la socoteală.
  - Comentariile din cod promit că „în timpul lucrului nu se șterge nimic”.
  - Se repară reimportând fișierul original.
  - **Unde:** `src/app/App.tsx:1009-1029`, `src/app/imaginiFoaie.ts:162-166`, `src/app/modelStocare.ts:95-99`, `src/app/reliefStocare.ts:199-202`, `src/app/clipboardTinut.ts`.
  - **Propunem:** curățarea se amână cât altă filă e deschisă pe un proiect, iar amprentele din clipboard se adaugă la cele folosite.
  - **Efort:** M.
- **Ușa primește documente pe care apoi nu le mai poate salva** (minor). Un câmp necunoscut cu `1e999` (devine Infinity) sau `rev` = 2⁵³−1, venite dintr-un fișier scris de alt program, trec de ușă. După aceea, fiecare salvare cade.
  - **Unde:** `src/model/usaCurenta.ts:67-70`, `src/model/jsonCanonic.ts:8`, `src/model/schemaDocument.ts:701`, `src/model/jurnal.ts:235`.
  - **Propunem:** ușa refuză numerele nefinite, oriunde ar fi, și pune lui `rev` un plafon care lasă loc lui +1.
  - **Efort:** S.
- **Ctrl+S și „Salvează în cont” scriu pe tăcute o copie fără resursele care lipsesc din browser** (minor). Fișierul bun de pe disc e acoperit cu unul fără model sau relief, iar bara spune „Salvat”.
  - **Unde:** `src/app/proiectLegat.ts:124-135`, `src/app/proiectCont.ts:50`.
  - **Propunem:** întrebare „Lipsesc N resurse”, sau resursele luate din fișierul legat.
  - **Efort:** S.

### Proiectele în cont (serverul)

- **Curățarea de noapte poate șterge un fișier pe care o salvare tocmai îl folosește** (important).
  - `incepe` verifică ce fișiere are contul înainte de tranzacție, iar contorul care oprește curățarea crește abia la capăt.
  - Un lot al curățării care cade între cele două momente șterge fișierul. Versiunea din cont îl numește în continuare, iar „Adu aici” cade pe alt calculator.
  - Cazul e rar: trebuie o salvare chiar în minutul curățării.
  - **Unde:** `functions/src/proiecte/actiuni.ts:180`, `:210`, `:310`; `functions/src/proiecte/curatare.ts:105-107`.
  - **Propunem:** contorul crește în prima tranzacție, înaintea verificării. `incheie` mai verifică o dată resursele numite.
  - **Efort:** S.
- **Două verificări ale serverului (urcarea unui fișier dintr-o singură parte, regula tichetelor) sunt mai largi decât spun ADR 0371 și ADR 0116** (minore, fără clienți încă). Detaliile, cu locul și reparația, stau în raportul local al sesiunii principale; reparațiile intră în felia 7.

### Extensiile și securitatea

- **Plafonul stocării extensiilor (16 MB, 1 000 de chei) nu ține la scrieri trimise deodată** (minor). 50 de scrieri simultane ajung la 200 MB și pot umple spațiul browserului în care stau și proiectele. ADR 0128 promite verificarea într-o singură tranzacție.
  - **Unde:** `src/extensii/stocare.ts:57-62`.
  - **Efort:** S.
- **Cadrul extensiei nu oprește WebRTC** (minor, măsurat în Edge 158). O extensie „fără rețea” poate trimite date spre un server străin printr-o cerere STUN/TURN. Directiva `webrtc 'block'` nu e recunoscută de Chromium. Contrazice ADR 0127 („fără rețea”).
  - **Unde:** `shared/cadruExtensie.ts:141`, `src/extensii/cadru.ts:118`.
  - **Propunem:** proba în e2e, apoi cel puțin limita spusă cinstit la instalare și în ADR; o reparație adevărată cere altă izolare.
  - **Efort:** S.

### CAM și PWA

- **Buzunarul unei incrustații cu pereți drepți ignoră pe tăcute urechile, rampa, intrările, colțurile și latura** (minor). Un buzunar obișnuit cu aceste câmpuri e refuzat. Programul nu se schimbă, iar câmpurile ajung acolo doar dintr-un document adus din afară.
  - **Unde:** `src/cam/job.ts:437`, `src/cam/incrustatieDreapta.ts:44`.
  - **Efort:** S.
- **După o actualizare acceptată într-o filă, celelalte file rămân pe codul vechi** (minor). Ele primesc textele noi ale modulelor încărcate după aceea; o cheie scoasă face traducerea să arunce. Promisiunea din ADR 0045 („până la clic”) nu ține cont de clicul dat în altă filă.
  - **Unde:** `src/sw.ts:38`, `src/pwa/inregistrare.ts:142-149`.
  - **Propunem:** fila care vede schimbarea fără să fi apăsat ea spune „versiunea s-a schimbat în altă filă: reîncarcă”.
  - **Efort:** M.

---

## Îmbunătățiri

- **Verificarea intrărilor (lead-in) crește pătratic cu numărul pieselor** (important). La 256 de piese, exportul trece de la 2,2 s la 28,6 s. Filtrul pe cutii există deja la degajări, dar nu și aici. Programul ar rămâne octet cu octet. `src/cam/job.ts:1491-1494`. Efort S.
- **Salvarea serializează tot documentul la fiecare apăsare de săgeată, iar coada nu sare documentele intermediare** (minor; reunește constatările a două zone). La 100 000 de noduri, ~180 ms pe salvare, deci câteva secunde de sacadare cu săgeata ținută. Propunem: coada scrie doar ultimul document, iar serializarea se ține minte pe obiect. `src/app/proiectLocal.ts:197-217`, `src/app/Editare.tsx:1336-1341`. Efort M.
- **Curățarea de la pornire citește de trei ori fiecare versiune a fiecărui proiect** (~2,6 s față de 0,9 s pe un proiect mare). Ajunge o singură trecere. `src/app/App.tsx:1021-1026`. Efort S.
- **Legarea capetelor la import e pătratică când multe capete cad în același punct.** O rozetă de 20 000 de linii ține 7,6 s. Ne putem opri la trei capete, fiindcă acolo e oricum un T. `src/io/dxf.ts:757-789`, `src/io/legareImport.ts:60`. Efort S.
- **Emulatorul GRBL nu anulează jog-ul la Pauză**, cum face GRBL real. Așa ascunde cazul de la „Ce mișcă mașina” nr. 3. `src/machine/emulator.ts:289-291`. Efort S.
- **„M6 la controler” și „Deschide în Mașina” nu se potrivesc.** Senderul nostru oprește M6 ca barieră, deci schimbătorul de pe controler nu rulează, deși antetul spune altceva. Propunem: ascundem butonul pentru această strategie, sau senderul trimite M6. `src/machine/program.ts:113-116`, `src/post/post.ts:474-477`. Efort S.
- **Bazinul cotelor reliefului nu oprește celelalte workere la prima cădere.** Ele lucrează în paralel cu calculul de rezervă. La câmpurile modelelor oprirea există deja. `src/jobs/bazinCam.ts:216-224`. Efort S.
- **Câmpul „poziția exactă” a ghidajului aruncă valoarea la ieșirea din câmp.** Celelalte câmpuri o aplică. `src/canvas/Rigle.tsx:268-288`. Efort S.
- **Refuzurile serverului ajung în română și în interfața în engleză.** Serverul ar trebui să trimită un cod, iar textul să-l aleagă aplicația. `src/app/Proiectele.tsx:37,44`, `src/app/PanouAbonament.tsx:98`. Efort M.

---

## Nesigure / de verificat

Cele cinci constatări reverificate de mine țin: turația „18.000” (citesteNumar primește „18.000”, iar placeholder-ul folosește gruparea), palparea (`zScris = z - grosime - decalajZ`, fără `$13` nicăieri), încrucișările (`traseuIncrucisari` fără urechi), Web Serial (bucla fără `catch`) și pornirea în jog (`refuzStart` se uită doar la fază). Rămân de lămurit câteva părți ale unor constatări confirmate:

- **Încrucișările și urechile:** în scenariul raportat (joc 0,5, rampa 10) piesele încă țin, prin bucățile din jurul încrucișărilor. Se desprind la joc 0 și rampa 0,1. Partea sigură e că urechile cerute dispar fără avertisment.
- **Pornirea în jog:** că „liniile rămase rulează imediat” depinde de momentul în care se termină jog-ul. Partea sigură: antetul, G54 și M3 primesc error:9.
- **Oprește și coada:** dacă jog-ul chiar se execută depinde de sincronizarea octeților. Partea sigură: comanda pleacă după Ctrl-X.
- **Web Serial cu cablul scos:** nedovedit în browser. Eroarea trecătoare a fost dovedită cu un port fals care urmează specificația.
- **PWA, altă filă:** căderea workerului CAM cu 404 nu e sigură (bucățile cu amprentă vin de obicei din memoria browserului). Partea sigură e cea cu textele modulelor.
- **Extensia care înlocuiește programul:** azi serviciul e oprit pe live; contează când pornește acolo.
- **Toate comportamentele GRBL** (error:9 în Jog, Hold care anulează jog-ul, `$13`) sunt luate din sursele firmware și din emulator, nu de pe mașina owner-ului.

---

## Felii propuse

1. **Turația scrisă cu punct** (linia exportului; turația minimă în „Frezele mele”, linia 3D). Valorile sugerate fără gruparea miilor, refuz pentru „18.000” în română, turația minimă. *Mișcă mașina. Prima.*
2. **Gărzile senderului** (sesiunea principală). Pornește, Continuă și Reia doar pe Idle proaspăt; M0 cu alte cuvinte pe linie; consola cât lucrarea are punct de reluare; Oprește golește coada; citirile în Alarm; emulatorul anulează jog-ul la Pauză. *Mișcă mașina.*
3. **Palparea în inch și Web Serial** (sesiunea principală). Citirea `$13` și `$Report/Inches`, conversia sau refuzul; bucla serială cu erori trecătoare și închiderea portului. *Mișcă mașina.*
4. **CAM: refuzurile și coborârea** (linia 3D pentru încrucișări, fosta linie a frezelor; sesiunea principală pentru buzunar și incrustație). Încrucișări + urechi refuzate; rampa și zigzagul pe inelele prea mici; câmpurile ignorate ale incrustației drepte. *Mișcă mașina.*
5. **Extensiile și mașina** (sesiunea principală, gazda extensiilor). Confirmarea la înlocuirea programului și la primul Pornește; plafonul stocării într-o tranzacție; WebRTC (proba, apoi limita spusă). *Înainte de pornirea `masina` pe live.*
6. **Salvarea care nu pierde nimic** (sesiunea principală, linia Proiectelor). Confirmarea la închiderea filei; limitele `.cvs2` dintr-un singur loc; ușa refuză Infinity și `rev` la plafon; Ctrl+S cu resurse lipsă; curățarea care ține seama de alte file și de clipboard; coada salvărilor care sare documentele intermediare; o singură trecere la curățare.
7. **Proiectele în cont și tichetele** (serverul/adminul). Cursa curățării de noapte; amprenta din lista urcării; regula tichetelor fără ramura autorului; codurile refuzurilor traduse în aplicație.
8. **Plafoanele ușilor de import 2D** (sesiunea principală). Fontul compus, PDF LZW/RunLength, DXF MINSERT, WOFF/TIFF Deflate, EPS memorie, legarea capetelor, steagul UTF-8 la ZIP.
9. **Plafoanele 3D și bazinul** (linia 3D). VRML cu un contor de vizite, PNG pe 16 biți cu mărimea verificată întâi, bazinul cotelor oprit la prima cădere.
10. **Viteza pe proiecte mari** (tăierea pentru intrări; aranjamentele pentru pânză și grilă). Filtrul pe cutii la intrări; formele trimise workerului doar la schimbare; grila doar pe zona vizibilă.
11. **Tastatura, focusul și limba** (aranjamentele). Escape în ferestrele rămase pe ascultătorul vechi; întoarcerea focusului; întrebarea „Șterge foaia”; numerele după limbă; Spațiul la Alt+Tab; densitatea de pixeli la mutarea pe alt monitor; câmpul ghidajului.
12. **Mai mică:** PWA cu mai multe file și „M6 la controler” cu „Deschide în Mașina” (sesiunea principală).

---

## Ce n-a acoperit auditul

- **Nimic rulat în browser sau pe mașină.** Fără e2e, fără GRBL real, fără K1C, fără podul ESP3D. Comportamentul real la jog, Hold, `$13`, erorile seriale și WiFi e dedus din cod, din sursele firmware și din emulator.
- **Nucleul simulării** (`src/sim/nucleu.ts`), coliziunea și ocolirea mandrinei (ADR 0392, 0395): critice pentru mașină, necitite.
- **Interiorul CAM-ului netrecut:** axa medială (V-carve), incrustația în V (dopul), urechile pe lemn, culoarul, feliile modelului, laserul pe felii, zonele, „neajunsul”, refolosirea calculului, inelele teșirii și ale pernei, planul complet al finisării reliefului.
- **Feliatorul imprimantei** (`src/cam/feliere`), sesiunea și driverul imprimantei.
- **Contractele atelierelor** (NcStudio, RichAuto, Syntec, Mach3/4), comparate doar între ele, nu cu manualele controlerelor.
- **Relieful:** compunerea, dalele, operațiile pe strat, estomparea, litofania, analiza.
- **Textul și trasarea:** așezarea, textul pe curbă, fonturile variabile, nucleul trasării (au oracole Python, dar n-au fost privite aici).
- **Migrările documentului** (`migrari.ts`) și cea mai mare parte a schemei.
- **Exportul 2D** (PDF, EPS, laser, cotele în export) și unealta Cote, panoul de proprietăți, vederea 3D, „Frezele mele”, Setări, abonamentele (catalogul, veniturile), jobul de backup.
- **Codul extensiei Easy 3Draw.**
- **Contrastul culorilor pe ambele teme, un cititor de ecran real, așezarea la 320–1024 px** și cu fontul lat.
- **Performanța de la un capăt la altul** pe un proiect cu sute de foi sau zeci de mii de forme (s-au măsurat doar bucăți).
- **Otrăvurile n-au fost rulate** pe constatări, deci probele propuse nu au încă martorii lor.
- **Dependențele** (versiuni vulnerabile, licențe) și antetele de securitate pe instanța publicată nu au fost verificate.

---

## Socoteala

| Zona | Raportate | Confirmate | Respinse | Deja planificate | După unirea dublurilor |
|---|---|---|---|---|---|
| CAM-ul și IR-ul | 4 | 4 | 0 | 0 | 4 |
| Postul și senderul | 9 | 9 | 0 | 0 | 9 |
| Documentul și salvarea | 6 | 6 | 0 | 0 | 6 (două unite cu „Editorul”) |
| Geometria, ușile de import, textul | 7 | 7 | 0 | 0 | 7 |
| Editorul (src/app) | 5 | 5 | 0 | 0 | 3 (curățarea și salvarea unite cu „Documentul”; Escape unit cu „Interfața”) |
| Interfața, accesibilitatea, limbile | 9 | 9 | 0 | 0 | 8 |
| Workerele, simularea, relieful, 3D, PWA | 4 | 4 | 0 | 0 | 4 |
| Serverul și securitatea | 7 | 7 | 0 | 0 | 7 |
| **Total** | **51** | **51** | **0** | **0** | **~45** |

Datele primite conțineau doar constatările trecute de verificator. Respingerile și cele deja planificate n-au fost trimise, deci apar aici ca 0. Verificatorii au coborât gravitatea la 9 constatări: de la important la minor (de exemplu curățarea în altă filă, ușa cu Infinity, Ctrl+S, salvarea la fiecare săgeată, tichetele, stocarea extensiilor, PWA), cu motivul în fișa fiecăreia.
