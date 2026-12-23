import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PY } from './ajutor-python.ts';

/**
 * Poarta otrăvurilor pe repo (felia 3.Br): nicio otravă nou VOID, niciun rând rămas în urmă în `void-cunoscute.txt`.
 * Stă separat de probele porții: cât unealta otrăvurilor aplică o otravă (`OTRAVURI_APLICATA`), ancora acelei otrăvi lipsește
 * din fișier, deci poarta ar cădea și ar face din orice otravă una „prinsă”, și la `plin` (recenzia lui 3.Br).
 */
const RAD = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const aplicata = process.env.OTRAVURI_APLICATA;

test('poarta trece pe listele repo-ului: nicio otravă nou stricată, niciun rând rămas în urmă',
  { skip: aplicata ? `otrava ${aplicata} e aplicată` : false }, () => {
    const r = spawnSync(PY, ['-B', '-X', 'utf8', join(RAD, 'scripts', 'otravuri-poarta.py')], { cwd: RAD, encoding: 'utf8' });
    assert.equal(r.status, 0, `${r.stdout}${r.stderr}`);
  });
