# Lista de otrăvuri a feliei 29.A↑c-2 (ADR 0400 §B 4: callable-ul `abonament`), 07.12.2026, alese de autor: catalogul
# fără id-urile Stripe și doar cu nivelurile vizibile, prețul ales de server din catalog, clientul Stripe făcut o dată și
# ținut, contul cu abonament trimis în portal, adresa confirmată și contul deschis, adresele de întoarcere doar ale
# aplicației, plata indisponibilă fără Stripe. Prinse de `functions/test/abonament.emulator.test.ts` (set `e`, sub
# `firebase emulators:exec --only auth,firestore,functions,storage`). Plus un martor. Se rulează cu `scripts/otravuri.py`,
# dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


PL = 'functions/src/abonamente/plata.ts'

o('P00', PL, "const INDISPONIBILA = ", "const NEFOLOSIT_P = 1;\nconst INDISPONIBILA = ", 'e', 'martorul (trebuie să scape)')
o('P01', PL, "  return (c?.niveluri ?? []).filter((n) => n.vizibil).sort(", "  return (c?.niveluri ?? []).sort(", 'e',
  'nivelurile ascunse apar în panou')
o('P02', PL, "    preturi: { luna: n.preturi.luna.suma, an: n.preturi.an.suma },", "    preturi: n.preturi as never,", 'e',
  'id-urile Stripe ajung în editor')
o('P03', PL, "    const nivel = catalog?.niveluri.find((n) => n.id === c.nivel && n.vizibil) ?? null;",
  "    const nivel = catalog?.niveluri.find((n) => n.id === c.nivel) ?? null;", 'e', 'un nivel ascuns se vinde')
o('P04', PL, "    if (!email || token?.email_verified !== true) throw", "    if (!email) throw", 'e', 'plata fără adresa confirmată')
o('P05', PL, "    if (!cont.exists) throw new HttpsError('failed-precondition', 'contul nu e deschis încă', codRefuz('cont-neconfirmat'));\n", '', 'e',
  'plata pentru un cont nedeschis')
o('P06', PL, "    if (typeof tinut === 'string' && tinut !== '' && ab !== null && abonamentExistent(ab)) return portal(tinut);",
  "    if (typeof tinut === 'string' && tinut !== '' && ab !== null && ab.stare === 'active') return portal(tinut);", 'e',
  'un cont cu plata eșuată primește a doua plată (două abonamente)')
o('P07', PL, "        if (typeof altul === 'string' && altul !== '') return altul;\n        tx.update(refCont, { 'stripe.client': nou });",
  "        void altul;", 'e', 'clientul Stripe nu se ține în cont')
o('P08', PL, "      const nou = await ctx.stripe.client(uid, email, cheie({ client: uid, email }));",
  "      const nou = await ctx.stripe.client(uid, email, cheie({ client: uid, email, cand: ctx.acum.getTime() + Math.random() }));", 'e',
  'cheia clientului nu e a contului (două cereri, doi clienți)')
o('P09', PL, "  if (origine !== undefined && (o.exacte.includes(origine) || (o.tipar !== null && o.tipar.test(origine)))) return origine;",
  "  if (origine !== undefined) return origine;", 'e', 'întoarcerea pe orice adresă (o origine străină)')
o('P10', PL, "  test: { exacte: ['https://cncvectorstudio-test.firebaseapp.com', 'https://cncvectorstudio-test.web.app'], tipar: /^https:\\/\\/cncvectorstudio-test--[a-z0-9-]{1,60}\\.web\\.app$/ },",
  "  test: { exacte: ['https://cncvectorstudio-test.firebaseapp.com', 'https://cncvectorstudio-test.web.app'], tipar: /^https:\\/\\/cncvectorstudio-test--[a-z0-9-]{1,60}\\.web\\.app/ },",
  'e', 'tiparul canalelor fără capăt (o adresă cu cale sau cu altă gazdă după el)')
o('P11', PL, "  live: { exacte: ['https://cncvectorstudio.com',", "  live: { exacte: ['https://cncvectorstudio-test.web.app', 'https://cncvectorstudio.com',", 'e',
  'live întoarce pe test')
o('P12', PL, "    if (ctx.stripe === null) throw new HttpsError('unavailable', INDISPONIBILA, codRefuz('plata-indisponibila'));\n    const tinut",
  "    if (ctx.stripe === null) return { ok: true, fel: 'checkout', url: '' };\n    const tinut", 'e',
  'fără Stripe, plata pare reușită')
o('P13', PL, "      const plata: FelPlata = ctx.stripe === null ? 'indisponibila' : ctx.instanta === 'live' ? 'live' : 'test';",
  "      const plata: FelPlata = ctx.instanta === 'live' ? 'live' : 'test';", 'e', 'fără Stripe, panoul arată plata pornită')
o('P14', PL, "    const pret = nivel?.preturi[c.perioada].stripe ?? null;", "    const pret = nivel?.preturi.luna.stripe ?? null;", 'e',
  'perioada cerută nu alege prețul')

SETURI = {
    'e': ['functions/test/abonament.emulator.test.ts'],
}
