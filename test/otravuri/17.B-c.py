# Lista de otrăvuri a feliei 17.B↑c (partea ghilotinei pe placa etapei 17, placa 17; ADR 0308), 05.12.2026, alese de autor:
# documentul plăcii (latura și adâncimea profilelor exterioare, pasul, dreptunghiurile alese pentru „Taie cu ghilotina”) și
# regulile ghilotinei pe care le citește placa (linia comună la un gol cât freza, ajustarea marginilor rămase, zona cu R,
# ordinea de la treapta cea mai adâncă la contur, pasul și adâncimea despărțirii). Fiecare trebuie prinsă de probele plăcii
# (setul „placa17”: cotele prezise de oracolul simulării și liniile pe hârtie, pe exportul proaspăt), nu de proba de aur, care
# cade la orice schimbare a programelor. Plus un martor, care nu schimbă nimic și trebuie să scape. Se rulează cu
# `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


PG = 'test/placi/placa-17/genereaza.ts'
GH = 'src/model/ghilotina.ts'

o('C00', PG, "export const BAZA = 'placa-17';", "export const BAZA = 'placa-17';\nconst NEFOLOSIT = 1;", 'placa17',
  'martorul: o constantă nefolosită (trebuie să scape)')
# ── Documentul plăcii ──────────────────────────────────────────────────────────────────────────────────────────────────
o('C01', PG, "tip: 'profil', latura: 'exterior', sens: 'urcare', ...fara, scula: { ...FREZA_PLATA },",
  "tip: 'profil', latura: 'interior', sens: 'urcare', ...fara, scula: { ...FREZA_PLATA },", 'placa17',
  'dreptunghiurile tăiate pe dinăuntru: nu sunt piese de despărțit')
o('C02', PG, "  pas: 6,\n  dreptunghiuri: [", "  pas: 9,\n  dreptunghiuri: [", 'placa17', 'pasul 9: mai adânc pe trecere decât cel cerut (6)')
o('C03', PG, "  const plan = planGhilotina(u.doc, ids, 'f1');", "  const plan = planGhilotina(u.doc, ids.slice(0, 3), 'f1');", 'placa17',
  'd4 lăsat afară: rămâne cu profilul lui, liniile altele')
# ── Regulile ghilotinei ────────────────────────────────────────────────────────────────────────────────────────────────
o('C04', GH, '      if (q - p <= TOL_GHILOTINA) {', '      if (q - p < -1) {', 'placa17',
  'golul cât freza tăiat cu două linii (suprapuse), nu cu una')
o('C05', GH, '        if (lo(b, a) - R > lo(reg, a) + TOL_GHILOTINA) linie(a, lo(b, a) - R, reg, treapta);',
  '        if (false) linie(a, lo(b, a) - R, reg, treapta);', 'placa17', 'marginea de jos a lui d4 nu se ajustează: d4 rămâne legat')
o('C06', GH, '  return { ok: true, linii: linii.map((l, i) => ({ l, i })).sort((p, q) => q.l.treapta - p.l.treapta || p.i - q.i)',
  '  return { ok: true, linii: linii.map((l, i) => ({ l, i })).sort((p, q) => p.l.treapta - q.l.treapta || p.i - q.i)', 'placa17',
  'conturul întâi: blocul se desprinde înaintea liniilor dinăuntru')
o('C07', GH, '  const zona: CutieGh = { x0: bloc.x0 - R, y0: bloc.y0 - R, x1: bloc.x1 + R, y1: bloc.y1 + R };',
  '  const zona: CutieGh = { x0: bloc.x0 - D, y0: bloc.y0 - D, x1: bloc.x1 + D, y1: bloc.y1 + D };', 'placa17',
  'zona cu D, nu cu R: conturul la 3 mm de piese, nu pe ele')
o('C08', GH, '      const p = h + R, q = l - R;', '      const p = h + R + 0.5, q = l - R;', 'placa17',
  'linia comună mutată cu 0,25 spre grupul de după')
o('C09', GH, '    adancime, pas: o.pas, urechi: null,', '    adancime, pas: o.pas * 2, urechi: null,', 'placa17',
  'despărțirea cu pasul dublu (12): mai adânc pe trecere decât cel cerut')

SETURI = {
    'placa17': ['test/unit/placa17.test.ts'],
}
