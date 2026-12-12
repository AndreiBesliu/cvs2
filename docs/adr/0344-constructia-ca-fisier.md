# ADR 0344: Construcția ca fișier

**Starea:** propus pe 06.12.2026 de linia atelierului, la cuvântul owner-ului „continua cu felia urmatoare din nota liniei”
(lista rămasă a liniei era goală; nota avea deschis, din ADR 0284, felia 3.Ch, „Ce n-a intrat: o construcție ca fișier
(exportul și importul ei)”); merge înainte cu recomandările de mai jos (regula din 27.11: o alegere a owner-ului se pune
grupat, cu recomandarea în față, iar linia merge înainte cu recomandarea), până la cuvântul lui. Felia 3.Cx a liniei
atelierului (ramura `wip/3.Xh-biblioteca-ui`), din intervalul 0340–0349.
**Continuă:** ADR 0284 (partea D, construcțiile cu nume, felia 3.Ch).

## Contextul

Vederea „Modelul” a atelierului Easy 3Draw ține mai multe construcții, fiecare cu numele și piesele ei (ADR 0284, 3.Ch;
construcțiile gata, 3.Ci). Ele stau doar în stocarea extensiei, în browser (`atelier/curent`, prin `host.stocare`, și o
copie în `localStorage`). O construcție nu se poate duce pe alt calculator sau în alt browser, nu se poate da cuiva și se
pierde odată cu datele browserului. Salvarea în cont a pluginului e o felie a ei, cu server; un fișier e pasul fără server,
ca fișierul `.cvs2` al proiectelor din cvs2 (ADR 0370).

## Decizia (cu recomandările aplicate)

1. **Ce intră în fișier: doar construcția**: numele ei și piesele, fiecare cu definiția, locul, rotirea, culoarea și
   legătura (prinsă de altă piesă sau liberă). Nu intră lista de printat, imprimantele, calibrarea și setările: sunt ale
   imprimantei omului, deci aceeași construcție, deschisă la altă imprimantă, ia potrivirea pieselor de acolo (cum ia o
   construcție gata).
   *Alternativa:* tot atelierul (o copie de siguranță întreagă: toate construcțiile, lista, imprimantele).
2. **Formatul: text JSON, fișierul `<numele construcției>.json`**, fără diacritice (ca STL-ul piesei). Capul spune ce e:
   `{"format":"easy3draw-constructie","v":1,"nume":…,"piese":[…]}`, cu o piesă pe rând (se citește și se compară ușor).
   *Alternativa:* o extensie a lui (`.e3d`): se recunoaște mai ușor, dar lista albă a descărcărilor din cvs2
   (`src/extensii/descarcari.ts`) n-o are, deci felia ar atinge aplicația.
3. **Deschiderea: ca o construcție nouă**, după cele de acum, cu numele din fișier (un nume luat primește numărul următor,
   ca la „Dublează construcția”: „Macara 2”); construcția deschisă nu se atinge. Fără nume în fișier, e „Construcția N”.
   *Alternativa:* în locul construcției deschise (cu o întrebare înainte).
4. **Ce nu se poate citi:** un fișier care nu e o construcție (alt JSON, de pildă circuitul exportat din planul 2D), unul
   stricat, unul fără nicio piesă sau unul dintr-un format mai nou (`v` peste 1) nu schimbă nimic; mesajul spune de ce. O
   piesă pe care acest Easy 3Draw n-o poate face (un fel de piesă venit dintr-o versiune mai nouă, o definiție stricată) e
   sărită, iar mesajul spune câte; piesele prinse de ea rămân, desprinse, la locul lor de rezervă de pe grilă.
   *Alternativa:* fișierul întreg refuzat la prima piesă care nu se poate face.
5. **Marginile:** cel mult **4 MB** (cât ține stocarea extensiei într-o valoare, ADR 0128) și **1 000 de piese** (cea mai
   mare construcție gata are câteva zeci); peste ele, fișierul e refuzat, cu motivul.
6. **Unde:** în blocul construcțiilor din „Modelul”, pe rândul de sub „Construcție nouă”: **„Salvează ca fișier”** (oprit
   cât construcția n-are piese) și **„Deschide un fișier…”**.
   *Alternativa:* lângă „Pune construcția în lista de printat”, sub tabelul pieselor.

## Ce se probează (întâi)

- Dus-întors: o construcție scrisă și citită înapoi are aceleași piese (definițiile, locurile, rotirile, culorile,
  legăturile, transformările libere), în aceeași ordine, și același nume; textul e același pentru aceeași construcție.
- Refuzurile: alt JSON, un text care nu e JSON, `format` lipsă sau altul, `v` peste 1, fără piese, peste 1 000 de piese;
  fiecare cu motivul lui, fără nicio construcție nouă.
