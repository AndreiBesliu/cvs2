# Lista de otrăvuri a feliei 12.1↑f-3 (supracursa în fereastra exportului, ADR 0176), 18.11.2026, alese de autor: decupările
# dopurilor cu supracursa (dopul drept simplu, cel în trepte, banda dopului în V; lucrarea dopului primește supracursa), calculul
# exportului care o dă dopurilor, marginea ei, fereastra (câmpul, judecata lui, motivul, cererea de export, rezultatul vechi
# scos la o valoare nouă) și aplicația care o ține de la o fereastră la alta.
# Țintele din ADR 0176: o decupare care se oprește la placă, o supracursă pusă de două ori, punțile subțiate de supracursă
# (vârful măsurat de la adâncime), un câmp care primește 0 greșit sau 2,5, o supracursă care nu ajunge la export.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), din worktree-ul feliei (în afara Drive-ului), după commit, cu
# CNCVS2_E2E_RETEA=127.0.1 și configul local pe portul 4174 (`.tmp/pw.config.ts`).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


DOP = 'src/cam/dopDrept.ts'
DOPV = 'src/cam/dopV.ts'
JOB = 'src/cam/job.ts'
CALC = 'src/jobs/calculCam.ts'
MAX = 'src/cam/supracursaMaxima.ts'
DLG = 'src/ui/DialogExport.tsx'
CON = 'src/app/ExportConectat.tsx'
APP = 'src/app/App.tsx'
MAS = 'src/app/masinaMea.ts'

# ---- Dopurile ----
o('S01', DOP, 'const d = decupareCuPunti(t.idLume, exterioare, goluri, op, inc, m, grosime + supracursa);',
  'const d = decupareCuPunti(t.idLume, exterioare, goluri, op, inc, m, grosime);', 'dopuri',
  'dopul decupat simplu se oprește la placă, fără supracursă')
o('S02', DOP, 'const d = decupareCuPunti(t.idLume, exterioare, goluri, op, inc, m, grosime + supracursa);',
  'const d = decupareCuPunti(t.idLume, exterioare, goluri, op, inc, m, grosime + 2 * supracursa);', 'dopuri',
  'supracursa pusă de două ori la dopul decupat simplu')
o('S03', DOP, 'const d = decupareCuPunti(id, exterioare, goluri, op, inc, k.m, k.h + k.supracursa);',
  'const d = decupareCuPunti(id, exterioare, goluri, op, inc, k.m, k.h);', 'dopuri',
  'flanșa dopului în trepte decupată fără supracursă')
o('S04', DOP, 'flansa: treapta.flansa, supracursa });', 'flansa: treapta.flansa, supracursa: 0 });', 'dopuri',
  'dopul în trepte nu primește supracursa')
o('S05', DOP, '    const job = programDinDocument(sintetic, regim, supracursa);', '    const job = programDinDocument(sintetic, regim);', 'dopuri',
  'lucrarea dopului drept fără supracursă (refuză decuparea de sub placă)')
o('S06', DOPV, 'adancime: T + supracursa, pas: op.pas,', 'adancime: T, pas: op.pas,', 'dopuri',
  'decuparea benzii în V se oprește la placă')
o('S07', DOPV, '      const job = programDinDocument(sintetic, regim, supracursa);', '      const job = programDinDocument(sintetic, regim);', 'dopuri',
  'lucrarea decupării benzii fără supracursă (refuză decuparea de sub placă)')
o('S08', JOB, '      const varf = grosime - g;', '      const varf = t.adancime - g;', 'dopuri',
  'vârful punților măsurat de la adâncime: supracursa subțiază punțile')

# ---- Calculul exportului ----
# S09 și S10 reorientate la 12.1↑e (19.11): dopurile sunt acum în `dopurileFoii`, care primește supracursa exportului.
# 3.Bs (23.12): S09 și S10 mutate pe codul de azi (719ee7f08: `dopurileFoii` primește regimul exportului, nu `REGIM_IMPLICIT`)
o('S09', CALC, '  const inV = programeDopuri(doc, regim, supracursa);', '  const inV = programeDopuri(doc, regim);', 'dopuri',
  'dopurile în V nu primesc supracursa exportului')
