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
o('Y03', F, "    asteapta = null;\n    dinTastatura = true;\n    if (in_(ultim, MENIU_BARA))",
  "    asteapta = null;\n    dinTastatura = false;\n    if (in_(ultim, MENIU_BARA))", 'e2e',
  'evenimentul barei nu spune că rândul s-a ales din tastatură')
o('Y04', R, "  const la = vechi !== undefined && pliat(vechi.nume) === pliat(n) ? literal : pliat;",
  "  const la = pliat;", 'rol', 'un geamăn redenumit cu același nume dă „nume folosit”')
o('Y05', R, "  const la = vechi !== undefined && pliat(vechi.nume) === pliat(n) ? literal : pliat;",
  "  const la = vechi !== undefined ? literal : pliat;", 'rol',
  'la orice redenumire, numele se compară literal: „6,5” trece lângă un rol „6.5”')
o('Y07', F, "      if (e.key === 'Enter') asteapta = rand?.matches(RAND_FEREASTRA) === true ? 'tastatura' : null;\n", "", 'e2e',
  'un clic pe butonul paletei, apoi Enter pe „Aspectul…”: focusul rămâne pe pagină')
o('Y08', F, "    if (in_(e.target, RAND_PALETA)) {\n      asteapta = in_(e.target, RAND_FEREASTRA) ? 'maus' : null;\n      return;\n    }\n", "", 'e2e',
  'Ctrl+K, apoi un clic pe „Aspectul…”: focusul revine pe ce era focusat la Ctrl+K')
# Y09 retrasă în 28.1↑v-8: alegerea din paletă se aplică doar ferestrei care apare după ea; o tastă de scris nu deschide
# nicio fereastră, iar orice gest de după șterge alegerea, deci „orice tastă” și „Enter” dau același lucru. Din 28.1↑v-9,
# și o fereastră deschisă fără gest (un fișier lăsat pe planșă, o extensie, un mesaj) șterge alegerea, iar în paletă
# nu mai rămâne nicio cale prin care alegerea să ajungă la o fereastră deschisă fără gest (felia aceea, W01–W03).
