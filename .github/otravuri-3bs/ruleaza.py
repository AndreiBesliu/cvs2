"""Rulează, una câte una, otrăvurile reparate de 3.Bs (felia 3.Bs; `docs/otravuri.md`), pe o felie din FELII.

Copia din CI a rulării locale: fiecare felie a workflow-ului `otravuri-3bs` ia o parte din liste (FELIA din FELII),
împărțite după costul estimat (o otravă e2e ~90 s, una unitară ~15 s, o bază ~60 s), ca feliile să țină cam la fel.
Ramura `ci-otravuri-3Bs` nu se unește: rezultatele se citesc din jurnalul joburilor (rândurile `REZ`).

Intrarea: un fișier cu rânduri „lista<TAB>id”. Pe fiecare listă: întâi `baza` pe seturile otrăvurilor ei (un set roșu
fără otravă ar face orice otravă „prinsă”), apoi `id` cu otrăvurile setului. Ieșirea: `rezultate.tsv`, câte un rând pe
otravă (lista, id, verdict, ce a căzut). Se poate relua: ce are deja verdict se sare.

Rulat din rădăcina clonei, cu arborele curat (unealta cere fiecare fișier atins identic cu HEAD la capăt).
"""
import importlib.util, os, subprocess, sys, time

INTRARE, IESIRE = sys.argv[1], sys.argv[2]
PY = [sys.executable, '-B', '-X', 'utf8', 'scripts/otravuri.py']
MEDIU = dict(os.environ, PYTHONIOENCODING='utf-8')
# Termenul (secunde de la epoch, din TERMEN): după el nu mai pornește nicio rulare, deci un apel în prim-plan se termină
# curat, cu arborele restaurat; reluarea continuă de unde a rămas. Otrăvurile unui set merg câte LOT pe apel.
TERMEN = float(os.environ.get('TERMEN', '0')) or None
LOT = int(os.environ.get('LOT', '2'))


def peste_termen():
    return TERMEN is not None and time.time() > TERMEN


def incarca(cale):
    spec = importlib.util.spec_from_file_location('l', cale)
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


def gata():
    if not os.path.exists(IESIRE):
        return set()
    return {tuple(l.split('\t')[:2]) for l in open(IESIRE, encoding='utf-8') if l.strip()}


def scrie(lista, id_, verdict, nota=''):
    with open(IESIRE, 'a', encoding='utf-8') as f:
        f.write('%s\t%s\t%s\t%s\n' % (lista, id_, verdict, nota.replace('\t', ' ').replace('\n', ' ')[:400]))


def ruleaza(lista, *arg):
    t0 = time.time()
    p = subprocess.run(PY + [lista, *arg], capture_output=True, text=True, encoding='utf-8', errors='replace', env=MEDIU)
    return p.returncode, p.stdout + p.stderr, time.time() - t0


perechi = [tuple(l.rstrip('\n').split('\t')[:2]) for l in open(INTRARE, encoding='utf-8') if l.strip()]
facute = gata()
# Ordinea din intrare se păstrează: rândurile la rând ale aceleiași liste formează un grup (prioritatea o dă intrarea).
grupuri = []
for lista, id_ in perechi:
    if (lista, id_) in facute:
        continue
    if grupuri and grupuri[-1][0] == lista:
        grupuri[-1][1].append(id_)
    else:
        grupuri.append((lista, [id_]))

# Împărțirea pe felii: grupurile aceleiași liste se țin împreună; listele, după cost, pe felia cea mai ușoară (LPT).
FELII, FELIA = int(os.environ.get('FELII', '1')), int(os.environ.get('FELIA', '1'))
if FELII > 1:
    cost = {}
    for lista, ids in grupuri:
        try:
            m = incarca(lista)
            dupa = {x['id']: x for x in m.O}
            c = sum(90 if dupa.get(i, {}).get('set') == 'e2e' else 15 for i in ids)
            c += 60 * len({dupa.get(i, {}).get('set') for i in ids})
        except BaseException:
            c = 30
        cost[lista] = cost.get(lista, 0) + c
    sarcina = [0] * FELII
    felia_listei = {}
    for lista in sorted(cost, key=lambda l: (-cost[l], l)):
        k = min(range(FELII), key=lambda i: (sarcina[i], i))
        felia_listei[lista] = k + 1
        sarcina[k] += cost[lista]
    grupuri = [g for g in grupuri if felia_listei[g[0]] == FELIA]
    print('felia %d din %d: cost estimat %d s' % (FELIA, FELII, sarcina[FELIA - 1]), flush=True)
print('de rulat: %d otrăvuri în %d grupuri' % (sum(len(g[1]) for g in grupuri), len(grupuri)), flush=True)
if os.environ.get('NUMAI_IMPARTIREA'):
    for lista, ids in grupuri:
        print('GRUP\t%s\t%s' % (lista, ' '.join(ids)))
    sys.exit(0)
for lista, ids in grupuri:
    try:
        m = incarca(lista)
    except BaseException as e:
        for id_ in ids:
            scrie(lista, id_, 'LISTA NU SE CITEȘTE', '%s: %s' % (type(e).__name__, e))
        continue
    dupa_id = {x['id']: x for x in m.O}
    seturi = getattr(m, 'SETURI', {})
    pe_set = {}
    for id_ in ids:
        x = dupa_id.get(id_)
        if x is None:
            scrie(lista, id_, 'SCOASĂ DIN LISTĂ')
            continue
        if x['set'] != 'e2e' and x['set'] not in seturi:
            scrie(lista, id_, 'SET NECUNOSCUT', x['set'])
            continue
        if x['set'] != 'e2e':
            lipsa = [f for f in seturi[x['set']] if not os.path.exists(f)]
            if lipsa:
                scrie(lista, id_, 'FIȘIERE LIPSĂ', ' '.join(lipsa))
                continue
        pe_set.setdefault(x['set'], []).append(id_)
    for set_, ids_set in pe_set.items():
        if peste_termen():
            print('termen: oprit curat', flush=True)
            sys.exit(3)
        rc, out, dt = ruleaza(lista, 'baza', set_)
        linie = next((l for l in out.splitlines() if l.startswith('baza\t')), out[-300:])
        rosu = rc != 0 or not (' rc=0 ' in linie)
        print('%s baza %s: %s (%.0fs)' % (lista, set_, 'ROȘIE' if rosu else 'verde', dt), flush=True)
        if rosu:
            for id_ in ids_set:
                scrie(lista, id_, 'BAZA ROȘIE', linie)
            continue
        for i in range(0, len(ids_set), LOT):
            if i and peste_termen():
                print('termen: oprit curat', flush=True)
                sys.exit(3)
            bucata = ids_set[i:i + LOT]
            rc, out, dt = ruleaza(lista, 'id', *bucata)
            vazute = set()
            for l in out.splitlines():
                c = l.split('\t')
                if len(c) >= 4 and c[0] == 'id':
                    vazute.add(c[1])
                    scrie(lista, c[1], c[3], '\t'.join(c[4:]))
            for id_ in bucata:
                if id_ not in vazute:
                    scrie(lista, id_, 'FĂRĂ VERDICT', out[-300:])
            print('%s %s: %d otrăvuri, %.0fs, rc=%d' % (lista, set_, len(bucata), dt, rc), flush=True)
            if rc == 2:
                sys.exit('ARBORE MURDAR sau restaurare eșuată: oprit (%s)' % lista)
print('gata', flush=True)
