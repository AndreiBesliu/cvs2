# ADR 0254 — Clasicul: feliile, locul în pornire și clipboardul

**Starea:** acceptat pe 16.12.2026. Owner-ul a cerut întâi propunerea pentru Clasic („Întâi propunerea
(Recommended)”), apoi a răspuns la cele cinci întrebări: **„Da, 1a–5a (Recomandat)”**, transmis de sesiunea principală.
Rămâne decizia de mai jos, cu varianta a la fiecare întrebare: scheletul ≤ 1 kB înainte și restul după prima randare;
clipboardul între filele aplicației, cu Ctrl+V dintr-un alt program prin fereastra Importă; instanța copiată devine o
piesă independentă; docuri fixe, cu file; Clasicul apare în Aspectul de la 28.2↑-4.
**Continuă:** ADR 0250 (rândurile 28.2↑ și 28.3↑, ideile acceptate pe 13.11) și ADR 0251 (linia de comandă).
**Schimbă:** nimic acceptat. Estimarea Clasicului din ADR 0250 („~15 kB, cu linia de comandă”) crește, fiindcă ideile din
13.11 i-au adăugat panouri și dialoguri. **Documentul:** neschimbat (clipboardul nu e o schemă a documentului; vezi §3).
**Schițele:** canvas-ul <https://claude.ai/artifact/VuzcaEYQsLoTvRBxpnSak2>, rândul B („B · Clasic”, „B · Linia de
comandă”, meniurile, stările) și tabla „Harta schițelor”. Nu e nevoie de o schiță nouă.

## Problema

ADR 0250 a pus Clasicul în două rânduri: 28.2↑ (bara de meniuri, panourile andocate cu file, grila proprietăților, bara de
stare cu comutatoare) și 28.3↑ (linia de comandă). Ideile acceptate pe 13.11 i-au adăugat încă 18 lucruri, de la meniul
Extensii la verificarea ca panou de jos. Trei lucruri lipsesc ca să se poată scrie codul:

1. **Ordinea și mărimea feliilor.** Rândul 28.2↑ e prea mare pentru o singură felie de ~½ zi.
2. **Locul în pornire.** Un aranjament ales vine înaintea primei randări, iar bucata lui intră sub plafonul pornirii.
   Măsurat pe 16.12, pe `main` `e6094c40`: pornirea 116,9 kB, cu ușa unui proiect salvat 123,8, iar cu ușa și cu
   Atelierul 124,2 / 125 kB. **Clasicului îi rămân ~1,2 kB înaintea primei randări.** Codul meniurilor, al panourilor
   și al liniei de comandă nu încape acolo.
3. **Clipboardul.** Meniul Editare are Taie, Copiază și Lipește, iar azi aplicația nu are clipboard (doar Ctrl+D,
   „Duplică”). Pe 13.11 a fost hotărât ca o funcție a editării, valabilă în toate aranjamentele. Trebuie să vină
   înaintea meniurilor.

Mai e un lucru: din cele 58 de rânduri ale meniurilor de pe canvas, 23 sunt azi doar butoane ale editării, nu acțiuni ale
registrului (de exemplu alinierea, oglindirea, booleanul, offsetul, verificarea, tăierea, uneltele de desen). Registrul are
72 de acțiuni. Un meniu se face din registru (ADR 0250, regula „nimic nu ocolește ușa unică a acțiunilor”), deci acțiunile
lipsă intră întâi în registru.

## Decizia

### 1. Pornirea: un schelet mic înainte, restul după prima randare

- **Înaintea primei randări** vine doar bucata Clasicului cu datele aranjamentului și cu CSS-ul scheletului: înălțimea
  barei de meniuri, a barei de context și a barei de stare, lățimea docurilor, titlurile meniurilor (din dicționar).
  Ținta este **cel mult 1,0 kB**, ca la Atelier (0,46 kB). Așa, nimic nu se mută pe ecran între prima randare și cea de
  după încărcare (proba din ADR 0250).
- **După prima randare**, ca modulul editării, vine bucata cu ce se apasă: conținutul meniurilor, docurile cu file, grila
  proprietăților, bara de context și linia de comandă. Se preîncarcă în fundal (lista de preîncărcare, ADR 0100). Până
  sosește (sub o secundă pe o conexiune obișnuită), titlurile meniurilor se văd, dar nu se deschid.
- **Carcasa (`App.tsx`) primește doar locuri** pentru zonele noi: `meniuri`, `context`, `stare` și `comanda`, plus docuri
  cu file. Fiecare loc este un `<div>` gol, umplut de bucata Clasicului, cum umple azi editarea locul `unelte`.
  Aranjamentele de azi nu au aceste zone, deci pentru ele nu se schimbă nimic.
- **Locurile costă în pornire ~0,2–0,3 kB** (zonele noi din `aranjament.ts` și randarea lor goală). Felia 28.2↑-0 își
  face întâi loc: mută la cerere o bucată din pornire, aleasă după harta pornirii măsurată atunci. Rezultatul trebuie să
  fie pornirea neschimbată sau mai mică, la toate trei măsurile.

### 2. Feliile

Fiecare felie are proba întâi, otrăvurile, capitolul din manual în ambele limbi și ceva de încercat pe canalul
`aranjamente`. Mărimile sunt estimate, gzip pe total. **„Pornirea”** înseamnă cele trei măsuri ale porții.

| Felia | Ce aduce | Total | Pornirea |
| --- | --- | --- | --- |
| 28.2↑-0 | **Loc și schelet.** Locurile zonelor noi în carcasă, bucata de dinainte de randare a Clasicului (datele, CSS-ul scheletului) și locul făcut în pornire. Clasicul nu se poate alege încă în Aspectul. | +1,0 | 0 net (+0,3, apoi −0,3) |
| 28.2↑-1 | **Clipboardul** (§3), în toate aranjamentele: Taie, Copiază, Lipește, Lipește pe loc (Ctrl+X, Ctrl+C, Ctrl+V, Ctrl+Shift+V), ca acțiuni ale registrului, deci și în paletă și în meniul de clic dreapta. | +2,5 | 0 (în modulul editării) |
| 28.2↑-2 | **Acțiunile care lipsesc din registru.** Cele 23 de butoane devin acțiuni, cu eticheta, starea, motivul și tasta lor, înregistrate de modulul editării. Butoanele de azi trec prin ele, iar paleta le primește. | +2,0 | 0 |
| 28.2↑-3 | **Bara de meniuri:** Fișier, Editare, Vectori (cu submeniurile Aliniere, Copiere, Booleanul), Trasee, Mașina, Extensii (cu „Trimite selecția la …”), Ajutor. Are literele Alt, F10 și săgețile. Confirmările apar ca dialog clasic, cu Renunță ca buton implicit. | +4,0 | 0 |
| 28.2↑-4 | **Docurile cu file și bara de stare.** În stânga, filele Proiect, Vectori și Trasee, cu straturile ascunse sau blocate doar pe ecran. Filele foilor stau sub planșă. Bara de stare are comutatoarele Lipire, Grilă și Ghidaje, pasul grilei, zoomul ca listă și timpul jobului. **De aici, Clasicul se poate alege în Aspectul.** | +3,5 | 0 |
| 28.2↑-5 | **Bara de context** a Transformării: lățimea, înălțimea, lacătul și rotirea scrise (împărțită pe 22.12: grila trece în 28.2↑-31). | +1,0 | 0 |
| 28.2↑-31 | **Grila proprietăților.** Grila e doar în Clasic: aceleași date ca panoul, alt randament (împărțită pe 22.12: nodurile trec în 28.2↑-34, textul pe grupuri în 28.2↑-35). | +0,5 | 0 |
| 28.2↑-34 | **Nodul ales în grilă:** X / Y ale nodului și ale mânerelor, „Scoate nodul” ca buton. | +1,0 | 0 |
| 28.2↑-35 | **Textul în grilă, pe grupuri** (Textul, Forma literelor, Așezarea) (împărțită pe 22.12: fila Unealta, cu ancora și înclinarea, trece în 28.2↑-38). | +0,5 | 0 |
| 28.2↑-38 | **Fila Unealta** în docul din dreapta: ancora și înclinarea Transformării (și, după ea, opțiunile altor unelte). | +1,0 | 0 |
| 28.2↑-6 | **Panourile de jos și dialogurile:** animația cu banda operațiilor, verificarea ca tabel (dublu clic duce la loc), „Rolurile mele”, dialogul Exportă vectori al Clasicului și pagina de start ca filă de document. | +4,0 | 0 |
| 28.3↑ | **Linia de comandă** (ADR 0251), cu comenzile ideilor acceptate: `extensie`, `conecteaza`, `roteste 15`, `pen`, `zoom`, `offset 10 ext`, `exportvectori dxf`, `rol "…"`. Pe tabletă apare doar cu o tastatură legată. | +4,0 | 0 |

- **Totalul Clasicului este ~+24,5 kB**, față de 1 199,6 / 1 400 azi. Rămân ~175 kB pentru restul liniilor.
- **Pornirea:** 0 net. Doar bucata de dinainte de randare a Clasicului, ≤ 1,0 kB, se adaugă, și numai când e ales
  Clasicul (a treia măsură: ≤ 124,8 / 125).
- **Telefonul** rămâne cum e hotărât: sub 40 rem, Clasicul folosește aranjamentul Insulelor (ADR 0250 §7, schimbat pe
  18.11).
- **Ce nu intră aici:** ferestrele Mașina și Imprimanta ale Clasicului (bara de comenzi, programul linie cu linie,
  fișierele ca tabel) rămân în 28.6↑, iar fereastra Fonturi a Clasicului rămâne în rândul ei din ideile turei a zecea.

### 3. Clipboardul

- **Copiază** pune piesele alese, cu formele, rolurile și operațiile lor, într-un clipboard al aplicației. Clipboardul ține
  un fragment de document, cu versiunea schemei.
- **Lipește** trece fragmentul prin ușa proiectului salvat (`usaCurenta`, cu migrarea dacă versiunea e mai veche),
  apoi îl pune pe foaia activă, mutat cu un pas (ca „Duplică”), ca piese noi și independente. Un document de altă
  versiune decât cea pe care o înțelege aplicația se refuză, cu motivul.
- **Lipește pe loc** (Ctrl+Shift+V) păstrează coordonatele.
- **Taie** = Copiază + Șterge, într-un singur pas de anulare.
- **Proba:** pentru piese copiate și lipite, programul este octet cu octet cel al pieselor duplicate cu Ctrl+D. Ușa
  refuză un fragment stricat sau cu o versiune necunoscută. *Restrâns în 28.2↑-8:* aceiași octeți doar când piesele
  copiate sunt ultimele pe foaie; altfel Lipește pune copiile la sfârșitul foii, iar Ctrl+D imediat după original, deci
  copiile sunt aceleași (piesa, locul), dar ordinea pe foaie, și cu ea ordinea automată a tăierii, poate diferi.

## Întrebările, cu recomandarea în față

1. **Pornirea Clasicului.**
   - **a (recomandat):** cum e mai sus: un schelet ≤ 1 kB înainte, restul după prima randare, iar locurile din carcasă
     plătite prin mutarea unei bucăți la cerere. Plafonul rămâne 125 kB.
   - **b:** plafonul pornirii urcă la 128 kB, iar meniurile vin înaintea primei randări. Prima randare a oricui (nu doar
     a celor cu Clasicul) cere ceva mai mult.
   - **c:** Clasicul vine întreg după prima randare, fără schelet. Ecranul sare la încărcare, ceea ce încalcă proba din
     ADR 0250.
2. **Până unde ajunge clipboardul.**
   - **a (recomandat):** între filele aplicației din același browser (clipboardul ținut în browser). Ctrl+V cu un SVG sau
     un text venit din alt program deschide fereastra Importă cu el, prin evenimentul de lipire, fără cererea de
     permisiune a browserului.
   - **b:** prin clipboardul sistemului, pentru tot (piesele ca text JSON și SVG). Se pot lipi între browsere și în alte
     programe. Meniul „Lipește” cere atunci permisiunea browserului la prima folosire, iar Firefox nu o dă.
   - **c:** doar în fila de acum.
3. **Piesa pusă de mai multe ori (o instanță legată), copiată.**
   - **a (recomandat):** la lipire, o piesă nouă și independentă, cu forma și operațiile ei. Legătura nu se copiază.
   - **b:** o instanță nouă a aceleiași piese, ca „+1”, dar doar în același proiect. Între proiecte ar fi tot a.
4. **Docurile Clasicului.**
   - **a (recomandat):** docuri fixe, cu file. Fiecare se poate strânge, iar lățimea se trage și se ține în browser.
     Panourile nu se mută dintr-un doc în altul. Interfața personalizabilă rămâne decizia ta de „mai târziu” (13.10).
   - **b:** filele se pot trage dintr-un doc în altul, iar așezarea se ține în browser.
   - **c:** panourile pot pluti ca ferestre separate.
5. **Când apare Clasicul în Aspectul.**
   - **a (recomandat):** de la 28.2↑-4 (meniurile, docurile și bara de stare). Grila, panourile de jos și linia de
     comandă vin în feliile următoare, iar manualul spune ce urmează. Până atunci, se poate încerca pe canalul
     `aranjamente`.
   - **b:** abia după 28.3↑, cu tot Clasicul gata.

## Implementarea (28.2↑-0)

- **Locurile:** `LOCURI` (`meniuri`, `context`, `stare`, `comanda`) și câmpul opțional `locuri` al tipului `Aranjament`
  (`src/ui/aranjament.ts`), cu titlurile fiecărui loc ca chei ale dicționarului de bază; `verificaAranjament` refuză un loc
  necunoscut și un titlu dublat. Carcasa (`App.tsx`, `loc(l)`) randează doar locurile aranjamentului: Insulele și Atelierul
  n-au niciunul, deci la ele nu se schimbă nimic pe pagină.
- **Bucata de dinaintea randării:** `src/ui/clasic.ts` aduce `aranjamentClasic.ts` (datele: zonele Insulelor până la
  28.2↑-4, plus locurile) și `clasic.css` (grila cu rândurile Clasicului, înălțimile fixe: meniurile 2 rem, contextul o țintă
  și 8 px, starea 1,75 rem; sub 40 rem, nimic). 0,19 kB, cu plafonul ei de 1 kB în poarta mărimii
  (`PLAFON_SCHELET_CLASIC_KB`, `scripts/build-determinist.ts`).
