# ADR 0155: Salvarea care nu pierde nimic (felia 3.Bv, din auditul din 21.12)

**Starea:** acceptat pe 26.12.2026. Felia 3.Bv, a șasea din auditul din 21.12 (`docs/linii/audit-21-12.md`, secțiunea
„Proiectele și salvarea” și îmbunătățirile despre coada salvărilor și curățarea de la pornire), la cuvântul owner-ului
pentru „6. Salvarea”. **Continuă:** ADR 0042 și 0070 (ușa), ADR 0370 (proiectele, fișierul `.cvs2`), ADR 0371 (contul),
ADR 0272, 0310 și 0350 (resursele ținute după amprentă). **Documentul:** nicio schemă nouă; ușa e mai strictă cu două
lucruri (mai jos). **Mișcă mașina:** nu.

## Deciziile

1. **Fila cu muncă nesalvată întreabă înainte de închidere sau reîncărcare** (`beforeunload`): cât documentul de pe planșă
   nu e cel confirmat în browser, inclusiv în fila care nu scrie („Am pornit unul nou”, fără memorie, conflict) și după o
   salvare căzută. „Deschide” alt proiect și „Reîncarcă” (actualizarea) așteaptă salvarea și întreabă ce rămâne.
2. **Coada salvărilor scrie doar documentul cel mai nou**, cu textul pieselor și al foilor ținut pe obiect (aceiași octeți
   ca JSON-ul canonic).
3. **Limitele `.cvs2` stau într-un singur loc** (`LIMITE_CVS2`), iar scrierea refuză ce cititorul n-ar primi. Octeții
   unui fișier din arhivă ajung cât cea mai mare rețea de model (5 M de triunghiuri). Serverul contului primește mai
   departe fișiere de cel mult 128 MB.
4. **Resursele lipsă din browser nu se pierd pe tăcute:** salvarea în fișierul legat le ia din fișierul de dinainte, iar
   ce lipsește și acolo se întreabă, ca la „Salvează în cont”.
5. **Curățarea de la pornire se amână cât altă filă scrie un proiect** (are blocarea de scriitor) și ține resursele piesei
   din clipboard: altfel, Ctrl+Z în cealaltă filă sau lipirea le-ar fi cerut după ce au plecat.
6. **Ușa refuză un număr nefinit oriunde în document** (un `1e999` într-un câmp necunoscut devine `Infinity`, iar
   JSON-ul canonic cădea apoi la fiecare salvare) și **`rev` cel mult 2⁵²**, ca `rev + 1` să rămână întreg sigur la
   orice număr de comenzi. Aplicația nu ajunge niciodată acolo; un fișier scris de mână chiar la 2⁵² și editat ar fi
   refuzat la redeschidere. Oracolul independent al documentului are aceeași regulă, la fiecare versiune, cu cazurile pe
   hârtie `CAZURI_0155`. **Plafonul schimbă clauza din ADR 0024** („`rev` e un întreg sigur”): de acum `rev` e un întreg în
   [0, 2⁵²]. Depozitul refuză, cu motiv, să scrie o versiune peste plafon, ca să nu scrie ce nu se mai deschide
   (felia 3.Bv-2).

## Completări (felia 3.Bv-2, recenzia lui 3.Bv)

- **Textele pieselor și ale foilor** se țin doar pentru documentul salvat ultima oară: ținute cât obiectul, creșteau cu
  istoricul de anulare (~1 GB la 100 000 de elemente).
- **Acordul de plecare** („Deschide oricum”, „Reîncarcă”) e pentru o singură plecare: dacă alt `beforeunload` o oprește, se
  întreabă din nou, iar adresa și proiectul ținut al filei se pun la loc. „Creează și deschide” întreabă înainte de a face
  proiectul. „Reîncarcă” așteaptă salvarea cel mult 3 s.
- **Lipsa aleasă** („Salvează fără ele”) se ține pe legătura fișierului; aceeași lipsă nu se mai întreabă. „Salvează în
  cont” ia din versiunea din cont ce browserul nu mai are.
- Curățarea care nu poate citi versiunile nu șterge nimic și spune eroarea în jurnal.

## Completări (felia 3.Bv-3, mărunțișurile recenziei lui 3.Bv-2)

- **Acordul de plecare** nu mai are temporizatoare (o reîncărcare lentă nu se deosebea de una oprită): se consumă în
  `beforeunload`, deci ține pentru o singură plecare. Adresa și proiectul ținut al filei se pun la loc la primul gest al
  omului pe pagina rămasă (cât e deschis dialogul browserului, pagina nu primește niciunul). La fel, acordul „Reîncarcă”,
  dacă reîncărcarea nu pornește.
