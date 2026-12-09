// "The Forest That Fell Without a Crater" (Tunguska, 30 June 1908): timeline of a ~91.9 s vertical short,
// every cut timed to voice/words.json (229 words, last end 91.7 s).
// One world, several far-apart sets: taiga at the origin (epicentre 0,0,0; camp -95,0,30; izba -160,0,42),
// London at x=-300, the domino table at x=-420, the observatory at x=-540, Chelyabinsk at x=-660.
// Hard cuts only (no cross-dissolve), slow glides and creeping holds.
export const FPS = 30;
export const TOTAL = 2757; // 91.9 s: the narration's exact length (last word ends 91.7 s)
export type V3 = [number, number, number];

// ---------------- the place ----------------
export const EPI: V3 = [0, 0, 0];
export const CAMP: V3 = [-95, 0, 30];
export const IZBA: V3 = [-160, 0, 42];
export const LONDON_X = -300;
export const ANALOG_X = -420;
export const OBS_X = -540;
export const CHEL_X = -660;
export const RIVER_Z = 55;
export const FOREST_R = 165;

/** close lenses rack focus to these points (eyes / action, not ground) */
export const FOCUS = {
  camp: [-96, 1.4, 30] as V3,
  herder: [-96, 1.35, 31] as V3,
  farmer: [-149, 1.55, 39] as V3,
  seated: [-158.4, 1.25, 42] as V3,
  logs: [0, 0.8, 0] as V3,
  glowCamp: [-97, 1.2, 31] as V3,
  london: [-300, 1.55, 2] as V3,
  empty: [0, 2, 10] as V3,
  expedition: [-1, 1.2, 1] as V3,
  dominoes: [-420, 1.55, 1] as V3,
  burst: [0, 16, 0] as V3,
  dome: [-540, 3.6, 8] as V3,
  street: [-660, 1.5, 3] as V3,
  window: [-660, 2.0, 6] as V3,
  sky: [-540, 18, 20] as V3,
};

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;

// ---------------- story physics (tau = story seconds; id lets flashback shots replay the fall) ----------------
export const BURST_T = 3.2;     // "exploded"
export const FALL_T = 5.8;      // "flattened"
export const FALL_DUR = 1.7;
export const FALL2_T = 35.2;    // "Trees fell outward"
export const FALL3_T = 70.3;    // "the shock did the work"
export const CHAR_R = 15;       // burnt / stripped centre
export const FLAT_R = 62;       // trees inside this radius go down
export const BANG_T = 32.35;    // farmer's izba hit
export const CHE_FLASH_T = 81.25;
export const CHE_GLASS_T = 84.0;
export const OBS_TRACK_T = 76.0;

/** direction of the shock for a point: radial, away from the epicentre */
export const radial = (x: number, z: number) => {
  const d = Math.hypot(x - EPI[0], z - EPI[2]) || 1;
  return { x: (x - EPI[0]) / d, z: (z - EPI[2]) / d, r: d };
};
/** 0 = upright, 1 = flat; wavefront travels outward from the epicentre at c m/s after t0 */
export const fallAt = (tau: number, t0: number, x: number, z: number) => {
  const r = Math.hypot(x - EPI[0], z - EPI[2]);
  if (r > FLAT_R) return 0;
  const dt = tau - (t0 + r / 55);
  return smooth(dt / 0.55);
};
/** blast ring radius (visual) for one of the three replay beats */
export const ringAt = (tau: number, t0: number) => Math.max(0, (tau - t0) * 42);