- **Oferta:** `ARANJAMENTE_DISPONIBILE` (în build, deci o alegere ținută se încarcă) și `ARANJAMENTE_OFERITE` (ce arată
  Aspectul), fără Clasic până la 28.2↑-4.
- **Locul în pornire:** aplicarea degrupării și a regrupării a ieșit din `jurnal.ts` în `jurnalDegrupare.ts`, înregistrată în
  jurnal de modulele care nasc astfel de comenzi (calculul acțiunilor, tăierea cu surori, panourile), ca la comenzile foilor.
  Măsurat pe 16.12: pornirea 116,9 → 116,4 kB; cu ușa și cu Atelierul 124,2 → 123,7 / 125; cu ușa și cu Clasicul 123,4.
- **Ce se încearcă:** încă nimic din Aspectul. Cu `{"v":1,"aranjament":"clasic","densitate":"normala"}` la cheia
  `cncvs2.aranjament`, aplicația pornește cu scheletul: numele meniurilor (nu se deschid) și benzile goale.

## Implementarea (28.2↑-1)

- **Partea pură** (`src/model/clipboard.ts`): `fragmentDin` face din instanțele alese un document întreg, de versiunea
  curentă, cu foaia de unde s-a copiat și doar piesele folosite, ca JSON canonic (aceleași piese, aceiași octeți);
  `comenziLipire` pune fiecare instanță ca o piesă nouă și independentă (3a), cu id-urile luate ca la „Duplică”, deci,
  lipite imediat după originale, piesele ies cu aceiași octeți ca prin Ctrl+D (proba unitară compară documentele).
- **Clipboardul aplicației** (`src/app/clipboardTinut.ts`, 2a): plicul stă în `localStorage` (`cncvs2.clipboard`), deci
  se vede din toate filele aplicației din același browser; clipboardul sistemului primește doar marcajul („CNC Vector
  Studio: 2 piese copiate”), ca un Ctrl+V de mai târziu să știe de unde a venit ultimul lucru copiat.
- **Acțiunile** (`document.decupeaza`, `document.copiaza`, `document.lipeste`, `document.lipeste-pe-loc`): în registru, cu
  calculul în bucata editării; Decupează ține piesele și le șterge, cu cotele lor, într-un singur pas de anulare. Meniul de
  clic dreapta are Decupează, Copiază și Lipește; paleta, toate patru.
- **Tastele** (`src/app/clipboardTaste.ts`, adus după prima randare): Ctrl+X / C / V se citesc din evenimentele `cut`,
  `copy` și `paste` ale paginii, deci un câmp sau un text ales rămân ale browserului. Lipit cu fișiere sau cu un text SVG
  din alt program, deschide Importă; alt text, nimic.
- **Abateri de la §3, scrise aici:** eticheta e „Decupează” / „Cut”, nu „Taie” („Taie” e acțiunea care taie vectorii,
  ADR 0180); un fragment de altă versiune decât cea curentă se refuză („Copiază din nou”), nu se migrează: plicul trăiește
  cât o sesiune de lucru, iar migrările vin la cerere doar pentru un proiect salvat; cotele pieselor nu se copiază (Ctrl+D le
  copiază, ADR 0333 §3), deci proba „aceiași octeți” se face pe piese fără cote.
- **Mărimea, măsurată pe 16.12:** pornirea 116,4 → 116,8 kB (registrul celor patru acțiuni, tastele, ascultătorul adus la
  cerere); cu ușa și cu Atelierul 123,7 → 124,0 / 125; cu ușa și cu Clasicul 123,8. Față de dinaintea Clasicului (124,2),
  tot −0,2 kB. Tabelul din §2 estima 0 în pornire: intrările registrului și ale tastelor stau în pornire, ca la orice
  acțiune cu tastă; calculul lor e în bucata editării. Totalul 1 202,1 / 1 400.

## Implementarea (28.2↑-2)

- **Felia 28.2↑-2 s-a împărțit în două**, ca fiecare să rămână de mărimea unei felii: **28.2↑-2**, acțiunile modulului editării
  (rândurile „Unelte”, „Aliniere”, „Oglindire”, „Înclinare…”, „Offset…”, „Boolean”, „Verifică vectorii…” din Vectori,
  „Lipire” și „Grilă” din Vedere, „Simularea 3D” din Trasee); **28.2↑-7** (făcută înaintea lui 28.2↑-3, care are nevoie de toate acțiunile), celelalte rânduri „buton sau panou azi” de pe tabla
  „Harta meniurilor” (Exportă vectori, Salvează ca rol, Animează, Ordinea tăierii, Conectează prin USB / WiFi, Deschide
  programul în Mașina, Pornește, Pauză, Oprește, Instalează din fișier, Easy 3Draw; Biblioteca era deja în registru).
- **Lista** (`src/app/actiuniEditare.ts`, în bucata editării): 33 de acțiuni: `unealta.<u>` pentru fiecare unealtă (13, și
  Cuțitul, Arcul, Cotele, pe lângă cele 10 de pe tablă), `vectori.aliniaza-<fel>` (9), `vectori.oglindeste-*` (2),
  `vectori.inclinare`, `vectori.offset`, `vectori.boolean-*` (3), `vectori.verifica`, `vedere.lipire`, `vedere.grila`,
  `trasee.vedere-3d`. Etichetele sunt rânduri de meniu, scurte („Boolean: unește”), în mesajele editării.
- **Purtarea** stă în modulul editării (`Editare.tsx`, după id, din starea de acum). La montare, modulul își pune acțiunile
  în registrul documentului (carcasa i-l dă, `registru`), iar la demontare le scoate: carcasa le întreabă și le rulează pe
  drumul de azi, fără nicio ramură nouă în pornire. Tasta (unde e) stă pe acțiune (câmpul opțional `tasta`), din aceleași
  hărți ca butoanele, iar paleta o arată. Motivele noi: „Alege cel puțin două forme închise.” (booleanul merge pe oricâte forme, ADR 0186; adus la zi în 28.2↑-7), „Distribuirea cere cel puțin trei
  forme alese.”. Paleta are trei grupuri noi: Unelte, Vectori, Trasee.
- **Butoanele de azi trec prin ele** (uneltele, Cotele, alinierea, oglindirea și din bara traseului, înclinarea, offsetul,
  booleanul, verificarea, Lipire, Grilă, vederea 3D): un refuz se spune lângă butoane, ca de la tastatură. Tastele
  uneltelor, Shift+H / V și Shift+L rămân ale modulului (le-ar dubla tastatura carcasei).
- **Ușile manualului** acestor butoane au acum id-urile acțiunilor (aceleași capitole, aceleași 136 de uși).
- **Fără schemă nouă, nimic pe server; documentul și programul, neatinse.**

## Implementarea (28.2↑-7)

- **Rândurile exportului și ale extensiilor** (`ACTIUNI_FISIERE`, `src/app/actiuniEditare.ts`): `export.vectori` („Exportă
  vectori…”, fereastra exportului pe DXF), `export.ordine` („Ordinea tăierii…”, fereastra pe G-code: ordinea e lista ei),
  `extensii.din-fisier` („Instalează din fișier…”) și `extensii.easy3draw` („Easy 3Draw”). Le pune tot modulul editării, ca
  registrul de la pornire să nu crească; starea e acolo (forme pe foaie, pentru G-code și o operație), iar fereastra
  exportului o deschide carcasa, în `executa`, pe ramura butonului „Exportă”. Extensiile trec prin evenimentul paletei:
  gazda cere fișierul `.zip` (ca butonul din bibliotecă) ori deschide Easy 3Draw; neinstalat, îi arată pagina din bibliotecă.
- **Rândurile modulelor aduse la cerere** (`src/app/actiuniModule.ts`): Mașina (`masina.conecteaza-usb`,
  `masina.conecteaza-wifi`, `masina.porneste`, `masina.pauza`, `masina.opreste`, `masina.deschide-program`), „Salvează ca
  rol…” (`taiere.salveaza-rol`) și „Animează” (`trasee.animeaza`), cu etichetele butoanelor lor. Cât e montat, modulul își
  pune rândurile în registrul documentului (cârligul `useActiuniModul`; registrul îl dă modulul editării la montare, iar un
  modul montat înaintea lui îl așteaptă) și le scoate la demontare. **Un rând al unui modul nemontat lipsește din paletă**
  (Mașina, până la prima deschidere a ferestrei; rolul, fără o formă aleasă; animația, fără traseu): meniurile Clasicului
  (28.2↑-3) îl arată oprit, cu motivul lor. O rulare a Mașinii arată întâi fereastra ei. „Deschide programul în Mașina” e
  butonul „Ultimul export” al panoului (fără pornire), nu „Deschide în Mașina” al ferestrei exportului.
- **Paleta:** grupul nou Mașina; „Salvează ca rol…” stă cu Traseele.
- **Ușile manualului:** cele 12 rânduri au ușile lor (148), în capitolele exportului, Mașinii, rolurilor, traseului și
  extensiilor.
- **Pornirea:** 116,810 → 116,843 kB (afișat 116,8); cu ușa și cu Atelierul, 124,1, neschimbat. Cu rândurile în registrele
  carcasei și cârligul în pornire, ar fi fost 116,9.
- **Fără schemă nouă, nimic pe server; documentul și programul, neatinse.**



Reparațiile recenziei lui 28.2↑-0 și -1 (50480765186), cu probele întâi, roșii pe codul de dinainte:

- **Copiază și Decupează nu mai tac când stocarea nu ține plicul** (un DXF foarte mare, `localStorage` plin): refuzul
  `motiv.clipboard-netinut`, spus în zona „mesaj”; Decupează nu șterge nimic. Plicul vechi pleacă (`scriePlic` îl scoate
  la un refuz), deci un Ctrl+V de după spune „Clipboardul e gol”, nu lipește în tăcere ce s-a copiat înainte.
- **Marcajul intră în clipboardul sistemului doar după reușită:** ascultătorul `copy` / `cut` rulează întâi acțiunea și
  pune marcajul doar dacă a mers. Refuzată (proiectul doar de citit, stocarea plină), clipboardul sistemului rămâne cum era.
  Pentru asta, `ruleaza` al unei acțiuni poate întoarce un refuz aflat abia rulând (`Actiune.ruleaza`, `src/ui/actiuni.ts`),
  iar registrul și carcasa (`executa`) îl duc mai departe; refuzurile clipboardului venite din tastatură se spun acum în
  zona „mesaj” (înainte doar din meniu).
- **Un plic dintr-o versiune mai nouă a schemei** (altă filă, deja actualizată) primește `motiv.clipboard-mai-noua`
  („reîncarcă pagina”), nu „stricat”.
- **Proba „aceiași octeți ca Ctrl+D”** e restrânsă la piesele ultime pe foaie (§3, mai sus); o probă nouă arată diferența
  pentru o piesă din mijloc (aceeași copie, alt loc în ordine).
- **Pornirea:** 116,843 → 116,847 kB (afișat 116,8; registrul care duce refuzul); cu ușa și cu Atelierul, 124,1, neschimbat.
- **Otrăvurile:** `test/otravuri/28.2-8.py`, 9 / 9.
## Probele

Probele sunt cele din ADR 0250. Pentru Clasic se adaugă:

- **bara de meniuri și bara de context** încap la 1280 și la 1024 px, cu fontul lat, în română și în engleză;
- **fiecare rând al unui meniu este o acțiune a registrului.** Proba parcurge meniurile și cere `data-actiune` cunoscut
  pe fiecare rând. Un rând fără acțiune cade în proba unitară;
- **literele Alt sunt unice** în fiecare meniu, în ambele limbi;
- **scheletul nu se mișcă la încărcare:** dreptunghiurile zonelor sunt aceleași la `DOMContentLoaded` și după ce sosește
  bucata, cu bucata întârziată anume;
- **clipboardul,** ca la §3: aceiași octeți ca Ctrl+D, ușa pe un fragment stricat, Taie anulat într-un pas.

## Se redeschide dacă

- bucata de dinainte de randare trece de 1,0 kB, sau pornirea nu are loc nici după mutarea unei bucăți;
- owner-ul alege docurile mutabile (4b sau 4c), ceea ce schimbă tipul `Aranjament`.

## Implementarea (28.2↑-9)

Reparațiile recenziei lui 28.2↑-2 și 28.2↑-7 (50496711350), cu probele întâi, roșii pe codul de dinainte:

- **Bara editării în modul urechilor și al încrucișărilor**, deschis din fereastra exportului: butoanele trecute prin
  registru (Lipire, Grilă, uneltele, alinierea…) erau refuzate pe tăcute cât fereastra exportului stătea ascunsă, iar
  refuzul apărea abia după „Gata”. `ruleazaDocument` refuză acum doar cu un dialog cu adevărat deschis, nu cu fereastra
  exportului ascunsă de mod. (Îndreptat în 28.2↑-10: lăsa să treacă și acțiunile care scriu desenul, iar tastele nu
  mergeau oricum în mod.)
- **Oprește, din paletă:** proba vede oprirea (pauza mașinii simulate pleacă, starea nu mai e Hold), cu otrava care face
  rularea goală.
- **Rândurile Mașinii, rulate din fereastra Mașina,** nu mai trec întâi prin Proiectare: își arată singure fereastra.
- **Ușile manualului**, în 28.2↑-2: 136, nu 135 (îndreptat mai sus).
- **Pornirea:** 116,847 → 116,858 kB (afișat 116,9: cele două condiții din `App.tsx`); cu ușa și cu Atelierul 124,2 / 125.
- **Otrăvurile:** `test/otravuri/28.2-9.py`.

## Implementarea (28.2↑-3)

Bara de meniuri, în locul `meniuri` al Clasicului, cu cele șapte meniuri ale scheletului (Fișier, Editare, Vectori, Trasee,
Mașina, Extensii, Ajutor):

