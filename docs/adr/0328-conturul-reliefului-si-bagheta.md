# ADR 0328: Conturul vectorial al reliefului, pe un interval de înălțime și din baghetă

**Starea:** acceptat pe 16.12.2026. Rândul 69 din prag („Conturul vectorial al reliefului (pe interval de înălțime); tăiere
după culoare; magic wand”, v1) a trecut la linia 3D la întrebarea grupată a sesiunii principale despre propunerea tăierii:
„Linia 3D, după (Recomandat)”. La întrebările de dinaintea codului, owner-ul a ales recomandările: „E acoperită deja
(Recomandat)” (tăierea după culoare), „Înălțimea apropiată (Recomandat)” (bagheta) și „Netezite, sub o toleranță
(Recomandat)” (căile).

**Continuă:** ADR 0310 (relieful, grila și compusul), ADR 0311 (dalele), ADR 0220 (nucleul trasării: pătratele mergătoare și
curbele), ADR 0325 §6 (analiza reliefului, alături în panou).

## Contextul

Rândul 69 are trei părți:
- **conturul pe un interval de înălțime:** ArtCAM face un vector din marginea reliefului sau dintr-o felie a lui pe Z;
- **tăierea după culoare:** un vector din regiunile de aceeași culoare ale unei imagini;
- **bagheta (magic wand):** un clic alege o zonă și îi face conturul.

Proba propusă în faza 2 (`docs/faza2/arhitectura/propunere-simplitate.md`, etapa 23) e un con cu baza Ø50 și înălțimea 10,
tăiat la înălțimea 2: cercul de Ø40 (50 · (1 − 2/10)), ± 0,3 mm.

## Decizia

1. **Tăierea după culoare e acoperită de trasare, fără cod nou.** O imagine color pusă pe foaie se trasează pe culori
   („Trasează…” din rândul imaginii, ADR 0272 §7, felia 25.8↑b; trasarea pe culori, ADR 0221, felia 25.2↑), cu o piesă pe
   culoare. Rândul din prag o spune, cu commit-urile acelor felii.
2. **Conturul pe un interval.** Celulele compusului (straturile vizibile, ca pe planșă) cu `jos < z ≤ sus`; fără `sus`, tot
   ce e peste `jos`. Cu `jos` = 0, planul zero rămâne afară: e conturul reliefului.
3. **Bagheta.** Un clic pe relief alege zona legată prin laturi de celula apăsată, cu înălțimea la cel mult o toleranță (mm)
   față de a ei. Merge pe un platou, pe fundul unui buzunar, pe o bandă a unei pante.
4. **Căile, netezite sub o toleranță.** Buclele nivelului se fac cu pătratele mergătoare ale trasării (`contururi`), cu
   interpolarea liniară între centrele celulelor; liniile și cubicele, cu `curbeleBuclei` pe treapta „fidel”. Abaterea de la
   buclă se spune, în mm (cel mult 0,22 celule). Un contur care atinge marginea grilei se închide pe ea, nu dincolo.
5. **Unde se calculează.** În workerul reliefului (cererea `contur`), pe compusul decodat. Funcția e pură, în
   `src/jobs/conturRelief.ts`: `src/relief` nu importă trasarea (regula `relief-doar-model-geom`), iar bazinul nu importă
   geometria (`bazinul-fara-interfata`), deci conturul iese ca formă simplă (`ConturGrila`), aceeași cu `Contur`.
6. **Ce iese pe foaie.** O piesă nouă, fără operații, cu toate buclele (exterioarele și golurile), pusă exact peste relief cu
   matricea lui, într-un singur pas de anulare (felia 19.1↑m-2). Rolul se pune apoi din Tăierea, ca pe orice desen.
7. **Fără schemă nouă** și fără nimic care să miște mașina: conturul e un desen; programul se schimbă doar când omul îi dă un rol.

## Feliile

| Felia | Ce face |
|---|---|
| 19.1↑m-1 | Partea pură (`conturRelief`: câmpul intervalului, umplerea baghetei, buclele, curbele, marginea) și cererea `contur` a workerului, cu proba pe hârtie |
| 19.1↑m-2 | „Contur din relief” în panoul Relieful (jos, sus), piesa nouă pe foaie, manualul |
| 19.1↑m-3 | Bagheta: un mod al pânzei, clic pe relief, toleranța în panou |

