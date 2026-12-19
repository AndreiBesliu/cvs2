# Lista de otrăvuri a feliei 28.2↑-16 (recenzia lui 28.2↑-13, ADR 0254 §2, punctul 4), aleasă de autor: un meniu deschis are
# mereu focusul în bară sau în meniuri (titlul îl ia la deschiderea cu mausul și la trecerea pe alt titlu, rândul la trecerea
# mausului), iar focusul plecat în altă parte, sau aplicația inertă, îl închide.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


BM = 'src/app/BaraMeniuri.tsx'
SETURI = {}
E2E = ['test/e2e/clasic.meniuri.spec.ts', 'test/e2e/pen.spec.ts']

o('H01', BM, "    if (!cuTastatura) titluri()[k]?.focus();\n", "", 'e2e',
  'deschis cu mausul (sau trecut pe alt titlu), meniul lasă focusul unde era: pe `body`, Escape aruncă calea Pen')
o('H02', BM, "    document.addEventListener('focusout', pleaca, true);\n", "", 'e2e',
  'focusul plecat (paleta, un clic pe pânză) nu închide meniul')
# H03 (fără observatorul lui `inert`) a scăpat: bara devenită inertă își pierde focusul, deci `focusout` închide oricum
# meniul (proba o cere); observatorul era de prisos, scos, iar H03 retrasă.
o('H04', BM, "onPointerEnter={(e) => { e.currentTarget.focus(); peDeasupra?.(); }}", "onPointerEnter={() => { peDeasupra?.(); }}", 'e2e',
  'mausul pe un rând nu-l focusează: rândul focusat de dinainte poate dispărea sub el')
# H05 (relatedTarget din meniu luat drept plecat) a scăpat: verificarea de după mutare vede oricum focusul înăuntru;
# întoarcerea timpurie era de prisos, scoasă, iar H05 retrasă.
o('H06', BM, "      if (inauntru(document.activeElement)) return;", "      return;", 'e2e',
  'focusul plecat din bară (sau bara inertă) nu închide meniul')
o('H07', BM, "onPointerEnter={(e) => { e.currentTarget.focus(); setSub(l.sub); }}>", "onPointerEnter={() => { setSub(l.sub); }}>", 'e2e',
  'mausul pe titlul unui submeniu nu-l focusează')
