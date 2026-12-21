# Lista de otrăvuri a feliei 3.Bk-2 (legenda cronologiei spune pragul semnului feliilor aduse), 21.12.2026, alese de
# autor. Pragul stă într-o singură constantă, `PRAG_ADUSE` (src/admin/roadmap/vedere.ts), folosită de `semnAduse` și dată
# legendei ca {prag}. Proba din browser e pe emulatoare, deci lista judecă doar proba unitară; martorul e un comentariu.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


V = 'src/admin/roadmap/vedere.ts'
RO = 'src/i18n/admin.ro.ts'
EN = 'src/i18n/admin.en.ts'

o('L00', V, "export const PRAG_ADUSE = 100;\n", "export const PRAG_ADUSE = 100; // pragul legendei\n", 'rm',
  'martorul (un comentariu în plus)')
o('L01', V, "export const PRAG_ADUSE = 100;\n", "export const PRAG_ADUSE = 101;\n", 'rm',
  'pragul mutat: „↑100” iese din nou din coloană')
o('L02', RO, "gata (de la {prag}, doar numărul, fără săgeată)'", "gata (de la 100, doar numărul, fără săgeată)'", 'rm',
  'legenda română scrie pragul de mână')
o('L03', EN, "done (from {prag}, just the number, without the arrow)'", "done'", 'rm',
  'legenda engleză nu mai spune pragul')

SETURI = {
    'rm': ['test/unit/admin.documentatie.test.ts'],
}
E2E_BUILD = False
for x in O:
    assert x['vechi'] != x['nou'], x['id']
