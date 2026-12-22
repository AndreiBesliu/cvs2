/**
 * Recenzia independentă a feliilor, din GitHub Actions (felia 3.Bg, ADR 0148). Partea fără Agent SDK: ce intră în
 * workflow, cât lasă agentul să cheltuie, ce fișiere poate citi, ce cere agentului și ce iese în raport. Doar
 * `caleReala` și `scoateLegaturile` ating discul (felia 3.Bg-2); restul e pur. Scriptul care cheamă agentul e
 * `scripts/agent/sdk/recenzie.ts` (pachetul lui, instalat doar în workflow-ul `agent.yml`).
 *
 * Decizia owner-ului din 01.12.2026 („da”, la varianta A): sesiunea principală pornește recenzia la fiecare unire, fără
 * să mai întrebe, cel mult 3 $ pe rulare, din creditul API al organizației lui (nu din abonament). Oracolele, mai
 * scumpe, doar cu „da”-ul lui pe fiecare (o felie a lor, mai târziu).
 */
import { readdirSync, realpathSync, unlinkSync } from 'node:fs';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';

/** Plafonul unei recenzii, în dolari, aprobat de owner (ADR 0148). */
export const PLAFON_RECENZIE = 3;
/**
 * Cât din plafon i se dă SDK-ului: costul lui e o estimare locală care poate trece de valoarea dată (documentația
 * `maxBudgetUsd`: „leave headroom”), deci plafonul real rămâne sub cel aprobat.
 */
export const MARJA_PLAFON = 0.8;
/**
 * Modelele pe care le poate primi recenzia (felia 3.Bp): doar Opus, fiindcă recenzia caută greșeli și nu se economisește
 * pe model; un model mai scump (Fable) cere întâi decizia owner-ului. Primul e cel implicit. Opus 5.6 e implicit din felia
 * 3.Bq, după proba din 22.12 („Fă proba”) și răspunsul owner-ului, „Ambele, pe mașină (Recommended)”: pe feliile care mișcă
 * mașina (CAM, G-code, sender) se pornesc amândouă, iar unirea le așteaptă pe amândouă (ADR 0148).
 */
export const MODELE_RECENZIE = ['claude-opus-5-6', 'claude-opus-5-5'] as const;
export type ModelRecenzie = (typeof MODELE_RECENZIE)[number];
/** Modelul implicit al recenziei. */
export const MODEL_RECENZIE: ModelRecenzie = MODELE_RECENZIE[0];
/** Uneltele agentului: doar citirea și căutarea în depozit. Fără comenzi, fără scriere, fără rețea. */
export const UNELTE_RECENZIE = ['Read', 'Grep', 'Glob'] as const;
/** Câte fișiere schimbate se scriu în cerere; restul se numără. */
const FISIERE_IN_CERERE = 200;
/** Fișierul diferenței, scris de workflow în rădăcina depozitului (ignorat de git). */
export const FISIER_DIFF = '.agent/diff.patch';

export type IntrariRecenzie = {
  /** Commit-ul recenzat (cel raportat de linie). */
  readonly cap: string;
  /** Baza diferenței; null: o alege workflow-ul (strămoșul comun cu `main`). */
  readonly baza: string | null;
  readonly felia: string;
  /** ADR-urile feliei, de citit întâi. */
  readonly adr: readonly string[];
  readonly plafon: number;
  /** Modelul agentului, din lista albă (implicit `MODEL_RECENZIE`). */
  readonly model: ModelRecenzie;
};

const SHA = /^[0-9a-f]{40}$/;
const FELIA = /^[\p{L}\p{N}.↑…\-–]{0,40}$/u;

/**
 * Pură: intrările workflow-ului, din mediul pasului (ele ajung în `run:` doar prin `env:`). Una greșită oprește rularea
 * înaintea oricărui cost, cu numele ei în mesaj.
 */
