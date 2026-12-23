# Otrăvurile feliei 15.C↑b-1 (formatul fișierului `.cvs2`, partea pură; ADR 0370 §3), alese de autor: scrierea arhivei și
# cititorul, pe proba unitară. Lanțul oracolului Python (`scripts/cvs2-corpus.ts`, `test/oracles-py/cvs2_fisier.py`) are
# controalele lui, rulate de mână (manifestul necanonic; amprenta neverificată): în jurnalul feliei.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


F = 'src/app/fisierCvs2.ts'

# Scrierea.
# 3.Bs (23.12): mutată pe codul de azi (3c7fe6431: `caleResursa` are și felul `model`, pe două rânduri)
o('S01', F, "`resurse/imagini/${amprenta}` : fel === 'harta' ? `resurse/relief/harti/${amprenta}.json`",
  "`resurse/imagini/${amprenta}` : fel === 'harta' ? `resurse/relief/harti/${amprenta}`", 'unit', 'harta, fără „.json”')
o('S02', F, "  for (const r of c.faraResurse ? [] : c.resurse) {", "  for (const r of c.resurse) {", 'unit', '„Fără imagini și reliefuri” scrie totuși resursele')
o('S03', F, "    if (!x) return { ok: false, motiv: 'resursa' };\n", "    if (!x) continue;\n", 'unit', 'o resursă stricată e sărită pe tăcute')
o('S04', F, "  const resurse = [...dupaCale.values()].sort((a, b) => (a.rand.cale < b.rand.cale ? -1 : 1));", "  const resurse = [...dupaCale.values()];", 'unit',
  'resursele, în ordinea dată (alți octeți din aceleași intrări)')
o('S05', F, "    ...(c.miniatura === null ? [] : [{ nume: MINIATURA, octeti: enc.encode(c.miniatura) }]),\n", "", 'unit', 'miniatura nu intră în arhivă')
o('S06', F, "    { nume: DOCUMENT, octeti: enc.encode(c.document) },", "    { nume: DOCUMENT, octeti: enc.encode(JSON.stringify(JSON.parse(c.document), null, 1)) },", 'unit',
  'documentul, rescris (alți octeți decât ai browserului)')
o('S07', F, "    faraResurse: c.faraResurse, resurse: resurse.map((x) => x.rand),", "    faraResurse: false, resurse: resurse.map((x) => x.rand),", 'unit',
  'manifestul nu spune că fișierul e fără resurse')
o('S08', F, "  if (!AMPRENTA.test(r.amprenta)) return null;\n  const baza", "  const baza", 'unit', 'o amprentă stricată intră în cale')
o('S09', F, "  if (r.tip === '' || !intregPozitiv(r.latimePx) || !intregPozitiv(r.inaltimePx)) return null;\n", "", 'unit', 'o imagine fără tip sau fără mărime e scrisă')
o('S10', F, "  const baza = { cale: caleResursa(r.fel, r.amprenta), fel: r.fel, amprenta: r.amprenta, marime: r.octeti.length };",
  "  const baza = { cale: caleResursa(r.fel, r.amprenta), fel: r.fel, amprenta: r.amprenta, marime: 0 };", 'unit', 'mărimea din manifest, zero')
o('S11', F, "  return { ...baza, tip: r.tip, latimePx: r.latimePx, inaltimePx: r.inaltimePx };", "  return { ...baza, tip: r.tip, latimePx: r.inaltimePx, inaltimePx: r.latimePx };", 'unit',
  'lățimea și înălțimea imaginii, pe dos')
# Cititorul.
o('C01', F, "  if (!zip.ok) return { ok: false, motiv: zip.motiv === 'prea-mare' || zip.motiv === 'prea-multe' ? 'prea-mare' : 'nu-e-arhiva' };",
  "  if (!zip.ok) return { ok: false, motiv: zip.motiv === 'prea-mare' ? 'prea-mare' : 'nu-e-arhiva' };", 'unit', 'prea multe intrări: „nu e o arhivă”')
o('C02', F, "  if (!m) return { ok: false, motiv: 'fara-manifest' };", "  if (!m) return { ok: false, motiv: 'manifest' };", 'unit', 'manifestul lipsă, spus „stricat”')
o('C03', F, "  if (!d || d['format'] !== FORMAT_CVS2) return { motiv: 'manifest' };", "  if (!d) return { motiv: 'manifest' };", 'unit', 'alt format trece')
o('C04', F, "  if (versiune > VERSIUNE_CVS2) return { motiv: 'mai-nou', detaliu: String(versiune) };\n", "", 'unit', 'un fișier mai nou se deschide')
o('C05', F, "  if (!intregPozitiv(versiune)) return { motiv: 'manifest' };", "  if (typeof versiune !== 'number') return { motiv: 'manifest' };", 'unit', 'versiunea 0 sau 1,5 trece')
o('C06', F, "  if (!doc) return { ok: false, motiv: 'fara-document' };", "  if (!doc) return { ok: false, motiv: 'manifest' };", 'unit', 'documentul lipsă, spus „manifest”')
o('C07', F, "    if (o.length !== r.marime || (await sha256(o)) !== r.amprenta) return { ok: false, motiv: 'amprenta', detaliu: r.cale };",
  "    if (o.length !== r.marime) return { ok: false, motiv: 'amprenta', detaliu: r.cale };", 'unit', 'amprenta resursei nu se verifică')
