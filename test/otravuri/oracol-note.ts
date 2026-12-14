/**
 * Pentru otrăvurile „O” ale notelor în export (felia 10.4↑z-6, `test/otravuri/10.4z6.py`): corpusul exportului 2D scris din
 * nou (`scripts/export2d-corpus.ts`) și oracolul Python al notelor (`export2d_note.py`) pe el. Nu e în suita unitară (n-are
 * `.test.ts`): îl cheamă unealta de otrăvuri, într-o clonă cu venv-ul oracolelor (`.tmp/venv-export2d`, ca în CI).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, rmSync } from 'node:fs';

test('notele corpusului, recitite de oracolul Python', () => {
  const dosar = '.tmp/export2d-otrava-note';
  rmSync(dosar, { recursive: true, force: true });
  execFileSync('node', ['scripts/export2d-corpus.ts', dosar], { stdio: 'pipe' });
  execFileSync('gs', ['-q', '-dSAFER', '-dBATCH', '-dNOPAUSE', '-dEPSCrop', '-sDEVICE=pdfwrite', '-dCompressPages=false', `-sOutputFile=${dosar}/note-eps.pdf`, `${dosar}/note.eps`], { stdio: 'pipe' });
  const python = ['.tmp/venv-export2d/bin/python', '.tmp/venv-export2d/Scripts/python.exe'].find((p) => existsSync(p));
  assert.ok(python, 'venv-ul oracolelor lipsește');
  try {
    execFileSync(python, ['test/oracles-py/export2d_note.py', dosar], { stdio: 'pipe', encoding: 'utf-8' });
  } catch (e) {
    assert.fail(String((e as { stdout?: string }).stdout ?? e));
  }
});
