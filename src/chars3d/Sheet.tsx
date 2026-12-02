// Chars3DSheet: test composition for src/chars3d (NOT rendered yet, by the user's choice). 90 frames, 3 pages:
//   f 0-29   turnaround: the 6 sample characters on bleachers, each at 0 / 45 / 90 deg (front, 3/4, side)
//   f 30-59  expressions: the blond boy x 9 expressions (+ auto blink)
//   f 60-89  poses: walk, run, sit, kneel+hammer, point, wave, crawl, lie, monster creep-walk with look-at
// Kenney Fantasy Town props (toonified) on a toon ground, KeyRig warm key + teal fill, the full cinematic LookFX chain.
// Still: npx remotion still src/index.ts Chars3DSheet out/chars3d/sheet.png --frame=0 --gl=swangle --timeout=400000
import React, { useEffect, useLayoutEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { lookPreset, shotKey, LookFX, KeyRig, keyDir, toonify, hullOutline, setStickerFromPreset, KEYS } from "../look";
import { Char3D } from "./Char3D";
import { SAMPLE_CAST, BLONDE_BOY_PJ, RED_BOY_JACKET, MOTHER_NIGHTGOWN, FATHER_CAP, GIRL_BOB, TALL_MONSTER } from "./presets";
import { EXPRESSIONS, type Expression, type V3 } from "./types";
import { resolveDims } from "./dims";
import { walkPath } from "./poses";
import { toonMat, setChars3DViewport } from "./mat";

export const CHARS3D_SHEET_FRAMES = 90;
const PROPS = ["fence", "lantern", "hedge", "rock-large", "cart", "planks", "pillar-wood"];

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
type Kit = Record<string, THREE.Object3D>;
let kitP: Promise<Kit> | null = null;
const loadKit = () => {
  if (!kitP) {
    const ld = new GLTFLoader();
    kitP = Promise.all(PROPS.map((n) => ld.loadAsync(staticFile(`kenney/town/${n}.glb`)).then((g) => [n, g.scene] as const).catch(() => [n, null] as const)))
      .then((l) => Object.fromEntries(l.filter((e) => e[1]).map(([n, s]) => { toonify(s!); hullOutline(s!, { width: 0.02 }); s!.traverse((o) => { o.castShadow = true; o.receiveShadow = true; }); return [n, s!]; })) as Kit);
  }
  return kitP;
};
const place = (kit: Kit, n: string, p: V3, ry = 0, s = 1) => { const src = kit[n]; if (!src) return null; const o = src.clone(); o.position.set(...p); o.rotation.y = ry; o.scale.setScalar(s); return o; };

const Stage: React.FC<{ kit: Kit; page: number }> = ({ kit, page }) => {
  const g = useMemo(() => {
    const root = new THREE.Group();
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), toonMat("#7c9a58")); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; root.add(ground);
    const add = (o: THREE.Object3D | null) => o && root.add(o);
    if (page === 0) {
      let y = 0, z = 0;
      for (let i = 0; i < 6; i++) {
        const box = new THREE.Mesh(new THREE.BoxGeometry(5.4, Math.max(0.02, y), 1.3), toonMat(i % 2 ? "#b88a5a" : "#a87a4e"));
        box.position.set(0, y / 2, z); box.receiveShadow = true; box.castShadow = true; root.add(box);
        const h = resolveDims(SAMPLE_CAST[i]).total; y += h * 0.62; z -= 1.3;
      }
      add(place(kit, "lantern", [-3.2, 0, 0.6])); add(place(kit, "hedge", [3.3, 0, 0.2], 0.3)); add(place(kit, "fence", [-3.4, 0, -2.5], 1.57));
    } else {
      add(place(kit, "fence", [-1.6, 0, -2.2])); add(place(kit, "fence", [-0.6, 0, -2.2])); add(place(kit, "fence", [0.4, 0, -2.2])); add(place(kit, "fence", [1.4, 0, -2.2]));
      add(place(kit, "lantern", [-1.9, 0, -1.2])); add(place(kit, "rock-large", [2.2, 0, -1.4], 0.6, 0.8)); add(place(kit, "cart", [2.6, 0, -3.2], -0.5));
      add(place(kit, "hedge", [-2.6, 0, -3.0])); add(place(kit, "pillar-wood", [1.9, 0, -2.4]));
      if (page === 2) {
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.21, 0.36), toonMat("#a8743e")); seat.position.set(-0.9, 0.105, 0.3); seat.castShadow = seat.receiveShadow = true; root.add(seat);
        const bed = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 1.1), toonMat("#e8e2d4")); bed.position.set(1.15, 0.08, 1.35); bed.castShadow = bed.receiveShadow = true; root.add(bed);
        add(place(kit, "planks", [0.15, 0, -0.55], 0.4, 0.5));
      }
    }
    return root;
  }, [kit, page]);
  return <primitive object={g} dispose={null} />;
};

