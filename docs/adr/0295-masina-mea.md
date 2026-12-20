# ADR 0295: „Mașina mea”: alegerile exportului ținute în browser

**Starea:** propus pe 15.12.2026, pornit de owner în sesiunea liniei exportului („Pornește Mașina mea”, la întrebarea
„Pornesc felia „Mașina mea”, cu ADR-ul întâi?”, după „ce se poate imbunatati la sistemul de export?”). Alegerile de mai jos
sunt cu recomandarea aplicată; owner-ul le poate întoarce. Al cincilea număr al intervalului 0290–0299, al liniei exportului
(ramura `wip/28.8-export`, canalul `export`). Feliile sunt 28.9↑a… (literele lui 28.8↑ s-au terminat). Completează ADR
0290–0294; nu le schimbă.

## De ce

Fereastra „Exportă G-code” uită ce i-a spus omul:

- **la fiecare închidere:** originea XY0, Z0, postul, unitățile și schimbarea sculei sunt starea ferestrei
  (`src/ui/DialogExport.tsx`), iar fereastra se scoate din pagină când se închide; la deschiderea următoare pornesc iar
  stânga-jos, sus, GRBL 1.1, mm;
- **la fiecare reîncărcare:** supracursa cu bifa ei (ADR 0176, 0177), Z-ul sigur și parcarea (ADR 0291 §3) și `$$`-ul lipit
  (ADR 0046 §8) stau în starea aplicației (`src/app/App.tsx`), „cât e deschisă pagina”.

Toate sunt ale mașinii și ale omului de la ea, nu ale proiectului: același atelier taie toate proiectele pe aceeași mașină,
cu același colț de zero, același controler și același Z sigur. Le scrie din nou la fiecare export, iar o valoare uitată (un
post schimbat, un Z sigur mai mare) se vede abia pe mașină. ArtCAM și DeskProto țin minte ultimul post folosit; aici, doar
funcția.

## Ce face (felia 28.9↑a)

- **Un depozit al mașinii**, în browser, pentru toate proiectele: `cncvs2.masina`, ca text JSON cu versiunea (`v: 1`), în
  `src/app/masinaMea.ts`, ca mandrina și banca de burghie (`src/app/setariMandrina.ts`, `setariBanca.ts`). Nu pleacă pe
  server și nu intră în document.
- **Ce ține:** postul, unitățile, schimbarea sculei, originea XY0, Z0, Z-ul sigur și parcarea, supracursa cu bifa ei și
  `$$`-ul lipit. Nu ține numele fișierului (vine din foaie), „Foaia activă / Toate foile” (ale proiectului), formatul (ține de
  filă, ADR 0294) și nimic de pe rândurile operațiilor.
- **Când:** la fiecare schimbare din fereastră, pe loc. Un text încă greșit (un Z sigur gol, o supracursă necitită) nu se
  ține: rămâne ultima valoare bună, iar fereastra arată greșeala ca azi. Un text stricat în browser sau o valoare din afara
  marginilor dă implicitele, câmp cu câmp, nu tot depozitul.
- **Cine îl citește:** doar bucățile aduse la cerere: fereastra exportului (`ExportConectat`) și timpul de lângă traseu (cu
  `$$`-ul, în același `import()` cu calculul lui). Aplicația nu mai ține supracursa, aerul și `$$`-ul în starea ei, deci
  pornirea nu crește.
- **Programul nu se schimbă:** pentru aceleași valori, aceiași octeți. Se schimbă doar cu ce pornește fereastra: cu ultima
  mașină a omului, nu cu implicitele. Ce scrie programul se vede în fereastră, ca azi, iar fișa de lucru (ADR 0293) spune
  XY0, Z0, Z-ul sigur și postul.
- **Fără stocare** (fereastră privată, stocarea oprită): ca azi, alegerile țin cât e deschisă pagina.

## Ce face (felia 28.9↑b)

**Parcată pe 15.12, pusă la loc pe 16.12** (vezi „Parcarea lui 28.9↑b” și „Repunerea lui 28.9↑b”, mai jos): owner-ul a ridicat
plafonul total la 1 400 kB (ADR 0149) și a ales secțiunea întreagă.

