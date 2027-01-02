# ADR 0154: Extensia și programul verificat de om, plafonul stocării într-o tranzacție, WebRTC spus

**Starea:** acceptat pe 24.12.2026. Felia 3.Bu, a cincea din auditul din 21.12 (`docs/linii/audit-21-12.md`, constatările
despre extensii și mașină), la cuvântul owner-ului: „4 și 5 (Recommended)”. **Continuă:** ADR 0127 (gazda extensiilor),
ADR 0128 (stocarea și permisiunile), ADR 0160 (fereastra extensiei și senderul prin `HostApi`). **Documentul:** neschimbat.
**Mișcă mașina:** doar cine pornește un program: senderul trimite aceleași linii, iar fereastra cere în plus o confirmare;
probat pe emulatorul GRBL, prin extensia de probă.

**Problema.** Auditul a găsit patru locuri în care o extensie putea face mai mult decât știa omul:

- **Programul din fereastra Mașina, înlocuit pe tăcute.** `host.masina.incarca` punea programul extensiei peste cel adus de om
  cu „Fișier…” sau cu „Deschide în Mașina”, fără nicio întrebare. Omul, care verificase programul lui pe ecran, putea apăsa
  Pornește pe altul.
- **Primul Pornește din fereastră, după un program adus de extensie.** Pornirea cerută de extensie are confirmarea ei (ADR
  0160), dar butonul Pornește din fereastră pornea fără să spună că programul de pe ecran vine de la o extensie și care e
  amprenta lui.
- **Plafonul stocării, ocolit de scrieri trimise deodată.** `host.stocare.scrie` citea mărimile într-o tranzacție și scria în
  alta. Douăzeci de scrieri de 1 MB, trimise fără să aștepte una după alta, treceau toate de verificarea făcută pe aceleași
  mărimi vechi: 20 MB într-un plafon de 16 (la fel, peste 1 000 de chei).
- **WebRTC din cadrul extensiei.** Cadrul izolat n-are rețea (`connect-src 'none'`), dar CSP-ul n-oprește `RTCPeerConnection`
  în Chromium (directiva `webrtc` nu e implementată). O extensie poate deschide o legătură directă între browsere, iar textul
  ferestrei de instalare spunea că extensia nu poate trimite nimic în afară.

## Decizia

**1. Un program al omului nu se înlocuiește fără confirmare.** Când fereastra are un program care nu vine de la aceeași
extensie (`incarcatDe`), `incarca` arată fereastra de confirmare a lui cvs2 (`ConfirmareMasina`, `fel: 'incarca'`), cu
programul de acum (numele, liniile, începutul amprentei SHA-256) și cel nou; butonul „Înlocuiește” e activ după o secundă,
Escape înseamnă „Nu”. La „Nu”, extensia primește `renuntat`; dacă între timp programul s-a schimbat, `schimbat`; dacă lucrarea
a pornit, `in-lucru`. Un program adus tot de ea se înlocuiește fără întrebare, ca înainte.

**2. Primul Pornește după un program de la o extensie arată de unde vine.** Butonul Pornește din fereastra Mașina trece întâi
prin `verificaPornire`: dacă programul de pe ecran l-a adus o extensie și omul nu l-a confirmat încă (nici prin pornirea cerută
de extensie, nici aici), apare aceeași fereastră (`fel: 'verifica'`), cu numele extensiei și amprenta; la „Da”, pornirea pleacă
pe loc. Prin WiFi, fereastra confirmării arată și avertismentul căderii legăturii, iar „Da” ține loc de el: nu mai vine un al
doilea avertisment între „Da” și start (recenzia de rezervă, 3.Bu-2, mai jos). O dată confirmat (de o pornire primită de flux
după „Da”: lucrarea pornită, și oprită pe loc la un `M0` de pe prima linie; felia 3.Bu-6, 3.Bu-7), același program pornește
direct, iar un program adus de om nu cere nimic.

**3. Plafonul stocării se judecă în tranzacția scrierii.** `DepozitDate.scrie` primește o judecată (`incape`) și citește
mărimile extensiei în aceeași tranzacție readwrite în care scrie; scrie doar dacă încape și spune dacă a scris. Regula e una
singură (`incape` din `src/extensii/stocare.ts`): 16 MB pe extensie (valoarea înlocuită nu se numără) și 1 000 de chei (o cheie
înlocuită nu se numără). Douăzeci de scrieri de 1 MB trimise deodată dau acum 15 scrise și 5 refuzate cu `plin`.

**4. WebRTC se spune, nu se ascunde.** Fereastra de instalare spune că browserul nu poate opri legăturile directe ale
extensiei între browsere și că se instalează doar extensii de încredere. Constructorii (`RTCPeerConnection`) nu se șterg din
cadru: o extensie i-ar lua înapoi dintr-un `iframe` `about:blank` creat de ea, deci ștergerea ar da doar o impresie de pază.
Extensia de probă (`extensii/salut`) are sonda `webrtc`, iar proba din browser cere „PERMIS”: dacă un browser o va opri vreodată,
proba cade și textul se schimbă.

**Recenzia de rezervă (24.12, felia 3.Bu-2).** Recenzia lui 3.Bu (limita contului API atinsă, deci un recenzent de rezervă) a
găsit un ocol al punctului 2 prin WiFi. La primul Pornește din pagină, fereastra Mașina arăta avertismentul căderii legăturii;
cât stătea deschis, extensia putea schimba programul (fără întrebare, peste al ei; cu „Înlocuiește”, peste al omului), iar
„Pornește oricum” trimitea pornirea direct, fără verificare. Acum:

- „Pornește oricum” trece din nou prin `verificaPornire`: un program venit între timp de la o extensie cere întâi verificarea;
- „Da” la verificarea unui program venit de la o extensie, prin WiFi, ține loc de avertisment: fereastra confirmării l-a arătat
  deja, deci pornirea vine pe loc, fără al doilea avertisment și fără o fereastră deschisă între „Da” și pornire;
- „aceeași extensie” se judecă după id-ul ei (unic la instalare), nu după nume: o extensie din afara bibliotecii cu numele
  alteia nu-i mai înlocuiește programul fără întrebare. Numele rămâne doar de arătat.

Probele: două în browser, prin WiFi, cu controlerul simulat (căzute pe codul de dinainte), două unitare, iar serviciul dă
id-ul. Manualul spune confirmarea înlocuirii, verificarea la primul Pornește și limita WebRTC; `extensii/api.ts`, că `incarca`
poate aștepta omul.

**A doua recenzie (24.12, felia 3.Bu-3).** O recenzie independentă a lui 3.Bu-2 (tot de rezervă) n-a găsit niciun ocol al
verificării, dar a lăsat patru lucruri, făcute acum:

- **Avertismentul WiFi rămânea pe ecran după pornire.** Omul apăsa Pornește pe programul lui, prin WiFi, iar avertismentul se
  deschidea; extensia îi înlocuia programul („Înlocuiește”), iar omul apăsa din nou Pornește (nu „Pornește oricum”): „Da” la
  verificare socotea avertismentul văzut și pornea, dar caseta, cu „Pornește oricum”, rămânea deschisă cât rula lucrarea și
  după ea. Acum avertismentul socotit văzut (`avertizat`) se și închide.
- **Anularea judeca încă după nume.** Când o extensie se oprește, cadrul cerea anularea cererii ei după nume, deci o extensie
  cu numele alteia, oprită, ar fi închis cererea aceleia. Acum cererea ține id-ul extensiei (`CerereConfirmare.id`; la
  `verifica`, al extensiei de la care a venit programul), `porneste` și `reia` îl primesc, ca `incarca`, iar cadrul cere
  anularea după id. Numele rămâne doar de arătat.
- **Numele de pe ecran se schimba, programul nu.** „Fișier…”, „Ultimul export”, „Încarcă lucrarea” și rândul „Deschide
  programul în Mașina” rămâneau active cât lucrarea stătea oprită pe o eroare sau la o oprire din program, deși fluxul refuză
  atunci încărcarea. Eticheta arăta numele programului ales, fără „de la”, iar în flux rămânea cel vechi; după Oprește,
  Pornește rula programul vechi de la prima linie, sub numele nou (și, la un program venit de la o extensie, deja confirmat,
  fără nicio întrebare). Acum numele și „de la” se schimbă doar după ce fluxul a primit programul (altfel, motivul), iar cele
  patru intrări sunt oprite, cu motivul, cât lucrarea e pornită și neterminată (`lucrareInceputa`). E aceeași regulă ca a
  evenimentului `incarca` din flux, iar o probă unitară le ține la fel pe toate fazele; fluxul nu s-a schimbat.
- **„Da” la verificare nu judeca din nou contul.** Ca la pornirea cerută de extensie: un plan expirat cât stătea deschisă
  fereastra nu mai pornește, nimic nu se socotește văzut, iar fereastra spune de ce.

Probele întâi, căzute pe codul de dinainte: trei în browser (avertismentul prin WiFi; lucrarea oprită pe o eroare, cu un `G7`
pe mașina simulată, cu „Fișier…”, „Ultimul export” și rândul din paletă; „Încarcă lucrarea”) și trei unitare (anularea după id,
contul la „Da”, serviciul care dă id-ul și la `porneste` / `reia`), plus regula încărcării pe toate fazele.

**A treia recenzie (24.12, felia 3.Bu-4).** Recenzia de rezervă a lui 3.Bu-3 (patru recenzenți, fiecare cu un sceptic, cu
experimente în browser) a confirmat reparațiile, dar a găsit goluri de același fel:

- **„Pornește oricum” nu judeca planul contului.** Caseta avertismentului WiFi se vede și după ce planul a expirat (fereastra
  Mașina rămâne montată), iar pe programul omului sau pe unul deja confirmat drumul ei pornea fără să întrebe contul. Acum
  `verificaPornire` judecă întâi contul, pe orice drum din fereastră (butonul, paleta, „Pornește oricum”), iar fereastra spune
  de ce (`faraPlan`, „Planul contului tău nu include pornirea unei lucrări.”). La fel la „Da” într-o pornire cerută de o
  extensie: înainte, refuzul pleca doar spre extensie.
- **Avertismentul rămânea în stare după Deconectează** și reapărea singur, cu „Pornește oricum”, la legătura WiFi următoare,
  chiar spre altă mașină. Acum pleacă odată cu legătura (deconectată sau căzută).
