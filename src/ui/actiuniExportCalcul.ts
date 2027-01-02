import { booleanInBazin, CalculAnulat, chenarInBazin, guillocheInBazin, conversieInBazin, LucratorCazut, exportInBazin, feliiLaserInBazin, incrucisariInBazin, legareInBazin, neajunsInBazin, panouriInBazin, potrivireInBazin, reparareInBazin, simulareInBazin, taiereInBazin, timpInBazin, traseuInBazin, verificareInBazin } from '../jobs/bazinCam.ts';
import { fireImplicite, simuleazaInBazin, SimulareAnulata } from '../jobs/bazin.ts';
import { despacheteaza, impacheteaza } from '../jobs/impachetare.ts';
import type { CerereNeajuns, DopExportat, ParteDesprinsa } from '../jobs/protocolCam.ts';
import type { Miscare, Program } from '../ir/ir.ts';
import type { Montaj } from '../ir/montaj.ts';
import type { Document } from '../model/document.ts';
import { doarFoaia, numeFoaie } from '../model/foi.ts';
import { hartiFinisare, modeleFinisare, ordinePasi } from '../model/finisare.ts';
import type { ResurseRelief } from '../relief/resurse.ts';
import { bazaFisier, cuAer, cuBaza } from '../post/numeFisier.ts';
import { cereMesaje } from '../i18n/laCerere.ts';
import { t } from '../i18n/t.ts';
import { scrieZip, type IntrareArhiva } from '../io/scrieZip.ts';
import { CONTRACTE } from '../post/contracte/index.ts';
import { sha256Hex, type FisierExportat } from '../post/export.ts';
import { unesteCutii } from '../post/cutie.ts';
import { faraComentariiOcteti, foiIdentice, numeInArhiva } from '../post/foi.ts';
import { inceputDinOcteti } from '../post/inceput.ts';
import type { CerereReparare, OptiuniReparare, RezultatReparare, VerificarePanou } from '../model/reparare.ts';
import type { OptiuniChenar } from '../model/chenar.ts';
import type { RezultatChenarSelectie } from '../model/chenarSelectie.ts';
import type { OptiuniGuilloche, RezultatGuillocheSelectie } from '../model/guillocheSelectie.ts';
import type { CerereConversie, RezultatConversie } from '../model/conversie.ts';
import type { CerereLegare, OptiuniLegare, RezultatLegare } from '../model/legareCai.ts';
import type { OperatieBoolean, RezultatBoolean } from '../model/boolean.ts';
import type { CerereIncrucisari, RezultatIncrucisariPiesei } from '../cam/incrucisariPiesei.ts';
import type { RezultatFeliiLaser } from '../cam/feliiLaser.ts';
import type { CererePanouri } from '../model/panouri.ts';
import type { CerereTaiere, RezultatTaiere } from '../model/taiere.ts';
import { aleseCuSurori, catePuse, CUTITE_PIESA, type AlegereSurori, type SuroriConversie, type SuroriTaiere } from '../model/surori.ts';
import { cereAlegerea } from './intrebareSurori.ts';
import { ascultaMasinaMea, masinaMea } from '../app/masinaMea.ts';
import type { OptiuniVerificare } from '../model/verificare.ts';
import { reliefPentru } from '../sim/banda.ts';
import { campPentruFoaie, dimensiuni, type ParametriCamp } from '../sim/camp.ts';
import type { DateScula, GrupSimulare } from '../sim/nucleu.ts';
import type { ProgramSimulat } from '../sim/program.ts';
import type { FereastraRelief, InceputFisier, ParametriExport, ProgramOcolit, ProgramSimulare, RaspunsPotrivire, ReliefSimulat, RezultatExport, RezumatJob, SimulareExport } from './actiuniExportTipuri.ts';

// Cine cheamă calculul își recunoaște anularea (nu se arată) și workerul căzut (merge în jurnal).
export { CalculAnulat, LucratorCazut } from '../jobs/bazinCam.ts';

/** Câte piese desprinse numește avertismentul; celelalte se numără. */
export const PIESE_DESPRINSE_NUMITE = 5;

/**
 * Avertismentul probei urechilor (ADR 0210, felia 11.3↑c), în limba omului: câte piese ale foii se desprind și care (valorile
 * plăcuței, sau numele piesei, cu locul pe foaie), sau nimic. Workerul dă doar părțile; textul se face aici, cu `t`.
 */
export function avertismentDesprinse(doc: Document, desprinse: readonly ParteDesprinsa[]): string[] {
  if (desprinse.length === 0) return [];
  const instante = new Map((doc.foi[0]?.instante ?? []).map((i) => [i.id, i]));
  const piese = new Map(doc.piese.map((p) => [p.id, p]));
  const nume = (d: ParteDesprinsa): string | null => {
    const i = instante.get(d.instanta);
    const valori = Object.values(i?.campuri ?? {}).map((v) => v.trim()).filter((v) => v !== '').join(' ');
    return valori !== '' ? valori : (i ? piese.get(i.piesa)?.nume?.trim() || null : null);
  };
  const numite = desprinse.slice(0, PIESE_DESPRINSE_NUMITE).map((d) => {
    const loc = t('export.urechi.loc', { x: String(Math.round(d.x)), y: String(Math.round(d.y)) });
    const n = nume(d);
    return n === null ? loc : t('export.urechi.piesa', { nume: n, loc });
  });
  const rest = desprinse.length - numite.length;
  return [t('export.urechi.desprinse', { n: desprinse.length, piese: [...numite, ...(rest > 0 ? [t('export.urechi.inca', { n: String(rest) })] : [])].join('; ') })];
}

/**
 * Operațiile pieselor desprinse care încă nu sunt „unde ține” (ADR 0211, b: butonul „Pune urechile unde țin”), ca rânduri ale
 * ferestrei exportului (`piesă/operație`), o dată fiecare, în ordinea pieselor desprinse.
 */
