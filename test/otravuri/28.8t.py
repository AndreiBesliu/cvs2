# Lista de otrăvuri a feliei 28.8↑t (probele ferestrei exportului după numele operației și după atribute `data-*`, nu după loc
# și după clasele de stil; „Sănătatea codului” din auditul exportului), 29.11.2026, alese de autor. Felia schimbă probele;
# în aplicație pune doar atribute `data-*` lângă clasele de stil. O probă care caută după un atribut lipsă găsește nimic: o
# judecată „nu se vede” sau „niciunul nu iese din cutie” ar trece goală. Fiecare otravă scoate un atribut folosit de probe;
# trebuie să cadă cel puțin o probă (deci selectorul chiar găsește ceva).
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă a ramurii, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


EP = 'src/ui/exportPoze.tsx'
DE = 'src/ui/DialogExport.tsx'
FO = 'src/ui/FisaOperatie.tsx'

# Cartonașele (alegerile): poza, cartonașul, grupul.
o('T01', EP, '<svg className="dx-ilu dx-poza" data-poza="" viewBox', '<svg className="dx-ilu dx-poza" viewBox', 'e2e',
  'pozele cartonașelor fără atributul lor: numărătorile pozelor găsesc zero')
o('T02', EP, '<label className="dx-card" data-card={x.v} title', '<label className="dx-card" title', 'e2e',
  'cartonașele fără atributul lor: textele și pozele lor nu se mai găsesc')
o('T03', EP, "'dx-carduri'} data-carduri=\"\" role=\"radiogroup\"", "'dx-carduri'} role=\"radiogroup\"", 'e2e',
  'grupurile de cartonașe fără atributul lor: judecata „niciunul nu iese din cutie” ar trece goală')
# Rândul unei operații în listă: numele, locul, rândul de dedesubt; rândul Rezultatului.
o('T04', DE, '<span className="dx-nume" data-parte="nume">{o.lista?.nume', '<span className="dx-nume">{o.lista?.nume', 'e2e',
  'numele rândului fără atributul lui')
o('T05', DE, '<span className="dx-unde" data-parte="unde">', '<span className="dx-unde">', 'e2e',
  'locul rândului fără atributul lui: „pe telefon nu se vede” ar trece gol')
o('T06', DE, '<span className="dx-meta" data-parte="meta"><Poza', '<span className="dx-meta"><Poza', 'e2e',
  'rândul de dedesubt al unei operații fără atributul lui (freza, poza tăieturii)')
o('T07', DE, '<span className="dx-meta" data-parte="meta">{[', '<span className="dx-meta">{[', 'e2e',
  'rândul de dedesubt al Rezultatului fără atributul lui')
# Fișa unei operații: locul în ordinea tăierii, subtitlul dopului, locurile urechilor; câmpurile unui grup.
o('T08', FO, '<p className="dx-loc" data-locul="">', '<p className="dx-loc">', 'e2e',
  '„locul N din M” al fișei fără atributul lui')
o('T09', FO, '<span className="dx-subtitlu" data-subtitlu="">', '<span className="dx-subtitlu">', 'e2e',
  'subtitlul „Se sprijină” al dopului drept fără atributul lui')
o('T10', FO, '<div className="locuri-urechi" data-locuri-urechi="">', '<div className="locuri-urechi">', 'e2e',
  'locurile urechilor fără atributul lor')
o('T11', DE, '<div className="dx-campuri" data-campuri="">', '<div className="dx-campuri">', 'e2e',
  'câmpurile grupului fără atributul lor: „titlul stă deasupra câmpurilor” ar trece gol')

SETURI = {}
E2E = ['test/e2e/export.cartonase.spec.ts', 'test/e2e/export.lista.spec.ts', 'test/e2e/export.fisa.spec.ts',
       'test/e2e/export.tastatura.spec.ts']
