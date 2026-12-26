# Lista de otrăvuri a feliei 28.8↑f-2 (Rezultatul pe grupuri, ADR 0290), 24.11.2026, alese de autor: ordinea grupurilor,
# avertismentele ascunse sau mutate, timpul și avertismentele din rândul listei, punctul lor, titlurile grupurilor.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă a ramurii, după commit; toate „e2e” (cer build-ul).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


DLG = 'src/ui/DialogExport.tsx'

o('E01', DLG, "{stare?.ok && (stare.avertismente.length > 0 || (undeTine.length > 0 && !doarCitire)) && (",
  "{stare?.ok && false && (", 'e2e', 'avertismentele nu se mai arată')
o('E02', DLG, "data-avertisment={stare?.ok && stare.avertismente.length > 0 ? '' : undefined}", 'data-avertisment={undefined}', 'e2e',
  'rândul Rezultatului fără punctul avertismentelor')
o('E03', DLG, "...(stare.rezumat.ok ? [durata(stare.rezumat.total.secunde, limba)] : []),", '', 'e2e', 'rândul Rezultatului fără timp')
o('E04', DLG, "[t('export.rezultat.meta.avertismente', { n: stare.avertismente.length })]", "[t('export.rezultat.meta.avertismente', { n: 1 })]",
  'e2e', 'rândul Rezultatului numără mereu un avertisment')
o('E05', DLG, "...(stare.avertismente.length > 0 ? [t(", "...(stare.avertismente.length >= 0 ? [t(", 'e2e',
  'rândul Rezultatului spune avertismente și când nu sunt')
# Mutată pe codul din 18.1↑c (25.11: argumentul `reliefuri`, ordinea cu finisările, bila); aceeași greșeală.
# E06 reorientată la 28.9↑f-8 (22.12): Rezultatul are și timpul pe foi (28.8↑q); otrava pune simularea înaintea ambelor
# 28.9↑g-2 (26.12): mutată pe codul de azi (nota simulării spune și foaia arătată când foaia activă e goală, M2).
o('E06', DLG, '                {stare?.ok && !stare.foi && <div className="dx-rez" data-rezultat="timp"><Rezumat r={stare.rezumat} operatii={operatii} limba={limba}\n                  alte={new Map(finisari.map((f) => [f.cheie, f.descriere]))} /></div>}\n                {/* Rezultatul pe foi (ADR 0291, 7a, felia 28.8↑q): timpul pe operații al fiecărei foi; a foii active, deschis. */}\n                {stare?.ok && stare.foi && (\n                  <div className="dx-rez" data-rezultat="timp">\n                    {stare.foi.foi.map((f, k) => f.rezumat && (\n                      <details key={f.nume} className="dx-rezumat-foaie" data-rezumat-foaie={k} open={f.activa === true}>\n                        <summary>{f.identice.length > 0 ? t(\'export.foi.identice\', { foaie: f.nume, n: f.identice.length + 1, alte: f.identice.join(\', \') }) : f.nume}\n                          {f.secunde !== null ? ` · ${durata(f.secunde, limba)}` : \'\'}</summary>\n                        <Rezumat r={f.rezumat} operatii={operatii} limba={limba} alte={new Map(finisari.map((x) => [x.cheie, x.descriere]))} foaie={k} />\n                      </details>\n                    ))}\n                  </div>\n                )}\n                {stare?.ok && (\n                  <div className="dx-rez" data-rezultat="simulare">\n                    {stare.foi && foaie !== undefined && (\n                      <p className="nota" data-nota="simulare-foaie">\n                        {/* Foaia activă goală (M2): simularea e a primei foi cu ceva de tăiat, prima din rezultatul pe foi. */}\n                        {activaGoala ? t(\'export.foi.simulare.prima\', { foaie: stare.foi.foi[0]?.nume ?? \'\' }) : t(\'export.foi.simulare\', { foaie })}\n                      </p>\n                    )}\n                    <PrevizualizareSimulare s={stare.simulare} limba={limba} />\n                  </div>\n                )}\n', '                {stare?.ok && (\n                  <div className="dx-rez" data-rezultat="simulare">\n                    {stare.foi && foaie !== undefined && (\n                      <p className="nota" data-nota="simulare-foaie">\n                        {/* Foaia activă goală (M2): simularea e a primei foi cu ceva de tăiat, prima din rezultatul pe foi. */}\n                        {activaGoala ? t(\'export.foi.simulare.prima\', { foaie: stare.foi.foi[0]?.nume ?? \'\' }) : t(\'export.foi.simulare\', { foaie })}\n                      </p>\n                    )}\n                    <PrevizualizareSimulare s={stare.simulare} limba={limba} />\n                  </div>\n                )}\n                {stare?.ok && !stare.foi && <div className="dx-rez" data-rezultat="timp"><Rezumat r={stare.rezumat} operatii={operatii} limba={limba}\n                  alte={new Map(finisari.map((f) => [f.cheie, f.descriere]))} /></div>}\n                {/* Rezultatul pe foi (ADR 0291, 7a, felia 28.8↑q): timpul pe operații al fiecărei foi; a foii active, deschis. */}\n                {stare?.ok && stare.foi && (\n                  <div className="dx-rez" data-rezultat="timp">\n                    {stare.foi.foi.map((f, k) => f.rezumat && (\n                      <details key={f.nume} className="dx-rezumat-foaie" data-rezumat-foaie={k} open={f.activa === true}>\n                        <summary>{f.identice.length > 0 ? t(\'export.foi.identice\', { foaie: f.nume, n: f.identice.length + 1, alte: f.identice.join(\', \') }) : f.nume}\n                          {f.secunde !== null ? ` · ${durata(f.secunde, limba)}` : \'\'}</summary>\n                        <Rezumat r={f.rezumat} operatii={operatii} limba={limba} alte={new Map(finisari.map((x) => [x.cheie, x.descriere]))} foaie={k} />\n                      </details>\n                    ))}\n                  </div>\n                )}\n', 'e2e', 'simularea înaintea timpului')
o('E07', DLG, "                  <h4>{t('export.rezultat.fisiere')}</h4>\n", '', 'e2e', 'fișierele fără titlul lor')

SETURI = {}
E2E = ['test/e2e/export.fisa.spec.ts']
