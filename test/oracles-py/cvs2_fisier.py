"""Oracolul independent al fișierului `.cvs2` (ADR 0370 §3, felia 15.C↑b-1): recitește fișierele scrise de aplicație
(`scripts/cvs2-corpus.ts`) cu `zipfile`, `hashlib` și `json` și le compară cu descrierea corpusului, scrisă aici încă o dată,
pe hârtie (nimic din `src/`). Apoi scrie el trei fișiere, cu `zipfile` (comprimate, cu intrările în altă ordine), pe care le
deschide cititorul aplicației (`node scripts/cvs2-corpus.ts --verifica <dosar>`).

Ce cere unui fișier scris de aplicație (ADR 0370 §3):
- e o arhivă ZIP întreagă (CRC-urile bune), cu intrările stocate, cu data fixă 01.01.1980 și fără câmpuri în plus, deci
  aceleași intrări dau aceiași octeți;
- intrările, în ordine: `cvs2.json`, `document.json`, `miniatura.svg` (dacă e), apoi resursele în ordinea căilor;
- manifestul: JSON canonic (cheile sortate, fără spații), cu formatul `cncvs2-proiect`, versiunea 1, aplicația, schema,
  numele, data, `faraResurse` și rândul fiecărei resurse din arhivă (calea, felul, amprenta, mărimea; la imagine, și tipul
  și mărimea în pixeli);
- documentul: chiar octeții JSON-ului canonic;
- fiecare resursă stă sub amprenta SHA-256 a octeților ei, în dosarul felului ei.

Folosire: python test/oracles-py/cvs2_fisier.py <dosar>
"""
import hashlib
import json
import os
import struct
import sys
import zipfile

DATA = '2026-11-29T18:30:00.000Z'
NUME = 'Raft de cărți'


def canonic(x):
    """JSON canonic: cheile sortate, fără spații, UTF-8 (doar întregi, texte, liste și obiecte, ca în descriere)."""
    return json.dumps(x, sort_keys=True, separators=(',', ':'), ensure_ascii=False).encode('utf-8')


def sha(o):
    return hashlib.sha256(o).hexdigest()


# Descrierea corpusului, pe hârtie.
DOCUMENT = canonic({'schema': 33, 'nume': NUME, 'foi': [{'latime': 300, 'inaltime': 200, 'grosime': 18}], 'piese': []})
MINIATURA = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 200"><path d="M0 0h300v200h-300z"/></svg>'.encode('utf-8')
IMAGINE = bytes(range(256))
DALA = b'CVR1' + bytes(range(16))
HARTA = ('{"dale":["%s",null],"latime":2}' % sha(DALA)).encode('utf-8')
# Rețeaua unui model 3D (ADR 0351 §1): „CVM1”, numărul triunghiurilor (Uint32 LE), apoi cele nouă numere Float32 LE.
RETEA = b'CVM1' + struct.pack('<I', 1) + struct.pack('<9f', 0, 0, 0, 10, 0, 0, 0, 10, 5)

CALE_IMAGINE = 'resurse/imagini/' + sha(IMAGINE)
CALE_DALA = 'resurse/relief/dale/' + sha(DALA)
CALE_HARTA = 'resurse/relief/harti/' + sha(HARTA) + '.json'
CALE_RETEA = 'resurse/modele/' + sha(RETEA) + '.cvm'
RESURSE = [
    {'cale': CALE_IMAGINE, 'fel': 'imagine', 'amprenta': sha(IMAGINE), 'marime': 256, 'tip': 'image/png', 'latimePx': 640, 'inaltimePx': 480},
    {'cale': CALE_DALA, 'fel': 'dala', 'amprenta': sha(DALA), 'marime': 20},
    {'cale': CALE_HARTA, 'fel': 'harta', 'amprenta': sha(HARTA), 'marime': len(HARTA)},
    {'cale': CALE_RETEA, 'fel': 'model', 'amprenta': sha(RETEA), 'marime': 44},
]
OCTETI = {CALE_IMAGINE: IMAGINE, CALE_DALA: DALA, CALE_HARTA: HARTA, CALE_RETEA: RETEA}

greseli = []


def cere(conditie, mesaj):
    if not conditie:
        greseli.append(mesaj)


