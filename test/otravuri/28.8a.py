# Lista de otrăvuri a feliei 28.8↑a (fereastra exportului pe listă și fișă, ADR 0290), 23.11.2026, alese de autor: grupurile
# fiecărui fel de operație și grupul fiecărui câmp (`exportGrupuri.ts`), apoi fereastra: lista care aduce fișa sus și o
# urmărește la derulare, explicația câmpului activ, trecerile egale, greșelile în grupul câmpului (cu punctul din listă și
# „du-mă acolo”), ce nu se aplică (despărțirea pe contururi închise), eroarea exportului jos și Rezultatul adus o singură dată.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă a ramurii, după commit; cele „e2e” cer build-ul.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


GR = 'src/ui/exportGrupuri.ts'
DLG = 'src/ui/DialogExport.tsx'
FO = 'src/ui/FisaOperatie.tsx'

# ---- Grupurile (pe hârtie) ----
# G01 reorientată la 28.9↑f-8 (22.12): profilul are acum capetele canelurii și încrucișările (16.B↑b, 16.B↑c)
o('G01', GR, "    return f.deschis ? [...comune, ...(f.capete === true ? ['capete' as const] : []), ...inc] : [...comune, ...inc, 'rampa', 'intrari', 'colturi', 'urechi'];", "    return [...comune, ...inc, 'rampa', 'intrari', 'colturi', 'urechi'];", 'grupuri', 'pe o cale deschisă apar rampa, intrările, colțurile și urechile')
o('G02', GR, "  if (f.tip === 'gaurire') return [...comune, 'gaurire'];", "  if (f.tip === 'gaurire') return comune;", 'grupuri',
  'găurirea fără grupul ei')
o('G03', GR, "...(f.inele ? ['coborare' as const] : [])", "'coborare' as const", 'grupuri',
  'buzunarul pe linii paralele cu grupul coborârii')
o('G04', GR, "...(f.incrustatie && f.banda ? ['banda' as const] : [])", "...(f.banda ? ['banda' as const] : [])", 'grupuri',
  'banda fără incrustație')
o('G05', GR, "  'inc-treapta': ['treapta'], 'inc-treapta-adancime': ['treapta'], 'inc-treapta-latime': ['treapta'],",
  "  'inc-treapta': ['treapta'], 'inc-treapta-adancime': ['treapta'],", 'grupuri', 'un câmp al ferestrei fără grup')
o('G06', GR, "  scula: 'freza', vcarve: 'freza',", "  scula: 'freza', vcarve: 'taietura',", 'grupuri',
  '„V-carve-ul cere o freză în V” spus la tăietură, departe de câmpul de reparat')
o('G07', GR, "if (!v[k] && !out.includes(g)) out.push(g);", "if (!v[k]) out.push(g);", 'grupuri', 'grupurile greșite repetate')
o('G08', GR, "Array<[keyof VerdictRand, GrupExport]>).filter(([k]) => !v[k]);", "Array<[keyof VerdictRand, GrupExport]>).filter(([k]) => v[k]);",
  'grupuri', 'verdictele bune luate drept greșite')

# ---- Fereastra (e2e) ----
o('E01', DLG, '    p.scrollTop += f.getBoundingClientRect().top - p.getBoundingClientRect().top;\n', '', 'e2e',
  'clicul din listă nu aduce fișa sus')
o('E02', DLG, '    if (gasit !== null && gasit !== curent) setCurent(gasit);', '    if (false) setCurent(gasit);', 'e2e',
  'derularea nu mută marcajul din listă')
# Din 28.8↑b, explicația ține și câmpul activ (pentru cota din desen): rândul de mai jos e al ei.
o('E03', DLG, "    if (activ?.loc !== loc || activ.text !== text || activ.camp !== numeCamp) setActiv({ loc, text, camp: numeCamp });",
  "    if (false) setActiv({ loc, text, camp: numeCamp });", 'e2e', 'explicația câmpului activ nu apare')
