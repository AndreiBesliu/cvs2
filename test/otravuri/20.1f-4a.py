# Lista de otrăvuri a feliei 20.1↑f-4a (zona din panou; ADR 0350, „Forma în document (20.1↑f-3)”), 12.12.2026, alese de autor.
# Plus un martor. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


ZP = 'src/model/zonaPanou.ts'
CF = 'src/app/CampuriFinisare.tsx'

o('W00', ZP, "const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };", "const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f:  0 };", 'unit', 'martorul: un spațiu (trebuie să scape)')
o('W01', ZP, "  const elemente = elementeInstanta({ ...p.radacina, matrice: I }, { id: '_', piesa: p.id }, I);",
  "  const elemente = elementeInstanta(p.radacina, { id: '_', piesa: p.id }, I);", 'unit',
  'dreptunghiul după matricea rădăcinii (lucrarea o aplică încă o dată)')
o('W02', ZP, "      if (!o.noduri.includes(e.nod)) continue;", "", 'unit', 'cutia cuprinde și contururile, nu doar elementele operației')
o('W03', ZP, "      return !(f.tip === 'cale' && f.inchis === false);", "      return true;", 'unit', 'o cale deschisă intră în vectori')
o('W04', ZP, "  if (z['inJur'] !== 'nivel') delete z['nivel'];", "", 'unit', 'nivelul rămâne fără inJur: nivel (ușa l-ar refuza)')
o('W05', ZP, "  if (!areZona(o)) return o;\n  if (z === null) {", "  if (z === null) {", 'unit', 'zona pusă și pe un profil')
o('W06', ZP, "  if (o.zona?.margine !== undefined) pastrate.margine = o.zona.margine;", "", 'unit', 'schimbarea felului pierde marginea')
o('W07', CF, "      ], (v) => { const r = alegeFel(v); setMotivZona(r.ok ? null : t(r.motiv)); }))}",
  "      ], (v) => { alegeFel(v); }))}", 'e2e', 'refuzul vectorilor nu se spune')
o('W08', CF, "        if (o.tip !== 'finisare' && o.tip !== 'degrosare') { ops.push(o); continue; }",
  "        if (o.tip !== 'finisare') { ops.push(o); continue; }", 'e2e', 'zona aleasă se scrie doar pe finisare, nu și pe degroșare')
o('W09', CF, "        (x) => ((k === 'w' || k === 'h') && !(x > 0) ? { ok: false, motiv: 'motiv.operatie-invalida' } : scrieZona({ [k]: x })))))}",
  "        (x) => ((k === 'w' || k === 'h') && !(x > 0) ? { ok: false, motiv: 'motiv.operatie-invalida' } : scrieZona({ x })))))}",
  'e2e', 'fiecare câmp al dreptunghiului scrie X')
o('W10', CF, "      ], (v) => { scrieZona({ margine: v === 'centru' || v === 'trece' ? v : null }); }))}",
  "      ], (v) => { scrieZona({ margine: v === 'trece' ? v : null }); }))}", 'e2e', '„centrul pe margine” nu se scrie')
o('W11', CF, "      ], (v) => { scrieZona(v === 'nivel' ? { inJur: 'nivel', nivel: zonaNum('nivel') ?? 1 } : { inJur: v === 'fata' ? 'fata' : null }); }))}",
  "      ], (v) => { scrieZona(v === 'nivel' ? { inJur: 'nivel' } : { inJur: v === 'fata' ? 'fata' : null }); }))}", 'e2e',
  '„până la un nivel” fără nivel (ușa refuză)')

SETURI = {
    'unit': ['test/unit/zonaPanou.test.ts'],
}
E2E = ['test/e2e/zona.spec.ts']
