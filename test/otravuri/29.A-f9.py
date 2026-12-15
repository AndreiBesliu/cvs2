# Lista de otrăvuri a feliei 29.A↑f-9 (plățile eșuate și ultimele plăți, ADR 0400 §E 13), 14.12.2026, alese de autor: copia
# facturii din eveniment (felul, suma plătită sau datorată, moneda, clipa, clientul), copia ținută, linkul; în webhook, copia
# ținută cu contul, fără Stripe, ordinea, TTL-ul; regula (doar „Venituri: citește”); în browser, listele pe feluri, ordinea,
# copia stricată sărită, contul și linkul. Prinse de `test/unit/plati.test.ts` (set `u`), `functions/test/plati.emulator.test.ts`
# (set `e`), `functions/test/reguli.emulator.test.ts` (set `r`) și, în browser, de
# `test/e2e-emulator/venituri.emulator.spec.ts` (setul „e2e”, cu `scripts/otravuri-emulatoare.py`). Plus un martor.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


S = 'shared/plati.ts'
W = 'functions/src/abonamente/webhook.ts'
R = 'firestore.rules'
P = 'src/admin/venituri/Plati.tsx'

o('U00', S, "export function linkFactura(", "const nefolositPl = 1; void nefolositPl;\nexport function linkFactura(", 'u', 'martorul (trebuie să scape)')
o('U01', S, "  const s = fel === 'platita' ? o['amount_paid'] : o['amount_due'];", "  const s = o['amount_paid'];", 'u',
  'eșuata cu suma plătită (0)')
o('U02', S, "felEveniment === 'invoice.paid' ? 'platita' : felEveniment === 'invoice.payment_failed' ? 'esuata' : null",
  "felEveniment === 'invoice.paid' ? 'platita' : felEveniment.startsWith('invoice.') ? 'esuata' : null", 'u', 'orice factură e o plată eșuată')
o('U03', S, "  const moneda = typeof o['currency'] === 'string' ? o['currency'].toLowerCase() : '';", "  const moneda = typeof o['currency'] === 'string' ? o['currency'] : '';",
  'u', 'moneda mare nu se citește')
o('U04', S, "  const creatS = typeof creatEvS === 'number' && Number.isFinite(creatEvS) ? creatEvS : o['created'];", "  const creatS = o['created'];", 'u',
  'clipa facturii în locul evenimentului')
o('U05', S, " || !Number.isFinite(creatS) || creatS <= 0) return null;", " || !Number.isFinite(creatS)) return null;", 'u', 'clipa 0 trece')
o('U06', S, "  const client = typeof c === 'string' && c !== '' ? c : obiect(c) && typeof c['id'] === 'string' ? c['id'] : null;",
  "  const client = typeof c === 'string' && c !== '' ? c : null;", 'u', 'clientul ca obiect nu se citește')
o('U07', S, "  if (!obiect(x) || !RE_FACTURA.test(id)) return null;", "  if (!obiect(x)) return null;", 'u', 'orice id ținut')
o('U08', S, "uid: typeof uid === 'string' && RE_UID.test(uid) ? uid : null };", "uid: typeof uid === 'string' ? uid : null };", 'u', 'un cont stricat trece')
o('U09', S, "`https://dashboard.stripe.com/${p.live ? '' : 'test/'}invoices/${p.id}`", "`https://dashboard.stripe.com/invoices/${p.id}`", 'u',
  'linkul fără modul de test')
o('W01', W, "      if (typeof la === 'number' && la > plata.la) return;\n", "", 'e', 'un eveniment vechi întoarce factura')
o('W02', W, "    const uid = plata.client === null ? null : await omulClientului(db, plata.client);", "    const uid = null;", 'e', 'fără contul clientului')
o('W03', W, "  if (plata !== null) await tinePlata(db, plata, ctx.acum);\n", "", 'e', 'webhook-ul nu ține copia')
o('W04', W, "        expiraLa: Timestamp.fromMillis(plata.la + PASTRARE_PLATA_MS),\n", "", 'e', 'copia fără TTL')
o('W05', W, "  const plata = plataDinEveniment(fel, o, ev?.['created'], live);", "  const plata = plataDinEveniment(fel, o, ev?.['created'], false);", 'e',
  'modul live pierdut')
o('R01', R, "    match /stripePlati/{factura} {\n      allow read: if are('venituri.citeste');", "    match /stripePlati/{factura} {\n      allow read: if request.auth != null;", 'r',
  'plățile citite de oricine are cont')
o('E01', P, "orderBy('la', 'desc')", "orderBy('la', 'asc')", 'e2e', 'în browser, cele mai vechi întâi')
o('E02', P, ".filter((p): p is PlataStripe => p !== null && p.fel === fel)", ".map((p) => p!)", 'e2e', 'în browser, copia stricată nu se sare')
o('E03', P, "<code data-ven=\"cont\" translate=\"no\">{p.uid ?? '—'}</code>", "<code data-ven=\"cont\" translate=\"no\">{'—'}</code>", 'e2e',
  'în browser, fără cont')

SETURI = {
    'u': ['test/unit/plati.test.ts'],
    'e': ['functions/test/plati.emulator.test.ts'],
    'r': ['functions/test/reguli.emulator.test.ts'],
}
E2E = ['test/e2e-emulator/venituri.emulator.spec.ts']
GREP = {'E01': 'plățile', 'E02': 'plățile', 'E03': 'plățile'}
