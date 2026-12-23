# Otrăvurile feliei 15.C↑a-2 (lista și fereastra „Proiectele”, ADR 0370 §1, §2, §6; 29.11.2026), alese de autor. Lista pe
# hârtie (setul „unit”): numele, numele liber, numele nou, id-ul nou, înregistrarea, lista refăcută din chei, ordinea.
# Fereastra, baza listei și legăturile, în browser (setul „e2e”, build înaintea fiecărei otrăvi).
# Nerulate: salvarea neașteptată înaintea plecării pe alt proiect (`salvare.current`): se vede doar pe o cursă cu
# IndexedDB, deci proba ar fi instabilă; proiectul filei neținut minte la schimbare (ancora îl duce oricum).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


L = 'src/app/proiecteLista.ts'
B = 'src/app/proiecteBaza.ts'
P = 'src/app/Proiectele.tsx'

o('U01', L, "  const n = text.replace(/\\s+/g, ' ').trim();", "  const n = text.replace(/\\s+/g, ' ');", 'unit', 'numele rămâne cu spații la capete')
o('U02', L, "  const n = text.replace(/\\s+/g, ' ').trim();", "  const n = text.trim();", 'unit', 'spațiile dinăuntru nu se mai strâng')
o('U03', L, "semne(n).length > NUME_MAXIM ? null : n;", "semne(n).length >= NUME_MAXIM ? null : n;", 'unit', 'un nume de exact 80 de caractere e refuzat')
o('U04', L, "semne(n).length > NUME_MAXIM ? null : n;", "n.length > NUME_MAXIM ? null : n;", 'unit', 'lungimea pe unități UTF-16')
o('U05', L, "  if (CONTROL.test(text)) return null;\n", "", 'unit', 'caracterele de control trec în nume')
o('U06', L, "nume.normalize('NFD').replace(/\\p{M}/gu, '').toLowerCase();", "nume.toLowerCase();", 'unit', 'diacriticele despart două nume')
o('U07', L, "nume.normalize('NFD').replace(/\\p{M}/gu, '').toLowerCase();", "nume.normalize('NFD').replace(/\\p{M}/gu, '');", 'unit', 'majusculele despart două nume')
o('U08', L, "  for (let n = 2; ; n++) {\n    const sufix", "  for (let n = 1; ; n++) {\n    const sufix", 'unit', 'copia începe de la „(1)”')
o('U09', L, "  const baza = m ? nume.slice(0, m.index) : nume;", "  const baza = nume;", 'unit', 'copia unei copii adună paranteze')
o('U10', L, "semne(baza).slice(0, NUME_MAXIM - sufix.length).join('').trimEnd() + sufix;", "baza + sufix;", 'unit', 'numele cu „(2)” trece de 80 de caractere')
o('U11', L, "  if (!ocupate.has(cheie(nume))) return nume;\n  const m = SUFIX.exec(nume);", "  const m = SUFIX.exec(nume);", 'unit', 'un nume liber primește și el un număr')
o('U12', L, "  for (let n = 1; ; n++) {\n    const nume = `${prefix} ${n}`;", "  for (let n = 0; ; n++) {\n    const nume = `${prefix} ${n}`;", 'unit', 'primul proiect e „Proiect 0”')
o('U13', L, "    if (!ocupate.has(cheie(nume))) return nume;\n  }\n}\n\n/** Id-ul", "    return nume;\n  }\n}\n\n/** Id-ul", 'unit', 'numele nou nu ocolește numele folosite')
o('U14', L, "    if (esteIdProiect(id) && !ocupate.has(id)) return id;", "    if (esteIdProiect(id)) return id;", 'unit', 'un id deja folosit se dă din nou')
o('U15', L, "typeof o['nume'] === 'string' && numeCurat(o['nume']) === o['nume'] && data", "typeof o['nume'] === 'string' && data", 'unit', 'o înregistrare cu un nume stricat trece')
o('U16', L, "const data = (x: unknown): boolean => x === null ||", "const data = (x: unknown): boolean => x == null ||", 'unit', 'o înregistrare fără dată trece')
o('U17', L, "(typeof x === 'number' && Number.isFinite(x));", "typeof x === 'number';", 'unit', 'o dată NaN trece')
o('U18', L, "esteIdProiect(o['id']) && typeof o['nume']", "typeof o['id'] === 'string' && typeof o['nume']", 'unit', 'o înregistrare cu alt fel de id trece')
o('U19', L, ".filter((k) => esteIdProiect(k) && !stiute.has(k)).sort()", ".filter((k) => !stiute.has(k)).sort()", 'unit', 'o cheie străină intră în listă')
o('U20', L, ".filter((k) => esteIdProiect(k) && !stiute.has(k)).sort()", ".filter((k) => esteIdProiect(k)).sort()", 'unit', 'un proiect din listă intră a doua oară')
o('U21', L, ".filter((k) => esteIdProiect(k) && !stiute.has(k)).sort()", ".filter((k) => esteIdProiect(k) && !stiute.has(k))", 'unit', 'numele depind de ordinea cheilor')
o('U22', L, "nume: numeNou(rez.map((x) => x.nume), prefix), creat: null", "nume: numeNou(lista.map((x) => x.nume), prefix), creat: null", 'unit', 'două proiecte refăcute primesc același nume')
o('U23', L, "export const atins = (p: ProiectListat): number | null => p.schimbat ?? p.creat;", "export const atins = (p: ProiectListat): number | null => p.schimbat;", 'unit', 'un proiect abia făcut stă la urmă')
o('U24', L, "tb === null ? -1 : tb - ta;", "tb === null ? -1 : ta - tb;", 'unit', 'cel mai vechi întâi')
o('U25', L, "if (ta !== tb) return ta === null ? 1 : tb === null ? -1 :", "if (ta !== tb) return ta === null ? -1 : tb === null ? 1 :", 'unit', 'cele fără dată întâi')
o('U26', L, "    return ka < kb ? -1 : ka > kb ? 1 : 0;", "    return 0;", 'unit', 'cele fără dată nu mai stau după nume')

