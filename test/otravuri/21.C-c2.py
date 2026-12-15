# Lista de otrăvuri a feliei 21.C↑c-2 (ADR 0394 §3): fereastra „Taie în felii…”. Găurile de centrare și plafonul foilor
# (`comenziFelii`, `src/cam/feliiPiese.ts`), planul ferestrei (`planFeliere`), acțiunea `document.taie-felii` (registrul și
# calculul ei), fereastra (`DialogFelii.tsx`) și butonul din panou. Judecate de `felii.piese.test.ts` (pe hârtie, ușa
# documentului, programul fiecărei foi, acțiunea pe registru) și, cele din interfață, de `test/e2e/felii.spec.ts`. Plus un
# martor. Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


F = 'src/cam/feliiPiese.ts'
A = 'src/ui/actiuniDocumentCalcul.ts'
D = 'src/app/DialogFelii.tsx'
P = 'src/app/PanouProprietati.tsx'

o('G00', F, "const TOLERANTA_GAURA = 0.02;", "const TOLERANTA_GAURA = 0.02;\nconst NEFOLOSIT_G = 1;", 'u', 'martorul (trebuie să scape)')
o('G01', F, "    const a = sculaContur.diametru + 2 + dg / 2;", "    const a = sculaContur.diametru + dg / 2;", 'u',
  'găurile fără cei 2 mm de lemn față de drumul conturului')
o('G02', F, "    gauri = [{ x: x0 - a, y: y0 - a }, { x: x1 + a, y: y1 + a }];", "    gauri = [{ x: x0 - a, y: y0 - a }, { x: x1 + a, y: y0 - a }];", 'u',
  'a doua gaură pe aceeași latură (piesa se poate roti în jurul lor)')
o('G03', F, "      if (q.x - r < 0 || q.y - r < 0 || q.x + r > foaie.stoc.latime || q.y + r > foaie.stoc.inaltime) return { ok: false, motiv: 'gauri-foaie' };\n",
  "", 'u', 'o gaură în afara foii primită')
o('G04', F, "      const q = aplica(mi, g);", "      const q = g;", 'u', 'gaura judecată în piesă, nu pe foaie (instanța mutată nu contează)')
o('G05', F, "    if (dg < sculaContur.diametru - TOLERANTA_GAURA || dg > 2 * sculaContur.diametru) return { ok: false, motiv: 'gauri-freza' };\n",
  "", 'u', 'o gaură mai mică decât freza (sau peste dublul ei) primită')
o('G06', F, "dg > 2 * sculaContur.diametru) return", "dg >= 2 * sculaContur.diametru) return", 'u', 'gaura cât dublul frezei refuzată (ADR 0087 o primește)')
o('G07', F, "    if (dg === undefined || !(dg > 0) || !Number.isFinite(dg)) return { ok: false, motiv: 'gauri-diametru' };\n",
  "", 'u', 'diametrul 0 sau NaN primit')
o('G08', F, "forma: { tip: 'cerc', raza: (dg ?? 0) / 2 } };", "forma: { tip: 'cerc', raza: dg ?? 0 } };", 'u', 'cercul găurii cu raza cât diametrul')
o('G09', F, "        id: idOp, tip: 'gaurire', noduri: cercuri.map((e) => e.id), scula: structuredClone(sculaContur), latura: 'interior', sens: 'urcare',",
  "        id: idOp, tip: 'gaurire', noduri: cercuri.map((e) => e.id), scula: structuredClone(sculaContur), latura: 'exterior', sens: 'urcare',",
  'u', 'găurile tăiate pe dinafară (după contur, pe exterior)')
o('G10', F, "        adancime: t, pas: opsModel[0]?.pas ?? 3, urechi: null,", "        adancime: t - piele, pas: opsModel[0]?.pas ?? 3, urechi: null,", 'u',
  'găurile nu trec prin foaie')
# G11 (`> 0` făcut `> 1`) era echivalentă: găurile sunt mereu 0 sau 2.
o('G11', F, "    if (cercuri.length > 0) {", "    if (cercuri.length < 0) {", 'u', 'cercurile fără operație (găurile nu se taie)')
o('G12', F, "  if (doc.foi.length + felii.length > PLAFON.foi) return { ok: false, motiv: 'plafon' };\n", "", 'u',
  'mai multe foi decât plafonul documentului primite (ușa l-ar refuza)')
