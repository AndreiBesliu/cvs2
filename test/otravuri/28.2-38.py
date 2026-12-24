# Lista de otrăvuri a feliei 28.2↑-38: fila Unealta în docul din dreapta al Clasicului (ancora, colțurile, „Ce ține fix Alt”
# și înclinarea Transformării, scoase din bara de sus; nota pentru celelalte unelte; săgețile între file).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


E = 'src/app/Editare.tsx'
B = 'src/app/BaraMeniuri.tsx'
C = 'src/app/baraMeniuri.css'
SETURI = {}
E2E = ['test/e2e/clasic.unealta.spec.ts']

o('U01', E, "{unealta === 'transformare' && !locFileDreapta ? optiuniTransformare : null}",
  "{unealta === 'transformare' ? optiuniTransformare : null}", 'e2e',
  'în Clasic, opțiunile Transformării rămân și în bara de sus')
o('U02', E, "    setLocFileDreapta(document.getElementById('loc-meniuri') ? document.querySelector<HTMLElement>('.doc-dreapta [data-panou=\"proprietati\"]') : null);",
  "    setLocFileDreapta(document.querySelector<HTMLElement>('.doc-dreapta [data-panou=\"proprietati\"]'));", 'e2e',
  'Insulele primesc și ele filele docului din dreapta')
o('U03', E, '<div className="optiune-unealta"><span>{t(\'editare.fila-unealta.ancora\')}</span>{optiuniTransformare}</div>',
  '<div className="optiune-unealta"><span>{t(\'editare.fila-unealta.ancora\')}</span></div>', 'e2e',
  'fila Unealta nu are ancora și celelalte opțiuni')
o('U04', E, "        if (deschide && locFileDreaptaRef.current) setFilaDreapta('unealta');", '', 'e2e',
  '„Înclină” din meniul Vectori nu aduce fila Unealta')
o('U05', E, "            {locFileDreapta ? null : panouInclinareEl}", "            {panouInclinareEl}", 'e2e',
  'panoul înclinării apare de două ori în Clasic (și în bara de sus)')
o('U06', E, "      {panouInclinareEl}\n    </>\n  );", "    </>\n  );", 'e2e',
  'panoul înclinării nu se deschide în fila Unealta')
o('U07', E, ") : <p className=\"straturi-gol\">{t('editare.fila-unealta.fara')}</p>}", ') : null}', 'e2e',
  'cu altă unealtă, fila Unealta rămâne goală, fără notă')
o('U08', B, "    const urm = p.fila === 'proprietati' ? 'unealta' : 'proprietati';\n    p.onFila(urm);",
  "    const urm = p.fila === 'proprietati' ? 'unealta' : 'proprietati';", 'e2e',
  'săgețile nu schimbă fila')
o('U09', C, ".panou[data-fila='unealta'] > .proprietati {", ".panou[data-fila='unealta-nu'] > .proprietati {", 'e2e',
  'grila proprietăților rămâne la vedere sub fila Unealta')
o('U10', C, ".fila-unealta .panou-retea {\n  position: static;", ".fila-unealta .panou-retea {\n  position: absolute;", 'e2e',
  'panoul înclinării plutește peste docul din dreapta și iese din el')
o('U11', B, "    p.tinta.dataset['fila'] = p.fila;\n    return () => { delete p.tinta.dataset['fila']; };\n  }, [p.tinta, p.fila]);\n  const tasta",
  "    return () => { delete p.tinta.dataset['fila']; };\n  }, [p.tinta, p.fila]);\n  const tasta", 'e2e',
  'panoul nu știe ce filă e aleasă')
