# Lista de otrăvuri a feliei 19.1↑m-4 (conturul reliefului, reparațiile recenziei 49858504171; ADR 0328): pragul ca număr
# float32, limitele intervalului și toleranța baghetei ca float32, câmpul celulelor din zonă după termenul încălcat de vecine
# și marginea grilei. Setul „c” (`conturRelief.test.ts`). Plus un martor. Se rulează cu `scripts/otravuri.py`, dintr-o
# clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


C = 'src/jobs/conturRelief.ts'

o('Q00', C, 'const DEPARTE = 1;', 'const DEPARTE = 1;\nconst NEFOLOSIT_Q = 1;', 'c', 'martorul (trebuie să scape)')
o('Q01', C, 'const PRAG = Math.fround(1e-6);', 'const PRAG = 1e-6;', 'c',
  'pragul ca număr double: celula exact la limită iese afară (De la 2, Până la 5 dă „gol”)')
o('Q02', C, 'susF = sus === null ? null : Math.fround(sus);', 'susF = sus;', 'c',
  'limita de sus ca double: un platou la 1,1 (float32, puțin peste) iese afară')
o('Q03', C, '  const dif = (k: number): number => Math.fround(Math.abs(z[k]! - z0));', '  const dif = (k: number): number => Math.abs(z[k]! - z0) + 1e-9;', 'c',
  'diferența baghetei nerotunjită: diferența exact cât toleranța iese afară')
o('Q04', C, '      if (deJos(w) < PRAG) v = Math.min(v, a);', '      if (deJos(w) < PRAG) v = Math.min(v, Math.min(a, b));', 'c',
  'spre o vecină prea joasă, câmpul ia și marja de sus: conturul platoului de la „sus” se strânge cu o jumătate de celulă')
o('Q05', C, '    f[k] = v === Infinity ? Math.max(Math.min(a, b), DEPARTE) : v;', '    f[k] = v === Infinity ? Math.min(a, b) : v;', 'c',
  'fără vecine din afară, câmpul rămâne la marjă: pe marginea grilei, conturul platoului de la „sus” se strânge')
o('Q06', C, '    f[k] = margine ? d + PRAG : Math.max(d + PRAG, DEPARTE);', '    f[k] = d + PRAG;', 'c',
  'bagheta: pe marginea grilei, conturul se strânge la centrele celulelor cu diferența exact cât toleranța')
o('Q07', C, '  const n = nx * ny, z0 = z[j0 * nx + i0]!, f = new Float32Array(n), legat = new Uint8Array(n), tF = Math.fround(t);',
  '  const n = nx * ny, z0 = z[j0 * nx + i0]!, f = new Float32Array(n), legat = new Uint8Array(n), tF = t - 1e-9;', 'c',
  'toleranța micșorată: toleranța 0 nu mai ia platoul apăsat')

SETURI = {
    'c': ['test/unit/conturRelief.test.ts'],
}
