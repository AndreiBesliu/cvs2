# ADR 0380: Relief din vectori: extrudarea, Spin, Turn și Two Rail Sweep

**Starea:** propus pe 26.12.2026 de linia 3D „Extrudare, Spin, Turn” (felia 21.E↑), la cererea owner-ului din 26.12 („Vreau sa
avansam mai repede pa partea de 3d in general”), transmisă de sesiunea principală, cu linia aleasă de owner („Extrudare,
Spin, Turn (Recommended)”). La întrebările de proiectare, owner-ul a hotărât dinainte „Cu recomandările”: linia nu așteaptă
răspunsurile, implementează recomandarea fiecărei întrebări și o spune aici. Rândurile 64 și 65 din prag
(`ACOPERIRE-ARTCAM-DESKPROTO.md`), etapa 21 din `PLAN.md` (placa: „profilul extrudat, rozeta”).

**Continuă:**
- ADR 0310 §1–§3 (straturile, golul, dalele după amprentă, calculul în workere, determinist) și ADR 0311 (contractul nucleului:
  se extinde cu o cerere nouă, cele de azi rămân);
- ADR 0325 §1 (stratul din formă: vectorii aleși alături de relief, duși în grila lui la scara foii, un strat nou într-un pas de
  anulare, înălțimea de start, scara și limita);
- ADR 0320 (straturile: numele, modul, ochiul).

## Ce e azi

Din vectori se face un strat doar cu „Strat din formă”: o regiune închisă, cu înălțimea după un profil din patru (plan, în
unghi, rotunjit, cupolă) al distanței la contur. Nu se poate:
- duce un profil desenat de-a lungul unei căi (o baghetă, o ramă, un cordon pe o curbă);
- roti un profil în jurul unei axe verticale (o rozetă, o cupolă cu profilul omului, un con) sau orizontale (un balustru, un
  mâner, o formă strunjită culcată pe placă);
- întinde un profil între două curbe (Two Rail Sweep).

## Ce propun

Secțiunea nouă **Relief din vectori** în panoul Proprietăți, lângă „Strat din formă”, cu relieful ales și vectorii aleși
alături. Patru feluri: **Extrudare**, **Spin**, **Turn**, **Două șine** (Two Rail Sweep). Fiecare face un strat nou, calculat în
workerul reliefului, vizibil, deasupra celorlalte, în modul ales, într-un pas de anulare (`document.forma`), ca stratul din
formă.

### 1. Profilul

Profilul e o cale **deschisă** desenată pe foaie, citită ca un **grafic**, așa cum se vede:
- **lățimea** e pe X-ul foii, de la capătul din stânga (u = 0) la cel din dreapta (u = W);
- **înălțimea** e pe Y-ul foii, deasupra punctului celui mai de jos al profilului (baza): h(u) ≥ 0, în mm, 1:1 cu desenul;
- fiecare X are o singură înălțime: profilul nu se întoarce pe X (o latură verticală e un salt); unul care se întoarce, unul
  închis sau unul fără lățime se refuză, cu motivul;
- liniile și arcele se citesc exact (arcul, despărțit la capetele lui de pe X, dă h = c_y ± √(r² − (u − c_x)²)), cubicele
  aplatizate la 0,001 mm (T2).

Înălțimea stratului e z = min(start + scara · h, limita), ca la stratul din formă; golul, unde profilul nu ajunge.

### 2. Extrudarea

**Ce se alege:** calea și profilul. **Profilul e ultima formă aleasă** (Shift + clic), calea e cea dinaintea lui (ca la
copierea pe curbă, ADR 0066, unde curba e ultima aleasă). Calea e o singură cale, deschisă sau închisă, din linii, arce și
cubice.

**Coordonata de-a curmezișul:** s, distanța semnată de la punctul celulei la cale, pozitivă la stânga căii (privind în sensul
ei); la o cale închisă, pozitivă înăuntru (regiunea par-impar a căii, ca la stratul din formă), oricare ar fi sensul desenului.
Unde două părți ale căii vin mai aproape decât lățimea, câștigă partea cea mai apropiată (pentru un profil mai înalt la mijloc,
e chiar unirea celor două).

