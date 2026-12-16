# Lista de otrăvuri a feliei 21.D↑c-2 (ADR 0395 §5): după un export ocolit, „Tăiat” din vederea 3D simulează programul scris
# și o spune, iar raportul foilor pune o „Atenție” pe foaia exportată, doar cât documentul e cel al exportului. Plus un martor.
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


A = 'src/app/App.tsx'
V = 'src/app/Vedere3D.tsx'
R = 'src/app/DialogRaportFoi.tsx'
C = 'src/ui/actiuniExportCalcul.ts'

o('F00', V, '  const vechi = stare.fel', '  const NEFOLOSIT_F = 1;\n  const vechi = stare.fel', 'e2e', 'martorul (trebuie să scape)')
o('F01', A, '        setExportOcolit(r.ocolit ? { doc: docCerere, foaie: foaieCerere, program: r.ocolit } : null);',
  '        setExportOcolit(null);', 'e2e', 'exportul ocolit nu se ține: nici vederea, nici raportul nu-l știu')
o('F02', V, '        const p: ProgramSimulare = ocolit && p0.ok ? { ...p0, foaie: ocolit.foaie, date: ocolit.date } : p0;',
  '        const p: ProgramSimulare = p0;', 'e2e', '„Tăiat” spune ocolirea, dar simulează programul documentului')
o('F03', R, '              {ocolit && (f.id === ocolit.foaie || ', '              {ocolit && (false || ', 'e2e',
  'raportul nu pune atenția pe foaia exportată')
o('F04', C, '  return { foaie, date, locuri: ocolite.length, maxim: Math.max(...ocolite.map((l) => l.ridicare)) };',
  '  return { foaie, date, locuri: ocolite.length, maxim: Math.min(...ocolite.map((l) => l.ridicare)) };', 'v',
  'ridicarea spusă e cea mai mică, nu cea mai mare (în browser, locurile probei au aceeași ridicare: o prinde proba unitară)')
o('F05', A, '{...(exportOcolit && exportOcolit.doc === doc && exportOcolit.foaie === idActiva ? { programOcolit: exportOcolit.program } : {})}',
  '{...(exportOcolit ? { programOcolit: exportOcolit.program } : {})}', 'e2e',
  'programul ocolit rămâne al vederii și după ce documentul s-a schimbat')
o('F06', V, "(s.doc !== doc || (alegere === 'foaie' && s.ocolit !== (programOcolit ?? null)))", '(s.doc !== doc)', 'e2e',
  'un export ocolit venit după simulare nu o face veche')
o('F07', C, '  const ocolit = rest.ocolite && rest.ocolite.length > 0 && simulare.ok ? programOcolit(simulare, foaie, rest.ocolite) : undefined;',
  '  const ocolit = undefined;', 'e2e', 'exportul nu dă programul scris')

SETURI = {
    'v': ['test/unit/ocolire.vedere.test.ts'],
}
E2E = ['test/e2e/coliziune.relief.spec.ts']
