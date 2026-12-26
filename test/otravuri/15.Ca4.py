# Otrăvurile feliei 15.C↑a-4 („Duplică” și „Proiecte șterse”, coșul de 30 de zile; ADR 0370 §6, §8; 29.11.2026), alese de
# autor. Coșul pe hârtie (setul „unit”): înregistrarea unui proiect șters, lista fără cele șterse, zilele rămase, ce
# pleacă de tot. Fereastra și baza listei, în browser (setul „e2e”, build înaintea fiecărei otrăvi).
# Nerulate: salvarea neașteptată înaintea copierii proiectului filei (se vede doar pe o cursă cu IndexedDB); garda
# „deschis” din `stergeDeTot` (un proiect din „Proiecte șterse” nu poate fi deschis în altă filă: deschis, se întoarce în
# listă); ștergerea din magazinul `versiuni` al listei (gol până la felia c); ordinea „întâi coșul, apoi resursele” (cele
# rămase fără proiect pleacă oricum la curățarea următoare).
# Ancorele U01, U02, E01, E22 și E23, aduse la zi după felia a-5 (înregistrarea are și foaia pe scurt și desenul; copia le
# ia; proiectul readus își ține tot ce avea).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


L = 'src/app/proiecteLista.ts'
B = 'src/app/proiecteBaza.ts'
P = 'src/app/Proiectele.tsx'
A = 'src/app/App.tsx'

o('U01', L, "\n    && (o['sters'] === undefined || (typeof o['sters'] === 'number' && Number.isFinite(o['sters'])))\n", "\n", 'unit',
  'orice `sters` trece drept înregistrare')
o('U02', L, "(typeof o['sters'] === 'number' && Number.isFinite(o['sters'])))\n", "typeof o['sters'] === 'number')\n", 'unit', 'NaN și infinitul trec drept clipa ștergerii')
o('U03', L, "lista.filter((p) => p.sters === undefined);", "[...lista];", 'unit', 'proiectele șterse rămân în lista din fereastră')
o('U04', L, ".sort((a, b) => (b.sters ?? 0) - (a.sters ?? 0));", ".sort((a, b) => (a.sters ?? 0) - (b.sters ?? 0));", 'unit', 'cel mai vechi șters, întâi')
o('U05', L, "lista.filter((p) => p.sters !== undefined).sort(", "[...lista].sort(", 'unit', '„Proiecte șterse” le are și pe cele neșterse')
o('U06', L, "Math.max(0, Math.ceil((p.sters + ZILE_COS * ZI_MS - acum) / ZI_MS))", "Math.max(0, Math.floor((p.sters + ZILE_COS * ZI_MS - acum) / ZI_MS))", 'unit',
  'o zi începută nu se mai numără')
o('U07', L, "return Math.min(ZILE_COS, Math.max(0, Math.ceil((p.sters + ZILE_COS * ZI_MS - acum) / ZI_MS)));",
  "return Math.max(0, Math.ceil((p.sters + ZILE_COS * ZI_MS - acum) / ZI_MS));", 'unit', 'cu ceasul dat înapoi, peste 30 de zile')
o('U08', L, "return Math.min(ZILE_COS, Math.max(0, Math.ceil((p.sters + ZILE_COS * ZI_MS - acum) / ZI_MS)));",
  "return Math.min(ZILE_COS, Math.ceil((p.sters + ZILE_COS * ZI_MS - acum) / ZI_MS));", 'unit', 'după termen, zile negative')
o('U09', L, "  if (p.sters === undefined) return null;\n", "  if (p.sters === undefined) return ZILE_COS;\n", 'unit', 'un proiect neșters are zile de numărat')
o('U10', L, "p.sters + ZILE_COS * ZI_MS <= acum).map(", "p.sters + ZILE_COS * ZI_MS < acum).map(", 'unit', 'exact la capăt, proiectul încă nu pleacă')
o('U11', L, "p.sters + ZILE_COS * ZI_MS <= acum).map(", "p.sters + ZILE_COS * ZI_MS <= acum + ZI_MS).map(", 'unit', 'proiectul pleacă cu o zi mai devreme')
o('U12', L, "export const ZILE_COS = 30;", "export const ZILE_COS = 7;", 'unit', 'coșul ține 7 zile')
o('U13', L, "  const stiute = new Set(lista.map((x) => x.id));", "  const stiute = new Set(lista.filter((x) => x.sters === undefined).map((x) => x.id));", 'unit',
  'lista refăcută din versiuni readuce un proiect șters, cu alt nume')

# Duplică
o('E01', B, "nume: numeLiber(sursa.nume, active(lista).map((x) => x.nume)), creat: acum, schimbat: null,", "nume: sursa.nume, creat: acum, schimbat: null,", 'e2e',
  'copia poartă numele originalului')
