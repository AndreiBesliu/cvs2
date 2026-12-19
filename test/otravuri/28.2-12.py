# Lista de otrăvuri a feliei 28.2↑-12 (recenzia lui 28.2↑-3, ADR 0254 §2), aleasă de autor: Alt + o literă nu e scurtătura
# literei, tastele rândurilor vin și din tabelul scurtăturilor, focusul pleacă de pe bară după un rând ales cu mausul, un
# meniu își ține Escape și Enter față de calea Pen-ului, motivul lui „Salvează ca rol…”. Mărunțișurile lui -11 au otrăvurile
# lor în 28.2-11.py (F02 cade din nou).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


SC = 'src/ui/scurtaturi.ts'
BM = 'src/app/BaraMeniuri.tsx'
ED = 'src/app/Editare.tsx'
MC = 'src/app/meniuriClasic.ts'
SETURI = {'unit': ['test/unit/scurtaturi.test.ts']}
E2E = ['test/e2e/clasic.meniuri.spec.ts', 'test/e2e/imprimanta.spec.ts']

o('K01', SC, "  return `${e.ctrlKey || e.metaKey ? 'Ctrl+' : ''}${e.altKey ? 'Alt+' : ''}${e.shiftKey ? 'Shift+' : ''}${e.key.toUpperCase()}`;",
  "  return `${e.ctrlKey || e.metaKey ? 'Ctrl+' : ''}${e.shiftKey ? 'Shift+' : ''}${e.key.toUpperCase()}`;", 'unit',
  'Alt+T e T: deschide meniul Trasee și comută și „Arată traseul”')
o('K02', SC, "  return `${e.ctrlKey || e.metaKey ? 'Ctrl+' : ''}${e.altKey ? 'Alt+' : ''}${e.shiftKey ? 'Shift+' : ''}${e.key.toUpperCase()}`;",
  "  return `${e.ctrlKey || e.metaKey ? 'Ctrl+' : ''}${e.shiftKey ? 'Shift+' : ''}${e.key.toUpperCase()}`;", 'e2e',
  'în browser: Alt+T comută „Arată traseul”')
o('T01', BM, "      return { id, nume, tasta: e.tasta ?? tastaActiunii(id), motiv:", "      return { id, nume, tasta: e.tasta, motiv:", 'e2e',
  'rândurile meniurilor fără tastele din tabelul scurtăturilor (Copiază, Duplică, Șterge, Arată traseul)')
o('F01', BM, "    else if (document.activeElement instanceof HTMLElement && bara.current?.contains(document.activeElement)) document.activeElement.blur();\n",
  "", 'e2e', 'după un rând ales cu mausul, focusul rămâne pe titlul meniului')
o('P01', ED, ", dialog, [role=\"menu\"], [role=\"menubar\"]') !== null) return;", ", dialog') !== null) return;", 'e2e',
  'cu o cale Pen începută, Enter și Escape din meniu ajung la cale')
o('R01', MC, "motiv: 'clasic.motiv.fara-rol' },", "motiv: 'motiv.nicio-selectie' },", 'e2e',
  '„Salvează ca rol…” spune „Selectează întâi ceva.” oricum')
o('I01', 'src/app/PanouImprimanta.tsx', "scrieInaltimi={scrieInaltimi ? (m) => { scrieInaltimi((d) => comandaInaltimi(d, m)); } : null}",
  "scrieInaltimi={scrieInaltimi ? () => { scrieInaltimi(() => null); } : null}", 'e2e',
  'înălțimea de imprimare nu se mai scrie în proiect (locul în pornire)')
