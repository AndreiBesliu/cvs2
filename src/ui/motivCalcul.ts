/*
 * Refuzurile calculului pe înțeles (ADR 0291, felia 28.8↑j; constatarea 7 a auditului ferestrei exportului). Textele motivelor
 * sunt ale lucrării (`src/cam/`) și vorbesc cu id-urile din lume („e2/c1”) și cu numere scrise cu punct; fereastra le arată cu
 * numele elementelor, ca în listă, iar în română cu virgula. Pur: fără React, fără document.
 */

/** Un id din lume: instanța, apoi nodul (`idLume`, `src/model/lume.ts`), fiecare din `[A-Za-z0-9_-]`. */
const ID_LUME = /[A-Za-z0-9_-]+\/[A-Za-z0-9_-]+/g;


/**
 * Motivul `motiv` al calculului, cu id-urile cunoscute (`descrieri`) înlocuite de numele elementelor și, cu `virgula`, numerele
 * scrise de lucrare cu punct („1.000”, „24.0”) cu virgulă. Numerele se schimbă înaintea numelor, ca numele să rămână cum le scrie
 * lista. Avertismentele (28.9↑h-2) trec prin aceeași funcție, iar cele deja traduse, fără `virgula`. `pastrate`: numele date de
 * om care pot începe un text („Raft 1.2: …”, avertismentele „Toate foile”): rămân cum le-a scris, fără virgulă. `cheie`: operația primului element numit care are una (`operatii`), pentru „Du-mă la …”; altfel `null`.
 */
export function motivPeInteles(
  motiv: string, descrieri: ReadonlyMap<string, string>, operatii: ReadonlyMap<string, string>, virgula: boolean, pastrate: readonly string[] = [],
): { readonly text: string; readonly cheie: string | null } {
  // Cel mai lung prefix: un nume de foaie poate conține „: ”.
  const prefix = pastrate.reduce((c, n) => (motiv.startsWith(`${n}: `) && n.length + 2 > c.length ? `${n}: ` : c), '');
  const rest = motiv.slice(prefix.length);
  const cuVirgula = virgula ? rest.replace(/(\d)\.(\d)/g, '$1,$2') : rest;
  let cheie: string | null = null;
  const text = cuVirgula.replace(ID_LUME, (id) => {
    const nume = descrieri.get(id);
    if (nume === undefined) return id;
    cheie ??= operatii.get(id) ?? null;
    return nume;
  });
  return { text: prefix + text, cheie };
}

/**
 * Un avertisment din Rezultat: ca un refuz, cu virgula doar în română și doar dacă nu e deja în limba omului (`traduse`: al
 * pieselor desprinse, scris cu `t()`); numele foilor (`foi`) rămân cum le-a scris omul.
 */
export function avertismentPeInteles(
  avertisment: string, traduse: readonly string[], romana: boolean, descrieri: ReadonlyMap<string, string>, operatii: ReadonlyMap<string, string>,
  foi: readonly string[],
): { readonly text: string; readonly cheie: string | null } {
  return motivPeInteles(avertisment, descrieri, operatii, romana && !traduse.includes(avertisment), foi);
}

