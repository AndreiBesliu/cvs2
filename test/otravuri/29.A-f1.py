# Lista de otrăvuri a feliei 29.A↑f-1 (ADR 0400 §E 13: sumele veniturilor, jobul de noapte, permisiunea `venituri.citeste`),
# 08.12.2026, alese de autor: MRR-ul (doar cele active, anualul pe 12, anulatele la capăt incluse, rotunjirea la capăt), ARPU,
# stările numărate fără bani, nivelul din afara catalogului, jobul (paginile, abonamentul stricat, ziua în fusul României,
# modul, păstrarea), regula de citire și programarea. Prinse de `test/unit/venituri.test.ts` și `joburi.test.ts` (set `u`) și
# de `functions/test/venituri.emulator.test.ts` și `reguli.emulator.test.ts` (seturile `e` și `r`, câte un fișier, ca să nu împartă baza; sub `firebase emulators:exec --only
# firestore,storage`). Plus un martor. Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


V = 'shared/venituri.ts'
J = 'functions/src/abonamente/venituri.ts'

o('F00', V, "export const ZILE_PASTRARE_VENITURI = 730;", "export const ZILE_PASTRARE_VENITURI = 730;\nconst NEFOLOSIT_F = 1;", 'u',
  'martorul (trebuie să scape)')
o('F01', V, "        const d = a.perioada === 'luna' ? n.preturi.luna.suma * 12 : n.preturi.an.suma;",
  "        const d = a.perioada === 'luna' ? n.preturi.luna.suma * 12 : n.preturi.an.suma * 12;", 'u',
  'anualul socotit ca lunar (fără împărțirea la 12)')
o('F02', V, "        const d = a.perioada === 'luna' ? n.preturi.luna.suma * 12 : n.preturi.an.suma;",
  "        const d = a.perioada === 'luna' ? n.preturi.luna.suma * 12 : n.preturi.luna.suma * 12;", 'u',
  'anualul socotit la prețul lunar')
o('F03', V, "        if (a.anulatLaCapat) {\n          s.anulateLaCapat++;\n          anulateLaCapat++;\n        }\n        break;\n      }\n      case 'trialing':",
  "        if (a.anulatLaCapat) {\n          s.anulateLaCapat++;\n          anulateLaCapat++;\n          s.douasprezecimi -= d;\n          douasprezecimi -= d;\n          platitori--;\n        }\n        break;\n      }\n      case 'trialing':", 'u',
  'cele anulate la capăt scoase din MRR, deși sunt plătite până atunci')
o('F04', V, "      case 'trialing':\n        s.inProba++;\n        inProba++;\n        break;",
  "      case 'trialing':\n        s.inProba++;\n        inProba++;\n        s.douasprezecimi += n.preturi.luna.suma * 12;\n        douasprezecimi += n.preturi.luna.suma * 12;\n        break;", 'u',
  'proba adusă în MRR')
o('F05', V, "      case 'past_due':\n      case 'unpaid':\n", "      case 'past_due':\n", 'u',
  '`unpaid` (plata eșuată după grație) numărat ca încheiat')
o('F06', V, "    mrr: Math.round(douasprezecimi / 12),", "    mrr: Math.floor(douasprezecimi / 12),", 'u',
  'MRR-ul trunchiat, nu rotunjit')
o('F07', V, "    arpu: platitori === 0 ? 0 : Math.round(douasprezecimi / 12 / platitori),",
  "    arpu: platitori === 0 ? 0 : Math.round(Math.round(douasprezecimi / 12) / platitori),", 'u',
  'ARPU din MRR-ul deja rotunjit (două rotunjiri)')
o('F08', V, "    if (n === undefined || s === undefined) {\n      necunoscute++;\n      continue;\n    }",
  "    if (n === undefined || s === undefined) {\n      continue;\n    }", 'u', 'un nivel din afara catalogului nenumărat')
o('F09', J, "      if (x === undefined || x === null) continue;\n", "", 'e',
  'contul fără abonament numărat ca abonament stricat')
o('F10', J, "    dupa = pagina.docs[pagina.docs.length - 1] ?? null;", "    dupa = null;\n    break;", 'e',
  'doar prima pagină de conturi')
o('F11', J, "  const zi = ziuaLocala(acum.getTime());", "  const zi = acum.toISOString().slice(0, 10);", 'e',
  'ziua în UTC, nu în fusul României')
o('F12', J, "mod: instanta === 'live' ? 'live' : 'test',", "mod: 'test',", 'e', 'modul live nespus')
o('F13', J, "expiraLa: Timestamp.fromMillis(acum.getTime() + ZILE_PASTRARE_VENITURI * ZI_MS),",
  "expiraLa: Timestamp.fromMillis(acum.getTime() + 90 * ZI_MS),", 'e', 'sumele șterse după 90 de zile, nu după doi ani')
o('F14', J, "      const a = abonamentDinDocument(x);", "      const a = abonamentDinDocument({ ...(x as object), stare: 'active' });", 'e',
  'starea abonamentului ignorată (toate active)')
o('F15', 'firestore.rules', "    match /venituriZi/{zi} {\n      allow read: if are('venituri.citeste');", "    match /venituriZi/{zi} {\n      allow read: if are('utilizare.citeste') || are('venituri.citeste');", 'r',
  'veniturile citite cu permisiunea utilizării')
o('F16', 'firestore.rules', "    match /venituriZi/{zi} {\n      allow read: if are('venituri.citeste');", "    match /venituriZi/{zi} {\n      allow read: if are('venituri.citeste');\n      allow write: if are('venituri.citeste');", 'r',
  'veniturile scrise din client')
o('F17', 'shared/joburi.ts', "  { nume: 'agregaVenituri', programare: '45 2 * * *',", "  { nume: 'agregaVenituri', programare: '45 3 * * *',", 'u',
  'jobul mutat la 03:45, peste backup')

SETURI = {
    'u': ['test/unit/venituri.test.ts', 'test/unit/joburi.test.ts'],
    'e': ['functions/test/venituri.emulator.test.ts'],
    'r': ['functions/test/reguli.emulator.test.ts'],
}
# 3.Bs (23.12): ancorele unor otrăvuri, mutate pe codul de azi de triaj (doar spațiile sau fișierul s-au schimbat, ori ancora apărea de mai multe ori): F15, F16.
