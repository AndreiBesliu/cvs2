import { spawnSync } from 'node:child_process';

/** Interpretorul Python al probelor care rulează unelte Python: `python3` pe Linux, `python` pe Windows. */
function python(): string {
  for (const p of ['python3', 'python']) {
    if (spawnSync(p, ['--version'], { encoding: 'utf8' }).status === 0) return p;
  }
  throw new Error('proba cere Python 3 (python3 sau python)');
}

export const PY = python();
