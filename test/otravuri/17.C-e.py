# Lista de otrăvuri a feliei 17.C↑e (ADR 0309 §3): gruparea băncii, repede, cu același plan (`bancaPlan.ts`), și planul băncii
# spus de fereastra exportului înainte de Exportă (`bancaFereastra.ts`, `DialogExport.tsx`), alese de autor. Prinse de
# `banca.plan.viteza.test.ts`, `banca.plan.test.ts` și `banca.fereastra.test.ts` (setul „u”) și de `banca.plan.spec.ts`
# (setul „e2e”). Plus un martor.
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


P = 'src/cam/bancaPlan.ts'
F = 'src/app/bancaFereastra.ts'
D = 'src/ui/DialogExport.tsx'

o('E00', P, 'const CELULA = 1;', 'const CELULA = 1;\nconst NEFOLOSIT_E = 1;', 'u', 'martorul (trebuie să scape)')
o('E01', P, '    const x0 = celula(px - 2 * EPS_LOC), x1 = celula(px + 2 * EPS_LOC), y0 = celula(py - 2 * EPS_LOC), y1 = celula(py + 2 * EPS_LOC);',
  '    const x0 = celula(px), x1 = celula(px), y0 = celula(py), y1 = celula(py);', 'u',
  'doar celula vârfului: o gaură la EPS_LOC, de cealaltă parte a marginii celulei, nu mai e găsită')
o('E02', P, '          if (vie[i] && q.adancime === g.adancime', '          if (q.adancime === g.adancime', 'u',
  'găurile plecate sunt găsite din nou')
o('E03', P, '      for (const [i, j] of folosita.get(p.gaura) ?? []) candidati[i]![j] = undefined;\n', '', 'u',
  'candidații cu o gaură plecată rămân ținuți')
o('E04', P, '          if (cea !== -1 && i >= cea) break;\n', '', 'u',
  'dintre găurile bune ia ultima din celulă, nu prima din listă')
o('E05', P, '      if (h) { perechi.push({ burghiu: u.numar, gaura: h.id }); luate.add(h.id); }',
  '      if (h) { perechi.push({ burghiu: u.numar, gaura: h.id }); }', 'u', 'aceeași gaură, la două burghie')
o('E06', P, '        const b = ordonate[j]!;\n        if (!potrivit(b, g)) continue;', '        const b = ordonate[j]!;', 'u',
  'candidați și din burghiele care nu se potrivesc cu gaura')
o('F01', F, '    gauri += p.coborari.reduce((n, x) => n + x.perechi.length, 0);', '    gauri += lista.length;', 'u',
  'numără și găurile rămase frezei')
o('F02', F, '  if (problemeBanca(banca).length > 0) return \'gresita\';\n', '', 'u', 'banca cu greșeli nu e spusă')
o('F03', F, '          if (!aceleasiValori(g, h) && Math.hypot(g.x - h.x, g.y - h.y) <= 2 * EPS_LOC) return true;',
  '          if (!aceleasiValori(g, h) && Math.hypot(g.x - h.x, g.y - h.y) <= 2 * EPS_LOC) return false;', 'u',
  'găurile suprapuse cu alte valori nu opresc numărul coborârilor')
o('F04', F, '  return false;\n}', '  return true;\n}', 'u', 'coborârile nu se spun niciodată')
o('F05', F, '      if (l) l.push(c); else cercuri.set(cheie, [c]);', '      if (!l) cercuri.set(cheie, [c]);', 'u',
  'doar prima instanță a piesei')
o('F06', F, '      const c = { id: `${cheie}@${e.idLume}`, x: e.matrice.e, y: e.matrice.f,',
  '      const c = { id: `${cheie}@${e.idLume}`, x: e.matrice.f, y: e.matrice.e,', 'u', 'centrul cercului cu X și Y schimbate')
o('F07', F, "        if (felGaurire(c.diametru, r.diametruScula, r.burghiu) !== 'ciocanire') continue;\n", '', 'u',
  'și găurile în elice merg la bancă')
o('F08', F, '      const adancime = adancimeTaiata({ tip: \'gaurire\', adancime: r.adancime, incrustatie: \'fara\' }, f.grosime, supracursa, prinFoaie);',
  '      const adancime = r.adancime;', 'e2e', 'supracursa uitată: gaura cât foaia pare să încapă sub bancă')
o('D01', D, '    return [{ cheie: o.cheie, diametruScula: d, burghiu:', '    return [{ cheie: o.cheie, diametruScula: 5, burghiu:', 'e2e',
  'freza scrisă în fereastră nu ajunge la plan')
o('D02', D, '  const planB = useMemo(() => planBanca?.({ randuri: randuriBanca, toateFoile: toate, supracursa: supracursaBanca, prinFoaie: prinFoaieBanca }), [planBanca, cheieBanca]);',
  '  const planB = useMemo(() => planBanca?.({ randuri: randuriBanca, toateFoile: toate, supracursa: supracursaBanca, prinFoaie: prinFoaieBanca }), [planBanca]);',
  'e2e', 'planul nu se reface la o schimbare din fereastră')
o('D03', D, "  if (p.gauri === 0) return t('export.banca.niciuna');\n", '', 'e2e', 'zero găuri spus ca „0 găuri, în 0 coborâri”')
o('D04', D, "          ? <p className=\"avertisment\" data-nota=\"banca-gresita\">{t('export.banca.gresita')}</p>",
  "          ? null", 'e2e', 'banca cu greșeli, nespusă')

SETURI = {
    'u': ['test/unit/banca.plan.viteza.test.ts', 'test/unit/banca.plan.test.ts', 'test/unit/banca.fereastra.test.ts'],
}
E2E = ['test/e2e/banca.plan.spec.ts']
