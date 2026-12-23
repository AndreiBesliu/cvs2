# Lista de otrăvuri a feliei 28.1↑h (zona „mesaj”: numele acțiunii care a schimbat documentul, cu „Anulează” lângă el, jos
# în mijlocul zonei libere; ADR 0250, ideile turei a noua), aleasă de autor: alegerea mesajului, ceasul, locul, butonul și
# Escape-ul dialogului de rezervă (scos din pornire).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


APP = 'src/app/App.tsx'
ED = 'src/app/Editare.tsx'
CSS = 'src/app/stil.css'
SETURI = {}
E2E = ['test/e2e/mesaj.zona.spec.ts', 'test/e2e/escape.spec.ts']

# Alegerea mesajului.
# 3.Bs (23.12): mutată pe codul de azi (450ff71cc: textul propriu al unei unelte, `propriu`, înaintea numelui acțiunii)
o('S01', ED, "    const nume = id === null || id.startsWith('istoric.') ? null : (propriu ?? p.numeActiune?.(id) ?? null);",
  "    const nume = id === null ? null : (propriu ?? p.numeActiune?.(id) ?? null);", 'e2e', 'anularea și refacerea scriu mesaj')
# 3.Bs (23.12): S03 și S04 mutate pe codul de azi (e177ee9f9: mesajul are și felul, `fel: 'actiune'`, lângă refuz)
o('S03', ED, "    setMesaj((m) => (nume === null ? null : { text: nume, n: (m?.n ?? 0) + 1, fel: 'actiune' }));",
  "    setMesaj((m) => (nume === null ? m : { text: nume, n: (m?.n ?? 0) + 1, fel: 'actiune' }));", 'e2e', 'anularea lasă mesajul vechi')
o('S04', ED, "    setMesaj((m) => (nume === null ? null : { text: nume, n: (m?.n ?? 0) + 1, fel: 'actiune' }));",
  "    setMesaj((m) => (nume === null ? null : (m ?? { text: nume, n: 1, fel: 'actiune' })));", 'e2e', 'mesajul nou nu-l înlocuiește pe cel vechi')
o('S05', APP, 'actiuneScrisa={actiuneScrisa} numeActiune={numeActiune}', 'numeActiune={numeActiune}',
  'e2e', 'aplicația nu-i dă editării acțiunea scrisă')
# Ceasul.
o('C01', ED, 'const MESAJ_MS = 6_000;', 'const MESAJ_MS = 60_000;', 'e2e', 'mesajul nu mai pleacă singur la vreme')
o('C02', ED, "    return () => { clearTimeout(ceas); window.removeEventListener('pointerdown', apasare, true); };\n  }, [mesaj]);",
  "    return () => { clearTimeout(ceas); window.removeEventListener('pointerdown', apasare, true); };\n  }, [mesaj === null]);",
  'e2e', 'un mesaj nou nu-și pornește din nou ceasul')
o('C03', ED, "    return () => { clearTimeout(ceas); window.removeEventListener('pointerdown', apasare, true); };",
  "    return () => { window.removeEventListener('pointerdown', apasare, true); };",
  'e2e', 'ceasul mesajului vechi îl scoate pe cel nou')
# Locul și butonul.
# 3.Bs (23.12): L01 și L02 mutate pe codul de azi (e177ee9f9: între `data-testid` și `style` a intrat `data-fel`)
o('L01', ED, 'data-fel={mesaj.fel} style={{ left: zona.x + zona.w / 2, top: zona.y + zona.h - 8 }}', 'data-fel={mesaj.fel} style={{ left: zona.x + 8, top: zona.y + zona.h - 8 }}',
  'e2e', 'mesajul nu stă la mijlocul zonei')
o('L02', ED, 'data-fel={mesaj.fel} style={{ left: zona.x + zona.w / 2, top: zona.y + zona.h - 8 }}', 'data-fel={mesaj.fel} style={{ left: zona.x + zona.w / 2, top: zona.y + 8 }}',
  'e2e', 'mesajul stă sus, nu jos')
o('L03', CSS, '  z-index: 3;\n  translate: -50% -100%;\n  display: flex;', '  z-index: 3;\n  display: flex;', 'e2e', 'mesajul iese din zonă (jos și în dreapta)')
o('L05', ED, "            onClick={() => { ruleaza('istoric.anuleaza', {}); }}>{t('actiune.anuleaza')}</button>",
  "            onClick={() => { ruleaza('istoric.reface', {}); }}>{t('actiune.anuleaza')}</button>",
  'e2e', '„Anulează” nu anulează')
o('L06', ED, ' aria-keyshortcuts="Control+Z"', '', 'e2e', '„Anulează” nu-și spune tasta')
o('L07', ED, '        <div className="mesaj-unealta" role="status"', '        <div className="mesaj-unealta"',
  'e2e', 'mesajul nu e anunțat cititorului de ecran')
o('L08', CSS, '  max-width: calc(100% - 16px);\n', '  min-width: 1400px;\n', 'e2e', 'mesajul lat iese din zona liberă')
# Gesturile pânzei trec pe sub mesaj (completul de pe b5510f68: selecția, anvelopa și cotele, apăsate sub mesaj).
# 3.Bs (23.12): mutată pe codul de azi (e177ee9f9: după regula mesajului vin acum cele ale refuzului)
o('G01', CSS, '  white-space: nowrap;\n  pointer-events: none;\n}\n/* Un refuz (felia 28.1↑i)', '  white-space: nowrap;\n  pointer-events: auto;\n}\n/* Un refuz (felia 28.1↑i)',
  'e2e', 'mesajul prinde apăsarea în locul pânzei')
o('G02', ED, "      if (e.target instanceof Element && e.target.closest('[data-testid=\"mesaj-anuleaza\"]') !== null) return;\n      setMesaj(null);",
  "      if (e.target instanceof Element && e.target.closest('[data-testid=\"mesaj-anuleaza\"]') !== null) return;",
  'e2e', 'o apăsare pe pânză nu strânge mesajul')
o('G03', CSS, '  flex: none;\n  pointer-events: auto;', '  flex: none;', 'e2e', '„Anulează” nu mai primește clicul')
o('G04', ED, "      if (e.target instanceof Element && e.target.closest('[data-testid=\"mesaj-anuleaza\"]') !== null) return;\n",
  "", 'e2e', 'apăsarea pe „Anulează” strânge mesajul înainte de clic')
# Escape-ul dialogului de rezervă, fără `useEscapeFereastra` (scos din pornire).
o('E01', APP, "      if (e.key !== 'Escape' || e.defaultPrevented || e.isComposing) return;\n      e.preventDefault();\n      e.stopPropagation();\n      onInchide();",
  "      if (e.key !== 'Escape' || e.defaultPrevented || e.isComposing) return;\n      e.preventDefault();\n      e.stopPropagation();",
  'e2e', 'Escape nu mai închide dialogul de rezervă')
