# Lista de otrăvuri a feliei 28.1↑v-7 (recenzia lui 28.1↑v-6): gestul care alege din bara de meniuri a Clasicului,
# redenumirea rolurilor gemene, paleta după regula „gestul care alege”.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


F = 'src/ui/focusInapoi.ts'
B = 'src/app/BaraMeniuri.tsx'
R = 'src/model/rolPersonal.ts'
SETURI = {'rol': ['test/unit/rolPersonal.test.ts']}
E2E = ['test/e2e/clasic.meniuri.spec.ts', 'test/e2e/tastatura.ferestre.spec.ts']

o('Y01', B, "    document.dispatchEvent(new Event('cncvs2-tasta-meniu'));\n", "", 'e2e',
  'un clic pe un titlu, apoi Enter pe „Setări”: tasta barei nu ajunge la focusInapoi, focusul rămâne pe pagină')
o('Y02', F, "const TASTA_MENIU = 'cncvs2-tasta-meniu';", "const TASTA_MENIU = 'cncvs2-tasta-bara';", 'e2e',
  'numele evenimentului diferă de cel trimis de bară')
o('Y03', F, "  document.addEventListener(TASTA_MENIU, () => {\n    if (document.querySelector(DESCHISA) !== null) return;\n    dinTastatura = true;",
  "  document.addEventListener(TASTA_MENIU, () => {\n    if (document.querySelector(DESCHISA) !== null) return;\n    dinTastatura = false;", 'e2e',
  'evenimentul barei nu spune că rândul s-a ales din tastatură')
o('Y04', R, "  const la = vechi !== undefined && pliat(vechi.nume) === pliat(n) ? literal : pliat;",
  "  const la = pliat;", 'rol', 'un geamăn redenumit cu același nume dă „nume folosit”')
o('Y05', R, "  const la = vechi !== undefined && pliat(vechi.nume) === pliat(n) ? literal : pliat;",
  "  const la = vechi !== undefined ? literal : pliat;", 'rol',
  'la orice redenumire, numele se compară literal: „6,5” trece lângă un rol „6.5”')
o('Y07', F, "      if (e.key === 'Enter') dinTastatura = true;\n", "", 'e2e',
  'un clic pe butonul paletei, apoi Enter pe „Aspectul…”: focusul rămâne pe pagină')
o('Y08', F, "    if (in_(e.target, RAND_PALETA)) {\n      dinTastatura = false;\n      return;\n    }\n", "", 'e2e',
  'Ctrl+K, apoi un clic pe „Aspectul…”: focusul revine pe ce era focusat la Ctrl+K')
o('Y09', F, "    if (in_(a, PALETA)) {\n      if (e.key === 'Enter') dinTastatura = true;\n      return;\n    }\n",
  "    if (in_(a, PALETA)) {\n      dinTastatura = true;\n      return;\n    }\n", 'e2e',
  'orice tastă în paletă (Escape) o face „din tastatură”: paleta deschisă cu mausul întoarce focusul pe buton')
