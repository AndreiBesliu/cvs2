# ADR 0345: Macaraua pe șenile și scobiturile pinionului ca prinderi

**Starea:** acceptat pe 12.12.2026 de owner (mai jos); propus pe 08.12.2026 de linia atelierului, la cuvântul owner-ului „continua cu felia urmatoare din nota liniei”.
Nota avea deschisă, din ADR 0284 (3.Ci, 3.Cz), „macaraua pe șenile”, prima dintre ce rămăsese. Linia merge înainte cu
recomandările de mai jos, până la cuvântul owner-ului (regula din 27.11: o alegere a owner-ului se pune grupat, cu
recomandarea în față, iar linia merge înainte cu recomandarea). Feliile 3.Ya și 3.Yb ale liniei atelierului (ramura
`wip/3.Xh-biblioteca-ui`), din intervalul 0340–0349.
**Acceptat** pe 12.12.2026 de owner, cu „mergem cu recomandarile tale si la cele vechi” (spus în sesiunea principală și
transmis de ea liniei): rămân alegerile aplicate, cele cinci de mai jos (scobitura ca fel nou de prindere; lungimile 8, 11,
14 și 17 știfturi; pinionul de 10 dinți; stâlpul pe rândul W − 2; lățimea 6–10), ca hotărâte.
**Continuă:** ADR 0284 (partea C, prinderile; partea E, construcțiile gata) și ADR 0280 (șenila, felia 3.To).
**Continuat de:** ADR 0346 (cabina rotitoare, felia 3.Yc; pinionul de 14, contactul fără prindere și șablonul omului, hotărâte acolo).

## Contextul

Construcțiile gata (ADR 0284, 3.Ci) sunt modele ale atelierului: fiecare piesă stă pe grilă sau e prinsă de alta,
prindere în prindere. Verificarea din „Modelul” (3.Cg) leagă piesele doar prin prinderi: o piesă care nu e prinsă de
nimic și nu stă pe masă „plutește”, iar piesele prinse între ele fac un grup.

O macara pe șenile are șasiul ridicat pe pinioane, iar pinioanele stau pe șenile. Zala (3.To) are bolțul (o bară Ø3,2),
iar clema ei prinde bolțul zalei următoare. Scobiturile pinionului țin bolțurile, dar nu erau prinderi. Fără ele, cele
două șenile ar fi grupuri separate, iar șasiul, cu macaraua, ar „pluti” deasupra lor.

Încercarea (o machetă în afara codului, pe 72 de mărimi) a arătat că:
- o șenilă închisă se face exact din zale prinse una de alta, clemă pe bolț;
- îndoirea fiecărei zale e 360° / z pe pinion și 180° / z la intrarea și la ieșirea de pe el;
- cu scobiturile ca prinderi, totul e un singur grup, fără ciocniri și fără nimic care plutește.

## Decizia (cu recomandările aplicate, hotărâtă pe 12.12)

1. **Scobiturile pinionului sunt prinderi, de un fel nou, „scobitură”** (felia 3.Ya).
   - Fiecare scobitură e o gaură deschisă prin disc, cu câte o gură pe fiecare față.
   - Stă pe raza R = 6 / sin(π / z), unde stau bolțurile unei șenile întinse.
   - În ea intră o bară (bolțul zalei, bara LEGO) și alunecă de-a lungul ei, ca în clemă. Nu o prinde, doar o ține.
   - Așa, verificarea vede zalele de pe pinion prinse, „Se prinde cu” arată pinionul la zală (și zala la pinion), iar în
     „Modelul” o zală se poate alipi pe un pinion.

   *Alternativa a:* contactul fără prindere în verificare: o piesă care se sprijină pe alta, oricum ar fi, ar ține grupul.
   E o regulă nouă pentru toate piesele, deschisă separat în nota liniei. *Alternativa b:* scobiturile ca „clemă” sau ca
   „gaură de bară”, fără un fel nou: ar spune că pinionul prinde bara sau că o bară trece prin el, ceea ce nu e adevărat.
2. **Șenila închisă, fără joc: pinioane egale de 10 dinți (LEGO 57519), cu axele la 24 · k mm** (felia 3.Yb).
   - Cu pinioane egale, lungimea șenilei întinse e 2 · D + 12 · z, deci la D multiplu de 12 se închide exact, cu n = z + D / 6
     zale. Pe grila de 8 mm, D e și multiplu de 8, deci multiplu de 24.
   - Lungimea șasiului: 8, 11, 14 sau 17 știfturi (axele în prima și în ultima gaură a șinelor, D = 48, 72, 96, 120 mm; 18,
     22, 26 sau 30 de zale pe șenilă). O altă lungime cerută ia cea mai apropiată dintre ele, cu un avertisment.

   *Alternativa:* orice lungime, cu placa de întindere (3.Cp) pe axul din spate: mai multe piese, iar șenila stă întinsă
   doar pe hârtie (pe grilă rămâne jocul).
