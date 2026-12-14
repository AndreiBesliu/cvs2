# Lista de otrăvuri a feliei 28.8↑y (o pagină a fișei de lucru pe fiecare foaie, la „Toate foile”; ADR 0293, 2b),
# 14.12.2026, alese de autor: paginile din rezultatul „Toate foile” (ordinea, foile identice, fișierele cu amprentele lor,
# foaia fără timp), id-ul și amprentele fiecărei foi în calcul, desenul fiecărei pagini, ruptura de pagină la tipar.
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă a ramurii, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


FL = 'src/ui/fisaLucru.ts'
FT = 'src/ui/FisaLucruTipar.tsx'
DE = 'src/ui/DialogExport.tsx'
EC = 'src/app/ExportConectat.tsx'
AC = 'src/ui/actiuniExportCalcul.ts'
CS = 'src/app/stil.css'

# Paginile (pur).
o('Y01', FL, "amprenta: (f.amprente?.[k] ?? '').slice(0, AMPRENTA_FISA)", "amprenta: (f.amprente?.[k] ?? '').slice(0, 8)", 'fisa',
  'amprenta unui fișier al foii prea scurtă ca s-o compari')
o('Y02', FL, "amprenta: (f.amprente?.[k] ?? '')", "amprenta: (f.amprente?.[0] ?? '')", 'fisa',
  'toate fișierele foii cu amprenta primului')
o('Y03', FL, "      numeFoaie: f.nume, identice: f.identice,", "      numeFoaie: f.nume, identice: [],", 'fisa',
  'foile identice uitate: pagina pare a unei singure foi')
o('Y04', FL, "...(r?.ok ? { fisa: fisaLucru(", "...(r?.ok && false ? { fisa: fisaLucru(", 'fisa',
  'nicio pagină cu tabele, deși timpul e socotit')
# Y05, ancora lărgită pe codul lui 28.8↑z (paginile dopurilor au aceeași ramură fără timp).
o('Y05', FL, "...(r?.ok ? { fisa: fisaLucru({ rezumat: r, operatii: i.operatii, fisiere: [] }) } : { fisa: null, ...(r ? { motiv: r.motiv } : {}) }),", "...(r?.ok ? { fisa: fisaLucru({ rezumat: r, operatii: i.operatii, fisiere: [] }) } : { fisa: null }),", 'fisa',
  'foaia fără timp, fără motivul ei')
o('Y06', FL, "      ...(f.id === undefined ? {} : { idFoaie: f.id }),\n", '', 'fisa',
  'pagina fără id-ul foii: desenul ar fi al foii active')
# Calculul („Toate foile”).
o('C01', AC, "      id: doc.foi[prim.k]?.id ?? '',", "      id: doc.foi[facute[g[g.length - 1] ?? 0]?.k ?? 0]?.id ?? '',", 'foi',
  'id-ul ultimei foi identice, nu al primei')
o('C02', AC, "      deAmprentat.push([intrare.nume, x.octeti]);", "      deAmprentat.push([intrare.nume, new TextEncoder().encode(faraComentarii(x.text))]);", 'foi',
  'amprenta programului fără comentarii, nu a fișierului din arhivă')
# C03 și E02, ancorele mutate pe codul lui 28.8↑z (dopurile, 14.12.2026).
o('C03', AC, "    ...f, amprente: amprenteDin(f.fisiere),", "    ...f, amprente: amprenteDin([...f.fisiere].reverse()),", 'foi',
  'amprentele foii în ordinea inversă a fișierelor')
# Fereastra și tipărirea.
o('E01', DE, "    const pagini: readonly PaginaFisa[] = stare.foi ? paginiFisa(", "    const pagini: readonly PaginaFisa[] = stare.foi && false ? paginiFisa(", 'e2e',
  'cu „Toate foile”, o singură pagină, ca înainte')
o('E02', DE, "foaie: p.dop ? null : await foaiePagina(p.idFoaie)", "foaie: p.dop ? null : await foaiePagina()", 'e2e', 'fiecare pagină cu desenul foii active')
o('E03', EC, "foaieTipar(id === undefined ? doc : doarFoaia(toate, id))", "foaieTipar(doc)", 'e2e',
  'desenul paginii al foii active, oricare ar fi foaia')
o('E04', FT, "{p.arhiva && <p data-fisa-lucru=\"arhiva\">", "{false && <p data-fisa-lucru=\"arhiva\">", 'e2e',
  'pagina nu spune din ce arhivă vin fișierele')
o('E05', FT, "    ? t('export.foi.identice', { foaie: p.numeFoaie, n: p.identice.length + 1, alte: p.identice.join(', ') })", "    ? p.numeFoaie", 'e2e',
  'titlul paginii fără foile identice')
o('E06', CS, "  .fisa-lucru-pagina + .fisa-lucru-pagina {\n    break-before: page;\n  }\n", '', 'e2e',
  'la tipar, foile curg una după alta pe aceeași pagină de hârtie')

SETURI = {'fisa': ['test/unit/export.fisaLucru.test.ts'], 'foi': ['test/unit/export.foi.test.ts']}
E2E = ['test/e2e/export.fisaLucru.spec.ts']
