# Lista de otrăvuri a feliei 28.1↑e (zoomul pe planșă, Lipire și Grilă cu nume, gesturile cu două degete; ADR 0250, ideile
# turei a zecea, tabla „Navigarea” a schițelor), 05.12.2026, alese de autor: zoomul cu un pas și ciupirea, pe hârtie (scara,
# punctul de sub centru, marginile, distanța zero), zona `panza` și grupurile ei în Atelier, „Arată toată foaia” mutat de jos,
# acțiunile noi în registru și în manual; în aplicație, pasul și centrul zoomului, gestul cu două degete (dispecerul, anularea
# primului deget), Lipire și Grilă cu numele pe planșă (o singură dată pe pagină), mărimile de 64 × 56 și 56 px, rândul
# zoomului pe telefon, cutia care lasă atingerile să treacă spre pânză.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


GE = 'src/canvas/gesturi.ts'
DD = 'src/canvas/douaDegete.ts'
PZ = 'src/canvas/Panza.tsx'
AR = 'src/ui/aranjament.ts'
AT = 'src/ui/aranjamentAtelier.ts'
AV = 'src/ui/actiuniVedere.ts'
MR = 'docs/manual/ro.md'
ME = 'docs/manual/en.md'
AP = 'src/app/App.tsx'
ED = 'src/app/Editare.tsx'
CS = 'src/ui/atelier.css'
ST = 'src/app/stil.css'
CO = 'src/app/Cote.tsx'

# Zoomul și ciupirea, pe hârtie (unitare).
o('U01', GE, 'export const PAS_ZOOM = 1.25;', 'export const PAS_ZOOM = 1.5;', 'zoom', 'pasul butoanelor nu e 25 %')
o('U02', GE, 'Math.min(SCARA_MAXIMA, Math.max(SCARA_MINIMA, s))', 's', 'zoom', 'zoomul trece de marginile scării')
o('U03', GE, 'ty: sy + p.y * scara', 'ty: sy - p.y * scara', 'zoom', 'punctul de sub centru fuge pe verticală (Y în sus al foii uitat)')
o('U04', DD, 'inMargini((v0.scara * d1) / d0)', 'inMargini((v0.scara * d0) / d1)', 'zoom', 'degetele depărtate micșorează')
o('U05', DD, 'return cuPunctul(scara, p, (a1.x + b1.x) / 2, (a1.y + b1.y) / 2);', 'return cuPunctul(scara, p, a1.x, a1.y);', 'zoom',
  'planșa urmează un singur deget, nu mijlocul lor')
o('U06', DD, 'const scara = d0 > 0 ? inMargini((v0.scara * d1) / d0) : v0.scara;', 'const scara = inMargini((v0.scara * d1) / d0);', 'zoom',
  'degetele pornite din același punct împart la zero')
# Mutată din e2e pe 05.12: în aplicație, un gest al primului deget rămas agățat iese la iveală abia la mișcarea următoare a
# mausului (scăpase în `atelier.zoom.spec.ts`); proba unitară a modulului o prinde direct.
o('U07', DD, '      anulate.add(c);\n      el.dispatchEvent(c);\n', '', 'zoom',
  'gestul primului deget (cadrul, mutarea, desenul) rămâne agățat după cele două degete')
o('U08', DD, "e.pointerType === 'touch' && !anulate.has(e)", "e.pointerType === 'touch'", 'zoom',
  'pointercancel-ul trimis primului deget e luat drept un deget ridicat: gestul se oprește din prima')
# Datele aranjamentului, registrul și manualul (unitare).
o('A01', AT, "      { id: 'zoom', intrari: [{ actiune: 'vedere.mareste' }, { actiune: 'vedere.micsoreaza' }, { actiune: 'vedere.potriveste', aspect: 'principal' }] },\n",
  '', 'aranjament', 'Atelierul pierde zoomul de pe planșă (și „Arată toată foaia”)')
# 3.Bs (23.12): mutată pe codul de azi (0b6ae76cf: grupul Lipire / Grilă de pe planșă are `ocolit: true`, ocolit de foaia
# potrivită).
o('A02', AT, "      { id: 'ajutoare', intrari: [{ control: 'ajutoare' }], ocolit: true },\n", '', 'aranjament', 'Lipire și Grilă nu mai au loc pe planșă')
o('A03', AT, "ARANJAMENT_MODERN.zone.jos.map((g) => ({ ...g, intrari: g.intrari.filter((x) => !('actiune' in x && x.actiune === 'vedere.potriveste')) }))",
  'ARANJAMENT_MODERN.zone.jos', 'aranjament', '„Arată toată foaia” de două ori pe pagină (jos și pe planșă)')
o('A04', AR, "export const ZONE = ['meniu', 'sus', 'unelte', 'selectie', 'jos', 'panza'] as const;",
  "export const ZONE = ['meniu', 'sus', 'unelte', 'selectie', 'jos'] as const;", 'aranjament', 'zona de pe planșă nu e verificată')
o('A05', AV, "'salveaza-fisier', 'mareste', 'micsoreaza',", "'salveaza-fisier', 'mareste',", 'aranjament', 'Micșorează nu e în registru')
o('M01', MR, '%% acopera: vedere.potriveste, vedere.mareste, vedere.micsoreaza,', '%% acopera: vedere.potriveste, vedere.mareste,', 'manual',
  'Micșorează nu e în manual (română)')
