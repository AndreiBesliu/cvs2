# ADR 0395: Ocolirea mandrinei: traseul ridicat unde ar atinge

**Starea:** acceptat pe 10.12.2026, cu toate recomandările: „mergem cu recomandarile tale” (owner-ul, pe 10.12, ~08:00,
transmis de sesiunea principală), adică 1a–5a. Propus în aceeași zi, în sesiunea cloud a liniei frezelor (ramura
`wip/16.B-etapa16`). Ocolirea a fost lăsată pe dinafară în ADR 0392 §6 („ar schimba ce face mașina; mai târziu, cu un ADR al
ei”); pe 09.12, owner-ul hotărâse că „ocolirea rămâne doar ADR”. Feliile 21.D↑a–d pornesc pe aceeași ramură, peste lotul ei.
**Mișcă mașina:** întâi oracolul cu invariantele din §2, apoi codul; la sfârșitul fiecărei felii, proba owner-ului pe mașină,
întâi în aer. Ocolirea nu are rând în prag (rândul 100 spune „fără ocolire”); e o adăugire peste el.

## Ce e azi

- **Judecata coliziunii** (ADR 0392 §2, `judecaColiziunea` în `src/sim/coliziune.ts`): la export, în workerul CAM, mutările de
  sub prag se taie pe câmpul foii în bucăți de cel mult 4 celule (1 mm la celula de 0,25). Înaintea fiecărei bucăți, ansamblul
  (coada, mandrina, motorul, cu marja) se judecă pe lemnul de atunci. Verdictul spune, pe operație, freză și parte, prima
  atingere și pe cea mai mare: locul și **cât lipsește**.
- **Ce face verdictul** (ADR 0392 §3): pe relief și pe model, Exportă e oprit, fără „oricum”. Omul alege o freză care iese mai
  mult din mandrină, micșorează adâncimea sau verifică măsurile din Setări. Pe 2D, Exportă e oprit, dar are „Exportă oricum”.
- **Programul nu se schimbă niciodată**, cu sau fără judecată: G-code-ul iese octet cu octet.
- **Proprietatea care face ocolirea simplă:** pe o bucată, lipsa unei părți e v − (z + h_jos − m). Cu Z-ul de jos al bucății
  ridicat cu L, lipsa scade exact cu L. Deci o bucată ridicată cu cea mai mare lipsă a ei nu mai atinge, pe lemnul de atunci.

## Ce fac alții (referință funcțională)

Programele CAM 3D care țin suportul sculei nu doar semnalează atingerea. Unele ridică sau taie traseul acolo unde suportul ar
atinge, lasă lemn în locul acela și îl arată ca suprafață netăiată. Altele propun o sculă scoasă mai lung. Fără cod, texte sau
interfață copiate.

## Decizia

### §1 Ce face ocolirea (întrebarea 1)

**Bucata care ar atinge urcă pe Z exact cât lipsește, pe lemnul de atunci, apoi se taie ridicată.** Pe o operație ocolită,
programul se parcurge în ordinea lui, ca în judecata din ADR 0392 §2:

1. pe fiecare bucată, L_b = cea mai mare lipsă a ei (0 când nu atinge), rotunjită în sus la zecimalele postului (0,001 mm), ca
   valoarea scrisă să nu coboare sub cea socotită;
2. bucata devine z′ = z + L_b la ambele capete, adică urcă întreagă cu aceeași valoare;
3. bucata ridicată se taie pe câmp, iar bucata următoare se judecă pe lemnul de după ea.

Bucățile cu L_b = 0 rămân cum sunt. Două bucăți vecine ridicate diferit se leagă printr-o mutare de tăiere pe același XY:
urcarea, cu avansul de tăiere, iar coborârea, cu avansul de plonjare (regula din ADR 0312, existentă). Ce n-a fost atins rămâne
pe mutările lui de azi, iar o mutare întreagă fără nicio bucată ridicată se scrie neîmpărțită.

**Ridicarea lasă lemn.** Acolo, suprafața tăiată nu e modelul: e mai sus, cu cel mult ridicarea. §5 spune cum se arată.

### §2 Invariantele (oracolul le judecă pe programul ocolit)

1. **Nimic nu atinge.** Judecata din ADR 0392 §2, pe programul ocolit, nu găsește nicio atingere.
2. **Niciodată sub traseul de azi.** Pe fiecare punct, z′ ≥ z. Finisarea nu taie în model, iar degroșarea nu taie din adaos.
3. **Niciodată mai adânc decât pasul pe trecere, pe lemnul de atunci.** O trecere ridicată lasă lemnul mai sus decât îl
   așteaptă trecerea următoare. Dacă acolo partea nu mai atinge (lemnul care o oprea a fost tăiat între timp), freza ar coborî
   cu mai mult decât pasul. Deci o bucată care trece pe lângă lemn lăsat de o ridicare se ține și la z′ ≥ v_max − p, unde v_max
   e cel mai înalt lemn de sub freză și p, pasul operației. Regula se aplică doar unde lemnul e mai sus decât ar fi fost fără
   ocolire: pe un program fără ridicări, nimic nu se mută.
4. **Nicio rapidă prin lemn.** O rapidă de sub fața plăcii care ar trece prin lemnul lăsat (o legătură între două linii ale
   finisării) se scrie altfel: urcarea la Z sigur, rapida sus, coborârea cu avansul de plonjare.
5. **Ce nu se atinge iese octet cu octet.** O operație fără atingeri iese ca azi. Fără ocolire aleasă, tot programul iese ca
   azi, la fel ca verdictele.

### §3 Unde (întrebarea 2)