- **Locul în pornire, întâi (1a):** continuarea calculului traseului de pe pânză (starea „se calculează”, rezultatul,
  refuzul, workerul căzut) a plecat din `App.tsx` în modulul la cerere al calculului (`traseuPanza`, în
  `src/ui/actiuniExportCalcul.ts`). Pornirea: **116,858 → 116,784 kB** înaintea barei; cu bara, **116,814 kB**; cu ușa și
  cu Atelierul **124,2 → 124,1 / 125**. Bara însăși e o bucată la cerere (`BaraMeniuri`), adusă de modulul editării doar în
  Clasic; scheletul Clasicului, 0,19 → 0,27 kB (fereastra Mașina sub bară), cu ușa 123,9 / 125. O încercare de a scoate
  valibot din pornire (configurarea scrisă de mână) l-a mutat doar în bucata ușii (+9,8 kB, peste plafonul ei de 8): lăsată.
- **Conținutul meniurilor e date** (`src/app/meniuriClasic.ts`): fiecare rând e un id al registrelor (aceleași elemente ca
  paleta: eticheta, starea, motivul, tasta), rulat prin ușa carcasei (`executa`). Un rând al unui modul nemontat (Mașina,
  „Salvează ca rol…”, „Animează”) apare oprit, cu eticheta și motivul lui (`LIPSA`); orice alt rând lipsă nu apare. Proba
  unitară cere fiecare id în registre și fiecare rând al modulelor în `LIPSA`, cu textele în ambele limbi.
- **Tastatura, ca în programele de birou:** Alt + litera deschide meniul pe primul rând, F10 duce focusul pe Fișier,
  săgețile trec între meniuri și rânduri, dreapta deschide un submeniu, stânga îl închide, Enter rulează, Escape închide și
  întoarce focusul (pe titlu, apoi unde era). Un rând ales închide meniul, întoarce focusul și abia apoi rulează.
- **Meniul deschis stă pe `body`:** în locul lui ar fi rămas sub bara de context (același nivel, în contextul locului). Un
  fundal, de sub bara de meniuri până jos, prinde clicul din afară înaintea gesturilor pânzei (ele ascultă pe `window`, la
  captură) și închide meniul; mausul trece liber între titluri.
- **Fereastra Mașina și Imprimanta** încep sub bara de meniuri în Clasic: meniurile rămân ale aplicației în orice fereastră.
- **Abateri, scrise:** șapte meniuri, ca scheletul (§2), nu opt, ca nota de pe canvas din 13.11: rândurile Vederii (Lipire,
  Grilă, Cote, Toate foile, zoomul, panourile, tema) stau într-un submeniu al Editării. „Confirmările ca dialog clasic” nu
  vin aici (aplicația n-are confirmări ale browserului de înlocuit): rămân pentru 28.2↑-6. Rândurile se citesc la
  deschiderea meniului: o schimbare cât meniul e deschis (o mașină care se leagă) se vede la redeschidere. Manualul primește
  capitolul Clasicului odată cu alegerea lui din Aspectul (28.2↑-4).
- **Probele:** `test/unit/meniuriClasic.test.ts`, `test/e2e/clasic.meniuri.spec.ts` (5), `clasic.schelet.spec.ts`
  (adus la bară). **Otrăvurile:** `test/otravuri/28.2-3.py`.

## Implementarea (28.2↑-10)

Reparațiile recenziilor lui 28.2↑-9 (50510349714) și 28.2↑-8 (50510347024), cu probele întâi, roșii pe codul de dinainte:

- **Modul urechilor și al încrucișărilor, deschis din export, nu mai lasă desenul să se schimbe.** 28.2↑-9 lăsa să treacă
  orice acțiune pe document: lista foilor („+ Foaie nouă”, „Șterge foaia”), alegerea din listă, Grupează, booleanul,
  tăierea, reparațiile, alinierea. O schimbare a desenului sub mod schimba nodurile pe care stau urechile alese, iar
  locurile, scrise la „Gata”, rămâneau pe noduri care nu mai sunt (lucrarea lăsa elementul nou fără urechi: piesa ieșea
  tăiată de tot). Acum, în mod, trec doar acțiunile care nu scriu desenul: Lipire, Grilă și uneltele (`permisaInMod`,
  `App.tsx`); restul rămân refuzate, ca înainte de 28.2↑-9. Scutirea e doar a ferestrei exportului ascunse de mod: cu
  Setări, Proiecte, Frezele sau Aspectul deschise peste el, totul e refuzat, iar aplicația de sub ele redevine inertă
  (ca sub orice fereastră; înainte, `modDinExport` o lăsa vie).
- **Butonul și tasta, exact:** în mod, butoanele Lipire și Grilă merg; tastele desenului nu (Shift+L inclus), fiindcă
  modulul editării e oprit cât ține modul, ca pânza să fie a modului. Nu se mai spune că fac același lucru.
- **Pașii dinaintea unei erori (A.11a):** de la 28.2↑-8, observatorul utilizării era chemat după rulare, deci o acțiune
  care arunca lipsea din pași, iar una rulată de alta venea înaintea celei care o rulase. Acum fiecare rulare își ia locul
  înaintea rulării, iar cea dinafară le spune observatorului pe toate la capăt, în ordinea cererii, și când a aruncat (cu
  „ok”: a rulat); refuzul aflat abia rulând rămâne rezultatul ei.
- **Probele:** `utilizare.inregistrator.test.ts` (+1), `urechi-alese.spec.ts` (+1).

## Implementarea (28.2↑-11)

Recenzia lui 28.2↑-10 (50523253620) a găsit pe același drum o scăpare mai veche: **meniul foii ocolea garda modului
urechilor.** Cât ține modul, lista foilor e vie, iar din meniul foii (în listă și sub foaia de pe pânză) „Proprietăți”
schimba foaia activă de sub `ModUrechi` (care trecea pe o foaie unde piesa poate lipsi), iar „Așază pe foi…” deschidea
dialogul, care rula `foaie.aseaza` direct, pe lângă gardă (instanțele se mutau, iar locurile urechilor, scrise la „Gata”,
rămâneau pe nodurile de dinainte). Acum „Proprietăți” și „Așază pe foi…” nu fac nimic cu un dialog deschis (deci nici în
mod), deschiderea dialogului din panoul tăierii are aceeași gardă, iar aplicarea din dialog refuză cât ține modul.
**Proba întâi:** `urechi-alese.spec.ts` (+1), pe ambele drumuri, roșie pe codul de dinainte. **Otrăvurile:**
`test/otravuri/28.2-11.py`.

## Implementarea (28.2↑-12)

Mărunțișurile recenziei lui 28.2↑-11 (50529865369). **Proba „Așază” nu mai trece pe loc:** dialogul „Așază pe foi” vine la
cerere, deci `toHaveCount(0)` cerut imediat după clic trecea și fără gardă, înaintea încărcării. Acum proba deschide
dialogul o dată înaintea modului (bucata e încărcată), iar după „Așază” din mod așteaptă închiderea meniului și două cadre,
apoi cere că dialogul lipsește; fără garda din `aseaza` (otrava F02), dialogul apare chiar atunci și proba cade.
**Refuzul din dialog are motivul lui,** `motiv.urechi-foi` („Cât alegi urechile, foile nu se schimbă.”), în locul lui
`motiv.nimic-ales`, deși azi nu se poate ajunge la el din browser (F03).

**Și recenzia lui 28.2↑-3 (50530510607), în aceeași felie.** (1) **Alt + o literă nu mai e scurtătura literei:**
`tastaApasata` scrie și Alt, deci Alt+T deschide meniul Trasee și nu mai comută „Arată traseul”, oricare dintre cele două
ascultătoare ale tastaturii ar veni întâi. (2) **Rândurile meniurilor arată tasta** din registru sau, ca paleta, din tabelul
scurtăturilor (Anulează, Copiază, Duplică, Șterge, Arată traseul…). (3) După un rând ales cu mausul, focusul pleacă de pe
titlul meniului, înapoi pe pagină. (4) Cu o cale începută cu Pen, Escape și Enter dintr-un meniu sunt ale meniului. (5)
„Salvează ca rol…”, oprit, spune de unde se salvează rolul (secțiunea Tăierea), nu „Selectează întâi ceva”. (6) Proba din
Insule apasă Alt + F și cere că aplicația nu-l oprește. **Locul în pornire:** Alt în `tastaApasata` adaugă 0,008 kB, deci
comanda înălțimilor de imprimare (`comandaInaltimi`, 3.6l) o face acum fereastra Imprimanta (adusă la cerere), iar carcasa
doar o scrie: pornirea 116,924 → 116,799 kB; cu ușa și cu Atelierul 124,2 → 124,1 / 125. **Proba întâi:** `clasic.meniuri.spec.ts` (+3, plus tastele și
focusul în proba primului clic), `scurtaturi.test.ts` (+1). **Otrăvurile:** `test/otravuri/28.2-12.py`.

## Implementarea (28.2↑-13)

Recenzia lui 28.2↑-12 (50541162900): calea Pen lua încă Escape și Enter cât un meniu al barei era deschis, dacă focusul nu
era în el. Se ajunge acolo în Chromium când rândul focusat pleacă sub maus (Alt + E, apoi mausul pe alt titlu: focusul cade
pe `body`) și în Safari, unde un clic nu focusează titlul. Punctul 4 de mai sus cere ca, cât un meniu e deschis, Escape și
Enter să fie ale lui oriunde ar fi focusul. Acum:

- bara ascultă la captură, pe `window`, înaintea desenului: cu un meniu deschis și focusul în afara barei și a meniurilor,
  Escape închide meniul (focusul pe titlul lui, ca până acum), Enter nu face nimic, iar niciuna nu mai ajunge la desen; cu
  focusul într-un rând, rândurile își țin tastele, ca până acum. În primul commit al feliei (`fcbfc95e`), calea Pen avea și
  o gardă după „un `.meniu-clasic` e deschis”; ascultătorul barei, pus la montare, lua tastele înaintea ei, deci era cod mort
  (otrava G01 a scăpat) și a ieșit în `3b333f92`. Garda lui -12, după ținta tastei, a rămas.

Proba scenariului A, scrisă întâi și roșie pe codul lui -12. Proba Alt + F din Insule ascultă acum la captură, pusă înaintea
aplicației (o oprire la captură a aplicației n-o mai ascunde), și cere că a văzut tasta. Pornirea neschimbată (116,799 kB).

## Implementarea (28.2↑-16)

Recenzia lui 28.2↑-13 (50546888115): ascultătorul de captură al barei lua Escape și Enter și unui dialog deschis peste un
meniu (paleta deschisă cu Ctrl+K: Enter nu mai rula comanda, primul Escape închidea meniul din spate). Era a treia gardă pe
aceeași tastatură, fiecare cu un caz nou; deci regula s-a schimbat, nu s-a mai adăugat o gardă: **un meniu deschis are
mereu focusul în bară sau în meniuri**.

- Deschis cu mausul, sau trecut cu mausul pe alt titlu, meniul pune focusul pe titlul lui (cu tastatura, pe primul rând,
  ca până acum); mausul pe un rând sau pe titlul unui submeniu îl focusează. Așa focusul nu mai cade pe `body` când rândul
  focusat dispare, iar în Safari un clic pe titlu îl focusează oricum.
- Focusul plecat din bară și din meniuri (un dialog, paleta, pânza) închide meniul; la fel aplicația devenită inertă (bara
  inertă își pierde focusul, deci tot `focusout` o închide: un observator al lui `inert`, încercat întâi, era de prisos;
  otrava H03 a scăpat).
- Ascultătorul de captură (`tastaInAfara`) a ieșit: cu focusul mereu în bară sau în meniuri, garda din calea Pen după ținta
  tastei (din -12) ajunge, oricare ar fi ordinea montării.

Probele, scrise întâi și roșii pe codul lui -13: scenariul A (focusul pe titlul nou, calea păstrată); clicul fără focus, ca
în Safari, și focusul plecat care închide meniul; paleta peste un meniu deschis cu mausul (meniul se închide, Escape închide
paleta, Enter rulează comanda). Bara montată după o cale Pen începută nu se poate provoca pe baza feliei (Clasicul vine
doar din stocare, deci cu o reîncărcare; alegerea din Aspectul e a lui 28.2↑-4, parcată). Pornirea neschimbată.

## Implementarea (28.2↑-14)

Docurile cu file, partea din stânga (cerută de sesiunea principală pe 21.12, la „ok, continua cu recomandarile liniilor” al
owner-ului; schița e planșa „B · Panourile Proiect și Vectori” de pe canvas). **Fila Trasee** (ordinea tăierii cu timpul
fiecărei operații) vine în **28.2↑-29**; filele foilor sub planșă vin în 28.2↑-15.

- **Filele** le pune modulul editării, cât aranjamentul are bara de meniuri, în panoul listei din docul din stânga
  (`FileStanga`, în bucata barei de meniuri): **Proiect** e arborele de azi, **Vectori** straturile foii active. Fila aleasă
  stă pe panou (`data-fila`), iar CSS-ul ascunde arborele pe Vectori; strâns, panoul nu-și arată filele. Săgețile stânga și
  dreapta trec între file. Carcasa nu s-a schimbat (niciun loc nou): pe telefon, Clasicul e Insulele, deci n-are bara de
  meniuri și nici filele.
- **Straturile** sunt piesele foii active după felul tăieturii (`src/app/straturiRol.ts`, pur): felul unei piese e al primei
  ei operații în ordinea exterior, interior, pe linie, stânga, dreapta, buzunar, găurire, V-carve, teșire, textură,
  degroșare, finisare; fără operații, „Fără operație”. Fără `model/rol.ts` (geometria imbricării): doar câmpurile operațiilor,
  deci nicio bucată comună nouă. Fiecare strat are numărul pieselor, pastila de culoare (doar în panou), **ochiul** și
  **lacătul**.
- **Doar pe ecran:** modulul editării scrie instanțele straturilor alese în `straturiEcran` (un semnal din pornire). Pânza nu
  desenează instanțele ascunse (`listaDesen` le sare), iar clicul (modulul alegerii și apăsarea din editare) și cadrul nu
  aleg nici ascunsele, nici blocatele (`instantaLa` primește `sari`). Documentul, traseul, verificarea și exportul nu le
  văd. O formă aleasă care ajunge într-un strat ascuns sau blocat iese din selecție. Starea nu se ține: o reîncărcare le
  arată pe toate. Cotele și Cuțitul își aleg formele cu funcțiile lor (`distantaForme`, tăierea), neatinse.
