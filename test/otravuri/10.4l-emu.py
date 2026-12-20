# Otrăvurile de pe emulatoare ale feliei 10.4↑l (pragul de zoom al cotelor, hotărât de owner din `/admin`; ADR 0330): formularul
# „Aplicația” din fila Setări a adminului și sosirea pragului în editor. Restul feliei: `test/otravuri/10.4l.py`. Se rulează cu
# `scripts/otravuri-emulatoare.py`, în `firebase emulators:exec`.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


A = 'src/admin/setari/SetariAplicatiei.tsx'
H = 'src/admin/setari/IstoricSetari.tsx'
S = 'src/app/preferinteSincronizare.ts'
Z = 'src/app/pragZoomCote.ts'

o('P01', A, "disabled={ocupat || faraAppCheck || cerute === null} data-set=\"apl-salveaza\"", "disabled={ocupat || faraAppCheck} data-set=\"apl-salveaza\"", 'e2e',
  'butonul rămâne activ cu un prag în afara marginilor')
o('P02', A, "salveaza={(s) => { salveaza(s, citite.valoare.versiune); }}", "salveaza={(s) => { salveaza(s, 0); }}", 'e2e',
  'a doua salvare pleacă pe versiunea 0')
o('P03', A, "      dupa.tine(t(r.schimbat ? 'admin.set.apl.salvate' : 'admin.set.neschimbate'));", "      dupa.tine(t('admin.set.apl.salvate'));", 'e2e',
  '„salvate” și când nu s-a schimbat nimic')
o('P04', A, "      dupa.tine(t(r.schimbat ? 'admin.set.apl.salvate' : 'admin.set.neschimbate'));\n      setRev((n) => n + 1);",
  "      dupa.tine(t(r.schimbat ? 'admin.set.apl.salvate' : 'admin.set.neschimbate'));", 'e2e', 'după salvare nu se mai citește din nou')
o('P05', A, "tinta={`${CALE_SETARI_APLICATIE.colectie}/${CALE_SETARI_APLICATIE.id}`} rev={rev} limba={limba} nume=\"aplicatie\"",
  "tinta=\"setari/utilizare\" rev={rev} limba={limba} nume=\"aplicatie\"", 'e2e', 'istoricul secțiunii, citit de la altă setare')
o('P06', A, "{citite.valoare.versiune > 0 ? t('admin.set.modificate', { data: dataScurta(citite.valoare.modificatLa, limba) }) : t('admin.set.implicite')}",
  "{t('admin.set.implicite')}", 'e2e', '„nesalvate încă” și după o salvare')
o('P07', A, "  const [prag, setPrag] = useState(String(initiale.pragZoomCote));", "  const [prag, setPrag] = useState('6');", 'e2e',
  'formularul nu pornește din valoarea salvată')
o('P08', H, "    case 'prag': return t('admin.set.ist.prag', { inainte: numarLimba(s.inainte), dupa: numarLimba(s.dupa) });",
  "    case 'prag': return t('admin.set.ist.prag', { inainte: String(s.inainte), dupa: String(s.dupa) });", 'e2e', 'istoricul, cu punctul zecimal în română')
# E01: ancora mutată pe codul lui 28.9↑e (pragul vine cu citirea oricărei legături: cotele, mașina).
o('E01', S, "const aplicatie = (s: SetariAplicatie): void => { tinePragZoomCote(s.pragZoomCote); };", "const aplicatie = (s: SetariAplicatie): void => { void s; };", 'e2e', 'pragul venit din cont nu e ținut de editor')
o('E02', Z, "    localStorage.setItem(CHEIE_PRAG_ZOOM_COTE, textPragZoomCote(bun));\n", "", 'e2e', 'pragul venit nu rămâne în browser')

SETURI = {}
E2E = ['test/e2e-emulator/utilizatori.emulator.spec.ts', 'test/e2e-emulator/setariCont.emulator.spec.ts']
PA = ('test/e2e-emulator/utilizatori.emulator.spec.ts', 'setările aplicației')
PE = ('test/e2e-emulator/setariCont.emulator.spec.ts', 'pragul de zoom al cotelor')
GREP = {'P01': PA, 'P02': PA, 'P03': PA, 'P04': PA, 'P05': PA, 'P06': PA, 'P07': PA, 'P08': PA, 'E01': PE, 'E02': PE}
