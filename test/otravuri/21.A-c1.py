# Lista de otrăvuri a feliei 21.A↑c-1 (ADR 0392 §2, §3): coliziunea cu mandrina și cu motorul la export (frezele judecate din
# document, judecata în workerul CAM, refuzul cu lista, „Exportă oricum” doar pe 2D, „Toate foile”, fereastra).
# Setul „u”: probele unitare; „e2e”: fereastra exportului. Plus un martor.
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


F = 'src/model/frezeColiziune.ts'
C = 'src/jobs/calculCam.ts'
A = 'src/ui/actiuniExportCalcul.ts'
X = 'src/app/ExportConectat.tsx'
D = 'src/ui/DialogExport.tsx'
R = 'src/i18n/export.ro.ts'

o('K00', F, "export type FrezaColiziune =", "const NEFOLOSIT_K = 1;\nexport type FrezaColiziune =", 'u', 'martorul (trebuie să scape)')
o('K01', F, '        if (s.lungimeLibera === undefined) continue;', '', 'u', 'și frezele fără lungime liberă intră')
o('K02', F, '        const lungime = v ? Math.min(v.lungime, s.lungimeLibera) : s.lungimeLibera;',
  '        const lungime = v ? Math.max(v.lungime, s.lungimeLibera) : s.lungimeLibera;', 'u', 'lungimea cea mai mare pe același T')
o('K03', F, '        const tais = minim(v?.tais, s.tais), coada = maxim(v?.coada, s.coada);',
  '        const tais = maxim(v?.tais, s.tais), coada = maxim(v?.coada, s.coada);', 'u', 'tăișul cel mai mare pe același T')
o('K04', F, '        const tais = minim(v?.tais, s.tais), coada = maxim(v?.coada, s.coada);',
  '        const tais = minim(v?.tais, s.tais), coada = minim(v?.coada, s.coada);', 'u', 'coada cea mai subțire pe același T')
o('K05', F, "      for (const { scula: s } of frezeleOperatiei(o)) {", "      for (const s of [o.scula]) {", 'u', 'doar freza operației (fără rest, fund plat)')
o('K06', F, "if (o.tip === 'finisare' || o.tip === 'degrosare') rez.add", "if (o.tip === 'finisare') rez.add", 'u', 'degroșarea nu e 3D')
o('K07', C, '  if (!masina) return nejudecat;\n  const freze', '  if (!masina) return nejudecat;\n  if (masina.marja >= 0) return nejudecat;\n  const freze', 'u', 'nicio judecată')
o('K08', C, '  return { judecata: true, atingeri: r.atingeri.map((a) => ({ ...a, treiD: a.operatie !== undefined && treiD.has(a.operatie) })) };',
  '  return { judecata: true, atingeri: r.atingeri.map((a) => ({ ...a, treiD: false })) };', 'u', 'reliefurile se pot confirma')
# 3.Bs (23.12): K09–K11 mutate pe codul de azi (72988b74b, 21.D↑c-1: după „Ocolește”, confirmarea judecă lista `ramase`,
# care e chiar `coliziuni` fără ocolire)
o('K09', C, '    const confirmabil = ramase.every((c) => !c.treiD);', '    const confirmabil = true;', 'u', 'confirmabil și pe relief')
o('K10', C, '    if (!confirmabil || !aceleasiColiziuni(p.confirmareColiziuni, ramase)) {', '    if (!confirmabil || p.confirmareColiziuni === undefined) {', 'u',
  'orice listă confirmă')
o('K11', C, '    if (!confirmabil || !aceleasiColiziuni(p.confirmareColiziuni, ramase)) {', '    if (!aceleasiColiziuni(p.confirmareColiziuni, ramase)) {', 'u',
  'pe relief, confirmarea trece')
o('K12', C, '  const { judecata, atingeri: coliziuni } = coliziuniFoii(doc, job.program, foaie.stoc, p.masina);',
  '  const judecata = false, coliziuni: Coliziune[] = [];', 'u', 'judecata nu se face la export')
# 28.9↑h-6: refuzul e în textele exportului.
o('K13', A, "          : 'coliziuni' in r ? `${nume}: ${await textExport('export.foi.refuz.coliziune')}`\n",
  '', 'u', '„Toate foile” cu motivul brut')
# 3.Bs (23.12): mutată pe codul de azi (2fa7c4eae, 28.9↑a: cererea pleacă din `cuSetari`, cu mașina în `masinaJudecata`)
o('K14', X, "    onExporta(noi, banca.pornita ? { ...cuSetari, banca, masina: masinaJudecata } : { ...cuSetari, masina: masinaJudecata });",
  "    onExporta(noi, banca.pornita ? { ...cuSetari, banca } : cuSetari);", 'e2e', 'fereastra nu trimite mașina')
o('K15', D, "(coliziuni !== undefined && !coliziuniBifate) || ", '', 'e2e', 'Exportă activ fără bifă')
o('K16', D, "...(coliziuni && coliziuniBifate ? { confirmareColiziuni: coliziuni } : {}),", '', 'e2e', 'bifa nu trimite lista')
# K17 (bifa „Exportă oricum” și pe relief) se judecă în 21.A↑c-2, cu proba e2e pe relief; în c-1, workerul refuză oricum (K11).
o('K18', D, "                  <li key={`${c.operatie ?? ''}|${c.element ?? ''}|${c.numar}|${c.parte}`} data-coliziune={c.parte}",
  "                  <li key={`${c.operatie ?? ''}|${c.element ?? ''}|${c.numar}|${c.parte}`} data-coliziune=\"mandrina\"", 'e2e', 'partea scrisă greșit')
o('K19', D, "lipsa: text(Math.round(c.maxima.lipsa * 10) / 10),", "lipsa: text(Math.round(c.prima.z * 10) / 10),", 'e2e', 'lipsa luată din Z')
# K20 (bifa ținută după schimbarea documentului) e echivalentă: un export nou aduce altă listă (alt obiect), deci bifa cade
# oricum, iar workerul judecă din nou lista.
o('K21', R, "'export.coliziune.parte.mandrina': 'mandrina',", "'export.coliziune.parte.mandrina': 'coada',", 'e2e', 'textul părții greșit')

o('K22', D, '  const iesireTrimisa = bifat ? cere : coliziuni !== undefined ? confirmata : null;', '  const iesireTrimisa = bifat ? cere : null;', 'e2e',
  'ieșirea confirmată nu mai pleacă după refuzul coliziunii (refuzurile se alternează)')
o('K23', D, '  const iesireTrimisa = bifat ? cere : coliziuni !== undefined ? confirmata : null;', '  const iesireTrimisa = bifat ? cere : confirmata;', 'e2e',
  'ieșirea confirmată pleacă și după un export reușit (un export repetat n-ar mai cere bifa)')

SETURI = {
    'u': ['test/unit/coliziune.freze.test.ts', 'test/unit/coliziune.export.test.ts', 'test/unit/export.foi.test.ts'],
}
E2E = ['test/e2e/coliziune.export.spec.ts', 'test/e2e/export.spec.ts']
