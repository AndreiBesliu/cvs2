/**
 * Codurile refuzurilor serverului (ADR 0156): în `details` ale `HttpsError`-ului, lângă mesajul (în română) pe care îl arată
 * clienții de dinaintea codurilor. Aplicația alege textul, în limba omului; un cod pe care nu-l cunoaște primește un mesaj
 * general. Doar tipuri: nimic din el nu intră în pachet (aplicația n-ar trebui să primească o bucată comună în plus).
 */
export type RefuzProiecte =
  | 'cont-neconfirmat' | 'fara-drept' | 'plin-spatiu' | 'plin-numar' | 'prea-des' | 'in-cos' | 'doar-din-cos'
  | 'intrerupta' | 'fisier-stricat' | 'lipsa-din-cont' | 'prea-multe-parti';

export type RefuzAbonament = 'fara-abonament' | 'email-neconfirmat' | 'cont-neconfirmat' | 'nivel-indisponibil' | 'plata-indisponibila' | 'alta-fereastra';

/** `plin-spatiu` poartă octeții (`folosit`, cu versiunea cerută, și `spatiu`); `plin-numar` și `prea-des`, plafonul (`maxim`). */
export type DetaliiRefuz<R extends string> = { readonly refuz: R; readonly folosit?: number; readonly spatiu?: number; readonly maxim?: number };