- **Setări › Mașina mea**, secțiune nouă, înaintea băncii de burghie și a mandrinei: aceleași valori, cu marginile lor, și
  „Înapoi la implicite”. O schimbare de acolo o vede fereastra exportului la deschiderea următoare (și pe loc, dacă e
  deschisă).
- În fereastra exportului, în „Mașina și fișierul”, o notă: valorile sunt ținute pentru toate proiectele, în acest browser, și
  se găsesc și în Setări › Mașina mea (doar textul, fără un buton: fereastra exportului n-are drum spre Setări).

## Alegerile (recomandarea aplicată)

1. **Ce ține.**
   - **a (aplicat):** postul, unitățile, schimbarea sculei, originea și Z0, Z-ul sigur și parcarea, supracursa cu bifa, `$$`.
   - b: fără originea și Z0: pornesc mereu stânga-jos și sus (ar fi „ale piesei”, nu ale mașinii).
2. **Când se ține.**
   - **a (aplicat):** la fiecare schimbare, doar o valoare bună.
   - b: doar la Exportă (ținute sunt valorile cu care s-a scris un program; o încercare fără export se uită).
3. **Unde se ține.**
   - **a (aplicat):** în browser, pentru toate proiectele (ca mandrina, banca și programul laserului).
   - b: și în cont, ca setările cotelor (callable-ul `preferinte`, o cheie nouă, `masina`): o felie a ei, cu serverul.
4. **Câte mașini.**
   - **a (aplicat):** una, „Mașina mea”.
   - b: mai multe, cu nume („Mașinile mele”), alese în fereastra exportului, fiecare cu postul, `$$`-ul, mandrina și banca ei.
     Depozitul are versiunea lui, deci o listă poate veni mai târziu fără să piardă ce e ținut.
5. **Unde se vede.**
   - **a (aplicat):** în fereastra exportului, ca azi, și în Setări › Mașina mea (felia 28.9↑b). Parcată pe 15.12 pentru
     plafon, pusă la loc pe 16.12, la alegerea owner-ului („Secțiunea întreagă”, adusă de sesiunea principală).
   - b: doar în fereastră.
6. **`$$` citit de la controler.** Senderul poate trimite `$$` ca o comandă a omului, din fereastra Mașina (ADR 0080); singur
   nu-l citește (vezi „Implementarea 28.9↑d”).
   - **a (aplicat):** „Ia setările de la mașină” în Setări › Mașina mea, ca felie a ei (28.9↑d), pornită de owner pe 16.12.
   - b: nu; `$$` rămâne doar lipit de mână.

## Feliile

| # | Felia | Ce aduce |
| --- | --- | --- |
| 28.9↑a | Depozitul și fereastra | Alegerile exportului ținute în browser, citite doar la cerere. |
| 28.9↑b | Setări › Mașina mea | Secțiunea cu aceleași valori și „Înapoi la implicite”; nota din fereastră. Parcată pe 15.12. |
| 28.9↑b-2 | Repunerea | 28.9↑b pusă la loc, la alegerea owner-ului, cu lista posturilor luată din contracte. |
| 28.9↑c | Semnul în Setări | Reparația scoasă din 28.9↑b: un câmp cu margini negative (decalajul băncii) citește semnul minus. |
| 28.9↑d | Citirea de la mașină | „Citește setările de la mașină” în Setări › Mașina mea: `$$` citit de la controlerul legat, pus în Mașina mea. |
| 28.9↑d-2 | Citirea, pe loc sau deloc | Reparațiile recenziei lui 28.9↑d: citirea nu mai așteaptă în coadă (o alarmă ar fi ținut `$X` în spatele ei); un `error:N` e al comenzii `$$`. |
| 28.9↑d-3 | Citirea în lucrare, în jurnal | Mărunțișul recenziei lui 28.9↑d-2: o citire cerută într-o lucrare o refuză fluxul, cu motivul lui (`manual-in-flux`), nu refuzul general. |
| 28.9↑d-4 | Comentariile, la locul lor | Mărunțișul recenziei lui 28.9↑d-3: `refuzManual` mutată deasupra comentariului lui `pleacaAcum`; nimic schimbat în comportament. |
| 28.9↑e | Mașina mea în cont | Alegerea 3b: valorile se țin și în cont (callable-ul `preferinte`, cheia `masina`), cu îmbinarea câmp cu câmp și ciocnirea ca la cote. |
| 28.9↑e-2 | Reparațiile recenziei lui 28.9↑e | Fereastra exportului deschisă urmează depozitul și scrie doar câmpul schimbat; deschiderea Setărilor face o trecere și cu mașina legată deja; nota „și în cont” după capabilitatea `cloud`. |
| 28.9↑e-3 | Mărunțișurile recenziei lui 28.9↑e-2 | Bifa „și tăieturile cât foaia”, schimbată din altă parte, face vechi rezultatul ferestrei; proba pe emulatoare a trecerii cotelor la aceeași legătură a doua oară. |

