# Auditul ferestrei „Exportă”, a doua oară

**Data:** 26.12.2026.

**Cererea owner-ului:** „Vreau sa faci un audit pentru panoul de export, sa te asiguri ca totul se comporta cum trebuie pe
acolo, iar, apoi, sa imi dai sugestii de imbunatatiri sau ce ar trebui sa avem in plus si ne lipseste.”

**Baza:** `cf559288b`. Aplicația a fost construită și parcursă cu Playwright, în Chromium. În depozit nu s-a schimbat
nimic. Pe `main` de azi (`92672917d`), fereastra exportului e la fel ca pe bază: nicio constatare nu e reparată între
timp.

**Metoda:** patru direcții, fiecare cu agentul ei:

1. **desenele și programul scris:** ce spune fereastra față de ce scrie programul descărcat;
2. **fluxurile și ecranele:** drumurile omului, tastatura, telefonul, densitatea, limbile;
3. **greșelile omului:** valori rele, clicuri repetate, schimbări în timpul calculului;
4. **ce lipsește:** față de prag și de programele de referință.

Un alt agent a reprodus fiecare constatare și i-a dat verdictul și gravitatea. Aici stau doar cele confirmate, cu
gravitatea dată de verificator. Constatările care spun același lucru din direcții diferite sunt unite.

**Pe scurt:**

- **Propuse:** 40 de constatări.
- **Confirmate:** 38; după unire rămân 34:
  - **0 greșeli importante.** Două fuseseră propuse ca importante, iar verificatorii le-au coborât: R1 și M1.
  - **7 greșeli mai mici.**
  - **14 mărunțișuri.**
  - **13 sugestii.**
- **Infirmate:** 2, ambele din direcția greșelilor.
- **Neclare:** niciuna.

Dosarele cu scripturile, jurnalele, capturile și programele descărcate (le citez mai jos cu calea întreagă):

- desenele: `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-desene-lucru/`, verificarea în
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-desene-verif/`;
- fluxurile: `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-fluxuri-lucru/`, verificarea în
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-fluxuri-verif/`;
- greșelile: `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-greseli-lucru/`, verificarea în
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-greseli-verif/`;
- ce lipsește: `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-lipsuri-lucru/`, verificarea în
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-lipsuri-verif/`.

---

## Greșeli importante

**Niciuna, după verificare.** Două constatări au fost propuse ca importante. Verificatorii au reprodus ce s-a raportat,
dar le-au coborât:

- **R1:** ordinea „A mea” se pierde la „Toate foile”. Ordinea automată în care se taie atunci e cea sigură (interioarele
  întâi), iar „A mea” se vede neapăsat înainte de Exportă.
- **M1:** „Deschide în Mașina” încarcă foaia activă. Așa cere ADR 0210 §5, iar foaia e cea văzută pe pânză. Lipsește doar
  numele ei.

Cele mai apropiate de un program greșit sunt R1, R2 și R3. Ele deschid „Feliile propuse”.

---

## Greșeli mai mici

### R1. Ordinea „A mea” nescrisă se pierde la „Toate foile”: arhiva taie în ordinea automată

- **Unde:** `src/ui/DialogExport.tsx:654–661`. `ordineFoaie` și `ordineToate` sunt stări separate, iar „Toate foile”
  pornește din rangurile documentului.
- **Pașii:** un proiect cu 2 foi. Pe foaia 1 stau un dreptunghi (exterior) și un cerc (interior). Exportă, „A mea”, muți
  dreptunghiul primul, apoi alegi „Toate foile (2)” și apeși Exportă.
- **Ce iese:**
  - lista revine la ordinea automată (cercul întâi), iar „A mea” rămâne neapăsat;
  - arhiva taie foaia 1 cu cercul întâi;
  - fereastra redeschisă arată tot ordinea automată, deci ordinea aleasă nu s-a scris nicăieri;
  - înapoi pe „Foaia activă”, ordinea omului reapare;
  - după cod, la fel și invers, din „Toate foile” în „Foaia activă”; nerulat.
- **Ce ar trebui:** ordinea aleasă pe foaia activă trece și în „Toate foile”, cum trec valorile rândurilor. Altfel, o notă
  că se pierde.
- **Dovada:** `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-greseli-lucru/t27.cjs`; verificarea:
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-greseli-verif/t27.cjs` și
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-greseli-verif/toatefoi.png`.
- **Încrederea:** mare. Propusă ca importantă; verificatorul a coborât-o, cu motivul de la „Greșeli importante”. Totuși,
  ordinea omului se pierde fără niciun cuvânt.
- **Direcția:** greșeli G1.

### R2. Bifa „Taie în ordinea mea” acoperă și un risc apărut după ea

- **Unde:** `src/ui/DialogExport.tsx:665, 1424, 1430, 2605`. `riscAcceptat` se șterge doar la o mutare, la schimbarea
  ordinii sau a bazei, nu când se schimbă lista riscurilor.
- **Pașii:**
  1. Desenezi două dreptunghiuri, fiecare cu un cerc înăuntru.
  2. Treci al doilea dreptunghi pe „interior”.
  3. Alegi „A mea”: primul exterior pe locul 1, al doilea dreptunghi pe locul 2. Apare un risc; bifezi.
  4. Treci al doilea dreptunghi pe „exterior”.
- **Ce iese:** apare al doilea risc (rândul 2 înaintea rândului 4), dar bifa rămâne pusă. Exportă e activ și descarcă
  programul fără confirmarea riscului nou.
- **Ce ar trebui:** bifa e legată de lista riscurilor văzute, cum e la turație, la plăcuțe și la ieșirea din foaie.
  Textul riscului nou se vede totuși deasupra bifei.
- **Dovada:** `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-greseli-lucru/t4.cjs`,
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-greseli-lucru/risc.png`; verificarea:
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-greseli-verif/t4.cjs`.
- **Încrederea:** mare. ADR 0133 cere ștergerea bifei „la orice mutare”; schimbarea laturii nu era prevăzută.
- **Direcția:** greșeli G2.

### R3. Exportul nu arată că lucrează; o editare îl anulează fără mesaj, iar un nou clic îl ia de la capăt

- **Unde:** `src/app/App.tsx:2069` (`onReseteaza`: `opresteExportul`, apoi `setStareExport(null)`), `:1467` și funcția
  `exporta`; `src/ui/DialogExport.tsx:2614`, unde butonul rămâne activ. Pentru export nu există un text „se calculează”.
- **Pașii:** e nevoie de un calcul de câteva secunde: 150 de piese, un V-carve sau un relief mare. În probă, workerul CAM a
  fost întârziat. Apeși „Exportă” și, înainte să apară fișierul, schimbi adâncimea, supracursa, originea sau numele
  fișierului. Ori apeși „Exportă” de mai multe ori.
