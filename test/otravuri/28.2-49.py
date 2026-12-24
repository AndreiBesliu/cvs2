# Lista de otrăvuri a feliei 28.2↑-49: reparațiile recenziei lui 28.2↑-38 (fila Unealta nu ascunde panourile Proprietăților,
# docul din dreapta strâns, „Înclină” cu panoul ascuns, Escape în filă, iconița înclinării din extensie).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


E = 'src/app/Editare.tsx'
B = 'src/app/BaraMeniuri.tsx'
SETURI = {}
E2E = ['test/e2e/clasic.unealta.recenzie.spec.ts', 'test/e2e/clasic.unealta.spec.ts']

o('R01', E, "  useEffect(() => { if (!areOptiuniUnealta) setFilaDreapta('proprietati'); }, [areOptiuniUnealta]);", '', 'e2e',
  'după „Aplică”, fila rămâne pe Unealta, iar panoul textului se pune în grila ascunsă')
o('R02', E, "    const citeste = (): void => { setDreaptaDeschis(locFileDreapta.dataset['deschis'] !== 'false'); };",
  "    const citeste = (): void => { setDreaptaDeschis(true); };", 'e2e',
  'docul strâns e luat drept deschis: ancora nu mai e nicăieri')
o('R03', E, "  const clasicDreapta = locFileDreapta !== null && dreaptaDeschis;",
  "  const clasicDreapta = locFileDreapta !== null;", 'e2e',
  'docul strâns nu mai contează')
o('R04', E, "        const deschide = panou !== 'inclinare' || ascuns;", "        const deschide = panou !== 'inclinare';", 'e2e',
  '„Înclină” cu panoul în fila ascunsă îl închide')
# R05 nu există: numerotarea a sărit-o la scrierea listei.
o('R06', B, "    if (e.key !== 'Escape' || !p.onEscape || e.defaultPrevented) return;",
  "    if (e.key !== 'Esc' || !p.onEscape || e.defaultPrevented) return;", 'e2e',
  'Escape în filă nu închide panoul înclinării')
o('R07', E, "            {clasicDreapta ? null : (\n              <button type=\"button\" className=\"aliniaza\"",
  "            {false ? null : (\n              <button type=\"button\" className=\"aliniaza\"", 'e2e',
  'iconița înclinării rămâne în extensia Clasicului')
o('R08', E, "{unealta === 'transformare' && !clasicDreapta ? optiuniTransformare : null}",
  "{unealta === 'transformare' && !locFileDreapta ? optiuniTransformare : null}", 'e2e',
  'cu docul strâns, ancora nu revine în bara de sus')
o('R09', E, "            {clasicDreapta ? null : panouInclinareEl}", "            {locFileDreapta ? null : panouInclinareEl}", 'e2e',
  'cu docul strâns, panoul înclinării nu se vede nicăieri')
# R10 (efectul necondiționat pe unealtă) a plecat în 28.2↑-50, odată cu efectul: regula nouă are otrăvurile ei, în 28.2-50.py.
