# ADR 0333: Cotele, runda a treia (cifra vie, legarea din nou, cotele care merg cu piesa)

**Starea:** propus pe 15.12.2026, în linia cotelor (ramura `wip/10.4-cote-vie`; ADR-urile 0331–0339, canalul `cote`), la
cererea sesiunii principale. Prima felie (§1, 10.4↑z-11) e implementată cu recomandarea, fiindcă respectă cele patru condiții
date de sesiunea principală: pornirea neschimbată, cel mult ~0,5 kB la total, fără schemă nouă, fără program. Restul așteaptă
cuvântul owner-ului; §3 a venit cu răspunsul lui din 16.12 (2a, felia 10.4↑z-15).
- **Cererea:** owner-ul, pe 09.12 și din nou pe 15.12 (prin sesiunea principală): sistemul cotelor „chiar mai util și mai
  user friendly”. ADR 0331 e întreg (feliile 10.4↑o … 10.4↑z-10), ADR 0332 la fel, fără adnotările în document.
- **Completează:** ADR 0330 (cotele pe foaie, nu ajung niciodată în program), ADR 0331, ADR 0332.

## Ce am văzut în aplicație (15.12, `main` `7bb76370` cu 10.4↑z-10)

Aplicația construită, parcursă cu Playwright în Chromium, la 1280 × 720, în română; capturile au rămas local.

1. **Între primul și al doilea punct, cota nu spune nimic.** După primul clic se vede doar o linie punctată spre cursor. Cifra
   apare abia după al doilea punct, când linia cotei se așază. Omul care caută „al doilea punct la 80 de mm” ghicește, apoi
   anulează. În CAD, cota pusă își arată valoarea de la primul punct.
2. **O cotă dezlegată se repară doar de mână, capăt cu capăt.** După un boolean, o tăiere sau o reparație, forma e înlocuită,
   iar cotele ei rămân roșii, dezlegate, chiar dacă punctul pe care stăteau există și în forma nouă (colțul unui dreptunghi
   unit cu un cerc e tot acolo). Panoul spune „dezlegată” și are „Dezleagă”, dar nu „Leagă din nou”: omul trage fiecare capăt
   pe punctul lui, sau șterge cota și o pune din nou.
3. **Ctrl+D copiază piesa fără cotele ei.** Cu un dreptunghi cotat, „Duplică” dă o copie necotată (proba: 1 cotă după Ctrl+D).
   „Duplică foaia” copiază cotele, deci omul vede două reguli.
4. **„Mută pe altă foaie” dezleagă cotele piesei.** Cotele stau pe foaia veche, roșii, iar piesa ajunge necotată pe foaia
   nouă (probele e2e folosesc chiar mutarea ca să facă o cotă dezlegată).
5. **Sfatul uneltei se taie în română la 1280 px** („…clic pe l…”) și, jos pe foaie, acoperă cifra unei cote puse la margine.

## Decizia propusă

### §1. Cifra vie (felia 10.4↑z-11, implementată)

Între primul și al doilea punct al unei cote liniare, lângă linia punctată, valoarea pe care o va avea cota, în felul ales și
cu formatul cotelor (unitatea, zecimalele, pasul): orizontală |Δx|, verticală |Δy|, aliniată distanța. La Automată, felul se
alege abia după locul liniei, deci cifra spune „Δx … · Δy …”. Unghiul, raza, diametrul, lungimea, poziția și seriile nu se
schimbă (au deja desenul lor viu). Doar desen: documentul, exportul și programul nu se ating.

Mărimea: totalul +0,1 kB (1 193,7 → 1 193,8; bucata cotelor, la cerere); pornirea neschimbată.

### §2. „Leagă din nou” (felia 10.4↑z-12, implementată cu 1a)

În panoul unei cote dezlegate, butonul **Leagă din nou**: fiecare capăt dezlegat se leagă de punctul numit (vârf, mijloc,
centru, cadran) aflat exact acolo unde e capătul acum, la cel mult toleranța lipirii; capetele fără un astfel de punct rămân
dezlegate, iar panoul spune câte. Cu mai multe cote alese, pe toate. Un pas de anulare. Fără schemă (legătura e cea de azi).

