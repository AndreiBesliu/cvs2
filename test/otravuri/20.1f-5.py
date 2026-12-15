# Lista de otrăvuri a feliei 20.1↑f-5 (zona pe planșă și în fișa exportului; ADR 0350, „Forma în document (20.1↑f-3)”),
# 12.12.2026, alese de autor. Plus un martor. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


ZP = 'src/model/zonaPanou.ts'
ED = 'src/app/Editare.tsx'
EC = 'src/app/ExportConectat.tsx'
FF = 'src/ui/FisaFinisare.tsx'

o('V00', ZP, "  const rez: Contur[] = [], vazute = new Set<string>();", "  const rez: Contur[] = [],  vazute = new Set<string>();", 'unit', 'martorul: un spațiu (trebuie să scape)')
o('V01', ZP, "      rez.push(transformaContur(conturDreptunghi(0, 0, z.w, z.h, 0), m));", "      rez.push(transformaContur(conturDreptunghi(0, 0, z.h, z.w, 0), m));", 'unit', 'lățimea și înălțimea inversate')
o('V02', ZP, "    if (!z || !alese.has(f.instanta)) continue;", "    if (!z) continue;", 'unit', 'zonele pieselor nealese se desenează')
o('V03', ZP, "    if (vazute.has(cheie)) continue;", "", 'unit', 'zona finisării și a degroșării desenată de două ori')
o('V04', ZP, "      const m = compune(f.matricePiesa, compune({ ...I, e: z.x ?? 0, f: z.y ?? 0 }, rotatie(z.unghi ?? 0)));",
  "      const m = compune({ ...I, e: z.x ?? 0, f: z.y ?? 0 }, rotatie(z.unghi ?? 0));", 'unit', 'dreptunghiul fără matricea piesei')
o('V05', ZP, "      const m = compune(f.matricePiesa, compune({ ...I, e: z.x ?? 0, f: z.y ?? 0 }, rotatie(z.unghi ?? 0)));",
  "      const m = compune(f.matricePiesa, compune(rotatie(z.unghi ?? 0), { ...I, e: z.x ?? 0, f: z.y ?? 0 }));", 'unit',
  'dreptunghiul rotit în jurul originii piesei, nu al colțului')
o('V06', ZP, "      for (const e of f.vectoriZona) rez.push(chenarElement(e));", "", 'unit', 'zona „vectori” nu se desenează')
o('V07', ED, "      {zonePlansa.length > 0 && !vedere3d ? (", "      {false ? (", 'e2e', 'stratul zonelor nu apare pe planșă')
o('V08', EC, "      ...(o.zona ? { zona: o.zona.fel } : {}),\n", "", 'e2e', 'fișa exportului nu știe de zonă')
o('V09', FF, "fin.zona === 'dreptunghi' ? t('export.relief.zona.dreptunghi')", "fin.zona === 'vectori' ? t('export.relief.zona.dreptunghi')", 'e2e',
  'nota spune alt fel de zonă')

SETURI = {
    'unit': ['test/unit/zonaPanou.test.ts'],
}
E2E = ['test/e2e/zona.spec.ts']
