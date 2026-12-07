# Lista de otrăvuri a feliei 29.A↑c-4 (reparațiile recenziei 47855801559 a lui 29.A↑c-3, ADR 0400 §B 4–5), 07.12.2026, alese
# de autor: dublul clic (o cerere care a văzut Stripe înaintea sesiunii întoarse se uită din nou, după ea) și abonamentul
# ținut care se încheie (un alt abonament viu al clientului, din catalog, îi ia locul). Prinse de
# `functions/test/abonament.emulator.test.ts` și `abonamente.webhook.emulator.test.ts` (seturile `p` și `w`, câte un fișier,
# sub `firebase emulators:exec --only auth,firestore,functions,storage`). Plus un martor. Se rulează cu `scripts/otravuri.py`,
# dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


PL = 'functions/src/abonamente/plata.ts'
WH = 'functions/src/abonamente/webhook.ts'

o('Y00', PL, "const PE_DRUM_MS = 60_000;", "const PE_DRUM_MS = 60_000;\nconst NEFOLOSIT_Y = 1;", 'p', 'martorul (trebuie să scape)')
o('Y01', PL, "        if (intoarsa && verificata !== acum) return { reverifica: acum };\n", '', 'p',
  'dublul clic: seria crescută orbește (a doua sesiune deschisă)')
o('Y02', PL, "      const dupa = await deschisaAcum();\n      if (dupa !== 'niciuna') return dupa;\n", '', 'p',
  'după reverificare, sesiunea întoarsă nu e căutată (a doua sesiune)')
o('Y03', PL, "      verificata = r.reverifica;\n", '', 'p', 'reverificarea nu se ține minte (a doua cerere a ei: eroare internă, din 29.A↑c-5)')
# Y04 (limita de trei încercări, coborâtă) a ieșit: limita nu se putea atinge, deci otrava era echivalentă (recenzia
# 47897299759; din 29.A↑c-5 limita e o invariantă, cu eroare internă).
o('Y05', WH, "      .filter((x) => x.id !== a.id && x.client === a.client && abonamentExistent(x) && x.perioada !== null && nivelul(x) !== null)",
  "      .filter((x) => x.id !== a.id && x.client === a.client && x.perioada !== null && nivelul(x) !== null)", 'w',
  'un abonament încheiat ia locul celui ținut')
o('Y06', WH, "      .filter((x) => x.id !== a.id && x.client === a.client && abonamentExistent(x) && x.perioada !== null && nivelul(x) !== null)",
  "      .filter((x) => x.id !== a.id && x.client === a.client && abonamentExistent(x) && x.perioada !== null)", 'w',
  'un abonament din afara catalogului ia locul celui ținut')
o('Y07', WH, "      .filter((x) => x.id !== a.id && x.client === a.client && abonamentExistent(x) && x.perioada !== null && nivelul(x) !== null)",
  "      .filter((x) => x.id !== a.id && abonamentExistent(x) && x.perioada !== null && nivelul(x) !== null)", 'w',
  'abonamentul altui client ia locul celui ținut')
o('Y08', WH, "  const inlocuitor = tinutInainte === a.id && !abonamentExistent(a)", "  const inlocuitor = false && tinutInainte === a.id && !abonamentExistent(a)", 'w',
  'dublura rămâne înghițită: contul încheiat, omul plătește fără drept')
o('Y09', WH, "          nivel: (inloc === null ? nivel : nivelul(inloc)!).id,", "          nivel: nivel.id,", 'w',
  'înlocuitorul scris cu nivelul celui încheiat')
o('Y10', WH, "        r = inloc === null ? 'scris' : 'inlocuit';", "        r = 'scris';", 'w', 'înlocuirea nu se vede în eveniment')
o('Y11', WH, "  const inlocuitor = tinutInainte === a.id && !abonamentExistent(a)", "  const inlocuitor = !abonamentExistent(a)", 'w',
  'un abonament încheiat, altul decât cel ținut, caută înlocuitor (citire în plus, înlocuire străină)')

SETURI = {
    'p': ['functions/test/abonament.emulator.test.ts'],
    'w': ['functions/test/abonamente.webhook.emulator.test.ts'],
}
