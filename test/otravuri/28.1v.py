# Lista de otrăvuri a feliei 28.1↑v (felia 11 din auditul din 21.12): câmpul ghidajului aplicat la ieșire, Escape în
# dialogul importului și în fereastra reliefului prin ascultătorul comun, focusul întors pe butonul care a deschis fereastra,
# focusul meniului foii și al întrebării „Șterge foaia”, pânza refăcută la altă densitate de pixeli, Spațiul uitat la Alt+Tab.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


R = 'src/canvas/Rigle.tsx'
P = 'src/canvas/Panza.tsx'
F = 'src/ui/focusInapoi.ts'
M = 'src/ui/MeniuFoaie.tsx'
SETURI = {}
E2E = ['test/e2e/tastatura.focus.spec.ts', 'test/e2e/clasic.foi.spec.ts']

o('V01', R, "            onBlur={aplica} />", "            onBlur={() => { setEditat(null); }} />", 'e2e',
  'ieșirea din câmpul ghidajului aruncă valoarea scrisă')
o('V02', R, "              else if (e.key === 'Escape') setEditat(null);", "              else if (e.key === 'Escape') aplica();", 'e2e',
  'Escape în câmpul ghidajului aplică valoarea')
o('V04', 'src/ui/DialogImport.tsx', "  useEscapeFereastra(onInchide);", "  useEscapeFereastra(onInchide, false);", 'e2e',
  'Escape nu mai închide dialogul importului')
o('V06', F, "    ultim = a instanceof HTMLElement && a !== document.body ? a : null;", "", 'e2e',
  'focusul nu se mai întoarce pe butonul care a deschis fereastra')
o('V07', F, "    if (poate(ultim)) ultim.focus({ preventScroll: true });", "", 'e2e',
  'fereastra plecată nu întoarce focusul (exportul deschis din tastatură)')
# V03 (garda câmpului ghidajului) și V08 (amânarea întoarcerii focusului) au scăpat: codul lor era de prisos și a plecat.
# V05 e otrava de mai jos (Escape fără `stopPropagation`), scoasă ca practic echivalentă. V15 a fost ascultătorul densității
# pus întâi în pânză; codul s-a mutat în `densitate.ts` înaintea commit-ului, deci otrava n-a intrat în listă (densitatea are
# acum proba unitară și otrava ei în 28.1v-3).
# V06, V07, V09–V11 și V13, mutate în 28.1↑v-3 pe codul rescris (focusul ținut doar din tastatură, meniul foii).
# Escape fără `stopPropagation` în ascultătorul comun (`escapeFereastra.ts`) scapă, practic echivalent: `preventDefault`
# oprește singur tastele desenului (`defaultPrevented`).
o('V09', M, "    if (!r || (!confirma && !focus && !renuntat)) return;", "    if (!r || !confirma) return;", 'e2e',
  'meniul foii deschis din ⋯ nu ia focusul, deci Escape nu-l închide')
o('V10', M, "    if (!r || (!confirma && !focus && !renuntat)) return;", "    if (!r) return;", 'e2e',
  'meniul foii din filele Clasicului ia focusul de pe filă (săgețile nu mai trec pe altă filă)')
o('V11', M, "    if (buton?.isConnected && buton.checkVisibility()) buton.focus({ preventScroll: true });", "", 'e2e',
  'Escape în meniul foii nu întoarce focusul pe ⋯')
o('V12', M, "        rand.current?.querySelector<HTMLButtonElement>('[data-meniu-foaie-articol=\"sterge-nu\"]')?.focus();", "", 'e2e',
  'întrebarea „Șterge foaia” de pe rândul foii nu ia focusul')
o('V13', M, "      if (renunta.current) rand.current?.querySelector<HTMLButtonElement>('[data-meniu-foaie-articol=\"foaie.sterge\"]')?.focus();", "", 'e2e',
  'după „Renunță” pe rândul foii, focusul nu se întoarce pe ștergere')
o('V14', P, "    addEventListener('resize', reia);", "", 'e2e',
  'pânza nu se reface la altă densitate de pixeli')
o('V16', 'src/app/ModUrechi.tsx', "    window.addEventListener('blur', uita);", "", 'e2e',
  'modul urechilor nu uită Spațiul la Alt+Tab')
o('V17', 'src/app/ModUrechi.tsx', "    document.addEventListener('visibilitychange', uita);", "", 'e2e',
  'modul urechilor nu uită Spațiul când fila trece în fundal')