- **Ce iese:**
  - nu apare nicio stare: niciun text, niciun anunț pentru cititorul de ecran, iar butonul rămâne activ;
  - după editare nu se descarcă nimic și nu apare niciun mesaj; probat pe toate cele patru câmpuri, iar martorul fără
    editare descarcă;
  - cu 5 clicuri la câte 2 s, pe un calcul de vreo 3 s, nu se descarcă nimic până după ultimul.
- **Ce ar trebui:**
  - „Se calculează programul…”, anunțat cât ține calculul;
  - butonul inactiv sau clicul repetat ignorat;
  - la anulare, o notă: „exportul s-a oprit la schimbare; apasă din nou Exportă”.

  Altfel, omul crede că are fișierul nou și îl ia pe cel vechi din descărcări.
- **Dovada:** `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-fluxuri-lucru/a23.cjs`,
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-fluxuri-lucru/a24.cjs`,
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-greseli-lucru/t11.cjs`,
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-greseli-lucru/t12.cjs`,
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-greseli-lucru/calcul.png`; verificarea:
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-fluxuri-verif/a23.cjs`,
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-fluxuri-verif/a24.cjs`,
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-greseli-verif/t11.cjs`,
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-greseli-verif/t12.cjs`.
- **Încrederea:** mare. Se vede doar la calculele care țin câteva secunde.
- **Direcțiile:** fluxuri F2, greșeli G3.

### R4. NcStudio, Syntec și Mach4: fără timp estimat, cu o eroare a cititorului în Rezultat, fără „Tipărește fișa de lucru”

- **Unde:** `src/jobs/rezumat.ts:98` (`estimeazaTimp` pe octeții oricărui post), `src/sim/timp.ts:576` (cititorul GRBL);
  Rezultat › Fișierele.
- **Pașii:** dreptunghiul, profil exterior, postul NcStudio (apoi Syntec, apoi Mach4), Exportă.
- **Ce iese:**
  - NcStudio: „Fără estimarea timpului: linia 1 a programului: „'” în loc de o literă”;
  - Syntec: „linia 1 … „%””;
  - Mach4: „linia 26 … „%””;
  - lipsesc timpul operațiilor și butonul fișei. ADR 0293 arată butonul doar când timpul e socotit;
  - la grblHAL, FluidNC, Mach3 și RichAuto, timpul și butonul sunt acolo.
- **Ce ar trebui:** timpul și fișa și pentru posturile atelierelor. Tocmai la ele programul merge pe stick, iar fișa de
  lângă mașină contează cel mai mult.
- **Cauza:** octeții scriși în dialectul postului (comentarii cu apostrof, „%” la început și la sfârșit) trec prin
  cititorul GRBL 1.1h.
- **La reparație:** la NcStudio și Syntec, „G4 P3000” e în milisecunde. Cititorul dialectelor din
  `test/unit/ajutor-dialecte.ts` știe deja asta.
- **Dovada:** `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-desene-lucru/t5-posturi.cjs`,
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-desene-lucru/t5.log`,
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-desene-lucru/t15-ncstudio.cjs`,
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-desene-lucru/t15.log`, programele în
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-desene-lucru/gcode/`; verificarea, pe toate cele 8 posturi:
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-desene-verif/f2.cjs`.
- **Încrederea:** mare.
- **Direcția:** desene F2.

### R5. Două refuzuri vin abia după clic, deși fereastra are toate datele

- **Unde:** `src/ui/DialogExport.tsx:806–818` (`randBun` verifică doar `margineBuna`), `src/cam/dopDrept.ts:58–61`,
  `src/cam/job.ts:1394`. Marginea propusă stă în `src/model/document.ts:522` (`margine: 5`).
- **Pașii:**
  - **(a)** o cale închisă, rolul „incrustație cu pereți drepți”, iar la dop „decupat prin placă”, cu valorile pe care
    le propune fereastra: marginea 5 și freza dopului Ø6;
  - **(b)** un profil exterior, adâncimea 7 pe foaia de 18, cu urechi.
- **Ce iese:**
  - **(a)** nicio greșeală, iar Exportă e activ. După clic: „marginea dopului decupat (5 mm) trebuie să fie cel puțin cât
    freza lui (Ø6)”. Cu valorile propuse chiar de fereastră, „decupat” nu se poate exporta niciodată;
  - **(b)** desenul arată urechile și Exportă e activ. După clic: „tăietura de 7 mm nu ajunge la vârful urechilor (la
    16 mm de fața de sus)”.
- **Ce ar trebui:** cum e la găurire de la 28.8↑h: greșeala în grupul ei înainte de clic, cu „Du-mă la …”. La (a), și o
  margine propusă care trece cu freza propusă.
- **Dovada:** `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-desene-lucru/t9b.cjs`,
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-desene-lucru/t9b.log`,
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-desene-lucru/t6b.cjs`,
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-desene-lucru/t6b.log`; verificarea:
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-desene-verif/f5.cjs`.
- **Încrederea:** mare.
- **Direcția:** desene F5.

### R6. Avertismentele din Rezultat ies crude: id-uri interne și punct zecimal

- **Unde:** `src/ui/DialogExport.tsx:2390`: avertismentele se arată fără `motivPeInteles`. Refuzurile, la `:2638`, trec
  prin el.
- **Pașii:** o cale închisă de 40 × 20, cu rolul „incrustație cu pereți drepți”, apoi Exportă. Același lucru cu o teșire
  care are fundul din inelele frezei teșirii, sau cu un relief cu pasul 0,6.
- **Ce iese:**
  - „Atenție: e1/c1: colțurile se potrivesc cu frezele (vârfurile locașului R3, unghiurile R2.9): cel mai ascuțit vârf se
    retrage 1.243 mm față de desen”;
  - „Atenție: dopul e1/c1: freza trece cu până la 4.5 mm dincolo de marginile semifabricatului…”;
  - „e1/r1: pasul lateral, mărit la o celulă a reliefului: 1 mm…”.
- **Ce ar trebui:** ca refuzurile de la 28.8↑j: numele elementului în locul lui `e1/c1`, virgula în română și, unde se
  poate, „Du-mă la …”. Constatarea 7 a auditului din 25.11 s-a reparat doar pentru refuzuri.
- **Nota verificatorului:** în interfața engleză, avertismentele ies tot în română, la fel ca refuzurile. Asta nu e o
  diferență între ele: e golul cunoscut din ADR 0026 („motivele din CAM sunt încă doar în română”).
- **Dovada:** `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-desene-lucru/t9b.log`,
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-desene-lucru/t10.log`,
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-desene-lucru/t13.log`,
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-desene-lucru/t18.log`; verificarea:
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-desene-verif/f1.cjs`.
- **Încrederea:** mare.
- **Direcția:** desene F1.

### R7. „Axul, avansul și Z sigur sunt fixe deocamdată”: textul a rămas în fereastră și în manual, deși toate trei se aleg

- **Unde:**
  - `src/i18n/export.ro.ts:902` și `src/i18n/export.en.ts:871` (`export.grup.setari.text`), în grupul „Ce mai scrie
    programul” din „Mașina și fișierul”;
  - în manual, la V-carve și fundul plat: `docs/manual/ro.md:2355` („Regimul e fix deocamdată: … Z sigur 5 mm”) și
    `docs/manual/en.md:2444`.
- **Pașii:** deschizi „Exportă”, apoi „Mașina și fișierul”.
- **Ce iese:** chiar deasupra textului stă câmpul „Z sigur (mm)” (28.8↑p). Pe o freză „Scrisă de mână”, turația, avansul
  și plonjarea se scriu și ajung în program: 12000 / 1500 / 400 dau S12000, F1500 și F400. E falsă și a doua propoziție:
  `$30` din `$$` dă și pragul turației mici (28.9↑f).
- **Ce ar trebui:** textul spune ce e azi, în română, în engleză și în manual.
- **Dovada:** `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-desene-lucru/t1-dialog.txt` (rândurile 76 și 84),
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-desene-lucru/t2.log`,
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-desene-lucru/t4.log`,
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-lipsuri-lucru/a1-dialog.txt`; verificarea:
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-desene-verif/f4.cjs`.
- **Încrederea:** mare. Un verificator a socotit-o mărunțiș, celălalt greșeală mai mică. E aici fiindcă înșală și în
  manual, în ambele limbi. Programul nu se schimbă.
- **Direcțiile:** desene F4, lipsuri L4.

---

## Mărunțișuri

### M1. „Toate foile”: „Deschide în Mașina” și „Trimite la mașină” încarcă foaia activă fără s-o numească

- **Unde:** `src/ui/actiuniExportCalcul.ts:252`, unde fișierele foii active sunt redenumite fără sufixul foii;
  `src/app/App.tsx:645, 824` (`duInMasina`).
- **Pașii:** foaia 1 cu un dreptunghi, foaia 2 cu un cerc (activă). „Exportă”, „Toate foile”, „Exportă”, apoi „Deschide în
  Mașina”. În Atelier, același drum cu „Trimite la mașină”.
- **Ce iese:** se descarcă arhiva cu `foaia-1.nc` și `foaia-2.nc`. În Mașina apare „cncvs2-stanga-jos.nc · 22 de linii”:
  e foaia 2, dar nici butonul, nici panoul nu spun asta.
- **Ce ar trebui:** numele foii pe buton și pe program („…-foaia-2.nc”), ca operatorul să nu pornească programul altei foi
  decât cea prinsă pe masă.
- **Dovada:** `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-fluxuri-lucru/a7.cjs`,
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-fluxuri-lucru/a17.cjs`,
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-fluxuri-lucru/shots/a6-rez-ro.png`; verificarea:
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-fluxuri-verif/a7.cjs`.
- **Încrederea:** mare. Propusă ca importantă; verificatorul a coborât-o, fiindcă așa cere ADR 0210 §5 și așa scrie
  manualul. Lipsește doar numele foii.
