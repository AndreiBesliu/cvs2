/**
 * Felia 10.9↑g (auditul din 21.12, „Îmbunătățiri”, primul punct): verificarea intrărilor (ADR 0030 §3 c) măsura
 * semicercul fiecărei intrări candidate față de buclele tuturor celorlalte tăieturi cu urechi, deci perechile creșteau cu
 * pătratul numărului de piese. Cutiile sunt o margine de jos a distanței: o buclă cu cutia mai departe decât pragul nu se
 * mai măsoară, iar programul rămâne același. Proba numără perechile măsurate, nu timpul. Felia 10.9↑g-2: o grilă strânsă,
 * cu vecinii mai aproape decât pragul, ca proba să atingă și ramura măsurată; filtrul strict pe cutii (`departeCutii`).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { programDinDocument } from '../../src/cam/job.ts';
import { apropiereContururi, contorApropieri, departeCutii, distantaCutii } from '../../src/geom/apropiere.ts';
import { arc, LINIE } from '../../src/geom/contur.ts';
import { cutieContur } from '../../src/geom/cutie.ts';
import type { Document } from '../../src/model/document.ts';
import { docDin, ID } from './ajutor-document.ts';

/** O grilă n × n de pătrate de 30 mm, la `pas` mm una de alta, fiecare tăiată pe exterior cu urechi și cu intrări. */
function grila(n: number, pas = 50): Document {
  const forme = [];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      forme.push({ id: `p${i}x${j}`, forma: { tip: 'dreptunghi' as const, latime: 30, inaltime: 30, razaColt: 0 }, matrice: { ...ID, e: 20 + pas * i, f: 20 + pas * j } });
    }
  }
  const d = docDin({ latime: pas * n + 40, inaltime: pas * n + 40, grosime: 12 }, ...forme);
  const urechi = { numar: 2, latime: 8, grosime: 2 };
  return { ...d, piese: d.piese.map((p) => ({ ...p, operatii: p.operatii.map((o) => ({ ...o, adancime: 12, pas: 6, urechi, intrari: { raza: 3 } })) })) };
}

function perechi(n: number, pas = 50): { perechi: number; avertismente: readonly string[] } {
  const inainte = contorApropieri.n;
  const j = programDinDocument(grila(n, pas));
  assert.ok(j.ok, j.ok ? '' : j.motiv);
  return { perechi: contorApropieri.n - inainte, avertismente: j.ok ? j.avertismente : [] };
}

test('felia 10.9↑g: perechile măsurate de verificarea intrărilor cresc liniar cu piesele, nu cu pătratul lor', () => {
  // La 50 mm, buclele vecinilor stau la 14 mm, deci cutia oricărui semicerc (cel mult 2ρ = 6 mm în afară) rămâne la cel
  // puțin 8 mm de ele, peste pragul de 7: nicio buclă străină nu se măsoară. Perechile pe piesă (4, ale buclei înseși și
  // ale degajărilor) rămân aceleași, oricâte piese ar fi; înainte de filtru: 19 la 16 piese, 259 la 256.
  const p4 = perechi(4).perechi, p16 = perechi(16).perechi;
  assert.ok(p4 > 0, 'proba măsoară ceva');
  assert.ok(p16 / 256 <= 2 * (p4 / 16), `perechi pe piesă: ${p4 / 16} la 16 piese, ${p16 / 256} la 256`);
  assert.ok(p16 < 256 * 40, `la 256 de piese: ${p16} perechi`);
});

test('felia 10.9↑g-2: vecinii mai aproape decât pragul se măsoară, iar intrarea refuzată rămâne refuzată', () => {
  // La 40 mm, buclele stau la 4 mm: cutiile semicercurilor ajung sub prag, deci buclele vecine se măsoară (mai mult decât
  // cele 4 perechi pe piesă de la 50 mm). Pătratul din mijloc n-are unde pune intrarea fără să treacă la mai puțin de
  // D + 1 mm de bucla cu urechi a unui vecin (ADR 0030 §3 c), deci intrarea lui se omite, ca înainte de filtru; un
  // filtru care sare perechile apropiate i-ar primi intrarea.
  const { perechi: p, avertismente } = perechi(3, 40);
  assert.ok(p / 9 > 4, `perechi pe piesă la 40 mm: ${p / 9}`);
  assert.deepEqual(avertismente.filter((a) => a.includes('intrarea')).map((a) => a.split(':')[0]), ['p1x1/p1x1']);
});

test('felia 10.9↑g-2: cutia unui arc poate ieși cu câțiva ulp peste distanța măsurată; `departeCutii` nu sare perechea', () => {
  // Semicercul de rază 3 și o linie la exact 7 mm sub cutia lui (găsite prin căutare): cutiile dau 7, măsurarea
  // 6,999999999999998. Un filtru fără marjă ar spune „departe”, deși intrarea trebuie refuzată.
  const a = { x: 7.67, y: 1.34 }, b = { x: 2.458472907618604, y: 4.313211288384112 }, yl = 12.826605644192055;
  const semi = { inchis: false, varfuri: [{ p: a, s: arc(1) }, { p: b, s: LINIE }] };
  const cs = cutieContur(semi);
  const lin = { inchis: false, varfuri: [{ p: { x: cs.minX - 5, y: yl }, s: LINIE }, { p: { x: cs.maxX + 5, y: yl }, s: LINIE }] };
  const cl = cutieContur(lin);
  assert.ok(distantaCutii(cs, cl) >= 7, 'cutiile stau la prag');
  assert.ok(apropiereContururi(semi, lin, 7).distanta < 7, 'măsurarea dă puțin sub prag');
  assert.equal(departeCutii(cs, cl, 7), false);
  assert.equal(departeCutii(cs, cl, 7 - 1e-3), true, 'la un prag mai mic, cutiile sunt departe');
});
