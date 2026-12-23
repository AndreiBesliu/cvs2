# Lista de otrăvuri a feliei 10.4↑z (ADR 0332 §2: notele operațiilor pe pânză, ca vedere).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


N = 'src/model/noteOperatii.ts'
C = 'src/app/Cote.tsx'
E = 'src/app/Editare.tsx'
S = 'src/app/setariCote.ts'

o('N01', N, "return o.tip === 'profil' ? o.latura : o.tip;", "return o.tip;", 'unit',
  'profilul fără latura lui')
o('N02', N, "const taie = o.tip === 'profil' || o.tip === 'buzunar' || o.tip === 'gaurire';", "const taie = true;", 'unit',
  'și V-carve-ul e „prin”')
o('N03', N, "prin: taie && o.adancime >= grosime - EPS", "prin: taie && o.adancime > grosime", 'unit',
  'o tăietură exact cât foaia nu e „prin”')
o('N04', N, "if (!piesa || piesa.operatii.length === 0) continue;", "if (!piesa) continue;", 'unit',
  'o piesă fără operații primește o notă goală')
o('N05', N, "if (!note.some((x) => x.fel === n.fel && Math.abs(x.adancime - n.adancime) <= EPS && x.prin === n.prin)) note.push(n);",
  "note.push(n);", 'unit',
  'două note la fel, scrise de două ori')
o('N06', N, "minX = Math.min(minX, b.minX); minY = Math.min(minY, b.minY); maxX = Math.max(maxX, b.maxX); maxY = Math.max(maxY, b.maxY);",
  "minX = b.minX; minY = b.minY; maxX = b.maxX; maxY = b.maxY;", 'unit',
  'cutia doar a ultimului element')
o('N07', N, "const grosime = foaie.stoc.grosime;", "const grosime = 1000;", 'unit',
  'grosimea foii ignorată')
o('N08', C, "y={sy(n.cutie.maxY + stil.inaltime * 0.6)}", "y={sy(n.cutie.minY - stil.inaltime * 0.6)}", 'e2e',
  'în browser: nota sub piesă')
o('N09', 'src/app/textNote.ts', "return n.prin ? t('editare.cote.nota.prin', { fel }) : t('editare.cote.nota.adanc', { fel, adancime: scrieCifra(n.adancime, u) });",
  "return t('editare.cote.nota.adanc', { fel, adancime: scrieCifra(n.adancime, format) });", 'e2e',
  'în browser: adâncimea fără unitate')
o('N10', E, "(noteOperatii && foaie.instante.length > 0) ||", "", 'e2e',
  'în browser: pe o foaie fără cote, notele nu apar')
# 3.Bs (23.12): mutată pe codul de azi (18bffcf88 și 46325e152: după `note` urmează acum `gauri` și `alege` în implicitele
# comportamentului).
o('N11', S, "pragCifre: 6, culoare: null, note: false, gauri", "pragCifre: 6, culoare: null, note: true, gauri", 'e2e',
  'în browser: notele pornite implicit')

SETURI = {'unit': ['test/unit/note.operatii.test.ts']}
E2E = ['test/e2e/note.operatii.spec.ts']
# 3.Bs (23.12): ancorele unor otrăvuri, mutate pe codul de azi de triaj (doar spațiile sau fișierul s-au schimbat, ori ancora apărea de mai multe ori): N09.
