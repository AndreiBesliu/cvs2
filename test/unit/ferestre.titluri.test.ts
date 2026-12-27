/**
 * Regula titlului ferestrelor (felia 28.1↑v-14, recenzia lui 28.1↑v-13): `focusInapoi.ts` ia o rădăcină modală nouă drept
 * aceeași fereastră cu una plecată în același lot doar după `aria-labelledby`. Merge numai dacă id-ul e unic pe fereastră și
 * același pe toate rădăcinile ei. Proba citește rădăcinile modale din cod (`aria-modal="true"`) și cere:
 *  - un titlu literal sau, pentru cadrele comune, unul din valorile lor citite din apelurile din cod (altfel cade);
 *  - un titlu pus pe rădăcinile din mai multe fișiere doar dacă e în `ACEEASI_FEREASTRA` (aceeași fereastră, rădăcini schimbate).
 */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

/** Titlurile puse pe rădăcinile din mai multe fișiere, cu fișierele lor: aceeași fereastră, care își schimbă rădăcina. */
const ACEEASI_FEREASTRA: Readonly<Record<string, readonly string[]>> = {
  'import-titlu': ['src/app/FereastraModel.tsx', 'src/app/FereastraRelief.tsx', 'src/app/FereastraVectori3D.tsx', 'src/ui/DialogImport.tsx'],
};

function fisiere(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? fisiere(p) : p.endsWith('.tsx') ? [p.replaceAll('\\', '/')] : [];
  });
}

/** Valorile unui atribut dat cadrului comun (`<Fereastra test="…"`), din toate fișierele. */
function valori(toate: readonly string[], componenta: string, atribut: string): string[] {
  const re = new RegExp(`<${componenta}\\b[^>]*?\\b${atribut}="([^"]+)"`, 'gs');
  return toate.flatMap((f) => [...readFileSync(f, 'utf8').matchAll(re)].map((m) => m[1]!));
}

test('fiecare titlu de fereastră e unic pe fereastră: unul pe rădăcinile din mai multe fișiere doar din listă (28.1↑v-14)', () => {
  const toate = [...fisiere('src/app'), ...fisiere('src/ui'), ...fisiere('src/extensii')];
  const unde = new Map<string, Set<string>>();
  const pune = (t: string, f: string): void => { if (!unde.has(t)) unde.set(t, new Set()); unde.get(t)!.add(f); };
  let radacini = 0;
  for (const f of toate) {
    for (const rand of readFileSync(f, 'utf8').split('\n')) {
      if (!rand.includes('aria-modal="true"')) continue;
      radacini++;
      const literal = /aria-labelledby="([^"]+)"/.exec(rand);
      if (literal) { pune(literal[1]!, f); continue; }
      const expr = /aria-labelledby=\{(.+?)\}(?=[\s>])/.exec(rand);
      if (!expr) continue; // `aria-label`: nu moștenește nimic
      // Cadrele comune: titlul vine din apelurile lor, fiecare valoare e o fereastră a fișierului apelant.
      if (f === 'src/extensii/parti.tsx' && expr[1] === '`${test}-titlu`') {
        for (const v of valori(toate, 'Fereastra', 'test')) pune(`${v}-titlu`, 'src/extensii/<Fereastra>');
        continue;
      }
      if (f === 'src/app/Raportari.tsx' && expr[1] === 'id') {
        for (const v of valori(['src/app/Raportari.tsx'], 'Fereastra', 'id')) pune(v, f);
        continue;
      }
      assert.fail(`${f}: titlul unei ferestre (${expr[1]}) nu se poate citi din cod; scrie-l literal sau învață proba cadrul`);
    }
  }
  assert.ok(radacini >= 20, `rădăcinile modale găsite: ${radacini}`);
  assert.ok(unde.has('extensii-instalare-titlu') && unde.has('raportari-titlu'), 'cadrele comune citite');
  for (const [t, f] of unde) {
    if (f.size < 2) continue;
    assert.deepEqual([...f].sort(), [...(ACEEASI_FEREASTRA[t] ?? [])].sort(), `titlul „${t}” e pus pe ferestrele din ${[...f].join(', ')}`);
  }
});