// ---------------- shots ----------------
export type Light = "day" | "golden" | "night";
export type Crowd = "none" | "camp" | "closeCamp" | "farmerOut" | "farmerIn" | "village" | "london" | "expedition" | "domino" | "observatory" | "street" | "apartment" | "watchSky";
export type ShotDef = { id: number; a: number; b: number; light: Light; crowd: Crowd; tau: (t: number) => number };
export const SHOTS: ShotDef[] = [
  // 1   0- 250 hook: dawn aerial, fireball, the forest goes down
  { id: 1, a: 0, b: 250, light: "golden", crowd: "none", tau: (t) => t },
  // 2 250- 340 "There is no crater" - low over the radial carpet
  { id: 2, a: 250, b: 340, light: "day", crowd: "none", tau: (t) => t },
  // 3 340- 510 "7 in the morning ... beside the river" - the camp
  { id: 3, a: 340, b: 510, light: "golden", crowd: "camp", tau: (t) => t },
  // 4 510- 647 "the only people for miles" - herders and reindeer
  { id: 4, a: 510, b: 647, light: "golden", crowd: "closeCamp", tau: (t) => t },
  // 5 647- 780 "First came a fireball brighter than the sun"
  { id: 5, a: 647, b: 780, light: "golden", crowd: "watchSky", tau: (t) => t },
  // 6 780- 959 "a farmer 40 miles away ... heat ... shirt"
  { id: 6, a: 780, b: 959, light: "golden", crowd: "farmerOut", tau: (t) => t },
  // 7 959-1056 "Then the bang threw him out of his chair"
  { id: 7, a: 959, b: 1056, light: "golden", crowd: "farmerIn", tau: (t) => t },
  // 8 1056-1170 "Trees fell outward for 15 miles, 80 million"
  { id: 8, a: 1056, b: 1170, light: "day", crowd: "none", tau: (t) => t },
  // 9 1170-1264 "all pointing away from the same spot"
  { id: 9, a: 1170, b: 1264, light: "day", crowd: "none", tau: (t) => t },
  // 10 1264-1360 "the flash was seen 500 miles away" - village under a glowing sky
  { id: 10, a: 1264, b: 1360, light: "night", crowd: "village", tau: (t) => t },
  // 11 1360-1461 "In London, people read newspapers at midnight"
  { id: 11, a: 1360, b: 1461, light: "night", crowd: "london", tau: (t) => t },
  // 12 1461-1570 "Luckily, it happened over empty forest"
  { id: 12, a: 1461, b: 1570, light: "day", crowd: "none", tau: (t) => t },
  // 13 1570-1758 "Unluckily ... no crater at all" - the 1927 expedition
  { id: 13, a: 1570, b: 1758, light: "day", crowd: "expedition", tau: (t) => t },
  // 14 1758-1802 "Here is the trick" - the table
  { id: 14, a: 1758, b: 1802, light: "day", crowd: "domino", tau: (t) => t },
  // 15 1802-1895 "Set off a party popper above a row of dominoes"
  { id: 15, a: 1802, b: 1895, light: "day", crowd: "domino", tau: (t) => t },
  // 16 1895-2053 "It never touches them ... all pointing away"
  { id: 16, a: 1895, b: 2053, light: "day", crowd: "domino", tau: (t) => t },
  // 17 2053-2108 "That is an airburst"
  { id: 17, a: 2053, b: 2108, light: "golden", crowd: "none", tau: (t) => t },
  // 18 2108-2245 "the rock broke high ... shock did the work"
  { id: 18, a: 2108, b: 2245, light: "golden", crowd: "none", tau: (t) => t },
  // 19 2245-2378 "astronomers started hunting"
  { id: 19, a: 2245, b: 2378, light: "night", crowd: "observatory", tau: (t) => t },
  // 20 2378-2483 "In 2013 ... Chelyabinsk" - the flash
  { id: 20, a: 2378, b: 2483, light: "day", crowd: "street", tau: (t) => t },
  // 21 2483-2662 "the shockwave broke the windows ... people rushing to watch"
  { id: 21, a: 2483, b: 2662, light: "day", crowd: "apartment", tau: (t) => t },
  // 22 2662-2757 "Nobody saw that one coming either"
  { id: 22, a: 2662, b: TOTAL, light: "night", crowd: "watchSky", tau: (t) => t },
];
export const XFADE: Record<number, number> = {};
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number) => [{ id: shotAt(f).id, alpha: 1 }];

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const T = (f: number) => f / FPS;
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });

// 1: aerial over the taiga, closing on the epicentre as the light goes up
const S1a = (f: number) => dolly([92, 46, 118], [0, 4, 0], pushK(f, 0, 0.0009, 0.002, 40), { fov: 50, roll: 0.02 });
const S1b = (f: number) => dolly([48, 28, 70], [0, 7, 0], pushK(f, 96, 0.0016), { fov: 46, roll: -0.03 });
const S1c = (f: number) => dolly([26, 15, 38], [0, 7, 0], pushK(f, 170, 0.0022), { fov: 42, roll: 0.035 });
// 2: low over the radial carpet
const S2a = (f: number) => dolly([38, 11, 43], [-4, 0.8, -4], pushK(f, 250, 0.0015), { fov: 48 });
const S2b = (f: number) => dolly([18, 6.2, 22], [0, 0.7, 0], pushK(f, 295, 0.0018), { fov: 42, roll: 0.03 });
// 3: the camp wide, river behind
const S3a = (f: number) => dolly([-86.5, 3.2, 18.5], [-97, 1.4, 31], pushK(f, 340, 0.0013), { fov: 46, roll: -0.02 });
const S3b = (f: number) => dolly([-88, 2.7, 20], [-96, 1.2, 30], pushK(f, 430, 0.0018), { fov: 40, roll: 0.03 });
// 4: herder close
const S4a = (f: number) => dolly([-90.5, 1.75, 26.5], FOCUS.herder, pushK(f, 510, 0.0016), { fov: 38 });
const S4b = (f: number) => dolly([-93.0, 1.45, 28.2], FOCUS.herder, pushK(f, 585, 0.0021, 0.003, 26), { fov: 32, roll: -0.03 });
// 5: the fireball from the camp, people as silhouettes
const S5a = (f: number) => dolly([-91, 2.4, 24], [-35, 15, 9], pushK(f, 647, 0.0014), { fov: 44, roll: 0.02 });
const S5b = (f: number) => dolly([-88, 2.0, 27], [-26, 17, 7], pushK(f, 710, 0.0018), { fov: 38, roll: -0.03 });
// 6: the farmer outside, shielding his eyes; heat shimmer
const S6a = (f: number) => dolly([-154.5, 1.8, 35.5], FOCUS.farmer, pushK(f, 780, 0.0014), { fov: 40 });
const S6b = (f: number) => dolly([-151.6, 1.6, 37.2], FOCUS.farmer, pushK(f, 860, 0.0019, 0.0025, 30), { fov: 34, roll: 0.03 });
// 7: inside the izba, the bang and the chair
const S7a = (f: number) => dolly([-163.4, 2.1, 39.7], FOCUS.seated, pushK(f, 959, 0.0015), { fov: 42 });
const S7b = (f: number) => dolly([-162.2, 1.8, 40.3], FOCUS.seated, pushK(f, 990, 0.0024, 0.004, 28), { fov: 36, roll: -0.06 });
// 8: aerial radial fall
const S8a = (f: number) => dolly([34, 16, 46], [0, 2, 0], pushK(f, 1056, 0.0013), { fov: 50, roll: 0.03 });
const S8b = (f: number) => dolly([20, 9, 27], [0, 1.5, 0], pushK(f, 1120, 0.0020), { fov: 44, roll: -0.04 });
// 9: low among the fallen trunks
const S9a = (f: number) => dolly([8, 2.2, 8], [30, 1.3, 30], pushK(f, 1170, 0.0015), { fov: 48, roll: 0.02 });
const S9b = (f: number) => dolly([2, 1.5, 2], [18, 1.0, 18], pushK(f, 1220, 0.0018, 0.002, 30), { fov: 42, roll: -0.05 });
// 10: the village under the glowing night sky
const S10a = (f: number) => dolly([-84, 3.4, 16], [-97, 1.2, 31], pushK(f, 1264, 0.0012), { fov: 48, roll: -0.02 });
const S10b = (f: number) => dolly([-90, 2.3, 23], [FOCUS.glowCamp[0], 1.2, 31], pushK(f, 1310, 0.0017), { fov: 40, roll: 0.03 });
// 11: London street
const S11a = (f: number) => dolly([-300, 1.85, -5.5], [LONDON_X, 1.55, 2], pushK(f, 1360, 0.0013), { fov: 40 });
const S11b = (f: number) => dolly([-299.5, 1.55, -2.6], [LONDON_X, 1.55, 2], pushK(f, 1420, 0.0018), { fov: 34, roll: 0.02 });
// 12: empty forest wide
const S12a = (f: number) => dolly([70, 26, 86], [0, 2, 12], pushK(f, 1461, 0.0011), { fov: 52, roll: -0.02 });
const S12b = (f: number) => dolly([38, 16, 48], [0, 2, 8], pushK(f, 1510, 0.0017), { fov: 44, roll: 0.03 });
// 13: the 1927 expedition in the bog
const S13a = (f: number) => dolly([-11, 2.2, 14], [0, 1.2, 0], pushK(f, 1570, 0.0013), { fov: 46 });
const S13b = (f: number) => dolly([-5.5, 1.6, 8], [0, 0.8, 0], pushK(f, 1660, 0.0017), { fov: 38, roll: 0.03 });
const S13c = (f: number) => dolly([-2.4, 1.35, 4], [0, 0.45, 0], pushK(f, 1715, 0.0020, 0.0025, 26), { fov: 32, roll: -0.04 });
// 14-16: the domino table
const S14a = (f: number) => dolly([-426.5, 2.8, -5.0], [ANALOG_X, 1.7, 0.35], pushK(f, 1758, 0.0012), { fov: 46 });
const S15a = (f: number) => dolly([-425.6, 2.5, -4.2], [ANALOG_X, 1.75, 0.35], pushK(f, 1802, 0.0016), { fov: 40, roll: 0.02 });
const S15b = (f: number) => dolly([-424.6, 2.2, -3.4], [ANALOG_X, 1.7, 0.35], pushK(f, 1840, 0.0020), { fov: 36, roll: -0.03 });
const S16a = (f: number) => dolly([-425.5, 2.8, -4.0], [ANALOG_X, 1.3, 0.35], pushK(f, 1895, 0.0014), { fov: 42, roll: -0.02 });
const S16b = (f: number) => dolly([-423.8, 2.6, -2.2], [ANALOG_X, 1.15, 0.35], pushK(f, 1960, 0.0018), { fov: 40, roll: 0.04 });
// 17-18: the airburst over the forest
const S17a = (f: number) => dolly([-12, 3.4, 30], [0, 19, 0], pushK(f, 2053, 0.0013), { fov: 54, roll: 0.02 });
const S17b = (f: number) => dolly([-7, 2.6, 22], [0, 18, 0], pushK(f, 2085, 0.0018), { fov: 46, roll: -0.04 });
const S18a = (f: number) => dolly([19, 3.2, 32], [0, 6, 0], pushK(f, 2108, 0.0012), { fov: 52, roll: -0.03 });
const S18b = (f: number) => dolly([11, 2.2, 19], [0, 3.5, 0], pushK(f, 2170, 0.0018), { fov: 44, roll: 0.04 });
// 19: the observatory
const S19a = (f: number) => dolly([-540, 3.4, -16], [OBS_X, 4.0, 7], pushK(f, 2245, 0.0012), { fov: 46, roll: -0.02 });
const S19b = (f: number) => dolly([-536, 3.0, -10], [OBS_X, 4.2, 7], pushK(f, 2300, 0.0017), { fov: 38, roll: 0.03 });
// 20: Chelyabinsk street
const S20a = (f: number) => dolly([-660, 1.9, -9], [CHEL_X, 2.2, 5], pushK(f, 2378, 0.0013), { fov: 44, roll: 0.02 });
const S20b = (f: number) => dolly([-658, 1.7, -5], [CHEL_X, 2.0, 5], pushK(f, 2420, 0.0019, 0.003, 28), { fov: 38, roll: -0.03 });
// 21: apartment window
const S21a = (f: number) => dolly([-660.5, 2.0, 0.8], [-659.8, 2.2, 5.8], pushK(f, 2483, 0.0012), { fov: 46 });
const S21b = (f: number) => dolly([-660.2, 1.9, 1.8], [-659.7, 2.15, 5.8], pushK(f, 2530, 0.0020, 0.003, 30), { fov: 42, roll: 0.03 });
// 22: the empty night sky over the observatory
const S22a = (f: number) => dolly([-540, 4.2, -22], [OBS_X, 10, 16], pushK(f, 2662, 0.0010), { fov: 50, roll: -0.02 });
const S22b = (f: number) => dolly([-540, 4.8, -17], [OBS_X, 12, 20], pushK(f, 2700, 0.0014), { fov: 44, roll: 0.03 });

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1a }, { f: 96, dur: 40, s: S1b }, { f: 170, dur: 34, s: S1c }],
  2: [{ f: 250, s: S2a }, { f: 295, dur: 26, s: S2b }],
  3: [{ f: 340, s: S3a }, { f: 430, dur: 30, s: S3b }],
  4: [{ f: 510, s: S4a }, { f: 585, dur: 26, s: S4b }],
  5: [{ f: 647, s: S5a }, { f: 710, dur: 30, s: S5b }],
  6: [{ f: 780, s: S6a }, { f: 860, dur: 32, s: S6b }],
  7: [{ f: 959, s: S7a }, { f: 990, dur: 26, s: S7b }],
  8: [{ f: 1056, s: S8a }, { f: 1120, dur: 28, s: S8b }],
  9: [{ f: 1170, s: S9a }, { f: 1220, dur: 30, s: S9b }],
  10: [{ f: 1264, s: S10a }, { f: 1310, dur: 28, s: S10b }],
  11: [{ f: 1360, s: S11a }, { f: 1420, dur: 30, s: S11b }],
  12: [{ f: 1461, s: S12a }, { f: 1510, dur: 30, s: S12b }],
  13: [{ f: 1570, s: S13a }, { f: 1660, dur: 30, s: S13b }, { f: 1715, dur: 28, s: S13c }],
  14: [{ f: 1758, s: S14a }],
  15: [{ f: 1802, s: S15a }, { f: 1840, dur: 26, s: S15b }],
  16: [{ f: 1895, s: S16a }, { f: 1960, dur: 30, s: S16b }],
  17: [{ f: 2053, s: S17a }, { f: 2085, dur: 20, s: S17b }],
  18: [{ f: 2108, s: S18a }, { f: 2170, dur: 28, s: S18b }],
  19: [{ f: 2245, s: S19a }, { f: 2300, dur: 30, s: S19b }],
  20: [{ f: 2378, s: S20a }, { f: 2420, dur: 28, s: S20b }],
  21: [{ f: 2483, s: S21a }, { f: 2530, dur: 28, s: S21b }],
  22: [{ f: 2662, s: S22a }, { f: 2700, dur: 30, s: S22b }],
};