## Ce nu se schimbă

- Documentul (rămâne la versiunea lui), serverul, regulile.
- Programul, pentru aceleași valori (corpusul CAM, aurul plăcilor și al atelierelor, neatinse).
- Pornirea: depozitul nu intră în pachetul ei.

## Probele

- `test/unit/masinaMea.test.ts`: citirea textului ținut (lipsă, stricat, altă versiune, câmpuri lipsă sau în afara marginilor,
  câmp cu câmp), scrierea doar a valorilor bune, unitățile și strategia judecate față de post la folosire, nu la ținere.
- `test/e2e/masinaMea.spec.ts`: alegerile din fereastră (postul, unitățile, originea, Z0, Z-ul sigur, parcarea, supracursa,
  bifa, `$$`) rămân la închiderea ferestrei și la reîncărcarea paginii; programul descărcat după reîncărcare are aceiași octeți
  ca cel de dinainte; un text greșit nu se ține; un text stricat în browser dă implicitele.
- Otrăvurile: `test/otravuri/28.9a.py`.

## Implementarea 28.9↑a (15.12)

- `src/app/masinaMea.ts`: tipul, implicitele, judecata fiecărui câmp (aceeași la citire și la schimbare), `masinaDin`,
  `textMasina`, `cuSchimbare` (fără nimic nou, același obiect) și depozitul (`masinaMea`, `schimbaMasinaMea`,
  `ascultaMasinaMea`, `useMasinaMea`). Postul se judecă aici doar ca formă; dacă mai e al aplicației, judecă fereastra, la
  folosire (o listă a posturilor ar aduce aici toate contractele).
- `ExportConectat` citește depozitul o dată, la deschidere, și ține textele în fereastră (un text greșit se vede ca azi); fiecare
  schimbare bună ajunge în „Mașina mea”. `$$`-ul intră în cererea exportului de acolo, nu din aplicație.
- `DialogExport` primește `alegeri` (postul, unitățile, strategia, XY0, Z0) și le spune prin `onAlegeri`.
- Timpul de lângă traseu citește `$$`-ul prin `cuSetariMasina` (`actiuniExportCalcul.ts`, adus deja la cerere) și se reface la
  un `$$` nou. Un import al depozitului direct din aplicație ar fi adăugat în pornire numele bucății lui (măsurat: +323 de
  octeți gzip pe o primă încercare); prin calcul, pornirea scade cu 85 de octeți (116 671 → 116 586), iar totalul crește cu
  ~1,1 kB (1 191,3 → 1 192,4).
- Proba veche a posturilor atelierelor (`export.spec.ts`) presupunea fereastra uitând postul și unitățile: acum le alege din nou.
- Otrăvurile `test/otravuri/28.9a.py`: 18 / 18. E04 (`$$`-ul care nu mai ajunge în cerere) scăpase: proba din browser cere
  acum, după reîncărcare, ca rezumatul să spună vitezele din setările lipite.

## Implementarea 28.9↑b (15.12)

- `SectiuneMasina` în `src/app/Setari.tsx`, a patra secțiune (`SECTIUNI_SETARI`: înaintea băncii și a mandrinei): postul (din
  `POSTURI_MASINA`, o listă fără contracte, cu aceleași id-uri, nume și ordine ca `POSTURI_EXPORT`, ținute de o probă),
  unitățile, originea, Z0, Z-ul sigur, parcarea (cu X și Y doar pentru un punct), supracursa și bifa ei, `$$`-ul, cu „Înapoi la
  implicit” (oprit pe implicite, `eMasinaImplicita`). Schimbarea sculei rămâne doar în fereastra exportului (depinde de post și de
  frezele programului): o notă o spune.
