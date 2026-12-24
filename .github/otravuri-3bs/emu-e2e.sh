#!/usr/bin/env bash
# Otrăvurile 3.Bs ale probelor e2e de pe emulatoare (`test/e2e-emulator/`), cu unealta lor, în `firebase emulators:exec`:
# câte o listă pe rând (baza întâi, apoi otrăvurile ei). O listă cu baza roșie se sare, cu motivul în jurnal.
set -u
while IFS=$'\t' read -r lista ids; do
  [ -z "$lista" ] && continue
  # shellcheck disable=SC2086
  python -B -X utf8 scripts/otravuri-emulatoare.py "$lista" baza $ids || echo "LISTA-OPRITA $lista"
done < .github/otravuri-3bs/emu-e2e.tsv
exit 0
