# Lista de otrăvuri a feliei 28.9↑e („Mașina mea” în cont, ADR 0295, alegerea 3b), 20.12.2026, aleasă de autor: cheia `masina` a
# callable-ului `preferinte`, cu plafonul ei; legătura mașinii (citirea, scrierea și normalizarea depozitului); depozitul care
# ascultă schimbările din alte file. Probele pe emulatoare (fundalul, Setările, banda, nota din fereastră): `28.9e-emu.py`.
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă a ramurii, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


C = 'shared/preferinte.ts'
S = 'src/app/preferinteSincronizare.ts'
MM = 'src/app/masinaMea.ts'

o('U01', C, "export const CHEI_PREFERINTE = ['cote', 'masina'] as const;", "export const CHEI_PREFERINTE = ['cote'] as const;", 'cont',
  'cheia `masina` refuzată de contract (serverul n-ar primi mașina)')
o('U02', C, "{ cote: 16384, masina: 131072 }", "{ cote: 16384, masina: 16384 }", 'cont',
  'plafonul mașinii cât al cotelor: un `$$` lung nu mai încape')
o('U03', C, "octetiPreferinte(json) > OCTETI_PREFERINTE[cheie]) return false;", "octetiPreferinte(json) > OCTETI_PREFERINTE.masina) return false;", 'cont',
  'plafonul mașinii pus și pe cote')
o('U04', S, "  normal: (json) => textMasina(json === null ? MASINA_IMPLICITA : masinaDin(json)),",
  "  normal: () => textMasina(MASINA_IMPLICITA),", 'cont', 'mașina din cont citită ca implicitele: al doilea calculator nu primește nimic')
o('U05', S, "  pune: (text) => { schimbaMasinaMea(masinaDin(text)); },", "  pune: () => undefined,", 'cont',
  'mașina venită din cont nu ajunge în depozit')
o('U06', S, "  cheie: 'masina', cheieStare: CHEIE_STARE_MASINA_CONT,", "  cheie: 'cote', cheieStare: CHEIE_STARE_MASINA_CONT,", 'cont',
  'mașina scrisă peste setările cotelor')
o('U07', S, "  aici: () => textMasina(masinaMea()),", "  aici: () => textMasina(MASINA_IMPLICITA),", 'cont',
  'valorile de aici nu urcă în cont (se citesc ca implicitele)')
o('E01', MM, "  if (typeof window !== 'undefined') window.addEventListener('storage', dinAltaFila);\n", "", 'e2e',
  'depozitul nu ascultă alte file: o filă scrie peste ce a schimbat cealaltă')
o('E02', MM, "  acum = nou;\n  for (const f of ascultatori) f();\n}\n\n/** Valorile de acum", "  for (const f of ascultatori) f();\n}\n\n/** Valorile de acum", 'e2e',
  'schimbarea altei file anunțată, dar nețiută')

SETURI = {'cont': ['test/unit/masinaMea.cont.test.ts']}
E2E = ['test/e2e/masinaMea.spec.ts']
