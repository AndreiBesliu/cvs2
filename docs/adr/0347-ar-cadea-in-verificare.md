# ADR 0347: „Ar cădea”, stabilitatea în verificarea din „Modelul”

**Starea:** acceptat pe 12.12.2026, cu recomandările liniei atelierului, la cuvântul owner-ului din sesiunea principală
(12.12): „Poti sa pornesti toate sesiunile eventual cu ce recomandari au ele”. Sesiunea principală a pornit felia din
propunerea liniei (candidata recomandată din trei): „pornește 3.Cg-3 („ar cădea”). Scrie ADR 0347 cu alegerile tale, cu
recomandarea aplicată: judecata pe fiecare piesă singură; semnul galben; doar avertisment, nimic ținut în model.” Felia
3.Cg-3 a liniei atelierului (ramura `wip/3.Xh-biblioteca-ui`), din intervalul 0340–0349. Easy 3Draw 18.73.0.
**Continuă:** ADR 0346 §3 („stă pe”, felia 3.Cg-2; la „Ce nu face”: stabilitatea nu e judecată) și ADR 0284, partea D
(verificarea din 3.Cg: avertisment, nu refuz, răspunsul 2a).

## Contextul

Din 3.Cg-2, o piesă a cărei față de jos atinge fața de sus a alteia, pe cel puțin 1 mm², fără prindere, „stă pe” ea, cu un
semn neutru. Nu se judeca dacă stă cu adevărat: o scândură pusă cu trei sferturi în afara mesei, un braț de macara pus de
mână pe vârful stâlpului, o punte peste un singur arc „stăteau” toate, deși la montaj ar fi căzut. E cazul care încă scăpa
verificării, la orice consolă pusă de mână.

## Decizia (cu recomandările aplicate)

1. **O stare nouă, „ar cădea”.** O bucată (o piesă, cu piesele prinse de ea: se mișcă împreună) care nu stă pe masă, ci doar
   pe alte piese, fără prindere, ar cădea când centrul ei de greutate, văzut de sus, iese din locul pe care se sprijină.
   *Alternativa:* nimic (rămâne „stă pe”).
2. **Fiecare bucată judecată singură, fără ce stă pe ea.** Greutatea pieselor puse deasupra (o cutie grea pe capătul unei
   console) nu se adună: asta ar cere o judecată statică pe mai multe corpuri, din aproape în aproape, cu forțele de contact.
   *Alternativa:* bucata împreună cu tot ce stă pe ea (o felie a ei, dacă o cere owner-ul).
   **Schimbată pe 14.12 de ADR 0348 (felia 3.Cg-5):** bucata e judecată și cu greutatea pieselor care stau pe ea, de sus
   în jos.
3. **Semnul galben, ca „plutește”.** În listă, „ar cădea”, cu culorile atenției; în vedere, vălul și conturul galben; în
   rezumat, „o piesă ar cădea” / „N piese ar cădea”. *Alternativa:* un semn al lui (alt galben, alt contur).
4. **Doar avertisment, nimic ținut în model** (ca 3.Cg, răspunsul 2a): piesa rămâne unde a fost pusă. *Alternativa:* un
   refuz la „Pune construcția în lista de printat”.

## Implementarea (3.Cg-3)

- **Locul de sprijin** e învelitoarea convexă (văzută de sus) a tuturor ariilor de contact ale bucății cu piesele pe care stă:
  pentru fiecare pereche din `staPe` (3.Cg-2), părțile comune, cu arie, ale fețelor cu fața în jos ale piesei și ale fețelor
  cu fața în sus ale celeilalte, la cel mult PE_MASA (0,05 mm) pe verticală (`sprijinPe`), apoi învelitoarea tuturor
  (`invelitoare`, lanțul monoton al lui Andrew). O punte peste două mese stă, deși centrul ei e deasupra golului.
