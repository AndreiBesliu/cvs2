/**
 * Regula titlului ferestrelor (feliile 28.1↑v-14, v-15): `focusInapoi.ts` ia o rădăcină modală nouă drept aceeași fereastră
 * cu una plecată în același lot doar după `aria-labelledby`. Merge numai dacă id-ul e unic pe fereastră și același pe toate
 * rădăcinile ei. Proba citește din cod etichetele JSX (și cele întinse pe mai multe rânduri) ale rădăcinilor: `aria-modal`
 * („"true"” sau `{true}`) și `<dialog>`, plus apelurile celor două cadre comune, `<Fereastra test="…">` al extensiilor
 * (titlul e `<test>-titlu`, socotit la fișierul apelant) și `<Fereastra id="…">` al raportărilor. Cere:
 *  - un titlu literal (un titlu calculat cade, afară de cele două cadre, citite din apelurile lor, care trebuie să fie literale);
 *  - un titlu pus pe mai multe rădăcini (în același fișier sau în fișiere diferite) doar dacă e în `ACEEASI_FEREASTRA`, cu
 *    exact fișierele și numărul rădăcinilor din fiecare;
 *  - nicio intrare din `ACEEASI_FEREASTRA` rămasă fără rădăcinile ei.
 *
 * Ce nu vede (limitele, felia 28.1↑v-15): o componentă nouă care primește titlul ca proprietate (alta decât cele două cadre)
 * cade doar dacă își pune `aria-labelledby` calculat; rădăcini făcute fără JSX (`createElement`, `innerHTML`); un id pus în
 * altă parte decât pe rădăcină (titlul din `aria-labelledby` e cel judecat); paginile din afara editorului (`/admin` n-are
 * `focusInapoi`). Rădăcina refolosită de React (același loc, alt titlu) e o singură fereastră, cu gestul ei: paza n-o vede,
 * fiindcă nu e o rădăcină nouă (`focusInapoi.ts`, „Gestul ține de rădăcina DOM”).
 */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

/**
 * Titlurile puse pe mai multe rădăcini, cu numărul rădăcinilor din fiecare fișier: aceeași fereastră. Importul își schimbă
 * rădăcina (DialogImport ↔ relieful ↔ modelul ↔ vectorii 3D); instalarea extensiei are câte o rădăcină pe fiecare pas, din
 * același `Instalare` (pachetul din fișier sau de la o adresă, pachetul din bibliotecă).
 */
const ACEEASI_FEREASTRA: Readonly<Record<string, Readonly<Record<string, number>>>> = {
  'import-titlu': { 'src/app/FereastraModel.tsx': 1, 'src/app/FereastraRelief.tsx': 1, 'src/app/FereastraVectori3D.tsx': 1, 'src/ui/DialogImport.tsx': 1 },
  'extensii-instalare-titlu': { 'src/extensii/Instalare.tsx': 10 },
};

function fisiere(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? fisiere(p) : p.endsWith('.tsx') ? [p.replaceAll('\\', '/')] : [];
  });
}

/** Etichetele JSX deschise ale unui fișier: numele și textul atributelor, pe oricâte rânduri, cu acolade și șiruri. */
function etichete(src: string): { nume: string; atr: string }[] {
  const out: { nume: string; atr: string }[] = [];
  const re = /<([A-Za-z][\w.]*)\b/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src)) !== null) {
    let i = re.lastIndex, acolade = 0, sir = '';
    for (; i < src.length; i++) {
      const c = src[i]!;
      if (sir !== '') { if (c === sir && src[i - 1] !== '\\') sir = ''; continue; }
      if (c === '"' || c === "'" || c === '`') sir = c;
      else if (c === '{') acolade++;
      else if (c === '}') acolade--;
      else if (c === '>' && acolade === 0) break;
    }
    out.push({ nume: m[1]!, atr: src.slice(re.lastIndex, i) });
  }
  return out;
}

/** Valoarea unui atribut: literală (`"…"`) sau calculată (`{…}`, cu acoladele echilibrate), ori `null` fără el. */
function atribut(atr: string, nume: string): { literal: string } | { expr: string } | null {
  const m = new RegExp(`(?:^|\\s)${nume}=`).exec(atr);
  if (m === null) return null;
  const i = m.index + m[0].length;
  if (atr[i] === '"') return { literal: atr.slice(i + 1, atr.indexOf('"', i + 1)) };
  let j = i, acolade = 0;
  for (; j < atr.length; j++) {
    if (atr[j] === '{') acolade++;
    else if (atr[j] === '}' && --acolade === 0) break;
  }
  return { expr: atr.slice(i + 1, j).trim() };
}

