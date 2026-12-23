# Lista de otrăvuri a feliei 20.1↑c, părțile fără document (3D din modele, ADR 0350 §2, §4, §8), 29.11.2026, alese de autor:
# baza modelelor (rețelele citite din texte, ce se șterge), celula aleasă singură, previzualizarea din workerul modelului și
# ușa modelelor. Fereastra „Model 3D” are setul e2e (proba ei în `test/e2e/model3d.spec.ts`).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), după commit, într-o clonă.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


MS = 'src/app/modelStocare.ts'
CA = 'src/model3d/camp.ts'
CM = 'src/jobs/calculModel.ts'
FI = 'src/io/formatImport.ts'
FM = 'src/app/FereastraModel.tsx'
IC = 'src/app/ImportConectat.tsx'

# ── Baza modelelor ──────────────────────────────────────────────────────────────────────────────────────────────────
o('B01', MS, "    if (o['tip'] === 'model' && typeof r === 'string' && AMPRENTA.test(r)) s.add(r);",
  "    if (typeof r === 'string' && AMPRENTA.test(r)) s.add(r);", 'stocare', 'orice obiect cu „retea” e un model')
o('B02', MS, "    if (o['tip'] === 'model' && typeof r === 'string' && AMPRENTA.test(r)) s.add(r);",
  "    if (o['tip'] === 'model' && typeof r === 'string') s.add(r);", 'stocare', 'o amprentă care nu arată ca una e folosită')
o('B03', MS, '    for (const v of Object.values(o)) umbla(v, adancime + 1);', '', 'stocare', 'modelele din grupuri nu se văd')
o('B05', MS, '  for (const r of pastrate) if (r.la < pana && !folosite.has(r.amprenta)) s.push(r.amprenta);',
  '  for (const r of pastrate) if (!folosite.has(r.amprenta)) s.push(r.amprenta);', 'stocare', 'se șterg și rețelele puse de curând')
o('B06', MS, '  for (const r of pastrate) if (r.la < pana && !folosite.has(r.amprenta)) s.push(r.amprenta);',
  '  for (const r of pastrate) if (r.la < pana) s.push(r.amprenta);', 'stocare', 'se șterg și rețelele folosite')

# ── Ușa modelelor ───────────────────────────────────────────────────────────────────────────────────────────────────
# 3.Bs (23.12): U01–U03 mutate pe codul de azi (757be427d, cf63ecb5e, f73802a56, d1c8b599d: o singură expresie pentru toate
# extensiile modelelor, plus MIME_ALTE); ancorele lasă lista extensiilor afară, ca un format nou să nu le golească
o('U01', FI, ")$/i.test(nume) || MIME_STL", ")/i.test(nume) || MIME_STL", 'stocare',
  '„.stl” oriunde în nume')
o('U02', FI, ")$/i.test(nume) || MIME_STL", ")$/.test(nume) || MIME_STL", 'stocare',
  '„.STL” cu majuscule nu e model')
o('U03', FI, "test(nume) || MIME_STL.includes(tip) || MIME_ALTE.includes(tip);", "test(nume);", 'stocare', 'tipul MIME nu contează')

# ── Celula aleasă singură ───────────────────────────────────────────────────────────────────────────────────────────
o('A01', CA, '  const x = Math.max(marime[0], marime[1]) / 4000;', '  const x = Math.max(marime[0], marime[1], marime[2]) / 4000;', 'celula',
  'înălțimea decide celula')
o('A02', CA, '  const x = Math.max(marime[0], marime[1]) / 4000;', '  const x = Math.max(marime[0], marime[1]) / 2000;', 'celula', 'latura / 2000')
o('A03', CA, '      if (v >= x) return v;', '      if (v > x) return v;', 'celula', 'o valoare exact din șir sare la următoarea')
o('A04', CA, 'const TREPTE_CELULA = [1, 2, 2.5, 5] as const;', 'const TREPTE_CELULA = [1, 2, 5] as const;', 'celula', 'fără 0,25')
o('A05', CA, '  if (!(x > CELULA_AUTOMATA_MINIMA) || !Number.isFinite(x)) return CELULA_AUTOMATA_MINIMA;',
  '  if (!(x > CELULA_AUTOMATA_MINIMA)) return CELULA_AUTOMATA_MINIMA;', 'celula', 'o cutie infinită: bucla fără capăt (cade pe timp)')