export function citesteIntrari(env: Readonly<Record<string, string | undefined>>): IntrariRecenzie {
  const cap = env['CAP'] ?? '';
  if (!SHA.test(cap)) throw new Error('CAP: commit-ul recenzat, 40 de cifre hexa mici');
  const b = env['BAZA'] ?? '';
  if (b !== '' && !SHA.test(b)) throw new Error('BAZA: un commit de 40 de cifre hexa mici, sau gol');
  const felia = env['FELIA'] ?? '';
  if (!FELIA.test(felia)) throw new Error('FELIA: litere, cifre, puncte, ↑, … și liniuțe, cel mult 40');
  const a = (env['ADR'] ?? '').trim();
  // Bucățile goale dintre separatori (o virgulă la capăt) nu sunt ADR-uri.
  const adr = [...new Set(a.split(/[\s,]+/).filter((x) => x !== ''))];
  if (adr.length > 8 || adr.some((x) => !/^\d{4}$/.test(x))) throw new Error('ADR: cel mult 8 numere de câte 4 cifre');
  const p = (env['PLAFON'] ?? '').trim();
  const plafon = p === '' ? PLAFON_RECENZIE : Number(p.replace(',', '.'));
  // Scris așa, și NaN (un text care nu e număr) cade.
  if (!(plafon > 0 && plafon <= PLAFON_RECENZIE)) throw new Error(`PLAFON: peste 0 și cel mult ${PLAFON_RECENZIE} $`);
  // Fără `trim`: un nume cu un spațiu nu e în listă, deci se refuză, ca orice nume scris altfel.
  const m = env['MODEL'] ?? '';
  const model = m === '' ? MODEL_RECENZIE : MODELE_RECENZIE.find((x) => x === m);
  if (model === undefined) throw new Error(`MODEL: unul dintre ${MODELE_RECENZIE.join(', ')}, sau gol (${MODEL_RECENZIE})`);
  return { cap, baza: b === '' ? null : b, felia, adr, plafon, model };
}

/** Pură: plafonul dat SDK-ului (sub cel aprobat, cu marja), la cent. */
export const plafonSdk = (plafon: number): number => Math.round(plafon * MARJA_PLAFON * 100) / 100;

/** Pură: calea (relativă la rădăcină sau absolută) e în depozit și nu în `.git`. */
export function caleInauntru(radacina: string, cale: string): boolean {
  if (cale.startsWith('~')) return false;
  const r = relative(resolve(radacina), resolve(radacina, cale));
  if (r === '') return true;
  if (r === '..' || r.startsWith(`..${sep}`) || isAbsolute(r)) return false;
  return r.split(sep)[0] !== '.git';
}

export type Decizie = { readonly permis: true } | { readonly permis: false; readonly motiv: string };

const refuz = (motiv: string): Decizie => ({ permis: false, motiv });

/** Calea reală a unei căi absolute (legăturile simbolice urmate), sau null dacă nu există. */
export type Rezolvare = (caleAbsoluta: string) => string | null;

/** Citește discul: calea reală, cu legăturile simbolice urmate; null dacă nu există. */
export const caleReala: Rezolvare = (c) => {
  try {
    return realpathSync.native(c);
  } catch {
    return null;
  }
};

/**
 * Atinge discul: scoate legăturile simbolice din depozit, afară de `.git`, și le întoarce (căile relative, cu `/`,
 * sortate). Commit-ul recenzat poate aduce o legătură spre `/proc/self/environ` (unde stă cheia) sau spre casa
 * runner-ului: o căutare fără cale (Grep, Glob) n-ar trece prin paza căilor. Ținta legăturii nu se atinge.
 */
export function scoateLegaturile(radacina: string): string[] {
  const scoase: string[] = [];
  const umbla = (dosar: string, rel: string): void => {
    for (const e of readdirSync(dosar, { withFileTypes: true })) {
      if (rel === '' && e.name === '.git') continue;
      const r = rel === '' ? e.name : `${rel}/${e.name}`;
      if (e.isSymbolicLink()) {
        unlinkSync(join(dosar, e.name));
        scoase.push(r);
      } else if (e.isDirectory()) umbla(join(dosar, e.name), r);
    }
  };
  umbla(radacina, '');
  return scoase.sort();
}

/**
 * Pură, cu discul dat ca `reala`: o cerere de unealtă a agentului, judecată înainte să ruleze (cârligul PreToolUse al
 * scriptului). Doar citirea și căutarea, doar în depozit, fără `.git`, și pe text, și pe calea reală (o legătură
 * simbolică din commit nu scoate agentul afară): agentul nu poate ajunge la cheie (mediul procesului, `/proc`) și nu
 * poate scrie ori trimite nimic.
 */
