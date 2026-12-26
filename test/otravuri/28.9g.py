# Lista de otrăvuri a feliei 28.9↑g („Toate foile” și ordinea; constatările R1, R2 și M1 ale auditului ferestrei exportului
# din 26.12.2026), aleasă de autor: ordinea foii active dusă în „Toate foile” și adusă înapoi (`cuOrdineaFoii`, `intrareToate`,
# `iesireToate` și `alegeToate`), bifa riscului legată de riscurile văzute (`cheieRiscuri`, `riscOprit`), numele foii pe
# „Deschide în Mașina”, pe „Trimite la mașină” și pe programul pentru Mașina.
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă a ramurii, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


OE = 'src/ui/ordineExport.ts'
DE = 'src/ui/DialogExport.tsx'
EC = 'src/ui/actiuniExportCalcul.ts'

# Partea pură (unitară).
o('U01', OE, "    const chei = locuri.map((i) => toate[i] as string).sort((a, b) => (loc.get(a) ?? 0) - (loc.get(b) ?? 0));",
  "    const chei = locuri.map((i) => toate[i] as string).sort((a, b) => (loc.get(b) ?? 0) - (loc.get(a) ?? 0));", 'unit',
  'rândurile foii active intră în „Toate foile” în ordinea inversă celei a omului')
o('U02', OE, "    const k = foaieDe.get(c) ?? -1;", "    const k = 0;", 'unit',
  'rândurile foii active se amestecă peste foi: o piesă comună trece pe locul unui rând al altei foi')
o('U03', OE, "  if (baza === null && foaie === null) return null;", "  if (baza === null) return null;", 'unit',
  'fără ranguri pe celelalte foi, ordinea mea a foii active se pierde în „Toate foile”')
o('U04', OE, "  return toate === null ? null : ordineAutomata(toate, automataFoii);", "  return toate === null ? null : [...automataFoii];", 'unit',
  'la ieșirea din „Toate foile”, foaia activă primește ordinea automată, nu pe cea de acolo')
o('U05', OE, "    locuri.forEach((i, j) => { rez[i] = chei[j] as string; });", "    void chei;", 'unit',
  'ordinea foii active nu se aplică deloc în „Toate foile”')
o('U06', EC, "numeInArhiva(f.nume, activ.k + 1, 1, p.origine, false)", "numeInArhiva(f.nume, activ.k, 1, p.origine, false)", 'unit',
  'programul pentru Mașina poartă numărul altei foi (al celei de dinainte)')

# Fereastra (e2e).
o('E01', DE, "      if (ordineToate !== undefined && ordineToate !== intrareInToate.current) setOrdineFoaie(iesireToate(ordineToate, automataFoii));",
  "      void iesireToate;", 'e2e',
  'o mutare făcută în „Toate foile” pe foaia activă nu se vede înapoi pe „Foaia activă”')
o('E02', DE, "      ordineFoaie, automataFoii, foaieDeIn(date));", "      null, automataFoii, foaieDeIn(date));", 'e2e',
  'R1 de dinainte: „Toate foile” pornește din ranguri, deci ordinea mea nescrisă a foii active se pierde în arhivă')
o('E03', DE, "    const intrare = intrareToate(ordineToate !== undefined ? ordineToate : dinRanguriToate(date), date.foi.flatMap((f) => f.chei),",
  "    const intrare = intrareToate(dinRanguriToate(date), date.foi.flatMap((f) => f.chei),", 'e2e',
  'ordinea altei foi, schimbată în „Toate foile”, se pierde după un drum pe „Foaia activă”')
o('E04', DE, "  const cheieRiscuri = riscuriOrdine.length > 0 ? JSON.stringify([ordine, riscuriOrdine]) : null;",
  "  const cheieRiscuri = riscuriOrdine.length > 0 ? JSON.stringify([ordine]) : null;", 'e2e',
  'R2 de dinainte: bifa rămâne după un risc nou, cu aceeași ordine')
o('E05', DE, "checked={!riscOprit} data-camp=\"confirma-ordine\"", "checked={riscuriVazute !== null} data-camp=\"confirma-ordine\"", 'e2e',
  'bifa se arată pusă deși riscul nou n-a fost confirmat')
o('E06', DE, "{foaie === undefined ? t('export.in-masina') : t('export.in-masina.foaie', { foaie })}", "{t('export.in-masina')}", 'e2e',
  '„Deschide în Mașina” nu spune foaia al cărei program îl încarcă')
o('E07', DE, "(foaie === undefined ? t('export.trimite') : t('export.trimite.foaie', { foaie }))", "t('export.trimite')", 'e2e',
  '„Trimite la mașină” nu spune foaia')
o('E08', EC, "cuBaza(numeInArhiva(f.nume, activ.k + 1, 1, p.origine, false), p.origine, p.numeFisier)", "cuBaza(f.nume, p.origine, p.numeFisier)", 'e2e',
  'M1 de dinainte: programul din Mașina are numele fără foaie')

SETURI = {'unit': ['test/unit/ordineExport.foi.test.ts', 'test/unit/ordineExport.test.ts', 'test/unit/export.foi.test.ts']}
E2E = ['test/e2e/export.ordine.foi.spec.ts']