Mărimea măsurată: totalul +0,2 kB (1 193,8 → 1 194,0); pornirea neschimbată. Cu mai multe cote alese, butonul lucrează
pe cota din panou (pe toate, la cerere, o felie a ei). Fără niciun punct acolo, refuzul spune de ce; cu unele capete rămase,
ele rămân roșii pe pânză.

### §3. Ctrl+D copiază și cotele piesei (felia 10.4↑z-15, implementată cu 2a)

Cotele cu toate capetele pe piesele copiate se copiază odată cu ele, legate de copie (cum face „Duplică foaia”, cu
`coteCopiate`). O cotă între piesa copiată și o altă piesă nu se copiază.

Mărimea estimată: ~0,2–0,3 kB, **în pornire**: Ctrl+D stă în acțiunile din pornire (`src/ui/actiuniDocument.ts`). Pornirea cu
ușa și cu Atelierul e la 124,5 / 125, deci felia vine doar dacă se mută întâi acțiunea în partea adusă la cerere (ca
`selectie.muta-pe-foaie`), o felie separată, sau cu decizia owner-ului pe plafonul pornirii.

### §4. „Mută pe altă foaie” duce cotele piesei (felia 10.4↑z-13, implementată cu 3a)

Cotele cu toate capetele pe piesele mutate pleacă cu ele pe foaia nouă, legate; cele între o piesă mutată și una rămasă se
dezleagă, ca azi. Acțiunea stă în partea adusă la cerere (`src/ui/actiuniDocumentCalcul.ts`), deci pornirea nu crește.

Mărimea măsurată: totalul +0,2 kB (1 194,0 → 1 194,2); pornirea neschimbată.

### §5. Sfatul mai scurt (felia 10.4↑z-14, implementată)

Textul sfatului pentru al doilea punct se scurtează, ca să încapă la 1280 px în ambele limbi; locul lui nu se schimbă (zona
mesajelor e a aranjamentelor). Mărimea: ~0.

## Întrebările pentru owner (recomandarea întâi)

1. **„Leagă din nou” (§2):** a) doar capetele aflate exact pe un punct (recomandat: nu ghicește); b) și la cel mai apropiat
   punct, oricât de departe.
2. **Ctrl+D cu cotele (§3):** a) da, după mutarea acțiunii din pornire (recomandat); b) da, cu plafonul pornirii ridicat;
   c) nu, rămâne ca azi.
3. **Mutarea pe altă foaie (§4):** a) cotele piesei merg cu ea (recomandat); b) rămân pe foaia veche, dezlegate, ca azi.

## Ce nu se schimbă

- Cotele nu ajung niciodată în program (`cote.neatinse.test.ts`).
- Documentul rămâne la versiunea de azi; nicio felie de aici nu cere schemă.

## Implementarea (10.4↑z-11)

- `src/app/Cote.tsx`: cifra vie lângă capătul elastic (`cota-elastic-cifra`), cât capătul elastic se vede (după primul punct) și felul orizontală,
  verticală, aliniată sau automată; `src/app/cote.css`: stilul ei.
- Proba întâi, văzută căzând pe codul dinainte: `test/e2e/cote.elastic.spec.ts` (cele patru feluri, cifra care urmează
  cursorul și pleacă la al doilea punct, cota pusă cu aceeași valoare, Escape).

## Implementarea (10.4↑z-12)

- **Starea:** owner-ul a cerut liniilor să meargă cu recomandările lor (12.12, „mergem cu recomandarile tale”), deci
  sesiunea principală a pornit §2 cu 1a pe 15.12.
- `src/model/coteLegare.ts` (`cotaLegataDinNou`, `TOLERANTA_LEGARE` = 0,001 mm): fiecare capăt dezlegat, prin lipirea pe
  puncte (`lipestePunct`) doar pe punctele numite ale formelor foii, la cel mult toleranța; capetele legate sau libere nu se
  ating. Stă în bucata cotelor.
- `src/app/Cote.tsx` (acțiunea `leaga`), `src/app/PanouCota.tsx` (butonul, doar pe o cotă dezlegată), `src/ui/coteVedere.ts`;
  textele în `src/i18n/carcasa.*.ts`; manualul, în ambele limbi.