**Doar pe finisarea și degroșarea pe relief și pe model.** Programul lor are doar linii (G1), deci o bucată ridicată rămâne o
linie, iar ridicarea lasă lemn pe o suprafață care oricum nu e exactă (câmpul conservativ). Pe 2D (profil, buzunar, V-carve,
găurire), ocolirea nu se oferă: un profil prin foaie ridicat nu mai desprinde piesa, iar un buzunar ridicat are fundul strâmb.
Acolo rămân refuzul și „Exportă oricum”.

### §4 Cum se cere (întrebarea 3)

**În verdictul exportului, la export, fără să intre în document.** Lângă refuzul de pe relief și model, butonul **„Ocolește
(lasă lemn)”**. Alegerea ține doar de exportul acela, ca „Exportă oricum” pe 2D. La exportul următor, verdictul vine din nou,
deci un program ocolit nu iese niciodată fără ca omul să fi văzut lista. **Fără schemă nouă.** Antetul G-code-ului spune
ocolirea: „(ocolire: N locuri, cel mult X mm)”.

### §5 Ce se spune (întrebarea 4)

- În Rezultat, **lista locurilor ocolite**, pe operație, freză și parte: ridicarea cea mai mare, unde (X, Y) și lungimea
  traseului ridicat, cu „Du-mă la …” la operație.
- În vederea 3D, **„Tăiat” arată lemnul lăsat**, fiindcă simularea e a programului ocolit.
- În raportul foilor: „atenție”, nu greșeală.

### §6 Lungimea liberă propusă (întrebarea 5)

**Pe fiecare freză atinsă, verdictul spune și ce ar ajunge**, fără să schimbe nimic:

- la mandrină și la motor: „scoate freza cu încă X mm”, unde X e cea mai mare lipsă a părții;
- la coadă: „o freză cu tăișul mai lung cu X mm”.

Nu mută mașina, deci e prima felie și poate veni și fără ocolire.

### §7 Ce nu se face

- Înclinarea sculei (axa a 4-a sau a 5-a).
- Ocolirea pe 2D și pe prinderi (cleme, menghine).
- Ridicarea lină, cu rampe între bucăți: bucățile au cel mult 1 mm, iar coborârea merge cu avansul de plonjare.
- Săritul peste loc la Z sigur (§1 ridică doar cât lipsește).

## Întrebările (recomandarea în față; răspunsul: 1a–5a)

1. **Ce face ocolirea:** a) ridică bucata exact cât lipsește, pe lemnul de atunci (recomandat); b) sare peste loc: urcă la Z
   sigur, trece, coboară (mai mult lemn lăsat, mai mult aer); c) nimic automat, doar lungimea liberă propusă (§6).
2. **Unde:** a) doar pe finisarea și degroșarea pe relief și pe model (recomandat); b) și pe 2D.
3. **Cum se cere:** a) în verdict, pe exportul acela, fără document (recomandat); b) un câmp pe operație, în document (o schemă
   nouă, după v44); c) mereu, singură, cât freza are lungimea liberă.
4. **Ce se spune:** a) lista din Rezultat, vederea 3D și antetul (recomandat); b) doar antetul.
5. **Lungimea liberă propusă în verdict:** a) da, ca primă felie, fără să mute mașina (recomandat); b) nu.

## Feliile

| Felia | Ce | Mișcă mașina |
| --- | --- | --- |
| 21.D↑a | Lungimea liberă propusă în verdict (§6): pe fiecare freză atinsă, cât ar trebui scoasă sau cât de lung ar trebui tăișul | nu |
| 21.D↑b | Oracolul independent al ocolirii (`test/oracles/ocolire.ts`, scris întâi, fără importuri din `src/`), cu cazurile pe hârtie: valea îngustă și adâncă cu mandrina Ø32, peretele înalt lângă o finisare, degroșarea ridicată și finisarea de după ea, legătura dintre linii prin lemnul lăsat; ocolirea pură (`src/sim/ocolire.ts`, peste judecata din `coliziune.ts`), fără interfață | nu (doar programe în probe) |
| 21.D↑c | În export: „Ocolește (lasă lemn)” în verdict, workerul, antetul, lista din Rezultat, simularea programului ocolit, manualul, e2e | da: proba pe mașină, întâi în aer |
| 21.D↑d | Partea ocolirii pe o placă: o vale îngustă tăiată cu o freză scoasă scurt, cu lemnul lăsat prezis de oracolul simulării și măsurat | da |

### Implementarea

- **21.D↑a** (10.12): sub lista atingerilor din verdict, **Ce ar ajunge, pe lemnul din proiect**, câte un rând pe freză
  atinsă, în ordinea numerelor T: „scoate freza din mandrină cu încă X mm” (X = cea mai mare lipsă a mandrinei și a motorului,
  pe toate operațiile frezei: ridicarea lor cu X scade exact cu X lipsa amândurora), „ia o freză cu tăișul mai lung cu Y mm”
  (Y = cea mai mare lipsă a cozii), sau amândouă. Rotunjite în sus la 0,1 mm, ca valoarea spusă să ajungă; un rest sub 1e-7 mm
  (zgomotul calculului) nu urcă la zecimea următoare. Pe o freză judecată pesimist (copii cu lungimi diferite pe același T,
  ADR 0392), X e față de lungimea cea mai mică. Calculul, pur, în `src/ui/propuneriColiziune.ts`; programul nu se schimbă.
  Probele întâi: pe hârtie (`coliziune.propuneri.test.ts`) și în fereastră (`coliziune.export.spec.ts`: 6 mm la mandrină, 24
  la motor; `coliziune.relief.spec.ts`). Otrăvurile `21.D-a.py`, 10 / 10, plus martorul.
