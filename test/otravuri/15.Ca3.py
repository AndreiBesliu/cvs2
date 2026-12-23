# Otrăvurile feliei 15.C↑a-3 (titlul filei, foaia activă pe proiect, proiectul filei neschimbat cu o lucrare pornită; ADR
# 0370 §2, §6; 29.11.2026), alese de autor. Cheia foii active, pe hârtie (setul „unit”); restul, în browser (setul „e2e”,
# build înaintea fiecărei otrăvi), cu mașina simulată pentru lucrarea pornită.
# Nerulată: garda din `creeaza` (`if (ocupat || lucrare) return;`): butonul e oprit, iar un formular cu butonul de
# trimitere oprit nu se trimite nici cu Enter, deci e echivalentă.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


F = 'src/app/foaiaActiva.ts'
A = 'src/app/App.tsx'
P = 'src/app/Proiectele.tsx'
B = 'src/app/proiecteBaza.ts'

o('U01', F, "(proiect === PROIECT_IMPLICIT ? CHEIE_FOAIA : `${CHEIE_FOAIA}:${proiect}`);", "CHEIE_FOAIA;", 'unit', 'o singură cheie a foii active, pentru toate proiectele')
o('U02', F, "(proiect === PROIECT_IMPLICIT ? CHEIE_FOAIA : `${CHEIE_FOAIA}:${proiect}`);", "`${CHEIE_FOAIA}:${proiect}`;", 'unit',
  'proiectul de până acum își pierde foaia ținută (altă cheie)')
o('U03', F, "    const v = stocare?.getItem(cheieFoaie(proiect)) ?? null;", "    const v = stocare?.getItem(CHEIE_FOAIA) ?? null;", 'unit', 'foaia se citește mereu de la proiectul de până acum')
o('U04', F, "    stocare?.setItem(cheieFoaie(proiect), id);", "    stocare?.setItem(CHEIE_FOAIA, id);", 'unit', 'foaia se scrie mereu la proiectul de până acum')

o('E01', A, "useState<string | null>(() => foaiaTinuta(undefined, idProiect));", "useState<string | null>(() => foaiaTinuta());", 'e2e',
  'aplicația citește foaia activă a proiectului de până acum, oricare ar fi proiectul filei')
o('E02', A, "    tineFoaia(id, undefined, idProiect);\n", "    tineFoaia(id);\n", 'e2e', 'aplicația scrie foaia activă la proiectul de până acum')
# 3.Bs (23.12): mutată pe codul de azi (a05d7c991: titlul se pune într-un `Promise.all`, cu legătura contului pe telefon)
o('E03', A, "      m.puneTitlulProiectului(idProiect, t('proiecte.prefix')),\n", "", 'e2e',
  'titlul filei nu mai poartă numele proiectului')
o('E04', P, "      if (id === idProiect) titluProiect(l.find((p) => p.id === id)?.nume ?? null);\n", "", 'e2e', 'după redenumire, titlul filei rămâne cu numele vechi')
o('E05', P, "      if (id === idProiect) titluProiect(l.find((p) => p.id === id)?.nume ?? null);", "      titluProiect(l.find((p) => p.id === id)?.nume ?? null);", 'e2e',
  'redenumirea altui proiect schimbă titlul filei')
o('E06', 'src/app/titluFila.ts', "const ORDINE = ['masina', 'imprimanta', 'proiect'] as const;", "const ORDINE = ['proiect', 'masina', 'imprimanta'] as const;", 'e2e',
  'numele proiectului înaintea procentului lucrării')
o('E07', P, "disabled={ocupat || (lucrare && !aici)} title", "disabled={ocupat} title", 'e2e', '„Deschide” merge și cu lucrarea pornită (reîncărcarea ar opri-o)')
o('E08', P, "disabled={ocupat || (lucrare && !aici)} title", "disabled={ocupat || lucrare} title", 'e2e', '„Înapoi la el” e oprit degeaba')
o('E09', P, "disabled={ocupat || lucrare || lista === null} title={oprit}", "disabled={ocupat || lista === null} title={oprit}", 'e2e',
  '„Creează și deschide” merge și cu lucrarea pornită')
o('E10', P, "        {lucrare ? <p className=\"proiecte-lucrare\" data-testid=\"proiecte-lucrare\" role=\"note\">{t('proiecte.lucrare')}</p> : null}\n", "", 'e2e',
  'nota lucrării pornite lipsește')
o('E11', P, "title={aici ? undefined : oprit}", "title={undefined}", 'e2e', 'butonul oprit nu-și spune motivul')
o('E12', A, "<Proiectele idProiect={idProiect} lucrare={lucrare} asteaptaSalvarea", "<Proiectele idProiect={idProiect} lucrare={false} asteaptaSalvarea", 'e2e',
  'fereastra nu află de lucrarea pornită')
# 3.Bs (23.12): mutată pe codul de azi (ef58d68b3: lista citită întâi, ca un proiect șters să se întoarcă în ea)
o('E13', B, "  const lista = await citesteLista(prefix, id, idb);\n  const p = lista.find((x) => x.id === id);\n  titluProiect(", "  const lista = await citesteLista(prefix, null, idb);\n  const p = lista.find((x) => x.id === id);\n  titluProiect(", 'e2e',
  'un proiect încă nesalvat n-are nume în titlu')
o('E14', P, "const oprit = lucrare ? t('proiecte.lucrare') : undefined;", "const oprit = t('proiecte.lucrare');", 'e2e', 'motivul lucrării, și fără lucrare')

SETURI = {
    'unit': ['test/unit/foi.actiuni.test.ts'],
    'unit2': ['test/unit/foi.actiuni.test.ts', 'test/unit/proiect.fila.test.ts', 'test/unit/proiecte.lista.test.ts'],
}
E2E = ['test/e2e/proiecte.spec.ts', 'test/e2e/fereastra.spec.ts:101']
