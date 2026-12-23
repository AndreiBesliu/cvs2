# Otrăvurile feliei 3.Br: poarta otrăvurilor fără țintă (`scripts/otravuri-poarta.py`).
SETURI = {'poarta': ['test/unit/otravuri.poarta.test.ts']}
F = 'scripts/otravuri-poarta.py'
O = [
    dict(id='P01', fis=F, vechi="        if (lista, id_) not in stiute:\n", nou="        if False:\n", set='poarta',
         ce='un VOID nou nu mai oprește poarta'),
    dict(id='P02', fis=F, vechi="        if cheie not in void:\n", nou="        if False:\n", set='poarta',
         ce='un rând rămas în urmă în void-cunoscute.txt nu mai oprește poarta'),
    dict(id='P03', fis=F, vechi="    sys.exit(1 if greseli else 0)\n", nou="    sys.exit(0)\n", set='poarta',
         ce='poarta iese mereu cu 0'),
    dict(id='P04', fis=F, vechi="            except FileNotFoundError:\n                ot = 'VOID: fișierul lipsește'\n",
         nou="            except KeyError:\n                ot = 'VOID: fișierul lipsește'\n", set='poarta',
         ce='un fișier lipsă face poarta să cadă cu un traceback, fără să numească otrava'),
    dict(id='P05', fis=F, vechi="        except BaseException as e:", nou="        except FileNotFoundError as e:", set='poarta',
         ce='o listă care nu se citește oprește tot, fără să fie numită'),
    dict(id='P06', fis=F, vechi="            rand = rand.split('#', 1)[0].strip()\n", nou="            rand = rand.strip()\n",
         set='poarta', ce='comentariile din void-cunoscute.txt se citesc ca rânduri'),
    dict(id='P07', fis=F, vechi="                lista, id_ = rand.split('\\t')[:2]\n",
         nou="                lista, id_ = (rand.split('\\t') + [''])[1:3]\n", set='poarta',
         ce='rândurile listei se citesc cu coloanele mutate'),
    dict(id='P08', fis=F, vechi="            if isinstance(ot, str):\n", nou="            if isinstance(ot, str) and 'ori' in ot:\n",
         set='poarta', ce='fișierul lipsă nu mai e socotit VOID'),
    dict(id='P09', fis='scripts/otravuri.py', vechi="    if '\\r\\n' in text:\n", nou="    if False:\n", set='poarta',
         ce='ancora cu \\n nu se mai potrivește pe CRLF (unealta și poarta, deodată)'),
    # 3.Br, după recenzie (51401741515): proba pe repo stă în alt fișier, în afara setului; unealta spune otrava aplicată.
    dict(id='P10', fis='scripts/otravuri.py', vechi="        os.environ['OTRAVURI_APLICATA'] = x['id']\n", nou='', set='poarta',
         ce='testele nu mai află ce otravă e aplicată, deci proba pe repo nu se mai sare'),
    dict(id='P11', fis='test/unit/otravuri.poarta.repo.test.ts', vechi="{ skip: aplicata ? `otrava ${aplicata} e aplicată` : false }",
         nou='{ skip: false }', set='poarta', ce='proba pe repo rulează și cu o otravă aplicată (orice otravă ar ieși prinsă)'),
    dict(id='P12', fis=F, vechi="    if len(stiute) > plafon:\n", nou="    if False:\n", set='poarta',
         ce='lista cunoscutelor poate crește fără să schimbe plafonul'),
    # 3.Br-3 (recenzia 51412035805): plafonul e exact, deci coboară odată cu reparațiile.
    dict(id='P13', fis=F, vechi="    elif len(stiute) < plafon:\n", nou="    elif False:\n", set='poarta',
         ce='un plafon rămas mai sus decât lista nu mai oprește poarta'),
]