- **Anularea nu prindea o încărcare încă pe drum.** Cererea `incarca` a unei extensii se face după citirea datelor, după
  montarea ferestrei Mașina (până la 10 s) și după citirea programului (SHA-256): o extensie oprită între timp își vedea apoi
  fereastra „vrea să înlocuiască programul”, iar fără program pe ecran programul ei se punea pe tăcute. Acum serviciul se
  oprește după fiecare așteptare dacă extensia s-a oprit (`ServiciiMasina.oprita`, pus de cadru), iar fereastra ține o
  generație a anulărilor pe id: o încărcare începută înaintea anulării se termină refuzată (`renuntat`), fără fereastră și
  fără program pus.
- **Motivele promise de manual:** motivul butoanelor de încărcare oprite stă acum și sub ele, la vedere (pe o tabletă, `title`
  nu se vede).
- **„Lucrarea primită”** spune extensia cum o știe cvs2 (numele ei instalat, din originea pusă de dialogul primirii), nu
  `de_la.aplicatie`, scris de ea.

Tot recenzia a arătat că nota de aici despre rândul „Pornește” din paletă era greșită: rândul judecă și el contul
(`capabilitate: 'masina'`, în registrul creat cu `contulPermite`), deci nota a plecat. Probele întâi, căzute pe codul de
dinainte: șapte în browser (cinci noi: planul expirat la „Pornește oricum” și la „Da” al unei porniri cerute de extensie,
avertismentul după Deconectează, pauza `M0` cu motivul la vedere, încărcarea încă pe drum când extensia se închide, cu bucata
ferestrei Mașina ținută la poartă; două schimbate: motivul la vedere pe o eroare, numele extensiei la „Lucrarea primită”) și
trei unitare (contul pe orice drum, încărcarea anulată pe drum, serviciul unei extensii oprite); regula încărcării pe faze are
acum fazele scrise toate, pe hârtie (`satisfies Record<Faza, boolean>`). Fluxul nu s-a schimbat.

**A patra recenzie (24.12, felia 3.Bu-5).** Recenzia lui 3.Bu-4 (două recenzii întregi și două lentile, cu scepticii lor) n-a
găsit niciun drum pe care un program să pornească fără dreptul contului, fără confirmarea omului, peste o lucrare pornită sau
după ce extensia s-a oprit. A lăsat mărunțișuri, făcute acum:

- **Refuzul planului rămânea pe ecran** după ce planul revenea și cât rula lucrarea pornită apoi, iar cu planul expirat se
  vedea de două ori (nota „fără plan” și încă o dată sub butoane). Acum motivul stă o singură dată, în notă (cu
  „Abonamentul…”), care se anunță (alertă) la fiecare refuz; nota pleacă odată cu planul expirat, iar o pornire primită de
  flux ia de pe ecran orice motiv rămas de dinainte.
- **„Pornește oricum” socotea avertismentul WiFi văzut și când pornirea era refuzată** (de plan, de verificare), deci primul
  Pornește de după nu-l mai arăta. Acum avertismentul e socotit văzut doar când pornirea a plecat (fluxul a primit-o), ca la
  „Da” în verificare.
- **O lucrare trimisă (`masina.trimite`) încă pe drum la închiderea extensiei deschidea totuși dialogul primirii**, după
  închidere (cererea așteaptă bucata dialogului). Acum serviciul nu mai cere dialogul pentru o extensie oprită, iar carcasa
  întreabă din nou (`oprita`) după ce bucata a venit: dialogul nu se mai deschide, iar răspunsul e „renunțat”.
- Două mutații scăpau: un refuz la „Da” pentru alt motiv decât planul (legătura, faza) spunea „fără plan”; verificarea
  extensiei oprite mutată înaintea citirii datelor nu era prinsă. Au probele lor.

Probele întâi, căzute pe codul de dinainte: două noi în browser (după un „Pornește oricum” refuzat de plan, planul revine:
avertismentul vine din nou, apoi lucrarea pornește și motivul pleacă; o lucrare trimisă pe drum, cu bucata dialogului ținută
la poartă) și trei schimbate (motivul o singură dată, în notă, la „Pornește oricum” și la „Da”; motivul vechi luat de pe
ecran la pornirea după pauza `M0`), plus una unitară (`trimite` al unei extensii oprite). Celelalte două unitare (refuzul
altui motiv fără „fără plan”, extensia oprită cât se citesc datele) sunt probele mutațiilor care scăpau (V12, V13) și treceau
și pe codul de dinainte: `masinaExtensii.ts` și ramura `incarca` a serviciului nu se schimbaseră (îndreptat în felia 3.Bu-6;
scria că au căzut toate trei). Fluxul nu s-a schimbat.

**A cincea recenzie (24.12, felia 3.Bu-6).** Recenzia de rezervă a lui 3.Bu-5 (nimic important; mărunțișurile, verificate de un
sceptic, unul și în browser) a lăsat:

- **Avertismentul WiFi și programul, socotite văzute înainte ca fluxul să primească pornirea.** La „Da” într-o verificare
  (`verificaPornire`), învelișul socotea avertismentul văzut și programul confirmat, apoi cerea pornirea; dacă mașina o refuza
  (Hold, ușa, Alarm, un Idle neproaspăt, o procedură în curs, după Oprește până la banner), Pornește-ul de după, cu mașina iar
  Idle, pornea fără casetă și fără verificare. Acum învelișul doar îi spune ferestrei că avertismentul a fost arătat
  (`apoi(avertizat)`), iar fereastra îl socotește văzut abia când fluxul primește pornirea, ca la „Pornește oricum” (3.Bu-5).
  La pornirea cerută de extensie (`intreaba`), la fel: fereastra află pornirea (`pornita(avertizat)`, în locul lui
  `avertizat`) doar după ce fluxul a primit-o (refuzul care venea înaintea ei, `refuzPornire`, rămâne; după el, sesiunea o mai
  poate refuza cât ține o procedură).
- **Programul rămâne neconfirmat după o pornire refuzată** (decizia cerută de recenzie). Ce a văzut omul într-o confirmare
  (programul, cu numele extensiei și amprenta, și avertismentul WiFi) se socotește văzut doar de o pornire care a plecat:
  aceeași regulă pentru amândouă și pentru orice refuz, cum era deja la planul expirat (3.Bu-3) și la refuzul de dinainte al
  pornirii cerute de extensie. Costul e o întrebare în plus după un refuz rar (mașina oprită cât stătea deschisă confirmarea);
  invers, ar rămâne o pornire fără nicio întrebare.
- **Motivul vechi rămânea sub butoane după o pornire cerută de extensie**, iar motivul „O lucrare e pornită…” rămânea și după
  capătul lucrării. Acum o lucrare pornită, oricum ar fi venit pornirea (butonul, paleta, o extensie), ia de pe ecran orice
  motiv, iar capătul ei (terminată, întreruptă, după Oprește) ia motivele care țin de ea („o lucrare e pornită…”, și „O lucrare
  e pornită: programul nou se încarcă din „Ultimul export”, după ea.”, întors în 3.Bu-7, mai jos), care nu mai sunt adevărate;
  butoanele încărcării sunt iar active.
- **Aceeași cursă ca la `masina.trimite`, pe ușa imprimantei.** Piese trimise (`imprimanta.trimite`, și răspunsul la „Din Easy
  3Draw…”) încă pe drum la închiderea extensiei deschideau fereastra Imprimanta, cu „Din Easy 3Draw”, după închidere (serviciul
  așteaptă citirea fiecărei plase, apoi aplicația le primește sincron). Acum serviciul primește `oprita`, pus de cadru, și
  întoarce „renunțat” înainte și după citirea plaselor, deci aplicația nu le mai primește; o extensie oprită nici nu se mai
  arată pe ea însăși (`imprimanta-gol`). Nimic nu se tipărea fără om.

Probele întâi, căzute pe codul de dinainte: șase în browser (prin WiFi, „Da” la verificare cu mașina pusă în Hold de pe ea, pe
butonul Pornește și după „Pornește oricum”; motivul vechi după o pornire cerută de extensie; motivul lucrării după capătul ei,
la `M0` și după Oprește, în două probe vechi; piesele pe drum, cu citirea plaselor ținută la poartă) și trei unitare (verificarea
refuzată de flux, pornirea cerută de extensie refuzată de sesiune, imprimanta unei extensii oprite). Încă una în browser
(pornirea cerută de extensie, refuzată la „Da” de mașina în Hold) trece și pe codul de dinainte: acolo refuzul venea deja
înaintea avertismentului; ține regula pe amândouă drumurile. Controlerul fals din probe primește octeții de timp real ca de la
butoanele mașinii (`timpReal`). Fluxul nu s-a schimbat.

**A șasea recenzie (24.12, felia 3.Bu-7).** Recenzia de rezervă a lui 3.Bu-6 (`c2f477598`) a găsit două lucruri importante și
unul mai vechi:

- **O pornire cerută de extensie pe un program care începe cu o pauză (`M0`, `M1`) era luată drept refuzată.** `intreaba`
  socotea pornirea primită doar în fazele în care fluxul trimite (`inFlux`), dar un program cu oprirea pe prima linie trece, în
  chiar pasul pornirii, în barieră: lucrarea pornea, iar extensia primea `faza`, avertismentul WiFi nu se socotea văzut și
  programul nu se confirma (Pornește-ul de după întreba din nou). Acum o singură regulă, `pornireaPrimita` (lucrarea pornită și
  neterminată după pornire, `lucrareInceputa`, cu bariera), judecă pornirea cerută de extensie, „Da” la verificare și butonul
  ferestrei. Decizia 2 spune acum, ca recenzia de rezervă (3.Bu-2) și codul, că prin WiFi „Da” ține loc de avertisment.
- **Refuzul lui „Deschide în Mașina” nu mai pleacă la capătul lucrării** (decizia sesiunii principale). Cu 3.Bu-6, motivul „O
  lucrare e pornită: programul nou se încarcă din „Ultimul export”, după ea.” pleca singur la capătul lucrării, dar era singurul
  semn că cererea fusese refuzată: ea nu se reia (`cerereTratata`), iar programul din Mașina rămânea cel vechi. Programul nu se
  încarcă singur la capăt (doar la cererea omului), deci motivul rămâne după capăt, până la o încărcare reușită sau o pornire
  nouă, ca restul motivelor, iar textul spune adevărul: „O lucrare e pornită: programul din „Ultimul export” nu s-a încărcat.
  Apasă din nou „Deschide în Mașina” după ea.” Motivul unui „Fișier…” refuzat cât rulează lucrarea pleacă tot la capăt (3.Bu-6).
