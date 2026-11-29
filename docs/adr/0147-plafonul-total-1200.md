# ADR 0147: Plafonul total, 1 000 → 1 200 kB

**Starea:** acceptat pe 29.11.2026, de owner („ok, ridica plafonul la 1200 kB si porneste cele patru si poti incepe
4.Proiectele”, în sesiunea principală, la lista cu ce se mai poate porni: patru linii, cu plafonul total hotărât
întâi). Scris pe ramura `unire-2911b`, peste `5ef597ab`. **Schimbă:** plafonul total (ADR 0146, 1 000 kB) din
`scripts/build-determinist.ts`. Plafonul pornirii (125 kB, ADR 0146), ușa (8 kB), bucata aranjamentului ales (8 kB),
`/admin` (200 kB), contul (32 kB) și cele doar online rămân.

## Problema

Pe `main` (după a optzeci și una unire, `47559857`), totalul măsurat e 967,5 / 1 000 kB: rămân 32,5 kB. Pornirea e
112,1 kB, iar cu ușa unui proiect salvat și cu Atelierul ales, 117,9 / 125 kB: rămân 7,1 kB.

De la ADR 0146 (25.11), totalul a crescut cu 86,6 kB în patru zile (880,9 → 967,5). Adunat din rapoartele feliilor:
relieful ~39 kB (modelul în vederea 3D, finisarea, degroșarea, rândul editabil, straturile, litofania, imaginea pe
16 biți, 4000²), frezele ~20 kB (frezele în plus ale rândului, nota bibliotecii, bila și toroidala, profilul desenat,
silueta desenată, valorile pe material), cotele ~18 kB (exportul, DIMENSION, lanțul, desenul din cotă, raportul,
toleranțele, setările în cont), fereastra exportului ~9 kB (auditul: h–s). Pornirea a crescut cu 1,0 kB.

Pe 29.11, owner-ul a pornit patru lucruri deodată: 3D din modele (etapa 20, linie nouă), Relieful 2 (etapa 19, în
linia reliefului), canelurile, teșirea și Raised Round (etapa 16, în linia frezelor) și proiectele cu fișierul `.cvs2`
(linie nouă). O linie nouă a cerut până acum între 10 și 40 kB; niciuna dintre cele patru nu e sigură în 32,5 kB, iar
toate patru nu încap.

## Decizia

- Plafonul total devine **1 200 kB**. Cu 967,5 kB azi rămân 232,5 kB.
- **Plafonul pornirii rămâne 125 kB**, cu toate trei măsurile sub el (pornirea singură, cu ușa, cu ușa și cu
  aranjamentul ales). Cu 117,9 kB azi rămân 7,1 kB: o felie care atinge pornirea își face întâi loc (o bucată mutată la
  cerere) sau cere decizia owner-ului.

O creștere următoare a oricăruia cere iar o decizie scrisă.

Costul, la 750 kbit/s: totalul se descarcă în fundal, la prima instalare, cu progresul în bara de jos (ADR 0097): cel
mult 232,5 kB în plus față de azi, adică ~2,5 s; aplicația merge între timp, iar de la a doua încărcare vine din
precache (ADR 0045). Prima randare nu se schimbă.

**Regulile feliilor nu se schimbă:** ce nu trebuie înaintea primei randări stă într-o bucată la cerere; un calcul greu
stă în workerul lui; o felie își spune în raport cât adaugă la total și la pornire. Locul nou e pentru ce chiar trebuie
acolo, nu o invitație.

## Cifrele (măsurate, gzip 9, `node scripts/build-determinist.ts`)

| | La ADR 0301 (23.11) | La ADR 0146 (25.11) | Acum (`47559857`, 28.11) |
|---|---|---|---|
| Pornirea | 109,4 kB | 111,1 kB | 112,1 kB |
| Pornirea cu ușa și cu Atelierul | 114,2 / 115 kB | 116,4 / 125 kB | 117,9 / 125 kB |
| Totalul JavaScript | 793,6 / 900 kB | 880,9 / 1 000 kB | **967,5 / 1 200 kB** |

## Ce am respins

- **Întâi loc, la fiecare felie:** pentru total, „la cerere” nu ajută, fiindcă totalul numără și bucățile la cerere;
  patru linii s-ar opri pe rând la poartă, cu câte o decizie.
- **Module aduse la prima folosire, în afara precache-ului** (ADR 0191, 5b): aplicația n-ar mai merge întreagă offline
  (ADR 0075); un atelier fără rețea ar descoperi lipsa abia când deschide fereastra. Rămâne o decizie a owner-ului, pe
  module anume. Relieful, vederea 3D și, de acum, modelele 3D ar fi primele: împreună trec de 100 kB, deci la plafonul
  următor pârghia aceasta se pune întâi pe masă, cu cifrele ei.
- **Preact în locul lui React** (~55 kB, ADR 0095) și workerul PWA fără Workbox (~4 kB): pârghii adevărate, dar
  schimbări de fond, cu probele lor; nu se fac pe drum, ca să încapă o felie.
- **Plafonul scos de tot:** poarta ține mărimea la vedere la fiecare unire; fără ea, creșterea de 87 kB în patru zile
  ar fi trecut nevăzută.

## Se redeschide dacă

- totalul trece de 1 200 kB (atunci, întâi modulele în afara precache-ului, cu cifrele lor, apoi decizia owner-ului);
- pornirea cu ușa și cu aranjamentul ales trece de 125 kB (întâi ce se poate muta la cerere);
- prima instalare se simte lentă pe laptopul de atelier (măsurarea din etapa 4, punctul 8, e a owner-ului);
- owner-ul alege una dintre pârghiile mari: plafonul se coboară atunci odată cu ea.