o('M02', ME, '%% acopera: vedere.potriveste, vedere.mareste, vedere.micsoreaza,', '%% acopera: vedere.potriveste, vedere.micsoreaza,', 'manual',
  'Mărește nu e în manual (engleză)')
# În aplicație (e2e, `atelier.zoom.spec.ts`).
o('E01', AP, 'mareste: () => { setZoomCerut((z) => ({ n: z.n + 1, factor: PAS_ZOOM })); },', 'mareste: () => { setZoomCerut((z) => ({ n: z.n + 1, factor: 1 })); },',
  'e2e', 'Mărește nu mărește')
o('E02', PZ, 'const sx = z ? z.x + z.w / 2 : marime.latime / 2, sy = z ? z.y + z.h / 2 : marime.inaltime / 2;',
  'const sx = marime.latime / 2, sy = marime.inaltime / 2;', 'e2e', 'zoomul în jurul pânzei întregi, nu al zonei libere (foaia fuge sub panouri)')
o('E03', PZ, "const perechi = [['pointerdown', jos], ['pointermove', misca], ['pointerup', sus], ['pointercancel', sus]] as const;",
  "const perechi = [['pointermove', misca], ['pointerup', sus], ['pointercancel', sus]] as const;", 'e2e', 'două degete nu fac nimic')
o('E05', ED, "              {locAjutoare ? <span className=\"nume-ajutor\" aria-hidden=\"true\">{t('editare.lipire')}</span> : null}\n", '', 'e2e',
  'Lipire fără nume pe planșă')
o('E06', ED, '            {locAjutoare ? null : ajutoare}\n', '            {ajutoare}\n', 'e2e', 'Lipire și Grilă de două ori: și în coloana uneltelor')
o('E07', CS, "  min-width: 64px;\n  min-height: 56px;\n  justify-content: center;", "  min-width: 44px;\n  min-height: 44px;\n  justify-content: center;", 'e2e',
  '+ și − mai mici decât ținta de 64 × 56 px a Atelierului')
o('E08', CS, "  :root .aplicatie[data-aranjament='atelier'] .pe-panza > [data-grup='zoom'] {\n    flex-direction: row;\n  }\n", '', 'e2e',
  'pe telefon, zoomul pe coloană')
# Întărită pe 05.12: doar `position: static` lăsa eticheta tăiată la 1 px (scăpase).
o('E09', CS, "  :root .aplicatie[data-aranjament='atelier'] .pe-panza > [data-grup='zoom'] button.principal > .eticheta {\n    position: absolute;\n    width: 1px;\n    height: 1px;\n    overflow: hidden;\n    clip-path: inset(50%);",
  "  :root .aplicatie[data-aranjament='atelier'] .pe-panza > [data-grup='zoom'] button.principal > .eticheta {\n    position: static;\n    white-space: nowrap;", 'e2e',
  'pe telefon, „Arată toată foaia” cu numele: rândul trece de planșă la 320 px')
# E10 de dinainte (fără `pointer-events: none` pe `.pe-panza`) era echivalentă: `.aplicatie` îl are deja, moștenit. Aici, cealaltă
# jumătate a regulii: butoanele de pe planșă își iau înapoi clicurile.
o('E10', ST, ".pe-panza button,\n.pe-panza input {\n  pointer-events: auto;\n", ".pe-panza button,\n.pe-panza input {\n", 'e2e',
  'butoanele de pe planșă nu primesc clicurile: + și Lipire nu fac nimic')
# După recenzia 47508029922: Cote ascultă `pointercancel`, ca un capăt tras de primul deget să se lase.
o('E11', CO, "    window.addEventListener('pointercancel', anuleaza, true);\n", '', 'e2e',
  'unealta Cote: un capăt tras de primul deget rămâne desenat după gestul cu două degete')

# După recenzia 47515899312: cutia de pe planșă stă în stratul pânzei, sub meniul de clic dreapta și sub bara selecției;
# vederea 3D o ascunde.
o('E12', ST, ".pe-panza {\n  position: absolute;\n  z-index: 1;", ".pe-panza {\n  position: absolute;\n  z-index: 20;", 'e2e',
  'butoanele de pe planșă stau peste meniul de clic dreapta și peste bara selecției')
o('E13', ST, ".lucru:has(> .panza-cutie .vedere-3d) > .pe-panza {\n  display: none;\n}\n", '', 'e2e',
  'zoomul și Lipire rămân peste vederea 3D, lucrând pe planșa 2D ascunsă')
o('E14', AP, 'const nou = { left: z.left - p.left, top: z.top - p.top, width: z.width, height: z.height };',
  'const nou = { left: z.left - p.left, top: 0, width: z.width, height: z.height };', 'e2e',
  'cutia de pe planșă nu stă pe zona liberă: Lipire și Grilă urcă sub bare')

SETURI = {
    'zoom': ['test/unit/gesturi.test.ts'],
    'aranjament': ['test/unit/aranjament.test.ts', 'test/unit/aranjamentAtelier.test.ts'],
    'manual': ['test/unit/manual.test.ts'],
}
E2E = ['test/e2e/atelier.zoom.spec.ts']