# E04 reorientată la 28.9↑f-8 (22.12): un verdict poate avea mai multe motive (o listă), puse pe rând
o('E04', DLG, "      for (const x of typeof m === 'string' ? [m] : m) pune(x, k === 'rest' && p.tip === 'vcarve' ? 'fund' : g);", '      void [m, g];', 'e2e', 'greșelile nu se spun în grupul câmpului')
# E05 reorientată la 28.9↑f-8 (22.12): prima greșeală are acum și numele fișierului și Z-ul sigur (28.8↑n, 28.8↑p)
# 28.9↑s-3 (02.01): mutată pe codul de azi (proba în aer duce și ea la „Mașina și fișierul”).
o('E05', DLG, "  const primaGresita: string | null = !supracursaBuna ? 'foaia' : !numeBun || !aerBun || !probaBuna ? 'masina' : ordine.find((k) => greseliRand(k).length > 0) ?? null;", '  const primaGresita: string | null = null;', 'e2e', 'fără „du-mă acolo”')
o('E06', DLG, "data-gresit={gresit ? '' : undefined}", 'data-gresit={undefined}', 'e2e', 'fără punctul roșu în listă')
# Din 28.8↑b, trecerile se socotesc o dată, pentru fereastră și pentru desen (`exportDeseneCalcul.ts`).
o('E07', 'src/cam/treceri.ts', '  const n = Math.max(1, Math.ceil(adancime / pas - 1e-9));', '  const n = Math.max(1, Math.floor(adancime / pas));', 'e2e',
  'trecerile numărate în jos (10 cu pasul 4: două treceri de 5, mai adânci decât pasul)')
o('E08', DLG, "    if (cuRezultat && !cuRezultatInainte.current) du('rezultatul');\n    cuRezultatInainte.current = cuRezultat;\n  }, [cuRezultat]);",
  "    if (stare?.ok) du('rezultatul');\n    cuRezultatInainte.current = cuRezultat;\n  }, [stare]);", 'e2e',
  'Rezultatul adus la fiecare schimbare a stării (și când sosește simularea)')
# E09 reorientată la 28.9↑f-8 (22.12): codul fișei unei operații s-a mutat în `FisaOperatie.tsx` (28.8↑f-3), cu 12 spații mai puțin
o('E09', FO, '        {/* Despărțirea foii (ADR 0037 §8): doar pe un rând cu căi deschise; o marchează omul, aplicația n-o ghicește. */}\n        {deschis && (', '        {/* Despărțirea foii (ADR 0037 §8): doar pe un rând cu căi deschise; o marchează omul, aplicația n-o ghicește. */}\n        {true && (', 'e2e', 'despărțirea apare și pe contururi închise')
# E10 reorientată la 28.9↑f-8 (22.12): refuzul are acum „Du-mă la …” (28.8↑j) și lasă locul coliziunilor (21.A↑c-1)
o('E10', DLG, '          {stare && !stare.ok && !cere && !coliziuni && ((m) => (', '          {false && stare && !stare.ok && !cere && !coliziuni && ((m) => (', 'e2e', 'refuzul exportului nu se mai spune')

SETURI = {
    'grupuri': ['test/unit/export.grupuri.test.ts'],
}
# `export.greseli.spec.ts`, adăugat la 28.9↑f-8 (22.12): de la 28.8↑h, un cerc care nu se găurește oprește Exportă înainte de
# clic, deci `gaurire.spec.ts` nu mai ajunge la un refuz al calculului; E10 o prinde refuzul regiunii păstrate de acolo.
E2E = ['test/e2e/export.fisa.spec.ts', 'test/e2e/otravuri-23c.spec.ts', 'test/e2e/gaurire.spec.ts', 'test/e2e/supracursa.spec.ts',
       'test/e2e/export.greseli.spec.ts']
