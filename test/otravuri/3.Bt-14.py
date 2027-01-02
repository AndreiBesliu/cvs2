# Lista de otrăvuri a feliei 3.Bt-14 (ADR 0153 §5, recenziile lui 3.Bt-13), 02.01.2027, aleasă de autor: malurile aceluiași
# canal unite după bucățile lor (`pragMaluri`, `unesteMalurile`), refuzul șanțului lat exact cât freza (`refuzLaRaza`) și marja
# cutiilor la verificarea ieșirii offsetului, fixată lângă toleranța atingerii. Se rulează cu `scripts/otravuri.py`
# (docs/otravuri.md), dintr-o clonă a ramurii, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


CN = 'src/cam/canale.ts'
BZ = 'src/cam/buzunar.ts'
PA = 'src/cam/paralel.ts'
OF = 'src/geom/offset.ts'
PM = 'const pragMaluri = (raza: number): number => Math.min(2 * DEPARTE, 2 * (raza - EPS_LEGATURA));'

# ── Malurile, după bucățile lor ────────────────────────────────────────────────────────────────────────────────────
o('B01', CN, PM, 'const pragMaluri = (raza: number): number => 2 * DEPARTE + 0 * raza;', 'm',
  'fără limita 2(R − ε): canalele de 0,1 cu Ø0,1 despărțite de un perete de 0,001 (malurile la 0,091) ies un singur avertisment')
o('B02', CN, PM, 'const pragMaluri = (raza: number): number => Math.min(2 * DEPARTE, 2 * raza);', 'm',
  'limita 2R, fără ε: peretele de 0,001 dintre canalele Ø0,1 nu mai desparte malurile')
o('B03', CN, PM, 'const pragMaluri = (raza: number): number => Math.min(12 * DEPARTE, 2 * (raza - EPS_LEGATURA));', 'm',
  'pragul malurilor de 0,6 mm (echivalența falsă din 3.Bt-13): lanțurile Ø1 și Ø1,2 ies mai puține avertismente decât canale')
o('B04', CN, 'netaiate[j]!.raza === l.raza && sus(j) !== sus(i)', 'sus(j) !== sus(i)', 'm',
  'malurile unite și între freze: canalul de 5,992 cu Ø6 și restul Ø5,995 iese un singur avertisment')
o('B05', CN, 'piesa: b.map((k) => la((P * k) / n))', 'piesa: [f(u) >= dMax ? la(u) : la((P * cel) / n)]', 'm',
  'bucata e doar locul (ca pe 3.Bt-13): pe platou, malurile cad la capete diferite și ies două avertismente')
o('B06', CN, '    if (d < best.d) best = { p, d };', '    if (d < 0) best = { p, d };', 'm',
  'cel mai apropiat punct al celuilalt mal e primul lui eșantion: pe platou, locul rămâne pe primul mal, nu pe axă')
# ── Șanțul lat exact cât freza ─────────────────────────────────────────────────────────────────────────────────────
o('B07', BZ, "  if (!x.ok && !x.motiv.startsWith('scula nu încape')) return motiv;", '  return motiv;', 's',
  'refuzul rămâne al offsetului („se atinge singur”) pe coroana de 6,000 cu Ø6')
o('B08', BZ, '  const x = offsetRegiune(contur, insule, -(raza + 0.001));', '  const x = offsetRegiune(contur, insule, -raza);', 's',
  'a doua încercare tot la R: cade la fel, deci refuzul rămâne al offsetului')
o('B09', BZ, '      return { ok: false, motiv: k === 0 ? refuzLaRaza(contur, insule, raza, motiv, desen) : motiv };',
  '      return { ok: false, motiv };', 's',
  'inelele nu întreabă de șanț: pe coroana de 6,000, cu inele, refuzul offsetului')
o('B10', PA, ': refuzLaRaza(contur, insule, p.raza, o.motiv, desen) };', ': o.motiv };', 's',
  'liniile paralele nu întreabă de șanț: pe coroana de 6,000, cu liniile, refuzul offsetului')
# ── Verificarea ieșirii offsetului: marja cutiilor, lângă toleranță ───────────────────────────────────────────────
o('B11', OF, 'const MARJA_CUTII_IESIRE = 1e-5;', 'const MARJA_CUTII_IESIRE = 3e-7;', 'g',
  'marja de 3·10⁻⁷: contururile la 9·10⁻⁷ mm (care se ating, sub toleranță) nu se mai compară (la 5·10⁻⁷, proba trecea)')

SETURI = {
    'm': ['test/unit/buzunar.canale.maluri.test.ts'],
    's': ['test/unit/buzunar.sant.test.ts'],
    'g': ['test/unit/geom.offset.garzi.test.ts'],
    'm2': ['test/unit/buzunar.canale.maluri.test.ts', 'test/unit/buzunar.canale.general.test.ts', 'test/unit/buzunar.canale.test.ts'],
}