o('A06', CA, 'export const CELULA_AUTOMATA_MINIMA = 0.05;', 'export const CELULA_AUTOMATA_MINIMA = 0.01;', 'celula', 'minimul 0,01')

# ── Previzualizarea din worker ──────────────────────────────────────────────────────────────────────────────────────
o('P01', CM, '    const cp = Math.max(c.celula, Math.max(cutie.marime[0], cutie.marime[1]) / LATURA_PREVIZ);', '    const cp = c.celula;',
  'nucleu', 'previzualizarea la celula care se taie (grila mare)')
o('P02', CM, '    const cp = Math.max(c.celula, Math.max(cutie.marime[0], cutie.marime[1]) / LATURA_PREVIZ);',
  '    const cp = Math.max(cutie.marime[0], cutie.marime[1]) / LATURA_PREVIZ;', 'nucleu', 'o celulă cerută mai mare e ignorată')
o('P03', CM, "      raspuns: { tip: 'previzualizare', ok: true, ...g, marime: cutie.marime, umbrit, celulaPreviz: cp, z: intervalZ(v) },",
  "      raspuns: { tip: 'previzualizare', ok: true, nx: f.nx, ny: f.ny, marime: cutie.marime, umbrit, celulaPreviz: cp, z: intervalZ(v) },",
  'nucleu', 'grila spusă e a previzualizării, nu a tăierii')
o('P04', CM, "  if (rauG !== null) return { raspuns: { tip: c.tip, ok: false, motiv: rauG }, transfer: [] };",
  "  if (rauG !== null && c.tip === 'camp') return { raspuns: { tip: c.tip, ok: false, motiv: rauG }, transfer: [] };", 'nucleu',
  'previzualizarea nu-și judecă celula')

# ── Fereastra „Model 3D” (e2e) ──────────────────────────────────────────────────────────────────────────────────────
o('F01', FM, '    const u = UNITATI[unitate] * s,', '    const u = UNITATI[unitate],', 'e2e', 'precizia automată ignoră mărimea')
o('F02', FM, "    unitate, fata, tura, ...(oglX ? { oglX } : {}),", "    unitate, fata, ...(oglX ? { oglX } : {}),", 'e2e', '„Rotește 90°” nu rotește')
# 3.Bs (23.12): mutată pe codul de azi (cf63ecb5e: cheia refuzului vine din `cheieRefuzCitire`, după formatul fișierului)
o('F03', FM, "      setCitit(r.ok ? r : { ok: false, motiv: cheieRefuzCitire(format, r.motiv, r.triunghiuri), ...(r.triunghiuri === undefined ? {} : { n: r.triunghiuri }) });",
  "      setCitit(r.ok ? r : { ok: false, motiv: 'import.model.refuz.altul' });", 'e2e', 'refuzul fără motivul lui')
o('F04', FM, "                  {citit.scoase > 0 && <p className=\"mic\" data-testid=\"model-scoase\">", "                  {citit.scoase > 9 && <p className=\"mic\" data-testid=\"model-scoase\">",
  'e2e', 'triunghiurile scoase nespuse')
o('F05', FM, '  const schimbaUnitate = (u: Unitate): void => {\n    unitateTinuta = u;\n    setUnitate(u);\n    setCelulaScrisa(null);',
  '  const schimbaUnitate = (u: Unitate): void => {\n    unitateTinuta = u;\n    setUnitate(u);', 'e2e',
  'o precizie scrisă rămâne după schimbarea unității (prinsă doar dacă proba scrie întâi precizia)')
o('F06', IC, "  if (esteModel(f.name, f.type)) {\n    return f.size > OCTETI_MODEL",
  "  if (false) {\n    return f.size > OCTETI_MODEL", 'e2e', 'un STL refuzat ca tip necunoscut')

o('F07', 'src/app/App.tsx', "      import('./modelStocare.ts').then((m) => m.curataLaPornire(curenta.current.istoric.doc)).catch(cadere);\n", '', 'e2e',
  'rețelele nefolosite nu se curăță la pornire')

SETURI = {
    'stocare': ['test/unit/model3d.stocare.test.ts'],
    'celula': ['test/unit/model3d.celula.test.ts'],
    'nucleu': ['test/unit/model3d.nucleu.test.ts'],
}
E2E = ['test/e2e/model3d.spec.ts']
