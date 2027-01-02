/**
 * Cadrul izolat al unei extensii (ADR 0127 §D), partea lui cvs2: iframe-ul cu sandbox (`allow-scripts`, fără origine, nimic
 * delegat), pagina lui din `shared/cadruExtensie.ts` și portul prin care trec toate mesajele. La încărcarea cadrului, cvs2
 * îi trimite o singură dată fișierele pachetului, contextul (limba, tema, contul cu permisiunea `cont`) și portul; apoi doar
 * prin port. Serviciile cerute cu `host.cere`: `stocare.*` (ADR 0128, cu permisiunea `stocare`), `descarcari.salveaza` (ADR
 * 0129, cu `descarcari`), `masina.*` (ADR 0160, cu `masina`), `forme.propune` (ADR 0166, cu `forme`); restul se refuză. Cu
 * `masina`, cadrul primește și starea mașinii, la fiecare schimbare; cu `forme`, formele trimise de om din desen
 * (`trimiteForme`); cu `imprimanta`, cererea pieselor de imprimat (`cereImprimanta`, ADR 0342). Lucrul nesalvat al extensiei (ADR 0164) stă aici, citit pe loc de × și de reîncărcare; închiderea
 * cerută (`cereInchiderea`) îi lasă întâi extensiei salvările ei, cel mult cât se dă.
 *
 * Tot ce face o extensie în interfață (ferestre, dialoguri) trece prin poarta extensiilor (`poarta.ts`, ADR 0154, felia 3.Bu-9):
 * cât mașina se mișcă, cererea așteaptă în bandă. Mesajele primite de la extensie sunt doar cele din inventarul porții
 * (`TipMesajCadru`), toate tratate aici.
 */
import type { ContextHost, FormeCvs2 } from '../../extensii/api.ts';
import { paginaCadru } from '../../shared/cadruExtensie.ts';
import { masinaPentruExtensii, type MasinaPentruExtensii } from '../app/lucrare.ts';
import { servesteDescarcarile } from './descarcari.ts';
import { depozitDate, type ExtensieInstalata } from './depozit.ts';
import { servesteFormele, type PropuneFormeCarcasa } from './forme.ts';
import { servesteImprimanta, type ImprimantaCarcasa } from './imprimanta.ts';
import { FARA_MASINA, servesteMasina, type ServiciiMasina } from './masina.ts';
import { esteMesajCadru, type MotivOprire, type Poarta } from './poarta.ts';
import { gazdePrinPoarta } from './poartaGazde.ts';
import { servesteStocarea, type RaspunsServiciu } from './stocare.ts';

export type EvenimentCadru =
  | { readonly tip: 'pornit' }
  | { readonly tip: 'inchide' }
  | { readonly tip: 'reporneste' }
  | { readonly tip: 'esuat'; readonly mesaj: string }
  | { readonly tip: 'eroare'; readonly mesaj: string; readonly stiva: string }
  /** Cererea pieselor de imprimat (`cereImprimanta`) n-a dat nimic de imprimat: lista extensiei e goală, ori ea nu răspunde. */
  | { readonly tip: 'imprimanta-gol' };

/**
 * Tema lui cvs2 pe care o primește o extensie (`src/app/stil.css`, rădăcina): suprafețele (`--s-panou` e fundalul unui panou;
 * `--fond` e voalul translucid de sub ferestre, nu un fundal), textul, accentul, marginile; din ADR 0164, fonturile (`--font`,
 * `--mono`) și `color-scheme`, tema aleasă în cvs2 (`light` sau `dark`), pe care cadrul o pune și ca proprietate (controalele
 * browserului din cadru o urmează).
 */
export const JETOANE_TEMA = [
  '--s-panou', '--s-peste', '--s-ales', '--t', '--t-slab', '--a', '--a-plin', '--t-pe-a', '--rosu', '--l-margine', '--l-focus',
  '--l-camp', '--fond', '--font', '--mono', 'color-scheme',
] as const;

/** Cât îi lasă cvs2 unei extensii salvările de la închidere (`host.laInchidere`), înainte să judece ce a rămas nesalvat. */
export const ASTEPTARE_INCHIDERE_MS = 5000;

/** Tema de acum, cum o vede cadrul: valorile calculate ale variabilelor de pe rădăcină. */
export function temaDeAcum(): Record<string, string> {
  const s = getComputedStyle(document.documentElement);
  return Object.fromEntries(JETOANE_TEMA.map((k) => [k, s.getPropertyValue(k).trim()]));
}

