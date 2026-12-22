# ADR 0152: Palparea cu raportarea în inch și portul serial după o eroare de linie

**Starea:** acceptat pe 22.12.2026. Felia 3.Bo, a treia din auditul din 21.12 (`docs/linii/audit-21-12.md`, constatările 2 și 7),
la cuvântul owner-ului: „Pornește 1, 2 și 3”. **Continuă:** ADR 0081 (panoul mașinii, portul Web Serial), ADR 0082 (jog-ul,
zero-ul și palparea Z), ADR 0151 (gărzile senderului). **Documentul:** neschimbat. **Mișcă mașina:** probat pe emulatorul GRBL;
proba pe mașină, întâi în aer, e a owner-ului.

**Problema.** Auditul a găsit două lucruri cu mașina reală:
- **Palparea cu `$13=1`.** Cu raportarea în inch (`$13=1` la GRBL și grblHAL, `$Report/Inches` la FluidNC), controlerul dă
  atingerea (`PRB`), `G92` și `TLO` în inch, cu 4 zecimale. Palparea le lua drept mm: placa atinsă la −25 mm vine
  `−0,9843`, deci Z0 ieșea `−0,9843 − 20 = −20,98` în loc de −45. Programul tăia atunci cu 24 mm prea sus sau, după decalaje,
  prea jos. Nicăieri nu se citea `$13`, iar afișajul poziției arăta inch drept mm.
- **Portul serial.** Pe USB-serial, perturbațiile axului pot da o eroare trecătoare de linie (`BufferOverrunError`,
  `FramingError`, `ParityError`, `BreakError`). După specificația Web Serial, `port.readable` devine atunci un flux nou și
  citirea poate continua. Bucla noastră ieșea la orice eroare: sesiunea se închidea în mijlocul lucrării, iar portul rămânea
  deschis, cu scrierea blocată, deci „Conectează” cădea (`InvalidStateError`) până la reîncărcarea paginii.

## Decizia

**1. Palparea își citește unitatea înainte să coboare.** Pașii devin `$G`, `$$`, `$#`, căutarea și restul ca în ADR 0082.
Din `$$` se ia `$13` (`0` mm, `1` inch). Dacă lipsește (FluidNC poate să nu-l arate), urmează `$Report/Inches` (`On` / `Off`).
Dacă nici atunci nu se poate afla, palparea se oprește cu motivul `unitati`: nimic coborât, nimic scris. Atingerea, `G92 Z` și
`TLO` se înmulțesc cu 25,4 când raportarea e în inch, înaintea lui `G10 L2`. Acesta pleacă după `G91 G21 G38.2`, deci cu G21
activ, și Z0 e în mm. Unitatea citită stă în starea palpării (`unitati`), iar valorile ținute (`zAtingere`, `zScris`) sunt
în mm. Raportul în inch are o precizie de 0,00254 mm, iar Z0 adună trei valori rotunjite (atingerea, `G92 Z`, `TLO`), deci poate
diferi cu până la circa 0,004 mm de cel scris în mm (cu `G92` și `TLO` zero, cel mult 0,0013 mm). Un GRBL adevărat face la fel.

**2. Sesiunea ține unitatea raportării fără nicio comandă în plus** (`unitatiRaport`). O află din trei locuri:
- dintr-un `$$` citit de om sau din Setări;
- dintr-un `$13=…` sau `$Report/Inches=…` trimis de om și confirmat cu ok. Contează valoarea scrisă; una pe care n-o putem
  citi (`$13=7`, pe care GRBL o ia drept inch) face unitatea neștiută, nu ghicită;
- din palpare.

O uită la deconectare și la o repornire (bannerul). **Abaterea de la audit:** auditul propunea citirea la conectare. N-o facem.
O citire tăcută ține drumul ocupat încă o rundă după `$G`, iar Pornește (regula 12 din ADR 0151) sau o citire a omului apăsate
atunci s-ar refuza. Ce mișcă mașina e acoperit de punctul 1, iar afișajul se face corect de la prima citire.

