# Lista de otrăvuri a feliei 28.9↑s-3 (ADR 0297, S3: proba în aer): translația pe Z a postului și declarația din antet
# (`post.ts`), marginile și refuzurile exportului (`regimExport.ts`, `calculCam.ts`), numele cu „-aer” (`numeFisier.ts`,
# `actiuniExportCalcul.ts`), citirea senderului (`program.ts`), câmpul judecat înainte de clic (`exportRand.ts`), grupul
# ferestrei, Rezultatul, fișa de lucru și fereastra Mașina, aleasă de autor.
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă a ramurii, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


PO = 'src/post/post.ts'
RE = 'src/cam/regimExport.ts'
CC = 'src/jobs/calculCam.ts'
NF = 'src/post/numeFisier.ts'
AC = 'src/ui/actiuniExportCalcul.ts'
PR = 'src/machine/program.ts'
ER = 'src/ui/exportRand.ts'
GR = 'src/ui/exportGrupuri.ts'
DE = 'src/ui/DialogExport.tsx'
FL = 'src/ui/FisaLucruTipar.tsx'
PM = 'src/app/PanouMasina.tsx'

# Postul: translația pe Z și antetul.
o('P01', PO, "  const t = aer === undefined ? montat : { ...montat, dz: montat.dz + aer };", "  const t = montat;", 'unit',
  'proba scrisă ca programul adevărat: nimic ridicat')
o('P02', PO, "  const t = aer === undefined ? montat : { ...montat, dz: montat.dz + aer };", "  const t = aer === undefined ? montat : { ...montat, dz: aer };",
  'unit', 'proba pierde Z0 jos: grosimea foii uitată sub ridicare')
o('P03', PO, "    adauga(`${k.comentariu.deschidere}${declaratieProbaAer(aer)}${k.comentariu.inchidere}`);", "", 'unit',
  'antetul nu mai spune proba')
o('P04', PO, "  return `PROBA IN AER +${numar(n, 3).replace(/\\.?0+$/, '')} mm: NU TAIE`;", "  return `PROBA IN AER +${numar(n, 3)} mm: NU TAIE`;", 'unit',
  'declarația cu zerourile de la capăt: „+20.000 mm”')
o('P05', PO, "  comentariu('CNC Vector Studio');\n  if (aer !== undefined) {", "  if (aer !== undefined) {", 'unit',
  'titlul scos din antet: declarația nu mai stă după el')

# Marginile și refuzurile exportului.
o('R01', RE, "export const probaAerBuna = (n: number): boolean => Number.isFinite(n) && n >= PROBA_AER_MINIMA && n <= PROBA_AER_MAXIMA;",
  "export const probaAerBuna = (n: number): boolean => Number.isFinite(n) && n > PROBA_AER_MINIMA && n <= PROBA_AER_MAXIMA;", 'unit',
  'marginea de jos (5 mm) refuzată')
o('R02', RE, "export const probaAerBuna = (n: number): boolean => Number.isFinite(n) && n >= PROBA_AER_MINIMA && n <= PROBA_AER_MAXIMA;",
  "export const probaAerBuna = (n: number): boolean => Number.isFinite(n) && n >= PROBA_AER_MINIMA;", 'unit',
  'fără margine de sus: 200,001 mm trece')
o('R03', RE, "export const PROBA_AER_IMPLICITA = 20;", "export const PROBA_AER_IMPLICITA = 25;", 'unit', 'alt implicit decât cel din ADR')
o('W01', CC, "  const proba = motivProbaAer(p.probaAer);", "  const proba = null;", 'unit', 'exportul nu mai judecă marginile probei')
o('W02', CC, "    ...(job.reordonat === true ? { drumScurt: true as const } : {}), ...aerProba,", "    ...(job.reordonat === true ? { drumScurt: true as const } : {}),",
  'unit', 'programul foii nu e ridicat')
o('W03', CC, "      ...(iesireDop ? { iesireConfirmata: iesireDop.depasire } : {}), ...parcare, ...aerProba,",
  "      ...(iesireDop ? { iesireConfirmata: iesireDop.depasire } : {}), ...parcare,", 'unit', 'dopurile nu sunt ridicate')

# Numele.
o('N01', NF, "  return punct <= 0 ? `${nume}-aer` : `${nume.slice(0, punct)}-aer${nume.slice(punct)}`;", "  return `${nume}-aer`;", 'unit',
  '„-aer” după extensie')
o('N02', NF, "  return punct <= 0 ? `${nume}-aer` : `${nume.slice(0, punct)}-aer${nume.slice(punct)}`;",
  "  return punct < 0 ? `${nume}-aer` : `${nume.slice(0, punct)}-aer${nume.slice(punct)}`;", 'unit', 'un punct la început luat drept extensie')
o('A01', AC, "const numeFinal = (nume: string, p: ParametriExport): string => (p.probaAer === undefined ? nume : cuAer(nume));",
  "const numeFinal = (nume: string, p: ParametriExport): string => nume;", 'unit', 'niciun nume cu „-aer”')
o('A02', AC, "  if (p.numeFisier === undefined && p.probaAer === undefined) return r;", "  if (p.numeFisier === undefined) return r;", 'unit',
  'fără nume ales, proba păstrează numele programului adevărat')
o('A03', AC, "  const arhiva = contract.numeScurt ? 'CNCVS2.ZIP' : numeFinal(cuBaza(`${bazaFisier(p.origine)}-foile.zip`, p.origine, p.numeFisier), p);",
  "  const arhiva = contract.numeScurt ? 'CNCVS2.ZIP' : cuBaza(`${bazaFisier(p.origine)}-foile.zip`, p.origine, p.numeFisier);", 'unit',
  'arhiva „Toate foile” fără „-aer”')
