/**
 * Gestul cu care a fost cerută o acțiune (felia 28.1↑v-11, recenzia lui 28.1↑v-10): Enter sau clic, pe un rând al paletei.
 * Pleacă împreună cu acțiunea (`executa` al aplicației îl pune în `gest.acum` cât rulează ea și îl scoate la capăt, în
 * `finally`), iar deschizătorul unei ferestre spune că a cerut-o (`gest.ceruta()`, cu gestul de acum sau cu cel luat înaintea
 * unei promisiuni); `focusInapoi.ts` îl aplică ferestrei când apare. Un rând care, în starea de acum, nu deschide nimic nu
 * lasă nimic în urmă. Stă în pornire, deci e doar un obiect: `focusInapoi` (cu `ceruta`) vine cu editarea.
 */
export type Gest = 'tastatura' | 'maus';

export const gest: { acum: Gest | null; ceruta: (g?: Gest | null) => void } = { acum: null, ceruta: () => undefined };
