/**
 * Gruparea capetelor (felia 3.Bx): aceleași grupuri ca la comparația tuturor perechilor (închise tranzitiv, pe cheie), oricât
 * de dese ar fi capetele, și fără comparații pătratice.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { grupeazaCapete } from '../../src/io/capete.ts';
import type { Punct } from '../../src/geom/contur.ts';

function toatePerechile(pct: readonly Punct[], chei: readonly string[], tol: number): string[] {
  const t = pct.map((_, i) => i);
  const r = (i: number): number => (t[i] === i ? i : (t[i] = r(t[i]!)));
  for (let i = 0; i < pct.length; i++) {
    for (let j = 0; j < i; j++) {
      if (chei[i] === chei[j] && Math.hypot(pct[i]!.x - pct[j]!.x, pct[i]!.y - pct[j]!.y) <= tol) t[r(i)] = r(j);
    }
  }
  const g = new Map<number, number[]>();
  pct.forEach((_, i) => { const k = r(i); g.set(k, [...(g.get(k) ?? []), i]); });
  return [...g.values()].map((m) => m.join(',')).sort();
}

test('aceleași grupuri ca la toate perechile, pe puncte dese, pe lanțuri și pe două straturi', () => {
  let s = 12345;
  const rnd = (): number => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
  const tol = 0.01;
  for (let caz = 0; caz < 300; caz++) {
    const n = 1 + Math.floor(rnd() * 60);
    const latura = [0.02, 0.05, 0.2, 1][caz % 4]!;
    const pct: Punct[] = [], chei: string[] = [];
    for (let i = 0; i < n; i++) {
      pct.push(rnd() < 0.2 && i > 0 ? { ...pct[Math.floor(rnd() * i)]! } : { x: -1 + rnd() * latura, y: 3 + rnd() * latura });
      chei.push(rnd() < 0.3 ? 'a' : 'b');
    }
    const g = grupeazaCapete(n, (j) => pct[j]!, tol, (j) => chei[j]!);
    assert.deepEqual(g!.map((m) => m.join(',')).sort(), toatePerechile(pct, chei, tol), `cazul ${caz}`);
  }
});

test('grupurile în ordinea primului capăt', () => {
  const pct = [{ x: 0, y: 0 }, { x: 5, y: 0 }, { x: 0, y: 0 }];
  assert.deepEqual(grupeazaCapete(3, (j) => pct[j]!, 0.01, () => ''), [[0, 2], [1]]);
});

test('40 000 de capete în același loc: cel mult 10 citiri de punct pe capăt', () => {
  let citiri = 0;
  const n = 40_000;
  const g = grupeazaCapete(n, (j) => { citiri++; return { x: (j % 7) * 1e-4, y: (j % 5) * 1e-4 }; }, 0.01, () => '');
  assert.equal(g!.length, 1);
  assert.ok(citiri <= 10 * n, String(citiri));
});

test('două rozete la 0,012 mm una de alta (peste rezoluție): tot cel mult 10 citiri pe capăt', () => {
  let citiri = 0;
  const n = 40_000;
  const g = grupeazaCapete(n, (j) => { citiri++; return { x: j % 2 === 0 ? 0 : 0.012, y: 0 }; }, 0.01, () => '');
  assert.equal(g!.length, 2);
  assert.ok(citiri <= 10 * n, String(citiri));
});

test('o bucată deja în grup se sare și când cutia ei e aproape, dar niciun capăt al ei', () => {
  // Bucata din (0 … 0,005)²: capetele în două colțuri opuse; cel din (0,0118; 0,0118) e la sub rezoluție de cutie, nu de ele.
  // Punctul de legătură (0,006; 0,006) le pune în același grup.
  const pct = (j: number): Punct => (j === 0 ? { x: 0.006, y: 0.006 }
    : j <= 20_000 ? (j % 2 === 0 ? { x: 0, y: 0.0049 } : { x: 0.0049, y: 0 })
      : { x: 0.0118, y: 0.0118 });
  let citiri = 0;
  const n = 40_000;
  const g = grupeazaCapete(n, (j) => { citiri++; return pct(j); }, 0.01, () => '');
  assert.equal(g!.length, 1);
  assert.ok(citiri <= 10 * n, String(citiri));
});

test('aranjamentul care cere toate perechile: peste buget, fără grupuri, fără să țină zeci de secunde', () => {
  // Grămada din colțurile unei bucăți și una aproape de cutia ei, dar de niciun capăt: fiecare din a doua o parcurge pe prima.
  const N = 20_000, h = 0.005;
  const pct = (j: number): Punct => (j < N ? { x: 0, y: 0 } : j === N ? { x: h - 1e-6, y: h - 1e-6 } : { x: h + 0.0069, y: -0.0069 });
  const t = performance.now();
  assert.equal(grupeazaCapete(2 * N + 1, pct, 0.01, () => ''), null);
  // Liber, ține ~0,3 s; sub încărcare a ajuns la 2,8 s. Cu bugetul de 100 de ori mai mare (otrava C09) ar ține peste un
  // minut, deci pragul de 10 s le desparte fără să cadă pe un runner lent.
  assert.ok(performance.now() - t < 10_000);
});
