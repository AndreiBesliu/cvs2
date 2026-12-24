# Lista de otrăvuri a feliei 16.B↑e-6 (perna pe rândul teșirii din fereastra exportului; ADR 0306 §4), aleasă de autor:
# câmpurile rândului din pernă (implicitele, marginea 2·D), perna citită înapoi (fără, ridicată cu marginea, adâncită fără),
# greșeala marginii (de necitit, cel mult 0, sub freză), scrierea prin îmbinare (octet cu octet, cheile necunoscute, marginea
# adâncitei, „fără” o scoate) și, în e2e, grupul în fișă (ordinea, câmpurile după sens, refuzul, Exportă oprit, scrierea).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (setul `e2e` cere `.tmp/pw.config.ts`).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


ER = 'src/ui/exportRand.ts'
VO = 'src/app/valoriOperatii.ts'
DE = 'src/ui/DialogExport.tsx'
FO = 'src/ui/FisaOperatie.tsx'
GR = 'src/ui/exportGrupuri.ts'

o('C01', ER, "  return { perna: p?.sens ?? 'fara', inaltimePerna: p?.inaltime ?? 'latime', marginePerna: text(p?.margine ?? Math.ceil(2 * diametru)) };",
  "  return { perna: p?.sens ?? 'fara', inaltimePerna: p?.inaltime ?? 'latime', marginePerna: text(p?.margine ?? 2 * diametru) };", 'u',
  'marginea implicită nerotunjită la mm')
o('C02', ER, "  if (p.perna === 'adancit') return { sens: 'adancit', inaltime };", "  if (p.perna === 'adancit') return { sens: 'adancit', inaltime, margine: 1 };", 'u',
  'perna adâncită scrisă cu o margine')
o('C03', ER, "  return m === null || !(m > 0) || (d !== null && d > 0 && m < d) ? ['margine-perna'] : [];",
  "  return m === null || !(m > 0) ? ['margine-perna'] : [];", 'u', 'banda sub diametrul frezei primită')
o('C04', ER, "  if (p.perna !== 'ridicat') return [];\n  const m = citesteNumar((p.marginePerna ?? '').trim()), d = citesteNumar(p.diametruScula);",
  "  const m = citesteNumar((p.marginePerna ?? '').trim()), d = citesteNumar(p.diametruScula);", 'u',
  'marginea judecată și la adâncită sau fără pernă')
o('W01', VO, "  else if (v?.perna !== undefined) r['perna'] = { ...(o.perna ?? {}), ...v.perna };", "  else if (v?.perna !== undefined) r['perna'] = { ...v.perna };", 'u',
  'perna rândului înlocuiește perna documentului: cheile necunoscute și marginea adâncitei pleacă')
o('W02', VO, "  if (v?.perna === null) delete r['perna'];", "  if (v?.perna === null) r['perna'] = o.perna;", 'u', '„fără pernă” n-o scoate')
# W03 (ramura care punea perna documentului înapoi, fără valori din dialog) era echivalentă: `{ ...o }` o aduce deja; scoasă
# din cod, odată cu otrava.
o('D01', DE, "        tesire: { sectiune }, perna, fundPlat,", "        tesire: { sectiune }, fundPlat,", 'e2e', 'perna rândului nu ajunge în Exportă')
# 3.Bs (23.12): mutată pe codul de azi (0a514bd1a: `texturileBune` intră între perne și supracursă)
o('D02', DE, "&& incrucisarileBune && peretiiBuni && perneleBune && texturileBune && supracursaBuna", "&& incrucisarileBune && peretiiBuni && texturileBune && supracursaBuna", 'e2e',
  'o bandă greșită nu oprește Exportă')
o('D03', DE, "    perna: p !== undefined && (p.tip !== 'tesire' || campuriPernaGresite(p).length === 0),", "    perna: true,", 'e2e',
  'verdictul pernei mereu bun: motivul lipsește din grup')
o('F01', FO, "        {p.perna === 'ridicat' && (\n        <label title={t('export.margine-perna.titlu')}>",
  "        {p.perna !== 'fara' && (\n        <label title={t('export.margine-perna.titlu')}>", 'e2e', 'lățimea benzii arătată și la adâncită')
o('F02', FO, "        {p.perna !== undefined && p.perna !== 'fara' && (\n        <Cartonase data-camp=\"inaltime-perna\"",
  "        {p.perna !== undefined && (\n        <Cartonase data-camp=\"inaltime-perna\"", 'e2e', 'înălțimea arătată și fără pernă')
o('G01', GR, "  if (f.tip === 'tesire') return [...comune, 'perna', 'perete', 'fund'];", "  if (f.tip === 'tesire') return [...comune, 'perete', 'perna', 'fund'];", 'u',
  'grupul pernei după perete')

SETURI = {
    'u': ['test/unit/export.perna.test.ts', 'test/unit/export.tesire.test.ts', 'test/unit/export.grupuri.test.ts'],
}
E2E = ['test/e2e/export.perna.spec.ts']
