# Lista de otrăvuri a feliei 28.1↑i (refuzurile oglindirii, booleanului, grupării și degrupării, mutate din extensia barei
# în zona „mesaj”; ADR 0250), aleasă de autor: felul mesajului, ceasul, ștergerea la altă selecție, butonul, fiecare refuz.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


ED = 'src/app/Editare.tsx'
CSS = 'src/app/stil.css'
SETURI = {}
E2E = ['test/e2e/mesaj.zona.spec.ts', 'test/e2e/boolean.spec.ts', 'test/e2e/import.spec.ts']

o('R01', ED, "{ text, n: (m?.n ?? 0) + 1, fel: 'refuz' }", "{ text, n: (m?.n ?? 0) + 1, fel: 'actiune' }",
  'e2e', 'refuzul e luat drept acțiune (cu „Anulează” și ceas)')
o('R02', ED, "    const ceas = mesaj.fel === 'actiune' ? setTimeout(() => { setMesaj(null); }, MESAJ_MS) : undefined;",
  "    const ceas = setTimeout(() => { setMesaj(null); }, MESAJ_MS);", 'e2e', 'refuzul pleacă singur după 6 s')
o('R03', ED, "  useEffect(() => { spuneRefuz(null); }, [selectie]);\n", "", 'e2e', 'altă selecție nu scoate refuzul')
o('R04', ED, "          {mesaj.fel === 'refuz' ? null : <button", "          {<button", 'e2e', 'refuzul are „Anulează”')
o('R05', ED, "      else if (id === 'document.grupeaza') spuneRefuz(t(motiv));", "      else if (id === 'document.grupeaza') {}",
  'e2e', 'Ctrl+G refuzat tace')
o('R06', ED, "      else if (id === 'document.degrupeaza') spuneRefuz(t(motiv));", "      else if (id === 'document.degrupeaza') {}",
  'e2e', 'Ctrl+Shift+G refuzat tace')
o('R07', ED, "    setMesaj((m) => (text === null ? (m?.fel === 'refuz' ? null : m) :", "    setMesaj((m) => (text === null ? null :",
  'e2e', 'scoaterea refuzului scoate și mesajul unei acțiuni')
o('R08', CSS, '.mesaj-unealta[data-fel="refuz"] {\n  color: var(--rosu);', '.mesaj-unealta[data-fel="refuz"] {\n  color: inherit;',
  'e2e', 'refuzul nu se deosebește de un mesaj obișnuit')
o('R09', ED, "      spuneRefuz(motiv);\n      return motiv;\n    };\n    if (modBoolean.current)", "      return motiv;\n    };\n    if (modBoolean.current)",
  'e2e', 'booleanul refuzat tace')