export function operatiiDesprinse(doc: Document, desprinse: readonly ParteDesprinsa[]): string[] {
  const rez: string[] = [];
  for (const d of desprinse) {
    const k = d.operatie.indexOf('/');
    const o = doc.piese.find((p) => p.id === d.operatie.slice(0, k))?.operatii.find((x) => x.id === d.operatie.slice(k + 1));
    if (o?.urechi && o.urechi.mod !== 'lemn' && !rez.includes(d.operatie)) rez.push(d.operatie);
  }
  return rez;
}

/**
 * Resursele reliefurilor și modelelor 3D finisate pe foaia documentului (ADR 0312, ADR 0350 §4): straturile reliefurilor din
 * baza `cncvs2-relief` și câmpurile modelelor (rețeaua din `cncvs2-modele`, câmpul din workerul modelului), făcute aici (pe
 * firul principal) și trimise workerului CAM. Fără finisări, nimic (și nicio bucată adusă). `semnal` anulează și câmpurile
 * modelelor (un câmp anulat nu rămâne în memoria lor).
 */
async function resurse(doc: Document, semnal?: AbortSignal): Promise<ResurseRelief | undefined> {
  const harti = hartiFinisare(doc, 0), modele = modeleFinisare(doc, 0).length > 0;
  if (harti.length === 0 && !modele) return undefined;
  const [straturi, campuri] = await Promise.all([
    harti.length === 0 ? {} : import('../app/reliefStocare.ts').then((m) => m.resurseRelief(harti)),
    modele ? import('../app/campuriModel.ts').then((m) => m.resurseModele(doc, 0, undefined, semnal)) : {},
  ]).catch((e: unknown) => {
    // Un câmp anulat e un calcul anulat, ca al workerului CAM (cine cheamă știe doar `CalculAnulat`).
    if (semnal?.aborted || (e instanceof Error && e.name === 'ModelAnulat')) throw new CalculAnulat();
    throw e;
  });
  return { ...straturi, ...campuri };
}

/**
 * Avertismentele foii, cu al pieselor desprinse la capăt: mesajele exportului întâi (le are deja fereastra care exportă). Ale
 * lucrării rămân cum le scrie ea (contractul oracolelor); `traduse` spune care sunt deja în limba omului (al pieselor desprinse,
 * cu numele pieselor cum le-a scris), ca fereastra să nu le atingă numerele (28.9↑h-2).
 */
async function cuDesprinse(doc: Document, avertismente: readonly string[], desprinse: readonly ParteDesprinsa[]): Promise<{ readonly toate: string[]; readonly traduse: string[] }> {
  if (desprinse.length === 0) return { toate: [...avertismente], traduse: [] };
  await cereMesaje('export');
  const traduse = avertismentDesprinse(doc, desprinse);
  return { toate: [...avertismente, ...traduse], traduse };
}

/**
 * Exportul propriu-zis (documentul → profilele → IR → postul ales, ADR 0083 → octeții cu SHA-256), în workerul CAM (ADR
 * 0109): firul principal primește doar octeții, rezumatul și mutările simulării, transferate. Se încarcă la cerere.
 * `semnal` anulează calculul (un export nou, un parametru schimbat, fereastra închisă): workerul se oprește. Piesele
 * desprinse (proba urechilor) se spun printre avertismente.
 */
export async function calculeazaExport(doc: Document, p: ParametriExport, semnal?: AbortSignal, toate?: Document): Promise<RezultatExport> {
  if (p.toateFoile && toate) return calculeazaToateFoile(toate, doc.foi[0]?.id ?? '', p, semnal);
  const r = await exportInBazin(doc, p, semnal ? { semnal } : {}, await resurse(doc, semnal));
  if (!r.ok) return r;
  const { simulare, foaie, desprinse, ...rest } = r;
  const undeTine = operatiiDesprinse(doc, desprinse);
  const numit = cuNumele(rest, p);
  // Un export ocolit (ADR 0395 §5): „Tăiat” din vederea 3D simulează chiar programul scris, nu pe cel al documentului.
  const ocolit = rest.ocolite && rest.ocolite.length > 0 && simulare.ok ? programOcolit(simulare, foaie, rest.ocolite) : undefined;
  const cutie = unesteCutii(numit.fisiere.map((f) => f.cutie));
  const av = await cuDesprinse(doc, rest.avertismente, desprinse);
  return {
    ...numit, inceput: inceputuri([...numit.fisiere, ...numit.dopuri.flatMap((d) => d.fisiere)], p), avertismente: av.toate,
    ...(av.traduse.length > 0 ? { traduse: av.traduse } : {}), ...(undeTine.length > 0 ? { undeTine } : {}),
    ...(cutie ? { cutie } : {}), ...(p.probaAer !== undefined ? { probaAer: p.probaAer } : {}),
    simulare: (s) => simuleazaExport(simulare, foaie, s), ...(ocolit ? { ocolit } : {}),
  };
}

/** Programul ocolit, cum îl primește vederea 3D (ca `programSimulare`): foaia, mutările, câte locuri și cât s-a urcat cel mult. */
export function programOcolit(
  p: Extract<ProgramSimulat, { ok: true }>, foaie: ProgramOcolit['foaie'], ocolite: readonly { readonly ridicare: number }[],
): ProgramOcolit {
  const date: DateSimulare = { scula: p.scula, mutari: p.mutari, ...(p.apoi ? { apoi: p.apoi } : {}) };
  return { foaie, date, locuri: ocolite.length, maxim: Math.max(...ocolite.map((l) => l.ridicare)) };
}

/**
 * Începutul fiecărui fișier scris (ADR 0292), din octeții lui (doar primele linii, felia 18.1↑h-14), după comentariile
 * dialectului postului: ce primește controlerul întâi, până la prima mișcare de tăiere.
 */
