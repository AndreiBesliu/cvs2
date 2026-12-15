/**
 * Câmpurile modelelor 3D pentru CAM (ADR 0350 §4, felia 20.1↑d-2): pe firul principal, rețeaua fiecărui model degroșat sau
 * finisat pe foaie se citește din baza modelelor (`cncvs2-modele`), câmpul ei conservativ se face în workerul modelului, pe
 * benzi de rânduri, câte câteva deodată, la celula și așezarea din document, și se pune printre resursele CAM-ului, sub
 * `cheieCampModel`. Adus la cerere, doar pentru o foaie cu un model de tăiat.
 *
 * - **Grila e a rețelei** (cutia ei așezată, `cutieAsezata`), ca în worker: o singură sursă. `marime` din document doar se
 *   arată; după o scalare din mânere poate fi rotunjită altfel decât vârfurile (recenzia lui d-2).
 * - **Memoria după cheie:** exportul, traseul, simularea și potrivirea cer același câmp de mai multe ori; un câmp făcut
 *   rămâne (cât încape în `MEMORIE_OCTETI`), iar cererile deodată pentru același câmp îl așteaptă pe cel început.
 * - **Anularea** ajunge la fiecare cerere a workerului; un calcul anulat de toți cei care îl așteptau pleacă din memorie.
 * - **Rețeaua lipsă** (un proiect adus din alt browser) sau octeții ei stricați nu dau nimic: lucrarea spune că lipsește.
 *   **Un câmp care n-a putut fi făcut** (o grilă refuzată, workerul căzut sau peste termen, un răspuns cu alte rânduri
 *   decât cele cerute) dă motivul lui (`motivCamp`), spus de lucrare.
 */
import { cheieCampModel, modeleFinisare } from '../model/finisare.ts';
import type { Document, FormaModel } from '../model/document.ts';
import { grilaModel, motivGrilaModel } from '../model3d/camp.ts';
import { cutieAsezata, pregateste } from '../model3d/asezare.ts';
import { reteaDinOcteti, type Retea } from '../model3d/retea.ts';
import { modelInBazin, ModelAnulat } from '../jobs/bazinModel.ts';
import type { CampModelLipsa, CampModelResursa, ResurseRelief } from '../relief/resurse.ts';
import { citesteRetea } from './modelStocare.ts';

type Citeste = (amprenta: string) => Promise<Uint8Array<ArrayBuffer> | null>;
type Camp = CampModelResursa['camp'];
/** Câmpul, motivul pentru care n-a putut fi făcut, sau `null` (rețeaua lipsește). */
type Rezultat = CampModelResursa | CampModelLipsa | null;

/** Câte rânduri cere o bandă și câte benzi merg deodată (fiecare în workerul ei, cu triunghiurile ei). */
export type OptiuniCampuri = {
  readonly banda?: number;
  readonly paralel?: number;
  /** Cererea către workerul modelului: bazinul, înlocuibil în probe. */
  readonly cere?: typeof modelInBazin;
};

/** Rândurile unei benzi: la 8192 de celule pe rând, 256 de rânduri sunt 2 M de celule, câteva secunde pe un model mare. */
export const RANDURI_BANDA = 256;
/** Cât ține memoria câmpurilor: un câmp de 8192² (256 MiB) încape singur. */
export const MEMORIE_OCTETI = 320 * 1024 * 1024;

type Intrare = {
  readonly promisiune: Promise<Rezultat>;
  readonly anulare: AbortController;
  asteptari: number;
  octeti: number;
};
const MEMORIE = new Map<string, Intrare>();

/** Golește memoria câmpurilor (probele). */
export function golesteMemoriaCampurilor(): void {
  for (const x of MEMORIE.values()) x.anulare.abort();
  MEMORIE.clear();
}

function pastreazaInMemorie(cheie: string, octeti: number): void {
  const x = MEMORIE.get(cheie);
  if (!x) return;
  x.octeti = octeti;
  // Cel mai recent la capăt; cele vechi, terminate, pleacă până încape (cel de acum rămâne oricum).
  MEMORIE.delete(cheie);
  MEMORIE.set(cheie, x);
  let total = 0;
  for (const y of MEMORIE.values()) total += y.octeti;
  for (const [k, y] of MEMORIE) {
    if (total <= MEMORIE_OCTETI || k === cheie) break;
    if (y.octeti === 0) continue;
    total -= y.octeti;
    MEMORIE.delete(k);
  }
}