const Inner: React.FC<{ kit: Kit }> = ({ kit }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig(), t = f / fps;
  const { camera, gl } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const L = lookPreset();
  const fx = useMemo(() => new LookFX(L, { msaa: 4, bloom: true, lens: true }), [L]);
  const rig = useMemo(() => new KeyRig(2048), []);
  const page = f < 30 ? 0 : f < 60 ? 1 : 2;
  const renderH = gl.domElement.height || 1920;
  setStickerFromPreset(L, renderH); setChars3DViewport(1080, 1920);
  // camera per page
  const focus = new THREE.Vector3();
  if (page === 0) { cam.fov = 30; cam.position.set(0, 3.4, 9.6); focus.set(0, 1.55, -3.2); }
  else if (page === 1) { cam.fov = 26; cam.position.set(0, 1.0, 4.6); focus.set(0, 0.95, 0); }
  else { cam.fov = 36; cam.position.set(0, 1.6, 6.2); focus.set(0, 0.5, 0); }
  cam.near = 0.05; cam.far = 200; cam.updateProjectionMatrix(); cam.lookAt(focus); cam.updateMatrixWorld();
  const key = shotKey(L, { ...KEYS.sunset, az: 55, el: 30 });
  rig.update(cam, key, focus, 30, 8);
  fx.update({ cam, focus, keyDir: keyDir(cam, key), frame: f, cInf: page === 0 ? 0 : L.dof.cInf * 0.6 });
  const chars: React.ReactNode[] = [];
  if (page === 0) {
    let y = 0, z = 0;
    SAMPLE_CAST.forEach((spec, i) => {
      const h = resolveDims(spec).total;
      [0, Math.PI / 4, Math.PI / 2].forEach((yaw, j) => chars.push(
        <Char3D key={`a${i}${j}`} spec={spec} pose="idle" expr={spec === TALL_MONSTER ? "creep" : "happy"} position={[(j - 1) * 1.55, y, z + 0.1]} yaw={yaw} t={t + i} />));
      y += h * 0.62; z -= 1.3;
    });
  } else if (page === 1) {
    const ex = EXPRESSIONS.filter((e) => e !== "smirk" && e !== "shout" && e !== "creep") as Expression[];
    ex.forEach((e, i) => chars.push(
      <Char3D key={`e${i}`} spec={BLONDE_BOY_PJ} pose="idle" expr={e} position={[((i % 3) - 1) * 0.62, 1.15 - Math.floor(i / 3) * 0.88 + 0.0, -Math.floor(i / 3) * 0.05]} yaw={(i % 3 - 1) * -0.35} t={t + i * 0.7} blink={0} />));
    chars.push(<primitive key="plinths" object={plinths} dispose={null} />);
  } else {
    const dB = resolveDims(BLONDE_BOY_PJ), w = walkPath([[-2.2, 0, 1.6], [-0.2, 0, 1.6]], 0.55, t, dB);
    const dM = resolveDims(TALL_MONSTER), m = walkPath([[2.4, 0, -1.0], [1.0, 0, 0.2]], 0.3, t, dM, "creepWalk");
    chars.push(
      <Char3D key="walk" spec={BLONDE_BOY_PJ} pose="walk" poseOpts={{ phase: w.phase }} position={w.pos} yaw={w.yaw} expr="happy" />,
      <Char3D key="run" spec={RED_BOY_JACKET} pose="run" position={[-1.9, 0, 0.4]} yaw={0.9} expr="grin" />,
      <Char3D key="sit" spec={GIRL_BOB} pose="sit" poseOpts={{ seatH: 0.21 }} position={[-0.9, 0, 0.3]} yaw={0.3} expr="worried" lookAt={[1.2, 1.6, 0]} />,
      <Char3D key="hammer" spec={FATHER_CAP} pose="hammer" position={[0.15, 0, -0.2]} yaw={0.2} expr="angry" />,
      <Char3D key="point" spec={MOTHER_NIGHTGOWN} pose="point" position={[-0.4, 0, -1.4]} yaw={0.5} expr="surprised" />,
      <Char3D key="wave" spec={GIRL_BOB} pose="wave" position={[0.8, 0, 2.2]} yaw={-0.2} expr="happy" />,
      <Char3D key="crawl" spec={RED_BOY_JACKET} pose="crawl" position={[-1.1, 0, 2.6]} yaw={1.4} expr="scared" />,
      <Char3D key="lie" spec={BLONDE_BOY_PJ} pose="lie" position={[1.15, 0.16, 1.9]} yaw={0} expr="sleeping" />,
      <Char3D key="monster" spec={TALL_MONSTER} pose="creepWalk" poseOpts={{ phase: m.phase }} position={m.pos} yaw={m.yaw} expr="creep" lookAt={cam.position.clone()} />,
    );
  }
  void fps;
  return (<>
    <primitive object={rig.group} dispose={null} />
    <Stage kit={kit} page={page} />
    {chars}
    {fx.composer(null)}
    <Warmup />
  </>);
};
// three small plinths under the expression rows (page 1)
const plinths = (() => {
  const g = new THREE.Group();
  for (let r = 0; r < 3; r++) { const b = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.06, 0.5), toonMat("#b88a5a")); b.position.set(0, 1.15 - r * 0.88 - 0.03, -r * 0.05); b.castShadow = b.receiveShadow = true; g.add(b); }
  return g;
})();

export const Chars3DSheet: React.FC = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [h] = useState(() => delayRender("chars3d kit", { timeoutInMilliseconds: 400000 }));
  useEffect(() => { loadKit().then((k) => { setKit(k); continueRender(h); }); }, [h]);
  if (!kit) return null;
  return (
    <AbsoluteFill style={{ background: "#1b2430" }}>
      <ThreeCanvas width={1080} height={1920} shadows gl={{ antialias: false, stencil: false, powerPreference: "high-performance" }} camera={{ fov: 30, near: 0.05, far: 200 }}
        scene={{ background: new THREE.Color("#9cc4d8"), fog: new THREE.Fog("#9cc4d8", 14, 60) }}>
        <Inner kit={kit} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
