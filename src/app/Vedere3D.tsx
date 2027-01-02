import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import type { Zona } from '../canvas/Rigle.tsx';
import '../i18n/editare.ts';
import { t } from '../i18n/t.ts';
import type { Matrice } from '../geom/matrice.ts';
import { ReliefAnulat } from '../jobs/bazinRelief.ts';
import type { Document, FormaModel, FormaRelief } from '../model/document.ts';
import { elementeFoaie } from '../model/lume.ts';
import type { DopSimulat, Potrivire, ProgramOcolit, ProgramSimulare, ReliefSimulat } from '../ui/actiuniExportTipuri.ts';
import { textNumar } from '../ui/numar.ts';
import { useLimba } from '../ui/useLimba.ts';
import { descriere } from './descriereElement.ts';
import { incarcaModel, type DalaModel, type ModelIncarcat, type StocareModel } from './modelRelief.ts';
import { campModelVedere } from './campuriModel.ts';
import { ModelAnulat } from '../jobs/bazinModel.ts';
import { aceleasiModele, campFelie, deIncarcat, texturaCampModel } from './modelVedere3d.ts';
import { citesteDale, citesteHarta } from './reliefStocare.ts';
import { CULOARE_PESTE, OPRIRI_INALTIMI, OPRIRI_PANTE } from '../relief/analiza.ts';
import { useAnalizaRelief, type AnalizaTinuta } from './analizaReliefTinuta.ts';
import { scrieInaccesibil, useInaccesibil } from './inaccesibilTinut.ts';
import {
  cheieDeJudecat, CULOARE_ASCUNS, CULOARE_NEJUDECAT, insumeazaInaccesibil, modeleDeJudecat, partiBanda, type FrezaVazuta,
  type NumereInaccesibil, type ParteInaccesibil,
} from './inaccesibileCalcul.ts';
import { judecaModel, judecaRelief } from './inaccesibileModel.ts';
import { cheieCampModel } from '../model/finisare.ts';
import { pragFinisare } from './reliefDesen.ts';
import { deAratat, lipsesteMasca, mascaCamp, mascaGrila, peretiPiesa, type PiesaVazuta } from './doarPiesaCalcul.ts';
import { scrieDoarPiesa, useDoarPiesa } from './doarPiesaTinut.ts';
import { Sectiune3D } from './Sectiune3D.tsx';
import { apropie, cuprinde, fereastraFina, incadreaza, matrici, panorameaza, rgb, roteste, subCursor, type Camera, type ZonaNdc } from './vedere3dCalcul.ts';
import './vedere3d.css';
import { mesajeGata } from '../i18n/laCerere.ts';

/** Mesajele modulului, ca date (ADR 0086): cine îl încarcă le așteaptă (`cuMesaje`); un refuz îl vede tot el. */
export const mesaje = mesajeGata();
mesaje.catch(() => undefined);

/**
 * Vederea 3D a plăcii tăiate (ADR 0057), la cerere din modulul editării: la deschidere, programul documentului de acum
 * (CAM-ul, fără export) se simulează pe toată placa, în bazinul de workere; relieful (celulele nucleului, sau cel mai jos Z
 * pe bloc pe o placă mare) urcă într-o textură R32F și se desenează ca o suprafață luminată, cu pereții marginilor. Cu
 * mausul: tragerea rotește, butonul drept (sau Shift) mută, rotița apropie spre cursor. Apropiată destul, zona din jurul
 * centrului se simulează din nou la 0,1 mm și se desenează peste placă; restul rămâne la celula plăcii. Afișarea nu
 * recalculează nimic (ADR 0010): citește doar relieful.
 *
 * Pe o foaie cu reliefuri (ADR 0310 §7, felia 18.1↑b), comutatorul „Modelul / Tăiat”: modelul arată reliefurile din dalele
 * lor, fără simulare, fiecare cu vârful la fața plăcii (implicitul din §6), în golul lui din placă. Suprafața e modelul exact
 * (§4: triunghiurile prin centrele celulelor, cu un rând de margine), redusă cu k doar peste textura plăcii video. Fiecare
 * relief are textura lui, urcată pe dale: o schimbare a documentului urcă doar dalele cu altă cheie (`modelRelief.ts`), iar o
 * mutare sau o rotire nu urcă nimic. Vederea urmează documentul cât stă deschisă.
 *
 * Modelele 3D ale foii (ADR 0350 §8, felia 20.1↑d-3) stau în aceeași vedere, ca reliefuri: textura lor e câmpul conservativ
 * (`campModelVedere`, din aceeași memorie ca al CAM-ului), cu celulele fără rețea la baza modelului și înălțimile scalate cu
 * elementul, ca în `reliefDinModel`: se vede ce se poate tăia de sus. Redus pentru placa video, cu maximul blocului.
 *
 * „Cu placa / Doar piesa” (ADR 0350 §8, completarea din 26.12.2026), pe „Modelul” și pe „Tăiat”, doar pe o foaie cu reliefuri
 * sau modele: pe „Doar piesa”, desenul se taie la conturul fiecăreia văzut de sus (masca, `doarPiesaCalcul.ts`), iar la margine
 * are pereți până jos. E doar vedere: programul nu se schimbă.
 */

type Props = {
  readonly doc: Document;
  readonly marime: { readonly latime: number; readonly inaltime: number };
  /** Zona liberă a pânzei (pixeli din colțul ei): placa se încadrează în ea, starea stă în colțul ei. */
  readonly zona: Zona;
  /**
   * Programul ultimului export ocolit (ADR 0395 §5, felia 21.D↑c-2), dat doar cât documentul e cel al exportului: „Tăiat”
   * simulează pe foaie programul scris, cu lemnul lăsat, nu pe cel al documentului.
   */
  readonly programOcolit?: ProgramOcolit;
  readonly onInchide: () => void;
};

type Stare =
  | { readonly fel: 'calcul' }
  | { readonly fel: 'simulare'; readonly celula: number }
  | { readonly fel: 'gata' }
  | { readonly fel: 'refuz'; readonly motiv: string }
  | { readonly fel: 'eroare'; readonly motiv: string };

type Fin =
  | { readonly fel: 'nimic' }
  | { readonly fel: 'calcul' }
  | { readonly fel: 'gata'; readonly latime: number; readonly inaltime: number }
  | { readonly fel: 'refuz'; readonly motiv: string };

type StareGpu = 'ok' | 'fara-webgl' | 'context-pierdut' | 'prea-mare';
type Relief = Extract<ReliefSimulat, { ok: true }>;
type Calcul = typeof import('../ui/actiuniExportCalcul.ts');

/**
 * Un relief al foii, de desenat ca model: textura lui (după piesă și nod: instanțele o împart), matricea instanței și pragul
 * pantei după freza finisării lui (ADR 0325 §6; null: oricare).
 */
type ReliefModel = { readonly slot: string; readonly piesa: string; readonly nod: string; readonly matrice: Matrice; readonly pragFreza: number | null }
  & ({ readonly fel: 'relief'; readonly forma: FormaRelief } | { readonly fel: 'model'; readonly forma: FormaModel; readonly s: number });
/**
 * Textura modelului unui relief (sau a unui model 3D), cu valorile ei ținute pe procesor (o placă video pierdută le reface):
 * grila (celulele și celula), scara (a modelului 3D; 1 la relief), factorul, cheile dalelor, mărimea, Z-ul fiecărei dale
 * (vârful e cel mai mare); `lipsa`: straturile (ori rețeaua) nu sunt în acest browser; `motiv`: câmpul modelului n-a ieșit.
 */
type SlotModel = {
  forma: FormaRelief | FormaModel; nx: number; ny: number; celula: number; s: number; motiv?: string;
  lipsa: boolean; k: number; chei: readonly string[]; w: number; h: number; tx: number;
  z: Float32Array; min: Float32Array; max: Float32Array; varf: number; adanc: number; tex: WebGLTexture | null;
  /** Masca modelului 3D, la mărimea texturii (w × h), și textura ei; null la un relief (tot chenarul e piesa). */
  masca: Uint8Array<ArrayBuffer> | null; texM: WebGLTexture | null;
  /** Forma a cărei încărcare a căzut și documentul de atunci: nu se reia până nu se schimbă documentul (felia 20.1↑l-5). */
  esuat?: { readonly forma: FormaRelief | FormaModel; readonly la: Document | null; readonly motiv?: string | undefined } | undefined;
};
type StareModel = { readonly fel: 'calcul' | 'gata' | 'lipsa' } | { readonly fel: 'eroare'; readonly motiv: string };
/**
 * Masca zonelor inaccesibile a unui model 3D (ADR 0393 §4), cu mărimea texturii modelului (k, w, h) și valorile ținute pe procesor
 * (o placă video pierdută o reface); `cheie`: câmpul, factorul, scara și frezele din care a ieșit. Numerele sunt ale unei instanțe;
 * frezele de pe bandă (cu numărul T) vin din lista de judecat, nu de aici, ca o măsca ținută să nu spună un T vechi.
 */
type MascaModel = {
  readonly cheie: string; readonly forma: FormaModel | FormaRelief; readonly k: number; readonly w: number; readonly h: number; readonly m: Float32Array;
  tex: WebGLTexture | null; readonly numere: NumereInaccesibil; readonly pas: number | null;
  /** Masca n-are ascunsul: un relief (n-are ascuns) sau un model cu rețeaua lipsă (felia 21.B↑e-2). */
  readonly faraAscuns: boolean;
};
type StareInaccesibil =
  | { readonly fel: 'nimic' | 'calcul' }
  | {
    readonly fel: 'gata'; readonly numere: NumereInaccesibil; readonly vazute: readonly FrezaVazuta[]; readonly pas: number | null;
    /** Ascunsul s-a citit la cel puțin un model; lipsește rețeaua unui model, straturile unui relief (felia 21.B↑e-2). */
    readonly ascuns: boolean; readonly lipsaRetea: boolean; readonly lipsaRelief: boolean;
    /** Câte măști s-au socotit de la montarea vederii (pe bandă, ca `data-masti-socotite`: probele cer că un T nou nu reface nimic). */
    readonly socotite: number;
  }
  | { readonly fel: 'eroare'; readonly motiv: string };

const STOCARE: StocareModel = { harta: (a) => citesteHarta(a), dale: (a) => citesteDale(a) };
const IDENTITATE: Matrice = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };

/** Reliefurile și modelele 3D ale foii 0 a documentului (cel al foii active), în ordinea elementelor. */
function reliefuriModel(doc: Document): ReliefModel[] {
  return elementeFoaie(doc, 0).flatMap((e): ReliefModel[] => {
    const comun = { slot: `${e.piesa}/${e.nod}`, piesa: e.piesa, nod: e.nod, matrice: e.matrice, pragFreza: pragFinisare(doc, e.piesa, e.nod) };
    if (e.forma.tip === 'relief') return [{ ...comun, fel: 'relief', forma: e.forma }];
    if (e.forma.tip !== 'model') return [];
    const m = e.matrice;
    return [{ ...comun, fel: 'model', forma: e.forma, s: Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) }];
  });
}

/** Harta din vedere (ADR 0325 §6) pentru shader: 0 nimic, 1 înălțimile, 2 pantele. */
const HARTA_SHADER = { umbrit: 0, inaltimi: 1, pante: 2 } as const;
/** Pragul pantei reliefului `r` după vedere, în grade, sau null. */
const pragRelief = (v: AnalizaTinuta, r: ReliefModel): number | null => (v.prag === 'freza' ? r.pragFreza : v.prag === 'fara' ? null : v.prag);
const NI = OPRIRI_INALTIMI.length, NP = OPRIRI_PANTE.length;

/** Cât așteaptă vederea refacerea unui context pierdut, până să spună că WebGL2 e indisponibil (ca stratul traseului). */
const ASTEPTARE_REFACERE = 5000;
/** Cât se odihnește camera înainte ca fereastra fină să fie judecată din nou (ms). */
const ODIHNA_FIN = 250;