**3. Panoul arată poziția în mm** cât unitatea e știută (`pozitieInMm`). Altfel o arată cum vine, ca până acum. Zero-ul
(`G10 L20 P… X0`) și jog-ul (`$J=G91 G21 …`) nu folosesc numere raportate, deci nu se schimbă. Extensiile nu primesc poziția.

**4. Emulatorul raportează în inch cu `$13` nenul**, ca GRBL: `MPos`, `WPos`, `WCO`, `$#` și `PRB` cu 4 zecimale, avansul (`FS`)
în inch/min cu o zecimală. Setările din `$$` rămân în mm.

**5. Portul serial** (`src/machine/serial.ts`). O eroare trecătoare nu oprește citirea: bucla ia din nou `port.readable` și
continuă. O eroare fatală, capătul fluxului sau `readable` lipsă închid portul: întâi se eliberează scrierea, apoi
`port.close()`. Abia apoi sesiunea primește motivul, deci „Conectează” merge din nou fără reîncărcare. Închiderea cerută de noi
(`inchide`) anulează citirea, așteaptă bucla și închide portul o singură dată. Sesiunea primește atunci `null`, o singură dată.
`deschideSerial` primește interfața serială ca argument (implicit `navigator.serial`), ca probele să folosească un port fals
care urmează specificația.

## Probele

- `test/unit/sender.inch.test.ts`: analizorul unității, poziția în mm, palparea pe hârtie în mm și în inch (−47,010 în
  amândouă), FluidNC, unitatea neștiută, emulatorul în inch (și avansul în inch/min), sesiunea (fără comenzi în plus; `$$`,
  `$13=1`, `$13=0`, o valoare refuzată, una necitibilă; `$Report/Inches=On`; uitată la repornire și la deconectare), palparea
  prin sesiune cu `$13=1` (G54 Z −45). Sesiunea, căzută pe codul de dinainte.
- `test/unit/sender.serial.test.ts`: erorile trecătoare continuă citirea; o eroare fatală închide portul și `open()` merge din
  nou; capătul fluxului închide portul și nu se mai ia alt flux (fără învârtire în gol, chiar dacă `readable` rămâne);
  `inchide` al nostru dă `null` o dată; scrierile pleacă în ordine. Patru dintre ele, căzute pe bucla de dinainte.
- Probele palpării de până acum au pasul `$$` (`sender.proceduri.test.ts`).
- Otrăvurile: `test/otravuri/3.Bo.py`.

## Ce rămâne

- Proba pe mașina owner-ului, întâi în aer: o palpare cu `$13=0` și una cu `$13=1`, pe aceeași placă, cu același Z0.
- Nu e verificat dacă `$$` al FluidNC arată `$13`. Drumul prin `$Report/Inches` acoperă ambele cazuri (din 3.Bo-2, și prin flux).
- Cablul scos în timpul unei lucrări nu e probat în browser, doar cu portul fals.

## Completarea după recenzie (22.12.2026, felia 3.Bo-2)

Recenziile feliei (51038638745, Opus 5.5; 51038651965, Opus 5.6) au găsit două lucruri importante și trei mărunțișuri. Acum:

- **Drumul FluidNC merge prin aplicație.** Cititorul răspunsurilor știa ca date doar `[…]` și `$<cifre>=`, deci
  `$Report/Inches=Off` ieșea „necunoscut”, fluxul nu-l lega de comandă, iar palparea primea un răspuns gol și se oprea mereu cu
  `unitati`. Acum și setările cu nume sunt date (`$Report/Inches=On`, `$/axes/x/steps_per_mm=80`, `$N0=…`): palparea merge mai
  departe cu `$#`, iar un `$Report/Inches` citit de om în consolă spune unitatea.
