# ADR 0250 — Patru aranjamente ale interfeței, la alegerea omului

**Starea:** acceptat pe 10.11.2026 (propus pe 09.11), cu răspunsurile owner-ului: 1a, 2b, 3a, 4a (provizoriu), 5a
(secțiunea „Răspunsurile owner-ului”, la capăt). **Pe 11.11, owner-ul a schimbat 2b:** codul se scrie într-un worktree
nou, pornit după unirea planșelor („Worktree după planșe”), nu pe `main`. Schițele mai cresc până atunci. **Pe 13.11, §6 s-a
completat:** și fereastra Imprimanta urmează aranjamentul („Da, ca Mașina”). **Tot pe 13.11, schițele acoperă toate
ecranele, iar cele 16 idei din ele sunt acceptate** („Da la toate”): 13 intră în feliile 28.x, 3 devin linii separate.
După tura a opta, încă 11 („Da la toate”): 10 în feliile 28.x, una linie separată. După tura a noua, încă 11 („Da la
toate”), toate în feliile 28.x. După tura a zecea, încă 12 („Da la toate”): 11 în feliile 28.x, una linie separată. După
tura a unsprezecea, încă 13 în feliile 28.x („Da la toate”; a 14-a e a adminului, în ADR 0260) (toate, în secțiunile de la
capăt). **Tot pe 13.11, owner-ul a declarat schițele gata** („Da, sunt gata”; codul pornește după unirea planșelor). **Pe 18.11, §7 s-a schimbat:** pe telefon nu mai lucrăm la desen, iar telefonul primește, cu linia Proiectelor, fluxul „proiectele mele → Trimite la mașină” („1”; secțiunea „Schimbarea din 18.11”). Cererea owner-ului, exactă, după schițele celor patru direcții (canvas-ul
<https://claude.ai/artifact/VuzcaEYQsLoTvRBxpnSak2>, 12 ecrane): „imi plac toate, si vreau sa fie la dispozitia userilor”.
**Intră în:** etapa 28 („Cele două interfețe, ghidul de pornire”), adusă în etapa 3, fără mașină (feliile 28.1↑–28.6↑).
**Închide:** rândul de prag „Două interfețe: asistent pas cu pas pentru începători + interfața completă”, dacă răspunsul
la întrebarea 3 e „a”. **Continuă:** felia 2.8a (aranjamentul ca date, `src/ui/aranjament.ts`) și decizia din 13.10 („un
al doilea șablon, clasic […] și interfața personalizabilă”, momentul ales de asistent). **Schimbă:** nimic acceptat.
**Documentul:** neschimbat.

## Problema

- Aplicația are un singur aranjament, `ARANJAMENT_MODERN` (prototipul B, ales pe 13.10). Aranjamentul e deja scris ca date:
  carcasa (`App.tsx`) randează după el meniul global, bara de sus, bara selecției, bara de jos și docurile. Fiecare unealtă
  e id-ul unei acțiuni din registru, deci aranjamentul nu ocolește ușa acțiunilor (PLAN §3.5: barele, meniurile,
  tastatura și asistentul sunt „doar vederi ale aceluiași registru”).
- Schițele din 09.11 arată patru direcții:
  - **A, Insule:** aranjamentul de azi, rafinat;
  - **B, Clasic:** meniuri, panouri andocate, linia de comandă;
  - **C, Atelier:** întunecat, ținte mari, uneltele cu etichete;
  - **D, Pas cu pas:** un rând de pași, de la desen la mașină.

  Fiecare are și ecranele ei pentru Mașina, export, telefon și simulare.
- Ce nu poate exprima `Aranjament` azi:
  - o bară de meniuri (B) și linia de comandă (B);
  - rândul pașilor și panoul pasului (D);
  - ținte mai mari decât 44 px (C);
  - fereastra Mașina așezată altfel decât pe coloane (B, C, D).

  Aranjamentul nu se ține nici după reîncărcare: nu există încă alegere.

## Decizia (propusă)

1. **Patru aranjamente, toate în aplicație**, cu același registru de acțiuni, aceleași taste și aceeași paletă (Ctrl K).
   Nicio acțiune nu există doar într-un aranjament: o probă cere ca fiecare acțiune a registrului să fie la îndemână în
   fiecare (într-o zonă sau în paletă).

   | Id | Numele (ro / en) | Pe scurt |
   | --- | --- | --- |
   | `modern` | Insule / Islands | Implicit. Pânza pe tot ecranul, barele plutesc deasupra ei (azi). |
   | `clasic` | Clasic / Classic | Meniurile Fișier / Editare / Vectori / Trasee / Mașina; bara cu grupuri etichetate; panouri andocate cu file (Proiect, Vectori, Trasee); proprietățile ca grilă; linia de comandă și comutatoarele (Lipire, Grilă, Ghidaje) în bara de stare. |
   | `atelier` | Atelier / Workshop | Pentru tabletă și pentru ecranul de lângă mașină: ținte de 48–64 px, uneltele cu etichete pe două coloane, rolul din butoane mari, adâncimea cu − / +, „Trimite la mașină”. Tema întunecată la prima alegere. |
   | `pasi` | Pas cu pas / Step by step | Rândul pașilor: Desenul → Tăierile → Verificarea → Simularea → Mașina. Fiecare pas are panoul lui; „Continuă” spune ce lipsește. |

   Id-ul `modern` rămâne (probele și CSS-ul îl cer), iar omul vede doar numele.
2. **Tipul `Aranjament` crește, cu probe:**
   - zone noi: `meniuri` (B), `comanda` (B), `pasi` (D);
   - `densitate`: `normala` (36 px, 44 pe ecrane tactile, ca azi) sau `mare` (48 px, 56 pe tactil);
   - felul ferestrei Mașina: `coloane` (azi), `clasic`, `atelier` sau `ghidat`.

   `verificaAranjament` judecă și zonele noi. Carcasa rămâne una singură: un aranjament nou e alt obiect, nu altă carcasă
   (regula din `aranjament.ts`).
3. **Alegerea** se face din trei locuri:
   - meniul contului, rândul **Aspectul…**, lângă Manual, ca ajutorul (ADR 0120);
   - paleta (Ctrl K), la „Aspectul interfeței”;
   - o singură dată, la prima pornire (întrebarea 4).

   Fereastra arată cele patru aranjamente, cu o miniatură și un rând de descriere. Alegerea se aplică pe loc, fără
   reîncărcare, iar Renunță (sau Escape) o pune la loc pe cea dinainte.
4. **Alegerea se ține pe dispozitiv**, ca tema: `localStorage`, cheia `cncvs2.aranjament`, `v: 1`. Tableta din atelier și
   calculatorul din birou vor de obicei aranjamente diferite.
   - Se citește înaintea primei randări, deci aranjamentul nu se schimbă pe ecran după pornire.
   - O valoare necunoscută sau stricată dă Insule.
   - Ținerea în cont (aranjamentul implicit pe un dispozitiv nou) e o felie a ei, mai târziu.
5. **Tema și densitatea rămân alegeri separate**, valabile cu orice aranjament:
   - Atelier pornește întunecat și cu ținte mari, dar tema se schimbă ca azi;
   - „Butoane mari” se poate alege și în Insule, Clasic sau Pas cu pas.
6. **Fereastra Mașina urmează aranjamentul:**
   - Insule: cele trei coloane de azi (ADR 0132 §4);
   - Clasic: bara de comenzi, cu tastele, și programul linie cu linie, cu linia de acum marcată;
   - Atelier: cifrele mari, butoanele de mișcare de 72 px, Zero lângă fiecare axă;
   - Pas cu pas: pasul 5, cu lista de dinainte de pornire (punctul 8).

   Conexiunea, starea, codul controlerului, poziționarea, programul și consola sunt aceleași module în toate; se schimbă
   doar așezarea.
7. **Pe telefon (sub 48 rem)** (schimbat pe 18.11, secțiunea „Schimbarea din 18.11: telefonul încarcă și trimite”):
   - pe telefon, omul nu desenează: încarcă un proiect gata făcut (salvat sau urcat în cont) și îl trimite la mașină.
     Fluxul lui („proiectele mele → Trimite la mașină”) e o felie a liniei Proiectelor, după ce proiectele ajung în
     cont;
   - ce merge azi pe telefon rămâne și nu se strică (probele de la 390 și 320 px păzesc asta), dar feliile 28.x nu mai
     aduc așezări de desen pentru telefon; planșele de telefon de pe canvas rămân referință, nu țintă;
   - Clasic trece pe aranjamentul de telefon al Insulelor, ca până acum: o bară de meniuri nu încape la 390 px, iar omul
     o vede scris în fereastra Aspectul.
8. **Funcțiile din schițe care nu țin de aranjament** intră în coada etapelor lor, valabile în toate aranjamentele, nu în
   această linie:
   - **Schimbarea sculei ghidată la M6** (schița C): ridică Z, schimbă freza, palpează, reia. Fereastra Mașina, etapa 13.
   - **Lista de dinainte de pornire** (schița D), cu rânduri adăugate de om („Aspiratorul pornit”) și „Pornește” deschis
     abia după ea. Fereastra Mașina, etapa 13. Aici, Pas cu pas o folosește întâi.
   - **Planșa colorată pe roluri și piesele „Fără rol”, cu sugestia rolului** (schița D). Pas cu pas le cere (pasul
     Tăierile), deci vin în 28.4↑; în celelalte aranjamente, ca opțiune de vedere.
   - **Traseul parcurs în timp real și corecțiile** de avans și turație (schițele A, B, C). Deja în etapa 13 (ADR 0132,
     „mai târziu”).
   - **Telefonul ca telecomandă** prin WiFi (schița C). Cere întâi răspunsul dacă podul ESP3D primește a doua legătură cât e
     legat calculatorul; e o linie a ei, după cercetare.

## Feliile

| Felia | Ce aduce |
| --- | --- |
| 28.1↑ | Alegerea și ținerea: fereastra Aspectul (meniul contului, paleta), `cncvs2.aranjament` citit înaintea primei randări, densitatea, tipul extins cu probe; **Atelier** pe Proiectare (uneltele cu etichete, rolul din butoane mari, − / + la adâncime și pas, „Trimite la mașină”). |
| 28.2↑ | **Clasic**: bara de meniuri (din registru, pe categorii), bara cu grupuri etichetate, panourile andocate cu file, grila proprietăților, bara de stare cu comutatoare. |
| 28.3↑ | Linia de comandă a Clasicului: o acțiune a registrului după nume, cu argumentele ei simple („offset 3”); Enter aplică, Escape renunță, istoricul pe săgeți. |
| 28.4↑ | **Pas cu pas**: rândul pașilor, panoul fiecărui pas (Desenul = uneltele; Tăierile = piesele fără rol, apoi rolurile, cu planșa colorată pe roluri; Verificarea = verificarea vectorilor; Simularea = vederea 3D; Mașina = pasul 5), „Continuă” cu motivul când lipsește ceva. |
| 28.5↑ | **Insule** rafinat după schița A: bara selecției cu „Rolul…”, cipul traseului cu Animează, zoomul pe pânză, arborele proiectului cu operațiile pe piese; pe telefon, doar ce merge azi rămâne (punctul 7, schimbat pe 18.11). |
| 28.6↑ | Ferestrele Mașina și Imprimanta după aranjament (punctul 6 și completarea din 13.11), cu lista de dinainte de pornire în Pas cu pas. |
| 28.7↑ | Prima pornire (dacă răspunsul la întrebarea 4 e „a”): alegerea aranjamentului o dată, ca primul pas al ghidului de pornire (rândul de prag „Ghid la prima pornire”). |

Fiecare felie se încheie cu ceva de încercat pe un canal al instanței de test (`aranjamente`).

## Probele

- `verificaAranjament` pe fiecare aranjament. Fiecare acțiune a registrului e la îndemână în fiecare aranjament (o zonă sau
  paleta). Un aranjament cu o problemă cade în proba unitară, nu în fața omului.
- Ținerea:
  - alegerea supraviețuiește reîncărcării;
  - o valoare stricată dă Insule;
  - nimic nu se mișcă pe ecran între prima randare și cea de după încărcare (captura la `DOMContentLoaded` și după, aceeași
    zonă).
- Bara de sus și bara de meniuri încap la 1280 px cu un font lat (Verdana aici, DejaVu Sans pe Linux), în română și în
  engleză (regula din 09.11, `ancore.spec.ts`).
- Fiecare aranjament se probează:
  - la 390, 360 și 320 px;
  - în tema deschisă și în cea întunecată, cu contrastul textului derivat (nu scris de mână);
  - cu țintele lovite (`elementFromPoint` în centrul fiecărui buton al densității mari).
- Manualul are un capitol pentru fiecare aranjament și pentru fereastra Aspectul, în ambele limbi (`%% acopera:`), altfel
  `manual.test.ts` cade.
- Testul pas cu pas din aplicație (`?test`) primește pașii schimbării aranjamentului.

## Mărimea

- **Pornirea:** citirea alegerii și densitatea, ~1–1,5 kB (azi 101,9, cu ușa 105,6 / 110 kB). Aranjamentul implicit rămâne
  în pornire.
- **Restul:** fiecare alt aranjament vine ca bucată la cerere, cu CSS-ul lui, în precache (merge offline). Când e ales, vine
  înaintea primei randări, ca dicționarul limbii (ADR 0095). Estimarea pe total:
  - Atelier ~6 kB, Clasic ~15 kB (cu linia de comandă), Pas cu pas ~12 kB, fereastra Mașina ~8 kB;
  - deci **~40 kB pe total**.
- **Totalul ajunge la plafon:** azi 582,5 / 700. Cu cele trei linii care așteaptă unirea (tăierea +19,4, planșele +18,9,
  imprimanta +32,6) ar fi ~653, iar cu această linie ~693 / 700. Unirea care trece de plafon cere decizia scrisă (ADR 0144),
  măsurată atunci.

## Întrebările (doar ce se exclude), cu recomandarea în față

1. **Fonturile.**
   - **a (recomandat):** fontul sistemului în toate aranjamentele, ca azi. Nimic în plus pe total, CSP-ul neschimbat.
   - **b:** fontul din schiță pentru fiecare (IBM Plex, Inter, Space Grotesk, Manrope), inclus în aplicație. ~150–200 kB pe
     total, deci un plafon nou.
   - **c:** un singur font pentru toate, inclus. ~40–50 kB.
2. **Unde se lucrează.**
   - **a (recomandat):** un worktree nou, `aranjamente`:
     - ramura `wip/28.1-aranjamente`, în `C:\Users\besli\cncvs2-lucru\aranjamente`;
     - e2e pe 4182 și pe rețeaua de loopback `127.0.9`;
     - ADR-urile 0250–0259, canalul `aranjamente`.

     `App.tsx` și `stil.css` sunt atinse de toate liniile, iar `main` așteaptă trei uniri.
   - **b:** pe `main`, după unirile care așteaptă.
3. **Pas cu pas e asistentul pentru începători din prag?**
   - **a (recomandat):** da. Închide rândul „Două interfețe” (cu Clasicul sau Insulele ca „interfața completă”), iar proba
     etapei 28 („un job făcut doar prin asistent”) se face în el.
   - **b:** nu. Rămâne un aranjament, iar asistentul se face separat, în etapa 28.
4. **Prima pornire.**
   - **a (recomandat):** la prima pornire pe un dispozitiv, omul alege aranjamentul o dată (Insule e preselectat). E primul
     pas al ghidului de pornire.
   - **b:** fără. Insule până când omul îl schimbă din meniu.
5. **Ordinea feliilor.**
   - **a (recomandat):** cum e în tabel: Atelier (cel mai ieftin și se vede imediat), Clasic, linia de comandă, Pas cu pas,
     Insule rafinat, Mașina, prima pornire.
   - **b:** altă ordine, spusă de owner.

## Răspunsurile owner-ului

Pe 10.11.2026, exact: „1a, 2 b e mai bine, pentru ca pot aparea si alte diferente, si deci propun sa facem asta dupa ce
mai dezvoltam design-urile inca putin, 3 a, 4 a, dar poate il schimbam mai tarziu, 5, a”.

1. **a, fontul sistemului** în toate aranjamentele. Fonturile din schițele din 09.11 (IBM Plex, Inter, Space Grotesk,
   Manrope) rămân doar ale schițelor; schițele noi folosesc fontul sistemului, ca aplicația.
2. **b, pe `main`**, nu într-un worktree. Feliile pornesc după două lucruri:
   - unirile care așteaptă (planșele);
   - încă o tură de schițe, fiindcă „pot aparea si alte diferente”.

   Worktree-ul `aranjamente`, portul 4182 și rețeaua `127.0.9` nu se mai folosesc. Rămân ale liniei:
   - ADR-urile 0250–0259;
   - canalul `aranjamente` al instanței de test, pentru ce nu trebuie să ajungă pe adresa principală.
3. **a, Pas cu pas e asistentul pentru începători din prag.** Linia închide rândul „Două interfețe”, iar proba etapei 28
   („un job făcut doar prin asistent”) se face în Pas cu pas.
4. **a, alegerea la prima pornire** (felia 28.7↑), **provizoriu** („poate il schimbam mai tarziu”). Dacă owner-ul o
   schimbă, felia se scoate sau se mută, fără alt efect: alegerea din meniul contului și din paletă rămâne.
5. **a, ordinea din tabel:** Atelier, Clasic, linia de comandă, Pas cu pas, Insule rafinat, Mașina, prima pornire.

**Mărimea, la acceptare:** după unirea tăierii și a imprimantei (09.11), totalul e 654,4 / 700 kB. Cu planșele (~+19) și
cu această linie (~+40), ar ajunge la ~713, deci peste plafon. Prima felie care trece de el cere decizia scrisă
(ADR 0144), cu mărimile măsurate atunci.

## Schimbarea din 11.11: worktree după planșe

Pe 11.11.2026, sesiunea principală, care face unirile în checkout-ul comun, a semnalat riscul: două sesiuni care scriu în
același loc se pot ciocni. Ea a recomandat un worktree, ca la celelalte linii. Owner-ul a ales: „Worktree după planșe”.
Asta înlocuiește punctul 2 de mai sus. Rămâne ce cerea 2b: codul vine după unirile care așteaptă și după încă o tură de
schițe.

- **Când:** după unirea planșelor în `main`, din `main`-ul de atunci.
- **Unde:**
  - worktree-ul `aranjamente`, în `C:\Users\besli\cncvs2-lucru\aranjamente`, pe ramura `wip/28.1-aranjamente`;
  - e2e pe 4182 și pe rețeaua de loopback `127.0.9` (libere pe 11.11);
  - ADR-urile 0250–0259, canalul `aranjamente` al instanței de test.
- **Unirea în `main`** o face sesiunea principală, la cuvântul owner-ului, ca la celelalte linii.

Tot pe 11.11 (CLAUDE.md, „Decizii luate”): designul acestei linii e direcția („o sa mergem pe design-ul creat acolo”).
Locul lui Importă, Exportă vectorii și Exportă G-code îl stabilesc aranjamentele; mutarea lor lângă fila Imprimanta, din linia
tăierii, nu se mai unește. Bara de sus a fiecărui aranjament se probează la 1280 px cu fontul lat (`test/e2e/ancore.spec.ts`
sau o probă a lui).

## Completarea din 13.11: Imprimanta urmează aranjamentul, ca Mașina

Pe 13.11.2026, la schița ferestrei Imprimanta în Insule, owner-ul a fost întrebat: „Fereastra Imprimanta urmează și ea
aranjamentul, ca Mașina?”. A răspuns „Da, ca Mașina”. §6 se completează astfel:

- **Regula e aceeași ca la Mașina:** se schimbă doar așezarea. Modulele imprimantei rămân aceleași în toate aranjamentele
  (`src/machine/imprimanta/`, ADR 0190–0194): legătura, starea, temperaturile doar citite, placa cu anularea unei piese,
  pauza din fișier, fișierele și trimiterea lor, „Din desen…” și jurnalul.
- **Așezarea, pe aranjament:**
  - **Insule:** trei coloane: imprimanta (legătura, temperaturile, ventilatoarele și lumina), placa cu progresul și
    butoanele, fișierele. Schița e pe canvas, „A · Imprimanta”.
  - **Clasic:** bara de comenzi, cu tastele, și fișierele ca tabel, ca fereastra Mașina a Clasicului.
  - **Atelier:** butoane mari, temperaturile cu cifre mari, Pauză și Oprește la un deget.
  - **Pas cu pas:** confirmarea de dinainte de pornire („Patul e gol”) e o listă, ca la pasul 5 al mașinii.
- **Felia:** intră în 28.6↑, „fereastra Mașina după aranjament”, care devine „ferestrele Mașina și Imprimanta după
  aranjament”. Dacă felia iese prea mare, Imprimanta se desparte într-o felie a ei, imediat după.

## Completarea din 13.11: ideile din schițe, acceptate

Pe 13.11.2026 schițele au ajuns să acopere toate ecranele, fiecare în cele patru aranjamente (tabla „Harta schițelor” de pe
canvas). Owner-ul a fost întrebat apoi: „Accepți recomandările la cele 16 idei de pe Harta schițelor?”. A răspuns „Da la
toate”.

**În feliile liniei (recomandarea „da”):**

| Ideea | Felia |
| --- | --- |
| Shift + F10 și tasta Meniu deschid meniul de context pe selecție, în toate aranjamentele | 28.1↑ |
| Poza planșei bifată din start la raportare, în Atelier | 28.1↑ |
| „Ce fac?” lângă „Salvarea n-a mers”: capitolul din manual | 28.1↑ (zona stărilor) |
| Straturile ascunse sau blocate doar pe ecran, în panourile Clasicului | 28.2↑ |
| Meniul Extensii (în bara de meniuri a Clasicului, între Mașina și Ajutor), cu „Trimite selecția la …” | 28.2↑ |
| Filele foilor sub planșă, în Clasic | 28.2↑, după unirea planșelor |
| Comanda „extensie” / „ext” | 28.3↑ |
| Linia de comandă pe tabletă doar cu o tastatură legată | 28.3↑ |
| „?” pe fiecare pas, cu manualul alături; cardul „Unelte din extensii” în pasul 1; plăcile recente ca variante la foaia nouă | 28.4↑ |
| Alegerea controlerului la pasul 5 fără mașină legată; bifa filamentului la imprimantă | 28.6↑ |
| Turul de trei opriri după alegerea aranjamentului (Pas cu pas n-are tur; Manual › „Turul interfeței” îl reia) | 28.7↑ |
| Placa de probă în proiectul gol: un desen gata, dus prin cei cinci pași până la G-code | 28.7↑ (intrarea), 28.4↑ (pașii) |
| Regulile de strângere la 1024 px (tabla „La 1024 × 768”) | fiecare felie, pentru aranjamentul ei, cu proba la 1024 px cu fontul lat, ca bara de sus la 1280 |

**Două butoane din stări au nevoie de altceva întâi.** „Salvează ca fișier…” vine cu fișierul `.cvs2` (linia proiectelor,
mai jos). „Scrie aici” cere ca fila care doar citește să poată lua scrierea de la cealaltă. E o schimbare a depozitului cu
un singur scriitor (felia 1.7), cu proba ei, deci o felie mică a depozitului, nu a aranjamentelor.

**Linii separate (recomandarea „separat”),** fiecare cu ADR-ul și întrebările ei, la cuvântul owner-ului:

- **Simularea ca vedere unică:** harta adâncimilor (ADR 0047), relieful 3D (ADR 0057) și animația traseului (ADR 0099)
  într-un singur loc, cu momentul împărțit pe operații și operațiile ascunse la cerere. În aranjamente intră doar locul ei
  (tabla „Simularea”).
- **Mai multe proiecte, fișierul `.cvs2`, lista versiunilor:** azi browserul ține un proiect, cu ultimele 20 de versiuni.
  Lista proiectelor, deschiderea unei versiuni ca proiect nou și fișierul ca document al proiectului sunt o linie a
  depozitului.
- **Clipboardul** (Taie, Copiază, Lipește), cerut de meniurile Clasicului: o funcție a editării, valabilă în toate
  aranjamentele.

Mărimea fiecărei idei intră în ținta feliei ei (secțiunea „Mărimea”).

### Ideile turei a opta, acceptate tot pe 13.11

După tura a opta (tablele Conectarea mașinii, Proiectul gol, Textul și Tastatura), owner-ul a fost întrebat: „Accepți
recomandările la ideile noi 17–27?”. A răspuns „Da la toate”.

| Ideea | Felia |
| --- | --- |
| Plăcile mari ale Atelierului în proiectul gol, cu „Am deja G-code” (deschide Mașina, cu „Fișier…”) | 28.1↑ |
| Plăcile fonturilor și tastatura tabletei, în Atelier | 28.1↑ |
| F6 trece prin zonele aranjamentului, Shift + F6 înapoi; ordinea stă în tipul `Aranjament`, cu o probă care le parcurge pe toate | 28.1↑ |
| Pagina de start a Clasicului, ca filă de document, închisă singură la primul desen | 28.2↑ |
| Textul în grila proprietăților, pe grupuri (Textul, Forma literelor, Așezarea); Alt cu literele meniurilor și F10 | 28.2↑ |
| Comanda „conecteaza <nume>” | 28.3↑ |
| Fontul ales după scop în Pas cu pas („simplu”, „cu serife”, „pentru gravură pe linie”); Ctrl + Enter apasă „Continuă” | 28.4↑ |
| Cardul „Foaia e goală” pe planșă, cu cele trei începuturi, plecat la primul gest | 28.5↑ |
| Opțiunile rare ale textului, pliate sub „Mai mult”, în Insule | 28.5↑ |
| Conectarea după aranjament: dialogul Clasicului, cardurile Atelierului, „Leagă mașina” la începutul pasului 5, cu avertismentul WiFi înainte de „Conectează” | 28.6↑ |

**Linie separată:** editarea textului direct pe planșă, cu dublu clic. Ține de unealta Text, deci de toate aranjamentele.

### Ideile turei a noua, acceptate tot pe 13.11

După tura a noua (tablele Acțiunile pe forme, Traseul și animația, Mesajele și confirmările, În engleză), owner-ul a fost
întrebat: „Accepți recomandările la ideile noi 28–38?”. A răspuns „Da la toate”.

| Ideea | Felia |
| --- | --- |
| Bara selecției a Atelierului, cu acțiunile pe forme ca butoane de 60 px; offsetul cu − / + | 28.1↑ |
| Comenzile animației de 72 px, cu operația și freza scrise sub timp, în Atelier | 28.1↑ |
| O zonă „mesaj” în tipul `Aranjament`: toate uneltele scriu acolo rezultatul lor, cu „Anulează” (Ctrl Z) lângă mesaj | 28.1↑ |
| Confirmarea ieșirii din foaie pe tot ecranul, cu bifa de 36 px, în Atelier | 28.1↑ |
| Meniul Vectori cu submeniurile Aliniere, Copiere, Booleanul; Offset… și Taie… ca dialoguri; comanda „offset 10 ext” | 28.2↑ (comanda: 28.3↑) |
| Animația ca panou andocat jos, cu banda operațiilor; timpul jobului în bara de stare | 28.2↑ |
| Confirmările ca dialog clasic, cu Renunță ca buton implicit | 28.2↑ |
| Cardul „Formele alese” în pasul 1, cu acțiunile grupate după scop și o propoziție | 28.4↑ |
| În pasul 2, lista operațiilor cu timpul fiecăreia și traseul operației alese | 28.4↑ |
| Numele pașilor în engleză: Drawing, Cutting, Checking, Simulation, Machine | 28.4↑ |
| Panoul animației plutește între insule, fără să acopere proprietățile | 28.5↑ |
| Bara fiecărui aranjament probată în ambele limbi, cu fontul lat (Verdana / DejaVu Sans) | fiecare felie |

Zona „mesaj” schimbă unde scriu uneltele, nu ce scriu: textele mesajelor rămân aceleași.

### Ideile turei a zecea, acceptate tot pe 13.11

După tura a zecea (tablele Transformarea și ancora, Nodurile și Pen-ul, Navigarea și ajutoarele de desen, Fonturile),
owner-ul a fost întrebat: „Accepți recomandările la ideile noi 39–50?”. A răspuns „Da la toate”.

| Ideea | Felia |
| --- | --- |
| Mânerele transformării de 16 px, cu ținta de atingere de 44 px; selectorul ancorei cu celule de 56 px; comutatorul „Proporțional” în locul lui Shift, în Atelier | 28.1↑ |
| Bara nodului cu butoane de 56 px (tipul, Desparte, Scoate nodul); nod nou cu apăsare lungă pe o latură, în Atelier | 28.1↑ |
| Zoomul de 64 px, comutatoarele Lipire, Grilă, Ghidajele de 56 px și gesturile cu două degete, în Atelier | 28.1↑ |
| Transformarea în Clasic: lățimea, înălțimea, lacătul proporțiilor și rotirea scrise în bara de context; ancora și înclinarea în fila Unealta | 28.2↑ |
| X / Y ale nodului și ale mânerelor în grila proprietăților; „Scoate nodul” ca buton, în Clasic | 28.2↑ |
| Lipire, Grilă, Ghidaje ca comutatoare în bara de stare, cu pasul grilei și zoomul ca listă, în Clasic | 28.2↑ |
| Comenzile „roteste 15”, „pen” (cu puncte scrise X,Y) și „zoom” („zoom toata”, „zoom 200”, „zoom +”) | 28.3↑ |
| Cardul „Mărimea și locul”, cu ancora explicată într-o propoziție, în Pas cu pas | 28.4↑ |
| Noduri și Pen grupate ca „forme libere”, cu tipurile Colț și Curbă, în Pas cu pas | 28.4↑ |
| Doar Lipirea la vedere; grila, ghidajele și riglele sub „Mai multe”, în Pas cu pas | 28.4↑ |
| Insula zoomului în colțul planșei, cu − și +, în Insule | 28.5↑ |
| Fereastra Fonturi după aranjament: dialogul clasic (28.2↑), plăcile (28.1↑), „De unde vine fontul” (28.4↑); bifa „Doar cu diacriticele românești” implicită în română (28.1↑, pentru toate) | 28.1↑–28.4↑ |

**Linie separată:** textul de probă din fereastra Fonturi ia textul omului (textul ales pe planșă), nu o frază fixă. Ține de
fereastră, deci de toate aranjamentele.

**Ce nu există azi** și intră prin aceste felii: câmpul de rotire scris (azi rotirea se face din mâner), butoanele − / + de
pe pânză (azi zoomul e cu rotița, iar bara de jos are „Zoom N %” și „Arată toată foaia”).

### Ideile turei a unsprezecea, acceptate tot pe 13.11

După tura a unsprezecea (tablele Exportă vectori…, Verifică vectorii, Tăierea și rolurile mele, „Din desen…” al
imprimantei), owner-ul a fost întrebat: „Accepți recomandările la ideile noi 63–76?”. A răspuns „Da la toate”. Ideea 76
ține de admin și stă în ADR 0260.

| Ideea | Felia |
| --- | --- |
| Plăcile formatelor la Exportă vectori, cu conturul foii ca comutator, în Atelier | 28.1↑ |
| Problemele verificării ca carduri cu „Arată”, reparațiile de 64 px, în Atelier | 28.1↑ |
| Rolurile mele ca plăci și adâncimea cu − / +, în Atelier | 28.1↑ |
| Dialogul Exportă vectori al Clasicului (numele, formatul, straturile); formatul ales ultima dată, ținut în browser | 28.2↑ |
| Verificarea ca panou andocat jos, cu problemele în tabel și dublu clic spre locul lor | 28.2↑ |
| Panoul andocat „Rolurile mele” | 28.2↑ |
| Comenzile „exportvectori dxf” și „rol "Buzunar ușă"” (rolul după nume) | 28.3↑ |
| „Alte fișiere: desenul, fără tăieri” în pasul 5 | 28.4↑ |
| Rolurile pe înțeles („Decupat pe contur”, „Scobit înăuntru”, „Gravat în V”, „Găuri”), rolurile tale ca butoane, restul sub „Alt rol…” | 28.4↑ |
| Exportă vectori sub iconița din capul ferestrei, cu lista straturilor înainte de export | 28.5↑ |
| Verificarea vectorilor ca insulă la dreapta, deschisă cât repari | 28.5↑ |
| „Din desen…” după aranjament: dialogul cu file (Clasic), plăcile pentru material și calitate (Atelier), pasul 1 al imprimantei „Ce imprimi?” (Pas cu pas) | 28.6↑ |

## Schițele, încheiate pe 13.11

Pe 13.11.2026, după a unsprezecea tură, owner-ul a fost întrebat: „Declari schițele gata, ca să pornim codul aranjamentelor
după planșe?”. A răspuns „Da, sunt gata”.

- **Canvas-ul** (<https://claude.ai/artifact/VuzcaEYQsLoTvRBxpnSak2>) e referința feliilor 28.1↑–28.7↑:
  - rândurile A–D: cele patru aranjamente;
  - rândurile E și F: ce e comun tuturor;
  - tabla „Harta schițelor”: fiecare ecran în fiecare aranjament și cele 76 de idei hotărâte;
  - rândul G e al adminului (ADR 0260).
- **Ce mai trebuie înaintea codului:** doar unirea planșelor în `main` (decizia din 11.11, „Worktree după planșe”). La
  13.11, seara, ramura `wip/11.1-plansele` avea 11.5↑ gata și 46 de commit-uri neunite. Unirea o face sesiunea
  principală, la cuvântul owner-ului.
- **Apoi:** worktree-ul `aranjamente` (`wip/28.1-aranjamente`, `C:\Users\besli\cncvs2-lucru\aranjamente`, e2e pe 4182 și
  `127.0.9`), din `main`-ul cu planșele, cu felia 28.1↑ întâi (Atelier, alegerea și ținerea). O schimbare de design de
  acum încolo trece întâi pe canvas, apoi în ADR.

## Schimbarea din 18.11: telefonul încarcă și trimite

În timpul feliei 28.1↑d, owner-ul a scris, exact: „ca idee, ma gandesc ca pe telefon userii nu vor crea fisiere pentru
executie si doar vor incarca modele deja create, salvate sau uploaded in cont si le vor trimite catre o masina pentru
executie. asa ca nu cred ca este nevoie sa ne concentram design complet pentru mobile”. La întrebarea „hotărăsc acum (§7
schimbat) sau doar scad prioritatea telefonului?”, cu prima variantă recomandată, a răspuns „1”.

- **Ce se schimbă:** §7 (mai sus) și rândul 28.5↑. Feliile 28.x nu mai aduc așezări de desen pentru telefon; ce merge
  azi pe telefon (Insule, Atelier cu uneltele într-un rând jos, Clasic pe aranjamentul Insulelor) rămâne și e păzit de
  probele de la 390 și 320 px.
- **Fluxul telefonului:** lista proiectelor din cont, alegerea unuia, „Trimite la mașină” (acțiunea `export.trimite`,
  din 28.1↑d). E o felie a liniei Proiectelor (proiectele multiple, `.cvs2` ca document; încă fără ADR), fiindcă cere
  proiectele în cont: azi aplicația ține doar ultimele 20 de versiuni locale, în browser, fără listă.
- **Ce există deja și nu e același lucru:** primirea lucrărilor (ADR 0126, `#primeste-lucrare`) aduce programe de la
  altă aplicație deschisă alături, nu din cont; telefonul ca telecomandă (§8) rămâne o linie a ei, după cercetare.

## Implementarea

- **28.1↑a, 16.11: alegerea și densitatea, citite înaintea primei randări** (worktree-ul `aranjamente`, ramura
  `wip/28.1-aranjamente`):
  - `src/ui/alegereAranjament.ts` citește cheia `cncvs2.aranjament`, ca JSON `{ v: 1, aranjament, densitate }`.
  - Fiecare câmp se judecă singur și doar ca proprietate proprie (`Object.hasOwn`).
  - O valoare stricată sau altă versiune dă Insule cu densitatea normală.
  - Un aranjament pe care build-ul nu-l are încă dă Insule, iar alegerea ținută rămâne: citirea nu scrie.
  - `main.tsx` pune `data-aranjament` și `data-densitate` pe `<html>`, lângă temă, înaintea primei randări. Tot acolo îi dă
    lui `App` aranjamentul din `ARANJAMENTE` (`aranjament.ts`). Deocamdată acolo stau doar Insulele, iar fiecare felie 28.x
    adaugă unul.
  - Densitatea mare: `--tinta` 48 px, 56 la atingere (`stil.css`).
  - Mărimea, față de un build curat al lui `main` `0e3725c`: pornirea 105,7 → 106,2 kB (cu ușa 110,1 / 115), totalul
    695,8 → 696,2 / 800.
- **28.1↑b, 17.11: fereastra Aspectul** (aceeași ramură, adusă la `main` `5ab3941`, după unirea lui 28.1↑a în `8ea3057`;
  la capăt, `main` `4b52fc3`, fără conflicte):
  - `src/app/Aspectul.tsx` vine la cerere, cu mesajele panourilor (`carcasa`) și cu CSS-ul ei (`aspect.css`). Arată cele
    patru aranjamente, fiecare cu miniatura și rândul de descriere. Se pot alege doar cele din `ARANJAMENTE_DISPONIBILE`
    (azi, Insule); Clasic, Atelier și Pas cu pas se văd „în curând”.
  - Tema și „Butoane mari” se aplică pe loc: densitatea pe `<html>`, tema prin aplicație (butonul din bară o arată).
    Renunță sau Escape pun la loc ce era la deschidere; Păstrează scrie `cncvs2.aranjament`.
  - Se deschide din meniul contului (rândul **Aspectul…**, după Manual, cu aranjamentul de acum în dreapta) și din paletă
    (`vedere.aspect`, „Aspectul interfeței”), din orice fereastră, ca tema.
  - F1 în fereastră deschide capitolul ei din manual. Ține locul legăturii „Despre aranjamente, în manual” din schiță:
    manualul e al editorului, iar fereastra stă în aplicație.
  - `alegereaDeAcum` (în `alegereAranjament.ts`) citește alegerea de pe `<html>`; tot acolo s-a mutat lista temelor, din
    `App.tsx`.
  - Manualul are capitolul „Aspectul interfeței” (`vedere.aspect`, ușa a 108-a), iar testul pas cu pas din aplicație, pasul
    lui (36 de pași).
  - Mărimea, față de un build curat al lui `main` `5ab3941`: pornirea 106,3 → 106,6 kB (cu ușa 110,6 / 115), totalul
    703,4 → 704,6 / 800; pe unirea cu `main` `4b52fc3`: pornirea 106,6 kB (cu ușa 110,6 / 115), totalul 710,8 / 800.
- **28.1↑c, 17.11: Atelierul pe Proiectare, așezarea** (aceeași ramură, adusă la `main` după unirea lui 28.1↑b; la
  capăt, `main` `b6aaa54`, fără conflicte):
  - Atelierul e al doilea aranjament al build-ului. Datele lui (`src/ui/aranjamentAtelier.ts`: aceleași acțiuni, cipuri,
    panouri și ferestre ca Insulele) și CSS-ul lui vin ca bucată la cerere (`src/ui/atelier.ts`, `atelier.css`), adusă
    de `src/ui/incarcaAranjament.ts`: înaintea primei randări când e ales (`main.tsx`), sau pe loc din fereastra
    Aspectul (App ține aranjamentul în stare). Fără bucată: Insulele, cu alegerea ținută păstrată și motivul în jurnalul
    local.
  - Așezarea, după planșa „C · Întunecat”: uneltele de desen pe o coloană în stânga, pe două coloane, cu numele și tasta
    la vedere; bara de sus cu Anulează și Reface numite; extensia pe mai multe rânduri; panourile împreună, în dreapta.
    Sub 1024 px (tableta în picioare, telefonul), uneltele trec într-un rând jos, care se derulează (planșa „C ·
    Telefon”).
  - Prima alegere din fereastră îl pornește întunecat și cu butoane mari (§5); tema și densitatea se schimbă apoi ca
    oricând.
  - Locul coloanei e rezervat de la pornire, iar foaia se potrivește din nou când modulul editării umple extensia (care
    se rupe pe rânduri în coloana din mijloc) și după o schimbare pe loc.
  - Rămân pentru 28.1↑d (tot din planșa „C”): felul tăierii din butoane mari, − / + la adâncime și pas, cartela frezei
    și „Trimite la mașină” (acțiunea nu există încă).
  - Mărimea, pe unirea cu `main` `b6aaa54`: pornirea 107,0 kB (cu ușa 111,0 / 115), totalul 716,8 / 800; bucata
    Atelierului 0,30 kB, cu pornirea și ușa 111,3 / 115.
- **28.1↑d, 18.11: tăierea din butoane mari, în Atelier** (aceeași ramură, adusă la `main` `ae5a13c4` la pornire;
  ciocnire doar în DEVLOG):
  - Tipul `Aranjament` are câmpul `taierea`: `lista` (Insule: rolul din listă, câmpurile) sau `butoane` (Atelier);
    `verificaAranjament` prinde un fel necunoscut.
  - În Atelier, tăierea stă prima în panoul de proprietăți, ca pe planșa „C · Întunecat”: felul ei din butoane mari
    (rolurile care se potrivesc formelor alese, apoi rolurile omului; apăsat e rolul de acum), adâncimea și pasul cu − /
    + (câte 0,5 mm, la micron; oprite înainte de zero și când formele alese au valori diferite, cu motivul în sfat;
    câmpul dintre ele rămâne de scris), cartela frezei (freza comună: numărul, felul, diametrul; „Schimbă” deschide
    fereastra exportului, unde se alege freza). Calculul stă în `src/app/taiereButoane.ts`.
  - „Trimite la mașină” e o acțiune nouă a registrului exportului (`export.trimite`, cu starea lui `export.gcode`), deci
    e și în paletă, în orice aranjament. Deschide fereastra exportului cu butonul „Trimite la mașină”; după un export pe
    care senderul îl vorbește (familia GRBL), programul intră în Mașina fără să pornească, ca prin „Deschide în Mașina”
    (ADR 0132 §7), fără al doilea clic. Fișierul se descarcă și aici, ca la orice export. Cu un controler pe care
    senderul nu-l vorbește (NcStudio, RichAuto), butonul e „Exportă”, iar nota postului spune de ce. Lista de dinainte
    de pornire (planșa „C · Trimite la mașină”) rămâne a ferestrei Mașina (§8, etapa 13).
  - „Trimite la mașină” și „Exportă G-code” stau la capătul panoului, lipite de marginea lui de jos (la vedere oricât se
    derulează), cu motivul unui refuz scris (pe tabletă sfatul nu se vede); sub 1024 px, unul lângă altul. De la 1024
    px, panourile Atelierului sunt mai late (până la 320 px, ca pe planșă), ca rolurile să încapă câte trei pe rând, cu
    numele întregi.
  - Manualul: capitolul „Atelierul” acoperă `export.trimite` (ușa a 109-a); pasul `x-atelier` al testului din aplicație
    cere și tăierea din butoane și trimiterea.
  - Rămân pentru felia zoomului (ideile turei a zecea): Lipire și Grilă cu nume pe pânză, zoomul de 64 px, gesturile cu
    două degete.
  - Mărimea, pe codul cu `main` `ae5a13c4`: pornirea 107,1 kB (cu ușa 111,1 / 115), totalul 719,0 / 800; bucata
    Atelierului 0,32 kB, cu pornirea și ușa 111,4 / 115. Față de baza `354ed251`: pornirea +0,1, totalul +1,1.
  - Apoi, pe unirea cu `main` `e88dbc1e` (28.1↑c unită, 10.3↑m, 11.3↑b, 12.1↑f-2, 25.6↑, A.1): pornirea 107,1 kB (cu ușa
    111,1 / 115), totalul 730,2 / 800 (creșterea vine din `main`); bucata Atelierului 0,31 kB, cu pornirea și ușa 111,4
    / 115.
- **28.1↑e, 05.12: zoomul pe planșă, Lipire și Grilă cu nume, gesturile cu două degete** (ideile turei a zecea, tabla
  „Navigarea” a schițelor; prima felie a liniei în cloud, ramura `wip/28.1e-zoom`, din `main` `da61a062`):
  - Aranjamentul are o zonă nouă, `panza`: grupuri care stau pe planșă, în colțurile zonei libere, printr-o cutie cât ea care
    lasă clicul să treacă spre pânză. Grupul `ajutoare` stă sus, în stânga; grupul `zoom`, jos, în dreapta. Controlul nou
    `ajutoare` e locul lui Lipire și Grilă: cât un aranjament îl are, modulul editării le pune acolo, cu numele la vedere,
    nu lângă uneltele de desen. Insulele au zona goală (insula lor de zoom e a lui 28.5↑).
  - În Atelier: Lipire și Grilă de 56 px, cu numele, cu pasul grilei lângă ele cât e pornită; +, − de 64 × 56 px și
    „Arată toată foaia”, plin. „Arată toată foaia” a trecut din bara de jos pe planșă (o singură dată pe pagină). Pe
    telefon (sub 40 rem), zoomul stă pe un rând, iar „Arată toată foaia” doar cu iconița: cu numele, rândul trecea de
    planșă la 320 px.
  - Acțiunile noi `vedere.mareste` și `vedere.micsoreaza` (Mărește, Micșorează): un pas de 25 % (`PAS_ZOOM`), în jurul
    mijlocului zonei libere, deci foaia rămâne în vedere. Sunt în paletă în orice aranjament; fără taste (`+` cere Shift pe
    tastaturile obișnuite, iar `Ctrl` + `+` e zoomul browserului): rotița rămâne zoomul de la tastatură și maus.
  - Două degete pe pânză mută și apropie planșa, **în orice aranjament** (nu doar în Atelier: pe tabletă ajută oricum, iar
    mausul nu trece pe acolo). Uneltele editării ascultă `pointerdown` pe fereastră, la captură, și opresc propagarea,
    deci gestul ascultă tot acolo, printr-un dispecer pus la montarea pânzei (înaintea lor); logica vine la cerere
    (`src/canvas/douaDegete.ts`, 0,74 kB). Primul deget lucrează ca până acum; la al doilea, gestul lui primește un
    `pointercancel`, iar cât stau amândouă jos, mișcările lor sunt ale gestului. Calculul, pur: `src/canvas/gesturi.ts`
    (zoomul cu un pas, și pentru rotiță) și `vedereaCiupita`.
  - **Ce se anulează și ce nu:** o tragere, un cadru sau o formă începută de primul deget se lasă, fără nimic în
    document. Ce a făcut o unealtă chiar la apăsare rămâne, fiindcă al doilea deget nu se poate ști dinainte: selecția a
    ales forma de sub deget, Arcul a pus un punct (cu două puse, primul deget al ciupirii îl termină), Cote a pus primul
    capăt sau a ales o cotă. Fiecare ascultător de pe fereastră al unei unelte care ține o tragere ascultă și
    `pointercancel`. Recenzia independentă (rularea 47508029922) a găsit că unealta Cote nu-l asculta: un capăt tras de
    primul deget rămânea desenat după gest; reparat, cu proba lui în `atelier.zoom.spec.ts`. La trecerea prin celelalte
    unelte aduse la cerere: selecția, nodurile, mânerele, Pen-ul și mânerele imaginii îl aveau; Cuțitul și formele trec
    prin pânză, care trimite `anulat`; Arcul nu ține o tragere; modurile pânzei (urechile, încrucișările, imaginea)
    ascultă pe cutia lor, nu pe pânză, deci gestul nu le atinge.
  - **Ce stă peste butoanele de pe planșă:** cutia lor e în stratul pânzei (`.lucru`), prima, cu locul luat din zona
    liberă (`PePanza`, `App.tsx`): peste desen, dar sub tot ce se deschide peste pânză și vine după ea (meniul de clic
    dreapta, bara selecției, întrebările pieselor legate, cipurile, banda urechilor). Recenzia independentă a doua
    (rularea 47515899312) a găsit că, soră cu `.lucru`, le acoperea pe toate: meniul deschis lângă colțul de jos, din
    dreapta, se lipea sub zoom, iar clicul pe rândurile lui apăsa „Mărește”. Rândul comenzilor foii, suprafața unui mod
    al pânzei și stratul cotelor stau, ca înainte, sub butoane. Cu vederea 3D deschisă (ea acoperă pânza), butoanele se
    ascund: ar lucra pe planșa 2D de dedesubt.
  - **Rămas, cu recomandarea aplicată:** comutatorul **Ghidajele** din schiță (al treilea, lângă Lipire și Grilă) nu intră:
    azi ghidajele nu se pot ascunde, deci ar fi o funcție nouă, nu o așezare. Recomandarea: o felie a lui, dacă owner-ul o
    vrea după ce încearcă felia pe tabletă. Tot așa, eticheta plină rămâne „Arată toată foaia” (numele acțiunii din
    registru), nu „Toată foaia” din schiță.
  - Manualul: capitolele „Atelierul” și „Pânza” (ușile 126). Mărimea, față de `main` `da61a062`: pornirea 114,3 → 114,7 kB
    (cu ușa și cu Atelierul 121,0 → 121,5 / 125), totalul 1 071,3 → 1 072,6 / 1 200; cu gestul în pornire, +0,83 kB, de
    aceea la cerere. Cutia în stratul pânzei (după recenzia 47515899312) adaugă încă +0,3 kB în pornire (115,0; cu ușa și
    cu Atelierul 121,8 / 125) și +0,3 kB în total.
- **28.1↑f, 12.12: foaia potrivită ocolește Lipire și Grilă, meniul de clic dreapta peste panouri** (cele două lucruri
  rămase deschise la 28.1↑e; ramura `wip/28.1e-zoom`, adusă la `main` `5f27aaf`; pornită la „Poti sa pornesti toate
  sesiunile eventual cu ce recomandari au ele” al owner-ului, transmis de sesiunea principală):
  - **Riglele sub pastile.** În Atelier, la 1280 × 720, zona liberă are 650 × 355 px, iar foaia potrivită lipea începutul
    riglei de sus (0–50 mm) sub Lipire și Grilă. Un grup al aranjamentului poate cere acum să fie ocolit (`ocolit: true`,
    doar pe planșă; în pagină, `data-ocolit-potrivirea`); Atelierul îl cere pentru `ajutoare`. Potrivirea (prima vedere și
    „Arată toată foaia”, `vedereaPotrivita`) ocolește fiecare astfel de grup fie pe verticală (zona începe sub el), fie pe
    orizontală (la dreapta lui) și ia felul cu foaia mai mare; o zonă rămasă sub 100 px nu se ia, iar fără nicio alegere
    bună rămâne potrivirea de până acum. Riglele (20 px) încap în marginea de 24 px, deci foaia nu ajunge sub grup cu ele
    cu tot. La 1280 × 720, foaia lată trece la dreapta pastilelor (scara 1,37 față de 1,53 px pe mm); una înaltă, sub ele.
    Lipire și Grilă vin după prima vedere (modulul editării, la cerere): cât vederea e încă cea pusă de potrivire, un grup
    venit sau schimbat la mărime (limba, fontul) o repotrivește. Insulele n-au grupuri ocolite: vederea lor e aceeași, la
    bit. **Hotărât de owner pe 12.12 (mai jos):** zoomul din colțul de jos nu se ocolește (acoperă doar un colț al foii, ca
    într-o hartă; ocolit, foaia ar ieși vizibil mai mică la 1280 × 720); pe telefon, unde zona e îngustă, foaia trece sub
    pastile, deci e mai mică.
  - **Meniul de clic dreapta**, închis până acum în zona liberă (stratul pânzei stă sub panouri), avea 345 px pentru 515 px
    de rânduri și cerea derulare. Acum stă pe `body`, ca meniul contului (`position: fixed`, `z-index` 15): se deschide
    lângă clic, se mută cât să încapă în fereastră și derulează doar peste înălțimea ei. Tastele desenului apăsate cu
    focusul în el (V, săgețile) își fac treaba ca înainte: lista locurilor care primesc tastele desenului are și
    `.meniu-context`. Schimbă contractul de până acum al probei din `import.spec.ts` („meniul rămâne întreg în zonă”): rămâne
    întreg în fereastră, iar nimic nu stă peste el.
  - Probele: 6 unitare (`potrivire.ocolite.test.ts`, pe hârtie), 13 e2e (`atelier.potrivire.spec.ts`: ambele limbi, fontul
    lat, 1280 × 720, 1024 × 768, 1920 × 1080 și 390 × 844; meniul în cinci locuri ale zonei, peste panouri, cu un rând
    apăsat și închis de un clic pe panou); două probe vechi aduse la contractul nou (`import.spec.ts`, `atelier.zoom.spec.ts`).
  - Mărimea, față de `main` `5f27aaf`: pornirea 116,0 → 116,4 kB (cu ușa și cu Atelierul 123,0 → 123,3 / 125: mai sunt
    1,7 kB), totalul 1 137,1 → 1 137,3 / 1 200.
  - **Hotărâte de owner pe 12.12** („mergem cu recomandarile tale”, transmis de sesiunea principală), așa cum sunt
    implementate: zoomul din colțul de jos nu se ocolește; pe telefon, foaia trece sub pastile; meniul de clic dreapta stă
    pe `body`, prin portal.
- **28.1↑g, 13.12: F6 prin zonele aranjamentului, Shift + F10 pentru meniul de clic dreapta** (din ideile turei a opta și
  a noua, doar tastatura; ramura `wip/28.1e-zoom`, adusă la `main` `b796b8ab`; pornită la „Poti sa pornesti toate sesiunile
  eventual cu ce recomandari au ele” și „mergem cu recomandarile tale” ale owner-ului, transmise de sesiunea principală):
  - **F6 și Shift + F6.** Drumul stă în aranjament (`regiuni`, din `REGIUNI`): meniul, fereastra deschisă peste Proiectare
    (Mașina, Imprimanta, o extensie), bara de sus, extensia ei, uneltele (Atelier), desenul, ce stă pe planșă (Atelier),
    bara selecției, docurile, bara de jos. O regiune e un element cu `data-f6`; `desen` e focusul pe pagină, unde ascultă
    tastele editării. F6 duce focusul la primul buton sau câmp vizibil al regiunii următoare; una ascunsă, inertă sau fără
    nimic de apăsat se sare (în Mașina rămân meniul și fereastra). Merge și dintr-un câmp; nu sub un dialog, paletă sau
    meniu. `verificaAranjament` cere meniul, desenul, extensia, fiecare zonă cu grupuri, fiecare doc cu panouri și (cu mai
    multe ferestre) fereastra, fiecare o dată. Alegerea e pură (`regiuneaUrmatoare`); ea și partea din pagină stau în
    `src/app/regiuniF6.ts`, adus la prima apăsare.
  - **Shift + F10 și tasta Meniu** deschid meniul de clic dreapta: cu selecție, în mijlocul cutiei ei (ținut în zona
    liberă), fără, în mijlocul zonei libere; focusul pe primul rând activ. Dintr-un câmp, dintr-un dialog sau dintr-un meniu,
    tasta rămâne a lor; meniul nativ pe care browserul îl cere după tastă se oprește.
  - Probele: 3 unitare (`regiuniF6.test.ts`: drumurile, alegerea înainte și înapoi, verificarea), 4 e2e
    (`taste.zone.spec.ts`: drumul întreg în Insule și în Atelier, înainte și înapoi; Mașina; Shift + F10 și tasta Meniu, din
    câmp, pe gol), manualul (capitolul scurtăturilor, și proba lui).
  - Mărimea, față de `main` `b796b8ab`: pornirea 116,5 → 116,8 kB (cu ușa și cu Atelierul 123,5 → 123,7 / 125), totalul
    1 148,1 → 1 149,2 / 1 200.
- **28.1↑h, 14.12: zona „mesaj”, cu „Anulează” lângă mesaj** (din ideile turei a noua; ramura `wip/28.1e-zoom`, adusă la
  `main` `c04f982a`; pornită la „mergem cu recomandarile tale” al owner-ului din 14.12, transmis de sesiunea principală, cu
  condiția ca pornirea să nu crească):
  - **Ce face.** După o acțiune care a schimbat documentul, numele ei (același text ca în lista versiunilor proiectului, ADR
    0370 §5) stă 6 s jos, în mijlocul zonei libere, cu „Anulează” (Ctrl+Z) lângă el; butonul are ținta aranjamentului (48 px
    la densitatea mare a Atelierului). Anularea și refacerea (`istoric.*`) nu scriu nimic și scot mesajul; fila care doar
    citește primește documentul fără acțiune, deci nici ea; un mesaj nou îl înlocuiește pe cel vechi, cu ceasul de la capăt.
  - **Abaterea, spusă:** locul zonei nu e un câmp al tipului `Aranjament`, ci zona liberă (aceeași în toate aranjamentele),
    iar ținta vine din `--tinta`; un câmp nou în tip ar fi crescut pornirea. Desenul îl face modulul editării (la cerere);
    aplicația îi dă doar acțiunea scrisă (`actiuneScrisa`, ținută deja pentru lista versiunilor) și `numeActiune`.
  - **Ce n-a intrat, felii următoare:** mesajele de azi ale uneltelor (refuzurile de lângă butoane, sfaturile Nodurilor și
    ale Pen-ului, motivele din panourile extensiei) rămân unde sunt; mutarea lor în zonă e o felie a ei, câte o familie,
    fiecare cu probele ei mutate (textele nu se schimbă).
  - **Locul în pornire:** stiva ferestrelor (`useEscapeFereastra`) a ieșit din pornire: dialogul de rezervă (o fereastră care
    nu s-a putut încărca) își ascultă singur Escape. Pornirea 117,0 kB (cu ușa și cu Atelierul 124,0 → 123,9 / 125), totalul
    1 149,4 → 1 150,4 / 1 200.
  - Probele: 5 e2e (`mesaj.zona.spec.ts`: în Insule și în Atelier, locul și ținta, „Anulează”, refacerea; ceasul și
    înlocuirea, cu ceasul paginii; engleza cu fontul lat; fila care doar citește), 4 căzute pe codul dinainte; manualul.
  - **28.1↑h-2 (14.12): mesajul nu stă în calea gesturilor.** Completul de pe `b5510f68` a căzut la cinci probe (selecția,
    anvelopa pe un text, panoul cotei în Atelier): apăsările de jos de pe foaie, chiar după o acțiune, cădeau pe mesaj. Acum
    doar butonul „Anulează” primește mausul, iar o apăsare oriunde în afara lui strânge mesajul (la captură, înaintea
    gestului), deci pânza primește apăsarea întreagă. Mesajul rămâne până la următoarea apăsare, cel mult 6 s; după o
    acțiune din tastatură, un mesaj nou îl înlocuiește pe cel vechi. Proba a șasea: apăsarea pe textul mesajului ajunge la
    pânză.
- **28.1↑i, 14.12: refuzurile din extensia barei, în zona „mesaj”** (prima familie a mesajelor uneltelor; pornită la „ok,
  continua” al owner-ului din 14.12, transmis de sesiunea principală: felie cu felie, fără să crească pornirea, fără schemă
  nouă). Refuzurile oglindirii, booleanului, grupării și degrupării (și al lui „Desprinde”, care folosea starea grupării)
  nu mai stau lângă butoane: stau în zonă, cu culorile cipului roșu (`data-fel="refuz"`), fără „Anulează” și fără ceas,
  până la altă selecție, la o apăsare în afara mesajului sau la un mesaj nou. Cele patru stări au devenit una
  (`spuneRefuz`, în modulul editării); altă selecție scoate doar un refuz, nu mesajul unei acțiuni. Rămân, pentru feliile
  următoare: starea legării, mesajul barei traseului, motivele meniului de clic dreapta, ale Nodurilor și ale
  Transformării, motivele din panourile extensiei. Pornirea, neschimbată (117,0; cu ușa și Atelierul 123,9 / 125).
- **28.1↑j, 14.12: rezultatul legării căilor, în zona „mesaj”** (a doua familie). Reușita nu mai e un cip verde lângă
  butoane: e mesajul acțiunii, cu „Anulează” și ceasul lui, dar cu textul legării în locul numelui („Legate: 4 căi, acum
  1; închise: 1.”); unealta pune textul într-o referință chiar înaintea acțiunii (`textActiune`), iar mesajul acțiunii îl
  ia o singură dată. Refuzul e un refuz (`spuneRefuz`). Starea proprie a legării și ținerea ei peste selecția schimbată
  de legare au plecat: mesajul unei acțiuni nu pleacă la altă selecție. Din meniul de clic dreapta, refuzul se spune
  deocamdată și în meniu (familia meniului îl va lăsa doar în zonă). Pornirea, neschimbată.
- **28.1↑k, 14.12: motivul barei traseului și „Unit”, în zona „mesaj”** (a treia familie). Refuzurile lui „Rotește 90°”
  și „Unește cu freza lui” sunt refuzuri; o unire reușită e mesajul acțiunii, cu textul ei („Unit: traseele piesei vin
  acum după cele cu aceeași freză.”), prin `textActiune`, cu „Anulează”. Bara traseului nu mai are mesaj propriu (rămâne
  nota sensului). Proba unirii reușite pornește dintr-un proiect adus din fișier (ca proba pe hârtie din
  `test/unit/trasee.bara.test.ts`): până acum nu avea probă în browser. Pornirea, neschimbată.
- **28.1↑l, 14.12: refuzul unui rând din meniul de clic dreapta, în zona „mesaj”** (a patra familie). Un rând refuzat
  închide meniul (înainte rămânea deschis, cu motivul sub rânduri), iar motivul stă în zona „mesaj”, o singură dată: gruparea,
  degruparea, booleanul și legarea și-l spun singure acolo, restul prin `spuneRefuz`. Motivul din meniu (`meniu-motiv`) și
  starea lui au plecat; așa se stinge și dublura refuzului legării din 28.1↑j. Rândurile fără refuz propriu (Duplică,
  Șterge, mutarea pe altă foaie) n-au probă în browser: azi nu se pot refuza de acolo (doar plafonul de foi). Pornirea,
  neschimbată.
- **28.1↑m, 14.12: refuzurile unealtei Noduri, în zona „mesaj”** (a cincea familie). Scoaterea unui nod, tipul lui,
  Desparte și Leagă nu mai pun motivul în sfatul de jos-stânga (cu culoarea de atenție): îl spun în zonă, prin `spuneRefuz`,
  dat unealtei ca prop. Sfatul rămâne doar sfat (și starea formei: „alege o formă…”). Pornirea, neschimbată.
- **28.1↑n, 14.12: refuzul unui gest al Transformării, în zona „mesaj”** (a șasea familie). Scalarea refuzată (un colț
  rotunjit care nu mai încape) și refuzul ușii documentului (un loc peste plafoane) nu mai stau sub cutie: se spun în zonă,
  prin `spuneRefuz`, dat mânerelor ca prop. Eticheta de sub cutie rămâne doar măsura gestului, cât se trage. Mânerele
  imaginii de pe foaie (`ManereImagine`) își țin deocamdată motivul lor, lângă imagine. Pornirea, neschimbată.
- **28.1↑o, 14.12: rezultatul tăierii și al tăierii în panouri, în zona „mesaj”** (a șaptea familie, prima din panourile
  extensiei). Reușita („Forme tăiate: …”, „Panouri: …”) e mesajul acțiunii, cu textul ei (prin `onTaie`, în `textActiune`),
  cu „Anulează”; refuzul calculului e refuz. Panoul ține doar starea calculului și așteptarea întrebării surorilor. **Ce
  rămâne în panouri, judecat:** validarea câmpurilor (de ce butonul e oprit, cât scrii), care trebuie să stea lângă
  câmpuri: zona se strânge la orice apăsare, deci un motiv de validare ar pleca la primul clic în câmp. Urmează rezultatul
  conversiei (același tipar). Pornirea, neschimbată.
- **28.1↑p, 14.12: rezultatul conversiei, în zona „mesaj”** (a opta familie, al doilea panou al extensiei). Reușita
  („Forme convertite: …”, „Forme schimbate: …”, „Forme deformate: …”) e mesajul acțiunii, cu textul ei (prin
  `onConverteste`, în `textActiune`), cu „Anulează”; „nimic de convertit” (cu de ce au rămas formele) și refuzul calculului
  sunt refuz. Panoul ține doar calculul și așteptarea întrebării surorilor; motivele de lângă câmpuri (toleranța, mărimea,
  ghidurile anvelopei) rămân în panou, ca la tăiere. Cu ea, panourile extensiei care spuneau un rezultat sunt toate în zonă;
  mânerele imaginii de pe foaie își țin motivul lângă imagine (acordul sesiunii principale). Pornirea, neschimbată.
- **28.1↑q, 14.12: rezultatul reparațiilor din Verificare, în zona „mesaj”** (a noua familie, al treilea panou al
  extensiei). Reușita unei reparații („Reparat: …”) sau a legării din Verificare („Legate: …”) e mesajul acțiunii, cu textul
  ei (prin `onRepara`, în `textActiune`), cu „Anulează”; refuzul calculului e refuz. Panoul ține starea verificării
  (problemele găsite, validarea câmpurilor) și „se repară”. Refuzurile reparației nu se pot provoca azi din browser
  (butoanele lipsesc pe o piesă pusă de mai multe ori, iar „problema a dispărut” cere o schimbare între clic și calcul):
  proba lor lipsește, ca la M02. Pornirea, neschimbată.
- **28.1↑r, 14.12: refuzurile uneltei Cote, în zona „mesaj”** (a zecea familie). Raza pe o linie, laturile paralele, cota
  care ar măsura zero, „Cotează selecția” fără nimic nou, lungimea fără latură, măsura între foi păstrată cu Enter și
  scrierea refuzată nu mai înroșesc sfatul de jos-stânga: se spun în zonă, prin `spuneRefuz`, dat stratului cotelor ca
  prop (ca la Noduri). Sfatul rămâne doar sfat; motivul câmpului unei cote conducătoare rămâne lângă câmp. Pornirea,
  neschimbată.
- **28.1↑s, 14.12: problemele verificării ca carduri, în Atelier** (ideea 64, tura a unsprezecea). Fiecare problemă e un
  card: textul sus, apoi „Arată” și reparațiile, ca butoane de cel puțin 64 px, împărțite pe lățimea cardului. „Arată” alege
  formele și mărește cercul (ca clicul pe rând); **nu mută vederea**: modulul editării n-o poate muta, iar o cale nouă ar
  trece prin `App.tsx`, deci prin pornire. Codul și stilul stau în bucata panoului (regulile legate de
  `[data-aranjament='atelier']`, nu în bucata Atelierului), deci pornirea, și cu Atelierul, rămâne 123,9 / 125. În celelalte
  aranjamente, „Arată” e ascuns și lista rămâne cum era.

## Răspunsul owner-ului din 14.12: Ghidajele și insula zoomului din Insule

Pe 14.12, seara, prin sesiunea principală, owner-ul a fost întrebat de cele două lucruri lăsate la el din 28.1↑ și
28.5↑: un comutator „Ghidaje” lângă Lipire și Grilă, care le ascunde doar pe ecran (ținut în browser, pe proiect, ca
foaia activă), și, în Insule, aceleași trei butoane ca în Atelier (−, + și „Arată toată foaia”), mai mici, în colțul din
dreapta-jos al planșei. A răspuns: **„Da la amândouă”**, cu recomandările liniei. Clasicul rămâne la el (o linie
întreagă, nu o alegere).

- **28.1↑t, 14.12: comutatorul Ghidaje.** Butonul stă lângă Lipire și Grilă (în Atelier, pe planșă, cu numele) și apare
  **doar cât foaia activă are ghidaje**: altfel n-ar avea ce ascunde, iar cu grila pornită (câmpul pasului) și
  Transformarea aleasă, bara de sus n-ar mai încăpea pe un rând la 1280 px cu fontul lat (lipseau ~40 px). Cu ghidaje,
  grilă și Transformare deodată, la 1280 px cu fontul lat, bara trece pe două rânduri, cum face din 3.Az; în rest rămâne pe
  unul. Ascunse, ghidajele nu se văd pe riglă și pe foaie și **nu se mai lipește nimic de ele** (nici desenul, nici
  mutarea); un ghidaj nou tras din riglă le arată din nou. Alegerea se ține în browser (`cncvs2.ghidaje-ascunse`, cu
  proiectul filei în cheie, ca foaia activă), deci documentul și programul rămân neatinse; pornirea, neschimbată.

- **28.1↑u, 14.12: insula zoomului din Insule (rândul 28.5↑, „Insula zoomului în colțul planșei, cu − și +, în Insule”).**
  Zona `panza` a Insulelor primește grupul `zoom` al Atelierului (+, −, „Arată toată foaia”), iar „Arată toată foaia” iese
  din bara de jos (o singură dată pe pagină). **Mai mici:** un rând compact, de bază pentru orice aranjament (`stil.css`),
  cu butoane de 46 × 36 px, doar iconițe, cu numele în sfat și pentru cititorul de ecran; Atelierul își păstrează coloana
  mare, cu numele la vedere (`atelier.css`). **Neocolit**, ca zoomul Atelierului (alegerea owner-ului din 12.12, la
  28.1↑f): ocolit, foaia ar ieși în prima vedere cu ~15 % mai mică (la 1280 × 720, scara 2,03 în loc de ~2,4), ca să nu
  acopere ~2 % din colțul ei din dreapta-jos. **Owner-ul, pe 15.12: „Lasă neocolit”**: rămâne neocolit, ca în Atelier. Regiunea
  `panza` intră în drumul lui F6 și în Insule, după desen. Pornirea, la 0,1 kB, neschimbată (117,0; rândul din date, câteva
  zeci de octeți); cu Atelierul, 123,9 → 124,0 / 125 (regulile coloanei lui).

## Implementarea (28.1↑v): tastatura și focusul (felia 11 din auditul din 21.12)

Cerută de sesiunea principală pe 24.12, cu cuvântul owner-ului („Da, amândouă (Recommended)”), din
`docs/linii/audit-21-12.md`, punctul 11. Fiecare problemă a fost reprodusă întâi pe `main`, cu proba roșie
(`test/e2e/tastatura.focus.spec.ts`, 6 probe, toate căzute pe codul de dinainte):

- **Câmpul ghidajului** (dublu clic pe ghidaj): ieșirea din câmp aplică valoarea, ca orice câmp al aplicației (înainte o
  arunca); Escape renunță; Enter, apoi ieșirea, aplică o singură dată (un pas de anulare).
- **Escape în dialogul importului și în fereastra reliefului** trece prin ascultătorul comun (`useEscapeFereastra`): închide
  fereastra și nu mai ajunge la desen (înainte scotea și unealta Transformare).
- **Focusul se întoarce pe butonul care a deschis fereastra** (exportul deschis din tastatură, contul): `src/ui/focusInapoi.ts`,
  adus de modulul editării, ține ultimul element cu focus din afara ferestrelor și, când ultima fereastră (`aria-modal`)
  pleacă și focusul a căzut pe pagină, îl pune înapoi, după randarea care scoate `inert` de pe aplicație. Un focus pierdut
  fiindcă aplicația a devenit inertă nu se uită; un clic pe pânză (focusul plecat spre nimic) îl uită.
- **Meniul foii** deschis din ⋯ ia focusul pe primul rând, iar Escape îl închide și întoarce focusul pe ⋯; întrebarea „Șterge
  foaia” (în meniu și pe rândul foii de pe pânză) ia focusul pe „Renunță”, iar Escape renunță. Filele foilor din Clasic își
  țin focusul pe filă (28.2↑-32: săgețile trec pe altă filă), deci acolo meniul nu-l mută (`focus={false}`).
- **Densitatea de pixeli:** fereastra mutată pe un monitor cu altă densitate își păstrează mărimea în pagină, deci observatorul
  pânzei tăcea, iar desenul rămânea neclar. `src/ui/densitate.ts` (în modulul editării) urmărește interogarea densității și
  trimite `resize`, pe care pânza îl ascultă. **Proba trimite ea `resize`:** emularea din DevTools schimbă densitatea fără
  niciun eveniment, deci ramura interogării nu se poate proba în browserul probelor.
- **Spațiul la Alt+Tab:** modurile urechilor, încrucișărilor și baghetei uită Spațiul când fereastra pierde focusul sau fila
  trece în fundal, ca pânza. Proba și otrăvurile sunt pe modul urechilor; celelalte două au același cod.
- **Cu focusul întors pe butonul exportului din bara de sus, tastele desenului nu ajung la el** (cum era deja pentru orice
  buton al barei de sus); o probă veche (`editare.spec.ts`, oglindirea) presupunea că focusul cade pe pagină după export: acum
  pune focusul pe butonul din extensie, cum spunea comentariul ei.
- **Nefăcut aici:** numerele cotelor din panoul Proprietăți scrise cu punct și în română (punctul 7): textul e citit de
  probele altor linii, în 26 de fișiere; e la sesiunea principală.

Pornirea: 117,467 → 117,485 kB (+18 B, ascultătorul `resize` al pânzei; restul stă în modulul editării); cu ușa și cu
Atelierul, 124,775 → 124,794 / 125. **Otrăvurile:** `test/otravuri/28.1v.py`, 13 / 13 (rulate și de recenzie). Două au scăpat întâi și au arătat cod de
prisos, scos (garda câmpului ghidajului, amânarea întoarcerii focusului); Escape fără `stopPropagation` în ascultătorul
comun scapă, practic echivalent (`preventDefault` oprește singur tastele desenului).

## Implementarea (28.1↑v-2): numerele din panoul Proprietăți, după limbă

Punctul 7 al feliei 11, despărțit de sesiunea principală într-o felie a lui (24.12), fiindcă schimbă textul citit de probele
altor linii. Textul de citit din panoul Proprietăți (cutia, adâncimile, pașii, diametrele frezelor, valorile incrustațiilor
pe hârtie, înălțimile și celula reliefului și a modelului, felia) scrie numerele în română cu virgula zecimală și în engleză
cu punct, ca numele elementului din bara de jos și din listă (3.Av), și la limba schimbată pe loc. **Câmpurile de scris nu se
schimbă:** își arătau deja valoarea în formatul limbii și citesc și virgula, și punctul (`citesteNumar`), deci o valoare
scrisă cu punct nu se pierde și nu se înmulțește cu 1 000. Probele altor linii care citeau panoul (relieful, incrustațiile,
modelele 3D, feliile, tăierea, frezele de rest, V-carve-ul, gravarea, buzunarul) citesc acum virgula: 25 de fișiere. Rândul din
registru „Cotele din panou își păstrează punctul” (3.Av) nu mai e adevărat. Proba întâi: `panou.limba.spec.ts`, roșie pe
codul de dinainte. Pornirea, neschimbată (panoul e o bucată a lui, adusă la cerere: `App.tsx`). **Otrăvurile:** `test/otravuri/28.1v-2.py`, 4 / 4 (cu L05, adăugată în 28.1↑v-4: 5 / 5).

## Implementarea (28.1↑v-3): reparațiile recenziei lui 28.1↑v

Recenzia de rezervă a lui 28.1↑v (trei recenzenți, fiecare cu un sceptic) a găsit două lucruri importante aduse de felie,
reparate aici, înaintea unirii, fiecare cu proba întâi:

- **Focusul se întorcea și pe ferestrele deschise cu mausul.** Clicul focusa butonul carcasei (Exportă, Importă, Cont), iar
  la închidere focusul se întorcea acolo, unde tastele desenului nu ajung: R nu mai schimba unealta, săgețile nu mutau
  piesa, iar Spațiul redeschidea fereastra. Acum elementul se ține doar la o tastă (`keydown`), iar un clic în afara unei
  ferestre deschise îl uită. Dacă focusul a stat pe un buton tot timpul cât a fost deschisă fereastra (alegerea fișierului îl
  întoarce pe „Importă”, iar dialogul importului nu-l ia), la închidere se ia de acolo. O fereastră care ia focusul și îl
  întoarce singură pe butonul ei (Setări, paleta, cu probele lor mai vechi) rămânea cum era. **Din 28.1↑v-5 (decizia
  owner-ului, „ca celelalte”), nicio fereastră nu-și mai întoarce singură focusul: Setări deschise cu mausul din meniul
  contului lasă focusul pe pagină.** Proba din `editare.spec.ts` e pusă la loc, cum era.
- **Clasicul (28.2↑-12, punctul 3):** după un rând ales cu mausul („Fișier” → „Exportă…”), focusul nu mai rămâne pe titlul
  meniului. Un clic pe bara de meniuri e un clic cu mausul, ca oricare.
- **Câmpul ghidajului**, deschis și părăsit fără nicio schimbare, nu mai mută ghidajul și nu mai pune un pas de anulare: se
  compară textul cu cel de la deschidere, nu cu poziția brută. Un clic pe pânză sau pe riglă (care nu iau focusul) aplică
  și el câmpul; manualul spune „Enter, Tab sau un clic oriunde în afara câmpului”.
- **Meniul foii:** Escape întoarce focusul pe ce l-a deschis (⋯, numele foii apăsat cu clic dreapta, fila Clasicului, și cu
  focusul intrat în meniu); „Renunță” din meniul listei duce focusul înapoi pe „Șterge foaia”; trecerea de la întrebarea
  unei foi la a alteia nu mai fură focusul de pe „Renunță”.
- **Din auditul din 21.12, punctul 11:** fereastra fonturilor și «Din CSV…» trec pe ascultătorul comun al ferestrelor, deci
  Escape cu manualul deschis peste ele (F1) închide doar manualul; modul imaginii de pe foaie uită Spațiul la `blur` și la
  `visibilitychange`, ca celelalte trei moduri.
- **Probele care lipseau:** densitatea de pixeli are o probă unitară, cu un `matchMedia` fals; uitarea elementului la clic,
  Escape în fereastra reliefului și Spațiul în modurile încrucișărilor și baghetei au probele și otrăvurile lor.
- **Ce rămâne:** numele literale ale rândurilor meniului foii în catalogul controalelor (`meniu-foaie.foaie.sterge` a intrat
  dintr-un selector; nu strică nimic).

Pornirea, neschimbată (117,485; cu ușa și cu Atelierul 124,794 / 125). Proba întâi: `tastatura.focus.spec.ts` (+6),
`fonturi.spec.ts`, `placute-csv.spec.ts`, `imagini-foaie.spec.ts`, `relief.spec.ts`, `relief.contur.spec.ts`,
`incrucisari-desen.spec.ts` (câte una) și `densitate.test.ts`. **Otrăvurile:** `test/otravuri/28.1v-3.py`, 16 / 16 (R03 și R04, scoase în 28.1↑v-4 cu ramura lor); V06,
V07, V09–V11 și V13 (28.1v) și E07 (11.1c), mutate pe codul nou.

## Implementarea (28.1↑v-4): reparațiile recenziei lui 28.1↑v-2

Recenzia de rezervă a lui 28.1↑v-2 n-a găsit nimic important; mărunțișurile ei, reparate aici:

- **Unghiurile** din panou ajungeau la `t()` ca număr și se scriau cu punct, lângă mm-urile cu virgulă („Zigzag, 2.5° pe
  12,50 mm”). Acum trec prin aceeași zecimală a limbii (`grade`): coborârea buzunarului, unghiul liniilor paralele, freza în V
  și cartela frezei din Atelier.
- **Relieful:** analiza (panta, aria, procentul, scara, pragul) scrie numerele ca Măsura de dedesubt, cu virgula și gruparea
  limbii („12.800,00 mm²”); abaterea conturului și planul zero din Măsura, cu virgula (abaterea, fără probă: textul ei se
  vede doar o clipă, fiindcă piesa nouă e aleasă și panoul reliefului pleacă).
- **Numele propus** de „Salvează ca rol…”, cu virgula („exterior, Ø6, 6,5 mm”). Numele e doar text: se ține și se compară, nu se
  citește înapoi ca număr, deci un rol salvat înainte, cu punct, rămâne cum e.
- **Arborele piesei** scrie operațiile cu zecimala limbii, ca descrierile formelor din listă după 3.Av („(jocul 0,5 mm)”).
- **Celula reliefului** are acum probă (2,5 mm, în `relief.forma.spec.ts`) și otravă (L05, în `28.1v-2.py`).
- **Densitatea** din Măsura se citea cu `citesteNumar`, deci în română „1.190” (plexiglasul) devenea 1,19 kg/m³, primită fără
  niciun motiv, iar greutatea ieșea de 1 000 de ori mai mică; blocul de deasupra scrie chiar el numerele grupate. Acum o formă
  care arată a separator de mii (`pareMii`) e refuzată, cu motivul „Fără puncte sau virgule pentru mii: scrie 1190.”, ca la
  viteze (28.9↑f). Câmpurile în mm rămân cum sunt (`numar.ts`: „3.175” e un diametru).
- **Focusul ținut** (28.1↑v-3): ramura care lua, la închiderea unei ferestre deschise cu mausul, focusul rămas pe buton tot
  timpul cât a stat fereastra deschisă a plecat. Otrava R03 a scăpat, iar sonda a arătat de ce: fiecare fereastră a aplicației
  își ia focusul la deschidere (cutia ei, cu `tabindex="-1"`; și a importului, și a contului, cum credeam că nu), deci butonul
  nu-l mai ține și ramura nu se atingea. Proba cu mausul primește și contul.
- Motivul din „Implementarea (28.1↑v-2)” era greșit: panoul e o bucată a lui, adusă la cerere, nu în modulul editării.

Pornirea, neschimbată (117,485; cu ușa și cu Atelierul 124,794 / 125). Proba întâi: `relief.masura.spec.ts` (densitatea, roșie
pe codul de dinainte; planul zero de 7,5 mm), `relief.forma.spec.ts` (celula), `paralel.spec.ts` (unghiul de 22,5°); `relief.analiza.spec.ts`, `rolPersonal.spec.ts`, `incrustatie*.spec.ts` și
`vcarve.spec.ts` citesc acum virgula. **Otrăvurile:** `test/otravuri/28.1v-4.py`, 9 / 9; L05 (28.1v-2), 1 / 1; I35 (19.1i),
mutată pe codul nou.

## Implementarea (28.1↑v-5): reparațiile recenziei lui 28.1↑v-3 și v-4

Recenzia de rezervă a lui 28.1↑v-3 și v-4 (trei lentile, fiecare cu un sceptic) a găsit un lucru important, reparat aici, cu
proba întâi:

- **Focusul ținut cât e deschisă o fereastră.** Din v-3, o tastă apăsată cu focusul pe `body` uita elementul ținut, chiar cu o
  fereastră deschisă din tastatură: după un clic pe un text din ea (sau după un buton apăsat care pleacă din pagină), Escape
  venea de pe `body`, iar la închidere focusul nu se mai întorcea pe butonul care a deschis-o. Acum, cât e deschisă o
  fereastră, elementul ținut nu se schimbă, oriunde ar fi focusul (aceeași regulă ca la clic).

Mărunțișurile:

- Comentariul probei contului cu mausul descria ramura scoasă în v-4; îndreptat.
- **Densitatea:** motivul „scrie {cifre}” propune doar o densitate bună (`citiriMii`, ca la viteze): „30.000” și „785,500”, peste
  25 000 kg/m³, primesc motivul obișnuit. „1 190”, cu spațiu, nu se citește deloc, deci tot motivul obișnuit (nu se citește
  greșit). Valoarea ținută se arată cu zecimala limbii.
- **Numele rolului:** garda compară numerele fără separator (un punct sau o virgulă între cifre e același): un rol salvat cu
  „6.5 mm” oprește numele „6,5 mm” pentru aceleași valori. (La citirea listei, a doua dintre două nume care diferă doar prin
  separator pleca: rolurile salvate înainte se pierdeau. Îndreptat în 28.1↑v-6.)
- **Câmpurile reliefului** cu zecimala limbii: pragul analizei (după reîncărcare era „37.5” lângă „peste 37,5°”), toleranța
  implicită a baghetei (era „0,5” și în engleză) și densitatea. Fraza din „Implementarea (28.1↑v-2)” („câmpurile de scris își
  arătau deja valoarea în formatul limbii”) nu era adevărată pentru ele; acum e.
- **Ferestrele meniului contului și paleta, ca celelalte** (decizia owner-ului din 24.12.2026, „Ca celelalte (Recommended)”,
  la întrebarea pusă de sesiunea principală). Setări, Aspectul, Proiectele, Frezele mele și Abonamentul, din meniul contului, și
  paleta, deschise cu mausul, lasă la închidere focusul pe pagină: R și săgețile merg imediat, iar Spațiul nu redeschide
  meniul. Deschise din tastatură, întorc focusul pe Cont, respectiv pe butonul paletei (sau pe ⚙ al uneltei Cote, pentru
  Setări). Ferestrele nu-și mai întorc singure focusul: aplicația nu mai ține locul focusului de dinainte, iar rândurile
  meniului contului nu mai pun focusul pe Cont înaintea ferestrei. Îl întoarce doar `focusInapoi`, după aceeași regulă ca la
  celelalte ferestre (o tastă ține, un clic uită). `focusInapoi` se pune odată cu modulul editării, deci o fereastră
  deschisă din tastatură în prima clipă după pornire, înainte să vină modulul, lasă focusul pe pagină. Proba paletei din
  `carcasa.spec.ts` trecea doar fiindcă apăsa Ctrl+K înaintea modulului: cu el venit, „cerc” găsește și unealta Cerc (din
  28.2↑-2), deci proba caută acum „adauga cerc” și așteaptă întâi modulul. Proba: `tastatura.ferestre.spec.ts`, fiecare
  dintre cele cinci ferestre și paleta, cu mausul și din tastatură, în Insule, Atelier și Clasic (roșie pe codul de dinainte).
- Notat, din înainte: dublul clic care deschide câmpul ghidajului îl mută sub cursor cu cel mult jumătate din banda de 9 px.

Pornirea scade cu 0,13 kB (117,355; cu ușa și cu Atelierul 124,664 / 125): aplicația nu mai ține locul focusului fiecărei
ferestre. Proba întâi: `tastatura.focus.spec.ts` (fereastra
raportului, din paletă, cu un clic pe titlu; roșie pe codul de dinainte), `rolPersonal.test.ts` (roșie), `relief.masura.spec.ts`
(„30.000”, „785,500”), `relief.analiza.spec.ts` (pragul de 47,5°), `relief.contur.spec.ts` (toleranța). **Otrăvurile:**
`test/otravuri/28.1v-5.py`, 12 / 12 (W13, așteptarea a două cadre pentru `inert`, a scăpat: codul ei nu trebuia și a plecat);
U10 (28.1v-4) și E21 (15.Ca2), mutate pe codul nou; E06 (28.1b), E11 (15.Ca2) și E03 (16.A-a), scoase odată cu întoarcerea
focusului din ferestre.

## Implementarea (28.1↑v-6): reparațiile recenziei lui 28.2↑-50 și 28.1↑v-5

Recenzia lui 28.2↑-50 și 28.1↑v-5 (`12e60288f`) a găsit un lucru important adus de v-5, reparat aici, cu proba întâi:

- **Rolurile personalizate se pierdeau.** Din v-5, la citirea listei, două roluri salvate înainte, care diferă doar prin
  separator („Profil 6.5 mm” și „Profil 6,5 mm”, cu valori diferite; perechea apare firesc la trecerea RO / EN), se socoteau
  același nume: al doilea dispărea fără niciun mesaj, iar la următoarea schimbare a oricărui rol lista se rescria fără el.
  Acum citirea compară numele ca înainte (literal, fără majuscule); comparația fără separator se aplică doar unui nume nou
  (salvat sau redenumit).

Celelalte:

- **Escape într-un câmp al înclinării**, în fila Unealta a Clasicului: îl lua panoul înclinării, deci focusul cădea pe pagină,
  deși ADR 0254 promite fila aleasă. Acum panoul închis din Escape duce focusul pe fila aleasă.
- **Toleranța baghetei în engleză:** proba cerea doar „0,5” în română, care trecea și pe codul de dinainte de v-5. Acum cere și
  „0.5” în engleză.
- **Densitatea cu citirile ei** (regula comună cu vitezele, din `citiriMii`): o densitate care arată a separator de mii se
  refuză, iar motivul spune citirile bune. Amândouă („1.190”: 1190 sau 1,19 kg/m³), ambiguitatea („nu se știe dacă „1.190”
  înseamnă mii sau zecimale”); una singură, pe ea („785,500”: scrie 785,5, fiindcă 785 500 trece de plafon). Fără nicio citire
  bună, motivul obișnuit.
- **Decide gestul care a ales fereastra**, nu cel care a deschis meniul: o tastă sau un clic pe un element din afara
  ferestrelor ține elementul, iar o tastă sau un clic într-un meniu (rândul ales) spune doar cu ce s-a ales. Enter pe Cont și
  un clic pe „Setări…” lasă focusul pe pagină; un clic pe Cont și Enter pe „Setări…” îl întorc pe Cont.
- **Manualul**, un `<dialog>` nativ, urmează regula ca rândurile vecine: deschis din tastatură, la închidere focusul revine pe
  Cont (observatorul urmărea doar `aria-modal`).
- **Din Insule în Clasic, cu Transformarea aleasă:** fila rămânea Proprietăți, iar ancora nu se vedea până la clicul pe
  Unealta. Acum, la intrarea în Clasic, fila urmează unealta de acum.
- Proba paletei din `tastatura.ferestre.spec.ts` aduce întâi bucata paletei: altfel, în Atelier și Clasic, otrava W08 (paleta
  care își ține singură focusul de la deschidere) nu se vedea, fiindcă bucata venea după ce focusul plecase de pe buton.
- Aldinul de la 28.1↑v-3 spune decizia nouă; manualul, în ambele limbi, spune că Transformarea aduce singură fila Unealta.
- **Lăsat așa (mai vechi):** un clic pe fundalul unei ferestre deschise din tastatură lasă focusul pe pagină la Proiectele,
  Abonament și paletă, dar îl întoarce pe buton la Exportă.

Pornirea, neschimbată (117,355; cu ușa și cu Atelierul 124,664 / 125). Proba întâi: `rolPersonal.test.ts` (roșie pe
`12e60288f`), `clasic.unealta.recenzie2.spec.ts` (Escape în câmpul înclinării, Insule → Clasic cu Transformarea),
`relief.contur.spec.ts` (în engleză), `relief.masura.spec.ts` (citirile), `tastatura.ferestre.spec.ts` (gesturile amestecate,
Manualul). **Otrăvurile:** `test/otravuri/28.1v-6.py`, 9 / 9; R02 (28.1v-3), U10 (28.1v-4), W01 și W03 (28.1v-5), mutate, și W08 (paleta), rulată din nou, prinse;
R05 (28.1v-3) și W02 (28.1v-5), scoase cu nota lor.

## Implementarea (28.1↑v-7): mărunțișurile recenziei lui 28.1↑v-6

Recenzia lui 28.1↑v-6 (`4fb06c224`) n-a găsit nimic important; trei mărunțișuri, reparate aici, cu proba întâi:

- **Gestul care alege, din bara de meniuri a Clasicului** (mai vechi; completează regula din v-6). Un clic pe un titlu, apoi
  Enter pe „Setări…”, „Aspectul…”, „Exportă” sau Manual, apoi Escape: focusul rămânea pe pagină, nu revenea pe titlu. Cât un
  meniu e deschis, ascultătorul de la pornire (`tasteMeniu.ts`) îi dă barei tasta și o oprește, deci `focusInapoi` n-o vedea.
  Acum bara trimite pe `document` evenimentul `cncvs2-tasta-meniu` la fiecare tastă a ei, iar `focusInapoi` socotește rândul
  ales din tastatură. Un eveniment, nu un import: bara și modulul editării sunt bucăți separate, iar pornirea nu crește.
- **Gemenii rolurilor redenumiți cu același nume** (adus de v-6). Cu „Profil 6.5 mm” și „Profil 6,5 mm”, redenumirea unuia cu
  numele lui (sau doar cu alte majuscule) dădea „nume folosit”. Acum, când numele nou e același cu al rolului, fără separator,
  celelalte nume se compară literal, cum le compară citirea: redenumirea merge, iar numele geamănului, scris literal, tot e
  folosit (altfel citirea l-ar pierde pe unul).
- **Paleta urmează regula „gestul care alege”** (mai vechi). Deși e o fereastră (`aria-modal`), alege alte ferestre, ca un
  meniu: Enter pe un rând alege din tastatură, un clic pe un rând alege cu mausul; scrisul și Escape nu aleg nimic. Ctrl+K,
  apoi un clic pe „Aspectul…”, apoi Escape lasă focusul pe pagină; un clic pe butonul paletei, apoi Enter pe rând, apoi
  Escape îl întoarce pe buton.

Pornirea, neschimbată (117,355; cu ușa și cu Atelierul 124,664 / 125). Proba întâi: `clasic.meniuri.spec.ts` (titlul, cu patru
ferestre), `rolPersonal.test.ts` (gemenii), `tastatura.ferestre.spec.ts` (paleta), toate roșii pe `4fb06c224`.
**Otrăvurile:** `test/otravuri/28.1v-7.py`, 8 / 8 (Y05, scăpată la prima rulare, prinsă după proba redenumirii altui rol cu
numele de virgulă); K03 (28.2-18), mutată, prinsă.

## Implementarea (28.1↑v-8): reparațiile recenziei lui 28.1↑v-7

Recenzia lui 28.1↑v-7 (`b0efb82d6`) a găsit că cele trei reparații merg, dar paleta aducea o regresie, reparată aici, cu proba
întâi:

- **Paleta deschisă cu mausul, Enter pe o comandă fără fereastră** („Grila”, unealta Dreptunghi): la plecarea paletei,
  focusul ajungea pe butonul ei, deci săgeata, R și celelalte taste ale desenului nu mai mergeau, iar Spațiul redeschidea
  paleta. Enter din paletă marca „din tastatură” pentru orice, deci și pentru plecarea paletei. Acum alegerea unui rând
  (Enter sau clic) se ține în așteptare și se aplică doar ferestrei pe care o deschide rândul, când apare (ferestrele vin
  leneș); un gest în afara ferestrelor o șterge. Plecarea paletei urmează felul în care a fost deschisă: cu mausul, focusul
  rămâne pe pagină; cu Ctrl+K, revine pe ce era focusat, și după un clic pe o comandă fără fereastră (ca înainte de v-7). Un
  Enter pe un rând oprit nu alege nimic, deci Escape după el lasă focusul cum l-a lăsat deschiderea.
- **Titlul din care s-a ales, în bara Clasicului:** cu un clic pe al doilea titlu, ← pe „Fișier” și Enter pe „Setări…”,
  focusul revenea la Escape pe titlul apăsat cu mausul. Acum tastele barei mută elementul ținut pe titlul meniului deschis.

Pornirea, neschimbată. Proba întâi: `tastatura.ferestre.spec.ts` (paleta cu mausul și Enter pe „Grila”, pe „Dreptunghi” și pe
un rând oprit, în Insule, Atelier și Clasic; Ctrl+K și un clic pe „Grila”), `clasic.meniuri.spec.ts` (titlul din care s-a
ales), toate roșii pe `b0efb82d6`. **Otrăvurile:** `test/otravuri/28.1v-8.py`, 5 / 5 (Z05, scăpată la prima rulare, prinsă după proba unui clic pe un rând
oprit; Z04, paza care scotea paleta din ferestrele așteptate, retrasă cu paza, care era moartă); lista lui 28.1v-7, rulată din
nou, 7 / 7 (Y03, Y07, Y08, mutate; Y09 retrasă: „orice tastă” și „Enter” dau acum același lucru); R02 (28.1v-3), mutată, prinsă.

## Implementarea (28.1↑v-9): alegerea din paletă nu trece la o fereastră deschisă fără gest

Recenzia lui 28.1↑v-7 și v-8 (`f643dfb67`) a găsit că alegerea ținută în așteptare rămânea după un rând fără fereastră și
o lua prima fereastră care apărea, și una deschisă fără gest: cu paleta deschisă cu mausul, Enter pe „Grila”, apoi un SVG
lăsat pe planșă, la închiderea importului focusul ajungea pe butonul paletei (Spațiul o redeschidea); invers, după Ctrl+K de
pe un buton și un clic pe „Grila”, focusul nu se mai întorcea pe buton. Acum tot ce deschide o fereastră fără gest șterge
alegerea: tragerea unui fișier peste pagină, un mesaj de la altă aplicație (lucrarea primită) și focusul intrat în cadrul unei
extensii (gesturile din cadru nu ajung în document; fereastra cerută de extensie vine după unul). Selectorul de fișiere ia și
el focusul ferestrei, dar nu e un cadru, deci alegerea lui „Importă” din tastatură trece de el, la fereastra importului.

Pornirea, neschimbată. Proba întâi: `tastatura.ferestre.spec.ts` (Enter pe „Grila”, apoi un SVG lăsat, în Insule, Atelier și
Clasic; Ctrl+K, clic pe „Grila”, apoi un SVG lăsat; Enter pe „Importă” cu un fișier ales), `trenulet.desen.spec.ts` (Enter
pe „Tema”, apoi fereastra cerută de Easy 3Draw), `primire.spec.ts` (Enter pe „Grila”, apoi o lucrare primită), roșii pe
`f643dfb67` (afară de „Importă”, care păzește trecerea de selector). **Otrăvurile:** `test/otravuri/28.1v-9.py`, 3 / 3 (W04, „orice blur” în locul blurului spre un cadru, retrasă: selectorul de fișiere al probelor nu ia focusul ferestrei);
Y07, Y08 (28.1v-7) și Z01, Z02 (28.1v-8), rulate din nou, 4 / 4. Y09 rămâne retrasă: fără ferestre care să ia alegerea fără gest,
„orice tastă” și „Enter” dau același lucru. (Precizat în 28.1↑v-10: „fără ferestre care să ia alegerea fără gest” a ținut doar pe drumurile probate; recenzia a găsit
altele, iar regula de la rădăcină e cea de mai jos.)

## Implementarea (28.1↑v-10): regula focusului după paletă, schimbată de la rădăcină

Recenzia lui 28.1↑v-9 a găsit, a treia rundă la rând, un drum nou prin care o fereastră deschisă fără gest lua alegerea
rămasă din paletă (o fereastră din adresă, `#biblioteca=` sau `#instaleaza=`; un selector de fișiere închis fără fișier; un
rând oprit), plus ferestre care își întorceau singure focusul. În loc de încă un ascultător, regula se schimbă la rădăcină:

- **Alegerea se pune doar pe rândurile paletei care deschid o fereastră.** Rândul o spune singur (`data-fereastra`, pus de
  `Paleta.tsx`: toate rândurile `export.`, „Importă”, Aspectul, Frezele mele, Setări, Proiectele, biblioteca, extensia din
  fișier, Easy 3Draw; lista vine dintr-o sondă care a rulat fiecare rând activ), iar un rând oprit (`aria-disabled`) nu
  alege. După „Grila” sau „Tema” nu rămâne nimic de luat de o fereastră care vine fără gest, deci ascultătorii din v-9
  (tragerea unui fișier, `message`) au plecat; selectorul de fișiere închis fără fișier șterge alegerea (`cancel`).
- **Focusul intrat într-un cadru e un gest în afara ferestrelor:** cu un clic, alegerea și elementul ținut se uită; intrat
  cu Tab (ultima tastă din pagină), cadrul se ține, ca un element ales din tastatură. Pagina vede doar `blur` pe fereastră,
  cu cadrul ca element activ; selectorul de fișiere ia și el focusul, dar nu e un cadru, deci alegerea lui „Importă” trece
  de el (proba trimite acum acest `blur`, deci W04 din v-9 se întoarce ca V06).
- **Ferestrele nu-și mai întorc singure focusul:** biblioteca extensiilor (pleca pe piesa de puzzle și deschisă cu mausul),
  „Din desen…” și „Trimite un fișier…” ale imprimantei (pleacă pe buton doar deschise din tastatură, un clic cu `detail` 0).
  Instalarea scoate inerția aplicației în aceeași randare cu plecarea ferestrei, ca `focusInapoi` să aibă unde pune focusul.
- **Adresele** `#instaleaza=` și `#biblioteca=` deschid ferestre fără gest: nu iau nimic de la un rând fără fereastră, iar
  după o tastă pe Extensii, focusul revine acolo (probat).

Pornirea, neschimbată (117,357 kB; cu ușa și cu Atelierul 124,666 / 125). Proba întâi, roșie pe v-9 (afară de rândul oprit,
acoperit atunci de tragerea fișierului): `tastatura.ferestre.spec.ts`, `trenulet.desen.spec.ts`, `imprimanta.spec.ts`,
`biblioteca.spec.ts`. **Otrăvurile:** `test/otravuri/28.1v-10.py`, 15 / 15 (V03 și V08 scăpaseră întâi: o tastă dată înaintea paletei, care vine leneș, cădea pe pagină, iar rândurile „Exportă…” n-aveau probă; acum probele așteaptă paleta, iar Enter pe „Raportul foilor” e probat); W01–W03 (28.1v-9) și P04 (3.Xh-3) retrase, codul lor a
plecat; Y07, Y08 (28.1v-7) și Z01, Z02 (28.1v-8) mutate pe codul nou, 4 / 4. W05 și Y09 rămân retrase: un rând fără fereastră sau
oprit nu mai pune nicio alegere, deci „ultima tastă” n-ar schimba nimic.

## Implementarea (28.1↑v-11): gestul pleacă împreună cu acțiunea

Recenzia lui 28.1↑v-10 a găsit lista rândurilor cu fereastră (`data-fereastra`) greșită în ambele sensuri: „Salvează în
fișier” deschide „Proiectele” pe un proiect nelegat, dar nu era în listă; Easy 3Draw era în listă, dar instalată nu deschide
nicio fereastră, iar alegerea rămasă o lua fereastra de după (un `.zip`, `#biblioteca=`, o lucrare primită). O listă scrisă
dinainte nu poate ști ce face un rând în starea de acum, deci a plecat. În locul ei:

- **Gestul pleacă împreună cu acțiunea** (`src/ui/gestActiune.ts`, în pornire, doar un obiect). Paleta pune gestul cu care
  s-a ales rândul (Enter: tastatura; clic: mausul) în `gest.acum` cât rulează acțiunea și îl uită în `finally`. Paleta e o
  fereastră, deci evenimentele ei nu mai trec prin `focusInapoi`; rândurile nu mai poartă nimic.
- **Deschizătorul ferestrei spune că a cerut-o** (`gest.ceruta()`, cu gestul de acum), sincron, în timpul acțiunii:
  importul (înaintea selectorului de fișiere), raportul, exportul, Aspectul, Frezele mele, Setări, Proiectele, biblioteca,
  biblioteca unei extensii lipsă și extensia din fișier. „Salvează în fișier” ia gestul înaintea promisiunii și îl dă
  ferestrei din ea (`gest.ceruta(gestCerut)`). Un rând care, în starea de acum, nu deschide nimic nu lasă nimic în urmă,
  deci o fereastră venită fără gest nu mai are ce lua. `focusInapoi` ține gestul cerut până apare fereastra (ferestrele vin
  leneș); un gest în afara ferestrelor sau selectorul de fișiere închis fără fișier (`cancel`) îl uită.
- **Focusul dus înapoi de aplicație nu e un gest.** Când `focusInapoi` întoarce focusul într-un cadru (o extensie intrată
  cu Tab), pierderea focusului ferestrei se socotește tot intrare din tastatură (clipa ei e a unui Tab), deci cadrul se ține
  și la al doilea ciclu (înainte, doar o dată).
- **Tab contează doar imediat:** un `blur` spre un cadru se socotește intrat cu Tab doar în 50 ms de la tastă; un clic în
  cadru, mai târziu, nu-l mai ține (înainte, Tab rămânea „ultima tastă” până la alta).
- **Probele cu selectorul de fișiere** (`imprimanta.spec.ts`, „Trimite un fișier…”; `tastatura.ferestre.spec.ts`)
  ascultă `filechooser` înaintea paginii: Playwright pornește interceptarea selectorului abia la primul ascultător, iar sub
  încărcare tasta o lua înainte (3 din 12 cu procesorul ocupat); cu ascultătorul pus întâi, 16 / 16.

Pornirea: 117,395 kB; cu ușa și cu Atelierul **124,691 / 125** (v-10: 124,666, deci +0,025 kB: obiectul `gest` și cele
nouă cereri din aplicație). Încercate, fără câștig: `ceruta` ca funcție exportată (124,730), o singură cerere pentru import
și export (124,693), `Object` ca funcție goală (124,694); prima variantă, cu gestul pus de `executa` aplicației,
dădea 124,786. Proba întâi, roșie pe v-10: `tastatura.ferestre.spec.ts` (Ctrl+S cu Enter și cu un clic; Biblioteca și Easy 3Draw
lipsă cu Enter; Setări din meniul contului după „Grila”; „Exportă”), `trenulet.desen.spec.ts` (două cicluri cu Tab; Tab,
apoi un clic în cadru; Easy 3Draw instalată, apoi biblioteca din adresă). **Otrăvurile:** `test/otravuri/28.1v-11.py`
(G01–G12: gestul nepus sau neuitat de paletă, întoarcerea socotită gest, Tab fără clipă, gestul luat după promisiune,
fiecare deschizător fără cerere), 12 / 12; V01–V03, V08, V09 (28.1v-10) retrase, codul lor (lista rândurilor, Tab ca
ultimă tastă) a plecat; Z01, Z02 (28.1v-8) retrase, evenimentele paletei nu mai ajung în `focusInapoi`; mutate pe codul nou:
V04–V07 (28.1v-10), Y07, Y08 (28.1v-7), V07 (28.1v), U10 (11.6), E06 (3.Cu-3), 10 / 10.

## Implementarea (28.1↑v-12): mărunțișurile recenziei lui 28.1↑v-7…v-11

Recenzia independentă a lui v-7…v-11 n-a găsit nimic important; mărunțișurile ei, toate făcute:

1. **Gestul luat înaintea promisiunii lui Ctrl+S** se aplică doar dacă între timp n-a fost alt gest în afara ferestrelor și nu
   e deschisă altă fereastră (altfel, cu „Setări…” deschise cu mausul cât se aștepta, „Proiectele” veneau peste ele cu gestul
   „tastatura”, iar focusul ajungea la urmă pe Cont; cu „Proiectele” deja deschise, gestul rămânea agățat). Numărătoarea e a
   lui `focusInapoi` (crescută la fiecare gest în afara ferestrelor), iar paleta, punând `gest.acum`, o ține minte (un setter
   pus de `focusInapoi`, în bucata editării): aplicația nu s-a schimbat, deci pornirea nici ea. O cerere cu gestul de acum
   (sincronă) trece ca înainte.
2. Comentariile din `gestActiune.ts` și `focusInapoi.ts` spun că `gest.acum` îl pune paleta.
3. **Deschizătorii rămași au proba prin paletă și otrava lor:** Frezele mele, Setări, Proiectele și „Instalează din fișier”
   (H10–H13), deci fraza din v-11, „fiecare deschizător fără cerere”, e acum adevărată. Ștergerile de apărare ale gestului
   așteptat (în `keydown`, `pointerdown`, evenimentul barei, intrarea în cadru) sunt practic echivalente cât fereastra cerută
   apare înaintea oricărui gest al omului: la un gest în afara ferestrelor, numărătoarea oprește oricum o cerere de după, iar
   `inFereastra` se uită odată cu ele; nu au otravă separată.
4. **O fereastră deschisă dinăuntrul alteia ia gestul care a deschis-o:** `focusInapoi` ține gestul ultimei atingeri dintr-o
   fereastră deschisă (`inFereastra`: o tastă, sau o apăsare de maus) și îl dă ferestrei care apare cât el e ținut; se uită
   când nu mai e deschisă nicio fereastră. Exportul deschis din tastatură, un clic pe „Raportul foilor” din el, Escape:
   focusul rămâne pe pagină (înainte, pe butonul exportului). Fără nimic de cerut în fiecare fereastră-copil, deci fără
   cod nou în pornire. Gestul stă cu fiecare fereastră, iar focusul se întoarce cu gestul ultimei închise, după care nu mai
   rămâne niciuna: manualul deschis cu F1 din „Frezele mele” (deschise cu mausul) nu mai schimbă gestul lor, deci la
   închiderea lor focusul rămâne pe pagină (găsit la porți, de proba frezelor; otrăvurile H15, H16).
5. **O singură regulă pentru un clic fără mișcare de maus:** un clic cu `detail` 0 (din tastatură, sau de la un cititor de
   ecran) pe un rând al paletei e tastatura, ca la ferestrele imprimantei.
6. Manualul spune regula, la începutul capitolului scurtăturilor, în ambele limbi.
7. **Tab: un semn, nu o fereastră de timp.** Semnul se pune la Tab (și când `focusInapoi` duce el focusul înapoi) și se
   șterge la primul focus care nu intră într-un cadru, la orice apăsare, la orice altă tastă și când pierderea focusului spre
   cadru îl folosește. Abatere de la recenzie, care cerea ștergerea în sarcina următoare (`setTimeout(…, 0)`): cadrul
   extensiei e izolat, deci rulează în alt proces, iar pierderea focusului ferestrei spre el vine fără ordine față de
   sarcinile paginii. Cu `setTimeout`, completul a căzut la proba celor două cicluri cu Tab prin cadru (`trenulet.desen`,
   „ciclul 1”): semnul se ștersese înaintea pierderii focusului. Fără timp, semnul nu depinde de cât țin ascultătorii.

Găsit la probe: unealta de pe pânză oprește apăsarea la captură pe fereastră (`stopImmediatePropagation`), deci un clic pe
desen nu ajungea în `focusInapoi`, care asculta pe `document`. Acum apăsarea se ascultă pe fereastră, iar `focusInapoi` se
instalează când se încarcă modulul editării, înaintea efectelor uneltelor (deci ascultătorul lui e primul); otrava H09.

Găsit sub încărcare, la porți: o fereastră se vedea înainte să-și asculte Escape-ul. Ascultătorul comun
(`useEscapeFereastra`) se punea într-un efect obișnuit, adică după desen; Escape-ul apăsat chiar după deschidere, înaintea lui
și înaintea focusului mutat în fereastră, se pierdea (biblioteca deschisă din paletă rămânea deschisă). Acum se pune în
același commit cu fereastra (`useLayoutEffect`), deci orice fereastră prin el, cât se vede, își ascultă deja tasta. Proba
(`escape.spec.ts`): un `MutationObserver` apasă Escape chiar când fereastra intră în pagină (Setări, biblioteca), roșie pe
codul de dinainte; otrava H14 (`test/otravuri/28.1v-12b.py`).

Pornirea, neschimbată (cu ușa și cu Atelierul 124,691 / 125). Proba întâi, roșie pe v-11 (cinci din șase; a șasea, cea a
deschizătorilor rămași, doar acoperă): `tastatura.ferestre.spec.ts` (Ctrl+S ținut, cu „Setări…”, cu un clic pe pagină și cu
biblioteca din adresă între timp, iar cu un clic sau cu o tastă pe un buton; raportul din export; clicul cu `detail` 0).
**Otrăvurile:** `test/otravuri/28.1v-12.py`, 13 / 13 (H03 și Z05 scăpaseră întâi: un clic pe pânză nu ține niciun element,
deci o întoarcere greșită nu se vedea, iar o tastă se deosebește doar după un clic pe rândul paletei; acum le prind probele cu
Grila); mutate pe codul nou: G03, G04, G12 (28.1v-11), V07 (28.1v-10), R02 (28.1v-3), W01 (28.1v-5), Y03, Y08 (28.1v-7),
Z03, Z05 (28.1v-8), 11 / 11.

## Implementarea (28.1↑v-13): rădăcina schimbată a importului și mărunțișurile recenziei lui 28.1↑v-12

Recenzia lui v-12 a găsit o regresie față de v-11, cu reparația mică, și cinci mărunțișuri; toate făcute:

1. **O fereastră care își schimbă rădăcina nu mai ia gestul clicului dat în ea.** Importul înlocuiește rădăcina `aria-modal`
   (DialogImport ↔ relieful ↔ modelul 3D sau vectorii lui, și la fiecare fișier din coadă), iar v-12 socotea rădăcina nouă o
   fereastră deschisă dinăuntrul alteia: „Importă” cu Enter, un PNG, un clic pe „Relief”, Escape lăsa focusul pe pagină (pe
   v-11 revenea pe „Importă”). Dintre cele două reparații propuse, am ales-o pe a doua: într-un lot de mutații, o fereastră
   adăugată cu același `aria-labelledby` ca una scoasă îi moștenește gestul, iar clicul dat în ea nu mai e ținut pentru o
   fereastră de după. Motivele: stă toată în `focusInapoi` (adus cu editarea, deci pornirea nu se atinge); React face
   înlocuirea într-un singur commit, deci într-un singur lot; o rădăcină comună ar fi cerut refacerea a patru ferestre.
   Exportul → raportul au titluri deosebite, deci raportul rămâne o fereastră nouă, cu gestul lui.
2. **Numărătoarea unei cereri întârziate se ia când se citește gestul** (`gest.acum`, citit de Ctrl+S înaintea promisiunii),
   nu când paleta îl pune: o a doua acțiune din paletă, venită cât se aștepta, o refăcea, iar cererea veche trecea (la fel și
   pe v-11). Fără `gest.ia()` în pornire: getter-ul lui `gest.acum` e pus de `focusInapoi`, deci aplicația nu s-a schimbat,
   iar invarianta („n-a fost alt gest între timp”) se ține de la citire.
3. **Tasta se ascultă pe fereastră, la captură, ca apăsarea:** Escape, Backspace, Delete opriți de o unealtă (un arc început,
   o cotă, meniul de clic dreapta) rămân gesturi.
4. **Semnul lui Tab, la întoarcerea focusului, doar pentru un cadru:** un buton pe care `focus()` nu-l ia nu mai lasă semnul
   agățat. Abatere de la recenzie, care cerea semnul doar după ce focusul a intrat: în cadrul izolat, focusul intră asincron,
   deci după `focus()` elementul activ nu e încă cadrul (proba celor două cicluri cu Tab a căzut așa). Nicio cale a
   aplicației nu duce azi focusul înapoi pe un buton care nu-l poate lua, deci partea aceasta n-are probă.
5. **Ascultătorul Escape și Suspense:** `useEscapeFereastra` (cu `useLayoutEffect`, din v-12) își scoate ascultătorul cât o
   soră se încarcă sub același Suspense și îl pune la loc în ordinea din JSX. Regula: o fereastră care se poate deschide peste
   alta stă mai jos în JSX decât ea, deci revine tot deasupra. Azi e adevărată pentru toate ferestrele din `App.tsx`.
6. **Otrava O8 a recenziei** (fără `tab = false` la apăsare) e practic echivalentă: o apăsare pe pagină mută focusul pe alt
   element (`focusin`, care șterge semnul) sau pe `body`, iar în cadru nu ajunge (pagina nu vede apăsarea din cadrul izolat).

Pornirea, neschimbată (cu ușa și cu Atelierul 124,995 / 125, cât `main`). Proba întâi, roșie pe v-12:
`tastatura.ferestre.spec.ts` (Importă din tastatură, un PNG, clic pe „Relief”, Escape; cu martorul fără clic; Ctrl+S cu
„Grila” din paleta redeschisă cu mausul cât se așteaptă; Ctrl+S cu Escape oprit de unealta Arc).
**Otrăvurile:** `test/otravuri/28.1v-13.py` (I01, I02, I04, I05), prinse 4 / 4; mutate pe codul nou și prinse: H01, H02, H04
(28.1v-12), H16 (28.1v-12b), G03 (28.1v-11), R01 (28.1v-3), 6 / 6. Semnul lui Tab n-avea otravă (I03 a căzut); o are în
28.1↑v-14 (J02). Invarianta de la punctul 2 („se ține de la citire”) e adevărată doar cu o singură cerere în zbor: v-14 o
îndreaptă.

## Implementarea (28.1↑v-14): mărunțișurile recenziei lui 28.1↑v-12…v-13

Recenzia celor două felii a zis că se pot uni (unirea 377) și a lăsat patru mărunțișuri, toate făcute:

1. **Fiecare cerere întârziată își ține numărătoarea.** Cu v-13, numărătoarea cererii era una singură pe pagină, refăcută la
   fiecare citire a lui `gest.acum`: o a doua cerere Ctrl+S, pornită cât prima era în zbor, o reînarma și pe prima, care
   trecea uneori (măsurat de recenzent: 3 din 4 și 1 din 4). Acum, citit, `gest.acum` dă cererea, `{ g, n }`: gestul cu
   numărătoarea din clipa citirii, ținute de cerere; `gest.ceruta(cerere)` o aplică doar dacă de atunci n-a fost alt gest și nu
   e deschisă altă fereastră. Abatere de la forma propusă (`gest.ia()` și `gest.ceruta(g, n)`): ar fi adăugat ~20 de octeți în
   pornire (`gestActiune.ts` și `App.tsx`, măsurat), deci cererea vine din același getter, pus de `focusInapoi`; aplicația nu
   s-a schimbat, iar tipul lui `gest.acum` spune că, citit, poate fi o cerere. Invarianta de la v-13, punctul 2, e acum adevărată
   cu oricâte cereri în zbor.
2. **Regula titlului, scrisă și păzită.** Lângă moștenire (`focusInapoi.ts`): id-ul din `aria-labelledby` e al unei singure
   ferestre și același pe toate rădăcinile ei. Paza: `test/unit/ferestre.titluri.test.ts` citește rădăcinile modale din cod și
   cere ca un titlu pus pe rădăcinile din mai multe fișiere să fie în lista lui (azi doar `import-titlu`, cu cele patru
   rădăcini ale importului); un titlu care nu se poate citi din cod cade, afară de cele două cadre comune, citite din apelurile
   lor (`<Fereastra test="…">` al extensiilor, `<Fereastra id="…">` al raportărilor). **Paza a găsit o ciocnire:** raportarea
   din meniul contului folosea `raport-titlu`, titlul raportului foilor; acum e `raportare-titlu`. Bănuiala recenzentului
   (`extensii-adresa` → `extensii-instalare`) **nu e adevărată** (îndreptat în 28.1↑v-15): `InstalarePachet` întoarce
   `<Fereastra>` pe același loc, deci React refolosește rădăcina și schimbă doar `aria-labelledby`. Fereastra rămâne aceeași,
   cu gestul ei: o tastă pe Extensii, apoi „Descarcă” cu mausul, la Escape focusul revine pe Extensii.
3. **Antetul listei 28.1v-13** spune acum ce face codul (semnul doar pentru un cadru, pus înaintea lui `focus()`), iar fișa și
   ADR-ul spun câte otrăvuri v-13 au fost prinse.
4. **Semnul lui Tab are probă:** paleta deschisă din tastatură de pe butonul ei, butonul ascuns înainte de Escape, apoi un clic
   în cadrul lui Easy 3Draw și biblioteca din adresă: la Escape, focusul rămâne pe pagină (`trenulet.desen.spec.ts`; verde pe
   v-13, roșu pe v-12, după recenzent). Fișierul probei recenzentului stătea în containerul lui, deci proba e scrisă din nou.

În plus, proba ferestrei deschise la pornire, înaintea modulului editării (`/#biblioteca=trenulet`): la Escape, focusul rămâne
pe pagină (verde: `focusInapoi` nu vede fereastra, deci nu-i dă niciun gest).

Pornirea, neschimbată (cu ușa și cu Atelierul 124,419 / 125; cifra de 124,829 scrisă aici întâi era greșită, v-15). Probele întâi, roșii pe v-13: cele două cereri
Ctrl+S în zbor, în ambele ordini (11 din 12 căzute pe codul de dinainte), și paza titlurilor (cade pe `raport-titlu`).
**Otrăvurile:** `test/otravuri/28.1v-14.py` (J01–J03); mutate pe codul nou: H01, H02, H04 (28.1v-12), G12 (28.1v-11),
I04 (28.1v-13).

## Implementarea (28.1↑v-15): recenzia lui 28.1↑v-14

1. **Cererea citită înaintea modulului editării.** Înainte de `focusInapoi` (vine cu editarea), `gest.acum` e un șir: Ctrl+S
   ales cu Enter din paletă înaintea editării ducea un `'tastatura'` fără numărătoare, care trecea și după un gest nou (un clic
   pe „Grila”), deci la Escape focusul revenea pe „Grila” (regresie față de v-13). Acum un gest dat ca șir lui `gest.ceruta` e o
   cerere citită la numărătoarea 0; fără argument, `gest.ceruta()` ia gestul de acum, ca până acum. Proba ține bucățile
   editării și ale lui Ctrl+S, cu ordinea rea forțată (roșie pe v-14).
2. **Gestul ține de rădăcina DOM.** Adresa → instalarea extensiei e aceeași rădăcină, cu alt titlu (React o refolosește), deci
   aceeași fereastră, cu gestul ei; titlul contează doar când rădăcina e înlocuită (importul). Textul lui v-14 de mai sus e
   îndreptat, iar purtarea e fixată de o probă. Nu facem din pasul instalării o fereastră nouă: omul e în aceeași fereastră.
3. **Paza titlurilor** citește etichetele JSX întinse pe mai multe rânduri, `aria-modal={true}` și rădăcinile `<dialog>`
   (Manualul); numără rădăcinile, nu fișierele (două ferestre ale raportărilor pe același titlu cad), socotește `<Fereastra
   test>` la fișierul apelant, cere un `test` literal și cade la o intrare a listei rămasă fără rădăcini. Lista ține acum și
   instalarea extensiei (zece rădăcini, din `Instalare.tsx`). Ce nu vede (o componentă nouă cu titlul ca proprietate, rădăcini
   fără JSX, paginile din afara editorului) e scris în comentariul ei.
4. **Cele două cereri în zbor:** proba forțează ordinea rea, prima cerere (cea veche) își face `gest.ceruta` după a doua, dar
   înainte să apară fereastra (ține lista bazelor a primei cereri și bucata „Proiectelor”), deci I04 e prinsă mereu, nu 3 din 6.
5. **Fereastra de la pornire:** proba ține bucata editării până apare biblioteca, deci merge pe drumul din titlu.

Pornirea, neschimbată (cu ușa și cu Atelierul 124,419 / 125). **Otrăvurile:** `test/otravuri/28.1v-15.py` (K01–K15).
