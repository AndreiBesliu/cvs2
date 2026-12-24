# Lista de otrăvuri a feliei 28.2↑-20 (proba instabilă `clipboard.spec.ts:146`, ADR 0254 §3): un refuz cerut înaintea
# modulului editării se ține în carcasă și se spune la montare, nu se pierde.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


APP = 'src/app/App.tsx'
SETURI = {}
E2E = ['test/e2e/clipboard.spec.ts']

# 3.Bs (23.12): R01 și R02 mutate pe codul de azi (95bd09833: carcasa ține o listă de refuzuri, `refuzuriAsteptate`, spusă de
# la cel mai nou la montare, nu unul singur)
o('R01', APP, "    else refuzuriAsteptate.current = [...refuzuriAsteptate.current.slice(-15), { id, motiv }];\n", "", 'e2e',
  'refuzul cerut înaintea editării se pierde (ca înainte): Ctrl+X doar citind nu spune nimic')
o('R02', APP, "    for (let i = r.length - 1; i >= 0; i--) if (f(r[i]!.id, r[i]!.motiv)) break;", "    void r;", 'e2e',
  'refuzul ținut nu se spune la montarea editării')
o('R03', APP, "      spuneRefuzul(id, s.motiv);", "      refuzEditare.current?.(id, s.motiv);", 'e2e',
  'refuzul din starea acțiunii ocolește ținerea (calea de până acum)')