- Probele întâi: `test/unit/cote.legare.test.ts` (căzută pe lipsa modulului), `test/e2e/cote.leaga.spec.ts` (după „Unește”,
  legată din nou, cu Ctrl+Z; după mutarea pe altă foaie, refuzul).

## Implementarea (10.4↑z-13)

- **Starea:** pornită de sesiunea principală cu 3a pe 15.12, după §2.
- `src/model/coteMutate.ts` (`comenziCoteMutate`): cotele cu toate capetele legate de instanțele mutate trec, la sfârșitul
  listei, pe foaia țintă (două comenzi `inlocuieste-cote`), în lotul mutării, deci în același pas de anulare; instanțele își
  păstrează id-urile, deci cotele rămân legate. Celelalte se dezleagă ca înainte, prin jurnalul cotelor.
- `src/ui/actiuniDocumentCalcul.ts` (`selectie.muta-pe-foaie`, la cerere): singurul drum al mutării pe altă foaie (meniul de
  clic dreapta și tragerea rândului din listă).
- Probele întâi: `test/unit/cote.mutate.test.ts` (căzută pe lipsa modulului; anularea exactă), `test/e2e/cote.leaga.spec.ts`
  (cota pleacă, legată, pe foaia nouă). Două probe vechi foloseau mutarea ca rețetă pentru o cotă dezlegată:
  `cote.lungime.spec.ts` cere acum conturul plecat cu forma, iar refuzul lui „Leagă din nou” se face mutând doar cercul.

## Implementarea (10.4↑z-14)

- **Starea:** sesiunea principală a lăsat §5 pe recomandarea liniei (15.12), sub ~0,1 kB și fără pornire.
- Sfatul pentru al doilea punct, după un vârf (`editare.cote.sfat.al-doilea-varf`), scurtat în ambele limbi: „Al doilea punct, sau
  clic pe latură (Automată) · Esc renunță” / „Second point, or click the side (Automatic) · Esc cancels”; cipul sfatului are cel
  mult 36 rem, deci textul se probează cu fontul lat (DejaVu Sans în CI, unde prima variantă se tăia). Doar textele (mesajele editării sunt date, nu JavaScript): totalul nu crește.
- Proba întâi, văzută căzând pe textul vechi: `cote.marunte.spec.ts`, sfatul întreg la 1280 px, la orizontală, verticală și
  automată, cu fontul lat, în română și în engleză (cu textul englez vechi pus la loc, cade).

## Implementarea (10.4↑z-15)

- **Starea:** owner-ul a răspuns la întrebarea 2 pe 16.12 (~06:40, prin sesiunea principală): **„Da, mutând acțiunea”** (2a).
- Întâi mutarea: `document.duplica-selectia` (Ctrl+D și „Duplică” din meniul de clic dreapta) stă acum în partea adusă la cerere
  (`src/ui/actiuniDocumentCalcul.ts`), ca `selectie.muta-pe-foaie`; în pornire rămâne doar garda (`laCerere`: fără selecție,
  motivul de dinainte; cu selecție, calculul, adus cu editorul).
- Apoi cotele: `comandaCoteCopiate` (`src/model/coteCopiate.ts`) copiază cotele cu toate capetele pe instanțele duplicate,
  legate de copii (`coteCopiate`, ca la „Duplică foaia”), cu punctele ținute mutate cât copia (20, −20) și un id nou; o cotă cu
  un capăt liber, pe o piesă neduplicată sau cu un fel necunoscut nu se copiază. Comanda intră în lotul duplicării: un singur
  pas de anulare.
- Mărimea măsurată: pornirea 117,1 → 116,9 kB (cu ușa și cu Atelierul 124,4 → 124,2 / 125); totalul 1 197,4 → 1 197,3.
- Probele întâi: `test/unit/cote.duplicate.test.ts` (cădea pe lipsa modulului; copia legată, valorile pe hârtie, anularea
  exactă), `test/e2e/cote.duplica.spec.ts` (Ctrl+D și meniul de clic dreapta: copia are cota ei, legată, 100; Ctrl+Z le scoate).
