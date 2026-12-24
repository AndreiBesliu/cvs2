# Lista de otrăvuri a feliei 28.1↑t (comutatorul Ghidaje; ADR 0250, răspunsul owner-ului din 14.12), aleasă de autor:
# ascunderea pe ecran, ținerea în browser, ghidajul nou care le arată, butonul doar cât sunt ghidaje, lipirea de ele.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


ED = 'src/app/Editare.tsx'
GV = 'src/app/ghidajeVazute.ts'
SETURI = {}
E2E = ['test/e2e/ghidaje.ascunse.spec.ts']

o('T01', ED, "  const ghidajeVazute = ghidajeAscunsePe ? FARA_GHIDAJE : ghidaje;", "  const ghidajeVazute = ghidaje;", 'e2e',
  'ghidajele ascunse se văd mai departe')
o('T02', GV, "    if (ascunse) stocare?.setItem(cheieGhidaje(proiect), '1');", "    if (ascunse) void proiect;", 'e2e',
  'alegerea nu se ține după reîncărcare')
o('T03', ED, "onNou={(axa, poz) => { arataGhidajele(true); scrieGhidaje(", "onNou={(axa, poz) => { scrieGhidaje(", 'e2e',
  'un ghidaj nou nu le arată din nou')
o('T04', ED, "            {ghidaje.length > 0 ? (\n              <button type=\"button\" className=\"aliniaza\" aria-pressed={!ghidajeAscunsePe}",
  "            {ghidaje.length >= 0 ? (\n              <button type=\"button\" className=\"aliniaza\" aria-pressed={!ghidajeAscunsePe}", 'e2e',
  'butonul apare și fără ghidaje')
# 3.Bs (23.12): T05 și T06 mutate pe codul de azi (e56281946: țintele lipirii sar și formele de pe straturile ascunse,
# `faraLipire` și `ascunsePeEcran`, în locul lui `alese` și `new Set()`)
o('T05', ED, "  const tinte = useMemo(() => tinteFoaie(doc, faraLipire, !ghidajeAscunsePe, indexFoaie)",
  "  const tinte = useMemo(() => tinteFoaie(doc, faraLipire, true, indexFoaie)", 'e2e', 'formele se lipesc de ghidajele ascunse')
o('T06', ED, "  const tinteToate = useMemo(() => tinteFoaie(doc, ascunsePeEcran, !ghidajeAscunsePe, indexFoaie)",
  "  const tinteToate = useMemo(() => tinteFoaie(doc, ascunsePeEcran, true, indexFoaie)", 'e2e', 'desenul se lipește de ghidajele ascunse')