- **Locul în pornire:** filtrul și semnalul adaugă 0,080 kB, așa că ștergerea selecției trece în calculul adus la cerere
  (`comenziStergere`, `comandaCoteSterse` și `document.sterge-selectia`, cu garda „editarea se încarcă” până vine modulul,
  ca degruparea). Pornirea 117,237 → 117,031 kB; cu ușa 124,082 → 123,864; cu ușa și cu Atelierul 124,546 → 124,328 / 125.
- **Comentariul din `Panza.tsx`** (mărunțișul recenziei lui 28.2↑-28, 50730146481) spune acum că doar zoomul cerut și
  potrivirea mută desenul sub mausul nemișcat; rotița ține punctul de sub cursor.
- **Proba întâi:** `clasic.straturi.spec.ts` (6: filele, ochiul, lacătul, Insulele, 1024 px cu fontul lat în ambele limbi),
  roșie pe codul de dinainte (5 din 6; a șasea spune că Insulele n-au filele); `straturiRol.test.ts` (3);
  `actiuni.calcul.test.ts` (+1: ștergerea fără calcul). **Otrăvurile:** `test/otravuri/28.2-14.py`; lista 10.4m urmează
  ștergerea în `actiuniDocumentCalcul.ts`.

## Implementarea (28.2↑-30, „-14b”)

Reparațiile recenziei lui 28.2↑-14 (50891359178):

- **O formă aleasă care devine nealegibilă iese din selecție, oricum ar ajunge acolo.** În -14, doar clicul pe ochi sau pe
  lacăt o scotea; o formă aleasă căreia i se dădea din panou rolul unui strat ascuns (sau o anulare care o muta acolo)
  rămânea aleasă, cu cutia și mânerele în jurul ei, iar Delete, mutarea și rotirea lucrau pe o formă nevăzută. Acum un
  efect al editării compară selecția cu instanțele publicate ca nealegibile (`straturiEcran`) la fiecare schimbare a lor sau
  a selecției și le scoate. Proba: dreptunghiul ales, trecut prin rol în stratul Interior ascuns, apoi blocat.
- **Lipirea:** un strat ascuns nu dă ținte de lipire (nu-l vezi); unul blocat le dă (se vede, doar nu se alege). Alegerea
  liniei, cu recomandarea sesiunii principale.
- Comentariile rămase pe funcția greșită (`Editare.tsx`, `actiuniDocumentCalcul.ts`), puse la locul lor.

Pornirea, neschimbată.

## Implementarea (28.2↑-32, cerută ca -15b)

Reparațiile recenziei lui -15 (50956612181), cerute de sesiunea principală pe 22.12, înaintea lui -5:

- **Important: filele foilor peste ferestre.** Ferestrele Mașina, Imprimanta și a extensiei ocupă rândurile 3 … −2 ale
  grilei Clasicului, deci și rândul filelor, iar locul `foi` vine după ele în pagină, la același `z-index`: fâșia filelor
  stătea peste capătul ferestrei. Acum, cât una dintre ele se vede, locul filelor e ascuns (`visibility: hidden`, în
  `clasic.css`, deci fără cost în pornire), iar rândul își ține locul: pânza ascunsă nu se mișcă, iar la întoarcere filele
  stau unde erau. Proba: Mașina și Imprimanta deschise, cu `elementFromPoint` unde stăteau filele, derulate la capăt;
  fereastra extensiei folosește aceeași regulă, cu proba ei din 28.2↑-33 (extensia de probă, instalată în probă).
- **Escape pe filă:** meniul deschis de la tastatură lasă focusul pe filă; Escape îl închide și de acolo. Proba nu mai
  mută singură focusul în meniu.
- **Meniul ultimei file** nu mai iese din locul filelor la dreapta: se mută spre stânga cât e de lat (lățimea, venită după
  încărcarea meniului, o urmărește un `ResizeObserver`).
- **Timpul lipsă** are o funcție pură (`timpRespins`, în calculul la cerere), cu proba ei. Pornirea scade: 117,101 kB.
- **Otrăvurile 28.2-32:** 5 / 6; E06 (observatorul lățimii meniului scos) e practic echivalentă în probă: arborele aduce
  meniul foii înainte, deci el are lățimea la prima așezare.

## Implementarea (28.2↑-47)

Recenzia lui -45 și -46 (51225907566): proba reîncercării accepta 1 sau 2 cereri, iar prima cerere, cea oprită, dădea deja
1, deci proba trecea și fără nicio reîncercare (otrava R01 scăpa).

- **Proba dovedește reîncercarea:** unde browserul reîncearcă (orice în afară de Windows, deci și CI-ul), cere exact 2
  cereri și, după reîncercare, locul dat de regulă: cu Transformarea, forma de jos de pe foaie nu lasă loc barei dedesubt,
  deci rezerva o ține la marginea zonei, iar regula o pune deasupra formei (proba cere bara cu peste 100 px mai sus). Pe
  Windows, unde Edge ține eșecul, rămâne comportamentul de rezervă din -46 (1 sau 2 cereri, bara la vedere, o eroare).
- **R01, rulată din nou: prinsă.** Ancorele listelor 28.2-42, -44, -45, neschimbate.
- **Pornirea**, cu ușa și cu Atelierul: 124,775 / 125 kB, neschimbată față de -46 (doar proba).

## Implementarea (28.2↑-46)

Recenzia lui -45 (51223283971):

- **Eroarea bucății căzute, o singură dată pe sesiune.** Pe Edge din Windows, reîncercarea lui -45 cere același
  `import('./locBara.ts')`, iar Edge îi întoarce eșecul ținut (ADR 0042, `la-cerere.spec.ts` acceptă 1 sau 3 cereri): bara
  rămâne pe rezervă până la reîncărcare, iar fiecare selecție după golire ar fi scris încă o eroare. Acum eroarea se scrie
  în jurnal doar la prima cădere (`eroareRegula`, la nivelul modulului).
- **Rezerva ține cât se reîncearcă:** la golirea selecției, starea nu mai trece prin `null`; reîncercarea pornește la
  selecția următoare cu bara pe rezervă, deci bara se vede din prima randare.
- **Mânerul tras:** proba lui (litera O a unui șablon de plăcuțe), cu otrava N02.
- **Probele întâi:** `bara.selectie.zona.spec.ts`: reîncercarea acceptă pe Windows 1 sau 2 cereri, ca `la-cerere.spec.ts` (în rest cere 2), dar cere
  bara la vedere în timpul reîncercării și o singură eroare; cu bucata căzută la fiecare cerere, trei selecții dau tot o
  eroare. `noduri.refuz.spec.ts` (+1, mânerul). Roșii pe codul lui -45 (bara ascunsă, „3 erori”).
- **Otrăvurile:** 28.2-45 (N02, R04, R05), C02 din 28.2-42 mutată; R01, mutată, prinsă abia în -47.
- **Pornirea**, cu ușa și cu Atelierul: 124,775 / 125 kB (+0,049 față de -44, cu -45; din care -46, +0,025: rezerva ținută
  și eroarea o dată).

## Implementarea (28.2↑-45)

Recenzia lui -43 și -44 (51209132910):

- **Nodul tras:** la eliberarea unui nod sau a unui mâner în unealta Noduri, rezultatul lui `aplicaForma` se citește; un
  refuz al documentului (literele șablonului unor plăcuțe) se spune în zona „mesaj”, ca la Delete, dublul clic și tipul.
  Înainte, nodul sărea înapoi fără niciun mesaj.
- **Rezerva barei nu mai e definitivă:** dacă bucata regulii (`locBara.ts`) n-a venit, se cere din nou la selecția
  următoare (după ce selecția s-a golit). Pe Edge din Windows reîncercarea nu aduce bucata: Edge ține eșecul unui
  `import()` până la reîncărcare (ADR 0042), deci acolo rezerva rămâne până la reîncărcare (precizat în 28.2↑-46). Rezerva e acum o funcție cu semnătura regulii (`rezerva`, în pânză): limitele din
  zona liberă (`zonaLibera()`, ca regula; 72 / 66 px doar fără zonă) și, cu Transformarea, golul regulii sub formă
  (16 + 34 + 10 px), deci nici pe rezervă eticheta gestului nu sare peste formă din cauza barei. Sus, lângă barele de sus,
  rezerva nu mai lasă loc etichetei (doar regula o face): un caz rar, cu forma deasupra vederii și bucata căzută.
- **Proba DXF:** verificarea „eticheta chiar sub cutie” din `import.spec.ts`, pusă în -44 sub o condiție falsă acolo (bara
  stă în formă), n-a rulat niciodată: scoasă. Locul sub formă îl dovedește `bara.selectie.zona.spec.ts`.
- **Probele întâi:** `noduri.refuz.spec.ts` (+1, nodul tras), `bara.selectie.zona.spec.ts` (+2: bucata cerută din nou, rezerva
  sub bara de meniuri a Clasicului; proba rezervei cere golul de 60 px), roșii pe codul de dinainte.
- **Otrăvurile:** 28.2-45; M02 din 28.2-44, mutată pe rezerva nouă.
- **Pornirea**, cu ușa și cu Atelierul: 124,750 / 125 kB (+0,024 față de -44: reîncercarea și golul rezervei; garda
  `typeof ResizeObserver` din `refBara`, de prisos fiindcă mărimea pânzei îl folosește fără gardă, scoasă).

## Implementarea (28.2↑-44)

Recenzia lui -43 (51180487419):

- **Marja de sub eticheta gestului: golul e 16 + 34 + 10 px** (era + 8). `Manere` ia marginea de jos a etichetei din
  top-ul barei selecției, măsurat de browser (`getBoundingClientRect()`) minus 8, iar Chromium ține pozițiile în trepte de
  1/64 px și taie restul: la o latură fracționară (pe ecran, `ty − minY · scara` e de obicei fracționară), bara se măsura
  puțin mai sus decât `top`, `susEticheta` nu mai vedea loc și eticheta sărea sub barele de sus, peste formă. Am ales
  marja în regulă (încă 2 px, mai mult decât orice tăiere de 1/64), nu o toleranță în `susEticheta`: eticheta rămâne o
  funcție pură de ce măsoară `Manere`, iar regula barei e singurul loc care știe că eticheta trebuie să încapă sub cutie.
- **Probele:** `locBara.test.ts` măsoară bara cum o măsoară Chromium (tăiată la 1/64) pe cele 2 000 de cutii fracționare:
  pe codul lui -43 cade din prima cutie. În browser, `bara.selectie.zona.spec.ts` cere eticheta chiar sub formă (16 px sub
  latura de jos) pe nouă locuri fracționare. (Verificarea pusă atunci și în proba DXF din `import.spec.ts` n-a rulat
  niciodată: acolo bara stă în formă; scoasă în 28.2↑-45.)
- **Fără bucata regulii,** proba cere bara la 12 px sub latura de jos a formei, nu doar „neacoperită”.
- **Otrăvurile:** 28.2-44 (M01 și M03: marja de 8 px, în proba unitară și în browser; M02: ramura `'cazuta'` cu alt gol); `sub` mutat în 28.2-42. Locurile probei din browser se socotesc din scara măsurată pe ecran: pe Linux, cu alte fonturi, locurile fixe în mm nu dădeau nicio bară sub formă.
- **Pornirea**, cu ușa și cu Atelierul: 124,726 / 125 kB (neschimbată: `locBara.ts` vine la cerere, iar `Panza.tsx` nu s-a schimbat).

## Implementarea (28.2↑-43)

Mărunțișurile recenziei lui -35…-42 (51150160226):

- **Golul de sub formă, cu Transformarea, e 16 + 34 + 8 px** (era + 4). `Manere` îi lasă etichetei gestului banda până la
  8 px deasupra barei selecției, iar `susEticheta` o pune sub cutie doar dacă încape acolo; cu 4 px mai puțin, nu încăpea
  niciodată și sărea sub barele de sus, peste formă. `locBara.test.ts` vede acum locul etichetei, prin `susEticheta`, pe
  2 000 de cutii.
- **Dacă bucata regulii nu se încarcă,** bara nu mai rămâne ascunsă: stă sub formă (12 px, ținută între 72 px sus și 66 px
  jos, ca înainte de -42), iar eroarea merge în jurnal (`reportError`).
- **Nodurile:** dublul clic pe o latură și schimbarea tipului citesc rezultatul lui `aplicaForma`, ca Delete după -40: un
  refuz al documentului (literele șablonului unor plăcuțe) se spune, iar nodul ales rămâne.
- **Otrăvurile fără țintă după -42:** Z01–Z03 din `28.2-41.py` și P01 din `10.5b.py`, scoase cu o notă; le acoperă L01,
  L04–L07 din `28.2-42.py` și R07 din `28.2-40.py`. L10, nouă: golul de 4 px.
- **Pornirea**, cu ușa și cu Atelierul: 124,710 / 125 kB (+0,073 față de -42, din rezerva din pânză).

## Implementarea (28.2↑-42)

Recenzia lui -41 (51108822043): a treia rundă pe locul barei selecției (-39 o pusese peste mânerul de rotire, -40 a lăsat
32 px, -41 a limitat-o la zona liberă și a pus-o iar peste mâner, la formele de ~173–197 mm cu Y = 0). În locul încă unui
prag, o regulă (`src/canvas/locBara.ts`, pură):

- **Locurile, în ordine:** sub formă (12 px sub latura de jos, deci sub mânerele de jos), deasupra ei (10 px peste latura
  de sus; cu Transformarea, peste eticheta gestului, care stă peste mânerul de rotire). Bara ia primul loc care stă tot în
  zona liberă (plus 8 px). Prin construcție, niciunul nu atinge un mâner al Transformării (cele opt de scalare, cel de
  rotire, eticheta gestului), iar proba unitară o cere pe 2 000 de cutii. Fără Transformare nu e niciun mâner.
