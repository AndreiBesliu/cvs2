# Lista de otrăvuri a feliei 21.B↑e (ADR 0393 §4, §6): „Unde nu ajunge freza” pe planșă. Partea pură (culorile și rândurile
# măștii, mărimea ei pe foaie, imaginile pe fiecare instanță, locurile foii, cheia măștii: setul „u”); apoi, pe aplicația
# construită, harta pe planșă a unui model și a unui relief și comutatorul din panou (setul „e2e”). Plus un martor.
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


P = 'src/app/inaccesibilPlansa.ts'
K = 'src/app/inaccesibilPlansaCalcul.ts'
F = 'src/app/ReliefuriFoii.tsx'
M = 'src/app/inaccesibileModel.ts'
PP = 'src/app/PanouProprietati.tsx'

o('E00', P, 'export const LATURA_HARTA = 1024;', 'export const LATURA_HARTA = 1024;\nconst NEFOLOSIT_E = 1;', 'u', 'martorul (trebuie să scape)')
o('E01', P, '    const rand = h - 1 - j;', '    const rand = j;', 'u', 'rândurile neîntoarse (masca pusă cu susul în jos)')
o('E02', P, '  [MASCA.ascuns, CULOARE_ASCUNS], [MASCA.ingust, CULOARE_PESTE],', '  [MASCA.ascuns, CULOARE_NEJUDECAT], [MASCA.ingust, CULOARE_PESTE],', 'u',
  'ascunsul cu culoarea nejudecatului')
o('E03', P, '      if (!c) continue;', '      if (!c) { p[4 * ((h - 1 - j) * w + i) + 3] = 255; continue; }', 'u', 'o celulă fără cod, opacă (neagră)')
o('E04', P, '  return { cheie, w, h, L: w * k * celula, H: h * k * celula, rgba: rgbaInaccesibil(m, w, h) };',
  '  return { cheie, w, h, L: w * celula, H: h * celula, rgba: rgbaInaccesibil(m, w, h) };', 'u', 'mărimea pe foaie fără factorul k')
o('E05', P, '  if (!ceva) return null;\n', '', 'u', 'o mască goală tot desenată')
o('E06', P, '      opacitate: OPACITATE_INACCESIBIL, octeti: null,', '      opacitate: 1, octeti: null,', 'u', 'harta opacă (umbrirea nu se mai vede)')
o('E07', P, "      ...(a.oglindita ? { oglindita: true } : {}), cuSelectia: true,", '      cuSelectia: true,', 'u', 'oglinda elementului pierdută')
o('E08', P, '    const x = masti.get(l.slot);\n    if (!x) return [];',
  '    const x = masti.get(l.slot);\n    if (!x || l !== locuri.find((y) => y.slot === l.slot)) return [];', 'u', 'doar prima instanță a unui loc')
o('E09', P, '    const m = e.matrice, s = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));', '    const m = e.matrice, s = 1;', 'u', 'scara locului pierdută')
o('E10', P, "    if (e.forma.tip === 'relief') return [{ ...comun, fel: 'relief', forma: e.forma }];\n", '', 'u', 'reliefurile sărite')
o('E11', K, '  return JSON.stringify([x.cheie, x.s, x.freze]);', '  return JSON.stringify([x.cheie, x.s]);', 'u', 'cheia măștii fără freze')
o('E12', K, '  return JSON.stringify([x.cheie, x.s, x.freze]);', '  return JSON.stringify([x.cheie, x.freze]);', 'u', 'cheia măștii fără scară')
o('E13', K, '  return JSON.stringify([x.cheie, x.s, x.freze]);', '  return JSON.stringify([x.cheie, x.s, x.freze, x.vazute]);', 'u',
  'cheia măștii cu numărul T (un T nou ar socoti din nou)')

o('F01', F, '    onImagini(m.length === 0 && x.length === 0 ? r : [...r, ...m, ...x]);', '    onImagini(m.length === 0 ? r : [...r, ...m]);', 'e2e',
  'harta nu ajunge pe planșă')
o('F02', K, '      const m = mascaPlansa(cheie, j.m, Math.ceil(f.nx / k), Math.ceil(f.ny / k), k, f.celula);',
  '      const m = mascaPlansa(cheie, j.m, Math.ceil(f.nx / k), Math.ceil(f.ny / k), k, f.celula * 2);', 'e2e', 'relieful: masca de două ori mai mare')
o('F03', K, '    const m = mascaPlansa(cheie, j.m, j.w, j.h, j.k, x.r.forma.celula);', '    const m = mascaPlansa(cheie, j.m, j.w, j.h, j.k, x.r.forma.celula * 2);', 'e2e',
  'modelul: masca de două ori mai mare')
o('F04', PP, "            {piesa.operatii.some((o) => o.tip === 'finisare' && o.noduri.includes(id)) && <BifaInaccesibil />}", '            <BifaInaccesibil />',
  'e2e', 'comutatorul și pe un relief fără finisare')
o('F05', PP, '      <input type="checkbox" data-camp="inaccesibil" checked={pornit} onChange={(e) => { scrieInaccesibil(e.target.checked); }} />',
  '      <input type="checkbox" data-camp="inaccesibil" checked={pornit} onChange={() => {}} />', 'e2e', 'comutatorul din panou nu schimbă nimic')
o('F06', M, '  const { nx, ny } = c.camp, kk = k(nx, ny), v = aer?.v ?? null;', '  const { nx, ny } = c.camp, kk = k(nx, ny), v = null;', 'e2e',
  'ascunsul lipsă din judecata modelului (planșa și vederea 3D)')
o('F07', F, '  const masti = useMastiPlansa(locuri, doc, indexFoaie, inaccesibil, jurnal);', '  const masti = useMastiPlansa(locuri, doc, indexFoaie, true, jurnal);',
  'e2e', 'harta pe planșă și cu comutatorul oprit')

SETURI = {
    'u': ['test/unit/inaccesibile.plansa.test.ts'],
}
E2E = ['test/e2e/model3d.inaccesibil.spec.ts', 'test/e2e/relief.inaccesibil.spec.ts']