- **Cererea „Din Easy 3Draw…” făcută cât Easy 3Draw pornea nu se uita** (mai veche). Rămânea ținută până la un „pornit” al
  extensiei cu același id: închisă înainte de „pornit”, cu altă extensie deschisă între timp, cu „Rămân” la întrebarea extensiei
  de dinainte sau după o pornire eșuată, o deschidere de mai târziu îi cerea piesele și sărea în fereastra Imprimanta, cu
  dialogul deschis. Acum cererea e doar a deschiderii pentru care a fost făcută: o deschidere a altei extensii, sau fereastra
  închisă, o uită (la începutul efectului cadrului), la fel o pornire eșuată și „Rămân”. „Rămân” nu era cerut de recenzie: e
  aceeași scăpare, găsită la reparație.
- Comentariile lui `confirmat` și `verificaPornire`, rămase la „văzut într-o confirmare”, spun regula de acum: confirmat doar
  după o pornire primită de flux.

Probele întâi, căzute pe codul de dinainte: una unitară (pornirea cerută de extensie pe un program care începe cu `M0`, apoi
`M1`: `faza` în loc de `ok`) și cinci în browser („Deschide în Mașina” cu lucrarea oprită la `M0`, apoi capătul și a doua
cerere; cererea „Din Easy 3Draw…” închisă înainte de „pornit”, cu altă extensie deschisă, cu „Rămân” și după o pornire eșuată,
cu extensia de probă `extensii/proba-e3d`, care are id-ul lui Easy 3Draw și pornește în 2 s). Martorul cererii (pleacă după
„pornit”) trece pe amândouă. Ce n-a cerut extensia se citește după un drum dus-întors pe portul ei: portul ține ordinea, deci
o cerere trimisă la „pornit” ar fi ajuns înaintea răspunsului.

**A șaptea recenzie (24.12, felia 3.Bu-8).** Recenzia lui 3.Bu-6 și 3.Bu-7 (`07b9881d6`), cu Opus, a găsit un lucru important
și unul mai vechi; a doua recenzie, generală, doar mărunțișuri:

- **Refuzul lui „Deschide în Mașina” pe drumul asincron era al lucrării** (adus de 3.Bu-6). Refuzul rămânea doar când lucrarea
  era deja pornită la cerere; pornită cât se citea exportul (amprenta SHA-256), fluxul refuza încărcarea abia după, iar motivul
  ieșea „al lucrării” și pleca la capăt: programul vechi rămânea în Mașina fără niciun semn, iar Pornește-ul următor îl tăia
  iar. Acum felul refuzului urmează cererea, nu refuzul fluxului: încărcarea cerută de „Deschide în Mașina” (`dinCerere`) e
  refuzată cu motivul cererii, pe ambele drumuri, același text. Motivul are acum un fel (`lucrare`, `cerere`).
- **Textul motivului e adevărat și după capăt:** „Cât rula o lucrare, programul din „Ultimul export” nu s-a încărcat; apasă
  din nou „Deschide în Mașina” după ea.” (cel din 3.Bu-7 spunea „O lucrare e pornită” și după capăt).
- **Refuzul planului nu mai ia refuzul cererii** (`faraPlan`): programul exportat tot nu s-a încărcat.
- **Piesele trimise la imprimantă cât rulează o lucrare CNC nu mai schimbă fereastra** (mai vechi, din 3.Cu-2; alegerea
  sesiunii principale, de spus owner-ului). O extensie cu `imprimanta` putea chema `imprimanta.trimite` oricând, și dintr-un
  temporizator: aplicația sărea în fereastra Imprimanta, iar Mașina, cu Oprește, dispărea de sub om. Acum, cât e o lucrare
  pornită (`lucrarePornita`) și altă fereastră e în față, carcasa răspunde `in-lucru` (`TrimiteImprimantaCarcasa`); gazda
  extensiilor ține piesele (ultima trimitere), pune un semn pe fila Imprimanta și o bandă în rândul benzilor imprimantei, „…
  a trimis piese la imprimantă”, cu „Deschide Imprimanta”, care le trimite din nou, cu `oricum`. Extensia primește tot
  `deschis` (piesele au ajuns la aplicație). Cu fereastra Imprimanta în față, sau fără lucrare, ca înainte. Banda și semnul
  stau în bucata extensiilor, nu în pornire.
- **O cerere „Din Easy 3Draw…” făcută cu Easy 3Draw deja eșuat nu se mai ține** (alegerea sesiunii principale): i se arată
  starea, cu ieșirile ei, iar „Pornește din nou” nu mai cere piesele.
- `M6` era pomenit greșit în 3.Bu-7 (cod, ADR, fișă): un `M6` adus de o extensie e refuzat la încărcare (`m6-strain`), iar
  unul exportat trece întâi prin golire, deci doar `M0` și `M1` intră direct în barieră. Îndreptat.
- Proba unitară care lega `pornireaPrimita` de `lucrareInceputa` (definiția funcției) e acum proba drumului ferestrei, cu un
  program care începe cu `M0`, și spune presupunerea regulii: înaintea unui start, faza nu e o lucrare pornită.

Probele întâi, căzute pe codul de dinainte: patru în browser (cursa forțată, cu amprenta SHA-256 ținută la o poartă până după
„Deschide în Mașina”, iar refuzul cerut și după capăt; refuzul planului cu refuzul cererii pe ecran; piesele trimise de
extensie cât rulează o lucrare, cu fereastra Mașina în față, apoi cu fereastra Imprimanta; cererea pe o extensie eșuată).
Proba unitară a drumului ferestrei trece și pe codul de dinainte: ține regula comună.

**A opta recenzie (24–26.12, felia 3.Bu-9): poarta extensiilor.** Cele două recenzii ale lui 3.Bu-8 (`11d97f470`), cu Opus și
generală, au găsit trei lucruri importante de același fel: o extensie putea lua Oprește de sub mână. Un „imprimanta-piese”
necerut (o extensie își poate prinde portul cu `MessagePort.prototype.postMessage` și trimite ce vrea, oricând, și doar cu
`stocare`) ajungea la `imprimanta-gol`, deci la fereastra extensiei; `forme.propune` mutea aplicația în Proiectare, cu fereastra
modală Importă; `masina.trimite` deschidea dialogul primirii peste Mașina, cu aplicația inertă, fără nicio rărire. Garda din
3.Bu-8 (piesele imprimantei) era una singură, pusă pe un drum. Acum regula e una, pentru toate drumurile (alegerea sesiunii
principale, de spus owner-ului):

- **Regula.** Cât mașina se mișcă (o lucrare pornită: `lucrarePornita`, cu pauza, bariera `M0` / `M1`, golirea și `M6`; sau o
  procedură pornită de om: palparea, zero-ul, WCS-ul; ori o mișcare a omului, jog-ul și homing-ul, văzută în raportul mașinii
  sau ca o comandă încă în drum), nicio acțiune venită de la o extensie nu schimbă fereastra și nu deschide un dialog sau o
  fereastră modală.
- **O singură poartă** (`src/extensii/poarta.ts`, pură, în bucata extensiilor): toate intrările extensie → interfață trec prin
  `treci`. Cât mașina stă, cererea se face pe loc, iar una mai veche de același fel, rămasă în bandă, pleacă cu „renunțat”. Cât
  se mișcă, cererea intră în banda extensiilor; cea nouă de același fel o înlocuiește pe cea veche (care primește „renunțat”) și
  o spune („a trimis din nou”). Întrebarea „se mișcă?” se citește direct din sesiune, în clipa cererii
  (`MasinaPentruExtensii.seMisca`, `masinaSeMisca`), nu din `lucrarePornita`, scris de un efect al ferestrei.
- **Inventarul** (`INTRARI_EXTENSIE`): fiecare mesaj pe care cadrul îl primește și fiecare serviciu al lui `host.cere`, cu ce
  poate face în interfață: `nimic`, `fereastra-ei` (`host.inchide`) sau felurile benzii (`confirmare`: `masina.incarca`,
  `porneste`, `reia`; `lucrare`: `masina.trimite`; `import`: `forme.propune`; `imprimanta`: `imprimanta.trimite` și
  `imprimanta-piese`; `extensie`: „Din Easy 3Draw…” fără piese). Cadrul își alege mesajele din inventar (`TipMesajCadru`, cu
  `never` la capătul comutatorului), iar proba unitară cere fiecărei intrări cu poartă o probă și citește din sursă cazurile
  cadrului, serviciile și metodele Mașinii: o intrare nouă fără clasificare, ori cu poartă și fără probă, nu trece.
- **Carcasa face schimbarea prin ușa primită** (`PoartaUi`, `poartaGazde.ts`): fereastra Importă, fereastra Imprimanta cu
  dialogul pieselor, dialogul primirii, fereastra extensiei, iar în fereastra Mașina confirmările unei porniri, ale unei reluări
  și ale unei înlocuiri. O confirmare arătată din bandă se judecă din nou (extensia oprită, altă confirmare deschisă, alt
  program sau altă stare, un program care se încarcă): altfel ar fi întrebat de un program pe care omul nu-l mai vede.
- **„imprimanta-piese” doar cerut:** cadrul ține câte cereri „Din Easy 3Draw…” a trimis (`cereriImprimanta`) și primește câte un
  răspuns pe cerere; restul se aruncă. Un răspuns gol întârziat (`laCerere` n-are termen) trece și el prin poartă: decizia de
  mai jos din „Ce nu s-a făcut” („urmarea unei cereri a omului”) nu mai ține, fiindcă răspunsul poate veni oricând.
- **`host.inchide` cât mașina se mișcă,** cu fereastra extensiei în față: după ea vine Mașina, nu Proiectarea (închiderea de
  către om, cu ×, rămâne ca înainte).
- **Pornirea cerută de extensie** se refuză cât ține o procedură a omului (`refuzPornire`: `procedura`), deci nu mai e întrebat
  omul o pornire pe care sesiunea ar refuza-o după „Da”. O reluare cerută cât lucrarea stă în pauză așteaptă mereu în bandă.
