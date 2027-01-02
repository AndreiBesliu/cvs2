# ADR 0371: Proiectele în cont și fluxul telefonului

**Starea:** acceptat pe 12.12.2026, cu recomandările 1a–7a („mergem cu recomandarile tale si la cele vechi”, owner-ul, în
sesiunea principală). Propus pe 30.11.2026 de sesiunea principală (linia Proiectelor, felia 15.C↑e), după răspunsul 4a al
owner-ului la ADR 0370 („Imediat după”: proiectele în cont vin după feliile a–c, pe aceeași linie, cu ADR-ul și
întrebările lor). Implementarea: mai jos, după întrebări.

## Problema

Proiectele stau într-un browser (ADR 0370). Fișierul `.cvs2` le duce pe alt calculator, dar de mână. Owner-ul vrea
(13.11, ADR 0250 §7; 29.11, răspunsul 4a):

- **lista din cont, pe orice calculator**: proiectele lui, oriunde se conectează;
- **fluxul telefonului**: „proiectele mele → Trimite la mașină”. Pe telefon nu se desenează; se alege un proiect făcut
  pe calculator și se trimite la mașină, prin WiFi.

Planul aprobat le numește „copiile proiectelor în cloud: urcare și coborâre, cu versiuni, **fără sincronizare**”
(`PLAN.md` §8.1, rândul 11; +3 felii). `BRIEF.md` §4: cloud-ul se blochează real pe server, după capabilități.

## Ce e azi

- Proiectul: versiunile lui în `cncvs2-proiecte`, lista în `cncvs2-proiecte-lista`, fișierul `.cvs2` (arhiva cu
  documentul, miniatura și resursele sub amprenta lor SHA-256), legătura cu un fișier de pe disc (15.C↑d).
- Contul: callable-urile `cont`, `freze` (frezele omului, ca text, cu versiune pe fiecare), `preferinte`, `tichete`
  (proiectul atașat unei raportări: prin callable, gzip în base64, cel mult 10 MB, ținut în Storage). **Clientul nu
  citește și nu scrie nimic în Storage și nu citește Firestore**: totul trece prin callable-uri, care verifică dreptul.
- Capabilitatea `cloud` (proba, planul gratuit, personalul): fără ea, citirea merge, scrierea se refuză.
- Telefonul: fereastra Mașina merge pe telefon (13.A↑c), senderul prin WiFi la fel (3.6d, 3.6f); „Trimite la mașină”
  (`export.trimite`, 28.1↑d) calculează programul și îl duce în Mașina.

## Decizia propusă

### 1. Copie în cont, la cerere; nu sincronizare

Proiectul rămâne în browser (ADR 0370). **„Salvează în cont”** urcă starea lui de acum ca o versiune nouă a proiectului
din cont. **„Din cont”**, în fereastra „Proiectele”, arată proiectele contului, pe orice calculator; **„Adu aici”** îl
aduce în browser ca proiect, legat de cel din cont (ca legătura cu un fișier, 15.C↑d). De atunci, „Salvează în cont”
scrie versiunea următoare acolo.

- **Nimic nu se îmbină.** Dacă proiectul din cont are o versiune mai nouă decât cea adusă aici (s-a lucrat pe alt
  calculator), „Salvează în cont” întreabă: „Scrie ca versiune nouă” (cea de acolo rămâne în lista versiunilor) sau
  „Adu-o pe cea din cont ca proiect nou”. E aceeași regulă ca la fișierul schimbat pe disc.
- **Nimic nu pleacă singur** în prima felie. Salvarea singură în cont (pe proiectele alese de om) e întrebarea 1.
- Cartonașul spune dacă proiectul e și în cont și dacă cel de aici e mai nou, la zi sau mai vechi.

### 2. Ce se ține în cont

- **Scheletul fiecărei versiuni**: arhiva `.cvs2` fără resurse (manifestul, documentul, miniatura). E mic (kB, rar MB).
- **Resursele** (imaginile de pe foi, hărțile și dalele reliefurilor, mai târziu rețelele modelelor 3D), **o singură
  dată pe cont, sub amprenta lor**. O versiune nouă urcă doar resursele pe care contul nu le are. Un relief de 60 MB
  se urcă o dată, oricâte versiuni și proiecte îl folosesc.
