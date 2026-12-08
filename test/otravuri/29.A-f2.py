# Lista de otrăvuri a feliei 29.A↑f-2 (ADR 0400 §E 13: fila Venituri din `/admin`), 08.12.2026, alese de autor: citirea
# documentului unei zile (o cifră stricată îl face necitit), ultima zi, comparația cu acum ~30 de zile, numele nivelurilor,
# banii în euro, linkul Stripe după mod, fila cerută de permisiune, citirea pe două luni, „MOD DE TEST”, jobul care scrie
# numele nivelurilor. Prinse de `test/unit/admin.venituri.test.ts` și `admin.personal.test.ts` (set `u`), de
# `functions/test/venituri.emulator.test.ts` (set `e`, sub `firebase emulators:exec --only firestore,storage`) și, pe
# emulatoare, de `test/e2e-emulator/venituri.emulator.spec.ts` (setul „e2e”, cu `scripts/otravuri-emulatoare.py`). Plus un
# martor. Se rulează din rădăcina unei clone, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


D = 'src/admin/venituri/date.ts'
F = 'src/admin/venituri/FilaVenituri.tsx'
J = 'functions/src/abonamente/venituri.ts'

o('G00', D, "const RE_ZI = /^\\d{4}-\\d{2}-\\d{2}$/;", "const RE_ZI = /^\\d{4}-\\d{2}-\\d{2}$/;\nconst NEFOLOSIT_G = 1;", 'u',
  'martorul (trebuie să scape)')
o('G01', D, "  for (const c of CAMPURI) if (!natural(x[c])) return null;\n", "", 'u',
  'o cifră stricată citită (ziua nu mai e necitită)')
o('G02', D, "    if (!obiect(n) || !CAMPURI_NIVEL.every((c) => natural(n[c]))) return null;",
  "    if (!obiect(n)) return null;", 'u', 'un nivel cu cifre lipsă citit')
o('G03', D, "(a === null || z.zi > a.zi ? z : a)", "(a === null || z.zi < a.zi ? z : a)", 'u',
  'ultima zi e cea mai veche')
o('G04', D, "  const limita = inainte(ult.zi, 30);", "  const limita = inainte(ult.zi, 0);", 'u',
  'comparația cu ziua însăși (sau cu ieri), nu cu acum 30 de zile')
o('G05', D, "mrr: ult.mrr - z.mrr, platitori: ult.platitori - z.platitori", "mrr: z.mrr - ult.mrr, platitori: ult.platitori - z.platitori", 'u',
  'diferența MRR-ului cu semnul întors')
o('G06', D, "nume: s.numeNiveluri[n.id]?.[l] || n.id", "nume: s.numeNiveluri[n.id]?.ro || n.id", 'u',
  'numele nivelului mereu în română')
o('G07', D, "replace(/\\B(?=(\\d{3})+(?!\\d))/g, l === 'ro' ? '.' : ',')", "replace(/\\B(?=(\\d{3})+(?!\\d))/g, ',')", 'u',
  'miile cu virgulă și în română')
o('G08', D, "  const zec = String(abs % 100).padStart(2, '0');", "  const zec = String(abs % 100);", 'u',
  'centul fără zero în față (9,9 €)')
o('G09', D, "mod === 'test' ? 'https://dashboard.stripe.com/test/subscriptions'", "mod === 'live' ? 'https://dashboard.stripe.com/test/subscriptions'", 'u',
  'linkul Stripe al celuilalt mod')
o('G10', 'src/admin/personal/date.ts', "  venituri: ['venituri.citeste'],\n", "", 'u',
  'fila Venituri fără permisiune: o vede oricine')
o('G11', J, "numeNiveluri", "numeNivelurilor", 'e', 'jobul nu scrie numele nivelurilor (fila arată id-urile)')
o('E01', F, "where('zi', '>=', inainteDe(azi, ZILE_CITITE))", "where('zi', '>=', inainteDe(azi, 7))", 'e2e',
  'citește doar o săptămână: comparația cu acum 30 de zile dispare')
o('E02', F, "{ult.mod === 'test' ? <span", "{ult.mod === 'live' ? <span", 'e2e', '„MOD DE TEST” lipsă pe test')
o('E03', F, "<dd>{euro(ult.arpu, l)}</dd>", "<dd>{euro(ult.mrr, l)}</dd>", 'e2e', 'ARPU-ul arată MRR-ul')

SETURI = {
    'u': ['test/unit/admin.venituri.test.ts', 'test/unit/admin.personal.test.ts'],
    'e': ['functions/test/venituri.emulator.test.ts'],
}
E2E = ['test/e2e-emulator/venituri.emulator.spec.ts']
GREP = {'E01': 'cifrele zilei celei mai noi', 'E02': 'cifrele zilei celei mai noi', 'E03': 'cifrele zilei celei mai noi'}
