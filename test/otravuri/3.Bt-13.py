# Lista de otrăvuri a feliei 3.Bt-13 (ADR 0153 §5, recenziile lui 3.Bt-12), 27.12.2026, aleasă de autor: netăiatele unite doar
# pe malurile aceluiași canal (`MALURI`), nu pe lanț, și marja cutiilor la verificarea ieșirii offsetului. Se rulează cu
# `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă a ramurii, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


CN = 'src/cam/canale.ts'
OF = 'src/geom/offset.ts'

# ── Netăiatele: doar malurile aceluiași canal ──────────────────────────────────────────────────────────────────────
o('A01', CN, 'const MALURI = 2 * DEPARTE;', 'const MALURI = 50 * DEPARTE;', 'n',
  'pragul malurilor de 2,5 mm: lanțul de canale de 6,000 la 2 mm unul de altul iese un singur avertisment')
o('A02', CN, 'grupe(netaiate, MALURI, (a, b) => (a.raza === b.raza ? Math.min(MALURI, a.raza) : -1))',
  'grupe(netaiate, 3, (a, b) => (a.raza === b.raza ? a.raza : -1))', 'n',
  'unirea de pe 3.Bt-12, la raza frezei, pe lanț: lanțurile ies câte un avertisment, pe o lărgire')
o('A03', CN, 'const MALURI = 2 * DEPARTE;', 'const MALURI = 0.005;', 'n',
  'pragul sub cele 2ε dintre maluri: fiecare canal iese de două ori, câte un avertisment pe fiecare mal')
o('A04', CN, '.map((g) => ({ q: mijloc(g), raza: g[0]!.raza }))', '.map((g) => ({ q: g[0]!.q, raza: g[0]!.raza }))', 'n',
  'locul e primul mal, nu mijlocul lor: pe axa canalului cu până la ε alături')
# ── Verificarea ieșirii offsetului: marja cutiilor ─────────────────────────────────────────────────────────────────
o('A05', OF, 'const MARJA_CUTII_IESIRE = 1e-5;', 'const MARJA_CUTII_IESIRE = 0;', 'g',
  'cutiile exacte: două contururi la 5·10⁻⁷ mm (care se ating, sub toleranță) nu se mai compară')
o('A06', OF, 'const MARJA_CUTII_IESIRE = 1e-5;', 'const MARJA_CUTII_IESIRE = -1e-4;', 'g',
  'cutiile micșorate: două contururi lipite pe o latură sau tangente într-un punct nu se mai compară')

SETURI = {
    'n': ['test/unit/buzunar.canale.test.ts', 'test/unit/buzunar.canale.general.test.ts'],
    'g': ['test/unit/geom.offset.garzi.test.ts'],
}