function inceputuri(
  fisiere: readonly { readonly nume: string; readonly octeti: Uint8Array; readonly linii: number }[], p: ParametriExport,
): InceputFisier[] {
  const { comentariu } = CONTRACTE[p.post ?? 'grbl-11'];
  return fisiere.map((f) => ({ nume: f.nume, ...inceputDinOcteti(f, comentariu) }));
}

/** Numele unui fișier, după baza aleasă: cu „-aer” la proba în aer (ADR 0297, S3), altfel neschimbat. */
const numeFinal = (nume: string, p: ParametriExport): string => (p.probaAer === undefined ? nume : cuAer(nume));

/**
 * Numele ales de om (ADR 0291 §5) în locul bazei `cncvs2-<colț>`: pe fișierele foii, pe ale dopurilor și pe cele pentru Mașina.
 * Proba în aer (ADR 0297, S3) pune „-aer” după ea, pe fiecare (`cuAer`). Octeții rămân; fără nume ales și fără probă, rezultatul
 * e același obiect.
 */
function cuNumele<R extends { readonly fisiere: readonly FisierExportat[]; readonly dopuri: readonly DopExportat[]; readonly masina?: readonly FisierExportat[] }>(
  r: R, p: ParametriExport,
): R {
  if (p.numeFisier === undefined && p.probaAer === undefined) return r;
  const numit = <F extends { readonly nume: string }>(f: F): F => ({ ...f, nume: numeFinal(cuBaza(f.nume, p.origine, p.numeFisier), p) });
  return {
    ...r, fisiere: r.fisiere.map(numit), dopuri: r.dopuri.map((d) => ({ ...d, fisiere: d.fisiere.map(numit) })),
    ...(r.masina ? { masina: r.masina.map(numit) } : {}),
  };
}

/**
 * „Toate foile” (ADR 0210 §5): câte un program pe foaie, fiecare exact cel al documentului doar cu foaia ei (aceiași parametri),
 * cerut workerului CAM pe rând; o foaie fără nimic de tăiat se sare. Foile identice (aceleași fișiere, cu programele egale fără
 * comentarii: o copie legată a foii diferă doar în id-ul instanței din comentarii) ies o dată, cu programul primei și „-x<N>” în nume; fișierele lor și ale dopurilor intră într-o arhivă `.zip` stocată, cu aceiași octeți la
 * fiecare export. Panoul mașinii, simularea și rezumatul sunt ale foii active (`activa`). Confirmarea ieșirii din foaie trece
 * doar pe aceeași ieșire (foaia activă, sau una identică cu ea); o altă foaie din care iese freza se exportă singură, cu
 * confirmarea ei: aici, refuz cu numele ei.
 */