const text = (x: unknown, max: number): string => String(x).slice(0, max);

/** Ce dă carcasa senderului extensiilor (ADR 0160 §B, §E). */
export type GazdaMasina = {
  /** Senderul e deschis extensiilor (în afara instanței live). */
  readonly activ: boolean;
  /** Montează fereastra Mașina (ascunsă), dacă n-a fost deschisă: învelișul ei vine după. */
  readonly monteaza: () => void;
  /** Lucrarea trimisă, prin dialogul primirii, deschis prin ușa porții. */
  readonly trimite: ServiciiMasina['trimite'];
};

/** Învelișul ferestrei Mașina; dacă nu e încă, fereastra se montează și se așteaptă, cel mult `ms`. */
function asteaptaMasina(monteaza: () => void, ms = 10_000): Promise<MasinaPentruExtensii | null> {
  const m = masinaPentruExtensii.citeste();
  if (m) return Promise.resolve(m);
  return new Promise((rezolva) => {
    const gata = (x: MasinaPentruExtensii | null): void => { clearTimeout(ceas); opreste(); rezolva(x); };
    const opreste = masinaPentruExtensii.asculta(() => { const x = masinaPentruExtensii.citeste(); if (x) gata(x); });
    const ceas = setTimeout(() => { gata(null); }, ms);
    monteaza();
  });
}

/** Descărcarea din pagina lui cvs2 (cadrul n-are voie): o legătură `blob:` cu numele fișierului, nelegată de document. */
function descarca(nume: string, date: Blob): void {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(date);
  a.download = nume;
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); }, 30_000);
}

/** Ce dă carcasa formelor propuse de extensii (ADR 0166 §C): fereastra Importă, cu fișierul propus, deschisă prin ușa porții. */
export type GazdaForme = { readonly propune: PropuneFormeCarcasa };
const FARA_FORME: GazdaForme = { propune: () => 'indisponibila' };

/**
 * Ce dă carcasa pieselor trimise la imprimantă (ADR 0342, felia 3.Cu-2): fereastra Imprimanta, cu „Din Easy 3Draw”, deschisă prin
 * ușa porții.
 */
export type GazdaImprimanta = ImprimantaCarcasa;
const FARA_IMPRIMANTA: GazdaImprimanta = null;

/** Ce întoarce `pornesteCadru`: contextul nou, formele trimise, lucrul nesalvat, închiderea cerută și oprirea. */
export type CadruPornit = {
  readonly context: (c: ContextHost) => void;
  /** Formele trimise de om din desen (ADR 0166 §B), doar spre o extensie cu permisiunea `forme`. */
  readonly trimiteForme: (f: FormeCvs2) => void;
  /**
   * Îi cere extensiei piesele de imprimat (ADR 0342, „Din Easy 3Draw…” din fereastra Imprimanta): cu permisiunea `imprimanta`,
   * piesele date de `host.imprimanta.laCerere` trec prin același serviciu ca `imprimanta.trimite`; fără piese (sau fără
   * permisiune), evenimentul `imprimanta-gol`.
   */
  readonly cereImprimanta: () => void;
  /** Extensia are acum modificări nesalvate (ultimul ei `host.nesalvat`). */
  readonly nesalvat: () => boolean;
  /**
   * Îi cere extensiei salvările de la închidere (`host.laInchidere`) și le așteaptă cel mult `ms`: true dacă a răspuns la
   * timp. Lucrul nesalvat de după (`nesalvat()`) spune dacă omul trebuie întrebat.
   */
  readonly cereInchiderea: (ms?: number) => Promise<boolean>;
  /**
   * Cadrul scos, portul închis. `motiv` (felia 3.Bu-16): `inchisa` (implicit) sau `repornita` (aceeași extensie pornește din nou),
   * după care se scrie vestea pieselor ei rămase în bandă.
   */
  readonly opreste: (motiv?: MotivOprire) => void;
};

