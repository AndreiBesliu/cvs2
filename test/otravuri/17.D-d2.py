# Lista de otrăvuri a feliei 17.D↑d-2 (feliile pe Z în exportul laserului; ADR 0390 §5, precizarea din 06.12), alese de autor:
# straturile feliilor (după cele trei, cu numele și culoarea lor, gravate ca GRAVARE), culorile (distincte, fără ale celor
# trei), arhiva peste 27 și pe straturi, scriitorii (SVG, DXF, PDF), feliile foii (podeaua finisării, o dată pe relief, planul
# zero), drumul prin worker (resursele, foaia) și fereastra (secțiunea doar cu un relief, pasul greșit, feliile la Exportă).
# Prinse de `laser.felii.test.ts` și `feliiLaser.foaie.test.ts` (setul „u”) și de `export.laser.felii.spec.ts` (setul „e2e”).
# Oracolul Python (`export2d_laser_felii.py`) e o probă separată, independentă, pe fișierele corpusului.
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


L = 'src/io/laser.ts'
V = 'src/io/vectori.ts'
S = 'src/io/svgExport.ts'
D = 'src/io/dxfExport.ts'
P = 'src/io/pdfExport.ts'
F = 'src/cam/feliiLaser.ts'
A = 'src/ui/actiuniExportCalcul.ts'
C = 'src/jobs/calculCam.ts'
U = 'src/app/FisaLaser.tsx'

o('E00', L, 'export const FELII_PE_FISIER = PALETA_FELII.length;', 'const NEFOLOSIT_E = 1;\nexport const FELII_PE_FISIER = PALETA_FELII.length;', 'u',
  'martorul (trebuie să scape)')
o('E01', L, '  const culori = PALETA_FELII.filter((c) => !ale.has(c.toLowerCase()));', '  const culori = [...PALETA_FELII];', 'u',
  'o felie poate lua culoarea unuia dintre cele trei straturi (Personalizat)')
o('E02', L, "  if (p.fisiere === 'unul' && K <= FELII_PE_FISIER) {", "  if (p.fisiere === 'unul' && K < FELII_PE_FISIER) {", 'u',
  'exact 27 de felii nu mai încap într-un fișier')
# E03, întâi pe stratul entității din `cuFelii` (laser.ts), a scăpat: e echivalentă, fiindcă `straturiScrise` scrie felia mereu
# ca stratul gravării, oricare ar fi stratul entității; mutată pe locul care hotărăște.
o('E03', V, "    if (din.length > 0) felii.push({ strat: 'GRAVARE', felie: i + 1,", "    if (din.length > 0) felii.push({ strat: 'MARCARE', felie: i + 1,", 'u',
  'feliile, scrise ca marcarea: nu se mai umplu în profilurile cu gravarea umplută')
o('E04', L, '    felii: Array.from({ length: K }, (_, i) => ({ nume: numeFelie(i + 1), culoare: culori[i % culori.length]! })),',
  '    felii: Array.from({ length: K }, (_, i) => ({ nume: numeFelie(i + 1), culoare: culori[0]! })),', 'u',
  'toate feliile cu aceeași culoare')
o('E05', L, "  const fisiere = scrise.map((x, k) => ({ nume: `${k + 1}-${numeStrat(x)}.${p.format}`, text: scrie(doar(x)) }));",
  "  const fisiere = scrise.map((x) => ({ nume: `${numeStrat(x)}.${p.format}`, text: scrie(doar(x)) }));", 'u',
  'arhiva: fișierele fără numărul din ordinea tăierii')
o('E06', L, '  return ids.size;\n}', '  return 0;\n}', 'e2e', 'fereastra nu mai vede reliefurile: nicio secțiune a feliilor')
o('E07', V, '    if (din.length > 0) felii.push({ strat: \'GRAVARE\', felie: i + 1, entitati: din });',
  '    if (din.length > 0) felii.push({ strat: \'GRAVARE\', entitati: din });', 'u', 'stratul feliei fără numărul ei (scris ca GRAVARE)')
o('E08', V, '    const din = v.entitati.filter((e) => e.strat === s && felie(e) === undefined);',
  '    const din = v.entitati.filter((e) => e.strat === s);', 'u', 'feliile intră și în stratul GRAVARE')
o('E09', S, '    const nume = fz?.nume ?? cote?.nume ?? (stil ? stil.nume[sl] : s);', '    const nume = cote?.nume ?? (stil ? stil.nume[sl] : s);', 'u',
  'SVG: grupul feliei poartă numele stratului gravării')
