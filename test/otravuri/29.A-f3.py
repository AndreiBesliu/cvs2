# Lista de otrăvuri a feliei 29.A↑f-3 (ADR 0400 §E 14: Diagnoza Stripe), 08.12.2026, alese de autor: ce scrie webhook-ul în
# `stripeDiagnoza/webhook` (ultimul eveniment, modul din `livemode`, refuzurile pe motiv, rărirea celor nesemnate), regula de
# citire și verificările din fila Diagnoză (pragul de 24 h, motivele recente, secretul lipsă ca eșec, cheia față de instanță).
# Prinse de `functions/test/stripeDiagnoza.emulator.test.ts` (set `e`), `reguli.emulator.test.ts` (set `r`, câte un fișier, sub
# `firebase emulators:exec --only firestore,storage`) și `test/unit/admin.diagnoza.stripe.test.ts` (set `u`). Plus un martor. Se
# rulează din rădăcina unei clone, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


W = 'functions/src/abonamente/webhook.ts'
V = 'src/admin/diagnoza/verificari.ts'

o('H00', W, "const refuzuriScrise = new Map<MotivRefuz, number>();", "const refuzuriScrise = new Map<MotivRefuz, number>();\nconst NEFOLOSIT_H = 1; void NEFOLOSIT_H;", 'e',
  'martorul (trebuie să scape)')
o('H01', W, "  const live = ev?.['livemode'] === true;", "  const live = false;", 'e', 'modul live nespus (cheia live nu se vede)')
o('H02', W, "    const rarit = REFUZ_NESEMNAT.has(o.refuz) && inainte !== undefined && acum - inainte < RARIRE_REFUZ_MS;",
  "    const rarit = false;", 'e', 'refuzurile nesemnate nerărite (un val de cereri, un val de scrieri)')
o('H03', W, "    const rarit = REFUZ_NESEMNAT.has(o.refuz) && inainte !== undefined && acum - inainte < RARIRE_REFUZ_MS;",
  "    const rarit = inainte !== undefined && acum - inainte < RARIRE_REFUZ_MS;\n    refuzuriScrise.set(o.refuz, acum);", 'e',
  'și refuzurile semnate rărite (al doilea produs necunoscut din minut pierdut)')
o('H04', W, "    await noteaza(db, acum, { refuz: 'semnatura' });\n", "", 'e', 'semnătura greșită nețiunută')
o('H05', W, "    await ultim('deja');\n", "", 'e', 'un eveniment văzut deja nu mai e „ultimul”')
o('H06', W, "  'fara-stripe': 'fara-stripe', 'produs-necunoscut': 'produs-necunoscut', 'fara-cont': 'fara-cont',",
  "  'fara-stripe': 'fara-stripe', 'produs-necunoscut': 'produs-necunoscut',", 'e', 'evenimentul fără cont nu e refuz')
o('H07', W, "  if (o.ultimul) date['ultimul'] = { ...o.ultimul, la: Timestamp.fromMillis(acum) };",
  "  if (o.ultimul) date['ultimul'] = { ...o.ultimul, la: Timestamp.fromMillis(acum), cont: 'om' };", 'e',
  'contul în documentul diagnozei')
o('H08', 'firestore.rules', "    match /stripeDiagnoza/webhook {\n      allow read: if are('diagnoza.citeste');",
  "    match /stripeDiagnoza/{d} {\n      allow read: if are('diagnoza.citeste');", 'r', 'toată colecția citibilă, nu doar documentul webhook')
o('H09', 'firestore.rules', "    match /stripeDiagnoza/webhook {\n      allow read: if are('diagnoza.citeste');",
  "    match /stripeDiagnoza/webhook {\n      allow read: if are('diagnoza.citeste');\n      allow write: if are('diagnoza.citeste');", 'r',
  'diagnoza scrisă din client')
o('H10', V, "  else if (acum - u.la <= ZI_ORE_MS) v.push(", "  else if (acum - u.la <= 2 * ZI_ORE_MS) v.push(", 'u',
  'webhook-ul „bine” pe 48 h, nu pe 24')
o('H11', V, "  const recente = MOTIVE_REFUZ.filter((x) => { const la = s.refuzuri[x]; return la !== undefined && acum - la <= ZI_ORE_MS; });",
  "  const recente = MOTIVE_REFUZ.filter((x) => s.refuzuri[x] !== undefined);", 'u', 'un refuz vechi tot atenție')
o('H12', V, "stare: recente.includes('neconfigurat') ? 'esec' : 'atentie',", "stare: 'atentie',", 'u', 'secretul lipsă doar atenție')
o('H13', V, "  const asteptatLive = instanta === 'live';", "  const asteptatLive = instanta !== 'test';", 'u',
  'instanța locală socotită live')
o('H14', V, "  if (d.stripe !== undefined) v.push(...verificariStripe(d.stripe, d.instanta, d.acum));", "", 'u',
  'verificările Stripe lipsă din Diagnoză')

SETURI = {
    'u': ['test/unit/admin.diagnoza.stripe.test.ts'],
    'e': ['functions/test/stripeDiagnoza.emulator.test.ts'],
    'r': ['functions/test/reguli.emulator.test.ts'],
}
