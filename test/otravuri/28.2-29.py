# Lista de otrăvuri a feliei 28.2↑-29: fila Trasee a docului din stânga al Clasicului (ordinea tăierii cu timpii, totalul,
# frezele, alegerea și „Animează”; starea filei ca a cipului traseului), plus filele pe un singur rând.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


T = 'src/app/traseeFila.ts'
R = 'src/app/straturiRol.ts'
E = 'src/app/Editare.tsx'
B = 'src/app/BaraMeniuri.tsx'
C = 'src/app/baraMeniuri.css'
SETURI = {
  'fila': ['test/unit/traseeFila.test.ts'],
}
E2E = ['test/e2e/clasic.trasee.spec.ts']

o('U01', T, "if (t.stare === 'refuz' && t.rev === rev)", "if (t.stare === 'refuz')", 'fila',
  'refuzul unui document de dinainte se arată ca al celui de acum')
o('U02', T, "t.rev === rev && timp && timp.program === t.program", "timp", 'fila',
  'timpul unui program vechi trece drept al traseului la zi')
o('U03', T, "if (!t?.arata) return { stare: 'ascuns' };", "if (!t) return { stare: 'ascuns' };", 'fila',
  'traseul ascuns nu mai e „ascuns” în filă')
o('U04', T, "    if (!piesa || !op) return [];\n", "    if (!piesa) return [];\n", 'fila',
  'o operație care nu mai e în document rămâne rând (cu felul căzut pe „fara”)')
o('U05', T, "const inst = foaie?.instante.find((i) => i.piesa === piesa.id);", "const inst = doc.foi.flatMap((f) => f.instante).find((i) => i.piesa === piesa.id);", 'fila',
  'instanța rândului se caută pe toate foile, nu pe cea activă')
o('U06', T, "const nume = piesa.nume ?? (e ? descriere(e) : piesa.id);", "const nume = e ? descriere(e) : (piesa.nume ?? piesa.id);", 'fila',
  'numele dat de om nu mai câștigă peste formă')
o('U07', R, "return STRATURI[STRATURI.indexOf(o.tip === 'profil' ? o.latura : o.tip)] ?? 'fara';", "return STRATURI[STRATURI.indexOf(o.tip)] ?? 'fara';", 'fila',
  'felul unui profil nu mai ține de latura lui')
o('E01', E, "onActiune={(id) => { p.meniuri?.executa(id); }}", "onActiune={(id) => { ruleaza(id, {}); }}", 'e2e',
  'butoanele filei trec prin registrul documentului, care nu știe „Arată traseul” și „Animează”')
o('E02', E, "onAlege={(i) => { ruleaza('selectie.din-lista', { alese: () => [i] }); }}", "onAlege={() => undefined}", 'e2e',
  'clicul pe rând nu mai alege piesa')
o('E03', B, "{durata(traseu.r.total.secunde, lb)}", "{durata(traseu.r.peOperatie[0]?.secunde ?? 0, lb)}", 'e2e',
  'totalul e timpul primei operații, nu al jobului')
o('E04', B, "p.onActiune('trasee.animeaza');", "p.onActiune('vedere.traseu');", 'e2e',
  '„Animează” ascunde traseul în loc să-l anime')
o('E05', B, "p.onActiune('vedere.traseu'); }}>{t('clasic.trasee.arata')}", "p.onActiune('vedere.toate-foile'); }}>{t('clasic.trasee.arata')}", 'e2e',
  '„Arată traseul” din filă nu-l arată')
o('E06', B, "(file.indexOf(fila) + (e.key === 'ArrowRight' ? 1 : file.length - 1)) % file.length", "Math.min(file.length - 1, Math.max(0, file.indexOf(fila) + (e.key === 'ArrowRight' ? 1 : -1)))", 'e2e',
  'săgețile nu mai ocolesc filele (din Proiect, stânga nu duce pe Trasee)')
o('E07', C, ".panou[data-fila='trasee'] > .lista-vectori {", ".panou[data-fila='trasee-x'] > .lista-vectori {", 'e2e',
  'pe fila Trasee, arborele rămâne la vedere')
o('E08', C, "  padding: 0;\n  font: inherit;\n  font-size: 0.92em;\n", "  padding: 0 var(--sp-2);\n  font: inherit;\n", 'e2e',
  'filele trec pe două rânduri la 1024 px cu fontul lat')
o('E09', C, ".trasee-ordine th {\n  width: 100%;\n  max-width: 0;\n}", ".trasee-ordine th {\n  width: 100%;\n}", 'e2e',
  'un nume lung nu se mai taie: tabelul se lățește peste panou')
o('E10', B, "{traseu.r.peScula.map((f) => (", "{traseu.r.peScula.slice(1).map((f) => (", 'e2e',
  'frezele lipsesc din filă')