def manifest(aplicatie, fara_resurse, resurse):
    return {'format': 'cncvs2-proiect', 'versiune': 1, 'aplicatie': aplicatie, 'schema': 33, 'nume': NUME, 'data': DATA,
            'faraResurse': fara_resurse, 'resurse': resurse}


def verifica(dosar, nume, cu_miniatura, resurse, fara_resurse):
    cale = os.path.join(dosar, nume)
    cere(zipfile.is_zipfile(cale), '%s: nu e o arhivă ZIP' % nume)
    with zipfile.ZipFile(cale) as z:
        cere(z.testzip() is None, '%s: o intrare are CRC-ul greșit' % nume)
        cere(z.comment == b'', '%s: arhiva are un comentariu' % nume)
        asteptate = ['cvs2.json', 'document.json'] + (['miniatura.svg'] if cu_miniatura else []) + sorted(r['cale'] for r in resurse)
        cere(z.namelist() == asteptate, '%s: intrările sunt %r, nu %r' % (nume, z.namelist(), asteptate))
        for i in z.infolist():
            cere(i.compress_type == zipfile.ZIP_STORED, '%s: %s nu e stocată' % (nume, i.filename))
            cere(i.date_time == (1980, 1, 1, 0, 0, 0), '%s: %s are data %r' % (nume, i.filename, i.date_time))
            cere(i.extra == b'' and i.comment == b'', '%s: %s are câmpuri în plus' % (nume, i.filename))
        m = z.read('cvs2.json')
        pe_hartie = manifest('corpus', fara_resurse, sorted(resurse, key=lambda r: r['cale']))
        cere(json.loads(m) == pe_hartie, '%s: manifestul e %s' % (nume, m.decode('utf-8')))
        cere(m == canonic(pe_hartie), '%s: manifestul nu e JSON canonic' % nume)
        cere(z.read('document.json') == DOCUMENT, '%s: documentul nu e JSON-ul canonic descris' % nume)
        if cu_miniatura:
            cere(z.read('miniatura.svg') == MINIATURA, '%s: miniatura nu e cea descrisă' % nume)
        for r in resurse:
            o = z.read(r['cale'])
            cere(o == OCTETI[r['cale']], '%s: %s are alți octeți' % (nume, r['cale']))
            cere(r['cale'].split('/')[-1].split('.')[0] == sha(o), '%s: %s nu stă sub amprenta ei' % (nume, r['cale']))
            cere(len(o) == r['marime'], '%s: %s are altă mărime decât în manifest' % (nume, r['cale']))
    return os.path.getsize(cale)


def scrie(dosar, nume, dala, cu_dala=True):
    """Același proiect, scris de Python: comprimat, cu resursele înaintea manifestului."""
    with zipfile.ZipFile(os.path.join(dosar, nume), 'w', zipfile.ZIP_DEFLATED) as z:
        if cu_dala:
            z.writestr(CALE_DALA, dala)
        z.writestr(CALE_HARTA, HARTA)
        z.writestr(CALE_RETEA, RETEA)
        z.writestr('miniatura.svg', MINIATURA)
        z.writestr('document.json', DOCUMENT)
        z.writestr(CALE_IMAGINE, IMAGINE)
        # Manifestul, cu spații și cu altă ordine a cheilor: cititorul îl citește ca JSON, nu ca octeți.
        z.writestr('cvs2.json', json.dumps(manifest('python', False, RESURSE), ensure_ascii=False, indent=2).encode('utf-8'))


def main():
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    dosar = sys.argv[1]
    plin = verifica(dosar, 'proiect.cvs2', True, RESURSE, False)
    mic = verifica(dosar, 'fara-resurse.cvs2', True, [], True)
    verifica(dosar, 'gol.cvs2', False, [], False)
    cere(mic < plin, 'fișierul fără resurse nu e mai mic')
    scrie(dosar, 'din-python.cvs2', DALA)
    scrie(dosar, 'din-python-stricat.cvs2', DALA[:-1] + b'\xff')
    scrie(dosar, 'din-python-fara-dala.cvs2', DALA, cu_dala=False)
    if greseli:
        for g in greseli:
            print('✖ ' + g)
        raise SystemExit(1)
    print('fișierul .cvs2: 3 fișiere ale aplicației, ca pe hârtie; 3 scrise pentru cititorul aplicației')


if __name__ == '__main__':
    main()
