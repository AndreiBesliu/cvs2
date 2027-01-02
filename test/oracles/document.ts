/**
 * ORACOLUL documentului v9 (ADR 0034: forma „cale”), peste v8 (ADR 0032: degajările colțurilor), peste v7 (ADR 0030: intrările și ieșirile), peste v6 (ADR 0029: rampa), peste v5 (ADR 0028: urechile), v4 (ADR 0027: sensul de tăiere), v3 (ADR
 * 0025: operațiile piesei) și v2 (ADR 0024, varianta D: piese cu arbore, instanțe pe foi, cu „Precizările contractului”
 * 1–10), cu ZERO importuri din `src/`. Totul e scris din textul ADR-urilor, nu din codul aplicației: matricea, ordinea
 * elementelor și a tăieturilor în lume, migrările v1 → v2 → v3 → v4 → v5 → v6, marginile lumii și regulile de validitate au aici propria lor copie. Dacă
 * aplicația și oracolul ar citi același fișier, o greșeală acolo ar trece prin amândouă.
 *
 * Convenția matricei (aceeași ca în tot proiectul, rescrisă aici): x′ = a·x + c·y + e, y′ = b·x + d·y + f;
 * `compuneO(m2, m1)` aplică întâi m1, apoi m2; rotirea e trigonometrică, în grade.
 *
 * Din precizările ADR 0024 (le urmez literal):
 * - adâncimea se numără în niveluri, rădăcina e nivelul 1 (32 trec, 33 nu); plafoanele de noduri și de instanțe sunt
 *   totaluri pe document, cu grupurile numărate ca noduri;
 * - compunerea merge de sus în jos: M = instanța, apoi M = compune(M, nod) pentru fiecare nod de pe drum. Rotirea
 *   neexactă folosește cos(r·π/180), sin(r·π/180), cu r adus în [0, 360): un r deja în interval rămâne NESCHIMBAT
 *   (`((r % 360) + 360) % 360` l-ar muta în ultimii biți: 0,1 → 0,10000000000002274);
 * - mărimile sunt strict pozitive, 0 ≤ razaColt ≤ min(latime, inaltime) / 2, `rev` e un întreg în [0, 2⁵²] (ADR 0155,
 *   care schimbă „întreg sigur” din ADR 0024); `nume`
 *   ≤ 200 de caractere, `campuri` ≤ 200 de chei, cheia ≤ 200, valoarea ≤ 10 000 (lungimile sunt unități UTF-16, ca
 *   `string.length`);
 * - lumea e mărginită: matricea compusă a fiecărui nod față de rădăcina piesei (pornind de la identitate), |x|, |y| ale
 *   instanței și cele cel mult 100 000 de elemente în lume de pe toate foile; categoria `[margini]`;
 * - o formă cu arce (cercul, dreptunghiul cu razaColt > 0) stă doar sub o matrice compusă (față de rădăcina piesei)
 *   care e similitudine, cu toleranța 1e-12 · max(hypot(a, b), hypot(c, d), 1) și determinantul ≠ 0; o formă pe care
 *   consumatorii n-o pot desena e categoria `[forma]`. Similitudinea se judecă doar sub o matrice compusă în margini
 *   (altfel problema e deja `[margini]`);
 * - tot JSON-ul are cel mult 200 de niveluri (fiecare obiect sau listă e un nivel, documentul e nivelul 1);
 * - migrarea v1 → v2 păstrează câmpurile necunoscute ale matricei și refuză ciocnirile de nume (`[ciocnire]`).
 *
 * Din ADR 0025 (le urmez literal; alegerile mele, acolo unde textul tace, sunt marcate „ALEGERE”):
 * - `Piesa.operatii` e obligatorie și poate fi goală; `Operatie { id, tip: 'profil', noduri, scula, latura, adancime,
 *   pas }`, cu câmpurile necunoscute păstrate. ALEGERE: și cele ale sculei (regula generală din ADR 0024);
 * - id-ul operației e ca orice id și e unic între operațiile ACELEIAȘI piese (spațiu de nume separat de noduri: poate
 *   fi egal cu id-ul unui nod, iar două piese pot avea operații cu același id);
 * - `noduri`: 1–10 000 de id-uri distincte, fiecare al unui ELEMENT din arborele piesei (nu al unui grup, nu al altei
 *   piese);
 * - `scula`: `numar` întreg 1–999, `nume` text ≤ 200 (ALEGERE: obligatoriu, poate fi gol), `diametru` finit în (0, 100];
 * - `latura` ∈ { exterior, interior, pe-linie }; `adancime` și `pas` finite în (0, 1 000]. Adâncimea față de grosimea
 *   foii și „o singură sculă pe program” sunt ale CAM-ului / exportului, nu ale ușii (`sculaUnicaO` le spune motivul);
 * - plafoanele: ≤ 100 000 de operații în document (și cele ale pieselor fără instanțe), ≤ 100 000 de tăieturi în lume
 *   (suma, peste instanțele tuturor foilor, a lungimilor listelor `noduri` din operațiile piesei lor);
 * - ordinea tăieturilor: clasa (interior < pe-linie < exterior), apoi instanța (ordinea foii), apoi operația (ordinea
 *   piesei), apoi nodul (ordinea operației). ALEGERE: o ordine lexicografică pe acest cvartet (instanța înaintea
 *   operației), nu „toate instanțele unei operații, apoi operația următoare”;
 * - migrarea v2 → v3: fiecare piesă primește câte o operație pe fiecare element, în preordine, cu id-ul elementului;
 *   cerc → interior 8 4, dreptunghi → exterior 3 3, scula { 1, 'freza plata', 6 }; o piesă v2 cu un câmp propriu
 *   `operatii` (ORICE valoare, și `[]`) e refuzată (`[ciocnire]`); un v1 trece v1 → v2 → v3, în lanț.
 *
 * Categoriile noi: `[operatie]` (lista `operatii` și câmpurile operației: tip, latura, adancime, pas, lista `noduri`
 * goală, cu duplicate sau cu ne-texte), `[unic-operatii]`, `[referinta-op]` (un nod care nu e element al piesei),
 * `[scula]` (tot ce ține de sculă); `[plafon]` (operații, tăieturi, peste 10 000 de noduri într-o operație) și
 * `[ciocnire]` se refolosesc; formatul id-ului operației rămâne `[id]` (un id ne-text, `[schema]`, ca peste tot).
 *
 * Din ADR 0027 (documentul v4, felia 2.3b; le urmez literal, alegerile mele sunt marcate „ALEGERE”):
 * - v4 = contractul v3 + `Operatie.sens`, OBLIGATORIU pe orice operație (și pe `pe-linie`, unde câmpul se păstrează
 *   fără să schimbe traseul), exact `'urcare'` sau `'opozitie'` (fără majuscule, diacritice sau spații). Categoria nouă
 *   e `[sens]`;
 * - migrarea v3 → v4 (pură): fiecare operație primește `sens: 'urcare'`; tot restul rămâne, cu câmpurile necunoscute.
 *   O operație v3 care are deja un câmp propriu `sens` (ORICE valoare, și `'urcare'`) e o ciocnire (`[ciocnire]`).
 *   ALEGERE: ciocnirea e doar pe OPERAȚIE (textul ADR-ului); un câmp `sens` pe sculă, pe nod, pe piesă, pe instanță,
 *   pe foaie sau sus rămâne un câmp necunoscut oarecare, fără refuz;
 * - lanțul v1 → v2 → v3 → v4 și v2 → v3 → v4: operațiile create de migrarea v2 → v3 nu au `sens`, deci nu se pot
 *   ciocni; primesc `urcare` la pasul următor.
 *
 * Din ADR 0028 (documentul v5, felia 2.4: urechile; le urmez literal, alegerile mele sunt marcate „ALEGERE”):
 * - v5 = contractul v4 + `Operatie.urechi`, OBLIGATORIU pe orice operație (și pe `pe-linie`: „toate laturile pot avea
 *   urechi”): `null` sau `{ numar, latime, grosime }`; `numar` întreg 1–100 (`PLAFON.urechi`, scris în ADR 0028),
 *   `latime` finit în (0, `PLAFON.latura`] = (0, 10 000], `grosime` finit în (0, `PLAFON.grosime`] = (0, 1 000] (ambele
 *   plafoane scrise în ADR 0024, „Plafoanele”). Categoria nouă e `[urechi]` (tot ce ține de câmp: lipsa lui, tipul,
 *   cele trei mărimi), ca `[scula]` pentru sculă;
 * - ALEGERE: câmpurile necunoscute DIN obiectul `urechi` se păstrează (regula generală din ADR 0024, ca la sculă); o
 *   listă, un număr, un text sau `false` în locul obiectului e `[urechi]`;
 * - ALEGERE: `numar` e întreg după `Number.isInteger` (deci 4.0 din JSON e 4); −0 nu e în 1–100;
 * - `grosime` față de grosimea foii, `latime` față de buclă (W ≤ 0,9·S) și adâncimea față de vârf sunt ale
 *   EXPORTULUI (ADR 0028 §2–§3), nu ale ușii: un document cu urechi care nu încap se încarcă și se refuză la export;
 * - migrarea v4 → v5 (pură): fiecare operație primește `urechi: null`; tot restul rămâne, cu câmpurile necunoscute. O
 *   operație v4 care are deja un câmp propriu `urechi` (ORICE valoare, și `null`) e o ciocnire (`[ciocnire]`).
 *   ALEGERE: ca la `sens`, ciocnirea e doar pe OPERAȚIE; `urechi` pe sculă, pe nod, pe piesă sau sus e un câmp
 *   necunoscut oarecare;
 * - lanțul v1 → … → v5: operațiile create de migrarea v2 → v3 n-au nici `sens`, nici `urechi`, deci nu se pot ciocni.
 *
 * Din ADR 0029 (documentul v6, felia 2.5a: rampa; sesiune independentă, scris doar din textul ADR-ului; alegerile mele
 * sunt marcate „ALEGERE”):
 * - v6 = contractul v5 + `Operatie.rampa`, OBLIGATORIU pe orice operație (ca `urechi`; ALEGERE: și pe `pe-linie`, unde
 *   ADR-ul nu spune nimic despre traseu, dar câmpul e al operației, nu al laturii): `null` sau `{ lungime }`, cu
 *   `lungime` finit în (0, `PLAFON.latura`] = (0, 10 000] mm. Categoria nouă e `[rampa]` (lipsa câmpului, tipul,
 *   lungimea);
 * - ALEGERE: câmpurile necunoscute DIN obiectul `rampa` se păstrează (regula generală din ADR 0024, ca la urechi și la
 *   sculă); o listă, un număr, un text sau `false` în locul obiectului e `[rampa]`;
 * - Lr = min(lungime, P / 2) și orice legătură cu bucla sunt ale EXPORTULUI (ADR 0029 §2), nu ale ușii: o rampă mai
 *   lungă decât bucla e un document valid;
 * - migrarea v5 → v6 (pură): fiecare operație primește `rampa: null`; tot restul rămâne, cu câmpurile necunoscute. O
 *   operație v5 care are deja un câmp propriu `rampa` (ORICE valoare, și `null`) e o ciocnire (`[ciocnire]`). ALEGERE:
 *   ca la `sens` și `urechi`, ciocnirea e doar pe OPERAȚIE; `rampa` pe sculă, în urechi, pe nod, pe piesă sau sus e un
 *   câmp necunoscut oarecare;
 * - lanțul v1 → … → v6: operațiile create de migrarea v2 → v3 n-au nici `sens`, nici `urechi`, nici `rampa`; un câmp
 *   `rampa` pus pe o operație v3 sau v4 trece prin migrările până la v5 (câmp necunoscut) și se ciocnește la v5 → v6.
 *
 * Din ADR 0030 (documentul v7, felia 2.5b: intrările și ieșirile; sesiune independentă, scris doar din textul ADR-ului;
 * alegerile mele sunt marcate „ALEGERE”):
 * - v7 = contractul v6 + `Operatie.intrari`, OBLIGATORIU pe orice operație (ca `rampa`; ALEGERE: și pe `pe-linie`, unde
 *   intrările sunt refuzate la EXPORT, §6, nu la ușă): `null` sau `{ raza }`, cu `raza` finit în (0, `PLAFON.latura`] =
 *   (0, 10 000] mm. Categoria nouă e `[intrari]` (lipsa câmpului, tipul, raza);
 * - ALEGERE: câmpurile necunoscute DIN obiectul `intrari` se păstrează (regula generală din ADR 0024, ca la rampă,
 *   urechi și sculă); o listă, un număr, un text sau `false` în locul obiectului e `[intrari]`;
 * - raza sub 0,5 mm, intrările pe `pe-linie` și intrările împreună cu rampa sunt refuzuri ale EXPORTULUI (§6), nu ale
 *   ușii: documentul le admite (raza e doar pozitivă);
 * - migrarea v6 → v7 (pură): fiecare operație primește `intrari: null`; tot restul rămâne, cu câmpurile necunoscute. O
 *   operație v6 care are deja un câmp propriu `intrari` (ORICE valoare, și `null`) e o ciocnire (`[ciocnire]`). ALEGERE:
 *   ca la `sens`, `urechi` și `rampa`, ciocnirea e doar pe OPERAȚIE; `intrari` pe sculă, în urechi, în rampă, pe nod, pe
 *   piesă sau sus e un câmp necunoscut oarecare;
 * - lanțul v1 → … → v7: operațiile create de migrarea v2 → v3 n-au `intrari`; un câmp `intrari` pus pe o operație v3,
 *   v4 sau v5 trece prin migrările până la v6 (câmp necunoscut) și se ciocnește la v6 → v7.
 *
 * Din ADR 0032 (documentul v8, felia 2.6: degajările colțurilor; sesiune independentă, scris doar din textul ADR-ului;
 * alegerile mele sunt marcate „ALEGERE”):
 * - v8 = contractul v7 + `Operatie.colturi`, OBLIGATORIU pe orice operație: `null` sau `{ tip }`, cu `tip` exact
 *   `'dog-bone'` sau `'t-bone'` (fără majuscule, spații sau alte grafii). Categoria nouă e `[colturi]` (lipsa câmpului,
 *   tipul obiectului, `tip`);
 * - câmpurile necunoscute DIN obiectul `colturi` se păstrează (§1, scris în ADR); o listă, un număr, un text sau
 *   `false` în locul obiectului e `[colturi]`;
 * - ALEGERE: și pe `pe-linie` câmpul e obligatoriu și poate fi `{ tip }`: degajările pe `pe-linie` sunt un refuz al
 *   EXPORTULUI (§6), nu al ușii (ca la intrări);
 * - migrarea v7 → v8 (pură): fiecare operație primește `colturi: null`; tot restul rămâne, cu câmpurile necunoscute. O
 *   operație v7 care are deja un câmp propriu `colturi` (ORICE valoare, și `null`) e o ciocnire (`[ciocnire]`).
 *   ALEGERE: ca la `sens`, `urechi`, `rampa` și `intrari`, ciocnirea e doar pe OPERAȚIE; `colturi` pe formă, pe sculă,
 *   în urechi, în rampă, în intrări, pe nod, pe piesă sau sus e un câmp necunoscut oarecare;
 * - lanțul v1 → … → v8: un câmp `colturi` pus pe o operație v3 … v6 trece prin migrările până la v7 (câmp necunoscut) și
 *   se ciocnește la v7 → v8.
 *
 * Din ADR 0034 (documentul v9, felia 2.7b: forma „cale”; sesiune independentă, scris doar din textul ADR-ului; alegerile
 * mele sunt marcate „ALEGERE”):
 * - forma nouă `{ tip: 'cale', inchis: true, varfuri: [{ p: { x, y }, s }, …] }`, `s` = `{ tip: 'L' }` | `{ tip: 'A',
 *   bulge }` | `{ tip: 'C', c1, c2 }`; câmpurile necunoscute se păstrează pe formă, pe vârf, pe segment și pe punct.
 *   Forma există doar de la v9: într-un document v8 (sau mai vechi), `cale` e o formă necunoscută (`[schema]`);
 * - refuzurile §2, cu categoriile mele (ALEGERE): `[cale]` = sub 2 vârfuri, `inchis` ≠ `true`, `varfuri` care nu e
 *   listă, un vârf / segment care nu e obiect, un tip de segment necunoscut, `bulge` 0 (și −0) sau un arc cu capetele în
 *   ACELAȘI punct (egalitate exactă a coordonatelor; 1e-9 mm alături trece: ușa nu judecă geometria); `[schema]` = o
 *   coordonată sau un `bulge` care nu e număr; `[finit]` = un număr nefinit; `[margini]` = o coordonată (p, c1, c2) cu
 *   |x| sau |y| peste `PLAFON.translatie` = 10⁷ mm; `[plafon]` = peste `PLAFON.varfuriCale` = 50 000 de vârfuri pe o
 *   cale; `[forma]` = o cale CU ARCE sub o matrice compusă care nu e similitudine (liniile și cubicele trec prin orice
 *   matrice afină); `bulge` nu are alt plafon decât să fie finit; RECENZIA (11.10, precizările §2): și `[plafon]` = un arc
 *   cu raza (c / 4)·(|b| + 1/|b|) peste `PLAFON.latura` = 10 000 mm; și `[forma]` = un element cu arce a cărui matrice în
 *   lume (instanța cu rotirea ei, apoi grupurile, apoi elementul, ca `geometrieV2`) nu e similitudine la 2e-12
 *   (`similitudineLume`, aceeași formă ca la 1e-12), judecată doar când matricea din piesă e în margini;
 * - plafoanele de ansamblu: vârfurile tuturor căilor pieselor (și ale pieselor fără instanțe) ≤ `PLAFON.varfuri` =
 *   200 000 (`[plafon]`); vârfurile în lume (fiecare instanță, de pe orice foaie, cu vârfurile căilor piesei ei) ≤
 *   `PLAFON.varfuriLume` = 1 000 000 (ALEGERE: `[margini]`, ca elementele în lume din ADR 0024);
 * - migrarea v8 → v9 schimbă doar `schema`; nu există ciocniri (niciun câmp nou). Un v8 cu o formă `cale` nu e un v8
 *   valid, deci nu se migrează (ADR 0034 §3, precizarea din 11.10).
 *
 * Din ADR 0037 §2 (documentul v10, felia 2.3c-2: contururile deschise; sesiune independentă, scris doar din textul
 * ADR-ului; tăieturile în ordinea de la §8 sunt în `document.v10.ts`; alegerile mele sunt marcate „ALEGERE”). Oracolul e
 * pe v10, ca la fiecare versiune de dinainte: `SCHEMA_CURENTA_O` = 10, `ridicaO` dă v10 (`ridicaV9O` păstrează lanțul
 * vechi până la 9), `verificaO` e ușa v10 (`verificaPanaLaV9O` e ușa unei aplicații rămase pe 9); migrarea v9 → v10
 * (`migreazaV9V10O`) schimbă doar numărul, iar un v9 cu un câmp propriu `despartire` pe o operație e o ciocnire
 * (`ciocniriDespartireO`). Contractul ușii v10:
 * - `inchis` e boolean (`[cale]` altfel); o cale deschisă are n ≥ 2 vârfuri și n − 1 segmente: segmentul ultimului vârf
 *   trebuie să fie `{ tip: 'L' }` (`[cale]` altfel; câmpurile lui necunoscute se păstrează) și nu se mai judecă altfel;
 *   verificările arcului (capetele diferite, raza ≤ 10 000) se fac doar pe cele n − 1 segmente reale, cu vecinul k + 1
 *   (fără `(k + 1) % n`, care ar închide calea);
 * - latura ∈ { exterior, interior, pe-linie, stanga, dreapta } (`[operatie]` altfel); potrivirea laturii cu `inchis` și
 *   geometria căii deschise (lungimea, autointersecția, capetele care coincid) NU sunt ale ușii, ci ale CAM-ului;
 * - `despartire`, câmpul opțional al operației de profil: lipsă = `false`. ALEGERE: dacă există, e boolean (`true` sau
 *   `false`), altfel categoria nouă `[despartire]`; ușa nu judecă dacă are sens (calea închisă, adâncimea sub grosimea
 *   foii: le refuză CAM-ul, §8);
 * - plafoanele rămân aceleași; vârfurile căilor deschise se numără la fel, cu tot cu vârful final.
 *
 * Partea v11–v18 (ADR 0069, 0076, 0087, 0090–0094: buzunarul, coborârea, găurirea, V-carve-ul, fundul plat, vârful și
 * direcția, frezele de rest, strategia paralelă) e rescrisă de o sesiune independentă în felia 5.1↑c, doar din textul
 * ADR-urilor: secțiunea „Documentul v11–v18” de la finalul fișierului, cu contractul și alegerile ei în antet. Ea stă
 * peste partea de aici, care rămâne contractul v1–v10 (`verificaV10`, `verificaPanaLaV10O`, `ridicaV10O`). Din felia 5.9↑,
 * aceeași secțiune ține și v19 (ADR 0133: rangul operației), iar din felia 12.1↑, v20 (ADR 0170: incrustația).
 *
 * Partea v23 (felia 11.4↑, ADR 0210 §7: literele plăcuțelor din CSV, `Instanta.texte`) e scrisă tot de o sesiune
 * independentă, doar din ADR-uri: secțiunea „Documentul v23” de la capătul fișierului, cu contractul, ALEGERILE și punctele
 * DESCHISE în antetul ei.
 */

export type MatriceO = {
  readonly a: number; readonly b: number; readonly c: number;
  readonly d: number; readonly e: number; readonly f: number;
};

export type PunctO = { readonly x: number; readonly y: number };

/** Un obiect cu câmpuri necunoscute: contractul le păstrează pe toate. */
export type Liber = { [cheie: string]: unknown };

export type GrupO = Liber & { tip: 'grup'; id: string; nume?: string; matrice: MatriceO; copii: NodO[] };
export type ElementO = Liber & { tip: 'element'; id: string; nume?: string; forma: Liber; matrice: MatriceO };
export type NodO = GrupO | ElementO;
export type PiesaO = Liber & { id: string; nume?: string; radacina: NodO };
export type InstantaO = Liber & {
  id: string; piesa: string; x: number; y: number; rotire: number; campuri?: { [cheie: string]: string };
};
export type StocO = Liber & { latime: number; inaltime: number; grosime: number };
export type FoaieO = Liber & { id: string; nume?: string; stoc: StocO; instante: InstantaO[] };
export type DocV2O = Liber & { schema: 2; rev: number; piese: PiesaO[]; foi: FoaieO[] };

export type LaturaO = 'interior' | 'pe-linie' | 'exterior';
export type SculaO = Liber & { numar: number; nume: string; diametru: number };
export type OperatieO = Liber & {
  id: string; tip: 'profil'; noduri: string[]; scula: SculaO; latura: LaturaO; adancime: number; pas: number;
};
export type PiesaV3O = PiesaO & { operatii: OperatieO[] };
export type DocV3O = Liber & { schema: 3; rev: number; piese: PiesaV3O[]; foi: FoaieO[] };

/** ADR 0027: sensul de tăiere al unei operații (axul M3). */
export type SensO = 'urcare' | 'opozitie';
export type OperatieV4O = OperatieO & { sens: SensO };
export type PiesaV4O = PiesaO & { operatii: OperatieV4O[] };
export type DocV4O = Liber & { schema: 4; rev: number; piese: PiesaV4O[]; foi: FoaieO[] };

/** ADR 0028: urechile unei operații de profil (pe fiecare buclă), sau `null`. */
export type UrechiO = Liber & { numar: number; latime: number; grosime: number };
export type OperatieV5O = OperatieV4O & { urechi: UrechiO | null };
export type PiesaV5O = PiesaO & { operatii: OperatieV5O[] };
export type DocV5O = Liber & { schema: 5; rev: number; piese: PiesaV5O[]; foi: FoaieO[] };

/** ADR 0029: rampa unei operații de profil (lungimea în plan pe care freza coboară o trecere), sau `null`. */
export type RampaO = Liber & { lungime: number };
export type OperatieV6O = OperatieV5O & { rampa: RampaO | null };
export type PiesaV6O = PiesaO & { operatii: OperatieV6O[] };
export type DocV6O = Liber & { schema: 6; rev: number; piese: PiesaV6O[]; foi: FoaieO[] };

/** ADR 0030: intrările unei operații de profil (raza cercului intrării, pe traseul centrului frezei), sau `null`. */
export type IntrariO = Liber & { raza: number };
export type OperatieV7O = OperatieV6O & { intrari: IntrariO | null };
export type PiesaV7O = PiesaO & { operatii: OperatieV7O[] };
export type DocV7O = Liber & { schema: 7; rev: number; piese: PiesaV7O[]; foi: FoaieO[] };

/** ADR 0034: documentul v9 = v8 cu forma `cale` (operațiile nu se schimbă). */
export type PunctCaleO = Liber & { x: number; y: number };
export type SegmentCaleO = Liber & ({ tip: 'L' } | { tip: 'A'; bulge: number } | { tip: 'C'; c1: PunctCaleO; c2: PunctCaleO });
export type VarfCaleO = Liber & { p: PunctCaleO; s: SegmentCaleO };
export type FormaCaleO = Liber & { tip: 'cale'; inchis: true; varfuri: VarfCaleO[] };

/** ADR 0032: degajările colțurilor unei operații de profil (dog-bone sau T-bone), sau `null`. */
export type TipColturiO = 'dog-bone' | 't-bone';
export type ColturiO = Liber & { tip: TipColturiO };
export type OperatieV8O = OperatieV7O & { colturi: ColturiO | null };
export type PiesaV8O = PiesaO & { operatii: OperatieV8O[] };
export type DocV8O = Liber & { schema: 8; rev: number; piese: PiesaV8O[]; foi: FoaieO[] };
export type DocV9O = Liber & { schema: 9; rev: number; piese: PiesaV8O[]; foi: FoaieO[] };

/** Ce au în comun v2, v3, v4 și v5 pentru geometrie: operațiile nu schimbă nimic din ea. */
export type DocArboreO = { readonly piese: readonly PiesaO[]; readonly foi: readonly FoaieO[] };

export type ElementV1O = Liber & { id: string; nume?: string; forma: Liber; matrice: MatriceO };
export type DocV1O = Liber & { schema: 1; rev: number; foaie: StocO; elemente: ElementV1O[] };

export type ElementLumeO = { idLume: string; forma: unknown; matrice: MatriceO };

/**
 * O tăietură în lume. `scula` și `forma` sunt obiectele din document, cu câmpurile lor necunoscute; `matrice` e matricea
 * în lume a elementului (aceeași ca în `geometrieV2`). `idLume` NU e unic: un element în două operații dă două tăieturi.
 */
export type TaieturaO = {
  idLume: string; instanta: string; piesa: string; operatie: string; nod: string; latura: LaturaO;
  adancime: number; pas: number; scula: SculaO; forma: unknown; matrice: MatriceO;
};

/** Câmpurile unei tăieturi, exact (nici mai multe, nici mai puține). */
export const CAMPURI_TAIETURA_O = [
  'idLume', 'instanta', 'piesa', 'operatie', 'nod', 'latura', 'adancime', 'pas', 'scula', 'forma', 'matrice',
] as const;

/** O tăietură v4: aceleași câmpuri, plus sensul operației ei (ADR 0027). */
export type TaieturaV4O = TaieturaO & { sens: SensO };
/** O tăietură v5: și urechile operației ei (ADR 0028), obiectul din document sau `null`. */
export type TaieturaV5O = TaieturaV4O & { urechi: UrechiO | null };
/** O tăietură v6: și rampa operației ei (ADR 0029), obiectul din document sau `null`. */
export type TaieturaV6O = TaieturaV5O & { rampa: RampaO | null };
/** O tăietură v7: și intrările operației ei (ADR 0030), obiectul din document sau `null`. */
export type TaieturaV7O = TaieturaV6O & { intrari: IntrariO | null };
/** O tăietură v8: și degajările operației ei (ADR 0032), obiectul din document sau `null`. */
export type TaieturaV8O = TaieturaV7O & { colturi: ColturiO | null };

export type CategorieO =
  | 'schema' | 'id' | 'unic-piese' | 'unic-foi' | 'unic-instante' | 'unic-noduri' | 'unic-elemente' | 'referinta'
  | 'adancime' | 'rotire' | 'finit' | 'plafon' | 'foi' | 'pozitiv' | 'margini' | 'ciocnire' | 'forma'
  | 'operatie' | 'unic-operatii' | 'referinta-op' | 'scula' | 'sens' | 'urechi' | 'rampa' | 'intrari' | 'colturi' | 'cale'
  | 'despartire' | 'pas-lateral' | 'coborare' | 'retragere' | 'fund-plat' | 'directie' | 'rest' | 'strategie'
  // v23 (ADR 0210 §7): literele plăcuțelor (`Instanta.texte`).
  | 'texte'
  // v28 (ADR 0310 §1, ADR 0311 §1): relieful, o formă a elementului.
  | 'relief'
  // v29 (ADR 0312 §2): câmpul `finisare` al operației.
  | 'finisare'
  // v30 (ADR 0313 §2): câmpul `degrosare` al operației.
  | 'degrosare'
  // v36 (ADR 0306 §3, precizarea din 29.11): câmpul `tesire` al operației.
  | 'tesire'
  // v41 (ADR 0307): câmpul `textura` al operației.
  | 'textura'
  // v44 (ADR 0350, „Forma în document (20.1↑f-3)”): câmpul `zona` al operației.
  | 'zona';

/** ADR 0037 §2: laturile documentului v10, exact (ASCII, ca `opozitie`). */
export const LATURI_V10_O = ['interior', 'pe-linie', 'exterior', 'stanga', 'dreapta'] as const;
export type LaturaV10O = (typeof LATURI_V10_O)[number];

/** ADR 0037 §2: forma `cale` din v10 (`inchis` poate fi `false`). */
export type FormaCaleV10O = Liber & { tip: 'cale'; inchis: boolean; varfuri: VarfCaleO[] };
/** ADR 0037 §2: operația v10 = v8 cu laturile noi și `despartire` (opțional). */
export type OperatieV10O = Liber & {
  id: string; tip: 'profil'; noduri: string[]; scula: SculaO; latura: LaturaV10O; adancime: number; pas: number;
  sens: SensO; urechi: UrechiO | null; rampa: RampaO | null; intrari: IntrariO | null; colturi: ColturiO | null;
  despartire?: boolean;
};
export type PiesaV10O = PiesaO & { operatii: OperatieV10O[] };
export type DocV10O = Liber & { schema: 10; rev: number; piese: PiesaV10O[]; foi: FoaieO[] };

/** ADR 0027 §5: valorile primite ale sensului, exact; implicitul migrării și al operației noi. */
export const SENSURI_O: readonly SensO[] = ['urcare', 'opozitie'];
export const SENS_IMPLICIT_O: SensO = 'urcare';
/** ADR 0028 §1: implicitul migrării v4 → v5 și al operației noi (fără urechi). */
export const URECHI_IMPLICITE_O = null;
/** ADR 0028 §1: valorile cu care se pornesc urechile din dialog (4 × 8 mm × 2 mm, cele ale plăcii 2). */
export const URECHI_DIALOG_O = { numar: 4, latime: 8, grosime: 2 } as const;
/** ADR 0029 §1: implicitul migrării v5 → v6 și al operației noi (fără rampă). */
export const RAMPA_IMPLICITA_O = null;
/** ADR 0029 §1: lungimea cu care se pornește rampa din dialog, în mm. */
export const RAMPA_DIALOG_O = { lungime: 10 } as const;
/** ADR 0030 §1: implicitul migrării v6 → v7 și al operației noi (fără intrări). */
export const INTRARI_IMPLICITE_O = null;
/** ADR 0030 §1: raza cu care se pornesc intrările din dialog, în mm. */
export const INTRARI_DIALOG_O = { raza: 3 } as const;
/** ADR 0030 §6: sub atât (mm), exportul refuză intrările (documentul le admite). */
export const RAZA_MINIMA_INTRARI_O = 0.5;
/** ADR 0032 §1: implicitul migrării v7 → v8 și al operației noi (fără degajări). */
export const COLTURI_IMPLICITE_O = null;
/** ADR 0032 §1: tipurile degajărilor, exact. */
export const TIPURI_COLTURI_O: readonly TipColturiO[] = ['dog-bone', 't-bone'];
/** Versiunea curentă a contractului documentului, după oracol. */
export const SCHEMA_CURENTA_O = 48;

export const PLAFOANE_O = {
  latura: 10_000,
  grosime: 1_000,
  noduri: 100_000,
  instante: 100_000,
  foi: 1_000,
  adancime: 32,
  idLungime: 64,
  numeLungime: 200,
  elementeV1: 100_000,
  /** |a|, |b|, |c|, |d| ai matricei compuse față de rădăcina piesei. */
  coeficient: 10_000,
  /** |e|, |f| ai matricei compuse față de rădăcina piesei, în mm. */
  translatie: 10_000_000,
  /** |x|, |y| ai instanței, în mm. */
  pozitie: 10_000_000,
  /** Elementele în lume ale tuturor foilor (cât plafonul de elemente din v1). */
  elementeLume: 100_000,
  /** Niveluri de imbricare ale întregului JSON (documentul e nivelul 1). */
  adancimeJson: 200,
  campuriChei: 200,
  campuriCheie: 200,
  campuriValoare: 10_000,
  /** Toleranța similitudinii, relativă la scară. */
  similitudine: 1e-12,
  /**
   * ADR 0034 §2 (precizarea recenziei, 11.10): toleranța similitudinii matricei în lume a unui element cu arce
   * (`TOLERANTA_SIMILITUDINE_LUME`), cu aceeași formă ca cea din piesă (relativă la scară).
   */
  similitudineLume: 2e-12,
  // ADR 0025.
  /** Operațiile din tot documentul, și ale pieselor fără instanțe. */
  operatii: 100_000,
  /** Tăieturile în lume: suma, pe instanțele tuturor foilor, a referințelor din operațiile piesei lor. */
  taieturiLume: 100_000,
  noduriOperatie: 10_000,
  sculaNumarMin: 1,
  sculaNumarMax: 999,
  sculaNume: 200,
  /** Diametrul sculei, în (0, 100] mm. */
  sculaDiametru: 100,
  /** Adâncimea și pasul, în (0, 1 000] mm. */
  adancimeOperatie: 1_000,
  pasOperatie: 1_000,
  // ADR 0028.
  /** `PLAFON.urechi`: câte urechi pe buclă, întreg în 1–100. */
  urechiMin: 1,
  urechi: 100,
  // ADR 0034.
  /** Vârfurile unei căi: cel puțin 2, cel mult `PLAFON.varfuriCale`. */
  varfuriCaleMin: 2,
  varfuriCale: 50_000,
  /** Vârfurile tuturor căilor pieselor, și ale celor fără instanțe. */
  varfuri: 200_000,
  /** Vârfurile în lume: fiecare instanță de pe orice foaie, cu vârfurile căilor piesei ei. */
  varfuriLume: 1_000_000,
} as const;

/** Clasele tăieturilor, în ordinea în care se taie. */
export const ORDINEA_LATURILOR_O: readonly LaturaO[] = ['interior', 'pe-linie', 'exterior'];

/** Migrarea v2 → v3: scula și parametrii impliciți, pe forme (ADR 0025). */
export const SCULA_IMPLICITA_O = { numar: 1, nume: 'freza plata', diametru: 6 } as const;
export const IMPLICITE_O = {
  cerc: { latura: 'interior', adancime: 8, pas: 4 },
  dreptunghi: { latura: 'exterior', adancime: 3, pas: 3 },
} as const;

// ---------------------------------------------------------------------------------------------------------------
// Matricea, scrisă din convenție (p′ = m2(m1(p)), dezvoltat pe hârtie).

export const IDENTITATE_O: MatriceO = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };

/** `compuneO(m2, m1)`: întâi m1, apoi m2. */
export function compuneO(m2: MatriceO, m1: MatriceO): MatriceO {
  return {
    a: m2.a * m1.a + m2.c * m1.b,
    b: m2.b * m1.a + m2.d * m1.b,
    c: m2.a * m1.c + m2.c * m1.d,
    d: m2.b * m1.c + m2.d * m1.d,
    e: m2.a * m1.e + m2.c * m1.f + m2.e,
    f: m2.b * m1.e + m2.d * m1.f + m2.f,
  };
}

export function aplicaO(m: MatriceO, p: PunctO): PunctO {
  return { x: m.a * p.x + m.c * p.y + m.e, y: m.b * p.x + m.d * p.y + m.f };
}

export function translatieO(x: number, y: number): MatriceO {
  return { a: 1, b: 0, c: 0, d: 1, e: x, f: y };
}

/** Cosinusul și sinusul exacte la multiplii de 90° (contractul), altfel `Math.cos` / `Math.sin`. */
const EXACTE_O: ReadonlyMap<number, readonly [number, number]> = new Map([
  [0, [1, 0]], [90, [0, 1]], [180, [-1, 0]], [270, [0, -1]],
]);

/** Rotirea trigonometrică (în sens invers acelor de ceas), în grade: (1, 0) ajunge în (cos, sin). */
export function rotatieO(grade: number): MatriceO {
  const r = grade >= 0 && grade < 360 ? grade : ((grade % 360) + 360) % 360;
  const exact = EXACTE_O.get(r);
  const cos = exact ? exact[0] : Math.cos((r * Math.PI) / 180);
  const sin = exact ? exact[1] : Math.sin((r * Math.PI) / 180);
  return { a: cos, b: sin, c: -sin, d: cos, e: 0, f: 0 };
}

/** Precizarea 5: o matrice compusă față de rădăcina piesei e în margini (NaN și ±∞ nu sunt). */
export function inMarginiO(m: MatriceO): boolean {
  const coeficienti = [m.a, m.b, m.c, m.d].every((v) => Math.abs(v) <= PLAFOANE_O.coeficient);
  const translatii = [m.e, m.f].every((v) => Math.abs(v) <= PLAFOANE_O.translatie);
  return coeficienti && translatii;
}

/** Precizarea 5: rotire + scalare uniformă, eventual cu oglindire, în toleranța relativă; determinantul ≠ 0. */
export function esteSimilitudineO(m: MatriceO, tol: number = PLAFOANE_O.similitudine): boolean {
  const scara = Math.max(Math.hypot(m.a, m.b), Math.hypot(m.c, m.d), 1);
  const toleranta = tol * scara;
  const directa = Math.abs(m.a - m.d) <= toleranta && Math.abs(m.b + m.c) <= toleranta;
  const oglindita = Math.abs(m.a + m.d) <= toleranta && Math.abs(m.b - m.c) <= toleranta;
  const determinant = m.a * m.d - m.b * m.c;
  return (directa || oglindita) && determinant !== 0;
}

/** ADR 0155: un număr nefinit oriunde în JSON (și într-un câmp necunoscut) nu mai poate fi salvat, deci se refuză. */
function areNefinitO(v: unknown): boolean {
  const stiva: unknown[] = [v];
  while (stiva.length > 0) {
    const x = stiva.pop();
    if (typeof x === 'number') { if (!Number.isFinite(x)) return true; } else if (typeof x === 'object' && x !== null) for (const y of Object.values(x)) stiva.push(y);
  }
  return false;
}

/**
 * Un obiect sau o listă mai adâncă decât `max` niveluri (valoarea însăși e nivelul 1). Iterativ, cu oprire la prima
 * depășire: un lanț de 100 000 de niveluri nu umple stiva.
 */
export function preaAdancJsonO(v: unknown, max: number): boolean {
  const stiva: Array<readonly [unknown, number]> = [[v, 1]];
  for (let pas = stiva.pop(); pas !== undefined; pas = stiva.pop()) {
    const [x, nivel] = pas;
    if (typeof x !== 'object' || x === null) continue;
    if (nivel > max) return true;
    for (const copil of Object.values(x)) if (typeof copil === 'object' && copil !== null) stiva.push([copil, nivel + 1]);
  }
  return false;
}

// ---------------------------------------------------------------------------------------------------------------
// Elementele și tăieturile în lume. Documentul e presupus valid.

/** v1: fiecare element e propria lui instanță, cu matricea neschimbată. */
export function geometrieV1(doc: DocV1O): ElementLumeO[] {
  return doc.elemente.map((e) => ({ idLume: `${e.id}/${e.id}`, forma: e.forma, matrice: e.matrice }));
}

type ElementInstantaO = { readonly id: string; readonly forma: unknown; readonly matrice: MatriceO };

/**
 * Elementele piesei unei instanțe, în preordine (grupurile nu desenează nimic), cu matricea în lume:
 * M = translație(x, y) ∘ rotație(rotire), apoi M = compune(M, nod) pe drum, de la rădăcină în jos (precizarea 3).
 */
function elementeInstantaO(piesa: PiesaO, inst: InstantaO): ElementInstantaO[] {
  const rez: ElementInstantaO[] = [];
  const coboara = (nod: NodO, deasupra: MatriceO): void => {
    const m = compuneO(deasupra, nod.matrice);
    if (nod.tip === 'element') {
      rez.push({ id: nod.id, forma: nod.forma, matrice: m });
      return;
    }
    for (const copil of nod.copii) coboara(copil, m);
  };
  coboara(piesa.radacina, compuneO(translatieO(inst.x, inst.y), rotatieO(inst.rotire)));
  return rez;
}

/** Piesele după id (la id-uri repetate, prima; un document valid nu le are). */
function indexPiese<P extends PiesaO>(piese: readonly P[]): Map<string, P> {
  const rez = new Map<string, P>();
  for (const p of piese) if (!rez.has(p.id)) rez.set(p.id, p);
  return rez;
}

/** O foaie, v2 sau v3: instanțele în ordinea foii; în fiecare piesă, elementele în preordine. */
export function geometrieV2(doc: DocArboreO, indexFoaie = 0): ElementLumeO[] {
  const foaie = doc.foi[indexFoaie];
  if (foaie === undefined) throw new Error(`foaia ${indexFoaie} nu există`);
  const piese = indexPiese(doc.piese);
  const rez: ElementLumeO[] = [];
  for (const inst of foaie.instante) {
    const piesa = piese.get(inst.piesa);
    if (piesa === undefined) throw new Error(`instanța ${inst.id} trimite la piesa lipsă ${inst.piesa}`);
    for (const e of elementeInstantaO(piesa, inst)) rez.push({ idLume: `${inst.id}/${e.id}`, forma: e.forma, matrice: e.matrice });
  }
  return rez;
}

/**
 * Tăieturile unei foi, cu operația din care vine fiecare, în ordinea contractului: clasa (interior, pe-linie,
 * exterior); în clasă, instanțele în ordinea foii, operațiile în ordinea piesei, nodurile în ordinea operației.
 * Elementele fără operație nu se taie.
 */
function taieturiCuOperatii<Op extends OperatieO>(
  doc: { readonly piese: ReadonlyArray<PiesaO & { operatii: readonly Op[] }>; readonly foi: readonly FoaieO[] }, indexFoaie: number,
): Array<{ readonly t: TaieturaO; readonly op: Op }> {
  const foaie = doc.foi[indexFoaie];
  if (foaie === undefined) throw new Error(`foaia ${indexFoaie} nu există`);
  const piese = indexPiese(doc.piese);
  // Matricele în lume ale elementelor fiecărei instanțe, calculate o singură dată.
  const lumi = foaie.instante.map((inst) => {
    const piesa = piese.get(inst.piesa);
    if (piesa === undefined) throw new Error(`instanța ${inst.id} trimite la piesa lipsă ${inst.piesa}`);
    const elemente = new Map<string, ElementInstantaO>();
    for (const e of elementeInstantaO(piesa, inst)) elemente.set(e.id, e);
    return { inst, piesa, elemente };
  });
  const rez: Array<{ readonly t: TaieturaO; readonly op: Op }> = [];
  for (const latura of ORDINEA_LATURILOR_O) {
    for (const { inst, piesa, elemente } of lumi) {
      for (const op of piesa.operatii) {
        if (op.latura !== latura) continue;
        for (const nod of op.noduri) {
          const e = elemente.get(nod);
          if (e === undefined) throw new Error(`operația ${op.id} a piesei ${piesa.id} trimite la ${nod}, care nu e element`);
          rez.push({
            t: {
              idLume: `${inst.id}/${nod}`, instanta: inst.id, piesa: piesa.id, operatie: op.id, nod,
              latura: op.latura, adancime: op.adancime, pas: op.pas, scula: op.scula, forma: e.forma, matrice: e.matrice,
            },
            op,
          });
        }
      }
    }
  }
  return rez;
}

/** Tăieturile unei foi v3, v4, v5 sau v6 (cele 11 câmpuri ale contractului din ADR 0025), în ordinea contractului. */
export function taieturiV3O(doc: DocV3O | DocV4O | DocV5O | DocV6O | DocV7O | DocV8O | DocV9O, indexFoaie = 0): TaieturaO[] {
  return taieturiCuOperatii<OperatieO>(doc, indexFoaie).map((x) => x.t);
}

/** Tăieturile unei foi v4 (sau v5), fiecare cu sensul operației ei (ADR 0027), în aceeași ordine. */
export function taieturiV4O(doc: DocV4O | DocV5O | DocV6O | DocV7O | DocV8O | DocV9O, indexFoaie = 0): TaieturaV4O[] {
  return taieturiCuOperatii<OperatieV4O>(doc, indexFoaie).map(({ t, op }) => ({ ...t, sens: op.sens }));
}

/** Tăieturile unei foi v5, fiecare cu sensul și urechile operației ei (ADR 0028), în aceeași ordine. */
export function taieturiV5O(doc: DocV5O | DocV6O | DocV7O | DocV8O | DocV9O, indexFoaie = 0): TaieturaV5O[] {
  return taieturiCuOperatii<OperatieV5O>(doc, indexFoaie).map(({ t, op }) => ({ ...t, sens: op.sens, urechi: op.urechi }));
}

/** Tăieturile unei foi v6, fiecare cu sensul, urechile și rampa operației ei (ADR 0029), în aceeași ordine. */
export function taieturiV6O(doc: DocV6O | DocV7O | DocV8O | DocV9O, indexFoaie = 0): TaieturaV6O[] {
  return taieturiCuOperatii<OperatieV6O>(doc, indexFoaie).map(({ t, op }) => ({ ...t, sens: op.sens, urechi: op.urechi, rampa: op.rampa }));
}

/** Tăieturile unei foi v7, fiecare cu sensul, urechile, rampa și intrările operației ei (ADR 0030), în aceeași ordine. */
export function taieturiV7O(doc: DocV7O | DocV8O | DocV9O, indexFoaie = 0): TaieturaV7O[] {
  return taieturiCuOperatii<OperatieV7O>(doc, indexFoaie).map(({ t, op }) => ({
    ...t, sens: op.sens, urechi: op.urechi, rampa: op.rampa, intrari: op.intrari,
  }));
}

/** Tăieturile unei foi v8, fiecare cu sensul, urechile, rampa, intrările și degajările operației ei (ADR 0032). */
export function taieturiV8O(doc: DocV8O | DocV9O, indexFoaie = 0): TaieturaV8O[] {
  return taieturiCuOperatii<OperatieV8O>(doc, indexFoaie).map(({ t, op }) => ({
    ...t, sens: op.sens, urechi: op.urechi, rampa: op.rampa, intrari: op.intrari, colturi: op.colturi,
  }));
}

/** ADR 0025: „o singură sculă pe program”. Motivul refuzului exportului (număr sau diametru diferit), sau nimic. */
export function sculaUnicaO(taieturi: readonly TaieturaO[]): string | undefined {
  const prima = taieturi[0];
  if (prima === undefined) return undefined;
  const alta = taieturi.find((t) => t.scula.numar !== prima.scula.numar || t.scula.diametru !== prima.scula.diametru);
  if (alta === undefined) return undefined;
  return `scule diferite în același program: ${prima.operatie} (T${prima.scula.numar}, Ø${prima.scula.diametru}) și `
    + `${alta.operatie} (T${alta.scula.numar}, Ø${alta.scula.diametru})`;
}

// ---------------------------------------------------------------------------------------------------------------
// Migrările, literal după contracte. Documentul de intrare e presupus primit (verificarea lui e goală).

const CHEI_DOC_V1: ReadonlySet<string> = new Set(['schema', 'rev', 'foaie', 'elemente']);
const CHEI_ELEMENT_V1: ReadonlySet<string> = new Set(['id', 'nume', 'forma', 'matrice']);
const CHEI_MATRICE: ReadonlySet<string> = new Set(['a', 'b', 'c', 'd', 'e', 'f']);

/** Câmpurile unui obiect, fără cele cunoscute, copiate adânc (cheile se creează ca proprii, și `__proto__`). */
function necunoscute(o: Liber, cunoscute: ReadonlySet<string>): Liber {
  return Object.fromEntries(Object.entries(o).filter(([k]) => !cunoscute.has(k)).map(([k, v]) => [k, structuredClone(v)]));
}

/** Documentul v2 pe care ADR 0024 îl cere din v1. */
export function migreazaV1O(v1: DocV1O): DocV2O {
  const piese: PiesaO[] = [];
  const instante: InstantaO[] = [];
  for (const e of v1.elemente) {
    const m = e.matrice;
    const radacina: ElementO = {
      ...necunoscute(e, CHEI_ELEMENT_V1),
      tip: 'element',
      id: e.id,
      forma: structuredClone(e.forma),
      matrice: { ...necunoscute(m, CHEI_MATRICE), a: m.a, b: m.b, c: m.c, d: m.d, e: 0, f: 0 },
    };
    piese.push(e.nume === undefined ? { id: e.id, radacina } : { id: e.id, nume: e.nume, radacina });
    instante.push({ id: e.id, piesa: e.id, x: m.e, y: m.f, rotire: 0 });
  }
  return {
    ...necunoscute(v1, CHEI_DOC_V1),
    schema: 2,
    rev: v1.rev,
    piese,
    foi: [{ id: 'f1', stoc: structuredClone(v1.foaie), instante }],
  };
}

/** Elementele unui arbore, în preordine (grupurile nu intră). Iterativ. */
export function preordineElementeO(radacina: NodO): ElementO[] {
  const rez: ElementO[] = [];
  const stiva: NodO[] = [radacina];
  for (let nod = stiva.pop(); nod !== undefined; nod = stiva.pop()) {
    if (nod.tip === 'element') { rez.push(nod); continue; }
    for (let k = nod.copii.length - 1; k >= 0; k--) stiva.push(nod.copii[k] as NodO);
  }
  return rez;
}

/** Operația implicită a unui element la migrarea v2 → v3 (ADR 0025). */
export function operatieImplicitaO(e: ElementO): OperatieO {
  const tip = e.forma['tip'];
  const p = tip === 'cerc' ? IMPLICITE_O.cerc : tip === 'dreptunghi' ? IMPLICITE_O.dreptunghi : undefined;
  if (p === undefined) throw new Error(`elementul ${e.id} are forma ${String(tip)}, fără operație implicită`);
  return {
    id: e.id, tip: 'profil', noduri: [e.id], scula: { ...SCULA_IMPLICITA_O },
    latura: p.latura, adancime: p.adancime, pas: p.pas,
  };
}

/** Documentul v3 pe care ADR 0025 îl cere din v2: doar `schema` și `operatii` pe fiecare piesă; restul rămâne. */
export function migreazaV2V3O(v2: DocV2O): DocV3O {
  const copie = structuredClone(v2);
  const piese: PiesaV3O[] = copie.piese.map((p) => ({ ...p, operatii: preordineElementeO(p.radacina).map(operatieImplicitaO) }));
  return { ...copie, schema: 3, piese };
}

/**
 * Pașii de la v3 la v9: câmpul nou pe care fiecare îl pune pe operații și valoarea lui implicită (v8 → v9 n-are câmp nou,
 * doar numărul). Felia 2.7b: lanțurile lungi se fac cu O SINGURĂ copie și pașii pe loc (`urcaPeLoc`), nu cu câte o
 * copie la fiecare pas și fiecare lanț recalculat de la capăt (pătratic, minute întregi pe un document de 100 000 de
 * operații). Pașii unici (`migreazaV3V4O` … `migreazaV8V9O`) rămân definițiile de referință; `urcaPeLoc` face exact ce
 * fac ei (fiecare operație, un obiect NOU, cu câmpul adăugat la capăt; piesele, obiecte noi; cheile de sus, în ordinea
 * lor), iar sesiunea care a scris-o a comparat cele două căi pe tot corpusul (aceleași documente, octet cu octet).
 */
const PASI_O: ReadonlyArray<{ readonly de: number; readonly camp: string | null; readonly implicit: unknown }> = [
  { de: 3, camp: 'sens', implicit: SENS_IMPLICIT_O }, { de: 4, camp: 'urechi', implicit: URECHI_IMPLICITE_O },
  { de: 5, camp: 'rampa', implicit: RAMPA_IMPLICITA_O }, { de: 6, camp: 'intrari', implicit: INTRARI_IMPLICITE_O },
  { de: 7, camp: 'colturi', implicit: COLTURI_IMPLICITE_O }, { de: 8, camp: null, implicit: null },
  // ADR 0037 §2: v9 → v10 schimbă doar numărul (ciocnirea `despartire` o judecă ușa, `ciocniriDespartireO`).
  { de: 9, camp: null, implicit: null },
];

/** Pasul vk → vk+1 (k = 3 … 9), pe loc, pe un document deja copiat (și deja verificat: nicio ciocnire). */
function urcaPeLoc(d: Liber, de: number): void {
  const pas = PASI_O.find((x) => x.de === de)!;
  if (pas.camp !== null) {
    const camp = pas.camp;
    d['piese'] = (d['piese'] as Liber[]).map((piesa) => ({
      ...piesa,
      operatii: (piesa['operatii'] as Liber[]).map((o) => ({ ...o, [camp]: pas.implicit })),
    }));
  }
  d['schema'] = de + 1;
}

/** Orice versiune până la `pana`, adusă la `pana` (o copie; un document deja la `pana` rămâne neschimbat). */
function ridicaLaO<T>(doc: { readonly schema: number }, pana: number): T {
  if (doc.schema === pana) return structuredClone(doc) as T;
  let d: Liber;
  if (doc.schema === 1) d = migreazaV2V3O(migreazaV1O(doc as DocV1O)) as Liber;
  else if (doc.schema === 2) d = migreazaV2V3O(doc as DocV2O) as Liber;
  else d = structuredClone(doc) as Liber;
  for (let k = d['schema'] as number; k < pana; k++) urcaPeLoc(d, k);
  return d as T;
}

/** v1 → v2 → v3, în lanț. */
export function migreazaV1V3O(v1: DocV1O): DocV3O {
  return migreazaV2V3O(migreazaV1O(v1));
}

/**
 * Documentul v4 pe care ADR 0027 îl cere din v3: `schema: 4` și `sens: 'urcare'` pe fiecare operație; restul rămâne,
 * cu câmpurile necunoscute. Documentul de intrare e presupus migrabil (nicio operație cu un câmp propriu `sens`).
 */
export function migreazaV3V4O(v3: DocV3O): DocV4O {
  const copie = structuredClone(v3);
  const piese: PiesaV4O[] = copie.piese.map((p) => ({
    ...p,
    operatii: p.operatii.map((o): OperatieV4O => ({ ...o, sens: SENS_IMPLICIT_O })),
  }));
  return { ...copie, schema: 4, piese };
}

/** v2 → v3 → v4, în lanț. */
export function migreazaV2V4O(v2: DocV2O): DocV4O {
  return ridicaLaO<DocV4O>(v2, 4);
}

/** v1 → v2 → v3 → v4, în lanț. */
export function migreazaV1V4O(v1: DocV1O): DocV4O {
  return ridicaLaO<DocV4O>(v1, 4);
}

/** Orice versiune primită până la 4, adusă la v4 (o copie; un v4 rămâne neschimbat). */
export function ridicaV4O(doc: DocV1O | DocV2O | DocV3O | DocV4O): DocV4O {
  return ridicaLaO<DocV4O>(doc, 4);
}

/**
 * Documentul v5 pe care ADR 0028 îl cere din v4: `schema: 5` și `urechi: null` pe fiecare operație; restul rămâne, cu
 * câmpurile necunoscute. Documentul de intrare e presupus migrabil (nicio operație cu un câmp propriu `urechi`).
 */
export function migreazaV4V5O(v4: DocV4O): DocV5O {
  const copie = structuredClone(v4);
  const piese: PiesaV5O[] = copie.piese.map((p) => ({
    ...p,
    operatii: p.operatii.map((o): OperatieV5O => ({ ...o, urechi: URECHI_IMPLICITE_O })),
  }));
  return { ...copie, schema: 5, piese };
}

/** v3 → v4 → v5, v2 → … → v5 și v1 → … → v5, în lanț. */
export function migreazaV3V5O(v3: DocV3O): DocV5O {
  return ridicaLaO<DocV5O>(v3, 5);
}
export function migreazaV2V5O(v2: DocV2O): DocV5O {
  return ridicaLaO<DocV5O>(v2, 5);
}
export function migreazaV1V5O(v1: DocV1O): DocV5O {
  return ridicaLaO<DocV5O>(v1, 5);
}

/** Orice versiune primită până la 5, adusă la v5 (o copie; un v5 rămâne neschimbat). */
export function ridicaV5O(doc: DocV1O | DocV2O | DocV3O | DocV4O | DocV5O): DocV5O {
  return ridicaLaO<DocV5O>(doc, 5);
}

/**
 * Documentul v6 pe care ADR 0029 îl cere din v5: `schema: 6` și `rampa: null` pe fiecare operație; restul rămâne, cu
 * câmpurile necunoscute. Documentul de intrare e presupus migrabil (nicio operație cu un câmp propriu `rampa`).
 */
export function migreazaV5V6O(v5: DocV5O): DocV6O {
  const copie = structuredClone(v5);
  const piese: PiesaV6O[] = copie.piese.map((p) => ({
    ...p,
    operatii: p.operatii.map((o): OperatieV6O => ({ ...o, rampa: RAMPA_IMPLICITA_O })),
  }));
  return { ...copie, schema: 6, piese };
}

/** v4 → v5 → v6, v3 → … → v6, v2 → … → v6 și v1 → … → v6, în lanț. */
export function migreazaV4V6O(v4: DocV4O): DocV6O {
  return ridicaLaO<DocV6O>(v4, 6);
}
export function migreazaV3V6O(v3: DocV3O): DocV6O {
  return ridicaLaO<DocV6O>(v3, 6);
}
export function migreazaV2V6O(v2: DocV2O): DocV6O {
  return ridicaLaO<DocV6O>(v2, 6);
}
export function migreazaV1V6O(v1: DocV1O): DocV6O {
  return ridicaLaO<DocV6O>(v1, 6);
}

/** Orice versiune primită până la 6, adusă la v6 (o copie; un v6 rămâne neschimbat). */
export function ridicaV6O(doc: DocV1O | DocV2O | DocV3O | DocV4O | DocV5O | DocV6O): DocV6O {
  return ridicaLaO<DocV6O>(doc, 6);
}

/**
 * Documentul v7 pe care ADR 0030 îl cere din v6: `schema: 7` și `intrari: null` pe fiecare operație; restul rămâne, cu
 * câmpurile necunoscute. Documentul de intrare e presupus migrabil (nicio operație cu un câmp propriu `intrari`).
 */
export function migreazaV6V7O(v6: DocV6O): DocV7O {
  const copie = structuredClone(v6);
  const piese: PiesaV7O[] = copie.piese.map((p) => ({
    ...p,
    operatii: p.operatii.map((o): OperatieV7O => ({ ...o, intrari: INTRARI_IMPLICITE_O })),
  }));
  return { ...copie, schema: 7, piese };
}

/** v5 → v6 → v7, …, v1 → … → v7, în lanț. */
export function migreazaV5V7O(v5: DocV5O): DocV7O {
  return ridicaLaO<DocV7O>(v5, 7);
}
export function migreazaV4V7O(v4: DocV4O): DocV7O {
  return ridicaLaO<DocV7O>(v4, 7);
}
export function migreazaV3V7O(v3: DocV3O): DocV7O {
  return ridicaLaO<DocV7O>(v3, 7);
}
export function migreazaV2V7O(v2: DocV2O): DocV7O {
  return ridicaLaO<DocV7O>(v2, 7);
}
export function migreazaV1V7O(v1: DocV1O): DocV7O {
  return ridicaLaO<DocV7O>(v1, 7);
}

/** Orice versiune primită până la 7, adusă la v7 (o copie; un v7 rămâne neschimbat). */
export function ridicaV7O(doc: DocV1O | DocV2O | DocV3O | DocV4O | DocV5O | DocV6O | DocV7O): DocV7O {
  return ridicaLaO<DocV7O>(doc, 7);
}

/**
 * Documentul v8 pe care ADR 0032 îl cere din v7: `schema: 8` și `colturi: null` pe fiecare operație; restul rămâne, cu
 * câmpurile necunoscute. Documentul de intrare e presupus migrabil (nicio operație cu un câmp propriu `colturi`).
 */
export function migreazaV7V8O(v7: DocV7O): DocV8O {
  const copie = structuredClone(v7);
  const piese: PiesaV8O[] = copie.piese.map((p) => ({
    ...p,
    operatii: p.operatii.map((o): OperatieV8O => ({ ...o, colturi: COLTURI_IMPLICITE_O })),
  }));
  return { ...copie, schema: 8, piese };
}

/** v6 → v7 → v8, …, v1 → … → v8, în lanț. */
export function migreazaV6V8O(v6: DocV6O): DocV8O {
  return ridicaLaO<DocV8O>(v6, 8);
}
export function migreazaV5V8O(v5: DocV5O): DocV8O {
  return ridicaLaO<DocV8O>(v5, 8);
}
export function migreazaV4V8O(v4: DocV4O): DocV8O {
  return ridicaLaO<DocV8O>(v4, 8);
}
export function migreazaV3V8O(v3: DocV3O): DocV8O {
  return ridicaLaO<DocV8O>(v3, 8);
}
export function migreazaV2V8O(v2: DocV2O): DocV8O {
  return ridicaLaO<DocV8O>(v2, 8);
}
export function migreazaV1V8O(v1: DocV1O): DocV8O {
  return ridicaLaO<DocV8O>(v1, 8);
}

/** Orice versiune primită până la 8, adusă la v8 (o copie; un v8 rămâne neschimbat). */
export function ridicaV8O(doc: DocV1O | DocV2O | DocV3O | DocV4O | DocV5O | DocV6O | DocV7O | DocV8O): DocV8O {
  return ridicaLaO<DocV8O>(doc, 8);
}

/** Documentul v9 pe care ADR 0034 §3 îl cere din v8: doar `schema: 9`; tot restul rămâne, cu câmpurile necunoscute. */
export function migreazaV8V9O(v8: DocV8O): DocV9O {
  return { ...structuredClone(v8), schema: 9 };
}

/** v7 → v8 → v9, …, v1 → … → v9, în lanț. */
export function migreazaV7V9O(v7: DocV7O): DocV9O {
  return ridicaLaO<DocV9O>(v7, 9);
}
export function migreazaV6V9O(v6: DocV6O): DocV9O {
  return ridicaLaO<DocV9O>(v6, 9);
}
export function migreazaV5V9O(v5: DocV5O): DocV9O {
  return ridicaLaO<DocV9O>(v5, 9);
}
export function migreazaV4V9O(v4: DocV4O): DocV9O {
  return ridicaLaO<DocV9O>(v4, 9);
}
export function migreazaV3V9O(v3: DocV3O): DocV9O {
  return ridicaLaO<DocV9O>(v3, 9);
}
export function migreazaV2V9O(v2: DocV2O): DocV9O {
  return ridicaLaO<DocV9O>(v2, 9);
}
export function migreazaV1V9O(v1: DocV1O): DocV9O {
  return ridicaLaO<DocV9O>(v1, 9);
}

/** Orice versiune primită până la 9, adusă la v9 (o copie; un v9 rămâne neschimbat): lanțul de dinainte de ADR 0037. */
export function ridicaV9O(doc: DocV1O | DocV2O | DocV3O | DocV4O | DocV5O | DocV6O | DocV7O | DocV8O | DocV9O): DocV9O {
  return ridicaLaO<DocV9O>(doc, 9);
}

/** Documentul v10 pe care ADR 0037 §2 îl cere din v9: doar `schema: 10`; tot restul rămâne, cu câmpurile necunoscute. */
export function migreazaV9V10O(v9: DocV9O): DocV10O {
  return { ...structuredClone(v9), schema: 10 } as unknown as DocV10O;
}

/** v8 → v9 → v10, …, v1 → … → v10, în lanț (felia 2.3c-2: lanțurile spre ultima versiune primesc pasul v9 → v10). */
export function migreazaV8V10O(v8: DocV8O): DocV10O {
  return ridicaLaO<DocV10O>(v8, 10);
}
export function migreazaV7V10O(v7: DocV7O): DocV10O {
  return ridicaLaO<DocV10O>(v7, 10);
}
export function migreazaV6V10O(v6: DocV6O): DocV10O {
  return ridicaLaO<DocV10O>(v6, 10);
}
export function migreazaV5V10O(v5: DocV5O): DocV10O {
  return ridicaLaO<DocV10O>(v5, 10);
}
export function migreazaV4V10O(v4: DocV4O): DocV10O {
  return ridicaLaO<DocV10O>(v4, 10);
}
export function migreazaV1V10O(v1: DocV1O): DocV10O {
  return ridicaLaO<DocV10O>(v1, 10);
}

/**
 * Orice versiune primită până la 10, adusă la v10 (o copie; un v10 rămâne neschimbat): `ridicaO` de dinainte de ADR 0069.
 * Felia 2.3c-2: până la v9 era `ridicaO` de atunci (păstrat ca `ridicaV9O`).
 */
export function ridicaV10O(doc: DocV1O | DocV2O | DocV3O | DocV4O | DocV5O | DocV6O | DocV7O | DocV8O | DocV9O | DocV10O): DocV10O {
  return ridicaLaO<DocV10O>(doc, 10);
}

// ---------------------------------------------------------------------------------------------------------------
// Validitatea. Fiecare problemă începe cu categoria ei între paranteze drepte.

const ID_O = /^[A-Za-z0-9_-]+$/;
const LATURI_O: ReadonlySet<unknown> = new Set<unknown>(ORDINEA_LATURILOR_O);
const LATURI_V10_SET_O: ReadonlySet<unknown> = new Set<unknown>(LATURI_V10_O);
const SENSURI_SET_O: ReadonlySet<unknown> = new Set<unknown>(SENSURI_O);

const esteObiect = (v: unknown): v is Liber => typeof v === 'object' && v !== null && !Array.isArray(v);

type Semnaleaza = (categorie: CategorieO, mesaj: string) => void;

/** Verificările comune v1 / v2 / v3 (forma, matricea, id-ul, numele, mărimile), legate de lista de probleme. */
function unelte(semnaleaza: Semnaleaza, schema = 0) {
  /** Un număr finit, sau nimic (cu problema spusă). */
  const finit = (cale: string, v: unknown): number | undefined => {
    if (typeof v !== 'number') { semnaleaza('schema', `${cale} nu e număr`); return undefined; }
    if (!Number.isFinite(v)) { semnaleaza('finit', `${cale} = ${v}`); return undefined; }
    return v;
  };
  /** O mărime strict pozitivă și sub plafon; o întoarce doar dacă e bună. */
  const dimensiune = (cale: string, v: unknown, max: number): number | undefined => {
    const n = finit(cale, v);
    if (n === undefined) return undefined;
    if (!(n > 0)) { semnaleaza('pozitiv', `${cale} = ${n} nu e pozitivă`); return undefined; }
    if (n > max) { semnaleaza('plafon', `${cale} = ${n} > ${max}`); return undefined; }
    return n;
  };
  const id = (cale: string, v: unknown): string | undefined => {
    if (typeof v !== 'string') { semnaleaza('schema', `${cale} nu e text`); return undefined; }
    if (v.length < 1 || v.length > PLAFOANE_O.idLungime || !ID_O.test(v)) {
      semnaleaza('id', `${cale} = ${JSON.stringify(v)} nu e un id valid`);
    }
    return v;
  };
  const nume = (cale: string, o: Liber): void => {
    const n = o['nume'];
    if (n === undefined) return;
    if (typeof n !== 'string') semnaleaza('schema', `${cale}.nume nu e text`);
    else if (n.length > PLAFOANE_O.numeLungime) semnaleaza('plafon', `${cale}.nume are ${n.length} > ${PLAFOANE_O.numeLungime} caractere`);
  };
  /** Matricea locală, dacă e întreagă și finită. */
  const matrice = (cale: string, v: unknown): MatriceO | undefined => {
    if (!esteObiect(v)) { semnaleaza('schema', `${cale} lipsește sau nu e obiect`); return undefined; }
    const [a, b, c, d, e, f] = ['a', 'b', 'c', 'd', 'e', 'f'].map((k) => finit(`${cale}.${k}`, v[k]));
    if (a === undefined || b === undefined || c === undefined || d === undefined || e === undefined || f === undefined) return undefined;
    return { a, b, c, d, e, f };
  };
  /**
   * Un punct al unei căi (ADR 0034 §2): x și y numere (`[schema]`), finite (`[finit]`), cu |x|, |y| ≤ 10⁷ (`[margini]`).
   * Întoarce punctul, sau nimic.
   */
  const punctCale = (cale: string, v: unknown): PunctO | undefined => {
    if (!esteObiect(v)) { semnaleaza('cale', `${cale} lipsește sau nu e obiect`); return undefined; }
    let bun = true;
    for (const k of ['x', 'y'] as const) {
      const n = finit(`${cale}.${k}`, v[k]);
      if (n === undefined) { bun = false; continue; }
      if (Math.abs(n) > PLAFOANE_O.translatie) { semnaleaza('margini', `${cale}.${k} = ${n} iese din ±${PLAFOANE_O.translatie}`); bun = false; }
    }
    return bun ? { x: v['x'] as number, y: v['y'] as number } : undefined;
  };
  /**
   * Forma `cale` (ADR 0034 §1–§2); întoarce câte vârfuri are (pentru plafoanele de ansamblu) și dacă are arce.
   */
  const formaCale = (cale: string, v: Liber): { varfuri: number; arce: boolean } => {
    // ADR 0037 §2: în v10, `inchis` e boolean; până la v9, doar `true`.
    if (schema >= 10) {
      if (typeof v['inchis'] !== 'boolean') semnaleaza('cale', `${cale}.inchis = ${JSON.stringify(v['inchis']) ?? String(v['inchis'])} nu e boolean`);
    } else if (v['inchis'] !== true) semnaleaza('cale', `${cale}.inchis = ${JSON.stringify(v['inchis']) ?? String(v['inchis'])} nu e true`);
    /** ADR 0037 §2: o cale deschisă are n − 1 segmente reale; segmentul ultimului vârf e doar un `L` obligatoriu. */
    const deschisa = schema >= 10 && v['inchis'] === false;
    const lista = v['varfuri'];
    if (!Array.isArray(lista)) { semnaleaza('cale', `${cale}.varfuri lipsește sau nu e listă`); return { varfuri: 0, arce: false }; }
    if (lista.length < PLAFOANE_O.varfuriCaleMin) semnaleaza('cale', `${cale}.varfuri are ${lista.length} < ${PLAFOANE_O.varfuriCaleMin} vârfuri`);
    if (lista.length > PLAFOANE_O.varfuriCale) {
      semnaleaza('plafon', `${cale}.varfuri are ${lista.length} > ${PLAFOANE_O.varfuriCale} vârfuri`);
      return { varfuri: lista.length, arce: false };
    }
    const puncte = lista.map((x: unknown, k) => (esteObiect(x) ? punctCale(`${cale}.varfuri[${k}].p`, x['p']) : undefined));
    let arce = false;
    lista.forEach((x: unknown, k) => {
      const cv = `${cale}.varfuri[${k}]`;
      if (!esteObiect(x)) { semnaleaza('cale', `${cv} nu e obiect`); return; }
      const sg = x['s'];
      if (!esteObiect(sg)) { semnaleaza('cale', `${cv}.s lipsește sau nu e obiect`); return; }
      if (deschisa && k === lista.length - 1) {
        // §2: un segment ignorat ar fi o dată ascunsă (o închidere l-ar face real fără ca cineva să-l vadă).
        if (sg['tip'] !== 'L') semnaleaza('cale', `${cv}.s.tip = ${JSON.stringify(sg['tip']) ?? String(sg['tip'])}: segmentul ultimului vârf al unei căi deschise trebuie să fie L`);
        return;
      }
      if (sg['tip'] === 'L') return;
      if (sg['tip'] === 'C') {
        punctCale(`${cv}.s.c1`, sg['c1']);
        punctCale(`${cv}.s.c2`, sg['c2']);
        return;
      }
      if (sg['tip'] === 'A') {
        arce = true;
        const b = finit(`${cv}.s.bulge`, sg['bulge']);
        if (b === 0) semnaleaza('cale', `${cv}.s.bulge = 0: arcul n-are cerc`);
        // ADR 0037 §2: pe o cale deschisă, vecinul e k + 1 (segmentele reale sunt doar primele n − 1).
        const a = puncte[k], c = puncte[deschisa ? k + 1 : (k + 1) % lista.length];
        if (b !== undefined && b !== 0 && a !== undefined && c !== undefined && a.x === c.x && a.y === c.y) {
          semnaleaza('cale', `${cv}: arcul are capetele în același punct (${a.x}, ${a.y}): n-are cerc`);
        } else if (b !== undefined && b !== 0 && a !== undefined && c !== undefined) {
          // ADR 0034 §2 (recenzia): raza (c / 4)·(b + 1/b), din coardă și bulge, cel mult `PLAFON.latura` (ca la cerc).
          const raza = (Math.hypot(c.x - a.x, c.y - a.y) / 4) * (Math.abs(b) + 1 / Math.abs(b));
          if (!(raza <= PLAFOANE_O.latura)) semnaleaza('plafon', `${cv}: arcul are raza ${raza} > ${PLAFOANE_O.latura} mm`);
        }
        return;
      }
      semnaleaza('cale', `${cv}.s.tip = ${JSON.stringify(sg['tip']) ?? String(sg['tip'])} nu e L, A sau C`);
    });
    return { varfuri: lista.length, arce };
  };
  /**
   * Forma; `compus` e matricea compusă a elementului față de rădăcina piesei (lipsește în v1, unde se judecă după
   * migrare, sau când o matrice de pe drum e stricată). Întoarce câte vârfuri de cale are (0 pentru celelalte forme).
   */
  const forma = (cale: string, v: unknown, compus?: MatriceO): number => {
    if (!esteObiect(v)) { semnaleaza('schema', `${cale} lipsește sau nu e obiect`); return 0; }
    let arce = false;
    let varfuri = 0;
    if (v['tip'] === 'dreptunghi') {
      const l = dimensiune(`${cale}.latime`, v['latime'], PLAFOANE_O.latura);
      const h = dimensiune(`${cale}.inaltime`, v['inaltime'], PLAFOANE_O.latura);
      const r = finit(`${cale}.razaColt`, v['razaColt']);
      if (r !== undefined && !(r >= 0)) semnaleaza('pozitiv', `${cale}.razaColt = ${r} e negativă`);
      else if (r !== undefined && r > PLAFOANE_O.latura) semnaleaza('plafon', `${cale}.razaColt = ${r} > ${PLAFOANE_O.latura}`);
      if (r !== undefined && r >= 0 && l !== undefined && h !== undefined && 2 * r > Math.min(l, h)) {
        semnaleaza('forma', `${cale}: 2 · razaColt = ${2 * r} > latura mică ${Math.min(l, h)}`);
      }
      arce = r !== undefined && r > 0;
    } else if (v['tip'] === 'cerc') {
      dimensiune(`${cale}.raza`, v['raza'], PLAFOANE_O.latura);
      arce = true;
    } else if (v['tip'] === 'cale' && schema >= 9) {
      const x = formaCale(cale, v);
      arce = x.arce;
      varfuri = x.varfuri;
    } else {
      semnaleaza('schema', `${cale}.tip = ${JSON.stringify(v['tip'])} nu e o formă cunoscută`);
    }
    if (arce && compus !== undefined && inMarginiO(compus) && !esteSimilitudineO(compus)) {
      semnaleaza('forma', `${cale}: o formă cu arce sub o matrice compusă care nu e similitudine: ${JSON.stringify(compus)}`);
    }
    return varfuri;
  };
  const rev = (v: unknown): void => {
    // ADR 0155: cel mult 2⁵², ca reviziile următoare să rămână întregi siguri.
    if (typeof v !== 'number' || !Number.isSafeInteger(v) || v < 0 || v > 4_503_599_627_370_496) semnaleaza('schema', `rev = ${String(v)} nu e un întreg în [0, 2^52]`);
  };
  const stoc = (cale: string, v: unknown): void => {
    if (!esteObiect(v)) { semnaleaza('schema', `${cale} lipsește sau nu e obiect`); return; }
    dimensiune(`${cale}.latime`, v['latime'], PLAFOANE_O.latura);
    dimensiune(`${cale}.inaltime`, v['inaltime'], PLAFOANE_O.latura);
    dimensiune(`${cale}.grosime`, v['grosime'], PLAFOANE_O.grosime);
  };
  return { finit, id, nume, matrice, forma, rev, stoc };
}

/** O mărime a operației: un număr finit în (0, max]. */
const inInterval = (v: unknown, max: number): boolean => typeof v === 'number' && Number.isFinite(v) && v > 0 && v <= max;

/**
 * ADR 0028 §1: de ce câmpul `urechi` al unei operații v5 nu e bun (lipsă, alt tip, o mărime în afara intervalului), ca
 * listă de motive; goală = `null` sau un obiect bun (câmpurile necunoscute din el se păstrează, ALEGERE din antet).
 */
export function problemeUrechiO(op: Liber): string[] {
  if (!Object.hasOwn(op, 'urechi')) return ['lipsește (v5 îl cere: null sau { numar, latime, grosime })'];
  const u = op['urechi'];
  if (u === null) return [];
  if (!esteObiect(u)) return [`= ${JSON.stringify(u) ?? String(u)} nu e null sau obiect`];
  const rez: string[] = [];
  const n = u['numar'];
  if (typeof n !== 'number' || !Number.isInteger(n) || n < PLAFOANE_O.urechiMin || n > PLAFOANE_O.urechi) {
    rez.push(`.numar = ${String(n)} nu e un întreg în ${PLAFOANE_O.urechiMin}–${PLAFOANE_O.urechi}`);
  }
  if (!inInterval(u['latime'], PLAFOANE_O.latura)) rez.push(`.latime = ${String(u['latime'])} nu e în (0, ${PLAFOANE_O.latura}]`);
  if (!inInterval(u['grosime'], PLAFOANE_O.grosime)) rez.push(`.grosime = ${String(u['grosime'])} nu e în (0, ${PLAFOANE_O.grosime}]`);
  return rez;
}

/**
 * ADR 0029 §1: de ce câmpul `rampa` al unei operații v6 nu e bun (lipsă, alt tip, lungimea în afara intervalului), ca
 * listă de motive; goală = `null` sau un obiect bun (câmpurile necunoscute din el se păstrează, ALEGERE din antet).
 */
export function problemeRampaO(op: Liber): string[] {
  if (!Object.hasOwn(op, 'rampa')) return ['lipsește (v6 o cere: null sau { lungime })'];
  const r = op['rampa'];
  if (r === null) return [];
  if (!esteObiect(r)) return [`= ${JSON.stringify(r) ?? String(r)} nu e null sau obiect`];
  return inInterval(r['lungime'], PLAFOANE_O.latura) ? [] : [`.lungime = ${String(r['lungime'])} nu e în (0, ${PLAFOANE_O.latura}]`];
}

/**
 * ADR 0030 §1: de ce câmpul `intrari` al unei operații v7 nu e bun (lipsă, alt tip, raza în afara intervalului), ca
 * listă de motive; goală = `null` sau un obiect bun (câmpurile necunoscute din el se păstrează, ALEGERE din antet).
 */
export function problemeIntrariO(op: Liber): string[] {
  if (!Object.hasOwn(op, 'intrari')) return ['lipsește (v7 îl cere: null sau { raza })'];
  const x = op['intrari'];
  if (x === null) return [];
  if (!esteObiect(x)) return [`= ${JSON.stringify(x) ?? String(x)} nu e null sau obiect`];
  return inInterval(x['raza'], PLAFOANE_O.latura) ? [] : [`.raza = ${String(x['raza'])} nu e în (0, ${PLAFOANE_O.latura}]`];
}

/** ADR 0032 §1: tipurile primite, ca mulțime (exact; fără majuscule, spații sau alte grafii). */
const TIPURI_COLTURI_SET_O: ReadonlySet<unknown> = new Set<unknown>(TIPURI_COLTURI_O);

/**
 * ADR 0032 §1: de ce câmpul `colturi` al unei operații v8 nu e bun (lipsă, alt tip, `tip` necunoscut), ca listă de
 * motive; goală = `null` sau un obiect bun (câmpurile necunoscute din el se păstrează).
 */
export function problemeColturiO(op: Liber): string[] {
  if (!Object.hasOwn(op, 'colturi')) return ['lipsește (v8 îl cere: null sau { tip })'];
  const c = op['colturi'];
  if (c === null) return [];
  if (!esteObiect(c)) return [`= ${JSON.stringify(c) ?? String(c)} nu e null sau obiect`];
  if (!Object.hasOwn(c, 'tip') || !TIPURI_COLTURI_SET_O.has(c['tip'])) {
    return [`.tip = ${Object.hasOwn(c, 'tip') ? JSON.stringify(c['tip']) ?? String(c['tip']) : '(lipsă)'} nu e ${TIPURI_COLTURI_O.join(' sau ')}`];
  }
  return [];
}

/**
 * Lista încălcărilor contractului v2 (`schema` 2), v3 (`schema` 3, cu operațiile), v4 (`schema` 4, cu sensul fiecărei
 * operații) sau v5 (`schema` 5, cu urechile); goală = document valid. Merge iterativ: un arbore adânc nu umple stiva.
 * `ajustari` (doar de la v23, ADR 0210 §7): literele plăcuțelor în plafoanele de ansamblu; fără ele, ca până la v22.
 */
function verificaArboreO(doc: unknown, schema: 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10, ajustari?: AjustariLumeO): string[] {
  const probleme: string[] = [];
  const semnaleaza: Semnaleaza = (categorie, mesaj) => { probleme.push(`[${categorie}] ${mesaj}`); };
  const u = unelte(semnaleaza, schema);

  /** Arborele unei piese: preordine cu stivă explicită; nodurile de sub nivelul 32 nu se mai deschid. */
  const arbore = (cp: string, radacina: unknown) => {
    const idNoduri = new Set<string>();
    const idElemente = new Set<string>();
    const idGrupuri = new Set<string>();
    const stiva: Array<{ nod: unknown; nivel: number; deasupra: MatriceO | undefined; lant: readonly MatriceO[] }> = [
      { nod: radacina, nivel: 1, deasupra: IDENTITATE_O, lant: [] },
    ];
    /** ADR 0034 §2 (recenzia): elementele cu arce și matricele locale de la rădăcină la ele (în ordinea din `lume.ts`). */
    const cuArce: Array<{ readonly id: string; readonly lant: readonly MatriceO[] }> = [];
    let noduri = 0;
    let elemente = 0;
    let varfuri = 0;
    let preaAdanc = false;
    let pesteMargini = false;
    for (let pas = stiva.pop(); pas !== undefined; pas = stiva.pop()) {
      const { nod, nivel, deasupra, lant } = pas;
      if (nivel > PLAFOANE_O.adancime) {
        if (!preaAdanc) semnaleaza('adancime', `${cp}: un nod pe nivelul ${nivel} > ${PLAFOANE_O.adancime}`);
        preaAdanc = true;
        continue;
      }
      noduri++;
      const cale = `${cp}, nivelul ${nivel}`;
      if (!esteObiect(nod)) { semnaleaza('schema', `${cale}: nodul nu e obiect`); continue; }
      const idn = u.id(`${cale}.id`, nod['id']);
      if (idn !== undefined) {
        if (idNoduri.has(idn)) semnaleaza('unic-noduri', `${cp}: id-ul de nod ${idn} se repetă în aceeași piesă`);
        idNoduri.add(idn);
      }
      u.nume(cale, nod);
      // Matricea compusă față de rădăcina piesei: de sus în jos, de la identitate. O matrice locală stricată (deja
      // raportată) oprește verificarea marginilor pe ramura ei.
      const local = u.matrice(`${cale}.matrice`, nod['matrice']);
      const compus = deasupra !== undefined && local !== undefined ? compuneO(deasupra, local) : undefined;
      if (compus !== undefined && !inMarginiO(compus)) {
        if (!pesteMargini) semnaleaza('margini', `${cp}: matricea compusă a nodului ${idn ?? '?'} iese din margini: ${JSON.stringify(compus)}`);
        pesteMargini = true;
      }
      if (nod['tip'] === 'grup') {
        if (idn !== undefined) idGrupuri.add(idn);
        const copii = nod['copii'];
        if (!Array.isArray(copii)) semnaleaza('schema', `${cale}: grupul n-are lista copii`);
        else for (let k = copii.length - 1; k >= 0; k--) stiva.push({ nod: copii[k], nivel: nivel + 1, deasupra: compus, lant: local ? [...lant, local] : lant });
      } else if (nod['tip'] === 'element') {
        if (idn !== undefined) idElemente.add(idn);
        elemente++;
        varfuri += u.forma(`${cale}.forma`, nod['forma'], compus);
        // Lumea se judecă doar pe o matrice din piesă în margini (alta e deja `[margini]`, ca la similitudinea din piesă).
        if (local !== undefined && compus !== undefined && inMarginiO(compus) && idn !== undefined && areArceO(nod['forma'])) cuArce.push({ id: idn, lant: [...lant, local] });
      } else {
        semnaleaza('schema', `${cale}.tip = ${JSON.stringify(nod['tip'])} nu e grup sau element`);
      }
    }
    return { noduri, elemente, varfuri, idElemente, idGrupuri, cuArce };
  };

  /** Scula unei operații: totul e `[scula]`; câmpurile necunoscute se păstrează. */
  const scula = (cale: string, v: unknown): void => {
    if (!esteObiect(v)) { semnaleaza('scula', `${cale} lipsește sau nu e obiect`); return; }
    const numar = v['numar'];
    if (typeof numar !== 'number' || !Number.isInteger(numar) || numar < PLAFOANE_O.sculaNumarMin || numar > PLAFOANE_O.sculaNumarMax) {
      semnaleaza('scula', `${cale}.numar = ${String(numar)} nu e un întreg în ${PLAFOANE_O.sculaNumarMin}–${PLAFOANE_O.sculaNumarMax}`);
    }
    const nume = v['nume'];
    if (typeof nume !== 'string') semnaleaza('scula', `${cale}.nume nu e text`);
    else if (nume.length > PLAFOANE_O.sculaNume) semnaleaza('scula', `${cale}.nume are ${nume.length} > ${PLAFOANE_O.sculaNume} caractere`);
    if (!inInterval(v['diametru'], PLAFOANE_O.sculaDiametru)) {
      semnaleaza('scula', `${cale}.diametru = ${String(v['diametru'])} nu e în (0, ${PLAFOANE_O.sculaDiametru}]`);
    }
  };

  /** Operațiile unei piese v3. Întoarce câte sunt și câte referințe la noduri au (pentru plafoane). */
  const operatii = (cp: string, v: unknown, idElemente: ReadonlySet<string>, idGrupuri: ReadonlySet<string>) => {
    if (!Array.isArray(v)) { semnaleaza('operatie', `${cp}.operatii lipsește sau nu e listă`); return { numar: 0, referinte: 0 }; }
    const idOperatii = new Set<string>();
    let referinte = 0;
    v.forEach((op: unknown, k) => {
      const co = `${cp}.operatii[${k}]`;
      if (!esteObiect(op)) { semnaleaza('operatie', `${co} nu e obiect`); return; }
      const ido = u.id(`${co}.id`, op['id']);
      if (ido !== undefined) {
        if (idOperatii.has(ido)) semnaleaza('unic-operatii', `${cp}: id-ul de operație ${ido} se repetă în aceeași piesă`);
        idOperatii.add(ido);
      }
      if (op['tip'] !== 'profil') semnaleaza('operatie', `${co}.tip = ${JSON.stringify(op['tip'])} nu e 'profil'`);
      // ADR 0037 §2: în v10, și `stanga` / `dreapta`.
      const laturi: readonly string[] = schema >= 10 ? LATURI_V10_O : ORDINEA_LATURILOR_O;
      if (!(schema >= 10 ? LATURI_V10_SET_O : LATURI_O).has(op['latura'])) semnaleaza('operatie', `${co}.latura = ${JSON.stringify(op['latura'])} nu e una dintre ${laturi.join(', ')}`);
      // ADR 0037 §2: `despartire` e opțional (lipsă = false); ALEGERE (antetul): dacă există, e boolean.
      if (schema >= 10 && Object.hasOwn(op, 'despartire') && typeof op['despartire'] !== 'boolean') {
        semnaleaza('despartire', `${co}.despartire = ${JSON.stringify(op['despartire']) ?? String(op['despartire'])} nu e boolean`);
      }
      // ADR 0027 §5: obligatoriu în v4, pe orice operație (și `pe-linie`); exact una dintre cele două valori.
      if (schema >= 4 && !(Object.hasOwn(op, 'sens') && SENSURI_SET_O.has(op['sens']))) {
        semnaleaza('sens', `${co}.sens = ${Object.hasOwn(op, 'sens') ? JSON.stringify(op['sens']) ?? String(op['sens']) : '(lipsă)'} nu e una dintre ${SENSURI_O.join(', ')}`);
      }
      // ADR 0028 §1: obligatoriu în v5, pe orice operație (și `pe-linie`).
      if (schema >= 5) for (const m of problemeUrechiO(op)) semnaleaza('urechi', `${co}.urechi ${m}`);
      // ADR 0029 §1: obligatoriu în v6, pe orice operație (și `pe-linie`, ALEGERE din antet).
      if (schema >= 6) for (const m of problemeRampaO(op)) semnaleaza('rampa', `${co}.rampa ${m}`);
      // ADR 0030 §1: obligatoriu în v7, pe orice operație (și `pe-linie`, ALEGERE din antet: refuzul e al exportului).
      if (schema >= 7) for (const m of problemeIntrariO(op)) semnaleaza('intrari', `${co}.intrari ${m}`);
      // ADR 0032 §1: obligatoriu în v8, pe orice operație (și `pe-linie`, ALEGERE din antet: refuzul e al exportului).
      if (schema >= 8) for (const m of problemeColturiO(op)) semnaleaza('colturi', `${co}.colturi ${m}`);
      if (!inInterval(op['adancime'], PLAFOANE_O.adancimeOperatie)) semnaleaza('operatie', `${co}.adancime = ${String(op['adancime'])} nu e în (0, ${PLAFOANE_O.adancimeOperatie}]`);
      if (!inInterval(op['pas'], PLAFOANE_O.pasOperatie)) semnaleaza('operatie', `${co}.pas = ${String(op['pas'])} nu e în (0, ${PLAFOANE_O.pasOperatie}]`);
      scula(`${co}.scula`, op['scula']);
      const noduri = op['noduri'];
      if (!Array.isArray(noduri)) { semnaleaza('operatie', `${co}.noduri lipsește sau nu e listă`); return; }
      referinte += noduri.length;
      if (noduri.length === 0) semnaleaza('operatie', `${co}.noduri e goală`);
      if (noduri.length > PLAFOANE_O.noduriOperatie) semnaleaza('plafon', `${co}.noduri are ${noduri.length} > ${PLAFOANE_O.noduriOperatie}`);
      const vazute = new Set<string>();
      for (const n of noduri as unknown[]) {
        if (typeof n !== 'string') { semnaleaza('operatie', `${co}.noduri conține ${JSON.stringify(n)}, nu un id`); continue; }
        if (vazute.has(n)) semnaleaza('operatie', `${co}.noduri: ${n} se repetă`);
        vazute.add(n);
        if (idGrupuri.has(n)) semnaleaza('referinta-op', `${co}: ${n} e un grup, nu un element`);
        else if (!idElemente.has(n)) semnaleaza('referinta-op', `${co}: ${JSON.stringify(n)} nu e un element al piesei`);
      }
    });
    return { numar: v.length, referinte };
  };

  if (!esteObiect(doc)) { semnaleaza('schema', 'documentul nu e un obiect'); return probleme; }
  if (preaAdancJsonO(doc, PLAFOANE_O.adancimeJson)) semnaleaza('adancime', `JSON-ul are peste ${PLAFOANE_O.adancimeJson} de niveluri`);
  if (doc['schema'] !== schema) semnaleaza('schema', `schema = ${String(doc['schema'])}, nu ${schema}`);
  u.rev(doc['rev']);

  // Piesele întâi: instanțele trimit la ele.
  const idPiese = new Set<string>();
  const elementePiesa = new Map<string, number>();
  /** ADR 0034: vârfurile căilor fiecărei piese (pentru plafonul în lume) și suma pe toate piesele. */
  const varfuriPiesa = new Map<string, number>();
  let varfuriPiese = 0;
  /** ADR 0034 §2 (recenzia): elementele cu arce ale fiecărei piese, cu lanțul matricelor locale. */
  const arcePiesa = new Map<string, ReadonlyArray<{ readonly id: string; readonly lant: readonly MatriceO[] }>>();
  const referintePiesa = new Map<string, number>();
  let noduri = 0;
  let operatiiDocument = 0;
  const piese = doc['piese'];
  if (!Array.isArray(piese)) {
    semnaleaza('schema', 'piese lipsește sau nu e listă');
  } else {
    piese.forEach((p: unknown, i) => {
      const cale = `piese[${i}]`;
      if (!esteObiect(p)) { semnaleaza('schema', `${cale} nu e obiect`); return; }
      const idp = u.id(`${cale}.id`, p['id']);
      if (idp !== undefined) {
        if (idPiese.has(idp)) semnaleaza('unic-piese', `două piese au id-ul ${idp}`);
        idPiese.add(idp);
      }
      u.nume(cale, p);
      const numarate = arbore(`piesa ${idp ?? cale}`, p['radacina']);
      noduri += numarate.noduri;
      varfuriPiese += numarate.varfuri;
      if (idp !== undefined && !varfuriPiesa.has(idp)) varfuriPiesa.set(idp, numarate.varfuri);
      if (idp !== undefined && !arcePiesa.has(idp)) arcePiesa.set(idp, numarate.cuArce);
      if (idp !== undefined && !elementePiesa.has(idp)) elementePiesa.set(idp, numarate.elemente);
      if (schema >= 3) {
        const ops = operatii(`piesa ${idp ?? cale}`, p['operatii'], numarate.idElemente, numarate.idGrupuri);
        operatiiDocument += ops.numar;
        if (idp !== undefined && !referintePiesa.has(idp)) referintePiesa.set(idp, ops.referinte);
      }
    });
  }

  const idFoi = new Set<string>();
  const idInstante = new Set<string>();
  let instante = 0;
  let elementeLume = 0;
  let varfuriLume = 0;
  let taieturiLume = 0;
  const foi = doc['foi'];
  if (!Array.isArray(foi)) {
    semnaleaza('schema', 'foi lipsește sau nu e listă');
  } else {
    if (foi.length === 0) semnaleaza('foi', 'documentul n-are nicio foaie');
    if (foi.length > PLAFOANE_O.foi) semnaleaza('plafon', `${foi.length} foi > ${PLAFOANE_O.foi}`);
    foi.forEach((f: unknown, i) => {
      const cale = `foi[${i}]`;
      if (!esteObiect(f)) { semnaleaza('schema', `${cale} nu e obiect`); return; }
      const idf = u.id(`${cale}.id`, f['id']);
      if (idf !== undefined) {
        if (idFoi.has(idf)) semnaleaza('unic-foi', `două foi au id-ul ${idf}`);
        idFoi.add(idf);
      }
      u.nume(cale, f);
      u.stoc(`${cale}.stoc`, f['stoc']);
      const lista = f['instante'];
      if (!Array.isArray(lista)) { semnaleaza('schema', `${cale}.instante lipsește sau nu e listă`); return; }
      lista.forEach((inst: unknown, k) => {
        instante++;
        const ci = `${cale}.instante[${k}]`;
        if (!esteObiect(inst)) { semnaleaza('schema', `${ci} nu e obiect`); return; }
        const idi = u.id(`${ci}.id`, inst['id']);
        if (idi !== undefined) {
          if (idInstante.has(idi)) semnaleaza('unic-instante', `două instanțe au id-ul ${idi}`);
          idInstante.add(idi);
        }
        const piesa = inst['piesa'];
        if (typeof piesa !== 'string') semnaleaza('schema', `${ci}.piesa nu e text`);
        else if (!idPiese.has(piesa)) semnaleaza('referinta', `instanța ${idi ?? ci} trimite la piesa lipsă ${piesa}`);
        else {
          elementeLume += elementePiesa.get(piesa) ?? 0;
          varfuriLume += varfuriPiesa.get(piesa) ?? 0;
          taieturiLume += referintePiesa.get(piesa) ?? 0;
          // v23 (ADR 0210 §7): literele plăcuței stau în lume în locul literelor șablonului.
          const delta = ajustari?.instanta(i, k);
          if (delta !== undefined) {
            elementeLume += delta.elemente;
            varfuriLume += delta.varfuri;
            taieturiLume += delta.taieturi;
          }
        }
        for (const axa of ['x', 'y'] as const) {
          const v = u.finit(`${ci}.${axa}`, inst[axa]);
          if (v !== undefined && !(Math.abs(v) <= PLAFOANE_O.pozitie)) semnaleaza('margini', `${ci}.${axa} = ${v} iese din ±${PLAFOANE_O.pozitie}`);
        }
        const rotire = inst['rotire'];
        if (typeof rotire !== 'number') semnaleaza('schema', `${ci}.rotire nu e număr`);
        else if (!(Number.isFinite(rotire) && rotire >= 0 && rotire < 360)) semnaleaza('rotire', `${ci}.rotire = ${rotire} nu e în [0, 360)`);
        else if (schema >= 9 && typeof piesa === 'string' && typeof inst['x'] === 'number' && typeof inst['y'] === 'number' && Number.isFinite(inst['x']) && Number.isFinite(inst['y'])) {
          // ADR 0034 §2 (recenzia): matricea în lume a fiecărui element cu arce, compusă ca în `lume.ts` (instanța cu
          // rotirea ei, apoi grupurile, apoi elementul), e o similitudine la `similitudineLume`.
          const start = compuneO(translatieO(inst['x'], inst['y']), rotatieO(rotire));
          for (const el of arcePiesa.get(piesa) ?? []) {
            const lume = el.lant.reduce((m, x) => compuneO(m, x), start);
            if (!esteSimilitudineO(lume, PLAFOANE_O.similitudineLume)) semnaleaza('forma', `instanța ${idi ?? ci}: ${el.id} are arce sub o matrice neuniformă în lume`);
          }
        }
        const campuri = inst['campuri'];
        if (campuri !== undefined) {
          if (!esteObiect(campuri)) {
            semnaleaza('schema', `${ci}.campuri nu e dicționar`);
          } else {
            const intrari = Object.entries(campuri);
            if (intrari.length > PLAFOANE_O.campuriChei) semnaleaza('plafon', `${ci}.campuri are ${intrari.length} > ${PLAFOANE_O.campuriChei} de chei`);
            for (const [cheie, v] of intrari) {
              if (cheie.length > PLAFOANE_O.campuriCheie) semnaleaza('plafon', `${ci}.campuri: o cheie de ${cheie.length} > ${PLAFOANE_O.campuriCheie} caractere`);
              if (typeof v !== 'string') semnaleaza('schema', `${ci}.campuri.${cheie} nu e text`);
              else if (v.length > PLAFOANE_O.campuriValoare) semnaleaza('plafon', `${ci}.campuri.${cheie} are ${v.length} > ${PLAFOANE_O.campuriValoare} caractere`);
            }
          }
        }
      });
    });
  }
  // v23 (ADR 0210 §7, ALEGERE din antetul părții v23): nodurile literelor plăcuțelor sunt noduri ale documentului.
  noduri += ajustari?.noduri ?? 0;
  if (noduri > PLAFOANE_O.noduri) semnaleaza('plafon', `${noduri} noduri > ${PLAFOANE_O.noduri}`);
  if (instante > PLAFOANE_O.instante) semnaleaza('plafon', `${instante} instanțe > ${PLAFOANE_O.instante}`);
  if (elementeLume > PLAFOANE_O.elementeLume) semnaleaza('margini', `${elementeLume} elemente în lume > ${PLAFOANE_O.elementeLume}`);
  if (schema >= 9) {
    // ADR 0034 §2: plafoanele de ansamblu ale căilor.
    if (varfuriPiese > PLAFOANE_O.varfuri) semnaleaza('plafon', `${varfuriPiese} vârfuri de cale în piese > ${PLAFOANE_O.varfuri}`);
    if (varfuriLume > PLAFOANE_O.varfuriLume) semnaleaza('margini', `${varfuriLume} vârfuri de cale în lume > ${PLAFOANE_O.varfuriLume}`);
  }
  if (schema >= 3) {
    if (operatiiDocument > PLAFOANE_O.operatii) semnaleaza('plafon', `${operatiiDocument} operații > ${PLAFOANE_O.operatii}`);
    if (taieturiLume > PLAFOANE_O.taieturiLume) semnaleaza('plafon', `${taieturiLume} tăieturi în lume > ${PLAFOANE_O.taieturiLume}`);
  }
  return probleme;
}

/** O formă cu arce: cercul, dreptunghiul rotunjit, calea cu un segment `A` (ADR 0024 §5, ADR 0034 §2). */
function areArceO(f: unknown): boolean {
  if (!esteObiect(f)) return false;
  if (f['tip'] === 'cerc') return true;
  if (f['tip'] === 'dreptunghi') return typeof f['razaColt'] === 'number' && f['razaColt'] > 0;
  return f['tip'] === 'cale' && Array.isArray(f['varfuri']) && (f['varfuri'] as unknown[]).some((v) => esteObiect(v) && esteObiect(v['s']) && v['s']['tip'] === 'A');
}

/** ADR 0155: la orice versiune, ca ușa, un număr nefinit dintr-un câmp necunoscut, dacă restul e în regulă. */
const cuFinit = (doc: unknown, rez: string[]): string[] => (rez.length === 0 && areNefinitO(doc) ? ['[finit] un număr nefinit în document'] : rez);

/** Lista încălcărilor contractului v2 (ADR 0024); goală = document v2 valid (încă nemigrat). */
export function verificaV2(doc: unknown): string[] {
  return cuFinit(doc, verificaArboreO(doc, 2));
}

/** Lista încălcărilor contractului v3 (ADR 0024 + ADR 0025); goală = document v3 valid. */
export function verificaV3(doc: unknown): string[] {
  return cuFinit(doc, verificaArboreO(doc, 3));
}

/** Lista încălcărilor contractului v4 (ADR 0024 + ADR 0025 + ADR 0027); goală = document v4 valid. */
export function verificaV4(doc: unknown): string[] {
  return cuFinit(doc, verificaArboreO(doc, 4));
}

/** Lista încălcărilor contractului v5 (ADR 0024 + 0025 + 0027 + 0028); goală = document v5 valid. */
export function verificaV5(doc: unknown): string[] {
  return cuFinit(doc, verificaArboreO(doc, 5));
}

/** Lista încălcărilor contractului v6 (ADR 0024 + 0025 + 0027 + 0028 + 0029); goală = document v6 valid. */
export function verificaV6(doc: unknown): string[] {
  return cuFinit(doc, verificaArboreO(doc, 6));
}

/** Lista încălcărilor contractului v7 (ADR 0024 + 0025 + 0027 + 0028 + 0029 + 0030); goală = document v7 valid. */
export function verificaV7(doc: unknown): string[] {
  return cuFinit(doc, verificaArboreO(doc, 7));
}

/** Lista încălcărilor contractului v8 (ADR 0024 + 0025 + 0027 + 0028 + 0029 + 0030 + 0032); goală = document v8 valid. */
export function verificaV8(doc: unknown): string[] {
  return cuFinit(doc, verificaArboreO(doc, 8));
}

/** Lista încălcărilor contractului v9 (… + ADR 0034: forma `cale` și plafoanele ei); goală = document v9 valid. */
export function verificaV9(doc: unknown): string[] {
  return cuFinit(doc, verificaArboreO(doc, 9));
}

/**
 * Lista încălcărilor contractului v10 (… + ADR 0037 §2: căile deschise, laturile `stanga` / `dreapta`, `despartire`);
 * goală = document v10 valid. Migrarea și ușa întreagă sunt în `document.v10.ts`.
 */
export function verificaV10(doc: unknown): string[] {
  return cuFinit(doc, verificaArboreO(doc, 10));
}

/** Ciocnirile pasului vk → vk+1 (k = 3 … 7): o operație care are deja câmpul nou al pasului, oricare i-ar fi valoarea. */
function ciocniriPas(doc: unknown, de: number): string[] {
  const camp = PASI_O.find((x) => x.de === de)?.camp ?? null;
  const rez: string[] = [];
  if (camp === null || !esteObiect(doc) || !Array.isArray(doc['piese'])) return rez;
  doc['piese'].forEach((p: unknown, i) => {
    if (!esteObiect(p) || !Array.isArray(p['operatii'])) return;
    p['operatii'].forEach((op: unknown, k) => {
      if (esteObiect(op) && Object.hasOwn(op, camp)) {
        rez.push(`[ciocnire] piese[${i}].operatii[${k}]: câmpul „${camp}” al operației v${de} s-ar pierde în migrare`);
      }
    });
  });
  return rez;
}

/**
 * Lanțul ușii de la versiunea `de` (2 … 8) până la `pana` (de + 2 … 9), cu o singură copie (felia 2.7b, ca `ridicaLaO`).
 * Aceleași probleme, în aceeași ordine, ca pașii compuși pe care îi descriu comentariile lanțurilor de mai jos
 * (`verificaV2V3`, `verificaV3V4` … `verificaV8V9`, fiecare pe documentul migrat de pasul dinainte): la primul pas,
 * contractul versiunii și ciocnirile, împreună; la fiecare pas următor, întâi contractul documentului migrat (singur,
 * dacă are probleme: așa le întoarce coada pasului dinainte), apoi ciocnirile lui; la capăt, contractul lui `pana`.
 */
function verificaLantO(doc: unknown, de: number, pana: number): string[] {
  let cur: unknown = doc;
  let copiat = false;
  let k = de;
  if (de === 2) {
    const p = verificaV2V3(doc);
    if (p.length > 0) return p;
    cur = migreazaV2V3O(doc as DocV2O);
    copiat = true;
    k = 3;
  }
  for (; k < pana; k++) {
    const contract = verificaArboreO(cur, k as 3 | 4 | 5 | 6 | 7 | 8);
    if (k !== de && contract.length > 0) return contract;
    const probleme = [...contract, ...ciocniriPas(cur, k)];
    if (probleme.length > 0) return probleme;
    if (!copiat) {
      cur = structuredClone(cur);
      copiat = true;
    }
    urcaPeLoc(cur as Liber, k);
  }
  return verificaArboreO(cur, pana as 4 | 5 | 6 | 7 | 8 | 9);
}

/**
 * De ce ușa trebuie să refuze un document v8, până la v9: contractul v8 (o formă `cale` e necunoscută acolo), apoi
 * documentul MIGRAT (doar numărul) trebuie să respecte contractul v9 (fără căi, plafoanele lor nu pot fi atinse).
 */
export function verificaV8V9(doc: unknown): string[] {
  const probleme = verificaV8(doc);
  if (probleme.length > 0) return probleme;
  return verificaV9(migreazaV8V9O(doc as DocV8O));
}

/** v7 … v2 până la v9: lanțul până la v8, apoi v8-ul migrat prin `verificaV8V9` (`verificaLantO`). */
export function verificaV7V9(doc: unknown): string[] {
  return verificaLantO(doc, 7, 9);
}
export function verificaV6V9(doc: unknown): string[] {
  return verificaLantO(doc, 6, 9);
}
export function verificaV5V9(doc: unknown): string[] {
  return verificaLantO(doc, 5, 9);
}
export function verificaV4V9(doc: unknown): string[] {
  return verificaLantO(doc, 4, 9);
}
export function verificaV3V9(doc: unknown): string[] {
  return verificaLantO(doc, 3, 9);
}
export function verificaV2V9(doc: unknown): string[] {
  return verificaLantO(doc, 2, 9);
}

/**
 * De ce ușa trebuie să refuze un document v7, ca listă de probleme; goală = se migrează la v8. Contractul v7, apoi
 * ciocnirea de nume (o operație cu un câmp propriu `colturi`, oricare i-ar fi valoarea, și `null`), apoi documentul
 * MIGRAT trebuie să respecte contractul v8.
 */
export function verificaV7V8(doc: unknown): string[] {
  const probleme = verificaV7(doc);
  if (esteObiect(doc) && Array.isArray(doc['piese'])) {
    doc['piese'].forEach((p: unknown, i) => {
      if (!esteObiect(p) || !Array.isArray(p['operatii'])) return;
      p['operatii'].forEach((op: unknown, k) => {
        if (esteObiect(op) && Object.hasOwn(op, 'colturi')) {
          probleme.push(`[ciocnire] piese[${i}].operatii[${k}]: câmpul „colturi” al operației v7 s-ar pierde în migrare`);
        }
      });
    });
  }
  if (probleme.length > 0) return probleme;
  return verificaV8(migreazaV7V8O(doc as DocV7O));
}

/** v6 până la v8: `verificaV6V7`, apoi v7-ul migrat prin `verificaV7V8` (un câmp `colturi` pe o operație v6 se ciocnește). */
export function verificaV6V8(doc: unknown): string[] {
  return verificaLantO(doc, 6, 8);
}

/** v5 până la v8: `verificaV5V7`, apoi v7-ul migrat prin `verificaV7V8`. */
export function verificaV5V8(doc: unknown): string[] {
  return verificaLantO(doc, 5, 8);
}

/** v4 până la v8: `verificaV4V7`, apoi v7-ul migrat prin `verificaV7V8`. */
export function verificaV4V8(doc: unknown): string[] {
  return verificaLantO(doc, 4, 8);
}

/** v3 până la v8: `verificaV3V7`, apoi v7-ul migrat prin `verificaV7V8`. */
export function verificaV3V8(doc: unknown): string[] {
  return verificaLantO(doc, 3, 8);
}

/** v2 până la v8: `verificaV2V7`, apoi v7-ul migrat (operațiile create de migrare n-au `colturi`). */
export function verificaV2V8(doc: unknown): string[] {
  return verificaLantO(doc, 2, 8);
}

/**
 * De ce ușa trebuie să refuze un document v6, ca listă de probleme; goală = se migrează la v7. Contractul v6, apoi
 * ciocnirea de nume (o operație cu un câmp propriu `intrari`, oricare i-ar fi valoarea, și `null`), apoi documentul
 * MIGRAT trebuie să respecte contractul v7.
 */
export function verificaV6V7(doc: unknown): string[] {
  const probleme = verificaV6(doc);
  if (esteObiect(doc) && Array.isArray(doc['piese'])) {
    doc['piese'].forEach((p: unknown, i) => {
      if (!esteObiect(p) || !Array.isArray(p['operatii'])) return;
      p['operatii'].forEach((op: unknown, k) => {
        if (esteObiect(op) && Object.hasOwn(op, 'intrari')) {
          probleme.push(`[ciocnire] piese[${i}].operatii[${k}]: câmpul „intrari” al operației v6 s-ar pierde în migrare`);
        }
      });
    });
  }
  if (probleme.length > 0) return probleme;
  return verificaV7(migreazaV6V7O(doc as DocV6O));
}

/** v5 până la v7: `verificaV5V6`, apoi v6-ul migrat prin `verificaV6V7` (un câmp `intrari` pe o operație v5 se ciocnește). */
export function verificaV5V7(doc: unknown): string[] {
  return verificaLantO(doc, 5, 7);
}

/** v4 până la v7: `verificaV4V6`, apoi v6-ul migrat prin `verificaV6V7`. */
export function verificaV4V7(doc: unknown): string[] {
  return verificaLantO(doc, 4, 7);
}

/** v3 până la v7: `verificaV3V6`, apoi v6-ul migrat prin `verificaV6V7`. */
export function verificaV3V7(doc: unknown): string[] {
  return verificaLantO(doc, 3, 7);
}

/** v2 până la v7: `verificaV2V6`, apoi v6-ul migrat (operațiile create de migrare n-au `intrari`). */
export function verificaV2V7(doc: unknown): string[] {
  return verificaLantO(doc, 2, 7);
}

/**
 * De ce ușa trebuie să refuze un document v5, ca listă de probleme; goală = se migrează la v6. Contractul v5, apoi
 * ciocnirea de nume (o operație cu un câmp propriu `rampa`, oricare i-ar fi valoarea, și `null`), apoi documentul
 * MIGRAT trebuie să respecte contractul v6.
 */
export function verificaV5V6(doc: unknown): string[] {
  const probleme = verificaV5(doc);
  if (esteObiect(doc) && Array.isArray(doc['piese'])) {
    doc['piese'].forEach((p: unknown, i) => {
      if (!esteObiect(p) || !Array.isArray(p['operatii'])) return;
      p['operatii'].forEach((op: unknown, k) => {
        if (esteObiect(op) && Object.hasOwn(op, 'rampa')) {
          probleme.push(`[ciocnire] piese[${i}].operatii[${k}]: câmpul „rampa” al operației v5 s-ar pierde în migrare`);
        }
      });
    });
  }
  if (probleme.length > 0) return probleme;
  return verificaV6(migreazaV5V6O(doc as DocV5O));
}

/** v4 până la v6: `verificaV4V5`, apoi v5-ul migrat prin `verificaV5V6` (un câmp `rampa` pe o operație v4 se ciocnește). */
export function verificaV4V6(doc: unknown): string[] {
  return verificaLantO(doc, 4, 6);
}

/**
 * De ce ușa trebuie să refuze un document v4, ca listă de probleme; goală = se migrează la v5. Contractul v4, apoi
 * ciocnirea de nume (o operație cu un câmp propriu `urechi`, oricare i-ar fi valoarea, și `null`), apoi documentul
 * MIGRAT trebuie să respecte contractul v5.
 */
export function verificaV4V5(doc: unknown): string[] {
  const probleme = verificaV4(doc);
  if (esteObiect(doc) && Array.isArray(doc['piese'])) {
    doc['piese'].forEach((p: unknown, i) => {
      if (!esteObiect(p) || !Array.isArray(p['operatii'])) return;
      p['operatii'].forEach((op: unknown, k) => {
        if (esteObiect(op) && Object.hasOwn(op, 'urechi')) {
          probleme.push(`[ciocnire] piese[${i}].operatii[${k}]: câmpul „urechi” al operației v4 s-ar pierde în migrare`);
        }
      });
    });
  }
  if (probleme.length > 0) return probleme;
  return verificaV5(migreazaV4V5O(doc as DocV4O));
}

/**
 * De ce ușa trebuie să refuze un document v3, ca listă de probleme; goală = se migrează la v4. Contractul v3, apoi
 * ciocnirea de nume (o operație cu un câmp propriu `sens`, oricare i-ar fi valoarea), apoi documentul MIGRAT trebuie să
 * respecte contractul v4.
 */
export function verificaV3V4(doc: unknown): string[] {
  const probleme = verificaV3(doc);
  if (esteObiect(doc) && Array.isArray(doc['piese'])) {
    doc['piese'].forEach((p: unknown, i) => {
      if (!esteObiect(p) || !Array.isArray(p['operatii'])) return;
      p['operatii'].forEach((op: unknown, k) => {
        if (esteObiect(op) && Object.hasOwn(op, 'sens')) {
          probleme.push(`[ciocnire] piese[${i}].operatii[${k}]: câmpul „sens” al operației v3 s-ar pierde în migrare`);
        }
      });
    });
  }
  if (probleme.length > 0) return probleme;
  return verificaV4(migreazaV3V4O(doc as DocV3O));
}

/**
 * De ce ușa trebuie să refuze un document v2, ca listă de probleme; goală = se migrează la v3. Contractul v2, apoi
 * ciocnirea de nume (o piesă cu un câmp propriu `operatii`, oricare i-ar fi valoarea), apoi documentul MIGRAT trebuie
 * să respecte contractul v3.
 */
export function verificaV2V3(doc: unknown): string[] {
  const probleme = verificaV2(doc);
  if (esteObiect(doc) && Array.isArray(doc['piese'])) {
    doc['piese'].forEach((p: unknown, i) => {
      if (esteObiect(p) && Object.hasOwn(p, 'operatii')) {
        probleme.push(`[ciocnire] piese[${i}]: câmpul „operatii” al piesei v2 s-ar pierde în migrare`);
      }
    });
  }
  if (probleme.length > 0) return probleme;
  return verificaV3(migreazaV2V3O(doc as DocV2O));
}

/**
 * De ce ușa trebuie să refuze un document v2, până la v4: `verificaV2V3`, apoi v3-ul migrat trece mai departe prin
 * `verificaV3V4` (operațiile create de migrare n-au `sens`, deci nu se pot ciocni).
 */
export function verificaV2V4(doc: unknown): string[] {
  return verificaLantO(doc, 2, 4);
}

/** v3 până la v5: `verificaV3V4`, apoi v4-ul migrat prin `verificaV4V5` (un câmp `urechi` pe o operație v3 se ciocnește). */
export function verificaV3V5(doc: unknown): string[] {
  return verificaLantO(doc, 3, 5);
}

/** v3 până la v6: `verificaV3V5`, apoi v5-ul migrat prin `verificaV5V6`. */
export function verificaV3V6(doc: unknown): string[] {
  return verificaLantO(doc, 3, 6);
}

/** v2 până la v5: `verificaV2V4`, apoi v4-ul migrat (operațiile create de migrare n-au `urechi`). */
export function verificaV2V5(doc: unknown): string[] {
  return verificaLantO(doc, 2, 5);
}

/** v2 până la v6: `verificaV2V5`, apoi v5-ul migrat (operațiile create de migrare n-au `rampa`). */
export function verificaV2V6(doc: unknown): string[] {
  return verificaLantO(doc, 2, 6);
}

/**
 * De ce ușa trebuie să refuze un document v1, ca listă de probleme; goală = se migrează (v1 → v2 → v3 → v4 → v5). Schema 1
 * (după `src/model/document.ts` din etapa 1, citit doar pentru format și plafoane), adâncimea JSON și ciocnirile
 * (precizarea 7); dacă toate trec, documentul migrat trebuie să treacă mai departe (precizarea 5, ADR 0025, 0027, 0028).
 */
export function verificaV1(doc: unknown): string[] {
  const probleme: string[] = [];
  const semnaleaza: Semnaleaza = (categorie, mesaj) => { probleme.push(`[${categorie}] ${mesaj}`); };
  const u = unelte(semnaleaza);
  if (!esteObiect(doc)) { semnaleaza('schema', 'documentul nu e un obiect'); return probleme; }
  if (preaAdancJsonO(doc, PLAFOANE_O.adancimeJson)) {
    semnaleaza('adancime', `JSON-ul are peste ${PLAFOANE_O.adancimeJson} de niveluri`);
    return probleme;
  }
  if (doc['schema'] !== 1) semnaleaza('schema', `schema = ${String(doc['schema'])}, nu 1`);
  u.rev(doc['rev']);
  for (const cheie of ['piese', 'foi']) {
    if (Object.hasOwn(doc, cheie)) semnaleaza('ciocnire', `câmpul de sus „${cheie}” s-ar pierde în migrare`);
  }
  u.stoc('foaie', doc['foaie']);
  const elemente = doc['elemente'];
  if (!Array.isArray(elemente)) { semnaleaza('schema', 'elemente lipsește sau nu e listă'); return probleme; }
  if (elemente.length > PLAFOANE_O.elementeV1) semnaleaza('plafon', `${elemente.length} elemente > ${PLAFOANE_O.elementeV1}`);
  const ids = new Set<string>();
  elemente.forEach((e: unknown, i) => {
    const cale = `elemente[${i}]`;
    if (!esteObiect(e)) { semnaleaza('schema', `${cale} nu e obiect`); return; }
    const ide = u.id(`${cale}.id`, e['id']);
    if (ide !== undefined) {
      if (ids.has(ide)) semnaleaza('unic-elemente', `două elemente au id-ul ${ide}`);
      ids.add(ide);
    }
    u.nume(cale, e);
    u.forma(`${cale}.forma`, e['forma']);
    u.matrice(`${cale}.matrice`, e['matrice']);
    if (Object.hasOwn(e, 'tip')) semnaleaza('ciocnire', `${cale}: câmpul „tip” s-ar pierde în migrare`);
  });
  if (probleme.length > 0) return probleme;
  // Precizarea 5: „un document v1 cu valori peste aceste margini e refuzat la migrare”: se judecă documentul migrat,
  // apoi lanțul continuă la v3, la v4, la v5, la v6, la v7, la v8 și la v9.
  // Numerele nefinite le judecă verificaV2 (în lanț), pe documentul migrat, care păstrează câmpurile necunoscute.
  return verificaV2V9(migreazaV1O(doc as DocV1O));
}

/**
 * ADR 0037 §2 (ALEGERE, antetul lui `document.v10.ts`): ciocnirea pasului v9 → v10: o operație care are deja un câmp
 * propriu `despartire` (orice valoare). Câmpurile operațiilor trec neschimbate prin migrările v3 … v9, deci se judecă pe
 * documentul primit; un v1 n-are operații, iar unui v2 i le creează migrarea, fără `despartire`.
 */
export function ciocniriDespartireO(doc: unknown): string[] {
  const rez: string[] = [];
  if (!esteObiect(doc) || !Array.isArray(doc['piese'])) return rez;
  doc['piese'].forEach((p: unknown, i) => {
    if (!esteObiect(p) || !Array.isArray(p['operatii'])) return;
    p['operatii'].forEach((op: unknown, k) => {
      if (esteObiect(op) && Object.hasOwn(op, 'despartire')) {
        rez.push(`[ciocnire] piese[${i}].operatii[${k}]: câmpul „despartire” al operației v${String(doc['schema'])} și-ar schimba sensul în migrare (în v10 marchează despărțirea foii)`);
      }
    });
  });
  return rez;
}

/**
 * De ce ușa trebuie să refuze un document v9, până la v10: contractul v9 (care refuză deja `inchis: false` și laturile
 * noi), ciocnirea `despartire` pe o operație, apoi documentul MIGRAT (doar numărul) trebuie să respecte contractul v10.
 */
export function verificaV9V10(doc: unknown): string[] {
  const probleme = [...verificaV9(doc), ...ciocniriDespartireO(doc)];
  if (probleme.length > 0) return probleme;
  return verificaV10(migreazaV9V10O(doc as DocV9O));
}

/**
 * Ușa unei aplicații rămase pe schema 10 (înainte de felia 5.1↑), pentru lipire: schema 11 e refuzată („scris de o
 * versiune mai nouă”), iar buzunarul nu e valid. Până la 5.1↑ era `verificaO`.
 */
export function verificaPanaLaV10O(doc: unknown): string[] {
  if (!esteObiect(doc)) return ['[schema] documentul nu e un obiect'];
  const s = doc['schema'];
  if (s === 10) return verificaV10(doc);
  if (s === 1 || s === 2 || s === 3 || s === 4 || s === 5 || s === 6 || s === 7 || s === 8 || s === 9) {
    const p = verificaPanaLaV9O(doc);
    return cuFinit(doc, p.length > 0 ? p : ciocniriDespartireO(doc));
  }
  return [`[schema] schema = ${JSON.stringify(s)} nu e 1, 2, 3, 4, 5, 6, 7, 8, 9 sau 10`];
}

/**
 * Ușa unei aplicații rămase pe schema 9 (înainte de felia 2.3c-2), pentru lipire: verificarea versiunii documentului și
 * a migrării până la 9; schema 10 e refuzată („scris de o versiune mai nouă”), iar `inchis: false` și laturile noi nu
 * sunt valide. Până la 2.3c-2 era `verificaO`.
 */
export function verificaPanaLaV9O(doc: unknown): string[] {
  if (!esteObiect(doc)) return ['[schema] documentul nu e un obiect'];
  const s = doc['schema'];
  if (s === 1) return verificaV1(doc);
  if (s === 2) return verificaV2V9(doc);
  // v3–v8 trec prin verificaArboreO, nu prin verificaV2…V9, deci regula numerelor nefinite se pune aici.
  if (s === 3) return cuFinit(doc, verificaV3V9(doc));
  if (s === 4) return cuFinit(doc, verificaV4V9(doc));
  if (s === 5) return cuFinit(doc, verificaV5V9(doc));
  if (s === 6) return cuFinit(doc, verificaV6V9(doc));
  if (s === 7) return cuFinit(doc, verificaV7V9(doc));
  if (s === 8) return cuFinit(doc, verificaV8V9(doc));
  if (s === 9) return verificaV9(doc);
  return [`[schema] schema = ${JSON.stringify(s)} nu e 1, 2, 3, 4, 5, 6, 7, 8 sau 9`];
}

/**
 * Ușa unei aplicații rămase pe schema 8 (înainte de felia 2.7b), pentru lipire: verificarea versiunii documentului și a
 * migrării până la 8; schema 9 e refuzată („scris de o versiune mai nouă”), iar o formă `cale` e necunoscută.
 */
export function verificaPanaLaV8O(doc: unknown): string[] {
  if (!esteObiect(doc)) return ['[schema] documentul nu e un obiect'];
  const s = doc['schema'];
  if (s === 1) {
    const p = verificaV1(doc);
    return p.length > 0 ? p : verificaV8(migreazaV1V8O(doc as DocV1O));
  }
  if (s === 2) return verificaV2V8(doc);
  if (s === 3) return verificaV3V8(doc);
  if (s === 4) return verificaV4V8(doc);
  if (s === 5) return verificaV5V8(doc);
  if (s === 6) return verificaV6V8(doc);
  if (s === 7) return verificaV7V8(doc);
  if (s === 8) return verificaV8(doc);
  return [`[schema] schema = ${JSON.stringify(s)} nu e 1, 2, 3, 4, 5, 6, 7 sau 8`];
}

/**
 * Ușa unei aplicații rămase pe schema 7 (înainte de felia 2.6), pentru lipire: verificarea versiunii documentului și a
 * migrării până la 7, cu `colturi` un câmp necunoscut oarecare; schema 8 e refuzată. Un v1 nu poate purta `colturi`
 * pe o operație (migrarea v2 → v3 creează operațiile), deci lanțul lui până la 7 ajunge.
 */
export function verificaPanaLaV7O(doc: unknown): string[] {
  if (!esteObiect(doc)) return ['[schema] documentul nu e un obiect'];
  const s = doc['schema'];
  if (s === 1) {
    const p = verificaV1(doc);
    return p.length > 0 ? p : verificaV7(migreazaV1V7O(doc as DocV1O));
  }
  if (s === 2) return verificaV2V7(doc);
  if (s === 3) return verificaV3V7(doc);
  if (s === 4) return verificaV4V7(doc);
  if (s === 5) return verificaV5V7(doc);
  if (s === 6) return verificaV6V7(doc);
  if (s === 7) return verificaV7(doc);
  return [`[schema] schema = ${JSON.stringify(s)} nu e 1, 2, 3, 4, 5, 6 sau 7`];
}

/**
 * Ușa unei aplicații rămase pe schema 6 (înainte de felia 2.5b), pentru lipire: verificarea versiunii documentului și a
 * migrării până la 6, cu `intrari` un câmp necunoscut oarecare; schema 7 e refuzată. Un v1 nu poate purta `intrari`
 * pe o operație (migrarea v2 → v3 creează operațiile), deci lanțul lui până la 6 ajunge.
 */
export function verificaPanaLaV6O(doc: unknown): string[] {
  if (!esteObiect(doc)) return ['[schema] documentul nu e un obiect'];
  const s = doc['schema'];
  if (s === 1) {
    const p = verificaV1(doc);
    return p.length > 0 ? p : verificaV6(migreazaV1V6O(doc as DocV1O));
  }
  if (s === 2) return verificaV2V6(doc);
  if (s === 3) return verificaV3V6(doc);
  if (s === 4) return verificaV4V6(doc);
  if (s === 5) return verificaV5V6(doc);
  if (s === 6) return verificaV6(doc);
  return [`[schema] schema = ${JSON.stringify(s)} nu e 1, 2, 3, 4, 5 sau 6`];
}

/**
 * Ușa unei aplicații rămase pe schema 5 (înainte de felia 2.5a), pentru lipire: verificarea versiunii documentului și a
 * migrării până la 5, cu `rampa` un câmp necunoscut oarecare; schema 6 e refuzată. Un v1 nu poate purta `rampa` pe o
 * operație (migrarea v2 → v3 creează operațiile), deci lanțul lui până la 6 spune același lucru.
 */
export function verificaPanaLaV5O(doc: unknown): string[] {
  if (!esteObiect(doc)) return ['[schema] documentul nu e un obiect'];
  const s = doc['schema'];
  if (s === 1) return verificaV1(doc);
  if (s === 2) return verificaV2V5(doc);
  if (s === 3) return verificaV3V5(doc);
  if (s === 4) return verificaV4V5(doc);
  if (s === 5) return verificaV5(doc);
  return [`[schema] schema = ${JSON.stringify(s)} nu e 1, 2, 3, 4 sau 5`];
}

/** Categoriile distincte dintr-o listă de probleme, în ordinea apariției. */
export function categoriiO(probleme: readonly string[]): string[] {
  return [...new Set(probleme.map((p) => /^\[([a-z-]+)\]/.exec(p)?.[1] ?? '?'))];
}

// ---------------------------------------------------------------------------------------------------------------

/**
 * Prima diferență dintre două valori JSON, ca text, sau `undefined` dacă sunt egale. Numerele se compară cu `===`
 * (deci −0 = 0, cum cere contractul), obiectele după mulțimea cheilor proprii, nu după ordinea lor.
 */
export function diferenta(a: unknown, b: unknown, cale = '$'): string | undefined {
  if (typeof a === 'number' && typeof b === 'number') return a === b ? undefined : `${cale}: ${a} ≠ ${b}`;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) {
    return Object.is(a, b) ? undefined : `${cale}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`;
  }
  if (Array.isArray(a) !== Array.isArray(b)) return `${cale}: o listă față de un obiect`;
  const ka = Object.keys(a).sort();
  const kb = Object.keys(b).sort();
  if (ka.length !== kb.length || ka.some((k, i) => k !== kb[i])) return `${cale}: cheile [${ka.join(', ')}] ≠ [${kb.join(', ')}]`;
  for (const k of ka) {
    const d = diferenta((a as Liber)[k], (b as Liber)[k], `${cale}.${k}`);
    if (d !== undefined) return d;
  }
  return undefined;
}

// ---------------------------------------------------------------------------------------------------------------
// Documentul v11–v20 (felia 5.1↑c; v19 din felia 5.9↑, v20 din felia 12.1↑).

/**
 * Partea v11–v18 a oracolului (felia 5.1↑c, sesiune independentă: scrisă doar din textul ADR-urilor, fără să citesc ușa
 * aplicației sau partea v11–v18 de dinainte, pe care o înlocuiește). Stă peste contractul v10 de mai sus (`verificaV10`,
 * `verificaPanaLaV10O`, `ridicaV10O`); fiecare versiune nouă adaugă câmpuri pe operație, iar ușa curentă e v19
 * (`verificaO`, `ridicaO`; v19 adăugată în felia 5.9↑, tot din textul ADR-ului). Cazurile ei pe hârtie sunt la finalul lui
 * `document.cazuri.ts`; proba, cu ușa aplicației, în `test/unit/document.v19.oracol.test.ts`.
 *
 * Ce spun ADR-urile (le urmez literal; alegerile mele, unde textul tace, sunt marcate „ALEGERE”, iar ce se poate citi în
 * două feluri, „AMBIGUU”):
 * - v11 (ADR 0069 §1–§2): `tip` ∈ { profil, buzunar }; `pasLateral` opțional, un număr finit în (0, 50]. Ușa judecă DOAR
 *   felul și pasul; potrivirea (pasul prezent și cel mult raza frezei, latura interior, nimic din profil) e a lucrării: un
 *   buzunar fără pas, pe exterior sau cu urechi trece de ușă, iar un profil cu `pasLateral` la fel („nu schimbă nimic”).
 * - v12 (ADR 0076 §1, §7): `coborare` opțional, `{ fel }`: `plonjare` (fără parametri), `rampa` (`unghi`), `zigzag`
 *   (`unghi`, `lungime`), `elice` (`unghi`, `raza`); unghiul finit în (0, 45], lungimea și raza finite, pozitive, „sub
 *   plafoanele lor”; obiectele sunt deschise. Pragurile lucrării (0,5°, 1 mm, 0,5 mm) nu sunt ale ușii.
 *   - ALEGERE: plafonul lungimii și al razei e `PLAFON.latura`, 10 000 mm („latura și razele ≤ 10 000 mm”, ADR 0024; la
 *     fel `rampa.lungime` și `intrari.raza`, ADR 0029, 0030). AMBIGUU: ADR 0076 nu-l numește.
 *   - ALEGERE: fiecare fel își judecă doar parametrii lui, obligatorii; parametrii altui fel rămași în obiect (§5: „valorile
 *     tuturor felurilor rămân scrise”) sunt câmpuri necunoscute. AMBIGUU: o rampă cu `raza: -1`.
 *   - ALEGERE: `coborare` stă pe orice fel de operație, ca `pasLateral` (ușa judecă schema, lucrarea potrivirea; §5: „un
 *     profil n-are coborâre” e al ferestrei); `null` nu e o valoare (lipsa e plonjarea).
 * - v13 (ADR 0087 §1, §6): `tip` primește `gaurire`; `retragereCompleta` opțional, un întreg 1–100 (ALEGERE: pe orice fel;
 *   întreg după `Number.isInteger`, ca `urechi.numar`).
 * - v14 (ADR 0090 §1, §5): `tip` primește `vcarve`; `scula.forma` opțional, `{ tip: 'v', unghi }`, unghiul finit în
 *   [1, 179], câmpurile necunoscute ale formei rămân. ALEGERE: `null` nu e o formă (lipsa = freza plată).
 * - v15 (ADR 0091 §1): `fundPlat` opțional, `{ scula, pasLateral }`: scula ca a operației (numărul întreg 1–999, numele
 *   text de cel mult 200, diametrul finit în (0, 100]), pasul lateral finit în (0, 50]. Potrivirea (doar pe V-carve, freza
 *   plată, pasul cel mult raza ei, alt T) e a lucrării. ALEGERE: obiectul și scula lui sunt deschise, iar „scula ca a
 *   operației” cuprinde și `forma`, judecată ca forma frezei operației (ADR 0092 §1: pe scula fundului, „lucrarea refuză
 *   oricum o formă”, deci ușa o lasă); numele e obligatoriu, ca la scula operației (alegerea părții v3).
 * - v16 (ADR 0092 §1): `varf` opțional în forma frezei (și a frezei fundului plat), finit în (0, 100]; `directie`
 *   opțional, `invers` sau `scurt` (ALEGERE: pe orice operație; potrivirea, doar pe linie, e a lucrării).
 * - v17 (ADR 0093 §1): `rest` opțional, o listă de 1–8 freze `{ scula, pasLateral }` (scula ca a operației, pasul în
 *   (0, 50]), pe operație și pe fundul plat. ALEGERE: frezele sunt obiecte deschise și pot sta pe orice fel (potrivirea
 *   e a lucrării); fiecare scula a lor e judecată ca a operației, cu forma ei.
 * - v18 (ADR 0094 §1): `strategie` opțional, `{ fel: 'paralel', unghi }`, unghiul finit în [0, 180). ALEGERE: obiect
 *   deschis, pe orice fel (refuzurile lui, pe alt fel sau cu o coborâre, sunt ale lucrării).
 * - v19 (ADR 0133 §1): `rang` opțional, un întreg în [0, 100 000] (plafonul operațiilor). ALEGERE: pe orice fel; întreg
 *   după `Number.isInteger`, ca `retragereCompleta`; rangurile egale sunt valide (ordinea dintre ele e a lucrării).
 * - v20 (ADR 0170 §1, „Contractul ușii”): `incrustatie` opțional, un obiect deschis pe orice fel: `fel` = 'v', `joc` și
 *   `fierastrau` finite în (0, 1 000], `margine` finită în [0, 10 000], `jurDop` = 'fata' / 'banda', toate cerute. Potrivirea cu
 *   felul, freza și adâncimea e a lucrării (textul o spune).
 * - v21 (ADR 0171 §1): `incrustatie` poate fi și cu pereți drepți, `fel` = 'drept': `jocLateral` finit în (0, 1 000],
 *   `dop` = 'ridicat' / 'decupat', `sprijin` = 'fund' / 'fata', `joc` și `fierastrau` ca la V, `margine` ca la V, toate cerute;
 *   `frezeDop` opțional, o listă ca frezele de rest. Felul operației (buzunarul) îl cere lucrarea. Pe un v20, `fel` = 'drept' e
 *   refuzat de ușa lui, iar `jocLateral`, `dop`, `sprijin` sau `frezeDop` în `incrustatie` sunt ciocniri la v20 → v21.
 * - v22 (ADR 0172): incrustația în V poate avea `banda` (cu `jurDop` = 'banda'), un obiect deschis: `latime` opțional, finit
 *   în (0, 10 000]; `decupare` true / false; `grosimePlaca` finit în (0, 1 000]; `freza` opțional, ca scula operației; `punti`
 *   ca urechile. Potrivirea (lățimea cea mai mică, placa față de dop și de punți, freza plată) e a lucrării. Pe un v21,
 *   `banda` în `incrustatie` e o ciocnire la v21 → v22.
 * - v24 (ADR 0174): incrustația cu pereți drepți poate avea `punti`, ca urechile (un întreg 1–100, lățimea și grosimea
 *   pozitive), un obiect deschis. Potrivirea (pe buclă, față de placă) e a lucrării. Pe un v23, `punti` în `incrustatie` e o
 *   ciocnire la v23 → v24 (pe orice fel de incrustație, ca la v21).
 * - v25 (ADR 0175): incrustația cu pereți drepți poate avea `locas` ('buzunar' / 'gaura') și `treapta` (un obiect deschis:
 *   `adancime` în (0, 1 000], `latime` în (0, 10 000], `spre` opțional 'interior' / 'exterior'), iar `sprijin` primește
 *   'umar'. Geometria (d față de adâncime, deschiderea de sub umăr, sprijinul potrivit locașului) e a lucrării. Pe un v24,
 *   `locas` sau `treapta` în `incrustatie` e o ciocnire la v24 → v25 (pe orice fel), iar sprijinul 'umar' nu e o valoare v24.
 * - v26 (ADR 0211): urechile unei operații pot avea `mod` (unul din 'egale', 'alese', 'lemn', 'lungi', 'scurte', 'mijloc';
 *   lipsă = la distanțe egale) și `locuri`, doar cu modul 'alese': un obiect cu chei id-uri de ELEMENTE ale operației (din
 *   `noduri`), fiecare cu o listă de cel mult 100 de puncte, obiecte cu `x` și `y` numere finite (în coordonatele
 *   elementului; câmpurile necunoscute ale punctului se păstrează). Câte urechi, potrivirea lor pe buclă și pornirea sunt ale
 *   lucrării. O cheie `__proto__` e un id ca oricare (ADR 0024 §9). Pe un v25, `mod` sau `locuri` în `urechi` e o ciocnire
 *   la v25 → v26. Punțile dopului (v24) rămân urechi fără locuri: acolo `mod` și `locuri` sunt câmpuri necunoscute.
 * - v27 (ADR 0300 §5): orice freză a unei operații (a ei, ale frezelor de rest, a fundului plat și ale frezelor lui de rest,
 *   ale dopului drept, freza benzii) poate avea `biblioteca` (un obiect cu `id`, ca id-urile documentului, și `rev`, un întreg
 *   sigur de la 1), `regim` (un obiect cu `turatie` întreagă în [1, 100 000], `avans` și `plonjare` în (0, 100 000], toate trei
 *   cerute) și `tais` (în (0, 1 000], ca adâncimea unei operații). Câmpurile necunoscute ale obiectelor se păstrează. Ce face
 *   lucrarea cu ele (turația, avansurile, refuzul adâncimii peste tăiș, două turații pe un T) nu e al ușii. Pe un v26,
 *   `biblioteca`, `regim` sau `tais` pe oricare din frezele operației e o ciocnire la v26 → v27; în afara unei freze (pe
 *   operație, pe fundul plat) sunt câmpuri necunoscute.
 * - Migrările v10 → … → v22 schimbă doar numărul. Un document marcat vN cu un câmp al lui vN+1 e refuzat („nu e un
 *   document vN valid”), cu câmpul PROPRIU: v10 cu `pasLateral` pe o operație (un buzunar e refuzat deja de schema v10);
 *   v11 cu `coborare`; v12 cu `retragereCompleta` (găurirea e refuzată de schema v12); v13 cu `forma` pe scula operației
 *   (V-carve-ul, de schema v13); v14 cu `fundPlat`; v15 cu `directie`, sau cu `varf` în forma frezei operației ori a
 *   fundului ei plat; v16 cu `rest` pe operație sau pe fundul ei plat; v17 cu `strategie`; v18 cu `rang`; v19 cu `incrustatie`; v20 cu `jocLateral`, `dop`, `sprijin` sau `frezeDop` în `incrustatie`; v21 cu `banda` în `incrustatie`. Verificarea apără tot lanțul
 *   (ADR 0070, „Respinse”): un v4 cu `pasLateral` trece de v4 … v10 (câmp necunoscut) și se ciocnește la v10 → v11.
 *   ALEGERE: ciocnirea e doar unde o pune textul (pe operație, pe scula sau forma ei, pe fundul plat); același nume în
 *   altă parte (pe sculă, în afara formei, pe nod, pe piesă, sus) rămâne un câmp necunoscut oarecare.
 * - Ușa (ADR 0024, precizările 9–10; ADR 0070 §2): un v22 valid trece neschimbat (o copie, cu cheile `__proto__`);
 *   un document vechi urcă la v22; unul mai nou, fără versiune întreagă sau care nu e obiect se refuză. Ușa curentă (fără
 *   migrări) întoarce `null` pentru o versiune întreagă 1 … 21 (cere migrările), altfel exact verdictul ușii întregi.
 * - Imbricarea: tot JSON-ul, cu obiectele noi, are cel mult 200 de niveluri (ADR 0024, precizarea 5).
 *
 * Categoriile noi: `[pas-lateral]`, `[coborare]`, `[retragere]`, `[fund-plat]`, `[directie]`, `[rest]`, `[strategie]`,
 * `[rang]`, `[incrustatie]`.
 * Felul operației rămâne `[operatie]`, forma frezei operației `[scula]`, ciocnirile `[ciocnire]`, imbricarea `[adancime]`,
 * iar versiunea `[schema]`.
 */

// ---------------------------------------------------------------------------------------------------------------
// Contractul, ca date.

/** Prima versiune a acestei părți (cea dinainte e a părții v1–v10). */
export const PRIMA_NOUA_O = 11;

/**
 * Marginile noi ale ușii, din ADR-uri (cu ALEGERILE din antet). Scula fundului plat și a frezelor de rest („ca a operației”)
 * și imbricarea JSON-ului au marginile contractului v3 (`PLAFOANE_O`).
 */
export const PLAFOANE_V18_O = {
  /** ADR 0069 §1: pasul lateral, în (0, 50] mm, „jumătatea plafonului diametrului”. */
  pasLateral: PLAFOANE_O.sculaDiametru / 2,
  /** ADR 0076 §1: unghiul coborârii, în (0, 45]°. */
  unghiCoborare: 45,
  /** ADR 0076 §1, ALEGERE: lungimea zigzagului, în (0, `PLAFON.latura`] = (0, 10 000] mm. */
  lungimeCoborare: PLAFOANE_O.latura,
  /** ADR 0076 §1, ALEGERE: raza elicei, în (0, `PLAFON.latura`] = (0, 10 000] mm (razele, ADR 0024). */
  razaCoborare: PLAFOANE_O.latura,
  /** ADR 0087 §1: la al câtelea pas iese freza, întreg 1–100. */
  retragereMin: 1,
  retragereMax: 100,
  /** ADR 0090 §1: unghiul inclus al vârfului frezei în V, în [1, 179]°. */
  unghiVMin: 1,
  unghiVMax: 179,
  /** ADR 0092 §1: diametrul vârfului plat, în (0, 100] mm. */
  varf: 100,
  /** ADR 0093 §1: câte freze de rest, 1–8. */
  restMin: 1,
  restMax: 8,
  /** ADR 0094 §1: unghiul liniilor, în [0, 180)°. */
  unghiStrategie: 180,
} as const;

/** ADR 0133 §1: rangul operației, un întreg în [0, 100 000] (plafonul operațiilor). */
export const RANG_MAXIM_O = 100_000;

/**
 * ADR 0170 §1 („Contractul ușii”): incrustația, un obiect deschis, pe orice fel; `fel` = 'v'; `joc` și `fierastrau` finite în
 * (0, 1 000] mm (plafonul adâncimii unei operații); `margine` finită în [0, 10 000] mm (plafonul laturii); `jurDop` = 'fata' sau
 * 'banda'; toate cinci cerute.
 */
export const INCRUSTATIE_O = {
  jocMax: 1_000, fierastrauMax: 1_000, margineMax: 10_000, jurDop: ['fata', 'banda'], jocLateralMax: 1_000, dop: ['ridicat', 'decupat'],
  sprijin: ['fund', 'fata'], latimeBandaMax: 10_000, grosimePlacaMax: 1_000,
  // v25 (ADR 0175): sprijinul și pe umăr, locașul, umărul treptei.
  sprijinV25: ['fund', 'fata', 'umar'], locas: ['buzunar', 'gaura'], spreTreapta: ['interior', 'exterior'], adancimeTreaptaMax: 1_000,
  latimeTreaptaMax: 10_000,
} as const;

/** Felurile operației, pe versiune (ADR 0069 §1, ADR 0087 §6, ADR 0090 §5). */
export function felurileO(versiune: number): readonly string[] {
  // ADR 0307 (v41): textura din freză.
  if (versiune >= 41) return ['profil', 'buzunar', 'gaurire', 'vcarve', 'finisare', 'degrosare', 'tesire', 'textura'];
  // ADR 0306 §3 (v36): teșirea cu profil.
  if (versiune >= 36) return ['profil', 'buzunar', 'gaurire', 'vcarve', 'finisare', 'degrosare', 'tesire'];
  // ADR 0313 §2 (v30): degroșarea reliefului.
  if (versiune >= 30) return ['profil', 'buzunar', 'gaurire', 'vcarve', 'finisare', 'degrosare'];
  // ADR 0312 §2 (v29): finisarea reliefului.
  if (versiune >= 29) return ['profil', 'buzunar', 'gaurire', 'vcarve', 'finisare'];
  if (versiune >= 14) return ['profil', 'buzunar', 'gaurire', 'vcarve'];
  if (versiune >= 13) return ['profil', 'buzunar', 'gaurire'];
  if (versiune >= 11) return ['profil', 'buzunar'];
  return ['profil'];
}

/** ADR 0076 §1: felurile coborârii și parametrii fiecăruia. */
export const FELURI_COBORARE_O = {
  plonjare: [],
  rampa: ['unghi'],
  zigzag: ['unghi', 'lungime'],
  elice: ['unghi', 'raza'],
} as const satisfies Record<string, readonly string[]>;
/** ADR 0092 §1: direcțiile pe linie (lipsa = în sensul desenului). */
export const DIRECTII_O = ['invers', 'scurt'] as const;

/** ADR 0300 §5 (v27): căile frezelor unei operații, cu `[]` pentru fiecare element al unei liste. */
export const FREZE_OPERATIE_O = [
  'scula', 'rest[].scula', 'fundPlat.scula', 'fundPlat.rest[].scula', 'incrustatie.frezeDop[].scula', 'incrustatie.banda.freza',
] as const;

/**
 * Câmpurile pe care le aduce fiecare versiune pe operație (cele cu `.` sunt mai adânc). Tot de aici vin ciocnirile
 * migrării vN-1 → vN (vezi `ciocniriO`). v23 (ADR 0210 §7) aduce un câmp pe INSTANȚĂ, nu pe operație: el se scrie cu
 * prefixul `instanta:` (`PE_INSTANTA_O`), iar ciocnirea lui e pe orice instanță a oricărei foi.
 */
export const CAMPURI_NOI_O: Readonly<Record<number, readonly string[]>> = {
  11: ['pasLateral'],
  12: ['coborare'],
  13: ['retragereCompleta'],
  14: ['scula.forma'],
  15: ['fundPlat'],
  16: ['directie', 'scula.forma.varf', 'fundPlat.scula.forma.varf'],
  17: ['rest', 'fundPlat.rest'],
  18: ['strategie'],
  19: ['rang'],
  20: ['incrustatie'],
  21: ['incrustatie.jocLateral', 'incrustatie.dop', 'incrustatie.sprijin', 'incrustatie.frezeDop'],
  22: ['incrustatie.banda'],
  // ADR 0210 §7: „o instanță care are deja un câmp necunoscut `texte` e refuzată, cu motiv (ciocnire, ca la ADR 0024 §7)”.
  23: ['instanta:texte'],
  // ADR 0174: „un document v23 care are deja `punti` în `incrustatie` (un câmp necunoscut) e refuzat, ca ciocnire”.
  24: ['incrustatie.punti'],
  // ADR 0175: „un v24 cu `locas` sau `treapta` în `incrustatie` (câmpuri necunoscute atunci) e refuzat, ca ciocnire”.
  25: ['incrustatie.locas', 'incrustatie.treapta'],
  // ADR 0211: „un v25 poate avea, ca necunoscute, câmpurile `mod` sau `locuri` în urechile unei operații, pe care v26 le
  // folosește: un astfel de document nu e un v25 valid”.
  26: ['urechi.mod', 'urechi.locuri'],
  // ADR 0300 §5: „un document marcat v26 care are deja câmpurile e refuzat”, pe oricare din frezele operației (`[]` = fiecare
  // element al listei).
  27: FREZE_OPERATIE_O.flatMap((f) => ['biblioteca', 'regim', 'tais'].map((c) => `${f}.${c}`)),
  // ADR 0310 §1 (v28): relieful e o formă nouă a elementului, nu un câmp; un v27 cu forma `relief` e refuzat de forma lui
  // (o formă necunoscută), deci nu e nicio ciocnire pe operație.
  28: [],
  // ADR 0312 §3 (v29): câmpul `finisare`, necunoscut la v28, e ciocnirea; felul `finisare` și forma `bila` le refuză chiar
  // contractul v28 (un fel necunoscut, o formă care nu e V).
  29: ['finisare'],
  // ADR 0313 §3 (v30): câmpul `degrosare`, necunoscut la v29, e ciocnirea; felul `degrosare` îl refuză chiar contractul v29.
  30: ['degrosare'],
  // ADR 0306 §5, „Documentul (v33)”: „un document marcat v32 care are deja `decalare` pe o operație (un câmp necunoscut atunci)
  // e refuzat, ca ciocnire”.
  33: ['decalare'],
  // ADR 0306 §1, „Documentul (v34)”: „un document marcat v33 care are deja `canelura` pe o operație (un câmp necunoscut atunci)
  // e refuzat, ca ciocnire”.
  34: ['canelura'],
  // ADR 0306 §2, „Documentul (v35)”: „un document marcat v34 care are deja `incrucisari` pe o operație (un câmp necunoscut atunci)
  // e refuzat, ca ciocnire”.
  35: ['incrucisari'],
  // ADR 0306 §3, „Documentul (v36)”: câmpul `tesire`, necunoscut la v35, e ciocnirea; felul `tesire` îl refuză chiar contractul
  // v35 (un fel necunoscut).
  36: ['tesire'],
  // ADR 0325 §1, „Implementarea 19.1↑c” (v37): câmpul `reteta` al unui strat de relief, necunoscut la v36, e ciocnirea.
  37: ['strat-relief:reteta'],
  // ADR 0350 §1, „Implementarea 20.1↑c-5” (v38): modelul 3D e o formă nouă a elementului, ca relieful la v28; un v37 cu forma
  // `model` e refuzat de forma lui (o formă necunoscută), deci nu e nicio ciocnire pe operație.
  38: [],
  // ADR 0306 §4, „Documentul (v39)”: „un document marcat v38 care are deja `perna` pe o operație (un câmp necunoscut atunci) e
  // refuzat, ca ciocnire”.
  39: ['perna'],
  // ADR 0307, „Documentul (v41)”: câmpul `textura`, necunoscut la v40, e ciocnirea; felul `textura` îl refuză chiar contractul
  // v40 (un fel necunoscut).
  41: ['textura'],
  // ADR 0392 §1 (v42): „un v41 care le are deja e o ciocnire”, pe oricare din frezele operației, ca la v27.
  42: FREZE_OPERATIE_O.flatMap((f) => ['lungimeLibera', 'coada'].map((c) => `${f}.${c}`)),
  // ADR 0394 §2 (v43): „o versiune dinainte care îl are e o ciocnire”: câmpul `felie` pe forma unui relief sau a unui model 3D.
  43: ['forma-3d:felie'],
  // ADR 0350, „Forma în document (20.1↑f-3)” (v44): câmpul `zona`, necunoscut la v43, e ciocnirea.
  44: ['zona'],
  // ADR 0327 (v45): „un document marcat v44 care are deja `podea` în `finisare` sau în `degrosare` (un câmp necunoscut atunci)
  // e refuzat, ca ciocnire”.
  45: ['finisare.podea', 'degrosare.podea'],
  // ADR 0331 §4 (v46): o cotă de poziție pe o foaie a unui document marcat v45 (felul era necunoscut atunci, deci păstrat
  // neatins) e ciocnirea.
  46: ['cota-fel:pozitie'],
  // ADR 0350, „Implementarea (20.1↑k)” (v47): câmpul `conservativ` al unui strat de relief, necunoscut la v46, e ciocnirea.
  47: ['strat-relief:conservativ'],
};

/** Prefixul unui câmp nou de pe instanță în `CAMPURI_NOI_O` (v23); restul sunt căi pe operație. */
export const PE_INSTANTA_O = 'instanta:';
/** Prefixul unui câmp nou de pe un strat de relief în `CAMPURI_NOI_O` (v37). */
export const PE_STRAT_RELIEF_O = 'strat-relief:';
/** Prefixul unui câmp nou de pe forma unui relief sau a unui model 3D în `CAMPURI_NOI_O` (v43). */
export const PE_FORMA_3D_O = 'forma-3d:';
/** Prefixul unui fel nou de cotă în `CAMPURI_NOI_O` (v46): o cotă de pe orice foaie, cu `fel` egal cu restul numelui. */
export const PE_COTA_FEL_O = 'cota-fel:';

// ---------------------------------------------------------------------------------------------------------------
// Tipurile.

export type FelOperatieO = 'profil' | 'buzunar' | 'gaurire' | 'vcarve';
export type CoborareO = Liber & (
  | { fel: 'plonjare' }
  | { fel: 'rampa'; unghi: number }
  | { fel: 'zigzag'; unghi: number; lungime: number }
  | { fel: 'elice'; unghi: number; raza: number }
);
/** Forma frezei: v14 `{ tip: 'v', unghi }`, v16 și `varf`. */
export type FormaSculaO = Liber & { tip: 'v'; unghi: number; varf?: number };
export type SculaV14O = SculaO & { forma?: FormaSculaO };
export type FrezaRestO = Liber & { scula: SculaV14O; pasLateral: number };
export type FundPlatO = Liber & { scula: SculaV14O; pasLateral: number; rest?: FrezaRestO[] };
export type StrategieO = Liber & { fel: 'paralel'; unghi: number };

/** Ce au în comun operațiile v11–v18 cu cele v10 (în afară de fel și de sculă). */
type BazaOperatieO = Liber & {
  id: string; noduri: string[]; latura: LaturaV10O; adancime: number; pas: number;
  sens: SensO; urechi: UrechiO | null; rampa: RampaO | null; intrari: IntrariO | null; colturi: ColturiO | null;
  despartire?: boolean;
};
export type OperatieV11O = BazaOperatieO & { tip: 'profil' | 'buzunar'; scula: SculaO; pasLateral?: number };
export type OperatieV12O = OperatieV11O & { coborare?: CoborareO };
export type OperatieV13O = BazaOperatieO & {
  tip: 'profil' | 'buzunar' | 'gaurire'; scula: SculaO; pasLateral?: number; coborare?: CoborareO; retragereCompleta?: number;
};
export type OperatieV14O = BazaOperatieO & {
  tip: FelOperatieO; scula: SculaV14O; pasLateral?: number; coborare?: CoborareO; retragereCompleta?: number;
};
export type OperatieV15O = OperatieV14O & { fundPlat?: FundPlatO };
export type OperatieV16O = OperatieV15O & { directie?: (typeof DIRECTII_O)[number] };
export type OperatieV17O = OperatieV16O & { rest?: FrezaRestO[] };
export type OperatieV18O = OperatieV17O & { strategie?: StrategieO };
export type OperatieV19O = OperatieV18O & { rang?: number };
export type IncrustatieO = Liber & { fel: 'v'; joc: number; fierastrau: number; margine: number; jurDop: (typeof INCRUSTATIE_O.jurDop)[number] };
export type OperatieV20O = OperatieV19O & { incrustatie?: IncrustatieO };
/** v21 (ADR 0171): și incrustația cu pereți drepți. */
export type IncrustatieDreaptaO = Liber & {
  fel: 'drept'; jocLateral: number; dop: (typeof INCRUSTATIE_O.dop)[number]; sprijin: (typeof INCRUSTATIE_O.sprijinV25)[number];
  joc: number; fierastrau: number; margine: number; frezeDop?: FrezaRestO[];
  /** v24 (ADR 0174): punțile dopului decupat, ca urechile. */
  punti?: Liber & { numar: number; latime: number; grosime: number };
  /** v25 (ADR 0175): locașul prin foaie și umărul treptei. */
  locas?: (typeof INCRUSTATIE_O.locas)[number];
  treapta?: Liber & { adancime: number; latime: number; spre?: (typeof INCRUSTATIE_O.spreTreapta)[number] };
};
export type OperatieV21O = OperatieV19O & { incrustatie?: IncrustatieO | IncrustatieDreaptaO };
/** v22 (ADR 0172): și banda dopului în V. */
export type BandaO = Liber & {
  latime?: number; decupare: boolean; grosimePlaca: number; freza?: Liber; punti: Liber & { numar: number; latime: number; grosime: number };
};
export type OperatieV22O = OperatieV19O & { incrustatie?: (IncrustatieO & { banda?: BandaO }) | IncrustatieDreaptaO };

export type PiesaV11O = PiesaO & { operatii: OperatieV11O[] };
export type PiesaV12O = PiesaO & { operatii: OperatieV12O[] };
export type PiesaV13O = PiesaO & { operatii: OperatieV13O[] };
export type PiesaV14O = PiesaO & { operatii: OperatieV14O[] };
export type PiesaV15O = PiesaO & { operatii: OperatieV15O[] };
export type PiesaV16O = PiesaO & { operatii: OperatieV16O[] };
export type PiesaV17O = PiesaO & { operatii: OperatieV17O[] };
export type PiesaV18O = PiesaO & { operatii: OperatieV18O[] };
export type PiesaV19O = PiesaO & { operatii: OperatieV19O[] };
export type PiesaV20O = PiesaO & { operatii: OperatieV20O[] };
export type PiesaV21O = PiesaO & { operatii: OperatieV21O[] };
export type PiesaV22O = PiesaO & { operatii: OperatieV22O[] };

export type DocV11O = Liber & { schema: 11; rev: number; piese: PiesaV11O[]; foi: FoaieO[] };
export type DocV12O = Liber & { schema: 12; rev: number; piese: PiesaV12O[]; foi: FoaieO[] };
export type DocV13O = Liber & { schema: 13; rev: number; piese: PiesaV13O[]; foi: FoaieO[] };
export type DocV14O = Liber & { schema: 14; rev: number; piese: PiesaV14O[]; foi: FoaieO[] };
export type DocV15O = Liber & { schema: 15; rev: number; piese: PiesaV15O[]; foi: FoaieO[] };
export type DocV16O = Liber & { schema: 16; rev: number; piese: PiesaV16O[]; foi: FoaieO[] };
export type DocV17O = Liber & { schema: 17; rev: number; piese: PiesaV17O[]; foi: FoaieO[] };
export type DocV18O = Liber & { schema: 18; rev: number; piese: PiesaV18O[]; foi: FoaieO[] };
export type DocV19O = Liber & { schema: 19; rev: number; piese: PiesaV19O[]; foi: FoaieO[] };
export type DocV20O = Liber & { schema: 20; rev: number; piese: PiesaV20O[]; foi: FoaieO[] };
export type DocV21O = Liber & { schema: 21; rev: number; piese: PiesaV21O[]; foi: FoaieO[] };
export type DocV22O = Liber & { schema: 22; rev: number; piese: PiesaV22O[]; foi: FoaieO[] };

/** Un document v11 … v24, după numărul lui. */
export type DocNouO = DocV11O | DocV12O | DocV13O | DocV14O | DocV15O | DocV16O | DocV17O | DocV18O | DocV19O | DocV20O | DocV21O | DocV22O | DocV23O | DocV24O | DocV25O | DocV26O | DocV27O | DocV28O | DocV29O | DocV30O | DocV31O | DocV32O | DocV33O | DocV34O | DocV35O | DocV36O | DocV37O | DocV38O | DocV39O;

// ---------------------------------------------------------------------------------------------------------------
// Ajutoarele.

const are = (o: Liber, camp: string): boolean => Object.hasOwn(o, camp);
/** O valoare, în mesaj (numerele cu `String`, ca `Infinity` și `NaN` să nu devină `null`). */
const arata = (v: unknown): string => (typeof v === 'number' ? String(v) : (JSON.stringify(v) ?? String(v)));
/** Un număr finit în (0, max]. */
const pozitivPana = (v: unknown, max: number): boolean => typeof v === 'number' && Number.isFinite(v) && v > 0 && v <= max;
/** Un număr finit în [min, max]. */
const intre = (v: unknown, min: number, max: number): boolean => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
/** Un întreg în [min, max] (`Number.isInteger`: 4.0 din JSON e 4). */
const intreg = (v: unknown, min: number, max: number): boolean => typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;

/** Operațiile documentului, cu poziția lor (`piese[i].operatii[k]`); doar unde forma permite (restul îl spune v10). */
function operatiile(doc: Liber): Array<{ readonly op: Liber; readonly unde: string }> {
  const rez: Array<{ readonly op: Liber; readonly unde: string }> = [];
  const piese = doc['piese'];
  if (!Array.isArray(piese)) return rez;
  piese.forEach((p: unknown, i) => {
    if (!esteObiect(p) || !Array.isArray(p['operatii'])) return;
    (p['operatii'] as unknown[]).forEach((op, k) => {
      if (esteObiect(op)) rez.push({ op, unde: `piese[${i}].operatii[${k}]` });
    });
  });
  return rez;
}

/** Instanțele documentului, cu poziția lor (`foi[i].instante[k]`); doar unde forma permite (restul îl spune v10). */
function instantele(doc: Liber): Array<{ readonly inst: Liber; readonly unde: string; readonly i: number; readonly k: number }> {
  const rez: Array<{ readonly inst: Liber; readonly unde: string; readonly i: number; readonly k: number }> = [];
  const foi = doc['foi'];
  if (!Array.isArray(foi)) return rez;
  foi.forEach((f: unknown, i) => {
    if (!esteObiect(f) || !Array.isArray(f['instante'])) return;
    (f['instante'] as unknown[]).forEach((inst, k) => {
      if (esteObiect(inst)) rez.push({ inst, unde: `foi[${i}].instante[${k}]`, i, k });
    });
  });
  return rez;
}

// ---------------------------------------------------------------------------------------------------------------
// Câmpurile noi, fiecare cu motivele lui (o listă goală = bun).

/**
 * ADR 0090 §1, ADR 0092 §1: forma frezei (`{ tip: 'v', unghi }`, de la v16 și `varf`); ADR 0312 §1 (v29): și bila,
 * `{ tip: 'bila' }`, fără alte câmpuri cerute (raza e diametrul / 2; câmpurile necunoscute rămân, nejudecate). ADR 0303 §1
 * (v31): și toroidala, `{ tip: 'toroidala', raza }`, cu raza colțului în (0, plafonul diametrului]; sub jumătatea
 * diametrului o judecă scula (`problemeSculaO`). ADR 0304 §1 (v32): și profilul desenat, `{ tip: 'profil', puncte }`
 * (`problemeProfilO`; ultimul r cât raza o judecă scula).
 */
export function problemeFormaO(forma: unknown, versiune: number): string[] {
  if (!esteObiect(forma)) return [` = ${arata(forma)} nu e un obiect { tip: 'v', unghi }`];
  if (versiune >= 29 && forma['tip'] === 'bila') return [];
  if (versiune >= 31 && forma['tip'] === 'toroidala') {
    return pozitivPana(forma['raza'], PLAFOANE_O.sculaDiametru) ? []
      : [`.raza = ${are(forma, 'raza') ? arata(forma['raza']) : '(lipsă)'} nu e în (0, ${PLAFOANE_O.sculaDiametru}]`];
  }
  if (versiune >= 32 && forma['tip'] === 'profil') return problemeProfilO(forma);
  const rez: string[] = [];
  const felurile = versiune >= 32 ? "'v' / 'bila' / 'toroidala' / 'profil'" : versiune >= 31 ? "'v' / 'bila' / 'toroidala'" : versiune >= 29 ? "'v' / 'bila'" : "'v'";
  if (forma['tip'] !== 'v') rez.push(`.tip = ${are(forma, 'tip') ? arata(forma['tip']) : '(lipsă)'} nu e ${felurile}`);
  if (!intre(forma['unghi'], PLAFOANE_V18_O.unghiVMin, PLAFOANE_V18_O.unghiVMax)) {
    rez.push(`.unghi = ${are(forma, 'unghi') ? arata(forma['unghi']) : '(lipsă)'} nu e în [${PLAFOANE_V18_O.unghiVMin}, ${PLAFOANE_V18_O.unghiVMax}]`);
  }
  if (versiune >= 16 && are(forma, 'varf') && !pozitivPana(forma['varf'], PLAFOANE_V18_O.varf)) {
    rez.push(`.varf = ${arata(forma['varf'])} nu e în (0, ${PLAFOANE_V18_O.varf}]`);
  }
  return rez;
}

/** ADR 0025, „scula ca a operației” (ADR 0091 §1, ADR 0093 §1): numărul, numele, diametrul și (v14) forma. */
export function problemeSculaO(scula: unknown, versiune: number): string[] {
  if (!esteObiect(scula)) return [` = ${arata(scula)} nu e un obiect { numar, nume, diametru }`];
  const rez: string[] = [];
  const p = PLAFOANE_O;
  if (!intreg(scula['numar'], p.sculaNumarMin, p.sculaNumarMax)) {
    rez.push(`.numar = ${are(scula, 'numar') ? arata(scula['numar']) : '(lipsă)'} nu e un întreg ${p.sculaNumarMin}–${p.sculaNumarMax}`);
  }
  const nume = scula['nume'];
  if (typeof nume !== 'string' || nume.length > p.sculaNume) {
    rez.push(`.nume = ${are(scula, 'nume') ? arata(nume) : '(lipsă)'} nu e un text de cel mult ${p.sculaNume} caractere`);
  }
  if (!pozitivPana(scula['diametru'], p.sculaDiametru)) {
    rez.push(`.diametru = ${are(scula, 'diametru') ? arata(scula['diametru']) : '(lipsă)'} nu e în (0, ${p.sculaDiametru}]`);
  }
  if (versiune >= 14 && are(scula, 'forma')) rez.push(...problemeFormaO(scula['forma'], versiune).map((m) => `.forma${m}`));
  rez.push(...problemeRazaToroidalaO(scula, versiune));
  rez.push(...problemeCapatProfilO(scula, versiune));
  if (versiune >= 27) rez.push(...problemeFrezaV27O(scula));
  if (versiune >= 42) rez.push(...problemeFrezaV42O(scula));
  return rez;
}

/**
 * ADR 0304 §1 (v32): punctele profilului desenat, ca listă de motive. `puncte`: o listă de 2 … 200 de perechi [r, h], fiecare
 * exact două numere finite, r în [0, plafonul diametrului], h în [0, plafonul adâncimii]; prima (0, 0); r strict crescător;
 * h nedescrescător. Câmpurile necunoscute ale formei rămân, nejudecate.
 */
export function problemeProfilO(forma: Liber): string[] {
  const P = forma['puncte'], p = PLAFOANE_O;
  if (!Array.isArray(P)) return [`.puncte = ${are(forma, 'puncte') ? arata(P) : '(lipsă)'} nu e o listă de puncte [r, h]`];
  if (P.length < 2 || P.length > 200) return [`.puncte are ${P.length} puncte, nu 2 … 200`];
  const rez: string[] = [];
  for (const [k, q] of P.entries()) {
    if (!Array.isArray(q) || q.length !== 2 || !intre(q[0], 0, p.sculaDiametru) || !intre(q[1], 0, p.adancimeOperatie)) {
      rez.push(`.puncte[${k}] = ${arata(q)} nu e [r în [0, ${p.sculaDiametru}], h în [0, ${p.adancimeOperatie}]]`);
    }
  }
  if (rez.length > 0) return rez;
  const Q = P as Array<[number, number]>;
  if (Q[0]![0] !== 0 || Q[0]![1] !== 0) rez.push(`.puncte[0] = ${arata(Q[0])} nu e [0, 0]`);
  for (let k = 1; k < Q.length; k++) {
    if (!(Q[k]![0] > Q[k - 1]![0])) rez.push(`.puncte[${k}] are r = ${Q[k]![0]}, nu peste ${Q[k - 1]![0]} (r strict crescător)`);
    if (!(Q[k]![1] >= Q[k - 1]![1])) rez.push(`.puncte[${k}] are h = ${Q[k]![1]}, sub ${Q[k - 1]![1]} (h nedescrescător)`);
  }
  return rez;
}

/**
 * ADR 0304 §1 (v32): ultimul punct al profilului desenat stă la raza sculei (diametru / 2, la 1e-9). Doar când forma și
 * diametrul sunt bune altfel (motivele lor le dau `problemeFormaO` și scula).
 */
export function problemeCapatProfilO(scula: Liber, versiune: number): string[] {
  const f = scula['forma'], p = PLAFOANE_O;
  if (versiune < 32 || !esteObiect(f) || f['tip'] !== 'profil' || problemeProfilO(f).length > 0) return [];
  if (!pozitivPana(scula['diametru'], p.sculaDiametru)) return [];
  const P = f['puncte'] as Array<[number, number]>, r = P[P.length - 1]![0], jum = (scula['diametru'] as number) / 2;
  return Math.abs(r - jum) <= 1e-9 ? [] : [`.forma.puncte[${P.length - 1}] are r = ${r}, nu raza sculei (${jum})`];
}

/**
 * ADR 0303 §1 (v31): raza colțului toroidalei, strict sub jumătatea diametrului sculei (cât jumătatea lui e o bilă și se
 * scrie așa). Doar când forma și diametrul sunt bune altfel (motivele lor le dau `problemeFormaO` și scula).
 */
export function problemeRazaToroidalaO(scula: Liber, versiune: number): string[] {
  const f = scula['forma'], p = PLAFOANE_O;
  if (versiune < 31 || !esteObiect(f) || f['tip'] !== 'toroidala') return [];
  if (!pozitivPana(f['raza'], p.sculaDiametru) || !pozitivPana(scula['diametru'], p.sculaDiametru)) return [];
  const raza = f['raza'] as number, jum = (scula['diametru'] as number) / 2;
  return raza < jum ? [] : [`.forma.raza = ${arata(raza)} nu e sub diametru / 2 (${jum}): cât jumătatea lui e o bilă`];
}

/**
 * ADR 0300 §5 (v27): originea, valorile de lucru și tăișul unei freze, ca listă de motive (goală = bune). Fiecare opțional;
 * `biblioteca` = { id ca id-urile documentului, rev întreg sigur ≥ 1 }; `regim` = { turatie întreagă 1–100 000, avans și
 * plonjare în (0, 100 000] }, toate cerute; `tais` în (0, 1 000].
 */
export function problemeFrezaV27O(s: Liber): string[] {
  const rez: string[] = [];
  const p = PLAFOANE_O;
  if (are(s, 'biblioteca')) {
    const b = s['biblioteca'];
    if (!esteObiect(b)) rez.push(`.biblioteca = ${arata(b)} nu e un obiect { id, rev }`);
    else {
      const id = b['id'];
      if (typeof id !== 'string' || id.length < 1 || id.length > p.idLungime || !ID_O.test(id)) {
        rez.push(`.biblioteca.id = ${are(b, 'id') ? arata(id) : '(lipsă)'} nu e un id (1–${p.idLungime} caractere A–Z, a–z, 0–9, _ și -)`);
      }
      if (!intreg(b['rev'], 1, Number.MAX_SAFE_INTEGER)) rez.push(`.biblioteca.rev = ${are(b, 'rev') ? arata(b['rev']) : '(lipsă)'} nu e un întreg sigur de la 1`);
    }
  }
  if (are(s, 'regim')) {
    const r = s['regim'];
    if (!esteObiect(r)) rez.push(`.regim = ${arata(r)} nu e un obiect { turatie, avans, plonjare }`);
    else {
      if (!intreg(r['turatie'], 1, REGIM_FREZA_MAXIM_O)) rez.push(`.regim.turatie = ${are(r, 'turatie') ? arata(r['turatie']) : '(lipsă)'} nu e un întreg 1–${REGIM_FREZA_MAXIM_O}`);
      for (const c of ['avans', 'plonjare']) {
        if (!pozitivPana(r[c], REGIM_FREZA_MAXIM_O)) rez.push(`.regim.${c} = ${are(r, c) ? arata(r[c]) : '(lipsă)'} nu e în (0, ${REGIM_FREZA_MAXIM_O}]`);
      }
    }
  }
  if (are(s, 'tais') && !pozitivPana(s['tais'], TAIS_MAXIM_O)) rez.push(`.tais = ${arata(s['tais'])} nu e în (0, ${TAIS_MAXIM_O}]`);
  return rez;
}

/** ADR 0300 §5: turația, avansul și plonjarea unei freze, cel mult atât (rot/min, mm/min). */
export const REGIM_FREZA_MAXIM_O = 100_000;
/** ADR 0300 §5: tăișul, cel mult cât adâncimea unei operații (mm). */
export const TAIS_MAXIM_O = 1_000;

/** ADR 0076 §1, §7: coborârea (cu ALEGERILE din antet). */
export function problemeCoborareO(c: unknown): string[] {
  if (!esteObiect(c)) return [` = ${arata(c)} nu e un obiect { fel, … }`];
  const fel = c['fel'];
  if (typeof fel !== 'string' || !Object.hasOwn(FELURI_COBORARE_O, fel)) {
    return [`.fel = ${are(c, 'fel') ? arata(fel) : '(lipsă)'} nu e ${Object.keys(FELURI_COBORARE_O).join(' / ')}`];
  }
  const p = PLAFOANE_V18_O;
  const rez: string[] = [];
  for (const camp of FELURI_COBORARE_O[fel as keyof typeof FELURI_COBORARE_O] as readonly string[]) {
    const v = c[camp];
    const bun = camp === 'unghi' ? pozitivPana(v, p.unghiCoborare) : pozitivPana(v, camp === 'lungime' ? p.lungimeCoborare : p.razaCoborare);
    const max = camp === 'unghi' ? p.unghiCoborare : camp === 'lungime' ? p.lungimeCoborare : p.razaCoborare;
    if (!bun) rez.push(`.${camp} = ${are(c, camp) ? arata(v) : '(lipsă)'} nu e în (0, ${max}] (felul ${fel})`);
  }
  return rez;
}

/** ADR 0093 §1: lista frezelor de rest (1–8, fiecare `{ scula, pasLateral }`). */
export function problemeRestO(rest: unknown, versiune: number): string[] {
  const p = PLAFOANE_V18_O;
  if (!Array.isArray(rest)) return [` = ${arata(rest)} nu e o listă de ${p.restMin}–${p.restMax} freze`];
  if (rest.length < p.restMin || rest.length > p.restMax) return [` are ${rest.length} freze, nu ${p.restMin}–${p.restMax}`];
  const rez: string[] = [];
  rest.forEach((f: unknown, k) => {
    if (!esteObiect(f)) {
      rez.push(`[${k}] = ${arata(f)} nu e un obiect { scula, pasLateral }`);
      return;
    }
    if (!are(f, 'scula')) rez.push(`[${k}].scula lipsește`);
    else rez.push(...problemeSculaO(f['scula'], versiune).map((m) => `[${k}].scula${m}`));
    if (!pozitivPana(f['pasLateral'], p.pasLateral)) {
      rez.push(`[${k}].pasLateral = ${are(f, 'pasLateral') ? arata(f['pasLateral']) : '(lipsă)'} nu e în (0, ${p.pasLateral}]`);
    }
  });
  return rez;
}

/** ADR 0091 §1 (și ADR 0092 §1, ADR 0093 §1): fundul plat al unui V-carve. */
export function problemeFundPlatO(f: unknown, versiune: number): string[] {
  if (!esteObiect(f)) return [` = ${arata(f)} nu e un obiect { scula, pasLateral }`];
  const rez: string[] = [];
  if (!are(f, 'scula')) rez.push('.scula lipsește');
  else rez.push(...problemeSculaO(f['scula'], versiune).map((m) => `.scula${m}`));
  if (!pozitivPana(f['pasLateral'], PLAFOANE_V18_O.pasLateral)) {
    rez.push(`.pasLateral = ${are(f, 'pasLateral') ? arata(f['pasLateral']) : '(lipsă)'} nu e în (0, ${PLAFOANE_V18_O.pasLateral}]`);
  }
  if (versiune >= 17 && are(f, 'rest')) rez.push(...problemeRestO(f['rest'], versiune).map((m) => `.rest${m}`));
  return rez;
}

/** ADR 0094 §1: strategia buzunarului. */
export function problemeStrategieO(s: unknown): string[] {
  if (!esteObiect(s)) return [` = ${arata(s)} nu e un obiect { fel: 'paralel', unghi }`];
  const rez: string[] = [];
  if (s['fel'] !== 'paralel') rez.push(`.fel = ${are(s, 'fel') ? arata(s['fel']) : '(lipsă)'} nu e 'paralel'`);
  const u = s['unghi'];
  if (!(typeof u === 'number' && Number.isFinite(u) && u >= 0 && u < PLAFOANE_V18_O.unghiStrategie)) {
    rez.push(`.unghi = ${are(s, 'unghi') ? arata(u) : '(lipsă)'} nu e în [0, ${PLAFOANE_V18_O.unghiStrategie})`);
  }
  return rez;
}

/** ADR 0170 §1: incrustația (cu marginile din `INCRUSTATIE_O`). */
export function problemeIncrustatieO(i: unknown, versiune = 20): string[] {
  if (!esteObiect(i)) return [` = ${arata(i)} nu e un obiect { fel: 'v', joc, fierastrau, margine, jurDop }`];
  const p = INCRUSTATIE_O;
  // v21 (ADR 0171 §1): cu pereți drepți, `fel` = 'drept', cu jocul lateral, felul dopului, sprijinul și frezele lui (opționale,
  // o listă ca frezele de rest), plus `joc`, `fierastrau`, `margine` ca la V; fără `jurDop` (un câmp necunoscut oarecare).
  if (versiune >= 21 && i['fel'] === 'drept') {
    const rez: string[] = [];
    if (!pozitivPana(i['jocLateral'], p.jocLateralMax)) rez.push(`.jocLateral = ${are(i, 'jocLateral') ? arata(i['jocLateral']) : '(lipsă)'} nu e în (0, ${p.jocLateralMax}]`);
    if (!(p.dop as readonly unknown[]).includes(i['dop'])) rez.push(`.dop = ${are(i, 'dop') ? arata(i['dop']) : '(lipsă)'} nu e ${p.dop.join(' / ')}`);
    // v25 (ADR 0175): și „umar”.
    const sprijinuri: readonly string[] = versiune >= 25 ? p.sprijinV25 : p.sprijin;
    if (!(sprijinuri as readonly unknown[]).includes(i['sprijin'])) rez.push(`.sprijin = ${are(i, 'sprijin') ? arata(i['sprijin']) : '(lipsă)'} nu e ${sprijinuri.join(' / ')}`);
    if (!pozitivPana(i['joc'], p.jocMax)) rez.push(`.joc = ${are(i, 'joc') ? arata(i['joc']) : '(lipsă)'} nu e în (0, ${p.jocMax}]`);
    if (!pozitivPana(i['fierastrau'], p.fierastrauMax)) rez.push(`.fierastrau = ${are(i, 'fierastrau') ? arata(i['fierastrau']) : '(lipsă)'} nu e în (0, ${p.fierastrauMax}]`);
    if (!intre(i['margine'], 0, p.margineMax)) rez.push(`.margine = ${are(i, 'margine') ? arata(i['margine']) : '(lipsă)'} nu e în [0, ${p.margineMax}]`);
    if (are(i, 'frezeDop')) for (const m of problemeRestO(i['frezeDop'], versiune)) rez.push(`.frezeDop${m}`);
    // v24 (ADR 0174): punțile dopului decupat, opționale, ca urechile.
    if (versiune >= 24 && are(i, 'punti')) {
      const punti = i['punti'];
      if (!esteObiect(punti)) rez.push(`.punti = ${arata(punti)} nu e un obiect { numar, latime, grosime }`);
      else for (const m of problemeUrechiO({ urechi: punti })) rez.push(`.punti${m}`);
    }
    // v25 (ADR 0175): locașul și treapta, opționale.
    if (versiune >= 25 && are(i, 'locas') && !(p.locas as readonly unknown[]).includes(i['locas'])) rez.push(`.locas = ${arata(i['locas'])} nu e ${p.locas.join(' / ')}`);
    if (versiune >= 25 && are(i, 'treapta')) {
      const t = i['treapta'];
      if (!esteObiect(t)) rez.push(`.treapta = ${arata(t)} nu e un obiect { adancime, latime }`);
      else {
        if (!pozitivPana(t['adancime'], p.adancimeTreaptaMax)) rez.push(`.treapta.adancime = ${are(t, 'adancime') ? arata(t['adancime']) : '(lipsă)'} nu e în (0, ${p.adancimeTreaptaMax}]`);
        if (!pozitivPana(t['latime'], p.latimeTreaptaMax)) rez.push(`.treapta.latime = ${are(t, 'latime') ? arata(t['latime']) : '(lipsă)'} nu e în (0, ${p.latimeTreaptaMax}]`);
        if (are(t, 'spre') && !(p.spreTreapta as readonly unknown[]).includes(t['spre'])) rez.push(`.treapta.spre = ${arata(t['spre'])} nu e ${p.spreTreapta.join(' / ')}`);
      }
    }
    return rez;
  }
  const rez: string[] = [];
  if (i['fel'] !== 'v') rez.push(`.fel = ${are(i, 'fel') ? arata(i['fel']) : '(lipsă)'} nu e ${versiune >= 21 ? "'v' / 'drept'" : "'v'"}`);
  if (!pozitivPana(i['joc'], p.jocMax)) rez.push(`.joc = ${are(i, 'joc') ? arata(i['joc']) : '(lipsă)'} nu e în (0, ${p.jocMax}]`);
  if (!pozitivPana(i['fierastrau'], p.fierastrauMax)) {
    rez.push(`.fierastrau = ${are(i, 'fierastrau') ? arata(i['fierastrau']) : '(lipsă)'} nu e în (0, ${p.fierastrauMax}]`);
  }
  if (!intre(i['margine'], 0, p.margineMax)) rez.push(`.margine = ${are(i, 'margine') ? arata(i['margine']) : '(lipsă)'} nu e în [0, ${p.margineMax}]`);
  if (!(p.jurDop as readonly unknown[]).includes(i['jurDop'])) {
    rez.push(`.jurDop = ${are(i, 'jurDop') ? arata(i['jurDop']) : '(lipsă)'} nu e ${p.jurDop.join(' / ')}`);
  }
  if (versiune >= 22 && are(i, 'banda')) for (const m of problemeBandaO(i['banda'], versiune)) rez.push(`.banda${m}`);
  return rez;
}

/**
 * ADR 0172 (v22): banda dopului în V, un obiect deschis: `latime` opțional, finit în (0, 10 000]; `decupare` true / false;
 * `grosimePlaca` finit în (0, 1 000]; `freza` opțional, ca scula unei operații; `punti` ca urechile (un întreg 1–100, lățimea și
 * grosimea pozitive). Potrivirea (lățimea cea mai mică, placa față de dop, freza plată) e a lucrării.
 */
export function problemeBandaO(b: unknown, versiune: number): string[] {
  if (!esteObiect(b)) return [` = ${arata(b)} nu e un obiect { decupare, grosimePlaca, punti }`];
  const rez: string[] = [];
  const p = INCRUSTATIE_O;
  if (are(b, 'latime') && !pozitivPana(b['latime'], p.latimeBandaMax)) rez.push(`.latime = ${arata(b['latime'])} nu e în (0, ${p.latimeBandaMax}]`);
  if (typeof b['decupare'] !== 'boolean') rez.push(`.decupare = ${are(b, 'decupare') ? arata(b['decupare']) : '(lipsă)'} nu e true / false`);
  if (!pozitivPana(b['grosimePlaca'], p.grosimePlacaMax)) {
    rez.push(`.grosimePlaca = ${are(b, 'grosimePlaca') ? arata(b['grosimePlaca']) : '(lipsă)'} nu e în (0, ${p.grosimePlacaMax}]`);
  }
  if (are(b, 'freza')) for (const m of problemeSculaO(b['freza'], versiune)) rez.push(`.freza${m}`);
  const punti = b['punti'];
  if (!esteObiect(punti)) rez.push(`.punti = ${are(b, 'punti') ? arata(punti) : '(lipsă)'} nu e un obiect { numar, latime, grosime }`);
  else for (const m of problemeUrechiO({ urechi: punti })) rez.push(`.punti${m}`);
  return rez;
}

/** Câmpurile pe care versiunea `versiune` le adaugă pe o operație, fiecare cu categoria lui; `unde` = calea operației. */
export function problemeOperatieO(op: Liber, versiune: number, unde: string): string[] {
  const rez: string[] = [];
  const felurile = felurileO(versiune);
  const tip = op['tip'];
  if (!are(op, 'tip') || typeof tip !== 'string' || !felurile.includes(tip)) {
    rez.push(`[operatie] ${unde}.tip = ${are(op, 'tip') ? arata(tip) : '(lipsă)'} nu e ${felurile.join(' / ')}`);
  }
  const cu = (categorie: string, camp: string, motive: readonly string[]): void => {
    for (const m of motive) rez.push(`[${categorie}] ${unde}.${camp}${m}`);
  };
  if (are(op, 'pasLateral') && !pozitivPana(op['pasLateral'], PLAFOANE_V18_O.pasLateral)) {
    cu('pas-lateral', 'pasLateral', [` = ${arata(op['pasLateral'])} nu e în (0, ${PLAFOANE_V18_O.pasLateral}]`]);
  }
  if (versiune >= 12 && are(op, 'coborare')) cu('coborare', 'coborare', problemeCoborareO(op['coborare']));
  if (versiune >= 13 && are(op, 'retragereCompleta') && !intreg(op['retragereCompleta'], PLAFOANE_V18_O.retragereMin, PLAFOANE_V18_O.retragereMax)) {
    cu('retragere', 'retragereCompleta', [` = ${arata(op['retragereCompleta'])} nu e un întreg ${PLAFOANE_V18_O.retragereMin}–${PLAFOANE_V18_O.retragereMax}`]);
  }
  const scula = op['scula'];
  if (versiune >= 14 && esteObiect(scula) && are(scula, 'forma')) cu('scula', 'scula.forma', problemeFormaO(scula['forma'], versiune));
  if (versiune >= 31 && esteObiect(scula)) cu('scula', 'scula', problemeRazaToroidalaO(scula, versiune));
  if (versiune >= 32 && esteObiect(scula)) cu('scula', 'scula', problemeCapatProfilO(scula, versiune));
  if (versiune >= 27 && esteObiect(scula)) cu('scula', 'scula', problemeFrezaV27O(scula));
  if (versiune >= 42 && esteObiect(scula)) cu('scula', 'scula', problemeFrezaV42O(scula));
  if (versiune >= 15 && are(op, 'fundPlat')) cu('fund-plat', 'fundPlat', problemeFundPlatO(op['fundPlat'], versiune));
  if (versiune >= 16 && are(op, 'directie') && !(DIRECTII_O as readonly unknown[]).includes(op['directie'])) {
    cu('directie', 'directie', [` = ${arata(op['directie'])} nu e ${DIRECTII_O.join(' / ')}`]);
  }
  if (versiune >= 17 && are(op, 'rest')) cu('rest', 'rest', problemeRestO(op['rest'], versiune));
  if (versiune >= 18 && are(op, 'strategie')) cu('strategie', 'strategie', problemeStrategieO(op['strategie']));
  if (versiune >= 19 && are(op, 'rang') && !intreg(op['rang'], 0, RANG_MAXIM_O)) {
    cu('rang', 'rang', [` = ${arata(op['rang'])} nu e un întreg 0–${RANG_MAXIM_O}`]);
  }
  if (versiune >= 20 && are(op, 'incrustatie')) cu('incrustatie', 'incrustatie', problemeIncrustatieO(op['incrustatie'], versiune));
  // ADR 0306 §5 (v33): `decalare` opțional, pe orice fel, un număr finit în [−50, 50] mm; restul (freza, latura, silueta) e al
  // lucrării, nu al ușii.
  if (versiune >= 33 && are(op, 'decalare')) {
    const d = op['decalare'];
    if (typeof d !== 'number' || !Number.isFinite(d) || d < -DECALARE_MAXIMA_O || d > DECALARE_MAXIMA_O) {
      cu('decalare', 'decalare', [` = ${arata(d)} nu e un număr în [−${DECALARE_MAXIMA_O}, ${DECALARE_MAXIMA_O}]`]);
    }
  }
  // ADR 0306 §1 (v34): `canelura` opțional, pe orice fel, un obiect cu `capete` cerut, `lungimeRampa` și `forma` opționale;
  // potrivirea cu operația și cu calea e a lucrării, nu a ușii.
  if (versiune >= 34 && are(op, 'canelura')) cu('canelura', 'canelura', problemeCaneluraO(op['canelura']));
  // ADR 0306 §2 (v35): `incrucisari` opțional, pe orice fel, un obiect cu `joc` și `lungimeRampa` cerute, `forma` și `inversate`
  // opționale; potrivirea cu operația și refuzurile geometrice sunt ale lucrării, nu ale ușii.
  if (versiune >= 35 && are(op, 'incrucisari')) cu('incrucisari', 'incrucisari', problemeIncrucisariO(op['incrucisari']));
  // ADR 0306 §4 (v39): `perna` opțional, pe orice fel, un obiect cu `sens` și `inaltime` cerute, `margine` opțională; potrivirea
  // cu operația (doar pe o teșire) și marginea față de freză sunt ale lucrării, nu ale ușii.
  if (versiune >= 39 && are(op, 'perna')) cu('perna', 'perna', problemePernaO(op['perna']));
  // ADR 0350, „Forma în document (20.1↑f-3)” (v44): `zona` opțional, pe orice fel (pe alt fel decât finisarea și degroșarea o
  // refuză lucrarea, nu ușa), cu valorile cerute de felul ei.
  if (versiune >= SCHEMA_V44_O && are(op, 'zona')) cu('zona', 'zona', problemeZonaV44O(op['zona']));
  if (versiune >= 26 && esteObiect(op['urechi'])) cu('urechi', 'urechi', problemeLocuriUrechiO(op['urechi'], op['noduri']));
  if (versiune >= 29) {
    // ADR 0312 §2: pe o finisare, `finisare` și `pasLateral` sunt cerute; forma lui `finisare` se judecă oriunde apare.
    if (are(op, 'finisare')) cu('finisare', 'finisare', problemeFinisareO(op['finisare']));
    else if (tip === 'finisare') cu('finisare', 'finisare', [' lipsește: e cerut pe o finisare']);
    if (tip === 'finisare' && !are(op, 'pasLateral')) cu('pas-lateral', 'pasLateral', [' lipsește: e cerut pe o finisare']);
  }
  if (versiune >= 30) {
    // ADR 0313 §2: pe o degroșare, `degrosare` și `pasLateral` sunt cerute; forma lui `degrosare` se judecă oriunde apare.
    if (are(op, 'degrosare')) cu('degrosare', 'degrosare', problemeDegrosareO(op['degrosare']));
    else if (tip === 'degrosare') cu('degrosare', 'degrosare', [' lipsește: e cerut pe o degroșare']);
    if (tip === 'degrosare' && !are(op, 'pasLateral')) cu('pas-lateral', 'pasLateral', [' lipsește: e cerut pe o degroșare']);
  }
  if (versiune >= 36) {
    // ADR 0306 §3 (v36): pe o teșire, `tesire` și `pasLateral` sunt cerute; forma lui `tesire` se judecă oriunde apare.
    if (are(op, 'tesire')) cu('tesire', 'tesire', problemeTesireO(op['tesire']));
    else if (tip === 'tesire') cu('tesire', 'tesire', [' lipsește: e cerut pe o teșire']);
    if (tip === 'tesire' && !are(op, 'pasLateral')) cu('pas-lateral', 'pasLateral', [' lipsește: e cerut pe o teșire']);
  }
  if (versiune >= 41) {
    // ADR 0307 (v41): pe o textură, `textura` și `pasLateral` sunt cerute; forma lui `textura` se judecă oriunde apare.
    if (are(op, 'textura')) cu('textura', 'textura', problemeTexturaO(op['textura']));
    else if (tip === 'textura') cu('textura', 'textura', [' lipsește: e cerut pe o textură']);
    if (tip === 'textura' && !are(op, 'pasLateral')) cu('pas-lateral', 'pasLateral', [' lipsește: e cerut pe o textură']);
  }
  // ADR 0327 (v45): `podea` opțional în `finisare` și în `degrosare`, pe orice fel, doar `'plan-zero'`; potrivirea perechii
  // (degroșarea și finisarea aceluiași relief) și adâncimea care rezultă sunt ale lucrării, nu ale ușii.
  if (versiune >= SCHEMA_V45_O) {
    for (const k of ['finisare', 'degrosare'] as const) {
      const v = op[k];
      if (esteObiect(v) && are(v, 'podea') && v['podea'] !== 'plan-zero') cu(k, k, [`.podea = ${arata(v['podea'])} nu e 'plan-zero'`]);
    }
  }
  return rez;
}

/** ADR 0313 §2: marginea adaosului degroșării, în mm. */
export const ADAOS_MAXIM_O = 10;

/**
 * ADR 0313 §2 (v30): de ce câmpul `degrosare` nu e bun, ca listă de motive (goală = bun): un obiect; `adaos` cerut, finit în
 * [0, 10]; `unghi` cerut, finit în [0, 180); `margine` opțional, doar `'trece'`; `planZero` opțional, finit în [0, 1 000].
 * Câmpurile necunoscute rămân, nejudecate.
 */
export function problemeDegrosareO(d: unknown): string[] {
  if (!esteObiect(d)) return [` = ${arata(d)} nu e un obiect { adaos, unghi }`];
  const rez: string[] = [];
  const a = d['adaos'];
  if (!(typeof a === 'number' && Number.isFinite(a) && a >= 0 && a <= ADAOS_MAXIM_O)) rez.push(`.adaos = ${are(d, 'adaos') ? arata(a) : '(lipsă)'} nu e în [0, ${ADAOS_MAXIM_O}]`);
  const u = d['unghi'];
  if (!(typeof u === 'number' && Number.isFinite(u) && u >= 0 && u < 180)) rez.push(`.unghi = ${are(d, 'unghi') ? arata(u) : '(lipsă)'} nu e în [0, 180)`);
  if (are(d, 'margine') && d['margine'] !== 'trece') rez.push(`.margine = ${arata(d['margine'])} nu e 'trece'`);
  if (are(d, 'planZero')) {
    const z = d['planZero'];
    if (!(typeof z === 'number' && Number.isFinite(z) && z >= 0 && z <= PLAN_ZERO_MAXIM_O)) rez.push(`.planZero = ${arata(z)} nu e în [0, ${PLAN_ZERO_MAXIM_O}]`);
  }
  return rez;
}

/** ADR 0312 §2: marginea lui `finisare.planZero`, în mm (ca adâncimea unei operații). */
export const PLAN_ZERO_MAXIM_O = 1_000;

/**
 * ADR 0312 §2 (v29): de ce câmpul `finisare` nu e bun, ca listă de motive (goală = bun): un obiect; `unghi` cerut, finit în
 * [0, 180); `nealiniat` opțional, doar `true`; `margine` opțional, doar `'trece'`; `planZero` opțional, finit în [0, 1 000].
 * Câmpurile necunoscute rămân, nejudecate.
 */
export function problemeFinisareO(f: unknown): string[] {
  if (!esteObiect(f)) return [` = ${arata(f)} nu e un obiect { unghi }`];
  const rez: string[] = [];
  const u = f['unghi'];
  if (!(typeof u === 'number' && Number.isFinite(u) && u >= 0 && u < 180)) rez.push(`.unghi = ${are(f, 'unghi') ? arata(u) : '(lipsă)'} nu e în [0, 180)`);
  if (are(f, 'nealiniat') && f['nealiniat'] !== true) rez.push(`.nealiniat = ${arata(f['nealiniat'])} nu e true`);
  if (are(f, 'margine') && f['margine'] !== 'trece') rez.push(`.margine = ${arata(f['margine'])} nu e 'trece'`);
  if (are(f, 'planZero')) {
    const z = f['planZero'];
    if (!(typeof z === 'number' && Number.isFinite(z) && z >= 0 && z <= PLAN_ZERO_MAXIM_O)) rez.push(`.planZero = ${arata(z)} nu e în [0, ${PLAN_ZERO_MAXIM_O}]`);
  }
  return rez;
}

/** ADR 0211 (v26): modurile locurilor urechilor, exact. */
export const MODURI_URECHI_O = ['egale', 'alese', 'lemn', 'lungi', 'scurte', 'mijloc'] as const;

/**
 * ADR 0211 (v26): de ce modul sau locurile alese ale urechilor unei operații nu sunt bune, ca listă de motive (goală = bune).
 * `mod` opțional, unul din cele șase; `locuri` doar cu „alese”: un obiect, cu chei id-uri din `noduri`, fiecare cu o listă
 * de cel mult `PLAFOANE_O.urechi` puncte { x, y } finite, în ±`PLAFOANE_O.translatie` (ca vârfurile căilor).
 */
export function problemeLocuriUrechiO(u: Liber, noduri: unknown): string[] {
  const rez: string[] = [];
  if (are(u, 'mod') && !(MODURI_URECHI_O as readonly unknown[]).includes(u['mod'])) rez.push(`.mod = ${arata(u['mod'])} nu e ${MODURI_URECHI_O.join(' / ')}`);
  if (!are(u, 'locuri')) return rez;
  if (u['mod'] !== 'alese') rez.push(`.locuri: doar cu modul „alese” (modul: ${are(u, 'mod') ? arata(u['mod']) : '(lipsă)'})`);
  const l = u['locuri'];
  if (!esteObiect(l)) return [...rez, `.locuri = ${arata(l)} nu e un obiect`];
  const aleOperatiei = new Set(Array.isArray(noduri) ? noduri : []);
  const finit = (x: unknown): boolean => typeof x === 'number' && Number.isFinite(x) && Math.abs(x) <= PLAFOANE_O.translatie;
  for (const k of Object.keys(l)) {
    if (!aleOperatiei.has(k)) rez.push(`.locuri[${JSON.stringify(k)}]: nu e un element al operației`);
    const lista = l[k];
    if (!Array.isArray(lista)) { rez.push(`.locuri[${JSON.stringify(k)}] = ${arata(lista)} nu e o listă`); continue; }
    if (lista.length > PLAFOANE_O.urechi) rez.push(`.locuri[${JSON.stringify(k)}]: ${lista.length} de puncte, peste ${PLAFOANE_O.urechi}`);
    lista.forEach((q: unknown, j: number) => {
      if (!esteObiect(q) || !finit(q['x']) || !finit(q['y'])) rez.push(`.locuri[${JSON.stringify(k)}][${j}] = ${arata(q)} nu e un punct { x, y } finit în ±${PLAFOANE_O.translatie}`);
    });
  }
  return rez;
}

// ---------------------------------------------------------------------------------------------------------------
// Contractul unei versiuni, ciocnirile, ușa.

/**
 * Documentul v10 pe care îl judecă partea v1–v10: o copie cu `schema: 10`, cu felul fiecărei operații pus `profil` (felul
 * îl judecă `problemeOperatieO`) și fără câmpurile pe care le cunoaște versiunea (le judecă tot ea). Câmpurile versiunilor
 * de după rămân: în vN sunt câmpuri necunoscute.
 */
function laV10(doc: Liber, versiune: number): Liber {
  const c = structuredClone(doc);
  c['schema'] = 10;
  // v28 (ADR 0310 §1): un relief intră în contractul v10 ca un dreptunghi neutru (ca să se judece arborele: id-urile,
  // matricele, numărătoarea); regulile lui le judecă `problemeReliefO`.
  if (versiune >= SCHEMA_V28_O) inlocuiesteReliefuri(c);
  // v38 (ADR 0350 §1): la fel un model 3D; regulile lui le judecă `problemeModeleO`.
  if (versiune >= SCHEMA_V38_O) inlocuiesteModele(c);
  for (const { op } of operatiile(c)) {
    op['tip'] = 'profil';
    for (let v = PRIMA_NOUA_O; v <= versiune; v++) {
      for (const camp of CAMPURI_NOI_O[v] ?? []) {
        if (camp === 'scula.forma') {
          const s = op['scula'];
          if (esteObiect(s)) delete s['forma'];
        } else if (!camp.includes('.') && !camp.startsWith(PE_INSTANTA_O) && !camp.startsWith(PE_COTA_FEL_O)) delete op[camp];
      }
    }
  }
  // v23 (ADR 0210 §7): câmpul nou al instanței îl judecă partea lui (`problemeTexteO`), nu contractul v10.
  for (const { inst } of instantele(c)) {
    for (let v = PRIMA_NOUA_O; v <= versiune; v++) {
      for (const camp of CAMPURI_NOI_O[v] ?? []) if (camp.startsWith(PE_INSTANTA_O)) delete inst[camp.slice(PE_INSTANTA_O.length)];
    }
  }
  return c;
}

/**
 * Încălcările contractului vN (11 ≤ N ≤ 19) pe un document marcat N; goală = valid. Restul contractului (arborele,
 * foile, operația v10) îl judecă partea v1–v10, pe documentul adus la v10 (`laV10`).
 */
export function verificaVnO(doc: unknown, versiune: number): string[] {
  if (!esteObiect(doc)) return [`[schema] documentul = ${arata(doc)} nu e un obiect`];
  if (doc['schema'] !== versiune) return [`[schema] schema = ${arata(doc['schema'])}, nu ${versiune}`];
  // Întâi imbricarea: un document mult prea adânc nu se poate nici copia (`laV10`).
  if (preaAdancJsonO(doc, PLAFOANE_O.adancimeJson)) return [`[adancime] JSON-ul documentului are peste ${PLAFOANE_O.adancimeJson} de niveluri`];
  // v23 (ADR 0210 §7): plafoanele de ansamblu se socotesc pe lumea cu literele plăcuțelor (`ajustariLumeV23O`).
  const rez = versiune >= SCHEMA_V23_O ? verificaArboreO(laV10(doc, versiune), 10, ajustariLumeV23O(doc)) : [...verificaV10(laV10(doc, versiune))];
  for (const { op, unde } of operatiile(doc)) rez.push(...problemeOperatieO(op, versiune, unde));
  if (versiune >= SCHEMA_V23_O) rez.push(...problemeTexteO(doc));
  if (versiune >= SCHEMA_V28_O) rez.push(...problemeReliefO(doc, versiune));
  if (versiune >= SCHEMA_V38_O) rez.push(...problemeModeleO(doc, versiune));
  if (rez.length === 0 && areNefinitO(doc)) rez.push('[finit] un număr nefinit în document');
  return rez;
}

/**
 * Ciocnirile migrării vN → vN+1 (10 ≤ N ≤ 18) pe un document vN VALID: câmpurile pe care vN+1 le aduce și pe care un
 * document vN nu le poate avea fără să fie tăiat altfel („nu e un document vN valid”).
 */
export function ciocniriO(doc: Liber, de: number): string[] {
  const rez: string[] = [];
  const toate = CAMPURI_NOI_O[de + 1] ?? [];
  const campuri = toate.filter((c) => !c.startsWith(PE_INSTANTA_O) && !c.startsWith(PE_STRAT_RELIEF_O) && !c.startsWith(PE_FORMA_3D_O) && !c.startsWith(PE_COTA_FEL_O));
  for (const { op, unde } of operatiile(doc)) {
    for (const camp of campuri) {
      // Calea câmpului pe operație: fiecare pas trebuie să fie un obiect cu cheia PROPRIE; `nume[]` (v27) e fiecare element
      // al listei `nume`, cu indicele lui în calea spusă.
      let locuri: Array<readonly [unknown, string]> = [[op, unde]];
      for (const pas of camp.split('.')) {
        const lista = pas.endsWith('[]');
        const cheie = lista ? pas.slice(0, -2) : pas;
        const urm: Array<readonly [unknown, string]> = [];
        for (const [x, cale] of locuri) {
          if (!esteObiect(x) || !Object.hasOwn(x, cheie)) continue;
          const y = x[cheie];
          if (!lista) urm.push([y, `${cale}.${cheie}`]);
          else if (Array.isArray(y)) y.forEach((e: unknown, k) => urm.push([e, `${cale}.${cheie}[${k}]`]));
        }
        locuri = urm;
      }
      for (const [, cale] of locuri) rez.push(`[ciocnire] ${cale}: un document v${de} nu are câmpul (nu e un document v${de} valid)`);
    }
  }
  // v37 (ADR 0325 §1): un câmp propriu al unui strat de relief, oricare i-ar fi valoarea, în orice relief al oricărei piese.
  for (const camp of toate.filter((c) => c.startsWith(PE_STRAT_RELIEF_O))) {
    const nume = camp.slice(PE_STRAT_RELIEF_O.length), piese = doc['piese'];
    if (!Array.isArray(piese)) continue;
    piese.forEach((p: unknown, i) => {
      if (!esteObiect(p)) return;
      for (const { nod, cale } of reliefuriArbore(p['radacina'], `piese[${i}].radacina`)) {
        const st = esteObiect(nod['forma']) ? nod['forma']['straturi'] : undefined;
        if (!Array.isArray(st)) continue;
        st.forEach((x: unknown, k) => {
          if (esteObiect(x) && Object.hasOwn(x, nume)) rez.push(`[ciocnire] ${cale}.forma.straturi[${k}].${nume}: un document v${de} nu are câmpul pe un strat de relief (nu e un document v${de} valid)`);
        });
      }
    });
  }
  // v43 (ADR 0394 §2): un câmp propriu al formei unui relief sau a unui model 3D, oricare i-ar fi valoarea, în orice piesă.
  for (const camp of toate.filter((c) => c.startsWith(PE_FORMA_3D_O))) {
    const nume = camp.slice(PE_FORMA_3D_O.length), piese = doc['piese'];
    if (!Array.isArray(piese)) continue;
    piese.forEach((p: unknown, i) => {
      if (!esteObiect(p)) return;
      const r = `piese[${i}].radacina`;
      for (const { nod, cale } of [...reliefuriArbore(p['radacina'], r), ...modeleArbore(p['radacina'], r)]) {
        if (esteObiect(nod['forma']) && Object.hasOwn(nod['forma'], nume)) {
          rez.push(`[ciocnire] ${cale}.forma.${nume}: un document v${de} nu are câmpul pe forma unui relief sau a unui model (nu e un document v${de} valid)`);
        }
      }
    });
  }
  // v46 (ADR 0331 §4): o cotă cu felul nou, pe orice foaie (cotele stau pe foaie, nu în piese).
  for (const camp of toate.filter((c) => c.startsWith(PE_COTA_FEL_O))) {
    const fel = camp.slice(PE_COTA_FEL_O.length), foi = doc['foi'];
    if (!Array.isArray(foi)) continue;
    foi.forEach((f: unknown, i) => {
      const cote = esteObiect(f) ? f['cote'] : undefined;
      if (!Array.isArray(cote)) return;
      cote.forEach((c: unknown, k) => {
        if (esteObiect(c) && c['fel'] === fel) rez.push(`[ciocnire] foi[${i}].cote[${k}]: un document v${de} nu are cote cu felul „${fel}” (nu e un document v${de} valid)`);
      });
    });
  }
  // v23 (ADR 0210 §7): un câmp propriu al instanței, oricare i-ar fi valoarea (și `null`, și `{}`), pe orice foaie.
  for (const camp of toate.filter((c) => c.startsWith(PE_INSTANTA_O))) {
    const nume = camp.slice(PE_INSTANTA_O.length);
    for (const { inst, unde } of instantele(doc)) {
      if (Object.hasOwn(inst, nume)) {
        rez.push(`[ciocnire] ${unde}.${nume}: un document v${de} nu are câmpul pe instanță (nu e un document v${de} valid; ciocnire, ca la ADR 0024 §7)`);
      }
    }
  }
  return rez;
}

/**
 * Ușa versiunii `pana` (11 ≤ pana ≤ 19): un document v1 … v`pana` valid, care urcă fără ciocniri, e primit (goală);
 * altfel, motivele. Un document mai nou e `[schema]` („scris de o versiune mai nouă”).
 */
export function verificaPanaLaO(doc: unknown, pana: number): string[] {
  if (!esteObiect(doc)) return [`[schema] documentul = ${arata(doc)} nu e un obiect`];
  const s = doc['schema'];
  if (typeof s !== 'number' || !Number.isInteger(s) || s < 1) return [`[schema] schema = ${are(doc, 'schema') ? arata(s) : '(lipsă)'} nu e o versiune (un întreg de la 1)`];
  if (s > pana) return [`[schema] schema = ${s}: scris de o versiune mai nouă (ușa e v${pana})`];
  let v: Liber;
  if (s <= 10) {
    const p = verificaPanaLaV10O(doc);
    if (p.length > 0) return p;
    v = ridicaV10O(doc as DocV10O) as Liber;
  } else {
    const p = verificaVnO(doc, s);
    if (p.length > 0) return p;
    v = doc;
  }
  for (let de = Math.max(s, 10); de < pana; de++) {
    const c = ciocniriO(v, de);
    if (c.length > 0) return c;
  }
  return [];
}

/** Un document v1 … v`la` VALID (după `verificaPanaLaO`), adus la versiunea `la`: o copie, cu doar numărul schimbat de la v10. */
export function ridicaPanaLaO(doc: unknown, la: number): Liber {
  const d = doc as Liber;
  const baza = typeof d['schema'] === 'number' && d['schema'] <= 10 ? (ridicaV10O(d as DocV10O) as Liber) : d;
  return { ...structuredClone(baza), schema: la };
}

/** Ușa curentă (v22): motivele; goală = primit. */
export function verificaO(doc: unknown): string[] {
  return verificaPanaLaO(doc, SCHEMA_CURENTA_O);
}

/** Un document primit de ușa curentă, cum iese din ea: v48 (o copie; un v48 valid rămâne neschimbat). */
export function ridicaO(doc: unknown): DocV48O {
  return ridicaPanaLaO(doc, SCHEMA_CURENTA_O) as DocV48O;
}

/**
 * ADR 0070 §2: ușa documentului curent, fără migrări. `'migrari'` = un document mai vechi (o versiune întreagă 1 … 19),
 * pentru care pornirea aduce migrările (`incarcaCurent` întoarce `null`); `'usa'` = același verdict ca ușa întreagă.
 */
export function usaCurentaO(doc: unknown): 'migrari' | 'usa' {
  return usaCurentaPanaLaO(doc, SCHEMA_CURENTA_O);
}

/** ADR 0070 §2, pentru ușa documentului curent a versiunii `pana` (v23: `'migrari'` pe o versiune întreagă 1 … 22). */
export function usaCurentaPanaLaO(doc: unknown, pana: number): 'migrari' | 'usa' {
  if (!esteObiect(doc)) return 'usa';
  const s = doc['schema'];
  return typeof s === 'number' && Number.isInteger(s) && s >= 1 && s < pana ? 'migrari' : 'usa';
}

// Numele pe versiuni, pentru probele lipirii și ale versiunilor de dinainte: fiecare e una dintre funcțiile de mai sus.
export function verificaV11(doc: unknown): string[] { return verificaVnO(doc, 11); }
export function verificaV12(doc: unknown): string[] { return verificaVnO(doc, 12); }
export function verificaV13(doc: unknown): string[] { return verificaVnO(doc, 13); }
export function verificaV14(doc: unknown): string[] { return verificaVnO(doc, 14); }
export function verificaV15(doc: unknown): string[] { return verificaVnO(doc, 15); }
export function verificaV16(doc: unknown): string[] { return verificaVnO(doc, 16); }
export function verificaV17(doc: unknown): string[] { return verificaVnO(doc, 17); }
export function verificaV18(doc: unknown): string[] { return verificaVnO(doc, 18); }
export function verificaV19(doc: unknown): string[] { return verificaVnO(doc, 19); }
export function verificaV20(doc: unknown): string[] { return verificaVnO(doc, 20); }
export function verificaV21(doc: unknown): string[] { return verificaVnO(doc, 21); }
export function verificaV22(doc: unknown): string[] { return verificaVnO(doc, 22); }
export function verificaPanaLaV11O(doc: unknown): string[] { return verificaPanaLaO(doc, 11); }
export function verificaPanaLaV12O(doc: unknown): string[] { return verificaPanaLaO(doc, 12); }
export function verificaPanaLaV13O(doc: unknown): string[] { return verificaPanaLaO(doc, 13); }
export function verificaPanaLaV14O(doc: unknown): string[] { return verificaPanaLaO(doc, 14); }
export function verificaPanaLaV15O(doc: unknown): string[] { return verificaPanaLaO(doc, 15); }
export function verificaPanaLaV16O(doc: unknown): string[] { return verificaPanaLaO(doc, 16); }
export function verificaPanaLaV17O(doc: unknown): string[] { return verificaPanaLaO(doc, 17); }
export function verificaPanaLaV18O(doc: unknown): string[] { return verificaPanaLaO(doc, 18); }
export function verificaPanaLaV19O(doc: unknown): string[] { return verificaPanaLaO(doc, 19); }
export function verificaPanaLaV20O(doc: unknown): string[] { return verificaPanaLaO(doc, 20); }
export function verificaPanaLaV21O(doc: unknown): string[] { return verificaPanaLaO(doc, 21); }
export function ridicaV11O(doc: unknown): DocV11O { return ridicaPanaLaO(doc, 11) as DocV11O; }
export function ridicaV12O(doc: unknown): DocV12O { return ridicaPanaLaO(doc, 12) as DocV12O; }
export function ridicaV13O(doc: unknown): DocV13O { return ridicaPanaLaO(doc, 13) as DocV13O; }
export function ridicaV14O(doc: unknown): DocV14O { return ridicaPanaLaO(doc, 14) as DocV14O; }
export function ridicaV15O(doc: unknown): DocV15O { return ridicaPanaLaO(doc, 15) as DocV15O; }
export function ridicaV16O(doc: unknown): DocV16O { return ridicaPanaLaO(doc, 16) as DocV16O; }
export function ridicaV17O(doc: unknown): DocV17O { return ridicaPanaLaO(doc, 17) as DocV17O; }
export function ridicaV18O(doc: unknown): DocV18O { return ridicaPanaLaO(doc, 18) as DocV18O; }
export function migreazaV1V11O(v1: DocV1O): DocV11O { return ridicaPanaLaO(v1, 11) as DocV11O; }
export function migreazaV4V11O(v4: DocV4O): DocV11O { return ridicaPanaLaO(v4, 11) as DocV11O; }
export function migreazaV5V11O(v5: DocV5O): DocV11O { return ridicaPanaLaO(v5, 11) as DocV11O; }
export function migreazaV6V11O(v6: DocV6O): DocV11O { return ridicaPanaLaO(v6, 11) as DocV11O; }
export function migreazaV7V11O(v7: DocV7O): DocV11O { return ridicaPanaLaO(v7, 11) as DocV11O; }
export function migreazaV8V11O(v8: DocV8O): DocV11O { return ridicaPanaLaO(v8, 11) as DocV11O; }
export function migreazaV9V11O(v9: DocV9O): DocV11O { return ridicaPanaLaO(v9, 11) as DocV11O; }
export function migreazaV10V11O(v10: DocV10O): DocV11O { return ridicaPanaLaO(v10, 11) as DocV11O; }
export function migreazaV1V12O(v1: DocV1O): DocV12O { return ridicaPanaLaO(v1, 12) as DocV12O; }
export function migreazaV4V12O(v4: DocV4O): DocV12O { return ridicaPanaLaO(v4, 12) as DocV12O; }
export function migreazaV5V12O(v5: DocV5O): DocV12O { return ridicaPanaLaO(v5, 12) as DocV12O; }
export function migreazaV6V12O(v6: DocV6O): DocV12O { return ridicaPanaLaO(v6, 12) as DocV12O; }
export function migreazaV7V12O(v7: DocV7O): DocV12O { return ridicaPanaLaO(v7, 12) as DocV12O; }
export function migreazaV8V12O(v8: DocV8O): DocV12O { return ridicaPanaLaO(v8, 12) as DocV12O; }
export function migreazaV9V12O(v9: DocV9O): DocV12O { return ridicaPanaLaO(v9, 12) as DocV12O; }
export function migreazaV10V12O(v10: DocV10O): DocV12O { return ridicaPanaLaO(v10, 12) as DocV12O; }
export function migreazaV11V12O(v11: DocV11O): DocV12O { return ridicaPanaLaO(v11, 12) as DocV12O; }
export function migreazaV1V13O(v1: DocV1O): DocV13O { return ridicaPanaLaO(v1, 13) as DocV13O; }
export function migreazaV4V13O(v4: DocV4O): DocV13O { return ridicaPanaLaO(v4, 13) as DocV13O; }
export function migreazaV5V13O(v5: DocV5O): DocV13O { return ridicaPanaLaO(v5, 13) as DocV13O; }
export function migreazaV6V13O(v6: DocV6O): DocV13O { return ridicaPanaLaO(v6, 13) as DocV13O; }
export function migreazaV7V13O(v7: DocV7O): DocV13O { return ridicaPanaLaO(v7, 13) as DocV13O; }
export function migreazaV8V13O(v8: DocV8O): DocV13O { return ridicaPanaLaO(v8, 13) as DocV13O; }
export function migreazaV9V13O(v9: DocV9O): DocV13O { return ridicaPanaLaO(v9, 13) as DocV13O; }
export function migreazaV10V13O(v10: DocV10O): DocV13O { return ridicaPanaLaO(v10, 13) as DocV13O; }
export function migreazaV11V13O(v11: DocV11O): DocV13O { return ridicaPanaLaO(v11, 13) as DocV13O; }
export function migreazaV12V13O(v12: DocV12O): DocV13O { return ridicaPanaLaO(v12, 13) as DocV13O; }
export function migreazaV1V14O(v1: DocV1O): DocV14O { return ridicaPanaLaO(v1, 14) as DocV14O; }
export function migreazaV4V14O(v4: DocV4O): DocV14O { return ridicaPanaLaO(v4, 14) as DocV14O; }
export function migreazaV5V14O(v5: DocV5O): DocV14O { return ridicaPanaLaO(v5, 14) as DocV14O; }
export function migreazaV6V14O(v6: DocV6O): DocV14O { return ridicaPanaLaO(v6, 14) as DocV14O; }
export function migreazaV7V14O(v7: DocV7O): DocV14O { return ridicaPanaLaO(v7, 14) as DocV14O; }
export function migreazaV8V14O(v8: DocV8O): DocV14O { return ridicaPanaLaO(v8, 14) as DocV14O; }
export function migreazaV9V14O(v9: DocV9O): DocV14O { return ridicaPanaLaO(v9, 14) as DocV14O; }
export function migreazaV10V14O(v10: DocV10O): DocV14O { return ridicaPanaLaO(v10, 14) as DocV14O; }
export function migreazaV11V14O(v11: DocV11O): DocV14O { return ridicaPanaLaO(v11, 14) as DocV14O; }
export function migreazaV12V14O(v12: DocV12O): DocV14O { return ridicaPanaLaO(v12, 14) as DocV14O; }
export function migreazaV13V14O(v13: DocV13O): DocV14O { return ridicaPanaLaO(v13, 14) as DocV14O; }
export function migreazaV1V15O(v1: DocV1O): DocV15O { return ridicaPanaLaO(v1, 15) as DocV15O; }
export function migreazaV4V15O(v4: DocV4O): DocV15O { return ridicaPanaLaO(v4, 15) as DocV15O; }
export function migreazaV5V15O(v5: DocV5O): DocV15O { return ridicaPanaLaO(v5, 15) as DocV15O; }
export function migreazaV6V15O(v6: DocV6O): DocV15O { return ridicaPanaLaO(v6, 15) as DocV15O; }
export function migreazaV7V15O(v7: DocV7O): DocV15O { return ridicaPanaLaO(v7, 15) as DocV15O; }
export function migreazaV8V15O(v8: DocV8O): DocV15O { return ridicaPanaLaO(v8, 15) as DocV15O; }
export function migreazaV9V15O(v9: DocV9O): DocV15O { return ridicaPanaLaO(v9, 15) as DocV15O; }
export function migreazaV10V15O(v10: DocV10O): DocV15O { return ridicaPanaLaO(v10, 15) as DocV15O; }
export function migreazaV11V15O(v11: DocV11O): DocV15O { return ridicaPanaLaO(v11, 15) as DocV15O; }
export function migreazaV12V15O(v12: DocV12O): DocV15O { return ridicaPanaLaO(v12, 15) as DocV15O; }
export function migreazaV13V15O(v13: DocV13O): DocV15O { return ridicaPanaLaO(v13, 15) as DocV15O; }
export function migreazaV14V15O(v14: DocV14O): DocV15O { return ridicaPanaLaO(v14, 15) as DocV15O; }
export function migreazaV1V16O(v1: DocV1O): DocV16O { return ridicaPanaLaO(v1, 16) as DocV16O; }
export function migreazaV4V16O(v4: DocV4O): DocV16O { return ridicaPanaLaO(v4, 16) as DocV16O; }
export function migreazaV5V16O(v5: DocV5O): DocV16O { return ridicaPanaLaO(v5, 16) as DocV16O; }
export function migreazaV6V16O(v6: DocV6O): DocV16O { return ridicaPanaLaO(v6, 16) as DocV16O; }
export function migreazaV7V16O(v7: DocV7O): DocV16O { return ridicaPanaLaO(v7, 16) as DocV16O; }
export function migreazaV8V16O(v8: DocV8O): DocV16O { return ridicaPanaLaO(v8, 16) as DocV16O; }
export function migreazaV9V16O(v9: DocV9O): DocV16O { return ridicaPanaLaO(v9, 16) as DocV16O; }
export function migreazaV10V16O(v10: DocV10O): DocV16O { return ridicaPanaLaO(v10, 16) as DocV16O; }
export function migreazaV11V16O(v11: DocV11O): DocV16O { return ridicaPanaLaO(v11, 16) as DocV16O; }
export function migreazaV12V16O(v12: DocV12O): DocV16O { return ridicaPanaLaO(v12, 16) as DocV16O; }
export function migreazaV13V16O(v13: DocV13O): DocV16O { return ridicaPanaLaO(v13, 16) as DocV16O; }
export function migreazaV14V16O(v14: DocV14O): DocV16O { return ridicaPanaLaO(v14, 16) as DocV16O; }
export function migreazaV15V16O(v15: DocV15O): DocV16O { return ridicaPanaLaO(v15, 16) as DocV16O; }
export function migreazaV1V17O(v1: DocV1O): DocV17O { return ridicaPanaLaO(v1, 17) as DocV17O; }
export function migreazaV4V17O(v4: DocV4O): DocV17O { return ridicaPanaLaO(v4, 17) as DocV17O; }
export function migreazaV5V17O(v5: DocV5O): DocV17O { return ridicaPanaLaO(v5, 17) as DocV17O; }
export function migreazaV6V17O(v6: DocV6O): DocV17O { return ridicaPanaLaO(v6, 17) as DocV17O; }
export function migreazaV7V17O(v7: DocV7O): DocV17O { return ridicaPanaLaO(v7, 17) as DocV17O; }
export function migreazaV8V17O(v8: DocV8O): DocV17O { return ridicaPanaLaO(v8, 17) as DocV17O; }
export function migreazaV9V17O(v9: DocV9O): DocV17O { return ridicaPanaLaO(v9, 17) as DocV17O; }
export function migreazaV10V17O(v10: DocV10O): DocV17O { return ridicaPanaLaO(v10, 17) as DocV17O; }
export function migreazaV11V17O(v11: DocV11O): DocV17O { return ridicaPanaLaO(v11, 17) as DocV17O; }
export function migreazaV12V17O(v12: DocV12O): DocV17O { return ridicaPanaLaO(v12, 17) as DocV17O; }
export function migreazaV13V17O(v13: DocV13O): DocV17O { return ridicaPanaLaO(v13, 17) as DocV17O; }
export function migreazaV14V17O(v14: DocV14O): DocV17O { return ridicaPanaLaO(v14, 17) as DocV17O; }
export function migreazaV15V17O(v15: DocV15O): DocV17O { return ridicaPanaLaO(v15, 17) as DocV17O; }
export function migreazaV16V17O(v16: DocV16O): DocV17O { return ridicaPanaLaO(v16, 17) as DocV17O; }
export function migreazaV1V18O(v1: DocV1O): DocV18O { return ridicaPanaLaO(v1, 18) as DocV18O; }
export function migreazaV4V18O(v4: DocV4O): DocV18O { return ridicaPanaLaO(v4, 18) as DocV18O; }
export function migreazaV5V18O(v5: DocV5O): DocV18O { return ridicaPanaLaO(v5, 18) as DocV18O; }
export function migreazaV6V18O(v6: DocV6O): DocV18O { return ridicaPanaLaO(v6, 18) as DocV18O; }
export function migreazaV7V18O(v7: DocV7O): DocV18O { return ridicaPanaLaO(v7, 18) as DocV18O; }
export function migreazaV8V18O(v8: DocV8O): DocV18O { return ridicaPanaLaO(v8, 18) as DocV18O; }
export function migreazaV9V18O(v9: DocV9O): DocV18O { return ridicaPanaLaO(v9, 18) as DocV18O; }
export function migreazaV10V18O(v10: DocV10O): DocV18O { return ridicaPanaLaO(v10, 18) as DocV18O; }
export function migreazaV11V18O(v11: DocV11O): DocV18O { return ridicaPanaLaO(v11, 18) as DocV18O; }
export function migreazaV12V18O(v12: DocV12O): DocV18O { return ridicaPanaLaO(v12, 18) as DocV18O; }
export function migreazaV13V18O(v13: DocV13O): DocV18O { return ridicaPanaLaO(v13, 18) as DocV18O; }
export function migreazaV14V18O(v14: DocV14O): DocV18O { return ridicaPanaLaO(v14, 18) as DocV18O; }
export function migreazaV15V18O(v15: DocV15O): DocV18O { return ridicaPanaLaO(v15, 18) as DocV18O; }
export function migreazaV16V18O(v16: DocV16O): DocV18O { return ridicaPanaLaO(v16, 18) as DocV18O; }
export function migreazaV17V18O(v17: DocV17O): DocV18O { return ridicaPanaLaO(v17, 18) as DocV18O; }
export function migreazaV1V19O(v1: DocV1O): DocV19O { return ridicaPanaLaO(v1, 19) as DocV19O; }
export function migreazaV18V19O(v18: DocV18O): DocV19O { return ridicaPanaLaO(v18, 19) as DocV19O; }
export function migreazaV1V20O(v1: DocV1O): DocV20O { return ridicaPanaLaO(v1, 20) as DocV20O; }
export function migreazaV19V20O(v19: DocV19O): DocV20O { return ridicaPanaLaO(v19, 20) as DocV20O; }
export function migreazaV1V21O(v1: DocV1O): DocV21O { return ridicaPanaLaO(v1, 21) as DocV21O; }
export function migreazaV20V21O(v20: DocV20O): DocV21O { return ridicaPanaLaO(v20, 21) as DocV21O; }
export function migreazaV1V22O(v1: DocV1O): DocV22O { return ridicaPanaLaO(v1, 22) as DocV22O; }
export function migreazaV21V22O(v21: DocV21O): DocV22O { return ridicaPanaLaO(v21, 22) as DocV22O; }

// ---------------------------------------------------------------------------------------------------------------
// Documentul v23 (felia 11.4↑, ADR 0210 §4 și §7): literele plăcuțelor din CSV, `Instanta.texte`.

/**
 * Partea v23 a oracolului (sesiune independentă, 08.11.2026: scrisă doar din textul ADR-urilor 0210 §4, §7 și
 * „Răspunsurile owner-ului” 4–5, 0105 §3–§4, 0138, 0142 §5, 0024, 0070 și 0121, fără ușa aplicației, fără migrările ei,
 * fără `lume.ts` și fără codul nou al plăcuțelor). Două lucruri sunt definiții de format, nu reguli ale ușii, și le-am luat
 * de unde stau: forma blocului de text (`SchemaBlocText` și `blocText` din `src/model/blocText.ts`, pe care v23 nu le
 * schimbă), transcrisă aici în `problemeBlocO`, și amprenta unui șir (`src/model/amprenta.ts`; ADR 0105 §4 spune doar
 * „FNV-1a”), rescrisă în `amprentaSirO`. JSON-ul canonic (ADR 0024, precizarea 10, ADR 0121 §4: cheile sortate, −0 scris 0)
 * e scris din ADR-uri și comparat, ca o cutie neagră, cu al aplicației. Numărul: ADR 0210 §7 spune v21 sau v22, luate între
 * timp de incrustații, deci planșele iau v23 (CLAUDE.md). Ușa curentă a oracolului e v23 (`SCHEMA_CURENTA_O`), odată cu
 * aplicația; ușa v23 e și `verificaPanaLaO(doc, 23)` (`verificaPanaLaV23O`, `ridicaV23O`, `usaCurentaV23O`).
 *
 * Ce spune textul (urmat literal):
 * - `Instanta.texte`, opțional (lipsa = instanța taie literele șablonului, ca până la v22): un dicționar; cheia e id-ul unui
 *   GRUP al piesei instanței; valoarea, `{ continut, copii, operatii }`: textul așezat, literele, iar id-ul unei operații a
 *   piesei → literele pe care le taie (§7);
 * - grupul are un bloc de text VALID (ADR 0105 §4: forma blocului și amprenta copiilor grupului, ca `blocText`) și are
 *   câmpuri: `{nume}`, `Masa {nr}` (§4; răspunsul 4: „un singur marcaj al câmpurilor”);
 * - `continut` = textul blocului cu fiecare câmp înlocuit cu valoarea lui din `campuri`: o verificare de șiruri, fără font
 *   și fără normalizare (Ș cu virgulă ≠ Ş cu sedilă ≠ S urmat de virgula combinată). Înlocuirea e a textului BLOCULUI, o
 *   singură trecere: o valoare cu acolade (`{b}`) sau cu `$&` intră așa cum e;
 * - id-urile literelor (toate nodurile din `copii`, la orice adâncime) sunt unice și diferite de ale nodurilor piesei (și
 *   de ale literelor șablonului, care sunt noduri ale piesei);
 * - fiecare cheie din `operatii` e id-ul unei operații a piesei, cu o listă de id-uri ale literelor din `copii`;
 * - literele sunt noduri ale lumii („`lume.ts` le pune în locul literelor șablonului, deci pânza, CAM-ul, verificarea și
 *   exportul le văd fără să știe de CSV”, §4), deci le judec ca pe nodurile piesei, sub grupul lor: id-ul (ADR 0024), numele,
 *   matricea (finită, compusă în margini față de rădăcina piesei), forma, arcele doar sub o similitudine (și în lume, cu
 *   instanța: precizarea recenziei ADR 0034 §2);
 * - plafoanele rămân, cu literele plăcuțelor (§7: „100 000 de elemente în lume, cu literele plăcuțelor”): elementele,
 *   vârfurile și tăieturile în lume se socotesc pe lumea fiecărei instanțe;
 * - migrarea v22 → v23 schimbă doar numărul; o instanță v22 (sau mai veche: tot lanțul, ADR 0070, „Respinse”) cu un câmp
 *   propriu `texte`, oricare i-ar fi valoarea, e o ciocnire (`CAMPURI_NOI_O[23]`). `texte` în altă parte (pe piesă, pe nod,
 *   pe foaie, pe operație, sus) e un câmp necunoscut oarecare.
 *
 * ALEGERI (textul le cere fără să le numească; verdictul lor e ferm, cu cazuri în `VALIDE_V23` / `REFUZATE_V23`):
 * - unicitatea literelor e pe INSTANȚĂ, peste toate grupurile ei: id-ul în lume e `<instanță>/<nod>` (ADR 0024), deci două
 *   litere cu același id în aceeași instanță s-ar suprapune în lume; între instanțe se pot repeta;
 * - câmpurile necunoscute dintr-o intrare și de pe litere se păstrează (ADR 0024, ca peste tot);
 * - o plăcuță fără litere (`copii: []`, de pildă textul doar din spații) e validă: ușa nu așază textul;
 * - categoriile: tot ce e al lui `texte` e `[texte]`; nodurile literelor păstrează categoriile nodurilor (`[schema]`,
 *   `[id]`, `[finit]`, `[pozitiv]`, `[forma]`, `[cale]`, `[margini]`, `[plafon]`, `[adancime]`); plafoanele de ansamblu, ca
 *   până acum (`[margini]` pentru elementele și vârfurile în lume, `[plafon]` pentru tăieturi și noduri).
 *
 * DESCHIS (textul tace; verdictul de aici e o alegere, marcată `// DESCHIS:` în cod, iar cazurile ei stau în
 * `AMBIGUE_V23` și în `plafoaneV23`, unde aplicația doar se raportează):
 * - ce e un câmp: aici un nume nevid între acolade, fără acolade în el (spațiile, diacriticele și Enter-ul fac parte din
 *   nume; `{}` nu e câmp; `{{a}}` are câmpul `a`; `{a` rămâne text); numele se potrivește EXACT cu cheia din `campuri`;
 * - un câmp fără valoare în `campuri` (sau o instanță fără `campuri`): aici refuz (textul plăcuței nu se poate scrie);
 * - `texte: {}`: aici primit (nicio intrare de judecat);
 * - `continut` gol sau mai lung de 1 000 de caractere (marginile blocului, nu ale plăcuței): aici primite;
 * - `operatii` lipsă: aici refuz (valoarea are trei câmpuri); o listă goală: primită; un id repetat: refuz (ca `noduri`,
 *   ADR 0025); un grup al literelor în listă: refuz (operațiile taie elemente, ADR 0025); o literă din altă intrare a
 *   instanței: refuz („literele din `copii`” ei); plafonul unei operații (10 000 de noduri, ADR 0025) e pe ce taie ea în
 *   lumea instanței: nodurile ei din afara literelor șablonului înlocuite, plus literele plăcuței date pentru ea (`[plafon]`);
 * - forma literelor: orice nod valid (și un cerc, și un element fără grupul literei);
 * - un grup cu intrare în `texte` aflat în alt grup cu intrare al aceleiași instanțe: refuz (literele lui sunt printre
 *   literele șablonului celuilalt, înlocuite, deci n-au loc în lume);
 * - adâncimea: literele stau sub grupul lor, deci nivelul grupului plus nivelurile lor ≤ 32 (ADR 0024, precizarea 1);
 * - plafoanele: literele plăcuței stau ÎN LOCUL literelor șablonului, nu pe lângă ele (elementele, vârfurile și tăieturile
 *   în lume), iar nodurile tuturor literelor plăcuțelor se adună la nodurile documentului (≤ 100 000); vârfurile căilor
 *   PIESELOR (≤ 200 000) nu le cuprind.
 */

/** Versiunea plăcuțelor din CSV (ADR 0210 §7; numărul liber la unire, din CLAUDE.md). */
export const SCHEMA_V23_O = 23;

/**
 * Marginile blocului de text (ADR 0105 §3, ADR 0123, ADR 0138 §1–§6, ADR 0141, ADR 0142 §5), transcrise din `LIMITE_TEXT`:
 * caracterele, înălțimea majusculei, spațierea, rândurile, fontul și numele lui, curba, aldinul, cursivul, caseta, procentele.
 */
export const LIMITE_BLOC_O = {
  caractere: 1_000, inaltimeMin: 0.1, inaltimeMax: 1_000, spatiere: 1_000, interlinieMin: 0.5, interlinieMax: 5, font: 128, numeFont: 128,
  varfuriCurba: 10_000, distantaCurba: 1_000, aldinMin: 0.01, aldinRaport: 0.2, cursiv: 45, casetaMin: 0.1, casetaMax: 10_000,
  procentMin: 10, procentMax: 1_000, amprenta: 64,
} as const;
const ALINIERI_BLOC_O: readonly unknown[] = ['stanga', 'centru', 'dreapta'];
const POZITII_CURBA_O: readonly unknown[] = ['deasupra', 'baza', 'centru', 'dedesubt'];
const ORIENTARI_CURBA_O: readonly unknown[] = ['rotita', 'verticala'];
const UNITATI_BLOC_O: readonly unknown[] = ['pt', 'in'];

/** Marginile plăcuțelor (ALEGERI și DESCHIS din antet). */
export const PLAFOANE_V23_O = {
  /**
   * DESCHIS: ce taie o operație în lumea unei instanțe cu `texte` (nodurile ei din afara literelor șablonului înlocuite, plus
   * literele plăcuței date pentru ea), cel mult cât `noduri` ale unei operații (ADR 0025).
   */
  noduriOperatie: PLAFOANE_O.noduriOperatie,
} as const;

/**
 * DESCHIS (ce e un câmp; ADR 0210 §4, răspunsul 4: „`{nume}`”): un nume nevid între acolade, fără acolade în el. O expresie
 * nouă la fiecare folosire (`g` ține starea).
 */
const campuriRe = (): RegExp => /\{([^{}]+)\}/g;

/** Textul unei plăcuțe pe un grup al piesei ei (ADR 0210 §7). */
export type TextPlacutaO = Liber & { continut: string; copii: NodO[]; operatii: { [idOperatie: string]: string[] } };
/** Instanța v23: și literele plăcuței, pe grup (ADR 0210 §7). */
export type InstantaV23O = InstantaO & { texte?: { [idGrup: string]: TextPlacutaO } };
export type DocV23O = Liber & { schema: 23; rev: number; piese: PiesaV22O[]; foi: FoaieO[] };
/** v24 (ADR 0174): aceleași piese (punțile dopului drept intră în `IncrustatieDreaptaO`). */
export type DocV24O = Liber & { schema: 24; rev: number; piese: PiesaV22O[]; foi: FoaieO[] };
/** v25 (ADR 0175): aceleași piese (gaura și treapta intră în `IncrustatieDreaptaO`). */
export type DocV25O = Liber & { schema: 25; rev: number; piese: PiesaV22O[]; foi: FoaieO[] };
/** v26 (ADR 0211): ca v25; urechile operațiilor pot avea `mod` și `locuri` (judecate de `problemeLocuriUrechiO`). */
export type DocV26O = Liber & { schema: 26; rev: number; piese: PiesaV22O[]; foi: FoaieO[] };
/** v27 (ADR 0300 §5): ca v26; frezele operațiilor pot avea `biblioteca`, `regim` și `tais` (judecate de `problemeFrezaV27O`). */
export type DocV27O = Liber & { schema: 27; rev: number; piese: PiesaV22O[]; foi: FoaieO[] };

/** v23: ce schimbă literele plăcuțelor în plafoanele de ansamblu (`verificaArboreO`, din `verificaVnO`). */
export type AjustariLumeO = {
  /** Nodurile literelor tuturor plăcuțelor (DESCHIS: se adună la nodurile documentului). */
  readonly noduri: number;
  /** Pe instanța `k` a foii `i`: cât se adaugă (sau se scade) la elementele, vârfurile și tăieturile ei în lume. */
  readonly instanta: (i: number, k: number) => { readonly elemente: number; readonly varfuri: number; readonly taieturi: number } | undefined;
};

// Amprenta contururilor (ADR 0105 §4) și JSON-ul canonic.

/** Amprenta unui șir: două FNV-1a pe 32 de biți, pe unitățile UTF-16, alăturate în 16 cifre hexazecimale. */
export function amprentaSirO(text: string): string {
  let h1 = 0x811c9dc5;
  let h2 = (0x01000193 ^ text.length) >>> 0;
  for (let k = 0; k < text.length; k++) {
    const c = text.charCodeAt(k);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ c, 0x5bd1e995) >>> 0;
  }
  return h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0');
}

/**
 * JSON-ul canonic (ADR 0024, precizarea 10; ADR 0121 §4): cheile proprii sortate după unitățile UTF-16 (și `__proto__`, ca
 * dată), listele în ordine, −0 scris `0`, restul ca `JSON.stringify`.
 */
export function jsonCanonicO(v: unknown): string {
  if (typeof v === 'number') return Object.is(v, -0) ? '0' : JSON.stringify(v);
  if (v === null || typeof v !== 'object') return JSON.stringify(v) ?? 'null';
  if (Array.isArray(v)) return `[${v.map((x: unknown) => jsonCanonicO(x)).join(',')}]`;
  const o = v as Liber;
  return `{${Object.keys(o).sort().map((k) => `${JSON.stringify(k)}:${jsonCanonicO(o[k])}`).join(',')}}`;
}

/** ADR 0105 §4: amprenta contururilor unui bloc = amprenta JSON-ului canonic al copiilor grupului lui. */
export function amprentaContururiO(copii: unknown): string {
  return amprentaSirO(jsonCanonicO(copii));
}

// Blocul de text (ADR 0105 §3–§4, ADR 0108, 0123, 0138, 0141, 0142 §5), cu forma lui din `SchemaBlocText`.

/** Un număr finit în [min, max] (`v.number()` refuză și NaN). */
const intreO = (v: unknown, min: number, max: number): boolean => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
/** Un text cu lungimea (unități UTF-16) în [min, max]. */
const sirO = (v: unknown, min: number, max: number): boolean => typeof v === 'string' && v.length >= min && v.length <= max;
/** Un punct `{ x, y }` cu coordonatele finite. */
const punctBlocO = (p: unknown): boolean => esteObiect(p) && Number.isFinite(p['x']) && Number.isFinite(p['y']);

/** ADR 0108 §2 (`SchemaCurbaText`): curba unui text pe curbă. */
function problemeCurbaO(c: unknown): string[] {
  if (!esteObiect(c)) return [` = ${arata(c)} nu e un obiect`];
  const L = LIMITE_BLOC_O;
  const rez: string[] = [];
  if (typeof c['inchis'] !== 'boolean') rez.push('.inchis nu e boolean');
  const varfuri = c['varfuri'];
  if (!Array.isArray(varfuri) || varfuri.length < 2 || varfuri.length > L.varfuriCurba) {
    rez.push(`.varfuri nu e o listă de 2–${L.varfuriCurba} vârfuri`);
  } else {
    (varfuri as unknown[]).forEach((x, k) => {
      const s = esteObiect(x) ? x['s'] : undefined;
      if (!esteObiect(x) || !punctBlocO(x['p'])) rez.push(`.varfuri[${k}].p nu e un punct finit`);
      if (!esteObiect(s)) rez.push(`.varfuri[${k}].s nu e un segment`);
      else if (s['tip'] === 'A') {
        if (!Number.isFinite(s['bulge'])) rez.push(`.varfuri[${k}].s.bulge nu e finit`);
      } else if (s['tip'] === 'C') {
        if (!punctBlocO(s['c1']) || !punctBlocO(s['c2'])) rez.push(`.varfuri[${k}].s: c1, c2 nu sunt puncte finite`);
      } else if (s['tip'] !== 'L') rez.push(`.varfuri[${k}].s.tip = ${arata(s['tip'])} nu e L, A sau C`);
    });
  }
  const s = c['s'];
  if (!(typeof s === 'number' && Number.isFinite(s) && s >= 0)) rez.push(`.s = ${arata(s)} nu e finit, ≥ 0`);
  if (!POZITII_CURBA_O.includes(c['pozitie'])) rez.push(`.pozitie = ${arata(c['pozitie'])} nu e ${POZITII_CURBA_O.join(' / ')}`);
  if (!intreO(c['distanta'], -L.distantaCurba, L.distantaCurba)) rez.push(`.distanta = ${arata(c['distanta'])} nu e în ±${L.distantaCurba}`);
  if (typeof c['invers'] !== 'boolean') rez.push('.invers nu e boolean');
  if (!ORIENTARI_CURBA_O.includes(c['orientare'])) rez.push(`.orientare = ${arata(c['orientare'])} nu e ${ORIENTARI_CURBA_O.join(' / ')}`);
  if (typeof c['intinsa'] !== 'boolean') rez.push('.intinsa nu e boolean');
  return rez;
}

/** ADR 0142 §5 (`SchemaCasetaText`): caseta, limitat de ea (cu înălțimea cerută) sau scalat la ea. */
function problemeCasetaO(c: unknown): string[] {
  if (!esteObiect(c)) return [` = ${arata(c)} nu e un obiect`];
  const L = LIMITE_BLOC_O;
  const rez: string[] = [];
  if (c['fel'] !== 'limita' && c['fel'] !== 'scala') return [`.fel = ${arata(c['fel'])} nu e limita / scala`];
  for (const k of ['latime', 'inaltime'] as const) {
    if (!intreO(c[k], L.casetaMin, L.casetaMax)) rez.push(`.${k} = ${arata(c[k])} nu e în [${L.casetaMin}, ${L.casetaMax}]`);
  }
  if (c['fel'] === 'limita' && !intreO(c['ceruta'], L.inaltimeMin, L.inaltimeMax)) rez.push(`.ceruta = ${arata(c['ceruta'])} nu e în [${L.inaltimeMin}, ${L.inaltimeMax}]`);
  return rez;
}

/**
 * De ce blocul de text nu e bun (`SchemaBlocText`, cu verificările lui de ansamblu); goală = forma e bună. Câmpurile
 * necunoscute ale blocului nu contează (`v.object` le lasă). Amprenta o judecă `motivBlocO`.
 */
export function problemeBlocO(t: unknown): string[] {
  if (!esteObiect(t)) return [` = ${arata(t)} nu e un obiect`];
  const L = LIMITE_BLOC_O;
  const rez: string[] = [];
  const continut = t['continut'];
  if (!sirO(continut, 1, L.caractere)) rez.push(`.continut nu e un text de 1–${L.caractere} caractere (ADR 0105 §3)`);
  if (!sirO(t['font'], 1, L.font)) rez.push(`.font nu e un text de 1–${L.font} caractere`);
  if (are(t, 'numeFont') && !sirO(t['numeFont'], 0, L.numeFont)) rez.push(`.numeFont nu e un text de cel mult ${L.numeFont} caractere`);
  if (are(t, 'curba')) for (const m of problemeCurbaO(t['curba'])) rez.push(`.curba${m}`);
  if (!intreO(t['inaltime'], L.inaltimeMin, L.inaltimeMax)) rez.push(`.inaltime = ${arata(t['inaltime'])} nu e în [${L.inaltimeMin}, ${L.inaltimeMax}] (ADR 0105 §3)`);
  if (!intreO(t['spatiere'], -L.spatiere, L.spatiere)) rez.push(`.spatiere = ${arata(t['spatiere'])} nu e în ±${L.spatiere}`);
  if (!intreO(t['interlinie'], L.interlinieMin, L.interlinieMax)) rez.push(`.interlinie = ${arata(t['interlinie'])} nu e în [${L.interlinieMin}, ${L.interlinieMax}]`);
  if (!ALINIERI_BLOC_O.includes(t['aliniere'])) rez.push(`.aliniere = ${arata(t['aliniere'])} nu e ${ALINIERI_BLOC_O.join(' / ')}`);
  if (are(t, 'aldin') && t['aldin'] !== 0 && !intreO(t['aldin'], L.aldinMin, L.inaltimeMax * L.aldinRaport)) rez.push(`.aldin = ${arata(t['aldin'])} nu e 0 sau în [${L.aldinMin}, ${L.inaltimeMax * L.aldinRaport}] (ADR 0123)`);
  if (are(t, 'cursiv') && !intreO(t['cursiv'], -L.cursiv, L.cursiv)) rez.push(`.cursiv = ${arata(t['cursiv'])} nu e în ±${L.cursiv}`);
  if (are(t, 'vertical') && t['vertical'] !== true) rez.push(`.vertical = ${arata(t['vertical'])}: lipsă sau true (ADR 0141)`);
  if (are(t, 'caseta')) for (const m of problemeCasetaO(t['caseta'])) rez.push(`.caseta${m}`);
  if (are(t, 'unitate') && !UNITATI_BLOC_O.includes(t['unitate'])) rez.push(`.unitate = ${arata(t['unitate'])}: lipsă (mm), pt sau in (ADR 0138 §1)`);
  const pr = t['proportii'];
  if (are(t, 'proportii') && !(esteObiect(pr) && intreO(pr['latime'], L.procentMin, L.procentMax) && intreO(pr['inaltime'], L.procentMin, L.procentMax))) {
    rez.push(`.proportii = ${arata(pr)} nu e { latime, inaltime } în [${L.procentMin}, ${L.procentMax}] % (ADR 0138 §2)`);
  }
  if (are(t, 'crenare') && t['crenare'] !== false) rez.push(`.crenare = ${arata(t['crenare'])}: lipsă sau false (ADR 0138 §3)`);
  const sp = t['spatieri'];
  if (are(t, 'spatieri') && !(Array.isArray(sp) && sp.length <= L.caractere
    && (sp as unknown[]).every((s) => esteObiect(s) && intreg(s['dupa'], 0, L.caractere - 1) && intreO(s['mm'], -L.spatiere, L.spatiere)))) {
    rez.push(`.spatieri nu e o listă de { dupa, mm } (ADR 0138 §5)`);
  }
  if (!sirO(t['amprenta'], 0, L.amprenta)) rez.push(`.amprenta nu e un text de cel mult ${L.amprenta} caractere`);
  if (rez.length > 0) return rez;
  // Verificările de ansamblu ale blocului (`v.check`), pe un bloc cu forma bună, cu aceleași operații în aceeași ordine.
  if (Array.isArray(sp)) {
    const n = Array.from((continut as string).replace(/\r/g, '')).length;
    const l = sp as Liber[];
    const bune = l.every((s, k) => s['mm'] !== 0 && (k === 0 || (l[k - 1]?.['dupa'] as number) < (s['dupa'] as number)) && (s['dupa'] as number) + 1 < n);
    if (!bune) rez.push('.spatieri nu sunt sortate, unice, nenule și în text (ADR 0138 §5)');
  }
  if (are(t, 'aldin')) {
    const inaltime = t['inaltime'] as number;
    const majuscula = esteObiect(pr) ? inaltime * ((pr['inaltime'] as number) / 100) : inaltime;
    if (!((t['aldin'] as number) <= majuscula * L.aldinRaport + 1e-9)) rez.push('.aldin trece de o cincime din majuscula tăiată (ADR 0123, ADR 0138 §2)');
  }
  if (t['vertical'] === true && are(t, 'curba')) rez.push(': textul vertical nu stă pe o curbă (ADR 0141)');
  if (are(t, 'caseta') && are(t, 'curba')) rez.push(': textul în casetă nu stă pe o curbă (ADR 0142 §5)');
  return rez;
}

/**
 * ADR 0105 §4 (`blocText`): de ce grupul n-are un bloc de text valid (forma blocului și amprenta copiilor grupului), sau
 * `undefined` dacă are.
 */
export function motivBlocO(grup: unknown): string | undefined {
  if (!esteObiect(grup) || grup['tip'] !== 'grup') return 'nu e un grup';
  if (!are(grup, 'text')) return 'grupul n-are blocul de text (`text`)';
  const p = problemeBlocO(grup['text']);
  if (p.length > 0) return `text${p.join('; text')}`;
  const amprenta = amprentaContururiO(grup['copii']);
  const scrisa = (grup['text'] as Liber)['amprenta'];
  return scrisa === amprenta ? undefined : `amprenta blocului ${arata(scrisa)} nu e a copiilor grupului (${amprenta}): contururile s-au schimbat pe altă cale`;
}

// Câmpurile textului (ADR 0210 §4, §7).

/** Câmpurile unui text, în ordine, cu repetări (DESCHIS: sintaxa numelui, `campuriRe`). */
export function campurileO(text: string): string[] {
  return Array.from(text.matchAll(campuriRe()), (m) => m[1] as string);
}

/**
 * ADR 0210 §7: textul cu fiecare câmp înlocuit cu valoarea lui din `campuri` (cheia proprie, exact numele), într-o singură
 * trecere, cu valoarea pusă așa cum e (fără `$&`, fără câmpuri din valori); sau primul câmp fără valoare.
 */
export function textCuValorileO(text: string, campuri: unknown): { readonly text: string } | { readonly lipsa: string } {
  const stare: { lipsa: string | undefined } = { lipsa: undefined };
  const rez = text.replace(campuriRe(), (_tot: string, nume: string): string => {
    const v = esteObiect(campuri) && Object.hasOwn(campuri, nume) ? campuri[nume] : undefined;
    if (typeof v === 'string') return v;
    stare.lipsa ??= nume;
    return '';
  });
  return stare.lipsa === undefined ? { text: rez } : { lipsa: stare.lipsa };
}

// Piesele, cu locul fiecărui nod.

/** Un nod al piesei, cu locul lui: nivelul (rădăcina 1), matricea compusă față de rădăcină, lanțul matricelor locale, părintele. */
type NodPiesaO = {
  readonly nod: Liber; readonly nivel: number; readonly compus: MatriceO | undefined; readonly lant: readonly MatriceO[] | undefined;
  readonly parinte: string | undefined;
};
type PiesaTexteO = {
  readonly id: string; readonly noduri: ReadonlyMap<string, NodPiesaO>; readonly operatii: readonly Liber[]; readonly idOperatii: ReadonlySet<string>;
};

/** O matrice cu cei șase coeficienți finiți, sau nimic (o matrice stricată o spune partea v1–v10). */
function matriceFinitaO(v: unknown): MatriceO | undefined {
  if (!esteObiect(v)) return undefined;
  const [a, b, c, d, e, f] = (['a', 'b', 'c', 'd', 'e', 'f'] as const).map((k) => v[k]);
  const finite = [a, b, c, d, e, f].every((x) => typeof x === 'number' && Number.isFinite(x));
  return finite ? { a: a as number, b: b as number, c: c as number, d: d as number, e: e as number, f: f as number } : undefined;
}

/**
 * Piesele documentului după id (prima, la id-uri repetate), cu nodurile lor (primul, la id-uri repetate: le refuză partea
 * v1–v10), până la nivelul 32, și operațiile lor.
 */
function pieseTexteO(doc: Liber): Map<string, PiesaTexteO> {
  const rez = new Map<string, PiesaTexteO>();
  const piese = doc['piese'];
  if (!Array.isArray(piese)) return rez;
  for (const p of piese as unknown[]) {
    if (!esteObiect(p) || typeof p['id'] !== 'string' || rez.has(p['id'])) continue;
    const noduri = new Map<string, NodPiesaO>();
    type Pas = { readonly nod: unknown; readonly nivel: number; readonly deasupra: MatriceO | undefined; readonly lant: readonly MatriceO[] | undefined; readonly parinte: string | undefined };
    const stiva: Pas[] = [{ nod: p['radacina'], nivel: 1, deasupra: IDENTITATE_O, lant: [], parinte: undefined }];
    while (stiva.length > 0) {
      const x = stiva.pop() as Pas;
      if (x.nivel > PLAFOANE_O.adancime || !esteObiect(x.nod)) continue;
      const local = matriceFinitaO(x.nod['matrice']);
      const compus = x.deasupra !== undefined && local !== undefined ? compuneO(x.deasupra, local) : undefined;
      const lant = x.lant !== undefined && local !== undefined ? [...x.lant, local] : undefined;
      const id = typeof x.nod['id'] === 'string' ? x.nod['id'] : undefined;
      if (id !== undefined && !noduri.has(id)) noduri.set(id, { nod: x.nod, nivel: x.nivel, compus, lant, parinte: x.parinte });
      const copii = x.nod['tip'] === 'grup' ? x.nod['copii'] : undefined;
      if (Array.isArray(copii)) {
        for (let k = copii.length - 1; k >= 0; k--) stiva.push({ nod: copii[k], nivel: x.nivel + 1, deasupra: compus, lant, parinte: id });
      }
    }
    const operatii = Array.isArray(p['operatii']) ? (p['operatii'] as unknown[]).filter(esteObiect) : [];
    const idOperatii = new Set(operatii.map((o) => o['id']).filter((x): x is string => typeof x === 'string'));
    rez.set(p['id'], { id: p['id'], noduri, operatii, idOperatii });
  }
  return rez;
}

/** Matricea instanței în lume (translație ∘ rotație), dacă poziția și rotirea ei sunt bune (altfel le spune partea v1–v10). */
function matriceInstantaO(inst: Liber): MatriceO | undefined {
  const x = inst['x'];
  const y = inst['y'];
  const r = inst['rotire'];
  if (typeof x !== 'number' || typeof y !== 'number' || typeof r !== 'number') return undefined;
  if (!Number.isFinite(x) || !Number.isFinite(y) || !(Number.isFinite(r) && r >= 0 && r < 360)) return undefined;
  return compuneO(translatieO(x, y), rotatieO(r));
}

/**
 * Literele șablonului unui grup (copiii lui, până la nivelul 32): câte elemente, câte vârfuri de cale, câte tăieturi ale
 * piesei sunt pe ele și id-urile elementelor lor.
 */
function sablonulO(piesa: PiesaTexteO, grup: NodPiesaO): { readonly elemente: number; readonly varfuri: number; readonly taieturi: number; readonly idElemente: ReadonlySet<string> } {
  const idElemente = new Set<string>();
  let elemente = 0;
  let varfuri = 0;
  const copii = grup.nod['copii'];
  const stiva: Array<{ readonly nod: unknown; readonly nivel: number }> = Array.isArray(copii) ? (copii as unknown[]).map((nod) => ({ nod, nivel: grup.nivel + 1 })) : [];
  while (stiva.length > 0) {
    const x = stiva.pop() as { readonly nod: unknown; readonly nivel: number };
    if (x.nivel > PLAFOANE_O.adancime || !esteObiect(x.nod)) continue;
    if (x.nod['tip'] === 'element') {
      elemente++;
      if (typeof x.nod['id'] === 'string') idElemente.add(x.nod['id']);
      const f = x.nod['forma'];
      if (esteObiect(f) && f['tip'] === 'cale' && Array.isArray(f['varfuri'])) varfuri += (f['varfuri'] as unknown[]).length;
    } else if (x.nod['tip'] === 'grup' && Array.isArray(x.nod['copii'])) {
      for (const c of x.nod['copii'] as unknown[]) stiva.push({ nod: c, nivel: x.nivel + 1 });
    }
  }
  let taieturi = 0;
  for (const op of piesa.operatii) {
    if (Array.isArray(op['noduri'])) for (const n of op['noduri'] as unknown[]) if (typeof n === 'string' && idElemente.has(n)) taieturi++;
  }
  return { elemente, varfuri, taieturi, idElemente };
}

/** Literele unei plăcuțe (orice adâncime): câte noduri, câte elemente, câte vârfuri de cale. */
function numaraLitereO(copii: unknown): { readonly noduri: number; readonly elemente: number; readonly varfuri: number } {
  let noduri = 0;
  let elemente = 0;
  let varfuri = 0;
  const stiva: unknown[] = Array.isArray(copii) ? [...(copii as unknown[])] : [];
  while (stiva.length > 0) {
    const x = stiva.pop();
    noduri++;
    if (!esteObiect(x)) continue;
    if (x['tip'] === 'element') {
      elemente++;
      const f = x['forma'];
      if (esteObiect(f) && f['tip'] === 'cale' && Array.isArray(f['varfuri'])) varfuri += (f['varfuri'] as unknown[]).length;
    } else if (x['tip'] === 'grup' && Array.isArray(x['copii'])) stiva.push(...(x['copii'] as unknown[]));
  }
  return { noduri, elemente, varfuri };
}

/**
 * ADR 0210 §7 („plafoanele rămân, … cu literele plăcuțelor”): pe fiecare instanță cu `texte`, literele plăcuței stau în lume
 * în locul literelor șablonului (DESCHIS: nu pe lângă ele), deci elementele, vârfurile și tăieturile ei în lume se schimbă cu
 * diferența; nodurile tuturor literelor plăcuțelor se adună la nodurile documentului (DESCHIS).
 */
export function ajustariLumeV23O(doc: Liber): AjustariLumeO {
  const piese = pieseTexteO(doc);
  const pe = new Map<string, { readonly elemente: number; readonly varfuri: number; readonly taieturi: number }>();
  let noduri = 0;
  for (const { inst, i, k } of instantele(doc)) {
    const texte = inst['texte'];
    if (!esteObiect(texte)) continue;
    const piesa = typeof inst['piesa'] === 'string' ? piese.get(inst['piesa']) : undefined;
    let elemente = 0;
    let varfuri = 0;
    let taieturi = 0;
    for (const [g, intrare] of Object.entries(texte)) {
      if (!esteObiect(intrare)) continue;
      const litere = numaraLitereO(intrare['copii']);
      noduri += litere.noduri;
      const grup = piesa?.noduri.get(g);
      if (piesa === undefined || grup === undefined || grup.nod['tip'] !== 'grup') continue;
      const sablon = sablonulO(piesa, grup);
      elemente += litere.elemente - sablon.elemente;
      varfuri += litere.varfuri - sablon.varfuri;
      taieturi -= sablon.taieturi;
      const ops = intrare['operatii'];
      if (esteObiect(ops)) for (const l of Object.values(ops)) if (Array.isArray(l)) taieturi += l.length;
    }
    if (piesa !== undefined) pe.set(`${i}/${k}`, { elemente, varfuri, taieturi });
  }
  return { noduri, instanta: (i, k) => pe.get(`${i}/${k}`) };
}

/**
 * ADR 0210 §7: încălcările lui `Instanta.texte` pe un document v23 (forma lui, grupul și blocul lui, textul așezat,
 * literele, operațiile), cu categoriile din antet; goală = bun. Plafoanele de ansamblu le judecă `verificaArboreO`, cu
 * `ajustariLumeV23O`; o instanță fără piesă (sau cu alte probleme ale părții v1–v10) nu se mai judecă aici.
 */
export function problemeTexteO(doc: Liber): string[] {
  const rez: string[] = [];
  const semnaleaza: Semnaleaza = (categorie, mesaj) => { rez.push(`[${categorie}] ${mesaj}`); };
  const u = unelte(semnaleaza, 10);
  const piese = pieseTexteO(doc);
  for (const { inst, unde: ci } of instantele(doc)) {
    if (!are(inst, 'texte')) continue;
    const texte = inst['texte'];
    if (!esteObiect(texte)) {
      semnaleaza('texte', `${ci}.texte = ${arata(texte)} nu e un dicționar: grupul de text → { continut, copii, operatii } (ADR 0210 §7)`);
      continue;
    }
    // Trimiterea la o piesă lipsă e a părții v1–v10 (`[referinta]`): fără piesă, nimic de judecat aici.
    const piesa = typeof inst['piesa'] === 'string' ? piese.get(inst['piesa']) : undefined;
    if (piesa === undefined) continue;
    const idInst = typeof inst['id'] === 'string' ? inst['id'] : ci;
    const start = matriceInstantaO(inst);
    /** ALEGERE (antetul): id-urile literelor sunt unice pe instanță; id → locul unde a apărut întâi. */
    const litere = new Map<string, string>();
    const grupuri: string[] = [];
    for (const [g, intrare] of Object.entries(texte)) {
      const ct = `${ci}.texte.${g}`;
      // Grupul: al piesei, un grup, cu blocul valid și cu câmpuri (ADR 0210 §7).
      const grup = piesa.noduri.get(g);
      let bloc: Liber | undefined;
      if (grup === undefined) {
        semnaleaza('texte', `${ct}: ${arata(g)} nu e un nod al piesei ${piesa.id}; cheia e id-ul unui grup de text al ei (ADR 0210 §7)`);
      } else if (grup.nod['tip'] !== 'grup') {
        semnaleaza('texte', `${ct}: ${g} e un element al piesei ${piesa.id}, nu un grup de text (ADR 0210 §7)`);
      } else {
        grupuri.push(g);
        const motiv = motivBlocO(grup.nod);
        const continutBloc = motiv === undefined ? ((grup.nod['text'] as Liber)['continut'] as string) : '';
        if (motiv !== undefined) semnaleaza('texte', `${ct}: grupul n-are un bloc de text valid (ADR 0105 §4): ${motiv}`);
        else if (campurileO(continutBloc).length === 0) semnaleaza('texte', `${ct}: textul grupului ${arata(continutBloc)} n-are câmpuri între acolade (ADR 0210 §4, §7)`);
        else bloc = grup.nod['text'] as Liber;
      }
      if (!esteObiect(intrare)) {
        semnaleaza('texte', `${ct} = ${arata(intrare)} nu e un obiect { continut, copii, operatii } (ADR 0210 §7)`);
        continue;
      }
      // Textul așezat: textul blocului cu valorile din `campuri`, o verificare de șiruri.
      const continut = intrare['continut'];
      if (typeof continut !== 'string') {
        semnaleaza('texte', `${ct}.continut = ${are(intrare, 'continut') ? arata(continut) : '(lipsă)'} nu e text (ADR 0210 §7)`);
      } else if (bloc !== undefined) {
        const asteptat = textCuValorileO(bloc['continut'] as string, inst['campuri']);
        // DESCHIS: un câmp fără valoare în `campuri` (sau fără `campuri`); aici refuz: textul plăcuței nu se poate scrie.
        if ('lipsa' in asteptat) semnaleaza('texte', `${ct}.continut: câmpul {${asteptat.lipsa}} n-are valoare în ${ci}.campuri (DESCHIS, ALEGERE: refuz)`);
        else if (continut !== asteptat.text) {
          semnaleaza('texte', `${ct}.continut = ${arata(continut)} nu e ${arata(asteptat.text)}, textul blocului cu valorile din campuri (ADR 0210 §7)`);
        }
      }
      // Literele: noduri ale lumii, sub grupul lor (ADR 0210 §4); id-urile unice pe instanță și diferite de ale piesei.
      const elementeIntrare = new Set<string>();
      const grupuriIntrare = new Set<string>();
      const copii = intrare['copii'];
      if (!Array.isArray(copii)) {
        semnaleaza('texte', `${ct}.copii = ${are(intrare, 'copii') ? arata(copii) : '(lipsă)'} nu e o listă de litere (ADR 0210 §7)`);
      } else {
        type Pas = { readonly nod: unknown; readonly nivel: number; readonly deasupra: MatriceO | undefined; readonly lant: readonly MatriceO[] | undefined; readonly cale: string };
        const stiva: Pas[] = [];
        for (let j = copii.length - 1; j >= 0; j--) {
          stiva.push({ nod: copii[j], nivel: (grup?.nivel ?? 1) + 1, deasupra: grup?.compus, lant: grup?.lant, cale: `${ct}.copii[${j}]` });
        }
        let preaAdanc = false;
        let pesteMargini = false;
        while (stiva.length > 0) {
          const x = stiva.pop() as Pas;
          // DESCHIS: nivelul literelor se socotește de la grupul lor (literele stau sub el, în locul literelor șablonului).
          if (grup !== undefined && x.nivel > PLAFOANE_O.adancime) {
            if (!preaAdanc) semnaleaza('adancime', `${x.cale}: o literă pe nivelul ${x.nivel} > ${PLAFOANE_O.adancime} (grupul ${g} e pe nivelul ${grup.nivel}; DESCHIS)`);
            preaAdanc = true;
            continue;
          }
          if (!esteObiect(x.nod)) {
            semnaleaza('schema', `${x.cale}: litera nu e obiect`);
            continue;
          }
          const id = u.id(`${x.cale}.id`, x.nod['id']);
          if (id !== undefined) {
            if (piesa.noduri.has(id)) semnaleaza('texte', `${x.cale}.id = ${id} e și id-ul unui nod al piesei ${piesa.id}; literele au id-uri diferite de ale piesei (ADR 0210 §7)`);
            const prima = litere.get(id);
            if (prima !== undefined) {
              semnaleaza('texte', `${x.cale}.id = ${id} se repetă printre literele instanței ${idInst} (și ${prima}.id) (ADR 0210 §7, ALEGERE: pe instanță)`);
            } else litere.set(id, x.cale);
          }
          u.nume(x.cale, x.nod);
          const local = u.matrice(`${x.cale}.matrice`, x.nod['matrice']);
          const compus = x.deasupra !== undefined && local !== undefined ? compuneO(x.deasupra, local) : undefined;
          const lant = x.lant !== undefined && local !== undefined ? [...x.lant, local] : undefined;
          if (compus !== undefined && !inMarginiO(compus)) {
            if (!pesteMargini) semnaleaza('margini', `${x.cale}: matricea compusă a literei ${id ?? '?'} iese din margini: ${JSON.stringify(compus)}`);
            pesteMargini = true;
          }
          if (x.nod['tip'] === 'grup') {
            if (id !== undefined) grupuriIntrare.add(id);
            const cc = x.nod['copii'];
            if (!Array.isArray(cc)) semnaleaza('schema', `${x.cale}: grupul literei n-are lista copii`);
            else for (let m = cc.length - 1; m >= 0; m--) stiva.push({ nod: cc[m], nivel: x.nivel + 1, deasupra: compus, lant, cale: `${x.cale}.copii[${m}]` });
          } else if (x.nod['tip'] === 'element') {
            if (id !== undefined) elementeIntrare.add(id);
            u.forma(`${x.cale}.forma`, x.nod['forma'], compus);
            // ADR 0034 §2 (recenzia): în lume, cu instanța, un element cu arce stă tot sub o similitudine.
            if (compus !== undefined && inMarginiO(compus) && lant !== undefined && start !== undefined && areArceO(x.nod['forma'])) {
              const lume = lant.reduce((m, y) => compuneO(m, y), start);
              if (!esteSimilitudineO(lume, PLAFOANE_O.similitudineLume)) semnaleaza('forma', `instanța ${idInst}: litera ${id ?? '?'} (${x.cale}) are arce sub o matrice neuniformă în lume`);
            }
          } else {
            semnaleaza('schema', `${x.cale}.tip = ${arata(x.nod['tip'])} nu e grup sau element`);
          }
        }
      }
      // Operațiile: ale piesei, pe literele din `copii`.
      const ops = intrare['operatii'];
      // DESCHIS: `operatii` lipsă; aici refuz (valoarea are trei câmpuri, ADR 0210 §7).
      if (!esteObiect(ops)) {
        semnaleaza('texte', `${ct}.operatii = ${are(intrare, 'operatii') ? arata(ops) : '(lipsă)'} nu e un dicționar: operația piesei → literele tăiate (ADR 0210 §7)`);
        continue;
      }
      for (const [o, lista] of Object.entries(ops)) {
        const co = `${ct}.operatii.${o}`;
        if (!piesa.idOperatii.has(o)) semnaleaza('texte', `${co}: ${arata(o)} nu e o operație a piesei ${piesa.id} (ADR 0210 §7)`);
        if (!Array.isArray(lista)) {
          semnaleaza('texte', `${co} = ${arata(lista)} nu e o listă de litere (ADR 0210 §7)`);
          continue;
        }
        // DESCHIS: o listă goală e primită (nicio literă tăiată de operație); plafonul ei e cel al operației, mai jos.
        const vazute = new Set<string>();
        for (const x of lista as unknown[]) {
          if (typeof x !== 'string') {
            semnaleaza('texte', `${co} conține ${arata(x)}, nu un id de literă`);
            continue;
          }
          // DESCHIS: un id repetat (aici refuz, ca `noduri`, ADR 0025).
          if (vazute.has(x)) semnaleaza('texte', `${co}: ${x} se repetă (DESCHIS, ALEGERE: ca noduri, ADR 0025)`);
          vazute.add(x);
          // DESCHIS: un grup al literelor (aici refuz: operațiile taie elemente, ADR 0025) și o literă a altei intrări (refuz).
          if (grupuriIntrare.has(x)) semnaleaza('texte', `${co}: ${x} e un grup al literelor, nu un element tăiat (DESCHIS, ALEGERE: ca noduri, ADR 0025)`);
          else if (!elementeIntrare.has(x)) semnaleaza('texte', `${co}: ${arata(x)} nu e o literă din ${ct}.copii (ADR 0210 §7)`);
        }
      }
    }
    // DESCHIS: plafonul unei operații (ADR 0025: cel mult 10 000 de noduri) e pe ce taie ea în lumea instanței: nodurile ei
    // din afara literelor șablonului înlocuite, plus literele plăcuței date pentru ea în fiecare intrare.
    const inlocuite = new Set<string>();
    for (const g of grupuri) {
      const grup = piesa.noduri.get(g);
      if (grup !== undefined) for (const id of sablonulO(piesa, grup).idElemente) inlocuite.add(id);
    }
    for (const op of piesa.operatii) {
      const ido = op['id'];
      if (typeof ido !== 'string') continue;
      let taie = Array.isArray(op['noduri']) ? (op['noduri'] as unknown[]).filter((n) => !(typeof n === 'string' && inlocuite.has(n))).length : 0;
      for (const intrare of Object.values(texte)) {
        const ops = esteObiect(intrare) ? intrare['operatii'] : undefined;
        const lista = esteObiect(ops) && Object.hasOwn(ops, ido) ? ops[ido] : undefined;
        if (Array.isArray(lista)) taie += lista.length;
      }
      if (taie > PLAFOANE_V23_O.noduriOperatie) {
        semnaleaza('plafon', `${ci}: operația ${ido} taie în lumea instanței ${taie} > ${PLAFOANE_V23_O.noduriOperatie} de noduri, cu literele plăcuței (DESCHIS)`);
      }
    }
    // DESCHIS: un grup cu intrare aflat în alt grup cu intrare al aceleiași instanțe; aici refuz.
    const cuTexte = new Set(grupuri);
    for (const g of grupuri) {
      let pasi = 0;
      for (let p = piesa.noduri.get(g)?.parinte; p !== undefined && pasi <= PLAFOANE_O.adancime; p = piesa.noduri.get(p)?.parinte, pasi++) {
        if (cuTexte.has(p)) {
          semnaleaza('texte', `${ci}.texte.${g}: grupul e în grupul ${p}, care are și el literele plăcuței (DESCHIS, ALEGERE: refuz)`);
          break;
        }
      }
    }
  }
  return rez;
}

// Numele pe versiuni (v23).
export function verificaV23(doc: unknown): string[] { return verificaVnO(doc, SCHEMA_V23_O); }
export function verificaPanaLaV22O(doc: unknown): string[] { return verificaPanaLaO(doc, 22); }
export function verificaPanaLaV23O(doc: unknown): string[] { return verificaPanaLaO(doc, SCHEMA_V23_O); }
export function ridicaV22O(doc: unknown): DocV22O { return ridicaPanaLaO(doc, 22) as DocV22O; }
export function ridicaV23O(doc: unknown): DocV23O { return ridicaPanaLaO(doc, SCHEMA_V23_O) as DocV23O; }
export function usaCurentaV23O(doc: unknown): 'migrari' | 'usa' { return usaCurentaPanaLaO(doc, SCHEMA_V23_O); }
export function migreazaV1V23O(v1: DocV1O): DocV23O { return ridicaPanaLaO(v1, SCHEMA_V23_O) as DocV23O; }
export function migreazaV22V23O(v22: DocV22O): DocV23O { return ridicaPanaLaO(v22, SCHEMA_V23_O) as DocV23O; }

// Numele pe versiuni (v24, ADR 0174: punțile dopului drept decupat).
export const SCHEMA_V24_O = 24;
export function verificaV24(doc: unknown): string[] { return verificaVnO(doc, SCHEMA_V24_O); }
export function verificaPanaLaV24O(doc: unknown): string[] { return verificaPanaLaO(doc, SCHEMA_V24_O); }
export function ridicaV24O(doc: unknown): DocV24O { return ridicaPanaLaO(doc, SCHEMA_V24_O) as DocV24O; }
export function usaCurentaV24O(doc: unknown): 'migrari' | 'usa' { return usaCurentaPanaLaO(doc, SCHEMA_V24_O); }
export function migreazaV1V24O(v1: DocV1O): DocV24O { return ridicaPanaLaO(v1, SCHEMA_V24_O) as DocV24O; }
export function migreazaV23V24O(v23: DocV23O): DocV24O { return ridicaPanaLaO(v23, SCHEMA_V24_O) as DocV24O; }

// Numele pe versiuni (v25, ADR 0175: gaura și treapta incrustației drepte).
export const SCHEMA_V25_O = 25;
export function verificaV25(doc: unknown): string[] { return verificaVnO(doc, SCHEMA_V25_O); }
export function verificaPanaLaV25O(doc: unknown): string[] { return verificaPanaLaO(doc, SCHEMA_V25_O); }
export function ridicaV25O(doc: unknown): DocV25O { return ridicaPanaLaO(doc, SCHEMA_V25_O) as DocV25O; }
export function usaCurentaV25O(doc: unknown): 'migrari' | 'usa' { return usaCurentaPanaLaO(doc, SCHEMA_V25_O); }
export function migreazaV1V25O(v1: DocV1O): DocV25O { return ridicaPanaLaO(v1, SCHEMA_V25_O) as DocV25O; }
export function migreazaV24V25O(v24: DocV24O): DocV25O { return ridicaPanaLaO(v24, SCHEMA_V25_O) as DocV25O; }

// Numele pe versiuni (v26, ADR 0211: locurile urechilor).
export const SCHEMA_V26_O = 26;
export function verificaV26(doc: unknown): string[] { return verificaVnO(doc, SCHEMA_V26_O); }
export function verificaPanaLaV26O(doc: unknown): string[] { return verificaPanaLaO(doc, SCHEMA_V26_O); }
export function ridicaV26O(doc: unknown): DocV26O { return ridicaPanaLaO(doc, SCHEMA_V26_O) as DocV26O; }
export function usaCurentaV26O(doc: unknown): 'migrari' | 'usa' { return usaCurentaPanaLaO(doc, SCHEMA_V26_O); }
export function migreazaV1V26O(v1: DocV1O): DocV26O { return ridicaPanaLaO(v1, SCHEMA_V26_O) as DocV26O; }
export function migreazaV25V26O(v25: DocV25O): DocV26O { return ridicaPanaLaO(v25, SCHEMA_V26_O) as DocV26O; }

// Numele pe versiuni (v27, ADR 0300 §5: originea, valorile de lucru și tăișul frezelor).
export const SCHEMA_V27_O = 27;
export function verificaV27(doc: unknown): string[] { return verificaVnO(doc, SCHEMA_V27_O); }
export function verificaPanaLaV27O(doc: unknown): string[] { return verificaPanaLaO(doc, SCHEMA_V27_O); }
export function ridicaV27O(doc: unknown): DocV27O { return ridicaPanaLaO(doc, SCHEMA_V27_O) as DocV27O; }
export function usaCurentaV27O(doc: unknown): 'migrari' | 'usa' { return usaCurentaPanaLaO(doc, SCHEMA_V27_O); }
export function migreazaV1V27O(v1: DocV1O): DocV27O { return ridicaPanaLaO(v1, SCHEMA_V27_O) as DocV27O; }
export function migreazaV26V27O(v26: DocV26O): DocV27O { return ridicaPanaLaO(v26, SCHEMA_V27_O) as DocV27O; }

// ---------------------------------------------------------------------------------------------------------------
// v28 (ADR 0310 §1, ADR 0311 §1): relieful, o formă nouă a elementului. Scris din ADR-uri:
// - `{ tip: 'relief', nx, ny, celula, straturi }`: nx, ny întregi în [1, 8192]; celula finită în [0,001, 100] mm;
//   nx · celula și ny · celula cel mult 10 000 mm (latura documentului);
// - straturile: o listă de 1 … 32, fiecare `{ id, nume?, mod, vizibil, dale }`: id ca id-urile documentului, unic în relief;
//   nume un text de cel mult 200 de caractere; mod unul din `aduna`, `scade`, `inalt`, `jos`, `inlocuieste`, `inmulteste`;
//   vizibil boolean; dale = amprenta hărții, 64 de cifre hexazecimale mici;
// - matricea compusă a elementului față de rădăcina piesei e o similitudine (celula rămâne pătrată);
// - nicio operație nu referă un relief (operațiile de azi taie contururi; ale reliefului vin cu felia 18.1↑c);
// - câmpurile necunoscute ale formei și ale straturilor se păstrează (ca peste tot).

export const SCHEMA_V28_O = 28;
/** v28 (ADR 0310 §1): ca v27; un element poate avea forma `relief` (judecată de `problemeReliefO`). */
export type DocV28O = Liber & { schema: 28; rev: number; piese: PiesaV22O[]; foi: FoaieO[] };
export const MODURI_RELIEF_O = ['aduna', 'scade', 'inalt', 'jos', 'inlocuieste', 'inmulteste'] as const;
export const PLAFOANE_RELIEF_O = { latura: 8192, celulaMin: 0.001, celulaMax: 100, latimeMm: 10_000, straturi: 32 } as const;
const AMPRENTA_O = /^[0-9a-f]{64}$/;

/** Elementele cu forma `relief` ale arborelui (în preordine), cu calea și matricea compusă față de rădăcina piesei. */
function reliefuriArbore(radacina: unknown, cale: string): Array<{ readonly nod: Liber; readonly cale: string; readonly m: MatriceO | null }> {
  const rez: Array<{ readonly nod: Liber; readonly cale: string; readonly m: MatriceO | null }> = [];
  const stiva: Array<{ readonly n: unknown; readonly cale: string; readonly sus: MatriceO | null }> = [{ n: radacina, cale, sus: IDENTITATE_O }];
  while (stiva.length > 0) {
    const x = stiva.pop();
    if (!x || !esteObiect(x.n)) continue;
    const mm = x.n['matrice'];
    const m = x.sus && esteObiect(mm) && ['a', 'b', 'c', 'd', 'e', 'f'].every((k) => typeof mm[k] === 'number')
      ? compuneO(x.sus, mm as unknown as MatriceO) : null;
    if (x.n['tip'] === 'element' && esteObiect(x.n['forma']) && x.n['forma']['tip'] === 'relief') rez.push({ nod: x.n, cale: x.cale, m });
    const copii = x.n['copii'];
    if (x.n['tip'] === 'grup' && Array.isArray(copii)) {
      for (let k = copii.length - 1; k >= 0; k--) stiva.push({ n: copii[k], cale: `${x.cale}.copii[${k}]`, sus: m });
    }
  }
  return rez;
}

/** Pune în locul fiecărui relief un dreptunghi neutru (1 × 1), pe copia dată (pentru contractul v10 al arborelui). */
function inlocuiesteReliefuri(doc: Liber): void {
  const piese = doc['piese'];
  if (!Array.isArray(piese)) return;
  piese.forEach((p: unknown, i) => {
    if (!esteObiect(p)) return;
    for (const { nod } of reliefuriArbore(p['radacina'], `piese[${i}].radacina`)) {
      nod['forma'] = { tip: 'dreptunghi', latime: 1, inaltime: 1, razaColt: 0 };
    }
  });
}

/**
 * Motivele unei forme `relief` (fără prefix: calea o pune cine cheamă); lista goală = bună. De la v37 (ADR 0325 §1), rețeta
 * unui strat, dacă e, se judecă (`problemeRetetaO`); înainte, e un câmp necunoscut.
 */
export function problemeFormaReliefO(f: Liber, versiune: number = SCHEMA_V28_O): string[] {
  const rez: string[] = [];
  const p = PLAFOANE_RELIEF_O;
  for (const k of ['nx', 'ny'] as const) {
    if (!intreg(f[k], 1, p.latura)) rez.push(`.${k} = ${are(f, k) ? arata(f[k]) : '(lipsă)'} nu e un întreg 1–${p.latura}`);
  }
  if (!intre(f['celula'], p.celulaMin, p.celulaMax)) {
    rez.push(`.celula = ${are(f, 'celula') ? arata(f['celula']) : '(lipsă)'} nu e în [${p.celulaMin}, ${p.celulaMax}] mm`);
  } else {
    const c = f['celula'] as number;
    for (const k of ['nx', 'ny'] as const) {
      const n = f[k];
      if (intreg(n, 1, p.latura) && (n as number) * c > p.latimeMm) rez.push(`.${k} · celula = ${(n as number) * c} mm trece de ${p.latimeMm} mm`);
    }
  }
  const st = f['straturi'];
  if (!Array.isArray(st)) return [...rez, `.straturi = ${are(f, 'straturi') ? arata(st) : '(lipsă)'} nu e o listă`];
  if (st.length < 1 || st.length > p.straturi) rez.push(`.straturi are ${st.length} straturi, nu 1–${p.straturi}`);
  const ids = new Set<unknown>();
  st.forEach((s: unknown, k) => {
    const cs = `.straturi[${k}]`;
    if (!esteObiect(s)) { rez.push(`${cs} = ${arata(s)} nu e un obiect`); return; }
    const id = s['id'];
    if (typeof id !== 'string' || id.length < 1 || id.length > PLAFOANE_O.idLungime || !ID_O.test(id)) {
      rez.push(`${cs}.id = ${are(s, 'id') ? arata(id) : '(lipsă)'} nu e un id`);
    } else if (ids.has(id)) rez.push(`${cs}.id = ${arata(id)}: două straturi ale reliefului au același id`);
    ids.add(id);
    if (are(s, 'nume') && !(typeof s['nume'] === 'string' && s['nume'].length <= PLAFOANE_O.numeLungime)) {
      rez.push(`${cs}.nume = ${arata(s['nume'])} nu e un text de cel mult ${PLAFOANE_O.numeLungime} caractere`);
    }
    if (!(MODURI_RELIEF_O as readonly unknown[]).includes(s['mod'])) rez.push(`${cs}.mod = ${are(s, 'mod') ? arata(s['mod']) : '(lipsă)'} nu e ${MODURI_RELIEF_O.join(' / ')}`);
    if (typeof s['vizibil'] !== 'boolean') rez.push(`${cs}.vizibil = ${are(s, 'vizibil') ? arata(s['vizibil']) : '(lipsă)'} nu e boolean`);
    if (typeof s['dale'] !== 'string' || !AMPRENTA_O.test(s['dale'])) rez.push(`${cs}.dale = ${are(s, 'dale') ? arata(s['dale']) : '(lipsă)'} nu e o amprentă SHA-256 (64 de cifre hexazecimale mici)`);
    if (versiune >= 37 && are(s, 'reteta')) for (const x of problemeRetetaO(s['reteta'])) rez.push(`${cs}.reteta${x}`);
    if (versiune >= SCHEMA_V47_O && are(s, 'conservativ') && s['conservativ'] !== true) rez.push(`${cs}.conservativ = ${arata(s['conservativ'])} nu e true (lipsă: eșantioane)`);
  });
  if (versiune >= SCHEMA_V43_O && are(f, 'felie')) rez.push(...problemeFelieO(f['felie']));
  return rez;
}

/**
 * Încălcările v28 ale reliefurilor unui document (categoria `relief`); goală = bune. ADR 0312 §2 (v29): o finisare referă
 * doar reliefuri, iar o operație de alt fel niciun relief; ADR 0313 §2 (v30): la fel o degroșare.
 */
export function problemeReliefO(doc: Liber, versiune: number = SCHEMA_V28_O): string[] {
  const rez: string[] = [];
  const piese = doc['piese'];
  if (!Array.isArray(piese)) return rez;
  piese.forEach((p: unknown, i) => {
    if (!esteObiect(p)) return;
    const reliefuri = reliefuriArbore(p['radacina'], `piese[${i}].radacina`);
    const ids = new Set<unknown>();
    // v40 (ADR 0350 §4): finisarea și degroșarea lucrează și pe modelele 3D; regulile lor le judecă `problemeModeleO`.
    const modele = new Set<unknown>(versiune >= SCHEMA_V40_O ? modeleArbore(p['radacina'], '').map((x) => x.nod['id']) : []);
    for (const { nod, cale, m } of reliefuri) {
      ids.add(nod['id']);
      for (const x of problemeFormaReliefO(nod['forma'] as Liber, versiune)) rez.push(`[relief] ${cale}.forma${x}`);
      if (m && inMarginiO(m) && !esteSimilitudineO(m)) rez.push(`[relief] ${cale}: matricea compusă nu e o similitudine (celula ar ieși dreptunghi): ${JSON.stringify(m)}`);
    }
    const ops = p['operatii'];
    if (!Array.isArray(ops)) return;
    ops.forEach((o: unknown, k) => {
      if (!esteObiect(o) || !Array.isArray(o['noduri'])) return;
      const pe3d = (versiune >= 29 && o['tip'] === 'finisare') || (versiune >= 30 && o['tip'] === 'degrosare');
      const felul = o['tip'] === 'degrosare' ? 'degroșarea' : 'finisarea';
      // v48 (ADR 0352): decuparea 3D, un profil pe dinafară, poate referi un relief (și un contur 2D, în aceeași operație).
      const decupare = versiune >= SCHEMA_V48_O && o['tip'] === 'profil' && o['latura'] === 'exterior';
      for (const n of o['noduri'] as unknown[]) {
        if (pe3d && !ids.has(n) && !modele.has(n)) rez.push(`[relief] piese[${i}].operatii[${k}].noduri: ${arata(n)} nu e un relief (${felul} lucrează doar pe reliefuri)`);
        if (!pe3d && !decupare && ids.has(n)) rez.push(`[relief] piese[${i}].operatii[${k}].noduri: ${arata(n)} e un relief (operațiile 2D taie doar contururi)`);
      }
    });
  });
  return rez;
}

// ---------------------------------------------------------------------------------------------------------------
// Rețeta unui strat din formă (ADR 0325 §1, „Implementarea 19.1↑c”, contractul). Scris din ADR:
// - `reteta` opțional pe un strat: `{ tip: 'forma', celula, contururi, profil, start, scara, limita? }`;
// - celula finită în [0,001, 100] mm;
// - contururi: o listă de 1 … 10 000, fiecare `{ varfuri }` cu cel puțin 2 vârfuri `{ p: { x, y }, s }`: x, y finite în
//   ±10 000 000; s = L, A (bulge finit, nu 0) sau C (c1, c2 puncte); un arc are capetele diferite și raza
//   (L / 4) · (|β| + 1 / |β|) ≤ 10 000 mm; cu totul cel mult 50 000 de vârfuri;
// - profil: plan { inaltime finită }, unghi { unghi finit în (0, 90) }, rotunjit { raza finită > 0, inaltime finită },
//   cupola { inaltime finită };
// - start finit, scara finită > 0, limita (dacă e) finită; câmpurile necunoscute se păstrează.

export const PLAFOANE_RETETA_O = { celulaMin: 0.001, celulaMax: 100, contururi: 10_000, varfuri: 50_000, coordonata: 10_000_000, raza: 10_000 } as const;

/** Motivele unei rețete (fără prefix); lista goală = bună. */
export function problemeRetetaO(r: unknown): string[] {
  const P = PLAFOANE_RETETA_O;
  if (!esteObiect(r)) return [` = ${arata(r)} nu e un obiect`];
  const rez: string[] = [];
  const finitO = (v: unknown): boolean => typeof v === 'number' && Number.isFinite(v);
  if (r['tip'] !== 'forma') rez.push(`.tip = ${are(r, 'tip') ? arata(r['tip']) : '(lipsă)'} nu e „forma”`);
  if (!intre(r['celula'], P.celulaMin, P.celulaMax)) rez.push(`.celula = ${are(r, 'celula') ? arata(r['celula']) : '(lipsă)'} nu e în [${P.celulaMin}, ${P.celulaMax}] mm`);
  const punctBun = (q: unknown): boolean => esteObiect(q) && intre(q['x'], -P.coordonata, P.coordonata) && intre(q['y'], -P.coordonata, P.coordonata);
  const cs = r['contururi'];
  if (!Array.isArray(cs)) rez.push(`.contururi = ${are(r, 'contururi') ? arata(cs) : '(lipsă)'} nu e o listă`);
  else {
    if (cs.length < 1 || cs.length > P.contururi) rez.push(`.contururi are ${cs.length} contururi, nu 1–${P.contururi}`);
    let total = 0;
    cs.forEach((c: unknown, k) => {
      const cc = `.contururi[${k}]`;
      const vs = esteObiect(c) ? c['varfuri'] : undefined;
      if (!Array.isArray(vs)) { rez.push(`${cc}.varfuri nu e o listă`); return; }
      total += vs.length;
      if (vs.length < 2) rez.push(`${cc} are ${vs.length} vârfuri, nu cel puțin 2`);
      vs.forEach((x: unknown, i) => {
        const cv = `${cc}.varfuri[${i}]`;
        if (!esteObiect(x) || !punctBun(x['p'])) { rez.push(`${cv}.p nu e un punct cu x, y finite în ±${P.coordonata}`); return; }
        const sg = x['s'];
        if (!esteObiect(sg)) { rez.push(`${cv}.s nu e un segment`); return; }
        if (sg['tip'] === 'L') return;
        if (sg['tip'] === 'C') { if (!punctBun(sg['c1']) || !punctBun(sg['c2'])) rez.push(`${cv}.s: mânerele cubicei nu sunt puncte`); return; }
        if (sg['tip'] !== 'A') { rez.push(`${cv}.s.tip = ${arata(sg['tip'])} nu e L / A / C`); return; }
        const b = sg['bulge'];
        if (!finitO(b) || b === 0) { rez.push(`${cv}.s.bulge = ${arata(b)} nu e finit și diferit de 0`); return; }
        const urm = vs[(i + 1) % vs.length];
        if (!esteObiect(urm) || !punctBun(urm['p'])) return;
        const a = x['p'] as Liber, z = urm['p'] as Liber;
        const L = Math.hypot((z['x'] as number) - (a['x'] as number), (z['y'] as number) - (a['y'] as number)), k2 = Math.abs(b as number);
        if (L === 0) rez.push(`${cv}: arcul are capetele în același punct`);
        else if (!((L / 4) * (k2 + 1 / k2) <= P.raza)) rez.push(`${cv}: raza arcului trece de ${P.raza} mm`);
      });
    });
    if (total > P.varfuri) rez.push(`.contururi au ${total} de vârfuri, peste ${P.varfuri}`);
  }
  const pr = r['profil'];
  if (!esteObiect(pr)) rez.push(`.profil = ${are(r, 'profil') ? arata(pr) : '(lipsă)'} nu e un obiect`);
  else if (pr['fel'] === 'plan' || pr['fel'] === 'cupola') {
    if (!finitO(pr['inaltime'])) rez.push(`.profil.inaltime = ${arata(pr['inaltime'])} nu e finită`);
  } else if (pr['fel'] === 'unghi') {
    if (!(finitO(pr['unghi']) && (pr['unghi'] as number) > 0 && (pr['unghi'] as number) < 90)) rez.push(`.profil.unghi = ${arata(pr['unghi'])} nu e în (0, 90)`);
  } else if (pr['fel'] === 'rotunjit') {
    if (!(finitO(pr['raza']) && (pr['raza'] as number) > 0)) rez.push(`.profil.raza = ${arata(pr['raza'])} nu e finită și pozitivă`);
    if (!finitO(pr['inaltime'])) rez.push(`.profil.inaltime = ${arata(pr['inaltime'])} nu e finită`);
  } else rez.push(`.profil.fel = ${arata(pr['fel'])} nu e plan / unghi / rotunjit / cupola`);
  if (!finitO(r['start'])) rez.push(`.start = ${are(r, 'start') ? arata(r['start']) : '(lipsă)'} nu e finit`);
  if (!(finitO(r['scara']) && (r['scara'] as number) > 0)) rez.push(`.scara = ${are(r, 'scara') ? arata(r['scara']) : '(lipsă)'} nu e finită și pozitivă`);
  if (are(r, 'limita') && !finitO(r['limita'])) rez.push(`.limita = ${arata(r['limita'])} nu e finită`);
  return rez;
}

// Numele pe versiuni (v28, ADR 0310 §1: relieful).
export function verificaV28(doc: unknown): string[] { return verificaVnO(doc, SCHEMA_V28_O); }
export function verificaPanaLaV28O(doc: unknown): string[] { return verificaPanaLaO(doc, SCHEMA_V28_O); }
export function ridicaV28O(doc: unknown): DocV28O { return ridicaPanaLaO(doc, SCHEMA_V28_O) as DocV28O; }
export function usaCurentaV28O(doc: unknown): 'migrari' | 'usa' { return usaCurentaPanaLaO(doc, SCHEMA_V28_O); }
export function migreazaV1V28O(v1: DocV1O): DocV28O { return ridicaPanaLaO(v1, SCHEMA_V28_O) as DocV28O; }
export function migreazaV27V28O(v27: DocV27O): DocV28O { return ridicaPanaLaO(v27, SCHEMA_V28_O) as DocV28O; }

// ---------------------------------------------------------------------------------------------------------------
// v29 (ADR 0312): finisarea reliefului. Scris din ADR:
// - forma frezei poate fi și `{ tip: 'bila' }` (pe orice freză; unde se folosește o judecă lucrarea);
// - felul nou `finisare`, cu `finisare: { unghi, nealiniat?, margine?, planZero? }` și `pasLateral` cerute; o finisare referă
//   doar reliefuri, o operație de alt fel niciun relief (`problemeReliefO`);
// - forma lui `finisare` se judecă oriunde apare (`problemeFinisareO`, categoria `finisare`);
// - migrarea v28 → v29 schimbă doar numărul; un v28 cu câmpul `finisare` e ciocnirea (`CAMPURI_NOI_O[29]`).

export const SCHEMA_V29_O = 29;
/** v29 (ADR 0312): ca v28; o operație poate fi `finisare`, o freză poate fi bila. */
export type DocV29O = Liber & { schema: 29; rev: number; piese: PiesaV22O[]; foi: FoaieO[] };

export function verificaV29(doc: unknown): string[] { return verificaVnO(doc, SCHEMA_V29_O); }
export function verificaPanaLaV29O(doc: unknown): string[] { return verificaPanaLaO(doc, SCHEMA_V29_O); }
export function ridicaV29O(doc: unknown): DocV29O { return ridicaPanaLaO(doc, SCHEMA_V29_O) as DocV29O; }
export function usaCurentaV29O(doc: unknown): 'migrari' | 'usa' { return usaCurentaPanaLaO(doc, SCHEMA_V29_O); }
export function migreazaV1V29O(v1: DocV1O): DocV29O { return ridicaPanaLaO(v1, SCHEMA_V29_O) as DocV29O; }
export function migreazaV28V29O(v28: DocV28O): DocV29O { return ridicaPanaLaO(v28, SCHEMA_V29_O) as DocV29O; }


// ---------------------------------------------------------------------------------------------------------------
// v30 (ADR 0313): degroșarea reliefului. Scris din ADR:
// - felul nou `degrosare`, cu `degrosare: { adaos, unghi, margine?, planZero? }` și `pasLateral` cerute; o degroșare referă
//   doar reliefuri, o operație 2D niciun relief (`problemeReliefO`);
// - forma lui `degrosare` se judecă oriunde apare (`problemeDegrosareO`, categoria `degrosare`);
// - migrarea v29 → v30 schimbă doar numărul; un v29 cu câmpul `degrosare` e ciocnirea (`CAMPURI_NOI_O[30]`), iar felul îl
//   refuză contractul v29.

export const SCHEMA_V30_O = 30;
/** v30 (ADR 0313): ca v29; o operație poate fi `degrosare`. */
export type DocV30O = Liber & { schema: 30; rev: number; piese: PiesaV22O[]; foi: FoaieO[] };

export function verificaV30(doc: unknown): string[] { return verificaVnO(doc, SCHEMA_V30_O); }
export function verificaPanaLaV30O(doc: unknown): string[] { return verificaPanaLaO(doc, SCHEMA_V30_O); }
export function ridicaV30O(doc: unknown): DocV30O { return ridicaPanaLaO(doc, SCHEMA_V30_O) as DocV30O; }
export function usaCurentaV30O(doc: unknown): 'migrari' | 'usa' { return usaCurentaPanaLaO(doc, SCHEMA_V30_O); }
export function migreazaV1V30O(v1: DocV1O): DocV30O { return ridicaPanaLaO(v1, SCHEMA_V30_O) as DocV30O; }
export function migreazaV29V30O(v29: DocV29O): DocV30O { return ridicaPanaLaO(v29, SCHEMA_V30_O) as DocV30O; }

// ---------------------------------------------------------------------------------------------------------------
// v31 (ADR 0303): freza toroidală. Scris din ADR:
// - forma frezei poate fi și `{ tip: 'toroidala', raza }`, pe orice freză, cu raza colțului în (0, diametru / 2) (cât
//   jumătatea diametrului e o bilă și se scrie așa); câmpurile necunoscute ale formei rămân;
// - unde se poate folosi o judecă lucrarea (ca la bilă);
// - migrarea v30 → v31 schimbă doar numărul; un v30 cu o freză toroidală îl refuză chiar contractul v30 (felul formei e
//   necunoscut la v30), deci nu e nevoie de o ciocnire de câmp nou.

export const SCHEMA_V31_O = 31;
/** v31 (ADR 0303): ca v30; o freză poate fi toroidală. */
export type DocV31O = Liber & { schema: 31; rev: number; piese: PiesaV22O[]; foi: FoaieO[] };

export function verificaV31(doc: unknown): string[] { return verificaVnO(doc, SCHEMA_V31_O); }
export function verificaPanaLaV31O(doc: unknown): string[] { return verificaPanaLaO(doc, SCHEMA_V31_O); }
export function ridicaV31O(doc: unknown): DocV31O { return ridicaPanaLaO(doc, SCHEMA_V31_O) as DocV31O; }
export function usaCurentaV31O(doc: unknown): 'migrari' | 'usa' { return usaCurentaPanaLaO(doc, SCHEMA_V31_O); }
export function migreazaV1V31O(v1: DocV1O): DocV31O { return ridicaPanaLaO(v1, SCHEMA_V31_O) as DocV31O; }
export function migreazaV30V31O(v30: DocV30O): DocV31O { return ridicaPanaLaO(v30, SCHEMA_V31_O) as DocV31O; }

// ---------------------------------------------------------------------------------------------------------------
// v32 (ADR 0304): profilul desenat. Scris din ADR:
// - forma frezei poate fi și `{ tip: 'profil', puncte }`, pe orice freză: 2 … 200 de puncte [r, h], prima (0, 0), r strict
//   crescător, h nedescrescător, ultimul r cât raza sculei (la 1e-9); câmpurile necunoscute ale formei rămân;
// - unde se poate folosi o judecă lucrarea;
// - migrarea v31 → v32 schimbă doar numărul; un v31 cu un profil îl refuză chiar contractul v31 (felul formei e necunoscut
//   la v31), deci nu e nevoie de o ciocnire de câmp nou.

export const SCHEMA_V32_O = 32;
/** v32 (ADR 0304): ca v31; o freză poate avea un profil desenat. */
export type DocV32O = Liber & { schema: 32; rev: number; piese: PiesaV22O[]; foi: FoaieO[] };

export function verificaV32(doc: unknown): string[] { return verificaVnO(doc, SCHEMA_V32_O); }
export function verificaPanaLaV32O(doc: unknown): string[] { return verificaPanaLaO(doc, SCHEMA_V32_O); }
export function ridicaV32O(doc: unknown): DocV32O { return ridicaPanaLaO(doc, SCHEMA_V32_O) as DocV32O; }
export function usaCurentaV32O(doc: unknown): 'migrari' | 'usa' { return usaCurentaPanaLaO(doc, SCHEMA_V32_O); }
export function migreazaV1V32O(v1: DocV1O): DocV32O { return ridicaPanaLaO(v1, SCHEMA_V32_O) as DocV32O; }
export function migreazaV31V32O(v31: DocV31O): DocV32O { return ridicaPanaLaO(v31, SCHEMA_V32_O) as DocV32O; }

// ---------------------------------------------------------------------------------------------------------------
// v33 (ADR 0306 §5, „Documentul (v33)”): decalarea marginii profilate. Scris din ADR:
// - `decalare` e un câmp opțional al operației, pe orice fel, un număr finit în [−50, 50] mm (jumătate din plafonul
//   diametrului sculei); un text, NaN, infinit sau peste plafon e refuzat la ușă; lipsa înseamnă 0;
// - potrivirea cu freza, latura și silueta o judecă lucrarea (o decalare pe o canelură se deschide, dar nu se taie);
// - migrarea v32 → v33 schimbă doar numărul; un v32 care are deja `decalare` pe o operație e o ciocnire (`CAMPURI_NOI_O[33]`).

/** ADR 0306 §5 (v33): decalarea, cel mult atât în fiecare parte (mm). */
export const DECALARE_MAXIMA_O = 50;
export const SCHEMA_V33_O = 33;
/** v33 (ADR 0306 §5): ca v32; o operație poate avea `decalare`. */
export type DocV33O = Liber & { schema: 33; rev: number; piese: PiesaV22O[]; foi: FoaieO[] };

export function verificaV33(doc: unknown): string[] { return verificaVnO(doc, SCHEMA_V33_O); }
export function verificaPanaLaV33O(doc: unknown): string[] { return verificaPanaLaO(doc, SCHEMA_V33_O); }
export function ridicaV33O(doc: unknown): DocV33O { return ridicaPanaLaO(doc, SCHEMA_V33_O) as DocV33O; }
export function usaCurentaV33O(doc: unknown): 'migrari' | 'usa' { return usaCurentaPanaLaO(doc, SCHEMA_V33_O); }
export function migreazaV1V33O(v1: DocV1O): DocV33O { return ridicaPanaLaO(v1, SCHEMA_V33_O) as DocV33O; }
export function migreazaV32V33O(v32: DocV32O): DocV33O { return ridicaPanaLaO(v32, SCHEMA_V33_O) as DocV33O; }

// ---------------------------------------------------------------------------------------------------------------
// v34 (ADR 0306 §1, „Documentul (v34)”): capetele canelurii. Scris din ADR:
// - `canelura` e un câmp opțional al operației, pe orice fel, un obiect: `capete` (cerut) unul dintre drept, inceput, sfarsit,
//   amandoua, fus; `lungimeRampa` opțional, un număr finit în (0, 10 000] mm; `forma` opțional, liniar sau lin; alte chei rămân;
// - orice altceva e refuzat la ușă; lipsa câmpului înseamnă capete drepte;
// - potrivirea cu operația și cu calea o judecă lucrarea (capete pe un buzunar: se deschide, nu se taie);
// - migrarea v33 → v34 schimbă doar numărul; un v33 care are deja `canelura` pe o operație e o ciocnire (`CAMPURI_NOI_O[34]`).

/** ADR 0306 §1 (v34): felurile capetelor, exact. */
export const CAPETE_CANELURA_O: readonly string[] = ['drept', 'inceput', 'sfarsit', 'amandoua', 'fus'];
/** ADR 0306 §1 (v34): formele rampei, exact. */
export const FORME_RAMPA_O: readonly string[] = ['liniar', 'lin'];
/** ADR 0306 §1 (v34): lungimea rampei, cel mult atât (mm; plafonul laturii). */
export const LUNGIME_RAMPA_CANELURA_MAXIMA_O = 10_000;
export const SCHEMA_V34_O = 34;
/** v34 (ADR 0306 §1): ca v33; o operație poate avea `canelura`. */
export type DocV34O = Liber & { schema: 34; rev: number; piese: PiesaV22O[]; foi: FoaieO[] };

/** Problemele câmpului `canelura` (v34), cu calea de sub el (`.capete`, `.lungimeRampa`, `.forma`), sau ca întreg. */
export function problemeCaneluraO(c: unknown): string[] {
  if (!esteObiect(c)) return [` = ${arata(c)} nu e un obiect { capete, lungimeRampa?, forma? }`];
  const rez: string[] = [];
  if (!are(c, 'capete') || !CAPETE_CANELURA_O.includes(c['capete'] as string)) {
    rez.push(`.capete = ${are(c, 'capete') ? arata(c['capete']) : '(lipsă)'} nu e ${CAPETE_CANELURA_O.join(' / ')}`);
  }
  if (are(c, 'lungimeRampa') && !pozitivPana(c['lungimeRampa'], LUNGIME_RAMPA_CANELURA_MAXIMA_O)) {
    rez.push(`.lungimeRampa = ${arata(c['lungimeRampa'])} nu e în (0, ${LUNGIME_RAMPA_CANELURA_MAXIMA_O}]`);
  }
  if (are(c, 'forma') && !FORME_RAMPA_O.includes(c['forma'] as string)) rez.push(`.forma = ${arata(c['forma'])} nu e ${FORME_RAMPA_O.join(' / ')}`);
  return rez;
}

export function verificaV34(doc: unknown): string[] { return verificaVnO(doc, SCHEMA_V34_O); }
export function verificaPanaLaV34O(doc: unknown): string[] { return verificaPanaLaO(doc, SCHEMA_V34_O); }
export function ridicaV34O(doc: unknown): DocV34O { return ridicaPanaLaO(doc, SCHEMA_V34_O) as DocV34O; }
export function usaCurentaV34O(doc: unknown): 'migrari' | 'usa' { return usaCurentaPanaLaO(doc, SCHEMA_V34_O); }
export function migreazaV1V34O(v1: DocV1O): DocV34O { return ridicaPanaLaO(v1, SCHEMA_V34_O) as DocV34O; }
export function migreazaV33V34O(v33: DocV33O): DocV34O { return ridicaPanaLaO(v33, SCHEMA_V34_O) as DocV34O; }

// ---------------------------------------------------------------------------------------------------------------
// v35 (ADR 0306 §2, „Documentul (v35)” și precizarea din 29.11): încrucișările împletite. Scris din ADR:
// - `incrucisari` e un câmp opțional al operației, pe orice fel, un obiect: `joc` (cerut) un număr finit în [0, 50] mm;
//   `lungimeRampa` (cerut) un număr finit în (0, 10 000] mm; `forma` opțional, liniar sau lin; `inversate` opțional, o listă de
//   cel mult 10 000 de puncte { x, y } finite (alte chei rămân, și pe puncte); alte chei rămân;
// - orice altceva e refuzat la ușă; lipsa câmpului înseamnă căile tăiate una peste alta, ca până atunci;
// - potrivirea cu operația (doar profilul pe linie) și refuzurile geometrice le judecă lucrarea (se deschide, nu se taie);
// - migrarea v34 → v35 schimbă doar numărul; un v34 care are deja `incrucisari` pe o operație e o ciocnire (`CAMPURI_NOI_O[35]`).

/** ADR 0306 §2 (v35): jocul, cel mult atât (mm; 0 e voie). */
export const JOC_INCRUCISARI_MAXIM_O = 50;
/** ADR 0306 §2 (v35): lungimea rampei înapoi, cel mult atât (mm; plafonul laturii). */
export const LUNGIME_RAMPA_INCRUCISARI_MAXIMA_O = 10_000;
/** ADR 0306 §2 (v35): inversările, cel mult atâtea puncte. */
export const INVERSATE_MAXIME_O = 10_000;
export const SCHEMA_V35_O = 35;
/** v35 (ADR 0306 §2): ca v34; o operație poate avea `incrucisari`. */
export type DocV35O = Liber & { schema: 35; rev: number; piese: PiesaV22O[]; foi: FoaieO[] };

/** Problemele câmpului `incrucisari` (v35), cu calea de sub el (`.joc`, `.lungimeRampa`, `.forma`, `.inversate…`), sau ca întreg. */
export function problemeIncrucisariO(c: unknown): string[] {
  if (!esteObiect(c)) return [` = ${arata(c)} nu e un obiect { joc, lungimeRampa, forma?, inversate? }`];
  const rez: string[] = [];
  const joc = c['joc'];
  if (!are(c, 'joc') || typeof joc !== 'number' || !Number.isFinite(joc) || joc < 0 || joc > JOC_INCRUCISARI_MAXIM_O) {
    rez.push(`.joc = ${are(c, 'joc') ? arata(joc) : '(lipsă)'} nu e un număr în [0, ${JOC_INCRUCISARI_MAXIM_O}]`);
  }
  if (!are(c, 'lungimeRampa') || !pozitivPana(c['lungimeRampa'], LUNGIME_RAMPA_INCRUCISARI_MAXIMA_O)) {
    rez.push(`.lungimeRampa = ${are(c, 'lungimeRampa') ? arata(c['lungimeRampa']) : '(lipsă)'} nu e în (0, ${LUNGIME_RAMPA_INCRUCISARI_MAXIMA_O}]`);
  }
  if (are(c, 'forma') && !FORME_RAMPA_O.includes(c['forma'] as string)) rez.push(`.forma = ${arata(c['forma'])} nu e ${FORME_RAMPA_O.join(' / ')}`);
  if (are(c, 'inversate')) {
    const l = c['inversate'];
    if (!Array.isArray(l)) rez.push(`.inversate = ${arata(l)} nu e o listă de puncte`);
    else if (l.length > INVERSATE_MAXIME_O) rez.push(`.inversate are ${l.length} puncte, peste ${INVERSATE_MAXIME_O}`);
    else {
      l.forEach((q, k) => {
        const fin = (v: unknown): boolean => typeof v === 'number' && Number.isFinite(v);
        if (!esteObiect(q) || !fin(q['x']) || !fin(q['y'])) rez.push(`.inversate[${k}] = ${arata(q)} nu e un punct { x, y } finit`);
      });
    }
  }
  return rez;
}

export function verificaV35(doc: unknown): string[] { return verificaVnO(doc, SCHEMA_V35_O); }
export function verificaPanaLaV35O(doc: unknown): string[] { return verificaPanaLaO(doc, SCHEMA_V35_O); }
export function ridicaV35O(doc: unknown): DocV35O { return ridicaPanaLaO(doc, SCHEMA_V35_O) as DocV35O; }
export function usaCurentaV35O(doc: unknown): 'migrari' | 'usa' { return usaCurentaPanaLaO(doc, SCHEMA_V35_O); }
export function migreazaV1V35O(v1: DocV1O): DocV35O { return ridicaPanaLaO(v1, SCHEMA_V35_O) as DocV35O; }
export function migreazaV34V35O(v34: DocV34O): DocV35O { return ridicaPanaLaO(v34, SCHEMA_V35_O) as DocV35O; }

// ---------------------------------------------------------------------------------------------------------------
// v36 (ADR 0306 §3, „Documentul (v36)” și precizarea din 29.11): teșirea cu profil. Scris din ADR:
// - felul nou `tesire`, cu `tesire` și `pasLateral` cerute; `tesire` e un obiect cu `sectiune` cerută (alte chei rămân);
// - `sectiune`, după `fel`: `v` cu `unghi` finit în (0, 180); `rotund` cu `raza` finită în (0, 10 000] și `spre` convex sau
//   concav; `puncte` cu o listă de 2–200 de perechi [d, z] finite, de la [0, 0], cu d și z care nu scad (alte chei rămân);
// - forma lui `tesire` se judecă oriunde apare; potrivirea cu desenul (contururile închise, freza, fundul plat) e a lucrării;
// - migrarea v35 → v36 schimbă doar numărul; un v35 cu câmpul `tesire` e ciocnirea (`CAMPURI_NOI_O[36]`), iar felul `tesire`
//   îl refuză chiar contractul v35.

/** ADR 0306 §3 (v36): raza peretelui rotund, cel mult atât (mm; plafonul laturii). */
export const RAZA_SECTIUNE_MAXIMA_O = 10_000;
/** ADR 0306 §3 (v36): punctele secțiunii, între atâtea. */
export const PUNCTE_SECTIUNE_O = { min: 2, max: 200 } as const;
export const SCHEMA_V36_O = 36;
/** v36 (ADR 0306 §3): ca v35; o operație poate fi `tesire`. */
export type DocV36O = Liber & { schema: 36; rev: number; piese: PiesaV22O[]; foi: FoaieO[] };

/** Problemele câmpului `tesire` (v36), cu calea de sub el (`.sectiune…`), sau ca întreg. */
export function problemeTesireO(t: unknown): string[] {
  if (!esteObiect(t)) return [` = ${arata(t)} nu e un obiect { sectiune }`];
  const s = t['sectiune'];
  if (!esteObiect(s)) return [`.sectiune = ${are(t, 'sectiune') ? arata(s) : '(lipsă)'} nu e un obiect { fel, … }`];
  const fin = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
  if (s['fel'] === 'v') {
    const u = s['unghi'];
    return fin(u) && u > 0 && u < 180 ? [] : [`.sectiune.unghi = ${are(s, 'unghi') ? arata(u) : '(lipsă)'} nu e în (0, 180)`];
  }
  if (s['fel'] === 'rotund') {
    const rez: string[] = [];
    if (!pozitivPana(s['raza'], RAZA_SECTIUNE_MAXIMA_O)) rez.push(`.sectiune.raza = ${are(s, 'raza') ? arata(s['raza']) : '(lipsă)'} nu e în (0, ${RAZA_SECTIUNE_MAXIMA_O}]`);
    if (s['spre'] !== 'convex' && s['spre'] !== 'concav') rez.push(`.sectiune.spre = ${are(s, 'spre') ? arata(s['spre']) : '(lipsă)'} nu e convex / concav`);
    return rez;
  }
  if (s['fel'] === 'puncte') {
    const l = s['puncte'];
    if (!Array.isArray(l)) return [`.sectiune.puncte = ${are(s, 'puncte') ? arata(l) : '(lipsă)'} nu e o listă de perechi [d, z]`];
    if (l.length < PUNCTE_SECTIUNE_O.min || l.length > PUNCTE_SECTIUNE_O.max) {
      return [`.sectiune.puncte are ${l.length} puncte, nu ${PUNCTE_SECTIUNE_O.min}–${PUNCTE_SECTIUNE_O.max}`];
    }
    const rez: string[] = [];
    l.forEach((q, k) => {
      if (!Array.isArray(q) || q.length !== 2 || !fin(q[0]) || !fin(q[1])) rez.push(`.sectiune.puncte[${k}] = ${arata(q)} nu e o pereche [d, z] finită`);
    });
    if (rez.length > 0) return rez;
    const p = l as [number, number][];
    if (p[0]![0] !== 0 || p[0]![1] !== 0) rez.push(`.sectiune.puncte[0] = ${arata(p[0])} nu e [0, 0]`);
    for (let k = 1; k < p.length; k++) {
      if (p[k]![0] < p[k - 1]![0]) rez.push(`.sectiune.puncte[${k}]: d scade (${p[k - 1]![0]} → ${p[k]![0]})`);
      if (p[k]![1] < p[k - 1]![1]) rez.push(`.sectiune.puncte[${k}]: z scade (${p[k - 1]![1]} → ${p[k]![1]})`);
    }
    return rez;
  }
  return [`.sectiune.fel = ${are(s, 'fel') ? arata(s['fel']) : '(lipsă)'} nu e v / rotund / puncte`];
}

export function verificaV36(doc: unknown): string[] { return verificaVnO(doc, SCHEMA_V36_O); }
export function verificaPanaLaV36O(doc: unknown): string[] { return verificaPanaLaO(doc, SCHEMA_V36_O); }
export function ridicaV36O(doc: unknown): DocV36O { return ridicaPanaLaO(doc, SCHEMA_V36_O) as DocV36O; }
export function usaCurentaV36O(doc: unknown): 'migrari' | 'usa' { return usaCurentaPanaLaO(doc, SCHEMA_V36_O); }
export function migreazaV1V36O(v1: DocV1O): DocV36O { return ridicaPanaLaO(v1, SCHEMA_V36_O) as DocV36O; }
export function migreazaV35V36O(v35: DocV35O): DocV36O { return ridicaPanaLaO(v35, SCHEMA_V36_O) as DocV36O; }

// ---------------------------------------------------------------------------------------------------------------
// v37 (ADR 0325 §1, „Implementarea 19.1↑c”): rețeta stratului din formă. Scris din ADR:
// - `reteta` opțional pe un strat de relief, judecat de `problemeRetetaO` (contractul de mai sus, la „Rețeta unui strat din
//   formă”); fără el, stratul e ca la v36;
// - migrarea v36 → v37 schimbă doar numărul; un v36 cu un strat care are deja `reteta` (un câmp necunoscut atunci) e ciocnirea
//   (`CAMPURI_NOI_O[37]`, pe strat).

export const SCHEMA_V37_O = 37;
/** v37 (ADR 0325 §1): ca v36; un strat de relief poate avea `reteta`. */
export type DocV37O = Liber & { schema: 37; rev: number; piese: PiesaV22O[]; foi: FoaieO[] };

export function verificaV37(doc: unknown): string[] { return verificaVnO(doc, SCHEMA_V37_O); }
export function verificaPanaLaV37O(doc: unknown): string[] { return verificaPanaLaO(doc, SCHEMA_V37_O); }
export function ridicaV37O(doc: unknown): DocV37O { return ridicaPanaLaO(doc, SCHEMA_V37_O) as DocV37O; }
export function usaCurentaV37O(doc: unknown): 'migrari' | 'usa' { return usaCurentaPanaLaO(doc, SCHEMA_V37_O); }
export function migreazaV1V37O(v1: DocV1O): DocV37O { return ridicaPanaLaO(v1, SCHEMA_V37_O) as DocV37O; }
export function migreazaV36V37O(v36: DocV36O): DocV37O { return ridicaPanaLaO(v36, SCHEMA_V37_O) as DocV37O; }

// ---------------------------------------------------------------------------------------------------------------
// v38 (ADR 0350 §1–§4, ADR 0351, „Implementarea 20.1↑c-5”): modelul 3D, o formă nouă a elementului. Scris din ADR-uri:
// - `{ tip: 'model', retea, fisier, triunghiuri, cutie, asezare, celula, marime }`: retea = amprenta rețelei canonice (64 de
//   cifre hexazecimale mici, ADR 0351 §1); fisier un text de 1 … 200 de caractere; triunghiuri un întreg în [1, 5 000 000]
//   (plafonul, ADR 0350 §2); cutie `{ min, max }`, câte trei numere finite, cu min ≤ max pe fiecare axă;
// - asezare (ADR 0351 §2), fiecare câmp opțional: unitate mm / inch / cm / m; fata sus / jos / fata / spate / stanga /
//   dreapta; tura 0 … 3; unghiuri trei numere finite în ±36 000; oglX, oglY boolean; scara trei numere finite în (0, 10 000];
// - celula ca a unui relief, în [0,001, 100] mm (ADR 0351 §3); marime trei numere finite în [0, 10 000] mm, cu
//   ⌈marime[0] / celula⌉ și ⌈marime[1] / celula⌉ cel mult 8192 (grila, ADR 0351 §3);
// - matricea compusă a elementului față de rădăcina piesei e o similitudine (celula rămâne pătrată, ca la relief);
// - nicio operație nu referă un model (finisarea și degroșarea lui vin cu felia 20.1↑d);
// - câmpurile necunoscute ale formei, ale cutiei și ale așezării se păstrează;
// - migrarea v37 → v38 schimbă doar numărul; un v37 cu forma `model` e refuzat de forma lui.

export const SCHEMA_V38_O = 38;
/** v38 (ADR 0350 §1): ca v37; un element poate avea forma `model` (judecată de `problemeModeleO`). */
export type DocV38O = Liber & { schema: 38; rev: number; piese: PiesaV22O[]; foi: FoaieO[] };
export const PLAFOANE_MODEL_O = {
  triunghiuri: 5_000_000, numeFisier: 200, unghi: 36_000, scara: 10_000, celulaMin: 0.001, celulaMax: 100, marime: 10_000, grila: 8192,
} as const;
export const UNITATI_MODEL_O = ['mm', 'inch', 'cm', 'm'] as const;
export const FETE_MODEL_O = ['sus', 'jos', 'fata', 'spate', 'stanga', 'dreapta'] as const;

/** Elementele cu forma `model` ale arborelui (în preordine), cu calea și matricea compusă față de rădăcina piesei. */
function modeleArbore(radacina: unknown, cale: string): Array<{ readonly nod: Liber; readonly cale: string; readonly m: MatriceO | null }> {
  const rez: Array<{ readonly nod: Liber; readonly cale: string; readonly m: MatriceO | null }> = [];
  const stiva: Array<{ readonly n: unknown; readonly cale: string; readonly sus: MatriceO | null }> = [{ n: radacina, cale, sus: IDENTITATE_O }];
  while (stiva.length > 0) {
    const x = stiva.pop();
    if (!x || !esteObiect(x.n)) continue;
    const mm = x.n['matrice'];
    const m = x.sus && esteObiect(mm) && ['a', 'b', 'c', 'd', 'e', 'f'].every((k) => typeof mm[k] === 'number')
      ? compuneO(x.sus, mm as unknown as MatriceO) : null;
    if (x.n['tip'] === 'element' && esteObiect(x.n['forma']) && x.n['forma']['tip'] === 'model') rez.push({ nod: x.n, cale: x.cale, m });
    const copii = x.n['copii'];
    if (x.n['tip'] === 'grup' && Array.isArray(copii)) {
      for (let k = copii.length - 1; k >= 0; k--) stiva.push({ n: copii[k], cale: `${x.cale}.copii[${k}]`, sus: m });
    }
  }
  return rez;
}

/** Pune în locul fiecărui model un dreptunghi neutru (1 × 1), pe copia dată (pentru contractul v10 al arborelui). */
function inlocuiesteModele(doc: Liber): void {
  const piese = doc['piese'];
  if (!Array.isArray(piese)) return;
  piese.forEach((p: unknown, i) => {
    if (!esteObiect(p)) return;
    for (const { nod } of modeleArbore(p['radacina'], `piese[${i}].radacina`)) nod['forma'] = { tip: 'dreptunghi', latime: 1, inaltime: 1, razaColt: 0 };
  });
}

/** Motivele unei forme `model` (fără prefix: calea o pune cine cheamă); lista goală = bună. */
export function problemeFormaModelO(f: Liber, versiune: number = SCHEMA_V38_O): string[] {
  const P = PLAFOANE_MODEL_O, rez: string[] = [];
  const finitO = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
  const tripla = (v: unknown, bun: (x: unknown) => boolean): boolean => Array.isArray(v) && v.length === 3 && v.every(bun);
  const camp = (k: string): string => (are(f, k) ? arata(f[k]) : '(lipsă)');
  if (typeof f['retea'] !== 'string' || !AMPRENTA_O.test(f['retea'])) rez.push(`.retea = ${camp('retea')} nu e o amprentă SHA-256 (64 de cifre hexazecimale mici)`);
  if (typeof f['fisier'] !== 'string' || f['fisier'].length < 1 || f['fisier'].length > P.numeFisier) rez.push(`.fisier = ${camp('fisier')} nu e un text de 1 … ${P.numeFisier} caractere`);
  const t = f['triunghiuri'];
  if (!(Number.isInteger(t) && (t as number) >= 1 && (t as number) <= P.triunghiuri)) rez.push(`.triunghiuri = ${camp('triunghiuri')} nu e un întreg în [1, ${P.triunghiuri}]`);
  const c = f['cutie'];
  if (!esteObiect(c) || !tripla(c['min'], finitO) || !tripla(c['max'], finitO)) rez.push(`.cutie = ${camp('cutie')} nu are min și max, câte trei numere finite`);
  else if (![0, 1, 2].every((k) => (c['min'] as number[])[k]! <= (c['max'] as number[])[k]!)) rez.push(`.cutie: min trece de max pe o axă`);
  const a = f['asezare'];
  if (!esteObiect(a)) rez.push(`.asezare = ${camp('asezare')} nu e un obiect`);
  else {
    if (are(a, 'unitate') && !(UNITATI_MODEL_O as readonly unknown[]).includes(a['unitate'])) rez.push(`.asezare.unitate = ${arata(a['unitate'])} nu e ${UNITATI_MODEL_O.join(' / ')}`);
    if (are(a, 'fata') && !(FETE_MODEL_O as readonly unknown[]).includes(a['fata'])) rez.push(`.asezare.fata = ${arata(a['fata'])} nu e ${FETE_MODEL_O.join(' / ')}`);
    if (are(a, 'tura') && ![0, 1, 2, 3].includes(a['tura'] as number)) rez.push(`.asezare.tura = ${arata(a['tura'])} nu e 0 … 3`);
    if (are(a, 'unghiuri') && !tripla(a['unghiuri'], (g) => finitO(g) && Math.abs(g) <= P.unghi)) rez.push(`.asezare.unghiuri = ${arata(a['unghiuri'])} nu sunt trei numere finite în ±${P.unghi}`);
    for (const k of ['oglX', 'oglY']) if (are(a, k) && typeof a[k] !== 'boolean') rez.push(`.asezare.${k} = ${arata(a[k])} nu e boolean`);
    if (are(a, 'scara') && !tripla(a['scara'], (x) => finitO(x) && x > 0 && x <= P.scara)) rez.push(`.asezare.scara = ${arata(a['scara'])} nu sunt trei numere finite în (0, ${P.scara}]`);
  }
  const cel = f['celula'];
  const celBuna = finitO(cel) && cel >= P.celulaMin && cel <= P.celulaMax;
  if (!celBuna) rez.push(`.celula = ${camp('celula')} nu e în [${P.celulaMin}, ${P.celulaMax}] mm`);
  const mr = f['marime'];
  if (!tripla(mr, (x) => finitO(x) && x >= 0 && x <= P.marime)) rez.push(`.marime = ${camp('marime')} nu sunt trei numere finite în [0, ${P.marime}] mm`);
  else if (celBuna && (Math.ceil((mr as number[])[0]! / (cel as number)) > P.grila || Math.ceil((mr as number[])[1]! / (cel as number)) > P.grila)) rez.push(`: grila trece de ${P.grila} de celule pe o latură`);
  if (versiune >= SCHEMA_V43_O && are(f, 'felie')) rez.push(...problemeFelieO(f['felie']));
  return rez;
}

/**
 * Încălcările v38 ale modelelor unui document (categoria `model`); goală = bune. De la v40 (ADR 0350 §4), finisarea și
 * degroșarea pot referi un model; orice altă operație, nu.
 */
export function problemeModeleO(doc: Liber, versiune: number = SCHEMA_V38_O): string[] {
  const rez: string[] = [];
  const piese = doc['piese'];
  if (!Array.isArray(piese)) return rez;
  piese.forEach((p: unknown, i) => {
    if (!esteObiect(p)) return;
    const ids = new Set<unknown>();
    for (const { nod, cale, m } of modeleArbore(p['radacina'], `piese[${i}].radacina`)) {
      ids.add(nod['id']);
      for (const x of problemeFormaModelO(nod['forma'] as Liber, versiune)) rez.push(`[model] ${cale}.forma${x}`);
      if (m && inMarginiO(m) && !esteSimilitudineO(m)) rez.push(`[model] ${cale}: matricea compusă nu e o similitudine (celula ar ieși dreptunghi): ${JSON.stringify(m)}`);
    }
    const ops = p['operatii'];
    if (!Array.isArray(ops)) return;
    ops.forEach((o: unknown, k) => {
      if (!esteObiect(o) || !Array.isArray(o['noduri'])) return;
      if (versiune >= SCHEMA_V40_O && (o['tip'] === 'finisare' || o['tip'] === 'degrosare')) return;
      // v48 (ADR 0352): și decuparea 3D, un profil pe dinafară.
      if (versiune >= SCHEMA_V48_O && o['tip'] === 'profil' && o['latura'] === 'exterior') return;
      for (const n of o['noduri'] as unknown[]) {
        if (!ids.has(n)) continue;
        rez.push(versiune >= SCHEMA_V48_O
          ? `[model] piese[${i}].operatii[${k}].noduri: ${arata(n)} e un model 3D (doar finisarea, degroșarea și decuparea 3D, un profil pe dinafară, taie un model)`
          : versiune >= SCHEMA_V40_O
          ? `[model] piese[${i}].operatii[${k}].noduri: ${arata(n)} e un model 3D (doar finisarea și degroșarea taie un model)`
          : `[model] piese[${i}].operatii[${k}].noduri: ${arata(n)} e un model 3D (nicio operație nu taie încă un model)`);
      }
    });
  });
  return rez;
}

export function verificaV38(doc: unknown): string[] { return verificaVnO(doc, SCHEMA_V38_O); }
export function verificaPanaLaV38O(doc: unknown): string[] { return verificaPanaLaO(doc, SCHEMA_V38_O); }
export function ridicaV38O(doc: unknown): DocV38O { return ridicaPanaLaO(doc, SCHEMA_V38_O) as DocV38O; }
export function usaCurentaV38O(doc: unknown): 'migrari' | 'usa' { return usaCurentaPanaLaO(doc, SCHEMA_V38_O); }
export function migreazaV1V38O(v1: DocV1O): DocV38O { return ridicaPanaLaO(v1, SCHEMA_V38_O) as DocV38O; }
export function migreazaV37V38O(v37: DocV37O): DocV38O { return ridicaPanaLaO(v37, SCHEMA_V38_O) as DocV38O; }

// ---------------------------------------------------------------------------------------------------------------
// v39 (ADR 0306 §4, „Documentul (v39)”): perna (Raised Round), câmpul `perna` al operației. Scris din ADR:
// - `perna` e un câmp opțional al operației, pe orice fel, un obiect: `sens` (cerut) `ridicat` sau `adancit`; `inaltime`
//   (cerută) `latime` (scalată pe lățimea locală) sau `distanta` (din distanța la contur); `margine` opțională, un număr finit în
//   (0, 10 000] mm (lățimea benzii coborâte a pernei ridicate); alte chei rămân;
// - orice altceva e refuzat la ușă; lipsa câmpului înseamnă teșirea de până atunci;
// - potrivirea cu operația (doar pe o teșire), marginea cerută la perna ridicată și marginea față de diametrul frezei le judecă
//   lucrarea (se deschide, nu se taie);
// - migrarea v38 → v39 schimbă doar numărul; un v38 care are deja `perna` pe o operație e o ciocnire (`CAMPURI_NOI_O[39]`).

/** ADR 0306 §4 (v39): marginea benzii, cel mult atât (mm; plafonul laturii). */
export const MARGINE_PERNA_MAXIMA_O = 10_000;
export const SENSURI_PERNA_O = ['ridicat', 'adancit'] as const;
export const INALTIMI_PERNA_O = ['latime', 'distanta'] as const;
export const SCHEMA_V39_O = 39;
/** v39 (ADR 0306 §4): ca v38; o operație poate avea `perna`. */
export type DocV39O = Liber & { schema: 39; rev: number; piese: PiesaV22O[]; foi: FoaieO[] };

/** Problemele câmpului `perna` (v39), cu calea de sub el (`.sens`, `.inaltime`, `.margine`), sau ca întreg. */
export function problemePernaO(c: unknown): string[] {
  if (!esteObiect(c)) return [` = ${arata(c)} nu e un obiect { sens, inaltime, margine? }`];
  const rez: string[] = [];
  if (!(SENSURI_PERNA_O as readonly unknown[]).includes(c['sens'])) {
    rez.push(`.sens = ${are(c, 'sens') ? arata(c['sens']) : '(lipsă)'} nu e ${SENSURI_PERNA_O.join(' / ')}`);
  }
  if (!(INALTIMI_PERNA_O as readonly unknown[]).includes(c['inaltime'])) {
    rez.push(`.inaltime = ${are(c, 'inaltime') ? arata(c['inaltime']) : '(lipsă)'} nu e ${INALTIMI_PERNA_O.join(' / ')}`);
  }
  if (are(c, 'margine') && !pozitivPana(c['margine'], MARGINE_PERNA_MAXIMA_O)) {
    rez.push(`.margine = ${arata(c['margine'])} nu e în (0, ${MARGINE_PERNA_MAXIMA_O}]`);
  }
  return rez;
}

export function verificaV39(doc: unknown): string[] { return verificaVnO(doc, SCHEMA_V39_O); }
export function verificaPanaLaV39O(doc: unknown): string[] { return verificaPanaLaO(doc, SCHEMA_V39_O); }
export function ridicaV39O(doc: unknown): DocV39O { return ridicaPanaLaO(doc, SCHEMA_V39_O) as DocV39O; }
export function usaCurentaV39O(doc: unknown): 'migrari' | 'usa' { return usaCurentaPanaLaO(doc, SCHEMA_V39_O); }
export function migreazaV1V39O(v1: DocV1O): DocV39O { return ridicaPanaLaO(v1, SCHEMA_V39_O) as DocV39O; }
export function migreazaV38V39O(v38: DocV38O): DocV39O { return ridicaPanaLaO(v38, SCHEMA_V39_O) as DocV39O; }

// ---------------------------------------------------------------------------------------------------------------
// v40 (ADR 0350 §4, „Documentul (v40)”, felia 20.1↑d): finisarea și degroșarea pe un model 3D. Scris din ADR:
// - o finisare sau o degroșare poate referi, pe lângă reliefuri, elemente de forma `model` (și amândouă în aceeași operație);
// - orice altă operație care referă un model e refuzată (`[model]`, „doar finisarea și degroșarea taie un model”);
// - niciun câmp nou: valorile finisării și ale degroșării sunt cele de la v29 și v30;
// - migrarea v39 → v40 schimbă doar numărul; un v39 cu o operație pe un model nu e un v39 valid (îl refuză regula v38 a
//   modelelor, „nicio operație nu taie încă un model”), deci nu urcă.

export const SCHEMA_V40_O = 40;
/** v40 (ADR 0350 §4): ca v39; finisarea și degroșarea pot referi un model 3D. */
export type DocV40O = Liber & { schema: 40; rev: number; piese: PiesaV22O[]; foi: FoaieO[] };

export function verificaV40(doc: unknown): string[] { return verificaVnO(doc, SCHEMA_V40_O); }
export function verificaPanaLaV40O(doc: unknown): string[] { return verificaPanaLaO(doc, SCHEMA_V40_O); }
export function ridicaV40O(doc: unknown): DocV40O { return ridicaPanaLaO(doc, SCHEMA_V40_O) as DocV40O; }
export function usaCurentaV40O(doc: unknown): 'migrari' | 'usa' { return usaCurentaPanaLaO(doc, SCHEMA_V40_O); }
export function migreazaV1V40O(v1: DocV1O): DocV40O { return ridicaPanaLaO(v1, SCHEMA_V40_O) as DocV40O; }
export function migreazaV39V40O(v39: DocV39O): DocV40O { return ridicaPanaLaO(v39, SCHEMA_V40_O) as DocV40O; }

// ---------------------------------------------------------------------------------------------------------------
// v41 (ADR 0307, „Documentul (v41)”, felia 17.A↑b): textura din freză. Scris din ADR:
// - felul nou `textura`, cu `textura` și `pasLateral` (distanța dintre rânduri) cerute;
// - `textura` e un obiect (alte chei rămân) cu: `unghi` finit în [−360, 360]; `lungimeMin` și `lungimeMax` în (0, 10 000];
//   `suprapunere` finită în [0, 10 000]; `adancimeMin` în (0, 1 000]; `samanta` un întreg în [0, 2³² − 1]; `forma` arc / v;
//   `margine` inauntru / centru;
// - forma lui `textura` se judecă oriunde apare; potrivirea valorilor între ele (minima sub maxima, suprapunerea sub lungimea
//   minimă, adâncimea minimă sub adâncime, adâncimea cel mult pasul) și cu freza e a lucrării;
// - migrarea v40 → v41 schimbă doar numărul; un v40 cu câmpul `textura` e ciocnirea (`CAMPURI_NOI_O[41]`), iar felul `textura`
//   îl refuză chiar contractul v40.

export const SCHEMA_V41_O = 41;
/** ADR 0307 (v41): marginile valorilor texturii. */
export const TEXTURA_O = { unghi: 360, lungime: 10_000, suprapunere: 10_000, adancime: 1_000, samanta: 2 ** 32 - 1 } as const;
export const FORME_TEXTURA_O = ['arc', 'v'] as const;
export const MARGINI_TEXTURA_O = ['inauntru', 'centru'] as const;
/** v41 (ADR 0307): ca v40; o operație poate fi `textura`. */
export type DocV41O = Liber & { schema: 41; rev: number; piese: PiesaV22O[]; foi: FoaieO[] };

/** Problemele câmpului `textura` (v41), cu calea de sub el (`.unghi`…), sau ca întreg. */
export function problemeTexturaO(t: unknown): string[] {
  if (!esteObiect(t)) return [` = ${arata(t)} nu e un obiect { unghi, lungimeMin, lungimeMax, suprapunere, adancimeMin, samanta, forma, margine }`];
  const rez: string[] = [];
  const fin = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
  const ce = (k: string): string => (are(t, k) ? arata(t[k]) : '(lipsă)');
  const u = t['unghi'];
  if (!fin(u) || u < -TEXTURA_O.unghi || u > TEXTURA_O.unghi) rez.push(`.unghi = ${ce('unghi')} nu e în [−${TEXTURA_O.unghi}, ${TEXTURA_O.unghi}]`);
  for (const k of ['lungimeMin', 'lungimeMax'] as const) {
    if (!pozitivPana(t[k], TEXTURA_O.lungime)) rez.push(`.${k} = ${ce(k)} nu e în (0, ${TEXTURA_O.lungime}]`);
  }
  const s = t['suprapunere'];
  if (!fin(s) || s < 0 || s > TEXTURA_O.suprapunere) rez.push(`.suprapunere = ${ce('suprapunere')} nu e în [0, ${TEXTURA_O.suprapunere}]`);
  if (!pozitivPana(t['adancimeMin'], TEXTURA_O.adancime)) rez.push(`.adancimeMin = ${ce('adancimeMin')} nu e în (0, ${TEXTURA_O.adancime}]`);
  const sa = t['samanta'];
  if (!(typeof sa === 'number' && Number.isInteger(sa) && sa >= 0 && sa <= TEXTURA_O.samanta)) {
    rez.push(`.samanta = ${ce('samanta')} nu e un întreg în [0, ${TEXTURA_O.samanta}]`);
  }
  if (!(FORME_TEXTURA_O as readonly unknown[]).includes(t['forma'])) rez.push(`.forma = ${ce('forma')} nu e ${FORME_TEXTURA_O.join(' / ')}`);
  if (!(MARGINI_TEXTURA_O as readonly unknown[]).includes(t['margine'])) rez.push(`.margine = ${ce('margine')} nu e ${MARGINI_TEXTURA_O.join(' / ')}`);
  return rez;
}

export function verificaV41(doc: unknown): string[] { return verificaVnO(doc, SCHEMA_V41_O); }
export function verificaPanaLaV41O(doc: unknown): string[] { return verificaPanaLaO(doc, SCHEMA_V41_O); }
export function ridicaV41O(doc: unknown): DocV41O { return ridicaPanaLaO(doc, SCHEMA_V41_O) as DocV41O; }
export function usaCurentaV41O(doc: unknown): 'migrari' | 'usa' { return usaCurentaPanaLaO(doc, SCHEMA_V41_O); }
export function migreazaV1V41O(v1: DocV1O): DocV41O { return ridicaPanaLaO(v1, SCHEMA_V41_O) as DocV41O; }
export function migreazaV40V41O(v40: DocV40O): DocV41O { return ridicaPanaLaO(v40, SCHEMA_V41_O) as DocV41O; }

// ---------------------------------------------------------------------------------------------------------------
// v42 (ADR 0392 §1, felia 21.A↑b): lungimea liberă și coada frezei, pentru coliziunea cu mandrina. Scris din ADR:
// - pe orice freză a unei operații (căile din `FREZE_OPERATIE_O`), două câmpuri opționale: `lungimeLibera` în (0, 1 000] și
//   `coada` în (0, 100]; ușa judecă doar marginile, potrivirea lor (față de tăiș, față de freză) e a judecății de la export;
// - migrarea v41 → v42 schimbă doar numărul; un v41 care are deja unul din câmpuri pe o freză e ciocnirea (`CAMPURI_NOI_O[42]`);
//   în afara unei freze (pe operație) sunt câmpuri necunoscute.

export const SCHEMA_V42_O = 42;
/** ADR 0392 §1 (v42): marginile lungimii libere (ca adâncimea unei operații) și ale diametrului cozii (ca al frezei). */
export const FREZA_V42_O = { lungimeLibera: 1_000, coada: 100 } as const;
/** v42 (ADR 0392 §1): ca v41; frezele operațiilor pot avea `lungimeLibera` și `coada`. */
export type DocV42O = Liber & { schema: 42; rev: number; piese: PiesaV22O[]; foi: FoaieO[] };

/** ADR 0392 §1 (v42): lungimea liberă și coada unei freze, ca listă de motive (goală = bune). */
export function problemeFrezaV42O(s: Liber): string[] {
  const rez: string[] = [];
  for (const k of ['lungimeLibera', 'coada'] as const) {
    if (are(s, k) && !pozitivPana(s[k], FREZA_V42_O[k])) rez.push(`.${k} = ${arata(s[k])} nu e în (0, ${FREZA_V42_O[k]}]`);
  }
  return rez;
}

export function verificaV42(doc: unknown): string[] { return verificaVnO(doc, SCHEMA_V42_O); }
export function verificaPanaLaV42O(doc: unknown): string[] { return verificaPanaLaO(doc, SCHEMA_V42_O); }
export function ridicaV42O(doc: unknown): DocV42O { return ridicaPanaLaO(doc, SCHEMA_V42_O) as DocV42O; }
export function usaCurentaV42O(doc: unknown): 'migrari' | 'usa' { return usaCurentaPanaLaO(doc, SCHEMA_V42_O); }
export function migreazaV1V42O(v1: DocV1O): DocV42O { return ridicaPanaLaO(v1, SCHEMA_V42_O) as DocV42O; }
export function migreazaV41V42O(v41: DocV41O): DocV42O { return ridicaPanaLaO(v41, SCHEMA_V42_O) as DocV42O; }

// ---------------------------------------------------------------------------------------------------------------
// v43 (ADR 0394 §2, felia 21.C↑b): felia unui relief sau a unui model 3D. Scris din ADR:
// - `felie` e un câmp opțional al formei `relief` și al formei `model`, un obiect `{ jos, sus }`: fereastra pe Z a câmpului (mm ai
//   elementului, de la baza lui), cu `jos` finit în [0, 10 000], `sus` finit în (0, 10 000] și jos < sus; alte chei rămân;
// - lipsa câmpului înseamnă câmpul întreg (ca până la v43); orice altceva e refuzat la ușă (categoria formei: `relief`, `model`);
// - migrarea v42 → v43 schimbă doar numărul; un v42 care are deja `felie` pe forma unui relief sau a unui model e ciocnirea
//   (`CAMPURI_NOI_O[43]`); pe altă formă sau pe operație e un câmp necunoscut.

export const SCHEMA_V43_O = 43;
/** ADR 0394 §2 (v43): marginile ferestrei (mm; plafonul laturii). */
export const FELIE_MAXIMA_O = 10_000;
/** v43 (ADR 0394 §2): ca v42; forma unui relief sau a unui model 3D poate avea `felie`. */
export type DocV43O = Liber & { schema: 43; rev: number; piese: PiesaV22O[]; foi: FoaieO[] };

/** ADR 0394 §2 (v43): felia formei, ca listă de motive (cu prefixul `.felie`; goală = bună). */
export function problemeFelieO(f: unknown): string[] {
  if (!esteObiect(f)) return [`.felie = ${arata(f)} nu e un obiect { jos, sus }`];
  const rez: string[] = [];
  const jos = f['jos'], sus = f['sus'];
  const josBun = typeof jos === 'number' && Number.isFinite(jos) && jos >= 0 && jos <= FELIE_MAXIMA_O;
  const susBun = typeof sus === 'number' && Number.isFinite(sus) && sus > 0 && sus <= FELIE_MAXIMA_O;
  if (!josBun) rez.push(`.felie.jos = ${are(f, 'jos') ? arata(jos) : '(lipsă)'} nu e în [0, ${FELIE_MAXIMA_O}] mm`);
  if (!susBun) rez.push(`.felie.sus = ${are(f, 'sus') ? arata(sus) : '(lipsă)'} nu e în (0, ${FELIE_MAXIMA_O}] mm`);
  if (josBun && susBun && !(jos < sus)) rez.push(`.felie: jos = ${arata(jos)} nu e sub sus = ${arata(sus)}`);
  return rez;
}

export function verificaV43(doc: unknown): string[] { return verificaVnO(doc, SCHEMA_V43_O); }
export function verificaPanaLaV43O(doc: unknown): string[] { return verificaPanaLaO(doc, SCHEMA_V43_O); }
export function ridicaV43O(doc: unknown): DocV43O { return ridicaPanaLaO(doc, SCHEMA_V43_O) as DocV43O; }
export function usaCurentaV43O(doc: unknown): 'migrari' | 'usa' { return usaCurentaPanaLaO(doc, SCHEMA_V43_O); }
export function migreazaV1V43O(v1: DocV1O): DocV43O { return ridicaPanaLaO(v1, SCHEMA_V43_O) as DocV43O; }
export function migreazaV42V43O(v42: DocV42O): DocV43O { return ridicaPanaLaO(v42, SCHEMA_V43_O) as DocV43O; }

// ---------------------------------------------------------------------------------------------------------------
// v44 (ADR 0350, „Forma în document (20.1↑f-3)”): zona finisării și degroșării. Scris din ADR:
// - `zona` opțional, pe orice operație (alt fel decât finisarea și degroșarea îl refuză lucrarea): `fel` cerut, `dreptunghi`
//   (cu `x`, `y` în [−10 000, 10 000], `w`, `h` în (0, 10 000] cerute și `unghi` opțional în [0, 360)), `vectori` (cu `noduri`
//   cerute, 1–1 000 de id-uri), `contur` (cu `distanta` cerută, în [0, 1 000]); `margine` opțional `centru` / `trece`; `inJur`
//   opțional `nivel` / `fata`, iar `nivel` (în (0, 1 000]) vine doar cu `inJur: 'nivel'` și invers;
// - migrarea v43 → v44 schimbă doar numărul; un v43 care are deja `zona` pe o operație e ciocnirea (`CAMPURI_NOI_O[44]`).

export const SCHEMA_V44_O = 44;
/** ADR 0350 (v44): marginile zonei. */
export const ZONA_V44_O = { latura: 10_000, noduri: 1_000, distanta: 1_000, nivel: 1_000 } as const;
/** v44 (ADR 0350): ca v43; operațiile pot avea `zona`. */
export type DocV44O = Liber & { schema: 44; rev: number; piese: PiesaV22O[]; foi: FoaieO[] };

/** ADR 0350 (v44): zona unei operații, ca listă de motive (goală = bună). */
export function problemeZonaV44O(z: unknown): string[] {
  if (!esteObiect(z)) return [` = ${arata(z)} nu e un obiect { fel, … }`];
  const rez: string[] = [], L = ZONA_V44_O;
  const fel = z['fel'];
  if (fel !== 'dreptunghi' && fel !== 'vectori' && fel !== 'contur') rez.push(`.fel = ${are(z, 'fel') ? arata(fel) : '(lipsă)'} nu e dreptunghi / vectori / contur`);
  const numarIn = (k: string, lo: number, hi: number, deschisJos: boolean, cerut: boolean): void => {
    if (!are(z, k)) { if (cerut) rez.push(`.${k} lipsește: e cerut pe zona ${String(fel)}`); return; }
    const x = z[k];
    const bun = typeof x === 'number' && Number.isFinite(x) && (deschisJos ? x > lo : x >= lo) && x <= hi;
    if (!bun) rez.push(`.${k} = ${arata(x)} nu e în ${deschisJos ? '(' : '['}${lo}, ${hi}]`);
  };
  numarIn('x', -L.latura, L.latura, false, fel === 'dreptunghi');
  numarIn('y', -L.latura, L.latura, false, fel === 'dreptunghi');
  numarIn('w', 0, L.latura, true, fel === 'dreptunghi');
  numarIn('h', 0, L.latura, true, fel === 'dreptunghi');
  if (are(z, 'unghi')) {
    const u = z['unghi'];
    if (!(typeof u === 'number' && Number.isFinite(u) && u >= 0 && u < 360)) rez.push(`.unghi = ${arata(u)} nu e în [0, 360)`);
  }
  if (are(z, 'noduri') || fel === 'vectori') {
    const n = z['noduri'];
    if (!are(z, 'noduri')) rez.push('.noduri lipsește: e cerut pe zona vectori');
    else if (!Array.isArray(n) || n.length < 1 || n.length > L.noduri) rez.push(`.noduri = ${arata(n)} nu e o listă de 1–${L.noduri} id-uri`);
    else n.forEach((id, k) => {
      if (typeof id !== 'string' || id.length < 1 || id.length > PLAFOANE_O.idLungime || !ID_O.test(id)) rez.push(`.noduri[${k}] = ${arata(id)} nu e un id`);
    });
  }
  numarIn('distanta', 0, L.distanta, false, fel === 'contur');
  if (are(z, 'margine') && z['margine'] !== 'centru' && z['margine'] !== 'trece') rez.push(`.margine = ${arata(z['margine'])} nu e centru / trece`);
  if (are(z, 'inJur') && z['inJur'] !== 'nivel' && z['inJur'] !== 'fata') rez.push(`.inJur = ${arata(z['inJur'])} nu e nivel / fata`);
  numarIn('nivel', 0, L.nivel, true, false);
  if ((z['inJur'] === 'nivel') !== are(z, 'nivel')) rez.push('.nivel vine doar cu inJur: nivel, și invers');
  return rez;
}

export function verificaV44(doc: unknown): string[] { return verificaVnO(doc, SCHEMA_V44_O); }
export function verificaPanaLaV44O(doc: unknown): string[] { return verificaPanaLaO(doc, SCHEMA_V44_O); }
export function ridicaV44O(doc: unknown): DocV44O { return ridicaPanaLaO(doc, SCHEMA_V44_O) as DocV44O; }
export function usaCurentaV44O(doc: unknown): 'migrari' | 'usa' { return usaCurentaPanaLaO(doc, SCHEMA_V44_O); }
export function migreazaV1V44O(v1: DocV1O): DocV44O { return ridicaPanaLaO(v1, SCHEMA_V44_O) as DocV44O; }
export function migreazaV43V44O(v43: DocV43O): DocV44O { return ridicaPanaLaO(v43, SCHEMA_V44_O) as DocV44O; }

// ---------------------------------------------------------------------------------------------------------------
// v45 (ADR 0327, felia 19.1↑l): podeaua reliefului la planul zero. Scris din ADR:
// - în `finisare` și în `degrosare`, câmpul opțional `podea`, doar `'plan-zero'`: podeaua operației e planul zero (cel mai
//   adânc punct al reliefurilor ei, cel mult adâncimea scrisă), nu adâncimea scrisă; lipsa lui = adâncimea scrisă, ca înainte;
// - ușa judecă doar valoarea; degroșarea și finisarea aceluiași relief cu podele diferite le refuză lucrarea;
// - migrarea v44 → v45 schimbă doar numărul; un v44 care are deja `podea` într-unul din câmpuri e ciocnirea (`CAMPURI_NOI_O[45]`).

export const SCHEMA_V45_O = 45;
/** ADR 0327 (v45): singura valoare a lui `podea`. */
export const PODEA_PLAN_ZERO_O = 'plan-zero';
/** v45 (ADR 0327): ca v44; finisarea și degroșarea pot avea `podea: 'plan-zero'`. */
export type DocV45O = Liber & { schema: 45; rev: number; piese: PiesaV22O[]; foi: FoaieO[] };

export function verificaV45(doc: unknown): string[] { return verificaVnO(doc, SCHEMA_V45_O); }
export function verificaPanaLaV45O(doc: unknown): string[] { return verificaPanaLaO(doc, SCHEMA_V45_O); }
export function ridicaV45O(doc: unknown): DocV45O { return ridicaPanaLaO(doc, SCHEMA_V45_O) as DocV45O; }
export function usaCurentaV45O(doc: unknown): 'migrari' | 'usa' { return usaCurentaPanaLaO(doc, SCHEMA_V45_O); }
export function migreazaV1V45O(v1: DocV1O): DocV45O { return ridicaPanaLaO(v1, SCHEMA_V45_O) as DocV45O; }
export function migreazaV44V45O(v44: DocV44O): DocV45O { return ridicaPanaLaO(v44, SCHEMA_V45_O) as DocV45O; }

// ---------------------------------------------------------------------------------------------------------------
// v46 (ADR 0331 §4, felia 10.4↑y): cotele de poziție. Scris din ADR:
// - o cotă de pe foaie poate avea felul `pozitie` (X-ul sau Y-ul unui punct față de zero); cotele nu se taie, deci oracolul
//   nu le judecă forma (ADR 0330: stau pe foaie, ca ghidajele);
// - migrarea v45 → v46 schimbă doar numărul; un v45 care are deja o cotă cu felul `pozitie` (necunoscut atunci, deci păstrat
//   neatins) e ciocnirea (`CAMPURI_NOI_O[46]`).

export const SCHEMA_V46_O = 46;
/** ADR 0331 §4 (v46): felul nou al unei cote. */
export const FEL_COTA_POZITIE_O = 'pozitie';
/** v46 (ADR 0331 §4): ca v45; o cotă de pe foaie poate fi de poziție. */
export type DocV46O = Liber & { schema: 46; rev: number; piese: PiesaV22O[]; foi: FoaieO[] };

export function verificaV46(doc: unknown): string[] { return verificaVnO(doc, SCHEMA_V46_O); }
export function verificaPanaLaV46O(doc: unknown): string[] { return verificaPanaLaO(doc, SCHEMA_V46_O); }
export function ridicaV46O(doc: unknown): DocV46O { return ridicaPanaLaO(doc, SCHEMA_V46_O) as DocV46O; }
export function usaCurentaV46O(doc: unknown): 'migrari' | 'usa' { return usaCurentaPanaLaO(doc, SCHEMA_V46_O); }
export function migreazaV1V46O(v1: DocV1O): DocV46O { return ridicaPanaLaO(v1, SCHEMA_V46_O) as DocV46O; }
export function migreazaV45V46O(v45: DocV45O): DocV46O { return ridicaPanaLaO(v45, SCHEMA_V46_O) as DocV46O; }

// ---------------------------------------------------------------------------------------------------------------
// v47 (ADR 0350, „Implementarea (20.1↑k)”): stratul conservativ al reliefului. Scris din ADR:
// - un strat de relief poate avea `conservativ: true` (valorile sunt maximul suprafeței pe celulă, ca la un model 3D); alt
//   fel de valoare e o greșeală;
// - migrarea v46 → v47 schimbă doar numărul; un v46 cu un strat care are deja `conservativ` (un câmp necunoscut atunci) e
//   ciocnirea (`CAMPURI_NOI_O[47]`).

export const SCHEMA_V47_O = 47;
/** v47 (ADR 0350, 20.1↑k): ca v46; un strat de relief poate avea `conservativ: true`. */
export type DocV47O = Liber & { schema: 47; rev: number; piese: PiesaV22O[]; foi: FoaieO[] };

export function verificaV47(doc: unknown): string[] { return verificaVnO(doc, SCHEMA_V47_O); }
export function verificaPanaLaV47O(doc: unknown): string[] { return verificaPanaLaO(doc, SCHEMA_V47_O); }
export function ridicaV47O(doc: unknown): DocV47O { return ridicaPanaLaO(doc, SCHEMA_V47_O) as DocV47O; }
export function usaCurentaV47O(doc: unknown): 'migrari' | 'usa' { return usaCurentaPanaLaO(doc, SCHEMA_V47_O); }
export function migreazaV1V47O(v1: DocV1O): DocV47O { return ridicaPanaLaO(v1, SCHEMA_V47_O) as DocV47O; }
export function migreazaV46V47O(v46: DocV46O): DocV47O { return ridicaPanaLaO(v46, SCHEMA_V47_O) as DocV47O; }

// ---------------------------------------------------------------------------------------------------------------
// v48 (ADR 0352, felia 20.2↑a): decuparea 3D. Scris din ADR:
// - un profil cu `latura: 'exterior'` poate referi un model 3D sau un relief (conturul e silueta lor văzută de sus, socotită
//   de lucrare); orice alt profil, buzunar, V-carve, teșire, textură sau găurire pe un model sau pe un relief rămâne refuzat
//   (`[model]`, `[relief]`);
// - niciun câmp nou: valorile profilului (adâncimea, pasul, urechile, rampa, intrările) sunt cele de până atunci;
// - migrarea v47 → v48 schimbă doar numărul; un v47 cu un profil pe un model sau pe un relief nu e un v47 valid (îl refuză
//   regulile v38 și v28), deci nu urcă.

export const SCHEMA_V48_O = 48;
/** v48 (ADR 0352): ca v47; un profil pe dinafară poate referi un model 3D sau un relief. */
export type DocV48O = Liber & { schema: 48; rev: number; piese: PiesaV22O[]; foi: FoaieO[] };

export function verificaV48(doc: unknown): string[] { return verificaVnO(doc, SCHEMA_V48_O); }
export function verificaPanaLaV48O(doc: unknown): string[] { return verificaPanaLaO(doc, SCHEMA_V48_O); }
export function ridicaV48O(doc: unknown): DocV48O { return ridicaPanaLaO(doc, SCHEMA_V48_O) as DocV48O; }
export function usaCurentaV48O(doc: unknown): 'migrari' | 'usa' { return usaCurentaPanaLaO(doc, SCHEMA_V48_O); }
export function migreazaV1V48O(v1: DocV1O): DocV48O { return ridicaPanaLaO(v1, SCHEMA_V48_O) as DocV48O; }
export function migreazaV47V48O(v47: DocV47O): DocV48O { return ridicaPanaLaO(v47, SCHEMA_V48_O) as DocV48O; }