async function calculeazaToateFoile(doc: Document, activa: string, p: ParametriExport, semnal?: AbortSignal): Promise<RezultatExport> {
  const { toateFoile: _toate, ...baza } = p;
  const contract = CONTRACTE[p.post ?? 'grbl-11'];
  const facute: Array<{ readonly k: number; readonly nume: string; readonly d: Document; readonly r: Extract<Awaited<ReturnType<typeof exportInBazin>>, { ok: true }> }> = [];
  const goale: string[] = [];
  for (const [k, f] of doc.foi.entries()) {
    const d = doarFoaia(doc, f.id), nume = numeFoaie(f, k, (n) => t('foaia.n', { n: String(n) }));
    // Nimic de tăiat: nicio tăietură și nicio finisare a reliefului (ADR 0312).
    if (ordinePasi(d, 0).length === 0) {
      goale.push(nume);
      continue;
    }
    const r = await exportInBazin(d, baza, semnal ? { semnal } : {}, await resurse(d, semnal));
    if (!r.ok) {
      return {
        ok: false,
        motiv: 'cereConfirmare' in r ? `${nume}: freza iese din foaie; exportă foaia singură, cu confirmarea ei`
          // Coliziunea (ADR 0392 §3): lista și „Exportă oricum” sunt ale foii exportate singure, ca ieșirea.
          : 'coliziuni' in r ? `${nume}: coada, mandrina sau motorul ar atinge lemnul; exportă foaia singură, ca să vezi unde`
          : `${nume}: ${r.motiv}`,
      };
    }
    facute.push({ k, nume, d, r });
  }
  // Foaia activă, dacă are ce tăia; altfel (felia 28.9↑g-2, M2) rezumatul și simularea sunt ale primei foi cu ceva de tăiat, dar
  // nicio foaie nu e „activa”, iar Mașina nu primește nimic: altfel ar încărca programul altei foi decât cea arătată.
  const activ = facute.find((x) => doc.foi[x.k]?.id === activa);
  const afisata = activ ?? facute[0];
  if (!afisata) return { ok: false, motiv: 'nicio foaie n-are ce tăia' };
  // Semnătura unei foi: fișierele ei și ale dopurilor, cu numele și amprenta programului fără comentarii (ce face mașina).
  const fisiereFoii = (r: (typeof facute)[number]['r']): FisierExportat[] => [...r.fisiere, ...r.dopuri.flatMap((d) => d.fisiere)];
  const semnaturi = await Promise.all(facute.map(async ({ r }) => JSON.stringify(await Promise.all(
    fisiereFoii(r).map(async (x) => [x.nume, await sha256Hex(faraComentariiOcteti(x.octeti))]),
  ))));
  const intrari: IntrareArhiva[] = [];
  /** Fișierele foii active din arhivă (ADR 0292): numele lor de acolo și octeții, pentru începutul lor. */
  const aleActivei: Array<{ readonly nume: string; readonly octeti: Uint8Array; readonly linii: number }> = [];
  /** Fișierele din arhivă, cu octeții lor: amprenta fiecăruia (fișa de lucru, ADR 0293 2b) e a celui pe care îl vede mașina. */
  const deAmprentat: Array<readonly [string, Uint8Array<ArrayBuffer>]> = [];
  /**
   * Programele foii active pentru Mașina (felia 28.9↑g-5): chiar intrările lor din arhivă, cu numele și octeții de acolo. O foaie
   * activă identică cu una de dinainte (×N) are în arhivă programul primei, cu „-x<N>”; Mașina îl primește pe acela, ca amprenta de
   * pe fișa de lucru să fie a fișierului încărcat.
   */
  let laMasina: FisierExportat[] = [];
  let linii = 0;
  const foiFaraAmprente = foiIdentice(semnaturi).flatMap((g) => {
    const prim = facute[g[0] ?? -1];
    if (!prim) return [];
    // Rezultatul pe foi (ADR 0291, 7a): timpul pe operații al programului ei; foaia activă, însemnată.
    const activa = g.some((j) => facute[j] === activ);
    const fisiere = fisiereFoii(prim.r).map((x) => {
      linii += x.linii;
      const intrare = { nume: numeFinal(cuBaza(numeInArhiva(x.nume, prim.k + 1, g.length, p.origine, contract.numeScurt), p.origine, p.numeFisier), p), octeti: x.octeti };
      intrari.push(intrare);
      deAmprentat.push([intrare.nume, x.octeti]);
      if (activa) aleActivei.push({ nume: intrare.nume, octeti: x.octeti, linii: x.linii });
      return intrare.nume;
    });
    if (activa) laMasina = prim.r.fisiere.map((x, i) => ({ ...x, nume: fisiere[i] ?? x.nume }));
    const identice = g.slice(1).flatMap((j) => facute[j]?.nume ?? []);
    // Dopurile foii (fișa de lucru, felia 28.8↑z): fișierele lor stau în `fisiere` după ale foii, în ordinea dopurilor.
    let dupa = prim.r.fisiere.length;
    const dopuri = prim.r.dopuri.map((d) => {
      const ale = fisiere.slice(dupa, dupa + d.fisiere.length);
      dupa += d.fisiere.length;
      const cutieDop = unesteCutii(d.fisiere.map((x) => x.cutie));
      return { semifabricat: d.semifabricat, rezumat: d.rezumat, fisiere: ale, ...(cutieDop ? { cutie: cutieDop } : {}) };
    });
    // Unde ajunge freza pe foaie (ADR 0297, S2): fișierele ei, fără ale dopurilor.
    const cutie = unesteCutii(prim.r.fisiere.map((x) => x.cutie));
    return [{
      nume: prim.nume, identice, fisiere, secunde: prim.r.rezumat.ok ? prim.r.rezumat.total.secunde : null, rezumat: prim.r.rezumat,
      id: doc.foi[prim.k]?.id ?? '', dopuri,
      ...(activa ? { activa: true as const } : {}), ...(cutie ? { cutie } : {}),
    }];
  });
  const amprenta = new Map(await Promise.all(deAmprentat.map(async ([nume, octeti]) => [nume, await sha256Hex(octeti)] as const)));
  const amprenteDin = (nume: readonly string[]): string[] => nume.map((n) => amprenta.get(n) ?? '');
  const foi = foiFaraAmprente.map((f) => ({
    ...f, amprente: amprenteDin(f.fisiere), dopuri: f.dopuri.map((d) => ({ ...d, amprente: amprenteDin(d.fisiere) })),
  }));
  const z = scrieZip(intrari);
  if (!z.ok) return { ok: false, motiv: z.motiv };
  const arhiva = contract.numeScurt ? 'CNCVS2.ZIP' : numeFinal(cuBaza(`${bazaFisier(p.origine)}-foile.zip`, p.origine, p.numeFisier), p);
  const zip: FisierExportat = {
    octeti: z.octeti, sha256: await sha256Hex(z.octeti), linii, extensie: 'zip', aproximari: 0, sectiuni: [], cutie: null, scula: null, nume: arhiva,
  };
  const secunde = foi.every((f) => f.secunde !== null) ? foi.reduce((s, f) => s + (f.secunde ?? 0) * (1 + f.identice.length), 0) : null;
  const { simulare, foaie, rezumat } = afisata.r;
  const sender = activ ? activ.r.sender : false;
  const pe = await Promise.all(facute.map(async ({ nume, d, r }) => {
    const av = await cuDesprinse(d, r.avertismente, r.desprinse);
    return { toate: av.toate.map((a) => `${nume}: ${a}`), traduse: av.traduse.map((a) => `${nume}: ${a}`) };
  }));
  const avertismente = pe.flatMap((x) => x.toate);
  const traduse = pe.flatMap((x) => x.traduse);
  const undeTine = [...new Set(facute.flatMap(({ d, r }) => operatiiDesprinse(d, r.desprinse)))];
  return {
    ok: true, program: zip, fisiere: [zip], dopuri: [], inceput: inceputuri(aleActivei, p), rezumat, sender,
    ...(p.probaAer !== undefined ? { probaAer: p.probaAer } : {}),
    // Programul foii active pentru Mașina (felia 28.9↑g, M1): cu numele ei din arhivă („…-foaia-2.nc”), ca operatorul să știe ce
    // foaie a încărcat; din felia 28.9↑g-5, chiar intrarea din arhivă (și la o foaie identică cu alta, „…-foaia-1-x2.nc”).
    ...(sender && activ ? { masina: laMasina } : {}),
    avertismente, ...(traduse.length > 0 ? { traduse } : {}), ...(undeTine.length > 0 ? { undeTine } : {}),
    foi: { arhiva, foi, goale, secunde },
    simulare: (s) => simuleazaExport(simulare, foaie, s),
  };
}

/**
 * Simularea programului exportat (ADR 0047 §5): mutările nucleului (IR-ul, în coordonatele documentului, pregătit în
 * workerul CAM), pe toată foaia, la 0,25 mm, în bazinul de workere. Un refuz sau un worker căzut nu oprește exportul:
 * dialogul spune de ce lipsește simularea.
 */