- **Direcția:** fluxuri F1.

### M2. Cu foaia activă goală, „Exportă” e oprit cu „Desenează întâi ceva.”, deși alte foi au piese

- **Unde:** `src/ui/actiuniExport.ts:28–33`: `deExportat` și `deDeschis` judecă doar foaia activă.
- **Pașii:** foile 1 și 2 au piese; apeși „+ Foaie nouă”.
- **Ce iese:** „Exportă” e oprit, în bară și în paletă. „Toate foile” nu se poate deschide, la fel nici „Trimite la
  mașină”. După cod, nerulat: „Toate foile” e refuzat la fel și când foaia activă n-are operații.
- **Ce ar trebui:** „Exportă” activ dacă vreo foaie are forme, cu „Toate foile”. Altfel, un mesaj care spune că foaia
  activă e goală.
- **Dovada:** `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-fluxuri-lucru/a7.cjs`,
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-greseli-lucru/t13.cjs`,
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-greseli-lucru/f3.png`; verificarea:
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-greseli-verif/t13.cjs`.
- **Încrederea:** mare. Se ocolește ușor: PgUp, pe o foaie cu piese.
- **Direcțiile:** fluxuri F3, greșeli G4.

### M3. RichAuto: nota spune mereu „fișierul se cheamă CNCVS2.NC”

- **Unde:** `src/ui/DialogExport.tsx:2310–2313`.
- **Pașii:** două operații cu freze diferite, postul RichAuto, Exportă.
- **Ce iese:** nota spune „…fișierul se cheamă CNCVS2.NC.”, dar se descarcă `CV1T2.NC` și `CV2T1.NC`. RichAuto are o
  singură strategie (fișiere separate), deci cu două freze nota e mereu greșită. Cu „Toate foile” iese `CNCVS2.ZIP`, cu
  `F1/CNCVS2.NC` și `F2/CNCVS2.NC`.
- **Ce ar trebui:** nota spune numele care ies. Numele adevărate apar oricum în Rezultat.
- **Dovada:** `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-desene-lucru/t5b.cjs`,
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-desene-lucru/t5b.log`,
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-desene-lucru/t14-richauto.cjs`,
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-desene-lucru/t14.log`; verificarea:
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-desene-verif/f7.cjs`.
- **Încrederea:** mare. Cazul „Toate foile” e confirmat doar din cod și din jurnalul auditorului.
- **Direcția:** desene F7.

### M4. RichAuto: „Pornirea și finalul” nu cuprinde așteptarea axului cerută controlerului

- **Unde:** `src/post/contracte/richauto.ts:24, 33`: `pauza: null` și setarea „Spindle delay >= 3000 ms”. Estimarea e în
  `src/jobs/rezumat.ts`.
- **Pașii:** același dreptunghi, postul RichAuto, Exportă.
- **Ce iese:** „Pornirea și finalul (… axul și așteptarea lui …)” iese cu vreo 3 s mai mic decât la grblHAL, care are
  4,4 s, cu G4 P3.000. La auditor a ieșit 2,8 s, la verificator 1,4 s.
- **Ce ar trebui:** estimarea adaugă întârzierea din setările contractului, câte una pe fișier, adică pe freză.
- **Dovada:** `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-desene-lucru/t14.log`,
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-desene-lucru/t5.log`,
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-desene-lucru/t1-dialog.txt` (rândul 197); verificarea:
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-desene-verif/f7.cjs`.
- **Încrederea:** mare.
- **Direcția:** desene F8.

### M5. Fișa reliefului spune „(rotunjit în jos)” când pasul a fost, de fapt, mărit

