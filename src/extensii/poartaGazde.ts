/**
 * Ușile porții extensiilor (ADR 0154, felia 3.Bu-9), partea cadrului: ce dă carcasa (fereastra Importă, fereastra Imprimanta,
 * fereastra extensiei, dialogurile Mașinii) ajunge la serviciile cadrului doar prin poartă. Carcasa judecă refuzurile pe loc, iar
 * schimbarea ferestrei sau dialogul le face prin ușa primită: cât mașina se mișcă, cererea așteaptă în banda extensiilor. Pur, ca
 * proba unitară a inventarului (`test/unit/extensii.poarta.test.ts`) să treacă prin aceleași funcții ca `cadru.ts`.
 */
import type { PoartaUi } from '../app/lucrare.ts';
import type { PropuneForme, PropuneFormeCarcasa } from './forme.ts';
import { laImprimanta, servesteImprimanta, type ImprimantaCarcasa, type TrimiteImprimanta } from './imprimanta.ts';
import { cereriImprimanta, usa, type DetaliuBanda, type ExtensieCerere, type Poarta } from './poarta.ts';
import type { RaspunsServiciu } from './stocare.ts';

/** Ce dă carcasa gazdei extensiilor, fără poartă: fiecare face schimbarea prin ușa primită. */
export type CarcasaExtensii = {
  readonly propune: PropuneFormeCarcasa;
  readonly imprimanta: ImprimantaCarcasa;
  /** Fereastra extensiei, arătată omului (când „Din Easy 3Draw…” n-a primit piese, ori piesele ei nu se pot citi). */
  readonly arataExtensia: () => void;
  /** Descărcarea unui fișier salvat de extensie, din pagina lui cvs2 (poate deschide „Salvează ca” al browserului). */
  readonly descarca: (nume: string, date: Blob) => void;
};

/** Ce primesc serviciile cadrului: aceleași forme ca fără poartă, dar fiecare schimbare a interfeței trece prin ea. */
export type GazdePazite = {
  readonly propune: PropuneForme;
  readonly trimitePiese: TrimiteImprimanta;
  /** Ușa unei cereri a Mașinii care ar deschide un dialog: confirmarea omului sau dialogul primirii. */
  readonly usaMasina: (fel: 'confirmare' | 'lucrare', detaliu?: DetaliuBanda) => PoartaUi;
  /** Fereastra extensiei, prin poartă (fără răspuns de dat extensiei). */
  readonly arataExtensia: () => void;
  /**
   * Descărcarea unui fișier al extensiei (`descarcari.salveaza`), prin poartă (felia 3.Bu-11): cât mașina se mișcă, așteaptă în
   * bandă, cu numele fișierului, până la „Descarcă” (fereastra „Salvează ca” a browserului blochează pagina, cu Oprește sub ea).
   */
  readonly descarca: (nume: string, date: Blob) => void;
  /**
   * „Din Easy 3Draw…”: cu permisiunea `imprimanta`, cererea se numără (true: cadrul o trimite extensiei); fără ea, extensia se
   * arată, prin poartă (false).
   */
  readonly cerePiese: (cuPermisiune: boolean) => boolean;
  /**
   * Un răspuns „imprimanta-piese”: aruncat dacă cadrul nu-l aștepta (o extensie își poate prinde portul și trimite ce vrea,
   * oricând, și fără permisiunea `imprimanta`; recenzia lui 3.Bu-8); altfel piesele trec prin ușa imprimantei, iar fără ele
   * extensia se arată. O extensie oprită între timp nu mai deschide nimic (felia 3.Bu-6).
   */
  readonly raspunsPiese: (piese: unknown, permisiuni: readonly string[], numeExtensie: string, oprita: () => boolean, id?: string) => Promise<'aruncat' | 'piese' | 'gol'>;
};

/** Gazdele extensiei `deLa`, legate de poartă. */
export function gazdePrinPoarta(p: Poarta, deLa: ExtensieCerere, c: CarcasaExtensii): GazdePazite {
  const asteptate = cereriImprimanta();
  const arataExtensia = (): void => { usa(p, 'extensie', deLa)(c.arataExtensia); };
  // Plasele stricate, găsite abia după ușă (felia 3.Bu-14): o veste a ei în bandă (felia 3.Bu-16: câte una pe extensie), cu
  // „Arată extensia”, și cu mașina oprită.
  const stricate = (): void => { usa(p, 'veste', deLa, { ce: 'stricate' })(c.arataExtensia, undefined, true); };
  const trimitePiese: TrimiteImprimanta = laImprimanta(c.imprimanta, usa(p, 'imprimanta', deLa), stricate);
  return {
    propune: (f, de) => c.propune(f, de, usa(p, 'import', deLa, { fisier: f.name })),
    trimitePiese,
    usaMasina: (fel, detaliu) => usa(p, fel, deLa, detaliu),
    arataExtensia,
    descarca: (nume, date) => { usa(p, 'descarcare', deLa, { fisier: nume })(() => { c.descarca(nume, date); }); },
    cerePiese: (cuPermisiune) => {
      if (!cuPermisiune) { arataExtensia(); return false; }
      asteptate.cere();
      return true;
    },
    raspunsPiese: async (piese, permisiuni, numeExtensie, oprita, id) => {
      if (!asteptate.primeste()) return 'aruncat';
      const r = await servesteImprimanta(permisiuni, numeExtensie, 'trimite', [piese], trimitePiese, oprita, id)
        .catch((): RaspunsServiciu => ({ ok: false, eroare: 'imprimanta:indisponibila' }));
      if (r.ok) return 'piese';
      if (!oprita()) arataExtensia();
      return 'gol';
    },
  };
}

/**
 * Întrebarea de la închiderea extensiei `deLa` (×, altă extensie, o versiune nouă peste ea), când după salvările ei (mesajul
 * `inchidere-gata`, până la 5 s) mai rămâne ceva nesalvat (felia 3.Bu-10). E un dialog modal (aplicația de sub el e inertă), deci
 * trece prin poartă: cât mașina se mișcă, așteaptă în bandă („Vezi întrebarea” o arată, „Rămâne deschisă” e „Rămân”), iar
 * Oprește rămâne sub mână. `arata`: dialogul; `ramane`: extensia rămâne deschisă, ca la „Rămân”.
 */
export function intrebareaInchiderii(p: Poarta, deLa: ExtensieCerere, arata: () => void, ramane: () => void): void {
  usa(p, 'inchidere', deLa)(arata, ramane);
}
