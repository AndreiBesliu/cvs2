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
o('V01', V, "if (lucru + Math.max(0, suprataxa - CREDIT_TRIUNGHI * n) > lucruMaxim) {", "if (false) {", 'v', 'niciun plafon: billion laughs se citește la nesfârșit')
o('V02', V, "if (lucru + Math.max(0, suprataxa - CREDIT_TRIUNGHI * n) > lucruMaxim) {", "if (lucru + Math.max(0, suprataxa - CREDIT_TRIUNGHI * n) >= lucruMaxim) {", 'v', 'un fișier chiar la plafon e refuzat')
o('V03', V, "    for (const x of lista) {\n      muncit(1);\n", "    for (const x of lista) {\n", 'v', 'nodurile vizitate nu se numără')
o('V04', V, "    muncit(ix.length);\n", "", 'v', 'intrările din coordIndex nu se numără')
o('V05', V, "if (v !== undefined) muncit(Array.isArray(v) ? v.length : 1); return", "return", 'v', 'listele parcurse nu se numără')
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
o('P04', P, "if (total + x.value.length > n + SURPLUS_MAXIM) { await r.cancel(); throw new Error('surplus'); }\n", "\n", 'p', 'bomba zlib se desface toată')
o('P05', P, "const SURPLUS_MAXIM = 1 << 20;", "const SURPLUS_MAXIM = 0;", 'p', 'un surplus mic refuzat')
o('P06', P, "desfa(idat, inaltime * rand)", "desfa(idat, 1 << 30)", 'p', 'plafonul desfacerii nu mai vine din antet')
o('P07', R, "if (p.eroare === 'prea-mare') return", "if (p.eroare === 'stricat') return", 'p', 'prea-mare din citestePng ajunge „imagine-citire”')

# ── Bazinul cotelor ──────────────────────────────────────────────────────────────────────────────────────────────────
o('B01', B, "    oprire.abort();\n    if (o.semnal?.aborted)", "    if (o.semnal?.aborted)", 'b', 'primul lot căzut nu mai oprește celelalte workere')
o('B02', B, "calculeaza({ fel: 'cote', cerere: c }, transferCerere(c), cuOprire)", "calculeaza({ fel: 'cote', cerere: c }, transferCerere(c), o)", 'b',
  'loturile primesc semnalul apelantului, nu pe al bazinului')
o('B03', B, "  o.semnal?.addEventListener('abort', leaga, { once: true });\n", "", 'b', 'anularea apelantului nu mai ajunge la loturi')

# ── 3.By-2 (recenzia): costul unui Transform, rândurile PNG-ului, blocurile, fișierul, bazinul ────────────────────────────────
o('W01', V, "        if (vizitate.has(x)) muncit(0, LUCRU_TRANSFORM - 1); else vizitate.add(x);\n", "", 'v', 'un Transform cântărește cât un nod: refuzul vine după peste un minut')
o('W02', V, "const LUCRU_TRANSFORM = 64;", "const LUCRU_TRANSFORM = 2;", 'v', 'pondere prea mică')
o('W03', V, "muncit(Array.isArray(v) ? v.length : 1)", "muncit(Array.isArray(v) ? v.length : 0)", 'v', '`children` cu un singur nod nu se numără')
o('P08', P, "if (inaltime * rand > (plafoane.octetiDesfacuti ?? OCTETI_DESFACUTI_MAXIMI)) return", "if (false) return", 'p', 'niciun plafon pe octeții desfăcuți')
o('P09', P, "if (inaltime * rand > (plafoane.octetiDesfacuti", "if (inaltime * rand >= (plafoane.octetiDesfacuti", 'p', 'chiar la plafon, refuzat')
o('P10', P, "OCTETI_DESFACUTI_MAXIMI = 8192 * (8192 * 6 + 1);", "OCTETI_DESFACUTI_MAXIMI = 8192 * (8192 * 8 + 1);", 'p', 'plafonul lasă un RGBA16 întreg')
o('P11', P, "if (++blocuri > (plafoane.blocuriMaxime ?? BLOCURI_MAXIME)) return { eroare: 'prea-multe-blocuri' };", "", 'p', 'niciun plafon pe blocuri')
o('P12', R, "  if (b.size > OCTETI_IMAGINE_MAXIMI) return", "  if (false) return", 'p', 'fișierul uriaș e citit')
o('P13', R, "gri: p.gri(sursa(fisier)), fisier };", "rgba: p.rgba, fisier };", 'p', 'relieful face iar RGBA-ul întreg')
o('P14', R, "if (p.eroare === 'prea-multi-octeti') return", "if (p.eroare === 'stricat') return", 'p', 'prea mulți octeți ajunge „imagine-citire”')
o('P15', P, "out.set(gri(unRand, latime, 1, sursa), (inaltime - 1 - y) * latime);", "out.set(gri(unRand, latime, 1, sursa), y * latime);", 'g', 'rândurile întoarse pe dos')
o('P16', P, "const a = x >= bpp ? brut[q + x - bpp] ?? 0 : 0, b = y > 0 ? brut[q + x - rand] ?? 0 : 0;",
  "const a = x >= bpp ? brut[q + x - bpp] ?? 0 : 0, b = y > 0 ? brut[q + x - pas] ?? 0 : 0;", 'g', 'defiltrarea pe loc citește rândul de deasupra greșit')
o('B04', B, "  if (o.semnal?.aborted) oprire.abort();\n", "", 'b', 'un semnal deja anulat pornește workere')
o('B05', B, "  } finally {\n    o.semnal?.removeEventListener('abort', leaga);\n  }", "  }", 'b', 'ascultătorul rămâne pe semnal')

SETURI = {
    'v': ['test/unit/model3d.vrml.vizite.test.ts', 'test/unit/model3d.vrml.test.ts'],
    'p': ['test/unit/png16.plafon.test.ts', 'test/unit/png16.test.ts'],
    'b': ['test/unit/bazinCote.oprire.test.ts', 'test/unit/bazinCote.test.ts'],
    'g': ['test/unit/png16.test.ts', 'test/unit/relief.calcul.test.ts'],
}