- **Eticheta gestului** nu stă mereu deasupra: când acolo ar intra sub bare, `susEticheta` o pune sub cutie, iar când nici
  acolo nu încape, chiar sub barele de sus. Cu Transformarea, locul „sub formă” începe deci sub locul etichetei de sub cutie
  (16 + 34 + 4 px), iar locul de rezervă, sub cel de lângă barele de sus. Fără asta, completul lui -42 a căzut la proba DXF
  din `import.spec.ts` (piesa trasă până sub bare: bara peste etichetă).
- **Fără niciun loc liber,** bara stă în formă, sub mânerele de sus, nu peste ele (ținută în zonă: atunci mânerele de sus
  ies din ea).
- **Înălțimea barei** e măsurată, cu bara traseului de sub ea; zona liberă e cea a potrivirii foii (fără ea, 72 px sus și
  66 px jos, ca înainte).
- **Proba, pe proprietate:** `bara.selectie.zona.spec.ts`: Insule și Clasic, 1280 și 1024 px, Selecția și Transformarea, un
  dreptunghi lat cât foaia la Y = 0, cu înălțimea de la 10 la 200 mm (și 173, 185, 197); la fiecare, bara nu atinge niciun
  mâner și nicio insulă de sus. Pe codul lui -41 cade (Insule, 1280 px, Transformarea, 180 mm: bara peste mânerul de rotire).
  `locBara.test.ts`: cazurile pe hârtie și 2 000 de cutii la întâmplare. Cu „Arată traseul”, același dreptunghi mutat în
  sus de la marginea foii: bara traseului nu iese din zonă și nu e acoperită.
- **Regula, fără ce nu contează:** prima formă judeca și mânerele în fiecare loc și avea un al treilea loc, „în formă”.
  Otrăvurile au arătat că ambele erau echivalente (sub și deasupra nu ating mânerele prin construcție, iar „în formă” era
  chiar locul de rezervă), deci au ieșit; otrăvurile `28.2-42.py`, 9 / 9 prinse.
- **Regula vine la cerere,** la prima selecție (`import('./locBara.ts')` în pânză): în pornire ar fi adus 0,4 kB. Până
  sosește, bara stă ascunsă (o selecție nouă o arată oricum abia după 0,3 s). Pornirea, cu ușa și cu Atelierul: 124,637 / 125
  kB (+0,092 față de -41).
- **Otrava R07** din `28.2-40.py`, fără țintă după regulă, mutată pe `locBara.ts`.

## Implementarea (28.2↑-41)

Reparațiile recenziei lui -39 și -40 (51088697021), cerute de sesiunea principală pe 22.12:

- **Bara selecției rămâne în zona liberă.** Cei 32 px lăsați mânerului de rotire (-40) se scădeau cu orice unealtă, iar
  limita de sus rămânea 72 px: cu o formă cât foaia, bara urca sub bara de sus și extensia ei, cu Duplică, Șterge și
  Proprietăți de neapăsat. Acum limita de sus e marginea zonei libere (`zona`, aceeași cu a potrivirii foii), plus 8 px, iar
  cei 32 px se scad doar cât mânerele Transformării sunt pe pânză (editarea o spune aplicației, `onRotire`; pânza primește
  `cuRotire`). O formă cât zona primește bara peste latura ei de sus, în zonă: vizibilă, chiar dacă acoperă forma.
- **Extensia, judecată:** `verificaAranjament` spune o acțiune necunoscută, o dublură sau un aspect necunoscut din
  `extensie`.
- **Două otrăvuri vechi fără țintă, mutate:** N02 din `28.1m.py` (Delete refuzat, după -40) și E06 din `13.A.py` (filtrul
  barei de jos, rupt pe două rânduri în -39).
- **Manualul:** virgula după „bottom right” / „dreapta-jos”, rândurile reflowed.
- **Proba întâi:** `bara.selectie.zona.spec.ts` (8: Insule și Clasic, 1280 și 1024 px, cu și fără Transformare), roșie în
  Insule la 1280 px; `aranjament.test.ts` (+1).

## Implementarea (28.2↑-40)

Reparațiile recenziei lui 28.2↑-35 și -37 (51057399355), cerute de sesiunea principală pe 22.12, peste -39:

- **Cât tragi un mâner de pe arc, pânza arată nodul ales.** -37 lăsase nodul ales pe indicele documentului până la eliberare,
  dar pânza desenează calea trasă (convertită, cu alt indice): evidenția nodul cu indicele vechi, cu mânerele lui, iar mânerul
  tras fugea de sub cursor. Tragerea ține acum și indicele ei (`tras.nod`); pânza (nodul ales, mânerele, tipul) îl citește pe
  calea afișată, iar grila rămâne pe documentul de acum. Și în Insule.
- **Delete pe un nod refuzat de document** spune motivul în zona „mesaj” și lasă nodul ales, ca „Scoate nodul”; al doilea
  Delete e tot al nodului, nu ajunge la ștergerea selecției. Proba: literele șablonului unor plăcuțe (fontul cu o singură
  linie, deci un colț pe care unealta l-ar putea scoate); motivul arătat e al documentului.
- **În Clasic, rândul de butoane al textului** (Adaugă, Aplică, Relief din text, Închide) se rupe pe mai multe rânduri în
  coloana îngustă, iar textul unui buton nu se mai strânge sub lățimea lui; proba trece prin editare, cu fontul lat.
- **Bara selecției nu mai acoperă mânerul de rotire.** La porțile lui -39 (extensia barei mai lată, foaia încadrată cu câțiva
  pixeli mai jos), bara a trecut deasupra dreptunghiului din colț, peste mânerul de rotire al Transformării, iar un clic pe
  mâner apăsa „Șterge”. Deasupra cutiei, bara urcă acum cu încă 32 px, cât mânerul (`Panza.tsx`).
- **F6 în Insule:** fără „Arată traseul”, bara de jos n-are butoane, deci F6 o sare (regula zonelor din 28.1↑g).
- **Otrava E08** din `28.2-34.py`, VOID după -37, mutată pe codul de azi.
- **Proba întâi:** `clasic.nod.spec.ts` (+2), `noduri.refuz.spec.ts` (1), `bara.selectie.rotire.spec.ts` (2), `clasic.text.spec.ts`
  (proba încadrării, prin editare), roșii pe codul de dinainte.

## Implementarea (28.2↑-37)

Reparațiile recenziilor lui 28.2↑-34 (51028097729, 51028113664), cerute de sesiunea principală pe 22.12, înaintea lui -35, ca
„28.2↑-34b” (numerotate -37: id-urile feliilor au doar cifre după cratimă; fila Unealta trece pe -38):

- **O valoare scrisă și neconfirmată nu se mai pierde la o tragere.** Unealta Noduri își ascultă apăsarea pe fereastră, la
  captură, înaintea câmpului; alegerea altui nod redesena panoul, iar câmpul se demonta înainte să aplice valoarea. Acum, la
  apăsare, unealta scoate din focus un câmp deschis al nodului ales (ieșirea din câmp îl aplică), iar tragerea își ia calea din
  documentul de acum la prima mișcare și la eliberare (`rebazeaza`; la un mâner de pe arc, conversia se reface pe calea nouă).
- **Refuzul documentului ajunge la câmp.** `aplica` al uneltei întoarce rezultatul lui `document.forma`, deci un câmp refuzat
  ține valoarea scrisă și arată motivul (contractul lui `CampNumeric`, ADR 0038 §5); „Scoate nodul” spune refuzul în zona
  „mesaj” și lasă nodul ales. Tragerea pe pânză rămâne fără motiv la un refuz, ca înainte.
- **Mânerul de pe arc:** cât îl tragi, grila arată tot nodul ales din documentul de acum; indicele din calea cu curbe îl
  primește abia când documentul o ține (la un refuz, nodul de dinainte).
- **Zecimalele:** valorile nodului vin prin `valoareDerivata`, ca restul panoului: 120,3456 se arată și se scrie întreg.
- **Fișa etapei:** rândul lui -34 are „8 / 8” la otrăvuri și mărunțișurile lui -31 și -36.
- **Proba întâi:** `clasic.nod.spec.ts` (+4: valoarea neconfirmată și tragerea, refuzul, mânerul de pe arc, zecimalele), roșie pe
  codul de dinainte (4 din 4). Refuzul lui „Scoate nodul” n-are probă în browser: un refuz al documentului la ștergerea unui nod
  cere un document anume (șablonul unor plăcuțe).
- **Otrăvurile 28.2-37:** 6 / 6.

## Implementarea (28.2↑-35)

Textul în grila proprietăților, pe grupuri (pornită de sesiunea principală pe 22.12, după -34). **Felia s-a împărțit**, ca -31:
textul aici, fila Unealta (ancora și înclinarea Transformării) în 28.2↑-38, fiecare de ~½ zi.

- **Locul îl pune panoul, conținutul îl pune unealta,** ca la nodul ales: panoul Proprietăți are mereu un loc gol
  (`#loc-prop-text`, `display: contents`), oricâte forme ar fi alese, iar panoul textului se pune în el printr-un portal, doar
  în Clasic (locul barei de context). Căutarea locului e acum comună (`useLocClasic`, `src/app/locClasic.ts`), folosită și de
  unealta Noduri. Fără loc (Insule, telefon, panoul strâns), panoul rămâne insula plutitoare de azi.
- **Grupurile:** **Textul** (textul, spațierea literelor alese, fontul, „Adaugă fonturi…”), **Forma literelor** (aldin cu
  îngroșarea, cursiv cu unghiul, mărimea cu unitatea, proporțiile, crenarea) și **Așezarea** (vertical, caseta, anvelopa,
  curba, spațierea, interlinia, alinierea). Previzualizarea, mesajele și butoanele (Adaugă, Aplică, „Relief din text”,
  Închide) stau sub grupuri. Câmpurile sunt aceleași elemente ca în insulă (aceleași `data-text`), deci aceleași reguli;
  în insulă ordinea rămâne cea de azi.
- **Rândurile grilei:** un câmp e eticheta în coloana etichetelor (42 %), cu linia dintre ea și valoare, și valoarea
  alături; bifele au rândul lor; textul, notele, alinierea și curba au marginea panoului. Doar CSS, în
  `grilaProprietati.css` (adus cu panoul).
- **Escape** închide unealta și din grilă.
- **Mărimea:** pornirea neschimbată (117,115 kB; cu ușa și cu Atelierul 124,424 / 125); totalul +0,3 kB.
- **Proba întâi:** `clasic.text.spec.ts` (7: grupurile și rândurile, adăugarea și editarea din grilă cu Escape, Insulele,
  1280 și 1024 px cu fontul lat în ambele limbi), roșie pe codul de dinainte (6 din 7; a șaptea spune că Insulele n-au grila).
- **Otrăvurile 28.2-35:** 10 / 10; E02 din 28.2-34 urmează căutarea locului, mutată în `locClasic.ts` (prinsă din nou).

## Implementarea (28.2↑-34)

Nodul ales al unealtei Noduri, în grila proprietăților din Clasic (cerut de sesiunea principală pe 22.12, peste `9ea73ebe6`):

- **Locul îl pune panoul, secțiunea o pune unealta.** Cu o singură formă aleasă, panoul are un loc gol
  (`#loc-prop-nod`, `display: contents`), iar unealta Noduri pune în el secțiunea „Nodul ales”, printr-un portal, cum își pune
  tipurile nodului în bara de sus. Locul se caută cât unealta e deschisă (panoul vine la cerere și se reface), iar unealta îl
  folosește doar în Clasic: acolo e locul barei de context (`#loc-context`), care pe telefon lipsește, fiindcă acolo Clasicul
  e Insulele. În Insule panoul rămâne cum era.
- **Rândurile:** X și Y ale nodului, în coordonatele foii (prin matricea elementului, ca pe pânză), apoi, unde are, X și Y ale
  mânerelor reale (`manereNod`; tangenta unui arc nu e un mâner), cu câmpul numeric al panoului. O valoare scrisă trece prin
  inversa matricei și mută nodul (`mutaNod`) sau mânerul (`mutaManer`, ca tragerea fără Alt: pe un nod neted, celălalt mâner
  se rotește cu el), cu `document.forma`, deci un pas de anulare.
- **„Scoate nodul”** face ce face Delete (`stergeNod`), cu refuzul în zona „mesaj”.
- **Mărimea:** pornirea +0,003 kB (numele bucății comune a câmpului numeric, acum și în modulul editării); totalul +0,6 kB.
- **Mărunțișurile recenziei lui -31 și -36** (51007172552): manualul spune ce mai vine (textul pe grupuri, linia de comandă);
  comentariul grilei spune cât intră în pornire (+0,014 kB, numele fișierului); proba Insulelor cere și valorile la dreapta.
- **Otrăvurile 28.2-34:** 8 / 8.

## Implementarea (28.2↑-36)

Mărunțișurile recenziei lotului -15…-33 (50986373766, fără nimic important), cerute de sesiunea principală pe 22.12:

- **Proba timpului lipsă atinge ramura din App.** Proba unitară chema doar `timpRespins`, deci `setTimpTraseu(null)` pus la
  loc în App trecea, iar fila rămânea pe „Se calculează…”. Proba în browser (`clasic.trasee.spec.ts`) lasă workerul CAM să
  pornească pentru traseu și îl oprește pentru estimarea timpului: promisiunea lui `timpTraseu` e respinsă, iar fila trebuie
  să spună „Timpul nu se poate estima: estimarea s-a oprit…”. Pe ramura de dinainte (`setTimpTraseu(null)`), proba cade.
- **Săgețile, Home și End în filele foilor** schimbau foaia activă cu meniul foii vechi încă deschis (`aria-expanded` pe fila
  veche), deci „Duplică” sau „Șterge”, atinse cu Tab, lucrau pe foaia veche. Acum închid meniul, cu proba pe toate patru taste.
- **Documentele:** rândurile lui -5, -32, -33 și -31 din fișa etapei stau în ordinea orei; starea liniei (`aranjamente.md`) e la zi.
- **Otrăvurile 28.2-36:** 3 / 3.

## Implementarea (28.2↑-31)