# 3.Bs (23.12): mutată în `citesteLista` (cc751baa1: înaintea citirii ferestrei, `tineMiniatura` cheamă `citesteLista(prefix,
# id)` și pune proiectul filei în listă, deci otrava din `Proiectele.tsx` nu mai schimba nimic); `deschis` ignorat e singurul
# drum prin care proiectul nesalvat intră în listă (E16 lovește același rând, cu altă mutație)
o('E01', B, "  const cuVersiuni = [...await idCuVersiuni(idb), ...(deschis === null ? [] : [deschis])];", "  const cuVersiuni = [...await idCuVersiuni(idb)];", 'e2e',
  'proiectul filei, încă nesalvat, lipsește din listă')
o('E02', P, "    void asteaptaSalvarea().catch(() => undefined).then(() => { treciPeProiect(id); });", "    void asteaptaSalvarea().catch(() => undefined).then(() => { onInchide(); });", 'e2e',
  '„Deschide” doar închide fereastra')
o('E03', P, "    adaugaProiect(numeNouScris, prefix, Date.now())", "    adaugaProiect('', prefix, Date.now())", 'e2e', 'numele scris de om nu ajunge la proiectul nou')
o('E04', P, "onClick={() => { if (aici) onInchide(); else pleacaPe(p.id); }}", "onClick={() => { pleacaPe(p.id); }}", 'e2e', '„Înapoi la el” reîncarcă pagina')
o('E05', P, "window.open(adresaProiect(p.id), '_blank', 'noopener');", "window.open(adresaProiect(idProiect), '_blank', 'noopener');", 'e2e', '„În filă nouă” deschide proiectul filei, nu pe cel ales')
o('E06', P, "    if (numeCurat(redenumit.text) === null) {\n      setRedenumit({ ...redenumit, gresit: true });\n      return;\n    }\n", "", 'e2e',
  'un nume greșit nu mai e spus')
o('E07', P, "    ev.preventDefault();\n    ev.stopPropagation();\n    focusDupa.current = redenumit?.id ?? null;", "    focusDupa.current = redenumit?.id ?? null;", 'e2e',
  'Escape în câmpul numelui închide și fereastra')
# 3.Bs (23.12): mutată pe codul de azi (cc751baa1: lista se pune cu `setToate`, ordonată la randare)
o('E08', P, "      focusDupa.current = id;\n      setRedenumit(null);\n      setToate(l);", "      setRedenumit(null);\n      setToate(l);", 'e2e',
  'după redenumire, focusul se pierde')