function eroareInMotiv(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

/** Câmpul unei rețele, pe benzi de rânduri, câte `paralel` deodată. Grila e a rețelei așezate. */
async function campPeBenzi(retea: Retea, f: FormaModel, semnal: AbortSignal, o: OptiuniCampuri): Promise<CampModelResursa | CampModelLipsa> {
  const cutie = cutieAsezata(retea, pregateste(f.asezare)), rau = motivGrilaModel(cutie.marime, f.celula);
  if (rau !== null) return { motivCamp: rau === 'celula' ? 'precizia e în afara marginilor' : 'grila are peste 8192 de celule pe o latură' };
  const { nx, ny } = grilaModel(cutie.marime, f.celula);
  const banda = Math.max(1, Math.floor(o.banda ?? RANDURI_BANDA));
  const fire = typeof navigator === 'undefined' ? 2 : navigator.hardwareConcurrency || 2;
  const paralel = Math.max(1, Math.floor(o.paralel ?? Math.min(4, Math.max(1, fire - 1))));
  const cere = o.cere ?? modelInBazin;
  const v = new Float32Array(nx * ny), benzi: [number, number][] = [];
  for (let j0 = 0; j0 < ny; j0 += banda) benzi.push([j0, Math.min(ny, j0 + banda)]);
  // Întâi rețeaua împărțită pe benzi (felia 20.1↑j), într-un worker: fiecare bandă primește apoi doar triunghiurile ei, cu
  // cutia rețelei întregi, nu o copie a toată rețeaua (pe un model de 5 M de triunghiuri, 180 MB în fiecare worker, și
  // toată rețeaua parcursă de fiecare bandă).
  let impartita: Awaited<ReturnType<typeof cere>>;
  try {
    impartita = await cere({ tip: 'imparte', retea, asezare: f.asezare, celula: f.celula, banda }, { semnal, transfera: true });
  } catch (e) {
    if (semnal.aborted) throw new ModelAnulat();
    return { motivCamp: eroareInMotiv(e) };
  }
  if (impartita.tip !== 'imparte') return { motivCamp: 'workerul a răspuns altceva decât rețeaua împărțită' };
  if (!impartita.ok) return { motivCamp: `workerul a refuzat împărțirea (${impartita.motiv})` };
  if (impartita.nx !== nx || impartita.ny !== ny || impartita.benzi.length !== benzi.length) {
    return { motivCamp: `rețeaua împărțită are ${impartita.nx} × ${impartita.ny} celule în ${impartita.benzi.length} benzi, nu ${nx} × ${ny} în ${benzi.length}` };
  }
  const bucati = impartita.benzi, cutieIntreaga = { min: impartita.min, marime: impartita.marime };
  // Prima bandă căzută oprește lucrul (recenzia lui d-2): nicio bandă nouă nu se mai cere, iar cele pornite deodată primesc
  // anularea, printr-un semnal al calculului, legat de cel al apelantului.
  const oprire = new AbortController(), leaga = (): void => { oprire.abort(); };
  semnal.addEventListener('abort', leaga, { once: true });
  let urmatoarea = 0, motiv: string | null = null;
  const opreste = (m: string): void => { if (motiv === null) motiv = m; oprire.abort(); };
  async function lucreaza(): Promise<void> {
    while (!oprire.signal.aborted && urmatoarea < benzi.length) {
      const k = urmatoarea++, [j0, j1] = benzi[k] as [number, number];
      // Bucata benzii trece în worker fără copie: n-o mai folosește nimeni.
      let r: Awaited<ReturnType<typeof cere>>;
      try {
        r = await cere(
          { tip: 'camp', retea: bucati[k]!, asezare: f.asezare, celula: f.celula, j0, j1, cutie: cutieIntreaga },
          { semnal: oprire.signal, transfera: true },
        );
      } catch (e) {
        // O bandă oprită de alta căzută nu e un motiv nou; anularea apelantului urcă mai jos.
        if (!semnal.aborted && !(e instanceof ModelAnulat && motiv !== null)) opreste(eroareInMotiv(e));
        return;
      }
      if (r.tip !== 'camp') { opreste('workerul a răspuns altceva decât un câmp'); return; }
      if (!r.ok) { opreste(r.motiv === 'banda' ? 'grila workerului are alte rânduri decât cele cerute' : `workerul a refuzat câmpul (${r.motiv})`); return; }
      if (r.nx !== nx || r.ny !== ny || r.j0 !== j0 || r.j1 !== j1 || r.v.length !== nx * (j1 - j0)) {
        opreste(`răspunsul workerului are ${r.nx} × ${r.ny} celule (rândurile ${r.j0}–${r.j1}, ${r.v.length} valori), nu ${nx} × ${ny} (rândurile ${j0}–${j1})`);
        return;
      }
      v.set(r.v, nx * j0);
    }
  }
  try {
    await Promise.all(Array.from({ length: Math.min(paralel, benzi.length) }, () => lucreaza()));
  } finally {
    semnal.removeEventListener('abort', leaga);
  }
  if (semnal.aborted) throw new ModelAnulat();
  if (motiv !== null) return { motivCamp: motiv };
  return { camp: { nx, ny, v } };
}

/** Așteaptă o intrare a memoriei; o anulare a acestui apelant scade așteptările, iar la zero oprește calculul. */
function asteapta(cheie: string, x: Intrare, semnal: AbortSignal | undefined): Promise<Rezultat> {
  x.asteptari++;
  return new Promise<Rezultat>((rezolva, respinge) => {
    let gata = false;
    const pleaca = (): void => {
      if (gata) return;
      gata = true;
      x.asteptari--;
      if (x.asteptari === 0 && x.octeti === 0) {
        x.anulare.abort();
        if (MEMORIE.get(cheie) === x) MEMORIE.delete(cheie);
      }
      respinge(new ModelAnulat());
    };
    semnal?.addEventListener('abort', pleaca, { once: true });
    x.promisiune.then((r) => {
      if (gata) return;
      gata = true;
      x.asteptari--;
      semnal?.removeEventListener('abort', pleaca);
      rezolva(r);
    }, (e: unknown) => {
      if (gata) return;
      gata = true;
      x.asteptari--;
      semnal?.removeEventListener('abort', pleaca);
      respinge(e);
    });
  });
}

/** Câmpul unui model, din memorie sau făcut acum (o singură dată pentru cererile deodată). */
function campModel(f: FormaModel, citeste: Citeste, semnal: AbortSignal | undefined, o: OptiuniCampuri): Promise<Rezultat> {
  if (semnal?.aborted) return Promise.reject(new ModelAnulat());
  const cheie = cheieCampModel(f), tinuta = MEMORIE.get(cheie);
  if (tinuta) return asteapta(cheie, tinuta, semnal);
  const anulare = new AbortController();
  const promisiune = (async (): Promise<Rezultat> => {
    const octeti = await citeste(f.retea).catch(() => null), retea = octeti ? reteaDinOcteti(octeti) : null;
    if (anulare.signal.aborted) throw new ModelAnulat();
    if (!retea) return null;
    return campPeBenzi(retea, f, anulare.signal, o);
  })();
  const x: Intrare = { promisiune, anulare, asteptari: 0, octeti: 0 };
  MEMORIE.set(cheie, x);
  promisiune.then((r) => {
    // Doar un câmp făcut rămâne: o rețea lipsă sau un motiv se întreabă din nou data viitoare (rețeaua poate veni).
    if (r !== null && 'camp' in r) pastreazaInMemorie(cheie, r.camp.v.byteLength);
    else if (MEMORIE.get(cheie) === x) MEMORIE.delete(cheie);
  }, () => { if (MEMORIE.get(cheie) === x) MEMORIE.delete(cheie); });
  return asteapta(cheie, x, semnal);
}

/**
 * Câmpul unui model pentru vederea 3D (felia 20.1↑d-3), din aceeași memorie ca al CAM-ului: `null` dacă rețeaua lipsește,
 * motivul dacă n-a putut fi făcut; o anulare e respinsă cu `ModelAnulat`.
 */
export function campModelVedere(
  f: FormaModel, semnal?: AbortSignal, citeste: Citeste = citesteRetea, o: OptiuniCampuri = {},
): Promise<CampModelResursa | CampModelLipsa | null> {
  return campModel(f, citeste, semnal, o);
}

/**
 * Câmpurile modelelor tăiate pe foaia `indexFoaie`, fiecare o dată (după cheia câmpului). `citeste`: baza, înlocuibilă în
 * probe. `semnal` anulează calculul (respins cu `ModelAnulat`). Un câmp care n-a putut fi făcut intră cu motivul lui.
 */
export async function resurseModele(
  doc: Document, indexFoaie = 0, citeste: Citeste = citesteRetea, semnal?: AbortSignal, o: OptiuniCampuri = {},
): Promise<ResurseRelief> {
  const rez: Record<string, ResurseRelief[string]> = {};
  for (const f of modeleFinisare(doc, indexFoaie)) {
    const r = await campModel(f, citeste, semnal, o);
    if (r !== null) rez[cheieCampModel(f)] = r;
  }
  return rez;
}
