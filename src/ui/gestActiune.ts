/**
 * Gestul cu care a fost cerută o acțiune (feliile 28.1↑v-11, v-12): Enter sau clic, pe un rând al paletei (un clic cu
 * `detail` 0, din tastatură sau de la un cititor de ecran, e tastatura). Pleacă împreună cu acțiunea (paleta îl pune în
 * `gest.acum` cât rulează ea și îl scoate la capăt, în `finally`), iar deschizătorul unei ferestre spune că a cerut-o
 * (`gest.ceruta()`, cu gestul de acum; după o promisiune, cu cererea citită înainte din `gest.acum`: cererea nu mai trece după alt gest în afara
 * ferestrelor sau peste o fereastră deschisă). `focusInapoi.ts` îl aplică ferestrei când apare. Un rând
 * care, în starea de acum, nu deschide nimic nu lasă nimic în urmă. Stă în pornire, deci e doar un obiect: `focusInapoi`
 * (cu `ceruta`) vine cu editarea.
 */
export type Gest = 'tastatura' | 'maus';

/**
 * Citit, `gest.acum` dă cererea: gestul cu numărătoarea gesturilor din clipa citirii (`focusInapoi.ts`, felia 28.1↑v-14).
 * Fiecare cerere își ține numărătoarea, deci două cereri în zbor nu se încurcă. Paleta îl scrie ca `Gest`.
 */
export type Cerere = { readonly g: Gest; readonly n: number };

export const gest: { acum: Gest | Cerere | null; ceruta: (g?: Gest | Cerere | null) => void } = {
  acum: null,
  ceruta: () => undefined,
};
