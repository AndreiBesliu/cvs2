# Lista de otrăvuri a feliei 3.By (auditul din 21.12, felia 9; ADR 0158), 26.12.2026, aleasă de autor: plafonul lucrului la
# VRML, mărimea și desfacerea PNG-ului pe 16 biți, oprirea bazinului cotelor la prima cădere. Se rulează cu
# `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă a ramurii, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


V = 'src/model3d/vrml.ts'
P = 'src/relief/png16.ts'
R = 'src/jobs/calculRelief.ts'
B = 'src/jobs/bazinCam.ts'
C = 'src/app/citireModel.ts'

# ── VRML ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
o('V01', V, "lucru += k; if (lucru > lucruMaxim) {", "lucru += k; if (false) {", 'v', 'niciun plafon: billion laughs se citește la nesfârșit')
o('V02', V, "lucru += k; if (lucru > lucruMaxim) {", "lucru += k; if (lucru >= lucruMaxim) {", 'v', 'un fișier chiar la plafon e refuzat')
o('V03', V, "    for (const x of lista) {\n      muncit(1);\n", "    for (const x of lista) {\n", 'v', 'nodurile vizitate nu se numără')
o('V04', V, "    muncit(ix.length);\n", "", 'v', 'intrările din coordIndex nu se numără')
o('V05', V, "if (Array.isArray(v)) muncit(v.length); return", "return", 'v', 'listele parcurse nu se numără')
o('V06', V, "const LUCRU_PE_TRIUNGHI = 8;", "const LUCRU_PE_TRIUNGHI = 1000;", 'v', 'plafonul de 5 miliarde: nu mai oprește')
o('V07', V, "preaRepetat ? 'prea-repetat' : 'format'", "preaRepetat ? 'format' : 'format'", 'v', 'refuzul fără motivul lui')
o('V08', V, "          for (let r = 0; r < 3; r++) T[b + s + r] = m[4 * r]! * x + m[4 * r + 1]! * y + m[4 * r + 2]! * z + m[4 * r + 3]!;",
  "          for (let r = 0; r < 3; r++) T[b + s + r] = m[4 * r]! * x + m[4 * r + 1]! * y + m[4 * r + 2]! * z + (r < 2 ? m[4 * r + 3]! : 0);", 'v',
  'punctul transformat la triunghi pierde translația pe z')
o('V09', C, "  if (motiv === 'prea-repetat') return 'import.model.refuz.prea-repetat';\n", "", 'v', 'textul refuzului e cel de format')

# ── PNG pe 16 biți ───────────────────────────────────────────────────────────────────────────────────────────────────
o('P01', R, "    if (latime > LATURA_MAXIMA || inaltime > LATURA_MAXIMA) return { ok: false, cod: 'prea-mare', detaliu: `${latime} × ${inaltime}` };\n", "", 'p',
  'calculul nu verifică antetul: rămâne doar verificarea din citestePng (al doilea plafon)')
o('P02', P, "  if (latime > latura || inaltime > latura) return { eroare: 'prea-mare', latime, inaltime };\n", "", 'p', 'al doilea IHDR mare trece')
o('P03', P, "if (latime > latura || inaltime > latura)", "if (latime >= latura || inaltime > latura)", 'p', 'latura chiar la plafon refuzată')
o('P04', P, "if (total > n + SURPLUS_MAXIM) { await r.cancel(); throw new Error('surplus'); }", "", 'p', 'bomba zlib se desface toată')
o('P05', P, "const SURPLUS_MAXIM = 1 << 20;", "const SURPLUS_MAXIM = 0;", 'p', 'un surplus mic refuzat')
o('P06', P, "desfa(tot, inaltime * (pas + 1))", "desfa(tot, 1 << 30)", 'p', 'plafonul desfacerii nu mai vine din antet')
o('P07', R, "p.eroare === 'prea-mare' ? {", "p.eroare === 'stricat' ? {", 'p', 'prea-mare din citestePng ajunge „imagine-citire”')

# ── Bazinul cotelor ──────────────────────────────────────────────────────────────────────────────────────────────────
o('B01', B, "    oprire.abort();\n    if (o.semnal?.aborted)", "    if (o.semnal?.aborted)", 'b', 'primul lot căzut nu mai oprește celelalte workere')
o('B02', B, "calculeaza({ fel: 'cote', cerere: c }, transferCerere(c), cuOprire)", "calculeaza({ fel: 'cote', cerere: c }, transferCerere(c), o)", 'b',
  'loturile primesc semnalul apelantului, nu pe al bazinului')
o('B03', B, "  o.semnal?.addEventListener('abort', leaga, { once: true });\n", "", 'b', 'anularea apelantului nu mai ajunge la loturi')

SETURI = {
    'v': ['test/unit/model3d.vrml.vizite.test.ts', 'test/unit/model3d.vrml.test.ts'],
    'p': ['test/unit/png16.plafon.test.ts', 'test/unit/png16.test.ts'],
    'b': ['test/unit/bazinCote.oprire.test.ts', 'test/unit/bazinCote.test.ts'],
}