- **Ultimele 10 versiuni** ale fiecărui proiect. Resursele pe care nu le mai numește nicio versiune păstrată pleacă la
  curățarea de noapte.
- **Coșul de 30 de zile**, ca în browser: „Șterge din cont” se poate întoarce 30 de zile.
- Metadatele (numele, mărimile, versiunile, miniatura) în Firestore, sub `conturi/{uid}/proiecte`, **fără nicio regulă:
  închise clientului**. Fișierele în Storage, sub `proiecte/{uid}/…`, tot închise clientului.

### 3. Drumul fișierelor

Trei drumuri posibile (întrebarea 6):

- **a) prin callable, în bucăți** (recomandat pentru început): clientul trimite fiecare fișier în bucăți de cel mult
  ~7 MB, prin callable-ul `proiecte`; serverul verifică dreptul, plafonul și amprenta, apoi le scrie în Storage. La
  coborâre, la fel. Invarianta „clientul nu atinge Storage” rămâne; nu e nevoie de niciun drept nou; se probează pe
  emulatoare, ca proiectul atașat unui tichet. E mai lent la fișiere foarte mari (un relief de 60 MB: ~9 cereri);
- **b) adrese semnate**: serverul dă o adresă de urcare valabilă câteva minute, iar browserul urcă direct în Storage.
  Repede, dar cere de la owner un drept IAM pentru semnare (contul funcțiilor: „Service Account Token Creator”) și nu
  se poate proba pe emulator (doar pe instanța de test);
- **c) direct în Storage, cu reguli**: cere schimbarea regulii „clientul nu atinge Storage” și plafonul verificat în
  reguli (citind Firestore din regulile Storage), mai greu de probat.

Cu a), dacă urcările se dovedesc lente la reliefuri mari, doar drumul resurselor trece pe b), cu un ADR scurt.

### 4. Plafoanele și dreptul

- **Scrierea cere capabilitatea `cloud`**, verificată de server la fiecare cerere. Fără ea, omul își vede proiectele din
  cont și le poate aduce (ca la freze).
- **Spațiul pe cont** (întrebarea 2): recomandat 500 MB, setat de owner din `/admin` (fila Setări), cu spațiul folosit
  de fiecare cont în fila Utilizatori. Peste plafon, „Salvează în cont” e refuzat, cu cât ocupă fiecare proiect.
- Plafoane fixe, în cod: 200 de proiecte pe cont, 10 versiuni pe proiect, 128 MB o resursă, 1 GB un proiect (cele ale
  fișierului `.cvs2`), 60 de urcări pe oră pe cont.

### 5. Telefonul

Pe telefon, cu contul deschis, pornirea arată **„Proiectele mele”** (cele din cont), nu planșa goală. Un proiect ales se
aduce în browserul telefonului (scheletul și resursele lui), apoi **„Trimite la mașină”** face ce face azi: calculează
programul și îl duce în fereastra Mașina, de unde omul se conectează prin WiFi și pornește (întrebarea 5).

- Proiectul adus pe telefon e **doar de citit** acolo (pe telefon nu se desenează, ADR 0250 §7): nu poate ajunge mai
  nou decât cel din cont.
- Programul calculat pe telefon e același, octet cu octet, cu cel de pe calculator (aceeași aplicație, același calcul în
  worker; diferențele dintre motoarele JavaScript stau sub rotunjirea G-code-ului, ADR 0109). Proba: amprenta SHA-256 a
  programului, arătată pe ambele.

### 6. Confidențialitatea

- Proiectele din cont sunt conținutul omului, ținut de noi: nota de confidențialitate primește fraza lor (ce ținem,
  unde, cât).
- **Personalul nu le vede** (întrebarea 7): nicio permisiune de citire în `/admin`; suportul primește un proiect doar
  când omul îl atașează unei raportări, ca azi.