- **Centrul de greutate** e al lemnului (aceeași densitate peste tot), din plasele închise ale pieselor bucății: suma
  tetraedrelor din origine, cu semn (`centruPlasa`, ținut minte pe plasă), dus în lume cu așezarea piesei, cântărit cu
  volumul fiecărei piese. Corpurile care se suprapun într-o plasă (motorul face piesele din corpuri închise care se
  suprapun puțin) se socotesc fiecare: suprapunerile sunt mici.
- **Judecata:** ar cădea când centrul, văzut de sus, iese din învelitoare cu mai mult de PE_MASA (`inafaraInvelitoare`; chiar
  pe margine, stă). Se judecă doar bucățile care nu stau pe masă, dar stau jos prin piesele pe care stau (din aproape în
  aproape, 3.Cg-2); `cade` e pus pe toate piesele bucății. Ce plutește nu „ar cădea” (plutește).
- **Viteza:** fețele orizontale ale unei plase vin acum în ordinea cotei, iar perechile de fețe se caută prin înjumătățire pe
  cotă (`laCota`), și în „stă pe” (răspunsul lui, neschimbat). Sprijinul fiecărei perechi se ține minte (`memoSprijin`, al
  patrulea argument al lui `verificaModel`), după aceeași cheie ca `memoPe`, față de locul piesei de deasupra (cheia îi are
  rotirea, deci doar mutarea diferă). Turnul de 30 de cărămizi puse decalat pe vârful știfturilor: prima verificare 97 ms
  (538 ms înainte de felie), apoi ~8 ms; fără ținerea de minte, ~10 ms pe pereche.
- **În atelier:** semnul „ar cădea” (`semnM` dă „cade”, după „intra” și „pluteste”, înainte de „stape”), vălul și conturul
  galben, rândul piesei alese („Ar cădea de pe X: centrul ei de greutate iese din locul pe care stă.”; prinsă de altele:
  „Ar cădea, cu piesele de care e prinsă: centrul lor de greutate iese din locul pe care stau.”), în locul rândului „Stă pe
  …”; rezumatul; textul de ajutor al vederii „Modelul” (ro, en).

## Probele

- Unitare, `test/unit/trenulet.verificare.cade.test.ts` (9), scrise întâi (cădeau toate pe codul de dinainte): consola care
  stă și cea care cade, pe margine, la 0,04 și la 0,1 mm în afară; puntea peste două mese și peste una; stâlpul din colț și
  cei patru stâlpi; podul cu arce (puntea pe vârful știfturilor a două arce stă, cu un singur arc cade); bucata de două
  cărămizi prinse, care stă sau cade după centrul comun; volumele diferite (o placă și un cub prinse printr-un capăt de ax);
  ce nu se judecă (pe masă, în aer, greutatea de deasupra); o scară cu treptele scrise nu în ordine (fețele sortate);
  verticala, locul modelului și ținerea de minte.
- În browser, `trenulet.verificare.spec.ts` (+2): cărămida pe vârful știfturilor cu centrul în afara lor (lista, semnul,
  rezumatul, vălul galben, rândul; dusă înapoi, stă) și bucata de două cărămizi prinse, care stă, apoi cade, apoi stă.
  Textul de ajutor, în română și în engleză (`trenulet.spec.ts`).
- Otrăvurile `3.Cg-3.py`: 12 / 12 în motor (M12, fețele nesortate, a scăpat întâi: pe cutii toate fețele de sus sunt la
  aceeași cotă; prinsă după proba scării), 8 / 8 în browser, plus martorul, scăpat. 15 ancore din `3.Cg.py`, `3.Cg-2.py` și
  `3.Cg-en.py`, rămase VOID pe liniile schimbate, mutate pe codul nou și rulate din nou: prinse.

## Ce nu face

- Nu adună greutatea pieselor de deasupra (decizia 2): o cutie grea pe capătul unei console care stă singură nu o face să
  „cadă”.
- Nu judeca bucățile care stau pe masă: din 3.Cg-4 le judecă (mai jos, „Completarea (3.Cg-4)”).
- Nu ține seama de frecare, de prinderile slabe sau de materialul real (densitatea e aceeași peste tot).

