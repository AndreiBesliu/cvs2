# Lista de otrăvuri a feliei 28.9↑s-2 (ADR 0297, S2: unde ajunge freza, cutia programului și cursa mașinii): cititorul cutiei
# (`cutie.ts`: arcele, sensul lor, cercul întreg, unitățile, G91, liniile mașinii, comentariile, numerele, `inch`, axele fără
# valori; cutiile unite, cursa depășită), cursa din `$$` (`masina.ts`), cutia pe fișiere (`export.ts`), în rezultatul foii și pe
# foile din arhivă (`actiuniExportCalcul.ts`), în fereastră și pe fișa de lucru, aleasă de autor.
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă a ramurii, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


CU = 'src/post/cutie.ts'
MA = 'src/ir/masina.ts'
EX = 'src/post/export.ts'
AC = 'src/ui/actiuniExportCalcul.ts'
CP = 'src/ui/CutieProgram.tsx'
DE = 'src/ui/DialogExport.tsx'
FL = 'src/ui/FisaLucruTipar.tsx'

# Cititorul cutiei.
o('C01', CU, "        if (d <= Math.abs(unghi)) {", "        if (false) {", 'unit', 'arcele fără extreme: doar capetele')
o('C02', CU, "        let d = unghi > 0 ? t - a0 : a0 - t;", "        let d = t - a0;", 'unit',
  'sensul arcului ignorat: G2 ia extremele lui G3')
o('C03', CU, "      if (mod === 2) { if (unghi >= -EPS_ARC) unghi -= 2 * Math.PI; }", "      if (mod === 2) { if (unghi > 0) unghi -= 2 * Math.PI; }", 'unit',
  'cercul întreg G2 (capătul = startul) luat drept nimic')
o('C04', CU, "        else if (n === 20 || n === 70) scara = MM_PE_INCH;", "        else if (n === 20 || n === 70) scara = 1;", 'unit',
  'G20 ignorat: inch-ul citit ca mm')
o('C05', CU, ": absolut ? w * scara : pk === null ? null : pk + w * scara;", ": w * scara;", 'unit',
  'G91 ignorat: incrementalul citit ca absolut')
o('C06', CU, "        else if (MASINA.has(n)) laMasina = true;", "        else if (MASINA.has(n)) laMasina = false;", 'unit',
  'liniile în coordonatele mașinii (G53, G28) intră în cutie')
o('C07', CU, "    if (inchide >= 0 && c === 59) return sari(i);", "", 'unit', '„;” nu mai începe un comentariu la paranteze')
o('C08', CU, "      if (cifre <= 15) valori.push(semn * (m / (PUTERI[k] as number)));", "      if (cifre <= 15) valori.push(semn * m);", 'unit',
  'zecimalele uitate: 12.5 citit 125')
o('C09', CU, "      if (inchide < 0) return sari(i);", "      if (inchide < 0) { i++; continue; }", 'unit',
  'apostroful (NcStudio) nu mai e comentariu')
o('C10', CU, "    if (scara !== MM_PE_INCH) inch = false;", "", 'unit', 'un program în mm spus „inch”')
o('C11', CU, "  return { min, max, inch: ale.every((c) => c.inch) };", "  return { min, max, inch: ale.some((c) => c.inch) };", 'unit',
  'cutiile unite: „inch” cu un singur fișier în inch')
o('C12', CU, "    if (intindere > lim + 1e-9) rez.push({ axa, intindere, cursa: lim });", "    if (intindere >= lim - 1e-9) rez.push({ axa, intindere, cursa: lim });", 'unit',
  'întinderea egală cu cursa dă avertisment')
o('C13', CU, "  for (let k = 0; k < 3; k++) if (!Number.isFinite(min[k])) { min[k] = 0; max[k] = 0; }", "", 'unit',
  'o axă fără valori rămâne cu infinit')

# Cursa din `$$`.
o('M01', MA, "    if (scrise === 1 && gasita !== null && Number.isFinite(gasita) && gasita > 0) rez[axa] = gasita;",
  "    if (scrise >= 1 && gasita !== null && Number.isFinite(gasita) && gasita > 0) rez[axa] = gasita;", 'unit',
  'o setare scrisă de două ori se ia (ultima)')
o('M02', MA, "    if (scrise === 1 && gasita !== null && Number.isFinite(gasita) && gasita > 0) rez[axa] = gasita;",
  "    if (scrise === 1 && gasita !== null && Number.isFinite(gasita) && gasita >= 0) rez[axa] = gasita;", 'unit',
  'cursa 0 se ia (orice program ar trece de ea)')

# Exportul și rezultatul.
o('X01', EX, "    cutie: cutiaProgramului(r.octeti, contract.comentariu),", "    cutie: null,", 'unit', 'fișierele scrise fără cutie')
o('A01', AC, "  const cutie = unesteCutii(numit.fisiere.map((f) => f.cutie));", "  const cutie = unesteCutii(numit.fisiere.slice(1).map((f) => f.cutie));", 'unit',
  'cutia foii fără primul ei fișier')
o('A02', AC, "      ...(activa ? { activa: true as const } : {}), ...(cutie ? { cutie } : {}),", "      ...(activa ? { activa: true as const } : {}),", 'unit',
  'foile din arhivă fără cutie')

# Fereastra și fișa de lucru.
o('E01', CP, "  const depasiri = intrari.filter((x) => x.judecata).flatMap((x) => cursaDepasita(x.cutie, cursa).map((d) => ({ ...d, x })));",
  "  const depasiri = intrari.filter((x) => x.judecata).flatMap((x) => cursaDepasita(x.cutie, {}).map((d) => ({ ...d, x })));", 'e2e',
  'avertismentul cursei nu mai apare')
o('E02', CP, "                    <td data-max=\"\">{`${numar(hi, x.cutie.inch)} ${u}`}</td>", "                    <td data-max=\"\">{`${numar(lo, x.cutie.inch)} ${u}`}</td>", 'e2e',
  '„până la” arată „de la”')
o('E03', DE, "  if (s.cutie) rez.push({ cheie: 'foaia', eticheta: foaie ?? t('export.cutie.foaia'), cutie: s.cutie, judecata: true });", "", 'e2e',
  'cutia foii lipsește din Rezultat')
o('E04', FL, "                  x: interval(p.cutie, 0), y: interval(p.cutie, 1), z: interval(p.cutie, 2), u: p.cutie.inch ? 'in' : 'mm',",
  "                  x: interval(p.cutie, 1), y: interval(p.cutie, 0), z: interval(p.cutie, 2), u: p.cutie.inch ? 'in' : 'mm',", 'e2e',
  'fișa de lucru schimbă X cu Y')
o('E05', DE, "      return { ...(foaie === undefined ? {} : { numeFoaie: foaie }), identice: [], fisiere: fisa.fisiere, fisa, ...(stare.cutie ? { cutie: stare.cutie } : {}) };",
  "      return { ...(foaie === undefined ? {} : { numeFoaie: foaie }), identice: [], fisiere: fisa.fisiere, fisa };", 'e2e',
  'pagina fișei fără cutie')

SETURI = {'unit': ['test/unit/cutie.test.ts', 'test/unit/cutie.export.test.ts']}
E2E = ['test/e2e/export.cutie.spec.ts']