- Ștergerea contului le șterge (felia 14.D↑, exportul și ștergerea datelor).
- Ce se întâmplă cu ele când planul expiră: întrebarea 4.

## Feliile

| Felia | Ce aduce | Proba |
|---|---|---|
| 15.C↑e-1 | Serverul: callable-ul `proiecte` (lista, urcarea și coborârea în bucăți, cu resursele o singură dată pe cont; versiunile; coșul), plafoanele, curățarea de noapte, spațiul folosit. | pe emulatoare: perechi permis / refuzat (fără cont, fără `cloud`, peste plafon, altă amprentă, bucată lipsă); un proiect cu relief, dus-întors, pe aceiași octeți |
| 15.C↑e-2 | Fereastra „Proiectele”: „Salvează în cont”, secțiunea „Din cont”, „Adu aici”, legătura cu proiectul din cont, întrebarea la versiunea mai nouă din cont. | e2e pe emulatoare, cu două browsere ale aceluiași cont |
| 15.C↑e-3 | Versiunile din cont și coșul din cont, în fereastră; `/admin`: plafonul în Setări, spațiul folosit în Utilizatori; nota de confidențialitate. | e2e pe emulatoare |
| 15.C↑e-4 | Telefonul: „Proiectele mele” la pornire, proiectul adus doar de citit, „Trimite la mașină”. | e2e la 390 px, cu mașina simulată; amprenta programului, aceeași ca pe calculator |
| 15.C↑e-5 | (dacă owner-ul o vrea, întrebarea 1) Salvarea singură în cont, pe proiectele alese. | e2e pe emulatoare |

**Mărimea, estimată:** pornirea +0…0,2 kB (pe telefon, alegerea ecranului de pornire); totalul +8…12 kB (la cerere);
bucata contului +1…2 kB (e la 30,3 / 32: îi trebuie loc, sau cererile proiectelor într-o bucată a lor). Pe server: o
funcție nouă și un job de noapte.

**Costul la noi, estimat:** Storage ~0,03 USD pe GB pe lună; 100 de conturi la 500 MB pline înseamnă ~1,5 USD pe lună,
plus traficul. Funcțiile, la volumul unui atelier, sub pragul gratuit.

## Ce am respins

- **Sincronizarea în ambele sensuri, cu îmbinare** (ca la freze): un document de desen nu se îmbină pe câmpuri fără
  surprize. Planul aprobat spune „fără sincronizare”.
- **Proiectul doar în cont** (fără copia din browser): aplicația trebuie să pornească și să taie offline.
- **Arhiva întreagă la fiecare versiune**: zece versiuni ale unui proiect cu un relief ar ține relieful de zece ori.
- **Partajarea între conturi**: „bibliotecile partajate” sunt altă felie, cu regulile ei.

## Se redeschide dacă

- urcările prin callable sunt prea lente la reliefuri mari (atunci drumul b pentru resurse);
- owner-ul vrea proiectele împărțite între oamenii unui atelier;
- telefonul nu duce calculul unui relief mare (atunci programul gata făcut, ținut în cont lângă proiect: întrebarea 5).

## Întrebările pentru owner

1. **Copie la cerere sau și salvare singură?**
   a) (recomandat) la cerere: „Salvează în cont” scrie o versiune; nimic nu pleacă singur;
   b) a, apoi și salvarea singură, ca un comutator pe proiect („ține-l în cont”: se urcă la câteva minute după ultima
   schimbare), în felia e-5;
   c) toate proiectele, singure, mereu.
2. **Cât spațiu are un cont?**
   a) (recomandat) 500 MB, setat de tine din `/admin`;
   b) 200 MB;
   c) 2 GB.
3. **Cine poate ține proiecte în cont?**
   a) (recomandat) cine are capabilitatea `cloud` de azi (proba, planul gratuit, personalul); fără ea, le vezi și le
   aduci, dar nu scrii;
   b) doar planurile plătite (se hotărăște la facturare; până atunci, ca a).