/** Pornește extensia în `container`; tot ce face ea în interfață trece prin `poarta`. */
export function pornesteCadru(container: HTMLElement, ext: ExtensieInstalata, context: ContextHost, laEveniment: (e: EvenimentCadru) => void,
  gazda: GazdaMasina, poarta: Poarta, forme: GazdaForme = FARA_FORME, imprimanta: GazdaImprimanta = FARA_IMPRIMANTA): CadruPornit {
  let nesalvat = false, nrInchidere = 0, oprita = false;
  const laInchidereGata = new Map<number, () => void>();
  const f = document.createElement('iframe');
  f.setAttribute('sandbox', 'allow-scripts');
  f.className = 'cadru-extensie';
  f.title = ext.manifest.nume;
  f.dataset['extensie'] = ext.id;
  f.srcdoc = paginaCadru();
  const canal = new MessageChannel();
  const port = canal.port1;
  const cine = { id: ext.id, nume: ext.manifest.nume, permisiuni: ext.manifest.permisiuni };
  // Formele, piesele, fereastra extensiei și dialogurile Mașinii: carcasa judecă refuzurile, iar schimbarea ferestrei o face prin
  // ușa porții (felia 3.Bu-9). Fereastra extensiei, arătată când „Din Easy 3Draw…” n-a primit piese, tot prin poartă: cu omul mutat
  // între timp în Mașina, nu i se ia fereastra (recenzia lui 3.Bu-8).
  const g = gazdePrinPoarta(poarta, { id: ext.id, nume: ext.manifest.nume }, {
    propune: forme.propune, imprimanta, arataExtensia: () => { laEveniment({ tip: 'imprimanta-gol' }); }, descarca,
  });
  const servicii: ServiciiMasina = {
    activ: gazda.activ,
    masina: () => masinaPentruExtensii.citeste(),
    asteapta: () => asteaptaMasina(gazda.monteaza),
    oprita: () => oprita,
    trimite: gazda.trimite,
    usa: g.usaMasina,
  };
  port.onmessage = (e: MessageEvent) => {
    const m = e.data as Record<string, unknown> | null;
    if (!m || typeof m !== 'object' || !esteMesajCadru(m.tip)) return;
    const tip = m.tip;
    switch (tip) {
      case 'cerere': {
        const id = m.id;
        const [serviciu = '', metoda = ''] = text(m.serviciu, 60).split('.');
        const argumente = Array.isArray(m.argumente) ? m.argumente as unknown[] : [];
        const raspuns: Promise<RaspunsServiciu> = serviciu === 'stocare'
          ? servesteStocarea(ext.id, ext.manifest.permisiuni, metoda, argumente, depozitDate).catch(() => ({ ok: false, eroare: 'stocare:indisponibila' }))
          : serviciu === 'masina'
          ? servesteMasina(cine, metoda, argumente, servicii).catch(() => ({ ok: false, eroare: 'masina:indisponibila' }))
          : serviciu === 'forme'
          ? Promise.resolve(servesteFormele(ext.manifest.permisiuni, ext.manifest.nume, metoda, argumente, g.propune))
          : serviciu === 'imprimanta'
          ? servesteImprimanta(ext.manifest.permisiuni, ext.manifest.nume, metoda, argumente, g.trimitePiese, () => oprita, ext.manifest.id)
            .catch(() => ({ ok: false, eroare: 'imprimanta:indisponibila' }))
          : Promise.resolve(serviciu === 'descarcari'
            ? servesteDescarcarile(ext.manifest.permisiuni, metoda, argumente, g.descarca)
            : { ok: false, eroare: `serviciu-necunoscut:${text(m.serviciu, 40)}` });
        void raspuns.then((r) => {
          port.postMessage(r.ok ? { tip: 'raspuns', id, ok: true, rezultat: r.rezultat } : { tip: 'raspuns', id, ok: false, eroare: r.eroare });
        });
        return;
      }
      case 'pornit':
      case 'inchide':
      case 'reporneste':
        laEveniment({ tip });
        return;
      case 'esuat':
        laEveniment({ tip: 'esuat', mesaj: text(m.mesaj, 500) });
        return;
      case 'eroare':
        laEveniment({ tip: 'eroare', mesaj: text(m.mesaj, 500), stiva: text(m.stiva, 4000) });
        return;
      case 'nesalvat':
        nesalvat = m.da === true;
        return;
      case 'imprimanta-piese':
        // Răspunsul la `cereImprimanta`, doar cât cadrul îl așteaptă: unul necerut (o extensie își poate prinde portul și trimite
        // ce vrea, oricând, și fără permisiunea `imprimanta`) se aruncă (recenzia lui 3.Bu-8). Piesele trec prin aceeași ușă ca
        // `imprimanta.trimite`; fără ele, extensia se arată, tot prin poartă. O extensie oprită între timp nu mai deschide nimic:
        // nici fereastra Imprimanta, nici pe ea însăși (felia 3.Bu-6).
        void g.raspunsPiese(m.piese, ext.manifest.permisiuni, ext.manifest.nume, () => oprita, ext.manifest.id);
        return;
      case 'inchidere-gata': {
        const gata = typeof m.id === 'number' ? laInchidereGata.get(m.id) : undefined;
        if (gata) gata();
        return;
      }
      default: {
        // Fiecare mesaj din inventarul porții (`INTRARI_EXTENSIE`) e tratat mai sus: un mesaj nou acolo, netratat aici, nu trece
        // de compilator.
        const netratat: never = tip;
        void netratat;
      }
    }
  };
  f.addEventListener('load', () => {
    const fisiere: Record<string, ArrayBuffer> = {};
    for (const [c, b] of Object.entries(ext.fisiere)) fisiere[c] = b.slice().buffer;
    // Originea cadrului e opacă: doar „*” ajunge. Mesajul pleacă spre fereastra cadrului, încărcată chiar acum din `srcdoc`.
    f.contentWindow?.postMessage(
      { tip: 'cvs2-extensie-porneste', intrare: ext.manifest.intrare, stiluri: ext.manifest.stiluri, fisiere, context }, '*', [canal.port2],
    );
  }, { once: true });
  container.append(f);
  // Starea mașinii, la fiecare schimbare, doar cu senderul deschis extensiei: întâi a ferestrei de acum (sau fără ea), apoi a
  // celei montate mai târziu. Trimisă doar când se schimbă ce vede extensia (sesiunea publică și jurnalul, și rapoartele).
  let opresteStarea = (): void => {};
  if (gazda.activ && ext.manifest.permisiuni.includes('masina')) {
    let ultima = '', dezabonare = (): void => {};
    const trimiteStarea = (): void => {
      const st = masinaPentruExtensii.citeste()?.stare() ?? FARA_MASINA;
      const j = JSON.stringify(st);
      if (j === ultima) return;
      ultima = j;
      port.postMessage({ tip: 'masina', stare: st });
    };
    const leaga = (): void => {
      dezabonare();
      dezabonare = masinaPentruExtensii.citeste()?.aboneaza(trimiteStarea) ?? (() => {});
      trimiteStarea();
    };
    const fara = masinaPentruExtensii.asculta(leaga);
    leaga();
    opresteStarea = () => { fara(); dezabonare(); };
  }
  return {
    context: (c) => { port.postMessage({ tip: 'context', context: c }); },
    trimiteForme: (x) => { if (ext.manifest.permisiuni.includes('forme')) port.postMessage({ tip: 'forme', forme: x }); },
    cereImprimanta: () => { if (g.cerePiese(ext.manifest.permisiuni.includes('imprimanta'))) port.postMessage({ tip: 'imprimanta' }); },
    nesalvat: () => nesalvat,
    cereInchiderea: (ms = ASTEPTARE_INCHIDERE_MS) => new Promise<boolean>((rezolva) => {
      const id = ++nrInchidere;
      const gata = (laTimp: boolean): void => { clearTimeout(ceas); laInchidereGata.delete(id); rezolva(laTimp); };
      const ceas = setTimeout(() => { gata(false); }, ms);
      laInchidereGata.set(id, () => { gata(true); });
      port.postMessage({ tip: 'inchidere', id });
    }),
    opreste: (motiv = 'inchisa') => {
      opresteStarea();
      // O confirmare cerută de extensia oprită nu mai are cui răspunde: se închide, ca „Nu”. După id, nu după nume (felia 3.Bu-3):
      // alta cu același nume nu închide cererea celei care a cerut. O cerere încă în drum se termină refuzată: în serviciu
      // (`oprita`, cât se citesc datele și se montează fereastra Mașina; la imprimantă, cât se citesc plasele, felia 3.Bu-6) și
      // în fereastră (`anuleaza`, cât se citește programul).
      oprita = true;
      masinaPentruExtensii.citeste()?.anuleaza(ext.id);
      // Cererile ei care așteptau un răspuns în banda extensiilor pleacă (felia 3.Bu-9); piesele ei, cu o veste (felia 3.Bu-15),
      // „s-a închis” ori, la o repornire, „a pornit din nou” (felia 3.Bu-16); desenul trimis rămâne.
      poarta.opresteExtensia(ext.id, motiv);
      port.close();
      f.remove();
    },
  };
}
