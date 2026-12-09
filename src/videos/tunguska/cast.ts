// The cast as lit flat sprites in the 3D world (engine from the bridge/molasses/eastland shorts), staged for
// Tunguska: Evenki herders, a settler, a London reader, the 1927 expedition, a modern astronomer and Chelyabinsk
// bystanders. Characters are billboards on the NOINK layer; effects stay in world.ts.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, townsfolk, INK, Outfit, FrontOpts, SideOpts } from "./toon";
import { FPS, SHOTS, clamp01, BANG_T, CHE_GLASS_T, type V3 } from "./story";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

// ---------------- canvas pool ----------------
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { cv, tex, w, h };
};
export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

// ---------------- sprite meshes ----------------
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216;
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);
const ROOTS = new Set<THREE.Object3D>();

export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry = BODY) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false;
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
    ROOTS.add(parent);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}
export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false;
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean) { this.mesh.material = soft ? this.soft : this.mat; }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    } else { this.mat.map = t; this.soft.map = t; this.mesh.renderOrder = 0; }
  }
}

// ---------------- placements ----------------
export type Place = {
  key: string; draw: (p: Pen) => void; x: number; y: number; z: number;
  scale?: number; mirror?: boolean; yaw?: number; geo?: "body"; roll?: number; size?: [number, number, number];
};
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean };
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; light?: "day" | "golden" | "night" };
export type Stage = { places: Place[]; fx: FxPlace[] };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
const seedOf = (i: number) => ((i * 5 + 3) % 7) + 1;
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];
const viewOf = (cam: CamInfo, x: number, z: number, dx: number, dz: number) => {
  const tx = cam.pos.x - x, tz = cam.pos.z - z, tl = Math.hypot(tx, tz) || 1;
  const c = (tx * dx + tz * dz) / tl;
  return { side: c < 0.57, mirror: dx * cam.right.x + dz * cam.right.z < 0 };
};

type Who = { i: number; o: Outfit; okey: string };
const person = (cam: CamInfo, who: Who, x: number, y: number, z: number, view: { side: boolean; mirror: boolean }, fo: FrontOpts, so: SideOpts, scale = 1): Place => {
  const d = cam.pos.distanceTo(new THREE.Vector3(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const mirror = view.side && view.mirror, seed = seedOf(who.i);
  const f2: FrontOpts = { mode: "stand", light: -2.35, seed, ...fo }, s2: SideOpts = { light: -2.35, seed, ...so };
  const key = view.side ? `S|${who.okey}|${JSON.stringify(s2)}` : `F|${who.okey}|${JSON.stringify(f2)}`;
  return { key, x, y, z, scale, mirror, draw: (p) => (view.side ? bodySide(p, who.o, s2) : bodyFront(p, who.o, f2)), size: [w, h, k] };
};

let LNAME: "day" | "golden" | "night" = "day";
export const setCastLight = (l: "day" | "golden" | "night") => { LNAME = l; };
const CONTACT: Record<"day" | "golden" | "night", [number, number, number]> = {
  day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33], night: [0.07, 0.08, 0.16],
};
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];
const SUN = new THREE.Vector3(0.55, 0.7, -0.45).normalize();
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME === "day" || LNAME === "golden") {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
    const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h;
    const tc = hexOf(TAIL, k);
    out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c, w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = hexOf(CONTACT[LNAME], k);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x: x + ox * 0.03 * sc, y: y + 0.022, z: z + oz * 0.03 * sc, w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};

// ---------------- effects used by the cards ----------------
const fxShadow = (p: Pen, col: string) => {
  p.ell(64, 64, 56, 52, col, 0);
  for (let i = 0; i < 7; i++) p.ell(20 + i * 14, 30 + (i % 3) * 8, 14, 10, col, 0);
};
const fxContact = (p: Pen, col: string) => { p.ell(64, 64, 58, 48, col, 0); };