- **Unde:** `src/ui/FisaFinisare.tsx:106–111, 171–172`, `src/i18n/export.ro.ts:1177–1179`, `src/cam/celuleAliniate.ts`.
- **Pașii:** un relief din imagine (celula de 1 mm), rolul „Relief 3D”, pasul lateral 0,6 (sau 0,4), liniile la 0°.
- **Ce iese:** fișa spune „pasul folosit e 1 mm, o celulă de 1 mm (rotunjit în jos)”, deși Rezultatul spune corect
  „mărit la o celulă”. Paranteza apare și la pasul 1, unde nu s-a rotunjit nimic.
- **Ce ar trebui:** sub o celulă, „mărit la o celulă”, cu creasta mai mare decât cea cerută, cum cere ADR 0314 §2. La un
  multiplu exact, fără paranteză. Cifra pasului și creasta sunt corecte.
- **Dovada:** `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-desene-lucru/t13b.cjs`,
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-desene-lucru/t13b.log`; verificarea:
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-desene-verif/f3.cjs`.
- **Încrederea:** mare.
- **Direcția:** desene F3.

### M6. Găurirea pe elice: explicația grupului descrie ciocănirea

- **Unde:** `src/i18n/export.ro.ts:930` (`export.grup.gaurire.text`). Textul e luat mereu, oricare ar fi felul găuririi
  (`src/ui/DialogExport.tsx:1968`).
- **Pașii:** cercul R15, rolul găurire, freza Ø16, Exportă.
- **Ce iese:** desenul și nota spun corect „4 ture de 2,5 mm pe cercul de R 7 mm, apoi una la fund”, câmpul retragerii
  lipsește, iar programul are arce, fără ridicări. Explicația grupului rămâne însă „…se ridică 1 mm după fiecare pas; la
  al câtelea pas iese de tot din gaură.”
- **Ce ar trebui:** pe elice, explicația elicei. E restul constatării 2 din auditul din 25.11.
- **Dovada:** `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-desene-lucru/t8-gaurire-vcarve.cjs`,
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-desene-lucru/t8.log`; verificarea:
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-desene-verif/f6.cjs`.
- **Încrederea:** mare.
- **Direcția:** desene F6.

### M7. Miile, scrise în trei feluri în aceeași fereastră

- **Unde:** fișa regimului (`src/i18n/export.ro.ts:503`), nota mașinii, coloana TĂIERE (MM) din Rezumat.
- **Ce iese:** „(18000 rot/min, 1000 și 300 mm/min)”, apoi „18 000 rot/min”, apoi „1.046”. „1.046” e formatul obișnuit
  în română. Lângă avertismentele care scriu zecimalele cu punct („1.243 mm”, R6) însă, se citește ca 1,046.
- **Ce ar trebui:** un singur format al limbii, în toată fereastra.
- **Dovada:** `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-desene-lucru/t1-dialog.txt`,
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-desene-lucru/t1-fisa.txt`; verificarea:
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-desene-verif/f4.cjs`.
- **Încrederea:** mare.
- **Direcția:** desene F9.

### M8. Fișa de lucru scrie același diametru în două feluri

- **Unde:** `src/ui/FisaLucruTipar.tsx:48` (`maximumFractionDigits: 2`) și `:110`; `src/ui/DialogExport.tsx:2070`, unde
  coloana Freza ia `diametruScula` neformatat.
- **Pașii:** freza Ø3,175, Exportă, „Tipărește fișa de lucru”.
- **Ce iese:** în tabelul frezelor „3,18”, în tabelul operațiilor „T2 Ø3.175”.
- **Ce ar trebui:** același diametru peste tot, cu trei zecimale când le are, în formatul limbii. Numele „freza plata”,
  fără diacritice, e o alegere scrisă în ADR 0293 (vezi întrebarea 5).
- **Dovada:** `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-lipsuri-lucru/a7-fisa-lucru.txt`.
- **Încrederea:** mare.
- **Direcția:** lipsuri L12.

### M9. În interfața engleză, freza se cheamă „freza plata”

- **Unde:** numele implicit din `src/model/document.ts:792`, `src/model/rol.ts` și `src/app/valoriOperatii.ts:64`, arătat
  în Rezumat (tabelul sculelor) și pe fișă.
- **Pașii:** limba engleză, orice export, Rezultat › Job summary.
- **Ce iese:** „T1 freza plata, Ø6”.
- **Ce ar trebui:** numele implicit tradus la afișare: „flat end mill”, respectiv „freză plată”. În antetul G-code,
  româna e voită.
- **Dovada:** `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-fluxuri-lucru/a20.cjs`,
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-fluxuri-lucru/a19.cjs`; verificarea:
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-fluxuri-verif/a20.cjs`.
- **Încrederea:** mare.
- **Direcția:** fluxuri F7.

### M10. Laserul „Personalizat”: greșeala numelui stratului apare cu majuscule

- **Unde:** `src/app/FisaLaser.tsx:182–195`: mesajul stă într-un antet de tabel, cu `text-transform: uppercase`.
- **Pașii:** Exportă › Laser › Personalizat, apoi golești numele stratului Tăiere.
- **Ce iese:** „NUMELE: 1–31 DE LITERE, CIFRE, _ SAU -.”, cu majuscule, în timp ce greșeala grosimii e scrisă normal.
- **Ce ar trebui:** text normal.
- **Dovada:** `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-fluxuri-lucru/a12.cjs`,
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-fluxuri-lucru/shots/a12-laser-err.png`; verificarea:
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-fluxuri-verif/a12.cjs`.
- **Încrederea:** mare.
- **Direcția:** fluxuri F8.

### M11. Modul urechilor alese pierde focusul

- **Unde:** `src/app/ModUrechi.tsx` și revenirea în `src/ui/DialogExport.tsx`.
- **Pașii:** din tastatură, urechi „alese pe desen”, Enter pe „Alege pe desen…”, apoi „Gata” sau Escape.
- **Ce iese:** focusul cade pe pagină. Tab trece întâi prin filele și bara de sus, nu prin „Renunță” și „Gata”. După
  revenire, Tab pornește de la cartonașul „G-code”, deci omul își pierde locul din fișă.