/** Rădăcinile modale și titlurile lor, cu fișierul: `[titlu, fișier][]`; un titlu care nu se poate citi din cod aruncă. */
function titluri(surse: ReadonlyMap<string, string>): [string, string][] {
  const out: [string, string][] = [];
  for (const [f, src] of surse) {
    const cuFereastraExtensiilor = f === 'src/extensii/parti.tsx' || /import\s*\{[^}]*\bFereastra\b[^}]*\}\s*from\s*'\.\/parti\.tsx'/.test(src);
    for (const e of etichete(src)) {
      if (e.nume === 'Fereastra' && (cuFereastraExtensiilor || f === 'src/app/Raportari.tsx')) {
        const v = atribut(e.atr, cuFereastraExtensiilor ? 'test' : 'id');
        if (v === null || !('literal' in v)) throw new Error(`${f}: <Fereastra> cu titlul calculat (${v === null ? 'lipsă' : v.expr}); scrie-l literal`);
        out.push([cuFereastraExtensiilor ? `${v.literal}-titlu` : v.literal, f]);
        continue;
      }
      const modal = atribut(e.atr, 'aria-modal');
      const radacina = e.nume === 'dialog'
        || (modal !== null && ('literal' in modal ? modal.literal === 'true' : modal.expr === 'true'));
      if (!radacina) continue;
      const t = atribut(e.atr, 'aria-labelledby');
      if (t === null) continue; // `aria-label`: nu moștenește nimic
      if ('literal' in t) { out.push([t.literal, f]); continue; }
      // Cele două cadre comune: titlul vine din apelurile lor, citite mai sus.
      if ((f === 'src/extensii/parti.tsx' && t.expr === '`${test}-titlu`') || (f === 'src/app/Raportari.tsx' && t.expr === 'id')) continue;
      throw new Error(`${f}: titlul unei ferestre (${t.expr}) nu se poate citi din cod; scrie-l literal sau învață proba cadrul`);
    }
  }
  return out;
}

/** Fiecare titlu, cu numărul rădăcinilor lui din fiecare fișier. */
function numarate(t: readonly [string, string][]): Map<string, Record<string, number>> {
  const unde = new Map<string, Record<string, number>>();
  for (const [titlu, f] of t) {
    const r = unde.get(titlu) ?? {};
    r[f] = (r[f] ?? 0) + 1;
    unde.set(titlu, r);
  }
  return unde;
}

const sorta = (r: Readonly<Record<string, number>>): [string, number][] => Object.entries(r).sort(([a], [b]) => a.localeCompare(b));

function judeca(surse: ReadonlyMap<string, string>): void {
  const unde = numarate(titluri(surse));
  assert.ok([...unde.values()].reduce((s, r) => s + Object.values(r).reduce((a, b) => a + b, 0), 0) >= 25, 'rădăcinile găsite');
  for (const [t, r] of unde) {
    if (Object.values(r).reduce((a, b) => a + b, 0) < 2 && ACEEASI_FEREASTRA[t] === undefined) continue;
    assert.deepEqual(sorta(r), sorta(ACEEASI_FEREASTRA[t] ?? {}), `titlul „${t}” e pus pe rădăcinile din ${sorta(r).map(([f, n]) => `${f} ×${n}`).join(', ')}`);
  }
  for (const t of Object.keys(ACEEASI_FEREASTRA)) assert.ok(unde.has(t), `„${t}” din listă n-are nicio rădăcină`);
}

function sursele(): Map<string, string> {
  return new Map([...fisiere('src/app'), ...fisiere('src/ui'), ...fisiere('src/extensii')].map((f) => [f, readFileSync(f, 'utf8')]));
}

test('fiecare titlu de fereastră e unic pe fereastră: unul pe mai multe rădăcini doar din listă (28.1↑v-14, v-15)', () => {
  const s = sursele();
  const unde = numarate(titluri(s));
  assert.ok(unde.has('extensii-instalare-titlu') && unde.has('raportari-titlu') && unde.has('manual-titlu'), 'cadrele comune și `<dialog>` citite');
  judeca(s);
});

// Cazurile pe care paza din 28.1↑v-14 le scăpa (recenzia ei), fiecare pe o copie a surselor.
test('paza prinde: titlul pe alt rând, `aria-modal={true}`, `<dialog>`, același titlu de două ori în același fișier (28.1↑v-15)', () => {
  const cazuri: [string, string, string][] = [
    ['src/app/Aspectul.tsx', 'aria-modal="true" aria-labelledby="aspect-titlu"', 'aria-modal="true"\n      aria-labelledby="setari-titlu"'],
    ['src/app/Aspectul.tsx', 'aria-modal="true" aria-labelledby="aspect-titlu"', 'aria-modal={true} aria-labelledby="setari-titlu"'],
    ['src/app/Manual.tsx', 'aria-labelledby="manual-titlu"', 'aria-labelledby="setari-titlu"'],
    ['src/app/Raportari.tsx', '<Fereastra id="raportari-titlu"', '<Fereastra id="raportare-titlu"'],
    ['src/extensii/parti.tsx', 'test="extensii-scoatere"', 'test="extensii-adresa"'],
  ];
  for (const [f, vechi, nou] of cazuri) {
    const s = sursele();
    assert.ok(s.get(f)?.includes(vechi), `${f}: ${vechi}`);
    s.set(f, s.get(f)!.replace(vechi, nou));
    assert.throws(() => { judeca(s); }, assert.AssertionError, `${f}: ${nou}`);
  }
});

test('paza prinde: `<Fereastra test={…}>` calculat și o intrare din listă rămasă fără rădăcini (28.1↑v-15)', () => {
  const s = sursele();
  s.set('src/extensii/Instalare.tsx', s.get('src/extensii/Instalare.tsx')!.replace('test="extensii-adresa"', "test={'extensii-adresa'}"));
  assert.throws(() => { judeca(s); }, /titlul calculat/);
  const s2 = sursele();
  for (const f of Object.keys(ACEEASI_FEREASTRA['import-titlu']!)) s2.set(f, s2.get(f)!.replaceAll('aria-labelledby="import-titlu"', `aria-labelledby="${f}-titlu"`));
  assert.throws(() => { judeca(s2); }, /din listă n-are nicio rădăcină/);
});
