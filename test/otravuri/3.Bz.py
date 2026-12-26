# Lista de otrăvuri a feliei 3.Bz: proba notelor versiunilor nu mai depinde de ceas. Cât o scriere e pe drum, cele cerute
# între timp se strâng într-una (felia 3.Bv), deci proba își așteaptă versiunea fiecărei acțiuni, iar discul încetinit anume
# (`discLent`) forțează ordinea rea în proba care căzuse în CI (completul 52004077610).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


P = 'test/e2e/proiecte.versiuni.spec.ts'
E2E = [P]
E2E_BUILD = False  # doar proba se schimbă: dist/ e cel construit din commit

o('Z01', P,
  '  await expect.poll(() => ultimaRevizie(page)).toBeGreaterThan(inainte);\n}',
  '  void inainte;\n}',
  E2E, 'acțiunea nu-și mai așteaptă versiunea: pe discul încetinit, „Anulează” și „Reface” se strâng într-o versiune')
o('Z00', P,
  "        const lent = f !== null && tx.mode === 'readwrite' && tx.db.name === 'cncvs2-proiecte';",
  "        const lent = f !== null && tx.mode === 'readwrite' && tx.db.name === 'cncvs2-proiecte' && false;",
  E2E, 'discul nu mai e încetinit (martor: proba trece, fiindcă își așteaptă versiunile; nu e o scăpare)')
