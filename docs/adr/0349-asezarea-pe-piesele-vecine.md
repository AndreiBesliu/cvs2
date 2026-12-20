# ADR 0349: Așezarea pe piesele vecine în verificarea din „Modelul”

**Starea:** propus pe 14.12.2026 de linia atelierului, cu recomandările aplicate în cod, la cuvântul owner-ului „continua cu
felia urmatoare din nota liniei”, spus în sesiunea liniei, cu lista liniei goală: prima dintre cele lăsate deschise, ADR
0347, „Ce nu face (3.Cg-4)”. Felia 3.Cg-6 (ramura `wip/3.Xh-biblioteca-ui`), ultimul număr din intervalul 0340–0349.
Întrebările de mai jos sunt ale owner-ului: le poate întoarce.
**Continuă:** ADR 0347, decizia 8 („se așază: aplecată cu cel mult 15°, stă”), care se uita doar la masă.

## Contextul

Din 3.Cg-4, o bucată de pe masă al cărei centru de greutate iese din locul pe care stă se apleacă peste marginea cea mai
apropiată de centru până atinge masa cu alt vârf; stă dacă se oprește aplecată cu cel mult 15°. Dar se uită doar la masă:
un braț care s-ar opri, după câteva grade, pe un stâlp de alături (o altă bucată) e socotit ca și cum ar trece prin el, deci
„se răstoarnă”, deși la montaj ar sta, strâmb, sprijinit. Avertismentul e fals, iar omul nu are cum să-l facă să tacă decât
mutând piese care sunt bune unde sunt.

## Decizia (cu recomandările aplicate)

1. **O bucată care se apleacă se poate opri și pe o piesă vecină.** La fiecare pas al aplecării (decizia 8 din ADR 0347),
   în afară de unghiul la care atinge masa, se caută și unghiul la care atinge prima dată o piesă a altei bucăți. Dacă o
   atinge întâi pe ea, cu cel mult 15° în total, se oprește acolo. *Alternativa:* doar masa (cum era până la 3.Cg-6).
2. **Vecine sunt piesele altor bucăți, în afară de cele în care intră.** O piesă în care intră (avertismentul „intră în
   alta”) nu poate opri nimic și nu dă loc. Și piesele pe care bucata stă deja (contactele „stă pe”, decizia 7 din ADR
   0347) sunt vecine: contactele de acum rămân în locul ei, dar o altă parte a lor, de sub partea care coboară, o poate
   opri (o piesă în trepte, cu brațul pe stâlpul ei, se oprește pe talpa ei, mai încolo). *Alternativa:* doar piesele de
   pe masă. (Propunerea dintâi le scotea și pe cele pe care stă; otrăvurile au arătat că dădea un „se răstoarnă” fals,
   „Implementarea”, mai jos.)
3. **Atingerea e cea a ciocnirilor: lemn comun de un sfert de milimetru.** Aceeași judecată ca „intră în alta” (`seCiocnesc`),
   căutată în unghi, întâi din grad în grad, apoi prin înjumătățire. Unghiul găsit e cu cel mult ~0,25 / r radiani peste cel
   al atingerii adevărate (r, cât de departe de margine e locul atins): la 20 mm, sub un grad. *Alternativa:* o atingere
   exactă, vârf pe față și față pe vârf (mult mai mult cod pentru o diferență sub un grad).
4. **Oprită pe o vecină, stă doar dacă centrul cade în noul loc; altfel se răstoarnă.** *(Schimbată în 3.Cg-8, ADR 0411:
   altfel se mai apleacă, în jurul noului sprijin.)* Noul loc e învelitoarea vârfurilor
   care ating încă masa, a contactelor „stă pe” și a locurilor în care atinge vecina (văzute de sus). Dacă centrul de greutate
   (aplecat odată cu bucata) cade în el, bucata stă; dacă nu, se răstoarnă, fără să mai caute o a doua aplecare peste o
   margine care nu mai e pe masă. *Alternativa:* aplecarea continuă în jurul noii margini (o axă care nu mai e orizontală;
   o felie a ei, dacă o cere owner-ul).
5. **Doar bucățile de pe masă.** O bucată care stă doar pe alte piese („ar cădea”, ADR 0347, decizia 1) nu se apleacă deloc
   azi, deci nici pe vecine. *Alternativa:* aplecarea și pentru ele, în jurul marginii contactului (o felie a ei).
6. **Niciun text nou.** O bucată sprijinită de o vecină stă, ca una oprită strâmb pe masă (decizia 8 din ADR 0347): fără
   avertisment și fără rând nou; textul de ajutor spune că se poate sprijini și de o piesă vecină. *Alternativa:* un rând
   neutru, „Se sprijină de …”.