4. **Ce se întâmplă cu proiectele din cont când planul expiră?**
   a) (recomandat) rămân, doar de văzut și de adus, cât există contul; se șterg doar la ștergerea contului sau la
   cererea omului;
   b) se șterg la 90 de zile după expirare (cu o frază în nota de confidențialitate).
5. **Telefonul: cine calculează programul?**
   a) (recomandat) telefonul, din proiectul adus din cont, cu „Trimite la mașină” de azi;
   b) calculatorul pune în cont și programele gata făcute, iar telefonul doar le trimite;
   c) întâi a; b, dacă telefonul nu duce reliefurile mari.
6. **Drumul fișierelor** (ține de securitate și de ce ai tu de făcut):
   a) (recomandat) prin funcția serverului, în bucăți: niciun drept nou, totul verificat de server, mai lent la
   fișiere foarte mari;
   b) adrese semnate: mai repede, dar îmi dai un drept IAM pentru semnare;
   c) direct în Storage, cu reguli.
7. **Personalul vede proiectele clienților din cont?**
   a) (recomandat) nu; suportul primește un proiect doar atașat unei raportări;
   b) da, cu o permisiune nouă, scrisă în audit la fiecare citire.

## Implementarea (15.C↑e-1, 12.12.2026)

Serverul din tabelul feliilor s-a împărțit în două: **15.C↑e-1**, callable-ul `proiecte` (lista, urcarea și coborârea,
versiunile, plafoanele), și **15.C↑e-2**, coșul din cont și curățarea de noapte. Feliile de după se mută cu un număr:
fereastra „Proiectele” e e-3, versiunile din cont, `/admin` și nota de confidențialitate e-4, telefonul e-5, salvarea
singură e-6 (dacă owner-ul o vrea). Contractul e `shared/proiecteCont.ts`, serverul
`functions/src/proiecte/actiuni.ts`, probele `functions/test/proiecte.emulator.test.ts` (emulatoarele Firestore și Storage)
și cele ale regulilor (`reguli.emulator.test.ts`, `reguli.storage.emulator.test.ts`).

- **Fișierele contului.** O versiune e scheletul ei (arhiva `.cvs2` fără resurse) și resursele numite de manifest. Scheletul
  și resursele sunt fișiere ale contului, după amprenta SHA-256, ținute o singură dată (`conturi/{uid}/fisiereProiecte/{sha}`,
  cu prefixul părților lor din Storage). Un fișier deja în cont nu se mai urcă: `incepe` spune ce lipsește.
- **Dalele.** Reliefurile se țin ca dale de 256 × 256, câte o resursă pe dală: o versiune poate numi zeci de mii de fișiere
  mici. De aceea un fișier se taie în părți de cel mult 4 MiB, iar o cerere (`trimite`, `descarca`) duce cel mult 6 MiB din
  părțile mai multor fișiere; iar lista unei versiuni stă în Storage (`proiecte/{uid}/liste/{urcare}.json`), nu în
  Firestore (un document are cel mult 1 MiB).
- **Verificarea.** Un fișier dintr-o singură parte se verifică la `trimite` (amprenta octeților primiți); unul din mai multe,
  la `incheie`, citind părțile la rând; scheletul trebuie să înceapă ca o arhivă ZIP. O urcare primește cel mult de două ori
  octeții care îi lipseau (o reîncercare întreagă) și expiră după o zi.
- **Spațiul.** Folosit = octeții fișierelor verificate ale contului. Se judecă înaintea scrierii, la `incepe` și la
  `incheie`; un fișier nou îl crește o singură dată, când se pune în cont. Două urcări deodată pot trece de plafon cu cel mult
  una dintre ele. Plafonul e `setari/conturi.spatiuProiecteMb` (10–100 000; lipsă: 500); fila Setări îl primește în e-4.
  Spațiul unei versiuni scoase (din cele 10 păstrate) se întoarce la curățarea de noapte, ca în §2: `incheie` pune
  `deMaturat` pe cont.
- **Versiunea văzută.** `incepe` și `incheie` judecă amândouă versiunea văzută; o versiune pusă între timp din alt browser e
  un conflict (cu numărul și ora celei din cont), fără nicio scriere a versiunii.