const VS = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
uniform sampler2D u_z;
uniform ivec2 u_n;
uniform vec4 u_cutie;
uniform vec2 u_pas;
uniform float u_fund;
uniform float u_baza;
uniform float u_dz;
uniform int u_mod;
uniform int u_exact;
// „Doar piesa” (u_doar = 1): masca piesei pe texelii grilei; pereții de la marginea ei vin ca vârfuri (u_mod = 5).
uniform int u_doar;
uniform sampler2D u_forma;
layout(location = 0) in vec3 a_p;
uniform mat3 u_m;
uniform mat4 u_pv;
out vec3 v_p;
// Locul în texelii texturii (al modelului 3D: și al măștii zonelor inaccesibile, ADR 0393 §4).
out vec2 v_t;
// În „Doar piesa”, o celulă din afară de lângă piesă ia vârful celui mai înalt vecin din piesă (ca afisat, din
// doarPiesaCalcul.ts): suprafața nu coboară pe jumătatea de celulă de la margine.
float h(int i, int j) {
  float z = texelFetch(u_z, ivec2(i, j), 0).r;
  if (u_doar == 1 && texelFetch(u_forma, ivec2(i, j), 0).r < 0.5) {
    float cel = -1e30;
    for (int b = max(0, j - 1); b <= min(u_n.y - 1, j + 1); b++)
      for (int a = max(0, i - 1); a <= min(u_n.x - 1, i + 1); a++)
        if (texelFetch(u_forma, ivec2(a, b), 0).r > 0.5) cel = max(cel, texelFetch(u_z, ivec2(a, b), 0).r);
    if (cel > -1e29) z = cel;
  }
  return max(z + u_dz, u_fund);
}
// Simularea: vârfurile în centrele pixelilor, cele de pe margine trase la marginea plăcii (ADR 0057 §3). Modelul (u_exact):
// vârfurile în centrele celulelor plus un rând pe fiecare margine, cu valoarea celulei de margine (ADR 0310 §4).
int cel(int k, int n) { return u_exact == 1 ? clamp(k - 1, 0, n - 1) : k; }
float coord(int k, int n, float a, float b, float pas) {
  if (u_exact == 1) return k <= 0 ? a : k >= n + 1 ? b : min(a + (float(k) - 0.5) * pas, b);
  return k <= 0 ? a : k >= n - 1 ? b : a + (float(k) + 0.5) * pas;
}
void main() {
  if (u_mod == 5) {
    v_p = vec3((u_m * vec3(a_p.xy, 1.0)).xy, a_p.z);
    v_t = vec2(0.0);
    gl_Position = u_pv * vec4(v_p, 1.0);
    return;
  }
  ivec2 nv = u_n + 2 * u_exact;
  int i; int j; float z;
  if (u_mod == 0) {
    i = gl_VertexID >> 1;
    j = gl_InstanceID + (gl_VertexID & 1);
    z = h(cel(i, u_n.x), cel(j, u_n.y));
  } else {
    int k = gl_VertexID >> 1;
    if (u_mod == 1) { i = k; j = 0; }
    else if (u_mod == 2) { i = k; j = nv.y - 1; }
    else if (u_mod == 3) { i = 0; j = k; }
    else { i = nv.x - 1; j = k; }
    z = (gl_VertexID & 1) == 1 ? h(cel(i, u_n.x), cel(j, u_n.y)) : u_baza;
  }
  vec2 xy = vec2(coord(i, u_n.x, u_cutie.x, u_cutie.z, u_pas.x), coord(j, u_n.y, u_cutie.y, u_cutie.w, u_pas.y));
  v_p = vec3((u_m * vec3(xy, 1.0)).xy, z);
  v_t = (xy - u_cutie.xy) / u_pas;
  gl_Position = u_pv * vec4(v_p, 1.0);
}`;

const FS = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec3 v_p;
in vec2 v_t;
uniform int u_mod;
uniform float u_sus;
uniform float u_fund;
uniform vec4 u_gaura;
uniform vec3 u_ochi;
uniform vec3 u_lemn;
uniform vec3 u_taiat;
uniform vec3 u_prin;
uniform vec3 u_perete;
// Analiza (ADR 0325 §6) pe suprafața modelului: 1 culorile înălțimii între u_zjos și u_zsus, 2 pantele (unghiul normalei),
// cu roșul unde |n.z| < cos(prag); paletele aplicației, aceleași ca pe planșă.
uniform int u_harta;
uniform float u_zjos;
uniform float u_zsus;
uniform float u_cosprag;
uniform vec3 u_pi[${NI}];
uniform vec3 u_pp[${NP}];
uniform vec3 u_peste;
// Zonele inaccesibile (ADR 0393 §4), peste harta aleasă: masca pe texelii modelului, 1 ascuns, 2 prea îngust, 3 nejudecat.
uniform sampler2D u_masca;
uniform int u_inacc;
uniform vec3 u_cascuns;
uniform vec3 u_cnejud;
// „Doar piesa”: ce cade în afara măștii nu se desenează.
uniform int u_doar;
uniform sampler2D u_forma;
out vec4 o;
vec3 palI(float t) { float x = clamp(t, 0.0, 1.0) * ${NI - 1}.0; int k = min(int(floor(x)), ${NI - 2}); return mix(u_pi[k], u_pi[k + 1], x - float(k)); }
vec3 palP(float t) { float x = clamp(t, 0.0, 1.0) * ${NP - 1}.0; int k = min(int(floor(x)), ${NP - 2}); return mix(u_pp[k], u_pp[k + 1], x - float(k)); }
void main() {
  if ((u_mod == 0 || u_mod == 5) && v_p.x > u_gaura.x && v_p.x < u_gaura.z && v_p.y > u_gaura.y && v_p.y < u_gaura.w) discard;
  if (u_mod == 0 && u_doar == 1 && texelFetch(u_forma, clamp(ivec2(floor(v_t)), ivec2(0), textureSize(u_forma, 0) - 1), 0).r < 0.5) discard;
  vec3 n = normalize(cross(dFdx(v_p), dFdy(v_p)));
  if (dot(n, u_ochi - v_p) < 0.0) n = -n;
  vec3 baza;
  if (u_mod != 0) baza = u_perete;
  else if (u_harta == 1) baza = palI(u_zsus > u_zjos ? (v_p.z - u_zjos) / (u_zsus - u_zjos) : 0.0);
  else if (u_harta == 2) { float cz = abs(n.z); baza = cz < u_cosprag ? u_peste : palP(degrees(acos(min(cz, 1.0))) / 90.0); }
  else if (v_p.z <= u_fund + 1e-4) baza = u_prin;
  else if (v_p.z >= u_sus - 1e-4) baza = u_lemn;
  else baza = mix(u_taiat, u_taiat * 0.6, clamp((u_sus - v_p.z) / max(u_sus - u_fund, 1e-6), 0.0, 1.0));
  if (u_mod == 0 && u_inacc == 1) {
    float cod = texelFetch(u_masca, clamp(ivec2(floor(v_t)), ivec2(0), textureSize(u_masca, 0) - 1), 0).r;
    if (cod > 2.5) baza = u_cnejud;
    else if (cod > 1.5) baza = u_peste;
    else if (cod > 0.5) baza = u_cascuns;
  }
  float d = max(dot(n, normalize(vec3(-0.35, -0.55, 0.76))), 0.0);
  o = vec4(baza * (0.4 + 0.6 * d), 1.0);
}`;

const UNIFORME = ['z', 'n', 'cutie', 'pas', 'fund', 'baza', 'dz', 'mod', 'exact', 'm', 'pv', 'sus', 'gaura', 'ochi', 'lemn', 'taiat', 'prin', 'perete',
  'harta', 'zjos', 'zsus', 'cosprag', 'pi', 'pp', 'peste', 'masca', 'inacc', 'cascuns', 'cnejud', 'doar', 'forma'] as const;

type Gpu = {
  readonly gl: WebGL2RenderingContext;
  readonly prog: WebGLProgram;
  readonly vao: WebGLVertexArrayObject;
  readonly u: Record<(typeof UNIFORME)[number], WebGLUniformLocation | null>;
  readonly maxim: number;
  placa: WebGLTexture | null;
  fin: WebGLTexture | null;
  /** Un plan (1 × 1, zero): fața plăcii și chenarele reliefurilor, în vederea modelului. */
  plan: WebGLTexture | null;
  /** „Doar piesa”: pereții de la marginea piesei, după loc (model) sau după relieful simulat (placa, fereastra fină). */
  readonly pereti: Map<string | Relief, Pereti>;
};

/** Pereții urcați pe placa video, cu cheia din care au ieșit; `tex`: masca pe grila reliefului simulat (la model, a slotului). */
type Pereti = { readonly cheie: readonly unknown[]; readonly vao: WebGLVertexArrayObject; readonly buf: WebGLBuffer; readonly n: number; readonly tex: WebGLTexture | null };

/** Aceeași cheie, element cu element (după identitate). */
const aceeasiCheie = (a: readonly unknown[], b: readonly unknown[]): boolean => a.length === b.length && a.every((x, i) => x === b[i]);

function stergePereti(gl: WebGL2RenderingContext, p: Pereti): void {
  gl.deleteVertexArray(p.vao);
  gl.deleteBuffer(p.buf);
  if (p.tex) gl.deleteTexture(p.tex);
}

/** Pereții `triunghiuri` (x, y, z) într-un VAO al lor; null dacă placa video nu dă unul. */
function urcaPereti(gl: WebGL2RenderingContext, cheie: readonly unknown[], triunghiuri: Float32Array, tex: WebGLTexture | null): Pereti | null {
  const vao = gl.createVertexArray(), buf = gl.createBuffer();
  if (!vao || !buf) return null;
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, triunghiuri, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  return { cheie, vao, buf, n: triunghiuri.length / 3, tex };
}

function compileaza(gl: WebGL2RenderingContext): Gpu | null {
  const sh = (tip: number, src: string): WebGLShader | null => {
    const s = gl.createShader(tip);
    if (!s) return null;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
  };
  const v = sh(gl.VERTEX_SHADER, VS), f = sh(gl.FRAGMENT_SHADER, FS), prog = gl.createProgram(), vao = gl.createVertexArray();
  if (!v || !f || !prog || !vao) return null;
  gl.attachShader(prog, v);
  gl.attachShader(prog, f);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  const u = Object.fromEntries(UNIFORME.map((n) => [n, gl.getUniformLocation(prog, `u_${n}`)])) as Gpu['u'];
  const g: Gpu = { gl, prog, vao, u, maxim: Number(gl.getParameter(gl.MAX_TEXTURE_SIZE)) || 0, placa: null, fin: null, plan: null, pereti: new Map() };
  g.plan = textura(g, 1, 1, new Float32Array(1));
  return g;
}

/** O textură R32F de `latime` × `inaltime` (fără valori: doar locul, umplut apoi pe dale). */
function textura(g: Gpu, latime: number, inaltime: number, z: Float32Array | null): WebGLTexture | null {
  const { gl } = g, tx = gl.createTexture();
  if (!tx) return null;
  gl.bindTexture(gl.TEXTURE_2D, tx);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, latime, inaltime, 0, gl.RED, gl.FLOAT, z);
  return tx;
}

/** Masca unei piese: R8 (un octet pe celulă), citită ca 0 sau 1 de același shader ca planul R32F. */
function texturaMasca(g: Gpu, latime: number, inaltime: number, m: Uint8Array<ArrayBuffer>): WebGLTexture | null {
  const { gl } = g, tx = gl.createTexture();
  if (!tx) return null;
  gl.bindTexture(gl.TEXTURE_2D, tx);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, latime, inaltime, 0, gl.RED, gl.UNSIGNED_BYTE, m);
  return tx;
}

/** Dala `d` a modelului, pusă în valorile ținute ale texturii și urcată (doar ea) pe placa video. */
function punDala(g: Gpu | null, s: SlotModel, d: DalaModel): void {
  const pe = 256 / s.k, ti = d.index % s.tx, x = ti * pe, y = ((d.index - ti) / s.tx) * pe;
  for (let b = 0; b < d.inaltime; b++) s.z.set(d.z.subarray(b * d.latime, (b + 1) * d.latime), (y + b) * s.w + x);
  s.min[d.index] = d.min;
  s.max[d.index] = d.max;
  if (!g || !s.tex) return;
  g.gl.bindTexture(g.gl.TEXTURE_2D, s.tex);
  g.gl.pixelStorei(g.gl.UNPACK_ALIGNMENT, 1);
  g.gl.texSubImage2D(g.gl.TEXTURE_2D, 0, x, y, d.latime, d.inaltime, g.gl.RED, g.gl.FLOAT, d.z);
}

/** Matricea `m` (asemănarea elementului) pentru shader: 3 × 3, pe coloane. */
const mat3 = (m: Matrice): Float32Array => Float32Array.of(m.a, m.b, 0, m.c, m.d, 0, m.e, m.f, 1);

function culori(): Record<'fundal' | 'lemn' | 'taiat' | 'prin' | 'perete', readonly [number, number, number]> {
  const s = getComputedStyle(document.documentElement);
  const v = (n: string, implicit: readonly [number, number, number]) => rgb(s.getPropertyValue(n), implicit);
  return {
    fundal: v('--panza-fundal', [0.89, 0.88, 0.86]), lemn: v('--sim-lemn', [0.85, 0.73, 0.55]), taiat: v('--sim-taiat', [0.72, 0.53, 0.35]),
    prin: v('--sim-prin', [0.36, 0.42, 0.48]), perete: v('--sim-perete', [0.75, 0.6, 0.42]),
  };
}

