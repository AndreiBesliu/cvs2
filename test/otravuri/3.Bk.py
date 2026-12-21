# Lista de otrăvuri a feliei 3.Bk (semnul feliilor aduse în cronologia roadmap-ului, din /admin), 21.12.2026, alese de autor.
# De la 100 de felii aduse, „↑100” ieșea din coloana etapei 10 (documentatie.emulator.spec.ts:312). `semnAduse`
# (src/admin/roadmap/vedere.ts) scrie doar numărul de la 100 în sus. Proba din browser e pe emulatoare, deci lista
# judecă doar proba unitară; martorul e un comentariu. Din 3.Bk-2, pragul e `PRAG_ADUSE` (ancorele, mutate).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


V = 'src/admin/roadmap/vedere.ts'

o('K00', V, "  return n < PRAG_ADUSE ? `↑${n}` : String(n);\n", "  return n < PRAG_ADUSE ? `↑${n}` : String(n); // de la 100, doar numărul\n", 'rm',
  'martorul (un comentariu în plus)')
o('K01', V, "  return n < PRAG_ADUSE ? `↑${n}` : String(n);\n", "  return `↑${n}`;\n", 'rm', '„↑100” iese din nou din coloana etapei')
o('K02', V, "  return n < PRAG_ADUSE ? `↑${n}` : String(n);\n", "  return n <= PRAG_ADUSE ? `↑${n}` : String(n);\n", 'rm', 'granița mutată la 101')
o('K03', V, "  if (n <= 0) return '';\n", "", 'rm', 'o etapă fără felii aduse primește „↑0”')

SETURI = {
    'rm': ['test/unit/admin.documentatie.test.ts'],
}
E2E_BUILD = False
for x in O:
    assert x['vechi'] != x['nou'], x['id']