## Implementarea (19.1↑m-1)

- `src/jobs/conturRelief.ts`:
  - **câmpul intervalului:** min(z − jos, sus − z + p), cu pragul p = 10⁻⁶ mm, deci o celulă e înăuntru exact când
    jos + p ≤ z ≤ sus;
  - **câmpul baghetei:** pe zona legată, t − |z − z₀| + p; o celulă în toleranță, dar nelegată, −t (afară); restul,
    t − |z − z₀|;
  - **buclele:** cu `contururi` din trasare; punctele de dincolo de grilă, aduse pe margine;
  - **curbele:** `curbeleBuclei` cu `TREPTE.fidel`, apoi în mm;
  - **refuzurile:** `interval` (`sus ≤ jos` sau nefinit), `toleranta`, `punct` (în afara grilei), `gol`, `prea-multe`
    (plafonul trasării).
- `src/jobs/calculRelief.ts`: cererea `contur` (`nx`, `ny`, `celula`, straturile, cererea), răspunsul `contur` (contururile,
  abaterea, celulele); refuzul are codul `contur`, iar `detaliu` e codul conturului.
- Probele (`test/unit/conturRelief.test.ts`), pe hârtie, scrise întâi:
  - conul tăiat la 2 dă cercul de rază 20 la cel mult 0,03 mm, de zece ori sub cele 0,3 ale fișei;
  - intervalul [2, 6] dă inelul de razele 10 și 20;
  - un platou lipit de marginea grilei se închide pe ea;
  - planul zero rămâne afară;
  - bagheta pe un platou nu ia platoul de aceeași înălțime de alături;
  - bagheta pe pantă ia banda de razele de pe hârtie;
  - pe un contur ondulat, r(θ) = 15 + 0,3 · sin(24θ), curbele stau la cel mult 0,025 de nivelul adevărat (pe treapta „fidel”,
    ~0,017; pe „neted”, ~0,037: așa a fost prinsă otrava M06, scăpată la prima rulare);
  - refuzurile;
  - în worker, rezultatul e funcția pură pe compusul decodat.

## Implementarea (19.1↑m-2)

- Panoul (`src/app/ConturReliefPanou.tsx`), în secțiunea **Relieful**, după măsura reliefului: **De la** și **Până la** (mm, cu
  virgula sau punctul; **Până la** gol: fără limită de sus), **Fă conturul**; greșeala scrisă (un număr de necitit, „Până la”
  cel mult „De la”) e spusă înaintea calculului. Înălțimile sunt ale compusului (cele din rândul Z al panoului): pe o felie, tot
  ale reliefului întreg, nu ale ferestrei ei.
- Calculul, adus la primul clic (`src/app/reliefConturCalcul.ts`, cu `conturRelief` din `reliefDesenCalcul.ts`): straturile
  vizibile, din browser (un strat din formă lipsă se reface din rețetă); conturul din worker; apoi `formeContur`
  (`src/app/conturReliefForme.ts`, pur): contururile, în milimetrii elementului, duse pe foaie prin matricea lui în lume, cu
  punctele de control ale cubicelor. Abaterea spusă e cea de pe foaie (a grilei înmulțită cu scara reliefului).
- Acțiunea nouă `foaie.contur-relief` („Contur din relief”), cu câmpul `formeNoi` al contextului: aceeași comandă ca „Fă desen
  din cotă” (`comandaDesenCota`), fără cote: o piesă nouă, fără operații, aleasă, într-un pas de anulare. Un relief schimbat
  cât se calculează nu primește conturul de dinainte.
- Probele, scrise întâi: `test/unit/conturRelief.piesa.test.ts` (un pătrat cu o cubică pe un relief rotit cu 90° și mutat la
  (100, 50), pe hârtie; acțiunea prin registru: piesa, fără operații, aleasă, un pas) și `test/e2e/relief.contur.spec.ts`
  (relieful de probă, mutat la (50, 40): conturul de la 2 mm e 32,10 × 32,00 la X 50, Y 40; greșeala scrisă; intervalul fără
  celule; anularea).
