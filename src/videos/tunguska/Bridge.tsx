// "The Forest That Fell Without a Crater": a ~92 s vertical short about Tunguska, 1908.
// One three.js world (world.ts) posed per frame from story.ts. Post chain: world ink -> thin-lens DOF ->
// bloom (emissive only) + neutral tone mapping + colour grade. Every pixel-sized parameter is specified at
// 1080x1920 and scaled by the output size, so review stills and the 2K master match.
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, getInputProps, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { World, loadKit } from "./world";
import { InkPass, noInkFallback } from "./ink";
import { LensBlur, GrainEffect } from "./lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "./grade";
import { Kit } from "./build";
import { TOTAL, SHOTS, layersAt, dofAt } from "./story";

export const TUNGUSKA_FRAMES = TOTAL;
export const DBG: { children?: number; shot?: number; fov?: number; pos?: string; err?: string } = {};

type PostToggles = { ink: boolean; lens: boolean; pre: boolean; bloom: boolean; grade: boolean; grain: boolean };
const toggles = (): PostToggles => ({ ink: true, lens: true, pre: true, bloom: true, grade: true, grain: false, ...((getInputProps() as { post?: Partial<PostToggles> }).post ?? {}) });

const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.48, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};

const fwd = new THREE.Vector3(), fpt = new THREE.Vector3();

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("tunguska kit"));
  useEffect(() => { loadKit().then((k) => { setKit(k); continueRender(handle); }).catch((e) => console.warn("kit-fail", String(e))); }, [handle]);
  return kit;
};

const Inner: React.FC<{ id: number; kit: Kit }> = ({ id, kit }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const built = useMemo(() => { try { return { w: new World(kit) }; } catch (e) { return { e: String((e as Error)?.stack ?? e) }; } }, [kit]);
  const world = built.w;
  const target = useMemo(() => new THREE.Vector3(), []);
  const on = useMemo(toggles, []);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
    lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }),
    bloom: makeBloom(),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect(GRADES.day, GRADE_STRENGTH.day),
    grain: new GrainEffect({ amount: 0.025, cellPx: 1.5 }),
  }), [camera, scene]);
  useEffect(() => () => fx.ink.dispose(), [fx]);
  const post = useMemo(() => (
    <EffectComposer multisampling={4}>
      {on.ink ? <primitive object={fx.ink} dispose={null} /> : null}
      {on.lens && on.pre ? <primitive object={fx.lens.pre} dispose={null} /> : null}
      {on.lens ? <primitive object={fx.lens.main} dispose={null} /> : null}
      {on.bloom ? <primitive object={fx.bloom} dispose={null} /> : null}
      <primitive object={fx.tone} dispose={null} />
      {on.grade ? <primitive object={fx.grade} dispose={null} /> : null}
      {on.grain ? <primitive object={fx.grain} dispose={null} /> : null}
    </EffectComposer>
  ), [fx, on]);
  if (built.e) { DBG.err = built.e; return null; }
  DBG.children = world.root.children.length;
  DBG.shot = id;
  const cam = camera as THREE.PerspectiveCamera;
  target.copy(world!.update(id, f, cam, scene));
  DBG.pos = `${cam.position.x.toFixed(1)},${cam.position.y.toFixed(1)},${cam.position.z.toFixed(1)} fov ${cam.fov.toFixed(0)}`;
  noInkFallback(world.root);
  const d = dofAt(f);
  cam.getWorldDirection(fwd);
  if (d.focus) fpt.set(...d.focus(f)); else fpt.copy(target);
  fx.lens.focus = Math.max(0.3, fpt.sub(cam.position).dot(fwd));
  fx.lens.cInf = d.cInf;
  gradeFor(fx.grade, SHOTS[id - 1].light);
  fx.grain.seed = f;
  return (
    <>
      <primitive object={world!.root} dispose={null} />
      {post}
    </>
  );
};

const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;
const ShotView: React.FC<{ id: number; kit: Kit; alpha: number }> = ({ id, kit, alpha }) => (
  <AbsoluteFill style={{ opacity: alpha }}>
    <ThreeCanvas width={1080} height={1920} {...(dprOverride() ? { dpr: dprOverride() } : {})} shadows gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
      camera={{ fov: 40, near: 0.2, far: 2400 }}>
      <Inner id={id} kit={kit} />
    </ThreeCanvas>
  </AbsoluteFill>
);

const Diag: React.FC<{ f: number }> = ({ f }) => {
  const [info, setInfo] = React.useState("probing");
  React.useEffect(() => {
    let glv = "NONE", err = "";
    try {
      const c = document.createElement("canvas");
      const gl = (c.getContext("webgl2") || c.getContext("webgl")) as WebGLRenderingContext | null;
      glv = gl ? String(gl.getParameter(gl.VERSION)) : "NONE";
    } catch (e) { err = String(e); }
    const cv = Array.from(document.querySelectorAll("canvas")).map((x) => `${x.width}x${x.height}`).join(",") || "none";
    setInfo(`webgl=${glv} ${err}\ncanvases=${cv}\nshot=${DBG.shot ?? "-"} kids=${DBG.children ?? "-"}\npos=${DBG.pos ?? "-"}\nerr=${(DBG.err ?? "").slice(0, 500)}`);
  }, [f]);
  return (
    <AbsoluteFill style={{ color: "#00ff66", fontFamily: "monospace", fontSize: 34, padding: 20, lineHeight: 1.25, background: "rgba(0,0,0,.6)", whiteSpace: "pre-wrap" }}>
      {`f=${f}\n`}{info}
    </AbsoluteFill>
  );
};

export const TunguskaShort: React.FC = () => {
  const f = useCurrentFrame();
  const kit = useKit();
  if (!kit) return null;
  return (
    <AbsoluteFill style={{ background: "#14202e" }}>
      {layersAt(f).map((l, i) => <ShotView key={i ? "over" : "base"} id={l.id} kit={kit} alpha={l.alpha} />)}
      {(getInputProps() as { diag?: boolean }).diag ? <Diag f={f} /> : null}
    </AbsoluteFill>
  );
};