- **Banda** stă în bara de jos (`#loc-banda-extensii`, în `footer.jos`): ferestrele sunt în rândurile grilei de deasupra, deci
  apariția ei nu mută nimic din fereastra Mașina și nu acoperă Oprește sau Pauza (probat la 1024, 1280 cu fontul lat, 1920, în
  Clasic și pe telefon). Fiecare cerere arată numele extensiei instalate, cu semnul ei, și „(extensie)” (nume din manifest de
  rezervă), ca o extensie să nu vorbească în numele aplicației; butonul acțiunii („Deschide Imprimanta”, „Deschide Importul”,
  „Vezi lucrarea primită”, „Vezi cererea”, „Arată extensia”), cu marginea și fondul butoanelor benzilor, și × („Renunță la
  piese”…). Desenul rămâne în bandă după închiderea extensiei (a ajuns la aplicație); piesele pleacă, cu vestea „… s-a închis,
  deci piesele ei n-au mai ajuns la imprimantă” (din 3.Bu-15: plasele se citesc abia după ușă, iar o extensie oprită nu mai
  trimite nimic); confirmarea, lucrarea și vestea pleacă cu ea (`opresteExtensia`). Textul spune ce s-a întâmplat, la timpul trecut, deci e adevărat și după capătul lucrării.
  Semnul de pe fila Imprimanta n-are lățime, ca meniul să nu treacă pe alt rând.
- **Cât se încarcă un program** (amprenta SHA-256 se socotește), Pornește, Reia, celelalte încărcări („Ultimul export”,
  „Fișier…”, „Încarcă lucrarea”, „Deschide în Mașina”, rândurile din paletă) și „Pornește oricum” stau oprite, cu motivul „Se
  încarcă un program” sub butoane; o pornire cerută de extensie se refuză (`se-incarca`). Altfel un clic dat cât se citea
  programul cerut pornea programul vechi (cursa forțată a celor două recenzii, R1 și R2).

Probele întâi, roșii pe `11d97f470` și verzi acum: douăsprezece în browser
(`test/e2e/extensii.poarta.spec.ts`, cu extensia de probă `extensii/proba-rea`, care își prinde portul: D, E, E3, P1, P2; E2,
P2b; F și F2; P3, cu `extensii/proba-e3d` și răspunsul gol întârziat; G și P4; `host.inchide`; G2 și P5 în cinci așezări),
patru în `extensii.masina.spec.ts` (încărcarea forțată la o poartă pe „Deschide în Mașina”, „Ultimul export”, „Fișier…” și
paletă: R1, R2, A5) și banda pieselor în `imprimanta.easy3draw.spec.ts`. Pe codul vechi, F, F2 și închiderea cad pe fereastra
schimbată, R1 și R2 pe Pornește activ, restul întâi pe bandă. Unitar, `test/unit/extensii.poarta.test.ts` (15). Reluarea cerută
de extensie, din proba senderului, așteaptă acum în bandă.

**A noua recenzie (26.12, felia 3.Bu-10): mișcările pe care poarta nu le vedea, dialogul fără ieșire, banda pe telefon,
întrebarea închiderii.** Cele două recenzii ale lui 3.Bu-6…9 (`ba99a2a3d`) au găsit, în ordinea owner-ului:

- **Jog-ul abia confirmat.** GRBL confirmă `$J=` cu `ok`, iar raportul care spune `Jog` vine abia la cererea următoare (~200 ms);
  între ele, poarta vedea un Idle vechi și o cerere a extensiei schimba fereastra. Acum, cu legătura deschisă, mașina se mișcă și
  cât ultimul raport nu e proaspăt (o comandă a primit răspuns după el), cât nu există încă un raport și cât o comandă stă în
  coada senderului (`masinaSeMisca`). Probat unitar pe flux și în browser, cu controlerul fals care nu mai răspunde la `?`
  (`rapoarte`), deci ordinea rea vine la fiecare rulare.
- **Axul lăsat pornit.** Un program fără `M5` la capăt lasă axul să meargă după „terminat”. Alegerea: **axul pornit înseamnă
  că mașina se mișcă.** Starea axului se citește din raport: câmpul `A:` (S, C) vine în GRBL 1.1 doar odată cu `Ov:` (o dată la
  10 rapoarte în repaus și la 20 în mișcare, imediat după o schimbare a axului, a răcirii sau a corecțiilor), deci un `Ov:` fără
  `A:` spune axul oprit, iar un raport fără niciunul nu schimbă ce se știe (`StareFlux.ax`, null până la primul `Ov:`, oprit la
  banner). Un controler care nu trimite `Ov:` lasă starea necunoscută: atunci axul nu ține mașina „în mișcare”. Emulatorul și mașina
  simulată trimit acum `Ov:` și `A:` ca `report.c` (proba lor, pe șirurile exacte). `$G` (M3 / M4) nu se cere: ar fi o comandă în
  plus la fiecare câteva rapoarte, în fluxul altui program.
- **Dialogul primirii fără ieșire.** O lucrare nouă a extensiei înlocuia cererea al cărei dialog era deschis din bandă, iar
  dialogul rămânea pe cea veche: „Nu” și Escape nu mai găseau cererea, deci aplicația stătea inertă, cu Oprește sub ea. Acum
  poarta stă înaintea dialogului (`cererileLucrarii.ts`, scos din dialog ca proba să-l judece fără React): o cerere devine a
  dialogului doar când el se deschide, o lucrare venită cât e deschis primește `ocupat` (`masina:ocupat`), iar „Nu” și Escape îl
  închid oricum. **Regula: niciun dialog modal deschis cât mașina se mișcă nu poate rămâne fără ieșire.**
- **Banda pe telefon.** Banda creștea rândul de jos (la 390 × 800, o cerere îl ducea de la 30 la 137 px, patru îl scoteau pe
  Oprește din ecran; pe calculator, patru cereri luau 218 din 768 px). Acum banda stă pe un singur rând, cât un cip al rândului
  (30 px), iar locul ei pornește de la lățimea 0, deci nu trece pe un rând nou: cu o cerere, pe calculator, elementul ei, cu
  textul tăiat cu „…”; de la două cereri, sau sub 40 rem, un singur buton, „N cereri ale extensiilor”, care desface lista
  deasupra rândului de jos (peste fereastră, doar la clicul omului; Escape și un clic în afară o strâng). Cheia unui element e
  felul lui (nu numărul cererii), deci o cerere nouă de același fel nu-l reface: un clic pornit pe el nu se pierde, iar cititorul
  de ecran nu-l anunță ca pe unul nou. Proba măsoară fără derulare (o singură derulare a omului, înaintea benzii, la 360 × 640),
  cu una și cu patru cereri, la 1024, 1280 (fontul lat), 1920, în Clasic, în Atelier, la 390 × 800, la 360 × 640 și în Atelier
  pe telefon: rândul de jos își ține înălțimea, iar sub centrul lui Oprește e Oprește.
- **Întrebarea închiderii** („are lucru nesalvat”) e un dialog modal care vine după salvările extensiei, până la 5 s după ×,
  deci poate veni cât omul a trecut în Mașina. Trece acum prin poartă, ca un fel nou al benzii, `inchidere` (inventarul:
  `mesaj:inchidere-gata`), cu „Vezi întrebarea” și „Rămâne deschisă” (× e „Rămân”); pleacă odată cu extensia.
- **Proba instabilă a completului lui 3.Bu-9** (rularea 51940414955, `extensii.poarta.spec.ts`, F / F2: al treilea „fals” nu
  plecase): după clicul pe fila extensiei, clicul dat imediat în cadru ajungea la elementul `iframe` al paginii, nu la buton
  (cursa știută din `clicDupaReaparitie`). Proba forțează acum ordinea rea (un clic la mijlocul butonului imediat după filă) și
  repetă clicul doar dacă n-a ajuns; aplicația nu era greșită.

Probele întâi, roșii pe `ba99a2a3d`: în browser, jog-ul abia confirmat, axul lăsat pornit, dialogul primirii cu lucrări noi,
banda (opt așezări) și întrebarea închiderii; F / F2 cu ordinea rea forțată. Unitar, mișcarea pe flux (Idle vechi, fără raport,
coada, axul), cererile dialogului primirii și întrebarea închiderii în inventar (`extensii.poarta.test.ts`, 18), `Ov:` / `A:` în
emulator.

**A zecea recenzie (26.12, felia 3.Bu-11): versiunea nouă, descărcările, lucrările aplicației care a deschis fila, numele.**
Restul recenziilor lui 3.Bu-6…9 (`ba99a2a3d`):

- **Versiunea nouă instalată de om mutea fereastra.** O versiune nouă peste extensia deschisă o repornește, iar carcasa o aducea
  în față, oricare ar fi fost fereastra omului (de pildă instalată din bibliotecă cât stătea în Mașina, lângă Oprește). Acum
  redeschiderea aceleiași extensii (`reluata`) nu schimbă fereastra: în față rămâne ce era în față, iar extensia vine în
  fereastra ei doar dacă era deja acolo.
- **Descărcările nu treceau prin poartă.** `descarcari.salveaza` poate deschide fereastra „Salvează ca” a browserului, care
  blochează pagina, cu Oprește sub ea. Acum, cât mașina se mișcă, fișierul așteaptă în bandă (felul nou `descarcare`, cu numele
  fișierului, „Descarcă” și „Renunță la fișier”), iar extensia primește răspunsul pe loc, ca înainte. Fișierul a ajuns deja la
  aplicație, deci rămâne în bandă și după închiderea extensiei; un fișier nou îl înlocuiește pe cel de dinainte.
- **Lucrările aplicației care a deschis fila** (protocolul „cvs2-lucrare” de la `window.opener`, ADR 0126; doar în afara
  instanței live) treceau pe lângă poartă. Acum, cu dialogul închis, o lucrare a ei așteaptă în bandă ca una trimisă de o
  extensie, cu numele aplicației și „(aplicația care a deschis fila)”; „Renunță” îi răspunde „renunțat”. Cu dialogul deschis, o
  lucrare nouă îl înlocuiește, ca înainte (omul care apasă din nou „Trimite” vrea ultima variantă).
