# Lista de otrăvuri a feliei 28.9↑f-3 (reparațiile recenziei lui 28.9↑f-2, 51060430415 și 51060435326), aleasă de autor:
# citirile din motiv limitate la plafon (`citiriMii` cu `max`, mesajul „doar zecimale”), semnul în celula CSV (`vitezaCuMii`),
# rândurile CSV cu celule pline în plus (`celuleMulte`), sfatul „98.4250” cu punct, fișa frezei cu `textViteza`. Bifa pe altă
# freză cu aceeași listă de turații o prinde E03 din `28.9f-2.py`, rulată din nou pe proba nouă.
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă a ramurii, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


N = 'src/ui/numar.ts'
CSV = 'src/io/frezeFisier.ts'
DE = 'src/ui/DialogExport.tsx'
FM = 'src/app/FrezeleMele.tsx'
FRO = 'src/i18n/freze.ro.ts'

o('U01', N, "  const mii = Number(m) <= max ? m : null;", "  const mii = m;", 'unit',
  'motivul propune citirea cu mii și peste plafon („150,500” → 150500, refuzat de câmp)')
o('U02', N, "  const mii = Number(m) <= max ? m : null;", "  const mii = Number(m) < max ? m : null;", 'unit',
  'citirea cu mii cât plafonul (100 000) nu se mai propune, deși e bună')
o('U03', N, "  return mii === null && zecimale === null ? null : { mii, zecimale };", "  return { mii, zecimale };", 'unit',
  'fără nicio citire bună, motivul nu mai e cel obișnuit')
o('U04', CSV, "/^\\s*[+-]?[1-9]\\d{0,2}(?:[.,]\\d{3})+\\s*$/u", "/^\\s*[1-9]\\d{0,2}(?:[.,]\\d{3})+\\s*$/u", 'unit',
  'semnul ocolește regula: „+18.000” intră ca 18 rot/min')
# U05–U07, mutate în 28.9↑f-4 pe codul nou (`randRupt`) și în 28.9↑f-5 (`cuNume`): aceleași greșeli, pe aceleași probe.
o('U05', CSV, "    if (randRupt(r, antet, cuNume, sep)) { sarite++; celuleMulte++; continue; }\n", "", 'unit',
  'un rând cu celule în plus intră deplasat: avansul 98, plonjarea 4250')
o('U06', CSV, "  if (sep === ',' && r.length > cuNume) return true;", "  if (r.length > cuNume) return true;", 'unit',
  'cu `;`, o celulă goală la capăt (separatorul de la sfârșit, din Excel) sare un rând bun')
o('U07', CSV, "{ sarite++; celuleMulte++; continue; }", "{ sarite++; continue; }", 'unit',
  'rândurile cu celule în plus nu se mai numără separat (motivul lipsește)')

o('E01', DE, ": m.mii === null ? t(`motiv.camp.${c}-zecimale`,", ": false ? t(`motiv.camp.${c}-zecimale`,", 'e2e',
  'fereastra exportului propune iar mii peste plafon')
o('E02', FM, "    const vit = (x: number): string => textViteza(x, ro);", "    const vit = (x: number): string => textNumar(x, ro);", 'e2e',
  'fișa frezei arată iar „98,425”, pe care editorul îl refuză')
o('E03', FM, "{importat.celuleMulte > 0 ?", "{false ?", 'e2e',
  'importul nu spune de ce s-a sărit rândul cu celule în plus')
o('E04', FRO, "    few: '{n} dintre ele au turația, avansul sau plonjarea scrise cu punct sau virgulă între mii: în fișier scrie 18000, nu 18.000 (și 98.4250, cu punct, pentru un avans cu trei zecimale).',",
  "    few: '{n} dintre ele au turația, avansul sau plonjarea scrise cu punct sau virgulă între mii: în fișier scrie 18000, nu 18.000 (și 98,4250 pentru un avans cu trei zecimale).',", 'e2e',
  'sfatul importului spune iar „98,4250”, care într-un CSV cu virgule se rupe')

SETURI = {'unit': ['test/unit/export.turatiePunct.test.ts', 'test/unit/frezeFisier.test.ts']}
E2E = ['test/e2e/export.turatie.spec.ts']
