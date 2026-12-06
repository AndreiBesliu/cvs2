# Lista de otrăvuri a feliei 29.A↑b-1 (dreptul pe server cu abonamentul și reparațiile recenziei 47663770316; ADR 0400 §C),
# 06.12.2026, alese de autor: capcana `capabilitatiPlan('abonament')`, nivelul în drept (dat, judecat, ținut după expirare),
# textul abonamentului încheiat, citirea abonamentului și a grației din document, dreptul calculat pe server (catalogul,
# grația, abonamentul citit) folosit de deschiderea contului și de scrierile în cont. Prinse de `abonamente.test.ts`,
# `meniuCont.test.ts` (set `u`) și de probele de pe emulatoare (seturile `e1`, `e2`, câte un fișier, rulate cu `firebase emulators:exec --only firestore`
# și `node --test --test-concurrency=1` pe fișierele lor). Plus un martor. Se rulează cu `scripts/otravuri.py`, dintr-o
# clonă, după commit (docs/otravuri.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


CT = 'shared/conturi.ts'
AB = 'shared/abonamente.ts'
MC = 'src/app/meniuCont.ts'
DR = 'functions/src/conturi/drept.ts'
FR = 'functions/src/freze/actiuni.ts'

o('B00', AB, 'export const GRATIE_IMPLICITA = 1;', 'export const GRATIE_IMPLICITA = 1;\nconst NEFOLOSIT_B = 1;', 'u',
  'martorul (trebuie să scape)')
o('B01', CT, "  if (plan === 'abonament') return [];\n", '', 'u', 'un abonament fără nivel primește tot din plan')
o('B02', CT, "  return plan === 'abonament' && nivel ? { ...d, capabilitati: [...nivel.capabilitati], nivel: nivel.id } : d;",
  "  return plan === 'abonament' && nivel ? { ...d, capabilitati: [...nivel.capabilitati] } : d;", 'u', 'nivelul nu ajunge în drept')
o('B03', CT, "    && (d['nivel'] === undefined ? d['plan'] !== 'abonament' : typeof d['nivel'] === 'string' && RE_NIVEL.test(d['nivel']))",
  "    && (d['nivel'] === undefined || typeof d['nivel'] === 'string')", 'u', 'un abonament fără nivel sau cu nivel greșit e un drept bun')
o('B04', MC, "  if (d.plan === 'expirat' && d.nivel !== undefined) return { titlu: cont.nume, rand: traduce(l, 'editare.cont.plan.abonament-incheiat') };\n",
  '', 'u', 'abonamentul încheiat spune „Proba s-a încheiat”')
o('B05', AB, "  return dreptDin(p.plan, p.pana, zileOffline, acum, p.nivel === null ? undefined : { id: p.nivel, capabilitati: p.capabilitati });",
  "  return dreptDin(p.plan, p.pana, zileOffline, acum);", 'u', 'dreptul calculat fără nivel (abonatul n-are nimic)')
o('B06', AB, "  return typeof v === 'number' && Number.isInteger(v) && v >= MARGINI_GRATIE.min && v <= MARGINI_GRATIE.max ? v : GRATIE_IMPLICITA;",
  "  return typeof v === 'number' && v >= MARGINI_GRATIE.min ? v : GRATIE_IMPLICITA;", 'u', 'grația fără margini și fără întreg')
o('B07', AB, "    nivel, perioada: perioada as Perioada, stare: (STARI as readonly string[]).includes(stare) ? stare as StareStripe : 'altceva',",
  "    nivel, perioada: perioada as Perioada, stare: stare as StareStripe,", 'u', 'o stare necunoscută trece ca atare')
o('B08', AB, "  if (typeof nivel !== 'string' || !RE_NIVEL.test(nivel) || !(PERIOADE as readonly unknown[]).includes(perioada)) return null;",
  "  if (typeof nivel !== 'string') return null;", 'u', 'nivelul și perioada nejudecate la citire')
o('B09', DR, "  return { zileOffline: setariDin(setari).zileOffline, zileGratie: zileGratieDin(setari), catalog: (k.exists ? catalogDin(k.data()) : null) ?? GOL };",
  "  return { zileOffline: setariDin(setari).zileOffline, zileGratie: 1, catalog: (k.exists ? catalogDin(k.data()) : null) ?? GOL };", 'e2',
  'grația din setări, ignorată')
o('B11', DR, "  return abonamentDin({ ...d, perioadaDe: ms(d['perioadaDe']), perioadaPana: ms(d['perioadaPana']) });",
  "  return abonamentDin(d);", 'e1', 'timpii Firestore necitiți (abonamentul nu ține niciodată)')
o('B12', FR, "  return dreptulContului(contPlanDin(c), drepturi.owner || drepturi.permisiuni.size > 0, ctx, acum).capabilitati.includes('cloud');",
  "  return dreptulContului(contPlanDin(c), drepturi.owner || drepturi.permisiuni.size > 0, ctx, acum).plan !== 'expirat';", 'e1',
  'frezele judecă planul, nu capabilitatea (un Hobby scrie)')

SETURI = {
    'u': ['test/unit/abonamente.test.ts', 'test/unit/meniuCont.test.ts'],
    # Pe emulatoare, câte un fișier pe set: probele lor împart baza, deci nu rulează în paralel.
    'e1': ['functions/test/freze.emulator.test.ts'],
    'e2': ['functions/test/conturi.emulator.test.ts'],
}
