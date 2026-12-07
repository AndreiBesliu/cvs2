# Lista de otrăvuri a feliei 3.Cu-4 (proba instabilă `imprimanta.easy3draw.spec.ts:83`, din 3.Cu-2): clicul în cadru chiar după
# ce fereastra extensiei reapare. Proba forțează ordinea rea (un clic imediat după fila, care ajunge la pagina cvs2, nu la
# cadru), iar `clicDupaReaparitie` (`test/e2e/ajutor-extensii.ts`) trebuie să repete doar clicul care n-a ajuns. Otrăvurile
# lovesc ajutorul și proba; ale aplicației (dialogul la a doua trimitere) sunt în `3.Cu-2.py` (E02, E03), rulate din nou pe
# proba schimbată. Plus un martor. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


AJ = 'test/e2e/ajutor-extensii.ts'
SP = 'test/e2e/imprimanta.easy3draw.spec.ts'

o('M00', AJ, '  if (reapare) await reapare();\n', '  if (reapare)  await reapare();\n', 'e2e', 'martorul: un spațiu (trebuie să scape)')
o('R01', AJ, "    if (await b.getAttribute('data-clic-primit') === null) await b.click({ timeout: 5000 });",
  "    if (await b.getAttribute('data-clic-primit') === null && reapare === undefined) await b.click({ timeout: 5000 });", 'e2e',
  'după gestul care aduce fereastra, ajutorul nu mai repetă clicul care n-a ajuns (proba de dinainte de 3.Cu-4)')
o('R02', AJ, '  if (reapare) await reapare();\n', '', 'e2e', 'gestul nu se face: fereastra extensiei nu mai reapare')
# Lăsată afară: „ajutorul nu mai așteaptă clicul ajuns” (`toHaveAttribute(…).catch(() => {})`) scapă (07.12): clicul de
# după gest, dat de Playwright, ajunge aproape mereu, iar proba nu poate forța două pierderi la rând.
o('R04', SP, "    await clicDupaReaparitie(page, '[data-salut=\"imprimanta\"]', async () => {\n      await page.getByTestId('fila-extensie').click();\n      await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);\n    });",
  "    await page.getByTestId('fila-extensie').click();\n    await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);", 'e2e',
  'proba fără ajutor: clicul forțat, dat înainte ca cadrul să se deseneze, rămâne singurul')

SETURI = {}
# Doar proba cu fereastra Imprimanta ținută montată (cea instabilă).
E2E = ['--project=edge', SP, '-g', 'ținută montată']
# Otrăvurile lovesc doar probele: build-ul aplicației nu le schimbă.
E2E_BUILD = False
for x in O:
    assert x['vechi'] != x['nou'], x['id']