- **Numele unei extensii se putea da drept altceva.** Un nume cu caractere de direcție (care întorc textul de după ele), fără
  lățime, de control sau cu ghilimele (care ar închide citatul în care aplicația pune numele) se refuză acum la citirea
  pachetului (`NUME_OPRIT`, motivul „manifest”, detaliul „nume”), la fel un nume cu spații la margini. Fereastra confirmării
  pornirii arată semnul extensiilor (piesa de puzzle a butonului Extensii, nu semnul ales de extensie) și „(extensie)” lângă
  nume, ca banda.
- **Cererile amânate se judecă din nou la clicul din bandă.** Desenul propus și piesele trimise la imprimantă nu se mai deschid
  peste un dialog deschis între timp (sau peste fereastra Importă), iar desenul nici pe o filă trecută între timp doar pe citire;
  ușa le lasă atunci fără nimic de făcut (extensia a primit deja răspunsul). Piesele trimise cu un dialog deschis primesc
  `ocupat`, ca desenul. Importul pornit din bandă e cel de acum (`pornesteImportRef`), nu cel din clipa cererii.
- **Inventarul intrărilor** citește acum și metodele serviciilor `forme`, `imprimanta`, `descarcari` și `stocare`, nu doar ale
  mașinii: o metodă nouă fără locul ei în inventar cade în probă.
- **O probă veche, căzută din 3.Bu-9 fără să fie spusă** (`trenulet.spec.ts`, „pe mașină, prin cvs2”, în completul 51940414955,
  lângă F / F2): reluarea cerută de Easy 3Draw cât lucrarea e în pauză așteaptă în bandă (lucrarea e tot pornită), deci proba o
  deschide acum de acolo. Aplicația era cum spune ADR-ul.
- **Proba benzii, căzută în completul lui 3.Bu-10** (rularea 51952860807, la 360 × 640): cu fontul lat al Linux-ului, patru
  cereri trec de înălțimea listei (`max-height`), care se derulează în ea, iar ultima (piesele) nu se vedea fără derularea
  listei. Lista se derulează cum e făcută; proba ajunge acum la ultima cerere derulând lista (fereastra și Oprește rămân pe loc,
  măsurat) și forțează fontul lat la 360 × 640, deci aceeași ordine rea vine pe orice sistem.

Probele întâi, roșii pe `1eb962830`: în browser, versiunea nouă instalată din bibliotecă cât omul stă în Mașina
(`extensii.stari.spec.ts`), descărcarea cât rulează o lucrare și piesele trimise cu Setările deschise
(`extensii.poarta.spec.ts`), lucrarea aplicației care a deschis fila (`primire.spec.ts`). Unitar, numele oprite
(`extensii.pachet.test.ts`), descărcarea și lucrarea aplicației prin poartă și inventarul serviciilor
(`extensii.poarta.test.ts`, 20). Textele confirmării, cu „(extensie)”, în probele senderului prin extensie.

**Invariantele porții (26.12, felia 3.Bu-12).** După douăsprezece runde, fiecare cu un caz nou din aceeași familie (o cale care
deschide un dialog modal, schimbă fereastra sau acoperă Oprește cât mașina se mișcă), familia se închide prin două reguli,
fiecare cu proba ei generală, condusă de inventar:

1. **Nicio intrare care nu vine de la omul din fața ecranului nu deschide un dialog modal, nu schimbă fereastra și nu acoperă
   Oprește cât mașina se mișcă.** Intrările sunt inventarul extensie → interfață (`INTRARI_EXTENSIE`) și, nou,
   inventarul paginii (`INTRARI_PAGINA`: ancorele `#instaleaza=`, `#biblioteca=`, `#biblioteca` și lucrările aplicației care a
   deschis fila). Proba (`test/e2e/extensii.invariante.spec.ts`) le provoacă pe toate, cu o lucrare în mers, apoi în pauză,
   apoi cu legătura pierdută și axul pornit, la 1280 × 720, 390 × 800 și 360 × 640 (fontul lat): după fiecare, nicio fereastră
   modală (`.aplicatie[inert]`, `aria-modal`), fereastra tot Mașina, iar la centrul lui Oprește (cu legătura pierdută, al lui
   „Mașina simulată”) `elementFromPoint` dă chiar butonul, cu banda strânsă și cu lista desfăcută. O intrare nouă în inventar
   fără provocarea ei face proba să cadă (tipul cere toate cheile, iar o probă unitară compară cheile).
2. **Orice fereastră modală deschisă de om cât mașina se mișcă are o ieșire, Escape și un buton, în orice stare a ei**, și cât
   lucrează (descarcă, verifică). Proba deschide fiecare fereastră a extensiilor de două ori (biblioteca, refuzul „după lucrare”,
   linkul din bandă, lucrarea primită cât se verifică, întrebarea închiderii, confirmarea reluării) și o închide o dată cu
   Escape, o dată cu butonul ei. Și o regulă de construcție: **un dialog nu așteaptă niciodată o cerere din bandă.**

**A unsprezecea recenzie (26.12, felia 3.Bu-12).** Cele două recenzii ale lui 3.Bu-10 și 3.Bu-11 (`98fc3c380`) au găsit trei
lucruri importante aduse de felie și câteva ale siguranței. Reparate, după invariantele de mai sus:

- **Actualizarea cu lucru nesalvat cât mașina se mișcă bloca aplicația:** fereastra instalării aștepta întrebarea închiderii,
  pusă în bandă sub fereastra modală. Acum, cât mașina se mișcă, nicio extensie nu se instalează și nu se actualizează: din
  meniu, din bibliotecă, dintr-un fișier, dintr-un `.zip` lăsat pe pagină și dintr-un link, refuzul „după lucrare” vine înaintea
  oricărei ferestre (`cereInstalare`, fereastra `DupaLucrare`, cu Închide și Escape), iar `inainte` întoarce `dupa-lucrare`
  (`RaspunsInainte`) chiar înaintea salvărilor extensiei. Renunță și Escape merg în orice pas al instalării (și cât se descarcă
  pachetul, și cât își salvează extensia lucrul): semnalul ferestrei (`AbortController`) oprește întrebarea și scrierea.
- **Dialogul lucrării se închidea pentru altă cerere:** verificarea unei cereri înlocuite, terminată după, închidea dialogul
  cererii noi, iar cererea nouă rămânea „cea care așteaptă”, fără dialog, deci extensiile primeau `ocupat` pentru totdeauna, iar
  o lucrare a aplicației care a deschis fila deschidea dialogul direct, peste Oprește. Acum dialogul se închide doar dacă încă
  arată cererea lui (`onInchide(c)`), cheia lui e numărul cererii, iar Renunță și Escape merg și cât se verifică fișierele.
- **Pe telefon, lista benzii acoperea Oprește:** lista se așază, la fiecare cadru cât e deschisă, între butoanele de sub mâna
  omului (`data-sub-mana`: Oprește, Pauza, eliberarea, conectarea) și bara de jos, ori, când acolo nu încape, deasupra lor
  (prin CSSOM, fără stiluri scrise în pagină, pe care CSP-ul le oprește).
- **Pe banda de un rând, un nume lung tăia „(extensie)”:** cine a cerut („Extensie”, „Aplicație”, „Link”, cu semnul) stă înaintea
  textului, fără să se strângă; textul întreg e în sfat.
- **Legătura pierdută lăsa poarta deschisă:** sesiunea ține `oprireNeconfirmata` când legătura se închide fără o oprire
  confirmată (o lucrare pornită, o procedură, o comandă în drum, un raport care nu e `Idle` / `Alarm` proaspăt, axul pornit sau
  nespus); `masinaSeMisca` o socotește în mișcare până la o reconectare cu mașina oprită, ori până la „Mașina s-a oprit”, în
  fereastra Mașina.
- **`masina.incarca` citea programul pe firul principal înaintea oricărei uși** (32 MB: ~3 s). Acum judecata porții vine
  întâi: peste un alt program, datele se citesc abia când ușa se deschide (clicul omului); într-un sender gol, cât mașina se
  mișcă, nu se citesc (`in-miscare`); câte o citire în curs pe extensie (`ocupat`). Citirea într-un worker n-a încăput în felie.
- **Ancorele deschideau ferestre modale fără poartă:** trec prin poartă, ca fel nou al benzii, `link` („Link”, cu Deschide).
- Mărunțișurile: „Deschide” cerut de om după o instalare aduce extensia în față (`reluata` doar la redeschiderea singură);
  piesele trimise cu un dialog deschis așteaptă în bandă, nu se pierd (banda nu mai minte „n-a trimis nicio piesă”); numele
  aplicației care a deschis fila trece prin `NUME_OPRIT` (mutat în `numeOprit.ts`, singur), care prinde acum și U+00AD și
  caracterele-etichetă U+E0000–E007F; `numeCurat` scoate ghilimelele („ ” « » “ ‟ ″) din numele fișierelor.

Probele, scrise întâi: proba generală și a doua invariantă (`extensii.invariante.spec.ts`), actualizarea și instalarea cât
mașina se mișcă și renunțarea în orice pas (`extensii.stari.spec.ts`), dialogul lucrării cu verificarea ținută
(`primire.spec.ts`); unitar, legătura pierdută pe mașina simulată (`masina.oprire.test.ts`), inventarul paginii și citirea după
ușă (`extensii.poarta.test.ts`), numele (`primireLucrare.test.ts`, `extensii.pachet.test.ts`, `extensii.descarcari.test.ts`).
Probele care instalau o extensie după pornirea lucrării o instalează acum înaintea ei.

**A douăsprezecea recenzie (27.12, felia 3.Bu-13).** Cele două recenzii ale lui 3.Bu-12 (`ade4f2ed5`), una de rezervă și una
cu Opus, au găsit un lucru important adus de felie (o cursă între judecată și scriere) și câteva găuri ale regulii opririi
confirmate. Reparate:

- **Programul se putea schimba cât se citeau datele (TOCTOU).** `masina.incarca` judeca „sender gol” sau „programul ei” înaintea
  citirii (`await citeste()`) și scria după, fără să se uite din nou: între timp omul putea încărca alt program, ori altă
  extensie își putea pune programul, iar prima îl înlocuia pe tăcute. Acum judecata `ocupat` / `in-lucru` vine înaintea citirii
  și se reia după ea: dacă programul din fereastră nu mai e cel de la începutul citirii (sau nu mai e al aceleiași extensii),
  cererea primește `masina:schimbat`, nu întrebarea. **Alegerea: `schimbat`, nu confirmarea.** O cerere nouă a extensiei trece
  pe drumul obișnuit, deci peste un program al omului (sau al altei extensii) ajunge la confirmare; o extensie nu poate ține
  fereastra deschisă cerând mereu peste propriul program, fiindcă are cel mult o citire în curs (`citesc`, `ocupat`), iar o
  cerere care întâlnește un program schimbat se închide fără dialog. Proba prinde și cazul a două extensii (A citește, B citește,
  B își pune programul, A primește `schimbat`).
