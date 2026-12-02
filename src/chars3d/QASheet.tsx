// Chars3DQA: the chars3d QA contact sheet. 90 frames, 3 pages x 6 cells (2 columns x 3 shelves), one QA scene per cell
// (src/chars3d/qaScenes.ts: holding props one- and two-handed, reach, point, wave, hug, cower, hammer, walk, run, a
// pose track). Each page animates over its 30 frames. Labels are a DOM overlay. No DOF (faces stay sharp).
// Stills: node scripts/chars3d-qa.mjs --stills 12,42,72 0.5   (numeric check: node scripts/chars3d-qa.mjs)
import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { lookPreset, shotKey, LookFX, KeyRig, keyDir, setStickerFromPreset, KEYS } from "../look";
import { Char3DPool } from "./cast";
import { toonMat, setChars3DViewport } from "./mat";
import { QA_SCENES, QA_PAGES, makeQAProps, type QAProps } from "./qaScenes";

export const CHARS3D_QA_FRAMES = QA_PAGES * 30;
const COLS = [-0.6, 0.6], ROWS = [2.84, 1.42, 0]; // cell origins (x, shelf y)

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
const cellOf = (i: number) => new THREE.Vector3(COLS[i % 2], ROWS[Math.floor(i / 2)], 0);

const Inner: React.FC = () => {
  const f = useCurrentFrame(), { fps } = useVideoConfig(), page = Math.min(QA_PAGES - 1, Math.floor(f / 30)), t = (f % 30) / fps + 0.25;
  const { camera, gl } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const L = lookPreset();
  const fx = useMemo(() => new LookFX(L, { msaa: 4, bloom: false, lens: false }), [L]);
  const rig = useMemo(() => new KeyRig(2048), []);
  const world = useMemo(() => {
    const root = new THREE.Group(), pool = new Char3DPool(root), props = makeQAProps();
    for (const k of Object.keys(props) as (keyof QAProps)[]) root.add(props[k]);
    for (const y of ROWS) for (const x of COLS) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.04, 0.9), toonMat(y === 0 ? "#7c9a58" : "#c8a070")); b.position.set(x, y - 0.02, 0); b.receiveShadow = true; root.add(b);
    }
    root.add(new THREE.HemisphereLight("#e8f0ff", "#8a7a60", 1.0));
    return { root, pool, props };
  }, []);
  setStickerFromPreset(L, gl.domElement.height || 1920); setChars3DViewport(1080, 1920);
  const focus = new THREE.Vector3(0, 1.98, 0);
  cam.fov = 19.4; cam.position.set(0, 2.25, 12.5); cam.near = 0.5; cam.far = 60; cam.updateProjectionMatrix(); cam.lookAt(focus); cam.updateMatrixWorld();
  const key = shotKey(L, { ...KEYS.window, az: 155, el: 38 });
  rig.update(cam, key, focus, 30, 8);
  fx.update({ cam, focus, keyDir: keyDir(cam, key), frame: f, cInf: 0 });
  // pose this page's scenes
  const scenes = QA_SCENES.filter((s) => s.page === page);
  const used = new Set<string>();
  world.pool.begin();
  scenes.forEach((sc, i) => {
    sc.props.forEach((p) => used.add(p));
    for (const c of sc.chars(t, cellOf(i), world.props)) world.pool.get(c.key, c.spec).apply(c.st);
  });
  world.pool.end();
  for (const k of Object.keys(world.props) as (keyof QAProps)[]) world.props[k].visible = used.has(k);
  return (<>
    <primitive object={rig.group} dispose={null} />
    <primitive object={world.root} dispose={null} />
    {fx.composer(null)}
    <Warmup />
  </>);
};

export const Chars3DQA: React.FC = () => {
  const f = useCurrentFrame(), page = Math.min(QA_PAGES - 1, Math.floor(f / 30));
  const scenes = QA_SCENES.filter((s) => s.page === page);
  return (
    <AbsoluteFill style={{ background: "#1b2430" }}>
      <ThreeCanvas width={1080} height={1920} shadows gl={{ antialias: false, stencil: false, powerPreference: "high-performance" }} camera={{ fov: 18, near: 0.5, far: 60 }}
        scene={{ background: new THREE.Color("#9cc4d8") }}>
        <Inner />
      </ThreeCanvas>
      {scenes.map((s, i) => (
        <div key={s.name} style={{ position: "absolute", left: (i % 2) * 540 + 20, top: Math.floor(i / 2) * 640 + 14, width: 500, color: "#10202c", font: "600 30px sans-serif", textShadow: "0 0 6px #fff" }}>{i + 1 + page * 6}. {s.name}</div>
      ))}
    </AbsoluteFill>
  );
};
