# Lista de otrăvuri a feliei 17.D↑b (laserul în fereastra „Exportă”; ADR 0390 §1–§3), 06.12.2026, alese de autor: felurile și
# stratul lor implicit, schimbarea unui fel doar pentru export (alt strat, „nu iese”), rezumatul foii (ordinea, stratul,
# grosimea), vectorii și fișierul cu schimbările; în fereastră: fișierul implicit, schimbarea și „Înapoi la implicit”, numărul
# formelor pe strat, fișierul descărcat, cartonașul, cartonașele pe ecranul scund. Prinse de `laser.straturi.test.ts` (setul „u”)
# și de probele din browser (setul „e2e”). Plus un martor. Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


LA = 'src/io/laser.ts'
FL = 'src/app/FisaLaser.tsx'
FE = 'src/ui/formatExport.ts'
CS = 'src/app/stil.css'
PT = 'src/app/profilLaserTinut.ts'

o('B00', LA, "export type FormatLaser = 'svg' | 'dxf';", "export type FormatLaser = 'svg' | 'dxf';\nconst NEFOLOSIT_B = 1;", 'u', 'martorul (trebuie să scape)')
o('B01', LA, "  'profil-prin': 'TAIERE', profil: 'MARCARE', 'buzunar-prin': 'TAIERE', buzunar: 'GRAVARE', vcarve: 'GRAVARE', tesire: 'GRAVARE',",
  "  'profil-prin': 'TAIERE', profil: 'TAIERE', 'buzunar-prin': 'TAIERE', buzunar: 'GRAVARE', vcarve: 'GRAVARE', tesire: 'GRAVARE',", 'u',
  'profilul puțin adânc taie implicit')
o('B02', LA, '  return Object.hasOwn(schimbari, f) ? schimbari[f] ?? null : STRAT_IMPLICIT[f];', '  return STRAT_IMPLICIT[f];', 'u',
  'schimbările ferestrei ignorate')
o('B03', LA, '  return Object.hasOwn(schimbari, f) ? schimbari[f] ?? null : STRAT_IMPLICIT[f];',
  '  return Object.hasOwn(schimbari, f) && schimbari[f] ? schimbari[f] : STRAT_IMPLICIT[f];', 'u', '„nu iese” luat drept implicit')
o('B04', LA, '  return FELURI_LASER.filter((f) => n.has(f)).map((fel) => ({', '  return [...n.keys()].map((fel) => ({', 'u',
  'rezumatul în ordinea formelor, nu a tabelului')
o('B05', LA, '    fel, forme: n.get(fel)!, strat: Object.hasOwn(schimbari, fel) ? schimbari[fel] ?? null : STRAT_IMPLICIT[fel],',
  '    fel, forme: n.get(fel)!, strat: STRAT_IMPLICIT[fel],', 'u', 'rezumatul fără schimbări')
o('B06', LA, '''  const grosime = doc.foi[indexFoaie]?.stoc.grosime ?? 0;
  const piese = new Map(doc.piese.map((p) => [p.id, p]));
  const n = new Map<FelLaser, number>();''', '''  const grosime = 18;
  const piese = new Map(doc.piese.map((p) => [p.id, p]));
  const n = new Map<FelLaser, number>();''', 'u', 'rezumatul cu altă grosime decât a foii')
o('B07', LA, '  const strat = (o: Operatie | undefined): StratLaser | null => stratLaser(o, grosime, schimbari);',
  '  const strat = (o: Operatie | undefined): StratLaser | null => stratLaser(o, grosime);', 'u', 'vectorii fără schimbări')
# 3.Bs (23.12): mutată pe codul de azi (6803dc58e: `exportaLaser` trece vectorii prin `cuFelii`, cu stilul profilului)
o('B08', LA, '  const v: VectoriFoaie = cuFelii({ ...vectoriLaser(doc, indexFoaie, schimbari), stilLaser: stil }, felii, stil);',
  '  const v: VectoriFoaie = cuFelii({ ...vectoriLaser(doc, indexFoaie), stilLaser: stil }, felii, stil);', 'u',
  'fișierul fără schimbări')
o('E01', PT, "(id !== 'personalizat' || personalizat !== null) ? id : 'lightburn', personalizat };",
  "(id !== 'personalizat' || personalizat !== null) ? id : 'rdworks', personalizat };", 'e2e',
  'programul implicit e RDWorks (DXF), nu LightBurn (din 17.D↑f, alegerea stă în `profilLaserTinut.ts`)')
o('E02', FL, '    setSchimbari(rest);\n', '', 'e2e', 'schimbarea unui fel nu se ține')
# 3.Bs (23.12): mutată pe codul de azi (915079f99: `exportaLaser` primește și feliile; schimbările, înlocuite cu {})
o('E03', FL, 'indexFoaie, profil, schimbari, feliiGata);', 'indexFoaie, profil, {}, feliiGata);', 'e2e',
  'fișierul descărcat fără schimbări')
# 3.Bs (23.12): mutată pe codul de azi (6331a4a19, 915079f99: al treilea argument e profilul ales, nu formatul; mereu primul profil, LightBurn)
o('E04', FL, '    const f = m.exportaLaser(doc, indexFoaie, profil,', '    const f = m.exportaLaser(doc, indexFoaie, PROFILURI_LASER[0]!,', 'e2e',
  'mereu SVG (LightBurn), oricare program e ales')
o('E05', FL, "onClick={() => { setSchimbari({}); setStare(null); }}>", "onClick={() => { setStare(null); }}>", 'e2e',
  '„Înapoi la straturile implicite” nu le pune la loc')
o('E06', FL, '  const pe = (s: StratLaser): number => randuri.reduce((n, r) => n + (r.strat === s ? r.forme : 0), 0);',
  '  const pe = (s: StratLaser): number => randuri.reduce((n, r) => n + r.forme, 0);', 'e2e', 'fiecare strat numără toate formele')
o('E07', FE, "export const FORMATE_EXPORT = ['gcode', 'dxf', 'svg', 'pdf', 'eps', 'laser'] as const;",
  "export const FORMATE_EXPORT = ['gcode', 'dxf', 'svg', 'pdf', 'eps'] as const;", 'e2e', 'fără cartonașul „Laser”')
o('E08', CS, '''  .dialog .dx-formate .dx-card {
    min-width: var(--tinta);
    padding: 0 var(--sp-1);
  }
}''', '}', 'e2e', 'pe ecranul scund, cartonașele cu lățimea de până acum (titlul nu mai încape)')

SETURI = {
    'u': ['test/unit/laser.straturi.test.ts', 'test/unit/laser.test.ts'],
}
E2E = ['test/e2e/export.laser.spec.ts', 'test/e2e/export.privire.spec.ts']