- Numerele se scriu în „Mașina mea” cu `textNumar`, în forma limbii (în română, cu virgulă), ca fereastra să le arate cum le-a
  scris omul.
- `CampNumar` din Setări citea numerele fără semn, deși banca de burghie are decalajele cu margini negative: acum citește cu
  semn când marginea de jos e negativă (parcarea, decalajul băncii). O greșeală mai veche, găsită de această felie.
- Pornirea: numele bucății `masinaMea` intră în lista de preîncărcare a Setărilor (+35 de octeți față de 28.9↑a); față de
  `main`, tot cu 50 de octeți mai puțin (116 621 / 116 671). Totalul 1 193,6 / 1 200 kB (+1,2).
- Probele: `test/unit/masinaMea.test.ts` (lista posturilor față de export, implicitele câmp cu câmp; căzute întâi),
  `test/e2e/masinaMea.setari.spec.ts` (Setări → fereastră → Setări, marginile, numărul negativ, „Înapoi la implicit”); probele
  care numără secțiunile Setărilor știu de cea nouă. Otrăvurile `test/otravuri/28.9b.py`: 10 / 10.

## Parcarea lui 28.9↑b (15.12)

- **De ce:** cu 28.9↑a și cu cota pe unghi, totalul ajunge la ~1 193 / 1 200 kB, iar linia 3D mai are de pus câmpul v47.
  Sesiunea principală a cerut ca o felie care adaugă peste ~0,5 kB să se oprească și să-i scrie: plafonul e decizia
  owner-ului, pusă grupat. 28.9↑b adaugă +1,2 kB (secțiunea din Setări și cele 31 de texte ale ei, în precache).
- **Cum:** un `git revert` al codului lui 28.9↑b (`b16fb663`), fără rescrierea istoriei; codul și documentele lui rămân în
  istoria ramurii (`b16fb663`, `3f2082fc`). Se pun la loc cu un revert al revertului, la cuvântul owner-ului.
- **Ce rămâne:** nota din „Mașina și fișierul”, fără trimiterea la Setări („…se țin pentru toate proiectele, în acest browser:
  fereastra pornește data viitoare cu ele.”), cu proba ei în `test/e2e/masinaMea.spec.ts` și otrava E09 în
  `test/otravuri/28.9a.py`. Reparația lui `CampNumar` iese ca felie a ei, 28.9↑c.
- **Variantele pentru owner** (puse de sesiunea principală în întrebarea plafonului): a) 28.9↑b întreagă (+1,2 kB); b) doar nota,
  iar Setările așteaptă plafonul (aplicată acum); c) o secțiune mai scurtă (Z-ul sigur, postul, „Înapoi la implicit”), ~+0,6
  kB, de măsurat dacă e aleasă.

## Implementarea 28.9↑c (15.12)

- Reparația scoasă din 28.9↑b, la cererea sesiunii principale: `CampNumar` din `src/app/Setari.tsx` citea numerele fără semn,
  deși banca de burghie (ADR 0309 §2) are decalajele dx, dy și coborârea dz cu margini negative: „-32” era refuzat cu „între
  -2000 și 2000”. Acum citește semnul („-” sau „−”) când marginea de jos e negativă; un câmp fără margini negative (pauza
  pistonului) refuză semnul, ca înainte.
- Proba: `test/e2e/banca.setari.spec.ts` (+1), scrisă întâi, căzută pe codul de dinainte. Otrăvurile `test/otravuri/28.9c.py`: 2 / 2, din prima; E09 (nota păstrată), prinsă.
- Manualul (ro, en) spune că decalajul unui burghiu poate fi negativ. Documentul, programul și serverul, neatinse.

## Repunerea lui 28.9↑b (16.12, felia 28.9↑b-2)

- **Decizia:** owner-ul, la întrebarea grupată a sesiunii principale (16.12, ~06:40): plafonul total trece la 1 400 kB („Ridic
  la 1 400 kB”, ADR 0149), iar Setări › Mașina mea vine întreagă („Secțiunea întreagă”, varianta a).
- **Cum:** codul, textele și probele lui `b16fb663`, aplicate din nou peste `main` (`0abfa33f`); reparația semnului rămâne cea
  din 28.9↑c. Nota din fereastră trimite din nou la Setări („…fereastra pornește data viitoare cu ele; le găsești și în
  Setări › Mașina mea.”).