**Așezarea profilului față de cale:**
- **centrat** (implicit): mijlocul profilului pe cale, u = W/2 − s; privind în sensul căii, profilul se vede ca pe foaie (la o
  cale închisă, jumătatea din stânga a profilului înăuntru);
- **pe o parte:** capătul din stânga al profilului stă pe cale, iar profilul se întinde spre partea aleasă: la stânga (u = s),
  ori la dreapta (u = −s). La o cale închisă, părțile se numesc **înăuntru** și **în afară**.

**Colțurile căii:**
- **în colț** (implicit): pe partea din afară a unui colț, profilul merge pe fiecare latură până la bisectoare, ca o ramă îmbinată
  la 45°: punctul ține de latura pe a cărei parte a bisectoarei cade, adică de cea a cărei dreaptă e mai departe, deci distanța
  e max(|t_in × (p − V)|, |t_out × (p − V)|) (colțul ramei e un pătrat, nu un sfert de cerc); pe partea dinăuntru, bisectoarea
  iese singură din distanță. La un colț mai ascuțit de ~11,5° (lungimea colțului peste 10 lățimi, ca limita din SVG),
  colțul se rotunjește, ca să nu iasă un vârf fără capăt;
- **rotunjite:** profilul se întoarce în jurul vârfului (distanța la vârf).

**Capetele unei căi deschise:**
- **drepte** (implicit): tăiate perpendicular pe cale (gol în spatele capătului);
- **rotunjite:** profilul se întoarce în jurul capătului; un profil nesimetric se rupe pe prelungirea căii (o parte a lui de o
  parte, cealaltă de cealaltă).

### 3. Spin (axa verticală)

**Ce se alege:** doar profilul (ultima formă aleasă). Axa trece prin **capătul din stânga al bazei** profilului, (x_min, y_min)
pe foaie: profilul e o rază a discului. z = h(r), r = distanța la axă, pentru r ≤ W.
- **pe 360°** (implicit), ori **între două unghiuri** (în grade, de la X-ul foii, în sens trigonometric, ca restul aplicației);
  în afara sectorului, gol.

Un profil în linie de la (0, H) la (R, 0) dă un con; un sfert de cerc, o cupolă; o linie frântă, o rozetă în trepte.

### 4. Turn (axa orizontală, forma strunjită)

**Ce se alege:** doar profilul. Axa e **baza** profilului, linia orizontală y = y_min de la x_min la x_max: profilul e
silueta jumătății de sus a unei forme strunjite, culcată pe placă. z = √(r(u)² − v²), cu r(u) = h(u) raza la u și v distanța la
axă; jumătatea de jos a siluetei iese în oglindă, deci forma văzută de sus e exact profilul desenat și oglinda lui.

**Spin față de Turn:** Spin rotește profilul în jurul unei axe verticale (o rozetă văzută de sus, rotundă); Turn în jurul unei axe
din planul foii (un corp strunjit, culcat: un semicerc dă o sferă, o linie orizontală cu capetele coborâte pe axă, un cilindru
culcat).

### 5. Două șine (Two Rail Sweep)

**Ce se alege:** cele două șine și profilul: **profilul e ultima formă aleasă**, șinele cele două dinaintea lui, fiecare o cale
deschisă. Punctul de pe fiecare șină se ia după **lungimea parcursă, ca fracție** (t de la 0 la 1, pe amândouă la fel), iar
secțiunea la t e segmentul dintre cele două puncte: profilul se întinde pe lungimea lui, u = w · W, w de la 0 (prima șină) la 1
(a doua).
- **Înălțimea:** scalată odată cu lățimea locală (implicit, ca forma să-și păstreze proporțiile: h · L(t) / W), ori păstrată.
- Unde secțiunile se suprapun (șine care se încrucișează), câștigă cea mai înaltă.

### 6. Ce ține stratul

**Copt**, în prima felie: dalele, după amprentă, ca un strat din imagine; numele lui spune felul („Extrudare”, „Spin”…).
Documentul nu se schimbă (rămâne v47). Rețeta editabilă (calea, profilul și opțiunile, ca la stratul din formă, ADR 0325 §1)
vine după, cu un câmp nou al documentului, cerut sesiunii principale.

### 7. Ce nu se schimbă

