// "Berserk Part 1" (Persian narration) in the flat-characters-in-a-3D-toon-world style. One three.js world (world.ts)
// posed per frame from the story timeline (story.ts). Post chain: InkPass -> lens blur (pre + main) -> bloom (HDR
// glows: eclipse, embers, sparks, brand) -> NEUTRAL tone map -> per-mood colour grade. Quality knobs: quality.ts.
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, getRemotionEnvironment, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import type { EffectComposer as PPComposer } from "postprocessing";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";
import { World, loadKit } from "./world";
import { InkPass, noInkFallback } from "./ink";
import { LensBlur, GrainEffect } from "./lensblur";
import { GradeEffect, GRADES, gradeFor } from "./grade";
import { Kit } from "./build";
import { TOTAL, SHOTS, layersAt, flashAt, whipAt } from "./story";
import { Q } from "./quality";

export const BERSERK_FRAMES = TOTAL;

/** EffectComposer draws nothing on its first advance: hold every first frame for three warm-up advances (Hark fix) */
const Warmup: React.FC = () => {
  const { advance } = useThree();
  useLayoutEffect(() => {
    const h = delayRender("composer warm-up");
    let n = 0;
    const step = () => { advance(performance.now()); if (++n < 3) requestAnimationFrame(step); else continueRender(h); };
    requestAnimationFrame(step);
  }, [advance]);
  return null;
};

const fwd = new THREE.Vector3(), fpt = new THREE.Vector3();

// ---------------- real motion blur (opt-in, quality.ts motionBlur) ----------------
// Sub-frame accumulation inside the ONE WebGL canvas: after the composer has drawn frame f, the scene is re-posed at
// `n` fractional times spread over the shutter (centred on f), each full post-processed render is copied off the
// drawing buffer and added (weight 1/n) into a half-float target, and the average is written back to the canvas.
// Why not <HtmlInCanvasMotionBlur>/<CameraMotionBlur>: they mount the whole child tree once per sample, i.e. n+1
// WebGL contexts each building the full world (Chrome caps live contexts at ~16, crossfades double it), the samples
// cross hard cuts, and the HTML-in-canvas capture shifted our canvas colours (alpha). See docs/MOTION_BLUR.md.
const MB_VERT = "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
class Accum {
  rt: THREE.WebGLRenderTarget | null = null;
  grab: THREE.FramebufferTexture | null = null;
  add = new FullScreenQuad(new THREE.ShaderMaterial({
    uniforms: { tex: { value: null }, w: { value: 1 } }, vertexShader: MB_VERT,
    fragmentShader: "uniform sampler2D tex; uniform float w; varying vec2 vUv; void main() { gl_FragColor = texture2D(tex, vUv) * w; }",
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, depthTest: false, depthWrite: false,
  }));
  out = new FullScreenQuad(new THREE.ShaderMaterial({
    uniforms: { tex: { value: null } }, vertexShader: MB_VERT,
    fragmentShader: "uniform sampler2D tex; varying vec2 vUv; void main() { gl_FragColor = texture2D(tex, vUv); }",
    blending: THREE.NoBlending, depthTest: false, depthWrite: false,
  }));
  ensure(w: number, h: number) {
    if (this.rt && this.rt.width === w && this.rt.height === h) return;
    this.dispose();
    this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.grab = new THREE.FramebufferTexture(w, h);
    (this.add.material as THREE.ShaderMaterial).uniforms.tex.value = this.grab;
    (this.out.material as THREE.ShaderMaterial).uniforms.tex.value = this.rt.texture;
  }
  dispose() { this.rt?.dispose(); this.grab?.dispose(); this.rt = null; this.grab = null; }
}
const mbA = new THREE.Vector3(), mbB = new THREE.Vector3();
/** samples for frame f: about one per 2 px of camera smear over the shutter (adaptive), within [minSamples, samples] */
const mbSamples = (id: number, f: number, outH: number) => {
  const mb = Q().motionBlur;
  if (!mb.enabled || mb.shutterAngle <= 0 || mb.samples <= 1) return 1;
  if (mb.disabledInPreview && !getRemotionEnvironment().isRendering) return 1;
  if (!mb.adaptive) return Math.round(mb.samples);
  const h = mb.shutterAngle / 720, a = camAt(id, f - h, Q().shake, f), b = camAt(id, f + h, Q().shake, f);
  mbA.set(a.look[0] - a.pos[0], a.look[1] - a.pos[1], a.look[2] - a.pos[2]);
  mbB.set(b.look[0] - b.pos[0], b.look[1] - b.pos[1], b.look[2] - b.pos[2]);
  const dist = Math.max(0.3, mbA.length());
  const ang = mbA.angleTo(mbB) + Math.abs(b.roll - a.roll) * 0.5 + Math.hypot(b.pos[0] - a.pos[0], b.pos[1] - a.pos[1], b.pos[2] - a.pos[2]) / dist;
  const fov = (a.fov * Math.PI) / 180, px = (ang / fov) * outH + (Math.abs(b.fov - a.fov) / a.fov) * outH * 0.5;
  return Math.max(Math.round(mb.minSamples), Math.min(Math.round(mb.samples), Math.ceil(px / 2)));
};

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("berserk kit", { timeoutInMilliseconds: 400000 }));
  useEffect(() => { loadKit().then((k) => { setKit(k); continueRender(handle); }); }, [handle]);
  return kit;
};

