# ADR 0286: Lanțul șenilei tipărit dintr-o bucată

**Starea:** propus pe 29.11.2026 de linia atelierului, la cuvântul owner-ului „ok, continua cu felia urmatoare din nota
liniei”; merge înainte cu recomandările de mai jos (regula din 27.11: o alegere a owner-ului se pune grupat, cu
recomandarea în față, iar linia merge înainte cu recomandarea), până la cuvântul lui. Felia 3.Co a liniei atelierului
(ramura `wip/3.Xh-biblioteca-ui`).
**Continuă:** ADR 0280 (roțile, fuliile, conicele și șenila), care avea în plan „la alegere, lanțul tipărit dintr-o bucată,
cu zalele deja legate” și lăsase, după 3.To, „lanțul tipărit dintr-o bucată și întinzătorul” pentru felii următoare, la
cuvântul owner-ului. Întinzătorul rămâne pentru felia următoare.

## Contextul

Azi, „Fă șenila” pune în listă zalele una câte una: fiecare se tipărește singură, apoi omul le prinde, clema uneia pe
bolțul celei de dinainte (strângerea din calibrare). Pentru o șenilă de 22 de zale, asta înseamnă 22 de prinderi. Un lanț
tipărit dintr-o bucată iese din imprimantă cu zalele legate.

Ce face greu un lanț tipărit dintr-o bucată:

- **Jocul:** o încheietură tipărită nu poate avea strângerea din calibrare (0,05 mm): bolțul s-ar lipi de clemă. Îi trebuie un
  gol de 0,3–0,5 mm de jur împrejur.
- **Pasul:** cu golul acela, sub tragere bolțul stă lipit de partea din spate a clemei, deci fiecare încheietură s-ar lungi cu
  golul (0,4 / 12 = 3 %), iar pe pinion zalele ar urca pe dinți.
- **Patul:** zalele nu se pot îndoi decât în planul lor, deci lanțul se tipărește drept; unul de 22 de zale are 269 mm și nu
  încape pe un pat de 180 mm.

## Decizia (cu recomandările aplicate)

1. **Unde:** în editorul șenilei, „Piesa: Zala / Lanțul / Pinionul”; lanțul are numărul de zale, jocul încheieturilor și
   găurile de știft. Lângă „Fă șenila”, „Zalele: Una câte una / În lanț”: în lanț, șenila intră în listă ca bucăți de lanț
   (câte încap pe pat), cu cele două pinioane. Implicit rămâne „Una câte una”: lista de azi nu se schimbă.
   *Alternativa:* doar piesa „Lanțul”, fără alegerea din „Fă șenila”.
2. **Încheieturile:** golul de jur împrejurul bolțului e jocul încheieturilor (implicit 0,4 mm, între 0,2 și 0,6). Clema e
   mutată spre bolțul zalei ei cu jocul, deci sub tragere bolțul următoarei zale stă exact la 12 mm: pasul pe pinion rămâne
   al zalelor separate. Zalele se tipăresc la pasul 12 − joc, iar capătul aripilor e scurtat cu jocul, ca obrazul zalei
   următoare să aibă loc deasupra lui cât la zalele separate. Ultima zală a bucății are clema din calibrare, ca o zală
   separată: se prinde pe bolțul primei zale (închide șenila) sau al altei bucăți.
   *Alternative:* jocul fix, fără câmp; clema neutră, cu pasul lungit de joc.
3. **Bucățile:** o șenilă mai lungă decât încape pe pat se împarte în bucăți cât mai egale, fiecare cât încape pe latura mai
   lungă a patului imprimantei alese (fără margini), la pasul tipărit. Pe patul implicit (180 × 180, marginea 5), cu jocul
   0,4, cel mult 14 zale într-o bucată (168 mm): 22 de zale sunt două bucăți de 11. O bucată din editor mai lungă decât
   patul o spune, cu numărul care încape.
   *Alternativa:* lanțul întreg, cu avertismentul că nu încape pe pat.