- **CAM-ul:** stratul nou schimbă compusul, deci ce se taie, pe drumul de azi (finisarea, degroșarea, câmpul conservativ).
- **Pornirea:** codul nou e în workerul reliefului și în panoul Proprietăți (adus la cerere); pornirea +0.
- **Contractul nucleului:** cererea nouă `din-vectori`; refuzul ei e `forma`, cu motivul nucleului.
- **Determinismul:** doar + − × ÷ √ și comparații în `src/relief/`, sin și cos din seriile nucleului (`sinCosGrade`): aceeași
  hartă în Node și în browser.

## Feliile

| Felia | Ce face | Mișcă mașina? |
|---|---|---|
| 21.E↑a | ADR-ul, oracolul pe hârtie (cilindrul culcat, conul, sfera, torul), profilul ca grafic, extrudarea, cererea `din-vectori`, secțiunea „Relief din vectori” | prin compus (tăiat pe drumul de azi; finisarea pe cilindrul culcat, judecată de oracolul 3D) |
| 21.E↑b | Spin (pe 360° și între unghiuri) și Turn | prin compus |
| 21.E↑c | Două șine (Two Rail Sweep) | prin compus |
| mai târziu | rețeta editabilă (document nou); profilul de început și cel de capăt, cu trecerea dintre ele; centrul Spin-ului dintr-un cerc ales | — |

## Probele

- **Oracolul** (`test/oracles/reliefVectori.ts`, fără importuri din `src/`), scris din acest text: profilul eșantionat, distanța la
  cale prin forță brută (rotunjite) și prin benzile dintre bisectoare (în colț), regiunea par-impar a căii închise, Spin, Turn.
- **Pe hârtie:** extrudarea unui semicerc pe o linie = cilindrul culcat √(R² − s²); pe un cerc = jumătatea de sus a unui tor; Spin
  cu profilul în linie = un con H(1 − r / R); Turn cu un semicerc = o sferă; Turn cu un dreptunghi = un cilindru culcat.
- **Pe relief rotit, oglindit și mărit:** fiecare celulă față de oracol, la distanța de pe foaie.
- **Tăiat:** finisarea pe cilindrul culcat, judecată de oracolul 3D (nicio scobitură în model, podeaua, pasul pe material).

## Întrebările (recomandarea întâi; implementată, „Cu recomandările”)

1. **Cum se aleg vectorii:** **a) după ordinea alegerii: profilul e ultima formă aleasă (recomandat, implementat)**; b) un mod
   al pânzei cu „Alege calea” și „Alege profilul”; c) după fel (închisă = cale).
2. **Cum se citește profilul:** **a) ca grafic pe foaie, în axele foii, cu baza în punctul cel mai de jos (recomandat,
   implementat)**; b) față de coarda dintre capete (ca în unele programe: un con sau o cupolă desenate de pe axă n-ar mai ieși);
   c) din profilurile de azi (plan, unghi, rotunjit, cupolă), fără desen.
3. **Unde stă profilul față de cale:** **a) centrat implicit, cu „pe o parte” la alegere (recomandat, implementat)**; b) doar
   centrat.
4. **Colțurile căii:** **a) în colț (ca o ramă) implicit, rotunjite la alegere (recomandat, implementat)**; b) doar rotunjite
   (distanța la cale).
5. **Capetele:** **a) drepte implicit, rotunjite la alegere (recomandat, implementat)**; b) doar drepte.
6. **Spin:** **a) axa în capătul din stânga al bazei profilului, pe 360° sau între unghiuri (recomandat, implementat)**; b) axa
   în centrul unui cerc ales alături (mai târziu, ca opțiune).
7. **Turn:** **a) axa pe baza profilului, corpul culcat pe placă, jumătatea de sus (recomandat, implementat)**; b) Turn ca Spin
   cu profilul citit vertical.
8. **Ce ține stratul:** **a) copt acum, rețeta după (recomandat, implementat)**; b) rețeta din prima felie (document nou).
9. **Două șine, înălțimea:** **a) scalată cu lățimea, cu „păstrată” la alegere (recomandat)**; b) doar păstrată.

## Se redeschide dacă

- calculul pe 4000² trece de ~2 s într-un worker (ca la stratul din formă): se măsoară și se propune alt algoritm, aici;
- owner-ul vrea rețeta editabilă mai devreme (întrebarea 8, b).
