# ADR 0151: Gărzile senderului: mașina oprită, oprirea singură pe linie, consola cât lucrarea e la mijloc

**Starea:** acceptat pe 22.12.2026. Felia 3.Bn, a doua din auditul din 21.12 (`docs/linii/audit-21-12.md`, constatările 1, 4,
5 și „citirile în Alarm”), la cuvântul owner-ului: „Pornește 1, 2 și 3”. **Continuă:** ADR 0080 (fluxul senderului, regulile
1–11), ADR 0082 (jog-ul, zero-ul și palparea: o procedură pleacă doar pe un Idle proaspăt, §3). **Documentul:** neschimbat.
**Mișcă mașina:** probat pe emulatorul GRBL; proba pe mașină, întâi în aer, e a owner-ului.

**Problema.** Auditul a găsit patru găuri la gărzile senderului, toate cu mașina reală:
- **Pornește, Continuă și Reia** se uitau doar la fază. Cât un jog încă rulează (omul ridică freza și apasă imediat Continuă),
  GRBL refuză orice G-code cu `error:9`, deci antetul, `G54` și `M3 S…` se pierdeau, iar programul putea tăia fără ax;
- **o linie străină cu M0 sau M1 lângă alte cuvinte** („G0 Z30 M5 M0”) era întreagă barieră: nu pleca nici retragerea, nici
  `M5`; iar după un `M0` venit după `M3` fluxul socotea axul oprit, deci jog-ul și palparea erau permise cu freza învârtindu-se;
- **consola** trecea pe lângă refuzurile butoanelor: la o barieră, `G10 L20`, `G92`, `G91`; în pauza de după o eroare, `G91` și
  `G0 X-40` (după Reia, programul mergea în relative: X la 374 în loc de 39);
- **Oprește** trimitea Ctrl-X, dar o comandă din coadă pleca imediat după, înaintea bannerului; **în Alarm**, o citire din consolă
  (`$$`, `$#`) aștepta un Idle care nu vine, deci `$X`-ul deblocării stătea în spatele ei până la reconectare.

## Decizia

**1. Mașina oprită înaintea G-code-ului unei lucrări (regula 12 a fluxului).** Pornirea și continuarea de la o oprire cer
un raport Idle venit după ultimul răspuns (`proaspat`, același semn ca la procedurile din ADR 0082 §3); reluarea după o eroare
cere Idle sau `Hold:0` (hold-ul trimis de sender la eroare, frânat). Judecățile sunt pure: `refuzStart`, `refuzContinua`,
`refuzReia` (`src/machine/flux.ts`), cu codul nou `fara-idle`. Panoul Mașina, rândul „Pornește” din registru și senderul
extensiilor citesc aceleași funcții: butonul e oprit, cu motivul „Aștept să se oprească mașina”; o extensie primește
`masina:fara-idle`. În flux, un raport proaspăt vine cel mult la un tic (200 ms) după ultimul răspuns, deci omul nu așteaptă.

**2. O oprire stă singură pe linia ei.** La încărcare, o linie cu `M0` / `M1` (și `M00`, `M01`) lângă alte cuvinte se refuză cu
linia ei (`bariera-amestecata`, ca `m6-strain`), din orice sursă; un număr de bloc (`N10`) și comentariile nu contează. Programele
exportate de aici nu scriu așa ceva. Încărcarea ține și **axul la fiecare oprire** (`axPornit`: un `M3` / `M4` neoprit de `M5`
înaintea ei); la o oprire cu axul pornit, bariera are `ax: 'pornit'`: fluxul nu trimite `M5` (programul l-a vrut pornit), iar
jog-ul, palparea și zero-ul Z se refuză (`motivMiscare` → `ax-pornit`), cu textul fazei care o spune. La `M6`, ca până acum:
senderul oprește axul.

**3. Consola, cât lucrarea are un punct de reluare** (pregătită să continue: trimite, suspendat, golire, barieră, terminare),
primește doar citirile (`$G`, `$#`, `$$`, `$I`, `$N` și rapoartele) și, la o oprire cu axul oprit, jog-ul (`$J=`), ca butoanele.
Restul (G-code, `$H`, `$X`, setările) se refuză cu `manual-lucrare` (`refuzConsola`). Procedurile ferestrei (zero-ul, WCS-ul,
palparea) au judecata lor (`motivMiscare`) și trec pe lângă consolă. Fără punct de reluare, consola primește orice, ca înainte.

