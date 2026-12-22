# Lista de otrăvuri a feliei 28.9↑f-4 (reparațiile recenziei lui 28.9↑f-3, 51093781969 și 51093787618), aleasă de autor:
# rândurile CSV rupte de virgulă care se termină cu o celulă goală (`randRupt`: lungimea față de antet, cu separatorul virgulă;
# valoarea sub o coloană fără nume, cu orice separator), mesajul importului, motivul cu marginile din „Frezele mele” pentru o
# viteză care arată a mii fără nicio citire bună. Ancorele lui 28.9f-3.py (U05–U07) sunt mutate pe codul nou.
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă a ramurii, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


CSV = 'src/io/frezeFisier.ts'
FM = 'src/app/FrezeleMele.tsx'
FRO = 'src/i18n/freze.ro.ts'

# U01, U02, E03 și E04, mutate în 28.9↑f-5 (regula pe coloanele cu nume; mesajul fără sfatul despre antet).
o('U01', CSV, "  if (sep === ',' && r.length > cuNume) return true;\n", "", 'unit',
  'rândul rupt care se termină cu o celulă goală intră: avansul 98, plonjarea 4250 (sau „300” în notă)')
o('U02', CSV, "  if (sep === ',' && r.length > cuNume) return true;", "  if (sep === ',' && r.length > cuNume + 1) return true;", 'unit',
  'o singură celulă goală la capăt e iar luată drept separator: plonjarea lăsată goală după un număr rupt dă 4250')
o('U03', CSV, "  return r.some((c, i) => c.trim() !== '' && (antet[i] ?? '').trim() === '');", "  return false;", 'unit',
  'o valoare sub o coloană fără nume (după separatorul de la capătul antetului, sau cu `;`) trece')
o('U04', CSV, "(antet[i] ?? '').trim() === ''", "(antet[i] ?? 'x').trim() === ''", 'unit',
  'cu `;`, o celulă plină după antet nu mai sare rândul (doar sub o celulă goală a antetului)')

o('E01', FM, "          if (pareMii(text)) return t('freze.motiv.margini',", "          if (false) return t('freze.motiv.margini',", 'e2e',
  'fără nicio citire bună, „Frezele mele” spune iar „Scrie un număr.”, fără margini')
o('E02', FM, "{ max: textNumar(MARGINI_FREZA[k as 'turatie' | 'avans' | 'plonjare'], ro) });", "{ max: textNumar(MARGINI_FREZA.diametru, ro) });", 'e2e',
  'motivul arată marginile altui câmp')
o('E03', CSV, "  if (sep === ',' && r.length > cuNume) return true;\n", "", 'e2e',
  'importul primește freza ruptă, cu plonjarea 4250 (în fereastră: „Fișierul are 2 freze.”)')
o('E04', FRO, "    few: '{n} dintre ele au mai multe celule decât coloanele cu nume ale antetului sau o valoare sub o coloană fără nume: de obicei un număr cu virgulă într-un CSV cu virgule, rupt în două. Scrie numerele cu punct sau pune-le între ghilimele.',",
  "    few: '{n} dintre ele au mai multe celule decât antetul: de obicei un număr cu virgulă într-un CSV cu virgule, rupt în două. Scrie numerele cu punct sau pune-le între ghilimele.',", 'e2e',
  'mesajul nu mai spune coloana fără nume și separatorul de la capătul antetului')

SETURI = {'unit': ['test/unit/export.turatiePunct.test.ts', 'test/unit/frezeFisier.test.ts']}
E2E = ['test/e2e/export.turatie.spec.ts']
