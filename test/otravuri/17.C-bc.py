# Lista de otrăvuri a feliilor 17.C↑b și 17.C↑c (banca de burghie în Setări și gruparea găurilor; ADR 0309 §2, §4), 05.12.2026,
# alese de autor: modelul băncii (judecata codurilor, cele rezervate, marginile, numerele și locurile duble, banca pornită fără burghie, citirea
# din browser), burghiul nou, secțiunea din Setări și planul coborârilor (diametrul, siguranța sculei din ax, dz-ul comun, poziția,
# alegerea lacomă și ordinea ei, perechile). Plus un martor, care nu schimbă nimic și trebuie să scape. Se rulează cu
# `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


BM = 'src/model/bancaBurghie.ts'
SB = 'src/app/setariBanca.ts'
ST = 'src/app/Setari.tsx'
BP = 'src/cam/bancaPlan.ts'

o('K00', BM, "export const BANCA_IMPLICITA: BancaBurghie = { pornita: false, burghie: [], pornire: '', oprire: '', pauza: 0.5 };",
  "export const BANCA_IMPLICITA: BancaBurghie = { pornita: false, burghie: [], pornire: '', oprire: '', pauza: 0.5 };\nconst NEFOLOSIT = 1;", 'banca',
  'martorul: o constantă nefolosită (trebuie să scape)')
# ── Modelul ────────────────────────────────────────────────────────────────────────────────────────────────────────────
o('K01', BM, "  const m = /^M(\\d{1,3})(?: [PQE]\\d{1,4})*$/.exec(c);", "  const m = /^M(\\d{1,4})(?: [PQE]\\d{1,4})*$/.exec(c);", 'banca', 'M cu patru cifre trece')
o('K02', BM, "  const m = /^M(\\d{1,3})(?: [PQE]\\d{1,4})*$/.exec(c);", "  const m = /^M(\\d{1,3})(?: [PQEX]\\d{1,4})*$/.exec(c);", 'banca', 'un cod cu X (o mișcare) trece')
o('K03', BM, "  const m = /^M(\\d{1,3})(?: [PQE]\\d{1,4})*$/.exec(c);", "  const m = /M(\\d{1,3})(?: [PQE]\\d{1,4})*$/.exec(c);", 'banca', 'fără ancora de început: „G0 M62 P1” trece')
o('K23', BM, "export const CODURI_REZERVATE: readonly number[] = [0, 1, 2, 3, 4, 5, 6, 30, 60, 61];",
  "export const CODURI_REZERVATE: readonly number[] = [0, 1, 2, 3, 4, 5, 6, 60, 61];", 'banca', 'M30 (sfârșitul programului) trece ca un cod al băncii')
o('K24', BM, "  return m !== null && !CODURI_REZERVATE.includes(Number(m[1]));", "  return m !== null && !CODURI_REZERVATE.includes(Number(m[0]));", 'banca',
  'codurile rezervate judecate pe tot textul (cu zerouri în față, M06 trece)')
o('K04', BM, "    if (!(Number.isInteger(u.numar) && u.numar >= 1 && u.numar <= MARGINI_BANCA.burghie) || numere.has(u.numar)) rez.push({ camp: 'numar', burghiu: k });",
  "    if (!(Number.isInteger(u.numar) && u.numar >= 1 && u.numar <= MARGINI_BANCA.burghie)) rez.push({ camp: 'numar', burghiu: k });", 'banca', 'numerele duble trec')
o('K05', BM, "    if (!inMargini(u.dx, MARGINI_BANCA.decalaj) || locuri.has(loc)) rez.push({ camp: 'dx', burghiu: k });",
  "    if (!inMargini(u.dx, MARGINI_BANCA.decalaj)) rez.push({ camp: 'dx', burghiu: k });", 'banca', 'două burghie în același loc trec')
o('K06', BM, "  if (b.burghie.length > MARGINI_BANCA.burghie || (b.pornita && b.burghie.length === 0)) {",
  "  if (b.burghie.length > MARGINI_BANCA.burghie) {", 'banca', 'banca pornită fără burghie trece')
o('K07', BM, "    if (!(finit(u.unghi) && u.unghi >= MARGINI_BANCA.unghiMinim && u.unghi <= MARGINI_BANCA.unghiMaxim)) rez.push({ camp: 'unghi', burghiu: k });\n", '', 'banca',
  'unghiul vârfului nejudecat')
o('K08', BM, "  if (b.pornire !== '' && !codBancaBun(b.pornire)) rez.push({ camp: 'pornire' });", "  if (b.pornire !== '' && !codBancaBun(b.oprire)) rez.push({ camp: 'pornire' });", 'banca',
  'pornirea judecată după codul opririi')
o('K09', BM, "  if (!obiect(x) || typeof x['pornita'] !== 'boolean' || !Array.isArray(x['burghie'])) return null;",
  "  if (!obiect(x) || !Array.isArray(x['burghie'])) return null;", 'banca', 'o „pornită” care nu e boolean trece la citire')
