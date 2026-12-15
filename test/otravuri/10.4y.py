# Lista de otrăvuri a feliei 10.4↑y (ADR 0331 §4: cotele de poziție și „Cotează găurile”): partea pură (Z), felul în model,
# ușă, desen și export (F, unitare), oracolul Python al exportului (O) și unealta în browser (B).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


P = 'src/model/cotePozitie.ts'
D = 'src/model/desenCota.ts'  # desenul și valoarea pe axă stau lângă celelalte desene (felul e al documentului)

o('Z01', D, "return axa === 'x' ? p.x - zero.x : p.y - zero.y;", "return axa === 'x' ? p.x : p.y;", 'unit',
  'zero-ul ales nu se scade')
o('Z02', D, "const semn = d < 0 ? -1 : 1, l = Math.max(Math.abs(d), s.gol + s.capat);",
  "const semn = d < 0 ? -1 : 1, l = Math.abs(d); if (!(l > s.gol)) return null;", 'unit',
  'recenzia: o linie mai scurtă decât golul dispare (la zoom mic, la d = 0)')
o('Z02b', D, "const semn = d < 0 ? -1 : 1, l = Math.max(Math.abs(d), s.gol + s.capat);",
  "const semn = d < 0 ? -1 : 1, l = Math.max(Math.abs(d), s.gol);", 'unit',
  'recenzia: lungimea minimă fără capăt (o linie cât golul, fără nimic de văzut)')
o('Z02c', D, "const semn = d < 0 ? -1 : 1, l = Math.max(Math.abs(d), s.gol + s.capat);",
  "const semn = d <= 0 ? -1 : 1, l = Math.max(Math.abs(d), s.gol + s.capat);", 'unit',
  'recenzia: d = 0 desenat în jos, nu ca pozitiv')
o('Z03', D, "bucati = [[la(s.gol), la(l - 2 * j)], [la(l - 2 * j), la(l - j, u)], [la(l - j, u), capat]];",
  "bucati = [[la(s.gol), capat]];", 'unit',
  'cotul pierdut: linia oblică până la cifră')
o('Z04', D, "const j = Math.min(s.capat, (l - s.gol) / 3);", "const j = s.capat;", 'unit',
  'cotul nu se strânge pe o linie scurtă')
o('Z05', D, "const unghi = axa === 'x' ? 90 : 0;", "const unghi = 0;", 'unit',
  'cifra X orizontală')
o('Z06', D, "const baza = { x: centru.x - (sus.x * h) / 2, y: centru.y - (sus.y * h) / 2 };", "const baza = centru;", 'unit',
  'cifra nu e centrată pe linie')
o('Z07', P, "if (s.tip !== 'A') return null;", "if (s.tip !== 'A') continue;", 'unit',
  'un dreptunghi cu un arc sau orice contur trece drept cerc')
# Z08 (cercurile concentrice sărite) a ieșit odată cu codul ei: o cotă pe coordonată (Z14) le dă o singură pereche.
o('Z09', P, "if (mut < 0) for (let k = s; k <= e; k++) loc[k]! += mut;", "", 'unit',
  'grupurile nu se trag înapoi spre punctele lor')
o('Z10', P, "if (g > 0) mut = Math.max(mut, loc[grupuri[g - 1]!.e]! + pas - loc[s]!);", "", 'unit',
  'un grup tras înapoi intră peste vecinul din stânga')
o('Z11', P, "const sus = Math.max(...pastrate.map((g) => g.p.y + g.r)) + distanta;", "const sus = Math.max(...pastrate.map((g) => g.p.y)) + distanta;", 'unit',
  'linia cotelor X trece prin cercul de sus')
o('Z12', P, "[...cote, ...noi].some((c) => axaPozitie(c) === axa && c.puncte?.length === 1", "[...cote, ...noi].some((c) => !!axaPozitie(c) && c.puncte?.length === 1", 'unit',
  'cota X a unui punct ascunde cota lui Y')
o('Z14', P, "if (!unice.some((h) => Math.abs(coord(h) - coord(g)) <= 1e-6) && !exista(axa, coord(g))) unice.push(g);",
  "if (!exista(axa, coord(g))) unice.push(g);", 'unit',
  'recenzia: o grilă 2 × 2 dă cote duplicate, cu liniile suprapuse')
o('Z15', P, "const pastrate = gauri.filter((g) => !gauri.some((h) => cuprinde(g, h)));", "const pastrate = gauri;", 'unit',
  'recenzia: placa rotundă care cuprinde găurile primește și ea cote')
o('Z16', P, "Math.hypot(h.p.x - g.p.x, h.p.y - g.p.y) + h.r <= g.r + 1e-9", "Math.hypot(h.p.x - g.p.x, h.p.y - g.p.y) <= g.r + 1e-9", 'unit',
  'recenzia: un cerc care doar atinge centrul altuia (nu-l cuprinde) e sărit drept placă')
o('Z13', P, "ordine.forEach(({ i }, k) => { rez[i] = loc[k]!; });", "ordine.forEach((_, k) => { rez[k] = loc[k]!; });", 'unit',
  'locurile întoarse în ordinea sortată, nu a intrării')

C = 'src/model/cote.ts'
J = 'src/model/judecataCote.ts'
X = 'src/io/coteExport.ts'
DX = 'src/io/dxfExport.ts'
T = 'src/app/Cote.tsx'

# Felul în model, ușă, desen și export.
o('F01', C, "unghi: [3, 4], lungime: [1], pozitie: [1, 2],", "unghi: [3, 4], lungime: [1], pozitie: [1],", 'unit',
  'zero-ul ales (al doilea punct) refuzat de ușă')
