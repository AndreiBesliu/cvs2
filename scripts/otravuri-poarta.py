"""Poarta otrăvurilor fără țintă (felia 3.Br, `docs/otravuri.md`).

O otravă e VOID când ancora ei (`vechi`) nu mai apare exact o dată în fișier (sau fișierul lipsește): codul s-a mutat sau
s-a rescris, iar otrava nu mai probează nimic. Pe 23.12.2026 erau 978, din 250 de liste, și nimic nu le număra.

Poarta citește toate listele din `test/otravuri/` și le compară cu `test/otravuri/void-cunoscute.txt` (rânduri
`lista<TAB>id`; `#` începe un comentariu). Iese cu codul 1 când:
  - o otravă e VOID și nu e în listă (VOID NOU: mut-o pe codul de azi sau scoate-o, cu motivul, din lista ei);
  - un rând al listei nu mai e VOID sau nu mai există (NU MAI E VOID: scoate rândul, lista doar scade);
  - o listă nu se poate citi (NU SE CITEȘTE);
  - lista nu are exact `PLAFON` rânduri: peste el a crescut (LISTA A CRESCUT), sub el plafonul trebuie coborât în aceeași
    felie (PLAFONUL E PREA SUS). Deci o reparație îl coboară, iar o creștere cere schimbat plafonul de aici, la vedere în
    diferență; o otravă reparată și una nou stricată schimbate între ele în listă se văd doar în diferența listei.
VOID-ul e cel din `scripts/otravuri.py` (`pregateste`): aceeași ancoră, cu `\\n` potrivit și pe CRLF.

Rulează din rădăcina repo-ului (doar citește): python3 -B -X utf8 scripts/otravuri-poarta.py [--plafon N]
Proba `test/unit/otravuri.poarta.repo.test.ts` o rulează pe repo, deci e în rapid și în complet (sărită cât unealta
otrăvurilor aplică o otravă, `OTRAVURI_APLICATA`).
"""
import glob
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from otravuri import incarca_lista, pregateste  # noqa: E402

CUNOSCUTE = os.path.join('test', 'otravuri', 'void-cunoscute.txt')
# Câte rânduri poate avea `void-cunoscute.txt`: 978 pe 23.12; coboară cu fiecare lot de otrăvuri reparate (3.Bs-a: 815).
PLAFON = 0  # 3.Bs-b: toate cele 978 reparate sau scoase


def cale(p):
    return p.replace(os.sep, '/')


def cunoscute():
    if not os.path.exists(CUNOSCUTE):
        return []
    rez = []
    with open(CUNOSCUTE, encoding='utf-8') as f:
        for rand in f:
            rand = rand.split('#', 1)[0].strip()
            if rand:
                lista, id_ = rand.split('\t')[:2]
                rez.append((lista.strip(), id_.strip()))
    return rez


def main():
    plafon = int(sys.argv[sys.argv.index('--plafon') + 1]) if '--plafon' in sys.argv else PLAFON
    greseli, total, liste, void = [], 0, 0, {}
    for lista in sorted(glob.glob(os.path.join('test', 'otravuri', '*.py'))):
        lista = cale(lista)
        try:
            O = incarca_lista(lista).O
        except BaseException as e:  # noqa: BLE001 (SystemExit, AssertionError, SyntaxError: lista nu se citește)
            greseli.append(f'NU SE CITEȘTE\t{lista}\t{type(e).__name__}: {e}')
            continue
        liste += 1
        for x in O:
            total += 1
            try:
                _, ot = pregateste(x)
            except FileNotFoundError:
                ot = 'VOID: fișierul lipsește'
            if isinstance(ot, str):
                void[(lista, x['id'])] = (x['fis'], ot.removeprefix('VOID: '))
    stiute = cunoscute()
    if len(stiute) > plafon:
        greseli.append(f'LISTA A CRESCUT\t{len(stiute)} rânduri, plafonul {plafon}: nu se adaugă rânduri în {cale(CUNOSCUTE)}')
    elif len(stiute) < plafon:
        greseli.append(f'PLAFONUL E PREA SUS\t{len(stiute)} rânduri, plafonul {plafon}: coboară PLAFON la {len(stiute)}')
    for cheie in stiute:
        if cheie not in void:
            greseli.append(f'NU MAI E VOID\t{cheie[0]}\t{cheie[1]}\tscoate rândul din {cale(CUNOSCUTE)}')
    stiute = set(stiute)
    for (lista, id_), (fis, motiv) in sorted(void.items()):
        if (lista, id_) not in stiute:
            greseli.append(f'VOID NOU\t{lista}\t{id_}\t{fis}\t{motiv}')
    for g in greseli:
        print(g)
    print(f'{total} otrăvuri în {liste} liste; {len(void)} VOID, din care {len(void) - sum(1 for k in void if k not in stiute)} '
          f'VOID cunoscute; {len(greseli)} greșeli')
    sys.exit(1 if greseli else 0)


if __name__ == '__main__':
    main()
