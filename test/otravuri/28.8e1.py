# Lista de otrăvuri a feliei 28.8↑e-1 (incrustația cu pereți drepți: Locașul, Treapta și Dopul în grupurile lor, alegerile pe
# cartonașe, ADR 0290), 24.11.2026, alese de autor: sprijinul mutat la gaură și la treaptă, variantele sprijinului, sprijinul
# dopului decupat cu treaptă, grupul treptei, titlul rândului sprijinului.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă a ramurii, după commit; toate „e2e” (cer build-ul).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


DLG = 'src/ui/DialogExport.tsx'
FO = 'src/ui/FisaOperatie.tsx'

# P01 reorientată la 28.9↑f-8 (22.12): codul fișei unei operații s-a mutat în `FisaOperatie.tsx` (28.8↑f-3), neschimbat
o('P01', FO, "schimba(o.cheie, { locasInc, ...(locasInc === 'gaura' && p.sprijinInc === 'fund'", "schimba(o.cheie, { locasInc, ...(false && p.sprijinInc === 'fund'", 'e2e', 'la gaură, sprijinul rămâne pe fund (care nu există)')
# P02 reorientată la 28.9↑f-8 (22.12): codul fișei unei operații s-a mutat în `FisaOperatie.tsx` (28.8↑f-3), neschimbat
o('P02', FO, ": (p.treaptaInc === 'fara' || p.sprijinInc === 'fata' ? 'umar' : p.sprijinInc);", ': p.sprijinInc;', 'e2e', 'cu treaptă, sprijinul nu trece pe umăr')
# P03 reorientată la 28.9↑f-8 (22.12): codul fișei unei operații s-a mutat în `FisaOperatie.tsx` (28.8↑f-3), neschimbat
o('P03', FO, "...(p.treaptaInc !== 'fara' ? [{ v: 'umar' as const", "...(false ? [{ v: 'umar' as const", 'e2e', 'sprijinul pe umăr lipsă din cartonașe')
# P04 reorientată la 28.9↑f-8 (22.12): codul fișei unei operații s-a mutat în `FisaOperatie.tsx` (28.8↑f-3), neschimbat
o('P04', FO, "{(p.dopInc === 'ridicat' || p.treaptaInc !== 'fara') && (<>", "{(p.dopInc === 'ridicat') && (<>", 'e2e', 'dopul decupat cu treaptă, fără sprijin de ales')
# P05 reorientată la 28.9↑f-8 (22.12): codul fișei unei operații s-a mutat în `FisaOperatie.tsx` (28.8↑f-3), neschimbat
o('P05', FO, "if (g === 'treapta') return cutie(<>", "if (g === 'treapta-x') return cutie(<>", 'e2e', 'grupul Treapta arată câmpurile dopului')
# P06 reorientată la 28.9↑f-8 (22.12): subtitlul are atributul probelor (`data-subtitlu`, 28.8↑t), în `FisaOperatie.tsx`
o('P06', FO, '<span className="dx-subtitlu" data-subtitlu="">{t(\'export.incrustatie-drept.sprijin\')}</span>', '', 'e2e', 'rândul sprijinului fără titlu')

SETURI = {}
E2E = ['test/e2e/export.cartonase.spec.ts', 'test/e2e/incrustatieDreapta.spec.ts']
