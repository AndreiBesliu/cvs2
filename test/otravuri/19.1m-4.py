# Lista de otrăvuri a feliei 19.1↑m-4 (conturul reliefului, reparațiile recenziei 49858504171; ADR 0328): pragul ca număr
# float32, limitele intervalului și toleranța baghetei ca float32, câmpul celulelor din zonă după termenul încălcat de vecine
# și marginea grilei. Setul „c” (`conturRelief.test.ts`). Plus un martor. Se rulează cu `scripts/otravuri.py`, dintr-o
# clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


C = 'src/jobs/conturRelief.ts'

o('Q00', C, 'const PRAG = Math.fround(1e-6);', 'const PRAG = Math.fround(1e-6);\nconst NEFOLOSIT_Q = 1;', 'c', 'martorul (trebuie să scape)')
o('Q01', C, 'const PRAG = Math.fround(1e-6);', 'const PRAG = 1e-6;', 'c',
  'pragul ca număr double: celula exact la limită iese afară (De la 2, Până la 5 dă „gol”)')
o('Q02', C, 'susF = sus === null ? null : Math.fround(sus);', 'susF = sus;', 'c',
  'limita de sus ca double: un platou la 1,1 (float32, puțin peste) iese afară')
# Q03 (diferența baghetei ca float32), Q05 și Q06 (`DEPARTE`, marginea grilei) au plecat odată cu codul lor, în 19.1↑m-5:
# diferența și toleranța se judecă acum cu marja de o jumătate de ulp, iar marginea grilei o închide pragul PRAG / 2.
# Otrăvurile lor noi sunt în `19.1m-5.py` (R01, R02, R03).
o('Q04', C, '      if (deJos(w) < PRAG) v = Math.min(v, a);', '      if (deJos(w) < PRAG) v = Math.min(v, Math.min(a, b));', 'c',
  'spre o vecină prea joasă, câmpul ia și marja de sus: conturul platoului de la „sus” se strânge cu o jumătate de celulă')
o('Q07', C, '  const marja = (k: number): number => t - Math.abs(z[k]! - z0)', '  const marja = (k: number): number => t - 1e-6 - Math.abs(z[k]! - z0)', 'c',
  'toleranța micșorată: toleranța 0 nu mai ia platoul apăsat')

SETURI = {
    'c': ['test/unit/conturRelief.test.ts'],
}
