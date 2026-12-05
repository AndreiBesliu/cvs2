# Lista de otrăvuri a feliei 17.B↑b („Taie cu ghilotina”, tăieturile drepte comune; ADR 0308 §2), 05.12.2026, alese de autor:
# liniile (jumătatea de freză, linia comună, golul sub freză, ajustarea piesei scunde, direcția primei despărțiri, ordinea,
# conturul), dreptunghiul recunoscut, refuzurile și comenzile (profilul scos, latura și despărțirea liniilor). Prinse de probele
# pe hârtie și pe oracolul simulării (setul „u”), iar meniul de e2e. Plus un martor. Se rulează cu `scripts/otravuri.py`
# (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


GH = 'src/model/ghilotina.ts'
ED = 'src/app/Editare.tsx'

o('G00', GH, 'export const TOL_GHILOTINA = 0.01;', 'export const TOL_GHILOTINA = 0.01;\nconst NEFOLOSIT_G = 1;', 'u', 'martorul (trebuie să scape)')
o('G01', GH, '  const R = D / 2;\n  const bloc', '  const R = D;\n  const bloc', 'u', 'liniile la o freză întreagă de margini, nu la jumătate')
o('G02', GH, '      if (q - p <= TOL_GHILOTINA) {', '      if (false) {', 'u', 'fără linia comună: două linii suprapuse')
o('G03', GH, "      if (l - h < D - TOL_GHILOTINA) return 'distanta';\n", '', 'u', 'un gol sub freză primit')
o('G04', GH, '        if (lo(b, a) - R > lo(reg, a) + TOL_GHILOTINA) linie(a, lo(b, a) - R, reg, treapta);\n        if (hi(b, a) + R < hi(reg, a) - TOL_GHILOTINA) linie(a, hi(b, a) + R, reg, treapta);',
  '', 'u', 'fără tăietura de ajustare a unei piese mai scunde decât banda')
o('G05', GH, "  const m = taie(zona, cutii, zona.x1 - zona.x0 >= zona.y1 - zona.y0 ? 'y' : 'x', 1);",
  "  const m = taie(zona, cutii, zona.x1 - zona.x0 >= zona.y1 - zona.y0 ? 'x' : 'y', 1);", 'u', 'prima despărțire peste latura lungă')
o('G06', GH, '  return { ok: true, linii: linii.map((l, i) => ({ l, i })).sort((p, q) => q.l.treapta - p.l.treapta || p.i - q.i).map((x) => x.l) };',
  '  return { ok: true, linii };', 'u', 'liniile în ordinea în care au ieșit, nu cele adânci întâi')
o('G07', GH, "  linii.push({ x0: zona.x0, y0: zona.y0, x1: zona.x1, y1: zona.y0, treapta: 0 }, { x0: zona.x1, y0: zona.y0, x1: zona.x1, y1: zona.y1, treapta: 0 },",
  "  linii.push({ x0: zona.x1, y0: zona.y0, x1: zona.x1, y1: zona.y1, treapta: 0 },", 'u', 'fără latura de jos a conturului')
o('G08', GH, "  if (!c.inchis || v.length !== 4 || c.varfuri.some((x) => x.s.tip !== 'L') || !v.every(colt)) return null;",
  "  if (!c.inchis || v.length !== 4 || c.varfuri.some((x) => x.s.tip !== 'L')) return null;", 'u', 'un dreptunghi rotit oblic primit')
o('G09', GH, "  for (const f of doc.foi) for (const i of f.instante) if (!alese.has(i.id) && d.some((x) => x.piesa.id === i.piesa)) return { ok: false, motiv: 'legata' };\n",
  '', 'u', 'o piesă pusă și în altă parte primită')
o('G10', GH, '  const aceeasi = (o: Operatie): boolean => o.scula.numar === p0.scula.numar && o.scula.diametru === p0.scula.diametru',
  '  const aceeasi = (o: Operatie): boolean => o.scula.numar === p0.scula.numar', 'u', 'freze cu diametre diferite primite')
o('G11', GH, "  if (d.some((x) => x.profil.adancime < foaie.stoc.grosime - 1e-9)) return { ok: false, motiv: 'adancime' };\n", '', 'u',
  'un profil sub grosime primit')
o('G12', GH, "  if (d.some((x) => x.profil.urechi !== null)) return { ok: false, motiv: 'urechi' };\n", '', 'u', 'urechile pierdute pe tăcute')
o('G13', GH, "    adancime, pas: o.pas, urechi: null, rampa: null, intrari: null, colturi: null, despartire: true,",
  "    adancime, pas: o.pas, urechi: null, rampa: null, intrari: null, colturi: null,", 'u', 'liniile nemarcate despărțire')
o('G14', GH, "    id: 'ghilotina', tip: 'profil', noduri: copii.map((c) => c.id), scula: structuredClone(o.scula), latura: 'pe-linie', sens: o.sens,",
  "    id: 'ghilotina', tip: 'profil', noduri: copii.map((c) => c.id), scula: structuredClone(o.scula), latura: 'stanga', sens: o.sens,", 'u',
  'liniile tăiate pe o parte, nu pe linie')
o('G15', GH, "    comenzi.push({ tip: 'inlocuieste-piesa', vechi: p, nou: { ...p, operatii: p.operatii.filter((o) => o !== ext) } });",
  "    comenzi.push({ tip: 'inlocuieste-piesa', vechi: p, nou: { ...p, operatii: [...p.operatii] } });", 'u', 'profilul exterior rămâne')
o('E01', ED, "      { id: 'ghilotina', eticheta: t('actiune.ghilotina'), activ: selectie.length > 0 && poate, ruleaza: () => { din('document.ghilotina'); } },",
  "      { id: 'ghilotina', eticheta: t('actiune.ghilotina'), activ: selectie.length > 0 && poate, ruleaza: () => { din('document.duplica-selectia'); } },", 'e2e',
  'meniul rulează altă acțiune')

SETURI = {
    'u': ['test/unit/ghilotina.test.ts'],
}
E2E = ['test/e2e/asezare.spec.ts']
