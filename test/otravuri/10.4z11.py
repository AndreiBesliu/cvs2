# Lista de otrăvuri a feliei 10.4↑z-11 (ADR 0333 §1, „Cifra vie”): valoarea cotei între primul și al doilea punct.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


COTE = 'src/app/Cote.tsx'

o('V01', COTE, "      : fel === 'orizontala' ? scrieCifra(dx, format)", "      : fel === 'orizontala' ? scrieCifra(dy, format)", 'e2e',
  'orizontala spune Δy')
o('V02', COTE, "fel === 'verticala' ? scrieCifra(dy, format)", "fel === 'verticala' ? scrieCifra(dx, format)", 'e2e',
  'verticala spune Δx')
o('V03', COTE, "        : fel === 'aliniata' ? scrieCifra(Math.hypot(dx, dy), format)", "        : fel === 'aliniata' ? scrieCifra(dx + dy, format)", 'e2e',
  'aliniata adună Δx și Δy')
o('V04', COTE, "const vie = !a || puse.fix !== null || puse.capete.length !== 1 ? null", "const vie = !a || puse.fix !== null ? null", 'e2e',
  'cifra rămâne și după al doilea punct')
o('V05', COTE, "const dx = a ? Math.abs(cursor.p.x - a.p.x) : 0", "const dx = a ? cursor.p.x - a.p.x : 0", 'e2e',
  'Δx cu semn: spre stânga, cifra negativă')
o('V06', COTE, "          {vie ? (", "          {false ? (", 'e2e',
  'cifra nu se desenează deloc')
o('V07', COTE, "          : fel === 'automata' ? `${t('editare.cote.masura.dx'", "          : fel === 'nimic' ? `${t('editare.cote.masura.dx'", 'e2e',
  'la Automată, nicio cifră')

E2E = ['test/e2e/cote.elastic.spec.ts']
