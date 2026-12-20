# Lista de otrăvuri a feliei 28.9↑a („Mașina mea”: alegerile exportului ținute în browser; ADR 0295), 15.12.2026, alese de
# autor: judecata fiecărui câmp la citire și la schimbare, versiunea, ținerea doar a valorilor bune, fereastra care pornește
# din ce e ținut și spune fiecare schimbare, `$$`-ul în cererea exportului.
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă a ramurii, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


MM = 'src/app/masinaMea.ts'
EC = 'src/app/ExportConectat.tsx'
DE = 'src/ui/DialogExport.tsx'

# Depozitul (pur).
o('M01', MM, "(brut as { v?: unknown }).v !== 1)", "(brut as { v?: unknown }).v === 0)", 'masina',
  'altă versiune (sau fără versiune) citită ca și cum ar fi a noastră')
o('M02', MM, "  if (z === null || !zSigurBun(z)) return false;\n", '', 'masina',
  'un Z sigur în afara marginilor ținut')
o('M03', MM, "  if (a.parcare !== 'punct') return true;", "  return true;", 'masina',
  'un punct de parcare de necitit ținut')
o('M04', MM, "    return v !== null && v >= 0 && v <= SUPRACURSA_MAXIMA;", "    return v !== null && v >= 0;", 'masina',
  'o supracursă peste 2 mm ținută')
o('M05', MM, "  origine: (x) => ORIGINI.includes(x as OrigineXY),", "  origine: (x) => typeof x === 'string',", 'masina',
  'o origine necunoscută ținută')
o('M06', MM, "  setari: (x) => text(x, LUNGIME_SETARI_MASINA),", "  setari: (x) => typeof x === 'string',", 'masina',
  'un `$$` oricât de lung ținut')
o('M07', MM, "    if (!BUN[k](v)) continue;\n", '', 'masina',
  'o schimbare ține și valorile greșite')
o('M08', MM, "  return Object.keys(noi).length === 0 ? m : { ...m, ...noi } as MasinaMea;", "  return { ...m, ...noi } as MasinaMea;", 'masina',
  'fără nimic nou, alt obiect: ascultătorii se trezesc degeaba')
o('M09', MM, "  post: (x) => typeof x === 'string' && /^[a-z0-9][a-z0-9-]{0,39}$/.test(x),", "  post: (x) => typeof x === 'string',", 'masina',
  'orice text ținut ca post')
o('M10', MM, "  prinFoaie: (x) => typeof x === 'boolean',", "  prinFoaie: (x) => x !== undefined,", 'masina',
  'bifa ținută din orice valoare')
# Ținerea în browser și fereastra.
o('E01', MM, "    localStorage.setItem(CHEIE_MASINA, textMasina(nou));", "    void textMasina(nou);", 'e2e',
  'nimic nu ajunge în browser: alegerile se pierd la reîncărcare')
o('E02', EC, "      onSupracursa={(text: string) => { setSupracursa(text); schimbaMasinaMea({ supracursa: text }); }}",
  "      onSupracursa={(text: string) => { setSupracursa(text); }}", 'e2e', 'supracursa nu se ține')
o('E03', EC, "      onAer={(a: SetariAer) => { setAer(a); schimbaMasinaMea({ aer: cuCampurileSchimbate(masinaMea().aer, aer, a) }); }}",
  "      onAer={(a: SetariAer) => { setAer(a); }}", 'e2e',
  'Z-ul sigur și parcarea nu se țin')
o('E04', EC, "    const cuSetari = setariMasina.trim() !== '' ? { ...c, setariMasina } : c;", "    const cuSetari = c;", 'e2e',
  '`$$`-ul lipit nu mai ajunge în cererea exportului')
o('E05', DE, "  const setOrigine = (x: (typeof ORIGINI)[number]): void => { setOrigineAici(x); onAlegeri?.({ origine: x }); };",
  "  const setOrigine = (x: (typeof ORIGINI)[number]): void => { setOrigineAici(x); };", 'e2e', 'originea aleasă nu se ține')
o('E06', DE, "  const [post, setPostAici] = useState<IdContract>(() => POSTURI_EXPORT.find((x) => x.id === alegeri?.post)?.id ?? 'grbl-11');",
  "  const [post, setPostAici] = useState<IdContract>('grbl-11');", 'e2e', 'fereastra pornește mereu cu GRBL 1.1')
o('E07', DE, "  const [unitatiCerute, setUnitatiAici] = useState<Unitati>(alegeri?.unitati ?? 'mm');",
  "  const [unitatiCerute, setUnitatiAici] = useState<Unitati>('mm');", 'e2e', 'unitățile pornesc mereu în mm')
o('E08', EC, "      prinFoaie={masina.prinFoaie}", "      prinFoaie={true}", 'e2e', 'bifa „prin foaie” pornește mereu pusă')
o('E09', DE, "              <p className=\"nota\" data-nota=\"masina-mea\">{t(masinaInCont ? 'export.masina-mea.nota-cont' : 'export.masina-mea.nota')}</p>\n", '', 'e2e',
  'nota „Mașina mea” lipsește din fereastra exportului (păstrată la parcarea lui 28.9↑b)')

SETURI = {'masina': ['test/unit/masinaMea.test.ts']}
E2E = ['test/e2e/masinaMea.spec.ts']
