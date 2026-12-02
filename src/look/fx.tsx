// LookFX: the whole cinematic post chain as one object + its <EffectComposer> element.
//   const fx = useMemo(() => new LookFX(L, q), []);
//   ...per frame: fx.update({ cam, focus, keyDir, frame, cInf });
//   return <>{scene}{fx.composer(<primitive object={ink} />)}<Warmup/></>;
import React from "react";
import * as THREE from "three";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { LensBlur } from "./lensblur";
import { HazeEffect, GodRaysEffect, FinishEffect, configurePost, lightScreen } from "./post";
import type { LookPreset } from "./preset";

export type LookQuality = { msaa: number; bloom: boolean; lens: boolean };
const fwd = new THREE.Vector3(), tmp = new THREE.Vector3();

export class LookFX {
  readonly haze = new HazeEffect();
  readonly lens: LensBlur;
  readonly rays: GodRaysEffect;
  readonly bloom: BloomEffect;
  readonly tone = new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL });
  readonly finish = new FinishEffect();
  constructor(readonly L: LookPreset, readonly q: LookQuality) {
    this.lens = new LensBlur({ maxCoC: L.dof.maxCoC, nearScale: L.dof.nearScale });
    this.rays = new GodRaysEffect(L.godRays.taps);
    this.bloom = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: L.bloom.intensity, luminanceThreshold: L.bloom.threshold,
      luminanceSmoothing: L.bloom.smoothing, mipmapBlur: true, levels: 7, radius: L.bloom.radius });
    configurePost(L, this);
  }
  /** pre = the short's own passes that must run on the raw scene first (e.g. world ink outlines) */
  composer(pre?: React.ReactNode, extra?: React.ReactNode) {
    const q = this.q, L = this.L;
    return (
      <EffectComposer multisampling={q.msaa}>
        {pre ?? null}
        <primitive object={this.haze} dispose={null} />
        {q.lens ? <primitive object={this.lens.pre} dispose={null} /> : null}
        {q.lens ? <primitive object={this.lens.main} dispose={null} /> : null}
        {L.godRays.enabled ? <primitive object={this.rays} dispose={null} /> : null}
        {q.bloom ? <primitive object={this.bloom} dispose={null} /> : null}
        <primitive object={this.tone} dispose={null} />
        {extra ?? null}
        <primitive object={this.finish} dispose={null} />
      </EffectComposer>
    );
  }
  /** focus = the SPEAKING character (world point); keyDir = world direction toward the key light */
  update(o: { cam: THREE.PerspectiveCamera; focus: THREE.Vector3; keyDir: THREE.Vector3; frame: number; cInf?: number; glow?: number }) {
    const { cam } = o;
    cam.getWorldDirection(fwd);
    this.lens.focus = Math.max(0.2, tmp.copy(o.focus).sub(cam.position).dot(fwd));
    this.lens.cInf = o.cInf ?? this.L.dof.cInf;
    const ls = lightScreen(cam, o.keyDir);
    (this.haze.u("hzLight").value as THREE.Vector2).copy(ls.uv); this.haze.u("hzOn").value = ls.on * (o.glow ?? 1);
    (this.rays.u("grLight").value as THREE.Vector2).copy(ls.uv); this.rays.u("grOn").value = ls.on * (o.glow ?? 1);
    this.finish.u("fnSeed").value = o.frame % 997;
  }
}
