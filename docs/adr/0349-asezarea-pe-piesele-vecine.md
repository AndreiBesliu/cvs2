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
2. **Vecine sunt piesele altor bucăți, în afară de cele pe care stă deja și de cele în care intră.** Piesele pe care
   bucata stă (contactele „stă pe”, decizia 7 din ADR 0347) sunt deja în locul ei; o piesă în care intră (avertismentul
   „intră în alta”) nu poate opri nimic. *Alternativa:* doar piesele de pe masă.
3. **Atingerea e cea a ciocnirilor: lemn comun de un sfert de milimetru.** Aceeași judecată ca „intră în alta” (`seCiocnesc`),
   căutată în unghi, întâi din grad în grad, apoi prin înjumătățire. Unghiul găsit e cu cel mult ~0,25 / r radiani peste cel
   al atingerii adevărate (r, cât de departe de margine e locul atins): la 20 mm, sub un grad. *Alternativa:* o atingere
   exactă, vârf pe față și față pe vârf (mult mai mult cod pentru o diferență sub un grad).
4. **Oprită pe o vecină, stă doar dacă centrul cade în noul loc; altfel se răstoarnă.** Noul loc e învelitoarea vârfurilor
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
- Bucățile care stau doar pe alte piese nu se apleacă (decizia 5).
- Vecina nu primește greutatea celei sprijinite de ea și nu e judecată din nou din cauza ei.
