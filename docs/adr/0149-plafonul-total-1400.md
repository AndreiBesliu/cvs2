# ADR 0149: Plafonul total, 1 200 → 1 400 kB

**Starea:** acceptat pe 16.12.2026, de owner („Ridic la 1 400 kB (Recomandat)”, în sesiunea principală, la întrebarea
grupată despre plafon, cu cifrele modulelor care ar putea veni la prima folosire). Scris pe ramura `wip/3.Bj-plafon`,
peste `0abfa33f`. **Schimbă:** plafonul total (ADR 0147, 1 200 kB) din `scripts/build-determinist.ts`. Plafonul pornirii
(125 kB, ADR 0146), ușa (8 kB), bucata aranjamentului ales (8 kB), `/admin` (200 kB), contul (32 kB) și cele doar online
rămân.

## Problema

Pe `main` (după unirea 272, `0abfa33f`), totalul măsurat e 1 197,4 / 1 200 kB: rămân 2,6 kB. Pornirea e 117,1 kB, cu ușa
unui proiect salvat 124,0, iar cu ușa și cu Atelierul 124,4 / 125 kB: rămân 0,6 kB.

De la ADR 0147 (29.11), totalul a crescut cu 229,9 kB în 17 zile (967,5 → 1 197,4): Relieful 2 și litofania, 3D din
modele (importul, câmpul, finisarea și degroșarea, zonele, felierea, formatele vechi, relieful din model), restul etapei
16 și etapa 17 a frezelor (canelurile, teșirea, perna, textura, ghilotina, burghiele, laserul, coliziunea), proiectele în
cont, cotele (ADR 0331–0333), abonamentele și fereastra exportului.

Feliile deja cerute nu mai încap: Setări › Mașina mea (28.9↑b, +1,2 kB, ales de owner tot pe 16.12, „Secțiunea
întreagă”), urechile pe golurile feliilor (21.C↑l) și Ctrl+D cu cotele (ADR 0333 §3) cer, împreună, mai mult decât cei
2,6 kB.

## Decizia

- Plafonul total devine **1 400 kB**. Cu 1 197,4 kB azi rămân 202,6 kB.
- **Plafonul pornirii rămâne 125 kB**, cu toate trei măsurile sub el. Cu 124,4 kB azi rămân 0,6 kB: o felie care atinge
  pornirea își face întâi loc (o bucată mutată la cerere), cum cere owner-ul și la Ctrl+D (ADR 0333, „Da, mutând
  acțiunea”).
- **Totul rămâne în precache**, deci aplicația merge întreagă offline (ADR 0045, ADR 0075).

O creștere următoare a oricăruia cere iar o decizie scrisă.

Costul, la 750 kbit/s: totalul se descarcă în fundal, la prima instalare, cu progresul în bara de jos (ADR 0097): cel mult
202,6 kB în plus față de azi, adică ~2,2 s; aplicația merge între timp, iar de la a doua încărcare vine din precache.
Prima randare nu se schimbă.

**Regulile feliilor nu se schimbă:** ce nu trebuie înaintea primei randări stă într-o bucată la cerere; un calcul greu
stă în workerul lui; o felie își spune în raport cât adaugă la total și la pornire.

## Cifrele (măsurate, gzip 9, bucățile din precache)

| | La ADR 0147 (29.11) | Acum (`0abfa33f`, 16.12) |
|---|---|---|
| Pornirea | 112,1 kB | 117,1 kB |
| Pornirea cu ușa și cu Atelierul | 117,9 / 125 kB | 124,4 / 125 kB |
| Totalul JavaScript | 967,5 / 1 200 kB | **1 197,4 / 1 400 kB** |

Cele mai mari bucăți: workerul CAM 187,3 kB, `index` 114,0, `ExportConectat` 79,4, `Editare` 52,4, calculul importului
41,3, workerul trasării 39,2, panoul imprimantei 36,3, calculul documentului 30,7, „Din desen…” 30,0, workerul modelelor
28,1.

## Ce am respins (pus owner-ului, cu cifrele)

- **Patru funcții la prima folosire, în afara precache-ului:** imprimanta 3D (~66 kB), trasarea din imagine (~39),
  modelele 3D (~28) și extensiile (~20), ~150 kB eliberați. Ar fi mers doar cu rețea la prima deschidere, iar un atelier
  fără rețea ar fi descoperit lipsa abia atunci. Pârghia rămâne, cu cifrele ei, pentru plafonul următor.
- **Doar 1 300 kB:** ar fi ajuns câteva săptămâni, cu întrebarea înapoi mai devreme.
- **Plafonul scos de tot:** poarta ține mărimea la vedere la fiecare unire.

## Se redeschide dacă

- totalul trece de 1 400 kB (atunci, întâi modulele la prima folosire, cu cifrele lor, apoi decizia owner-ului);
- pornirea cu ușa și cu aranjamentul ales trece de 125 kB (întâi ce se poate muta la cerere);
- prima instalare se simte lentă pe laptopul de atelier (măsurarea din etapa 4, punctul 8, e a owner-ului).
