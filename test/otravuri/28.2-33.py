# Lista de otrăvuri a feliei 28.2↑-33: reparațiile recenziei lui -15…-5 (numele câmpurilor barei de context și al lacătului,
# din catalog; `data-context` doar al registrului; fereastra extensiei sub bara de meniuri; motivul timpului lipsă, al nostru;
# „aceeași valoare” față de ce arată câmpul).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


CL = 'src/ui/clasic.css'
B = 'src/app/BaraMeniuri.tsx'
C = 'src/app/contextClasic.ts'
X = 'src/ui/actiuniExportCalcul.ts'
M = 'src/i18n/traseu.ro.ts'
SETURI = {
  'catalog': ['test/unit/utilizare.catalog.test.ts'],
  'context': ['test/unit/contextClasic.test.ts'],
  'trasee': ['test/unit/traseeFila.test.ts'],
}
E2E = ['test/e2e/clasic.extensie.spec.ts', 'test/e2e/clasic.context.spec.ts']

o('U01', B, '<input data-camp="context-latime" {...camp} />', '<input data-context="latime" {...camp} />', 'catalog',
  'lățimea înapoi pe `data-context`: clicul ei nu mai pleacă în utilizare')
o('U02', B, '<input data-camp="context-rotire" {...camp} />', '<input {...camp} />', 'catalog', '„Rotește cu” fără nume')
o('U03', B, ' data-buton="context-lacat"', '', 'catalog', 'lacătul fără nume')
o('U04', C, "  if (v === aratata(vechi)) return { ok: false, motiv: 'context.nimic' };\n", '', 'context',
  '„aceeași valoare” judecată din nou la 1e-9: 100,004 arătat „100”, scris „100”, scalează')
o('U05', C, 'Math.round(x * 100) / 100', 'Math.round(x * 1000) / 1000', 'context', 'altă rotunjire decât a câmpului')
o('U06', X, "motiv: t('traseu.timp.cazut') };", "motiv: '' };", 'trasee', 'timpul lipsă fără motiv')
o('U07', M, "estimarea s-a oprit înainte de capăt", "Failed to fetch", 'trasee', 'motivul în engleză, ca textul excepției')
o('E01', CL, ':is(.fereastra-masina, .fereastra-imprimanta, .fereastra-extensie) {', ':is(.fereastra-masina, .fereastra-imprimanta) {',
  'e2e', 'fereastra extensiei acoperă din nou bara de meniuri')
o('E02', B, ': <input data-camp="context-rotire" {...camp} />}', ': <input data-camp="context-latime" {...camp} />}', 'e2e',
  'rotirea poartă numele lățimii: proba găsește două câmpuri cu același nume')