export function Vedere3D({ doc, marime, zona, programOcolit, onInchide }: Props): ReactElement {
  const limba = useLimba();
  const canvas = useRef<HTMLCanvasElement>(null);
  const gpu = useRef<Gpu | null>(null);
  const [stareGpu, setStareGpu] = useState<StareGpu>('ok');
  const [stare, setStare] = useState<Stare>({ fel: 'calcul' });
  const [fin, setFin] = useState<Fin>({ fel: 'nimic' });
  // Ce arată vederea (ADR 0178): foaia, sau dopul cu numărul dat (de la 0); dopurile foii vin cu fiecare simulare.
  const [alegere, setAlegere] = useState<'foaie' | number>('foaie');
  const [dopuri, setDopuri] = useState<{ readonly lista: readonly DopSimulat[]; readonly motiv?: string }>({ lista: [] });
  // Elementele foii după id-ul lor în lume, ca titlul fiecărui dop să-și numească incrustația (ADR 0178, precizarea din
  // 21.11); doar cât foaia are dopuri.
  const lume = useMemo(() => (dopuri.lista.length > 0 ? new Map(elementeFoaie(doc, 0).map((e) => [e.idLume, e])) : null), [doc, dopuri.lista]);
  // „Împreună (secțiunea)” (ADR 0179): pe dopul ales; potrivirea lui, măsurată în workerul CAM.
  const [impreuna, setImpreuna] = useState(false);
  const [potrivire, setPotrivire] = useState<
    { readonly fel: 'nimic' | 'calcul' } | { readonly fel: 'gata'; readonly p: Potrivire } | { readonly fel: 'refuz'; readonly motiv: string }
  >({ fel: 'nimic' });
  const jobPotrivire = useRef<AbortController | null>(null);
  // Ce s-a simulat (documentul, programul, relieful plăcii și al ferestrei fine) și camera: ținute aici, nu în stare
  // (un cadru nou nu re-randează componenta).
  // `ocolit`: programul exportului ocolit simulat pe foaie (ADR 0395 §5); null: al documentului.
  const sim = useRef<{
    doc: Document | null; calc: Calcul | null; program: Extract<ProgramSimulare, { ok: true }> | null; placa: Relief | null; fin: Relief | null;
    ocolit: ProgramOcolit | null;
  }>({ doc: null, calc: null, program: null, placa: null, fin: null, ocolit: null });
  const cam = useRef<Camera | null>(null);
  const job = useRef<AbortController | null>(null);
  const jobFin = useRef<{ readonly ctl: AbortController; readonly f: Relief['fereastra'] } | null>(null);
  const cadru = useRef(0);
  const odihna = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const ultim = useRef({ marime, zona, onInchide, programOcolit });
  ultim.current = { marime, zona, onInchide, programOcolit };
  // Modelul reliefurilor (ADR 0310 §7): pe o foaie cu reliefuri, vederea pornește pe el; texturile, după piesă și nod.
  const reliefuri = useMemo(() => reliefuriModel(doc), [doc]);
  // Ce se încarcă (felia 20.1↑d-4): aceeași listă cât locurile, formele și scările rămân, ca o editare care nu atinge modelele
  // să nu reia (și să anuleze) încărcarea.
  const deIncarcatRef = useRef(reliefuri);
  if (!aceleasiModele(deIncarcatRef.current, reliefuri)) deIncarcatRef.current = reliefuri;
  const pentruIncarcare = deIncarcatRef.current;
  // Reîncercarea unui model căzut (felia 20.1↑d-4): un număr crescut doar la o schimbare a documentului, cu documentul ținut minte.
  const [reincercare, setReincercare] = useState(0);
  const incercatLa = useRef<Document | null>(null);
  /** Ultima cădere raportată a fiecărui loc (`raporteaza`). */
  const raportate = useRef(new Map<string, string>());
  // O încărcare în curs (felia 20.1↑d-4, a doua recenzie): reîncercarea nu o anulează, ci vine după ea.
  const incarcInCurs = useRef(false);
  const [vedere, setVedere] = useState<'model' | 'taiat'>(() => (reliefuri.length > 0 ? 'model' : 'taiat'));
  const [stareModel, setStareModel] = useState<StareModel>({ fel: 'calcul' });
  const modele = useRef(new Map<string, SlotModel>());
  const urcate = useRef(0);
  // Crește la orice schimbare a sloturilor, și la o cădere (care nu urcă nimic): cheia a ce se ține pe baza lor.
  const versiune = useRef(0);
  // Piesele foii simulate, ținute cât documentul și texturile rămân (cadrele rotirii nu le refac).
  const pieseTinute = useRef<{ readonly doc: Document; readonly versiune: number; readonly r: PiesaVazuta[] | null } | null>(null);
  // Harta analizei (ADR 0325 §6): aceeași vedere ca pe planșă, aleasă în panou.
  const analiza = useAnalizaRelief();
  // „Unde nu ajunge freza” (ADR 0393 §4): comutatorul ținut în browser, măștile după loc, starea numerelor.
  const inaccesibil = useInaccesibil();
  // „Cu placa / Doar piesa”, ținut în browser.
  const doar = useDoarPiesa();
  const masti = useRef(new Map<string, MascaModel>());
  const mastiSocotite = useRef(0);
  const [stareInacc, setStareInacc] = useState<StareInaccesibil>({ fel: 'nimic' });
  const acum = useRef({ vedere, reliefuri, doc, analiza, inaccesibil, doar, alegere });
  acum.current = { vedere, reliefuri, doc, analiza, inaccesibil, doar, alegere };

  const aspect = (): number => {
    const c = canvas.current;
    return c && c.clientHeight > 0 ? c.clientWidth / c.clientHeight : ultim.current.marime.latime / Math.max(1, ultim.current.marime.inaltime);
  };
  /** Zona liberă în coordonatele normalizate ale imaginii; centrul ei e centrul încadrării (o lentilă deplasată). */
  const zonaNdc = (): ZonaNdc => {
    const { marime: m, zona: z } = ultim.current;
    if (!(m.latime > 0 && m.inaltime > 0 && z.w > 0 && z.h > 0)) return { x0: -1, y0: -1, x1: 1, y1: 1 };
    return { x0: (z.x / m.latime) * 2 - 1, x1: ((z.x + z.w) / m.latime) * 2 - 1, y0: 1 - ((z.y + z.h) / m.inaltime) * 2, y1: 1 - (z.y / m.inaltime) * 2 };
  };
  const centru = (): { readonly x: number; readonly y: number } => {
    const z = zonaNdc();
    return { x: (z.x0 + z.x1) / 2, y: (z.y0 + z.y1) / 2 };
  };

  /** Placa de încadrat: a programului simulat (foaia sau dopul ales), iar în vederea modelului, foaia documentului. */
  const placaVazuta = (): { readonly latime: number; readonly inaltime: number; readonly grosime: number } | null => {
    if (acum.current.vedere === 'taiat') return sim.current.program?.foaie ?? null;
    return acum.current.doc.foi[0]?.stoc ?? null;
  };

  /**
   * Piesele foii simulate, văzute de sus (ADR 0350 §8, completarea din 26.12): un relief e chenarul lui, un model 3D masca lui,
   * la locul din documentul simulat. `null` cât masca vreunui model nu e încă gata (placa rămâne întreagă).
   */
  const pieseSimulate = (d: Document): PiesaVazuta[] | null => {
    const v = pieseTinute.current;
    if (v && v.doc === d && v.versiune === versiune.current) return v.r;
    const tine = (r: PiesaVazuta[] | null): PiesaVazuta[] | null => {
      pieseTinute.current = { doc: d, versiune: versiune.current, r };
      return r;
    };
    const lista = reliefuriModel(d);
    if (lista.length === 0) return tine(null);
    const r: PiesaVazuta[] = [];
    for (const x of lista) {
      if (x.fel === 'relief') {
        r.push({ matrice: x.matrice, latime: x.forma.nx * x.forma.celula, inaltime: x.forma.ny * x.forma.celula, masca: null });
        continue;
      }
      const sm = modele.current.get(x.slot);
      if (!sm || sm.forma !== x.forma || sm.s !== x.s) return tine(null);
      // Fără rețea sau cu câmpul căzut, piesa e tot chenarul ei (felia 20.1↑l-2), cu o notă în stare.
      const cum = deAratat(sm);
      if (cum === 'chenar') {
        r.push({ matrice: x.matrice, latime: x.forma.marime[0], inaltime: x.forma.marime[1], masca: null });
        continue;
      }
      if (cum === 'asteapta' || !sm.masca) return tine(null);
      r.push({
        matrice: x.matrice, latime: sm.nx * sm.celula, inaltime: sm.ny * sm.celula,
        masca: { w: sm.w, h: sm.h, pas: sm.k * sm.celula, m: sm.masca },
      });
    }
    return tine(r);
  };

  const deseneaza = (): void => {
    const g = gpu.current, c = canvas.current, s = sim.current, model = acum.current.vedere === 'model';
    if (!g || !c || g.gl.isContextLost()) return;
    // Nimic de desenat încă (ori alta nu se poate simula): pânza rămâne goală, nu cu ultimul cadru al altei vederi.
    if (!model && (!s.placa || !g.placa)) {
      const f = culori().fundal;
      g.gl.clearColor(f[0], f[1], f[2], 1);
      g.gl.clear(g.gl.COLOR_BUFFER_BIT);
      c.dataset.doar = 'nu';
      c.dataset.pereti = '0';
      return;
    }
    const foaie = placaVazuta();
    if (model && foaie && !cam.current) cam.current = incadreaza(foaie, aspect(), zonaNdc());
    const k = cam.current;
    if (!k || !foaie) return;
    const { gl, u } = g;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(c.clientWidth * dpr)), h = Math.max(1, Math.round(c.clientHeight * dpr));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const col = culori();
    gl.viewport(0, 0, w, h);
    gl.clearColor(col.fundal[0], col.fundal[1], col.fundal[2], 1);
    gl.enable(gl.DEPTH_TEST);
    gl.clearStencil(0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    gl.useProgram(g.prog);
    gl.bindVertexArray(g.vao);
    const m = matrici(k, w / h, centru());
    const sus = model ? 0 : (s.placa?.sus ?? 0), fund = model ? -foaie.grosime : (s.placa?.fund ?? 0);
    gl.uniformMatrix4fv(u.pv, false, Float32Array.from(m.pv));
    gl.uniform3f(u.ochi, m.ochi.x, m.ochi.y, m.ochi.z);
    gl.uniform1f(u.sus, sus);
    gl.uniform1f(u.fund, fund);
    gl.uniform3fv(u.lemn, col.lemn);
    gl.uniform3fv(u.taiat, col.taiat);
    gl.uniform3fv(u.prin, col.prin);
    gl.uniform3fv(u.perete, col.perete);
    gl.uniform4f(u.gaura, 1, 1, 0, 0);
    gl.uniform1i(u.harta, 0);
    gl.uniform3fv(u.pi, OPRIRI_INALTIMI.flat());
    gl.uniform3fv(u.pp, OPRIRI_PANTE.flat());
    gl.uniform3fv(u.peste, CULOARE_PESTE);
    gl.uniform3fv(u.cascuns, CULOARE_ASCUNS);
    gl.uniform3fv(u.cnejud, CULOARE_NEJUDECAT);
    gl.uniform1i(u.inacc, 0);
    gl.uniform1i(u.masca, 1);
    gl.uniform1i(u.doar, 0);
    gl.uniform1i(u.forma, 2);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, g.plan);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, g.plan);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(u.z, 0);
    /**
     * O grilă de înălțimi: `n` celule (pixeli), în dreptunghiul `cutie` al sistemului `mt`, cu pasul `pas`; Z-ul e valoarea plus
     * `dz` (cel puțin fundul), pereții coboară până la `baza`. `exact`: modelul reliefului (ADR 0310 §4); altfel simularea.
     */
    const grila = (tx: WebGLTexture, n: readonly [number, number], cutie: readonly [number, number, number, number], pas: number,
      o: {
        readonly mt?: Matrice; readonly dz?: number; readonly baza?: number; readonly exact?: boolean; readonly suprafata?: boolean; readonly pereti?: boolean;
        /** Masca piesei pe texelii grilei („Doar piesa”). */
        readonly masca?: WebGLTexture | null;
      }): void => {
      const e = o.exact === true ? 1 : 0, vx = n[0] + 2 * e, vy = n[1] + 2 * e;
      gl.bindTexture(gl.TEXTURE_2D, tx);
      gl.uniform2i(u.n, n[0], n[1]);
      gl.uniform4f(u.cutie, cutie[0], cutie[1], cutie[2], cutie[3]);
      gl.uniform2f(u.pas, e === 1 && n[0] === 1 ? cutie[2] - cutie[0] : pas, e === 1 && n[1] === 1 ? cutie[3] - cutie[1] : pas);
      gl.uniformMatrix3fv(u.m, false, mat3(o.mt ?? IDENTITATE));
      gl.uniform1f(u.dz, o.dz ?? 0);
      gl.uniform1f(u.baza, o.baza ?? fund);
      gl.uniform1i(u.exact, e);
      gl.uniform1i(u.mod, 0);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, o.masca ?? g.plan);
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(u.doar, o.masca ? 1 : 0);
      if (o.suprafata !== false && vx >= 2 && vy >= 2) gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 2 * vx, vy - 1);
      if (o.pereti !== true) return;
      for (let p = 1; p <= 4; p++) {
        gl.uniform1i(u.mod, p);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 2 * (p <= 2 ? vx : vy));
      }
    };
    /** Pereții de la marginea piesei (vârfuri în coordonatele `mt`). */
    const margine = (p: Pereti, mt: Matrice): void => {
      if (p.n === 0) return;
      gl.bindVertexArray(p.vao);
      gl.uniformMatrix3fv(u.m, false, mat3(mt));
      gl.uniform1i(u.doar, 0);
      gl.uniform1i(u.mod, 5);
      gl.drawArrays(gl.TRIANGLES, 0, p.n);
      gl.bindVertexArray(g.vao);
    };
    /** Pereții ținuți sub `loc` cu cheia `cheie`, sau făcuți acum (`fa`). */
    const peretiTinuti = (loc: string | Relief, cheie: readonly unknown[], fa: () => { readonly t: Float32Array; readonly tex: WebGLTexture | null }): Pereti | null => {
      const v = g.pereti.get(loc);
      if (v && aceeasiCheie(v.cheie, cheie)) return v;
      if (v) { stergePereti(gl, v); g.pereti.delete(loc); }
      const x = fa(), p = urcaPereti(gl, cheie, x.t, x.tex);
      gl.bindVertexArray(g.vao);
      if (p) g.pereti.set(loc, p);
      else if (x.tex) gl.deleteTexture(x.tex);
      return p;
    };
    /** Câte vârfuri de perete s-au desenat (pentru probe). */
    let varfuriPereti = 0;
    // „Doar piesa” se aplică doar pe o foaie cu reliefuri sau modele; pe „Tăiat”, pe foaie (un dop e deja piesa lui).
    let cuDoar = false;
    if (model) {
      // Modelul (ADR 0310 §7): întâi chenarele reliefurilor, doar în stencil; fața plăcii se desenează doar în afara lor, ca
      // golul fiecărui relief să se vadă; apoi pereții plăcii și reliefurile, cu pereții golului de la față la margine.
      const plan = g.plan, lista = acum.current.reliefuri.flatMap((r) => {
        const sm = modele.current.get(r.slot);
        return sm && !sm.lipsa && sm.w > 0 && sm.tex ? [{ r, sm }] : [];
      });
      if (!plan) return;
      // „Doar piesa”: nici fața plăcii, nici pereții ei sau ai golurilor; doar reliefurile și modelele, tăiate la mască.
      // Cât un relief sau un model încă se încarcă (ori își face masca), placa rămâne întreagă.
      cuDoar = acum.current.doar && acum.current.reliefuri.length > 0 && acum.current.reliefuri.every((r) => {
        const sm = modele.current.get(r.slot);
        return !!sm && (r.fel === 'relief' || deAratat(sm) !== 'asteapta');
      });
      if (!cuDoar) {
        gl.enable(gl.STENCIL_TEST);
        gl.stencilFunc(gl.ALWAYS, 1, 0xff);
        gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
        gl.colorMask(false, false, false, false);
        gl.depthMask(false);
        for (const { r, sm } of lista) grila(plan, [1, 1], [0, 0, sm.nx * sm.celula, sm.ny * sm.celula], 0, { mt: r.matrice, exact: true });
        gl.colorMask(true, true, true, true);
        gl.depthMask(true);
        gl.stencilFunc(gl.EQUAL, 0, 0xff);
        gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
        grila(plan, [1, 1], [0, 0, foaie.latime, foaie.inaltime], 0, { exact: true });
        gl.disable(gl.STENCIL_TEST);
        grila(plan, [1, 1], [0, 0, foaie.latime, foaie.inaltime], 0, { exact: true, suprafata: false, pereti: true });
      }
      const an = acum.current.analiza;
      let cuMasca = 0;
      for (const { r, sm } of lista) {
        const dz = sus - sm.varf;
        // Analiza (ADR 0325 §6): Z-ul de jos al modelului desenat (cea mai joasă dală) până la vârf; pragul, al reliefului.
        let jos = sm.varf;
        for (const x of sm.min) if (x < jos) jos = x;
        const prag = pragRelief(an, r);
        gl.uniform1i(u.harta, HARTA_SHADER[an.harta]);
        gl.uniform1f(u.zjos, jos + dz);
        gl.uniform1f(u.zsus, sus);
        gl.uniform1f(u.cosprag, prag === null ? -1 : Math.cos((prag * Math.PI) / 180));
        // Masca zonelor inaccesibile (ADR 0393 §4): pe un model 3D sau pe un relief (felia 21.B↑d), cu aceeași formă și aceeași
        // textură ca a lui.
        const x = acum.current.inaccesibil ? masti.current.get(r.slot) : undefined;
        const mx = x && x.tex && x.forma === r.forma && x.k === sm.k && x.w === sm.w && x.h === sm.h ? x.tex : null;
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, mx ?? plan);
        gl.activeTexture(gl.TEXTURE0);
        gl.uniform1i(u.inacc, mx ? 1 : 0);
        if (mx) cuMasca++;
        grila(sm.tex!, [sm.w, sm.h], [0, 0, sm.nx * sm.celula, sm.ny * sm.celula], sm.k * sm.celula,
          { mt: r.matrice, dz, baza: sus, exact: true, pereti: !cuDoar, masca: cuDoar ? sm.texM : null });
        if (!cuDoar) continue;
        // Baza e zero-ul piesei (al modelului 3D sau planul zero al reliefului), sau cea mai joasă valoare dacă e sub el: un
        // relief cu bază ori un model cu amprenta plină au toată suprafața deasupra lui.
        const p = peretiTinuti(r.slot, [sm, versiune.current, sm.w, sm.h, fund], () => ({
          t: peretiPiesa({
            w: sm.w, h: sm.h, x0: 0, y0: 0, x1: sm.nx * sm.celula, y1: sm.ny * sm.celula, pas: sm.k * sm.celula, z: sm.z, m: sm.masca, dz,
            fund, baza: Math.max(fund, Math.min(jos, 0) + dz),
          }),
          tex: null,
        }));
        if (p) { margine(p, r.matrice); varfuriPereti += p.n; }
      }
      gl.uniform1i(u.harta, 0);
      gl.uniform1i(u.inacc, 0);
      // Un element fără înălțimi (căzut, ori cu straturile sau rețeaua lipsă) ar dispărea cu placa: pe „Doar piesa”
      // rămâne chenarul lui, la fața plăcii, ca pe „Tăiat”.
      if (cuDoar) {
        for (const r of acum.current.reliefuri) {
          if (lista.some((x) => x.r === r)) continue;
          const [l, h] = r.fel === 'relief' ? [r.forma.nx * r.forma.celula, r.forma.ny * r.forma.celula] : r.forma.marime;
          grila(plan, [1, 1], [0, 0, l, h], 0, { mt: r.matrice, exact: true });
        }
      }
      c.dataset.harta = an.harta;
      c.dataset.inaccesibil = String(cuMasca);
      c.dataset.prag = JSON.stringify(lista.map(({ r }) => pragRelief(an, r)));
      c.dataset.modelDale = String(urcate.current);
      c.dataset.modelK = String(Math.max(0, ...lista.map((x) => x.sm.k)));
    } else if (s.placa && g.placa) {
      const simulat = s.doc;
      const piese = acum.current.doar && acum.current.alegere === 'foaie' && simulat ? pieseSimulate(simulat) : null;
      cuDoar = piese !== null;
      const relief = (tx: WebGLTexture, r: Relief, gaura: Relief['fereastra'] | null, pereti: boolean): void => {
        const f = r.fereastra;
        if (gaura) gl.uniform4f(u.gaura, gaura.x0, gaura.y0, gaura.x0 + gaura.latime, gaura.y0 + gaura.inaltime);
        else gl.uniform4f(u.gaura, 1, 1, 0, 0);
        const pas = r.bloc * f.celula;
        const p = piese ? peretiTinuti(r, [simulat, versiune.current, fund], () => {
          const m = mascaGrila(piese, { x0: f.x0, y0: f.y0, pas, w: r.latime, h: r.inaltime });
          return {
            t: peretiPiesa({
              w: r.latime, h: r.inaltime, x0: f.x0, y0: f.y0, x1: f.x0 + f.latime, y1: f.y0 + f.inaltime, pas, z: r.z, m, dz: 0, fund, baza: fund,
            }),
            tex: texturaMasca(g, r.latime, r.inaltime, m),
          };
        }) : null;
        grila(tx, [r.latime, r.inaltime], [f.x0, f.y0, f.x0 + f.latime, f.y0 + f.inaltime], pas, { pereti: pereti && !p, masca: p?.tex ?? null });
        if (p) { margine(p, IDENTITATE); varfuriPereti += p.n; }
      };
      const fine = s.fin && g.fin ? s.fin : null;
      relief(g.placa, s.placa, fine?.fereastra ?? null, true);
      if (fine && g.fin) relief(g.fin, fine, null, false);
      // Pereții reliefurilor simulate plecate (o altă simulare, o altă fereastră fină).
      for (const [k, v] of g.pereti) {
        if (typeof k === 'string' || k === s.placa || k === fine) continue;
        stergePereti(gl, v);
        g.pereti.delete(k);
      }
    }
    gl.bindVertexArray(null);
    c.dataset.doar = cuDoar ? 'da' : 'nu';
    c.dataset.pereti = String(varfuriPereti);
    c.dataset.mastiPiesa = String([...modele.current.values()].filter((x) => x.masca !== null).length);
    // Pentru probe: matricea cadrului (un punct al lumii → pixelul lui) și câte cadre s-au desenat.
    c.dataset.pv = Array.from(m.pv).join(',');
    c.dataset.cadre = String(Number(c.dataset.cadre ?? 0) + 1);
    c.dataset.distanta = String(Math.round(k.distanta * 1000) / 1000);
    c.dataset.tinta = `${Math.round(k.tinta.x * 1000) / 1000},${Math.round(k.tinta.y * 1000) / 1000}`;
  };
  const cere = (): void => {
    cancelAnimationFrame(cadru.current);
    cadru.current = requestAnimationFrame(deseneaza);
  };

  /** Fereastra fină (ADR 0057 §4): judecată după ce camera se odihnește; una singură, cea nouă o anulează pe cea veche. */
  const judecaFin = (): void => {
    const s = sim.current, k = cam.current;
    if (acum.current.vedere !== 'taiat' || !s.calc || !s.program || !s.placa || !k) return;
    const a = aspect(), foaie = s.program.foaie;
    const f = fereastraFina(k, a, foaie, s.placa.fereastra.celula);
    if (!f) return;
    if (s.fin && cuprinde(s.fin.fereastra, k, a, foaie)) return;
    if (jobFin.current && cuprinde(jobFin.current.f, k, a, foaie)) return;
    jobFin.current?.ctl.abort();
    const ctl = new AbortController();
    jobFin.current = { ctl, f };
    setFin({ fel: 'calcul' });
    void s.calc.simuleazaRelief(s.program, f, ctl.signal).then((r) => {
      if (jobFin.current?.ctl !== ctl) return;
      jobFin.current = null;
      if (!r.ok) {
        if (r.anulata) return;
        if (r.eroare) reportError(new Error(`vederea 3D, fereastra fină: ${r.motiv}`));
        setFin({ fel: 'refuz', motiv: r.motiv });
        return;
      }
      const g = gpu.current;
      if (g) {
        if (g.fin) g.gl.deleteTexture(g.fin);
        g.fin = textura(g, r.latime, r.inaltime, r.z);
      }
      s.fin = r;
      setFin({ fel: 'gata', latime: r.fereastra.latime, inaltime: r.fereastra.inaltime });
      cere();
    });
  };
  const odihneste = (): void => {
    clearTimeout(odihna.current);
    odihna.current = setTimeout(judecaFin, ODIHNA_FIN);
  };
  const schimbaCamera = (k: Camera): void => {
    cam.current = k;
    cere();
    odihneste();
  };

  /**
   * Simularea documentului de acum: CAM-ul în workerul lui (ADR 0109), apoi bazinul. O simulare nouă, un document schimbat
   * sau vederea închisă le anulează pe amândouă (`ctl`). `ce`: foaia, sau dopul cu numărul dat (ADR 0178).
   */
  const simuleaza = (ce: 'foaie' | number = alegere): void => {
    job.current?.abort();
    jobFin.current?.ctl.abort();
    jobFin.current = null;
    const ctl = new AbortController();
    job.current = ctl;
    const d = doc, s = sim.current;
    // Pe foaie, după un export ocolit al documentului de acum, se simulează programul scris (ADR 0395 §5); un dop, ca înainte.
    const ocolit = ce === 'foaie' ? programOcolit ?? null : null;
    s.doc = d;
    s.ocolit = ocolit;
    setStare({ fel: 'calcul' });
    setFin({ fel: 'nimic' });
    import('../ui/actiuniExportCalcul.ts').then((calc) => {
      if (ctl.signal.aborted) return;
      const cuProgram = (p0: ProgramSimulare): void => {
        if (ctl.signal.aborted) return;
        const p: ProgramSimulare = ocolit && p0.ok ? { ...p0, foaie: ocolit.foaie, date: ocolit.date } : p0;
        if (!p.ok) {
          setStare({ fel: 'refuz', motiv: p.motiv });
          return;
        }
        setDopuri({ lista: p.dopuri, ...(p.motivDopuri !== undefined ? { motiv: p.motivDopuri } : {}) });
        const fereastra = calc.fereastraFoii(p.foaie);
        setStare({ fel: 'simulare', celula: fereastra.celula });
        void calc.simuleazaRelief(p, fereastra, ctl.signal).then((r) => {
          if (ctl.signal.aborted) return;
          if (!r.ok) {
            if (r.anulata) return;
            if (r.eroare) reportError(new Error(`vederea 3D: ${r.motiv}`));
            setStare(r.eroare ? { fel: 'eroare', motiv: r.motiv } : { fel: 'refuz', motiv: r.motiv });
            return;
          }
          const g = gpu.current;
          if (g && (r.latime > g.maxim || r.inaltime > g.maxim)) {
            setStareGpu('prea-mare');
            return;
          }
          Object.assign(s, { calc, program: p, placa: r, fin: null });
          if (g) {
            for (const tx of [g.placa, g.fin]) if (tx) g.gl.deleteTexture(tx);
            g.placa = textura(g, r.latime, r.inaltime, r.z);
            g.fin = null;
          }
          // Camera rămâne cum a lăsat-o omul la o simulare din nou; prima oară, încadrează placa.
          if (!cam.current) cam.current = incadreaza(p.foaie, aspect(), zonaNdc());
          setStare({ fel: 'gata' });
          cere();
          odihneste();
        });
      };
      calc.programSimulare(d, ctl.signal, ce === 'foaie' ? undefined : ce).then(cuProgram, (e: unknown) => {
        if (ctl.signal.aborted || e instanceof calc.CalculAnulat) return;
        // Un worker căzut e o defecțiune (jurnalul, ca la simulare); o excepție a CAM-ului rămâne motivul, ca până acum.
        if (e instanceof calc.LucratorCazut) {
          reportError(new Error(`vederea 3D: ${e.message}`));
          setStare({ fel: 'eroare', motiv: e.message });
          return;
        }
        cuProgram({ ok: false, motiv: e instanceof Error ? e.message : String(e) });
      });
    }, (e: unknown) => {
      if (!ctl.signal.aborted) setStare({ fel: 'eroare', motiv: e instanceof Error ? e.message : String(e) });
    });
  };

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const porneste = (): boolean => {
      // Stencilul: golurile reliefurilor din fața plăcii, în vederea modelului.
      const gl = c.getContext('webgl2', { alpha: false, antialias: true, depth: true, stencil: true, preserveDrawingBuffer: true });
      const g = gl ? compileaza(gl) : null;
      gpu.current = g;
      if (!g) {
        setStareGpu('fara-webgl');
        return false;
      }
      const s = sim.current;
      if (s.placa) g.placa = textura(g, s.placa.latime, s.placa.inaltime, s.placa.z);
      if (s.fin) g.fin = textura(g, s.fin.latime, s.fin.inaltime, s.fin.z);
      for (const m of modele.current.values()) {
        if (m.lipsa || m.w === 0) continue;
        m.tex = textura(g, m.w, m.h, m.z);
        if (m.masca) m.texM = texturaMasca(g, m.w, m.h, m.masca);
      }
      for (const x of masti.current.values()) x.tex = textura(g, x.w, x.h, x.m);
      setStareGpu('ok');
      cere();
      return true;
    };
    let asteapta: ReturnType<typeof setTimeout> | undefined;
    const pierdut = (e: Event): void => {
      e.preventDefault();
      gpu.current = null;
      setStareGpu('context-pierdut');
      clearTimeout(asteapta);
      asteapta = setTimeout(() => { if (!gpu.current) setStareGpu('fara-webgl'); }, ASTEPTARE_REFACERE);
    };
    const refacut = (): void => {
      clearTimeout(asteapta);
      porneste();
    };
    c.addEventListener('webglcontextlost', pierdut);
    c.addEventListener('webglcontextrestored', refacut);
    // Fără WebGL2 nu se simulează nimic: n-ar avea unde să se vadă. Pe o foaie cu reliefuri, vederea pornește pe model:
    // simularea așteaptă „Tăiat”.
    if (porneste() && acum.current.vedere === 'taiat') simuleaza();
    // Rotița: nepasivă, ca pagina să nu se deruleze; apropie spre punctul de sub cursor.
    const roata = (e: WheelEvent): void => {
      e.preventDefault();
      e.stopPropagation();
      const k = cam.current;
      if (!k) return;
      schimbaCamera(apropie(k, subCursorEv(e, k), Math.exp(e.deltaY * 0.0015)));
    };
    c.addEventListener('wheel', roata, { passive: false });
    c.focus({ preventScroll: true });
    const tema = new MutationObserver(cere);
    tema.observe(document.documentElement, { attributes: true, attributeFilter: ['data-tema'] });
    const sistem = window.matchMedia('(prefers-color-scheme: dark)');
    sistem.addEventListener('change', cere);
    return () => {
      clearTimeout(asteapta);
      clearTimeout(odihna.current);
      cancelAnimationFrame(cadru.current);
      job.current?.abort();
      jobFin.current?.ctl.abort();
      jobPotrivire.current?.abort();
      tema.disconnect();
      sistem.removeEventListener('change', cere);
      c.removeEventListener('webglcontextlost', pierdut);
      c.removeEventListener('webglcontextrestored', refacut);
      c.removeEventListener('wheel', roata);
      const g = gpu.current;
      const texturi = [
        g?.placa, g?.fin, g?.plan, ...[...modele.current.values()].flatMap((m) => [m.tex, m.texM]), ...[...masti.current.values()].map((x) => x.tex),
      ];
      if (g) for (const tx of texturi) if (tx) g.gl.deleteTexture(tx);
      if (g) for (const p of g.pereti.values()) stergePereti(g.gl, p);
      gpu.current = null;
    };
    // Vederea se montează o dată pe deschidere; documentul de după se simulează doar la cererea omului („din nou”).
  }, []);

  useEffect(cere, [marime.latime, marime.inaltime, zona.x, zona.y, zona.w, zona.h]);

  /**
   * Modelul reliefurilor foii (ADR 0310 §7), cât e arătat: un relief nou sau schimbat se încarcă, doar cu dalele lui cu altă
   * cheie; unul plecat de pe foaie își lasă textura. O mutare sau o rotire nu încarcă nimic (aceeași formă): doar desenează.
   * „Doar piesa” le cere și pe „Tăiat” (masca modelelor vine din câmp).
   */
  // O încărcare pornită merge până la capăt: nici „Tăiat”, nici „Cu placa” alese între timp n-o anulează.
  const seIncarca = vedere === 'model' || doar || incarcInCurs.current;
  // Masca făcută după încărcare („Doar piesa” ales apoi): oprită doar la închiderea vederii, nu de o altă alegere. Ținută
  // după slot, nu după loc: un slot nou al aceluiași loc își cere masca, chiar cât o cerere veche e încă în lucru.
  const mastiInCurs = useRef(new WeakSet<SlotModel>());
  const mastiAnulare = useRef<AbortController | null>(null);
  // Controlerul se face în efect, nu la prima randare: sub `StrictMode` (dezvoltare) curățarea rulează și la montare.
  useEffect(() => {
    const c = new AbortController();
    mastiAnulare.current = c;
    return () => { c.abort(); };
  }, []);

  /** Starea modelelor, din sloturile de acum. */
  const stareDin = (): StareModel => {
    // Un relief vechi păstrat după o formă nouă căzută n-are `motiv` în slot: eroarea lui e în cădere.
    const toate = [...modele.current.values()], motiv = toate.map((m) => m.motiv ?? m.esuat?.motiv).find((x) => x !== undefined);
    return motiv !== undefined ? { fel: 'eroare', motiv } : { fel: toate.some((m) => m.lipsa) ? 'lipsa' : 'gata' };
  };
  useEffect(() => {
    if (!seIncarca) return undefined;
    const ms = modele.current, forme = new Map<string, ReliefModel>();
    for (const r of pentruIncarcare) if (!forme.has(r.slot)) forme.set(r.slot, r);
    for (const [k, m] of ms) {
      if (forme.has(k)) continue;
      if (m.tex) gpu.current?.gl.deleteTexture(m.tex);
      if (m.texM) gpu.current?.gl.deleteTexture(m.texM);
      const g = gpu.current, p = g?.pereti.get(k);
      if (g && p) {
        stergePereti(g.gl, p);
        g.pereti.delete(k);
      }
      ms.delete(k);
      raportate.current.delete(k);
      versiune.current += 1;
    }
    // Forma de acum e chiar cea încărcată (o anulare după o formă nouă căzută): căderea aceea nu mai are obiect.
    for (const [k, r] of forme) {
      const m = ms.get(k);
      if (m?.esuat && m.forma === r.forma && m.esuat.forma !== r.forma) {
        m.esuat = undefined;
        raportate.current.delete(k);
      }
    }
    const alese = new Set(deIncarcat(forme, ms, acum.current.doc)), deFacut = [...forme].filter(([k]) => alese.has(k));
    if (deFacut.length === 0) {
      setStareModel(stareDin());
      cere();
      return undefined;
    }
    const ctl = new AbortController();
    incercatLa.current = acum.current.doc;
    incarcInCurs.current = true;
    setStareModel({ fel: 'calcul' });
    void (async () => {
      // Eroarea unui element îi rămâne lui (felia 20.1↑l-3): celelalte se încarcă mai departe.
      let cazut: string | undefined;
      for (const [k, x] of deFacut) {
        try {
          if (x.fel === 'model') {
            const c = await campModelVedere(x.forma, ctl.signal);
            if (ctl.signal.aborted) return;
            aplicaCampModel(k, x.forma, x.s, c);
            if (c === null || 'motivCamp' in c) insemneazaCazut(k, x.forma);
            continue;
          }
          const f = x.forma, v = ms.get(k);
          const vechi = v && !v.lipsa && v.forma.tip === 'relief' && v.nx === f.nx && v.ny === f.ny ? v : null;
          const r = await incarcaModel(f, vechi, gpu.current?.maxim || 4096, STOCARE, ctl.signal);
          if (ctl.signal.aborted) return;
          aplicaModel(k, f, r, vechi);
        } catch (e: unknown) {
          if (ctl.signal.aborted || e instanceof ReliefAnulat || e instanceof ModelAnulat) return;
          cazut = e instanceof Error ? e.message : String(e);
          raporteaza(k, 'modelul', cazut);
          // Elementul căzut capătă un slot căzut: „Doar piesa” îi arată chenarul, nu-l mai așteaptă. Un relief ținut de
          // dinainte rămâne (imaginea veche e mai bună decât nimic).
          if (x.fel === 'model') aplicaCampModel(k, x.forma, x.s, { motivCamp: cazut });
          else if (!ms.has(k)) reliefCazut(k, x.forma, cazut);
          insemneazaCazut(k, x.forma, cazut);
        }
      }
      incarcInCurs.current = false;
      setStareModel(cazut !== undefined ? { fel: 'eroare', motiv: cazut } : stareDin());
      cere();
      // Documentul s-a schimbat cât s-a încărcat: un model căzut se încearcă acum, o dată (doar el; ceilalți sunt la zi).
      if (acum.current.doc !== incercatLa.current && areCazut()) {
        incercatLa.current = acum.current.doc;
        setReincercare((n) => n + 1);
      }
    })();
    return () => { ctl.abort(); incarcInCurs.current = false; };
  }, [seIncarca, pentruIncarcare, reincercare]);

  // „Doar piesa” ales după încărcare (felia 20.1↑l-3): măștile lipsă se fac din câmpul ținut, fără să reia încărcarea; cât
  // o încărcare e în curs, o face ea la capăt (`aplicaCampModel`). O schimbare a comutatorului nu anulează nimic.
  useEffect(() => {
    const semnal = mastiAnulare.current?.signal;
    if (!doar || incarcInCurs.current || !semnal) return;
    for (const [k, m] of modele.current) {
      const f = m.forma;
      if (f.tip !== 'model' || mastiInCurs.current.has(m) || !lipsesteMasca(m, true)) continue;
      mastiInCurs.current.add(m);
      void campModelVedere(f, semnal).then((c) => {
        if (semnal.aborted || modele.current.get(k) !== m) return;
        if (c === null || 'motivCamp' in c) {
          aplicaCampModel(k, f, m.s, c);
          insemneazaCazut(k, f);
        } else {
          const g = gpu.current;
          m.masca = mascaCamp(c.camp, f.felie, m.k).m;
          m.texM = g ? texturaMasca(g, m.w, m.h, m.masca) : null;
          versiune.current += 1;
        }
        setStareModel(stareDin());
        cere();
      }, (e: unknown) => {
        if (semnal.aborted || e instanceof ModelAnulat || modele.current.get(k) !== m) return;
        const motiv = e instanceof Error ? e.message : String(e);
        raporteaza(k, 'masca', motiv);
        aplicaCampModel(k, f, m.s, { motivCamp: motiv });
        insemneazaCazut(k, f);
        setStareModel(stareDin());
        cere();
      }).finally(() => { mastiInCurs.current.delete(m); });
    }
  }, [doar, stareModel]);

  // Un model căzut (rețeaua lipsă sau un motiv) se încearcă din nou o singură dată pe schimbare reală a documentului (o rețea
  // adusă între timp), ca în CAM: documentul încercat ultima dată e ținut minte, deci o încărcare căzută nu se reia singură.
  // Cât o încărcare e în curs, o editare care nu atinge modelele n-o anulează: reîncercarea vine la capătul ei (mai sus).
  useEffect(() => {
    if (!seIncarca || doc === incercatLa.current || incarcInCurs.current) return;
    incercatLa.current = doc;
    if (areCazut()) setReincercare((n) => n + 1);
  }, [doc, seIncarca]);

  /** O cădere pe foaie (un model fără rețea sau cu motiv, un relief care n-a putut fi citit), de încercat din nou. */
  function areCazut(): boolean {
    return [...modele.current.values()].some((m) => m.esuat !== undefined);
  }

  /** Căderea, ținută pe documentul încercării: o comutare a vederii nu o reia (felia 20.1↑l-5). */
  function insemneazaCazut(slot: string, forma: FormaRelief | FormaModel, motiv?: string): void {
    const m = modele.current.get(slot);
    if (m) m.esuat = { forma, la: incercatLa.current, motiv };
  }

  /**
   * Căderea unui element în jurnalul erorilor, o dată pe element și motiv: altfel fiecare editare care îl reîncearcă ar adăuga
   * o intrare și ar împinge afară celelalte erori (felia 20.1↑l-6). O încărcare reușită o face iar nouă.
   */
  function raporteaza(slot: string, ce: 'modelul' | 'masca', motiv: string): void {
    const cheie = `${ce}: ${motiv}`;
    if (raportate.current.get(slot) === cheie) return;
    raportate.current.set(slot, cheie);
    reportError(new Error(`vederea 3D, ${cheie}`));
  }

  /** Un model încărcat, pus în textura lui: refăcută întreagă (alt factor, altă grilă, prima dată) sau doar dalele lui noi. */
  function aplicaModel(slot: string, f: FormaRelief, r: ModelIncarcat | 'lipsa', vechi: SlotModel | null): void {
    const g = gpu.current, ms = modele.current, v = ms.get(slot);
    if (r === 'lipsa') {
      if (v?.tex) g?.gl.deleteTexture(v.tex);
      const gol = new Float32Array(0);
      ms.set(slot, {
        forma: f, nx: f.nx, ny: f.ny, celula: f.celula, s: 1, lipsa: true, k: 1, chei: [], w: 0, h: 0, tx: 0, z: gol, min: gol, max: gol,
        varf: 0, adanc: 0, tex: null, masca: null, texM: null,
      });
      versiune.current += 1;
      return;
    }
    let m = vechi;
    if (r.tot || !m) {
      if (v?.tex) g?.gl.deleteTexture(v.tex);
      const w = Math.ceil(f.nx / r.k), h = Math.ceil(f.ny / r.k), tx = Math.ceil(f.nx / 256);
      m = {
        forma: f, nx: f.nx, ny: f.ny, celula: f.celula, s: 1, lipsa: false, k: r.k, chei: r.chei, w, h, tx, z: new Float32Array(w * h),
        min: new Float32Array(r.chei.length),
        max: new Float32Array(r.chei.length), varf: 0, adanc: 0, tex: null, masca: null, texM: null,
      };
      m.tex = g ? textura(g, w, h, null) : null;
    }
    for (const d of r.dale) punDala(g, m, d);
    urcate.current += r.dale.length;
    m.forma = f;
    m.esuat = undefined;
    raportate.current.delete(slot);
    m.chei = r.chei;
    m.varf = m.max.reduce((a, b) => Math.max(a, b), -Infinity);
    m.adanc = m.varf - m.min.reduce((a, b) => Math.min(a, b), Infinity);
    ms.set(slot, m);
    versiune.current += 1;
  }

  /** Slotul unui relief a cărui încărcare a căzut: fără textură; grila 0, ca o încărcare următoare să-l facă din nou tot. */
  function reliefCazut(slot: string, f: FormaRelief, motiv: string): void {
    const gol = new Float32Array(0);
    modele.current.set(slot, {
      forma: f, nx: 0, ny: 0, celula: f.celula, s: 1, lipsa: false, motiv, k: 1, chei: [], w: 0, h: 0, tx: 0, z: gol, min: gol, max: gol,
      varf: 0, adanc: 0, tex: null, masca: null, texM: null,
    });
    versiune.current += 1;
  }

  /**
   * Câmpul unui model 3D (felia 20.1↑d-3), pus în textura lui, întreagă: rețeaua lipsă din browser („lipsa”), motivul unui câmp
   * care n-a ieșit, ori textura (cu maximul blocului, dacă e redusă). Toată textura e o singură „dală”, pentru numărătoare.
   */
  function aplicaCampModel(slot: string, f: FormaModel, s: number, c: Awaited<ReturnType<typeof campModelVedere>>): void {
    const g = gpu.current, ms = modele.current, v = ms.get(slot);
    if (v?.tex) g?.gl.deleteTexture(v.tex);
    if (v?.texM) g?.gl.deleteTexture(v.texM);
    const gol = new Float32Array(0);
    if (c === null || 'motivCamp' in c) {
      ms.set(slot, {
        forma: f, nx: 0, ny: 0, celula: f.celula, s, lipsa: c === null,
        ...(c === null ? {} : { motiv: t('editare.3d.model.motiv-fisier', { fisier: f.fisier, motiv: c.motivCamp }) }),
        k: 1, chei: [], w: 0, h: 0, tx: 0, z: gol, min: gol, max: gol, varf: 0, adanc: 0, tex: null, masca: null, texM: null,
      });
      versiune.current += 1;
      return;
    }
    // O felie (ADR 0394 §4, felia 21.C↑c-3): textura ferestrei ei z′, ca grila pe care o taie CAM-ul.
    const x = texturaCampModel(campFelie(c.camp, f.felie), s, g?.maxim || 4096);
    // Masca din câmpul întreg (fără felie, NaN = fără rețea): textura ferestrei unei felii nu mai deosebește golul.
    const masca = acum.current.doar ? mascaCamp(c.camp, f.felie, x.k).m : null;
    ms.set(slot, {
      forma: f, nx: c.camp.nx, ny: c.camp.ny, celula: f.celula, s, lipsa: false, k: x.k, chei: ['camp'], w: x.w, h: x.h, tx: 1, z: x.z,
      min: Float32Array.of(x.jos), max: Float32Array.of(x.varf), varf: x.varf, adanc: x.varf - x.jos,
      tex: g ? textura(g, x.w, x.h, x.z) : null, masca, texM: g && masca ? texturaMasca(g, x.w, x.h, masca) : null,
    });
    urcate.current += 1;
    versiune.current += 1;
  }

  /** „Modelul / Tăiat” (ADR 0310 §7): „Tăiat” simulează placa prima dată când e ales; camera rămâne. */
  const alegeVedere = (v: 'model' | 'taiat'): void => {
    if (v === vedere) return;
    acum.current = { ...acum.current, vedere: v };
    setVedere(v);
    if (v === 'taiat' && sim.current.doc === null) simuleaza();
    cere();
  };
  // O altă hartă a analizei (ADR 0325 §6), aleasă în panou: modelul se redesenează. La fel o mutare sau o rotire a unui relief
  // ori model (aceeași formă, deci nimic de încărcat: felia 20.1↑d-4).
  useEffect(() => { cere(); }, [analiza, reliefuri, doar, alegere]);
  // Un relief scos de pe foaie cât e arătat modelul: vederea trece pe „Tăiat” (comutatorul nu mai are rost).
  useEffect(() => { if (vedere === 'model' && reliefuri.length === 0) alegeVedere('taiat'); }, [reliefuri.length]);

  // „Unde nu ajunge freza” (ADR 0393 §3–§4): modelele 3D ale foii, fiecare loc o dată, cu de câte ori e pus și cu frezele
  // finisărilor lui. Cheia ține și frezele (cu numărul T) și instanțele, deci o editare care nu le atinge (o mutare, alt nume) nu
  // reia nimic și nu anulează un calcul în curs (felia 21.B↑c-2).
  const deJudecat = useMemo(() => modeleDeJudecat(doc, reliefuri), [doc, reliefuri]);
  const cheieJudecat = cheieDeJudecat(deJudecat);
  const deJudecatRef = useRef(deJudecat);
  deJudecatRef.current = deJudecat;

  useEffect(() => {
    if (vedere !== 'model' || !inaccesibil) {
      setStareInacc({ fel: 'nimic' });
      cere();
      return undefined;
    }
    if (stareModel.fel === 'calcul') return undefined;
    const lista = deJudecatRef.current, locuri = new Set(lista.map((x) => x.r.slot));
    for (const [k, x] of masti.current) {
      if (locuri.has(k)) continue;
      if (x.tex) gpu.current?.gl.deleteTexture(x.tex);
      masti.current.delete(k);
    }
    if (lista.length === 0) {
      setStareInacc({ fel: 'nimic' });
      return undefined;
    }
    const ctl = new AbortController();
    void (async () => {
      const parti: ParteInaccesibil[] = [];
      // Ce lipsește din browser se spune pe nume: rețeaua unui model sau straturile unui relief (felia 21.B↑e-2).
      let ascuns = false, lipsaRetea = false, lipsaRelief = false;
      const lipsa = (relief: boolean): void => {
        if (relief) lipsaRelief = true;
        else lipsaRetea = true;
      };
      for (const { r, ori, s, cheie: cheieCamp, freze, vazute } of lista) {
        const sm = modele.current.get(r.slot);
        if (!sm) continue;
        if (sm.lipsa || sm.motiv !== undefined || sm.w === 0) {
          if (sm.lipsa) lipsa(r.fel === 'relief');
          continue;
        }
        const cheie = JSON.stringify([cheieCamp, sm.k, sm.w, sm.h, s, freze]), vechi = masti.current.get(r.slot);
        if (vechi && vechi.cheie === cheie) {
          parti.push({ numere: vechi.numere, ori, vazute, pas: vechi.pas });
          ascuns ||= !vechi.faraAscuns;
          if (vechi.faraAscuns && r.fel !== 'relief') lipsaRetea = true;
          continue;
        }
        setStareInacc({ fel: 'calcul' });
        let m: Float32Array, numere: NumereInaccesibil, pas: number | null, faraAscuns: boolean;
        if (r.fel === 'relief') {
          // Relieful (felia 21.B↑d): doar „prea îngust”, pe compusul lui, cu freza în mm adevărați și celula de pe foaie.
          const calc = await import('../ui/actiuniExportCalcul.ts');
          if (ctl.signal.aborted) return;
          const j = await judecaRelief({ forma: r.forma, s, freze }, sm.k, STOCARE, calc.restulFrezelor, ctl.signal);
          if (ctl.signal.aborted) return;
          if (j === 'lipsa' || j === null) {
            if (j === 'lipsa') lipsa(true);
            continue;
          }
          ({ m, numere, pas } = j);
          faraAscuns = true;
        } else {
          // Modelul: ascunsul și restul, ca pe planșă (`judecaModel`, felia 21.B↑e), la factorul texturii lui.
          const j = await judecaModel({ forma: r.forma, s, freze, cheie: cheieCamp }, () => sm.k,
            async () => (await import('../ui/actiuniExportCalcul.ts')).restulFrezelor, ctl.signal);
          if (ctl.signal.aborted) return;
          if (j === 'lipsa' || j === null) {
            if (j === 'lipsa') lipsa(false);
            continue;
          }
          if (j.lipsa) lipsa(false);
          ({ m, numere, pas } = j);
          faraAscuns = j.lipsa;
        }
        if (m.length !== sm.w * sm.h) throw new Error('masca zonelor inaccesibile are altă mărime decât textura modelului');
        const g = gpu.current;
        if (vechi?.tex) g?.gl.deleteTexture(vechi.tex);
        const x: MascaModel = { cheie, forma: r.forma, k: sm.k, w: sm.w, h: sm.h, m, tex: g ? textura(g, sm.w, sm.h, m) : null, numere, pas, faraAscuns };
        masti.current.set(r.slot, x);
        mastiSocotite.current++;
        parti.push({ numere: x.numere, ori, vazute, pas: x.pas });
        ascuns ||= !faraAscuns;
        cere();
      }
      setStareInacc({ fel: 'gata', ...insumeazaInaccesibil(parti), ascuns, lipsaRetea, lipsaRelief, socotite: mastiSocotite.current });
      cere();
    })().catch((e: unknown) => {
      if (ctl.signal.aborted || e instanceof ModelAnulat) return;
      reportError(new Error(`vederea 3D, zonele inaccesibile: ${e instanceof Error ? e.message : String(e)}`));
      setStareInacc({ fel: 'eroare', motiv: e instanceof Error ? e.message : String(e) });
    });
    return () => { ctl.abort(); };
  }, [vedere, inaccesibil, stareModel, cheieJudecat]);

  /** Punctul feței plăcii de sub cursor, pentru camera `k`. */
  function subCursorEv(e: { readonly clientX: number; readonly clientY: number }, k: Camera) {
    const c = canvas.current;
    if (!c) return null;
    const r = c.getBoundingClientRect();
    if (!(r.width > 0 && r.height > 0)) return null;
    const { pv } = matrici(k, r.width / r.height, centru());
    return subCursor(pv, ((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
  }

  const gest = useRef<{ readonly fel: 'roteste' | 'muta'; x: number; y: number } | null>(null);
  const reincadreaza = (): void => {
    const p = placaVazuta();
    if (p) schimbaCamera(incadreaza(p, aspect(), zonaNdc()));
  };
  /**
   * Potrivirea dopului cu numărul `k` (ADR 0179), în workerul CAM. O alegere nouă, „Împreună” oprită sau vederea închisă o
   * anulează; un worker căzut e o defecțiune (jurnalul), un refuz al calculului e motivul.
   */
  const masoara = (k: number): void => {
    jobPotrivire.current?.abort();
    const ctl = new AbortController();
    jobPotrivire.current = ctl;
    const d = doc;
    setPotrivire({ fel: 'calcul' });
    const cade = (e: unknown): void => {
      if (ctl.signal.aborted) return;
      setPotrivire({ fel: 'refuz', motiv: e instanceof Error ? e.message : String(e) });
    };
    import('../ui/actiuniExportCalcul.ts').then((calc) => {
      if (ctl.signal.aborted) return;
      calc.potrivireSimulata(d, k, ctl.signal).then((r) => {
        if (ctl.signal.aborted) return;
        setPotrivire(r.ok ? { fel: 'gata', p: r.potrivire } : { fel: 'refuz', motiv: r.motiv });
      }, (e: unknown) => {
        if (e instanceof calc.CalculAnulat) return;
        if (e instanceof calc.LucratorCazut) reportError(new Error(`vederea 3D, potrivirea: ${e.message}`));
        cade(e);
      });
    }, cade);
  };
  const opresteImpreuna = (): void => {
    jobPotrivire.current?.abort();
    jobPotrivire.current = null;
    setImpreuna(false);
    setPotrivire({ fel: 'nimic' });
  };
  /** Foaia sau un dop (ADR 0178): altă alegere se simulează, iar camera încadrează ce s-a ales; „Împreună” se oprește. */
  const alege = (ce: 'foaie' | number): void => {
    if (ce === alegere) return;
    opresteImpreuna();
    setAlegere(ce);
    cam.current = null;
    simuleaza(ce);
  };

  const s = sim.current;
  // Vechi și când exportul ocolit s-a schimbat de la simulare (altul, sau niciunul: documentul nu mai e al lui).
  const vechi = stare.fel === 'gata' && (s.doc !== doc || (alegere === 'foaie' && s.ocolit !== (programOcolit ?? null)));
  const nr = (v: number): string => textNumar(Math.round(v * 1000) / 1000, limba === 'ro');
  // Dopul arătat (ADR 0178), numărat de la 1, ca fișierul lui; null pe foaie.
  const dop = alegere === 'foaie' ? null : alegere + 1;
  // „Împreună (secțiunea)” (ADR 0179 §1): pe orice dop ales (în V, cu pereți drepți sau, din felia 12.1↑e-4, în trepte); pe
  // foaie, oprită, cu motivul pe titlu (rămâne în tab, ca să-l spună).
  const poateImpreuna = alegere !== 'foaie' && dopuri.lista[alegere] !== undefined;
  const titluImpreuna = poateImpreuna ? t('editare.3d.impreuna.titlu') : t('editare.3d.impreuna.alege');
  const comutaImpreuna = (): void => {
    if (!poateImpreuna) return;
    if (impreuna) {
      opresteImpreuna();
      return;
    }
    setImpreuna(true);
    masoara(alegere);
  };
  /**
   * Titlul unui dop (ADR 0178 §2, precizarea din 21.11): incrustația lui, numită ca în bara de jos, apoi semifabricatul. Un
   * element pe care foaia nu-l mai are (o listă de dinaintea unei editări, până la simularea nouă) lasă doar semifabricatul.
   */
  const titluDop = (d: DopSimulat): string => {
    const semifabricat = t('editare.3d.dopul.semifabricat', {
      latime: nr(d.semifabricat.latime), inaltime: nr(d.semifabricat.inaltime), grosime: nr(d.semifabricat.grosimeMinima),
    });
    const e = lume?.get(d.element);
    return e ? `${t('editare.3d.dopul.incrustatia', { descriere: descriere(e) })} ${semifabricat}` : semifabricat;
  };
  const textStare = stareGpu === 'fara-webgl' ? t('editare.3d.fara-webgl')
    : stareGpu === 'context-pierdut' ? t('editare.3d.context')
      : stareGpu === 'prea-mare' ? t('editare.3d.prea-mare')
        : stare.fel === 'calcul' ? t('editare.3d.calcul')
          : stare.fel === 'simulare' ? (dop === null ? t('editare.3d.simulare', { celula: nr(stare.celula) }) : t('editare.3d.simulare-dop', { n: dop, celula: nr(stare.celula) }))
            : stare.fel === 'refuz' ? (dop === null ? t('editare.3d.refuz', { motiv: stare.motiv }) : t('editare.3d.refuz-dop', { n: dop, motiv: stare.motiv }))
              : stare.fel === 'eroare' ? t('editare.3d.eroare', { motiv: stare.motiv })
                : dop !== null && s.program && s.placa ? t('editare.3d.gata-dop', {
                  n: dop, celula: nr(s.placa.fereastra.celula), latime: nr(s.program.foaie.latime), inaltime: nr(s.program.foaie.inaltime), grosime: nr(s.program.foaie.grosime),
                })
                  : s.placa && s.placa.bloc > 1 ? t('editare.3d.gata-blocuri', { celula: nr(s.placa.fereastra.celula), pas: nr(s.placa.bloc * s.placa.fereastra.celula) })
                    : t('editare.3d.gata', { celula: nr(s.placa?.fereastra.celula ?? 0) });
  const taiat = vedere === 'taiat';
  // Vederea modelului (ADR 0310 §7): cât de adânc e cel mai adânc relief sub fața plăcii și, dacă e redus, pasul desenului.
  const incarcate = [...modele.current.values()].filter((m) => !m.lipsa && m.chei.length > 0);
  const kModel = Math.max(1, ...incarcate.map((m) => m.k));
  const pasModel = Math.max(0, ...incarcate.filter((m) => m.k === kModel).map((m) => m.k * m.celula));
  // Cu un model 3D pe foaie (felia 20.1↑d-3), textele îl numesc; o rețea lipsă are textul ei.
  const cuModele = reliefuri.some((r) => r.fel === 'model');
  const lipsaRetea = [...modele.current.values()].some((m) => m.lipsa && m.forma.tip === 'model');
  const textModel = stareModel.fel === 'calcul' ? t('editare.3d.model.calcul')
    : stareModel.fel === 'lipsa' ? t(lipsaRetea ? 'editare.3d.model.lipsa-retea' : 'editare.3d.model.lipsa')
      : stareModel.fel === 'eroare' ? t('editare.3d.model.eroare', { motiv: stareModel.motiv })
        : t(kModel > 1 ? (cuModele ? 'editare.3d.model.redus-3d' : 'editare.3d.model.redus') : cuModele ? 'editare.3d.model.gata-3d' : 'editare.3d.model.gata', {
          adancime: nr(Math.max(0, ...incarcate.map((m) => m.adanc))), pas: nr(pasModel), k: kModel,
        });
  const textAcum = taiat || stareGpu !== 'ok' ? textStare : textModel;
  const clasaStare = stareGpu !== 'ok' || (taiat ? stare.fel === 'eroare' || stare.fel === 'refuz' : stareModel.fel === 'eroare' || stareModel.fel === 'lipsa')
    ? 'cip cip-rosu' : 'cip';
  const textFin = !taiat || stare.fel !== 'gata' || stareGpu !== 'ok' ? null
    : fin.fel === 'calcul' ? t('editare.3d.fin.calcul')
      : fin.fel === 'gata' ? t('editare.3d.fin.gata', { latime: nr(fin.latime), inaltime: nr(fin.inaltime) })
        : fin.fel === 'refuz' ? t('editare.3d.fin.refuz', { motiv: fin.motiv })
          : s.placa && s.placa.fereastra.celula > 0.1 ? t('editare.3d.fin.sfat') : null;

  // Numerele zonelor inaccesibile (ADR 0393 §4): aria ascunsă și volumul, aria prea îngustă cu frezele judecate, pasul, aria
  // nejudecată.
  const FORMA_INACC = {
    plata: 'editare.3d.inacc.forma.plata', bila: 'editare.3d.inacc.forma.bila', v: 'editare.3d.inacc.forma.v', toroidala: 'editare.3d.inacc.forma.toroidala',
  } as const;
  const arie = (v: number): string => textNumar(Math.round(v * 10) / 10, limba === 'ro');
  const doarReliefuri = deJudecat.every((x) => x.r.fel === 'relief');
  const textInacc = taiat || !inaccesibil || deJudecat.length === 0 ? null
    : stareInacc.fel === 'calcul' ? t('editare.3d.inacc.calcul')
      : stareInacc.fel === 'eroare' ? t('editare.3d.inacc.eroare', { motiv: stareInacc.motiv })
        : stareInacc.fel === 'gata' ? (() => {
          const freze = stareInacc.vazute.map((f) => t('editare.3d.inacc.freza', {
            numar: f.numar, forma: t(FORMA_INACC[f.forma]), diametru: nr(f.diametru),
          })).join(', ');
          // Doar ce s-a judecat (felia 21.B↑e-2): pe un relief, fără ascuns; ce lipsește din browser, pe nume.
          const text = partiBanda(stareInacc).map((p) => {
            switch (p.fel) {
              case 'ascuns': return t('editare.3d.inacc.ascuns', { aria: arie(p.aria), volum: textNumar(Math.round(p.volum / 10) / 100, limba === 'ro') });
              case 'ingust': return t('editare.3d.inacc.ingust', { freze, aria: arie(p.aria) });
              case 'ingust-nimic': return t('editare.3d.inacc.ingust-nimic', { freze });
              case 'nejudecat': return t('editare.3d.inacc.nejudecat', { aria: arie(p.aria) });
              case 'pas': return t('editare.3d.inacc.pas', { pas: nr(p.pas) });
              default: return t(`editare.3d.inacc.${p.fel}`);
            }
          }).join(' · ');
          return text === '' ? null : text.charAt(0).toLocaleUpperCase(limba) + text.slice(1);
        })() : null;

  return (
    <div className="vedere-3d" data-testid="vedere-3d">
      <canvas
        ref={canvas}
        tabIndex={0}
        aria-label={t('editare.3d.panza')}
        data-testid="panza-3d"
        data-stare={stareGpu !== 'ok' ? stareGpu : taiat ? stare.fel : stareModel.fel}
        data-vedere={vedere}
        data-fin={fin.fel}
        data-relief={taiat && s.placa && stare.fel === 'gata' ? `${s.placa.latime}x${s.placa.inaltime}` : undefined}
        data-bloc={taiat && s.placa && stare.fel === 'gata' ? s.placa.bloc : undefined}
        data-celula={taiat && s.placa && stare.fel === 'gata' ? s.placa.fereastra.celula : undefined}
        data-fereastra={fin.fel === 'gata' && s.fin ? [s.fin.fereastra.x0, s.fin.fereastra.y0, s.fin.fereastra.latime, s.fin.fereastra.inaltime].map((v) => Math.round(v * 1000) / 1000).join(',') : undefined}
        data-adancime={taiat && s.placa && stare.fel === 'gata' ? Math.round(s.placa.adancimeMax * 1000) / 1000 : undefined}
        data-alegere={dop === null ? 'foaie' : `dop-${dop}`}
        data-vechi={taiat && vechi}
        onPointerDown={(e) => {
          e.stopPropagation();
          const muta = e.button === 2 || e.button === 1 || (e.button === 0 && e.shiftKey);
          if (e.button !== 0 && !muta) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          gest.current = { fel: muta ? 'muta' : 'roteste', x: e.clientX, y: e.clientY };
          e.currentTarget.dataset.gest = gest.current.fel;
        }}
        onPointerMove={(e) => {
          const g = gest.current, k = cam.current;
          if (!g || !k) return;
          if (g.fel === 'roteste') schimbaCamera(roteste(k, e.clientX - g.x, e.clientY - g.y));
          else {
            const de = subCursorEv({ clientX: g.x, clientY: g.y }, k), la = subCursorEv(e, k);
            if (de && la) schimbaCamera(panorameaza(k, de, la));
          }
          g.x = e.clientX;
          g.y = e.clientY;
        }}
        onPointerUp={(e) => { gest.current = null; delete e.currentTarget.dataset.gest; }}
        onPointerCancel={(e) => { gest.current = null; delete e.currentTarget.dataset.gest; }}
        onContextMenu={(e) => { e.preventDefault(); }}
        onDoubleClick={reincadreaza}
        onKeyDown={(e) => {
          const k = cam.current;
          if (e.key === 'Escape') {
            e.preventDefault();
            ultim.current.onInchide();
            return;
          }
          if (!k || e.ctrlKey || e.metaKey) return;
          const pas = e.shiftKey ? 4 : 1;
          const nou = e.key === 'ArrowLeft' ? roteste(k, -20 * pas, 0) : e.key === 'ArrowRight' ? roteste(k, 20 * pas, 0)
            : e.key === 'ArrowUp' ? roteste(k, 0, -10 * pas) : e.key === 'ArrowDown' ? roteste(k, 0, 10 * pas)
              : e.key === '+' || e.key === '=' ? apropie(k, null, 0.8) : e.key === '-' ? apropie(k, null, 1.25) : null;
          if (e.key === '0' || e.key === 'Home') {
            e.preventDefault();
            reincadreaza();
            return;
          }
          if (!nou) return;
          e.preventDefault();
          schimbaCamera(nou);
        }}
      />
      {/*
        Insula rămâne în zona liberă: cel mult cât lățimea ei (pe un ecran îngust, altfel intră sub panoul de proprietăți) și,
        cu secțiunea, cât înălțimea ei (o gaură prin foaia de 18): atunci secțiunea se derulează.
      */}
      <div
        className={impreuna ? 'insula stare-3d cu-sectiune' : 'insula stare-3d'} data-testid="stare-3d"
        style={{
          left: zona.x + 8, top: zona.y + 8, ['--zona-latime' as string]: `${Math.max(160, zona.w - 16)}px`,
          ...(impreuna ? { maxHeight: Math.max(160, zona.h - 16) } : {}),
        }}
      >
        {/* „Modelul / Tăiat” (ADR 0310 §7): doar pe o foaie cu reliefuri. */}
        {reliefuri.length > 0 ? (
          <span className="alegere-3d" role="group" aria-label={t('editare.3d.vedere')} data-testid="vedere-3d-alegere">
            <button type="button" aria-pressed={!taiat} data-3d-vedere="model" title={t('editare.3d.model.titlu')} onClick={() => { alegeVedere('model'); }}>
              {t('editare.3d.model')}
            </button>
            <button type="button" aria-pressed={taiat} data-3d-vedere="taiat" title={t('editare.3d.taiat.titlu')} onClick={() => { alegeVedere('taiat'); }}>
              {t('editare.3d.taiat')}
            </button>
          </span>
        ) : null}
        {/* „Cu placa / Doar piesa” (ADR 0350 §8): pe „Modelul” și pe „Tăiat” (pe foaie), doar cu reliefuri sau modele. */}
        {reliefuri.length > 0 && (!taiat || alegere === 'foaie') ? (
          <span className="alegere-3d" role="group" aria-label={t('editare.3d.placa')} data-testid="vedere-3d-placa">
            <button type="button" aria-pressed={!doar} data-3d-placa="cu" title={t('editare.3d.cu-placa.titlu')} onClick={() => { scrieDoarPiesa(false); }}>
              {t('editare.3d.cu-placa')}
            </button>
            <button type="button" aria-pressed={doar} data-3d-placa="doar" title={t('editare.3d.doar-piesa.titlu')} onClick={() => { scrieDoarPiesa(true); }}>
              {t('editare.3d.doar-piesa')}
            </button>
          </span>
        ) : null}
        {/* „Unde nu ajunge freza” (ADR 0393 §4, §6): doar pe „Modelul”, cu un model 3D sau un relief cu finisare pe foaie. Pe
            reliefuri singure, titlul spune doar roșul (un relief n-are ascuns, deci nici violet, nici gri: felia 21.B↑e-2). */}
        {!taiat && deJudecat.length > 0 ? (
          <span className="alegere-3d" role="group" aria-label={t(doarReliefuri ? 'editare.3d.inacc.grup-relief' : 'editare.3d.inacc.grup')}>
            <button
              type="button" data-3d="inaccesibil" aria-pressed={inaccesibil} title={t(doarReliefuri ? 'editare.3d.inacc.titlu-relief' : 'editare.3d.inacc.titlu')}
              onClick={() => { scrieInaccesibil(!inaccesibil); }}
            >
              {t('editare.3d.inacc')}
            </button>
          </span>
        ) : null}
        {/* Foaia sau un dop (ADR 0178): butoanele apar doar când foaia are dopuri (sau unul e încă ales). */}
        {taiat && (dopuri.lista.length > 0 || dop !== null) ? (
          <span className="alegere-3d" role="group" aria-label={t('editare.3d.alegere')} data-testid="alegere-3d">
            <button type="button" aria-pressed={dop === null} data-3d-alege="foaie" onClick={() => { alege('foaie'); }}>{t('editare.3d.foaia')}</button>
            {dopuri.lista.map((d, k) => (
              <button
                key={`${k}-${d.element}`}
                type="button"
                aria-pressed={alegere === k}
                data-3d-alege={`dop-${k + 1}`}
                title={titluDop(d)}
                onClick={() => { alege(k); }}
              >
                {t('editare.3d.dopul', { n: k + 1 })}
              </button>
            ))}
            <button type="button" data-3d="impreuna" aria-pressed={impreuna} aria-disabled={!poateImpreuna} title={titluImpreuna} onClick={comutaImpreuna}>
              {t('editare.3d.impreuna')}
            </button>
          </span>
        ) : null}
        <span className={clasaStare} role="status" data-testid="stare-3d-text" title={textAcum}>{textAcum}</span>
        {taiat && dopuri.motiv !== undefined ? (
          <span className="cip cip-rosu" data-testid="stare-3d-dopuri">{t('editare.3d.dopuri-refuz', { motiv: dopuri.motiv })}</span>
        ) : null}
        {textFin ? <span className={fin.fel === 'refuz' ? 'cip cip-rosu' : 'cip'} data-testid="stare-3d-fin">{textFin}</span> : null}
        {textInacc ? (
          <span
            className={stareInacc.fel === 'eroare' ? 'cip cip-rosu' : 'cip'} role="status" data-testid="stare-3d-inacc" data-stare={stareInacc.fel}
            {...(stareInacc.fel === 'gata' ? {
              'data-aria-ascunsa': Math.round(stareInacc.numere.ariaAscunsa * 1000) / 1000,
              'data-volum-ascuns': Math.round(stareInacc.numere.volumAscuns * 1000) / 1000,
              'data-aria-ingusta': Math.round(stareInacc.numere.ariaIngusta * 1000) / 1000,
              'data-aria-nejudecata': Math.round(stareInacc.numere.ariaNejudecata * 1000) / 1000,
              'data-freze': stareInacc.vazute.length,
              'data-pas': stareInacc.pas === null ? '' : Math.round(stareInacc.pas * 1000) / 1000,
              'data-masti-socotite': stareInacc.socotite,
            } : {})}
          >
            {textInacc}
          </span>
        ) : null}
        {/* Programul ocolit al exportului (ADR 0395 §5): „Tăiat” arată lemnul lăsat, iar vederea o spune. */}
        {taiat && stare.fel === 'gata' && s.ocolit ? (
          <span className="cip cip-atentie" data-testid="stare-3d-ocolit" data-locuri={s.ocolit.locuri} data-maxim={s.ocolit.maxim}>
            {t('editare.3d.ocolit', { n: s.ocolit.locuri, maxim: nr(s.ocolit.maxim) })}
          </span>
        ) : null}
        {taiat && doar && alegere === 'foaie' && stare.fel === 'gata' && sim.current.doc !== null
          && reliefuriModel(sim.current.doc).some((x) => {
            const m = modele.current.get(x.slot);
            return x.fel === 'model' && !!m && m.forma === x.forma && deAratat(m) === 'chenar';
          }) ? (
          <span className="cip cip-atentie" data-testid="stare-3d-chenar">{t('editare.3d.doar.chenar')}</span>
        ) : null}
        {taiat && vechi ? (
          <span className="cip cip-atentie" data-testid="stare-3d-vechi">
            {t('editare.3d.vechi')}{' '}
            <button type="button" data-3d="din-nou" onClick={() => { simuleaza(); if (impreuna && alegere !== 'foaie') masoara(alegere); }}>{t('editare.3d.din-nou')}</button>
          </span>
        ) : null}
        {(taiat ? stare.fel === 'gata' : stareModel.fel !== 'calcul') && stareGpu === 'ok' ? (
          <span className="randul-3d">
            <button type="button" data-3d="incadreaza" onClick={reincadreaza}>{t(dop === null ? 'editare.3d.incadreaza' : 'editare.3d.incadreaza-dop')}</button>
            <span className="sfat-3d">{t('editare.3d.sfat')}</span>
          </span>
        ) : null}
        {taiat && impreuna && dop !== null ? (
          <section className="sectiune-3d" data-testid="sectiune-3d" aria-label={t('editare.3d.sectiune.eticheta', { n: dop })}>
            {potrivire.fel === 'calcul' ? <span className="cip" role="status">{t('editare.3d.sectiune.calcul', { n: dop })}</span> : null}
            {potrivire.fel === 'refuz' ? (
              <span className="cip cip-rosu" role="status">{t('editare.3d.sectiune.refuz', { n: dop, motiv: potrivire.motiv })}</span>
            ) : null}
            {potrivire.fel === 'gata' ? <Sectiune3D p={potrivire.p} n={dop} /> : null}
          </section>
        ) : null}
      </div>
    </div>
  );
}