- **Textul salvat** (`textDocument.ts`) vine la cerere, ca pornirea să nu-l plătească. Refuzul
  peste 2⁵² spune ce să facă omul, nu „rev”.
- O scriere strânsă din mai multe schimbări care cade intră o dată în jurnal. „Deschide” nu așteaptă o salvare blocată
  peste 3 s. Ctrl+S cu „Proiectele” deschisă răspunde în fereastră.
- Din versiunea din cont se aduc doar resursele lipsă (cu o hartă lipsă, și dalele ei).

## Completări (felia 3.Bv-4, recenzia lui 3.Bv-3)

- **Acordul de plecare nu trăiește mai mult decât fereastra și momentul lui.** La „Creează și deschide”, proiectul nou se
  face asincron: fereastra închisă între timp anulează trecerea (proiectul nou rămâne în listă) și ia acordul înapoi; la fel,
  primul gest al omului pe pagina încă aici. Altfel pagina pleca fără întrebare, cu ce s-a desenat după acord.
- **Salvarea nu depinde de bucata textului.** O publicare nouă poate șterge din cache bucata `textDocument` a unei file
  deschise, iar fila care prelua scrierea nu mai salva nimic, ținând blocarea. Fără bucată, textul e cel din pornire
  (`jsonCanonic`, aceiași octeți), cu același plafon de revizii; bucata doar îl face mai repede (din felia 3.Bv-5,
  și când bucata nu răspunde).
- O hartă lipsă aduce din cont doar dalele ei. „Creează și deschide” oprit de alt `beforeunload` lasă butoanele
  folosibile; întrebarea de la 3 s se închide când salvarea se termină; Ctrl+S din fereastră se spune și în bara de jos.
- Ascultătorul `beforeunload` e o proprietate (`window.onbeforeunload`), care rămâne și sub ErrorBoundary.

**Rămâne (limită):** adresa și „ultimul proiect deschis” (`localStorage`) se pun la loc abia la primul gest al omului pe
pagina rămasă (clic sau tastă, deci și F5 sau Ctrl+R de la tastatură). Fără niciun gest (butonul de reîncărcare al
browserului, sau fila închisă din X după „Rămân”), rămân pe proiectul cerut. Un gest dat cât o reîncărcare lentă e pe drum
poate cere o a doua întrebare.

## Completări (felia 3.Bv-5, recenzia lui 3.Bv-4)

- **Bucata textului are un termen de 2 s.** O cerere care nu răspunde deloc (nici eroare) oprea salvarea fără niciun semn;
  acum, după 2 s, se scrie cu `jsonCanonic`. Fiecare salvare încearcă din nou bucata (importul e același cât stă).
- **Plafonul de revizii stă într-un singur loc** (depozitul), înaintea ambelor căi: motivul e cel pe înțeles și fără bucată.
- **Întrebarea de la 3 s, închisă de salvare, duce plecarea mai departe**, dacă e tot întrebarea de atunci: „Renunță”, o
  întrebare nouă sau fereastra închisă o opresc.

## Limite știute (existente dinainte, fără cod)

- `.cvs2` primește o intrare de 180 MB (cea mai mare rețea), dar serverul contului are 128 MB (`FISIER_MAX_OCTETI`).
- Numerele nefinite intră și pe căi care nu trec prin ușă (clipboardul, importurile).

## Ce nu s-a ales

- Curățare pe baza unui registru al filelor (cine ce are în stiva de anulare): mai mult cod în pornire pentru un caz
  rar; amânarea ajunge.
- Refuzul `rev` la marginea lui `safeInteger`: `rev + 1` al primei comenzi ar fi deja nesigur.

## Completări (felia 3.Bv-6, recenzia lui 3.Bv-5)

- **Doar ultima cerere de plecare mai are întrebare.** O cerere nouă („Deschide”, „Creează și deschide”), „Renunță”,
  „Deschide oricum” sau alt panou al ferestrei scot întrebarea veche; salvarea terminată apoi n-o mai pornește. Altfel fila
  pleca pe un proiect pe care omul îl lăsase deja.
- **Textul plafonului de revizii e în dicționarul de bază** (`depozit.rev-plin`), scurtat: e acolo și când nu mai vine
  nimic din rețea, iar coada salvărilor nu așteaptă nimic.