- **`in-miscare` imediat după orice `ok`.** Fiecare `ok` face raportul vechi (`proaspat = false`), deci o cerere venită chiar
  după o comandă era refuzată, deși mașina stătea. Când singurul obstacol e raportul vechi (`doarRaportVechi`), `incarca`
  așteaptă raportul următor, cel mult `ASTEAPTA_RAPORT_MS` (1 s; raportul vine la 200 ms), apoi judecă din nou; fără raport,
  refuză. Proba senderului prin extensie nu mai reîncearcă: poarta se deschide la ~400 ms după Oprește (primul Idle vine la
  ~200 ms după reset, dar `ok`-ul lui `$G` îl face vechi; „pierdut” e faza fluxului, nu a legăturii).
- **Regula axului, una singură.** Un controler fără `Ov:` lăsa axul nespus, deci un Deconectează al omului punea semnul opririi
  neconfirmate, iar semnul nu se mai ridica la reconectare. Acum: la conectare, răspunsul lui `$G` (`[GC:… M3/M4/M5 …]`) spune
  axul (`axDinGc`); la deconectare, axul redevine nespus (`ax = null`, ca să nu treacă o stare veche dincolo de legătură); un
  `Idle` proaspăt cu axul știut oprit ridică semnul; un Deconectează al omului cu mașina oprită și raportul proaspăt nu-l pune,
  nici cu axul nespus (omul a oprit-o cu mâna lui); o legătură pierdută cere axul știut oprit. Fereastra Mașina spune motivul și
  cât e legată, cu semnul încă pus (starea și axul), iar „Mașina s-a oprit” rămâne doar fără legătură. Probele fiecărei
  condiții, una câte una: procedura, comenzile în drum, coada, raportul proaspăt, `Idle` / `Alarm`, axul, legătura pierdută într-un
  jog, într-o palpare și cu o comandă în drum.
- **`actualizeazaDinMeniu` judeca „după lucrare” doar la început.** Acum se judecă din nou chiar înaintea scrierii, iar o
  lucrare pornită cât se descarcă pachetul oprește actualizarea cu același text; redeschiderea extensiei după înlocuire se sare
  cât mașina se mișcă.
- **`imprimanta.trimite` citea piesele înaintea ușii.** Acum se judecă întâi doar antetul fiecărei piese (8 octeți: „CVD1” și
  numărul triunghiurilor, față de mărime și de `TRIUNGHIURI_MAXIME`), iar piesele se citesc abia după ce ușa se deschide, câte o
  citire pe extensie (`ocupat`); o piesă cu numere care nu sunt finite e refuzată la citire.
- **Renunță în timpul scrierii în IndexedDB.** Alegerea: scrierea se oprește (tranzacția primește `abort()`), deci extensia nu se
  instalează și nu se actualizează. Rămâne o fereastră de câteva milisecunde după `commit`, în care Renunță nu mai poate întoarce
  scrierea (în „Ce nu s-a făcut”). Instalarea dintr-un clic din pagina bibliotecii are acum același semnal ca fereastra.
- **Navigarea filei care a deschis aplicația** (`window.opener.location`) poate cere `beforeunload` peste Oprește. Nu se poate
  opri din aplicație: e o intrare cunoscută a paginii, neacoperită (`INTRARI_NEACOPERITE`, în inventar, cu `[]`), iar proba
  generală o socotește separat.
- Mărunțișurile: `in-miscare` în `extensii/api.ts` și în Easy 3Draw (18.91.0, în ambele limbi); o singură listă de caractere
  oprite (`CARACTERE_OPRITE`), comună lui `NUME_OPRIT` și lui `numeCurat` (semnele de direcție devin acum `_` în numele
  fișierelor), cu umplutorii Hangul (U+115F, U+1160, U+3164, U+FFA0); `confirma-oprirea` are `data-sub-mana`; proba generală
  judecă și colțurile lui Oprește, nu doar centrul; comentariul despre citire spune că o citire din bandă ține firul principal
  (~3 s la 32 MB).

Probele, scrise întâi: cursa (`masina.toctou.test.ts`: pe codul de dinainte, patru din cinci au căzut: senderul gol, peste
programul ei, două extensii, drumul `Blob`), gărzile opririi (`masina.oprire.garzi.test.ts`), piesele imprimantei după ușă
(`extensii.imprimanta.test.ts`), numele (`extensii.descarcari.test.ts`), renunțarea în timpul scrierii, instalarea dintr-un clic
și actualizarea oprită de lucrare (`extensii.stari.spec.ts`). Proba generală a porții (`extensii.invariante.spec.ts`), rulată pe
`c3d9b77ae` (dinaintea lui 3.Bu-12, cu inventarul paginii adăugat), cade: la 1280 px, „Instalează” din ancoră lasă aplicația
inertă; la 390 px și la 360 px cu fontul lat, lista benzii acoperă Oprește (în colțuri). Pe vârful nou trece, în toate trei
aranjamentele.

**A treisprezecea recenzie (27.12, felia 3.Bu-14): poarta, după fiecare așteptare.** Dubla recenzie a lui 3.Bu-13 (`0d43950e5`)
a găsit, amândouă, aceeași clasă de gaură: după o citire asincronă, poarta nu se mai întreba. `masinaSeMisca` se judeca o singură
dată, înaintea citirii; dacă omul pornea un jog, un homing, o palpare sau un G0 cât se citea programul (un Blob de 32 MB din cadru:
110–150 ms în Edge, apoi amprenta), programul se punea cu mașina în mișcare (drumul direct), confirmarea (`ConfirmareMasina`,
modală) se deschidea peste ea, iar la imprimantă fereastra se schimba după `await piese()` (o regresie a lui 3.Bu-13: pe
`ade4f2ed5`, schimbarea era sincronă în ușă).

**Regula, una singură pentru toate drumurile cu așteptări după ușă** (`deOm` din `PoartaUi`, judecat în `usa`, `src/extensii/poarta.ts`;
**înlocuită în felia 3.Bu-16**: `deOm` a plecat, vezi „A cincisprezecea recenzie”):
ușa îi spune pasului dacă a deschis-o omul, din bandă (`fa(deOm)`), ori poarta, pe loc. După fiecare așteptare, pasul următor
trece iar prin ușă, cu `deOm` de la pasul dinainte: deschisă de om cu mașina în mișcare, merge (omul a cerut-o peste mișcare);
deschisă pe loc, poarta judecă din nou, sincron cu pasul, deci cu mașina pornită între timp pasul așteaptă în bandă, până la
clicul omului. (Îndreptată în 3.Bu-15: până atunci, orice clic pe bandă dădea `deOm`, și unul dat cu mașina oprită; vezi „A
paisprezecea recenzie”.) Pe drumul direct (fără ușă), aceeași judecată dă
`in-miscare`: după citirea datelor (înaintea verificării, a cărei parte sincronă ține ~3 s la 32 MB) și înaintea programului pus.
La confirmare și la imprimantă, regula se aplică de două ori: înaintea verificării (pentru imprimantă, a plaselor) și înaintea
ferestrei; verificarea și fereastra încep chiar în pasul porții. Cât o cerere citită așteaptă în bandă, locul extensiei (o citire
în curs) e liber: o cerere nouă a ei o înlocuiește acolo, ca orice cerere nouă. Ușa și citirea pieselor de imprimat au trecut din
`App.tsx` în cadrul extensiilor (`laImprimanta`), iar carcasa dă doar starea (un dialog deschis) și fereastra.

Mărunțișurile:

- **`StrictMode` în dezvoltare:** semnalul ferestrelor instalării și bibliotecii (`useState(() => new AbortController())`, oprit la
  demontare) era oprit chiar de la montare, fiindcă `StrictMode` montează, demontează și montează din nou, deci în `vite dev`
  instalarea nu făcea nimic. Acum `useSemnalFerestrei` face un controler nou la fiecare montare de după o demontare. Producția nu
  era atinsă.
- **`$G`-ul sesiunii în drum** (la primul Idle după banner, după o lucrare, după o comandă a omului) e socotit, ca raportul vechi,
  o piedică de așteptat (`doarRaportVechi`), nu un refuz pe loc: pe serial sau WiFi, el ține cât un drum dus-întors.
- **Textul ferestrei Mașina:** cererile din bandă pleacă doar la clicul omului (nu „se deschid singure”); după o reconectare, nu
  **Continuă** în Hold sau la ușă (reia restul lucrării întrerupte, din bufferul mașinii), ci **Oprește** (resetul); ieșirea care
  merge mereu: **Deconectează**, apoi **Mașina s-a oprit**. Manualul, la fel.
- **Imprimanta după ușă:** plasele stricate găsite abia după ușă (un număr nefinit, ori un Blob care nu se mai citește) se spun în
  bandă (vestea „… a trimis piese care nu se pot citi”, cu **Arată extensia**), și cu mașina oprită; un dialog deschis cât se
  citește lasă piesele în bandă; citirea nu mai poate ajunge respingere netratată. Verificarea `n > TRIUNGHIURI_MAXIME` din antet
  era cod mort (64 MB țin cel mult 932 067 de triunghiuri): scoasă, cu proba relației față de plafon.
- **Inventarul:** `opener.close()` cerut de fila care a deschis aplicația aduce același dialog `beforeunload` ca navigarea (măsurat
  în Edge): `opener:inchidere`, în `INTRARI_PAGINA` cu `[]` și în `INTRARI_NEACOPERITE`.
- **Manualul:** fereastra de după `commit` a scrierii în IndexedDB e spusă ca în ADR; „un sender gol nu se citește deloc” nu mai era
  exact.

Probele, scrise întâi: ale recenzenților, puse în repo (`masina.cursa.poarta.test.ts`: cursa porții și sonda T1, T2, T6; pe
`0d43950e5`, 10 din 12 cad; `extensii.imprimanta.usa.test.ts`, pe `laImprimanta`, cu proba recenzentului, care copia logica din
`App.tsx`, căzută pe `0d43950e5`); golurile lor (R06: `[GC:…]` fără M3 / M4 / M5 e nespus; T05; I02; I03; R10: zgomotul publicărilor
nu încheie așteptarea); ciclul `StrictMode` (`extensii.semnalFerestrei.test.ts`), plus o pagină cu `StrictMode`, în afara repo-ului:
semnalul oprit la montare cu tiparul vechi, viu cu cel nou.

