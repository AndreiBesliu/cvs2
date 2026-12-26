# Lista de otrăvuri a feliei 19.1↑m-3 (bagheta pe relief, ADR 0328; linia 3D): celula de sub clic (prin inversa matricei),
# evenimentul dintre panou și editare, modul pânzei (clicul, ieșirea, editorul oprit cât ține), toleranța din panou. Setul
# „p” (`conturRelief.piesa.test.ts`) și setul „e2e” (`relief.contur.spec.ts`, cu build înaintea fiecărei otrăvi). Plus un
# martor. Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


F = 'src/app/conturReliefForme.ts'
M = 'src/app/ModBagheta.tsx'
E = 'src/app/Editare.tsx'
P = 'src/app/ConturReliefPanou.tsx'
C = 'src/app/reliefConturCalcul.ts'

o('B00', F, "  const inv = inversa(m);\n  if (!inv) return null;\n", "  const inv = inversa(m);\n  if (!inv) return null; // martor\n", 'p',
  'martorul (trebuie să scape)')
o('B01', F, "  const q = aplica(inv, p);", "  const q = aplica(m, p);", 'p', 'celula aflată prin matrice, nu prin inversa ei')
o('B02', F, "  return i >= 0 && j >= 0 && i < g.nx && j < g.ny ? { i, j } : null;", "  return { i, j };", 'p',
  'un punct în afara reliefului dă o celulă')
o('B03', F, "  const i = Math.floor(q.x / g.celula), j = Math.floor(q.y / g.celula);",
  "  const i = Math.round(q.x / g.celula), j = Math.round(q.y / g.celula);", 'p', 'celula rotunjită, nu cea de sub punct')
o('B04', P, "const EVENIMENT_BAGHETA = 'cncvs2-bagheta';", "const EVENIMENT_BAGHETA = 'cncvs2-bagheta-panou';", 'p',
  'panoul trimite alt eveniment decât ascultă editarea')
o('B05', C, "    cerere = { fel: 'bagheta', i: k.i, j: k.j, toleranta: c.toleranta };",
  "    cerere = { fel: 'bagheta', i: k.j, j: k.i, toleranta: c.toleranta };", 'e2e', 'celula întoarsă (i și j schimbate)')
o('B06', M, "      acum.current.alege((e.clientX - r.left - w.tx) / w.scara, (w.ty - (e.clientY - r.top)) / w.scara);",
  "      acum.current.alege((e.clientX - r.left - w.tx) / w.scara, (e.clientY - r.top - w.ty) / w.scara);", 'e2e',
  'clicul citit cu axa Y a ecranului, nu a foii')
o('B07', M, "      if (e.type === 'keydown' && e.key === 'Escape') {", "      if (e.type === 'keydown' && e.key === 'Esc') {", 'e2e',
  'Escape nu mai iese din mod')
# B08, mutată pe 26.12 (felia 22.A↑c, ADR 0381): `activ` cere acum și sculptura oprită; otrava scoate doar bagheta.
o('B08', E, "  const activ = p.activ !== false && bagheta === null && sculptura === null;", "  const activ = p.activ !== false && sculptura === null;", 'e2e',
  'editorul rămâne pornit cât ține bagheta (clicul ajunge și la selecție)')
o('B09', P, "    if (tol === null) { setStare({ fel: 'toleranta' }); return; }", "    if (tol === null) return;", 'e2e',
  'toleranța de necitit nu mai e spusă')

SETURI = {
    'p': ['test/unit/conturRelief.piesa.test.ts'],
}
E2E = ['test/e2e/relief.contur.spec.ts']