# ── Burghiul nou ───────────────────────────────────────────────────────────────────────────────────────────────────────
o('K10', SB, "    numar, dx: ultim ? ultim.dx + 32 : 0, dy: ultim ? ultim.dy : 0, dz: 0, diametru: 5, unghi: 118,",
  "    numar, dx: ultim ? ultim.dx : 0, dy: ultim ? ultim.dy : 0, dz: 0, diametru: 5, unghi: 118,", 'e2e', 'burghiul nou peste ultimul')
o('K11', SB, "    coboara: `M64 P${numar}`, ridica: `M65 P${numar}`,", "    coboara: `M64 P${numar}`, ridica: `M64 P${numar}`,", 'e2e', 'ridicarea cu codul coborârii')
# ── Secțiunea din Setări ───────────────────────────────────────────────────────────────────────────────────────────────
o('K12', ST, "  const gresit = !(gol && valoare === '') && !codBancaBun(valoare);", "  const gresit = valoare === '';", 'e2e', 'un cod greșit nu e spus')
# 3.Bs (23.12): mutată pe codul de azi (b16fb6638, c01a386ba: „masina” și „mandrina” intră în lista secțiunilor)
o('K13', ST, "export const SECTIUNI_SETARI = ['cote', 'panza', 'bara', 'masina', 'banca', 'mandrina'] as const;",
  "export const SECTIUNI_SETARI = ['cote', 'panza', 'bara', 'masina', 'mandrina'] as const;", 'e2e',
  'secțiunea lipsește din Setări')
# ── Planul ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
o('K14', BP, "const potrivit = (b: Burghiu, g: GauraBanca): boolean => Math.abs(b.diametru - g.diametru) <= TOLERANTA_GAURA && -g.adancime - b.dz >= 0;",
  "const potrivit = (b: Burghiu, g: GauraBanca): boolean => Math.abs(b.diametru - g.diametru) <= TOLERANTA_GAURA;", 'plan',
  'scula din ax intră în material: gaura prea adâncă pentru bancă e luată')
o('K15', BP, "const potrivit = (b: Burghiu, g: GauraBanca): boolean => Math.abs(b.diametru - g.diametru) <= TOLERANTA_GAURA && -g.adancime - b.dz >= 0;",
  "const potrivit = (b: Burghiu, g: GauraBanca): boolean => Math.abs(b.diametru - g.diametru) <= 1 && -g.adancime - b.dz >= 0;", 'plan',
  'un burghiu de alt diametru pe gaură')
o('K16', BP, '      if (u.dz !== b.dz) continue;\n      ', '', 'plan', 'burghie cu dz diferit coboară împreună')
o('K17', BP, '    const x = g.x - b.dx, y = g.y - b.dy;', '    const x = g.x + b.dx, y = g.y + b.dy;', 'plan', 'poziția axului cu decalajul cu semnul greșit')
o('K18', BP, "  if (a.perechi.length !== b.perechi.length) return a.perechi.length > b.perechi.length;",
  "  if (a.perechi.length !== b.perechi.length) return a.perechi.length < b.perechi.length;", 'plan', 'cele mai puține găuri întâi')
o('K19', BP, "    if (x !== y) return x < y;", "    if (x !== y) return x > y;", 'plan', 'la egalitate, burghiele cu numerele mari')
o('K20', BP, "  return a.y !== b.y ? a.y < b.y : a.x < b.x;", "  return a.x !== b.x ? a.x < b.x : a.y < b.y;", 'plan', 'la egalitate, întâi pe X')
# 3.Bs (23.12): K21 și K22 mutate pe codul de azi (430d04fbe: planBanca caută găurile într-un index de celule, iar algoritmul
# vechi stă doar ca martor copiat în `banca.plan.viteza.test.ts`; triajul le mutase acolo, pe copia probei, nu pe cod).
o('K21', BP, "q.adancime === g.adancime && q.pas === g.pas && q.retragere === g.retragere",
  "q.adancime === g.adancime && q.pas === g.pas", 'plan', 'găuri cu altă retragere împreună')
o('K22', BP, "      for (const i of indiciDupaId.get(p.gaura) ?? []) vie[i] = false;",
  "      if (p === cea.perechi[0]) for (const i of indiciDupaId.get(p.gaura) ?? []) vie[i] = false;", 'plan',
  'doar prima gaură a coborârii pleacă: celelalte găurite de două ori')

SETURI = {
    'banca': ['test/unit/banca.model.test.ts'],
    'plan': ['test/unit/banca.plan.test.ts'],
}
# Setul „e2e” e lista `E2E` (scripts/otravuri.py): fără ea, Playwright ar rula toată suita, pe un lucrător.
E2E = ['test/e2e/banca.setari.spec.ts']
# 3.Bs (23.12): ancorele unor otrăvuri, mutate pe codul de azi de triaj (doar spațiile sau fișierul s-au schimbat, ori ancora apărea de mai multe ori): K16, K17
# (K21 și K22, mutate din nou de mână, pe `src/cam/bancaPlan.ts`).
