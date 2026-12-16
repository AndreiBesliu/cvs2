# Lista de otrăvuri a feliei 21.C↑l-2 (reparațiile recenziei lui 21.C↑l, ADR 0394; linia 3D): la o ureche a golului, insula ei e
# inelul care ține golul (conturul de afară cu golurile lui directe), iar cilindrul și măsura văd și insulele de dincolo de el
# (`insuleDinAfaraInelului`, `src/cam/insuleUrechi.ts`; `alteleDisc` în `src/cam/job.ts`); golul în care freza nu încape nu
# primește urechi; cel mult `PLAFON.urechi` pe gol; golurile în goluri. Fișierele: `src/cam/job.ts`, `src/cam/insuleUrechi.ts`,
# `src/cam/feliiPiese.ts`. Seturile: „u” (`felii.urechi.test.ts`), „i” (`insuleUrechi.test.ts`, pe hârtie). Plus un martor. Se
# rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


F = 'src/cam/feliiPiese.ts'
J = 'src/cam/job.ts'
M = 'src/cam/insuleUrechi.ts'

o('N00', J, '    let ureche = 0;\n', '    const NEFOLOSIT_N = 1;\n    let ureche = 0;\n', 'u',
  'martorul (trebuie să scape)')
o('N01', J, '      const alteleDisc = golul\n', '      const alteleDisc = false\n', 'u',
  'la gol, cilindrul și măsura văd doar insulele din gol: discul trece de inel pe vecin, netăiat și nespus')
o('N02', J, '        const taiat = alteleDisc.length > 0 ? urecheTaiata(ob, alteleDisc) : null;',
  '        const taiat = altele.length > 0 ? urecheTaiata(ob, altele) : null;', 'u',
  'doar cilindrul nu vede vecinul (măsura da): lemnul pe vecin rămâne')
o('N03', M, '  const H = tin.find((x) => !tin.some((y) => y.id !== x.id && inauntru(y.c, x.c)));', '  const H = tin[0];', 'i',
  'inelul H nu e cel mai dinăuntru: o ramă din jurul inelului ia locul lui')
o('N04', M, "  const golDirect = (x: ConturInsula): boolean => x.latura === 'interior' && inauntru(x.c, H.c)",
  "  const golDirect = (x: ConturInsula): boolean => false && inauntru(x.c, H.c)", 'i',
  'golurile directe ale inelului citite drept insule')
o('N09', M, '    && !ext.some((e) => e.id !== H.id && inauntru(e.c, H.c) && inauntru(x.c, e.c));', '    && true;', 'i',
  'golul unei insule din gol luat drept gol direct al inelului: rămâne insulă')
o('N05', F, "  if (latura === 'interior' && (!o.ok || o.contururi.length === 0)) return [];\n", '', 'u',
  'golul în care freza nu încape primește tot patru urechi')
o('N06', F, '  if (out.length > PLAFON.urechi) return out.filter(', '  if (false) return out.filter(', 'u',
  'peste PLAFON.urechi urechi pe un gol (ușa refuză documentul la redeschidere)')
o('N07', F, '  if (out.length > PLAFON.urechi) return out.filter((_, k) => Math.floor((k * PLAFON.urechi) / out.length)',
  '  if (out.length > PLAFON.urechi) return out.filter((_, k) => Math.floor((k * (PLAFON.urechi + 10)) / out.length)', 'u',
  'plafonul socotit greșit: rămân mai multe decât primește ușa')
o('N08', F, '      const insule = exterioare.filter((x) => inGol(x, id) && !alteGoluri.some((a) => inGol(x, a)));',
  '      const insule = exterioare.filter((x) => inGol(x, id));', 'u',
  'golul de afară primește urechi și în dreptul insulelor din golurile lui')

SETURI = {
    'u': ['test/unit/felii.urechi.test.ts'],
    'i': ['test/unit/insuleUrechi.test.ts'],
}
