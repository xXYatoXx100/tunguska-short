// "The Forest That Fell Without a Crater": one three.js world posed per frame.
// Sets: taiga/epicentre at the origin, the 1908 camp and izba on the south bank, London at x=-300, the domino
// table at x=-420, the observatory at x=-540, Chelyabinsk at x=-660. The forest is one InstancedMesh of low-poly
// taiga trees whose bases stay put while the trunks tip outward; the blast replays in three shots from the timeline.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Batch, boxGeo, V, lam, quad, tri, Kit } from "./build";
import { ctex, rep, grassHD, stoneHD, planksHD, beamHD, brick, roofHD, cloudHD, facadeHD } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, LFB, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage, setCastLight, CamInfo } from "./cast";
import {
  FPS, SHOTS, camAt, smooth, clamp01, ShotDef, TOTAL,
  EPI, CAMP, IZBA, LONDON_X, ANALOG_X, OBS_X, CHEL_X, RIVER_Z, FOREST_R,
  BURST_T, FALL_T, FALL2_T, FALL3_T, FLAT_R, CHAR_R, BANG_T, CHE_FLASH_T, CHE_GLASS_T,
  fallAt, ringAt, radial,
} from "./story";

// ---------------- assets ----------------
export const loadKit = () => Promise.resolve({} as Kit); // all scenery is procedural; kept for the Bridge contract

const KENNEY: string[] = [];
type Mats = Record<string, THREE.Material>;

// ---------------- textures ----------------
const discTex = () => ctex("tunSunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const haloTex = () => ctex("tunSunHalo", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});
const fireTex = () => ctex("tunFire", 256, 256, (g) => {
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.18, "rgba(255,246,204,1)");
  gr.addColorStop(0.38, "rgba(255,190,80,0.95)"); gr.addColorStop(0.62, "rgba(255,96,28,0.55)");
  gr.addColorStop(0.82, "rgba(160,28,8,0.15)"); gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
});
const puffTex = () => ctex("tunPuff", 256, 256, (g) => {
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, "rgba(255,255,255,0.85)"); gr.addColorStop(0.55, "rgba(255,255,255,0.38)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
});
const charTex = () => ctex("tunChar", 512, 512, (g, r) => {
  g.clearRect(0, 0, 512, 512);
  for (let i = 0; i < 90; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 245, x = 256 + Math.cos(a) * d, y = 256 + Math.sin(a) * d;
    const rad = 20 + 70 * r(), c = Math.floor(28 + 18 * r());
    g.fillStyle = `rgba(${c + 12},${c + 4},${c - 8},${0.07 + 0.08 * r()})`;
    g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill();
  }
  const gr = g.createRadialGradient(256, 256, 40, 256, 256, 256);
  gr.addColorStop(0, "rgba(38,28,22,0.55)"); gr.addColorStop(0.55, "rgba(50,38,28,0.28)"); gr.addColorStop(1, "rgba(50,40,30,0)");
  g.fillStyle = gr; g.beginPath(); g.arc(256, 256, 255, 0, Math.PI * 2); g.fill();
});
const riverTex = () => ctex("tunRiver", 1024, 512, (g, r) => {
  g.fillStyle = "#2b7280"; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 110; i++) {
    const x = r() * 1024, y = r() * 512, w = 20 + r() * 90, h = 1 + r() * 2;
    g.strokeStyle = `rgba(${150 + 70 * r() | 0},${220 + 25 * r() | 0},${225 + 20 * r() | 0},${0.08 + 0.12 * r()})`;
    g.lineWidth = h; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 5 - r() * 5, x + w, y); g.stroke();
  }
  for (let i = 0; i < 45; i++) {
    const x = r() * 1024, y = r() * 512, w = 10 + r() * 40;
    g.strokeStyle = `rgba(12,58,74,${0.16 + 0.14 * r()})`; g.lineWidth = 2 + r() * 2;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y + 6, x + w, y); g.stroke();
  }
});
const glowTex = () => ctex("tunGlowBand", 1024, 512, (g, r) => {
  g.clearRect(0, 0, 1024, 512);
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(0.28, "rgba(120,180,120,0)");
  gr.addColorStop(0.46, "rgba(190,230,170,0.22)"); gr.addColorStop(0.56, "rgba(220,240,190,0.34)");
  gr.addColorStop(0.66, "rgba(150,200,150,0.12)"); gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  g.globalCompositeOperation = "lighter";
  for (let i = 0; i < 46; i++) {
    const x = r() * 1024, y = 210 + r() * 120, h = 30 + r() * 120;
    g.strokeStyle = `rgba(210,245,200,${0.03 + 0.05 * r()})`; g.lineWidth = 1 + r() * 2;
    g.beginPath(); g.moveTo(x, y + h); g.lineTo(x + (r() * 20 - 10), y); g.stroke();
  }
  g.globalCompositeOperation = "source-over";
});
const windowTex = () => ctex("tunWindow", 512, 512, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, "#1a3151"); gr.addColorStop(0.38, "#73978c"); gr.addColorStop(0.58, "#d5ddb4"); gr.addColorStop(0.72, "#c2b07d"); gr.addColorStop(1, "#6c5c48");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  g.fillStyle = "#2e3a33";
  for (let i = 0; i < 22; i++) {
    const x = r() * 512, h = 30 + r() * 95, w = 7 + r() * 16;
    g.fillRect(x, 512 - h, w, h);
    g.beginPath(); g.moveTo(x + w / 2, 512 - h); g.lineTo(x - 12 + r() * 10, 512 - h + 35 + r() * 30); g.lineTo(x + w + 8, 512 - h + 25); g.closePath(); g.fill();
  }
});
const cityWindowTex = () => ctex("tunCityWindow", 640, 512, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, "#bfe6f2"); gr.addColorStop(0.35, "#e7f4f7"); gr.addColorStop(0.55, "#fff6dc"); gr.addColorStop(1, "#c9b9a2");
  g.fillStyle = gr; g.fillRect(0, 0, 640, 512);
  for (let i = 0; i < 9; i++) {
    const x = i * 78 - 20, w = 60 + r() * 40, h = 90 + r() * 190;
    g.fillStyle = i % 3 === 0 ? "#7b8d92" : "#8b9a9c"; g.fillRect(x, 512 - h, w, h);
    g.fillStyle = "rgba(40,55,62,0.4)";
    for (let y = 512 - h + 18; y < 500; y += 22) for (let xx = x + 8; xx < x + w - 6; xx += 16) g.fillRect(xx, y, 7, 9);
  }
});
const asphaltTex = () => ctex("tunAsphalt", 512, 512, (g, r) => {
  g.fillStyle = "#4b4d50"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1800; i++) { g.fillStyle = `rgba(${120 + 60 * r() | 0},${120 + 60 * r() | 0},${125 + 60 * r() | 0},${0.04 + 0.08 * r()})`; g.fillRect(r() * 512, r() * 512, 2 + 4 * r(), 2 + 4 * r()); }
  g.strokeStyle = "rgba(220,215,190,0.5)"; g.lineWidth = 3; g.setLineDash([26, 30]); g.beginPath(); g.moveTo(0, 256); g.lineTo(512, 256); g.stroke();
});

// ---------------- ground ----------------
const groundH = (x: number, z: number) => {
  const roll = 0.8 * Math.sin(x * 0.035) * Math.cos(z * 0.045) + 0.35 * Math.sin((x + z) * 0.08);
  const river = -1.65 * Math.exp(-(((z - RIVER_Z) / 6.2) ** 2));
  return roll + river;
};