- **Pentru curățarea de noapte (e-2).** Un fișier se mai folosește dacă îl numește lista unei versiuni păstrate (`lista`, pe
  fiecare versiune: id-ul urcării care a pus-o) sau a unei urcări neexpirate. Curățarea le citește într-un instantaneu
  (o tranzacție doar de citire), iar fiecare urcare începută crește `nrUrcari`: dacă numărul s-a schimbat de la instantaneu,
  curățarea lasă contul pe noaptea următoare (o urcare nouă poate numi un fișier pe care instantaneul nu-l vede folosit).

**Mărimea:** doar serverul (o funcție nouă, `proiecte`, `europe-central2`, App Check, 1 GiB, 300 s); editorul și pornirea,
neschimbate. Interfața vine în e-3.

## Implementarea (15.C↑e-2, 12.12.2026)

Coșul din cont și curățarea de noapte: `sterge`, `readu`, `stergeDeTot` în callable-ul `proiecte`; jobul
`curataProiectele` (`functions/src/proiecte/curatare.ts`, la 04:30, cu marcajul de rulare judecat de Diagnoza); probele în
`functions/test/proiecte.curatare.emulator.test.ts`.

- **Coșul.** `sterge` duce proiectul în coș (`stersLa`): nu se mai scrie (începerea și încheierea îl refuză), nu se mai
  numără la plafonul proiectelor. Ștergerea nu cere `cloud`: omul își poate goli contul oricând, și cu planul expirat (4a).
  `readu` cere `cloud` și loc sub plafon. `stergeDeTot` doar din coș; fișierele proiectului pleacă la noapte, dacă nu le mai
  numește nimic.
- **Marcajele.** `curatareProiecte/{uid}` (închise clientului) spune de când are curățarea de lucru pe cont: urcarea expiră,
  o versiune iese din cele păstrate, un conflict la încheiere, coșul (după 30 de zile), ștergerea de tot.
- **Curățarea.** Pe fiecare cont cu marcajul trecut: proiectele din coș mai vechi de 30 de zile, urcările expirate, apoi
  un instantaneu (proiectele, urcările valabile, `nrUrcari`); fișierele pe care nu le numește nicio listă din instantaneu
  pleacă, în loturi, fiecare lot verificând întâi `nrUrcari` (o urcare începută după instantaneu lasă contul pe a doua
  zi); spațiul scade cu ele. Din Storage pleacă ce nu mai e numit, doar obiectele mai vechi decât instantaneul. La capăt,
  `deMaturat` pe fals și marcajul la următorul lucru, ori scos. O listă de versiune lipsă oprește contul (nimic nu se
  șterge când nu e sigur), cu eroarea în jurnal; celelalte conturi merg mai departe.
- **Conflictul la încheiere** lasă fișierele noi (verificate înaintea conflictului) în cont până la noapte: spațiul lor se
  întoarce atunci.

**Mărimea:** serverul (jobul nou) și eticheta lui în `/admin`; editorul și pornirea, neschimbate.


## Implementarea (15.C↑e-3, 13.12.2026)

Fereastra „Proiectele” cu proiectele din cont (§1–§3): partea pură în `src/app/proiectContCalcul.ts`, cea din browser în
`src/app/proiectCont.ts` (adusă la cerere, cu fereastra), cererile prin bucata contului (`cheamaProiectele`, în
`PanouCont.tsx`, peste `apeleazaProiectele` din `contEditor.ts`). Probele: `test/unit/proiecte.cont.test.ts` și, cap-coadă,
`test/e2e-emulator/proiecte.emulator.spec.ts` (două browsere ale aceluiași cont, o imagine pe foaie).

- **Scheletul** e arhiva `.cvs2` a versiunii cu `resurseAfara` (`scrieCvs2`): manifestul numește resursele (felul, amprenta,
  mărimea și, la imagini, tipul și pixelii), dar octeții lor nu intră în arhivă; cititorul de azi le dă ca lipsă. Formatul
  fișierului de pe disc nu se schimbă.
