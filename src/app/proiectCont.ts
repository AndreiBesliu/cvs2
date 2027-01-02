/**
 * Proiectele în cont, în browser (ADR 0371 §1–§3, felia 15.C↑e-3): lista din cont, „Salvează în cont” (scheletul versiunii
 * și resursele pe care contul nu le are, urcate în părți) și „Adu aici” (scheletul, apoi resursele care nu sunt în browser,
 * puse în bazele lor; proiectul intră în listă legat de cel din cont). Nimic nu se îmbină: o versiune mai nouă în cont e un
 * conflict, hotărât de om. Cererile trec prin `cheama` (bucata contului, `cheamaProiectele`). Vine la cerere, cu fereastra.
 */
import { versiuneDin } from '../../shared/versiune.ts';
import type {
  CerereProiecte, FisierProiect, ProiectInCont, RaspunsCos, RaspunsDescarca, RaspunsIncepe, RaspunsIncheie, RaspunsListaProiecte,
} from '../../shared/proiecteCont.ts';
import { PARTI_CERUTE } from '../../shared/proiecteCont.ts';
import { citesteCvs2, scrieCvs2, type MotivCvs2, type ResursaCvs2, type ResursaManifest } from './fisierCvs2.ts';
import { citeste as citesteImaginea } from './imaginiFoaie.ts';
import { citesteRetea } from './modelStocare.ts';
import { Asamblare, aduLipsurile, base64, parteDin, planTrimite } from './proiectContCalcul.ts';
import { punResursele, resurseleProiectului, sha256 } from './proiectFisier.ts';
import { documentDinText } from './proiectVersiuni.ts';
import { citesteLista, leagaDeCont, proiectDinDocument, ultimaRevizie, ultimaVersiune } from './proiecteBaza.ts';
import type { ProiectListat } from './proiecteLista.ts';
import { citesteStrat, daleDinText } from './reliefStocare.ts';

/** O cerere a callable-ului `proiecte`, cu contul deschis în browser. */
export type CheamaProiectele = (c: CerereProiecte) => Promise<unknown>;

/** Cât s-a trimis sau adus dintr-o salvare ori aducere, în octeți (pentru bara de progres). */
export type Progres = (gata: number, total: number) => void;

export async function listaCont(cheama: CheamaProiectele): Promise<RaspunsListaProiecte> {
  return (await cheama({ actiune: 'lista' })) as RaspunsListaProiecte;
}

export type Salvare =
  | { readonly stare: 'pusa'; readonly proiect: string; readonly versiune: number }
  | { readonly stare: 'conflict'; readonly versiune: number; readonly la: number }
  | { readonly stare: 'gol' }
  /** Din browser lipsesc resurse: versiunea din cont n-ar avea ce le pune la loc, deci se întreabă (felia 3.Bv). */
  | { readonly stare: 'lipsa'; readonly n: number };

/**
 * Salvează proiectul în cont, ca versiune nouă. Fără legătură (sau legat de alt cont), un proiect nou acolo; legat, versiunea
 * următoare a celui din cont, peste versiunea văzută. `peste`: după un conflict, omul a ales „Scrie ca versiune nouă” peste
 * versiunea din cont de acum. Proiectul filei se salvează întâi în browser (apelantul așteaptă salvarea).
 */