- **Octeții pierduți nu mai fac o linie falsă.** După o eroare trecătoare a portului, bucata de linie începută se lipea de cea
  de după: din `[PRB:0.000,0.000,-25.010:1]` putea ieși Z −2,010, iar Z0 s-ar fi scris greșit, fără avertisment; un `ok` pierdut
  ar fi ținut lucrarea în loc. Portul spune acum sesiunii că s-au pierdut octeți (al treilea apel al lui `porneste`, opțional:
  o legătură TCP nu pierde octeți). Sesiunea aruncă bucata începută; coada liniei rupte, singură, nu se citește ca o linie,
  fiindcă fiecare linie a controlerului începe cu semnul ei (`<`, `[`, `$`, `ok`, `error:`, `ALARM:`, `Grbl`). Cu ceva care
  așteaptă răspuns (o comandă în drum, o lucrare, o procedură), închide legătura cu motivul `date-pierdute` și închide portul,
  ca înainte de 3.Bo; fără nimic în drum (s-a pierdut cel mult un raport), citirea merge mai departe, cu un rând în jurnal.
- **WCO-ul nu rămâne din altă unitate.** O unitate schimbată (scrisă de om, sau alta decât cea știută) uită ultimul WCO până
  vine unul nou, deci panoul nu mai scade un WCO în mm dintr-o poziție în inch. Emulatorul trimite WCO în raportul de după
  `$13`, ca GRBL (`system_flag_wco_change`).
- Precizia din §1, corectată: trei valori rotunjite, deci circa 0,004 mm.

Probele, scrise întâi și văzute căzând: cititorul (`$Report/Inches=Off`, `$N0=…`, `$/axes/…=`), palparea la FluidNC prin
sesiune (`Off` și `On`), consola, octeții pierduți fără nimic în drum și cu un jog în drum, eroarea trecătoare care anunță
pierderea, WCO-ul după `$13` în emulator și în sesiune. Otrăvurile U26–U33 (U28, aruncarea cozii liniei rupte, a scăpat: codul
nu schimba nimic și a fost scos).

## A doua completare după recenzie (22.12.2026, felia 3.Bo-3)

Recenziile lui 3.Bo-2 (51045708002, Opus 5.5; 51045712730, Opus 5.6) au găsit că octeții pierduți lăsau legătura deschisă în
două stări care chiar așteptau ceva:

- **la o oprire M0 / M6.** Faza `bariera` nu era socotită lucrare, deci o repornire a plăcii cu bannerul rupt de eroarea de
  linie trecea neobservată. Pe un GRBL fără homing, rapoartele `Idle` de după lăsau Continuă să trimită restul programului, cu
  poziția mașinii pierdută (MPos de la 0, deci Z0 în alt loc). Acum se închide cât lucrarea are un punct de reluare
  (`cuPunctDeReluare`, care cuprinde și oprirea);
- **cât se așteaptă bannerul de după Oprește.** Pierdut chiar bannerul, sesiunea îl aștepta la nesfârșit: Pornește era oprit,
  consola stătea în coadă, iar jurnalul spunea „nimic nu aștepta răspuns”. Acum se închide și atunci.

Fraza din completarea de mai sus („fără nimic în drum, s-a pierdut cel mult un raport”) rămâne aproape adevărată (recenzia
Opus 5.6 a lui 3.Bo-3, mărunțiș): fără lucrare, fără procedură și fără banner așteptat (liber, pregătit, terminat, pierdut),
se poate pierde și bannerul unei reporniri. Legătura rămâne, iar repornirea se pierde doar din jurnal și din recitirea WCS-ului;
nici un banner citit întreg nu oprește azi Pornește în „pregătit”, deci lucrarea nu e mai expusă decât fără pierdere. Probele: trei în
`sender.inch.test.ts` (octeții pierduți la oprire și după Oprește, văzute căzând pe codul de dinainte; un `$13=1` scris imediat
după conectare, cu unitatea neștiută, care uită WCO-ul). Otrăvurile U34–U36; U13, U14 și U30, rămase VOID, reancorate.