**Găsit de completul lui 3.Bu-14:** rândul **Pornește** din paletă (și din meniul Clasicului) spunea întâi refuzul fluxului, apoi
încărcarea, deși sfatul butonului o spune întâi pe ea. Paleta citește motivul când se deschide, deci un `ok` fără raportul de după
(`fara-idle`, „Mașina lucrează sau nu e gata de pornire”) rămânea pe rând cât se încărca un program, iar proba din 3.Bu-9 cădea
uneori. Acum, cât se încarcă un program, motivul e încărcarea (`incarcaAcum`, înaintea refuzului fluxului), ca la buton. Proba,
cu ordinea rea forțată: niciun program încă, iar amprenta celui ales ține la poartă (pe codul de dinainte, rândul spunea „Încarcă
întâi un program”).

**A paisprezecea recenzie (02.01.2027, felia 3.Bu-15): `deOm` doar cu mașina în mișcare la clic.** Cele două recenzii ale lui
3.Bu-14 (`22865d5b4`) au măsurat același lucru, mai vechi decât felia, dar scris în ea ca regulă: `deOm` era un permis pe toată
cererea, oricum ar fi stat mașina la clic (`deschide` dădea mereu `fa(true)`). Cazul realist: o cerere rămasă în bandă după o
lucrare; omul dă clic cu mașina oprită; în fereastra citirii (110–150 ms la 32 MB) ori în cele ~3 s ale verificării, clicurile lui
de jog, homing sau palpare (ori mișcarea cerută de alt client al controlerului, ESP3D, FluidNC) se procesează înaintea pasului
următor, iar confirmarea modală se deschidea peste mișcare, ori fereastra Imprimanta se schimba cu mașina în mișcare.

- **`deschide` dă `fa(seMisca())`:** `deOm` e adevărat doar dacă mașina se mișca în clipa clicului; un clic dat cu mașina oprită
  e ca o ușă deschisă pe loc, deci pasul de după o așteptare se judecă din nou. Probele recenzenților (R1 / A, A2, R2 / B), aduse
  în repo, cădeau pe `22865d5b4`.
- **Verificarea degeaba:** un clic pe bandă cât rulează o lucrare citea și verifica programul (~3 s la 32 MB, cu Oprește și
  trimiterea liniilor blocate), deși răspunsul era oricum `in-lucru`. Acum `ocupat()` se judecă în primul pas al ușii, înaintea
  citirii, iar după citire, înaintea verificării, programul schimbat (`schimbat`) și `ocupat()`, nu abia în `confirma`. Judecata
  din `confirma` păzește acum doar schimbarea de după verificare (cât se calculează amprenta) și are proba ei.
- **Piesele unei extensii închise** se pierdeau fără nimic la clic (ADR-ul spunea că „rămân”): la `opresteExtensia`, piesele ei
  pleacă din bandă, iar în locul lor vine o veste, „… s-a închis, deci piesele ei n-au mai ajuns la imprimantă. Deschide-o din
  nou și trimite-le încă o dată.”, cu „Am înțeles”.
- **Inventarul:** `serviciu:imprimanta.trimite` pune în bandă și vestea `extensie` (plasele stricate); proba fiecărei intrări
  compară acum și felurile prin care a trecut de fapt prin poartă cu valorile inventarului, nu doar cheile.
- **Textul tipului `ImprimantaCarcasa.ocupata`** spunea „ori fila doar citește”; carcasa judecă doar un dialog deschis (ori
  fișierele Importului în coadă).
- **Otrăvurile scăpate ale recenzentului:** R11 (locul extensiei eliberat mereu pe drumul confirmării) are proba lui (a doua cerere
  a aceleiași extensii, cât se calculează amprenta programului arătat spre confirmare, primește „ocupat”); R13 (ramura
  `in-miscare` a drumului confirmării) era cod mort: judecata dintre citire și verificare ține acum motivul la cine judecă
  (`mergi(false)` doar oprește citirea), deci ramura nu mai există.
- **Cifra:** `masina.cursa.poarta.test.ts` avea 12 probe la 3.Bu-14, iar pe `0d43950e5` cad 10 din 12 (nu „9 din 11”).

**A cincisprezecea recenzie (02.01.2027, felia 3.Bu-16): Oprește peste tot și niciun permis purtat peste o așteptare.** Ambele
recenzii ale lui 3.Bu-15 (`2b077fa23`) au găsit iar aceeași familie: (a) un clic dat pe un raport vechi (un `Idle` venit înaintea
ultimului `ok`, un `$G` în drum la capătul lucrării) dădea `deOm`, deci confirmarea sau fereastra Imprimanta se deschidea peste un
jog pornit cât se citea ori se verifica; (b) permisul dat de un clic în mișcare ținea și peste o mișcare nouă (RA, RB, RC). Fiecare
rundă închidea un caz și recenzia găsea altul, deci **owner-ul a schimbat modelul, nu încă o cârpeală** („Oprește peste tot”,
02.01.2027; schimbă și ADR 0132 §5):

1. **Oprește în fiecare fereastră deschisă prin poartă.** Confirmarea (`ConfirmareMasina`), fereastra „Din Easy 3Draw” a
   imprimantei, dialogul primirii unei lucrări, fereastra Importă, fereastra instalării și a bibliotecii unei extensii (un link
   al lor) și întrebarea de la închiderea extensiei au sus o bandă roșie cu **Oprește** (`OpresteMasina`, în
   `src/ui/escapeFereastra.ts`, bucata comună a ferestrelor, deci fără bucată nouă), cât mașina se mișcă (`seMisca` al senderului
   extensiilor: lucrare, jog, homing, procedură, ax pornit), cu acțiunea lui Oprește din fereastra Mașina. Banda e lipită sus
   (`sticky`), deci rămâne întreagă în ecran și într-o fereastră derulată, la 360 × 640. Escape rămâne „Nu” și focusul rămâne pe
   „Nu”: Oprește nu e pe Escape și nu primește focusul.
2. **Oprește în indicatorul lucrării** (meniul de sus), lângă Pauză / Reia, cât mașina se mișcă, în orice fereastră; cu mașina
   oprită nu apare. Pe telefon, cât e acolo, filele rămân doar cu iconița, ca butoanele să încapă (ADR 0132, „Schimbarea din
   02.01.2027”). Asta închide și RB (fereastra Imprimanta schimbată cu mașina în mișcare: de acum, Oprește e în meniul ei).
3. **Niciun permis purtat peste o așteptare; `deOm` a plecat cu totul.** O cerere cu ceva de pregătit (programul de citit și de
   verificat, plasele imprimantei) are `pregateste(semnal)` în `CerereBanda`. Clicul omului în bandă doar **pornește
   pregătirea** (cererea arată „Se pregătește…”, cu butonul oprit); cu mașina oprită și nimic deasupra, pregătirea pornește pe loc.
   La capătul ei, poarta judecă **sincron**: mașina oprită (după un raport proaspăt) și nimic deasupra, fereastra se deschide;
   mașina în mișcare sau starea neștiută (un raport vechi, un `$G` în drum, niciun raport), cererea rămâne în bandă ca **gata**, iar
   deschiderea ei peste mișcare cere un clic chiar atunci: clicul pe o cerere gata deschide fereastra în același pas, sincron
   (`deschide`, `src/extensii/poarta.ts`). Stările benzii: `asteapta`, `pregatire`, `gata` (`data-stare`). `fa()` poate întoarce
   `false` („nu se poate acum”, de pildă fereastra Imprimanta ocupată de un dialog): cererea rămâne în bandă, gata. O cerere nouă
   de aceeași cheie oprește pregătirea celei vechi (`AbortSignal`), și una pornită pe loc (`peLoc`); închiderea extensiei le
   oprește pe toate ale ei.
4. **Verificarea programului, într-un worker** (`src/machine/verificareProgram.ts`, `src/machine/lucratorProgram.ts`;
   `verificaProgram`, cu termenul de 60 s): nu mai blochează firul principal (Oprește, trimiterea liniilor) ~3 s la 32 MB. Se
   oprește din mijloc (workerul se închide) când programul de acum se schimbă (`schimbat`), o lucrare pornește (`in-lucru`),
   extensia se oprește (`anuleaza`) ori cererea pleacă din bandă; locul extensiei (`citesc`) e ținut pe toată pregătirea (R6), deci
   o a doua cerere a ei primește „ocupat”. Judecata porții se face după citire, înaintea verificării (deci verificarea nu rulează
   cu programul schimbat sau cu o lucrare pornită: otrava P2 / W3, `mergi(true)`, e prinsă), și din nou după ea. Verificarea
   plaselor imprimantei rămâne pe firul principal (~260 ms la 64 MB), dar tot în pregătire, înaintea ferestrei.
5. **Vestile:** câte una pe extensie (cheia `veste:<id>`, felul nou `veste`, ultimul în `FELURI_BANDA`), deci vestea unei extensii
   nu o mai înlocuiește pe a alteia fără urmă. La o **repornire** a extensiei (`host.reporneste()`, o versiune nouă peste ea
   deschisă) nu mai apare „s-a închis”: piesele pierdute primesc „a pornit din nou, deci piesele trimise înainte n-au mai
   ajuns la imprimantă”, iar fără piese nu apare nimic (`MotivOprire`, `opresteExtensia(id, motiv)`; `OPRIRI_EXTENSIE` spune motivul fiecărei opriri, iar
   `motivOprire` îl alege la demontarea ferestrei). Sfatul de lângă element e potrivit felului: o veste „rămâne aici până o citești
   și o închizi” (`extensii.banda.de-ce.veste`), o cerere „așteaptă aici până o deschizi sau renunți la ea; o fereastră deschisă
   de aici are Oprește” (`extensii.banda.de-ce`).
6. **Inventarul:** vestea pusă de `opresteExtensia` direct în bandă intră în inventar (`mesaj:inchide`: fereastra ei și `veste`;
   `mesaj:reporneste`: `veste`; `mesaj:imprimanta-piese` și `serviciu:imprimanta.trimite`: și `veste`), cu proba fiecărei intrări.