const quadUp = (x0: number, x1: number, z0: number, z1: number, u: number, v: number, y: number) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z1, x1, y, z0, x0, y, z0], 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, u, 0, u, v, 0, 0, u, v, 0, v], 2));
  return g;
};

const trunkGeo = () => new THREE.CylinderGeometry(0.13, 0.24, 3.4, 6).translate(0, 1.7, 0);
const canopyGeo = () => mergeGeometries([
  new THREE.ConeGeometry(1.45, 2.8, 7).translate(0, 2.9, 0),
  new THREE.ConeGeometry(1.12, 2.2, 7).translate(0, 4.0, 0),
  new THREE.ConeGeometry(0.72, 1.7, 7).translate(0, 5.0, 0),
], false);

type Tree = { x: number; y: number; z: number; s: number; yaw: number; r: number; dx: number; dz: number; c: THREE.Color };

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight; private fill: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<"day" | "golden" | "night", THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private M: Mats = {};
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  // taiga
  private origin = new THREE.Group();
  private trunk: THREE.InstancedMesh; private canopy: THREE.InstancedMesh;
  private trees: Tree[] = [];
  private charPatch: THREE.Mesh;
  private barePoles = new THREE.Group();
  private camp = new THREE.Group();
  private izba = new THREE.Group();
  private chair: THREE.Group;
  private fireGlow: THREE.Sprite[] = [];
  // blast
  private fireball: THREE.Sprite; private streak: THREE.Mesh; private shock: THREE.Mesh[] = [];
  private groundRing: THREE.Mesh; private dust: THREE.Sprite;
  // far sets
  private london = new THREE.Group();
  private analog = new THREE.Group();
  private obs = new THREE.Group();
  private chelExt = new THREE.Group();
  private chelInt = new THREE.Group();
  private glass: THREE.Mesh;
  private shards: { m: THREE.Mesh; v: THREE.Vector3; w: THREE.Vector3 }[] = [];
  private dominoes: { g: THREE.Group; x: number; s: number }[] = [];
  private popper: THREE.Group;
  private popperBurst: THREE.Sprite;
  private telescope: THREE.Group;
  private starField: THREE.Points;
  private glowShell: THREE.Mesh;
  private flashSprite: THREE.Sprite;

  constructor(kit: Kit) {
    const R = this.root, M: Mats = this.M;
    // ---- sky + light rig ----
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1, 1, 1), fog: false, depthWrite: false, depthTest: true, transparent: true, blending: THREE.AdditiveBlending }));
    this.sunDisc.renderOrder = -0.5; this.sunHalo.renderOrder = 5;
    for (const m of [this.sunDisc, this.sunHalo]) { m.frustumCulled = false; m.layers.set(NOINK); R.add(m); }
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096);
    this.fill = new THREE.DirectionalLight("#9fb8ff", 0.35);
    R.add(this.hemi, this.sun, this.sun.target, this.fill, this.fill.target);
    this.cloudMaps = {
      day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)),
      golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)),
      night: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.night.cloud)),
    };
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.3, d = 620 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 130 + (i % 4) * 30;
      m.position.set(Math.cos(a) * d, 120 + (i % 4) * 38, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK); this.clouds.push(m); R.add(m);
    }

    // ---- materials ----
    M.bark = lam("tunBark", () => ({ color: "#7a4a30" }));
    M.leaf = lam("tunLeaf", () => ({ color: "#2f6d42" }));
    M.grass = lam("tunGrass", () => ({ map: rep(grassHD(), 38, 34), color: "#d9ecc7" }));
    M.grassDark = lam("tunGrassDark", () => ({ map: rep(grassHD(), 22, 20), color: "#a6c18c" }));
    M.stone = lam("tunStone", () => ({ map: stoneHD() }));
    M.wood = lam("tunWood", () => ({ map: beamHD() }));
    M.plank = lam("tunPlank", () => ({ map: planksHD() }));
    M.brick = lam("tunBrick", () => ({ map: rep(brick(), 3, 3) }));
    M.darkGlass = lam("tunDarkGlass", () => ({ color: "#6d8292" }));
    M.paper = lam("tunPaper", () => ({ color: "#efe3c8" }));
    M.iron = lam("tunIron", () => ({ color: "#4a4f58" }));
    M.canvas = lam("tunCanvas", () => ({ color: "#d5c39a" }));
    M.asphalt = lam("tunAsphaltM", () => ({ map: rep(asphaltTex(), 10, 5), color: "#d6d6d6" }));
    M.river = lam("tunRiverM", () => ({ map: rep(riverTex(), 8, 1), color: "#d9f2ef" }));
    M.fur = lam("tunFur", () => ({ color: "#7a5a3e" }));

    // ---- taiga ground, river, forest ----
    this.origin.name = "origin"; R.add(this.origin);
    this.buildTerrain(this.origin);
    this.charPatch = new THREE.Mesh(new THREE.CircleGeometry(18, 32), new THREE.MeshLambertMaterial({ map: charTex(), transparent: true, depthWrite: false }));
    this.charPatch.rotation.x = -Math.PI / 2; this.charPatch.position.set(0, groundH(0, 0) + 0.05, 0);
    this.charPatch.receiveShadow = true; this.origin.add(this.charPatch);
    this.buildForest();
    this.buildCamp();
    this.buildIzba();
    this.buildBarePoles();

    // ---- blast visuals ----
    this.buildBlast();
    // ---- far sets ----
    this.buildLondon();
    this.buildAnalog();
    this.buildObservatory();
    this.buildChelyabinsk();
    this.buildNightExtras();

    for (const g of [this.origin, this.london, this.analog, this.obs, this.chelExt, this.chelInt]) R.add(g);
  }

  // ================= terrain + forest =================
  private buildTerrain(parent: THREE.Group) {
    const NX = 110, NZ = 90, x0 = -190, x1 = 190, z0 = -180, z1 = 110;
    const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
      const x = x0 + ((x1 - x0) * i) / NX, z = z0 + ((z1 - z0) * j) / NZ, y = groundH(x, z);
      pos.push(x, y, z); uv.push(x / 12, z / 12);
      const e = 0.4, hx = groundH(x + e, z) - groundH(x - e, z), hz = groundH(x, z + e) - groundH(x, z - e);
      const n = new THREE.Vector3(-hx / (2 * e), 1, -hz / (2 * e)).normalize();
      nor.push(n.x, n.y, n.z);
    }
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    const mesh = new THREE.Mesh(g, this.M.grass);
    mesh.receiveShadow = true; mesh.castShadow = false;
    parent.add(mesh);
    // river
    const river = new THREE.Mesh(new THREE.PlaneGeometry(360, 18, 1, 1), this.M.river);
    river.rotation.x = -Math.PI / 2; river.position.set(0, -0.62, RIVER_Z); river.receiveShadow = true;
    parent.add(river);
    // a darker far-bank strip
    const bank = new THREE.Mesh(quadUp(-190, 190, 64, 108, 32, 8, groundH(0, 70)), this.M.grassDark);
    bank.receiveShadow = true; parent.add(bank);
  }

  private buildForest() {
    const r = (() => { let s = 1908; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; })();
    const max = 3000;
    while (this.trees.length < max) {
      const x = -FOREST_R + r() * 2 * FOREST_R, z = -158 + r() * 180;
      if (z > 22 || Math.hypot(x, z) > FOREST_R + 10) continue;
      if (Math.hypot(x - CAMP[0], z - CAMP[2]) < 17) continue;
      if (Math.hypot(x - IZBA[0], z - IZBA[2]) < 15) continue;
      if (Math.abs(z - CAMP[2]) < 7 && x > CAMP[0] - 12 && x < CAMP[0] + 12) continue;
      const rr = Math.hypot(x, z), dx = rr ? x / rr : 1, dz = rr ? z / rr : 0;
      const tint = 0.75 + 0.5 * r();
      const c = new THREE.Color(0.16 + 0.18 * tint, 0.34 + 0.24 * tint, 0.17 + 0.13 * tint);
      this.trees.push({ x, z, y: groundH(x, z), s: 0.78 + 0.72 * r(), yaw: r() * Math.PI * 2, r: rr, dx, dz, c });
    }
    const n = this.trees.length;
    this.trunk = new THREE.InstancedMesh(trunkGeo(), this.M.bark, n);
    this.canopy = new THREE.InstancedMesh(canopyGeo(), this.M.leaf, n);
    this.trunk.castShadow = this.canopy.castShadow = true;
    this.trunk.receiveShadow = this.canopy.receiveShadow = true;
    this.trunk.frustumCulled = this.canopy.frustumCulled = false;
    for (let i = 0; i < n; i++) {
      this.trunk.setColorAt(i, new THREE.Color(0.8 + 0.2 * ((i * 37) % 11) / 11, 0.72 + 0.2 * ((i * 53) % 13) / 13, 0.62));
      this.canopy.setColorAt(i, this.trees[i].c);
    }
    this.trunk.instanceColor!.needsUpdate = true; this.canopy.instanceColor!.needsUpdate = true;
    this.origin.add(this.trunk, this.canopy);
  }

  private updateForest(id: number, t: number) {
    const dummy = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0), axis = new THREE.Vector3(), qy = new THREE.Quaternion(), qt = new THREE.Quaternion();
    const hideCentre = id === 9 || id === 13;
    for (let i = 0; i < this.trees.length; i++) {
      const tr = this.trees[i];
      let tilt = 0;
      if (id === 1) tilt = fallAt(t, FALL_T, tr.x, tr.z);
      else if (id === 8) tilt = fallAt(t, FALL2_T, tr.x, tr.z);
      else if (id === 18) tilt = fallAt(t, FALL3_T, tr.x, tr.z);
      else if (id === 2 || id === 9 || id === 12 || id === 13) tilt = tr.r < FLAT_R ? 1 : 0;
      if (hideCentre && tr.r < CHAR_R) tilt = -1;
      if (tilt < 0) {
        dummy.position.set(tr.x, tr.y - 50, tr.z); dummy.quaternion.identity(); dummy.scale.setScalar(0.001);
      } else {
        axis.set(tr.dz, 0, -tr.dx).normalize();
        qt.setFromAxisAngle(axis, tilt * 1.42);
        qy.setFromAxisAngle(up, tr.yaw);
        dummy.position.set(tr.x, tr.y, tr.z);
        dummy.quaternion.copy(qt).multiply(qy);
        dummy.scale.setScalar(tr.s);
      }
      dummy.updateMatrix();
      this.trunk.setMatrixAt(i, dummy.matrix); this.canopy.setMatrixAt(i, dummy.matrix);
    }
    this.trunk.instanceMatrix.needsUpdate = true; this.canopy.instanceMatrix.needsUpdate = true;
    const fell = (id === 1 && t > FALL_T + 0.4) || id === 2 || id === 8 || id === 9 || id === 12 || id === 13 || id === 18;
    this.charPatch.visible = fell;
  }

  // ================= taiga props =================
  private buildCamp() {
    const b = new Batch();
    const cx = CAMP[0], cz = CAMP[2], cy = groundH(cx, cz);
    // chum: a cone of canvas with pole tips and a dark door
    b.add(new THREE.ConeGeometry(3.3, 4.8, 14, 1, true).translate(0, 2.4, 0), this.M.canvas, new THREE.Matrix4().makeTranslation(-101, cy + 0.1, 27));
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      b.add(new THREE.CylinderGeometry(0.045, 0.07, 6.0, 6).translate(0, 3, 0), this.M.wood,
        new THREE.Matrix4().compose(V(-101 + Math.cos(a) * 0.7, cy, 27 + Math.sin(a) * 0.7), new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.cos(a) * 0.1).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.sin(a) * 0.1)), V(1, 1, 1)));
    }
    b.add(boxGeo(V(-102.4, cy + 0.1, 26.8), V(-100.8, cy + 1.9, 27.0), 2), this.M.wood);
    // fire ring and logs
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      b.add(new THREE.DodecahedronGeometry(0.24, 0), this.M.stone, new THREE.Matrix4().makeTranslation(cx + 1.7 + Math.cos(a) * 0.75, cy + 0.22, cz + Math.sin(a) * 0.75));
    }
    b.add(new THREE.CylinderGeometry(0.14, 0.16, 1.5, 7).rotateZ(Math.PI / 2), this.M.wood, new THREE.Matrix4().makeTranslation(cx + 1.7, cy + 0.32, cz));
    b.add(new THREE.CylinderGeometry(0.13, 0.15, 1.4, 7).rotateZ(Math.PI / 2).rotateY(0.7), this.M.wood, new THREE.Matrix4().makeTranslation(cx + 1.7, cy + 0.42, cz));
    // drying rack
    for (const dx of [-2.2, 2.2]) b.add(new THREE.CylinderGeometry(0.06, 0.08, 2.5, 6).translate(0, 1.25, 0), this.M.wood, new THREE.Matrix4().makeTranslation(cx - 4 + dx, cy, cz - 3.6));
    b.add(new THREE.CylinderGeometry(0.05, 0.05, 4.6, 6).rotateZ(Math.PI / 2), this.M.wood, new THREE.Matrix4().makeTranslation(cx - 4, cy + 2.45, cz - 3.6));
    b.build(this.camp);
    // reindeer (simple low-poly silhouettes; enough at 10 m)
    for (const [x, z, yaw, s] of [[-103.5, 33.5, 0.7, 1.0], [-106, 30.5, -0.4, 0.9], [-99.5, 36.2, 0.2, 0.8]] as const) this.addReindeer(this.camp, x, groundH(x, z) + 0.2, z, yaw, s);
    // fire glow: two additive sprites and a little smoke column
    for (let i = 0; i < 3; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: fireTex(), color: new THREE.Color(4.5, 2.0, 0.55), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      sp.position.set(cx + 1.7, cy + 0.65 + i * 0.25, cz); sp.scale.setScalar(1.1 + i * 0.35); sp.layers.set(NOINK);
      this.fireGlow.push(sp); this.camp.add(sp);
    }
    for (let i = 0; i < 5; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex(), color: new THREE.Color(0.5, 0.47, 0.44), transparent: true, opacity: 0.32, depthWrite: false, fog: false }));
      sp.position.set(cx + 1.7 + Math.sin(i) * 0.4, cy + 1.4 + i * 0.8, cz + Math.cos(i) * 0.3); sp.scale.setScalar(1.2 + i * 0.5); sp.layers.set(NOINK);
      this.camp.add(sp);
    }
    this.origin.add(this.camp);
  }

  private addReindeer(parent: THREE.Group, x: number, y: number, z: number, yaw: number, s: number) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = yaw; g.scale.setScalar(s);
    const b = new Batch();
    b.add(new THREE.SphereGeometry(0.55, 10, 8).scale(1.3, 0.85, 0.7).translate(0, 1.15, 0), this.M.fur);
    b.add(new THREE.SphereGeometry(0.28, 8, 6).translate(0, 1.6, -0.62), this.M.fur);
    for (const [lx, lz] of [[-0.32, -0.35], [-0.25, 0.35], [0.34, -0.35], [0.3, 0.35]] as const)
      b.add(new THREE.CylinderGeometry(0.055, 0.07, 1.0, 5).translate(0, 0.5, 0), this.M.fur, new THREE.Matrix4().makeTranslation(lx, 0.0, lz));
    for (const a of [-0.28, 0.28]) {
      b.add(new THREE.CylinderGeometry(0.03, 0.045, 0.65, 5), this.M.wood, new THREE.Matrix4().compose(V(0.1, 1.95, -0.62), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.35, 0, a)), V(1, 1, 1)));
      b.add(new THREE.CylinderGeometry(0.02, 0.03, 0.5, 5), this.M.wood, new THREE.Matrix4().compose(V(0.23, 2.3, -0.62), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.5, 0, a * 1.6)), V(1, 1, 1)));
    }
    b.build(g);
    parent.add(g);
  }

  private buildBarePoles() {
    const r = (() => { let s = 77; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; })();
    for (let i = 0; i < 17; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 12, x = Math.cos(a) * d, z = Math.sin(a) * d, h = 5 + r() * 4.5;
      const b = new Batch();
      b.add(new THREE.CylinderGeometry(0.12 + 0.05 * r(), 0.26, h, 6).translate(0, h / 2, 0), this.M.bark);
      for (let k = 0; k < 3; k++) {
        const bh = h * (0.45 + 0.15 * k), ang = r() * 6.28;
        b.add(new THREE.CylinderGeometry(0.035, 0.07, 1.0 + r() * 1.2, 5).translate(0, 0.5, 0), this.M.bark,
          new THREE.Matrix4().compose(V(0, bh, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ang, 1.2 + r() * 0.5)), V(1, 1, 1)));
      }
      const g = new THREE.Group(); b.build(g); g.position.set(x, groundH(x, z), z); this.barePoles.add(g);
    }
    this.barePoles.visible = false; this.origin.add(this.barePoles);
  }

  // ================= izba =================
  private buildIzba() {
    const cx = IZBA[0], cz = IZBA[2], y0 = groundH(cx, cz);
    const b = new Batch();
    const x0 = cx - 4, x1 = cx + 4, z0 = cz - 3.5, z1 = cz + 3.5, h = 4.2;
    // log walls (exterior + interior see the same boxes)
    b.add(boxGeo(V(x0, y0, z0), V(x1, y0 + h, z0 + 0.3), 2), this.M.wood);
    b.add(boxGeo(V(x0, y0, z1 - 0.3), V(x1, y0 + h, z1), 2), this.M.wood);
    b.add(boxGeo(V(x0, y0, z0), V(x0 + 0.3, y0 + h, z1), 2), this.M.wood);
    b.add(boxGeo(V(x1 - 0.3, y0, z0), V(x1, y0 + h, z1), 2), this.M.wood);
    b.add(boxGeo(V(x0 - 0.3, y0 + h, z0 - 0.3), V(x1 + 0.3, y0 + h + 0.25, z1 + 0.3), 2), this.M.plank);
    // gable roof
    for (const s of [-1, 1]) b.add(quad(V(x0 - 0.6, y0 + h, cz + s * 4.2), V(x1 + 0.6, y0 + h, cz + s * 4.2), V(x1 + 0.6, y0 + h + 3.0, cz), V(x0 - 0.6, y0 + h + 3.0, cz)), this.M.plank);
    // floor + ceiling inside
    b.add(boxGeo(V(x0 + 0.2, y0 + 0.55, z0 + 0.2), V(x1 - 0.2, y0 + 0.65, z1 - 0.2), 2), this.M.plank);
    // stove, table, bench, bed
    b.add(boxGeo(V(cx - 3.3, y0 + 0.65, cz + 1.8), V(cx - 2.1, y0 + 2.5, cz + 3.0), 2), this.M.stone);
    b.add(new THREE.CylinderGeometry(0.1, 0.12, 1.6, 8).rotateZ(Math.PI / 2), this.M.iron, new THREE.Matrix4().makeTranslation(cx - 2.7, y0 + 2.3, cz + 2.4));
    b.add(boxGeo(V(cx - 0.4, y0 + 1.0, cz - 0.2), V(cx + 1.5, y0 + 1.12, cz + 1.2), 0), this.M.plank);
    for (const [dx, dz] of [[-0.25, -0.05], [1.35, -0.05], [-0.25, 1.05], [1.35, 1.05]] as const)
      b.add(boxGeo(V(cx + dx - 0.06, y0 + 0.65, cz + dz - 0.06), V(cx + dx + 0.06, y0 + 1.0, cz + dz + 0.06), 2), this.M.wood);
    b.add(boxGeo(V(cx + 2.6, y0 + 0.65, cz + 1.2), V(cx + 3.6, y0 + 1.45, cz + 3.2), 2), this.M.canvas);
    b.add(boxGeo(V(cx + 1.2, y0 + 0.65, cz + 2.2), V(cx + 2.2, y0 + 1.5, cz + 3.3), 2), this.M.wood);
    b.build(this.izba);
    // window plane on the east wall (bright sky/forest; this is the only "outside" the interior camera sees)
    const win = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.7), new THREE.MeshBasicMaterial({ map: windowTex(), color: new THREE.Color(1.15, 1.08, 0.95) }));
    win.position.set(x1 - 0.31, y0 + 2.0, cz - 1.4); win.rotation.y = -Math.PI / 2; this.izba.add(win);
    const frame = new Batch();
    frame.add(boxGeo(V(x1 - 0.36, y0 + 1.1, cz - 2.65), V(x1 - 0.27, y0 + 1.18, cz - 0.15), 0), this.M.wood);
    frame.add(boxGeo(V(x1 - 0.36, y0 + 2.82, cz - 2.65), V(x1 - 0.27, y0 + 2.9, cz - 0.15), 0), this.M.wood);
    frame.add(boxGeo(V(x1 - 0.36, y0 + 1.1, cz - 2.65), V(x1 - 0.27, y0 + 2.9, cz - 2.57), 0), this.M.wood);
    frame.add(boxGeo(V(x1 - 0.36, y0 + 1.1, cz - 0.23), V(x1 - 0.27, y0 + 2.9, cz - 0.15), 0), this.M.wood);
    frame.add(boxGeo(V(x1 - 0.35, y0 + 1.95, cz - 2.55), V(x1 - 0.28, y0 + 2.02, cz - 0.25), 0), this.M.wood);
    frame.build(this.izba);
    // chair: pivot at its back feet so it can tip
    const chair = new THREE.Group(); chair.position.set(cx + 1.5, y0 + 0.65, cz + 0.5);
    const cb = new Batch();
    cb.add(boxGeo(V(-0.36, 0.42, -0.3), V(0.36, 0.5, 0.3), 0), this.M.wood);
    cb.add(boxGeo(V(-0.36, 0.5, 0.24), V(0.36, 1.35, 0.32), 0), this.M.wood);
    for (const dx of [-0.3, 0.3]) for (const dz of [-0.24, 0.24]) cb.add(boxGeo(V(dx - 0.05, 0, dz - 0.05), V(dx + 0.05, 0.42, dz + 0.05), 0), this.M.wood);
    cb.build(chair); this.chair = chair; this.izba.add(chair);
    this.origin.add(this.izba);
  }

  // ================= blast =================
  private buildBlast() {
    this.fireball = new THREE.Sprite(new THREE.SpriteMaterial({ map: fireTex(), color: new THREE.Color(7, 3.6, 1.25), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    this.fireball.layers.set(NOINK); this.fireball.visible = false; this.root.add(this.fireball);
    const streakMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(5.5, 3.0, 1.2), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    this.streak = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.5, 1, 8, 1, true), streakMat);
    this.streak.layers.set(NOINK); this.streak.visible = false; this.root.add(this.streak);
    for (let i = 0; i < 2; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.025, 6, 64), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.7, 0.7), transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      ring.rotation.x = Math.PI / 2; ring.layers.set(NOINK); ring.visible = false; this.shock.push(ring); this.root.add(ring);
    }
    this.groundRing = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 6, 72), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.1, 0.6), transparent: true, opacity: 0, depthWrite: false, fog: false }));
    this.groundRing.rotation.x = Math.PI / 2; this.groundRing.layers.set(NOINK); this.groundRing.visible = false; this.root.add(this.groundRing);
    this.dust = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex(), color: new THREE.Color(0.7, 0.6, 0.48), transparent: true, opacity: 0.35, depthWrite: false, fog: false }));
    this.dust.layers.set(NOINK); this.dust.visible = false; this.root.add(this.dust);
    // Chelyabinsk flash (a city-sky burst, not the Tunguska fireball)
    this.flashSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: fireTex(), color: new THREE.Color(5.5, 5.6, 5.0), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    this.flashSprite.scale.set(55, 55, 1); this.flashSprite.position.set(CHEL_X, 24, 26); this.flashSprite.layers.set(NOINK); this.flashSprite.visible = false; this.root.add(this.flashSprite);
  }

  private updateBlast(id: number, t: number) {
    const on = id === 1 || id === 5 || id === 17 || id === 18;
    this.fireball.visible = this.streak.visible = on;
    this.dust.visible = false; this.groundRing.visible = false;
    for (const r of this.shock) r.visible = false;
    if (!on) return;
    let x = 0, y = 25, z = 0, t0 = BURST_T, scale = 3.0;
    if (id === 1) { x = 0; y = 25; z = 0; t0 = BURST_T; scale = 3.2; }
    else if (id === 5) { x = -22; y = 22; z = 4; t0 = 21.3; scale = 2.4; }
    else if (id === 17) { x = 0; y = 19; z = 0; t0 = 68.2; scale = 2.6; }
    else { x = 0; y = 16; z = 0; t0 = 70.2; scale = 2.2; }
    const dt = t - t0;
    const grow = dt < 0 ? 0 : 1 + 0.35 * Math.min(1, dt / 0.8);
    const alive = id === 5 ? 1 : dt >= 0 ? Math.max(0, 1 - Math.max(0, dt - 2.5) / 2.0) : 0;
    this.fireball.position.set(x, y, z);
    this.fireball.scale.setScalar(scale * 34 * grow);
    (this.fireball.material as THREE.SpriteMaterial).opacity = alive;
    this.fireball.visible = alive > 0.01;
    // the incoming streak only exists before the burst
    if (id === 1) {
      const sdt = clamp01((t - (BURST_T - 1.9)) / 1.9);
      this.streak.visible = t < BURST_T + 0.05;
      const sx = x + 28 * (1 - sdt), sy = y + 28 * (1 - sdt) + 3, sz = z + 18 * (1 - sdt);
      const dx = x - sx, dy = y - sy, dz = z - sz, L = Math.hypot(dx, dy, dz) || 1;
      this.streak.position.set((sx + x) / 2, (sy + y) / 2, (sz + z) / 2);
      this.streak.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / L, dy / L, dz / L));
      this.streak.scale.set(1.0, L, 1.0);
      (this.streak.material as THREE.MeshBasicMaterial).opacity = 0.85 * sdt;
    } else this.streak.visible = false;
    // shock rings: one luminous in the air, one dust ring on the ground
    const rt = ringAt(t, id === 1 ? BURST_T : id === 17 ? 68.2 : id === 18 ? 70.2 : 21.3);
    const fade = id === 5 ? 0.6 : Math.max(0, 1 - rt / 80);
    if (id !== 5 && rt > 0.2) {
      for (let i = 0; i < this.shock.length; i++) {
        const r = this.shock[i];
        r.visible = true; r.position.set(x, y - 0.6 - i * 1.2, z);
        r.scale.setScalar(1 + rt * (0.9 + i * 0.25));
        (r.material as THREE.MeshBasicMaterial).opacity = 0.28 * fade * (1 - i * 0.35);
      }
      this.groundRing.visible = true; this.groundRing.position.set(x, groundH(x, z) + 0.18, z);
      this.groundRing.scale.setScalar(1 + rt * 1.25);
      (this.groundRing.material as THREE.MeshBasicMaterial).opacity = 0.24 * fade;
      this.dust.visible = true; this.dust.position.set(x, groundH(x, z) + 2.2, z); this.dust.scale.setScalar(20 + rt * 2.2);
      (this.dust.material as THREE.SpriteMaterial).opacity = 0.22 * fade;
    }
  }

  // ================= London =================
  private buildLondon() {
    const b = new Batch(), X = LONDON_X;
    b.add(quadUp(X - 18, X + 18, -10, 14, 12, 8, 0.12), lam("lonCobble", () => ({ map: rep(stoneHD("lonCobble"), 8, 4), color: "#b7b0a8" })));
    b.add(quadUp(X - 18, X + 18, 4, 7, 10, 2, 0.2), this.M.stone);
    // three brick townhouses with painted facades
    const hs = [[X - 16, 10, 11], [X - 5, 11, 12.5], [X + 6, 10, 10.5]] as const;
    for (let i = 0; i < hs.length; i++) {
      const [hx, w, h] = hs[i];
      b.add(boxGeo(V(hx, 0, 8), V(hx + w, h, 17), 2), this.M.brick);
      const fac = lam("lonFac" + i, () => ({ map: facadeHD("lon" + i, w, h, { wall: ["#b09a7e", "#9f8b73", "#b6a084"][i], shutter: "#39495a", door: true, brick: true }) }));
      b.add(quad(V(hx + w, 0.01, 8.01), V(hx, 0.01, 8.01), V(hx, h, 8.01), V(hx + w, h, 8.01)), fac);
      b.add(boxGeo(V(hx - 0.25, h - 0.3, 7.7), V(hx + w + 0.25, h, 8.35), 2), this.M.stone);
      b.add(boxGeo(V(hx + 1.0, h, 10.5), V(hx + 1.8, h + 2.2, 11.3), 2), this.M.brick);
    }
    // one warm window and a lamp
    b.add(boxGeo(V(X - 1.4, 4.8, 7.94), V(X - 0.2, 6.2, 7.99), 0), lam("lonLit", () => ({ color: "#ffd489" })));
    b.build(this.london);
    // gas lamp
    const lamp = new THREE.Group(); lamp.position.set(X - 3.2, 0.2, 4.0);
    const lb = new Batch();
    lb.add(new THREE.CylinderGeometry(0.07, 0.1, 4.0, 8).translate(0, 2, 0), this.M.iron);
    lb.add(new THREE.BoxGeometry(0.5, 0.75, 0.5).translate(0, 4.2, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.0, 0.45) }));
    lb.add(new THREE.ConeGeometry(0.42, 0.35, 4).translate(0, 4.8, 0), this.M.iron);
    lb.build(lamp); this.london.add(lamp);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex(), color: new THREE.Color(2.2, 1.3, 0.4), transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    glow.position.set(X - 3.2, 4.4, 4.0); glow.scale.setScalar(2.6); glow.layers.set(NOINK); this.london.add(glow);
    // bench
    const bb = new Batch();
    bb.add(boxGeo(V(X - 5.4, 0.2, 0.4), V(X - 3.8, 0.65, 0.9), 0), this.M.wood);
    bb.add(boxGeo(V(X - 5.4, 0.65, 0.82), V(X - 3.8, 1.35, 0.95), 0), this.M.wood);
    for (const dx of [-5.3, -3.9]) bb.add(boxGeo(V(X + dx, 0.2, 0.45), V(X + dx + 0.12, 0.6, 0.95), 0), this.M.iron);
    bb.build(this.london);
    this.london.visible = false;
  }

  // ================= domino analogy =================
  private buildAnalog() {
    const b = new Batch(), X = ANALOG_X;
    b.add(quadUp(X - 9, X + 9, -7, 7, 9, 7, 0.1), lam("anaGround", () => ({ map: rep(grassHD(), 8, 6), color: "#d4e7bd" })));
    b.add(boxGeo(V(X - 2.4, 0.9, -0.9), V(X + 2.4, 1.04, 0.9), 0), this.M.plank);
    b.add(boxGeo(V(X - 2.35, 1.04, -0.02), V(X + 2.35, 1.055, 0.72), 0), lam("dominoRunner", () => ({ color: "#264c46" })));
    for (const dx of [-2.1, 2.1]) for (const dz of [-0.65, 0.65]) b.add(boxGeo(V(X + dx - 0.08, 0.1, dz - 0.08), V(X + dx + 0.08, 0.9, dz + 0.08), 0), this.M.wood);
    b.build(this.analog);
    // dominoes
    const dm = lam("domino", () => ({ color: "#f0e7d2" }));
    const dot = lam("dominoDot", () => ({ color: "#30323a" }));
    for (let i = 0; i < 13; i++) {
      const x = -1.86 + i * 0.31;
      const g = new THREE.Group(); g.position.set(X + x, 1.055, 0.35);
      const db = new Batch();
      db.add(boxGeo(V(-0.055, 0, -0.17), V(0.055, 0.62, 0.17), 0), dm);
      for (const yy of [0.18, 0.44]) db.add(new THREE.CylinderGeometry(0.028, 0.028, 0.012, 8).rotateX(Math.PI / 2), dot, new THREE.Matrix4().makeTranslation(0, yy, 0.171));
      db.build(g); this.analog.add(g);
      this.dominoes.push({ g, x, s: x < 0 ? 1 : -1 });
    }
    // popper on a thin wire above the centre
    const pg = new THREE.Group(); pg.position.set(X, 2.45, 0.35);
    const pb = new Batch();
    pb.add(new THREE.CylinderGeometry(0.02, 0.02, 1.0, 6).translate(0, -0.55, 0), this.M.iron);
    pb.add(new THREE.ConeGeometry(0.22, 0.54, 12).translate(0, 0, 0), lam("popperCone", () => ({ color: "#d35348" })));
    pb.add(new THREE.CylinderGeometry(0.23, 0.23, 0.06, 12), lam("popperRim", () => ({ color: "#f0c95a" })), new THREE.Matrix4().makeTranslation(0, -0.25, 0));
    pb.build(pg); this.popper = pg; this.analog.add(pg);
    this.popperBurst = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex(), color: new THREE.Color(3.0, 2.6, 2.0), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    this.popperBurst.position.set(X, 2.75, 0.35); this.popperBurst.scale.setScalar(2.2); this.popperBurst.layers.set(NOINK); this.analog.add(this.popperBurst);
    // confetti
    for (let i = 0; i < 26; i++) {
      const c = new THREE.Mesh(new THREE.PlaneGeometry(0.035, 0.07), new THREE.MeshBasicMaterial({ color: new THREE.Color(["#e9c94e", "#d85a4a", "#6ba7d8", "#f0eee4"][i % 4]), side: THREE.DoubleSide }));
      c.position.set(X + (i % 3 - 1) * 0.3, 2.7, 0.35); c.visible = false; c.layers.set(NOINK); c.userData.i = i; this.analog.add(c);
    }
    this.analog.visible = false;
  }

  // ================= observatory =================
  private buildObservatory() {
    const X = OBS_X, b = new Batch();
    b.add(quadUp(X - 18, X + 18, -18, 18, 12, 12, 0.1), lam("obsGround", () => ({ map: rep(grassHD(), 9, 9), color: "#b7d0a4" })));
    b.add(new THREE.CylinderGeometry(11, 12.5, 1.6, 28).translate(0, 0.8, 8), lam("obsHill", () => ({ color: "#78a061" })));
    b.add(new THREE.CylinderGeometry(4.1, 4.4, 2.2, 24).translate(0, 1.1, 0), lam("obsBase", () => ({ color: "#c9c6b8" })), new THREE.Matrix4().makeTranslation(X, 1.6, 8));
    b.build(this.obs);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(3.9, 28, 14, 0, Math.PI * 2 - 0.55, 0, Math.PI / 2), lam("obsDome", () => ({ color: "#d8d6c9" })));
    dome.position.set(X, 3.7, 8); dome.rotation.y = -0.3; this.obs.add(dome);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(3.9, 0.14, 8, 40, Math.PI * 2 - 0.55), lam("obsRim", () => ({ color: "#9a9d96" })));
    rim.rotation.x = Math.PI / 2; rim.position.set(X, 3.7, 8); rim.rotation.z = -0.3; this.obs.add(rim);
    const tel = new THREE.Group(); tel.position.set(X, 3.9, 8);
    const tb = new Batch();
    tb.add(new THREE.CylinderGeometry(0.16, 0.22, 4.6, 10).translate(0, 2.3, 0), lam("obsTube", () => ({ color: "#4b5664" })));
    tb.add(new THREE.CylinderGeometry(0.38, 0.38, 0.5, 12).translate(0, 0.1, 0), lam("obsMount", () => ({ color: "#3e4652" })));
    tb.build(tel); this.telescope = tel; this.obs.add(tel);
    // warm door light
    const w = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.7), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.0, 0.4) }));
    w.position.set(X - 3.0, 2.25, 12.05); this.obs.add(w);
    this.obs.visible = false;
  }

  // ================= Chelyabinsk =================
  private buildChelyabinsk() {
    const b = new Batch(), X = CHEL_X;
    b.add(quadUp(X - 26, X + 26, -10, 9, 12, 5, 0.12), this.M.asphalt);
    b.add(quadUp(X - 26, X + 26, 7, 10, 8, 2, 0.2), this.M.stone);
    // three panel blocks
    const blocks = [[X - 24, 15, 16], [X - 8, 16, 18], [X + 8, 14, 15]] as const;
    for (let bi = 0; bi < blocks.length; bi++) {
      const [bx, w, h] = blocks[bi];
      b.add(boxGeo(V(bx, 0, 11), V(bx + w, h, 24), 2), lam("chelWall" + bi, () => ({ map: rep(stoneHD("chel" + bi), 6, 6), color: ["#c9c0b0", "#b8b2a6", "#d2c8b6"][bi] })));
      b.add(boxGeo(V(bx - 0.4, h - 0.3, 10.6), V(bx + w + 0.4, h + 0.2, 24.4), 2), this.M.stone);
      for (let fl = 0; fl < Math.floor(h / 3.2); fl++) for (let c = 0; c < Math.floor(w / 2.6); c++) {
        const wx = bx + 1.0 + c * 2.6, wy = 1.1 + fl * 3.2;
        const lit = ((bi * 7 + fl * 3 + c * 5) % 11) < 3;
        b.add(boxGeo(V(wx, wy, 10.94), V(wx + 1.2, wy + 1.5, 10.99), 0), lit ? new THREE.MeshBasicMaterial({ color: new THREE.Color(1.3, 0.95, 0.5) }) : this.M.darkGlass);
        if ((fl + c) % 4 === 0) b.add(boxGeo(V(wx - 0.2, wy - 0.3, 10.45), V(wx + 1.4, wy - 0.2, 10.96), 0), this.M.iron);
      }
    }
    b.build(this.chelExt);
    // bus shelter, lamp and a parked car
    const sb = new Batch();
    sb.add(boxGeo(V(X + 2, 0.2, 7.2), V(X + 6, 0.35, 8.4), 0), this.M.iron);
    for (const dx of [2.2, 5.8]) for (const dz of [7.3, 8.3]) sb.add(boxGeo(V(X + dx, 0.2, dz), V(X + dx + 0.12, 2.8, dz + 0.12), 0), this.M.iron);
    sb.add(boxGeo(V(X + 2, 2.7, 7.2), V(X + 6, 3.0, 8.5), 0), this.M.iron);
    sb.add(quad(V(X + 3.8, 0.3, 7.7), V(X + 5.8, 0.3, 7.7), V(X + 5.8, 2.6, 7.7), V(X + 3.8, 2.6, 7.7)), lam("busGlass", () => ({ color: "#9aaab0", transparent: true, opacity: 0.4 })));
    sb.add(new THREE.CylinderGeometry(0.06, 0.09, 4.4, 8).translate(0, 2.2, 0), this.M.iron, new THREE.Matrix4().makeTranslation(X - 2, 0.2, 9.2));
    sb.add(boxGeo(V(X - 2.5, 4.3, 9.0), V(X - 1.5, 4.6, 9.4), 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.2, 0.95, 0.6) }));
    sb.build(this.chelExt);
    const car = new THREE.Group(); car.position.set(X + 1, 0.2, 4.2); car.rotation.y = 0.15;
    const cb = new Batch();
    cb.add(boxGeo(V(-1.8, 0.3, -0.8), V(1.8, 1.0, 0.8), 0), lam("carBody", () => ({ color: "#4d7a82" })));
    cb.add(boxGeo(V(-1.0, 1.0, -0.7), V(1.0, 1.65, 0.7), 0), lam("carCabin", () => ({ color: "#6d98a0" })));
    for (const dx of [-1.2, 1.2]) for (const dz of [-0.8, 0.8]) cb.add(new THREE.CylinderGeometry(0.3, 0.3, 0.22, 12).rotateX(Math.PI / 2), this.M.iron, new THREE.Matrix4().makeTranslation(dx, 0.3, dz));
    cb.build(car); this.chelExt.add(car);
    this.chelExt.visible = false;
    // ---- interior apartment ----
    this.buildApartment();
  }

  private buildApartment() {
    const X = CHEL_X, b = new Batch();
    const x0 = X - 6, x1 = X + 6, z0 = -1.5, z1 = 6, y0 = 0.6, h = 5.2;
    b.add(boxGeo(V(x0, y0, z0), V(x1, y0 + 0.15, z1), 2), lam("aptFloor", () => ({ map: rep(planksHD(), 3, 3), color: "#d8c8ae" })));
    b.add(boxGeo(V(x0, y0 + h, z0), V(x1, y0 + h + 0.2, z1), 2), lam("aptCeil", () => ({ color: "#e3ddd0" })));
    b.add(boxGeo(V(x0, y0, z0), V(x0 + 0.2, y0 + h, z1), 2), lam("aptWallL", () => ({ color: "#c9bfae" })));
    b.add(boxGeo(V(x1 - 0.2, y0, z0), V(x1, y0 + h, z1), 2), lam("aptWallR", () => ({ color: "#c9bfae" })));
    b.add(boxGeo(V(x0, y0, z0), V(x1, y0 + h, z0 + 0.2), 2), lam("aptWallB", () => ({ color: "#bfb5a4" })));
    // back wall around the window (window 6.2 m wide, 2.8 m tall)
    const wx0 = X - 2.6, wx1 = X + 2.6, wy0 = y0 + 1.5, wy1 = y0 + 4.3;
    b.add(boxGeo(V(x0, y0, z1 - 0.2), V(wx0, y0 + h, z1), 2), lam("aptWallF", () => ({ color: "#c7bcaa" })));
    b.add(boxGeo(V(wx1, y0, z1 - 0.2), V(x1, y0 + h, z1), 2), lam("aptWallF2", () => ({ color: "#c7bcaa" })));
    b.add(boxGeo(V(wx0, y0, z1 - 0.2), V(wx1, wy0, z1), 2), lam("aptWallF3", () => ({ color: "#c7bcaa" })));
    b.add(boxGeo(V(wx0, wy1, z1 - 0.2), V(wx1, y0 + h, z1), 2), lam("aptWallF4", () => ({ color: "#c7bcaa" })));
    // window frame + sill
    b.add(boxGeo(V(wx0 - 0.12, wy0 - 0.12, z1 - 0.34), V(wx1 + 0.12, wy0, z1 - 0.16), 0), this.M.plank);
    b.add(boxGeo(V(wx0 - 0.12, wy1, z1 - 0.34), V(wx1 + 0.12, wy1 + 0.12, z1 - 0.16), 0), this.M.plank);
    b.add(boxGeo(V(wx0 - 0.12, wy0, z1 - 0.34), V(wx0, wy1, z1 - 0.16), 0), this.M.plank);
    b.add(boxGeo(V(wx1, wy0, z1 - 0.34), V(wx1 + 0.12, wy1, z1 - 0.16), 0), this.M.plank);
    b.add(boxGeo(V(X - 0.05, wy0, z1 - 0.3), V(X + 0.05, wy1, z1 - 0.2), 0), this.M.plank);
    // sofa, rug, coffee table, TV, plant
    b.add(boxGeo(V(x0 + 0.5, y0 + 0.15, 1.2), V(x0 + 3.0, y0 + 1.15, 3.4), 0), lam("sofa", () => ({ color: "#6a7a86" })));
    b.add(boxGeo(V(x0 + 0.5, y0 + 0.15, 0.8), V(x0 + 3.0, y0 + 0.7, 1.2), 0), lam("sofa2", () => ({ color: "#7a8a96" })));
    b.add(quadUp(x0 + 1.2, x0 + 4.8, 3.8, 5.0, 3, 1.2, y0 + 0.16), lam("rug", () => ({ color: "#9a5a4a" })));
    b.add(boxGeo(V(x0 + 1.2, y0 + 0.55, 4.0), V(x0 + 3.2, y0 + 0.7, 4.8), 0), this.M.plank);
    b.add(boxGeo(V(x0 + 0.7, y0 + 1.0, 3.1), V(x0 + 2.5, y0 + 2.4, 3.2), 0), lam("tv", () => ({ color: "#24272c" })));
    b.add(boxGeo(V(x1 - 1.4, y0 + 0.15, 3.6), V(x1 - 0.6, y0 + 1.1, 4.4), 0), lam("pot", () => ({ color: "#a8664a" })));
    // window glass and city backdrop
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 2.8), new THREE.MeshPhysicalMaterial({ color: "#b9d6df", transparent: true, opacity: 0.18, roughness: 0.15, metalness: 0, side: THREE.DoubleSide, depthWrite: false }));
    glass.position.set(X, (wy0 + wy1) / 2, z1 - 0.3); this.glass = glass; this.chelInt.add(glass);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(9, 4.5), new THREE.MeshBasicMaterial({ map: cityWindowTex(), color: new THREE.Color(1.15, 1.1, 1.0) }));
    back.position.set(X, y0 + 2.8, z1 + 4); this.chelInt.add(back);
    // shards
    for (let i = 0; i < 26; i++) {
      const w = 0.18 + (i % 5) * 0.07, h = 0.15 + (i % 4) * 0.08;
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, w, 0.02, 0, w * 0.4, h, 0], 3));
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: "#cfe6ee", transparent: true, opacity: 0.42, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false }));
      const px = X - 2.4 + (i % 7) * 0.72, py = wy0 + 0.25 + Math.floor(i / 7) * 0.78, pz = z1 - 0.31;
      m.position.set(px, py, pz); this.chelInt.add(m);
      this.shards.push({ m, v: new THREE.Vector3((px - X) * 0.35 + 0.2, 0.6 + (i % 3) * 0.5, -1.8 - (i % 4) * 0.4), w: new THREE.Vector3(2 + i % 5, 3 + i % 4, 1 + i % 3) });
    }
    b.build(this.chelInt);
    this.chelInt.visible = false;
  }

  // ================= night extras =================
  private buildNightExtras() {
    const r = (() => { let s = 314; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; })();
    const pos: number[] = [];
    for (let i = 0; i < 1400; i++) {
      const a = r() * Math.PI * 2, e = Math.asin(0.05 + 0.95 * r()), R = 820;
      pos.push(Math.cos(a) * Math.cos(e) * R, Math.sin(e) * R, Math.sin(a) * Math.cos(e) * R);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    this.starField = new THREE.Points(g, new THREE.PointsMaterial({ color: new THREE.Color(0.86, 0.92, 1.0), size: 2.1, sizeAttenuation: false, transparent: true, opacity: 0.9, depthWrite: false, fog: false }));
    this.starField.layers.set(NOINK); this.starField.frustumCulled = false; this.root.add(this.starField);
    this.glowShell = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), new THREE.MeshBasicMaterial({ map: glowTex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.BackSide, fog: false }));
    this.glowShell.layers.set(NOINK); this.glowShell.frustumCulled = false; this.glowShell.visible = false; this.root.add(this.glowShell);
  }

  // ================= light / sky =================
  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const ss = s as ShotDef & { sunAz?: number; sunEl?: number };
    const az = THREE.MathUtils.degToRad(ss.sunAz ?? (s.light === "night" ? 205 : L.az));
    const el = THREE.MathUtils.degToRad(ss.sunEl ?? (s.light === "night" ? 34 : L.el));
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }

  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light];
    setCastLight(s.light);
    // camera
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 2400; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    // light rig
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 95);
    if (s.light === "golden") Rr = Math.max(Rr, 30);
    if (s.light === "night") Rr = Math.max(Rr, 40);
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    this.fill.intensity = 0;
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...LOOK[s.light].bounce); TONE.uSat.value = LOOK[s.light].sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    // sky, fog, sun disc, clouds
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;
    const showSun = s.light === "golden" && (id === 1 || id === 3 || id === 4 || id === 5 || id === 6 || id === 7 || id === 10 || id === 17 || id === 18);
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(s.light === "golden" ? L.sunDisc : "#dfe8ff").multiplyScalar(1.2);
    }
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], mat = m.material as THREE.MeshBasicMaterial;
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      mat.map = this.cloudMaps[s.light][i % 4];
      m.visible = s.light !== "night";
    }
    // set visibility
    const origin = id <= 10 || id === 12 || id === 13 || (id >= 17 && id <= 18);
    this.origin.visible = origin;
    this.london.visible = id === 11;
    this.analog.visible = id === 14 || id === 15 || id === 16;
    this.obs.visible = id === 19 || id === 22;
    this.chelExt.visible = id === 20;
    this.chelInt.visible = id === 21;
    this.starField.visible = s.light === "night";
    this.glowShell.visible = id === 10 || id === 11;
    this.glowShell.position.copy(cam.position);
    this.barePoles.visible = id === 13;
    // forest + camp + blast
    if (origin) {
      this.updateForest(id, t);
      this.charPatch.visible = this.charPatch.visible && id !== 17;
      this.canopy.visible = id !== 9;
    }
    const fireOn = id >= 3 && id <= 7 || id === 10;
    for (const sp of this.fireGlow) sp.visible = fireOn;
    for (const o of this.camp.children) if (o !== this.chair) o.visible = true;
    // chair tips at the bang
    const tip = smooth((t - BANG_T - 0.25) / 0.55);
    this.chair.rotation.z = -1.15 * tip;
    this.chair.visible = id === 7 && t < BANG_T + 1.4;
    // blast
    this.updateBlast(id, t);
    // dominoes and popper
    if (this.analog.visible) {
      const pop = id === 15 || id === 16 ? 60.35 : 99;
      const dt = t - pop;
      this.popperBurst.visible = dt >= 0 && dt < 1.0;
      if (this.popperBurst.visible) {
        this.popperBurst.scale.setScalar(1.3 + dt * 1.6);
        (this.popperBurst.material as THREE.SpriteMaterial).opacity = 0.55 * Math.sqrt(Math.max(0, 1 - dt));
      }
      this.popper.visible = t < pop + 0.1;
      for (const d of this.dominoes) {
        const dist = Math.abs(d.x);
        const k = smooth((t - (pop + 0.05 + dist * 0.22)) / 0.45);
        d.g.rotation.z = d.s * 1.45 * k;
      }
      this.analog.children.forEach((o) => {
        if (o.userData.i !== undefined) {
          const i = o.userData.i as number;
          const life = t - pop;
          o.visible = life > 0 && life < 1.6;
          if (o.visible) {
            o.position.set(ANALOG_X + ((i % 3) - 1) * 0.3 + Math.sin(i * 2.1) * life * 1.4, 2.7 + 2.2 * life - 4.9 * life * life, 0.35 + Math.cos(i * 1.7) * life * 0.8);
            o.rotation.set(life * (2 + i % 3), life * (3 + i % 4), life * 2);
          }
        }
      });
    }
    // observatory telescope tracking
    if (this.obs.visible) {
      const track = smooth((t - 75.6) / 3.0);
      this.telescope.rotation.set(0.2 + 0.35 * track, -0.9 + 0.75 * track, 0.5 - 0.15 * track);
    }
    // Chelyabinsk flash, glass and shards
    const chel = id === 20 || id === 21;
    this.flashSprite.visible = chel && t >= CHE_FLASH_T && t < CHE_FLASH_T + 2.5;
    if (this.flashSprite.visible) {
      const dt = t - CHE_FLASH_T;
      this.flashSprite.scale.setScalar(55 + dt * 22);
      (this.flashSprite.material as THREE.SpriteMaterial).opacity = Math.max(0, 1 - dt / 2.2);
    }
    if (id === 21) {
      const bt = t - CHE_GLASS_T;
      this.glass.visible = bt < 0;
      for (const sh of this.shards) {
        sh.m.visible = bt >= 0 && bt < 2.0;
        if (sh.m.visible) {
          const q = bt;
          sh.m.position.set(sh.m.position.x + sh.v.x * 0.016, sh.m.position.y + sh.v.y * 0.016 - 2.4 * q * q, sh.m.position.z + sh.v.z * 0.016);
          sh.m.rotation.set(q * sh.w.x, q * sh.w.y, q * sh.w.z);
        }
      }
    } else if (this.glass) {
      this.glass.visible = false;
      for (const sh of this.shards) sh.m.visible = false;
    }
    // cast
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const ci: CamInfo = { pos: cam.position, right, light: s.light };
    const st = stage(id, t, ci);
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const tint = s.light === "golden" ? "#ffcf9e" : s.light === "night" ? "#9fb6e8" : "#ffffff";
    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.2))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      if (a.mat.emissiveMap) a.mat.emissive.set(tint);
      a.mesh.castShadow = L.actorShadow;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const ef = this.fx(fi++);
      ef.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      ef.use(!!p.soft);
      ef.mesh.visible = true;
      ef.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) ef.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { ef.mesh.quaternion.copy(cam.quaternion); ef.mesh.rotateZ(p.rot ?? 0); }
      ef.mesh.scale.set(p.w, p.h, 1);
      fused.push(ef);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const ef of fused) ef.bind();
    return focus;
  }
}
