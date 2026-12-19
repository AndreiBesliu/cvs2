# Lista de otrăvuri a feliei 28.9↑d („Citește setările de la mașină”, ADR 0295, alegerea 6a), 16.12.2026, aleasă de autor:
# sesiunea citește doar `$$` și întoarce răspunsul (și refuzul, și pierderea); învelișul ferestrei Mașina judecă motivul și dă
# Setărilor doar liniile `$N=…`; extensiile nu primesc citirea; Setările pun setările citite în Mașina mea și spun de ce nu se poate.
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă a ramurii, după commit. U05–U07 mutate pe 19.12 pe `refuzCitire` din 28.9↑d-2.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


SE = 'src/machine/sesiune.ts'
IN = 'src/app/masinaExtensii.ts'
EX = 'src/extensii/masina.ts'
ST = 'src/app/Setari.tsx'

o('U01', SE, "      this.eveniment({ tip: 'manual', id, text: '$$' });", "      this.eveniment({ tip: 'manual', id, text: '$#' });", 'citire',
  'altă citire în locul lui $$ (parametrii de lucru): nicio setare')
o('U02', SE, "      this.eveniment({ tip: 'manual', id, text: '$$' });", "      this.eveniment({ tip: 'manual', id, text: '$10=1' });", 'citire',
  'o scriere de setare în locul citirii: controlerului îi pleacă $10=1')
o('U03', SE, "      if (!asteapta && this.citiri.delete(id)) rezolva({ rezultat: 'pierdut', date: [] });", "", 'citire',
  'citirea refuzată (fără port, într-o lucrare) nu se încheie niciodată')
o('U04', SE, "    if (cititor) { this.citiri.delete(a.id); cititor({ rezultat: a.rezultat, date: a.date }); }", "", 'citire',
  'răspunsul controlerului nu ajunge la cine a cerut citirea')
o('U05', IN, "  if (st.alarma !== null || f.raport?.stare === 'Alarm') return 'alarma';", "", 'citire',
  'citirea pornită și în alarmă (ar aștepta la nesfârșit un Idle)')
o('U06', IN, "  if (lucrareInceputa(f.faza) || inFlux(f.faza)) return 'in-lucru';", "", 'citire',
  'citirea cerută cât o lucrare e pornită')
o('U07', IN, " || f.raport.stare !== 'Idle' || !f.proaspat) return 'ocupat';", " || !f.proaspat) return 'ocupat';", 'citire',
  'citirea cerută cât mașina se mișcă (Jog, Run, Hold…)')
o('U08', IN, "        const linii = r.date.filter((d) => /^\\$\\d+=/.test(d));", "        const linii = [...r.date];", 'citire',
  'mesajele și alte linii ale controlerului intră în Mașina mea, lângă setări')
o('U09', IN, "    motivCitire: () => (cerere ? 'ocupat' : refuzCitire(s.stare())),", "    motivCitire: () => refuzCitire(s.stare()),", 'citire',
  'citirea se strecoară cât o pornire așteaptă confirmarea omului')
o('U10', IN, "      return { ok: false, cod: typeof r.rezultat === 'number' ? `eroare:${r.rezultat}` : 'pierdut' };",
  "      return { ok: false, cod: 'pierdut' };", 'citire', 'un error:N al controlerului spus ca legătură pierdută')
o('U11', EX, "    case 'trimite': {",
  "    case 'citesteSetari': {\n      const m = s.masina();\n      return m ? din(await m.citesteSetari()) : refuz('neconectat');\n    }\n    case 'trimite': {",
  'citire', 'extensiile primesc și ele citirea setărilor')
o('E01', ST, "      la(r.rezultat);\n", "", 'e2e', 'setările citite nu ajung în Mașina mea')
o('E02', ST, "disabled={motiv !== null || rezultat?.fel === 'citesc'}", "disabled={rezultat?.fel === 'citesc'}", 'e2e',
  'butonul pornit și fără fereastra Mașina sau fără legătură')
o('E03', ST, "  const motiv = useSyncExternalStore(aboneaza, () => (m ? m.motivCitire() : 'fara-fereastra'));",
  "  const motiv = useSyncExternalStore(aboneaza, () => (m ? m.motivCitire() : null));", 'e2e',
  'fără fereastra Mașina, motivul nu se spune și butonul pare gata')
o('E04', ST, "      setRezultat({ fel: 'gata', n: r.rezultat.split('\\n').length });", "      setRezultat({ fel: 'gata', n: 1 });", 'e2e',
  'rândul de sub buton spune alt număr de setări decât a pus')

SETURI = {'citire': ['test/unit/masina.citire.test.ts']}
E2E = ['test/e2e/masinaMea.citire.spec.ts']