- Piesele sărite: un fel necunoscut și o piesă pe care atelierul n-o poate face sunt numărate; o piesă prinsă de una sărită
  rămâne, desprinsă; legăturile între piesele rămase se păstrează. Un id dublat din fișier nu leagă o piesă de alta greșită.
- Citirea din stocare a modelului (`curataModel`, mutată în motor) rămâne aceeași: aceleași piese, aceleași legături.
- În pagină: „Salvează ca fișier” descarcă `<nume>.json`, oprit pe o construcție goală; „Deschide un fișier…” cu fișierul
  acela face o construcție nouă cu numele următor și aceleași piese; un fișier rău lasă construcțiile cum erau, cu
  mesajul; în engleză, la fel.

## Ce nu face

Nu ține construcțiile în cont (felia salvării în cont a pluginului, cu server). Nu deschide un fișier lăsat pe pagină
(tras peste ea). Nu salvează mai multe construcții într-un fișier. Nu schimbă nicio piesă și niciun fișier STL. Nimic în
aplicație, nimic pe server: doar pachetul extensiei (Easy 3Draw 18.61.0).

## Implementarea (3.Cx-2, 07.12.2026)

Recenzia independentă a lui 3.Cx (47701787200) a găsit că un fișier stricat (un text care nu e JSON întreg, de pildă tăiat
la copiere; motivul `json` al motorului) primea în atelier mesajul unui fișier care nu e o construcție („Fișierul nu e o
construcție Easy 3Draw.”), deși punctul 4 cere un motiv pe fiecare refuz. Acum are mesajul lui: „Fișierul e stricat: textul
lui nu e un JSON întreg (poate s-a tăiat la copiere).” (în engleză, „The file is damaged: its text isn’t complete JSON (it may
have been cut off while copying).”). Motorul era deja corect; s-a schimbat doar atelierul (`motivFisier`). Proba e2e, scrisă
întâi și văzută căzând, pe pagina de sine stătătoare și în engleză; otrăvurile `3.Cx-2.py`, 4 / 4. Felia 3.Cx-2 a liniei
atelierului, Easy 3Draw 18.62.0.

## Un fișier deschis direct ca șablon (felia 3.Cx-3, 12.12.2026)

O completare a deciziei, fără decizie nouă, la cuvântul owner-ului din 12.12, „mergem cu recomandarile tale” (spus în
sesiunea principală, la propunerea liniei de după 3.Cg-3: candidata 3). Până acum, ca să pui un fișier în „Ale mele” (ADR
0346 §4), îl deschideai ca o construcție nouă și o salvai ca șablon.

- **În motor**, `sablonDinFisier(lista, text, numeFisier, idNou, seFace?)`, pură: citește fișierul cu regulile lui
  „Deschide un fișier…” (`constructieDinFisier`: piesele care nu se pot face rămân afară, numărate), apoi îl pune ca la
  „Salvează ca șablon” (`sablonNou`), la capătul listei, cu fișierul scris din nou din piesele citite. Numele: cel din
  fișier; fără el, numele fișierului fără „.json” (oricum ar fi scris); fără nici unul, „Construcția” (primul liber printre
  ale șabloanelor). Refuzul spune de ce: un motiv al fișierului, ca la „Deschide un fișier…”, lista plină (`plin`, 24) sau
  trecerea de 2 MB (`greu`).
- **În atelier**, în „Construcții gata”, la capăt, „Deschide un fișier… ca șablon” (cu câmpul lui de fișier): șablonul
  intră în „Ale mele” și e ales, fără o construcție nouă; mesajul e al lui „Salvează ca șablon”, cu piesele rămase afară
  spuse, iar un refuz are motivul lui (ale fișierului, din `motivFisier`; ale listei, din `motivSablon`, comun cu
  „Salvează ca șablon”). Textul de sub „Construcții gata” îl numește. Doar pachetul extensiei (Easy 3Draw 18.75.0).

### Probele (3.Cx-3)

- Unitare, `test/unit/trenulet.sabloane.fisier.test.ts` (5, scrise întâi și văzute căzând): șablonul la capăt, cu aceleași
  piese și numele liber; numele fișierului fără „.JSON”, „Construcția”, numele din fișier înaintea celui al fișierului;
  piesele rămase afară (o piesă necunoscută și una pe care atelierul n-o poate face); refuzurile fișierului; lista plină și
  2 MB.
- În browser, `trenulet.sabloaneMele.spec.ts` (+1): primul fișier prin butonul însuși (fereastra de alegere a câmpului
  lui), șablonul ales, construcțiile neschimbate, stocarea; numele fișierului; două fișiere rele; o piesă străină, spusă;
  „Fă construcția” pe el; lista plină, cu motivul ei. Pasul în engleză, în `trenulet.spec.ts`.