3. **Pinionul are doar 10 dinți deocamdată.** Cel de 14 (42529) cere șasiul mai înalt și altă macara; vine după, dacă e
   cerut.
4. **Macaraua e brațul de macara din 3.Ci, pe placa șasiului**, cu aceleași câmpuri și margini: stâlpul (2–8 cărămizi),
   brațul (5–15 găuri), unghiul (0°–80°). Stâlpul stă pe al doilea știft din față, pe rândul W − 2. Așa, axul din vârful
   brațului rămâne între șenile și la brațul cel mai jos, culcat (la 0°).
   *Alternativa:* stâlpul pe mijlocul plăcii: la brațul culcat, axul din vârf intră în șenila din stânga (încercat).
5. **Lățimea șasiului: 6–10 știfturi** (implicit 6), cu axele de W + 4 știfturi (ies câte 16 mm din șine: pinionul, golul,
   bucșa). Sub 6, axul din vârful brațului ar ajunge peste șenilă.

## Ce se probează (întâi)

- **3.Ya, prinderea:** fiecare scobitură, întrebată pe plasa pinionului (goală cât bara cu jocul dinților, deschisă spre
  afară, cu lemn spre mijlocul pinionului, prin tot discul). Numărul prinderilor pe feluri; perechea bară–scobitură;
  zala alipită pe un pinion; „Se prinde cu” în pagină, în română și în engleză.
- **3.Yb, macaraua pe șenile:**
  - ce se cere oricărei construcții gata: prima piesă pe grilă, fiecare prinsă de una de dinaintea ei, toate prinse,
    nicio ciocnire, nimic care plutește, un singur grup;
  - pe hârtie: n = 10 + D / 6 zale pe fiecare șenilă, axele la D, bucla închisă (clema ultimei zale pe bolțul primei);
  - fiecare bolț pe raza R a pinionului lui sau pe una dintre ramurile drepte;
  - pivotul, vârful brațului și distanța dintre șenile, pe hârtie;
  - marginile, cu câte un avertisment;
  - brațul de macara din 3.Ci, la octet (amprenta, luată înaintea feliei).

## Ce nu face

- Nu schimbă plasa niciunei piese: pinionul primește doar prinderi noi. Zala, lanțul și placa de întindere ies la octet.
- Nu face pinionul de 14 dinți și nu face cabina rotitoare (placa turnantă sub macara).
- Nu adaugă contactul fără prindere în verificare.
- Nimic în aplicație, nimic pe server: doar pachetul extensiei (Easy 3Draw 18.66.0 și 18.67.0).

## Implementat (3.Ya), 08.12.2026

- **Motorul** (`extensii/trenulet/sursa/lego/lego.ts`): felul nou `scobitura` la capătul lui `FELURI_PRINDERI`, perechea
  `["bara", "scobitura"]` în `PERECHI` (alunecă, ca bara în clemă), `scobitura` în `CU_GURI`. `pinionSenila` pune, după
  prinderile butucului, câte o scobitură pe fiecare dinte: o gaură prin disc (`prinGaura`), cu centrul pe raza R a
  bolțurilor și gurile pe cele două fețe. **Plasa pinionului nu se schimbă** (amprenta lui, aceeași).
- **Atelierul:** numele în „Se prinde cu” („scobitură”, „scobituri”, „În scobitură”, „În scobituri”; în engleză, „sprocket
  notch”), deci pinionul își spune scobiturile, iar zala își găsește pinionul.
- **Probele, scrise întâi:** `trenulet.prinderi.test.ts` (numărul prinderilor pe feluri: câte două guri pe scobitură, deci 20
  la pinionul de 10, 12 la cel de 6, 28 la cel de 14 fără gaură, iar „Se prinde cu” spune 10 scobituri; fiecare scobitură întrebată pe plasă: goală
  cât bara cu jocul dinților, lemn spre mijloc, deschisă spre afară, prin tot discul; bolțul zalei așezat în scobitură pe
  pinioanele de 6, 10 și 14 dinți, fără să intre în lemn), `trenulet.alipire.test.ts` (bara alunecă în scobitură și
  invers), în browser `trenulet.senila.spec.ts` și pasul pinionului din proba în engleză. Otrăvurile: `3.Ya.py`, 11 / 11
  (plus martorul, scăpat). Easy 3Draw 18.66.0.

## Implementat (3.Yb), 08.12.2026