- **Schimbat față de 28.9↑b:** lista posturilor din Setări (`POSTURI_MASINA`) se ia din contracte, nu dintr-o listă copiată.
  Pe `main`, contractele și `numeFisier` stau în aceeași bucată cu depozitul (le aduc aceleași ferestre); cu o listă copiată,
  Setările ating doar depozitul, iar bundlerul desparte contractele în două bucăți noi, cu numele lor în lista de preîncărcare
  a pornirii (+35 B gzip). Din contracte, rămâne una, `numeFisier` (673 B): **+16 B gzip** în pornire (116 605 față de 116 589).
  `POSTURI_EXPORT` direct dădea +17 B; un grup în `vite.config.ts` ar ajunge la 0, dar se strică pe tăcute la orice schimbare a
  importurilor, deci nu. Măsurat din nou peste `main` `908ece2e` (plafonul 1 400 kB), cu ambele build-uri pe aceeași mașină:
  **+19 B gzip** (116 605 față de 116 586; cifra se mișcă cu câțiva octeți după numele bucăților), pornirea rămâne 117,1, cu
  ușa 124,0 și cu Atelierul 124,4 / 125; totalul 1 197,6 → 1 198,3 / 1 400 kB (+0,7). Sesiunea principală i-a primit (16.12),
  fără grupul din `vite.config.ts`.
- **Probele:** cele din 28.9↑b, aplicate întâi și văzute căzând pe codul de dinainte (2 unitare, 6 din browser); otrăvurile
  `test/otravuri/28.9b.py`, cu U02 mutată pe lista din contracte.

## Implementarea 28.9↑d (16.12)

- **Decizia:** owner-ul, la întrebarea sesiunii principale (16.12, ~15:10): „Da, pornește (Recommended)” la „Ia setările de la
  mașină” (alegerea 6, a). Condițiile sesiunii principale: proba întâi, pe emulatorul GRBL; controlerului îi pleacă doar citirea
  `$$`; pornirea nu crește; manualul în ambele limbi.
- **O corectură a textului de mai sus:** senderul nu citea `$$` singur la legare (citește singur doar `$G`, pentru WCS); omul îl
  putea trimite din linia de comandă a ferestrei Mașina. Felia adaugă citirea cerută de aplicație.
- **Sesiunea** (`src/machine/sesiune.ts`): `citesteSetari()` trimite `$$` pe canalul manual, ca o comandă a omului (în jurnalul
  Mașinii, cu răspunsul), și întoarce liniile de date și rezultatul; fluxul o lasă să plece doar pe un Idle proaspăt (regula 7).
  Fără port sau refuzată de flux (o lucrare în curs), răspunsul e `pierdut`, pe loc; portul închis înaintea răspunsului o încheie
  la fel. Nimic altceva nu pleacă: nicio scriere `$N=…`.
- **Învelișul ferestrei Mașina** (`src/app/masinaExtensii.ts`): `refuzCitire` spune de ce nu se citește acum (fără legătură, cu o
  lucrare pornită, în alarmă, cât mașina nu stă pe loc sau încă răspunde la altă comandă ori procedură; cât o pornire cerută de o
  extensie așteaptă confirmarea, la fel); `citesteSetari` dă Setărilor doar liniile `$N=…`, un rând pe setare, iar un `error:N`,
  pierderea sau un răspuns fără setări le spune ca motiv. Serviciul extensiilor (`src/extensii/masina.ts`) nu le dă mai departe.
- **Setări › Mașina mea** (`src/app/Setari.tsx`): butonul **Citește setările de la mașină**, sub câmpul `$$`: ajunge la înveliș
  prin semnalul care era deja în pornire (`masinaPentruExtensii`, `src/app/lucrare.ts`), deci pornirea are aceiași octeți;
  motivul se reface doar când se schimbă, nu la fiecare raport al mașinii; răspunsul se așteaptă cel mult 10 s. Setările citite
  intră în Mașina mea în locul celor lipite, iar rândul de sub buton spune câte s-au pus. Eticheta e „Citește…”, nu „Ia…”: în
  fontul aplicației, „Ia” se citea „la”.
- **Mărimea:** pornirea are exact aceiași octeți ca pe `main` `e6094c40` (368 064 B; cu ușa 123,8, cu Atelierul 124,2 / 125);
  totalul 1 199,8 → 1 200,4 / 1 400 kB (+0,6).
