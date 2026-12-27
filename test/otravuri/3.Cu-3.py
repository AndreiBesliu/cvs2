# Lista de otrăvuri a feliei 3.Cu-3 („Trimite la imprimantă” din lista de printat a lui Easy 3Draw și „Din Easy 3Draw…” din
# fereastra Imprimanta; ADR 0342, răspunsurile 3B și 4), 30.11.2026, alese de autor. Unitare: evenimentul paletei, același în
# trei locuri (`extensii.descoperire.test.ts`), permisiunile pachetului (`trenulet.test.ts`), controalele numite în manual
# (`manual.test.ts`). E2E: `trenulet.imprimanta.spec.ts` (Easy 3Draw construit din surse: din listă; cu el deschis, cu lista
# goală, închis, neinstalat) și cazul cu imprimanta legată din `imprimanta.spec.ts`. Plus un martor. Se rulează cu
# `scripts/otravuri.py` (docs/otravuri.md), după commit; pachetul îl construiesc spec-urile din surse, dar cvs2 cere build.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


L = 'shared/cadruExtensie.ts'
C = 'src/extensii/cadru.ts'
X = 'src/extensii/Extensii.tsx'
D = 'src/extensii/descoperire.ts'
Q = 'src/app/cerereEasy3Draw.ts'
P = 'src/app/PanouImprimanta.tsx'
A = 'extensii/trenulet/sursa/planificator/atelier.ts'
G = 'extensii/trenulet/sursa/planificator/app.ts'
N = 'extensii/trenulet/intrare.ts'
J = 'extensii/trenulet/extensie.json'

o('M00', Q, "export const ID_EASY3DRAW = 'trenulet';", "export const ID_EASY3DRAW = 'trenulet' ;", 'unit', 'martorul: un spațiu (trebuie să scape)')
o('U01', Q, "const EVENIMENT_EXTENSII = 'cncvs2-extensii';", "const EVENIMENT_EXTENSII = 'cncvs2-imprimanta';", 'unit',
  'fereastra Imprimanta vorbește pe alt eveniment decât gazda')
o('U02', J, '"permisiuni": ["stocare", "descarcari", "masina", "cont", "forme", "imprimanta"]',
  '"permisiuni": ["stocare", "descarcari", "masina", "cont", "forme"]', 'unit', 'Easy 3Draw fără permisiunea `imprimanta`')
o('U03', P, '<button type="button" data-imprimanta="din-e3d" onClick={cereDinEasy3Draw}>', '<button type="button" onClick={cereDinEasy3Draw}>', 'e2e',
  'butonul fără numele lui (celălalt buton îl păstrează: doar probele din browser îl prind)')
o('E01', L, "laCerere(f) { laImprimanta.add(f); return () => { laImprimanta.delete(f); }; },", "laCerere(f) { return () => { laImprimanta.delete(f); }; },",
  'e2e', 'încărcătorul nu ține cine răspunde la cerere')
o('E02', L, "if (Array.isArray(r) && r.length) { piese = r; break; }", "if (Array.isArray(r) && r.length > 1) { piese = r; break; }", 'e2e',
  'o singură piesă luată drept listă goală')
# E03, mutată în 3.Bu-6: o extensie oprită între timp nu se mai arată.
# E03, mutată în 3.Bu-9: fereastra extensiei, fără piese, se arată prin poartă (`arataExtensia`).
o('E03', C, "arataExtensia: () => { laEveniment({ tip: 'imprimanta-gol' }); },", 'arataExtensia: () => {},', 'e2e', 'cu lista goală, extensia nu se arată')
o('E04', X, "      if (deschisa?.id === x.id && stare.fel === 'pornit' && pornit.current) { pornit.current.cereImprimanta(); return; }\n", '', 'e2e',
  'extensia deschisă e redeschisă, nu întrebată')
o('E05', X, "          if (cerutaImprimanta.current === deschisa.id) { cerutaImprimanta.current = null; pornit.current?.cereImprimanta(); }\n", '', 'e2e',
  'extensia pornită de buton nu mai e întrebată')
o('E06', X, "    lipsa: (id) => { setMeniu(null); gest.ceruta(); deschideBiblioteca(id, false); },", "    lipsa: (id) => { setMeniu(null); gest.ceruta(); deschideBiblioteca(id, true); },", 'e2e',
  'pagina din bibliotecă spune „un link îți propune”')
o('E07', D, "      if (d.imprimanta === true && d.deschide !== undefined) {", "      if (false) {", 'e2e', 'gazda ignoră cererea imprimantei (doar deschide)')
o('E08', P, '<button type="button" data-imprimanta="din-e3d" disabled={trimitere} onClick={cereDinEasy3Draw}>',
  '<button type="button" data-imprimanta="din-e3d" disabled={trimitere}>', 'e2e', 'butonul de lângă fișiere nu face nimic')
o('E09', A, '    $("#at-la-imprimanta").hidden = !(window.cvs2 && window.cvs2.imprimanta);\n', '', 'e2e', '„Trimite la imprimantă” ascuns și în cvs2')
o('E10', A, '    $<HTMLButtonElement>("#at-la-imprimanta").disabled = !toate.length;\n', '', 'e2e', 'butonul oprit și cu lista plină')
o('E11', A, 'for (const q of p) piese.push({ nume: (p.length > 1 ? q.titlu : x.nume).slice(0, 80), bucati: x.bucati, date: Lego.cvd(q.tri) });',
  'for (const q of p) piese.push({ nume: (p.length > 1 ? q.titlu : x.nume).slice(0, 80), bucati: 1, date: Lego.cvd(q.tri) });', 'e2e',
  'bucățile rândului pierdute')
o('E12', A, 'requestAnimationFrame(() => { const el = document.getElementById("at-sectiune-lista"); if (el) el.scrollIntoView({ block: "start" }); });',
  'const el = document.getElementById("at-sectiune-lista"); if (el) el.scrollIntoView({ block: "start" });', 'e2e',
  'lista derulată pe loc, cât cadrul e ascuns (nu se așază)')
o('E13', G, '    if (!piese.length) { alegeMod("3d"); if (window.Atelier3D) Atelier3D.arataLista(); }\n', '', 'e2e',
  'cu lista goală, Easy 3Draw nu arată lista de printat')
o('E14', N, "        (typeof host.imprimanta.laCerere === 'function' ? host.imprimanta.laCerere(f) : () => {}),", '        (() => {}),', 'e2e',
  'intrarea nu leagă cererea de gazdă')

SETURI = {
    'unit': ['test/unit/extensii.descoperire.test.ts', 'test/unit/trenulet.test.ts', 'test/unit/manual.test.ts'],
    'e2e': [],
}
E2E = ['test/e2e/trenulet.imprimanta.spec.ts', 'test/e2e/imprimanta.spec.ts:1610']
for x in O:
    assert x['vechi'] != x['nou'], x['id']
