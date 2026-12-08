# Lista de otrăvuri a feliei 29.A↑f-4 (reparațiile recenziei 48051556799 a lui 29.A↑f-1 + f-2, ADR 0400 §E 13), 08.12.2026,
# alese de autor: ordinea catalogului scrisă de job și citită de filă (cheile unei hărți din Firestore vin sortate după nume),
# pluralul abonamentelor din afara catalogului, ziua stricată pe ziua care contează. Prinse de `test/unit/admin.venituri.test.ts`
# (set `u`), `functions/test/venituri.emulator.test.ts` (set `e`, sub `firebase emulators:exec --only firestore,storage`) și, în
# browser, de `test/e2e-emulator/venituri.emulator.spec.ts` (setul „e2e”, cu `scripts/otravuri-emulatoare.py`). Plus un martor.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


D = 'src/admin/venituri/date.ts'
J = 'functions/src/abonamente/venituri.ts'

o('K00', D, "  const loc = (id: string): number => { const i = ord.indexOf(id); return i < 0 ? ord.length : i; };",
  "  const loc = (id: string): number => { const i = ord.indexOf(id); return i < 0 ? ord.length : i; };\n  const nefolositK = 1; void nefolositK;", 'u',
  'martorul (trebuie să scape)')
o('K01', D, "  peNivel.sort((a, b) => loc(a.id) - loc(b.id) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));", "", 'u',
  'fila în ordinea cheilor din document (cum era: Atelier, Hobby, Pro)')
o('K02', D, "  peNivel.sort((a, b) => loc(a.id) - loc(b.id) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));",
  "  peNivel.sort((a, b) => loc(a.id) - loc(b.id));", 'u', 'nivelurile din afara ordinii, în ordinea cheilor, nu după nume')
o('K03', J, "    ordineNiveluri: Object.keys(sume.peNivel),\n", "", 'e', 'jobul nu scrie ordinea catalogului')
o('K04', J, "    ordineNiveluri: Object.keys(sume.peNivel),\n", "    ordineNiveluri: Object.keys(sume.peNivel).sort(),\n", 'e',
  'ordinea scrisă după nume, nu după catalog')
o('K05', 'src/i18n/admin.ro.ts', "  'admin.ven.necunoscute': { one: 'Un abonament e pe un nivel care nu mai e în catalog: numărat aici, fără bani.', few:",
  "  'admin.ven.necunoscute': { one: '{n} abonamente sunt pe un nivel care nu mai e în catalog: numărate aici, fără bani.', few:", 'u',
  '„1 abonamente sunt”')
o('E01', D, "  peNivel.sort((a, b) => loc(a.id) - loc(b.id) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));", "", 'e2e',
  'în browser, nivelurile în ordinea cheilor din Firestore')
o('E02', D, "  for (const c of CAMPURI) if (!natural(x[c])) return null;\n", "", 'e2e',
  'ziua stricată citită: devine ultima zi')

SETURI = {
    'u': ['test/unit/admin.venituri.test.ts'],
    'e': ['functions/test/venituri.emulator.test.ts'],
}
E2E = ['test/e2e-emulator/venituri.emulator.spec.ts']
GREP = {'E01': 'cifrele zilei celei mai noi', 'E02': 'cifrele zilei celei mai noi'}
