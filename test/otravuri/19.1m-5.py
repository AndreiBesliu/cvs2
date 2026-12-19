# Lista de otrăvuri a feliei 19.1↑m-5 (conturul reliefului, reparațiile recenziei 50480956926; ADR 0328): marja baghetei cu
# jumătatea de ulp float32 a înălțimilor (toleranța zecimală), pragul conturului la PRAG / 2 cu celulele din afară coborâte
# la cel mult 0 (marginea grilei închide conturul pe ea, oricât de mică ar fi marja), câmpul unei celule din zonă fără
# vecine din afară lăsat la marja ei. Setul „c” (`conturRelief.test.ts`). Plus un martor. Se rulează cu
# `scripts/otravuri.py`, dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


C = 'src/jobs/conturRelief.ts'

o('R00', C, 'const PRAG = Math.fround(1e-6);', 'const PRAG = Math.fround(1e-6);\nconst NEFOLOSIT_R = 1;', 'c', 'martorul (trebuie să scape)')
o('R01', C, ' + Math.max(Math.abs(z[k]!), Math.abs(z0)) * 2 ** -23;', ';', 'c',
  'marja fără jumătatea de ulp: toleranța 0,1 nu mai leagă platourile de 1,0 și 1,1 (diferența lor în float32 e puțin peste)')
o('R02', C, 'legat[v] === 0 && marja(v) >= 0)', 'legat[v] === 0 && marja(v) >= PRAG)', 'c',
  'umplerea cere marja cel puțin PRAG: platoul de 1,1 rămâne afară la toleranța 0,1')
o('R03', C, '  const bucle = contururi(m, nx, ny, PRAG / 2);', '  const bucle = contururi(m, nx, ny, PRAG);', 'c',
  'pragul conturului PRAG: un rând cu marja chiar PRAG, pe marginea grilei, își închide conturul în centrul lui, nu pe margine')
o('R04', C, 'm[k] = f[k]! >= PRAG ? f[k]! : Math.min(f[k]!, 0);', 'm[k] = f[k]!;', 'c',
  'celulele din afară necoborâte: o celulă cu 0,6 µm peste „jos” intră în contur, deși e afară')
o('R05', C, '    f[k] = legat[k] === 1 ? d + PRAG : d >= 0 ? -t : d;', '    f[k] = legat[k] === 1 ? d : d >= 0 ? -t : d;', 'c',
  'zona baghetei fără PRAG: la toleranța 0, câmpul platoului apăsat (jumătatea de ulp) cade sub prag și conturul se pierde')

SETURI = {
    'c': ['test/unit/conturRelief.test.ts'],
}
