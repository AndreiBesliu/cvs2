/**
 * Senderul extensiilor (ADR 0160 §B), partea gazdei: serviciul `masina.*` al lui `HostApi`, cu permisiunea `masina`, oprit pe
 * instanța live. Argumentele se judecă aici (numele unui program, datele, plafonul); restul îl face fereastra Mașina, prin
 * învelișul ei (`MasinaPentruExtensii`): verificările lui „Fișier…”, confirmarea omului la pornire și la reluare, pauza,
 * oprirea. Lucrarea trimisă (`masina.trimite`) trece prin dialogul primirii (ADR 0126), spre „Lucrarea primită”.
 */
import type { MasinaPentruExtensii, PoartaUi, RezultatMasina, StareMasinaExtensie } from '../app/lucrare.ts';
import { caBlob, numeDescarcare } from './descarcari.ts';
import type { DetaliuBanda } from './poarta.ts';
import type { RaspunsServiciu } from './stocare.ts';

/** Cât poate avea un program încărcat de o extensie: ca un fișier al unei lucrări primite (ADR 0126). */
export const OCTETI_PROGRAM = 32 * 1024 * 1024;
/** Tipurile pe care le alege și „Fișier…” din fereastra Mașina. */
const TIPURI_PROGRAM: readonly string[] = ['nc', 'gcode', 'ngc', 'tap', 'txt'];
/** Starea fără fereastra Mașina: nicio sesiune încă, deci nici legătură (conectarea se face doar acolo). */
export const FARA_MASINA: StareMasinaExtensie = { conectata: false, faza: 'liber', indicator: null, program: null };

export type ExtensieMasina = { readonly id: string; readonly nume: string; readonly permisiuni: readonly string[] };
export type ServiciiMasina = {
  /** Senderul e deschis extensiilor: în afara instanței live (ADR 0160 §B, ca primirea, ADR 0126 §D). */
  readonly activ: boolean;
  /** Învelișul ferestrei Mașina, dacă e montată. */
  readonly masina: () => MasinaPentruExtensii | null;
  /** Același, după ce fereastra Mașina se montează (ascunsă), dacă n-a fost deschisă; null dacă nu vine. */
  readonly asteapta: () => Promise<MasinaPentruExtensii | null>;
  /**
   * Extensia s-a oprit (cadrul scos): o cerere încă în drum nu mai ajunge la fereastra Mașina și n-o mai montează (felia
   * 3.Bu-4).
   */
  readonly oprita: () => boolean;
  /**
   * Lucrarea, prin dialogul primirii: mesajul `primit` (și „renuntat”), sau null pentru o lucrare fără forma protocolului ori
   * pentru o extensie oprită între timp (`oprita`, întrebată după ce bucata dialogului a venit: dialogul nu se mai deschide;
   * felia 3.Bu-5). Dialogul se deschide prin ușa porții (`usa`, felia 3.Bu-9).
   */
  readonly trimite: (lucrare: unknown, ext: ExtensieMasina, oprita: () => boolean, usa: PoartaUi) => Promise<unknown>;
  /**
   * Ușa porții extensiilor (ADR 0154, felia 3.Bu-9) pentru o cerere care ar deschide un dialog: confirmarea omului (încărcarea
   * peste alt program, pornirea, reluarea) sau dialogul primirii. Cât mașina se mișcă, cererea așteaptă în banda extensiilor.
   * Fără ea (probele), pe loc.
   */
  readonly usa?: (fel: 'confirmare' | 'lucrare', detaliu?: DetaliuBanda) => PoartaUi;
};

/** Fără poartă: pe loc (probele unui serviciu fără carcasă). */
const PE_LOC: PoartaUi = (fa, _renunta, _inBanda, pregateste) => {
  if (!pregateste) { fa(); return; }
  void pregateste(new AbortController().signal).then((bun) => { if (bun) fa(); }, () => {});
};

const refuz = (cod: string): RaspunsServiciu => ({ ok: false, eroare: `masina:${cod}` });
const din = (r: RezultatMasina): RaspunsServiciu => (r.ok ? { ok: true, rezultat: r.rezultat } : refuz(r.cod));

/** Numele unui program: curățat ca la descărcări, cu un tip G-code; altfel null. */
function numeProgram(x: unknown): string | null {
  const n = numeDescarcare(x);
  const tip = n === null ? undefined : /\.([a-z0-9]+)$/i.exec(n)?.[1]?.toLowerCase();
  return tip !== undefined && TIPURI_PROGRAM.includes(tip) ? n : null;
}

/** O cerere `masina.<metoda>` a extensiei `ext`. */
export async function servesteMasina(ext: ExtensieMasina, metoda: string, argumente: readonly unknown[], s: ServiciiMasina): Promise<RaspunsServiciu> {
  if (!ext.permisiuni.includes('masina')) return refuz('permisiune');
  if (!s.activ) return refuz('live');
  switch (metoda) {
    case 'stare':
      return { ok: true, rezultat: s.masina()?.stare() ?? FARA_MASINA };
    case 'incarca': {
      const nume = numeProgram(argumente[0]);
      if (nume === null) return refuz('nume');
      const date = caBlob(argumente[1]);
      if (date === null) return refuz('date');
      if (date.size > OCTETI_PROGRAM) return refuz('prea-mare');
      // Extensia oprită cât se monta fereastra Mașina (până la 10 s): anularea n-a avut încă ce închide, deci cererea se oprește
      // aici, fără fereastra de înlocuire și fără program pus pe tăcute (a treia recenzie a lui 3.Bu).
      if (s.oprita()) return refuz('renuntat');
      const m = await s.asteapta();
      if (s.oprita()) return refuz('renuntat');
      // Datele se citesc abia după judecata porții (felia 3.Bu-12): peste un alt program, la clicul omului; nu înaintea ei, pe
      // firul principal, cât mașina se mișcă. O extensie oprită cât se citesc le anulează (`anuleaza`, după id).
      const citeste = (): Promise<Uint8Array> => date.arrayBuffer().then((b) => {
        if (s.oprita()) throw new Error('masina:renuntat');
        return new Uint8Array(b);
      });
      return m ? din(await m.incarca(nume, citeste, ext.nume, ext.id, s.usa?.('confirmare', { ce: 'incarca', fisier: nume }) ?? PE_LOC)) : refuz('indisponibila');
    }
    case 'porneste':
    case 'reia': {
      // Fără fereastra Mașina nu există sesiune, deci nici legătură: nimic de pornit sau de reluat.
      const m = s.masina();
      return m ? din(await m[metoda](ext.nume, ext.id, s.usa?.('confirmare', { ce: metoda }) ?? PE_LOC)) : refuz('neconectat');
    }
    case 'pauza':
    case 'opreste': {
      const m = s.masina();
      return m ? din(m[metoda]()) : refuz('neconectat');
    }
    case 'trimite': {
      // Extensia oprită: cererea nu mai deschide dialogul primirii, nici înainte, nici după ce bucata lui a venit (a patra
      // recenzie a lui 3.Bu, felia 3.Bu-5).
      if (s.oprita()) return refuz('renuntat');
      const r = await s.trimite(argumente[0], ext, s.oprita, s.usa?.('lucrare') ?? PE_LOC);
      if (s.oprita()) return refuz('renuntat');
      // Dialogul primirii e deschis cu altă lucrare (felia 3.Bu-10): nu se schimbă pe sub mâna omului.
      if (r === 'ocupat') return refuz('ocupat');
      return r === null ? refuz('lucrare') : { ok: true, rezultat: r };
    }
    default:
      return refuz('necunoscut');
  }
}
