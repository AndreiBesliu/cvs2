# Lista de otrăvuri a feliei 28.1↑v-5 (recenzia lui 28.1↑v-3 și v-4): focusul ținut cât e deschisă o fereastră, densitatea care
# propune doar o valoare bună, numele rolului comparat fără separatorul numerelor, câmpurile reliefului cu zecimala limbii.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


F = 'src/ui/focusInapoi.ts'
M = 'src/app/MasuraReliefPanou.tsx'
R = 'src/model/rolPersonal.ts'
A = 'src/app/AnalizaRelief.tsx'
C = 'src/app/ConturReliefPanou.tsx'
SETURI = {'rol': ['test/unit/rolPersonal.test.ts']}
E2E = ['test/e2e/tastatura.focus.spec.ts', 'test/e2e/relief.masura.spec.ts', 'test/e2e/relief.analiza.spec.ts',
       'test/e2e/relief.contur.spec.ts', 'test/e2e/tastatura.ferestre.spec.ts', 'test/e2e/carcasa.spec.ts',
       'test/e2e/setari.spec.ts']

o('W01', F, "    if (inFereastra(a) || document.querySelector('[aria-modal=\"true\"], dialog[open]') !== null) return;",
  "    if (inFereastra(a)) return;", 'e2e',
  'un clic pe un text din fereastră, apoi Escape: focusul nu mai revine pe butonul care a deschis-o')
o('W02', M, "  const mii = citiriMii(valoareText, limba === 'ro', false, DENSITATE_MAXIMA)?.mii ?? null;",
  "  const mii = citiriMii(valoareText, limba === 'ro', false, Infinity)?.mii ?? null;", 'e2e',
  '„30.000” primește „scrie 30000”, o densitate pe care câmpul o refuză')
o('W03', R, ".toLocaleLowerCase('ro').replace(/(\\d)[.,](?=\\d)/g, '$1.');", ".toLocaleLowerCase('ro');", 'rol',
  'un rol cu „6.5 mm” nu oprește numele „6,5 mm”: două nume care diferă doar prin separator')
o('W04', R, ".replace(/(\\d)[.,](?=\\d)/g, '$1.');", ".replace(/[.,]/g, '');", 'rol',
  'orice punct sau virgulă se scoate: „exterior Ø6 6.5 mm” e luat drept „exterior, Ø6, 6.5 mm”')
o('W05', A, "  const textPrag = (x: number): string => textNumar(x, limbaPrag === 'ro');",
  "  const textPrag = (x: number): string => String(x);", 'e2e',
  'pragul scris, după reîncărcare, cu punct în română')
o('W06', C, "const tolerantaImplicita = (): string => (limba() === 'ro' ? '0,5' : '0.5');",
  "const tolerantaImplicita = (): string => '0.5';", 'e2e',
  'toleranța implicită a baghetei, cu punct în română')
# Fără otravă: valoarea densității ținute arătată cu `textNumar(scrisa, ro)`. Densitățile din probe sunt întregi; o densitate
# fracționară scrisă de om se arată acum cu virgulă, dar nicio probă nu reîncarcă una.

# Ferestrele meniului contului și paleta, „ca celelalte” (decizia owner-ului din 24.12): o fereastră care își întoarce singură
# focusul pe Cont (sau pe ce era focusat la deschidere) îl întoarce și după un clic cu mausul.
CONT = "const f = document.querySelector<HTMLElement>('[data-editare=\"cont\"]'); "
o('W07', 'src/app/Setari.tsx', "  useEffect(() => { prima.current?.focus(); }, []);",
  "  useEffect(() => { " + CONT + "prima.current?.focus(); return () => { f?.focus(); }; }, []);", 'e2e',
  'Setări întorc singure focusul pe Cont și după o deschidere cu mausul')
o('W08', 'src/ui/Paleta.tsx', "  useEffect(() => { camp.current?.focus(); }, []);",
  "  useEffect(() => { const f = document.activeElement; camp.current?.focus(); return () => { if (f instanceof HTMLElement) f.focus(); }; }, []);",
  'e2e', 'paleta întoarce singură focusul pe ce era focusat la deschidere, și pe butonul apăsat cu mausul')
o('W09', 'src/app/Aspectul.tsx', "  useEffect(() => { ales.current?.focus(); }, []);",
  "  useEffect(() => { " + CONT + "ales.current?.focus(); return () => { f?.focus(); }; }, []);", 'e2e',
  'Aspectul întoarce singur focusul pe Cont și după o deschidere cu mausul')
o('W10', 'src/app/FrezeleMele.tsx', "  useEffect(() => { refCauta.current?.focus(); }, []);",
  "  useEffect(() => { " + CONT + "refCauta.current?.focus(); return () => { f?.focus(); }; }, []);", 'e2e',
  '„Frezele mele” întorc singure focusul pe Cont și după o deschidere cu mausul')
o('W11', 'src/app/PanouAbonament.tsx',
  "  useEffect(() => { cutie.current?.querySelector<HTMLElement>('[data-abonament=\"inchide\"]')?.focus(); }, []);",
  "  useEffect(() => { " + CONT + "cutie.current?.querySelector<HTMLElement>('[data-abonament=\"inchide\"]')?.focus(); return () => { f?.focus(); }; }, []);",
  'e2e', 'Abonamentul întoarce singur focusul pe Cont și după o deschidere cu mausul')
o('W12', 'src/app/Proiectele.tsx', "  const primit = useRef(false);",
  "  const primit = useRef(false);\n  useEffect(() => { " + CONT + "return () => { f?.focus(); }; }, []);", 'e2e',
  '„Proiectele” întorc singure focusul pe Cont și după o deschidere cu mausul')
# W13 (fără așteptarea scoaterii lui `inert`) a scăpat: așteptarea nu trebuia (proba paletei căzuse din cauza unei curse a
# probei, nu a lui `inert`), deci a plecat odată cu codul ei.