export async function simuleazaExport(
  p: ProgramSimulat, foaie: { readonly latime: number; readonly inaltime: number; readonly grosime: number }, semnal?: AbortSignal,
): Promise<SimulareExport> {
  if (!p.ok) return { ok: false, motiv: p.motiv, eroare: false };
  const camp = campPentruFoaie(foaie), d = dimensiuni(camp.celula, camp.latime, camp.inaltime);
  try {
    const r = await simuleazaInBazin({ camp, scula: p.scula, mutari: p.mutari, ...(p.apoi ? { apoi: p.apoi } : {}), fund: -foaie.grosime }, fireImplicite(), semnal ? { semnal } : {});
    return {
      ok: true, amprenta: r.amprenta, volum: r.volum, adancimeMax: r.adancimeMax, prinFoaie: r.prinFoaie, grosime: foaie.grosime,
      celula: camp.celula, celule: [d.nx, d.ny],
      fire: r.fire, ms: r.ms, previzualizare: { latime: r.previzualizare.latime, inaltime: r.previzualizare.inaltime, z: r.previzualizare.z },
    };
  } catch (e) {
    const motiv = e instanceof Error ? e.message : String(e);
    return e instanceof SimulareAnulata ? { ok: false, motiv, eroare: false, anulata: true } : { ok: false, motiv, eroare: true };
  }
}

/**
 * Verificarea vectorilor (ADR 0124): problemele contururilor foii (sau ale formelor alese), în workerul CAM (ADR 0109).
 * `semnal` anulează calculul (un document schimbat, panoul închis): promisiunea e respinsă cu `CalculAnulat`.
 */
export function verificaVectorii(doc: Document, optiuni: OptiuniVerificare, semnal?: AbortSignal, indexFoaie = 0): Promise<VerificarePanou> {
  return verificareInBazin(doc, optiuni, semnal ? { semnal } : {}, indexFoaie);
}

/**
 * O reparație a verificării (ADR 0124 §10), pe documentul din clipa cererii, în workerul CAM: piesele schimbate și instanțele
 * de șters, pe care acțiunea `document.repara` le aplică într-un pas, doar dacă documentul e încă același.
 */
export function reparaVectorii(doc: Document, cerere: CerereReparare, optiuni: OptiuniReparare, semnal?: AbortSignal, indexFoaie = 0): Promise<RezultatReparare> {
  return reparareInBazin(doc, cerere, optiuni, semnal ? { semnal } : {}, indexFoaie);
}

/**
 * Booleanul pe oricâte forme (ADR 0186, felia 10.7↑a), pe documentul din clipa cererii, în workerul CAM: formele noi și
 * instanțele de șters (le aplică `document.deseneaza`, doar dacă documentul e încă același), sau motivul refuzului.
 */
export function booleanVectori(doc: Document, selectie: readonly string[], op: OperatieBoolean, semnal?: AbortSignal, indexFoaie = 0): Promise<RezultatBoolean> {
  return booleanInBazin(doc, selectie, op, semnal ? { semnal } : {}, indexFoaie);
}

/**
 * Chenarul vectorial (ADR 0187, felia 10.8↑b), pe documentul din clipa cererii, în workerul CAM: formele lui, în lume, pe care
 * acțiunea `foaie.chenar` le pune într-o piesă nouă, grupată, doar dacă documentul e încă același.
 */
export function chenarVectori(doc: Document, selectie: readonly string[], optiuni: OptiuniChenar, semnal?: AbortSignal, indexFoaie = 0): Promise<RezultatChenarSelectie> {
  return chenarInBazin(doc, selectie, optiuni, semnal ? { semnal } : {}, indexFoaie);
}

/** Guilloche-ul (ADR 0188, felia 10.9↑c), pe documentul din clipa cererii, în workerul CAM (ca la chenar, `foaie.guilloche`). */
export function guillocheVectori(doc: Document, selectie: readonly string[], optiuni: OptiuniGuilloche, semnal?: AbortSignal, indexFoaie = 0): Promise<RezultatGuillocheSelectie> {
  return guillocheInBazin(doc, selectie, optiuni, semnal ? { semnal } : {}, indexFoaie);
}

/**
 * Legarea căilor (ADR 0182, felia 10.3↑o), pe documentul din clipa cererii, în workerul CAM: piesele schimbate și instanțele
 * de șters, pe care acțiunea `document.repara` le aplică într-un pas, doar dacă documentul e încă același.
 */
export function leagaVectorii(doc: Document, cerere: CerereLegare, optiuni: OptiuniLegare, semnal?: AbortSignal, indexFoaie = 0): Promise<RezultatLegare> {
  return legareInBazin(doc, cerere, optiuni, semnal ? { semnal } : {}, indexFoaie);
}

/**
 * Feliile pe Z ale laserului pe foaia `indexFoaie` (ADR 0390 §5, felia 17.D↑d-2): documentul văzut din ea, cu resursele
 * reliefurilor și modelelor lui (aduse pe firul principal, ca la export), feliat în workerul CAM. `semnal` anulează calculul.
 */
export async function feliiLaser(doc: Document, indexFoaie: number, pas: number, semnal?: AbortSignal): Promise<RezultatFeliiLaser> {
  const d = doarFoaia(doc, doc.foi[indexFoaie]?.id);
  return feliiLaserInBazin(d, pas, semnal ? { semnal } : {}, await resurse(d, semnal));
}

/**
 * Încrucișările unei operații pe fiecare copie a piesei de pe foaie (ADR 0306 §2, felia 16.B↑c-2), în workerul CAM, cu aceeași
 * funcție ca lucrarea: ce arată modul pânzei „Inversează pe desen…”, cu alternarea implicită (fără inversări).
 */
export function incrucisariPeDesen(doc: Document, cerere: CerereIncrucisari, semnal?: AbortSignal, indexFoaie = 0): Promise<RezultatIncrucisariPiesei> {
  return incrucisariInBazin(doc, cerere, semnal ? { semnal } : {}, indexFoaie);
}

