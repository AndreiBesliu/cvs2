# Lista de otrăvuri a feliei 10.4↑z-3 (ADR 0332 §3: distanța dintre două forme, în Măsoară).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


D = 'src/model/distantaForme.ts'
C = 'src/app/Cote.tsx'

o('J01', D, "for (let i = 0; i < PASI_AUR; i++) {", "for (let i = 0; i < 0; i++) {", 'unit',
  'fără secțiunea de aur: doar eșantioanele (colțul la colț iese aproximativ)')
o('J02', D, "const PAS_MAXIM = 0.5, MIN_ESANTIOANE = 64,", "const PAS_MAXIM = 50, MIN_ESANTIOANE = 2,", 'unit',
  'eșantioane prea rare: se scapă minimul')
o('J03', D, "const ab = celMaiApropiat(a, b), ba = celMaiApropiat(b, a);", "const ab = celMaiApropiat(a, b), ba = ab;", 'unit',
  'doar într-un sens')
o('J04', D, "if (ab.d <= ba.d) return { d: ab.d, a: ab.p, b: punctPe(b, ab.p) };", "if (ab.d <= ba.d) return { d: ab.d, a: ab.p, b: ab.p };", 'unit',
  'punctul de pe a doua formă e cel de pe prima')
o('J05', D, "if (o.tip === 'profil' && o.latura === 'exterior' && (!cea || o.scula.diametru > cea.diametru)) cea = o.scula;",
  "if (o.tip === 'profil' && o.latura === 'exterior' && !cea) cea = o.scula;", 'unit',
  'prima freză, nu cea mai mare')
o('J06', D, "if (o.tip === 'profil' && o.latura === 'exterior' &&", "if (o.tip === 'profil' &&", 'unit',
  'și frezele interioarelor contează')
o('J07', D, "return cea?.id ?? masuraForma(doc, indexFoaie, p)?.instanta ?? null;", "return cea?.id ?? null;", 'unit',
  'un clic în formă, departe de contur, nu o alege')
o('J08', D, "if (a === b) return null;", "", 'unit',
  'aceeași instanță de două ori dă 0')
o('J09', C, "{intreForme.freza && intreForme.d < intreForme.freza.diametru - 1e-9 ? (", "{intreForme.freza && intreForme.d > intreForme.freza.diametru ? (", 'e2e',
  'în browser: avertismentul frezei când încape, nu când nu încape')
o('J10', C, "        if (s.perecheM) { ia(); setPerecheM(null); return; }\n", "", 'e2e',
  'în browser: Escape nu șterge distanța dintre forme')
o('J11', C, "            setPerecheM((p) => (!p || p.b ? { a: id, b: null } : p.a === id ? p : { a: p.a, b: id }));",
  "            setPerecheM({ a: id, b: id });", 'e2e',
  'în browser: al doilea Shift + clic nu alege a doua formă')

SETURI = {'unit': ['test/unit/distanta.forme.test.ts']}
E2E = ['test/e2e/cote.serie.spec.ts']