- **Ce ar trebui:** focusul pe banda modului la intrare și înapoi pe „Alege pe desen…” la ieșire.
- **Dovada:** `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-fluxuri-lucru/a14.cjs`,
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-fluxuri-lucru/a15.cjs`; verificarea:
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-fluxuri-verif/a14.cjs`,
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-fluxuri-verif/a15.cjs`.
- **Încrederea:** mare.
- **Direcția:** fluxuri F4.

### M12. Pe atingere, la densitatea normală, câmpurile au 32 px, iar „Setările mașinii ($$)” 23 px

- **Unde:** `src/app/stil.css:1833–1841` (`.dialog input/select`, `min-height: 32px`) și `:3385–3394`, unde ținta mare
  e pusă doar la densitatea mare.
- **Pașii:** telefon sau tabletă, Insule sau Clasic, fereastra exportului.
- **Ce iese:** au 32 px originea, Z0, supracursa, postul, numele, adâncimea, pasul, freza, sensul și bifele „Rampă”,
  „Intrări” și „Urechi”. Rândul „Setările mașinii ($$)” are 23 px, și în Atelier, la densitatea mare.
- **Ce ar trebui:** ținta aplicației la atingere, 44 px. ADR 0250 nu cere 44 px la densitatea normală, deci alegerea e a
  owner-ului (întrebarea 6).
- **Dovada:** `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-fluxuri-lucru/a1.cjs`,
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-fluxuri-lucru/a8.cjs`; verificarea:
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-fluxuri-verif/a8.cjs`.
- **Încrederea:** mare.
- **Direcția:** fluxuri F5.

### M13. La densitatea mare, pe ecrane mici, fereastra iese pe orizontală

- **Unde:** `src/app/stil.css`, la `.dialog-export` cu `data-densitate=mare`: rândul cartonașelor de format și grupul
  „Z0 și supracursa”.
- **Pașii:**
  - **(a)** 640 × 360, cu atingere, densitatea mare, engleză și font lat;
  - **(b)** 844 × 390, densitatea mare, fontul implicit.
- **Ce iese:**
  - **(a)** titlul e tăiat („Export G-code (GRBL 1…”), iar cartonașul „Laser” iese din fereastră;
  - **(b)** grupul Z0 trece de fișă (530 > 498 px) și săgeata listei e tăiată. Conținutul se poate derula pe orizontală.
- **Ce ar trebui:** cartonașele și grupurile se rup pe rânduri.
- **Dovada:** `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-fluxuri-lucru/a9.cjs`,
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-fluxuri-lucru/shots/a8-insulemare640.png`,
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-fluxuri-lucru/shots/a10-844-z0.png`; verificarea:
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-fluxuri-verif/a9.cjs`.
- **Încrederea:** mare.
- **Direcția:** fluxuri F6.

### M14. Pragul a rămas în urmă la rândurile 93 și 120

- **Unde:** `ACOPERIRE-ARTCAM-DESKPROTO.md`, rândul 93 (schimbat ultima dată pe 19.10) și rândul 120 (pe 24.10).
- **Ce iese:**
  - **Rândul 93** spune încă „rămân … senderul care citește `$$`”. Din 28.9↑d (16.12, ADR 0295), aplicația citește `$$`
    de la controler, iar estimarea îl folosește. A rămas doar comparația cu cronometrul.
  - **Rândul 120** spune „rămân elicea cu bilă / V”. Din 16.A↑e-2 (27.11), elicea cu bila și cu toroidala e simulată
    exact. Au rămas V-ul și profilul, animarea sculei și rotativul.
- **Ce ar trebui:** cele două rânduri la zi. Se schimbă doar documentul.
- **Dovada:** `git log -L93,93` și `git log -L120,120` pe fișier; `docs/adr/0295-masina-mea.md` („Implementarea 28.9↑d”);
  `src/sim/nucleu.ts:311, 460`; `src/sim/program.ts:193`.
- **Încrederea:** mare. Ține și de cererea owner-ului de a verifica roadmap-ul (vezi ultima secțiune).
- **Direcția:** lipsuri L13.

---

## Sugestii

Sunt ordonate după folos. Niciuna nu e azi în plan, afară de cele marcate „la owner”.

### S1. Piesele unei operații, tăiate pe drumul cel mai scurt

- **Ce:** în fiecare clasă (interior, linii, exterior) și pe aceeași freză, ordinea automată urmează drumul cel mai
  scurt: întâi cel mai apropiat următor, apoi o îmbunătățire 2-opt. Ordinea de mână (ADR 0133) rămâne neatinsă.
- **De ce:** azi piesele se taie în ordinea din fișier.
  - Pe un SVG cu 20 de cercuri amestecate pe o grilă de 5 × 4, rapidele pe X și Y însumează 2 043,6 mm.
  - Pe drumul cel mai scurt ar fi cam 830–880 mm, adică −57 %.
  - Pe un DXF de mobilier, freza traversează foaia de zeci de ori.

  Se vede la fiecare import.
- **Mărimea:** ½–1 zi.
- **Mișcă mașina:** da.
  - Proba: aceleași mișcări de tăiere, doar în altă ordine, cu poarta și cu regiunea.
  - Fișierele de aur se refac.
  - Ordinea se schimbă în program, nu în lista documentului (lecția din 3.8b).
- **Pragul:** rândul 45 („ordinea vectorilor dintr-o operație vine la cerere”). Programe de referință: VCarve, ArtCAM,
  LightBurn.
