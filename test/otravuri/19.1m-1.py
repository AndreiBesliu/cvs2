# Lista de otrăvuri a feliei 19.1↑m-1 (conturul vectorial al reliefului, ADR 0328; linia 3D): câmpul intervalului și al
# baghetei, buclele aduse pe marginea grilei, curbele în mm, refuzurile și cererea `contur` a workerului. Setul „c”
# (`conturRelief.test.ts`, pe hârtie și prin worker). Plus un martor. Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după
# commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


C = 'src/jobs/conturRelief.ts'
W = 'src/jobs/calculRelief.ts'

o('M00', C, 'const PRAG = Math.fround(1e-6);', 'const PRAG = Math.fround(1e-6);\nconst NEFOLOSIT_M = 1;', 'c', 'martorul (trebuie să scape)')
o('M01', C, '  const deSus = (k: number): number => (susF === null ? Infinity : susF - z[k]! + PRAG);', '  const deSus = (k: number): number => Infinity;', 'c',
  'capătul de sus al intervalului ignorat: inelul iese disc')
o('M02', C, '      b[q] = Math.min(nx, Math.max(0, b[q]!));', '      b[q] = b[q]!;', 'c',
  'buclele lăsate la o jumătate de celulă dincolo de marginea grilei')
o('M03', C, '    if (legat[k] !== 1) { f[k] = d >= 0 ? -tF : d; continue; }', '    if (legat[k] !== 1 && d < 0) { f[k] = d; continue; }', 'c',
  'bagheta fără legătură: ia și platoul de aceeași înălțime de alături')
o('M04', C, "      p: { x: x.x * c, y: x.y * c },", "      p: { x: x.x, y: x.y * c },", 'c',
  'vârfurile lăsate în celule pe x, nu în mm')
o('M05', C, "  if (!Number.isFinite(jos) || (sus !== null && (!Number.isFinite(sus) || sus <= jos))) return { ok: false, cod: 'interval' };",
  "  if (!Number.isFinite(jos) || (sus !== null && (!Number.isFinite(sus) || sus < jos))) return { ok: false, cod: 'interval' };", 'c',
  'intervalul gol (jos = sus) primit')
o('M06', C, '  const { eps, tau, colt } = TREPTE.fidel;', '  const { eps, tau, colt } = TREPTE.neted;', 'c',
  'curbele pe treapta „netedă”: abaterea trece de cea spusă')
o('M07', C, '  return out.length === 0 ? { ok: false, cod: \'gol\' } : { ok: true, contururi: out, abatere: abatere * c, celule: 0 };',
  '  return out.length === 0 ? { ok: false, cod: \'gol\' } : { ok: true, contururi: out, abatere, celule: 0 };', 'c',
  'abaterea spusă în celule, nu în mm')
o('M08', C, 'const PRAG = Math.fround(1e-6);', 'const PRAG = 0;', 'c',
  'pragul la 0: planul zero (și ce e în afara grilei) intră în contur')
o('M09', C, "  if (!Number.isInteger(i) || !Number.isInteger(j) || i < 0 || j < 0 || i >= nx || j >= ny) return { ok: false, cod: 'punct' };",
  "  if (!Number.isInteger(i) || !Number.isInteger(j) || i < 0 || j < 0 || i > nx || j > ny) return { ok: false, cod: 'punct' };", 'c',
  'punctul baghetei de pe marginea de dincolo a grilei primit')
o('M10', W, "  return r.ok ? { ok: true, tip: 'contur', contururi: r.contururi, abatere: r.abatere, celule: r.celule } : { ok: false, cod: 'contur', detaliu: r.cod };",
  "  return r.ok ? { ok: true, tip: 'contur', contururi: r.contururi, abatere: r.abatere, celule: 0 } : { ok: false, cod: 'contur', detaliu: r.cod };", 'c',
  'workerul nu spune câte celule cuprinde zona')

SETURI = {
    'c': ['test/unit/conturRelief.test.ts'],
}
