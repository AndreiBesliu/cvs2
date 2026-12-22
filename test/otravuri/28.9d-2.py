# Lista de otrăvuri a feliei 28.9↑d-2 (reparațiile recenziei lui 28.9↑d, ADR 0295), 19.12.2026, aleasă de autor: o citire a
# setărilor (`$$`) pleacă pe loc sau deloc. Fără raport încă, pe un Idle de dinaintea ultimului răspuns ori cu o comandă în drum,
# învelișul o refuză (`ocupat`) și sesiunea la fel (`pleacaAcum`), deci nu stă în coadă în fața lui `$X`; un `error:N` la `$$` e al
# comenzii `$$`. Se rulează cu `scripts/otravuri.py`, dintr-o clonă a ramurii, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


SE = 'src/machine/sesiune.ts'
FL = 'src/machine/flux.ts'
IN = 'src/app/masinaExtensii.ts'

o('D01', SE, "    if (this.transport && refuzManual(f0, '$$') === null && !pleacaAcum(f0, '$$')) {", "    if (false) {", 'citire',
  'sesiunea pune citirea în coadă: o alarmă venită apoi ține în spatele ei $X-ul deblocării')
# Fără otravă pe `s.coada.length === 0` din `pleacaAcum`: după fiecare pas, `trimiteManuale` golește coada cât capul ei poate
# pleca, deci o coadă rămasă are capul oprit de fază sau de un Idle neproaspăt, care opresc și `$$` (practic echivalentă azi).
o('D03', FL, "  return !citire || (s.proaspat && (s.raport?.stare === 'Idle' || s.raport?.stare === 'Alarm'));",
  "  return !citire || s.raport?.stare === 'Idle' || s.raport?.stare === 'Alarm';", 'citire',
  'regula 7 primește un Idle de dinaintea ultimului răspuns (și în sesiune, și la comenzile omului)')
o('D04', FL, "  if (s.inZbor.length > 0 || s.asteaptaBanner) return false;", "  if (s.asteaptaBanner) return false;", 'flux',
  'o comandă manuală pleacă cât alta încă așteaptă răspunsul (scăpată întâi; prinsă de proba nouă din sender.flux)')
o('D05', IN, "  if (f.raport === null || f.raport.stare !== 'Idle' || !f.proaspat) return 'ocupat';",
  "  if (f.raport !== null && f.raport.stare !== 'Idle') return 'ocupat';", 'citire',
  'butonul pornit fără raport încă și pe un Idle neproaspăt (codul de dinaintea recenziei)')
o('D06', IN, " || f.coada.length > 0 || f.inZbor.length > 0) return 'ocupat';", " || f.coada.length > 0) return 'ocupat';", 'citire',
  'butonul pornit cât o comandă a omului încă așteaptă răspunsul')
o('D07', SE, "    if (id.startsWith('#S')) return { tip: 'comanda', text: '$$' };\n", "", 'citire',
  'un error:N la $$ pus pe seama controlerului')
o('D08', SE, "      this.jurnalizeaza('refuz', '$$', { cod: 'faza' });\n", "", 'citire',
  'refuzul citirii nu se vede în jurnalul Mașinii')

SETURI = {'citire': ['test/unit/masina.citire.test.ts'], 'flux': ['test/unit/sender.flux.test.ts', 'test/unit/sender.sesiune.test.ts']}
E2E = []
