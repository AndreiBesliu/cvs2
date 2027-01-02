# Lista de otrăvuri a feliei 28.9↑h-2 (audit R6 și M9): avertismentele pe înțeles și numele implicit al frezei.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


N = 'src/ui/numeFreza.ts'
D = 'src/ui/DialogExport.tsx'
A = 'src/ui/actiuniExportCalcul.ts'
SETURI = {'nume': ['test/unit/export.numeFreza.test.ts']}
E2E = ['test/e2e/export.spec.ts', 'test/e2e/incrustatieDreapta.spec.ts', 'test/e2e/export.fisaLucru.spec.ts']

o('A01', N, "const fix = /^freza (plata|dreapta|bila|profilata)$/.exec(nume);", "const fix = /freza (plata|dreapta|bila|profilata)/.exec(nume);", 'nume',
  'un nume al omului care începe cu „freza plata” se traduce')
o('A02', N, "  const n = (s: string): string => (limba() === 'ro' ? s.replace('.', ',') : s);", "  const n = (s: string): string => s;", 'nume',
  'raza și vârful cu punct și în română')
o('A03', N, "return v[2] === undefined ? t('export.freza.nume.v', { unghi: n(v[1]!) }) : t", "return v[2] !== undefined ? t('export.freza.nume.v', { unghi: n(v[1]!) }) : t", 'nume',
  'vârful frezei de gravare pierdut')
o('A04', D, "{t('export.rezumat.scula.rand', { numar: s.numar, nume: numeFrezaAfisat(s.nume),", "{t('export.rezumat.scula.rand', { numar: s.numar, nume: s.nume,", 'e2e',
  'Rezumatul cu numele din program')
o('A05', 'src/ui/FisaLucruTipar.tsx', "<td data-coloana=\"freza\">{numeFrezaAfisat(s.nume)}</td>", "<td data-coloana=\"freza\">{s.nume}</td>", 'e2e',
  'fișa cu numele din program')
o('A06', D, "const r = avertismentPeInteles(a, traduse, limba === 'ro', nume, la, foiNume);", "const r = avertismentPeInteles(a, traduse, false, nume, la, foiNume);", 'e2e',
  'avertismentele cu punct zecimal în română')
o('A07', D, "                        {avertismentePeInteles(stare.avertismente, stare.traduse ?? [], stare.foi?.foi.flatMap((f) => [f.nume, ...f.identice]) ?? []).map((a, k) => (", "                        {stare.avertismente.map((x) => ({ text: x, cheie: null as string | null })).map((a, k) => (", 'e2e',
  'avertismentele crude, cu id-uri')