/**
 * Restul frezelor finisării pe o bandă a grilei de lucru a unui model 3D (ADR 0393 §3, felia 21.B↑c), în workerul CAM: pentru
 * „Unde nu ajunge freza” din vederea 3D (bazinul CAM stă doar în bucata aceasta).
 */
export function restulFrezelor(cerere: CerereNeajuns, semnal?: AbortSignal): Promise<Float32Array<ArrayBuffer>> {
  return neajunsInBazin(cerere, semnal ? { semnal } : {});
}

/**
 * Tăierea cu o linie dreaptă (ADR 0180, felia 10.3↑), pe documentul din clipa cererii, în workerul CAM: instanțele tăiate și
 * părțile lor, pe care acțiunea `document.taie` le aplică într-un pas, doar dacă documentul e încă același.
 */
export async function taieVectorii(doc: Document, cerere: CerereTaiere, semnal?: AbortSignal, indexFoaie = 0, laIntrebare?: () => void): Promise<RezultatTaiere & { readonly surori?: SuroriTaiere }> {
  const o = semnal ? { semnal } : {};
  const r = await taiereInBazin(doc, cerere, o, indexFoaie);
  if (r.ok || r.motiv !== 'impartita') return r;
  const s = await surori(doc, cerere.alese, indexFoaie, CUTITE_PIESA.has(cerere.cutit.fel), 'taie', semnal, laIntrebare);
  if (s.alegere === null) return { ok: false, motiv: 'renuntat' };
  if (s.alegere === 'piesa') {
    const x = await taiereInBazin(doc, { ...cerere, surori: 'piesa' }, o, indexFoaie);
    return x.ok ? { ...x, surori: { mod: 'piesa' } } : x;
  }
  const x = await taiereInBazin(await desprinse(doc, s.foaie, s.ids), cerere, o, indexFoaie);
  if (!x.ok) return x;
  // Se desprind doar instanțele tăiate; cele care pleacă (decuparea) sau rămân neatinse își păstrează surorile.
  const taiate = new Set(x.degrupate.map((d) => d.instanta.id));
  return { ...x, surori: { mod: 'desprinde', ids: s.ids.filter((id) => taiate.has(id)) } };
}

/**
 * Alegerea unei operații care ar schimba o piesă pusă de mai multe ori (felia 10.3↑m): instanțele alese cu surori ale foii, de
 * câte ori e pusă piesa lor și răspunsul (cel ținut, sau al benzii; null: omul a renunțat, sau semnalul s-a anulat: cine a
 * cerut calculul verifică oricum anularea înaintea rezultatului). `laIntrebare` spune panoului că așteaptă răspunsul.
 */
/**
 * Documentul de calcul pentru «Desprinde și …», prin calculul acțiunilor (bucata lui, la cerere, are deja desprinderea și
 * plăcuțele): importate aici, modulele pieselor legate ar ieși într-o bucată comună (+1,9 kB), iar aduse direct, la cerere, într-una
 * a lor (+2,4 kB), măsurat.
 */
async function desprinse(doc: Document, idFoaie: string, ids: readonly string[]): Promise<Document> {
  const m = await import('./actiuniDocumentCalcul.ts');
  return m.documentDesprins(doc, idFoaie, ids);
}

async function surori(doc: Document, alese: readonly string[], indexFoaie: number, piesa: boolean, fel: 'taie' | 'converteste', semnal?: AbortSignal,
  laIntrebare?: () => void): Promise<{ readonly foaie: string; readonly ids: readonly string[]; readonly alegere: AlegereSurori | null }> {
  const foaie = doc.foi[indexFoaie]?.id ?? '';
  const ids = aleseCuSurori(doc, foaie, alese);
  laIntrebare?.();
  const alegere = await cereAlegerea({ n: catePuse(doc, foaie, ids), piesa, fel }, semnal);
  return { foaie, ids, alegere };
}

/**
 * Tăierea în panouri (ADR 0181 §7, felia 10.3↑k), pe documentul din clipa cererii, în workerul CAM: degruparea și grupurile
 * panourilor, pe care acțiunea `document.taie` le aplică într-un pas, doar dacă documentul e încă același.
 */
export async function taiePanourile(doc: Document, cerere: CererePanouri, semnal?: AbortSignal, indexFoaie = 0, laIntrebare?: () => void): Promise<RezultatTaiere & { readonly surori?: SuroriTaiere }> {
  const o = semnal ? { semnal } : {};
  const r = await panouriInBazin(doc, cerere, o, indexFoaie);
  if (r.ok || r.motiv !== 'impartita') return r;
  // Panourile depind de locul fiecărei instanțe pe foaie: doar «Desprinde și taie». Fiecare formă aleasă ajunge într-un panou
  // (tăiată, grupată sau numită), deci toate cele cu surori se desprind.
  const s = await surori(doc, cerere.alese, indexFoaie, false, 'taie', semnal, laIntrebare);
  if (s.alegere === null) return { ok: false, motiv: 'renuntat' };
  const x = await panouriInBazin(await desprinse(doc, s.foaie, s.ids), cerere, o, indexFoaie);
  return x.ok ? { ...x, surori: { mod: 'desprinde', ids: s.ids } } : x;
}

/**
 * Conversia vectorilor (ADR 0180, felia 10.3↑d), pe documentul din clipa cererii, în workerul CAM: piesele schimbate, pe care
 * acțiunea `document.converteste` le aplică într-un pas, doar dacă documentul e încă același.
 */
