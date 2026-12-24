# Lista de otrăvuri a feliei 28.1↑v-4 (recenzia lui 28.1↑v-2): unghiurile și numerele rămase cu punct în panou, arborele
# piesei, numele propus al rolului și densitatea scrisă cu separator de mii (refuzată cu motiv, nu citită ca zecimală).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


P = 'src/app/PanouProprietati.tsx'
A = 'src/app/AnalizaRelief.tsx'
C = 'src/app/ConturReliefPanou.tsx'
M = 'src/app/MasuraReliefPanou.tsx'
R = 'src/app/PanouRoluri.tsx'
N = 'src/ui/NivelPiesa.tsx'
SETURI = {}
E2E = ['test/e2e/paralel.spec.ts', 'test/e2e/relief.analiza.spec.ts', 'test/e2e/relief.masura.spec.ts',
       'test/e2e/rolPersonal.spec.ts', 'test/e2e/incrustatie.spec.ts', 'test/e2e/vcarve.spec.ts']

o('U01', P, "const grade = (x: number): string => inLimba(String(x));", "const grade = (x: number): string => String(x);", 'e2e',
  'unghiurile din panou rămân cu punct în română, lângă mm-urile cu virgulă')
o('U02', A, "const loc = limba === 'ro' ? 'ro-RO' : 'en-GB';", "const loc = 'en-GB';", 'e2e',
  'analiza reliefului scrie numerele ca în engleză')
o('U03', A, "procent: grade(n.ariaPlina > 0 ? (100 * n.peste) / n.ariaPlina : 0),",
  "procent: (n.ariaPlina > 0 ? (100 * n.peste) / n.ariaPlina : 0).toFixed(1),", 'e2e',
  'procentul din analiză rămâne cu punct')
# Abaterea conturului (ConturReliefPanou.tsx) n-are otravă: textul „ok” se vede doar o clipă, fiindcă piesa nouă e aleasă
# și panoul reliefului pleacă, deci nicio probă nu-l poate citi sigur.
o('U05', M, "mm: limba === 'ro' ? String(planZero).replace('.', ',') : String(planZero)", "mm: String(planZero)", 'e2e',
  'planul zero din Măsura rămâne cu punct în română')
o('U06', R, "return limba() === 'ro' ? s.replace('.', ',') : s;", "return s;", 'e2e',
  'numele propus al rolului rămâne cu punct în română')
o('U07', N, "const n = (x: number): string => textNumar(x, ro);", "const n = (x: number): string => textNumar(x);", 'e2e',
  'operațiile din arbore rămân cu punct în română')
o('U08', M, "  const x = citesteViteza(valoareText);", "  const x = pareMii(valoareText) ? Number(faraMii(valoareText)) / 1000 : citesteViteza(valoareText);", 'e2e',
  '„1.190” e citită ca 1,19 kg/m³ în câmp: nicio greșeală spusă')
o('U09', M, "    const n = citesteViteza(v);", "    const n = pareMii(v) ? Number(faraMii(v)) / 1000 : citesteViteza(v);", 'e2e',
  '„1.190” e primită ca 1,19 kg/m³: greutatea iese de 1 000 de ori mai mică')
o('U10', M, "{mii ? t('prop.relief.masura.densitate.mii', { cifre: faraMii(valoareText) }) : t('prop.relief.masura.densitate.motiv')}",
  "{t('prop.relief.masura.densitate.motiv')}", 'e2e',
  'densitatea cu separator de mii primește motivul obișnuit, fără forma de scris')
