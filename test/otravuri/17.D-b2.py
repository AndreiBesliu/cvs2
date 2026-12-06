# Lista de otrăvuri a feliei 17.D↑b-2 (reparațiile recenziilor 47606396836 și 47606388826; ADR 0390), 06.12.2026, alese de
# autor: punctul coardei care spune partea (mijlocul, apoi sferturile și optimile, la peste PE_MARGINE de margine), coarda toată
# pe margine, munca de trei ori în buget; ținta cartonașelor pe telefonul culcat și a mânerului și săgeților ordinii mele;
# „entități” în mesajul laserului; laserul în mesajul G-code-ului oprit. Prinse de `laser.test.ts` (setul „u”) și de probele din
# browser (setul „e2e”). Plus un martor. Încă 1, pe oracolul Python (`export2d_laser.py`), dată de mână (docs/otravuri.md). Se
# rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


LA = 'src/io/laser.ts'
CS = 'src/app/stil.css'
RO = 'src/i18n/export.ro.ts'

o('C00', LA, 'const PE_MARGINE = 1e-6;', 'const PE_MARGINE = 1e-6;\nconst NEFOLOSIT_C = 1;', 'u', 'martorul (trebuie să scape)')
o('C01', LA, 'const PROBE_COARDA = [1 / 2, 1 / 4, 3 / 4, 1 / 8, 3 / 8, 5 / 8, 7 / 8];', 'const PROBE_COARDA = [1 / 2];', 'u',
  'doar mijlocul coardei (crestătura, nevăzută)')
o('C02', LA, '      if (distantaLaContur(m, alt) > PE_MARGINE) {', '      if (true) {', 'u',
  'mijlocul, și când e chiar pe margine (ca 17.D↑a-4)')
o('C03', LA, '        break;\n', '        return false;\n', 'u',
  'un punct al coardei afară încheie toată calea (corzile de după, nejudecate)')
o('C04', LA, '(deschisa ? 3 * puncte.length : 1)', '(deschisa ? 2 * puncte.length : 1)', 'u',
  'munca depărtării de margine, în afara bugetului')
o('C05', LA, '''        break;
      }
    }
  }
  return false;''', '''        break;
      }
    }
    if (inRegiune({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, [alt])) return true;
  }
  return false;''', 'u', 'coarda toată pe margine, judecată după mijloc')
o('C06', CS, '''  .dialog .dx-formate .dx-card {
    min-width: var(--tinta);
    padding: 0 var(--sp-1);''', '''  .dialog .dx-formate .dx-card {
    min-width: 0;
    padding: 0 var(--sp-1);''', 'e2e', 'pe telefonul culcat, cartonașele sub ținta de atingere (ca 17.D↑b)')
o('C07', CS, '''.dx-nav-op .ordine button {
  min-width: var(--tinta);
}
''', '', 'e2e', 'mânerul și săgețile ordinii mele, mai înguste decât ținta')
o('C08', RO, "'export.laser.gata': 'Descărcat {nume} (entități: {n}, straturi: {s})',",
  "'export.laser.gata': 'Descărcat {nume} (forme: {n}, straturi: {s})',", 'e2e', '„forme” în mesajul laserului (ca 17.D↑b)')
o('C09', RO, 'Vectorii (DXF, SVG, PDF, EPS) și laserul merg.', 'Vectorii (DXF, SVG, PDF, EPS) merg.', 'e2e',
  'G-code-ul oprit nu spune laserul')

SETURI = {
    'u': ['test/unit/laser.test.ts'],
}
E2E = ['test/e2e/export.privire.spec.ts', 'test/e2e/export.laser.spec.ts', 'test/e2e/export.formate.spec.ts']
