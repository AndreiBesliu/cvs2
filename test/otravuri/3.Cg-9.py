# Lista de otrăvuri a feliei 3.Cg-9 (contactele „stă pe” de la început care se ridică la aplecare, ADR 0412), 16.12.2026,
# alese de autor: contactele mereu în loc, punctul lor nerotit sau la locul de la început, pragul, cota contactului (din
# fața de jos, din locul piesei, din cele două legături), întoarcerea lor pe piesă și unghiul ei.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


LG = 'extensii/trenulet/sursa/lego/lego.ts'

# martorul: nu schimbă nimic din ce face motorul, deci trebuie să scape
o('M00', LG, '      const h0 = sp.filter((_, k) => k % 3 === 2);', '      const h0 = sp.filter((_, k) => (k % 3) === 2);', 'ridicate', 'martorul (paranteze în plus)')
# --- contactele de la început, în loc doar cât nu s-au ridicat
o('M01', LG, 'if (sp[3 * k + 2]! <= h0[k]! + PE_MASA) pe.push(', 'if (true) pe.push(', 'ridicate', 'contactele de la început rămân în loc la orice aplecare (ca până la 3.Cg-9)')
o('M02', LG, 'pe.push(sp[3 * k]!, sp[3 * k + 1]!);', 'pe.push(pePiese[2 * k]!, pePiese[2 * k + 1]!);', 'ridicate', 'contactul rămas în loc, socotit la locul de la început, nu unde l-a dus aplecarea')
o('M03', LG, 'if (sp[3 * k + 2]! <= h0[k]! + PE_MASA) pe.push(', 'if (sp[3 * k + 2]! <= h0[k]! + 1) pe.push(', 'ridicate', 'pragul, un milimetru în loc de PE_MASA')
o('M04', LG, '        for (let k = 0; k < sp.length; k += 3) { const p = roteste3(sp[k]!, sp[k + 1]!, sp[k + 2]!); sp[k] = p[0]; sp[k + 1] = p[1]; sp[k + 2] = p[2]; }\n', '', 'ridicate', 'punctele contactelor nu se apleacă odată cu bucata')
# --- cota la care stătea fiecare contact
o('M05', LG, "(cotePiese[k / 2] ?? nivel) - nivel);", "0);", 'ridicate', 'cota contactelor, mereu cea a aplecării')
o('M06', LG, '        cote.set(cheie, Math.max(cote.get(cheie) ?? -Infinity, f[6]!));', '        cote.set(cheie, 0);', 'ridicate', 'cota contactului nu vine din fața de jos a piesei de deasupra')
o('M07', LG, '        if (cote) cote.push(sp[k + 2]! + tz!);', '        if (cote) cote.push(sp[k + 2]!);', 'ridicate', 'cota contactului ținută minte fără locul piesei de deasupra')
o('M08', LG, '            if (stePeJ(i, j)) { sprijinPeJ(i, j, pePiese, cotePe); peJ.push(j); }', '            if (stePeJ(i, j)) { sprijinPeJ(i, j, pePiese); peJ.push(j); }', 'ridicate', 'pe masă: cotele sprijinului pe piese nu ajung la aplecare')
o('M09', LG, '|| seAsaza(membri, nivel, pe(), s, vecineDe(g, membri), true, cotePe, ies);', '|| seAsaza(membri, nivel, pe(), s, vecineDe(g, membri), true, [], ies);', 'ridicate', 'pe masă: aplecarea fără cotele sprijinului pe piese')
# --- întoarcerea unui contact ridicat pe piesa care îl ținea
o('M10', LG, '        if (h0.length) {\n          const Pa', '        if (false) {\n          const Pa', 'ridicate', 'un contact ridicat nu se mai întoarce pe piesă (doar iese din loc)')
o('M11', LG, '            const c = Pa[2] + wa[2] * wr - h0[k]!,', '            const c = Pa[2] + wa[2] * wr,', 'ridicate', 'se întoarce la cota aplecării, nu la cota contactului')
o('M12', LG, '            const del = Math.atan2(cb, ca), A = Math.acos(-c / R);', '            const del = Math.atan2(cb, ca), A = Math.acos(c / R);', 'ridicate', 'unghiul întoarcerii, socotit greșit')
o('M13', LG, '          const Pa: P3 = generala ? P0 : [Q[0], Q[1], 0], wa: P3 = generala ? w : [-uy, ux, 0];', '          const Pa: P3 = generala ? P0 : [Q[0], Q[1], 0], wa: P3 = generala ? w : [uy, -ux, 0];', 'ridicate', 'pe axa orizontală, întoarcerea socotită în sens invers')

SETURI = {
    'ridicate': ['test/unit/trenulet.verificare.ridicate.test.ts', 'test/unit/trenulet.verificare.aplecare2.test.ts',
                 'test/unit/trenulet.verificare.aplecare.test.ts', 'test/unit/trenulet.verificare.vecine.test.ts',
                 'test/unit/trenulet.verificare.cade.test.ts', 'test/unit/trenulet.verificare.greutate.test.ts',
                 'test/unit/trenulet.verificare.rastoarna.test.ts'],
}
# Fără probă din browser: atelierul nu se schimbă, iar verdictul vine din același `verificaModel`, probat direct.
E2E = []
E2E_BUILD = False