o('E02', B, "    if (ultima) m.put(ultima.value, [copie.id, (ultima.key as [string, number])[1]]);\n", "", 'e2e', 'copia e goală')
o('E03', B, "m.openCursor(versiunile(id), 'prev')", "m.openCursor(versiunile(id))", 'e2e', 'copia ia prima versiune, nu ultima')
o('E04', B, "[copie.id, (ultima.key as [string, number])[1]]", "[copie.id, 1]", 'e2e', 'copia își pierde numărul versiunii')
o('E05', P, "if (c) setStare(t('proiecte.stare.copie', { copie: c.nume, nume: p.nume }));", "if (c) setStare(t('proiecte.stare.copie', { copie: p.nume, nume: c.nume }));", 'e2e',
  'mesajul copiei, cu numele pe dos')

# Șterge
o('E06', B, "  if (await eDeschis(id)) return 'deschis';\n  const p = await scrie((lista) => {", "  const p = await scrie((lista) => {", 'e2e',
  'un proiect deschis în altă filă se șterge')
o('E07', B, "return x && x.sters === undefined ? { ...x, sters: acum } : null;", "return x && x.sters === undefined ? { ...x, sters: 0 } : null;", 'e2e',
  'proiectul șters n-are clipa ștergerii: pleacă la prima pornire')
o('E08', B, ".some((l) => l.name === numeBlocare(id));", ".some((l) => l.name === numeBlocare('proiect'));", 'e2e', 'blocarea căutată e a altui proiect')
o('E09', B, "((await locks.query()).held ?? [])", "((await locks.query()).pending ?? [])", 'e2e', 'se citesc blocările cerute, nu cele ținute')
o('E10', B, "if (localStorage.getItem(CHEIE_PROIECT) === id) localStorage.setItem(CHEIE_PROIECT, fila);", "", 'e2e',
  'proiectul șters rămâne „ultimul deschis”: o filă nouă se deschide pe el')
o('E11', B, "if (localStorage.getItem(CHEIE_PROIECT) === id) localStorage.setItem(CHEIE_PROIECT, fila);", "localStorage.setItem(CHEIE_PROIECT, fila);", 'e2e',
  'orice ștergere mută „ultimul deschis”')
o('E12', P, "    sterge(p.id, prefix, Date.now(), idProiect).then((r) => {", "    sterge(p.id, prefix, Date.now()).then((r) => {", 'e2e',
  'fereastra nu spune din ce filă s-a șters')
o('E13', P, "disabled={aici} title={aici ? t('proiecte.sterge.aici') : undefined}", "disabled={false} title={aici ? t('proiecte.sterge.aici') : undefined}", 'e2e',
  '„Șterge” merge și pe proiectul filei')
o('E14', P, "disabled={aici} title={aici ? t('proiecte.sterge.aici') : undefined}", "disabled={aici} title={undefined}", 'e2e', 'butonul oprit nu-și spune motivul')
o('E15', P, "    sterge(p.id, prefix, Date.now(), idProiect).then((r) => {\n      if (r === 'deschis') {\n        setEroare(t('proiecte.sterge.deschis', { nume: p.nume }));\n",
  "    sterge(p.id, prefix, Date.now(), idProiect).then((r) => {\n      if (r === 'deschis') {\n", 'e2e', 'refuzul ștergerii nu-și spune motivul')
o('E16', P, "if (r === 'ok') setStare(t('proiecte.stare.sters', { nume: p.nume, zile: ZILE_COS }));", "if (r === 'ok') setStare('');", 'e2e', 'ștergerea nu spune unde a ajuns proiectul')
# 3.Bs (23.12): mutată pe codul de azi (be9f5404c: `curata` golește și panoul fișierului, versiunile, schimbarea, conflictul)
o('E17', P, "const curata = (): void => { setEroare(''); setStare('');", "const curata = (): void => { setStare('');", 'e2e',
  'refuzul vechi rămâne scris după o ștergere reușită')
o('E18', P, "      cutie.current.querySelector<HTMLElement>('[data-buton=\"deschide\"], [data-buton=\"inchide\"]')?.focus();\n", "", 'e2e',
  'după ștergere, focusul cade pe pagină')

# Numele printre proiectele din listă, nu și cele șterse
o('E19', B, "numeLiber(curat, active(lista).filter((x) => x.id !== id).map((x) => x.nume))", "numeLiber(curat, lista.filter((x) => x.id !== id).map((x) => x.nume))", 'e2e',
  'redenumirea ocolește numele unui proiect șters')
