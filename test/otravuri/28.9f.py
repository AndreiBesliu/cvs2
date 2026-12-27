# Lista de otrăvuri a feliei 28.9↑f (turația scrisă cu punct, constatarea 1 din auditul din 21.12.2026), aleasă de autor:
# cititorul vitezelor (`pareMii`, `citesteViteza`), câmpurile frezei scrise de mână (`campuriRegimGresite`), valorile sugerate
# (`textViteza` și fișa operației; `sugestieRegim` a ieșit în 28.9↑f-2, iar ancorele U05, E01, E02, E07, E12 s-au mutat atunci; E12 din nou în 28.9↑f-3), `$30` și pragul (`turatieMaximaDin`, `pragTuratieMica`), turațiile sub prag
# (`turatiiSubPrag`), bifa din fereastra exportului și cea din „Frezele mele” (cu seturile pe material).
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă a ramurii, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


N = 'src/ui/numar.ts'
R = 'src/ui/exportRand.ts'
M = 'src/ir/masina.ts'
FO = 'src/ui/FisaOperatie.tsx'
DE = 'src/ui/DialogExport.tsx'
FM = 'src/app/FrezeleMele.tsx'
MF = 'src/app/MaterialeFreza.tsx'

o('U01', N, "  return pareMii(s) ? null : citesteNumar(s);", "  return citesteNumar(s);", 'unit',
  'cititorul vitezelor primește „18.000”: 18 rot/min, `M3 S18`')
o('U02', N, "  return /^\\s*[1-9]\\d{0,2}(?:[.,]\\d{3})+\\s*$/.test(s);", "  return /^\\s*\\d{1,3}(?:[.,]\\d{3})+\\s*$/.test(s);", 'unit',
  'o grupă care începe cu 0 („0.250”) e luată drept mii: o zecimală bună e refuzată')
o('U03', N, "  return /^\\s*[1-9]\\d{0,2}(?:[.,]\\d{3})+\\s*$/.test(s);", "  return /^\\s*[1-9]\\d{0,2}(?:\\.\\d{3})+\\s*$/.test(s);", 'unit',
  'doar punctul e luat drept separator de mii: în engleză, „18,000” rămâne 18')
o('U04', R, "  const t = citesteViteza(r.turatie), a = citesteViteza(r.avans), p = citesteViteza(r.plonjare);",
  "  const t = citesteNumar(r.turatie), a = citesteViteza(r.avans), p = citesteViteza(r.plonjare);", 'unit',
  'turația scrisă de mână e citită ca un număr oarecare: „18.000” trece, ca 18')
o('U05', N, "  return faraAmbiguitate(textNumar(x, virgula));", "  return x.toLocaleString(virgula ? 'ro-RO' : 'en-GB');", 'unit',
  'viteza sugerată se scrie cu gruparea miilor: scrisă cum se vede, e refuzată')
o('U06', M, "  return scrise === 1 && gasita !== null", "  return scrise >= 1 && gasita !== null", 'unit',
  '`$30` scris de două ori: se ia ultimul, deși nu se știe care e bun')
o('U07', M, "  return turatieMaxima !== null && turatieMaxima > 0 ? turatieMaxima * PARTE_TURATIE_MICA : PRAG_TURATIE_FARA_SETARI;",
  "  return turatieMaxima !== null && turatieMaxima > 0 ? turatieMaxima * 0.01 : PRAG_TURATIE_FARA_SETARI;", 'unit',
  'pragul e o sutime din `$30`: pe 24 000, 500 rot/min trece fără bifă')
o('U08', R, "if (turatie !== undefined && turatie < prag) rez.push({ numar, turatie });",
  "if (turatie !== undefined && turatie <= prag) rez.push({ numar, turatie });", 'unit',
  'turația cât pragul cere bifă')
o('U09', R, "    for (const turatie of new Set([...m.values()].map((x) => x.turatie))) if",
  "    for (const turatie of [...m.values()].map((x) => x.turatie)) if", 'unit',
  'aceeași turație pe două freze ale aceluiași T apare de două ori')
