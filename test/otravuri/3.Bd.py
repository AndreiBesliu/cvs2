# Lista de otrăvuri a feliei 3.Bd (proba „sfatul peste extensie” din `import.spec.ts`, după completul roșu de pe `main` din
# 30.11.2026), alese de autor. Felia e doar a probei (așteaptă bara întreagă, cu modulul editării întârziat anume), deci
# otrăvurile cer că proba reparată prinde încă ce păzea: bara urcă peste extensie cât sfatul unui buton e la vedere, iar
# sfatul importului are numele întreg. Controlul probei înseși (fără așteptare, paza „bara măsurată are uneltele” cade) e
# scris în fișa feliei: o otravă nu poate schimba proba.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


CSS = 'src/app/stil.css'
APP = 'src/app/App.tsx'

o('S01', CSS, ".insula.bara:has(:hover > .sfat, :focus-visible > .sfat, .panou-retea) {\n  z-index: 3;",
  ".insula.bara:has(:hover > .sfat, :focus-visible > .sfat, .panou-retea) {\n  z-index: 1;", 'e2e',
  'bara nu mai urcă peste extensie: sfatul rămâne sub ea')
o('S02', CSS, ".insula.bara:has(:hover > .sfat, :focus-visible > .sfat, .panou-retea) {",
  ".insula.bara:has(:focus-visible > .sfat, .panou-retea) {", 'e2e',
  'bara urcă doar la focus, nu și cu mausul pe buton')
o('S03', APP, "<span className=\"sfat\" aria-hidden=\"true\">{sfat}{s.ok ? k && <kbd>{k}</kbd> : `: ${t(s.motiv)}`}</span>",
  "<span className=\"sfat\" aria-hidden=\"true\">{s.ok ? k && <kbd>{k}</kbd> : `: ${t(s.motiv)}`}</span>", 'e2e',
  'sfatul unui buton al barei își pierde numele acțiunii')

SETURI = {}
E2E = ['test/e2e/import.spec.ts']
