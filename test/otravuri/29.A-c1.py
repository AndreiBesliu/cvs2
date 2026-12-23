# Lista de otrăvuri a feliei 29.A↑c-1 (ADR 0400 §B 5: webhook-ul Stripe), 07.12.2026, alese de autor: semnătura (schema,
# corpul brut, timpul, compararea), evenimentul văzut o singură dată, abonamentul citit din Stripe (nu din eveniment),
# lista albă a produselor din catalog, omul și clientul lui, abonamentul vechi care nu calcă peste cel nou, dreptul
# recalculat. Plus două reparații ale recenziei 47711638101 (K05 din `29.A-b2c.py`, mutată pe generații). Prinse de
# `test/unit/abonamente.semnatura.test.ts` (set `u`) și de `functions/test/abonamente.webhook.emulator.test.ts` (set `e`,
# sub `firebase emulators:exec --only auth,firestore,functions,storage`). Plus un martor. Se rulează cu
# `scripts/otravuri.py`, dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


SM = 'functions/src/abonamente/semnatura.ts'
WH = 'functions/src/abonamente/webhook.ts'

o('W00', WH, "const PASTRARE_EVENIMENT_MS = ", "const NEFOLOSIT_W = 1;\nconst PASTRARE_EVENIMENT_MS = ", 'e', 'martorul (trebuie să scape)')
# Semnătura.
o('W01', SM, "    else if (cheie === 'v1') v1.push(val);", "    else if (cheie === 'v1' || cheie === 'v0') v1.push(val);", 'u',
  'schema v0 (a mediului de probă) trece drept semnătură')
o('W02', SM, "  const asteptat = createHmac('sha256', secret).update(`${t}.`, 'utf8').update(corp).digest();",
  "  const asteptat = createHmac('sha256', secret).update(corp).digest();", 'u', 'timpul nu intră în ce se semnează (reluarea trece)')
o('W03', SM, "  if (Math.abs(acumMs / 1000 - Number(t)) > TOLERANTA_SEMNATURA_S) return { ok: false, motiv: 'timp' };\n", '', 'u',
  'o semnătură veche trece (reluarea unui eveniment captat)')
o('W04', SM, "  const bun = v1.some((s) => /^[0-9a-f]{64}$/i.test(s) && timingSafeEqual(Buffer.from(s, 'hex'), asteptat));",
  "  const bun = v1.length > 0;", 'u', 'orice v1 trece')
o('W05', SM, "  if (secret === '') return { ok: false, motiv: 'secret' };\n", '', 'u', 'un secret gol semnează (oricine îl știe)')
o('W06', SM, "  if (Math.abs(acumMs / 1000 - Number(t)) > TOLERANTA_SEMNATURA_S)", "  if (acumMs / 1000 - Number(t) > TOLERANTA_SEMNATURA_S)", 'u',
  'o semnătură din viitor trece')
# Webhook-ul.
# 3.Bs (23.12): mutată pe codul de azi (2db97dcab: refuzul se notează și în Diagnoza, blocul are patru rânduri)
o('W07', WH, "  if (ctx.secret === null || ctx.secret === '') {\n    await noteaza(db, acum, { refuz: 'neconfigurat' });\n"
  "    return raspuns(503, { ok: false, motiv: 'neconfigurat' });\n  }\n", '', 'e',
  'fără secret, evenimentele trec nesemnate')
# 3.Bs (23.12): mutată pe codul de azi (2db97dcab: refuzul semnăturii se notează și în Diagnoza)
o('W08', WH, "  if (!sem.ok) {\n    await noteaza(db, acum, { refuz: 'semnatura' });\n    return raspuns(400, { ok: false, motiv: sem.motiv });\n  }\n",
  '', 'e', 'semnătura nu se judecă')
# 3.Bs (23.12): mutată pe codul de azi (2db97dcab: evenimentul văzut se notează și în Diagnoza)
o('W09', WH, "  if ((await refEv.get()).exists) {\n    await ultim('deja');\n    return raspuns(200, { ok: true, rezultat: 'deja' });\n  }\n",
  '', 'e', 'același eveniment se tratează de două ori (în afara tranzacției)')
o('W10', WH, "    if ((await tx.get(refEv)).exists) return 'deja';\n", "    await tx.get(refEv);\n", 'e',
  'în tranzacție, evenimentul văzut nu oprește a doua scriere')
# 3.Bs (23.12): mutată pe codul de azi (2db97dcab: lipsa cheii se notează și în Diagnoza)
o('W11', WH, "  if (ctx.stripe === null) {\n    await ultim('fara-stripe');\n    return raspuns(503, { ok: false, motiv: 'fara-stripe' });\n  }\n",
  "  if (ctx.stripe === null) {\n    return tine('fara-abonament', null, tinta.id);\n  }\n", 'e',
  'fără cheia Stripe, evenimentul e ținut (Stripe nu-l mai reia, abonamentul se pierde)')
o('W12', WH, "  const nivel = catalog?.niveluri.find((n) => n.stripeProdus !== null && n.stripeProdus === a.produs) ?? null;",
  "  const nivel = catalog?.niveluri.find((n) => n.id === 'pro') ?? null;", 'e', 'produsul nu se judecă (orice abonament dă un nivel)')
o('W13', WH, "  if (nivel === null || a.perioada === null) {", "  if (nivel === null) {", 'e', 'o perioadă străină trece')
o('W14', WH, "      if (client !== null && client !== a.client) r = 'client-diferit';\n      else ", "      ", 'e',
  'abonamentul altui client Stripe se scrie în contul omului')
o('W15', WH, "      else if (altul && !nouExistent) r = 'alt-abonament';\n", '', 'e',
  'un abonament vechi, anulat, calcă peste cel nou')
# 3.Bs (23.12): mutată pe codul de azi (810b943aa: reducerea contului se scrie în același update, înaintea clientului)
o('W16', WH, "'abonament.reducere': reducere, 'stripe.client': s.client, 'stripe.abonament': s.id, drept,",
  "'abonament.reducere': reducere, 'stripe.client': s.client, 'stripe.abonament': s.id,", 'e',
  'dreptul nu se recalculează (abonatul rămâne pe proba trecută)')
o('W17', WH, "      const id = sir(o['subscription']) ?? sir(obiect(obiect(o['parent'])?.['subscription_details'])?.['subscription']);",
  "      const id = sir(o['subscription']);", 'e', 'factura cu abonamentul în `parent` (API-ul nou) nu se recunoaște')
o('W18', WH, "  const uid = tinta.uid ?? (a.uid !== null && RE_UID.test(a.uid) ? a.uid : null) ?? await omulClientului(db, a.client);",
  "  const uid = tinta.uid ?? (a.uid !== null && RE_UID.test(a.uid) ? a.uid : null);", 'e', 'omul nu se caută după clientul Stripe')
o('W19', WH, "  const tinta = FELURI.has(fel) ? abonamentulEvenimentului(fel, o) : null;",
  "  const tinta = abonamentulEvenimentului(fel, o);", 'e', 'orice fel de eveniment citește un abonament')
o('W21', WH, "  if (idEv === null || !RE_EVENIMENT.test(idEv) || fel === null || o === null)",
  "  if (idEv === null || fel === null || o === null)", 'e', 'un id de eveniment oarecare devine cale în bază')

SETURI = {
    'u': ['test/unit/abonamente.semnatura.test.ts'],
    'e': ['functions/test/abonamente.webhook.emulator.test.ts'],
}