- **Probele:** `test/unit/masina.citire.test.ts` (8, pe mașina simulată: emulatorul primește doar `$G` și `$$`, o a doua citire
  dă aceleași setări; refuzul fără port și într-o lucrare; portul închis; motivele învelișului; extensiile refuzate) și
  `test/e2e/masinaMea.citire.spec.ts` (oprit fără fereastra Mașina și fără legătură, cu motivul; cu mașina simulată, câmpul
  primește cele 34 de setări ale emulatorului; în jurnal, nicio scriere; fereastra exportului pornește cu ele), scrise întâi și
  văzute căzând pe codul de dinainte. Otrăvurile `test/otravuri/28.9d.py`: 15 / 15 (11 unitare, 4 din browser), din prima.

## Reparațiile recenziei (19.12, felia 28.9↑d-2)

- **Ce a găsit recenzia independentă** (rularea 49858487503, pornită de sesiunea principală): (1, important) `refuzCitire` lăsa
  `$$` să plece fără niciun raport încă și pe un Idle care nu mai era proaspăt. Fluxul îl punea în coadă, unde aștepta un Idle
  proaspăt (regula 7). Dacă venea o alarmă (GRBL cu homing pornește în Alarm; pe USB, deschiderea portului îl repornește), `$$`
  rămânea în capul cozii, iar `$X`-ul de la Deblochează stătea în spatele lui: mașina nu se mai putea debloca până la
  deconectare. Manualul spunea că butonul e oprit „cât mașina nu e în repaus”, dar înaintea primului raport era pornit. (2,
  mărunt) id-ul citirii (`#S…`) nu era al unei comenzi a omului, deci un `error:N` la `$$` era pus pe seama controlerului.
- **Citirea pleacă pe loc sau deloc.** Învelișul o refuză (`ocupat`) fără raport încă, pe un Idle de dinaintea ultimului răspuns
  și cât o comandă a omului încă așteaptă răspunsul; butonul pornește singur la primul Idle proaspăt. Sesiunea o refuză și ea,
  pentru orice alt apelant: `pleacaAcum` (`src/machine/flux.ts`, aceeași regulă ca a cozii, scoasă într-o funcție comună,
  `pleacaInCap`) spune dacă o comandă adăugată acum ar pleca pe loc; altfel, refuzul (`faza`) intră în jurnal și citirea se
  încheie cu `pierdut`, fără să intre în coadă. Cererea sesiunii principale era și scoaterea citirii din coadă la expirarea celor
  10 s: n-a mai fost nevoie, fiindcă citirea nu mai intră niciodată în coadă. O citire plecată, rămasă fără răspuns, nu ține
  `$X`-ul unui controler care răspunde; unul care nu mai răspunde deloc se deblochează doar cu Oprește (reset), ca înainte.
- **Locul:** `locul()` dă pentru `#S…` comanda `$$` (`{ tip: 'comanda', text: '$$' }`).
- **Textul** motivului `ocupat` și manualul (ro, en) spun acum că butonul așteaptă un Idle proaspăt, pornește singur și nu stă
  niciodată în fața lui Deblochează.
- **Probele** (`test/unit/masina.citire.test.ts`), scrise întâi și văzute căzând pe codul de dinainte: fără raport, `$$` cerut,
  apoi o alarmă și Deblochează: `$X` pleacă (pe codul vechi nu pleca nimic); la fel pe un Idle neproaspăt; pe un Idle proaspăt,
  citirea pleacă pe loc, iar un `error:3` e pus pe `$$`; motivele învelișului (fără raport, Idle neproaspăt, o comandă în zbor:
  `ocupat`). Cele pe mașina simulată așteaptă acum un Idle proaspăt înaintea citirii. Otrăvurile `test/otravuri/28.9d-2.py`:
  7 / 7 (D04 scăpată întâi, prinsă după o probă nouă în `sender.flux`: comenzile omului una câte una), plus U01–U11 din `28.9d.py`, 11 / 11, din nou; ancorele U05–U07 din `28.9d.py`, mutate pe codul nou.
- **Mărimea:** pornirea, aceiași octeți (368 064 B); totalul 1 200,5 / 1 400 kB (+0,1).