- Manualul, în ambele limbi, în capitolul reliefului.

## Implementarea (19.1↑m-3)

- În blocul „Contur din relief”: **Toleranța baghetei** (mm, implicit 0,5) și **Bagheta…**, care trimite evenimentul ferestrei
  `cncvs2-bagheta` (relieful și toleranța). Panoul și editarea nu se importă una pe alta (numele evenimentului stă în amândouă,
  iar proba le compară), deci nimic nu intră în pornire.
- Editarea (`Editare.tsx`) ascultă evenimentul și pornește modul `ModBagheta.tsx`, adus la prima folosire, cu banda lui sus;
  cât ține, editorul e oprit, ca la celelalte moduri ale pânzei. Modul se închide cu Escape, cu **Gata**, la schimbarea foii
  active și când relieful pleacă de pe foaie.
- Clicul stâng pe pânză: punctul de pe foaie, apoi celula de sub el (`celulaDinPunct`, pur: prin inversa matricei
  elementului, ⌊x / c⌋, ⌊y / c⌋; în afara grilei, refuzul „punct”), cererea `bagheta` a workerului și piesa nouă, prin aceeași
  acțiune `foaie.contur-relief`. Modul rămâne, pentru alte zone. Toleranța e pe înălțimile reliefului.
- Probele: `celulaDinPunct` pe hârtie, cu relieful rotit și mutat; numele evenimentului, același în panou și în editare; în
  browser, pe relieful de probă mutat la (50, 40), cu toleranța 1: clicul în afara reliefului e refuzat (iar relieful rămâne ales:
  editorul e oprit), clicul pe jumătatea stângă dă 31,70 × 32,00 la X 50, Y 40, Escape iese.
- Clicul pe jumătatea dreaptă (la înălțimea 0) dă zona ei, 31,70 × 32,00 la X 82,30. Otrăvurile `19.1m-3.py`, 9 / 9: două
  (celula rotunjită, i și j schimbate) au scăpat întâi și au cerut un punct cu fracția peste jumătate și acest clic.
- Manualul, în ambele limbi, în capitolul reliefului.

## Implementarea (19.1↑m-4)

Reparațiile recenziei independente 49858504171 (0,95 $), pe 19.12.

- **Pragul, ca număr float32.** Câmpul stă într-un `Float32Array`, iar 1e-6 scris acolo se rotunjea puțin sub 1e-6: o celulă
  exact la limita de sus a intervalului, sau exact la toleranța baghetei, ieșea afară („De la 2, Până la 5” pe un platou de
  5 mm dădea „gol”, toleranța 0 dădea „gol” pe orice clic). Acum `PRAG = Math.fround(1e-6)`; rotunjirea la float32 e
  monotonă, deci orice valoare ≥ PRAG rămâne ≥ PRAG.
- **Limitele și toleranța, ca float32,** cum stau înălțimile compusului: un platou la 1,1 (în float32, puțin peste 1,1) e
  cuprins de „Până la 1,1”, iar o diferență exact cât toleranța rămâne înăuntru.
- **Câmpul celulelor din zonă, după termenul încălcat de vecine.** Marginea se pune prin interpolarea liniară între centre,
  deci spre o vecină prea joasă câmpul celulei e z − jos, iar spre una prea înaltă, sus − z. Cu min(z − jos, sus − z), un
  platou exact la „sus” își punea marginea spre partea joasă în centrul celulei (cu o jumătate de celulă mai mic decât același
  platou fără „sus”). O celulă fără vecine din afară (doar marginea grilei) ia cel puțin 1, deci conturul se închide pe
  marginea grilei.
- **La baghetă,** spre o vecină din afara toleranței, marginea rămâne unde rampa dintre centre trece de toleranță: cu
  toleranța 0 pe un platou, în centrul ultimei lui celule (o jumătate de celulă înăuntru), cum cere interpolarea liniară.
