// Minimal types for the n8ao package (ships JS only). Only what look/cleanfx.tsx uses.
declare module "n8ao" {
  import type * as THREE from "three";
  import { Pass } from "postprocessing";
  export type N8AOConfig = {
    aoRadius: number; distanceFalloff: number; intensity: number; color: THREE.Color; halfRes: boolean;
    gammaCorrection: boolean; accumulate: boolean; screenSpaceRadius: boolean; transparencyAware: boolean;
    aoSamples: number; denoiseSamples: number; denoiseRadius: number; denoiseIterations: number; neuralDenoise: boolean;
    biasOffset: number; biasMultiplier: number; renderMode: number; aoTones: number; colorMultiply: boolean;
  };
  export class N8AOPostPass extends Pass {
    constructor(scene: THREE.Scene, camera: THREE.Camera, width?: number, height?: number);
    configuration: N8AOConfig;
    autoDetectTransparency: boolean;
    setQualityMode(mode: "Performance" | "Low" | "Medium" | "High" | "Ultra" | string): void;
    setSize(w: number, h: number): void;
  }
}
