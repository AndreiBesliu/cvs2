# Lista de otrăvuri a feliei 28.9↑f-2 (reparațiile recenziei lui 28.9↑f, 51039029648 și 51039059561), aleasă de autor:
# viteza din document sau din bibliotecă cu exact trei zecimale („98,425”), arătată fără forma care arată a mii
# (`faraAmbiguitate`, `textViteza`) în fereastra exportului, în fișa operației, în „Frezele mele” și în seturile pe material;
# motivul cu ambele citiri (`citiriMii`); bifa turației mici golită la altă freză (`deschide`); CSV-ul frezelor sub aceeași
# regulă (`vitezaCuMii`, `vitezeMii`). Ancorele U03, U04, U05, U08 și E04 s-au mutat în 28.9↑f-3, pe codul nou.
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă a ramurii, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


N = 'src/ui/numar.ts'
CSV = 'src/io/frezeFisier.ts'
FO = 'src/ui/FisaOperatie.tsx'
DE = 'src/ui/DialogExport.tsx'
FM = 'src/app/FrezeleMele.tsx'
MF = 'src/app/MaterialeFreza.tsx'

o('U01', N, "  return pareMii(s) ? `${s.trim()}0` : s;", "  return s;", 'unit',
  '„98,425” rămâne ambiguu: o viteză din document, neatinsă, e refuzată')
o('U02', N, "  return faraAmbiguitate(textNumar(x, virgula));", "  return textNumar(x, virgula);", 'unit',
  'textul vitezei nu mai trece prin `faraAmbiguitate`')
o('U03', N, "  const zecimale = z === null || (intreg && !Number.isInteger(z)) ? null : textViteza(z, virgula);",
  "  const zecimale = null;", 'unit',
  'motivul propune doar mii: „98,425” nu mai are citirea cu zecimale')
o('U04', N, "zecimale = z === null || (intreg && !Number.isInteger(z)) ? null", "zecimale = z === null ? null", 'unit',
  'la turație, „98,425” rot/min (nu e întreagă) apare ca citire bună')
o('U05', N, "? null : textViteza(z, virgula);", "? null : textNumar(z, virgula);", 'unit',
  'citirea cu zecimale se spune în forma care arată iar a mii („98,425”)')
o('U06', CSV, "    if (vitezaCuMii(cel('turatie')) || vitezaCuMii(cel('avans')) || vitezaCuMii(cel('plonjare'))) { sarite++; vitezeMii++; continue; }\n", "", 'unit',
  'CSV-ul citește iar „18.000” ca 18 rot/min și „1.000” ca 1 mm/min')
o('U07', CSV, " || vitezaCuMii(cel('plonjare'))) {", ") {", 'unit',
  'plonjarea din CSV scapă de regulă: „1,500” se citește 1,5')
o('U08', CSV, "  return /^\\s*[+-]?[1-9]\\d{0,2}(?:[.,]\\d{3})+\\s*$/u.test(celula ?? '');", "  return /^\\s*[+-]?[1-9]\\d{0,2}(?:\\.\\d{3})+\\s*$/u.test(celula ?? '');", 'unit',
  'CSV-ul vede doar punctul ca separator de mii: „18,000” trece ca 18')
o('U09', CSV, "{ sarite++; vitezeMii++; continue; }", "{ sarite++; continue; }", 'unit',
  'rândurile sărite pentru viteze nu se mai numără separat (motivul lipsește)')

o('E01', DE, "{ turatie: viteza(r.turatie), avans: viteza(r.avans), plonjare: viteza(r.plonjare) }",
  "{ turatie: viteza(r.turatie), avans: text(r.avans), plonjare: viteza(r.plonjare) }", 'e2e',
  'fereastra redeschisă arată avansul din document ca „98,425”: refuzat, Exportă oprit fără nicio schimbare')
o('E02', FM, "turatie: faraV(f.turatie, ro), avans: faraV(f.avans, ro),", "turatie: faraV(f.turatie, ro), avans: fara(f.avans, ro),", 'e2e',
  '„Frezele mele” arată avansul salvat ca „98,425”: refuzat la „Salvează”')
o('E03', FM, "    setTuratiiVazute(null);\n    setAleasa(id);", "    setAleasa(id);", 'e2e',
  'bifa turației mici trece de la o freză la alta')
o('E04', DE, ": m.zecimale === null ? t(`motiv.camp.${c}-mii`, { mii: m.mii ?? '' })", ": true ? t(`motiv.camp.${c}-mii`, { mii: m.mii ?? '' })", 'e2e',
  'fereastra exportului propune doar mii')
o('E05', FM, "{importat.vitezeMii > 0 ?", "{false ?", 'e2e',
  'importul nu spune de ce s-au sărit rândurile cu „18.000”')
o('E06', FO, "  const viteza = (x: number): string => faraAmbiguitate(text(x));", "  const viteza = (x: number): string => text(x);", 'e2e',
  'rezumatul fișei arată avansul din document ca „98,425”')
o('E07', MF, "const textCamp = (c: CampSet, x: number, ro: boolean): string => (eViteza(c) ? textViteza : textNumar)(x, ro);",
  "const textCamp = (c: CampSet, x: number, ro: boolean): string => textNumar(x, ro);", 'e2e',
  'un set pe material arată avansul salvat ca „98,425”: refuzat la „Salvează”')

SETURI = {'unit': ['test/unit/export.turatiePunct.test.ts', 'test/unit/frezeFisier.test.ts']}
E2E = ['test/e2e/export.turatie.spec.ts']