- Probele întâi, roșii pe codul de dinainte: intervalul oprit exact la platou, înălțimea rotunjită în sus de float32,
  toleranța 0, toleranța exact cât diferența. Otrăvurile `19.1m-4.py`, 7 / 7: pragul lăsat double (Q01) a scăpat întâi și a
  cerut a cincea probă, o treaptă exact la „sus” lângă una mai înaltă (câmpul ei e chiar pragul, iar numărul celulelor o
  vede). Ancorele din `19.1m-1.py`, mutate pe codul nou: 10 / 10.

## Implementarea (19.1↑m-5)

Reparațiile recenziei independente 50480956926 (0,47 $), pe 19.12, după 19.1↑m-4.

- **Toleranța zecimală a baghetei.** Înălțimile compusului stau în float32: platourile de 1,0 și 1,1 diferă acolo cu
  0,100000024, deci toleranța 0,1 (scrisă zecimal, cum o scrie omul) nu le lega, nici cu diferența rotunjită la float32.
  Marja unei celule e acum t − |z − z0| plus max(|z|, |z0|) · 2⁻²³: rotunjirea înălțimilor nu mai mută o celulă peste
  toleranță, iar toleranța 0 ia tot platoul apăsat. (Termenul e între 1 și 2 ulp float32 ale înălțimii celei mai mari,
  cele două rotunjiri adunate, nu o jumătate de ulp, cum scria aici întâi; îndreptat în 19.1↑m-6.) Umplerea cere marja ≥ 0, câmpul
  zonei e marja + PRAG.
- **Marginea grilei, fără `DEPARTE`.** Celula din zonă fără vecine din afară primea câmpul cel puțin 1 (19.1↑m-4), dar o
  celulă din zonă cu marja chiar PRAG, lipită de marginea grilei, tot își închidea conturul în centrul ei: în afara grilei
  câmpul e 0, iar interpolarea dintre PRAG și 0 trece de PRAG chiar în centru. Acum conturul se caută la PRAG / 2, iar
  celulele din afară sunt coborâte la cel mult 0: o celulă din zonă (≥ PRAG) își închide conturul pe marginea grilei
  oricât de mică i-ar fi marja, iar o celulă din afară cu câmpul pozitiv sub PRAG (de pildă 0,6 µm peste „jos”) nu intră în
  contur. Între două celule ale grilei, marginea rămâne unde trece rampa lor de prag. `DEPARTE` a plecat: câmpul unei
  celule fără vecine din afară rămâne marja ei.
- Probele întâi, roșii pe codul de dinainte: bagheta cu toleranța 0,1 între platourile de 1,0 și 1,1 (le ia pe amândouă,
  64 × 32 de celule) și rândul exact la „sus”, lipit de marginea grilei, sub o zonă mai înaltă (banda de la y = 0 la
  centrul lui, 0,05). A treia probă, o celulă cu 0,6 µm peste „jos” care rămâne afară și în contur, a fost scrisă pentru
  coborârea celulelor din afară și a căzut pe codul fără ea. Proba colțurilor din 19.1↑m-4, verde și înainte (potrivirea
  curbelor ascundea tăietura). Otrăvurile `19.1m-5.py`, 5 / 5; din `19.1m-4.py`, Q03, Q05 și Q06 au plecat odată cu codul
  lor, iar Q00 și Q07 au ancorele mutate (4 / 4); din `19.1m-1.py`, M03 mutată (10 / 10).

## Implementarea (19.1↑m-6)

Mărunțișurile recenziei 50491766823 (0,54 $) a lui 19.1↑m-5, care n-a găsit nimic important: termenul marjei numit
corect (1–2 ulp, nu o jumătate; o vecină la un ulp de platoul apăsat intră la toleranța 0, cu efect de ordinul 1e-7 mm),
proba celulei cu 0,6 µm peste „jos” cere acum marginea la x ≈ 3,15 (centrul celulei din afară: câmpul ei e coborât la 0, al celei din zonă e 1, iar conturul se caută la PRAG / 2; explicația îndreptată după recenzia 50497963595),
nu doar între 3,15 și 3,25, iar comentariul rămas fără cod după plecarea lui `DEPARTE` e acum în câmpul intervalului.
Programul și conturul, neschimbate.
