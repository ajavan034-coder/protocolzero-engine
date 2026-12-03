/// <reference path="./n8ao.d.ts" />
// CleanFX: the CLEAN look's whole world-light + post chain as one object (Hark, 2026-12-03).
//   const C = cleanPreset();
//   const fx = useMemo(() => new CleanFX(C, scene, camera), [C, scene, camera]);
//   const post = useMemo(() => fx.composer(), [fx]);                // keep ONE composer per canvas
//   ...per frame:
//   const pal = palette("snowDay");
//   const sun = fx.stage(gl, scene, cam, pal, focus, { radius: 8, dirCam: shotBaseCam, t });  // sky + IBL + sun + hemi
//   fx.update({ cam, pal, sunDir: sun, frame: f, focus });          // AO / fog / bloom / grade uniforms
//   return <><primitive object={fx.stageRoot} />{world}{post}<Warmup /></>;
// Faces: no grain / CA / hatching; DOF is opt-in with a wide in-focus band around the focus (the speaking face);
// bloom threshold is HDR (practicals at emissive >= threshold x 1.5 bloom, skin never reaches it).
import React from "react";
import * as THREE from "three";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { N8AOPostPass } from "n8ao";
import { LensBlur } from "./lensblur";
import { AtmosEffect, CleanFinishEffect } from "./cleanpost";
import { GradientSky, applySkyEnv } from "./sky";
import { WorldRig, type RigUpdate } from "./worldrig";
import type { CleanPreset } from "./clean";
import type { ScenePalette, Tonemap } from "./palettes";

const TM: Record<Tonemap, ToneMappingMode> = { agx: ToneMappingMode.AGX, aces: ToneMappingMode.ACES_FILMIC, neutral: ToneMappingMode.NEUTRAL };
const fwd = new THREE.Vector3(), tmp = new THREE.Vector3();

export class CleanFX {
  readonly ao: N8AOPostPass | null;
  readonly atmos = new AtmosEffect();
  readonly lens: LensBlur | null;
  readonly bloom: BloomEffect;
  readonly tone = new ToneMappingEffect({ mode: ToneMappingMode.AGX });
  readonly finish = new CleanFinishEffect();
  readonly sky = new GradientSky();
  readonly rig: WorldRig;
  /** add to the scene: sky backdrop + sun + hemisphere */
  readonly stageRoot = new THREE.Group();
  private tm: Tonemap = "agx";
  private aoCol = "#000000";
  constructor(readonly C: CleanPreset, scene: THREE.Scene, camera: THREE.Camera, size = { w: 1080, h: 1920 }) {
    this.rig = new WorldRig({ mapSize: C.shadows.mapSize, shadow: C.shadows.kind });
    this.stageRoot.name = "cleanStage"; this.stageRoot.add(this.sky.mesh, this.rig.group);
    if (C.ao.enabled) {
      const ao = new N8AOPostPass(scene, camera, size.w, size.h);
      ao.autoDetectTransparency = false;
      ao.setQualityMode(C.ao.quality);
      Object.assign(ao.configuration, {
        aoRadius: C.ao.radius, distanceFalloff: C.ao.falloff, intensity: C.ao.intensity, halfRes: C.ao.halfRes,
        gammaCorrection: false, accumulate: false, screenSpaceRadius: false, transparencyAware: false,
      });
      ao.configuration.color = new THREE.Color("#000000");
      this.ao = ao;
    } else this.ao = null;
    this.lens = C.dof.enabled ? new LensBlur({ maxCoC: C.dof.maxCoC, nearScale: 1.2 }) : null;
    this.bloom = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 1, luminanceThreshold: 1.5, luminanceSmoothing: 0.15, mipmapBlur: true, levels: 7, radius: 0.65 });
  }
  /** pre = the short's own passes on the raw scene; extra = effects before the finish (display-referred) */
  composer(pre?: React.ReactNode, extra?: React.ReactNode) {
    const C = this.C;
    return (
      <EffectComposer multisampling={C.msaa}>
        {pre ?? null}
        {this.ao ? <primitive object={this.ao} dispose={null} /> : null}
        <primitive object={this.atmos} dispose={null} />
        {this.lens ? <primitive object={this.lens.pre} dispose={null} /> : null}
        {this.lens ? <primitive object={this.lens.main} dispose={null} /> : null}
        {C.bloom.enabled ? <primitive object={this.bloom} dispose={null} /> : null}
        <primitive object={this.tone} dispose={null} />
        {extra ?? null}
        <primitive object={this.finish} dispose={null} />
      </EffectComposer>
    );
  }
  /** sky backdrop + image-based light + sun + hemisphere for this frame; returns the world direction toward the sun */
  stage(gl: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.PerspectiveCamera, pal: ScenePalette, focus: THREE.Vector3, o: RigUpdate & { t?: number } = {}) {
    const C = this.C;
    const dir = this.rig.update(cam, pal, focus, { radius: C.shadows.radius, softness: C.shadows.softness, ...o });
    this.sky.update(cam, pal, dir, o.t ?? 0);
    if (C.env.enabled) applySkyEnv(gl, scene, pal, dir);
    else { scene.environment = null; scene.background = null; scene.fog = null; }
    return dir.clone();
  }
  /** focus = the speaking / hero character's head (DOF focus, only when dof is enabled) */
  update(o: { cam: THREE.PerspectiveCamera; pal: ScenePalette; sunDir: THREE.Vector3; frame: number; focus?: THREE.Vector3; cInf?: number; exposure?: number }) {
    const { cam, pal } = o, C = this.C;
    this.atmos.set(cam, pal, o.sunDir, C.atmos.enabled, o.exposure ?? 1);
    if (this.tm !== pal.tonemap) { this.tm = pal.tonemap; this.tone.mode = TM[pal.tonemap]; }
    this.bloom.intensity = pal.bloom.intensity * C.bloom.mul;
    this.bloom.luminanceMaterial.threshold = pal.bloom.threshold;
    this.bloom.mipmapBlurPass.radius = pal.bloom.radius;
    this.finish.set(pal, C.grade.enabled);
    if (this.ao && this.aoCol !== pal.shadow.ao) { this.aoCol = pal.shadow.ao; this.ao.configuration.color = new THREE.Color(pal.shadow.ao); }
    if (this.lens) {
      cam.getWorldDirection(fwd);
      this.lens.focus = Math.max(0.2, tmp.copy(o.focus ?? cam.position.clone().add(fwd)).sub(cam.position).dot(fwd));
      this.lens.cInf = o.cInf ?? C.dof.cInf; this.lens.band = C.dof.band;
    }
  }
}