## Mărunțișul recenziei lui 28.9↑d-2 (19.12, felia 28.9↑d-3)

- **Ce a găsit recenzia** (rularea 50496706808, fără nimic important): cu 28.9↑d-2, o citire cerută într-o lucrare intra în
  jurnal doar ca refuzul general, „nu se poate acum” (`faza`). Înainte apărea și „> $$”, cu motivul fluxului, „comenzile așteaptă
  sfârșitul lucrării” (`manual-in-flux`). Fără urmări pentru mașină: învelișul ferestrei refuză oricum citirea (`in-lucru`).
- **Reparația:** regula după care fluxul nu primește o comandă a omului (linia nu e bună, sau o lucrare e în curs) stă acum o
  dată, în `refuzManual` (`src/machine/flux.ts`), folosită de evenimentul `manual` și de sesiune înaintea citirii. Când fluxul
  ar refuza el citirea, sesiunea o lasă să treacă prin el, ca orice comandă a omului (jurnalul: „> $$”, apoi motivul); refuzul
  general (`faza`) rămâne doar pentru o citire pe care fluxul ar primi-o în coadă, dar n-ar pleca pe loc (fără raport, pe un Idle
  neproaspăt, cu altceva în drum).
- **Probele**, scrise întâi și văzute căzând pe codul de dinainte: într-o lucrare, jurnalul are „> $$” și `manual-in-flux`
  (`test/unit/masina.citire.test.ts`); în pauză, cât o linie a programului încă așteaptă răspunsul, comanda omului se refuză, iar
  cu drumul gol intră în coadă (`test/unit/sender.flux.test.ts`, adăugată când otrava E02 a scăpat: regula n-avea probă).
  Otrăvurile `test/otravuri/28.9d-3.py`: 4 / 4 (E02 după proba nouă), plus D01 din `28.9d-2.py`, cu ancora mutată, din nou.
- **Mărimea:** doar codul senderului, adus la cerere cu fereastra Mașina; pornirea, aceiași octeți.
- **28.9↑d-4** (recenzia lui 28.9↑d-3, 50510351916, nimic important): `refuzManual` ajunsese între comentariul lui `pleacaAcum`
  și funcția lui, deci editorul lega comentariul de ea. Mutată deasupra lui; comportamentul, același (fără otrăvuri, doar porțile).

## Mașina mea în cont (20.12, felia 28.9↑e)

- **Decizia:** owner-ul, în sesiunea liniei exportului (20.12, ~10:40): „Pornește Mașina mea în cont”, adică alegerea 3b. Felia
  vine pe drumul setărilor cotelor (ADR 0330, întrebarea 14a, felia 10.4↑g), cum cere regula de acolo: o setare nouă a
  aplicației ținută în cont intră în callable-ul `preferinte` ca altă cheie, nu într-un callable nou.
- **Ce se schimbă pentru om:** cu contul deschis (adresa confirmată), „Mașina mea” stă și în cont. Pe alt calculator, cu
  același cont, fereastra exportului pornește cu aceeași mașină. Browserul rămâne locul de lucru: fără rețea, fără cont sau
  fără capabilitatea `cloud`, valorile rămân aici, ca azi.
- **Alegerile, cu recomandarea aplicată** (owner-ul le poate întoarce):
  1. **Ce pleacă în cont.** **a (aplicat):** tot ce ține „Mașina mea”, și `$$`-ul. b: fără `$$` (e al controlerului din acest
     atelier; un al doilea atelier cu alt controler l-ar primi pe al primului).
  2. **Când se trece prin cont.** **a (aplicat):** o dată în fundal, la câteva secunde după ce se deschide editorul, cu contul
     deschis; apoi la 2 s după o schimbare (din fereastra exportului, din Setări sau citită de la mașină), la revenirea rețelei
     și la deschiderea Setărilor. b: doar la deschiderea Setărilor și a ferestrei exportului (fără nicio cerere în plus la
     deschiderea aplicației, dar pe al doilea calculator prima fereastră a exportului ar porni încă cu valorile de aici).
  3. **Ciocnirea** (aceeași valoare schimbată altfel aici și în cont). **a (aplicat):** ca la cote: rămâne cea de aici și nu
     pleacă nimic până alege omul, în Setări › Mașina mea („Păstrează-le pe ale mele” / „Ia-le pe cele din cont”). b: câștigă
     ultima scriere, fără bandă.
  4. **Primul calculator legat.** **a (aplicat):** valorile de aici urcă în contul gol; un calculator cu implicitele le primește
     pe cele din cont, fără întrebare; doar câmpurile schimbate pe amândouă, altfel, sunt ciocniri.