o('E20', B, "    const nume_ = active(lista).map((x) => x.nume);", "    const nume_ = lista.map((x) => x.nume);", 'e2e', 'un proiect nou ocolește numele unui proiect șters')
o('E21', P, "placeholder={lista ? numeNou(lista.map((p) => p.nume), prefix) : ''}", "placeholder={toate ? numeNou(toate.map((p) => p.nume), prefix) : ''}", 'e2e',
  'numele propus ocolește numele unui proiect șters')

# Readu-l
o('E22', B, "    return { ...rest, nume: numeLiber(x.nume, active(lista).map((y) => y.nume)) };",
  "    return { ...rest, nume: x.nume };", 'e2e', 'proiectul readus ia un nume deja folosit')
o('E23', B, "    return { ...rest, nume: numeLiber(x.nume, active(lista).map((y) => y.nume)) };",
  "    return { ...x, nume: numeLiber(x.nume, active(lista).map((y) => y.nume)) };", 'e2e', 'proiectul readus rămâne șters')
o('E24', P, "if (x) setStare(t('proiecte.stare.readus', { nume: x.nume }));", "if (x) setStare(t('proiecte.stare.readus', { nume: p.nume }));", 'e2e',
  'mesajul readucerii, cu numele vechi')
o('E25', B, "  titluProiect((p?.sters === undefined ? p : await readu(id, prefix, idb))?.nume ?? null);", "  titluProiect(p?.nume ?? null);", 'e2e',
  'un proiect șters, deschis din nou, rămâne în „Proiecte șterse”')

# Șterge de tot
o('E26', B, "    tx.objectStore(VERSIUNI).delete(versiunile(id));\n    await gata(tx);\n  } finally {\n    v.close();", "    await gata(tx);\n  } finally {\n    v.close();", 'e2e',
  'versiunile proiectului șters de tot rămân în browser')
o('E27', B, "    tx.objectStore(PROIECTE).delete(id);\n", "", 'e2e', 'proiectul șters de tot rămâne în „Proiecte șterse”')
o('E28', P, "data-buton=\"sterge-de-tot\" onClick={() => { setIntrebare(p.id); }}", "data-buton=\"sterge-de-tot\" onClick={() => { stergeDeTotProiectul(p); }}", 'e2e',
  '„Șterge de tot…” șterge fără întrebare')
o('E29', P, "data-buton=\"nu-sterge\" onClick={() => { setIntrebare(null); }}", "data-buton=\"nu-sterge\" onClick={() => { stergeDeTotProiectul(p); }}", 'e2e',
  '„Renunță” șterge de tot')
o('E30', P, "<p>{t('proiecte.sterge-de-tot.intrebare', { nume: p.nume })}</p>", "<p>{t('proiecte.sterge-de-tot.intrebare', { nume: '' })}</p>", 'e2e',
  'întrebarea nu spune ce proiect se șterge')

# Coșul, la pornire
o('E31', 'src/app/curatareResurse.ts', "  await golesteCosul(Date.now(), t('proiecte.prefix')).catch(cadere);", '  await Promise.resolve();', 'e2e', 'coșul nu se mai golește la pornire')
o('E32', B, "deGolit(await citesteLista(prefix, null, idb), acum)", "(await citesteLista(prefix, null, idb)).filter((p) => p.sters !== undefined).map((p) => p.id)", 'e2e',
  'la pornire pleacă tot coșul, și proiectele șterse de curând')
o('E33', B, "    if ((await stergeDeTot(id, idb)) === 'ok') plecate += 1;", "    plecate += 1;", 'e2e', 'proiectele vechi din coș se numără, dar nu se șterg')

# Fereastra
o('E34', P, "  const lista = toate ? ordonate(active(toate)) : null;", "  const lista = toate ? ordonate(toate) : null;", 'e2e', 'proiectele șterse rămân în listă')
o('E35', P, "  const cosul = toate ? sterse(toate) : [];", "  const cosul: ProiectListat[] = [];", 'e2e', '„Proiecte șterse” nu apare')
o('E36', P, "{zile > 0 ? t('proiecte.sterse.zile', { n: zile }) : t('proiecte.sterse.azi')}", "{t('proiecte.sterse.zile', { n: ZILE_COS })}", 'e2e',
  'rândul spune mereu 30 de zile')
o('E37', P, "<summary>{t('proiecte.sterse', { cate: cosul.length })}</summary>", "<summary>{t('proiecte.sterse', { cate: toate?.length ?? 0 })}</summary>", 'e2e',
  'numărul din titlul „Proiecte șterse” le socotește pe toate')

SETURI = {
    'unit': ['test/unit/proiecte.lista.test.ts'],
}
E2E = ['test/e2e/proiecte.spec.ts']
