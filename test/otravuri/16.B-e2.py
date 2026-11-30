# Lista de otrăvuri a feliei 16.B↑e-2 (freza dreaptă pe banda pernei ridicate; ADR 0306 §4, precizarea din 30.11), aleasă de
# autor: verificarea frezei drepte, zona centrelor ei la −H (marginile, cine e atins), zonele pe niveluri (marginea benzii,
# nivelul fiecărei zone, adâncimea), bucățile benzii lăsate bilei (doar pe bandă, doar cele neatinse, tăiate), avertismentul.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


PR = 'src/cam/perna.ts'
TS = 'src/cam/tesire.ts'

o('V01', TS, "  if (!(Rf > 0 && fp.pasLateral > 0 && fp.pasLateral <= Rf)) {", "  if (!(Rf > 0 && fp.pasLateral > 0)) {", 'p',
  'un pas lateral al frezei drepte peste raza ei primit')
# F01, F03, F04 mutate în 16.B↑e-3 (marginea `Mb`, zona benzii la înălțimea scalată).
o('F01', PR, "    const zona = zonaIntre(p.contururi, grupe, -(Mb - Rf), nivelZona(H) - Rf);", "    const zona = zonaIntre(p.contururi, grupe, -(Mb - Rf), nivelZona(H) + Rf);",
  'p', 'zona centrelor frezei drepte până în peretele pernei: bila sare bucăți ale benzii pe care ea nu le-a tăiat')
o('F02', PR, "      atins = (q) => iz.inauntru(q) || iz.distanta(q, Rf) <= Rf - s / 2;", "      atins = () => true;", 'p',
  'toată banda dată drept atinsă: în colțurile ei rămâne material')
o('F03', PR, "  const nivelZona = (L: number): number => (scalata ? -MARJA_FUND : w - latimeSectiune(sec, L) - MARJA_FUND);", "  const nivelZona = (_L: number): number => (scalata ? -MARJA_FUND : w - MARJA_FUND);",
  'p', 'freza dreaptă pe fiecare nivel până în creasta pernei: sapă peretele de deasupra nivelului')
o('F04', PR, "      const zona = zonaIntre(p.contururi, grupe, -Mb, nivelZona(nivel));", "      const zona = zonaIntre(p.contururi, grupe, -Mb - 1, nivelZona(nivel));",
  'p', 'buzunarul frezei drepte dincolo de bandă: taie foaia')
o('F05', PR, "      if (atins && delta < dH - 1e-9) {", "      if (atins) {", 'p', 'bucățile doar neatinse și pe inelele pernei: peretele de la picior rămâne netăiat')
o('F06', PR, "      avertismente.push(`freza dreaptă (Ø${fp.diametru}) nu încape în bandă:", "      if (false) avertismente.push(`freza dreaptă (Ø${fp.diametru}) nu încape în bandă:",
  'p', 'freza dreaptă care nu încape, fără avertisment')
o('F07', PR, "          zSigur: p.zSigur, avans: fp.avans ?? p.avans, avansPlonjare: fp.avansPlonjare ?? p.avansPlonjare, sens: fp.sens, raza: Rf, adancimi: [nivel],",
  "          zSigur: p.zSigur, avans: fp.avans ?? p.avans, avansPlonjare: fp.avansPlonjare ?? p.avansPlonjare, sens: fp.sens, raza: Rf, adancimi: [H],",
  'p', 'freza dreaptă la −H dintr-o dată: mai adânc decât pasul')
o('F08', PR, "      for (const b of x.bucati) {\n        coboara(b[0]!, z);", "      for (const b of [] as Punct[][]) {\n        coboara(b[0]!, z);", 'p',
  'bucățile benzii lăsate bilei netăiate: în colțul benzii rămâne material')
# F09 (bucățile benzii pe coarde mai lungi) e practic echivalentă: săgeata unei coarde mută centrul spre insulă cu cel mult
# s²/(8|δ|), dar inelele benzii stau la cel puțin un pas dincolo de δ_H, unde cota e −H oricum; scoasă.

SETURI = {
    'p': ['test/unit/perna.test.ts'],
}