export async function convertesteVectorii(doc: Document, cerere: CerereConversie, semnal?: AbortSignal, indexFoaie = 0, laIntrebare?: () => void): Promise<RezultatConversie & { readonly surori?: SuroriConversie }> {
  const o = semnal ? { semnal } : {};
  const r = await conversieInBazin(doc, cerere, o, indexFoaie);
  if (r.ok || r.motiv !== 'impartita') return r;
  // Ghidurile anvelopei (ultimele două alese) rămân neatinse (ADR 0184 §2): nu se desprind. Ca `deSchimbat` din conversie, fără
  // importul modelului în bucata acțiunilor.
  const s = await surori(doc, cerere.fel === 'anvelopa' ? cerere.alese.slice(0, -2) : cerere.alese, indexFoaie, true, 'converteste', semnal, laIntrebare);
  if (s.alegere === null) return { ok: false, motiv: 'renuntat' };
  if (s.alegere === 'piesa') {
    const x = await conversieInBazin(doc, { ...cerere, surori: 'piesa' }, o, indexFoaie);
    return x.ok ? { ...x, surori: { mod: 'piesa' } } : x;
  }
  const desprins = await desprinse(doc, s.foaie, s.ids);
  const x = await conversieInBazin(desprins, cerere, o, indexFoaie);
  return x.ok ? { ...x, surori: { mod: 'desprinde', desprins, alese: s.ids, foaie: s.foaie } } : x;
}

/** Ce ține `ProgramSimulare.date`: scula și mutările nucleului (IR-ul, în coordonatele documentului), cu grupurile de după schimbări. */
type DateSimulare = { readonly scula: DateScula; readonly mutari: Float64Array; readonly apoi?: readonly GrupSimulare[] };

/**
 * Programul documentului pentru vederea 3D (ADR 0057 §1): același CAM ca traseul și exportul (fără supracursă), apoi
 * mutările nucleului, cu fața plăcii la Z 0, în workerul CAM (ADR 0109); simularea, în bazin. Cu `dop` (de la 0), programul
 * dopului acela, pe semifabricatul lui (ADR 0178); oricum, și lista dopurilor foii. `semnal` anulează calculul (un document
 * schimbat, vederea închisă): promisiunea e respinsă cu `CalculAnulat`.
 */
export async function programSimulare(doc: Document, semnal?: AbortSignal, dop?: number): Promise<ProgramSimulare> {
  const r = await simulareInBazin(doc, semnal ? { semnal } : {}, dop, await resurse(doc, semnal));
  if (!r.ok) return r;
  const { scula, mutari, apoi } = r.simulare;
  const date: DateSimulare = { scula, mutari, ...(apoi ? { apoi } : {}) };
  return { ok: true, foaie: r.foaie, date, dopuri: r.dopuri, ...(r.motivDopuri !== undefined ? { motivDopuri: r.motivDopuri } : {}) };
}

/**
 * „Împreună (secțiunea)” (ADR 0179): dopul în V cu numărul `dop` (de la 0) întors în locașul lui, cu potrivirea măsurată,
 * în workerul CAM. `semnal` o anulează (altă alegere, un document schimbat, vederea închisă).
 */
export async function potrivireSimulata(doc: Document, dop: number, semnal?: AbortSignal): Promise<RaspunsPotrivire> {
  return potrivireInBazin(doc, dop, semnal ? { semnal } : {}, await resurse(doc, semnal));
}

/** Fereastra plăcii întregi, la celula implicită (sau dublată, peste plafonul celulelor: ADR 0047 §1). */
export function fereastraFoii(foaie: { readonly latime: number; readonly inaltime: number }): FereastraRelief {
  const c = campPentruFoaie(foaie);
  return { x0: c.x0, y0: c.y0, latime: c.latime, inaltime: c.inaltime, celula: c.celula };
}

/**
 * Relieful unei ferestre (ADR 0057 §2, §4): placa întreagă, sau o parte a ei la 0,1 mm; în bazinul de workere, cu
 * anularea vederii (un document schimbat, o fereastră nouă, vederea închisă). Ca la simularea exportului, `eroare` = s-a
 * stricat ceva (merge în jurnal); un refuz sau o anulare nu.
 */
export async function simuleazaRelief(
  program: Extract<ProgramSimulare, { ok: true }>, fereastra: FereastraRelief, semnal?: AbortSignal,
): Promise<ReliefSimulat> {
  const { scula, mutari, apoi } = program.date as DateSimulare;
  const camp: ParametriCamp = { ...fereastra, sus: 0 };
  const relief = reliefPentru(camp);
  if (!relief) return { ok: false, motiv: `fereastra de ${fereastra.latime} × ${fereastra.inaltime} mm nu încape în relief la ${fereastra.celula} mm`, eroare: false };
  try {
    const r = await simuleazaInBazin({ camp, scula, mutari, ...(apoi ? { apoi } : {}), fund: -program.foaie.grosime, relief }, fireImplicite(), semnal ? { semnal } : {});
    if (!r.relief) return { ok: false, motiv: 'simularea n-a întors relieful', eroare: true };
    return {
      ok: true, fereastra, latime: r.relief.latime, inaltime: r.relief.inaltime, bloc: r.relief.bloc, z: r.relief.z, sus: r.sus,
      fund: r.fund, adancimeMax: r.adancimeMax, prinFoaie: r.prinFoaie, fire: r.fire, ms: r.ms,
    };
  } catch (e) {
    const motiv = e instanceof Error ? e.message : String(e);
    return e instanceof SimulareAnulata ? { ok: false, motiv, eroare: false, anulata: true } : { ok: false, motiv, eroare: true };
  }
}

/**
 * Programul documentului pentru traseu (ADR 0038 §2), în workerul CAM (ADR 0109), despachetat pe firul principal pentru
 * stratul traseului și animație. `semnal` anulează calculul (un document schimbat, un „Arată traseul” nou): promisiunea e
 * respinsă cu `CalculAnulat`.
 */
export async function programTraseu(doc: Document, semnal?: AbortSignal): Promise<
  | { readonly ok: true; readonly program: Program; readonly urechiLemn?: readonly { readonly x: number; readonly y: number }[] }
  | { readonly ok: false; readonly motiv: string }
> {
  const r = await traseuInBazin(doc, semnal ? { semnal } : {}, await resurse(doc, semnal));
  return r.ok ? { ok: true, program: despacheteaza(r.program), ...(r.urechiLemn ? { urechiLemn: r.urechiLemn } : {}) } : r;
}

