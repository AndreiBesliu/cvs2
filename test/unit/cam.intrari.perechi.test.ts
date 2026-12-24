/**
 * Felia 10.9↑g (auditul din 21.12, „Îmbunătățiri”, primul punct): verificarea intrărilor (ADR 0030 §3 c) măsura
 * semicercul fiecărei intrări candidate față de buclele tuturor celorlalte tăieturi cu urechi, deci perechile creșteau cu
 * pătratul numărului de piese. Cutiile sunt o margine de jos a distanței: o buclă cu cutia mai departe decât pragul nu se
 * mai măsoară, iar programul rămâne același. Proba numără perechile măsurate, nu timpul.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { programDinDocument } from '../../src/cam/job.ts';
import { contorApropieri } from '../../src/geom/apropiere.ts';
import type { Document } from '../../src/model/document.ts';
import { docDin, ID } from './ajutor-document.ts';

/** O grilă n × n de pătrate de 30 mm, la 50 mm una de alta, fiecare tăiată pe exterior cu urechi și cu intrări. */
function grila(n: number): Document {
  const forme = [];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      forme.push({ id: `p${i}x${j}`, forma: { tip: 'dreptunghi' as const, latime: 30, inaltime: 30, razaColt: 0 }, matrice: { ...ID, e: 20 + 50 * i, f: 20 + 50 * j } });
    }
  }
  const d = docDin({ latime: 50 * n + 40, inaltime: 50 * n + 40, grosime: 12 }, ...forme);
  const urechi = { numar: 2, latime: 8, grosime: 2 };
  return { ...d, piese: d.piese.map((p) => ({ ...p, operatii: p.operatii.map((o) => ({ ...o, adancime: 12, pas: 6, urechi, intrari: { raza: 3 } })) })) };
}

function perechi(n: number): number {
  const inainte = contorApropieri.n;
  const j = programDinDocument(grila(n));
  assert.ok(j.ok, j.ok ? '' : j.motiv);
  return contorApropieri.n - inainte;
}

test('felia 10.9↑g: perechile măsurate de verificarea intrărilor cresc liniar cu piesele, nu cu pătratul lor', () => {
  // Fiecare pătrat are cel mult 8 vecini mai aproape decât pragul (Ø + 1 mm față de semicerc): perechile pe piesă rămân
  // aceleași, oricâte piese ar fi. Înainte de filtru, la 256 de piese se măsurau peste 255 de bucle pentru fiecare
  // semicerc încercat.
  const p4 = perechi(4), p16 = perechi(16);
  assert.ok(p4 > 0, 'proba măsoară ceva');
  assert.ok(p16 / 256 <= 2 * (p4 / 16), `perechi pe piesă: ${p4 / 16} la 16 piese, ${p16 / 256} la 256`);
  assert.ok(p16 < 256 * 40, `la 256 de piese: ${p16} perechi`);
});