export async function salveazaInCont(o: {
  readonly id: string; readonly prefix: string; readonly uid: string; readonly cheama: CheamaProiectele;
  readonly peste?: number; readonly faraCeLipseste?: boolean; readonly acum?: number; readonly progres?: Progres;
}): Promise<Salvare> {
  const v = await ultimaVersiune(o.id);
  if (!v) return { stare: 'gol' };
  const p = (await citesteLista(o.prefix, null)).find((x) => x.id === o.id);
  const leg = p?.cont?.uid === o.uid ? p.cont : undefined;
  let { resurse, lipsa, lipsesc } = await resurseleProiectului(v.text);
  // Ce nu e în browser, dar e în versiunea din cont de care e legat proiectul, nu e lipsă (felia 3.Bv-2).
  if (lipsa > 0 && leg) {
    const din = await resurseDinCont(o.cheama, leg.id, lipsesc).catch(() => undefined);
    if (din) ({ resurse, lipsa } = await resurseleProiectului(v.text, din));
  }
  if (lipsa > 0 && o.faraCeLipseste !== true) return { stare: 'lipsa', n: lipsa };
  const schema = (JSON.parse(v.text) as { schema?: unknown }).schema;
  const s = scrieCvs2({
    nume: p?.nume ?? o.prefix, data: new Date(o.acum ?? Date.now()).toISOString(), aplicatie: versiuneDin(document),
    schema: typeof schema === 'number' ? schema : 0, document: v.text, resurse, miniatura: p?.miniatura ?? null, faraResurse: false, resurseAfara: true,
  });
  if (!s.ok) throw new Error(`scheletul proiectului nu s-a putut scrie (${s.motiv})`);
  const fisiere = new Map<string, Uint8Array>();
  const schelet: FisierProiect = { sha256: await sha256(s.octeti), marime: s.octeti.length };
  fisiere.set(schelet.sha256, s.octeti);
  const deUrcat: FisierProiect[] = [];
  for (const r of resurse) {
    if (fisiere.has(r.amprenta)) continue;
    fisiere.set(r.amprenta, r.octeti);
    deUrcat.push({ sha256: r.amprenta, marime: r.octeti.length });
  }
  const inceput = (await o.cheama({
    actiune: 'incepe', proiect: leg?.id ?? null, nume: p?.nume ?? o.prefix, vazuta: o.peste ?? leg?.versiune ?? 0, schelet, resurse: deUrcat,
  })) as RaspunsIncepe;
  if (inceput.stare === 'conflict') {
    // Versiunea 0: proiectul de care e legat nu mai e în cont (șters de tot). Se pune din nou, ca prima versiune, cu același id.
    if (inceput.versiune === 0 && o.peste === undefined && leg) return salveazaInCont({ ...o, peste: 0 });
    return { stare: 'conflict', versiune: inceput.versiune, la: inceput.la };
  }
  const total = inceput.lipsa.reduce((x, f) => x + f.marime, 0);
  let trimis = 0;
  o.progres?.(0, total);
  for (const lot of planTrimite(inceput.lipsa)) {
    const parti = lot.map((x) => {
      const octeti = fisiere.get(x.sha256);
      if (!octeti) throw new Error('serverul cere un fișier pe care salvarea nu-l are');
      return { ...x, date: base64(parteDin(octeti, x.n)) };
    });
    await o.cheama({ actiune: 'trimite', urcare: inceput.urcare, parti });
    trimis += lot.reduce((x, y) => x + parteDin(fisiere.get(y.sha256) ?? new Uint8Array(), y.n).length, 0);
    o.progres?.(trimis, total);
  }
  const pusa = (await o.cheama({ actiune: 'incheie', urcare: inceput.urcare })) as RaspunsIncheie;
  if (pusa.stare === 'conflict') return { stare: 'conflict', versiune: pusa.versiune, la: pusa.la };
  await leagaDeCont(o.id, { uid: o.uid, id: pusa.proiect, versiune: pusa.versiune, rev: v.rev });
  return { stare: 'pusa', proiect: pusa.proiect, versiune: pusa.versiune };
}

/** Aduce fișierele din cont, în părți (câte încap într-un răspuns), și le judecă amprenta. */
async function descarca(cheama: CheamaProiectele, fisiere: readonly FisierProiect[], progres?: Progres, adus0 = 0, total0 = 0): Promise<Map<string, Uint8Array<ArrayBuffer>>> {
  const a = new Asamblare(fisiere);
  const total = total0 || fisiere.reduce((x, f) => x + f.marime, 0);
  let adus = adus0;
  for (let ramase = a.ramase(); ramase.length > 0; ramase = a.ramase()) {
    const r = (await cheama({ actiune: 'descarca', parti: ramase.slice(0, PARTI_CERUTE) })) as RaspunsDescarca;
    if (r.parti.length === 0) throw new Error('contul n-a dat nicio parte');
    for (const p of r.parti) {
      if (!a.primeste(p)) throw new Error('contul a dat o parte străină');
      adus += Math.floor(p.date.length / 4) * 3;
    }
    progres?.(Math.min(adus, total), total);
  }
  const rez = new Map<string, Uint8Array<ArrayBuffer>>();
  for (const f of fisiere) {
    const o = a.fisier(f.sha256);
    if (!o || (await sha256(o)) !== f.sha256) throw new Error('un fișier din cont are altă amprentă');
    rez.set(f.sha256, o);
  }
  return rez;
}

/** Rândurile din manifest ale resurselor care nu sunt încă în browser (o dală a unui relief deja păstrat nu se aduce). */
async function deAdus(randuri: readonly ResursaManifest[]): Promise<ResursaManifest[]> {
  const daleAici = new Set<string>(), aici = new Set<string>();
  for (const r of randuri) {
    if (r.fel === 'imagine' && (await citesteImaginea(r.amprenta).catch(() => null))) aici.add(r.amprenta);
    else if (r.fel === 'model' && (await citesteRetea(r.amprenta).catch(() => null))) aici.add(r.amprenta);
    else if (r.fel === 'harta') {
      const s = await citesteStrat(r.amprenta).catch(() => null);
      if (!s) continue;
      const toate = new Set(daleDinText(s.text));
      // Harta e aici doar cu toate dalele ei.
      if ([...toate].every((d) => s.octeti[d])) {
        aici.add(r.amprenta);
        for (const d of toate) daleAici.add(d);
      }
    }
  }
  return randuri.filter((r) => !aici.has(r.amprenta) && !(r.fel === 'dala' && daleAici.has(r.amprenta)));
}