export function decizieUnealta(radacina: string, unealta: string, intrare: unknown, reala: Rezolvare): Decizie {
  if (!(UNELTE_RECENZIE as readonly string[]).includes(unealta)) return refuz(`Unealta ${unealta} nu e a recenziei: doar Read, Grep și Glob.`);
  const o = typeof intrare === 'object' && intrare !== null ? (intrare as Record<string, unknown>) : null;
  if (!o) return refuz('Cererea uneltei n-are câmpuri.');
  const cale = (camp: string, obligatorie: boolean): Decizie | null => {
    const v = o[camp];
    if (v === undefined && !obligatorie) return null;
    if (typeof v !== 'string' || v === '') return refuz(`Câmpul ${camp} trebuie să fie o cale.`);
    if (!caleInauntru(radacina, v)) return refuz(`Calea ${v} e în afara depozitului (sau în .git): recenzia citește doar depozitul.`);
    const rad = reala(resolve(radacina));
    const tinta = reala(resolve(radacina, v));
    if (rad === null || tinta === null) return refuz(`Calea ${v} nu există în depozit.`);
    return caleInauntru(rad, tinta)
      ? null
      : refuz(`Calea ${v} duce, printr-o legătură simbolică, în afara depozitului (sau în .git): recenzia citește doar depozitul.`);
  };
  if (unealta === 'Read') return cale('file_path', true) ?? { permis: true };
  if (unealta === 'Grep') return cale('path', false) ?? { permis: true };
  const p = o['pattern'];
  if (typeof p !== 'string' || p === '') return refuz('Glob cere un model de căutare.');
  if (isAbsolute(p) || p.startsWith('~') || p.split(/[\\/]/).includes('..')) return refuz(`Modelul ${p} iese din depozit: folosește căi relative, fără „..”.`);
  return cale('path', false) ?? { permis: true };
}

/** Pură: raportul, fără cheie: fiecare secret dat (de cel puțin 8 caractere) și orice cheie Anthropic (`sk-ant-…`). */
export function curataRaport(text: string, secrete: readonly (string | undefined)[]): string {
  let t = text;
  for (const s of secrete) if (s && s.length >= 8) t = t.split(s).join('[ascuns]');
  return t.replace(/sk-ant-[A-Za-z0-9_-]{6,}/g, '[ascuns]');
}

export type StareRecenzie = 'gata' | 'plafon' | 'pasi' | 'eroare';
/**
 * Jetoanele și costul unui model, cum le dă SDK-ul la capăt (`modelUsage`); doar câmpurile citite aici. `costBasis`:
 * `unknown` înseamnă că SDK-ul n-a avut prețul modelului și a ghicit costul după modelul lui implicit, deci nici plafonul
 * (`maxBudgetUsd`) nu se ține; lipsa câmpului (SDK-uri mai vechi) se citește ca prețurile listei.
 */
export type FolosireModel = {
  readonly inputTokens: number;
  readonly outputTokens: number;
  readonly cacheReadInputTokens: number;
  readonly cacheCreationInputTokens: number;
  readonly costUSD: number;
  readonly costBasis?: 'list' | 'managed' | 'unknown';
};

export type RezultatRecenzie = {
  readonly stare: StareRecenzie;
  readonly cost: number;
  readonly pasi: number;
  readonly text: string;
  /** Jetoanele pe model; lipsă: nimic de spus (de pildă o cădere înaintea primei cereri). */
  readonly folosire?: Readonly<Record<string, FolosireModel>>;
};

/** Pură: starea, din felul rezultatului SDK (`subtype`). */
export function stareDin(subtype: string): StareRecenzie {
  if (subtype === 'success') return 'gata';
  if (subtype === 'error_max_budget_usd') return 'plafon';
  if (subtype === 'error_max_turns') return 'pasi';
  return 'eroare';
}

/** Pură: codul de ieșire al scriptului: doar o recenzie terminată trece. */
export const codIesire = (stare: StareRecenzie): number => (stare === 'gata' ? 0 : 1);

const dolari = (x: number): string => `${x.toFixed(2).replace('.', ',')} $`;
/** Un număr întreg, cu spațiu între mii (în română). */
const intreg = (x: number): string => Math.round(x).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

/** Pură: câte un rând de raport pe model (în ordinea numelui), cu jetoanele și costul; un preț necunoscut se spune. */
export function randuriFolosire(f: Readonly<Record<string, FolosireModel>>): string[] {
  return Object.keys(f).sort().map((nume) => {
    const u = f[nume]!;
    const pret = u.costBasis === 'unknown' ? ' **Atenție: prețul modelului nu-l știe SDK-ul, deci costul e ghicit și plafonul nu se ține.**' : '';
    return `- Jetoanele, ${nume}: intrare ${intreg(u.inputTokens)}, din cache ${intreg(u.cacheReadInputTokens)}, scrise în cache ` +
      `${intreg(u.cacheCreationInputTokens)}, ieșire ${intreg(u.outputTokens)} (${dolari(u.costUSD)}).${pret}`;
  });
}
const STARI: Readonly<Record<StareRecenzie, string>> = {
  gata: 'terminată',
  plafon: 'oprită la plafon, fără concluzie: textul de mai jos e ce a apucat agentul',
  pasi: 'oprită la numărul de pași, fără concluzie: textul de mai jos e ce a apucat agentul',
  eroare: 'oprită de o eroare: vezi jurnalul jobului',
};