// ---------------- outfits ----------------
const FOLK = [0, 1, 2, 3, 4, 5].map((v) => townsfolk(v));
const HERDER_M: Outfit = { ...FOLK[3], jacket: "#6b5a44", pants: "#3d3730", boots: "#2c2420", hat: "hair", hair: "#2a201a", moustache: "#2a201a", build: "stout", buttons: "#c9b07a" };
const HERDER_W: Outfit = { ...FOLK[1], jacket: "#7d4d3e", dress: "#8a5a46", pants: "#3d3730", boots: "#2c2420", hat: "bonnet", cap: "#6b4a3a" };
const HERDER_K: Outfit = { ...FOLK[5], jacket: "#7a5a3d", pants: "#3d3730", boots: "#2c2420", hat: "hair", hair: "#2a201a", build: "kid" };
const FARMER: Outfit = { ...FOLK[0], jacket: "#d8c8a6", pants: "#4a4036", boots: "#342a22", hat: "cap", cap: "#6b5a44", moustache: "#6b4a30", build: "stout" };
const LONDONER: Outfit = { ...FOLK[2], jacket: "#3b4154", pants: "#2e3442", boots: "#211b18", hat: "tophat", build: "adult" };
const KULIK: Outfit = { ...FOLK[1], jacket: "#5b6150", pants: "#3e4038", boots: "#2d2923", hat: "cap", cap: "#4c4a3c", moustache: "#4a3426", build: "stout" };
const ASSIST: Outfit = { ...FOLK[0], jacket: "#6b5e4a", pants: "#3e4038", boots: "#2d2923", hat: "cap", cap: "#5a503e" };
const GUIDE: Outfit = { ...HERDER_M, jacket: "#5a4b3a" };
const ASTRO: Outfit = { ...FOLK[4], jacket: "#56627c", pants: "#343b4c", boots: "#26242a", hat: "hair", hair: "#2f2722" };
const CHEL_M: Outfit = { ...FOLK[5], jacket: "#34465f", pants: "#2b3340", boots: "#26262a", hat: "hair", hair: "#2b2320", build: "adult" };
const CHEL_W: Outfit = { ...FOLK[1], jacket: "#8a4a5a", pants: "#333745", boots: "#2b2522", hat: "hair", hair: "#3a2a20" };
const CHEL_K: Outfit = { ...FOLK[3], jacket: "#3f7a6a", pants: "#2e3a4a", boots: "#2b2522", hat: "cap", cap: "#d06a4a", build: "kid" };
const VILLAGER = [0, 1, 2].map((v) => ({ ...FOLK[v], jacket: ["#6a5a48", "#4f5a62", "#7a5a4a"][v], hat: v === 1 ? "bonnet" : "cap", cap: "#5a4a3a" }));

// ---------------- hand props ----------------
const paper = (p: Pen) => {
  p.poly([[198, 520], [402, 520], [402, 690], [198, 690]], "#f3ead6", 6);
  p.stroke([[198, 520], [402, 520]], 3, "#b9ae98");
  for (let i = 0; i < 5; i++) p.stroke([[220, 560 + i * 22], [380 - (i % 2) * 34, 560 + i * 22]], 5, "#8f8a80");
  p.poly([[198, 690], [240, 690], [198, 650]], "#d7cdb7", 3);
};
const notebook = (p: Pen) => {
  p.poly([[230, 560], [370, 560], [370, 760], [230, 760]], "#ece3ce", 5);
  for (let i = 0; i < 5; i++) p.stroke([[244, 590 + i * 26], [356, 590 + i * 26]], 3, "#a8a091");
};
const stick = (p: Pen) => {
  p.line([[340, 300], [352, 840]], "#7a5a3a", 7);
  p.stroke([[330, 620], [370, 620]], 5, "#5a4028");
  p.stroke([[330, 700], [370, 700]], 5, "#5a4028");
};
const cup = (p: Pen) => {
  p.poly([[278, 620], [322, 620], [316, 668], [284, 668]], "#cfc6b3", 4);
  p.arc(300, 636, 20, 14, 20, 160, 4);
};

