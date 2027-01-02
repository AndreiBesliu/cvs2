# Lista de otrăvuri a feliei 28.1↑v-15 (recenzia lui 28.1↑v-14): o cerere citită înaintea lui `focusInapoi` (un șir) se ia ca
# citită la numărătoarea 0; gestul ține de rădăcina DOM (adresa → instalarea extensiei, pe aceeași rădăcină); paza titlurilor
# citește etichetele JSX pe mai multe rânduri, `aria-modal={true}`, `<dialog>`, același titlu de două ori într-un fișier,
# `<Fereastra test>` pe fișierul apelant, un titlu calculat, o intrare a listei rămasă fără rădăcini.
# Prinse: 15 / 15 (K01–K15), pe 95ffc2f0d. Cu probele cu ordinea forțată, I04 (28.1v-13) e prinsă 3 din 3, iar J01 (28.1v-14)
# rămâne prinsă.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


F = 'src/ui/focusInapoi.ts'
G = 'test/unit/ferestre.titluri.test.ts'
E2E = ['test/e2e/tastatura.ferestre.spec.ts']
SETURI = {'titluri': ['test/unit/ferestre.titluri.test.ts']}

o('K01', F, "    if (typeof c === 'string' && a.length > 0) c = { g: c, n: 0 };\n", "", 'e2e',
  'cererea citită înaintea modulului trece după un gest nou: focusul revine pe „Grila”')
o('K02', F, "c = { g: c, n: 0 };", "c = { g: c, n: nr };", 'e2e',
  'cererea citită înaintea modulului ia numărătoarea de acum: trece după un gest nou')
o('K03', 'src/app/Aspectul.tsx', 'aria-modal="true" aria-labelledby="aspect-titlu"',
  'aria-modal="true"\n      aria-labelledby="setari-titlu"', 'titluri',
  'Aspectul ia titlul Setărilor, pe alt rând decât `aria-modal`')
o('K04', 'src/app/Setari.tsx', 'aria-modal="true" aria-labelledby="setari-titlu"',
  'aria-modal={true} aria-labelledby="aspect-titlu"', 'titluri',
  'Setările iau titlul Aspectului, cu `aria-modal={true}`')
o('K05', 'src/app/Manual.tsx', 'aria-labelledby="manual-titlu"', 'aria-labelledby="proiecte-titlu"', 'titluri',
  'Manualul (un `<dialog>`) ia titlul „Proiectelor”')
o('K06', 'src/app/Raportari.tsx', '<Fereastra id="raportari-titlu"', '<Fereastra id="raportare-titlu"', 'titluri',
  'cele două ferestre ale raportărilor, pe același titlu, în același fișier')
o('K07', 'src/extensii/parti.tsx', 'test="extensii-scoatere"', 'test="extensii-adresa"', 'titluri',
  'întrebarea scoaterii ia titlul ferestrei adresei, din alt fișier')
o('K08', 'src/extensii/Instalare.tsx', 'test="extensii-adresa"', "test={'extensii-adresa'}", 'titluri',
  'fereastra adresei, cu titlul calculat')
o('K09', G, "      else if (c === '>' && acolade === 0) break;", "      else if (c === '\\n' || (c === '>' && acolade === 0)) break;", 'titluri',
  'paza citește eticheta doar până la capătul rândului')
o('K10', G, "        || (modal !== null && ('literal' in modal ? modal.literal === 'true' : modal.expr === 'true'));",
  "        || (modal !== null && 'literal' in modal && modal.literal === 'true');", 'titluri',
  'paza nu vede `aria-modal={true}`')
o('K11', G, "      const radacina = e.nume === 'dialog'\n        || (", "      const radacina = false\n        || (", 'titluri',
  'paza nu vede rădăcinile `<dialog>`')
o('K12', G, "    if (Object.values(r).reduce((a, b) => a + b, 0) < 2 && ACEEASI_FEREASTRA[t] === undefined) continue;",
  "    if (Object.keys(r).length < 2 && ACEEASI_FEREASTRA[t] === undefined) continue;", 'titluri',
  'paza numără fișierele, nu rădăcinile: același titlu de două ori într-un fișier trece')
o('K13', G, "out.push([cuFereastraExtensiilor ? `${v.literal}-titlu` : v.literal, f]);",
  "out.push([cuFereastraExtensiilor ? `${v.literal}-titlu` : v.literal, cuFereastraExtensiilor ? 'src/extensii/<Fereastra>' : f]);",
  'titluri', 'toate ferestrele extensiilor pe un pseudo-fișier, ca în v-14')
o('K14', G, "        if (v === null || !('literal' in v)) throw", "        if (v === null) throw", 'titluri',
  'un `test={…}` calculat trece')
o('K15', G, "  for (const t of Object.keys(ACEEASI_FEREASTRA)) assert.ok(unde.has(t), `„${t}” din listă n-are nicio rădăcină`);\n", "", 'titluri',
  'o intrare a listei rămasă fără rădăcini trece')
