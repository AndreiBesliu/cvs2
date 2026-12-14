# ADR 0185 — Anvelopa pe normală

**Starea:** propus pe 14.12.2026, de linia tăierii și conversiei (ramura `wip/10.3p-legare`), la cuvântul sesiunii
principale („Scrie ghidarea 3c (de pildă pe normală) ca ADR propus, din intervalul liniei tale, cu întrebările pentru owner
și recomandarea ta, fără cod”), după „ok, continua” al owner-ului din 14.12. **Fără cod până la răspunsuri.**
**Pornește de la:** ADR 0184, întrebarea 3, varianta c („și „pe proiecție” (fiecare punct pe normala ghidului), ca o felie
nouă”), lăsată deoparte pe 12.12 („mergem cu recomandarile tale si la cele vechi”: rămâne ce e implementat).
**Se face (după răspunsuri):** felia 10.6↑d, a treia ghidare a anvelopei. **Nu se face aici:** anvelopa „vie” (ADR 0184,
2c: ar cere legătura ghidurilor în document, deci schemă nouă) și anvelopa pe relief (10.6↑c, a liniei reliefului).
**Documentul:** neschimbat (forma deformată rămâne o cale obișnuită). **Programul:** neschimbat (doar geometria desenului,
la clicul omului). **Pornirea:** +0 kB (codul stă în modelul conversiei, în workerul CAM, și în bucata panoului Convertește).

## Problema

Cele două ghidări de azi (ADR 0184 §3) amestecă cele două ghiduri: P = (1 − v) · J(u) + v · S(u). Pe un arc, punctul de sus
al unei litere se duce spre punctul de la aceeași fracțiune a ghidului de sus, nu „drept în sus” față de arc: cu ghiduri de
lungimi diferite (două arce concentrice, de raze diferite), literele stau drepte pe ghidul de jos doar dacă ghidurile sunt
paralele; altfel se înclină, cu atât mai mult cu cât un ghid e mai lung decât celălalt. Un desen de pe o plăcuță rotundă,
un text pe un arc lat sau o bordură pe o margine curbă cer ca fiecare coloană a formei să rămână perpendiculară pe ghidul
de jos, iar ghidul de sus să dea doar înălțimea.

## Propunerea (recomandarea liniei)

1. **Încă o ghidare, „Pe normală”**, în blocul Anvelopă al panoului Convertește, lângă „Pe lungimea ghidurilor” și „Pe X”:
   aceleași ghiduri (ultimele două forme alese), aceeași alegere a celui de jos (media y pe lungime), același buton.
2. **Harta:** u = (x − x0) / (x1 − x0), v = (y − y0) / (y1 − y0), ca azi. J(u) e punctul de la fracțiunea u din lungimea
   ghidului de jos (ca „Pe lungimea ghidurilor”), n(u) normala lui spre ghidul de sus, iar h(u) distanța de la J(u), pe
   normală, până la prima trecere prin ghidul de sus. Punctul ajunge în **P = J(u) + v · h(u) · n(u)**. Ghidul de sus dă doar
   înălțimea fiecărei coloane; lungimea lui nu contează.
3. **Unde normala nu se poate urma, refuz cu motiv**, nu o formă stricată: normala nu întâlnește ghidul de sus (`normala-iese`),
   înălțimea trece de raza de curbură a ghidului de jos pe partea concavă (coloanele s-ar încrucișa: `normala-pliu`), sau un
   colț al ghidului de jos (acolo normala sare: `normala-colt`, cu „Netezește întâi” în mesaj).
4. **Ieșirea**, ca azi (ADR 0184 §4): cubice Hermite verificate sub toleranță, cu derivata hărții prin regula lanțului (h′
   se ia prin diferențe pe tabelul înălțimilor, cu tabelul verificat el însuși sub toleranță).
5. **Textul în anvelopă** (ADR 0184, 10.6↑b): ghidarea nouă intră și în blocul textului (`ghidare: 'normala'`). Blocul nu e o
   schemă a documentului; o versiune mai veche a aplicației, care nu știe valoarea, citește blocul ca nevalid și lasă textul
   vectori, cu aceleași contururi, deci tăiat la fel.
6. **Proba:** oracolul independent al anvelopei (`test/oracles/anvelopa.ts`) primește definiția din §2, cu normala și
   trecerea prin ghidul de sus calculate pe eșantioanele lui dese; pe hârtie, un dreptunghi pe un arc de rază 100 sub un arc
   concentric de rază 130 (laturile verticale ale dreptunghiului ies pe razele cercului, iar cea de sus pe arcul de 130),
   ghidurile drepte paralele (aceeași hartă ca „Pe lungimea ghidurilor”), refuzurile din §3; corpusul din sămânță, cu
   ghidurile care nu se pliază.

## Întrebările pentru owner (recomandarea: 1a, 2a, 3a, 4a)

1. **Normala cui?** a) a ghidului de jos (recomandat: literele stau drepte pe linia pe care „stau”, ca textul pe o curbă);
   b) a liniei de mijloc dintre ghiduri (mai echilibrat când ambele ghiduri sunt curbe, dar nici jos, nici sus drept);
   c) amândouă, ca opțiuni.
2. **Unde normala nu se poate urma (iese din ghidul de sus, se pliază, un colț)?** a) refuz cu motiv (recomandat: forma
   ieșită e mereu cea așteptată, iar omul își corectează ghidurile); b) înălțimea tăiată la cea mai apropiată coloană bună
   (iese o formă, dar alta decât cea desenată); c) colțurile rotunjite singure, cu raza din toleranță.
3. **Implicitul anvelopei rămâne „Pe lungimea ghidurilor”?** a) da (recomandat: ce merge azi nu se schimbă); b) „Pe normală”
   devine implicit.
4. **Textul în anvelopă primește și ghidarea nouă?** a) da, cu valoarea nouă în bloc (recomandat: o versiune veche îl lasă
   vectori, cu aceeași tăiere); b) nu: cu „Pe normală”, textul devine vectori.

## Se redeschide dacă

- owner-ul cere anvelopa „vie” (ghidurile legate, cu schemă nouă) sau pe relief: un ADR nou;
- un desen real arată că refuzul de la §3 vine prea des (atunci varianta 2b sau 2c, ca opțiune).