const Inner: React.FC<{ id: number; kit: Kit }> = ({ id, kit }) => {
  const f = useCurrentFrame();
  const { camera, scene, gl } = useThree();
  const world = useMemo(() => new World(kit), [kit]);
  const q = Q();
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
    lens: new LensBlur({ maxCoC: 26, nearScale: 1.2 }),
    bloom: new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: q.bloomIntensity, luminanceThreshold: 0.95, luminanceSmoothing: 0.25, mipmapBlur: true, levels: 7, radius: 0.7 }),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect(GRADES.battle, 1),
    grain: new GrainEffect({ amount: 0.02, cellPx: 1.5 }),
  }), [camera, scene, q.bloomIntensity]);
  useEffect(() => () => fx.ink.dispose(), [fx]);
  const post = useMemo(() => (ref: React.RefObject<PPComposer | null>) => (
    <EffectComposer ref={ref as React.Ref<PPComposer>} multisampling={q.msaa}>
      {q.ink ? <primitive object={fx.ink} dispose={null} /> : null}
      {q.lens ? <primitive object={fx.lens.pre} dispose={null} /> : null}
      {q.lens ? <primitive object={fx.lens.main} dispose={null} /> : null}
      {q.bloom ? <primitive object={fx.bloom} dispose={null} /> : null}
      <primitive object={fx.tone} dispose={null} />
      {q.grade ? <primitive object={fx.grade} dispose={null} /> : null}
      {q.grain ? <primitive object={fx.grain} dispose={null} /> : null}
    </EffectComposer>
  ), [fx, q]);
  const cam = camera as THREE.PerspectiveCamera;
  const renderH = gl.domElement.height || 1920 * q.dpr;
  const s = SHOTS[id - 1];
  /** pose the world, camera and lens for time t (fRef = the whole frame being exposed; t = fRef without blur) */
  const pose = (t: number, fRef: number) => {
    const target = world.update(id, t, cam, scene, renderH, fRef);
    noInkFallback(world.root);
    cam.getWorldDirection(fwd);
    fpt.copy(target);
    fx.lens.focus = Math.max(0.2, fpt.sub(cam.position).dot(fwd));
    // depth of field from the camera key (story.ts), eased between keys
    fx.lens.cInf = camDof(id, t, fRef);
  };
  pose(f, f);
  gradeFor(fx.grade, s.light);
  fx.grain.seed = f;
  const composerRef = useRef<PPComposer>(null);
  const acc = useMemo(() => new Accum(), []);
  useEffect(() => () => acc.dispose(), [acc]);
  // priority 2 = right after the EffectComposer (priority 1) has drawn frame f
  useFrame(() => {
    const composer = composerRef.current;
    if (!q.motionBlur.enabled || !composer) return;
    const n = mbSamples(id, f, 1920);
    if (n <= 1) return;
    const W = gl.domElement.width, H = gl.domElement.height;
    acc.ensure(W, H);
    const autoClear = gl.autoClear, cc = gl.getClearColor(new THREE.Color()), ca = gl.getClearAlpha();
    gl.setRenderTarget(acc.rt); gl.setClearColor(0x000000, 0); gl.clear(true, false, false); gl.setClearColor(cc, ca);
    const span = q.motionBlur.shutterAngle / 360;
    (acc.add.material as THREE.ShaderMaterial).uniforms.w.value = 1 / n;
    for (let i = 0; i < n; i++) {
      pose(f + ((i + 0.5) / n - 0.5) * span, f);
      gl.setRenderTarget(null); gl.autoClear = true;
      composer.render(0);
      gl.setRenderTarget(null); gl.copyFramebufferToTexture(acc.grab!);
      gl.setRenderTarget(acc.rt); gl.autoClear = false;
      acc.add.render(gl);
    }
    gl.setRenderTarget(null); gl.autoClear = false;
    acc.out.render(gl);
    gl.autoClear = autoClear;
    pose(f, f);
  }, 2);
  return (
    <>
      <primitive object={world.root} dispose={null} />
      {post(composerRef)}
      <Warmup />
    </>
  );
};
import { camAt } from "./story";
const camDof = (id: number, f: number, fRef = f) => camAt(id, f, 1, fRef).dof;

const ShotView: React.FC<{ id: number; kit: Kit; alpha: number }> = ({ id, kit, alpha }) => (
  <AbsoluteFill style={{ opacity: alpha }}>
    <ThreeCanvas width={1080} height={1920} dpr={Q().dpr} shadows gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
      camera={{ fov: 40, near: 0.05, far: 9000 }}>
      <Inner id={id} kit={kit} />
    </ThreeCanvas>
  </AbsoluteFill>
);

export const BerserkShort: React.FC = () => {
  const f = useCurrentFrame();
  const kit = useKit();
  if (!kit) return null;
  const flash = flashAt(f), wh = whipAt(f), blur = wh.k > 0 ? Q().whipBlur * wh.k : 0;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill style={blur > 0.5 ? { filter: `blur(${blur.toFixed(1)}px)` } : undefined}>
        {layersAt(f).map((l, i) => <ShotView key={i ? "over" : "base"} id={l.id} kit={kit} alpha={l.alpha} />)}
      </AbsoluteFill>
      {flash.a > 0 && <AbsoluteFill style={{ background: flash.c, opacity: flash.a, mixBlendMode: "screen" }} />}
    </AbsoluteFill>
  );
};
