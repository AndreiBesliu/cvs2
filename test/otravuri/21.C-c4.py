# Lista de otrăvuri a feliei 21.C↑c-4 (ADR 0394 §4): „Unde nu ajunge freza” pe o felie. Ascunsul din fereastră (calculul pur,
# workerul modelului, cererea pe benzi, cheia lui), restul pe z′ (modelul și relieful), cheia locului și semnul planșei. Plus un
# martor. Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


AS = 'src/model3d/ascunse.ts'
CM = 'src/jobs/calculModel.ts'
FF = 'src/model/fereastraFelie.ts'
IM = 'src/app/inaccesibileModel.ts'
IC = 'src/app/inaccesibileCalcul.ts'
IP = 'src/app/inaccesibilPlansa.ts'

o('D00', FF, 'export type FereastraFelie', 'const NEFOLOSIT_D = 1;\nexport type FereastraFelie', 'a', 'martorul (trebuie să scape)')
o('D01', AS, '  return f ? Math.max(0, Math.min(b, f.sus) - Math.max(a, f.jos)) : b - a;', '  return b - a;', 'a',
  'aerul unei felii, fără fereastră (tot aerul coloanei)')
o('D02', AS, 'Math.min(b, f.sus)', 'b', 'a', 'fereastra fără capătul de sus (aerul de deasupra feliei intră)')
o('D03', AS, 'Math.max(a, f.jos)', 'a', 'a', 'fereastra fără fundul feliei (aerul de dedesubt intră)')
o('D04', AS, '  return aer + (z[n - 1]! > 0 ? lungime(0, z[n - 1]!, f) : 0);', '  return aer + Math.max(0, z[n - 1]!);', 'a',
  'aerul de sub ultima trecere, fără fereastră')
o('D05', AS, '    const aer = aerColoana(zs, ss, m, 1, felie) ?? aerColoana(zs, ss, m, -1, felie);',
  '    const aer = aerColoana(zs, ss, m, 1, felie) ?? aerColoana(zs, ss, m, -1);', 'a',
  'rețeaua întoarsă se judecă fără fereastră')
o('D06', AS, '  return { ...g, v: ascunseBanda(T, p, cutie.min, c, g.nx, 0, g.ny, felie) };',
  '  return { ...g, v: ascunseBanda(T, p, cutie.min, c, g.nx, 0, g.ny) };', 'a', 'ascunsul întreg ignoră felia')
o('D07', CM, 'c.j0, c.j1, c.felie);', 'c.j0, c.j1);', 'a', 'cererea `ascunse` nu duce felia la bandă')
o('D08', IM, "    const r = await modelInBazin({ tip: 'ascunse', retea: retea.slice(), asezare: f.asezare, celula: f.celula, j0, j1, ...felie },",
  "    const r = await modelInBazin({ tip: 'ascunse', retea: retea.slice(), asezare: f.asezare, celula: f.celula, j0, j1 },", 'm',
  'ascunsul locului nu cere fereastra feliei')
o('D09', IM, "  const cheie = `ascunse:${cheieCuFelie(cheieCampModel(f), f)}`, tinut = MEMORIE.get(cheie);",
  "  const cheie = `ascunse:${cheieCampModel(f)}`, tinut = MEMORIE.get(cheie);", 'm',
  'ascunsul ținut fără felie (întregul și feliile se încurcă)')
o('D10', IM, '  const fe = x.forma.felie, camp = fe ? { nx: c.camp.nx, ny: c.camp.ny, v: fereastraFelie(c.camp.v, fe) } : c.camp;',
  '  const camp = c.camp;', 'm', 'restul unei felii de model, pe câmpul întreg')
o('D11', IM, '    ascunseModel(x.forma, semnal, citeste),', '    ascunseModel(x.forma, semnal),', 'm',
  'judecata nu dă cititorul mai departe (rețeaua citită din altă parte)')
o('D12', IM, '  return restPeLucru(f.felie ? { ...lucru, z: fereastraFelie(lucru.z, f.felie) } : lucru, q, c, freze, cheie, banda, semnal);',
  '  return restPeLucru(lucru, q, c, freze, cheie, banda, semnal);', 'r', 'restul unei felii de relief, pe compusul întreg')
o('D13', IM, '  const cheie = `neajuns:${cheieCuFelie(cheieRelief(f), f)}:${c}:${JSON.stringify(freze)}`, tinut = MEMORIE.get(cheie);',
  '  const cheie = `neajuns:${cheieRelief(f)}:${c}:${JSON.stringify(freze)}`, tinut = MEMORIE.get(cheie);', 'r',
  'restul ținut al reliefului, fără felie')
o('D14', FF, '  return f.felie ? `${cheie}|felie:${JSON.stringify([f.felie.jos, f.felie.sus])}` : cheie;', '  return cheie;', 'v',
  'cheia cu felie, fără felie')
o('D15', IC, 'cheie: cheieCuFelie(cheieCampModel(r.forma), r.forma),', 'cheie: cheieCampModel(r.forma),', 'v',
  'cheia locului unui model, fără felie')
o('D16', IC, 'cheie: cheieCuFelie(cheieRelief(r.forma), r.forma), ...fr', 'cheie: cheieRelief(r.forma), ...fr', 'r',
  'cheia locului unui relief, fără felie')
o('D17', IP, ": cheieCuFelie(cheieRelief(l.forma), l.forma)]));", ": cheieRelief(l.forma)]));", 'p',
  'semnul planșei, fără felia reliefului (masca rămâne cea veche)')
o('E01', IM, "  const cheie = `ascunse:${cheieCuFelie(cheieCampModel(f), f)}`, tinut = MEMORIE.get(cheie);",
  "  const cheie = `ascunse:${cheieCampModel(f)}`, tinut = MEMORIE.get(cheie);", 'e2e',
  'în aplicație: a doua felie ia ascunsul ținut al primei')
o('E02', IC, 'cheie: cheieCuFelie(cheieCampModel(r.forma), r.forma),', 'cheie: cheieCampModel(r.forma),', 'e2e',
  'în aplicație: cheia locului fără felie (vederea nu reface masca pe felia a doua)')

SETURI = {
    'a': ['test/unit/ascunse.test.ts'],
    'm': ['test/unit/inaccesibile.model.test.ts'],
    'r': ['test/unit/inaccesibile.relief.test.ts'],
    'v': ['test/unit/inaccesibile.vedere.test.ts'],
    'p': ['test/unit/inaccesibile.plansa.test.ts'],
}
E2E = ['test/e2e/model3d.inaccesibil.spec.ts']
