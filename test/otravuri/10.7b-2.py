# Lista de otrăvuri a feliei 10.7↑b-2 (recenzia lui 10.7↑b: motivele căilor deschise; ADR 0186 §6), 19.12.2026, alese de
# autor. Refuzul `esuat` al motorului la Bandă (altul decât lipsa de loc) n-are otravă: nicio cale de probă nu-l provoacă
# fără să otrăvească motorul.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


F = 'src/app/offsetCalcul.ts'

o('M01', F, "      if (!curat.ok) return 'cale';", "      if (!curat.ok) return 'esuat';", 'off', 'calea nepotrivită: „altă distanță”')
o('M02', F, "        if (!r.ok) return r.motiv.startsWith('scula nu încape') ? 'nu-incape-deschisa' : 'esuat';", "        if (!r.ok) return r.motiv.startsWith('scula nu încape') ? 'nu-incape' : 'esuat';", 'off', 'pe o parte: „spre interior”')
o('M03', F, "const TOL_CAPAT = PAS_REINCERCARE + 1e-6;", "const TOL_CAPAT = 1e-6;", 'off', 'banda din a doua încercare, refuzată')
o('M04', F, "  const tol = TOL_CAPAT + 1e-9 * d;", "  const tol = 10 * TOL_CAPAT + 1e-9 * d;", 'off', 'toleranța capetelor prea largă')
o('M05', F, "        for (const x of [st, dr]) if (!x.ok) return x.motiv.startsWith('scula nu încape') ? 'banda' : 'esuat';", "        for (const x of [st, dr]) if (!x.ok) return 'esuat';", 'off', 'banda fără loc: „a eșuat”')

# Recenzia lui 10.7↑a-2 (50499865346): căderea workerului deosebită de eroarea calculului.
B = 'src/jobs/bazinCam.ts'
ED = 'src/app/Editare.tsx'
o('M06', B, "s`, 'termen')); }, termenMs);", "s`)); }, termenMs);", 'baz', 'termenul trece drept worker neadus')
o('M07', ED, "      if (e instanceof calc.LucratorCazut && e.fel === 'cazut') return spune(t('editare.boolean.neincarcat'));\n", '', 'e2e', 'workerul neadus: „cu mai puține forme”')
o('M08', ED, "e.fel === 'cazut') return spune(t('editare.boolean.neincarcat'));", "e.fel !== 'termen') return spune(t('editare.boolean.eroare'));", 'e2e', 'workerul neadus: textul erorii de calcul')

SETURI = {
    'baz': ['test/unit/cam.bazin.test.ts'],
    'off': ['test/unit/offset-desen.deschise.test.ts', 'test/unit/offset-desen.deschise.oracol.test.ts', 'test/unit/offset-desen.test.ts'],
}
E2E = ['test/e2e/boolean.spec.ts']