## Completarea (3.Cg-4): „se răstoarnă” de pe masă

**Pornită** de sesiunea principală pe 13.12.2026, din propunerea liniei de după 3.Cx-3: „pornește 3.Cg-4 („se răstoarnă”
pentru bucățile de pe masă, completarea lui ADR 0347; Easy 3Draw 18.76.0), cu proba întâi și cu martorii pe care i-ai
propus. Pe asta o acoperă cuvântul owner-ului din 12.12: „Poti sa pornesti toate sesiunile eventual cu ce recomandari au
ele”. Construcțiile gata trebuie să rămână fără avertisment.” Easy 3Draw 18.76.0. Alegerile de mai jos au fost ale liniei,
cu recomandarea aplicată.

**Hotărâte** pe 14.12.2026, la cuvântul owner-ului „mergem cu recomandarile tale”, dat mai departe de sesiunea principală:
„3.Cg-4 rămâne așa, cu cele trei alegeri ale tale (pragul de 15°, locul din vârfurile plaselor, placa macaralei care
crește).” Adică deciziile 6 (locul de pe masă, al vârfurilor), 8 (aplecată cu cel mult 15°, stă) și 9 (placa „Brațului de
macara” crește), așa cum sunt implementate; alternativele lor rămân doar ca istoric.

### Decizia (cu recomandările aplicate)

5. **O stare nouă, „se răstoarnă”, pentru bucățile care stau pe masă.** Bucata (singură, fără ce stă pe ea, ca la decizia
   2) se răstoarnă când centrul ei de greutate, văzut de sus, iese din locul pe care stă pe masă și nu se oprește aplecată
   puțin pe alt loc. *Alternativa:* nimic (cum era până la 3.Cg-4).
6. **Locul de pe masă e al vârfurilor, nu al fețelor.** Învelitoarea convexă a vârfurilor plaselor bucății aflate la cel
   mult PE_MASA (0,05 mm) deasupra mesei: o roată atinge masa pe o muchie, iar un cub pus pe o muchie stă, fără nicio față
   orizontală acolo. Masa e cea a verificării (z = 0 sau, când nimic nu ajunge la ea, piesa cea mai de jos), dar dacă cutia
   bucății ajunge la masă și plasa nu (o piesă rotită are cutia mai mare decât ea), cota e vârful ei cel mai de jos.
   *Alternativa:* fețele cu fața în jos, ca la „stă pe” (o roată n-ar avea loc pe masă).
7. **Și piesele pe care se mai sprijină.** Când centrul iese din locul de pe masă, se adaugă contactele „stă pe” (aceleași
   ca în 3.Cg-2, aceeași arie minimă) cu piesele altor bucăți: un braț lăsat pe un stâlp stă. *Alternativa:* doar masa.
8. **Se așază: aplecată cu cel mult 15°, stă.** O bucată cu centrul în afara locului se apleacă peste marginea locului cea
   mai apropiată de centru până atinge masa cu alt vârf, apoi din nou, cât e nevoie; stă (strâmbă) dacă ajunge la un loc
   care o ține, aplecată cu cel mult 15° față de cum a fost pusă, altfel se răstoarnă. Pragul: o barcă stă pe elice și se
   apleacă pe prora (cea mai scurtă, 8 știfturi, cu elicea de 48 mm și 5 palete, cu 12,8°); macaraua pe șenile se clatină
   sub un milimetru (o zală de la pinionul din față e cu 0,6 mm mai jos decât restul șenilei); o macara cu brațul lung și
   jos cade cu 17°–68° până atinge masa cu brațul. *Alternativele:* 5° (atunci bărcile cu elicea mare cer alt corp, de
   pildă motorul mai sus sau un suport); nicio așezare (bărcile și macaraua pe șenile s-ar răsturna); un alt prag.
