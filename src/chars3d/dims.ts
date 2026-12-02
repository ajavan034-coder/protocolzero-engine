// Body builds -> resolved dimensions. Chibi proportions: the head is about as tall as the whole body below it (kid),
// a bit smaller for adults, and the tall-thin build has long stick limbs under a narrow head.
import type { BuildName, CharSpec, Dims } from "./types";

type Base = Omit<Dims, "ankleH" | "hipX" | "shoulderX" | "shoulderY" | "standHips" | "total" | "scale">;
export const BUILDS: Record<BuildName, Base> = {
  toddler: { hh: 0.37, hw: 0.37, hd: 0.33, torsoH: 0.17, torsoW: 0.18, torsoD: 0.15, thigh: 0.075, shin: 0.07, upper: 0.085, fore: 0.08, limbR: 0.017, handR: 0.032, footR: 0.03, footL: 0.065 },
  kid: { hh: 0.40, hw: 0.39, hd: 0.35, torsoH: 0.22, torsoW: 0.20, torsoD: 0.16, thigh: 0.10, shin: 0.10, upper: 0.11, fore: 0.10, limbR: 0.017, handR: 0.035, footR: 0.032, footL: 0.075 },
  teen: { hh: 0.42, hw: 0.40, hd: 0.36, torsoH: 0.28, torsoW: 0.22, torsoD: 0.17, thigh: 0.15, shin: 0.15, upper: 0.14, fore: 0.13, limbR: 0.018, handR: 0.037, footR: 0.034, footL: 0.085 },
  adult: { hh: 0.44, hw: 0.42, hd: 0.38, torsoH: 0.32, torsoW: 0.26, torsoD: 0.19, thigh: 0.18, shin: 0.18, upper: 0.16, fore: 0.15, limbR: 0.02, handR: 0.04, footR: 0.037, footL: 0.095 },
  stout: { hh: 0.44, hw: 0.44, hd: 0.40, torsoH: 0.32, torsoW: 0.34, torsoD: 0.28, thigh: 0.15, shin: 0.15, upper: 0.15, fore: 0.14, limbR: 0.023, handR: 0.043, footR: 0.04, footL: 0.1 },
  tallThin: { hh: 0.42, hw: 0.33, hd: 0.31, torsoH: 0.50, torsoW: 0.19, torsoD: 0.14, thigh: 0.36, shin: 0.36, upper: 0.33, fore: 0.31, limbR: 0.016, handR: 0.042, footR: 0.034, footL: 0.1 },
};

export function resolveDims(spec: CharSpec): Dims {
  const b = BUILDS[spec.build ?? "kid"], s = spec.height ?? 1, bw = spec.body?.w ?? 1, bh = spec.body?.h ?? 1, bl = spec.body?.limbs ?? 1, ba = spec.body?.arms ?? 1;
  const hs = (spec.head?.scale ?? 1) * s;
  const d: Dims = {
    hh: b.hh * hs * (spec.head?.h ?? 1), hw: b.hw * hs * (spec.head?.w ?? 1), hd: b.hd * hs * (spec.head?.d ?? 1),
    torsoH: b.torsoH * s * bh, torsoW: b.torsoW * s * bw, torsoD: b.torsoD * s * bw,
    thigh: b.thigh * s * bh, shin: b.shin * s * bh, upper: b.upper * s * bh * ba, fore: b.fore * s * bh * ba,
    limbR: b.limbR * s * bl, handR: b.handR * s, footR: b.footR * s, footL: b.footL * s,
    ankleH: 0, hipX: 0, shoulderX: 0, shoulderY: 0, standHips: 0, total: 0, scale: s,
  };
  d.ankleH = d.footR * 1.05;
  d.hipX = d.torsoW * 0.22;
  d.shoulderX = d.torsoW * 0.5 - d.limbR * 0.6;
  d.shoulderY = d.torsoH * 0.8;
  d.standHips = d.thigh + d.shin + d.ankleH;
  d.total = d.standHips + d.torsoH * 0.95 + d.hh * 0.97;
  return d;
}