o('A04', AC, "      const intrare = { nume: numeFinal(cuBaza(numeInArhiva(x.nume, prim.k + 1, g.length, p.origine, contract.numeScurt), p.origine, p.numeFisier), p), octeti: x.octeti };",
  "      const intrare = { nume: cuBaza(numeInArhiva(x.nume, prim.k + 1, g.length, p.origine, contract.numeScurt), p.origine, p.numeFisier), octeti: x.octeti };",
  'unit', 'numele din arhivă fără „-aer”')
o('A05', AC, "    ...(cutie ? { cutie } : {}), ...(p.probaAer !== undefined ? { probaAer: p.probaAer } : {}),", "    ...(cutie ? { cutie } : {}),", 'unit',
  'rezultatul foii nu mai spune proba')
o('A06', AC, "    ...(p.probaAer !== undefined ? { probaAer: p.probaAer } : {}),\n", "", 'unit', 'rezultatul „Toate foile” nu mai spune proba')

# Senderul.
o('M01', PR, "    if (m) return Number(m[1]);\n  }\n  return null;\n}\n\n/**\n * Scula de montat", "    if (m) return Math.round(Number(m[1]));\n  }\n  return null;\n}\n\n/**\n * Scula de montat",
  'unit', 'proba citită rotunjită: 12,5 mm devine 13')
o('M02', PR, "    const m = /^\\(PROBA IN AER \\+(\\d+(?:\\.\\d+)?) mm: NU TAIE\\)\\r?$/.exec(textLinie(p, i));",
  "    const m = /^\\(PROBA IN AER \\+(\\d+) mm: NU TAIE\\)\\r?$/.exec(textLinie(p, i));", 'unit', 'o probă cu zecimale nu mai e citită')

# Câmpul, înainte de clic.
o('E01', ER, "  return Math.round(((i.z0 === 'jos' ? i.grosime : 0) + i.zSigur + n) * 1e6) / 1e6 > i.cursaZ ? ['cursa'] : [];",
  "  return Math.round((i.zSigur + n) * 1e6) / 1e6 > i.cursaZ ? ['cursa'] : [];", 'unit', 'Z0 jos: grosimea foii uitată față de cursă')
o('E02', ER, "  return Math.round(((i.z0 === 'jos' ? i.grosime : 0) + i.zSigur + n) * 1e6) / 1e6 > i.cursaZ ? ['cursa'] : [];",
  "  return Math.round(((i.z0 === 'jos' ? i.grosime : 0) + i.zSigur + n) * 1e6) / 1e6 >= i.cursaZ ? ['cursa'] : [];", 'unit',
  'egală cu cursa, refuzată')
o('E03', ER, "  if (i.cursaZ === undefined || i.zSigur === null) return [];", "  if (i.cursaZ === undefined) return [];", 'unit',
  'fără Z-ul sigur citit, cursa judecată cu zero')
o('E04', ER, "  if (n === null || !probaAerBuna(n)) return ['mm'];", "  if (n === null) return ['mm'];", 'unit', 'câmpul în afara marginilor trece')
o('G01', GR, "['post', 'unitati', 'fisier', 'schimbare', 'aer', 'proba', 'drum', 'setari'];", "['post', 'unitati', 'fisier', 'schimbare', 'aer', 'drum', 'setari'];",
  'unit', 'grupul probei lipsește din fișa mașinii')

# Fereastra, fișa de lucru și Mașina.
o('D01', DE, "    ...(probaCeruta && probaBuna ? { probaAer: citesteNumar(probaMm) ?? PROBA_AER_IMPLICITA } : {}),", "", 'e2e',
  'bifa nu ajunge în cerere: se descarcă programul adevărat')
o('D02', DE, "&& supracursaBuna && numeBun && aerBun && probaBuna && gauriBune && reliefBun;", "&& supracursaBuna && numeBun && aerBun && gauriBune && reliefBun;",
  'e2e', 'un câmp greșit nu oprește Exportă')
o('D03', DE, "              </div>, motiveProba)}", "              </div>)}", 'e2e', 'greșeala nu se spune în grupul probei')
o('D04', DE, "            <input type=\"checkbox\" checked={probaCeruta} data-camp=\"proba-aer\" disabled={!probaPosibila}",
  "            <input type=\"checkbox\" checked={probaCeruta} data-camp=\"proba-aer\"", 'e2e', 'pe RichAuto, bifa rămâne deschisă')
o('D05', DE, "  const [probaPornita, setProbaPornita] = useState(false);", "  const [probaPornita, setProbaPornita] = useState(true);", 'e2e',
  'fereastra pornește cu proba bifată')
o('D06', DE, "    setProbaExportata(c.probaAer ?? null);", "    setProbaExportata(null);", 'e2e', 'Rezultatul și fișa nu mai spun proba')
o('D07', DE, "  const cursaZ = cursaDin(setariMasina).Z;", "  const cursaZ = undefined;", 'e2e', 'cursa Z din `$$` nu mai e judecată')
o('F01', FL, "              {probaAer !== null && <p className=\"avertisment\" data-fisa-lucru=\"proba-aer\">{t('export.fisa-lucru.proba-aer', { mm: n.format(probaAer) })}</p>}\n",
  "", 'e2e', 'fișa de lucru nu spune proba')
o('K01', PM, "          ))(f.program ? probaAerDeclarata(f.program) : null)}", "          ))(null)}", 'e2e', 'fereastra Mașina nu spune proba')

SETURI = {'unit': ['test/unit/probaAer.test.ts', 'test/unit/export.grupuri.test.ts']}
E2E = ['test/e2e/export.probaAer.spec.ts']
