# Lista de otrăvuri a feliei 28.2↑-35: panoul unealtei Text în grila proprietăților din Clasic, pe grupuri (Textul, Forma
# literelor, Așezarea); în Insule, panoul plutitor de azi.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


T = 'src/app/PanouText.tsx'
P = 'src/app/PanouProprietati.tsx'
L = 'src/app/locClasic.ts'
C = 'src/app/grilaProprietati.css'
SETURI = {}
E2E = ['test/e2e/clasic.text.spec.ts']

o('E01', P, '<div id="loc-prop-text" className="loc-prop-nod" />', '', 'e2e', 'panoul nu pune locul textului: textul plutește și în Clasic')
o('E02', L, "const gasit = document.getElementById('loc-context') ? document.getElementById(id) : null;",
  "const gasit = document.getElementById(id);", 'e2e', 'textul intră în grilă și în Insule')
o('E03', T, '<h3>{t(\'editare.text.grupa.forma\')}</h3>{formaA}{formaB}</section>', '<h3>{t(\'editare.text.grupa.forma\')}</h3>{formaA}</section>',
  'e2e', 'mărimea, proporțiile și crenarea lipsesc din grupul Forma literelor')
o('E04', T, '<h3>{t(\'editare.text.grupa.asezarea\')}</h3>{asezareA}{asezareB}</section>',
  '<h3>{t(\'editare.text.grupa.asezarea\')}</h3>{asezareB}</section>', 'e2e', 'verticala și caseta lipsesc din grupul Așezarea')
o('E05', T, '<div className="prop-text-coada">{coada}</div>', '', 'e2e', 'în grilă lipsesc butoanele (Adaugă, Aplică) și mesajul')
o('E06', T, 'data-testid="panou-text" onKeyDown={laEscape}>', 'data-testid="panou-text">', 'e2e', 'Escape nu mai închide unealta din grilă')
o('E07', C, """  :root .aplicatie[data-aranjament='clasic'] .proprietati .prop-text .camp-retea {
    grid-template-columns: var(--coloana-eticheta) minmax(0, 1fr);
    gap: 0;
  }""", '', 'e2e', 'câmpurile nu stau pe coloana grilei')
o('E08', C, """    width: auto;
    overflow: visible;""", '', 'e2e', 'în grilă, panoul își păstrează lățimea plutitoare și iese din panou')
o('E09', C, """    padding: 3px var(--sp-2);
    border-right: 1px solid var(--l-margine);
    overflow-wrap: anywhere;
  }

  :root .aplicatie[data-aranjament='clasic'] .proprietati .prop-text .camp-retea > :not(:first-child)""", """    padding: 3px var(--sp-2);
    overflow-wrap: anywhere;
  }

  :root .aplicatie[data-aranjament='clasic'] .proprietati .prop-text .camp-retea > :not(:first-child)""", 'e2e',
  'fără linia dintre etichetă și valoare')
o('E10', T, '<section data-grup-text="textul"><h3>{t(\'editare.text.grupa.textul\')}</h3>', '<section data-grup-text="textul">', 'e2e',
  'grupul Textul fără titlu')