7. **Doar avertisment, nimic ținut în model** (ca în ADR 0347, decizia 4).

## Ce nu face

- După ce atinge o vecină, nu se mai apleacă (decizia 4).
- Bucățile care stau doar pe alte piese nu se apleacă (decizia 5). Din 3.Cg-7 (ADR 0410), da.
- Vecina nu primește greutatea celei sprijinite de ea și nu e judecată din nou din cauza ei.
- Aplecarea se face tot în jurul unei margini de la înălțimea mesei (ca în ADR 0347), și când marginea vine dintr-un
  contact „stă pe” mai sus: un stâlp e ocolit puțin mai strâns decât în realitate.

## Implementarea (3.Cg-6)

- **Motorul** (`lego.ts`): `seAsaza` primește vecinele (`vecine`: piesele altor grupuri, fără cele în care intră) și, la
  fiecare pas al aplecării, caută primul unghi, până la masă și cel mult cât mai e până la 15° (din 3.Cg-10, ADR 0413: până
  la unghiul la care înclinarea ajunge chiar la 15°), la care grupul rotit
  atinge una (`atinge`: ciocnirea fiecărei piese a grupului cu vecina, după filtrul cutiilor), din grad în grad, apoi
  prin 14 înjumătățiri. Se uită doar la vecinele din cutia măturată de aplecare (cutia vârfurilor de acum, lărgită cu
  raza față de margine ori unghiul), deci construcțiile gata merg la fel de repede. Rotația de până acum a grupului se
  ține (`Racc`), ca la pașii următori ciocnirea să fie cu grupul aplecat. Oprit pe o vecină, locul nou e al vârfurilor
  de pe masă, al contactelor „stă pe” de la început și al punctelor în care o atinge; stă dacă centrul cade în el.
- **`seCiocnesc`** primește, opțional, `puncte`: fără ele, se oprește la primul pătrat cu lemn comun (ca până acum); cu
  ele, pune mijlocul fiecărui pătrat (în coordonatele primei plase) și spune la capăt dacă a găsit vreunul.
- **Atelierul:** doar textul de ajutor, în ambele limbi („…nu se sprijină pe alt loc, pe masă sau pe o piesă vecină”).
- **Probele:** `trenulet.verificare.vecine.test.ts` (nouă, pe hârtie, cu piesa în L și stâlpi; scrise întâi și văzute
  căzând): sprijinul pe un stâlp, decizia 4 (stâlpul îngust, cu martorul lat), vecina la care ajunge doar aplecată
  (cutia măturată), cu martorul peste 15°, piesele în care intră (nu opresc și nu dau loc), treapta piesei pe care stă,
  vecina cu plasa dusă de transformarea ei, punctele ciocnirii, ținerea de minte. În browser, +1 în
  `trenulet.verificare.spec.ts`: scara din 3.Cg-4, sprijinită pe un stâlp vecin, stă; stâlpul mutat alături, scara se
  răstoarnă; martorul fără stâlp. Construcțiile gata ies cu aceleași verdicte, în același timp.
- **Otrăvurile:** `test/otravuri/3.Cg-6.py`, 14 / 14 (12 în motor, 2 texte de ajutor), plus martorul, scăpat. La prima
  rulare au scăpat șapte, iar două au schimbat codul. **M02** (vecinele fără piesele pe care stă, cum scria decizia 2 la
  început) scăpa fiindcă nicio probă nu avea o piesă în trepte; scrisă proba, a ieșit că regula dădea un „se răstoarnă”
  fals: decizia 2 s-a îndreptat, iar paza a plecat. **M14** (vecinele atinse de la început opresc aplecarea) era
  echivalentă cu excluderea pieselor în care intră: filtrul a plecat din motor, cu otrava. M03, M11 și M12 au fost
  prinse după probe noi (piesa în care intră lângă un stâlp care oprește; punctele ciocnirii; vecina dusă). M07 și M15
  (limita de 15° în căutare) erau echivalente: dincolo de 15°, bucata se răstoarnă oricum, după rotire; limita doar
  scurtează căutarea. Au ieșit din listă.
- Easy 3Draw 18.79.0; aplicația, neschimbată (doar pachetul extensiei).
- **Completat în 3.Cg-7 (ADR 0410):** piesele care stau pe bucată (sarcinile ei, ADR 0348, direct sau prin altele) nu sunt
  vecinele ei: se apleacă odată cu ea. Înainte, o cutie pusă pe partea care urcă o oprea după câteva grade, cu centrul în
  afara locului: un „se răstoarnă” fals, prins de proba din `trenulet.verificare.aplecare.test.ts`.