## Ce se probează (pe plase, întâi)

- corpul închis la orice număr de zale și la marginile jocului; cotele pe hârtie (lungimea 12·n − joc·(n − 1) + 5,2, lățimea
  38,4);
- în lanțul tipărit, zalele vecine nu se ating, cu cel puțin 0,25 mm între ele (la colțul aripii de sub obraz, cât la
  zalele separate), iar golul din jurul bolțului e chiar jocul;
- sub tragere (bolțul lipit de spatele clemei), pasul e 12, iar zalele se îndoaie spre pinion până la 60° și înapoi 8° fără
  atingeri; lanțul întins pe pinioanele de 6, 10 și 14 nu atinge nimic;
- ultima zală e chiar zala separată (aceeași plasă, mutată), deci se prinde ca ea;
- împărțirea pe pat, cu jocul 0,4, pe patul implicit: 22 → 11 + 11, 14 → 14, 15 → 8 + 7, 27 → 14 + 13; cu jocul 0,2, 27 →
  9 + 9 + 9; mai multe zale pe un pat mai mare.

## Nedovedit fără tipărire

Dacă puntea bolțului peste clemă (0,4 mm dedesubt) iese fără să se lipească, cât de ușor se îndoaie încheieturile după
tipar, dacă bolțul ține în clema cu golul mare (gura are 2,5 mm, bolțul 3,2). De aceea jocul e un câmp.

## Ce nu face

Nu schimbă zala separată, pinionul și nici lista de azi a lui „Fă șenila” (implicit „Una câte una”). Nimic în aplicație,
nimic pe server: doar pachetul extensiei (Easy 3Draw 18.52.0).

## Implementarea (3.Co)

Felia 3.Co, pe ramura `wip/3.Xh-biblioteca-ui`, Easy 3Draw 18.52.0:

- **Motorul** (`extensii/trenulet/sursa/lego/lego.ts`): `zalaSenila(…, joc)` dă zala de lanț (fără `joc`, zala separată, la
  octet: amprenta zalei nu se schimbă); `lantSenila` pune `zale` zale la pasul 12 − joc, ultima fiind zala separată, cu
  prinderile găurilor, bolțul primei și clema ultimei; piesa e `{ tip: "senila", piesa: "lant", zale, joc, gauriStift }`.
  `senilaLant(zale, joc)` spune câte încap pe pat și bucățile. Pereții canalului zalei de lanț se opresc la 0,35 mm de gol,
  ca la zala separată în calibrarea implicită; inelul lărgit urcă până la 8,44 mm la jocul 0,4 (8,65 la 0,6), puțin peste
  pereții canalului (8,4), între fălci, departe de discul pinionului.
- **Atelierul**: „Piesa: Zala / Lanțul / Pinionul”, cu „Zale” și „Jocul încheieturilor (mm)” la lanț; „Zalele: Una câte una /
  În lanț” lângă „Fă șenila” (doar al editorului, ca perechea și distanța); textul montajului spune, în lanț, câte zale încap
  pe pat și bucățile.
- **Probele** (`test/unit/trenulet.lant.test.ts`, scrisă întâi): corpul închis, cotele, ultima zală e zala separată, zala de
  lanț e zala separată în afara clemei și a capătului aripilor (pe o grilă de peste 40 000 de puncte), golul în jurul
  bolțului, vecinele tipărite fără atingere chiar mutate cu 0,25 mm (cu jocul, în jurul bolțului) în 26 de direcții,
  tragerea la pasul 12, îndoirea, pinioanele, patul (pe plase, prin așezarea pe pat). Înapoi, zalele se opresc tot, înainte de
  24° (la zalele separate, între 8° și 12°): aripa scurtată lasă mai mult loc. E2e: `test/e2e/trenulet.senila.spec.ts`.