- **„Salvează în cont”** (pe fiecare proiect, cu contul deschis): scheletul și resursele numite de document, fiecare o dată;
  serverul spune ce lipsește, iar clientul trimite doar acelea, în părți de cel mult 4 MiB, câte cel mult 6 MiB pe cerere
  (`planTrimite`). Un proiect nelegat merge ca proiect nou (`proiect: null`); unul legat, peste versiunea văzută.
- **Legătura** cu proiectul din cont stă în înregistrarea proiectului din listă (`cont: { uid, id, versiune, rev }`), scrisă
  într-o singură tranzacție (`leagaDeCont`), după o salvare sau o aducere; o copie („Duplică”) nu o ia, iar proiectul șters de
  tot o pierde odată cu înregistrarea.
- **Cartonașul** spune, din legătură, din lista contului și din ultima revizie de aici (`stareInCont`): la zi, aici mai nou,
  acolo mai nou, amândouă, în coșul contului, scos din cont sau salvat în alt cont.
- **Secțiunea „În cont”**: proiectele contului (fără cele din coș), cu versiunea, clipa și mărimea ultimei versiuni, spațiul
  folosit și, fără `cloud`, nota că se pot doar aduce (iar „Salvează în cont” e oprit). **„Adu aici”** coboară scheletul,
  apoi doar resursele care nu sunt în browser (o hartă de relief e aici doar cu toate dalele ei), le judecă amprenta, le pune
  în bazele lor (`punResursele`, comună cu fișierul `.cvs2`) și adaugă proiectul în listă, legat.
- **Versiunea mai nouă din cont**: salvarea nu scrie nimic și întreabă: „Scrie ca versiune nouă” (peste versiunea de acolo,
  care rămâne în lista versiunilor din cont) sau „Adu-o pe cea din cont ca proiect nou”. Nimic nu se îmbină.
- **Refuzurile** se spun pe înțeles: dreptul (fără `cloud`), plafonul (spațiul, proiectele, urcările pe oră), coșul,
  legătura cu contul.

Rămân, în feliile următoare: versiunile și coșul din cont în fereastră, plafonul în `/admin`, nota de confidențialitate
(e-4); telefonul (e-5); salvarea singură (e-6).

## Implementarea (15.C↑e-4, 13.12.2026)

Versiunile și coșul din cont, în fereastra „Proiectele” (§1), spațiul proiectelor din cont în `/admin` și nota de
confidențialitate (§4). Probele: `test/unit/proiecte.cont.test.ts`, `test/unit/conturi.test.ts`,
`test/unit/conturiPlan.test.ts`, pe emulatoare `functions/test/conturiAdmin.emulator.test.ts` și, cap-coadă,
`test/e2e-emulator/proiecte.emulator.spec.ts` și `test/e2e-emulator/utilizatori.emulator.spec.ts`.

- **„Versiunile (N)”**, pe un proiect din cont cu mai multe versiuni: cea mai nouă întâi, cu numărul, clipa și mărimea;
  pe una mai veche, **„Adu ca proiect nou”** o aduce ca „<nume> (versiunea N din cont)”, **nelegată**: legată, „Salvează în
  cont” ar scrie peste versiunile de după ea. Ultima versiune vine legată, ca la „Adu aici”.
- **„Șterge din cont”** duce proiectul în **„Coșul contului (N)”**, cu zilele rămase (`zileRamaseCont`, pur), **„Readu”**
  (cu dreptul de scriere) și **„Șterge de tot…”**, după întrebare. Proiectul din browser nu se atinge: cartonașul lui spune
  „în coșul contului” (și salvarea e refuzată), apoi „scos din cont”.
- **Un proiect legat, șters de tot din cont**, se salvează din nou ca versiunea 1, sub același id: serverul răspunde la
  versiunea văzută cu „conflict, versiunea 0”, iar clientul pune din nou proiectul, peste nimic (`peste: 0`).
