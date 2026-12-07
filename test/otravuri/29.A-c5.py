# Lista de otrăvuri a feliei 29.A↑c-5 (mărunțișurile recenziei 47897299759 a lui 29.A↑c-4, ADR 0400 §B 5), 07.12.2026, alese
# de autor: înlocuitorul celui ținut și încheiat se alege întâi după drept (activ, în probă), apoi după plata întârziată,
# apoi după capătul perioadei. Prinse de `functions/test/abonamente.webhook.emulator.test.ts` (setul `w`, sub
# `firebase emulators:exec --only auth,firestore,functions,storage`). Plus un martor. Se rulează cu `scripts/otravuri.py`,
# dintr-o clonă, după commit. Invarianta reverificării din plată (o eroare internă în locul unei limite care nu se putea
# atinge) n-are otravă: codul nu se poate ajunge, deci orice otravă pe el ar fi echivalentă.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


WH = 'functions/src/abonamente/webhook.ts'

o('Z00', WH, "  const nivelul = (x: AbonamentStripe) =>", "  const NEFOLOSIT_Z = 1;\n  const nivelul = (x: AbonamentStripe) =>", 'w',
  'martorul (trebuie să scape)')
o('Z01', WH, "treaptaDrept(x) - treaptaDrept(y) || ", "", 'w', 'înlocuitorul ales doar după perioadă: cel neplătit înaintea celui activ')
o('Z02', WH, "x.stare === 'past_due' ? 1 : 2", "2", 'w', 'plata întârziată la fel cu cel neplătit (fără grație)')
o('Z03', WH, "(x.stare === 'active' || x.stare === 'trialing' ? 0", "(x.stare === 'trialing' ? 0", 'w',
  'cel activ nu are drept: unul cu plata întârziată trece înaintea lui')
o('Z04', WH, "treaptaDrept(x) - treaptaDrept(y)", "treaptaDrept(y) - treaptaDrept(x)", 'w', 'ordinea treptelor întoarsă')

SETURI = {
    'w': ['functions/test/abonamente.webhook.emulator.test.ts'],
}