7. **Actualizarea din meniu** (`dupaInlocuire`, `Extensii.tsx`): după `await h.cereInchiderea()` se judecă din nou mișcarea, înaintea
   lui `setDeschisa(noua)`.

Probele, scrise întâi: `test/unit/masina.permis.test.ts` (24: scenariile R1 din amândouă recenziile, pe citire și pe amprentă, cu
un `Idle` vechi și cu `$G` în drum; R2, R3, R4, R5, R6; RA, RB, RC; P2 / W3, verificarea nerulată cu programul schimbat, cu o
lucrare pornită ori, pe drumul direct, cu un jog pornit cât se citesc datele; workerul închis la program schimbat, la o lucrare
pornită și la `anuleaza`; confirmarea gata în bandă, cu programul schimbat de om între timp, nu se mai deschide; pregătirea pe loc
oprită când o cerere nouă îi ia locul ori când extensia se oprește; vestea la repornire și după o veste a ei, la închidere; o probă
pe interclasări la întâmplare, 60 × 40 de pași: clic, citire gata, verificare gata, mișcare pornită și oprită, rapoarte vechi,
program schimbat; ori de câte ori o fereastră a porții e deschisă cu mașina în mișcare, a deschis-o un clic în același pas). Pe
codul de dinainte (`2b077fa23`, cu `main` adus), 21 din 24 cad (trec R6, „programul schimbat între citire și verificare” și
drumul direct cu jogul în citire, care păzesc ce era deja bun; proba la întâmplare găsește o fereastră deschisă peste mișcare
fără clic). În
browser, `test/e2e/extensii.oprire.spec.ts`: Oprește în fiecare fereastră a porții și în indicator, întreg în ecran și primind
clicul, la 1280 și la 360 × 640 cu fontul lat, oprește emulatorul; indicatorul fără Oprește cu mașina oprită. Probele vechi ale
porții, la regula nouă (două clicuri unde e de pregătit, cheile vestilor, `fereastra.spec.ts` cu trei butoane în indicator).

**Mărimea:** pornirea neschimbată (117,2 kB; cu ușa 124,1, cu Clasicul 124,5, cu Atelierul 124,6 / 125): Oprește din indicator e
în bucata ferestrei Mașina, iar `OpresteMasina` în bucata comună a ferestrelor, amândouă aduse în fundal, nu în pornire. Totalul
crește cu ~2,5 kB (workerul verificării și pregătirea).

## Ce nu s-a făcut

- Nicio permisiune nouă pentru WebRTC: nu se poate face respectată în cadru.
- Ștergerea programului adus de o extensie la închiderea ei: programul rămâne pe ecran, cu numele extensiei, ca până acum.
- Easy 3Draw scrie „Ai ales să nu pornești.” și când omul refuză înlocuirea programului (`incarca` întoarce tot
  `masina:renuntat`): textul se îndreaptă cu o versiune nouă a pachetului, pe linia atelierului.
- Proba manualului nu citește fereastra confirmării (`ConfirmareMasina.tsx`), doar butoanele ferestrei Mașina.
- Dialogul primirii unei lucrări trimise de o extensie (`masina.trimite`), deschis deja când extensia se închide, rămâne
  deschis: lucrarea ajunge doar la „Lucrarea primită”, iar nimic nu se încarcă și nu pornește singur. O cerere încă pe drum
  nu-l mai deschide (felia 3.Bu-5).
- Reia și Continuă din fereastra Mașina, și `reia` cerut de o extensie, nu judecă planul contului: după ADR 0116 („La sender
  se oprește doar pornirea”), o lucrare pornită cu planul în vigoare se poate duce la capăt.
- Un „Da” refuzat de mașină (Hold, ușa) nu se spune în fereastra Mașina: refuzul stă în jurnal, iar Pornește rămâne oprit, cu
  motivul lui, până mașina stă iar (felia 3.Bu-6).
- (Până la felia 3.Bu-9, `refuzPornire` nu judeca o procedură în curs: omul era întrebat, iar sesiunea refuza pornirea abia după
  „Da”. Acum se refuză întâi, cu `procedura`.)
- O cerere „Din Easy 3Draw…” rămâne la o repornire a aceleiași extensii înainte de „pornit” (o versiune nouă instalată peste
  ea, „Pornește din nou” după o pornire grea): e tot a deschiderii pentru care a fost făcută. După o pornire eșuată se uită
  (felia 3.Bu-7).
- „Deschide în Mașina” refuzat nu se reia singur la capătul lucrării: programul se încarcă doar la cererea omului (felia 3.Bu-7).
- Piesele care așteaptă în bandă (felia 3.Bu-8) rămân și după capătul lucrării. La închiderea extensiei care le-a trimis pleacă,
  cu o veste (din 3.Bu-15: plasele se citesc abia după ușă, din 3.Bu-13, iar o extensie oprită nu mai trimite nimic). O
  trimitere nouă o înlocuiește pe cea veche. Răspunsul gol la „Din Easy 3Draw…” (lista goală)
  arăta extensia și cât rula o lucrare, ca „urmare a unei cereri a omului”; dar `laCerere` n-are termen, deci răspunsul poate
  veni oricând: din 3.Bu-9 trece și el prin poartă (vestea „n-a trimis nicio piesă”, cu „Arată extensia”).
- O extensie instalată înainte de felia 3.Bu-11, cu un nume pe care citirea pachetului îl refuză acum, își păstrează numele
  până la reinstalare: numele se judecă doar la citirea pachetului. Numele din catalogul bibliotecii vin din depozitul nostru.
- O cerere amânată pe care ușa n-o mai poate deschide la clicul din bandă pleacă fără niciun mesaj: extensia primise deja
  răspunsul. Reverificarea e o pază, neprobată: sub un dialog deschis banda e inertă, deci azi nu se poate da clic pe ea, iar o
  filă trece doar pe citire când alta ia proiectul (două file, într-o probă care încă nu există).
- Un controler fără `Ov:` în rapoarte (felia 3.Bu-10) lasă starea axului necunoscută: un ax lăsat pornit după capătul lucrării
  nu ține atunci mașina „în mișcare”.
- Închisă de om (×) cât rulează o lucrare, fereastra extensiei lasă locul Proiectării, ca înainte; doar `host.inchide` duce în
  Mașina.
- Programul trimis de o extensie se citește pe firul principal (`Blob.arrayBuffer`, asincron), doar după judecata porții și câte
  unul pe extensie; din 3.Bu-16, verificarea lui (partea grea) rulează într-un worker.
- „Biblioteca extensiilor” cerută din paleta de comenzi trece prin aceeași ancoră (`#biblioteca`), deci cât mașina se mișcă
  așteaptă și ea în bandă, ca un link (felia 3.Bu-12).
- O scriere a extensiei în IndexedDB se oprește la Renunță (felia 3.Bu-13), dar nu și după `commit`: în fereastra dintre
  `commit` și răspunsul tranzacției (0,4–6,8 ms, măsurat), extensia rămâne scrisă, iar lista se vede la deschiderea următoare a
  meniului.
- Navigarea filei care a deschis aplicația (`window.opener.location`, felia 3.Bu-13) poate aduce întrebarea browserului
  „Părăsiți pagina?” peste Oprește, cât rulează o lucrare: aplicația nu poate opri o navigare cerută de altă filă. E în
  inventarul paginii ca intrare neacoperită (`INTRARI_NEACOPERITE`).
- La fel `opener.close()` cerut de fila care a deschis aplicația (felia 3.Bu-14): închide fila noastră, iar cu o lucrare pornită
  aduce același dialog, peste Oprește (`opener:inchidere`, neacoperită).
- O cerere repusă în bandă după o citire (felia 3.Bu-14) trece prin poartă ca o cerere nouă: în bandă, ia locul celei de același
  fel a altei extensii, care primește „renunțat” (banda ține câte o cerere de fiecare fel); deschisă iar pe loc, când mașina s-a
  oprit între timp, una de același fel care aștepta în bandă pleacă. Vestile nu (din 3.Bu-16): câte una pe extensie.
- O fereastră adusă la cerere (bucata ei încă neadusă) se arată după încărcarea bucății; poarta a judecat în clipa ușii. Bucățile
  ferestrelor vin în fundal după pornire, deci fereastra e de obicei pe loc.
- Ciclul `StrictMode` al semnalului ferestrelor e probat pe funcția lui (montarea, demontarea, montarea), nu în aplicație: probele
  din browser rulează pe build-ul de producție, unde `StrictMode` nu remontează.
- Codurile de refuz ale senderului fără text în Easy 3Draw (de pildă `fara-idle`, `gol`, `se-incarca`, `date`) arată codul
  brut; textele lor vin cu o versiune a pachetului, pe linia atelierului.
- Fereastra Mașina legată cu semnul opririi neconfirmate pus (felia 3.Bu-13) n-are încă o probă în browser: regula e probată
  unitar, pe sesiune.
- Vestea pieselor unei extensii închise (felia 3.Bu-15) e probată unitar, pe poartă; butonul ei din bandă („Am înțeles”) n-are
  probă în browser.
- (Până la 3.Bu-16, `deOm` era judecat în clipa clicului: un clic dat cu mașina în mișcare lăsa cererea să meargă până la capăt,
  și peste o mișcare nouă. Acum nu mai e niciun permis: fereastra peste mișcare cere un clic chiar atunci.)
- Fereastra de salvare a browserului (o descărcare cerută de extensie, „Salvează ca…”) e a sistemului, deci n-are Oprește; vine
  și ea doar la clicul omului în bandă, iar Oprește din indicator rămâne la vedere sub ea doar dacă browserul nu o face modală.
- O pregătire pornită pe loc, cu mașina oprită, nu se oprește dacă mașina pornește cât pregătește: merge până la capăt, iar
  fereastra se judecă abia atunci (cu mașina în mișcare, cererea rămâne în bandă, gata). Citirea și verificarea nu mișcă nimic.
- Verificarea plaselor imprimantei rămâne pe firul principal (~260 ms la 64 MB); un worker al ei ar fi o felie a ei.

## Se redeschide dacă

- Chromium implementează directiva CSP `webrtc` (atunci cadrul o primește, cu `'block'`, iar textul se întoarce).
- Owner-ul vrea ca o extensie să poată înlocui fără întrebare programul omului (o permisiune separată).
