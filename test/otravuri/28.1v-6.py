# Lista de otrăvuri a feliei 28.1↑v-6 (recenzia lui 28.2↑-50 și 28.1↑v-5): rolurile salvate înainte nu se pierd la citire,
# Escape într-un câmp al înclinării, toleranța baghetei în engleză, densitatea cu citirile ei, gestul care a ales fereastra,
# Manualul, intrarea în Clasic cu Transformarea.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


F = 'src/ui/focusInapoi.ts'
M = 'src/app/MasuraReliefPanou.tsx'
R = 'src/model/rolPersonal.ts'
E = 'src/app/Editare.tsx'
SETURI = {'rol': ['test/unit/rolPersonal.test.ts']}
E2E = ['test/e2e/tastatura.ferestre.spec.ts', 'test/e2e/clasic.unealta.recenzie2.spec.ts', 'test/e2e/relief.contur.spec.ts',
       'test/e2e/relief.masura.spec.ts', 'test/e2e/tastatura.focus.spec.ts']

o('X01', R, "    if (!rolPersonalBun(r) || ids.has(r.id) || nume.has(literal(r.nume))) continue;\n    ids.add(r.id);\n    nume.add(literal(r.nume));",
  "    if (!rolPersonalBun(r) || ids.has(r.id) || nume.has(pliat(r.nume))) continue;\n    ids.add(r.id);\n    nume.add(pliat(r.nume));", 'rol',
  'la citire, „Profil 6,5 mm” pleacă lângă „Profil 6.5 mm”, iar la prima schimbare se pierde definitiv')
o('X02', E, "        if (file) requestAnimationFrame(() => { file.querySelector<HTMLElement>('[data-fila-dreapta][aria-selected=\"true\"]')?.focus(); });\n",
  "", 'e2e', 'Escape într-un câmp al înclinării lasă focusul pe pagină')
o('X03', 'src/app/ConturReliefPanou.tsx', "const tolerantaImplicita = (): string => (limba() === 'ro' ? '0,5' : '0.5');",
  "const tolerantaImplicita = (): string => '0,5';", 'e2e', 'toleranța implicită a baghetei, cu virgulă și în engleză')
o('X04', M, "      : zecimale !== null ? t('prop.relief.masura.densitate.zecimale', { scris: valoareText.trim(), zecimale }) : null;",
  "      : null;", 'e2e', '„785,500” primește motivul de număr greșit, deși 785,5 e o densitate bună')
o('X05', M, "  const motivMii = mii !== null && zecimale !== null\n", "  const motivMii = false\n", 'e2e',
  '„1.190” nu-și spune ambiguitatea: motivul propune doar cifrele, deși 1,19 e și ea o densitate bună')
o('X06', F, "    dinTastatura = true;\n    if (in_(a, MENIU_TASTA)) return;", "    if (in_(a, MENIU_TASTA)) return;\n    dinTastatura = true;", 'e2e',
  'Enter pe rând, după un clic pe Cont: tasta din meniu nu spune gestul, focusul rămâne pe pagină')
o('X07', F, "    dinTastatura = false;\n    if (in_(e.target, MENIU_CLIC)) return;", "    if (in_(e.target, MENIU_CLIC)) return;\n    dinTastatura = false;", 'e2e',
  'un clic pe rând, după Enter pe Cont: clicul din meniu nu spune gestul, focusul revine pe Cont')
o('X08', F, "const MODAL = '[aria-modal=\"true\"], dialog';", "const MODAL = '[aria-modal=\"true\"]';", 'e2e',
  'Manualul, deschis din tastatură, lasă la închidere focusul pe pagină')
o('X09', E, "  useEffect(() => { if (eClasic && unealta === 'transformare') setFilaDreapta('unealta'); }, [eClasic]);\n", "", 'e2e',
  'din Insule în Clasic, cu Transformarea aleasă, fila rămâne Proprietăți')