- **Dovada:** `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-lipsuri-lucru/fis/grila20.svg`,
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-lipsuri-lucru/a4-cncvs2-stanga-jos.nc`,
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-lipsuri-lucru/a4-dialog-dupa.txt`; verificarea:
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-lipsuri-verif/rapide.py`.
- **Direcția:** lipsuri L6.

### S2. Cutia programului în Rezultat, pe fișă și în antet; cursa mașinii citită din `$$`

- **Ce:** minimul și maximul pe X, Y și Z, în coordonatele programului. Cu `$$` lipit sau citit de la mașină, se iau și
  `$130`–`$132`, cu avertisment când programul trece de cursa unei axe.
- **De ce:**
  - o foaie de 2 440 × 1 220, cu XY0 în centru, dă un program cu X de la −1 220 la +1 220;
  - pe o mașină cu `$130=1300`, exportul trece fără niciun cuvânt. Ieșirea din foaie e judecată, dar o foaie mai mare
    decât masa nu e prinsă;
  - și când totul e bine, operatorul își verifică prinderea și clemele după cutie.
- **Mărimea:** ½ zi.
- **Mișcă mașina:** nu; e doar afișare și avertisment.
- **Pragul:** rândul 93. Programe de referință: antetul Vectric, fișa de setup din Fusion. Verificarea cursei era în
  propunerea istorică (E10, punctul 6) și n-a ajuns în `PLAN.md`.
- **Direcția:** lipsuri L7.

### S3. „Probă în aer (+N mm)” în „Mașina și fișierul”

- **Ce:** același program, cu toate Z-urile ridicate cu N (implicit 20 mm, ca pe placa 21).
  - Fișierul are „-aer” în nume, iar antetul spune „(PROBA IN AER +20 mm: NU TAIE)”.
  - Rezultatul și fișa o spun clar.
  - Exportul e refuzat dacă Z-ul ridicat trece de cursa Z, când aceasta e știută (S2).
- **De ce:** la fiecare export, fereastra cere „Urmărește primul program în aer”. Ca s-o facă, omul își mută Z0 de mână
  și trebuie să nu uite să-l pună la loc. Uitat într-un sens, programul adevărat taie în aer; în celălalt, „proba” intră
  în lemn.
- **Mărimea:** ½–1 zi.
- **Mișcă mașina:** da. E o translație pe Z, aplicată de post, ca originea. Poarta și oracolul se rulează pe programul
  ridicat.
- **Pragul:** rândul 122, ADR 0083; `PLAN.md`, riscul 3 („rulează întâi în aer”).
- **Direcția:** lipsuri L8.

### S4. Locul de schimbare a frezei

- **Ce:** în „Mașina mea”, „Unde se schimbă freza”:
  - un Z de schimbare, de pildă 60 mm, sau sus de tot cu G53, unde controlerul îl are;
  - la alegere, un punct XY în fața mesei.

  Se scriu înaintea lui `M0` / `M6`, în toate strategiile; antetul și fișa le spun.
- **De ce:** azi freza se schimbă la Z sigur, 5 mm deasupra ultimului punct tăiat.
  - Cu strategia „M0” și alt sender (UGS, Candle, CNCjs), GRBL e în Hold și nu primește jog. Operatorul n-are loc să
    scoată freza și nici să pună „zero Z”, cum îi cere comentariul.
  - Cu senderul cvs2, care e implicitul, jog-ul merge, dar omul urcă de mână la fiecare schimbare.
- **Mărimea:** ½ zi.
- **Mișcă mașina:** da: o rapidă în plus, întâi Z, apoi XY. Oracolul porții judecă rapidele.
- **Pragul:** rândul 45, ADR 0083 și 0084. Programe de referință: posturile Fusion și Mach3.
- **Direcția:** lipsuri L5.

### S5. Așteptarea axului, reglabilă

- **Ce:** „Așteptarea axului (s)” în „Mașina mea”, implicit 3, între 0 și 30, dusă în post și în estimare. Pe RichAuto
  rămâne a controlerului (cu M4 reparat).
- **De ce:** azi e fixă, 3 s (`ASTEPTARE_AX`). Un ax cu VFD și o rampă de 8 s intră în lemn la vreo 3/8 din turație, la
  început și la fiecare schimbare de freză. Așa se rup frezele mici.
- **Mărimea:** ½ zi.
- **Mișcă mașina:** da: e pauza dinaintea primei coborâri. Oracolul porții primește deja `asteptareAx`
  (`test/oracles/poarta.ts`).
- **Pragul:** rândul 122, ADR 0295.
- **Direcția:** lipsuri L3.

### S6. Fișa de lucru și antetul, cu tot ce-i trebuie operatorului

- **Ce:**
  - pe fișă, turația, avansul, plonjarea și „scoasă cel puțin L mm”; ultima doar când exportul a judecat coliziunea cu
    ea;
  - în antet, toate frezele, nu doar prima;
  - în comentariul fiecărei operații, numărul ei de pe fișă și numele piesei, nu `e2/e2`.
- **De ce:**
  - coliziunea cu mandrina se judecă cu lungimea liberă din „Frezele mele”, dar operatorul nu află cât trebuie să scoată
    freza;
  - un frezor cu turația din buton n-are de unde lua turația;
  - cine deschide fișierul pe NcStudio sau Mach3 nu vede de la început că îi trebuie și T1;
  - comentariile din program nu se potrivesc cu fișa.
- **Mărimea:** ½ zi.
- **Mișcă mașina:** nu; e doar text. Comentariile schimbă însă octeții, deci fișierele de aur se refac, cu diferența
  citită. RichAuto n-are comentarii.
- **Pragul:** `BRIEF.md` §10 (fișa, ADR 0293) și rândul 100 (coliziunea). Programe de referință: fișa de setup din Fusion,
  rezumatul din ArtCAM.
- **Direcția:** lipsuri L2.

### S7. Exportul doar al unor operații

- **Ce:** pe fiecare rând al listei, o bifă „intră în program”, pusă implicit.
  - Programul are doar operațiile bifate, în ordinea de acum.
  - Antetul, fișa și Rezultatul spun „parțial: 8 din 12”.
  - Pazele: finisarea unui relief fără degroșarea lui primește avertisment; urechile „unde ține” se socotesc tot pe
    programul întreg.
- **De ce:** freza se rupe la operația 5 din 12. Azi, omul are trei căi:
  - retaie totul;
  - schimbă rolurile în proiect, apoi le pune la loc;
  - doar pe GRBL cu senderul cvs2, așteaptă reluarea din etapa 13.

  Pe NcStudio, RichAuto sau Mach3 n-are nicio cale. Strategia „fișiere separate” ajută doar când operațiile de dinainte
  au altă freză.
- **Mărimea:** cam 1 zi, în 2 felii.
- **Mișcă mașina:** da. Proba: programul parțial are exact liniile operațiilor bifate din programul întreg, pe corpusul
  CAM, cu poarta.
- **Pragul:** rândurile 45 și 122. Programe de referință: ArtCAM, VCarve, Fusion.
- **Direcția:** lipsuri L1.

### S8. Ciorna ferestrei: ce s-a scris nu se pierde la închidere (la owner)

- **Ce:** valorile scrise în fișe rămân cât e deschis proiectul. Cealaltă cale: o întrebare la închidere, când sunt
  schimbări nescrise.
- **De ce:** Escape, un clic alături sau „Raportul foilor…” aruncă adâncimea, tăietura, freza și numele fișierului; rămân
  doar supracursa și „Mașina mea”. ADR 0290 (28.8↑g) spune că valorile se scriu doar la Exportă, iar închiderea rapidă a
  cerut-o owner-ul, deci alegerea e a lui (întrebarea 1).
- **Mărimea:** ½ zi.
- **Mișcă mașina:** nu.
- **Pragul:** ADR 0290, 28.8↑g.
- **Dovada:** `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-fluxuri-lucru/a4.cjs`,
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-greseli-lucru/t21.cjs`.
- **Direcțiile:** fluxuri F9, greșeli G6.

### S9. „Aplică și pe celelalte N la fel”, în fiecare grup al fișei

- **Ce:** rampa, intrările, colțurile, urechile și restul unui grup, puse dintr-un pas pe toate rândurile cu aceeași
  tăietură și aceeași freză.
- **De ce:** 20 de piese degrupate, fiecare cu un exterior, cer 20 de bife „Urechi”. Panoul Tăierea editează pe mai multe
  forme doar rolul, adâncimea și pasul. Rolurile personalizate acoperă cazul doar pe ocolite. Se întâmplă doar cu piese
  separate.
- **Mărimea:** ½ zi.
- **Mișcă mașina:** nu; sunt aceleași câmpuri.
- **Pragul:** rândul 124 (ADR 0114).
- **Direcția:** lipsuri L11.

### S10. „Vezi pe desen” pe fișa operației

- **Ce:** fereastra se ascunde, iar pânza arată doar traseul acelei operații, cu urechile, rampa, intrările și animația.
  Apoi întoarce la fișă, ca „Alege pe desen…”.