o('E09', P, "{aici ? <span className=\"proiect-deschis\" data-deschis=\"\">{t('proiecte.deschis')}</span> : null}", "{null}", 'e2e', 'proiectul deschis nu mai e marcat')
o('E10', P, "  useEscapeFereastra(onInchide);", "  useEscapeFereastra(onInchide, false);", 'e2e', 'Escape nu mai închide fereastra')
o('E11', P, "  useEffect(() => () => { if (focusInapoi instanceof HTMLElement) focusInapoi.focus(); }, [focusInapoi]);\n", "", 'e2e', 'la închidere, focusul nu se întoarce')
# 3.Bs (23.12): mutată pe codul de azi (cc751baa1: numele se judecă doar printre proiectele active, `active(lista)`)
o('E12', B, "{ ...p, nume: numeLiber(curat, active(lista).filter((x) => x.id !== id).map((x) => x.nume)) }", "{ ...p, nume: numeLiber(curat, active(lista).map((x) => x.nume)) }", 'e2e',
  'un proiect își ocupă singur numele')
o('E13', B, "curat === null ? numeNou(nume_, prefix) : numeLiber(curat, nume_), creat: acum", "curat === null ? numeNou(nume_, prefix) : curat, creat: acum", 'e2e',
  'două proiecte cu același nume')
o('E14', B, "numeLiber(curat, nume_), creat: acum, schimbat: null };", "numeLiber(curat, nume_), creat: null, schimbat: null };", 'e2e', 'proiectul nou n-are data facerii')
o('E15', B, "    for (const p of lista.slice(stiute.length)) m.put(p);\n", "", 'e2e', 'proiectele găsite din versiuni nu se scriu în listă')
o('E16', B, "  const cuVersiuni = [...await idCuVersiuni(idb), ...(deschis === null ? [] : [deschis])];", "  const cuVersiuni = [...(deschis === null ? [] : [deschis])];", 'e2e',
  'lista nu se mai reface din versiunile păstrate')
o('E17', B, "    if (esteProiectListat(p)) m.put({ ...p, schimbat: acum } satisfies ProiectListat);\n", "", 'e2e', 'salvarea nu mai e ținută minte în listă')
o('E18', B, "  location.hash = `#proiect=${id}`;\n", "", 'e2e', 'adresa nu urmează proiectul: o filă cu ancoră se întoarce pe proiectul vechi')
# 3.Bs (23.12): mutată pe codul de azi (93307a213: aplicația cheamă `dupaSalvare`, care ține miniatura și abia apoi spune
# listei salvarea, prin `noteazaSalvarea`); otrava taie doar vestea către listă
o('E19', B, "  return noteazaSalvarea(id, acum, prefix, { rev: doc.rev, actiune });", "  return Promise.resolve();", 'e2e',
  'aplicația nu mai spune listei când s-a salvat proiectul')
# 3.Bs (23.12): mutată pe codul de azi (c03286167: în `ORIUNDE` a intrat și `vedere.salveaza-fisier`, după `vedere.proiecte`)
o('E20', 'src/app/App.tsx', "'vedere.setari', 'vedere.proiecte', 'vedere.salveaza-fisier',", "'vedere.setari', 'vedere.salveaza-fisier',", 'e2e',
  'din fereastra Mașina, Ctrl+O nu mai deschide Proiectele')
o('E21', 'src/app/Editare.tsx', "    } else if (id === 'proiecte') {\n      refButonCont.current?.focus();\n      p.onProiecte?.();\n", "    } else if (id === 'proiecte') {\n      refButonCont.current?.focus();\n", 'e2e',
  'rândul din meniul contului nu deschide nimic')
o('E22', 'src/ui/scurtaturi.ts', "  ['Ctrl+O', 'vedere.proiecte'],\n", "", 'e2e', 'Ctrl+O nu mai deschide fereastra')
o('E23', 'src/app/Editare.tsx', "            {id === 'proiecte' ? <kbd>Ctrl+O</kbd> : null}\n", "", 'e2e', 'rândul din meniu nu-și mai arată tasta')
o('E24', 'src/app/proiecte.css', '  min-width: 0;\n  font-size: var(--fs-3);\n  overflow-wrap: anywhere;\n', '  min-width: 0;\n  font-size: var(--fs-3);\n  white-space: nowrap;\n', 'e2e', 'un nume lung iese din fereastră pe telefon')

SETURI = {
    'unit': ['test/unit/proiecte.lista.test.ts'],
    'unit2': ['test/unit/proiecte.lista.test.ts', 'test/unit/proiect.fila.test.ts', 'test/unit/meniuCont.test.ts', 'test/unit/manual.test.ts'],
}
E2E = ['test/e2e/proiecte.spec.ts', 'test/e2e/cont.spec.ts:29']
# 3.Bs (23.12): ancorele unor otrăvuri, mutate pe codul de azi de triaj (doar spațiile sau fișierul s-au schimbat, ori ancora apărea de mai multe ori): E24.
