# Lista de otrăvuri a feliei 29.A↑c-3 (reparațiile recenziei 47820404420 a lui 29.A↑c, ADR 0400 §B 4–5), 07.12.2026, alese
# de autor: a doua plată nu se dă (abonamentele vii din Stripe, sesiunea deschisă refolosită, cea pe alt preț închisă, seria
# sesiunilor cu cererea lângă ea, sesiunea pe drum), webhook-ul cu două abonamente vii (contul nu sare, dublura în jurnal,
# cel ținut judecat după starea lui din Stripe) și perioada în secunde. Prinse de `functions/test/abonament.emulator.test.ts`
# și `abonamente.webhook.emulator.test.ts` (seturile `p` și `w`, câte un fișier, sub `firebase emulators:exec --only auth,firestore,functions,storage`).
# Plus un martor. Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


PL = 'functions/src/abonamente/plata.ts'
WH = 'functions/src/abonamente/webhook.ts'

o('X00', PL, "const PE_DRUM_MS = 60_000;", "const PE_DRUM_MS = 60_000;\nconst NEFOLOSIT_X = 1;", 'p', 'martorul (trebuie să scape)')
o('X01', PL, "    // A doua plată nu se dă (§B 4), nici cât abonamentul plătit încă n-a ajuns în cont prin webhook: întâi ce spune Stripe.\n    if (await ctx.stripe.abonamenteVii(client) > 0) return portal(client);\n", '', 'p',
  'plătită, cât webhook-ul n-a scris în cont: a doua sesiune')
o('X02', PL, "      if (d !== null && d.pret === pret) return { ok: true, fel: 'checkout', url: d.url };\n", '', 'p',
  'sesiunea deschisă nu se refolosește')
o('X03', PL, "        await ctx.stripe!.expiraSesiunea(d.id);\n", '', 'p',
  'sesiunea pe alt preț rămâne deschisă (două de plătit)')
o('X04', PL, "        if (acum !== vazuta || peDrum) return aceeasi ? acum : null;", "        if (acum !== vazuta || peDrum) return acum;", 'p',
  'o cerere diferită, deodată, ia seria celeilalte (două sesiuni)')
o('X05', PL, "        if (acum !== vazuta || peDrum) return aceeasi ? acum : null;", "        if (acum !== vazuta) return aceeasi ? acum : null;", 'p',
  'sesiunea pe drum spre Stripe nu e văzută (a doua sesiune, sau alta pe alt preț)')
o('X11', PL, "        const intoarsa = acum > 0 && numarSerie(d.get('stripe.sesiuneCheckoutSerie')) === acum;",
  "        const intoarsa = false;", 'p', 'o sesiune expirată e luată drept pe drum (aceeași sesiune moartă, din nou)')
o('X06', PL, "    const s = await ctx.stripe.checkout(cerere, cheie({ checkout: cerere, serie }));",
  "    const s = await ctx.stripe.checkout(cerere, cheie({ checkout: cerere, serie, cand: ctx.acum.getTime() }));", 'p',
  'cheia ține de ceas (al doilea tab, mai târziu, altă sesiune)')
o('X07', WH, "      else if (altul) r = 'abonament-dublu';\n", '', 'w', 'cu două abonamente vii, contul sare de la unul la altul')
o('X08', WH, "      const tinutExistent = tinut === tinutInainte\n        ? tinutAcum !== null && abonamentExistent(tinutAcum)\n        : stareTinuta",
  "      const tinutExistent = false\n        ? tinutAcum !== null && abonamentExistent(tinutAcum)\n        : stareTinuta", 'w',
  'cel ținut judecat după starea din cont, rămasă în urmă')
o('X09', WH, "perioadaDe: Timestamp.fromMillis(s.perioadaDeS * 1000),", "perioadaDe: Timestamp.fromMillis(s.perioadaDeS),", 'w',
  'perioada scrisă în 1970 (secundele luate drept milisecunde)')
o('X10', WH, "  if (rezultat === 'abonament-dublu') {", "  if (rezultat === ('niciodata' as never)) {", 'w', 'dublura nu ajunge în jurnal')

SETURI = {
    'p': ['functions/test/abonament.emulator.test.ts'],
    'w': ['functions/test/abonamente.webhook.emulator.test.ts'],
}