- **De ce:** ca să vadă unde au căzut urechile pe piesa lui, omul închide fereastra, apasă T sau deschide vederea 3D,
  apoi o redeschide.
- **Mărimea:** peste 1 zi. Valorile din fereastră intră în document abia la Exportă, deci traseul trebuie socotit din
  valorile încă nescrise ale rândului.
- **Mișcă mașina:** nu.
- **Pragul:** rândurile 93 și 120. Programe de referință: VCarve, ArtCAM.
- **Direcția:** lipsuri L10.

### S11. „Mașinile mele” (la owner)

- **Ce:** o listă cu nume, aleasă pe primul rând al ferestrei. Fiecare mașină are postul, alegerile, `$$`-ul, mandrina și
  banca ei; antetul și fișa spun mașina.
- **De ce:** un atelier cu un router GRBL și o mașină NcStudio rescrie, la fiecare trecere, postul, originea, Z0, Z-ul
  sigur și `$$`-ul. Dacă uită, timpul se estimează cu vitezele altei mașini, iar coliziunea se judecă cu mandrina
  celeilalte.
- **Mărimea:** 2–3 felii.
- **Mișcă mașina:** nu direct. O mașină aleasă greșit dă însă alt program, deci numele ei intră în antet și pe fișă.
- **Pragul:** rândul 122; ADR 0295, varianta 4b, lăsată anume pentru mai târziu (întrebarea 7).
- **Direcția:** lipsuri L9.

### S12. Fișa de lucru: locul operațiilor față de XY0 ales

- **Ce:** pe fișa tipărită, locul fiecărei operații față de XY0-ul ales, sau scris clar „de la colțul stânga-jos al
  foii”.
- **De ce:** cu XY0 în centru, sau în orice colț afară de stânga-jos, fișa spune „XY0 centru”, dar operațiile se numesc
  „… la X 20,00, Y 20,00”, adică față de colțul foii. Pe o pagină lipită lângă mașină, cineva caută piesa la X 20 de
  centru.
- **Mărimea:** mică (1–2 ore), cu S6.
- **Mișcă mașina:** nu.
- **Pragul:** ADR 0293.
- **Încrederea:** medie: verificatorul a citit jurnalul auditorului,
  `/tmp/claude-0/s/401977599466/scratchpad/aud-exp-desene-lucru/t12.log`.
- **Direcția:** desene F10.

### S13. Extensia scrisă de om în numele fișierului

- **Ce:** „piesa.nc” scris în câmpul numelui dă `piesa.nc`, nu `piesa.nc.nc`.
- **De ce:** eticheta spune deja „(fără extensie)”, iar sub câmp scrie „se descarcă a.nc.nc”. E o îmbunătățire mică, nu o
  greșeală.
- **Mărimea:** foarte mică.
- **Mișcă mașina:** nu.
- **Pragul:** ADR 0291 (numele fișierului, 28.8↑n).
- **Direcția:** greșeli G8.

---

## Feliile propuse

Toate ating fereastra exportului, deci merg una după alta, pe aceeași linie. Întâi vin cele care pot duce la un program
greșit. Feliile care mișcă mașina cer întâi oracolul și apoi două recenzii, cu Opus 5.5 și cu Opus 5.6 (decizia din
22.12).

| # | Felia | Ce cuprinde | Mărimea | Mișcă mașina |
|---|---|---|---|---|
| 1 | „Toate foile” și ordinea | R1 (ordinea „A mea” trece în „Toate foile” și înapoi), R2 (bifa legată de riscurile văzute), M1 (numele foii pe „Deschide în Mașina”, pe „Trimite la mașină” și pe program) | ½ zi | da: ordinea și riscul ajung în program; probele pe arhiva exportată |
| 2 | Starea calculului | R3 („Se calculează programul…”, butonul inactiv, nota la anulare), M2 („Exportă” de pe o foaie goală) | ½ zi | nu, dar oprește fișierul vechi luat drept nou |
| 3 | Timpul și fișa pe posturile atelierelor | R4 (estimarea citește cu dialectul contractului; fișa la NcStudio, Syntec și Mach4), M4 (întârzierea axului la RichAuto) | ½ zi | nu: doar estimarea și fișa; proba pe corpusul CAM, pe toate posturile |
| 4 | Greșelile înainte de clic | R5 (marginea dopului decupat față de freză și urechile față de adâncime, în grupul lor, cu „Du-mă la …”; marginea propusă care trece cu freza propusă) | ½ zi | nu: oprește mai devreme ce oricum se refuza |
| 5 | Avertismentele pe înțeles | R6 (avertismentele prin `motivPeInteles`), M9 (numele implicit al frezei, tradus la afișare) | ½ zi | nu |
| 6 | Textele la zi | R7 (fereastra și manualul, în ambele limbi), M3, M5, M6, M14 (pragul, rândurile 93 și 120) | ½ zi | nu |
| 7 | Numerele și literele | M7, M8, M10 | 2–3 ore | nu |
| 8 | Tastatura și ecranele mici | M11, M12 (după întrebarea 6), M13 | ½ zi | nu |
| 9 | Drumul cel mai scurt | S1 (după întrebarea 3) | ½–1 zi | da |
| 10 | Cutia programului și cursa | S2 | ½ zi | nu |
| 11 | Proba în aer | S3 (după felia 10 și întrebarea 4) | ½–1 zi | da |
| 12 | Locul de schimbare a frezei | S4 | ½ zi | da |
| 13 | Așteptarea axului | S5 | ½ zi | da |
| 14 | Fișa de lucru și antetul | S6, S12 | ½ zi | nu, dar octeții comentariilor se schimbă |
| 15 | Exportul parțial | S7 | 2 felii | da |
| 16 | Ciorna ferestrei și extensia | S8 (după întrebarea 1), S13 | ½ zi | nu |
| 17 | „Aplică și pe celelalte” | S9 | ½ zi | nu |
| 18 | „Vezi pe desen” | S10 | 2–3 felii | nu |
| 19 | „Mașinile mele” | S11 (după întrebarea 7) | 2–3 felii | nu direct |

Feliile 1–8 sunt reparații și pot porni fără nicio decizie, în afară de M12. Feliile 9–19 pornesc doar la cuvântul
owner-ului (întrebarea 8).

---

## Întrebări pentru owner

1. **Ciorna ferestrei (S8).** Recomand **a**: valorile scrise rămân cât e deschis proiectul, fără nicio întrebare.
   Escape și clicul în afară rămân rapide. **b:** o întrebare la închidere, când sunt schimbări nescrise. **c:** ca acum
   (ADR 0290, 28.8↑g).
2. **„Toate foile” și Mașina (M1).** Recomand **a**: acum, doar numele foii pe buton și pe program; alegerea foii (sau
   coada foilor) vine cu etapa 13, cum spune ADR 0210 §5. **b:** alegerea foii dintr-o listă, acum.
