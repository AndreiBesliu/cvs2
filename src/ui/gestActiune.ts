/**
 * Gestul cu care a fost cerută o acțiune (feliile 28.1↑v-11, v-12): Enter sau clic, pe un rând al paletei (un clic cu
 * `detail` 0, din tastatură sau de la un cititor de ecran, e tastatura). Pleacă împreună cu acțiunea (paleta îl pune în
 * `gest.acum` cât rulează ea și îl scoate la capăt, în `finally`), iar deschizătorul unei ferestre spune că a cerut-o
 * (`gest.ceruta()`, cu gestul de acum; după o promisiune, cu gestul luat înainte: cererea nu mai trece după alt gest în afara
 * ferestrelor sau peste o fereastră deschisă). `focusInapoi.ts` îl aplică ferestrei când apare. Un rând
 * care, în starea de acum, nu deschide nimic nu lasă nimic în urmă. Stă în pornire, deci e doar un obiect: `focusInapoi`
 * (cu `ceruta`) vine cu editarea.
 */
export type Gest = 'tastatura' | 'maus';

export const gest: { acum: Gest | null; ceruta: (g?: Gest | null) => void } = { acum: null, ceruta: () => undefined };