/** Aduce din cont resursele rândurilor de manifest date. */
async function aduResursele(cheama: CheamaProiectele, randuri: readonly ResursaManifest[], progres?: Progres, adus0 = 0, total = 0): Promise<ResursaCvs2[]> {
  const aduse = await descarca(cheama, randuri.map((r) => ({ sha256: r.amprenta, marime: r.marime })), progres, adus0, total);
  const resurse: ResursaCvs2[] = [];
  for (const r of randuri) {
    const octeti = aduse.get(r.amprenta);
    if (!octeti) continue;
    resurse.push(r.fel === 'imagine'
      ? { fel: 'imagine', amprenta: r.amprenta, octeti, tip: r.tip ?? '', latimePx: r.latimePx ?? 0, inaltimePx: r.inaltimePx ?? 0 }
      : { fel: r.fel, amprenta: r.amprenta, octeti });
  }
  return resurse;
}

/** Din ultima versiune din cont, resursele pe care browserul nu le are (`lipsesc`), pe amprentă; fără versiune, nimic. */
async function resurseDinCont(cheama: CheamaProiectele, id: string, lipsesc: string): Promise<Map<string, ResursaCvs2>> {
  const ver = ((await cheama({ actiune: 'lista' })) as RaspunsListaProiecte).proiecte.find((x) => x.id === id)?.versiuni[0];
  if (!ver) return new Map();
  const schelet = (await descarca(cheama, [ver.schelet])).get(ver.schelet.sha256);
  const f = schelet ? await citesteCvs2(schelet, sha256) : null;
  if (!f?.ok) return new Map();
  const aduse = await aduLipsurile(f.manifest.resurse, lipsesc, (r) => aduResursele(cheama, r), daleDinText);
  return new Map(aduse.map((r) => [r.amprenta, r]));
}

export type Adus =
  | { readonly ok: true; readonly proiect: ProiectListat }
  | { readonly ok: false; readonly motiv: 'lipsa' | 'document' | MotivCvs2; readonly detaliu?: string };

/**
 * Aduce proiectul din cont în browser, ca proiect nou (nu acoperă nimic), cu resursele pe care browserul nu le are.
 * `inCont`: proiectul, din lista abia citită. Ultima versiune vine legată de cel din cont; una mai veche (`versiune`, felia
 * 15.C↑e-4) vine nelegată, cu numele dat (`nume`), ca o versiune veche din browser deschisă alături.
 */
export async function aduAici(o: {
  readonly inCont: ProiectInCont; readonly uid: string; readonly prefix: string; readonly cheama: CheamaProiectele;
  readonly versiune?: number; readonly nume?: string; readonly acum?: number; readonly progres?: Progres;
}): Promise<Adus> {
  const ceruta = o.versiune ?? o.inCont.versiune;
  const v = o.inCont.versiuni.find((x) => x.v === ceruta) ?? (o.versiune === undefined ? o.inCont.versiuni[0] : undefined);
  if (!v) return { ok: false, motiv: 'lipsa' };
  const legat = v.v === o.inCont.versiune;
  const total = v.marime;
  const schelet = (await descarca(o.cheama, [v.schelet], o.progres, 0, total)).get(v.schelet.sha256);
  if (!schelet) return { ok: false, motiv: 'lipsa' };
  const f = await citesteCvs2(schelet, sha256);
  if (!f.ok) return f;
  const d = await documentDinText(f.document);
  if (!d.ok) return { ok: false, motiv: 'document', detaliu: d.motiv };
  const resurse = await aduResursele(o.cheama, await deAdus(f.manifest.resurse), o.progres, schelet.length, total);
  await punResursele(resurse);
  const proiect = await proiectDinDocument(f.document, d.doc, o.nume ?? o.inCont.nume, o.prefix, o.acum ?? Date.now());
  if (legat) {
    const rev = (await ultimaRevizie(proiect.id)) ?? d.doc.rev;
    await leagaDeCont(proiect.id, { uid: o.uid, id: o.inCont.id, versiune: o.inCont.versiune, rev });
  }
  return { ok: true, proiect: (await citesteLista(o.prefix, null)).find((x) => x.id === proiect.id) ?? proiect };
}

/**
 * Coșul din cont (felia 15.C↑e-4, peste 15.C↑e-2): „Șterge din cont” duce proiectul în coș (se readuce `ZILE_COS_CONT`
 * zile), „Readu” îl scoate de acolo, „Șterge de tot” îl scoate din cont (doar din coș).
 */
export async function cosCont(cheama: CheamaProiectele, actiune: 'sterge' | 'readu' | 'stergeDeTot', proiect: string): Promise<RaspunsCos> {
  return (await cheama({ actiune, proiect })) as RaspunsCos;
}