// ---------------- staging ----------------
const add = (out: Stage, cam: CamInfo, who: Who, x: number, y: number, z: number, dx: number, dz: number, fo: FrontOpts, so: SideOpts, scale = 1, prop?: (p: Pen) => void) => {
  const v = viewOf(cam, x, z, dx, dz);
  const pl = person(cam, who, x, y, z, v, fo, so, scale);
  if (prop) { const base = pl.draw; pl.draw = (p) => { base(p); prop(p); }; }
  out.places.push(pl); blob(out, x, y, z, scale, 0.9);
  return pl;
};

const campPeople = (out: Stage, cam: CamInfo, t: number, close: boolean) => {
  const lookUp = -0.5;
  if (!close) {
    add(out, cam, { i: 1, o: HERDER_M, okey: "HM" }, -98.4, 0.28, 29.3, 0.9, 0.2, { mode: "stand", look: 0.2, headTilt: 3 }, { mode: "stand" }, 1);
    add(out, cam, { i: 2, o: HERDER_W, okey: "HW" }, -97.2, 0.28, 31.5, 0.8, -0.2, { mode: "stand", look: 0.1, headTilt: -2 }, { mode: "stand" }, 1);
    add(out, cam, { i: 3, o: HERDER_K, okey: "HK" }, -99.8, 0.25, 31.2, 0.9, -0.1, { mode: "stand", look: lookUp, blink: true }, { mode: "stand" }, 0.78);
  } else {
    add(out, cam, { i: 2, o: HERDER_W, okey: "HW" }, -96.6, 0.28, 31.1, 0.95, -0.3, { mode: "stand", look: 0.05, headTilt: -3 }, { mode: "stand" }, 1.12);
    add(out, cam, { i: 3, o: HERDER_K, okey: "HK" }, -98.2, 0.25, 29.6, 0.9, 0.3, { mode: "stand", look: 0.4 }, { mode: "stand" }, 0.82);
    add(out, cam, { i: 1, o: HERDER_M, okey: "HM" }, -99.2, 0.28, 31.8, 0.9, -0.1, { mode: "stand", look: 0.1 }, { mode: "stand" }, 1);
  }
};

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  if (!s) return out;
  switch (s.crowd) {
    case "camp": campPeople(out, cam, t, false); break;
    case "closeCamp": campPeople(out, cam, t, true); break;
    case "watchSky":
      if (id === 5) {
        add(out, cam, { i: 1, o: HERDER_M, okey: "HM" }, -96.2, 0.28, 28.6, 0.9, -0.2, { mode: "stand", look: -0.6, headTilt: -10 }, { mode: "stand" }, 1);
        add(out, cam, { i: 2, o: HERDER_W, okey: "HW" }, -98.6, 0.28, 30.4, 0.9, -0.1, { mode: "stand", look: -0.7, headTilt: -12 }, { mode: "stand" }, 1.02);
        add(out, cam, { i: 3, o: HERDER_K, okey: "HK" }, -94.6, 0.25, 31.0, 0.8, 0.2, { mode: "stand", look: -0.8, headTilt: -14 }, { mode: "stand" }, 0.8);
      }
      break;
    case "farmerOut":
      add(out, cam, { i: 4, o: FARMER, okey: "FA" }, -149.0, 0.4, 40.0, 1.0, -0.2, { mode: "stand", look: -0.5, headTilt: -12, wave: 0.9 }, { mode: "stand" }, 1);
      break;
    case "farmerIn": {
      const hit = t >= BANG_T + 0.55;
      const x = hit ? -157.7 : -158.4, y = hit ? 0.5 : 1.02, z = hit ? 41.2 : 42.0;
      add(out, cam, { i: 4, o: FARMER, okey: "FA" }, x, y, z, 1, 0, hit ? { mode: "fall", look: 0.1, expr: "shock" } : { mode: "sit", look: 0.2 }, { mode: "stand" }, 1);
      out.places[out.places.length - 1].roll = hit ? -0.55 : 0;
      break;
    }
    case "village":
      add(out, cam, { i: 5, o: VILLAGER[0], okey: "V0" }, -97.0, 0.28, 29.8, 0.9, -0.2, { mode: "stand", look: -0.8, headTilt: -12 }, { mode: "stand" }, 1);
      add(out, cam, { i: 6, o: VILLAGER[1], okey: "V1" }, -99.2, 0.28, 31.8, 0.9, -0.1, { mode: "stand", look: -0.7, headTilt: -10 }, { mode: "stand" }, 1.02);
      add(out, cam, { i: 7, o: VILLAGER[2], okey: "V2" }, -94.9, 0.28, 32.2, 0.8, 0.2, { mode: "stand", look: -0.8, headTilt: -14 }, { mode: "stand" }, 0.8);
      break;
    case "london":
      add(out, cam, { i: 8, o: LONDONER, okey: "LO" }, -300.2, 0.2, 2.0, 0.0, -1.0, { mode: "stand", look: 0.2 }, { mode: "stand" }, 1, paper);
      add(out, cam, { i: 9, o: VILLAGER[0], okey: "V0" }, -306.0, 0.2, 3.6, 0.6, -0.8, { mode: "stroll", phase: 0.2, look: 0.1 }, { mode: "march", phase: 0.2 }, 0.9);
      break;
    case "expedition":
      add(out, cam, { i: 10, o: KULIK, okey: "KU" }, -2.2, 0.02, 1.8, 0.0, -1.0, { mode: "stand", look: 0.1 }, { mode: "stand" }, 1, notebook);
      add(out, cam, { i: 11, o: ASSIST, okey: "AS" }, 1.3, 0.02, 2.4, -0.2, -1.0, { mode: "stand", look: -0.1 }, { mode: "stand" }, 1, stick);
      add(out, cam, { i: 12, o: GUIDE, okey: "GU" }, -4.6, 0.02, 3.6, 0.4, -0.9, { mode: "stand", look: 0.3 }, { mode: "stand" }, 1);
      break;
    case "observatory":
      add(out, cam, { i: 13, o: ASTRO, okey: "ST" }, -537.2, 0.6, -1.4, 0.2, 0.8, { mode: "stand", look: -0.2, headTilt: -8 }, { mode: "stand" }, 1, cup);
      break;
    case "street":
      add(out, cam, { i: 14, o: CHEL_M, okey: "CM" }, -661.0, 0.2, -1.4, 0.3, -1.0, { mode: "stroll", phase: 0.25, look: -0.2 }, { mode: "march", phase: 0.25 }, 1);
      add(out, cam, { i: 15, o: CHEL_W, okey: "CW" }, -657.2, 0.2, 2.6, -0.4, -0.8, { mode: "stand", look: -0.1 }, { mode: "stand" }, 1);
      add(out, cam, { i: 16, o: CHEL_K, okey: "CK" }, -664.0, 0.2, 2.0, 0.5, -0.7, { mode: "stand", look: 0.2 }, { mode: "stand" }, 0.78);
      break;
    case "apartment": {
      const hit = t >= CHE_GLASS_T;
      add(out, cam, { i: 17, o: CHEL_M, okey: "CM" }, hit ? -659.4 : -660.0, 0.62, hit ? 3.1 : 4.2, 0.2, 1.0, hit ? { mode: "fall", look: 0.2, expr: "shock" } : { mode: "stand", look: 0.2, headTilt: -3 }, { mode: "stand" }, 1);
      break;
    }
    default: break;
  }
  return out;
};

/** seed/determinism: blink every 2-4 s, not on every frame */
export const blinkAt = (t: number, i: number) => {
  const f = Math.round(t * FPS);
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return true;
    s += Math.round(15 + 54 * hh(i * 31 + n, 13));
  }
  return false;
};
