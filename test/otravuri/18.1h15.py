# Lista de otrăvuri a feliei 18.1↑h-15 (estimarea pe octeți, ADR 0324), 12.12.2026, alese de autor: liniile citite fără `split`
# (bucata de după ultimul capăt de linie, decodarea unei linii cu diacritice), porțiunile pe câmpuri (secundele, pauzele,
# tăierea, rapidele, totalul, o porțiune ca obiect) și rezumatul (secțiunile, timpii pe mișcare). Fiecare trebuie prinsă de
# `timp.octeti.test.ts` (amprentele de dinainte de felie, octeții față de text), `timp.test.ts`, `rezumat.test.ts` sau
# `animatie.timp.test.ts`. Plus un martor, care nu schimbă nimic și trebuie să scape.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


TI = 'src/sim/timp.ts'
RZ = 'src/jobs/rezumat.ts'

o('T00', TI, "const DECODOR = new TextDecoder();", "const DECODOR = new TextDecoder(); // martor", 'timp', 'martorul (trebuie să scape)')
o('T01', TI, "      if (i < 0) { this.gata = true; return p.slice(this.pos); }", "      if (i < 0) { this.gata = true; return null; }", 'timp',
  'textul pierde bucata de după ultimul capăt de linie (limita pe ea și o linie fără capăt)')
o('T02', TI, "    if (i < 0) { i = p.length; this.gata = true; }", "    if (i < 0) { this.gata = true; return null; }", 'timp',
  'octeții pierd bucata de după ultimul capăt de linie')
o('T03', TI, "      if (bucata[k]! > 0x7f) return DECODOR.decode(bucata);", "      if (bucata[k]! > 0xff) return DECODOR.decode(bucata);", 'timp',
  'o linie cu diacritice, citită octet cu octet (alt refuz decât pe text)')
o('T04', TI, "    this.secunde[b.portiune] = this.secunde[b.portiune]! + t;", "    this.secunde[0] = this.secunde[0]! + t;", 'timp',
  'timpul blocurilor, numărat tot în prima porțiune')
o('T05', TI, "      pauP[portiune] = pauP[portiune]! + pauza;", "", 'timp', 'pauzele nu se numără în porțiunea lor')
o('T06', TI, "    if (rapid) rapP[portiune] = rapP[portiune]! + mm;\n    else taiP[portiune] = taiP[portiune]! + mm;",
  "    if (rapid) taiP[portiune] = taiP[portiune]! + mm;\n    else rapP[portiune] = rapP[portiune]! + mm;", 'timp',
  'rapidele și tăierea, schimbate')
o('T07', TI, "    secunde += secP[k]!; pauze += pauP[k]!; taiere += taiP[k]!; rapide += rapP[k]!;",
  "    secunde += secP[k]!; pauze += pauP[k]!; taiere += taiP[k]!;", 'timp', 'totalul fără rapide')
o('T08', TI, "  if (!(k >= 0 && k < p.length) || !Number.isInteger(k)) return undefined;",
  "  if (!(k >= 0 && k <= p.length) || !Number.isInteger(k)) return undefined;", 'timp',
  'o porțiune în afara lor, dată ca obiect (cu câmpuri nedefinite)')
o('T09', RZ, "    const p = portiune(e.portiuni, k + 1);", "    const p = portiune(e.portiuni, k);", 'rezumat',
  'rezumatul ia porțiunea dinaintea secțiunii')
o('T10', RZ, "  for (let k = 0; k < n; k++) miscari[k] = sec[k + 1] ?? 0;", "  for (let k = 0; k < n; k++) miscari[k] = sec[k] ?? 0;", 'rezumat',
  'timpii pe mișcare, decalați cu una (pregătirea ia locul primei mișcări)')

SETURI = {
    'timp': ['test/unit/timp.octeti.test.ts', 'test/unit/timp.test.ts'],
    'rezumat': ['test/unit/rezumat.test.ts', 'test/unit/animatie.timp.test.ts'],
}
