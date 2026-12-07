# Lista de otrăvuri a feliei 29.A↑d-2 (reparațiile recenziei 47930612569 a lui 29.A↑d, ADR 0400 §G 25), 07.12.2026, alese de
# autor: cheile rândurilor noi, unice și fără legătură cu id-ul; pluralul abonaților; „Ordinea” și „Luni” ca text, golul ca
# greșeală pe câmp; mesajul salvării ținut până la citirea de după. Prinse de `test/unit/admin.abonamente.test.ts` (set `u`)
# și, pe emulatoare, de `test/e2e-emulator/fila-abonamente.emulator.spec.ts` (setul „e2e”, cu
# `scripts/otravuri-emulatoare.py`). Plus un martor. Se rulează din rădăcina unei clone, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


FO = 'src/admin/abonamente/formular.ts'
FA = 'src/admin/abonamente/FilaAbonamente.tsx'
RO = 'src/i18n/admin.ro.ts'

o('G00', FO, "const ZI_MS = 86_400_000;", "const ZI_MS = 86_400_000;\nconst NEFOLOSIT_G = 1;", 'u', 'martorul (trebuie să scape)')
o('G01', FO, "{ cheie: cheieNoua('nou-n:', f.niveluri.map((n) => n.cheie)), nivel,", "{ cheie: `nou:${id}`, nivel,", 'u',
  'cheia nivelului nou ține de id: al doilea nivel nou o ia pe a celui redenumit')
o('G02', FO, "{ cheie: cheieNoua('nou-r:', f.reduceri.map((r) => r.cheie)), reducere,", "{ cheie: `nou:${id}`, reducere,", 'u',
  'cheia reducerii noi ține de id')
o('G03', FO, "  return `${prefix}${n + 1}`;", "  return `${prefix}${n}`;", 'u', 'prima cheie nouă e „0”, a doua tot „1”: se repetă')
o('G04', RO, "'admin.ab.abonati': { one: '1 abonat', few: '{n} abonați', other: '{n} de abonați' },", "'admin.ab.abonati': { one: '1 abonat', few: '{n} abonați', other: '{n} abonați' },", 'u',
  '„20 abonați”, fără „de”')
o('G05', RO, "one: '„{nivel}”: 1 abonat.'", "one: '„{nivel}”: 1 abonați.'", 'u', 'confirmarea spune „1 abonați”')
o('G06', FO, "    if (ordine === null) greseala(n.cheie, 'ordine');\n", '', 'u', 'ordinea goală se păstrează pe tăcute')
o('G07', FO, "      if (luni === null) greseala(r.cheie, 'luni');", "      if (luni === null) void 0;", 'u', 'lunile goale se păstrează pe tăcute')
o('G08', FO, "      else durata = { fel: 'luni', luni };\n", '', 'u', 'lunile scrise nu ajung în catalog')
o('G09', FO, "an: textEuro(n.preturi.an.suma, limba), ordine: String(n.ordine), existent: true", "an: textEuro(n.preturi.an.suma, limba), ordine: '', existent: true", 'u',
  'ordinea citită din catalog lipsește din câmp')
o('E01', FA, "      dupa.tine(t(r.schimbat ? 'admin.ab.salvat' : 'admin.ab.neschimbat', { versiune: r.catalog.versiune }));",
  "      setLucru({ faza: 'gata', mesaj: t(r.schimbat ? 'admin.ab.salvat' : 'admin.ab.neschimbat', { versiune: r.catalog.versiune }) });", 'e2e',
  'mesajul și „Salvează” vin înaintea citirii de după (ce scrii e aruncat, al doilea clic dă ciocnire)')
o('E02', FA, "        setFormular(r.catalog === null ? null : formularDin(r.catalog, limba));\n        dupa.citit();\n",
  "        setFormular(r.catalog === null ? null : formularDin(r.catalog, limba));\n", 'e2e', 'mesajul nu mai apare după citire: „Salvează” rămâne ocupat')
o('E03', FA, "<Camp eticheta={t('admin.ab.ordine')} valoare={n.ordine} atribut=\"ordine\" latime={3} gresit={greseli.includes('ordine')}",
  "<Camp eticheta={t('admin.ab.ordine')} valoare={n.ordine} atribut=\"ordine\" latime={3}", 'e2e', 'ordinea goală nu e roșie')

SETURI = {
    'u': ['test/unit/admin.abonamente.test.ts'],
}
E2E = ['test/e2e-emulator/fila-abonamente.emulator.spec.ts']
T = (E2E[0], 'recenzia 47930612569')
GREP = {'E01': T, 'E02': T, 'E03': T}
