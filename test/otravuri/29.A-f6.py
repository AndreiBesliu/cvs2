# Lista de otrăvuri a feliei 29.A↑f-6 (reducerea pusă pe abonamentul unui cont, ADR 0400 §G 22, Q10 a), 12.12.2026, alese de
# autor: judecata reducerii (oprită, nedusă, alt nivel, expirată), ce ține contul după cuponul din Stripe, cererea callable-ului,
# permisiunea, abonamentul care încă există, cheia pe seria contului, auditul după Stripe, rândul din fila Utilizatori. Prinse de
# `test/unit/abonamente.reducereCont.test.ts` (set `u`), `functions/test/abonamente.reducereCont.emulator.test.ts` (set `e`),
# `functions/test/abonamente.webhook.emulator.test.ts` (set `w`) și, în browser, de
# `test/e2e-emulator/utilizatori.emulator.spec.ts` (setul „e2e”, cu `scripts/otravuri-emulatoare.py`). Plus un martor.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


S = 'shared/reducereCont.ts'
K = 'shared/abonamenteCatalog.ts'
R = 'functions/src/abonamente/reducereCont.ts'
W = 'functions/src/abonamente/webhook.ts'
D = 'src/admin/utilizatori/date.ts'
C = 'src/admin/utilizatori/ReducereCont.tsx'

o('R00', S, "export function reduceriPentruNivel(c: Catalog | null, nivel: string, acum: number): Reducere[] {",
  "export function reduceriPentruNivel(c: Catalog | null, nivel: string, acum: number): Reducere[] {\n  const nefolositR = 1; void nefolositR;", 'u',
  'martorul (trebuie să scape)')
o('R01', S, "  if (!r.activa) return 'oprita';\n", "", 'u', 'o reducere oprită se poate pune')
o('R02', S, "  if (r.stripeCupon === null) return 'fara-stripe';\n", "", 'u', 'o reducere nedusă în Stripe se poate pune')
o('R03', S, "  if (r.niveluri.length > 0 && !r.niveluri.includes(nivel)) return 'alt-nivel';",
  "  if (r.niveluri.length > 0 && !r.niveluri.includes(nivel) && false) return 'alt-nivel';", 'u', 'nivelurile reducerii nu contează')
o('R04', S, "  if (r.pana !== null && r.pana <= acum) return 'expirata';", "  if (r.pana !== null && r.pana < acum) return 'expirata';", 'u',
  'capătul reducerii încă bun')
o('R05', S, "  return c?.reduceri.find((r) => r.stripeCupon === cupon)?.id ?? REDUCERE_ALTA;",
  "  return c?.reduceri.find((r) => r.stripeCupon === cupon)?.id ?? null;", 'u', 'un cupon străin nu se vede')
o('R06', S, "  if (cupon === null || cupon === undefined || cupon === '') return null;", "  if (cupon === null) return null;", 'u',
  'un cupon lipsă socotit străin')
o('R07', S, "  return x === REDUCERE_ALTA || (typeof x === 'string' && RE_NIVEL.test(x)) ? x : null;",
  "  return typeof x === 'string' && x !== '' ? x : null;", 'u', 'orice text ținut ca reducere')
o('R08', K, "    if (reducere !== null && (typeof reducere !== 'string' || !RE_NIVEL.test(reducere))) return null;",
  "    if (reducere !== null && typeof reducere !== 'string') return null;", 'u', 'cererea primește orice id')
o('R09', K, "    if (reducere !== null && (typeof reducere !== 'string' || !RE_NIVEL.test(reducere))) return null;",
  "    if (reducere !== undefined && reducere !== null && (typeof reducere !== 'string' || !RE_NIVEL.test(reducere))) return null;", 'u',
  'reducerea lipsă trece (și se scoate)')
o('R10', D, "    reducere: reducereTinuta(obiectSau(d['abonament'])['reducere']),", "    reducere: null,", 'u', 'fila nu citește reducerea')
o('F01', R, "    if (!eu.permisiuni.has('abonamente.administreaza')) throw", "    if (eu.permisiuni.size === 0) throw", 'e',
  'orice rol de personal pune reduceri')
o('F02', R, "    if (abonament === null || typeof idAbonament !== 'string' || idAbonament === '' || !abonamentExistent(abonament)) {",
  "    if (abonament === null || typeof idAbonament !== 'string' || idAbonament === '') {", 'e', 'pe un abonament încheiat')
o('F03', R, "      if (motiv !== null) throw new HttpsError('failed-precondition', MESAJ[motiv]);", "", 'e',
  'serverul nu judecă reducerea')
o('F04', R, "    tx.update(refCont, { 'stripe.serieReducere': serie });\n", "", 'e', 'seria nu crește: cheia veche refolosită')
o('F05', R, "cheie(['reducere-cont', cont, pregatit.abonament, pregatit.cupon, pregatit.serie])",
  "cheie(['reducere-cont', cont, pregatit.abonament, pregatit.cupon])", 'e', 'cheia fără serie')
o('F06', R, "  await stripe!.cuponAbonament(pregatit.abonament, pregatit.cupon,", "  void (pregatit.abonament, pregatit.cupon,", 'e',
  'nimic nu pleacă în Stripe')
o('F07', R, "    if (stripe === null) throw new HttpsError('unavailable', 'plata nu e pornită încă pe această instanță');\n", "", 'e',
  'fără Stripe, o eroare internă în loc de „indisponibil”')
o('F08', R, "      tinta: `${COLECTIE_CONTURI}/${cont}`, inainte: pregatit.inainte, dupa: reducere,",
  "      tinta: `${COLECTIE_CONTURI}/${cont}`, inainte: null, dupa: reducere,", 'e', 'auditul pierde ce ținea contul')
o('W01', W, "          'abonament.anulatLaCapat': abonament.anulatLaCapat, 'abonament.reducere': reducere, 'stripe.client'",
  "          'abonament.anulatLaCapat': abonament.anulatLaCapat, 'stripe.client'", 'w', 'webhook-ul nu ține reducerea')
o('E01', C, "  const deAles = reduceriPentruNivel(c, abonament.nivel, acum);", "  const deAles = c?.reduceri ?? [];", 'e2e',
  'în browser, toate reducerile de ales')
o('E02', C, "        : stareAbonament(abonament) === 'incheiat' ? <p className=\"admin-slab\" data-util=\"ab-reducere-incheiat\">{t('admin.util.red.incheiat')}</p>\n", "", 'e2e',
  'în browser, butoane pe un abonament încheiat')
o('E03', C, "    : t('admin.util.red.din-catalog', { cod: r.cod, valoare: valoareReducere(r, limba), durata: textDurata(r) });",
  "    : t('admin.util.red.id', { id: reducere });", 'e2e', 'în browser, reducerea fără cod și valoare')

SETURI = {
    'u': ['test/unit/abonamente.reducereCont.test.ts'],
    'e': ['functions/test/abonamente.reducereCont.emulator.test.ts'],
    'w': ['functions/test/abonamente.webhook.emulator.test.ts'],
}
E2E = ['test/e2e-emulator/utilizatori.emulator.spec.ts']
GREP = {'E01': 'reducerea pe un cont', 'E02': 'reducerea pe un cont', 'E03': 'reducerea pe un cont'}