o('F02', C, "valoarePozitie(c['axa'], a, b ?? undefined)", "valoarePozitie(c['axa'], a)", 'unit',
  'valoarea ignoră zero-ul ales')
o('F03', J, "if (c['axa'] !== 'x' && c['axa'] !== 'y') return 'axa unei cote de poziție e x sau y';", "", 'unit',
  'o poziție fără axă trece de ușă')
o('F04', J, "if (Object.hasOwn(linie, 'u') && !inPlafon(linie['u']))", "if (false)", 'unit',
  'cotul nefinit trece de ușă')
o('F05', D, "  return { picioare: bucati[0]!, linie: ultima, bucati, arc: null, arce: [], extensii: [], capete: [], text: { p: baza, unghi, inaltime: h } };",
  "  return { picioare: bucati[0]!, linie: ultima, bucati: [], arc: null, arce: [], extensii: s.extensii ? bucati : [], capete: [], text: { p: baza, unghi, inaltime: h } };", 'unit',
  'liniile ca extensii: dispar cu extensiile oprite')
o('F06', D, "typeof c.linie.u === 'number' && Number.isFinite(c.linie.u) ? c.linie.u : 0", "0", 'unit',
  'cotul liniei pierdut la desen')
o('F07', X, "steaguri: c['axa'] === 'x' ? 32 + 64 : 32, tip: 6", "steaguri: 32, tip: 6", 'unit',
  'DXF: poziția pe X scrisă ca una pe Y (fără 64)')
o('F08', X, "puncte: { 10: zero, 13: a, 14: dc.linie[1] }", "puncte: { 10: { x: 0, y: 0 }, 13: a, 14: dc.linie[1] }", 'unit',
  'DXF: zero-ul ales pierdut')
o('F10', X, "puncte: { 10: zero, 13: a, 14: dc.linie[1] }, masura: valoare };",
  "puncte: { 10: zero, 13: a, 14: dc.linie[1] }, masura: Math.abs(valoare) };", 'unit',
  'recenzia: semnul pierdut din măsura DIMENSION')
o('F09', DX, "  6: ['AcDbOrdinateDimension', [13, 14]],", "  6: ['AcDbOrdinateDimension', [13]],", 'unit',
  'DXF: capătul liniei (14) nescris')
# Oracolul Python, pe corpusul scris din nou (unitarele nu citesc corpusul).
o('O01', D, "const centru = { x: capat.x + n.x * (s.gol + w / 2), y: capat.y + n.y * (s.gol + w / 2) };",
  "const centru = { x: capat.x + n.x * (s.gol + w / 2 + 0.2), y: capat.y + n.y * (s.gol + w / 2 + 0.2) };", 'oracol',
  'cifra mai departe de capăt cu 0,2 mm')
o('O02', D, "    const j = Math.min(s.capat, (l - s.gol) / 3);", "    const j = Math.min(s.capat, (l - s.gol) / 3) * 0.9;", 'oracol',
  'cotul mai scurt cu 10 %')
o('O04', X, "puncte: { 10: zero, 13: a, 14: dc.linie[1] }, masura: valoare };",
  "puncte: { 10: zero, 13: a, 14: dc.linie[1] }, masura: Math.abs(valoare) };", 'oracol',
  'recenzia: DXF fără semn în măsură')
o('O03', X, "steaguri: c['axa'] === 'x' ? 32 + 64 : 32, tip: 6", "steaguri: c['axa'] === 'x' ? 32 : 32 + 64, tip: 6", 'oracol',
  'DXF: X și Y întoarse')
# Unealta, în browser.
o('B01', T, "    const axa: AxaPozitie = Math.abs(dy) >= Math.abs(dx) ? 'x' : 'y';", "    const axa: AxaPozitie = Math.abs(dy) >= Math.abs(dx) ? 'y' : 'x';", 'e2e',
  'linia în sus dă Y, nu X')
o('B02', T, "    return { fel: 'pozitie', capete: zero ? [a, zero] : [a], linie: { d: axa === 'x' ? dy : dx }, axa };",
  "    return { fel: 'pozitie', capete: [a], linie: { d: axa === 'x' ? dy : dx }, axa };", 'e2e',
  'zero-ul ales nu intră în cotele noi')
o('B03', T, "          setZeroPoz(z && Math.hypot(z.p.x - c.p.x, z.p.y - c.p.y) <= TOLERANTA_PX / s.vedere.scara ? null : c);", "          setZeroPoz(c);", 'e2e',
  'Shift + clic pe zero nu te întoarce la originea foii')
o('B04', T, "    const noi = coteGauri(doc, indexFoaie, selectie, distanta, stil, cote, setari.comportament.legate);",
  "    const noi = coteGauri(doc, indexFoaie, selectie, distanta, stil, [], setari.comportament.legate);", 'e2e',
  '„Cotează găurile” a doua oară pune cotele din nou')
o('B05', T, "z.p.y - c.p.y) <= TOLERANTA_PX / s.vedere.scara ? null : c);", "z.p.y - c.p.y) < 1e-9 ? null : c);", 'e2e',
  'recenzia: un zero liber nu se mai scoate (clicul cade cu un pixel alături)')
o('B06', T, "    setZeroPoz(null);\n  }, [idFoaie]);", "  }, [idFoaie]);", 'e2e',
  'recenzia: zero-ul ales trece pe foaia nouă')

SETURI = {
    'unit': ['test/unit/cote.pozitie.test.ts', 'test/unit/cote.pozitie.felul.test.ts'],
    'oracol': ['test/otravuri/oracol-cote.ts'],
}
E2E = ['test/e2e/cote.pozitie.spec.ts']
