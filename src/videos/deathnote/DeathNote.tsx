// "Death Note" retelling (Persian narration, original character designs) in the flat-characters-in-a-3D-toon-world style. One three.js world (world.ts)
// posed per frame from the story timeline (story.ts). Post chain: InkPass -> lens blur (pre + main) -> bloom (HDR
// glows: eclipse, embers, sparks, brand) -> NEUTRAL tone map -> per-mood colour grade. Quality knobs: quality.ts.
import React, { useEffect, useLayoutEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { World, loadKit } from "./world";
import { InkPass, noInkFallback } from "./ink";
import { LensBlur, GrainEffect } from "./lensblur";
import { GradeEffect, GRADES, gradeFor } from "./grade";
import { Kit } from "./build";
import { TOTAL, SHOTS, layersAt, flashAt, whipAt } from "./story";
import { Q } from "./quality";

export const DEATHNOTE_FRAMES = TOTAL;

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

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("deathnote kit", { timeoutInMilliseconds: 400000 }));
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
    grade: new GradeEffect(GRADES.night, 1),
    grain: new GrainEffect({ amount: 0.02, cellPx: 1.5 }),
  }), [camera, scene, q.bloomIntensity]);
  useEffect(() => () => fx.ink.dispose(), [fx]);
  const post = useMemo(() => (
    <EffectComposer multisampling={q.msaa}>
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
  const target = world.update(id, f, cam, scene, renderH);
  noInkFallback(world.root);
  const s = SHOTS[id - 1];
  cam.getWorldDirection(fwd);
  fpt.copy(target);
  fx.lens.focus = Math.max(0.2, fpt.sub(cam.position).dot(fwd));
  // depth of field from the camera key (story.ts), eased between keys
  fx.lens.cInf = camDof(id, f);
  gradeFor(fx.grade, s.light);
  fx.grain.seed = f;
  return (
    <>
      <primitive object={world.root} dispose={null} />
      {post}
      <Warmup />
    </>
  );
};
import { camAt } from "./story";
const camDof = (id: number, f: number) => camAt(id, f).dof;

const ShotView: React.FC<{ id: number; kit: Kit; alpha: number }> = ({ id, kit, alpha }) => (
  <AbsoluteFill style={{ opacity: alpha }}>
    <ThreeCanvas width={1080} height={1920} dpr={Q().dpr} shadows gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
      camera={{ fov: 40, near: 0.05, far: 9000 }}>
      <Inner id={id} kit={kit} />
    </ThreeCanvas>
  </AbsoluteFill>
);

export const DeathNoteShort: React.FC = () => {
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
