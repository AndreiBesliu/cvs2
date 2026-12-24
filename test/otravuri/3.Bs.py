# Otrăvurile feliei 3.Bs (23.12): comanda „id” a uneltei de otrăvuri (`scripts/otravuri.py`), cu care se rulează din nou
# otrăvurile reparate, una câte una, fiecare pe setul ei.
SETURI = {
    'id': ['test/unit/otravuri.poarta.test.ts'],
}

F = 'scripts/otravuri.py'

O = [
    dict(id='U01', fis=F, set='id', ce='fiecare otravă pe primul set al listei, nu pe al ei',
         vechi="pe_set = lambda x: e2e if x['set'] == 'e2e' else unitare(SETURI[x['set']], 300)",
         nou="pe_set = lambda x: e2e if x['set'] == 'e2e' else unitare(SETURI[list(SETURI)[0]], 300)"),
    dict(id='U02', fis=F, set='id', ce='otrăvurile în ordine inversă',
         vechi="for x in [gaseste(id) for id in arg]:",
         nou="for x in [gaseste(id) for id in reversed(arg)]:"),
    dict(id='U03', fis=F, set='id', ce='un id greșit se află abia la rândul lui, după ce cele bune au rulat',
         vechi="for x in [gaseste(id) for id in arg]:",
         nou="for x in (gaseste(id) for id in arg):"),
    dict(id='U04', fis=F, set='id', ce='refuzul nu spune id-ul greșit',
         vechi="raise SystemExit('otravă necunoscută: %s' % id)",
         nou="raise SystemExit('otravă necunoscută')"),
    dict(id='U05', fis=F, set='id', ce='o otravă aleasă e sărită',
         vechi="            cu_otrava(x, pe_set(x), 'id')\n",
         nou="            if x['id'] != 'A1':\n                cu_otrava(x, pe_set(x), 'id')\n"),
]