- **Ce nu se schimbă:** programul (pentru aceleași valori, aceiași octeți), documentul proiectului, regulile Firestore (documentul
  `conturi/{uid}/preferinte/masina` rămâne închis clientului, ca al cotelor), pornirea (codul vine la cerere, din modulul
  editării și din Setări).
- **Serverul:** cheia `masina` în `CHEI_PREFERINTE` (`shared/preferinte.ts`), cu plafonul ei: `$$`-ul ținut poate avea 20 000
  de caractere (`LUNGIME_SETARI_MASINA`), deci textul JSON al mașinii trece de cei 16 384 de octeți ai cotelor; plafonul cheii
  `masina` e 131 072 de octeți, în care încape orice „Mașină mea” bună (proba: cel mai lung text posibil). La publicare,
  serverul întâi (funcția `preferinte`).
- **Mai multe file ale aceluiași browser:** depozitul ascultă schimbările din alte file (evenimentul `storage`), ca o filă să nu
  trimită în cont, la schimbarea ei următoare, valorile vechi ținute în memorie (altfel ar întoarce în cont ce a scris cealaltă).
  Era o scăpare și fără cont: o filă scria peste depozit, cu valorile ei vechi, ce schimbase alta.

## Reparațiile recenziei (20.12, felia 28.9↑e-2)

Recenzia independentă a lui 28.9↑e (rularea 50620377542) a găsit două lucruri importante și un mărunțiș:

- **Fereastra exportului deschisă întorcea în cont valori vechi.** Fereastra lua Z-ul sigur și parcarea o singură dată, la
  deschidere, și le scria înapoi întregi; cu valorile schimbate între timp în altă filă (sau venite din cont), un Z sigur scris în
  fereastră ducea în depozit, și de acolo în cont, parcarea veche. Acum fereastra **urmează depozitul** cât e deschisă: un câmp
  schimbat acolo (alegerile, Z-ul sigur și parcarea, supracursa, `$$`-ul) se vede și în ea, iar rezultatul de până acum devine
  vechi (era al valorilor de dinainte); un text încă greșit al ferestrei, în alt câmp, rămâne. Scrierile ei pleacă **doar cu
  câmpul schimbat**, peste valorile de acum (`cuCampurileSchimbate`, pură, în `masinaMea.ts`); așa, și un X al parcării încă gol
  nu mai oprește ținerea unui Z sigur scris după el.
- **Deschiderea Setărilor nu mai citea contul.** Editarea leagă mașina după reconfirmare, iar Setările chemau aceeași legătură,
  care ieșea fără trecere. Acum aceeași legătură a doua oară pornește o trecere (alegerea 2a). La fel pentru setările cotelor, la
  deschiderea Setărilor și la unealta Cote, cum cere ADR 0330 (felia 10.4↑g); până acum, o legătură făcută deja le sărea și pe
  acelea.
- **Nota „și în cont”** din fereastra exportului se arată doar cu capabilitatea `cloud` (cu un plan care nu scrie în cont, „în acest
  browser”), nu după simplul drept al contului.

Serverul nu se schimbă. Setările cotelor cu mai multe file deschise (aceeași scăpare ca a mașinii, `src/app/setariCote.ts`)
rămân o felie separată, la owner (pornită pe 20.12: felia 10.4↑g-2, ADR 0330, cu ochiul cotelor).

**Mărunțișurile recenziei lui 28.9↑e-2 (felia 28.9↑e-3).** Bifa „și tăieturile cât foaia” (`prinFoaie`) era singurul câmp
al Mașinii mele care nu făcea vechi rezultatul ferestrei deschise când se schimba din altă parte: fereastra o citește direct din
depozit, deci arăta bifa nouă lângă fișierul socotit cu cea veche. Acum o face vechi, ca supracursa. Trecerea setărilor cotelor
la aceeași legătură a doua oară (redeschiderea Setărilor) are proba ei pe emulatoare, ca a mașinii.
