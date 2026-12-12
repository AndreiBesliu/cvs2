# Lista de otrăvuri a feliei 29.A↑f-8 („Ia-l în catalog”, ADR 0400 §G 23), 12.12.2026, alese de autor: ce se poate lua
# (doar un preț străin, lunar sau anual, în euro, cu suma din margini, pe un nivel din catalog), catalogul cerut, pregătirea
# cu prețul luat (îl ține pe locul și suma lui, arhivează prețul vechi, nu face unul nou), cererea; în callable, copia lăsată,
# prețul luat dat scrierii, refuzul, auditul; în browser, „Ia-l” oprit cu formularul nesalvat, mesajul salvării, motivul.
# Prinse de `test/unit/abonamente.preluare.test.ts` (set `u`), `functions/test/abonamente.diferente.emulator.test.ts`
# (set `e`) și, în browser, de `test/e2e-emulator/fila-abonamente.emulator.spec.ts` (setul „e2e”, cu
# `scripts/otravuri-emulatoare.py`). Plus un martor.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


S = 'shared/abonamenteDiferente.ts'
K = 'shared/abonamenteCatalog.ts'
A = 'functions/src/abonamente/actiuni.ts'
D = 'src/admin/abonamente/Diferente.tsx'

o('U00', S, "  if (d.fel !== 'pret-strain') return { fel: 'refuz', motiv: 'fel' };",
  "  const nefolositP = 1; void nefolositP;\n  if (d.fel !== 'pret-strain') return { fel: 'refuz', motiv: 'fel' };", 'u', 'martorul (trebuie să scape)')
o('U01', S, "  if (d.fel !== 'pret-strain') return { fel: 'refuz', motiv: 'fel' };", "  if (d.fel === 'cupon-strain') return { fel: 'refuz', motiv: 'fel' };", 'u',
  'un preț sau produs oprit, de luat')
o('U02', S, "  if (d.interval !== 'luna' && d.interval !== 'an') return { fel: 'refuz', motiv: 'interval' };\n", "", 'u',
  'orice interval se ia')
o('U03', S, "  if (d.moneda === null || d.moneda.toLowerCase() !== 'eur') return", "  if (d.moneda === null) return", 'u', 'orice monedă se ia')
o('U04', S, " || d.suma < m.min || d.suma > m.max) return", " || d.suma > m.max) return", 'u', 'sub marginea de jos se ia')
o('U05', S, " || d.suma < m.min || d.suma > m.max) return", " || d.suma < m.min) return", 'u', 'peste marginea de sus se ia')
o('U06', S, "  if (c === null || !c.niveluri.some((n) => n.id === d.nivel)) return { fel: 'refuz', motiv: 'nivel' };\n", "", 'u',
  'un nivel plecat se ia')
o('U07', S, "niveluri: c.niveluri.map((n) => (n.id !== p.nivel ? n :", "niveluri: c.niveluri.map((n) => (n.id === 'nimeni' ? n :", 'u',
  'suma pusă pe toate nivelurile')
o('U08', K, "      if (v?.stripe != null && v.stripe !== luat.pret) pasi.push({ fel: 'pret-arhivat', pret: v.stripe });\n", "", 'u',
  'prețul vechi nu se arhivează')
o('U09', K, " && p.perioada === per && p.suma === cerut.preturi[per].suma);", " && p.perioada === per);", 'u', 'prețul luat pe altă sumă')
o('U10', K, "const luat = preluate.find((p) => p.nivel === cerut.id && p.perioada === per &&", "const luat = preluate.find((p) => p.nivel === cerut.id &&", 'u',
  'prețul luat pe altă perioadă')
o('U11', K, "      continue;\n    }\n    const acelasi", "    }\n    const acelasi", 'u', 'prețul luat face și un preț nou')
o('U12', K, "typeof vazuta !== 'number' || !Number.isInteger(vazuta) || vazuta < 0) return null;\n    return { actiune: 'ia-diferenta'",
  "typeof vazuta !== 'number') return null;\n    return { actiune: 'ia-diferenta'", 'u', 'orice versiune văzută')
o('A01', A, "  const dif = copie === null ? undefined : diferente(r.catalog, [copie])[0];",
  "  const dif = copie === null ? undefined : diferente(r.catalog, [{ ...copie, lasat: false }])[0];", 'e', 'o copie lăsată se ia')
o('A02', A, "cerutCuPreluare(r.catalog, p), vazuta, false, stripe, acum, proba, [p]);", "cerutCuPreluare(r.catalog, p), vazuta, false, stripe, acum, proba, []);",
  'e', 'scrierea nu primește prețul luat')
o('A03', A, "  if (p.fel === 'refuz') throw new HttpsError('failed-precondition', MOTIVE_PRELUARE[p.motiv]);",
  "  if (p.fel === 'refuz' && Number.isNaN(0)) throw new HttpsError('failed-precondition', MOTIVE_PRELUARE[p.motiv]);", 'e', 'refuzul nu oprește')
o('A04', A, "    preluat: preluate[0]?.pret ?? null,", "    preluat: null,", 'e', 'auditul nu spune prețul luat')
o('A05', A, "  if (dif === undefined || r.catalog === null) throw", "  if (r.catalog === null) throw", 'e', 'un obiect care nu e diferență trece mai departe')
o('E01', D, "disabled={ocupat || blocat} title=", "disabled={ocupat} title=", 'e2e', 'în browser, „Ia-l” pornit cu formularul nesalvat')
o('E02', D, "      if (r.ok) luat(r.catalog.versiune);", "      if (r.ok) dupa();", 'e2e', 'în browser, fără mesajul salvării')
o('E03', D, "{p.fel === 'refuz' && p.motiv !== 'fel' ?", "{p.fel === 'refuz' && p.motiv === 'fel' ?", 'e2e', 'în browser, motivul nu se spune')

SETURI = {
    'u': ['test/unit/abonamente.preluare.test.ts'],
    'e': ['functions/test/abonamente.diferente.emulator.test.ts'],
}
E2E = ['test/e2e-emulator/fila-abonamente.emulator.spec.ts']
GREP = {'E01': 'Ia-l în catalog', 'E02': 'Ia-l în catalog', 'E03': 'Ia-l în catalog'}
