# Lista de otrăvuri a feliei 29.A↑e-2 (întoarcerea din Checkout, ADR 0400 §D 10–11), 08.12.2026, alese de autor: adresa citită
# și curățată, abonamentul plătit (activ sau în probă), recitirea până ajunge el, panoul deschis doar cu contul deschis.
# Prinse de `test/unit/abonamentPanou.test.ts` (set `u`) și, pe emulatoare, de `test/e2e-emulator/abonament.emulator.spec.ts`
# (setul „e2e”, cu `scripts/otravuri-emulatoare.py`). Butoanele oprite de plan au lista lor, `29.A-e2b` (proba din browser
# fără emulatoare). Plus un martor. Se rulează din rădăcina unei clone, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


FI = 'src/app/intoarcereAbonament.ts'
FP = 'src/app/abonamentPanou.ts'
FA = 'src/app/PanouAbonament.tsx'
FAPP = 'src/app/App.tsx'

o('K00', FI, "export type Intoarcere =", "const NEFOLOSIT_K = 1;\nexport type Intoarcere =", 'u', 'martorul (trebuie să scape)')
o('K01', FI, "  return v === 'platit' || v === 'renuntat' ? v : null;", "  return v === null ? null : v === 'renuntat' ? v : 'platit';", 'u',
  'orice `abonament=…` (și `plateste`, a probelor) e luat drept plată')
o('K02', FI, "  p.delete('abonament');\n", '', 'u', 'adresa rămâne cu `abonament=`: o reîncărcare redeschide panoul')
o('K03', FI, ".replace(/=(?=&|$)/g, '')", '', 'u', '`?test` devine `?test=`')
o('K04', FP, "(r.abonament.stare === 'active' || r.abonament.stare === 'trialing')", "r.abonament.stare !== 'canceled'", 'u',
  'o plată eșuată e luată drept plată ajunsă')
o('E01', FA, "    if (incercari.current >= INCERCARI_PLATA) { setPlata('intarzie'); return undefined; }\n    const ceas", "    if (incercari.current >= 0) { setPlata('intarzie'); return undefined; }\n    const ceas", 'e2e',
  'nicio recitire după plată: „întârzie” din prima')
o('E02', FAPP, "        history.replaceState(history.state, '', m.adresaFaraIntoarcere(location.pathname, location.search, location.hash));\n", '', 'e2e',
  'adresa nu se curăță')
o('E03', FAPP, "        if (contTinut() !== null) { setIntoarcereAbonament(intoarcere); deschideAbonamentul(); }", "        { setIntoarcereAbonament(intoarcere); deschideAbonamentul(); }", 'e2e',
  'panoul se deschide și fără cont deschis')
o('E04', FA, "        {intoarcere === 'renuntat' ? <p", "        {intoarcere === 'platit' ? <p", 'e2e', 'renunțarea nu e spusă')

SETURI = {
    'u': ['test/unit/abonamentPanou.test.ts'],
}
E2E = ['test/e2e-emulator/abonament.emulator.spec.ts']
T = (E2E[0], 'întoarcerea din Checkout')
GREP = {'E01': T, 'E02': T, 'E03': (E2E[0], 'fără cont deschis'), 'E04': T}
