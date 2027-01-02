# Lista de otrăvuri a feliei 28.8↑u („Tipărește fișa de lucru”, ADR 0293), 29.11.2026, alese de autor: rândurile fișei din
# rezumatul jobului (ordinea, timpii, amprenta), datele ferestrei unite după cheie, tipărirea (chemată o dată, fișa ascunsă
# pe ecran și singură la tipar, plecată după `afterprint`), desenul foii.
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă a ramurii, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


FL = 'src/ui/fisaLucru.ts'
FT = 'src/ui/FisaLucruTipar.tsx'
DE = 'src/ui/DialogExport.tsx'
EC = 'src/app/ExportConectat.tsx'
CS = 'src/app/stil.css'

# Calculul (pur).
o('U01', FL, "    operatii: r.peOperatie.map((p, k) => {", "    operatii: [...r.peOperatie].reverse().map((p, k) => {", 'fisa',
  'operațiile în ordinea inversă tăierii')
o('U02', FL, "    scule: r.peScula.map((s, k) => ({ nr: k + 1,", "    scule: r.peScula.map((s, k) => ({ nr: k,", 'fisa',
  'frezele numărate de la 0')
# U03, ancora lărgită pe codul lui 28.8↑z (paginile dopurilor au aceeași felie a amprentei, 14.12.2026).
o('U03', FL, "fisiere: i.fisiere.map((f) => ({ nume: f.nume, amprenta: f.sha256.slice(0, AMPRENTA_FISA) })),", "fisiere: i.fisiere.map((f) => ({ nume: f.nume, amprenta: f.sha256.slice(0, 8) })),", 'fisa',
  'amprenta prea scurtă ca s-o compari')
o('U04', FL, "freza: d?.freza ?? '—'", "freza: d?.freza ?? ''", 'fisa', 'o operație fără rând, cu freza goală')
o('U05', FL, "    restul: r.restul.secunde,\n    total: r.total.secunde,", "    restul: r.restul.secunde,\n    total: r.total.secunde - r.restul.secunde,", 'fisa',
  'timpul întreg fără pornire și final')
# Fereastra și tipărirea.
o('E01', DE, "m.set(o.cheie, { nume: o.descriere, freza: `T${sau(p.numarScula)} Ø${diametru(p.diametruScula)}`",
  "m.set(o.cheie, { nume: o.cheie, freza: `T${sau(p.numarScula)} Ø${diametru(p.diametruScula)}`", 'e2e', 'operațiile cu cheia, nu cu numele')
o('E02', DE, "freza: `T${sau(p.numarScula)} Ø${diametru(p.diametruScula)}`, adancime: hartieRandului",
  "freza: `T${sau(p.diametruScula)} Ø${diametru(p.numarScula)}`, adancime: hartieRandului", 'e2e', 'freza cu T-ul și Ø-ul încurcate')
o('E03', DE, ": [{ nume: stare.nume ?? '', sha256: stare.sha256 }],", ": [{ nume: stare.nume ?? '', sha256: '' }],", 'e2e',
  'fișierul fără amprentă')
o('E04', DE, "z0={t(z0 === 'sus' ? 'export.lista.z0.sus' : 'export.lista.z0.jos')}", "z0={t(z0 === 'sus' ? 'export.lista.z0.jos' : 'export.lista.z0.sus')}", 'e2e',
  'Z0 întors')
# E05 și E08, ancorele mutate pe codul lui 28.8↑y (paginile fișei, 14.12.2026).
o('E05', FT, "    void Promise.all(imagini.map((i) => i.decode().catch(() => undefined))).then(() => { if (viu) window.print(); });",
  "    void Promise.all(imagini.map((i) => i.decode().catch(() => undefined)));", 'e2e', 'tipărirea nu se cheamă')
o('E06', FT, "    window.addEventListener('afterprint', gata);\n", '', 'e2e', 'fișa rămâne după tipărire')
o('E07', CS, "  body > :not(.raport-foi-tipar, .fisa-lucru-tipar) {", "  body > :not(.raport-foi-tipar) {", 'e2e',
  'la tipar, fișa ascunsă cu restul paginii')
o('E08', CS, "/* Fișa de lucru (ADR 0293, feliile 28.8↑u și 28.8↑y) stă sub `body` doar cât ține tipărirea; pe ecran nu se vede. */\n.fisa-lucru-tipar {\n  display: none;\n}\n", '', 'e2e',
  'fișa se vede pe ecran, peste aplicație')
o('E09', EC, "desen: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`", "desen: null", 'e2e', 'fișa fără desenul foii')

SETURI = {'fisa': ['test/unit/export.fisaLucru.test.ts']}
E2E = ['test/e2e/export.fisaLucru.spec.ts']
