# Lista de otrăvuri a feliei 29.A↑e-4 (reparația recenziei 48022679817 a lui 29.A↑e-3, ADR 0400 §C 9), 08.12.2026, alese de
# autor: dreptul ținut judecat cum îl vede poarta exportului (`dreptLaZi` la `acum`), pe `pana` și pe zilele offline. Prinse
# de `test/unit/abonamentPanou.test.ts` (set `u`). Plus un martor. Se rulează din rădăcina unei clone, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


FP = 'src/app/abonamentPanou.ts'

o('Q00', FP, "  const d = dreptLaZi(drept, acum);\n  return d.plan !== 'abonament'", "  const d = dreptLaZi(drept, acum);\n  const nefolositQ = 1; void nefolositQ;\n  return d.plan !== 'abonament'", 'u',
  'martorul (trebuie să scape)')
o('Q01', FP, "  const d = dreptLaZi(drept, acum);\n  return d.plan !== 'abonament'", "  const d = drept;\n  return d.plan !== 'abonament'", 'u',
  'dreptul judecat așa cum e ținut (cazul recenziei: același nivel, expirat local, fără reconfirmare)')
o('Q02', FP, "  const d = dreptLaZi(drept, acum);\n  return d.plan !== 'abonament'", "  const d = drept.pana !== null && acum >= drept.pana ? dreptLaZi(drept, acum) : drept;\n  return d.plan !== 'abonament'", 'u',
  'doar grația trecută, nu și zilele offline depășite')
o('Q03', FP, "  const d = dreptLaZi(drept, acum);\n  return d.plan !== 'abonament'", "  const d = dreptLaZi({ ...drept, pana: null }, acum);\n  return d.plan !== 'abonament'", 'u',
  'doar zilele offline, nu și grația trecută')
o('Q04', FP, "  const d = dreptLaZi(drept, acum);\n  return d.plan !== 'abonament'", "  const d = dreptLaZi(drept, acum + 86_400_000);\n  return d.plan !== 'abonament'", 'u',
  'judecat cu o zi înainte (pragul zilelor offline mutat)')

SETURI = {
    'u': ['test/unit/abonamentPanou.test.ts'],
}