3. **Ordinea pe drumul cel mai scurt (S1).** Recomand **a**: adusă înainte, pornită implicit, doar pe ordinea automată
   (ordinea „A mea” rămâne neatinsă); fișierele de aur se refac. **b:** la alegere, oprită implicit. **c:** rămâne „la
   cerere”, cum scrie în prag.
4. **Proba în aer (S3).** Recomand **da**: o bifă în „Mașina și fișierul”, cu ridicarea implicită de 20 mm, „-aer” în
   nume și antetul care o spune. **Nu:** omul mută Z0 de mână, ca acum.
5. **Numele frezei pe fișa tipărită (M8, M9).** ADR 0293 l-a ales din program, fără diacritice. Recomand **a**: pe fișă,
   numele din aplicație, cu diacritice, în limba de acum, fiindcă fișa e pentru om; în G-code rămâne ASCII. **b:** ca
   acum.
6. **Ținta pe atingere (M12).** Recomand **a**: 44 px pentru câmpuri, liste și bife pe orice ecran cu atingere, la orice
   densitate. **b:** 44 px doar la densitatea mare, ca acum (ADR 0250, ADR 0290).
7. **Mai multe mașini (S11).** Recomand **a**: tot una, deocamdată (4a din ADR 0295). Numele mașinii intră în antet și pe
   fișă odată cu S6, iar lista vine la proba închisă cu atelierele. **b:** „Mașinile mele” acum, în 2–3 felii.
8. **Ce intră în plan.** Recomand ordinea din „Feliile propuse”: întâi reparațiile 1–8, apoi S1, S2, S3, S4 și S5.
   Restul, la cuvântul tău.

---

## De reverificat

**Neclare:** niciuna. Toate cele 40 de constatări au primit verdict; niciunul nu e „neclar” sau lipsă.

**Părți rulate doar de auditor sau văzute doar în cod:**

- **M3:** cazul „Toate foile” la RichAuto (`CNCVS2.ZIP`, cu `F1/CNCVS2.NC`) e confirmat de verificator doar din cod și
  din jurnalul auditorului.
- **M1:** „Trimite la mașină” din Atelier l-a rulat doar auditorul (`a17.cjs`). Verificatorul a citit `duInMasina`.
- **R1:** sensul invers (din „Toate foile” în „Foaia activă”) e doar din cod; nu l-a rulat nimeni.
- **M2:** „Toate foile” refuzat când foaia activă n-are operații e doar din cod; nu l-a rulat nimeni.
- **M4:** timpul „Pornirea și finalul” la RichAuto a ieșit 2,8 s la auditor și 1,4 s la verificator. Diferența e de
  lămurit; probabil desene diferite.
- **S5:** proba care primește `asteptareAx` e `test/oracles/poarta.ts` (și `test/e2e/import.spec.ts`), nu
  `test/e2e/export.spec.ts`, cum scria constatarea.
- **Observat în treacăt, neraportat ca constatare:** mesajul „workerul CAM a căzut: fără mesaj” (direcția greșelilor)
  e jargon. Reîncercarea merge.

**Infirmate, pe direcții:**

- desenele: 0;
- fluxurile: 0;
- greșelile: 2.
  - **G5:** la „Toate foile”, același T cu două freze, pe foi diferite, oprește exportul. E regula proiectului: un T pe
    o singură freză în tot proiectul (ADR 0114 §5, ADR 0084). „Dă-i T2” o rezolvă dintr-un clic.
  - **G7:** „2.500” într-un câmp de milimetri se citește 2,5 mm. E decizie scrisă (ADR 0291, 28.9↑f): refuzul formei cu
    mii e doar pe viteze.
- ce lipsește: 0.

**Ce n-a acoperit fiecare direcție:**

- **Desenele.** Ce n-a rulat în aplicație:
  - teșirea cu sfert de cerc convex sau concav și linia frântă, perna, canelura cu capete și încrucișările (le-a acoperit
    doar prin probele existente);
  - finisarea și degroșarea pe un model 3D (n-a avut un STL în aplicație);
  - cartonașele DXF, SVG, PDF, EPS și Laser;
  - urechile „unde ține”, „alese” și pe laturi;
  - ordinea „A mea” cu ranguri, frezele de rest cu mai multe freze, o freză din bibliotecă cu seturi pe material;
  - pragul turației (`$30`), parcarea în afara foii, Z sigur la margini (1 și 100).

  Oracolele buzunarului, incrustațiilor și porții nu le-a rulat pe programele descărcate; le-a citit rând cu rând.
- **Fluxurile.**
  - fișele reliefului și ale modelului 3D, încrucișările cu „Inversează pe desen”, canelura pe o cale deschisă;
  - profilurile RDWorks, Glowforge și Driver de imprimare (fișierele lor), feliile de laser;
  - „Raportul foilor” din fereastră, „Din frezele mele” cu bibliotecă;
  - un cititor de ecran adevărat și axe-core;
  - densitatea mare în română pe toate tăieturile.

  Două rulări au căzut din lipsă de memorie și au fost reluate.
- **Greșelile.**
  - „Pe toate (N)”, seturile pe material, frezele în plus din bibliotecă (fundul plat, dopul, banda);
  - coliziunea cu mandrina, „Exportă oricum”, „Ocolește”, banca de burghie;
  - `$$` citit de la mașină, „Mașina mea” în cont sau schimbată din altă filă;
  - planul expirat, fila doar de citit, lucrul fără rețea, rolul schimbat din afară cu fereastra deschisă;
  - rândurile de relief, Laserul și vectorii în detaliu; engleza, telefonul, fontul lat.

  Din auditul din 25.11, pe direcția ei, n-a rămas nimic nereparat.
- **Ce lipsește.**
  - engleza, telefonul, fontul lat;
  - exporturile de relief și 3D, „Toate foile”, incrustațiile;
  - conținutul fișierelor de laser și de vectori, senderul.

  Comparația cu ArtCAM, VCarve, Fusion, DeskProto și LightBurn e din funcțiile lor cunoscute, nu din documentația lor,
  citită acum. Lipsurile din auditul din 25.11 care sunt deja în plan (28.8↑m, 9a, reluarea din etapa 13) nu sunt
  propuse din nou.
- **Pentru toate patru:** nimeni n-a rulat probele e2e ale proiectului.

**Cererea adusă odată cu acest audit.** Owner-ul a mai scris: „Ah, si, sa verifici ce mai este de actualitate pentru
testele din roadmap. Plus o verificare ca roadmap-ul este actualizat cum trebuie”. Niciuna dintre cele patru direcții n-a
avut această sarcină. Doar direcția lipsurilor a găsit în treacăt două rânduri ale pragului rămase în urmă (M14). Lista
testelor din roadmap și restul roadmap-ului rămân de verificat separat.