o('U10', M, "    const m = /^\\s*\\$30\\s*=\\s*(\\d+(?:\\.\\d+)?)\\s*(?:\\(.*\\))?\\s*$/.exec(linie);",
  "    const m = /^\\s*\\$30\\s*=\\s*(\\d+(?:\\.\\d+)?)\\s*$/.exec(linie);", 'unit',
  '`$30` în formatul vechi, cu comentariul în paranteze, nu se mai citește')

o('E01', FO, "              placeholder={viteza(TURATIE_IMPLICITA)} aria-invalid={regimRau.includes('turatie')}",
  "              placeholder={fmtFreza.format(TURATIE_IMPLICITA)} aria-invalid={regimRau.includes('turatie')}", 'e2e',
  'câmpul gol al turației arată iar „18.000”')
o('E02', FO, "      turatie: viteza(regimFolosit?.turatie ?? TURATIE_IMPLICITA), avans: viteza(regimFolosit?.avans ?? AVANS_IMPLICIT),",
  "      turatie: fmtFreza.format(regimFolosit?.turatie ?? TURATIE_IMPLICITA), avans: viteza(regimFolosit?.avans ?? AVANS_IMPLICIT),", 'e2e',
  'rezumatul scrie iar turația cu gruparea miilor')
# 28.9↑g-2 (26.12): mutată pe codul de azi (Exportă e oprit și cât se calculează, și pe o foaie activă goală).
o('E04', DE, "placuteOprite || turatieOprita || seCalculeaza || foaieGoala}\n            data-buton=\"exporta\"", "placuteOprite || seCalculeaza || foaieGoala}\n            data-buton=\"exporta\"", 'e2e',
  'Exportă nu mai așteaptă bifa turației mici')
o('E05', DE, "  const cheieTuratii = turatiiMici.length > 0 ? JSON.stringify([pragTuratie, turatiiMici]) : null;",
  "  const cheieTuratii = turatiiMici.length > 0 ? 'mici' : null;", 'e2e',
  'bifa rămâne după o turație nouă')
o('E06', DE, "  const pragTuratie = pragTuratieMica(turatieMaxima);", "  const pragTuratie = pragTuratieMica(null);", 'e2e',
  'pragul nu mai ține seama de `$30` lipit: pe o scară 0–1000, S600 cere bifă')
o('E07', DE, "(m) => (m === null\n          ? t(`motiv.camp.${c}`,", "(m) => (true\n          ? t(`motiv.camp.${c}`,", 'e2e',
  'o viteză scrisă cu punct între mii primește motivul obișnuit, fără forma bună')
o('E08', FM, "    const citeste = VITEZE.has(k) ? citesteViteza : citesteNumar;", "    const citeste = citesteNumar;", 'e2e',
  '„Frezele mele” primesc „18.000” la turație, ca 18')
o('E09', FM, "    if (turatieOprita) {\n      setMesaj(t('freze.turatie.confirma-intai'));", "    if (turatieOprita && false) {\n      setMesaj(t('freze.turatie.confirma-intai'));", 'e2e',
  '„Salvează” trece de bifa turației mici')
o('E10', MF, "    ...Object.fromEntries(CAMPURI_SET.map((c) => [c, (eViteza(c) ? viteza : numar)(s[c])])) as { [C in CampSet]: number },",
  "    ...Object.fromEntries(CAMPURI_SET.map((c) => [c, numar(s[c])])) as { [C in CampSet]: number },", 'e2e',
  'un set pe material primește „20.000” la turație, ca 20')
o('E11', FM, "    ...(freza.materiale ?? []).filter((m) => mica(m.turatie)).map((m) => ({ unde: m.material, turatie: m.turatie })),\n", "", 'e2e',
  'turația mică a unui set pe material nu cere bifă')
o('E12', FM, "          if (m) {\n            return m.zecimale === null ?", "          if (false) {\n            return m.zecimale === null ?", 'e2e',
  'în „Frezele mele”, „18.000” primește motivul obișnuit („Scrie un număr.”), fără forma bună')

SETURI = {'unit': ['test/unit/export.turatiePunct.test.ts', 'test/unit/export.regimMana.test.ts']}
E2E = ['test/e2e/export.turatie.spec.ts', 'test/e2e/export.regimZ.spec.ts']