/** Pură: raportul de pus în rezumatul jobului și în artefact. */
export function raportFinal(i: IntrariRecenzie, r: RezultatRecenzie): string {
  const titlu = i.felia ? `Recenzia feliei ${i.felia}` : `Recenzia commit-ului ${i.cap.slice(0, 12)}`;
  const rand = [
    `- Commit-ul: \`${i.cap.slice(0, 12)}\`${i.baza ? `, față de \`${i.baza.slice(0, 12)}\`` : ''}`,
    `- ADR-urile date: ${i.adr.length ? i.adr.join(', ') : 'niciunul'}`,
    `- Starea: ${STARI[r.stare]}`,
    `- Costul estimat: ${dolari(r.cost)} (plafonul: ${dolari(i.plafon)}), ${r.pasi} pași, modelul ${i.model}`,
    ...randuriFolosire(r.folosire ?? {}),
  ];
  // Legătura scriptului cu SDK-ul nu se poate proba fără cheie: modelul cerut trebuie să apară printre cele care au răspuns.
  const folosite = Object.keys(r.folosire ?? {});
  if (folosite.length && !folosite.includes(i.model)) {
    rand.push(`- **Atenție: modelul cerut, ${i.model}, nu apare printre modelele care au răspuns (${folosite.join(', ')}).**`);
  }
  return `# ${titlu}\n\n${rand.join('\n')}\n\n${r.text.trim() || '(fără text)'}\n`;
}

/** Instrucțiunile agentului (promptul de sistem): rolul, ce poate face, forma răspunsului. */
export const SISTEM_RECENZIE = `Ești recenzentul independent al unei felii din cncvs2 (CNC Vector Studio 2: proiectare vectorială și CAM pentru CNC \
pe lemn; TypeScript, React, workere, Firebase). Nu ai scris codul și nu-l poți schimba: poți doar să citești și să cauți \
în depozit (Read, Grep, Glob). Comenzile, scrierea și rețeaua nu-ți sunt date.

Caută greșeli de corectitudine pe care le aduce felia: un comportament greșit pe o intrare anume, o probă care trece fără \
să probeze ce spune, o abatere de la ADR-ul feliei, o regulă a proiectului călcată (în CLAUDE.md, secțiunile „Reguli de \
lucru” și „Regulile de proces”; citește doar ce-ți trebuie, cu Grep). Tot ce mișcă mașina (CAM, G-code, sender) are două \
invariante: niciodată mai adânc decât pasul pe trecere, iar freza nu intră greșit în piesă.

Pentru fiecare constatare: fișier:rând, gravitatea (important = o greșeală adusă sau agravată de felie; pre_existing = era \
înainte; nit = mărunțiș), ce e greșit, scenariul concret (intrarea, ce iese, ce ar trebui) și cât ești de sigur. Verifică \
fiecare constatare în cod înainte s-o scrii: mai bine nimic decât o alarmă falsă. Dacă nu găsești nimic, scrie „Nimic de \
raportat” și ce ai verificat.

Răspunde în română, scurt, constatările cele mai grave întâi. Nu repeta diferența și nu lăuda codul.`;

/** Pură: cererea agentului: felia, ce să citească întâi, fișierele schimbate. */
export function promptRecenzie(i: IntrariRecenzie, ctx: { readonly fisiere: readonly string[]; readonly statistica: string }): string {
  const lista = ctx.fisiere.slice(0, FISIERE_IN_CERERE).map((f) => `- ${f}`);
  if (ctx.fisiere.length > FISIERE_IN_CERERE) lista.push(`- … și încă ${ctx.fisiere.length - FISIERE_IN_CERERE} fișiere (vezi diferența)`);
  const adr = i.adr.length
    ? `ADR-urile feliei, de citit întâi: ${i.adr.map((n) => `docs/adr/${n}-*.md`).join(', ')}.`
    : 'ADR-urile feliei nu sunt date: caută numerele lor în diferență și în mesajele din docs/etape/ (de pildă „ADR 0342”), apoi citește-le din docs/adr/.';
  return [
    `Recenzează ${i.felia ? `felia ${i.felia}` : 'commit-ul'}: commit-ul ${i.cap}${i.baza ? `, față de ${i.baza}` : ''}.`,
    `Diferența întreagă e în ${FISIER_DIFF} (citește-o cu Read, pe bucăți dacă e lungă).`,
    adr,
    `Statistica: ${ctx.statistica.trim() || '(goală)'}`,
    'Fișierele schimbate:',
    ...lista,
  ].join('\n');
}