9. **Placa „Brațului de macara” crește, ca macaraua să stea.** Cu placa de 4 × 4 de până acum, macaralele cu brațul lung și
   jos se răsturnau de-adevăratelea (46 din 144 de combinații încercate). Placa e acum cea mai mică pe care centrul de
   greutate stă la cel puțin o jumătate de știft (4 mm) înăuntru: cu cabina fixă, 4 × n, cu stâlpul tot pe știftul (1, 1),
   lungită sub braț (spre +x); cu cabina rotitoare, n × n (n par), cu placa turnantă la mijloc, iar centrul trebuie să
   încapă în cercul din placă (cabina se poate roti oricum, iar centrul se rotește odată cu ea). Macaraua implicită (4 / 9 /
   45°) rămâne pe 4 × 4; la 4 / 9 / 0°, 4 × 5; la 2 / 15 / 0°, 4 × 8. Când placa a crescut, cotele au `placa`, iar textul
   construcției o spune („Placa e de 4 × 5 știfturi, ca macaraua să nu se răstoarne.”). *Alternativele:* brațul scurtat sau
   ridicat, cu un avertisment; o contragreutate pe placă.
10. **Semnul galben, ca „ar cădea”; doar avertisment** (deciziile 3 și 4): „se răstoarnă” în listă, vălul și conturul galben
    în vedere, rândul piesei alese, rezumatul („o piesă se răstoarnă” / „N piese se răstoarnă”), textul de ajutor.

### Implementarea (3.Cg-4)

- `verificaModel` dă pe fiecare piesă și `rastoarna`; judecă doar bucățile de pe masă (cele din `stau` de dinaintea
  propagării, `peMasa`), deci o piesă nu poate avea și `cade`, și `rastoarna`. Centrul (`centruGrup`) și sprijinul pe o
  piesă (`sprijinPeJ`) sunt aceleași funcții pentru „ar cădea” și „se răstoarnă”; „stă pe” e acum `stePeJ`, tot cu
  `memoPe`.
- **Locul de pe masă:** `varfuriPeMasa` (vârfurile rotite ale plasei, la cel mult PE_MASA de cota `nivel`, apoi
  învelitoarea lor), ținut minte față de locul piesei după piesă, rotație și înălțimea față de cotă; `josRotit` (cât de jos
  ajunge plasa după rotație), ținut minte după piesă și rotație. Amândouă în `memoMasa`, al cincilea argument al lui
  `verificaModel` (o hartă a ei, ca să nu se amestece cu sprijinul perechilor din `memoSprijin`).
- **Așezarea (`seAsaza`):** vârfurile tuturor pieselor bucății și centrul, în lume, față de cota mesei; la fiecare pas,
  punctul locului cel mai apropiat de centru, înclinarea peste muchia care trece prin el, de-a curmezișul spre centru, cu
  unghiul cel mai mic la care un vârf de partea centrului atinge masa (`atan2(z, s)`); vârfurile, centrul și verticala
  bucății se rotesc în jurul muchiei. Stă când centrul e în locul nou; se răstoarnă când verticala ar trece de
  `INCLINARE_MAX` (15°) sau când niciun vârf nu mai poate atinge masa. Contactele cu alte piese rămân cele de la început.
- **Placa macaralei:** în `constructieGata`, ramura „macara” face construcția pe plăci tot mai mari (`n` de la 4, cu câte
  unul la cabina fixă și câte doi la cea rotitoare) până când centrul (din plase, ca în verificare) stă la 4 mm înăuntru
  (cel mult 24).
- **În atelier:** `StareM.rastoarna`; semnul „rastoarna” (`semnM`: după „cade”, înainte de „stape”); vălul și conturul
  galben; rândul („Se răstoarnă: centrul ei de greutate iese din locul pe care stă pe masă.”; prinsă de altele: „Se
  răstoarnă, cu piesele de care e prinsă: centrul lor de greutate iese din locul pe care stau pe masă.”); rezumatul; textul
  de ajutor; propoziția plăcii în textul macaralei; harta `peMasa`, golită peste 4 000 de chei, ca celelalte.

### Probele (3.Cg-4)

