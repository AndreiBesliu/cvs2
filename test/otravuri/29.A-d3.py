# Lista de otrăvuri a feliei 29.A↑d-3 (mărunțișurile recenziei 47959268906 a lui 29.A↑d-2, ADR 0400 §G 25), 08.12.2026, alese
# de autor: ordinea unui nivel nou din câmpuri; formularul oprit cât salvarea e în curs. Prinse de
# `test/unit/admin.abonamente.test.ts` (set `u`) și, pe emulatoare, de `test/e2e-emulator/fila-abonamente.emulator.spec.ts`
# (setul „e2e”, cu `scripts/otravuri-emulatoare.py`). Plus un martor. Se rulează din rădăcina unei clone, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


FO = 'src/admin/abonamente/formular.ts'
FA = 'src/admin/abonamente/FilaAbonamente.tsx'

o('J00', FO, "export function cuReducereNoua(", "const NEFOLOSIT_J = 1;\nexport function cuReducereNoua(", 'u', 'martorul (trebuie să scape)')
o('J01', FO, "(/^\\d{1,3}$/.test(n.ordine.trim()) ? Number(n.ordine.trim()) : n.nivel.ordine)", "n.nivel.ordine", 'u',
  'ordinea nivelului nou din cea citită (Atelier la 10: nivelul nou ia 4)')
o('J02', FO, ": n.nivel.ordine))) + 1;", ": 0))) + 1;", 'u', 'un câmp golit pierde ordinea citită a rândului')
o('E01', FA, '<fieldset className="ab-formular" disabled={ocupat} data-ab="formular">', '<fieldset className="ab-formular" data-ab="formular">', 'e2e',
  'formularul se poate scrie cât se recitește: un nivel nou dispare la citire')

SETURI = {
    'u': ['test/unit/admin.abonamente.test.ts'],
}
E2E = ['test/e2e-emulator/fila-abonamente.emulator.spec.ts']
T = (E2E[0], 'recenzia 47930612569')
GREP = {'E01': T}
