# Lista de otrăvuri a feliilor 21.A↑b-1 și 21.A↑b-2 (ADR 0392 §1): documentul v42 (lungimea liberă și coada pe freză: schema,
# migrarea, oracolul documentului) și câmpurile în „Frezele mele” (modelul, fișierul, copia în proiect, rândurile exportului,
# editorul). Setul „d”: probele documentului; „u”: probele bibliotecii și ale rândurilor; „e2e”: editorul. Plus un martor.
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


M = 'src/model/migrari.ts'
S = 'src/model/schemaDocument.ts'
D = 'test/oracles/document.ts'
F = 'src/model/freza.ts'
A = 'src/model/alegereFreza.ts'
I = 'src/io/frezeFisier.ts'
V = 'src/app/valoriOperatii.ts'
R = 'src/ui/exportRand.ts'
E = 'src/app/ExportConectat.tsx'
U = 'src/app/FrezeleMele.tsx'

o('B00', M, '  return { ok: true, doc: { ...doc, schema: 42 } };', '  return { ok: true, doc: { ...doc, schema: 42 } };\nconst NEFOLOSIT_B = 1;', 'd', 'martorul (trebuie să scape)')
o('B01', M, "        for (const camp of ['lungimeLibera', 'coada']) {", "        for (const camp of ['lungimeLibera']) {", 'd',
  'migrarea v41 → v42 nu vede `coada` (un v41 cu ea trece pe tăcute)')
o('B02', M, '  41: v41v42,\n', '  41: (doc) => ({ ok: true, doc: { ...doc, schema: 42 } }),\n', 'd', 'migrarea v41 → v42 nu mai caută ciocnirile')
o('B03', S, '  lungimeLibera: v.optional(pozitiv(PLAFON.adancimeOperatie)),', '  lungimeLibera: v.optional(pozitiv(2 * PLAFON.adancimeOperatie)),', 'd',
  'ușa primește o lungime liberă peste 1 000')
o('B04', S, '  coada: v.optional(pozitiv(PLAFON.diametruScula)),', '  coada: v.optional(v.number()),', 'd', 'ușa primește orice coadă (0, negativă)')
o('B05', D, "  if (versiune >= 42 && esteObiect(scula)) cu('scula', 'scula', problemeFrezaV42O(scula));\n", '', 'd',
  'oracolul nu judecă scula operației la v42')
o('B06', D, "  42: FREZE_OPERATIE_O.flatMap((f) => ['lungimeLibera', 'coada'].map((c) => `${f}.${c}`)),", '  42: [],', 'd',
  'oracolul nu vede ciocnirea v41 → v42')
o('B07', D, "export const FREZA_V42_O = { lungimeLibera: 1_000, coada: 100 } as const;", "export const FREZA_V42_O = { lungimeLibera: 1_000, coada: 1_000 } as const;", 'd',
  'oracolul: marginea cozii cât a lungimii')
o('F01', F, "  if (f.lungimeLibera !== undefined) pune('lungimeLibera', interval(f.lungimeLibera, MARGINI_FREZA.lungimeLibera));\n", '', 'u',
  'biblioteca nu judecă lungimea liberă')
o('F02', F, "  coada: PLAFON.diametruScula,\n  taisuri: 12,", "  coada: PLAFON.adancimeOperatie,\n  taisuri: 12,", 'u', 'coada cu marginea lungimii')
o('F03', F, "    ...(c.coada !== undefined ? { coada: c.coada } : {}),\n    numar: c.numar,", "    numar: c.numar,", 'u', 'punerea înapoi pierde coada')
# F04 (o lungime liberă ca text trece de forma frezei): practic echivalentă, scoasă: judecata bibliotecii (`problemeFreza`, prin
# `interval`) refuză oricum un câmp care nu e număr finit, deci forma e doar a doua pază, ca la `tais`.
o('F05', A, "    ...(f.coada !== undefined && Number.isFinite(f.coada) ? { coada: f.coada } : {}),\n", '', 'u', 'copia în proiect pierde coada')
o('F06', I, "      lungimeLibera: nr('lungime_libera'), coada: nr('coada'),", "      lungimeLibera: nr('coada'), coada: nr('lungime_libera'),", 'u',
  'CSV-ul încurcă coloanele')
o('F07', V, "  if (origine.lungimeLibera === undefined) delete c['lungimeLibera'];\n", '', 'u',
  'altă freză fără lungime liberă o lasă pe a celei de dinainte')
o('F08', V, "    const { biblioteca: _b, regim: _r, tais: _t, lungimeLibera: _l, coada: _c, ...fara } = x;\n    void _b; void _r; void _t; void _l; void _c;",
  "    const { biblioteca: _b, regim: _r, tais: _t, ...fara } = x;\n    void _b; void _r; void _t;", 'u', '„Scrisă de mână” păstrează prinderea frezei din bibliotecă')
o('F09', R, "  pune('coada', o?.coada ?? null, r.coada ?? null);\n", '', 'u', 'nota bibliotecii nu vede coada schimbată')
o('F10', R, "    ...(o.lungimeLibera !== undefined ? { lungimeLibera: o.lungimeLibera } : {}), ...(o.coada !== undefined ? { coada: o.coada } : {}),\n    pas: citesteNumar(p.pas),",
  "    pas: citesteNumar(p.pas),", 'u', 'copia de pus înapoi pierde prinderea')
o('F11', E, "    ...(s.lungimeLibera !== undefined ? { lungimeLibera: s.lungimeLibera } : {}),\n", '', 'e2e',
  'originea citită din document pierde lungimea liberă (nota ar spune „s-a schimbat”)')
o('F12', U, "    if (f.coada !== undefined) geometria.push(['coada', t('freze.coada'), `${nr(f.coada)} ${mm}`]);\n", '', 'e2e', 'fișa nu arată coada')

SETURI = {
    'd': ['test/unit/document.v42.oracol.test.ts', 'test/unit/document.oracol.test.ts'],
    'u': ['test/unit/freza.prindere.test.ts', 'test/unit/exportFreze.test.ts', 'test/unit/exportFreze.nota.test.ts', 'test/unit/exportFreze.inapoi.test.ts',
          'test/unit/frezeFisier.test.ts'],
}
E2E = ['test/e2e/freze.prindere.spec.ts', 'test/e2e/exportFrezeNota.spec.ts']
