# Lista de otrăvuri a feliei 28.1↑g (F6 prin zonele aranjamentului, Shift + F6 înapoi; Shift + F10 și tasta Meniu deschid
# meniul de clic dreapta; ADR 0250, ideile turei a opta și a noua), aleasă de autor: alegerea pură a regiunii, verificarea
# drumului din aranjament, mutarea focusului în pagină și meniul din tastatură.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


AR = 'src/ui/aranjament.ts'
AT = 'src/ui/aranjamentAtelier.ts'
RF = 'src/app/regiuniF6.ts'
APP = 'src/app/App.tsx'
ED = 'src/app/Editare.tsx'
SETURI = {'f6': ['test/unit/regiuniF6.test.ts', 'test/unit/aranjament.test.ts', 'test/unit/aranjamentAtelier.test.ts']}
E2E = ['test/e2e/taste.zone.spec.ts']

# Alegerea pură.
o('R01', RF, '  const pas = inapoi ? -1 : 1;', '  const pas = 1;', 'f6', 'Shift + F6 merge tot înainte')
o('R02', RF, '  const start = k < 0 ? (inapoi ? 0 : n - 1) : k;', '  const start = k < 0 ? 0 : k;',
  'f6', 'din afara regiunilor, F6 sare peste prima')
o('R03', RF, '    if (r !== undefined && prezente.has(r)) return r;', '    if (r !== undefined) return r;',
  'f6', 'o regiune care lipsește nu se mai sare')
o('R04', RF, '  for (let i = 1; i <= n; i++) {', '  for (let i = 1; i < n; i++) {',
  'f6', 'cu o singură regiune, F6 nu mai rămâne în ea')
# Verificarea drumului.
o('V01', AR, "  const cerute: string[] = ['meniu', 'desen', 'extensie'];", "  const cerute: string[] = ['desen', 'extensie'];",
  'f6', 'un drum fără meniu trece verificarea')
o('V02', AR, "    else if (pe.has(r)) probleme.push(`drumul lui F6: regiunea „${r}” apare de două ori`);", '    else if (pe.has(r)) { /* nimic */ }',
  'f6', 'o regiune de două ori trece verificarea')
o('V03', AR, '  for (const d of DOCURI) if (a.docuri[d].length > 0) cerute.push(d);', '',
  'f6', 'un doc cu panouri poate lipsi de pe drum')
o('V04', AR, "  if (a.ferestre.length > 1) cerute.push('fereastra');", '',
  'f6', 'fereastra poate lipsi de pe drum')
# Ordinea din aranjamente.
# 3.Bs (23.12): mutată pe codul de azi (5fd4ee244: Insulele au și regiunea `panza`, zoomul pe planșă)
o('A01', AR, "  regiuni: ['meniu', 'fereastra', 'sus', 'extensie', 'desen', 'panza', 'selectie', 'stanga', 'dreapta', 'jos'],",
  "  regiuni: ['meniu', 'fereastra', 'sus', 'extensie', 'desen', 'panza', 'selectie', 'dreapta', 'stanga', 'jos'],",
  'e2e', 'Insulele: panourile în altă ordine decât pe ecran')
o('A02', AT, "  regiuni: ['meniu', 'fereastra', 'sus', 'extensie', 'unelte', 'desen', 'panza', 'selectie', 'dreapta', 'stanga', 'jos'],",
  "  regiuni: ['meniu', 'fereastra', 'sus', 'extensie', 'unelte', 'desen', 'selectie', 'panza', 'dreapta', 'stanga', 'jos'],",
  'e2e', 'Atelierul: butoanele de pe planșă după bara selecției')
# Pagina.
o('P01', RF, "const vazut = (e: Element): boolean => e.getClientRects().length > 0 && e.closest('[hidden],[inert]') === null;",
  'const vazut = (e: Element): boolean => e.getClientRects().length > 0;', 'e2e',
  'o regiune inertă (Proiectarea acoperită de Mașina) primește focusul')
o('P02', RF, '  else if (a instanceof HTMLElement) a.blur();', '', 'e2e', 'F6 nu se mai oprește în desen')
o('P03', RF, "  const curenta = !a || a === document.body ? 'desen'", "  const curenta = !a || a === document.body ? null",
  'e2e', 'din desen, F6 pornește de la început')
o('P04', APP, '        const ordine = aranjament.regiuni, inapoi = e.shiftKey;', '        const ordine = aranjament.regiuni, inapoi = false;',
  'e2e', 'Shift + F6 merge înainte')
o('P05', APP, '<footer className="jos" data-f6="jos">', '<footer className="jos">', 'e2e', 'bara de jos iese de pe drum')
o('P06', APP, '              <div key={String(modal)} className="insula" role="toolbar" aria-label={t(\'bara.selectie\')} data-f6="selectie">',
  '              <div key={String(modal)} className="insula" role="toolbar" aria-label={t(\'bara.selectie\')}>',
  'e2e', 'bara selecției iese de pe drum')
# Meniul din tastatură.
o('M01', ED, "      if (!((e.key === 'F10' && e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey) || e.key === 'ContextMenu')) return;",
  "      if (!(e.key === 'F10' && e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey)) return;",
  'e2e', 'tasta Meniu nu mai deschide meniul')
o('M02', ED, "      if (a instanceof HTMLElement && (a.isContentEditable || a.matches('input, textarea, select') || a.closest('dialog, [role=\"dialog\"], [role=\"menu\"]'))) return;",
  '', 'e2e', 'dintr-un câmp, Shift + F10 deschide meniul')
o('M03', ED, '      const c = s.selectie.length > 0 ? s.cutie : null;', '      const c = null as typeof s.cutie;',
  'e2e', 'meniul nu mai stă lângă selecție')
o('M04', ED, '      setMeniu({ x, y, ex: r.left + x, ey: r.top + y });', '      setMeniu(null);',
  'e2e', 'tasta e primită, dar meniul nu se pune')
o('M05', ED, '      if (performance.now() - dinTasta < 1000) {', '      if (performance.now() - Math.max(0, dinTasta) < 1000) {',
  'e2e', 'oprirea meniului nativ pornește de la 0: clicul dreapta din prima secundă a paginii e înghițit (completul 49047095462)')