**4. Oprește și alarma golesc coada.** Oprește trimite doar Ctrl-X, pierde ce era în drum, golește coada și ține comenzile
omului până la banner (`asteaptaBanner`): o comandă scrisă înainte pleacă după el. Un banner neașteptat (controlerul repornit
singur) și o alarmă golesc și ele coada. **În Alarm, citirile pleacă** pe un raport Alarm proaspăt (cum le primește GRBL), iar
`$X` nu mai stă în spatele lor.

**5. Emulatorul** (ADR 0079): un `!` în timpul unui jog îl anulează (ca GRBL 1.1), nu îl ține în Hold.

## Ce nu face

- Nu retrimite starea modală la Reia (auditul o propunea ca a doua cale): cu regula 14 și consola păzită, starea modală de la
  eroare e cea a programului.
- Nu trimite restul unei linii amestecate înaintea opririi: refuzul, cu linia, e mai limpede decât o linie despărțită în două.
- Nu verifică turația raportată la o oprire: axul se deduce din program, ca bariera.

## Probele

`test/unit/sender.garzi.test.ts` (21), pe emulator și pe un transport în care răspundem noi: pornirea refuzată în Jog, Run, Alarm, Hold, Door și după un Idle de dinaintea
răspunsului unui jog; Continuă refuzată cât un jog lung merge, apoi programul întreg cu `M3`; Reia refuzată în `Hold:1`, Run, Jog;
liniile amestecate refuzate, cele curate primite; oprirea străină după `M3` (axul pornit, `M5` netrimis, jog-ul și palparea
refuzate, consola cu `$J=` refuzată, `$G` primită); consola la o barieră și în pauză; Oprește; alarma; citirile în Alarm; jog-ul
anulat de `!`. `test/unit/masina.extensii.test.ts`: senderul extensiilor, cu `fara-idle`. `test/unit/masina.texte.test.ts`: fiecare
cod de refuz are textul lui în ambele limbi. Probele vechi pornesc acum după primul raport, cum o face omul.

## Completarea după recenzie (22.12.2026)

Recenzia Opus 5.5 a feliei (51030645903) a găsit Continuă deschis cât un jog abia trimis nu și-a primit răspunsul: Idle-ul de dinaintea lui rămânea „proaspăt”, iar liniile de după M6 ar fi plecat în spatele jog-ului (`error:9`). La fel între pașii unei palpări. Acum:

- `refuzContinua` cere, ca procedurile din ADR 0082 §3, și nimic în drum și nimic în coadă;
- sesiunea refuză Continuă cât ține o procedură, ca pornirea, cu motivul `procedura`; butonul o arată oprită;
- după Oprește, alarma resetului (`ALARM:3`) nu mai pierde comenzile scrise între Oprește și banner;
- coada recunoaște o citire la fel ca consola, fără spații și comentarii (`$ g`, `$G (x)`);
- după Oprește, Pornește așteaptă bannerul (recenzia Opus 5.6, 51030662210): un raport Idle aflat deja pe drum ar fi lăsat
  programul să plece în resetul controlerului.

Probele: încă patru în `sender.garzi.test.ts` și una în `sender.proceduri.test.ts`, văzute căzând pe codul de dinainte; otrăvurile
B22–B26.

## A doua completare după recenzie (22.12.2026, felia 3.Bn-2)

Recenzia Opus 5.6 a feliei completate (51038105002) a găsit că Oprește nu încheia o procedură oprită între pașii ei. Comanda
care aștepta un Idle proaspăt (căutarea palpării, `G91 G21 G38.2 Z-30.000 F100`, sau un `G10 L20` după un jog) rămânea în
sesiune. Dacă un raport Idle aflat deja pe drum venea înaintea bannerului, sesiunea o punea în coadă, iar bannerul o elibera:
freza cobora după Oprește, cu palparea arătată „întreruptă”. Acum:

- Oprește încheie pe loc procedura în curs, ca „pierdută” (palparea „întreruptă”), cu tot ce aștepta;
- până la bannerul de după Oprește, sesiunea nu pune nimic intern în coadă (comanda amânată, citirea WCS-ului, restaurarea
  de după palpare): ce s-ar pune acum ar pleca singur după el.

Probele: două în `sender.garzi.test.ts`, cu un transport în care răspundem noi și un raport Idle între Oprește și banner (palparea
oprită înaintea căutării, zero-ul oprit după un jog), văzute căzând pe codul de dinainte (pleca `G38.2`, respectiv `G10`); ele cer
și ca procedura să fie încheiată imediat după Oprește, nu abia la banner; proba
cozii la Continuă judecă acum chiar ramura cozii. Otrăvurile B27–B29. Tot din recenzie: butonul Continuă oprit de o procedură
spune motivul ei, nu „aștept să se oprească mașina”. Textul `fara-idle` din planificatorul Easy 3Draw (`REFUZ_MASINA`) îl face
linia atelierului, care ține pachetul extensiei.

## A treia completare după recenzie (22.12.2026, felia 3.Bn-3)

Recenziile lui 3.Bn-2 (Opus 5.5, 51045240798; Opus 5.6, 51045249767) au găsit două lucruri:

- **o procedură pornită între Oprește și banner scăpa de gardă.** Dacă un raport Idle aflat deja pe drum venea înaintea
  bannerului, `motiv()` lăsa un zero, o alegere a WCS-ului sau un jog, iar comanda intra direct în coadă și pleca după banner.
  Un `G10 L20` scria Z0 în controler, deși zero-ul era arătat „pierdut”. Acum, cât sesiunea așteaptă bannerul, raportul de
  dinainte nu se mai citește (`fara-raport`): orice mișcare și orice procedură se refuză până la banner. După banner, G-code-ul
  procedurilor pleacă oricum doar pe un Idle proaspăt; un jog (relativ, cerut de om) poate pleca pe raportul de dinainte, până
  vine primul raport nou (recenziile lui 3.Bn-3, mărunțiș; a cere un raport proaspăt și la jog ar opri jog-ul ținut apăsat după
  fiecare `ok`). Fraza din completarea a doua („până la banner, sesiunea nu pune nimic intern în coadă”) e acum adevărată și
  pe drumul omului;
- **butoanele lucrării nu arătau motivul procedurii.** Cât ține o procedură, fluxul spune mereu `fara-idle`, deci Continuă (și
  Pornește) arăta „aștept să se oprească mașina”. Motivul procedurii se judecă acum întâi (`refuzLucrare`, în `proceduri.ts`),
  la amândouă butoanele: ia locul lui „fără Idle” (din 3.Bo-4, doar al lui; din 3.Bo-5, „fără Idle” acoperă și comanda
  procedurii aflată în drum, completarea a patra).

Probele: două în `sender.garzi.test.ts` (23), văzute căzând pe codul de dinainte; otrăvurile B30, B31.

## A patra completare după recenzie (22.12.2026, felia 3.Bo-5)

Recenzia lui 3.Bo-4 (Opus 5.5, 51054759155) a găsit că `refuzStart` spunea `faza` și cât o comandă era în drum sau în coadă.
Pasul unei proceduri stă în drum până la `ok` (la palpare, `G38.2` stă până la atingere), deci cât cobora palparea Pornește
era oprit fără niciun motiv, iar „aștept capătul procedurii” apărea doar între pași. Acum `faza` înseamnă doar faza (lucrarea
în curs, care se termină singură, ori una oprită sau suspendată, care așteaptă omul); o comandă în drum sau în coadă e o
așteptare, `fara-idle`, ca la `refuzContinua`, iar panoul o înlocuiește cu motivul procedurii (`refuzLucrare`). Pornirea se
refuză exact ca înainte; se schimbă doar codul refuzului. Senderul extensiilor primește la fel `fara-idle` pentru o comandă în
coadă (ADR 0160 §B; documentul `HostApi` spune și cazul acesta).

Proba: una în `sender.garzi.test.ts`, văzută căzând pe codul de dinainte; otrava U38 (lista `3.Bo.py`).
