# Lista de otrăvuri a feliei 17.C↑a (găurirea cu burghiul; ADR 0309 §1), 05.12.2026, alese de autor: regula formei (pragul
# de 100°, V-ul primit doar la găurire), felul găuririi cu burghiul (cercul mai mare refuzat, nu în elice), lucrarea (burghiul
# trimis traseului, motivul V-ului ascuțit), biblioteca (burghiul cu CAM, doar pe găurire) și fereastra exportului (pe hârtie,
# regula V-ului pe rând, greșeala cercului). Plus un martor, care nu schimbă nimic și trebuie să scape. Se rulează cu
# `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


FF = 'src/model/formaFrezei.ts'
GF = 'src/cam/gaurireFel.ts'
GA = 'src/cam/gaurire.ts'
JB = 'src/cam/job.ts'
AF = 'src/model/alegereFreza.ts'
FZ = 'src/model/freza.ts'
HE = 'src/app/hartieExport.ts'
DX = 'src/ui/DialogExport.tsx'
ER = 'src/ui/exportRand.ts'

o('A00', GF, 'export const APROPIERE = 0.5;', 'export const APROPIERE = 0.5;\nconst NEFOLOSIT = 1;', 'burghiu',
  'martorul: o constantă nefolosită (trebuie să scape)')
# ── Regula formei ──────────────────────────────────────────────────────────────────────────────────────────────────────
o('A01', FF, 'export const UNGHI_BURGHIU_MINIM = 100;', 'export const UNGHI_BURGHIU_MINIM = 90;', 'burghiu',
  'pragul la 90°: o freză în V de 90° trece drept burghiu')
o('A02', FF, "  if (v && tip === 'gaurire' && forma.unghi >= UNGHI_BURGHIU_MINIM) return null;",
  "  if (v && tip === 'gaurire' && forma.unghi > UNGHI_BURGHIU_MINIM) return null;", 'burghiu', 'pragul strict: burghiul de 100° refuzat')
o('A03', FF, "  if (v && tip === 'gaurire' && forma.unghi >= UNGHI_BURGHIU_MINIM) return null;",
  "  if (v && (tip === 'gaurire' || tip === 'buzunar') && forma.unghi >= UNGHI_BURGHIU_MINIM) return null;", 'burghiu',
  'burghiul primit și în buzunar')
# ── Traseul ────────────────────────────────────────────────────────────────────────────────────────────────────────────
o('A04', GF, '  if (burghiu && Dc - D > TOLERANTA_GAURA) return \'burghiu\';', '  if (burghiu && Dc - D > 2 * TOLERANTA_GAURA) return \'burghiu\';', 'burghiu',
  'cu burghiul, cercul de Ø5,03 trece (în elice)')
o('A05', GF, '  if (burghiu && Dc - D > TOLERANTA_GAURA) return \'burghiu\';', '', 'burghiu', 'cu burghiul, cercul mai mare merge în elice')
o('A06', JB, "        burghiu: t.scula.forma?.tip === 'v',\n", '', 'burghiu', 'lucrarea nu spune traseului că e burghiu: cercul mai mare, în elice')
o('A07', JB, "      if (motivForma === 'v-pe-linie' && t.tip === 'gaurire') {", "      if (motivForma === 'v-pe-linie' && t.tip === 'buzunar') {", 'burghiu',
  'V-ul ascuțit la găurire cu motivul vechi')
o('A08', JB, "g.fel === 'elice' ? ' în elice' : t.scula.forma?.tip === 'v' ? ' cu burghiul' : ''", "g.fel === 'elice' ? ' în elice' : ''", 'burghiu',
  'eticheta nu spune burghiul')
# ── Biblioteca ─────────────────────────────────────────────────────────────────────────────────────────────────────────
o('A09', FZ, "'toroidala', 'burghiu', 'rotunjire'", "'toroidala', 'rotunjire'", 'burghiu', 'burghiul fără CAM: nu se alege în proiect')
o('A10', AF, "    if (f.fel === 'burghiu' && operatii.some((o) => o.tip !== 'gaurire')) return false;\n", '', 'burghiu',
  'burghiul oferit și pe linie (ca o freză în V)')
# ── Fereastra exportului ───────────────────────────────────────────────────────────────────────────────────────────────
o('A11', HE, "felGaurire(d, D, i.forma?.tip === 'v')", 'felGaurire(d, D)', 'burghiu', 'pe hârtie, cercul mai mare decât burghiul în elice')
o('A12', ER, 'export const UNGHI_BURGHIU_RAND = 100;', 'export const UNGHI_BURGHIU_RAND = 90;', 'burghiu', 'fereastra primește V90 la găurire')
o('A13', DX, "      || (p.tip === 'gaurire' && (citesteNumar(p.unghiV) ?? 0) >= UNGHI_BURGHIU_RAND)),", '),', 'e2e',
  'fereastra refuză orice V la găurire, și burghiul')
o('A14', DX, "      ...(burghiu !== null ? [t('motiv.gaurire.burghiu', { cerc: fmtFreza.format(burghiu), freza: fmtFreza.format(D) })] : []),\n", '', 'e2e',
  'cercul mai mare decât burghiul: fereastra tace, Exportă pornit')

SETURI = {
    'burghiu': ['test/unit/gaurire.burghiu.test.ts', 'test/unit/gravare.test.ts', 'test/unit/alegereFreza.test.ts', 'test/unit/freza.test.ts'],
}
# Setul „e2e” e lista `E2E` (scripts/otravuri.py): fără ea, Playwright ar rula toată suita, pe un lucrător.
E2E = ['test/e2e/gaurire.spec.ts']