o('C08', F, "    if (o.length !== r.marime || (await sha256(o)) !== r.amprenta) return { ok: false, motiv: 'amprenta', detaliu: r.cale };",
  "    if ((await sha256(o)) !== r.amprenta) return { ok: false, motiv: 'amprenta', detaliu: r.cale };", 'unit', 'mărimea din manifest nu se verifică')
o('C09', F, "    if (!o) {\n      lipsa.push(r.cale);\n      continue;\n    }", "    if (!o) return { ok: false, motiv: 'amprenta', detaliu: r.cale };", 'unit',
  'o resursă lipsă oprește deschiderea')
o('C10', F, "    if (!o) {\n      lipsa.push(r.cale);\n      continue;\n    }", "    if (!o) continue;", 'unit', 'resursa lipsă nu e numită')
o('C11', F, "  if (typeof amprenta !== 'string' || !AMPRENTA.test(amprenta) || d['cale'] !== caleResursa(fel, amprenta)) return null;",
  "  if (typeof amprenta !== 'string' || !AMPRENTA.test(amprenta) || typeof d['cale'] !== 'string') return null;", 'unit', 'calea din manifest, luată de bună')
o('C12', F, "  if (typeof amprenta !== 'string' || !AMPRENTA.test(amprenta) || d['cale'] !== caleResursa(fel, amprenta)) return null;",
  "  if (typeof amprenta !== 'string' || d['cale'] !== caleResursa(fel, amprenta)) return null;", 'unit', 'o amprentă stricată în manifest trece')
# 3.Bs (23.12): mutată pe codul de azi (3c7fe6431: felul `model` primit în manifest)
o('C13', F, "  if (fel !== 'imagine' && fel !== 'harta' && fel !== 'dala' && fel !== 'model') return null;", "  if (typeof fel !== 'string') return null;", 'unit', 'un fel necunoscut trece')
o('C14', F, "  if (typeof marime !== 'number' || !Number.isSafeInteger(marime) || marime < 0) return null;", "  if (typeof marime !== 'number') return null;", 'unit',
  'o mărime negativă trece')
o('C15', F, "  if (typeof tip !== 'string' || tip === '' || !intregPozitiv(latimePx) || !intregPozitiv(inaltimePx)) return null;", "  if (typeof tip !== 'string') return null;", 'unit',
  'imaginea fără mărime în pixeli trece')
o('C16', F, "  if (typeof aplicatie !== 'string' || !intregPozitiv(schema) || typeof nume !== 'string' || typeof data !== 'string' || typeof faraResurse !== 'boolean') return { motiv: 'manifest' };",
  "  if (typeof aplicatie !== 'string' || !intregPozitiv(schema) || typeof data !== 'string' || typeof faraResurse !== 'boolean') return { motiv: 'manifest' };", 'unit',
  'numele care nu e text trece')
o('C17', F, "  if (!Array.isArray(d['resurse'])) return { motiv: 'manifest' };", "  if (!Array.isArray(d['resurse'])) return { format: FORMAT_CVS2, versiune, aplicatie, schema, nume, data, faraResurse, resurse: [] };", 'unit',
  'lista resurselor stricată, luată drept goală')
o('C18', F, "  return { ok: true, manifest, document: dec.decode(doc), miniatura: mini ? dec.decode(mini) : null, resurse, lipsa };",
  "  return { ok: true, manifest, document: dec.decode(doc), miniatura: null, resurse, lipsa };", 'unit', 'miniatura nu vine înapoi')
o('C19', F, "      ? { fel: 'imagine', amprenta: r.amprenta, octeti: o, tip: r.tip ?? '', latimePx: r.latimePx ?? 0, inaltimePx: r.inaltimePx ?? 0 }",
  "      ? { fel: 'imagine', amprenta: r.amprenta, octeti: o, tip: r.tip ?? '', latimePx: r.inaltimePx ?? 0, inaltimePx: r.latimePx ?? 0 }", 'unit',
  'imaginea citită, cu lățimea și înălțimea pe dos')

SETURI = {'unit': ['test/unit/fisierCvs2.test.ts']}