o('G13', F, "  return r.ok ? { ok: true, felii: r.felii } : r;", "  return r.ok ? { ok: true, felii: r.felii.slice(1) } : r;", 'u',
  'planul ferestrei altul decât al comenzilor')
o('G14', F, "    instante.push(idI);\n", "", 'u', 'instanțele feliilor nespuse (fereastra n-are ce alege)')
o('G15', A, "      return ctx.feliere().doc === ctx.istoric().doc ? true : 'editare.felii.motiv.veche';",
  "      return true;", 'u', 'documentul schimbat între clic și rulare primit (comanda veche peste altul)')
# G16 e echivalentă prin registru: `ruleaza` cere întâi `activa`, care refuză documentul schimbat.
o('G16', A, "      if (f.doc !== h.doc) return;\n", "", 'u', 'rularea scrie comanda pe alt document')
o('G17', A, "      ctx.activeazaFoaie?.(f.foaie);\n", "", 'u', 'foaia primei felii nu devine activă')
o('G18', A, "      ctx.selecteaza([f.instanta]);\n", "", 'u', 'felia nu e aleasă')
o('G19', A, "      if (!ctx.feliere) return 'motiv.nimic-ales';\n      const s = scrie(ctx);\n      if (s !== true) return s;\n",
  "      if (!ctx.feliere) return 'motiv.nimic-ales';\n", 'u', 'feliile tăiate și doar citind')
# E01 e echivalentă prin interfață: un model scalat din mânere își schimbă așezarea (câmpul crește în mm), nu matricea, deci
# fereastra are mereu s = 1 și sus − jos = grosimea; pe o matrice scalată, grosimea pe mm e judecată în `felii.piese.test.ts`.
o('E01', D, "                      {t('prop.felii.plan', { n: plan.felii.length, grosimi: plan.felii.map((f) => mm(f.grosime)).join(' / ') })}",
  "                      {t('prop.felii.plan', { n: plan.felii.length, grosimi: plan.felii.map((f) => mm(f.sus - f.jos)).join(' / ') })}",
  'e2e', 'grosimile spuse în unitățile elementului, nu în mm')
o('E02', D, "  const [grosime, setGrosime] = useState(() => textNumar(grosimeFoaie, virgula));", "  const [grosime, setGrosime] = useState(() => textNumar(10, virgula));", 'e2e',
  'grosimea implicită alta decât a foii')
o('E03', D, "    const baza = { piele: p, ...(gauri && g !== null ? { gauri: { diametru: g } } : {}) };", "    const baza = { piele: p };", 'e2e',
  'bifa găurilor nu ajunge la comenzi')
o('E04', D, "data-buton=\"felii-taie\" disabled={doarCitire || !plan?.ok}", "data-buton=\"felii-taie\" disabled={doarCitire}", 'e2e',
  'butonul activ cu un plan greșit')
o('E05', D, "    return n === null ? 'numar' : { cerere: { fel, numar: n }, ...baza };", "    return n === null ? 'numar' : { cerere: { fel: 'numar', numar: n + 1 }, ...baza };", 'e2e',
  'numărul feliilor citit greșit')
o('E06', D, "    if (!r.ok) { setMotiv(t(`prop.felii.motiv.${r.motiv}`)); return; }\n", "    if (!r.ok) return;\n", 'e2e',
  'un refuz la clic, fără motiv')
o('E07', D, "    onGata();\n", "", 'e2e', 'fereastra rămâne deschisă după tăiere')
o('E08', P, "    if (fe) return <p className=\"prop-nota-piesa\" data-testid=\"felie-nota\">{t('prop.felii.felie', { jos: mm(fe.jos), sus: mm(fe.sus) })}</p>;\n",
  "", 'e2e', 'o felie arată butonul (se poate felia din nou), fără fereastra ei')
o('E09', 'src/app/App.tsx', "              onFelii={(f) => aplicaDinPanou('document.taie-felii', { feliere: () => f })}",
  "              onFelii={(f) => aplicaDinPanou('document.taie', { feliere: () => f })}", 'e2e', 'panoul cheamă altă acțiune')
o('E10', 'src/app/feliiGrila.ts', "  const r = await maximRelief(f, 1, STOCARE, semnal);", "  const r = await maximRelief(f, 2, STOCARE, semnal);", 'e2e',
  'relieful citit pe grila redusă (conturul feliei la jumătate)')

SETURI = {
    'u': ['test/unit/felii.piese.test.ts'],
}
E2E = ['test/e2e/felii.spec.ts']