// impact kicks: 7-frame sign-flipping image offsets
const KICKS: [number, number][] = [
  [BURST_T, 2.0], [BURST_T + 0.7, 1.2], [BANG_T + 0.35, 1.5], [BANG_T + 0.95, 0.9],
  [CHE_GLASS_T, 1.6], [CHE_GLASS_T + 0.55, 0.8],
];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(T(f));
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};

// ---------------- lens: depth of field (thin lens) ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 0 },
  { f: 250, cInf: 10 },
  { f: 340, cInf: 12, focus: () => FOCUS.camp },
  { f: 430, cInf: 10 },
  { f: 510, cInf: 0 },
  { f: 585, cInf: 14, focus: () => FOCUS.herder },
  { f: 647, cInf: 0 },
  { f: 710, cInf: 9 },
  { f: 780, cInf: 12, focus: () => FOCUS.farmer },
  { f: 860, cInf: 15, focus: () => FOCUS.farmer },
  { f: 959, cInf: 12, focus: () => FOCUS.seated },
  { f: 990, cInf: 16, focus: () => FOCUS.seated },
  { f: 1056, cInf: 0 },
  { f: 1120, cInf: 9 },
  { f: 1170, cInf: 10 },
  { f: 1220, cInf: 14, focus: () => [24, 1.0, 24] as V3 },
  { f: 1264, cInf: 0 },
  { f: 1310, cInf: 11, focus: () => FOCUS.glowCamp },
  { f: 1360, cInf: 9, focus: () => FOCUS.london },
  { f: 1420, cInf: 14, focus: () => FOCUS.london },
  { f: 1461, cInf: 0 },
  { f: 1510, cInf: 8 },
  { f: 1570, cInf: 0 },
  { f: 1660, cInf: 10, focus: () => FOCUS.expedition },
  { f: 1715, cInf: 15, focus: () => FOCUS.expedition },
  { f: 1758, cInf: 0 },
  { f: 1802, cInf: 10, focus: () => FOCUS.dominoes },
  { f: 1840, cInf: 15, focus: () => FOCUS.dominoes },
  { f: 1895, cInf: 0 },
  { f: 1960, cInf: 13, focus: () => FOCUS.dominoes },
  { f: 2053, cInf: 0 },
  { f: 2085, cInf: 9, focus: () => FOCUS.burst },
  { f: 2108, cInf: 0 },
  { f: 2170, cInf: 8 },
  { f: 2245, cInf: 10, focus: () => FOCUS.dome },
  { f: 2300, cInf: 14, focus: () => FOCUS.dome },
  { f: 2378, cInf: 0 },
  { f: 2420, cInf: 10, focus: () => FOCUS.street },
  { f: 2483, cInf: 0 },
  { f: 2530, cInf: 12, focus: () => [-659.5, 2.1, 4.6] as V3 },
  { f: 2662, cInf: 0 },
  { f: 2700, cInf: 8, focus: () => FOCUS.sky },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
export const focusAt = (id: number, f: number): V3 => {
  const d = dofAt(f);
  return d.focus ? d.focus(f) : camAt(id, f).look;
};