- **Spațiul proiectelor din cont** e o setare a conturilor (`SetariConturi.spatiuProiecteMb`, 10–100 000 MB, implicit 500),
  în fila Setări, cu aceeași validare, același audit și același istoric; serverul proiectelor o citea deja (`spatiuDin`, cu
  marginile din `MARGINI_SETARI`). **Salvarea setărilor unește câmpurile** (`merge`), nu rescrie documentul: altfel ștergea
  `zileGratie` (grația abonamentelor, ADR 0400), ținută tot în `setari/conturi`; proba pe emulator a căzut înaintea reparației.
- **Spațiul folosit de un cont**, în fila Utilizatori (contul ales): câte proiecte are în cont și câți MB din spațiul lui,
  prin `administreazaConturile` (acțiunea `proiecte`, cu „Conturi: citește” sau „administrează”); `sincron/proiecte` rămâne
  închis clientului. O citire: nimic în audit.
- **Nota de confidențialitate** spune proiectele salvate în cont (documentul, cu resursele și versiunile lui), spațiul
  stabilit de operator și coșul de 30 de zile.

Rămân: telefonul (e-5) și salvarea singură (e-6).

## Implementarea (15.C↑e-5, 13.12.2026)

Telefonul (§5): partea pură în `src/app/pornireTelefon.ts` (mică, fără importuri: stă în pornire), legătura în `App.tsx`
și în fereastra „Proiectele”. Probele: `test/unit/proiecte.telefon.test.ts` și, cap-coadă, pe emulatoare, „pe telefon: …”
din `test/e2e-emulator/proiecte.emulator.spec.ts` (un calculator și un telefon de 390 × 844 ale aceluiași cont).

- **Telefonul** e lățimea de sub 40 rem (ADR 0132 §10), citită la pornire.
- **La pornire**, pe telefon, cu contul deschis (cu dreptul lui) și o planșă goală (nicio instanță pe nicio foaie), fereastra
  „Proiectele” se deschide singură, cu secțiunea proiectelor din cont în vedere și cu focusul pe titlul ei. O singură
  dată: un cont deschis mai târziu nu o deschide; pe o planșă plină, aplicația pornește cum pornea.
- **Doar de citit**: pe telefon, un proiect legat de cont deschide fila în modul `telefon-cont` (nu scrie, nici când devine
  scriitor), cu mesajul lui în bara de jos; orice schimbare e refuzată, deci proiectul nu poate ajunge mai nou decât cel din
  cont. Legătura vine din înregistrarea proiectului (`legaturaContului`), adusă după prima randare.
  Citirea ei și a titlului filei stau sub același `catch`: fără IndexedDB cad, iar căderea e o condiție de operare, nu o
  eroare de raportat (completul unirii 226 a prins o citire desprinsă).
- **„Trimite la mașină”** stă, pe telefon, pe cartonașul proiectului filei: fereastra se închide și se deschide exportul cu
  butonul lui (`deschideExportul`, comun cu `executa`), apoi programul ajunge în Mașina, nepornit. Programul e același, octet
  cu octet, cu cel exportat pe calculator: proba compară amprentele SHA-256.
- Calculul rămâne pe telefon (întrebarea 5, a); programele gata făcute în cont (b) nu se fac acum.

Rămâne: salvarea singură în cont (e-6, întrebarea 1, doar dacă o cere owner-ul).


## Precizările (3.Bw-11, 26.12.2026)

După auditul din 21.12 (felia 3.Bw, ADR 0156) și recenziile ei.

- **Termenele sunt pe ceasul nostru.** Platforma răspunde 504 la termenul funcției (300 s), dar nu oprește codul: fără un
  termen al lor, `trimite` și `incheie` puteau continua mult după ce omul văzuse eroarea. `trimite` nu mai pornește scrieri
  peste 240 s (o scriere deja începută nu se poate opri din cod; vezi ADR 0156);
  `incheie` se oprește peste 280 s (înaintea fiecărei părți verificate, a fiecărui lot de fișiere și a versiunii), sub cele
  320 s cât așteaptă clientul. **Ce rămâne după termen:** un răspuns `deadline-exceeded` („pornește din nou”); fără versiune;
  fișierele puse deja în cont din loturile dinainte rămân (o salvare nouă nu le mai urcă; altfel pleacă la curățare); urcarea
  rămâne marcată; dacă `incheie` a pornit, pleacă prima la plafon după 10 minute. Versiunea se poate pune doar dacă tranzacția ei a început înainte
  de 280 s.