- **Motorul:** `"senile"` la capătul lui `SABLOANE` și ramura lui în `constructieGata`, cum spune decizia de mai sus:
  - placa L × W și două cărămizi Technic 1 × L (șinele) dedesubt; două axe de W + 4, în prima și în ultima gaură a șinelor;
    pe fiecare capăt, un pinion de 10 și o bucșă ½ lângă șină;
  - fiecare ax se rotește în gaura rotundă a șinei cât să le stea pinioanelor o scobitură sus (faza, redusă modulo 36°);
  - prima zală a fiecărei șenile intră cu bolțul în scobitura de sus a pinionului din față, cu fața în jos: se încearcă
    cele două guri ale scobiturii și cele două capete ale bolțului, iar cele care n-ies cu fața în jos se scot; celelalte
    zale, clemă pe bolțul celei de dinainte, îndoite cu 360° / z pe pinioane și 180° / z la intrare și la ieșire;
  - brațul de macara din 3.Ci a devenit o funcție comună (`bratMacara`, cu `valoriMacara`), chemată de „macara” pe știftul
    (1, 1) al plăcii lui și de „senile” pe știftul (1, W − 2): **construcția „macara” iese la octet ca înainte** (amprentele
    a trei variante, luate înaintea mutării);
  - cotele: `ampatament` (D), `zale` (n), `ecartament` (8 · (W + 4) − 0,2 − 4), `pivot` și `varf` de la sol, `raza`.
- **Atelierul:** felul „Macara pe șenile” în listă, câmpurile (lungimea 8, 11, 14 sau 17 știfturi, ca listă; lățimea 6–10;
  stâlpul, brațul, unghiul, ca la brațul de macara), valorile implicite (11 × 6, stâlpul 4, brațul 9, 45°) și ce iese pe
  hârtie: „Șenilele au câte 22 de zale, pe pinioane de 10 dinți, cu axele la 72 mm. Pivotul, la 67,2 mm de sol; vârful
  brațului, la 112,5 mm înălțime și 45,3 mm în față.”
- **Pe hârtie (implicit, 11 × 6):** D = 8 · 9 = 72 mm, n = 10 + 72 / 6 = 22; solul la R + 2,8 · sin 18° + 5,6 · cos 18° =
  25,61 mm sub axe (limba zalei care intră pe pinion e punctul cel mai de jos); pivotul la 25,61 + 3,8 + 3,2 + 9,6 · 3 + 5,8
  = 67,2 mm; brațul de 9 la 45°: 64 · cos 45° = 45,3 mm în față, vârful la 112,5 mm. 66 de piese: placa, 2 șine, 2 axe,
  4 pinioane, 4 bucșe, 44 de zale și cele 9 ale macaralei.
- **Probele, scrise întâi:** `trenulet.sabloane.senile.test.ts` (verificarea din 3.Cg pe cele patru lungimi, cu un singur
  grup; fiecare șenilă închisă, clema ultimei zale pe bolțul primei; fiecare bolț pe raza unui pinion sau pe o ramură
  dreaptă; cotele pe hârtie; macaraua, aceleași piese ca la „macara”; „macara” la octet; marginile, cu câte un
  avertisment), listele de feluri din celelalte probe ale construcțiilor gata, în browser `trenulet.sabloane.spec.ts` (un
  test nou: câmpurile, ce iese pe hârtie, marginile, „Fă construcția” cu verificarea și tabelul pieselor) și pasul ei din
  proba în engleză. Easy 3Draw 18.67.0.

## Implementat (3.Yb-2), 09.12.2026

Mărunțișurile recenziei independente a lui 3.Ya + 3.Yb (48051544058, nimic important):

- **Proba măsoară modelul, nu doar cotele.** `trenulet.sabloane.senile.test.ts` compara pivotul și vârful brațului doar ca
  cote, față de aceeași formulă scrisă a doua oară. Acum le măsoară pe plasă, ca la „macara”: prima și ultima gaură a grinzii,
  față de sol; vârful cu raza spre spate; stâlpul spre pinionul din față; fulia pe axa ultimei găuri. Trei otrăvuri care mută
  modelul fără să schimbe cotele (brațul oglindit spre față, fulia pe penultima gaură, stâlpul spre pinionul din spate)
  treceau de proba de dinainte; acum sunt prinse.
- **Cuvântul direcției.** Brațul se întinde spre +x, adică spre pinionul din spate în convenția motorului (pinionul din față e
  pe axul de la x mic, unde stă și stâlpul). Fraza spunea „în față”; acum spune „în spatele pivotului” („behind the pivot”):
  „Pivotul, la 67,2 mm de sol; vârful brațului, la 112,5 mm înălțime și 45,3 mm în spatele pivotului.” La „macara”, fără
  față și spate, fraza rămâne cum era.
- Easy 3Draw 18.69.0 (18.68.0 a luat-o felia 3.Bi a sesiunii principale).