- Unitare, scrise întâi (cădeau toate pe codul de dinainte): `test/unit/trenulet.verificare.rastoarna.test.ts` (7):
  piesa în L care stă și cea care se răstoarnă, pe margine, la 0,07 și la 0,02 mm în afară, mutată și rotită; aplecarea
  sub și peste 15° (9,46° stă; 21,8° și 15,18° se răstoarnă; 14,82° stă); leagănul, o prismă care se înclină de două ori
  (7° + 7° stă, 8° + 8° se răstoarnă, deși cu centrul nerotit s-ar fi oprit după prima înclinare); cubul pus pe o muchie
  (stă) și cu un braț (se răstoarnă); o scară de trei cărămizi prinse (se răstoarnă), două (stau), în zigzag (stau);
  brațul lăsat pe un stâlp (stă), pe unul mai scund (se răstoarnă), cu un cub deasupra (se răstoarnă tot); ținerea de
  minte (`memoMasa`), și a unei piese rotite. În cele cinci probe ale construcțiilor gata, `buna` cere acum și `cade` și
  `rastoarna` false (cădeau: macaraua 5 / 11 / 30°, barca, macaraua pe șenile, cabina).
  `test/unit/trenulet.sabloane.placa.test.ts` (4): placa de 4 × n a macaralei cu cabina fixă, cea mai mică pe care
  centrul stă la 4 mm înăuntru (pe 27 de combinații; cu n − 1, mai aproape de margine), fără răsturnare; martorii, care
  pe placa de 4 × 4 se răstoarnă și pe a lor nu; placa n × n a celei rotitoare, cu pivotul la mijloc, la două rotiri; 16
  bărci, inclusiv cea care se apleacă cel mai mult, fără răsturnare. Amprenta macaralei 2 / 15 / 0° s-a schimbat (placa
  de 4 × 8), cu motivul în probele cabinei și ale macaralei pe șenile.
- În browser, `trenulet.verificare.spec.ts` (+2): scara de trei cărămizi prinse (lista, semnul, rezumatul, vălul galben,
  rândul de grup; strânsă, stă) și două cărămizi care stau. Textul de ajutor, în română și în engleză; textul macaralei
  4 / 9 / 0° cu placa de 4 × 5 (`trenulet.sabloane.spec.ts`); în `trenulet.alipire.spec.ts`, baza cu o cărămidă prinsă pe
  colț, rotită, se răstoarnă acum (centrul comun, cu 0,1 mm în afară; aplecarea, 21,8°), la fel în
  `trenulet.intoarcere.spec.ts`, după întoarcerea ei.
- Otrăvurile `3.Cg-4.py`: 26 / 26 (11 în motor, 7 la placă, 8 în browser; plus martorul, scăpat). Trei au scăpat întâi,
  fiindcă așezarea reface singură vârfurile din plase, iar în probe fiecare bucată se înclina o singură dată: M03
  (vârfurile mesei luate fără rotația piesei), prinsă după locul ținut minte al unei piese rotite; M08 (rotirea întoarsă)
  și M11 (centrul nerotit odată cu bucata), prinse după leagăn. 20 de ancore din listele mai vechi,
  rămase VOID pe liniile schimbate, mutate pe codul nou și rulate din nou: prinse.

### Ce nu face (3.Cg-4)

- Așezarea se uită doar la masă: o bucată care s-ar apleca pe o piesă vecină (nu pe masă) e socotită ca și cum ar trece
  de ea (un braț la 10 mm deasupra unui stâlp se răstoarnă, deși s-ar opri pe stâlp după 16°). Din 3.Cg-6 (ADR 0349),
  se oprește și pe o piesă vecină, în aceleași 15°.
- Tot fără greutatea de deasupra (decizia 2): o piesă grea pusă pe capătul brațului nu face bucata să se răstoarne. Din
  3.Cg-5 (ADR 0348), da.
- O barcă e judecată pe masă, nu pe apă: stă pe elice, aplecată pe prora.