o('S10', CALC, '  const drepte = programeDopuriDrepte(doc, regim, supracursa);', '  const drepte = programeDopuriDrepte(doc, regim);',
  'dopuri', 'dopurile drepte nu primesc supracursa exportului')

# ---- Marginea, fereastra, aplicația ----
o('S11', MAX, 'export const SUPRACURSA_MAXIMA = 2;', 'export const SUPRACURSA_MAXIMA = 3;', 'e2e', 'marginea câmpului (și a lucrării) 3 mm: 2,5 primit')
o('S12', DLG, '&& supracursaCitita >= 0 && supracursaCitita <= SUPRACURSA_MAXIMA;', '&& supracursaCitita > 0 && supracursaCitita <= SUPRACURSA_MAXIMA;',
  'e2e', '0 (implicitul) marcat greșit')
o('S13', DLG, '&& supracursaCitita >= 0 && supracursaCitita <= SUPRACURSA_MAXIMA;', '&& supracursaCitita >= 0;', 'e2e',
  'fără marginea de sus: 2,5 primit')
# 3.Bs (23.12): mutată pe codul de azi (bb82eea23 și următoarele: condiția lui Exportă e acum un singur rând, cu numele
# fișierului, Z-ul sigur, găurile și relieful după supracursă)
o('S14', DLG, '&& supracursaBuna && numeBun && aerBun', '&& numeBun && aerBun', 'e2e', 'Exportă pornit cu o supracursă greșită')
o('S15', DLG, "    ...(supracursaBuna ? [] : [t('motiv.supracursa-invalida',", "    ...(true ? [] : [t('motiv.supracursa-invalida',", 'e2e',
  'fără motivul supracursei greșite')
o('S16', DLG, 'data-camp="supracursa" aria-invalid={!supracursaBuna}', 'data-camp="supracursa" aria-invalid={false}', 'e2e',
  'câmpul greșit nemarcat')
o('S17', DLG, '              onChange={(e) => { schimbat(); onSupracursa(e.target.value); }} />',
  '              onChange={(e) => { onSupracursa(e.target.value); }} />', 'e2e', 'altă supracursă lasă rezultatul vechi al exportului')
# S18 reorientată la 12.1↑f-4 (18.11): cererea are acum și bifa tăieturilor cât foaia (ADR 0177), lângă supracursă.
o('S18', DLG, '...(cuSupracursa && supracursaCitita !== null ? { supracursa: supracursaCitita, ...(prinFoaie ? { prinFoaie: true } : {}) } : {}),',
  '...(false && supracursaCitita !== null ? { supracursa: supracursaCitita, ...(prinFoaie ? { prinFoaie: true } : {}) } : {}),', 'e2e',
  'supracursa nu ajunge la export')
o('S19', CON, '      supracursa={supracursa}\n', '      supracursa="0"\n', 'e2e', 'fereastra nu primește supracursa aplicației')
# 3.Bs (23.12): S20 și S21 mutate pe codul de azi (2fa7c4eae: supracursa a ieșit din `App.tsx` în „Mașina mea”: implicitul în
# `MASINA_IMPLICITA`, starea și schimbarea în `ExportConectat.tsx`)
o('S20', MAS, "supracursa: '0', prinFoaie: true,", "supracursa: '', prinFoaie: true,", 'e2e',
  'implicitul gol (marcat greșit), nu 0')
o('S21', CON, '      onSupracursa={(text: string) => { setSupracursa(text); schimbaMasinaMea({ supracursa: text }); }}',
  '      onSupracursa={() => {}}', 'e2e', 'câmpul nu se poate schimba')

SETURI = {
    'dopuri': ['test/unit/incrustatieDreapta.punti.test.ts', 'test/unit/incrustatieDreapta.gaura.test.ts', 'test/unit/incrustatieDreapta.trepte.test.ts',
               'test/unit/incrustatie.banda.test.ts'],
}
E2E = ['test/e2e/supracursa.spec.ts']