Grila proprietăților (pornită de sesiunea principală pe 22.12, după -33). **Felia s-a împărțit**, ca -5: grila aici, nodul
ales în 28.2↑-34, textul pe grupuri în 28.2↑-35, fiecare de ~½ zi.

- **Ce face:** în Clasic, panoul Proprietăți are aceleași date ca în Insule, așezate ca o grilă: fiecare rând (`.prop-rand`)
  e o celulă de etichetă și una de valoare, cu linia dintre ele; coloana etichetelor are aceeași lățime pe tot panoul (42 %),
  deci valorile stau una sub alta în toate secțiunile; titlurile secțiunilor sunt bare de grup, cât panoul; nota de folosire
  e o linie de ajutor, fără chenar. Câmpurile și listele umplu celula, fără s-o lățească.
- **Unde stă:** doar CSS (`src/app/grilaProprietati.css`), adus de bucata panoului, la cerere: grila sosește odată cu
  panoul, deci nimic nu se mută; pornirea crește doar cu numele fișierului de stil în harta bucăților (+0,014 kB, cu ușa
  și cu Atelierul 124,421 / 125). Pe telefon, Clasicul e Insulele (28.2↑-21), deci și panoul lor.
- **Proba** (`clasic.grila.spec.ts`): fără selecție și cu o formă aleasă, eticheta și valoarea stau pe același rând, cu linia
  dintre ele, valorile pe aceeași coloană, rândul strâns (cel mult 4 px de aer pe fiecare parte a etichetei, 2 px a
  valorii: înălțimea textului depinde de fontul sistemului, deci nu se compară direct, recenzia CI-ului pe Linux); titlul unei secțiuni,
  cât panoul, cu fundal; Insulele, fără linie; grila încape la 1280 și la 1024 px, cu fontul lat, în ambele limbi, iar lista rolului umple
  celula; pe telefon, fără grilă.
- **Otrăvurile 28.2-31:** 7 / 7 (E06 prinsă după proba întărită: lista care umple celula).

## Implementarea (28.2↑-33)

Reparațiile recenziei lui -15, -32 și -5 (50971095449), cerute de sesiunea principală pe 22.12, înaintea lui -31:

- **Important: numele câmpurilor barei de context.** Câmpurile purtau `data-context`, atributul acțiunilor din registru
  (`numeControl.ts` îi dă prefixul `actiune`, din `DIN_COD`), deci un clic în Lățimea devenea `actiune.latime`, o acțiune
  care nu există, iar utilizarea (ADR 0262) arunca orice clic cu prefix din cod: clicurile pe Lățimea, Înălțimea și
  „Rotește cu” nu ajungeau nicăieri, iar lacătul n-avea niciun nume. Acum câmpurile au `data-camp="context-latime"`,
  `"context-inaltime"`, `"context-rotire"`, scrise literal pe fiecare ramură, iar lacătul `data-buton="context-lacat"`: toate
  în catalogul controalelor. **Ca clasa să nu mai scape**, o probă (`utilizare.catalog.test.ts`) cere ca orice `data-context`
  din sursă să fie scris literal și să fie un id din registru; App îl pune doar prin `buton` și `unealta`, din id-ul acțiunii.
- **Fereastra extensiei sub bara de meniuri.** În Clasic, ea stătea pe rândurile 2 … −2, deci acoperea bara de meniuri (același
  `z-index`, după ea în pagină), contra regulii din -3. Acum începe pe rândul 3, ca Mașina și Imprimanta. Proba în browser
  instalează extensia de probă (`extensii/salut`), o deschide și cere ca fereastra să înceapă sub bară, fiecare titlu de meniu
  să fie al barei (`elementFromPoint`), un meniu să se deschidă peste extensie, iar filele foilor să fie ascunse (regula din -32).
- **Motivul timpului lipsă** e al nostru, în limba omului (`traseu.timp.cazut`, în mesajele traseului, aduse la cerere de
  `timpRespins`), nu textul excepției, adesea al browserului, în engleză; excepția rămâne în jurnal. Cheia stă în mesajele
  traseului, nu în dicționarul de bază, ca pornirea să nu crească.
- **„Aceeași valoare”** se judecă față de ce arată câmpul (două zecimale, `aratata`, comună câmpului și calculului): 100,004 se
  vede „100”, deci „100” scris nu mai scalează cu 0,99996.
- `timpRespins` nu mai stă între JSDoc-ul lui `timpTraseu` și funcție.
- Pornirea 117,098 kB (cu ușa și cu Atelierul 124,406 / 125): nu crește.
- **Otrăvurile 28.2-33:** 9 / 9 (7 unitare, 2 în browser); U01 din 28.2-32, mutată pe codul nou, prinsă.

## Implementarea (28.2↑-5)

Bara de context a Transformării (pornită de sesiunea principală pe 22.12, după -15). **Felia s-a împărțit:** bara de context
aici, grila proprietăților în 28.2↑-31, fiecare de ~½ zi.

- **Ce arată:** cu unealta Transformare și ceva ales (nu în vederea 3D, nu într-o filă care doar citește), locul `context`
  al Clasicului primește „Transformarea”: **Lățimea (mm)** și **Înălțimea (mm)** cutiei selecției, lacătul proporției și
  **Rotește cu (°)**. Altfel locul rămâne gol, la mărimea lui din schelet (nimic nu se mută).
- **Cum se aplică:** Enter (sau ieșirea din câmp cu altă valoare) dă o transformare față de ancoră, cea a mânerelor (centrul
  cutiei, implicit): lățimea sau înălțimea scrisă devine o scalare (cu lacătul închis, sx = sy; deschis, doar axa scrisă),
  cu felul colțurilor ales în bara de sus; rotirea scrisă, o rotire cu unghiul ei (pozitiv: sens trigonometric, ca rotirea
  din panou), adusă sub o tură. Trece prin `document.transforma`, cu aceleași refuzuri ca mânerele, într-un pas de anulare.
  Escape pune valoarea la loc. Un text care nu e număr, o mărime sub 0,001 mm, o axă plată (o linie dreaptă) sau aceeași
  valoare se refuză, cu motivul în zona „mesaj”. Calculul e pur, în `src/app/contextClasic.ts`.
- **Lacătul** se ține în browser (`cncvs2.context-lacat`), închis implicit.
- **Ancora, colțurile și „Ce ține fix Alt”** rămân în bara de sus, ca în Insule, până la fila Unealta (28.2↑-38).
- **Pornirea:** bara vine în bucata barei de meniuri; modulul editării are încă un `lazy` și un loc: pornirea 117,115 kB
  (+0,010; cu ușa și cu Atelierul 124,424 / 125). Totalul +0,9 kB.
- **Otrăvurile 28.2-5:** 13 / 14; E09 (bara care se rupe pe două rânduri) e practic echivalentă azi: la 1024 px, cu fontul
  lat, bara încape oricum pe un rând.

## Implementarea (28.2↑-15)

Filele foilor sub pânză (cerute de sesiunea principală pe 22.12, după -29; schița „Planșele” de pe canvas: „Sub planșă, ca
foile unui tabel; clic dreapta pe filă dă meniul foii”):

- **Ce arată:** o filă pe foaie, cu numele ei (al omului sau „Foaia N”), iar în sfat mărimea, materialul și câte piese are,
  ca rândul foii din arbore. Fila activă e marcată (fondul ales și o linie sus) și e singura în ordinea Tab-ului. Un clic o
  face activă (ca rândul din arbore: nu cu un dialog deschis); **+** e „Foaie nouă” (`foaie.adauga`); clic dreapta, tasta
  Meniu sau Shift+F10 dau meniul foii, chiar `MeniuFoaie` din arbore și de sub foaia de pe pânză, ieșit în sus, deasupra
  filei. Săgețile stânga și dreapta (de la capăt la capăt), Home și End trec între file și le fac active, ca filele docului
  din stânga. Într-o filă care doar citește rămân doar filele, fără „+” și fără meniu.
- **Unde:** un loc nou al Clasicului, `foi` (în `LOCURI`), pe un rând al grilei doar sub coloana pânzei (`'stanga foi
  dreapta'`), deci docurile coboară până la marginea lui de jos, iar zona liberă (`centru`) se oprește deasupra lui: foaia
  potrivită nu intră sub file. Locul e o insulă, ca docurile de lângă el; cu multe foi, rândul se derulează orizontal, cu
  fila activă adusă la vedere (fără `scrollIntoView`, care ar putea derula și grila aplicației).
- **Cipul foii din bara de jos** („Foaia 2 · 2 din 3”) rămâne: e cel din schiță („Foaia 1 din 3”).
- **Pornirea:** aplicația dă editării lista foilor, activarea și acțiunile foilor prin obiectul `meniuri` (trei câmpuri), iar
  filele vin în bucata barei de meniuri: +0,020 kB în pornire, +0,033 kB cu ușa (123,895 → 123,927; cu ușa și cu Atelierul
  124,358 → 124,391 / 125). Încercat și lăsat: aceleași funcții ținute în constante (mai mare după gzip, 117,093); mutarea
  lui „Adaugă dreptunghi / cerc” în calculul la cerere (probele unitare și primele clicuri ar aștepta calculul).
- **Mărunțișurile recenziei lui -29, în aceeași felie:** când estimarea timpului cade, fila Trasee spune „timpul lipsă”
  (aplicația ține un rezultat `ok: false`, cu motivul), nu mai rămâne pe „Se calculează”; butoanele filelor (Proiect,
  Vectori, Trasee, foile) au nume literale (`data-buton`) în catalogul controalelor; proba numelui lung din Trasee cere
  tăierea cu „…” și sfatul. Pornirea, încă +0,023 kB (117,105; cu ușa și cu Atelierul 124,414 / 125).

## Implementarea (28.2↑-29)

Fila Trasee a docului din stânga (cerută de sesiunea principală pe 21.12, după -14 și -30):

- **Ce arată:** ordinea în care programul traseului taie operațiile foii active, cu timpul fiecăreia (estimarea de lângă
  traseu, ADR 0046 §8), totalul (același cu cipul timpului din bara de jos), frezele în ordinea montării cu timpul lor și
  opririle pentru schimbarea frezei. Fiecare rând are pastila și numele felului tăieturii (ca straturile din fila Vectori)
  și numele piesei (al omului, altfel forma, tăiat cu „…” și întreg ca sfat). Un clic pe nume alege piesa; **Animează**
  rulează `trasee.animeaza` (același buton ca în cipul timpului).
- **Stările:** traseul ascuns, „Arată traseul” (`vedere.traseu`, ca tasta T); se calculează; un refuz, cu motivul (doar
  pentru documentul de acum); timpul lipsă, cu motivul. Regulile sunt ale cipului traseului (`stareFilaTrasee`, pură, în
  `src/app/traseeFila.ts`): un traseu „gata” al unui document de dinainte, sau timpul altui program, e „se calculează”.
- **Fără „Calculează toate”** din schiță: traseul e al foii active (ca azi); pentru toate foile rămâne fereastra exportului.
- **Pornirea:** aplicația dă editării traseul și timpul prin obiectul `meniuri` pe care i-l dădea deja (două câmpuri), iar
  fila le citește în bucata barei de meniuri: +0,003 kB (cu ușa 123,892 → 123,895; cu ușa și cu Atelierul 124,355 →
  124,358 / 125). Un semnal publicat din aplicație costa +0,097 kB; l-am scos.
- **Filele pe un rând:** cu trei file, la 1024 px și fontul lat, engleza nu mai încăpea lângă butonul care strânge panoul;
  filele au acum textul puțin mai mic (0,92 em) și fără margini interioare, iar dacă tot nu încap, trec pe al doilea rând
  (`flex-wrap`), nu ies din panou.
- **Pentru 10.9↑d:** butoanele filelor n-au `id` calculat; panoul Vectori are `aria-label`, nu `aria-labelledby`.
  Excepția pusă la unire (`d780a985`) a ieșit din `scripts/catalog-exceptii.ts`.
- **Mărunțișurile recenziei lui -30, în aceeași felie:** proba că desenul nu se lipește de un strat ascuns, iar de unul
  blocat da (se vede), cu otrava care dă iar toate țintele (E14); otrava E13, echivalentă cu E07, schimbă acum filtrul.
- **Alegerea golită are mesaj (decizie de interfață, propusă de sesiunea principală; owner-ul o poate întoarce):** o formă
  aleasă din arbore sau din „Alege” al verificării, de pe un strat ascuns sau blocat, iese tot din selecție (regula din
  -30 rămâne), dar zona „mesaj” spune de ce: „Forma e pe un strat ascuns: arată stratul ca s-o alegi” / „…blocat:
  deblochează stratul ca s-o alegi”, ca refuz (fără „Anulează”, până la altă selecție). Motivul: o alegere care nu face
  nimic, în tăcere, pare o greșeală. Când straturile s-au schimbat (ochiul, lacătul, un rol nou), forma iese fără mesaj:
  acolo omul a făcut chiar schimbarea. Otrăvurile E15, E16.

## Implementarea (28.2↑-28)

Mărunțișurile recenziei lui 28.2↑-27 (50719680432), doar în probă și în documente:

1. **„—” cu mausul în afara pânzei:** proba citea cursorul o dată, cu reîncercări, și putea trece înaintea randării care ar
   fi scris un cursor fals. Acum îl citește fără reîncercări după ce pânza a desenat vederea nouă (`vedere()`), apoi din nou
   după încă un cadru și 300 ms.
2. **Rotița:** „Implementarea (28.2↑-27)” și fișa spuneau că rotița muta desenul sub maus; rotița e zoom în jurul
   cursorului, deci punctul de sub el rămâne, iar verificarea de după rotiță trecea și înainte. Textul și comentariul probei
   spun asta; cazul care deosebește rămâne Mărește.

Otrăvurile 28.2-27, rulate din nou: 4 / 4.

## Implementarea (28.2↑-27)

Recenzia lui 28.2↑-26 (50701423212) a găsit o lipsă în probă și, după ea, o greșeală veche a aplicației:

1. **Cursorul după o vedere nouă, cu mausul nemișcat.** Cipul se scria doar la mișcarea mausului, la ieșirea de pe pânză și
   la dublu-clic; zoomul cerut (Mărește, Micșorează, în jurul mijlocului zonei libere) și potrivirea mutau desenul sub maus,
   iar bara de jos arăta punctul după vederea veche până la mișcarea următoare (rotița e zoom în jurul cursorului, deci
   punctul de sub maus nu se schimbă). Acum pânza ține ultimul loc al
   mausului pe ea (șters la ieșire) și, la fiecare vedere nouă, spune punctul de sub el în vederea aceea (`Panza.tsx`).
2. **Proba:** după Mărește (din tastatură, cu mausul la o parte din mijloc, deci punctul de sub el se schimbă; după rotiță
   verificarea trecea și înainte), cere punctul socotit din vederea nouă (scara, `tx`, `ty`, cutia pânzei), în toleranța unui pixel; cu mausul în afara
   pânzei, un zoom cerut lasă cursorul „—”. Pe codul de dinainte, proba cădea la Mărește.

Otrăvurile 28.2-27, 4 / 4. Pornirea, 117,169 → 117,215 kB (cu ușa și cu Atelierul 124,523 / 125).

## Implementarea (28.2↑-26)

Recenzia lui 28.2↑-24 și -25 (50695018663), doar în probe și în documente:

1. **Ce prinde proba cursorului după schimbarea limbii.** Punctul 1 din 28.2↑-24 spunea că proba deosebește `useLimba()` de o
   limbă citită doar la randare (`limba()` din `t.ts`). Nu le poate deosebi: `App` citește limba cu `useLimba()`, randează
   cipul direct, fără `memo`, iar `schimbaLimba` schimbă limba curentă înainte să anunțe, deci la limba nouă cipul se randează
   din nou și cu `limba()`. Ce prinde proba e o limbă luată din altă parte, care vine după randare: otrava C03 citește
   `document.documentElement.lang`, scris într-un efect. Proba și C03 spun acum asta; o probă care montează cipul fără ca
   părintele să se re-randeze ar cere schele pentru o componentă de patru rânduri, deci n-am făcut-o.
2. **Valorile după zoom:** proba cerea după zoom doar formatul cursorului; acum cere și punctul (150, 100) mm, în toleranța
   unui pixel la scara nouă, lângă comparația dintre engleză și română.

Otrăvurile 28.2-22, rulate din nou: 3 / 3.

## Implementarea (28.2↑-25)

Același gol de un pixel ca la Clasic (28.2↑-23, punctul 2) stătea în `src/app/stil.css`, la bara de sus: patru interogări
cu `(min-width: 40.0625rem)`, deci între 640 și 641 px nici regulile telefonului, nici cele de peste el nu se aplicau. Acum
sunt `not (max-width: 40rem)`, iar cele compuse `(not (max-width: 40rem)) and (max-width: …)` (build-ul le scrie
`(width>40rem)`). Proba structurală, întinsă la toate foile de stil din `src`: nicio interogare nu citește telefonul cu
`min-width: 40…rem` (cerută de sesiunea principală după raportul lui -23). Otrăvurile 28.2-25.

## Implementarea (28.2↑-24)

Mărunțișurile recenziilor lui 28.2↑-22 (50670362168) și -23 (50674898834), doar în probe:

1. **Cursorul după schimbarea limbii:** proba din `carcasa.spec.ts` muta mausul înainte să citească cursorul în engleză, deci
   o variantă care citește limba doar la randare (ca `limba()`, fără `useLimba()`) ar fi trecut. Acum citește cursorul în
   română cu mausul pe loc, trece pe engleză din tastatură (EN, Enter) și cere același text, cu punctul zecimal, fără nicio
   mișcare. Otrava C03 din `28.2-22.py` e acum chiar varianta aceea (forța româna, deci nu era „limba citită o dată”).
2. **Focusul din Aspectul, legat în fereastră:** proba și otrava F02 atingeau doar `tintaFocusAspect`. O probă în browser pune
   pe pagină un aranjament ales care nu e oferit (Pas cu pas; din stocare nu se poate, pornirea îl schimbă în Insule), deschide
   fereastra și cere focusul pe Insule. Otrava G01 (`28.2-24.py`) întoarce legătura la aranjamentul ales.

## Implementarea (28.2↑-23)

**Răspunsul owner-ului** la întrebarea din 28.2↑-21 (20.12, ~16:45, în sesiunea principală): „Oferă-l acum”. Clasicul se
oferă în Aspectul cu bara de meniuri și bara de stare, fără să aștepte docurile cu file (28.2↑-14): `ARANJAMENTE_OFERITE`
sunt toate cele din build, iar manualul (ro, en) nu mai spune „în curând”. Pe telefon, Aspectul îl oferă tot, iar alegerea
duce la varianta de telefon din 28.2↑-21 (Insulele, cu Lipire și Grilă la vedere, fără bara de stare): proba o cere.

Cu oferta, mărunțișurile recenziilor lui 28.2↑-21 (50650445816) și 28.2↑-20 (50650443593):

1. **Focusul din Aspectul** mergea pe radio-ul aranjamentului ales; unul oprit („în curând”) nu primește focusul, care
   cădea pe pagină. Acum, la un aranjament ales oprit, focusul merge pe primul care se poate alege (`tintaFocusAspect`, în
   `src/app/aspectFocus.ts`), pentru „în curând”-urile de mai târziu.
2. **Golul dintre 640 și 641 px** (de pildă 705 px la zoomul paginii de 110 %): carcasa citea telefonul cu
   `(max-width: 40rem)`, iar CSS-ul Clasicului își arăta locurile cu `(min-width: 40.0625rem)`, deci între ele carcasa randa
   Clasicul, iar CSS-ul îi ascundea locurile. Acum CSS-ul folosește `not (max-width: 40rem)` (construit ca `(width>40rem)`),
   complementul exact; proba e structurală (interogarea din `clasic.css` e `not ` + `LATIME_TELEFON`), fiindcă o fereastră
   Playwright are lățimea în pixeli întregi. Același `40.0625rem` mai stă în `stil.css`, la bara de sus; nu ține de Clasic și
   a rămas.
3. **Refuzurile ținute înaintea editării** (28.2↑-20): unul vechi putea apărea la montare (Ctrl+X refuzat pe rândul A, apoi
   rândul B, înaintea modulului; sau Ctrl+X refuzat, apoi Ctrl+C reușit). Acum se golesc la schimbarea selecției și la o
   acțiune reușită, iar la montare se spune, de la cel mai nou, primul pe care editarea îl arată (handlerul întoarce dacă l-a
   spus): un refuz nearătat (Ctrl+Y) nu-l mai acoperă pe Ctrl+X. Comentariul „Fără modul, refuzul rămâne tăcut.” a plecat.
4. **Documentele:** numărul otrăvurilor lui 28.2↑-20 în fișă; starea lui -21, -22 și -23 în nota liniei.

Probele, scrise întâi și roșii pe codul de dinainte: ordinea rea a refuzurilor (trei, în `clipboard.spec.ts`), alegerea din
Aspectul (pe ecran lat și pe telefon), oferta și focusul (unitare). Otrăvurile 28.2-23.

## Implementarea (28.2↑-22)

Cursorul din bara de stare (Clasicul) și din bara de jos (Insulele) scria coordonatele cu punct și în română (`mm()` din
`src/ui/CipuriVedere.tsx`), lângă numele elementelor, scrise cu virgulă din felia 3.Av. Acum scrie în formatul limbii de acum:
în română cu virgula zecimală, în engleză cu punctul, ca `numarDescriere`, și se schimbă odată cu limba (`useLimba` dă limba).
`src/ui` nu importă din `src/app`, deci regula, un rând, stă lângă `mm()`. Proba întâi: `carcasa.spec.ts` cere virgula în
română și, după trecerea pe engleză, punctul, cu aceleași cifre (roșie pe codul de dinainte); proba Clasicului cere virgula.
În pornire, +0,024 kB. Otrăvurile 28.2-22.

## Implementarea (28.2↑-21)

Recenzia lui 28.2↑-4 (50640164305), verificată de sesiunea principală în cod:

1. **Pe telefon, Clasicul pierdea Lipire, Grilă, Ghidaje, pasul grilei, cursorul, zoomul, „Arată traseul” și „Toate foile pe
   pânză”:** stăteau doar în locul `stare`, pe care CSS-ul îl ascunde sub 40 rem, iar `#loc-ajutoare` era în DOM, deci
   editarea muta acolo Lipire și Grilă, unde nu se văd. Acum un aranjament poate avea varianta lui de telefon (câmpul
   `telefon` al tipului `Aranjament`), ca dată, în bucata lui: la Clasic, Insulele cu id-ul Clasicului, fără locuri. Carcasa
   o alege sub 40 rem (`matchMedia(LATIME_TELEFON)`, urmată la schimbare: `ascultaTelefon`, în `pornireTelefon.ts`), cum cer
   §7 și manualul. În pornire, felia adaugă 0,048 kB (o primă variantă, cu o funcție în `aranjament.ts`, adăuga 0,132).
2. **Oferta Clasicului în Aspectul fără docurile cu file** se abătea de la răspunsul 5a al owner-ului, care leagă oferta de
   „meniurile, docurile și bara de stare”. **Întrebare la owner (răspunsă în 28.2↑-23):** Clasicul se oferă acum, cu bara de meniuri
   și bara de stare, sau abia cu docurile cu file (28.2↑-14)? Până la răspuns, nu se oferă (`ARANJAMENTE_OFERITE` fără el; cine îl
   are ținut îl primește), iar manualul spune „în curând”. Oferit, e o schimbare de un rând, plus probele și manualul.
3. **Mărunțișuri:** lista zoomului arată, între trepte, zoomul de acum ca prim rând, cu o zecimală când rotunjit ar da o
   treaptă (la 99,6 %, „100 %” părea ales și nu se putea alege); proba stării verifică acum cursorul și încape la 1024 px și
   în cazul cel mai lat (Ghidaje, timpul traseului, două foi); nota liniei spune -14 și -15 pentru docuri și filele foilor.

Probele, scrise întâi și roșii pe -4: la 390 px, Clasicul arată exact ce arată Insulele (Lipire și Grilă la vedere);
zoomul la 99,6 % și „100 %” ales din nou. Cursorul scria coordonatele cu punct și în română (`mm()` din `CipuriVedere.tsx`,
ca în Insule), neatins aici: reparat în 28.2↑-22. Otrăvurile 28.2-21.

## Implementarea (28.2↑-20)

Proba `clipboard.spec.ts:146` („doar de citit: Ctrl+X e refuzat…”) cădea uneori pe `main` `8ff78a60` (o dată din opt la linia
exportului; în completul ei 50634200147): după Ctrl+X, în fila care doar citește, zona „mesaj” nu apărea. Cauza: lista
pieselor e a carcasei, deci rândul se poate alege, iar Ctrl+X poate veni, înaintea modulului editării, care se încarcă ultimul
(după mesajele lui). Refuzul acțiunii mergea la `refuzEditare`, încă gol, și se pierdea. Măsurat: la clic, bucata editării era
de obicei gata cu 0,2–1,6 s înainte; sub încărcare, ordinea se poate întoarce.

Acum carcasa ține ultimul refuz cerut fără editare (`refuzAsteptat`, `spuneRefuzul` în `App.tsx`) și îl dă editării la
înregistrare. Înregistrarea vine după efectul care golește refuzul la montare (`Editare.tsx`), deci refuzul rămâne la vedere.
Un refuz mai nou îl înlocuiește pe cel ținut. Tastele clipboardului venite înaintea modulului lor (`clipboardTaste.ts`, adus
după prima randare) rămân ale browserului, ca până acum.

Proba ține bucata editării până după Ctrl+X (ruta paginii), întâi cu Ctrl+C repetat până ascultă tastele clipboardului: pe
codul de dinainte cade de fiecare dată, la refuzul lipsă. Otrăvurile 28.2-20.

## Implementarea (28.2↑-19)

Recenzia lui 28.2↑-18 (50620369959), verificată de sesiunea principală în cod:

1. **Ctrl+Z nu ajungea la calea Pen** când locul de întoarcere al meniului era `body`: un meniu deschis din tastatură cu
   focusul pe pagină (pânza n-are focus) sau cu un clic ca în Safari (unde `mousedown` scoate focusul). Ramura Ctrl chema
   `body.focus()`, care nu face nimic, iar `blur()` era doar pe cealaltă ramură: focusul rămânea pe rând sau pe titlu, garda
   Pen-ului îl vedea în meniu și ieșea, iar anularea mergea la document. Acum, după întoarcere, dacă focusul a rămas în bară
   sau în meniu, iese de tot (`blur`).
2. **O cerere agățată:** jos, Enter, Space sau Alt + litera, cu focusul pe pagină, pe meniul deja deschis, cereau „focusul pe
   primul rând” fără să schimbe starea, deci efectul care o aplică nu rula; mausul pe titlul unui submeniu o declanșa mai
   târziu și ducea focusul pe primul rând. Acum, pe un meniu deschis fără submeniu, focusul se pune pe loc
   (`cuPrimulRand`), iar cererea se șterge.

Probele, scrise întâi: calea Pen cu trei noduri peste un cerc, meniul deschis cu un clic ca în Safari, Ctrl+Z, două noduri și
cercul neatins (roșie pe -18); aceeași cu Alt + E de pe pagină (verde și pe -18 în Chromium, unde `body.focus()` scoate
focusul; rămâne ca pază); jos și Alt + E pe meniul deschis, cu focusul pe pagină, duc focusul pe primul rând, iar mausul pe
submeniul Aliniere îl ține pe titlul lui (roșie pe -18). Otrăvurile 28.2-19: N01, N02, N03, N05 prinse (N04, garda
submeniului, practic echivalentă, nescrisă); K06 din 28.2-18 retrasă (acum e N01).

## Implementarea (28.2↑-18)

Recenzia lui 28.2↑-17 (50560524597): cu un meniu deschis și focusul pe pagină, tastele ajungeau încă la unelte (săgețile
mutau selecția, Delete scotea un nod, Enter tăia cu Cuțitul, Escape anula un arc), fiindcă bara își punea ascultătorul abia
când se încărca, după ascultătoarele uneltelor, iar la captură câștigă ordinea montării. Owner-ul a ales propunerea sesiunii
principale: **un ascultător pus la pornire** (`src/ui/tasteMeniu.ts`, chemat din `main.tsx` înaintea randării), la captură pe
fereastră, deci înaintea oricărei unelte:

- fără meniu deschis, nu face nimic; cu meniul deschis, bara își pune mânerul în el (`seteazaManerMeniu`);
- sare peste tastele cu focusul într-un câmp sau dialog din afara barei și a meniurilor (garda lui -12 rămâne);
- tastele ținute singure (Shift, Ctrl, Alt, Meta) trec;
- o scurtătură cu Ctrl sau Meta închide meniul, întoarce focusul unde era (sau îl ia de pe bară) și merge mai departe: Ctrl+K
  deschide paleta, Ctrl+Z ajunge la calea Pen sau la document;
- restul îl ia bara, cu `stopImmediatePropagation`: F10, Alt + litera, tastele meniului (cu focusul în meniu sau submeniu) și
  ale barei (pe titlu sau pe pagină, pentru meniul deschis).

Abaterea de la propunere: bara își cheamă direct regulile (`peBara`, `inMeniu`), nu retrimite tasta pe titlu; așa sunt acoperite
și tastele cu focusul pe un rând, într-un singur loc, fără gărzi pe fiecare unealtă. Focusul pe titlu înainte de `peBara` nu
schimba nimic din ce se vede (otrava K04 a scăpat) și a ieșit. Ascultătorul Escape al barei la captură (-17) și garda Pen după
`[data-meniu-deschis]` au ieșit; calea Pen sare doar cu focusul în bară sau în meniuri. Al doilea Escape, după un meniu
deschis cu mausul, ia focusul de pe titlu. Pornirea 116,799 → 116,939 kB (cu ușa și cu Atelierul 124,2 / 125).

## Implementarea (28.2↑-17)

Recenzia lui 28.2↑-16 (50553439436): în Safari, `mousedown` pe un buton nu-l focusează și scoate focusul de pe elementul
curent, deci verificarea lui -16 („focusul plecat din bară închide meniul”) închidea meniul între `mousedown` și `click`, iar
rândul nu mai rula; la fel clicul pe un separator, în Chromium. Regula lui -16 se sprijinea pe felul în care fiecare browser
mută focusul; acum **un meniu deschis se închide doar la evenimente explicite**:

- (a) apăsarea în afara barei și a meniurilor (ca până acum);
- (b) focusul **venit** pe un element din afara lor (`focusin`: un dialog, paleta, un câmp). Nu `focusout` după
  `relatedTarget`: la paletă, aplicația devine întâi inertă (focusul cade pe pagină, fără `relatedTarget`), abia apoi câmpul
  paletei ia focusul. Focusul căzut pe pagină (blur-ul WebKit, separatorul, marginea meniului) nu închide nimic;
- fereastra browserului care pierde focusul (ca meniul contului);
- (c) Escape, luat de bară **la captură**, cu `stopImmediatePropagation`, oricare ar fi focusul în pagină, cu gărzile din
  `tasta` (nu `defaultPrevented`, bara nu e inertă, e vizibilă), ca meniul contului (`Editare.tsx`, meniul contului). Fără
  el, Escape-ul editorului (care schimbă unealta în selecție, fără `preventDefault`) demonta Pen-ul și pierdea calea; ordinea
  lui față de bară e a montării. Cu focusul în bară sau în meniuri, Escape îl iau titlurile și rândurile (submeniul se
  închide singur). Garda „focusul într-un câmp sau dialog”, cerută la propunere, nu mai are cum să lucreze: un câmp care ia
  focusul a închis deja meniul (b), iar proba o arată;
- (d) un rând ales.

Calea Pen sare peste taste cât un meniu al barei e deschis, după semnalul comun `[data-meniu-deschis]`, nu după ordinea
ascultătoarelor; garda lui -12, după ținta tastei, rămâne pentru dialoguri și câmpuri. Rămân din -16: focusul pe titlu la
deschiderea cu mausul și la trecerea pe alt titlu, focusul pe rândul de sub maus. Pornirea neschimbată (116,799 kB).

## Implementarea (28.2↑-4)

Felia s-a împărțit (o felie = ~½ zi): **aici, bara de stare, zoomul ca listă, Clasicul în Aspectul și capitolul din manual.**
Docurile cu file (Proiect, Vectori, Trasee, cu straturile ascunse sau blocate pe ecran) vin în **28.2↑-14**, iar filele
foilor sub planșă în **28.2↑-15**; până atunci, panourile Clasicului sunt ale Insulelor, iar manualul și descrierea din
Aspectul spun ce urmează. Oferta din Aspectul fără docurile cu file s-a abătut de la răspunsul 5a (vezi 28.2↑-21).

- **Bara de stare** e câmpul nou `stare` al tipului `Aranjament` (grupuri, ca o zonă), randat de carcasă în locul `stare`;
  `verificaAranjament` o judecă la fel ca o zonă și refuză o acțiune pusă și în bara de jos (amândouă poartă `data-actiune`).
  Clasicul are în ea controlul `ajutoare` (Lipire, Grilă, Ghidaje cu numele și pasul grilei, puse de modulul editării, ca pe
  planșa Atelierului), traseul cu timpul jobului, cursorul, zoomul, „Toate foile pe pânză” și „Arată traseul”; bara de jos
  păstrează starea aplicației și jurnalul.
- **Zoomul ca listă** (`ZoomLista`, în bucata barei de meniuri): zoomul de acum, treptele 10–400 % și „Toată foaia”; o
  treaptă cere un zoom relativ în jurul mijlocului zonei libere (ca „Mărește”), „Toată foaia” e „Arată toată foaia”. Pune
  lista la capătul barei de stare și ascunde cipul zoomului.
- **Aspectul** oferea Clasicul (`ARANJAMENTE_OFERITE` = cele din build), cu descrierea a ce are acum; 28.2↑-21 l-a scos din
  ofertă până la răspunsul owner-ului.
- **Locul în pornire** l-a făcut 28.2↑-12 (comanda înălțimilor de imprimare, adusă cu fereastra Imprimanta). Felia adaugă
  ~0,04 kB în pornire (bara de stare în carcasă), sub ce a eliberat -12; scheletul Clasicului 0,27 → 0,41 kB (grupurile barei
  de stare).
- **Proba întâi:** `clasic.stare.spec.ts` (3: alegerea din Aspectul și reîncărcarea, bara de stare cu zoomul, încăperea la
  1024 px cu fontul lat, în engleză); `aranjamentClasic.test.ts` (vederea mutată, oferta, verificarea barei de stare).
  **Otrăvurile:** `test/otravuri/28.2-4.py`.


## Implementarea (28.2↑-38)

Fila Unealta în docul din dreapta (pornită de owner pe 24.12, „Da, acum”, la întrebarea sesiunii principale). Ancora și
înclinarea Transformării pleacă din bara de sus a Clasicului (cum spunea -5).

- **Filele:** docul din dreapta are **Proprietăți** (grila de azi) și **Unealta**, puse de modulul editării în panoul
  proprietăților, ca filele docului din stânga (`FileDreapta`, în bucata barei de meniuri). Fila aleasă e a editării, ca o
  acțiune (înclinarea) s-o poată aduce; stă pe panou (`data-fila`), iar CSS-ul ascunde grila cât e aleasă Unealta.
  Săgețile stânga și dreapta trec între file. Strâns, panoul nu-și arată filele. Insulele și telefonul n-au filele.
- **Cu Transformarea:** fila are ancora (cele 9 puncte), colțurile rotunjite la scalare și „Ce ține fix Alt”: aceleași
  elemente ca în bara de sus (`optiuniTransformare`), deci aceleași chei ținute în browser; în Clasic, din bara de sus pleacă.
  **Înclină…** deschide înclinarea chiar în filă (panoul de azi, `PanouInclinare`, așezat în filă, nu plutitor); „Înclină”
  din meniul Vectori aduce fila Unealta, cu panoul deschis. X / Y ale ancorei rămân în grila proprietăților.
- **Cu altă unealtă:** fila spune că unealta n-are opțiuni aici. Opțiunile celorlalte unelte (cercul, arcul) rămân în bara
  de sus, pentru o felie a lor.
- **Mărimea:** pornirea neschimbată (cu ușa și cu Atelierul 124,775 / 125): filele stau în bucata barei de meniuri.
- **Proba întâi:** `clasic.unealta.spec.ts` (8: opțiunile în filă și plecate din bara de sus, ancora aplicată la lățimea
  scrisă, „Ce ține fix Alt” după reîncărcare, înclinarea în filă și din meniu, nota celorlalte unelte și săgețile, Insulele,
  1280 și 1024 px cu fontul lat în ambele limbi), roșie pe codul de dinainte (7 din 8; a opta spune că Insulele n-au filele).
- **Otrăvurile 28.2-38:** 11 / 11 (U10, panoul înclinării plutitor, prinsă după ce proba a cerut panoul în șirul filei, sub
  butonul lui). E11 (28.2-14) și E07 (28.2-29), fără țintă după felie, mutate pe codul nou, prinse.

## Implementarea (28.2↑-49)

Reparațiile recenziei de rezervă a lui 28.2↑-38 (trei lucruri importante și trei mărunțișuri), cerute de sesiunea principală
pe 24.12, fiecare cu proba întâi, roșie pe `ce5b4b171`:

- **Fila Unealta nu ascunde panourile Proprietăților.** Fila se întoarce pe Proprietăți când unealta se schimbă și când
  unealta își pierde opțiunile (după „Aplică” al înclinării), deci panoul textului, „Nodul ales” și cota nu se mai pun în
  grila ascunsă. Probele: „Înclină” din meniul Vectori, „Aplică”, tasta X, apoi textul scris; înclinarea deschisă în
  fila Unealta, apoi tasta X.
- **Docul din dreapta strâns.** Editarea citește `data-deschis` al panoului (al carcasei); strâns, filele nu se pun, iar
  opțiunile Transformării și înclinarea stau ca în Insule (bara de sus și extensia). Deschis din nou cu panoul înclinării
  deschis, fila Unealta vine singură (la fel la trecerea din Insule în Clasic).
- **„Înclină” cu panoul deschis într-o filă ascunsă** îl arată (aduce fila Unealta), nu îl închide.
- **Mărunțișurile:** iconița înclinării pleacă din extensia Clasicului cât fila Unealta o ține (manualul și ADR-ul spuneau
  deja asta); Escape pe file sau în fila Unealta închide panoul înclinării; eticheta rândului e „Ancora și scalarea”, fiindcă
  ține și colțurile și „Ce ține fix Alt”.
- **Ce rămâne:** cu fila Unealta aleasă de mână și o unealtă fără opțiuni (de pildă Text), panoul textului e în grila
  ascunsă până la clicul pe Proprietăți (fila spune că unealta n-are opțiuni aici). Ordinea Tab a filelor, în docul din
  stânga și în cel din dreapta (portalul la capătul panoului, așezat sus cu `order`: în dreapta, 15 apăsări de Tab până la
  file), rămâne pentru o felie a ei.
- **Mărimea:** pornirea neschimbată (117,485; cu ușa și cu Atelierul 124,794 / 125); totalul +0,2 kB.
- **Proba întâi:** `clasic.unealta.recenzie.spec.ts` (5), roșie pe codul de dinainte (5 din 5).
- **Otrăvurile 28.2-49:** 9 / 9; U01, U04 și U05 (28.2-38), mutate pe codul nou.

## Implementarea (28.2↑-50)

Recenzia de rezervă a lui 28.2↑-49 (trei recenzenți, fiecare cu un sceptic) a găsit un lucru important adus de felie: efectul
care ducea fila pe Proprietăți la orice schimbare a uneltei. Cu înclinarea deschisă în fila Unealta, X lăsa înclinarea
deschisă, dar ascunsă, cu „Aplică” nicăieri și cu paralelogramul punctat pe pânză; iar fila Unealta aleasă de om sărea pe
Proprietăți chiar la trecerea pe Transformare. Regula de acum, în Clasic: **fila urmează unealta, fără o stare „deschis, dar
ascuns”.**

- Trecerea pe **Transformare** aduce fila Unealta.
- O unealtă **fără opțiuni** în filă duce fila pe Proprietăți, iar **înclinarea deschisă se închide**, ca la Escape (nimic nu
  s-a aplicat); și cu docul strâns, deci la redeschiderea lui panoul textului rămâne la vedere.
- Redeschiderea docului, sau trecerea din Insule, cu înclinarea deschisă aduce fila Unealta (efectul exista din -49, acum
  cu probă și otravă).
- **Escape** pe file sau în fila Unealta duce focusul pe fila aleasă, nu îl lasă pe fila nealeasă (`tabindex=-1`).
- **Panourile extensiei** (înclinarea, rețeaua, offsetul) și sfaturile barei trec peste rândul contextului: rândul, plin,
  prindea clicul peste câmpurile lor la 1280, 1024 și 900 px (o greșeală mai veche, din 28.2↑-0; în Insule nu e).
- Mărunțișurile: ordinea Tab, numită pentru ambele docuri; manualul spune că, cu docul strâns, înclinarea stă în extensia
  barei; lista `28.2-49.py` spune de ce lipsește R05, iar R10 a plecat odată cu efectul.

- **Mărimea:** pornirea neschimbată (117,485; cu ușa și cu Atelierul 124,794 / 125).
- **Proba întâi:** `clasic.unealta.recenzie2.spec.ts` (9), roșie pe codul de dinainte la (a), (b), docul strâns cu X,
  Escape și cele trei mărimi; redeschiderea docului și trecerea din Insule mergeau deja, iar acum au otrava lor; proba 5 din `clasic.unealta.recenzie.spec.ts` cere și panoul
  închis și previzualizarea plecată.
- **Otrăvurile 28.2-50:** 6 / 6; R10 (28.2-49), scoasă odată cu efectul ei.
- **Găsit de completul feliei:** `bara.selectie.zona.spec.ts` scria în câmpurile formei după ce alegea Transformarea; în Clasic,
  ele stau acum pe fila Proprietăți, deci proba trece întâi pe ea.
