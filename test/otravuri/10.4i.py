# Otrăvurile feliei 10.4↑i (ochiul cotelor, pe rândul foii; ADR 0330, cererile owner-ului din 29.11.2026), alese de autor.
# Totul e legare în interfață: setul „e2e” (build înaintea fiecărei otrăvi).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


V = 'src/ui/ListaVectori.tsx'
C = 'src/ui/ListaCote.tsx'

o('E01', V, "{(f.cote ?? 0) > 0 ? <Suspense fallback={null}><OchiCote foaie={f.id} /></Suspense> : null}",
  "{f.activa && (f.cote ?? 0) > 0 ? <Suspense fallback={null}><OchiCote foaie={f.id} /></Suspense> : null}", 'e2e', 'ochiul, doar pe foaia activă')
o('E02', V, "{(f.cote ?? 0) > 0 ? <Suspense fallback={null}><OchiCote foaie={f.id} /></Suspense> : null}",
  "{<Suspense fallback={null}><OchiCote foaie={f.id} /></Suspense>}", 'e2e', 'ochiul, și pe o foaie fără cote')
o('E03', V, "{(f.cote ?? 0) > 0 ? <Suspense fallback={null}><OchiCote foaie={f.id} /></Suspense> : null}", "", 'e2e', 'ochiul lipsește de pe rândul foii')
o('E04', C, "      onClick={() => { comutaAscunsa(foaie); }}>\n      <svg", "      onClick={() => { comutaAscunsa(''); }}>\n      <svg", 'e2e', 'ochiul ascunde cotele altei foi')
o('E05', C, "aria-pressed={!ascunsa} aria-label={ochi} title={ochi} data-testid=\"lista-cote-ochi\"", "aria-pressed={ascunsa} aria-label={ochi} title={ochi} data-testid=\"lista-cote-ochi\"", 'e2e',
  'starea ochiului, pe dos')
o('E06', C, "  const ochi = ascunsa ? t('editare.cote.lista.arata') : t('editare.cote.lista.ascunde');", "  const ochi = ascunsa ? t('editare.cote.lista.ascunde') : t('editare.cote.lista.arata');", 'e2e',
  'numele ochiului, pe dos')
o('E07', C, "  const ascunsa = useAscunse().has(foaie);\n  const ochi", "  const ascunsa = useAscunse().has('');\n  const ochi", 'e2e', 'ochiul nu-și vede foaia')

SETURI = {}
E2E = ['test/e2e/cote.panou.spec.ts']
