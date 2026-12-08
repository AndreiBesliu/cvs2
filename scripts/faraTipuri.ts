/**
 * O sursă TypeScript fără tipuri, la fel pe orice Node (felia 3.Bi). `stripTypeScriptTypes` (experimental în Node) pune
 * goluri în locul tipurilor, cu aceleași poziții (unități UTF-16), dar nu cu același caracter: Node 26.13 scrie U+00A0 în locul
 * unei litere de doi octeți dintr-un comentariu golit (ă, î, ș), Node 26.14 scrie un spațiu. Amprenta unui pachet construit
 * (Easy 3Draw, `js/atelier.js`) ieșea deci alta după versiunea de Node. Aici fiecare gol devine un spațiu, deci ieșirea e
 * aceeași; ce n-a fost golit rămâne neatins (și un U+00A0 dintr-un text: sursele extensiilor nu-l scriu ca atare, proba lor).
 */
import { stripTypeScriptTypes } from 'node:module';

/** Ieșirea lui `stripTypeScriptTypes` adusă la goluri din spații; refuză o ieșire care face altceva decât să golească. */
export function golurileCaSpatii(sursa: string, iesire: string): string {
  if (iesire.length !== sursa.length) {
    throw new Error(`stripTypeScriptTypes a schimbat lungimea (${sursa.length} → ${iesire.length}): pozițiile nu mai sunt ale sursei`);
  }
  let rezultat = '';
  let inceput = 0;
  for (let i = 0; i < iesire.length; i++) {
    const c = iesire.charCodeAt(i);
    if (c === sursa.charCodeAt(i)) continue;
    if (!/\s/.test(iesire[i]!)) throw new Error(`stripTypeScriptTypes a pus altceva decât un gol la ${i}`);
    if (c === 0x20) continue;
    rezultat += iesire.slice(inceput, i) + ' ';
    inceput = i + 1;
  }
  return inceput === 0 ? iesire : rezultat + iesire.slice(inceput);
}

/** Sursa fără tipuri (modul `strip`), cu golurile ca spații. */
export function faraTipuri(sursa: string): string {
  return golurileCaSpatii(sursa, stripTypeScriptTypes(sursa, { mode: 'strip' }));
}