o('E10', S, '    const culoare = fz?.culoare ?? cote?.culoare ?? (stil ? stil.culori[sl] : CULORI_SVG[s]);',
  '    const culoare = cote?.culoare ?? (stil ? stil.culori[sl] : CULORI_SVG[s]);', 'u', 'SVG: felia cu culoarea gravării')
o('E11', D, "          const [aci, exacta] = culoareDxf(felia(felie)?.culoare ?? (s === 'COTE'",
  "          const [aci, exacta] = culoareDxf((s === 'COTE'", 'u', 'DXF: stratul feliei cu culoarea gravării')
o('E12', D, '  const numeEntitate = (e: Entitate): string => nume(e.strat, e.fel === \'polilinie\' ? e.felie : undefined);',
  '  const numeEntitate = (e: Entitate): string => nume(e.strat);', 'u', 'DXF: poliliniile feliilor pe stratul gravării')
o('E13', P, '  const numeStrat = ({ strat: s, felie }: StratScris): string => (felie !== undefined ? v.felii?.[felie - 1]?.nume ?? s',
  '  const numeStrat = ({ strat: s, felie }: StratScris): string => (felie !== undefined ? s', 'u', 'PDF: grupul opțional al feliei fără numele ei')
o('E14', F, '  for (const f of [...finisariFoaie(doc, 0), ...degrosariFoaie(doc, 0)]) {',
  '  for (const f of [...degrosariFoaie(doc, 0), ...finisariFoaie(doc, 0)]) {', 'u', 'podeaua degroșării în locul celei a finisării')
o('E15', F, '      if (vazute.has(r.idLume)) continue;\n', '', 'u', 'un relief cu finisare și degroșare, feliat de două ori')
o('E16', F, '      const felii = feliiPeZ(g.r, o.adancime, pas);', '      const felii = feliiPeZ(g.r, Infinity, pas);', 'u',
  'podeaua operației ignorată')
o('E17', F, "    const o = f.operatie, planZero = (o.tip === 'degrosare' ? o.degrosare : o.finisare)?.planZero;",
  '    const o = f.operatie, planZero = undefined;', 'u', 'planul zero al operației ignorat (vârful la față)')
o('E18', A, '  return feliiLaserInBazin(d, pas, semnal ? { semnal } : {}, await resurse(d, semnal));',
  '  return feliiLaserInBazin(d, pas, semnal ? { semnal } : {});', 'e2e', 'workerul fără dalele reliefului: refuzul, Exportă oprit')
o('E19', C, '      return { raspuns: feliiLaserFoaie(c.document, c.reliefuri, c.pas), transfer: [] };',
  '      return { raspuns: feliiLaserFoaie(c.document, c.reliefuri, 1), transfer: [] };', 'e2e', 'workerul ignoră pasul')
o('E20', U, '    const f = m.exportaLaser(doc, indexFoaie, profil, schimbari, feliiGata);',
  '    const f = m.exportaLaser(doc, indexFoaie, profil, schimbari);', 'e2e', 'Exportă fără felii')
o('E21', U, "  const feliiOpresc = nReliefuri > 0 && (!pasBun || felii?.fel !== 'gata');", '  const feliiOpresc = false;', 'e2e',
  'pasul greșit nu mai oprește Exportă')
o('E22', U, '  const pasBun = Number.isFinite(pasFelii) && pasFelii >= PAS_MIN && pasFelii <= PAS_MAX;',
  '  const pasBun = Number.isFinite(pasFelii) && pasFelii <= PAS_MAX;', 'e2e', 'pasul 0 trece')
o('E23', U, "                {nFelii > m.FELII_PE_FISIER && profil.fisiere === 'unul' ? (",
  "                {nFelii > m.FELII_PE_FISIER + 30 && profil.fisiere === 'unul' ? (", 'e2e', 'nota arhivei nu mai apare')

# 17.D↑d-2b: feliile înaintea marcării și a tăierii (tăierea, ultima).
o('E24', V, "    if (s === 'GRAVARE') rez.push(...felii);", "    if (s === 'TAIERE') rez.push(...felii);", 'u',
  'feliile după tăiere (straturile scrise)')
o('E25', L, "  const rang = (e: Entitate): number => (e.fel === 'polilinie' && e.felie !== undefined ? 1 :",
  "  const rang = (e: Entitate): number => (e.fel === 'polilinie' && e.felie !== undefined ? 4 :", 'u',
  'entitățile feliilor după tăiere (DXF-ul le scrie în ordinea lor)')

SETURI = {
    'u': ['test/unit/laser.felii.test.ts', 'test/unit/feliiLaser.foaie.test.ts'],
}
E2E = ['test/e2e/export.laser.felii.spec.ts']