- **La plafonul de 3 urcări** pleacă întâi cele moarte (încheiere de peste 10 minute), apoi cele inactive, la urmă cele
  proaspete (o încheiere sau o scriere din ultimele 10 minute).
- **Marcajul curățării** fără `dupa` se tratează ca inexistent (altfel contul n-ar mai fi găsit de interogare). Orice cerere
  crește `cereri`; o cerere venită în timpul curățării (un proiect în coș sau șters de tot) lasă marcajul pentru noaptea
  următoare, în loc să fie rescrisă de pasul 5.
- **Pasul 1 are buget** (60 s pe cont) pentru părțile din `scoase`; ce nu încape rămâne acolo pentru noaptea următoare. Pasul
  4 șterge însă, fără buget, tot ce nu mai e numit, pe rând: un cont cu zeci de mii de obiecte îl poate ține mult.
- **O listă de versiune lipsă** din Storage: nu se scoate niciun fișier al contului (ADR 0156), eroarea e în jurnal, iar
  jobul numără conturile (`faraLista`), arătate în Diagnoză ca „atenție”. Nu se repară singură la salvarea următoare: versiunea
  stricată rămâne între cele păstrate până iese din ele (cel mult 10 salvări mai târziu) ori până se șterge proiectul.
- **O cerere `trimite` duce cel mult 5 000 de părți**; editorul pune cel mult 1 000.

## Precizările (3.Bw-12, 27.12.2026)

După recenzia lui 3.Bw-11.

- **Proaspătă la plafon** e urcarea cu o încheiere sau cu o scriere din ultimele 10 minute: fiecare `trimite` ține clipa ei
  (`scrisLa`), deci și urcarea care trimite loturile pe rând, între ele, e proaspătă. Până acum se vedeau doar scrierile
  încă în drum, iar o urcare activă era de regulă socotită inactivă.
- **Fără termen pe scriere:** nu se poate opri din cod (ADR 0156). Editorul așteaptă 320 s și la `trimite`, peste termenul
  funcției, ca răspunsul serverului să ajungă la om. Măsurat pe emulator: 1 000 de părți mici scrise pe rând, ~9 s
  (~9 ms pe parte, tot pe emulator; GCS adevărat, nemăsurat); un lot întreg rămâne mult sub cei 240 s.
- **Peste 5 000 de părți** într-o cerere: refuz cu codul `prea-multe-parti`, cu textul lui.
- **Lista lipsă rămâne în Diagnoză** în fiecare noapte, până se rezolvă: contul își păstrează marcajul de curățare.
- **Un marcaj de curățare stricat** (`dupa` negativ ori NaN) se tratează ca inexistent.

## Precizările (3.Bw-13, 27.12.2026)

După recenzia lui 3.Bw-12.

- **Bugetele se măsoară de la intrarea cererii în funcție**, nu de la trimiterea din editor.
- **Refuzul la 504** (`deadline-exceeded` fără un refuz cunoscut): textul lui („Contul n-a răspuns la timp”), nu cel al lipsei de internet.
- **Noaptea oprită** de o urcare numără și ea lista lipsă în Diagnoză (altfel atenția lipsea o noapte).
- **Urcarea abia începută, fără nicio scriere, rămâne „inactivă”** și la plafon poate pleca înaintea celor care au scris de
  curând. Am respins „proaspătă după `creatLa`”: cu ea, urcarea care scrie de o vreme ar fi mai veche decât una abia
  începută și ar pleca prima (chiar cazul reparat de 3.Bw-12). Ce se pierde așa e o urcare fără niciun octet trimis: omul
  vede „pornește din nou”, fără muncă pierdută.
- **Fereastra de 10 minute** a plafonului e aceeași cu cea a încheierii.

