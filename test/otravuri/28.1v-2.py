# Lista de otrăvuri a feliei 28.1↑v-2 (punctul 7 al feliei 11 din auditul din 21.12): numerele din panoul Proprietăți, în
# formatul limbii (virgula în română, punctul în engleză).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


P = 'src/app/PanouProprietati.tsx'
SETURI = {}
E2E = ['test/e2e/panou.limba.spec.ts', 'test/e2e/vcarve.spec.ts', 'test/e2e/model3d.spec.ts', 'test/e2e/relief.forma.spec.ts']

o('L01', P, "const mm = (x: number): string => inLimba(x.toFixed(2));", "const mm = (x: number): string => x.toFixed(2);", 'e2e',
  'mm-urile din panou rămân cu punct și în română')
o('L02', P, "const inLimba = (s: string): string => (limbaDeAcum() === 'ro' ? s.replace('.', ',') : s);",
  "const inLimba = (s: string): string => s.replace('.', ',');", 'e2e',
  'virgula și în engleză')
o('L03', P, "const mmFreza = (x: number): string => inLimba(x.toFixed(3).endsWith('0') ? x.toFixed(2) : x.toFixed(3));",
  "const mmFreza = (x: number): string => (x.toFixed(3).endsWith('0') ? x.toFixed(2) : x.toFixed(3));", 'e2e',
  'diametrul frezei rămâne cu punct în română')
o('L04', P, "{rand(t('prop.model.celula'), t('prop.relief.celula.valoare', { mm: inLimba(String(Number(f.celula.toFixed(4)))) }))}",
  "{rand(t('prop.model.celula'), t('prop.relief.celula.valoare', { mm: String(Number(f.celula.toFixed(4))) }))}", 'e2e',
  'celula modelului rămâne cu punct în română')
# Adăugată în 28.1↑v-4 (recenzia lui v-2, punctul 4): celula reliefului n-avea probă, iar L04 ține doar celula modelului.
o('L05', P, "{rand(t('prop.relief.celula'), t('prop.relief.celula.valoare', { mm: inLimba(String(Number(f.celula.toFixed(4)))) }))}",
  "{rand(t('prop.relief.celula'), t('prop.relief.celula.valoare', { mm: String(Number(f.celula.toFixed(4))) }))}", 'e2e',
  'celula reliefului rămâne cu punct în română')