/**
 * Traseul de pe pânză (ADR 0038 §2), cum îl ține carcasa: ultimul program calculat, cu revizia documentului de atunci.
 * `miscari` rămâne cât se calculează din nou, ca pânza să nu clipească.
 */
export type StareTraseu = {
  readonly arata: boolean;
  readonly stare: 'calcul' | 'gata' | 'refuz';
  readonly rev: number;
  readonly miscari: readonly Miscare[] | null;
  /** Programul calculat (doar „gata”), pentru timpul jobului de lângă traseu (ADR 0046 §8). */
  readonly program?: Program;
  /** Centrele urechilor „unde ține” ale programului (ADR 0211, b), în lume: semnele lor, ca ale urechilor alese. */
  readonly urechiLemn?: readonly { readonly x: number; readonly y: number }[];
  readonly motiv: string | null;
};

/**
 * Calculul traseului de pe pânză pentru carcasă (felia 28.2↑-3: stă aici, nu în pornire). Traseul de dinainte rămâne sub
 * cipul „se calculează”, ca pânza să nu clipească; `viu` spune dacă cererea e încă cea de acum.
 */
export function traseuPanza(doc: Document, semnal: AbortSignal, rev: number, c: {
  readonly viu: () => boolean;
  readonly pune: (f: (v: StareTraseu | null) => StareTraseu) => void;
  readonly terminat: () => void;
  readonly refuz: (motiv: string) => void;
  readonly cazut: (e: unknown) => void;
}): void {
  c.pune((v) => ({
    arata: true, stare: 'calcul', rev, miscari: v?.miscari ?? null, ...(v?.program ? { program: v.program } : {}),
    ...(v?.urechiLemn ? { urechiLemn: v.urechiLemn } : {}), motiv: null,
  }));
  programTraseu(doc, semnal).then((r) => {
    if (!c.viu()) return;
    c.terminat();
    if (r.ok) {
      c.pune(() => ({ arata: true, stare: 'gata', rev, miscari: r.program.miscari, program: r.program, ...(r.urechiLemn ? { urechiLemn: r.urechiLemn } : {}), motiv: null }));
    }
    else c.refuz(r.motiv);
  }, (e: unknown) => {
    if (e instanceof CalculAnulat) return;
    // Un worker căzut (nu un refuz al CAM-ului) e o defecțiune: și în jurnal.
    if (e instanceof LucratorCazut) c.cazut(e);
    c.refuz(e instanceof Error ? e.message : String(e));
  });
}

/**
 * Timpul traseului când estimarea cade (o promisiune respinsă, nu un refuz): ca un refuz, ca cipul și fila Trasee să spună
 * că timpul lipsește, nu „se calculează” la nesfârșit (felia 28.2↑-15, recenzia lui -29). Motivul e al nostru, în limba
 * omului: textul excepției e adesea al browserului, în engleză (28.2↑-33); excepția merge în jurnal. Mesajele traseului vin
 * la cerere (date), nu în pornire.
 */
export async function timpRespins(): Promise<RezumatJob> {
  await cereMesaje('traseu');
  return { ok: false, sursa: 'program', linie: 0, motiv: t('traseu.timp.cazut') };
}

/**
 * Timpul jobului de lângă traseu (ADR 0046 §8), în workerul CAM: programul traseului prin același post și același contract
 * ca exportul, cu montajul stânga-jos și Z0 sus, apoi rezumatul (`timpProgram` din `src/jobs/rezumat.ts`). Programul și
 * mașina lui vin cu rezumatul: animația traseului (ADR 0099) pornește din cipul timpului.
 */
export async function timpTraseu(program: Program, foaie: Montaj['foaie'], setari: string | undefined, semnal?: AbortSignal): Promise<RezumatJob> {
  const r = await timpInBazin(impacheteaza(program), foaie, setari, semnal ? { semnal } : {});
  return r.ok ? { ...r, traseu: { program, foaie, setari } } : r;
}

/**
 * `$$`-ul din „Mașina mea” (ADR 0295), pentru timpul de lângă traseu: `f` primește textul de acum, apoi fiecare text nou
 * (`prima` doar la primul). Întoarce oprirea. Stă aici, nu în aplicație: pornirea nu aduce depozitul mașinii.
 */
export function cuSetariMasina(f: (setari: string, prima: boolean) => void): () => void {
  let vazute = masinaMea().setari;
  f(vazute, true);
  return ascultaMasinaMea(() => {
    const s = masinaMea().setari;
    if (s === vazute) return;
    vazute = s;
    f(s, false);
  });
}

/**
 * Timpul jobului de lângă traseu (ADR 0046 §8), ținut la zi: se reface la fiecare `$$` nou din „Mașina mea” (ADR 0295), iar
 * cu alt `$$` timpul vechi pleacă până vine cel nou. Întoarce oprirea (un traseu schimbat, o altă foaie).
 */
export function urmaresteTimpTraseu(program: Program, foaie: Montaj['foaie'],
  pune: (v: { readonly program: Program; readonly r: RezumatJob } | null) => void, eroare: (e: unknown) => void): () => void {
  let calcul: AbortController | null = null;
  const stop = cuSetariMasina((setari, prima) => {
    calcul?.abort();
    const c = new AbortController();
    calcul = c;
    if (!prima) pune(null);
    timpTraseu(program, foaie, setari, c.signal).then((r) => {
      if (!c.signal.aborted) pune({ program, r });
    }, (e: unknown) => {
      if (c.signal.aborted || e instanceof CalculAnulat) return;
      eroare(e);
      // Ca un refuz al estimării: cipul și fila Trasee spun că timpul lipsește, nu „se calculează” la nesfârșit.
      void timpRespins().then((r) => { if (!c.signal.aborted) pune({ program, r }); });
    });
  });
  return () => { stop(); calcul?.abort(); };
}
