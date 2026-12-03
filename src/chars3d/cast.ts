// Drop-in helpers so a short's cast can switch a character from a 2D card to a 3D character:
//   specFromOutfit(outfit)  - map the card engine's Outfit (toon.ts: jacket/pants/boots/hair/hairStyle/skin/build/dress/
//                             plaid/moustache) to a CharSpec, then override what you like
//   chars3dMode(name)       - per-character switch from input props (default "3d" for new shorts)
//   Char3DPool              - for imperative worlds (world.update(id, f, cam, scene) style): get(key, spec) per frame,
//                             unused characters are hidden by end()
import * as THREE from "three";
import { getInputProps } from "remotion";
import type { BuildName, CharSpec, HairStyle } from "./types";
import { Char3DRig } from "./rig";
import { checkRigs } from "./qa";
import { rigSubjects } from "../look/camguard";
import { WorldColliders, type FromObjectOpts } from "./colliders";

export type OutfitLike = {
  jacket?: string; pants?: string; boots?: string; hair?: string; hairStyle?: string; skin?: string; build?: string;
  dress?: string; plaid?: string; moustache?: string; cap?: string; hat?: string | null; buttons?: string;
};

export function specFromOutfit(o: OutfitLike, extra: Partial<CharSpec> = {}): CharSpec {
  const build: BuildName = o.build === "kid" ? "kid" : o.build === "stout" ? "stout" : o.build === "slim" ? "adult" : o.build === "tall" ? "tallThin" : "adult";
  const style: HairStyle = o.hairStyle === "spiky" ? "spiky" : o.hairStyle === "long" ? "long" : o.hairStyle === "bob" ? "bob" : o.hair ? "short" : "bald";
  const top: CharSpec["top"] = o.dress
    ? { kind: "dress", color: o.dress, accent: o.buttons }
    : o.plaid ? { kind: "shirt", color: o.jacket ?? "#c8323a", pattern: { kind: "plaid", line: o.plaid.startsWith("rgba") ? "#4a1018" : o.plaid }, accent: o.buttons }
      : { kind: "longsleeve", color: o.jacket ?? "#4f6a8a", accent: o.buttons };
  const spec: CharSpec = {
    skin: o.skin ?? "#f6d8bc", build, hair: { style, color: o.hair ?? "#5a3a22" }, top,
    bottom: o.dress ? { kind: "none", color: o.pants ?? "#3b4a6a" } : { kind: "pants", color: o.pants ?? "#3b4a6a" },
    shoes: o.boots ?? "#4a3428", face: o.moustache ? { moustache: o.moustache, blush: null } : undefined,
    acc: o.cap ? { hat: { kind: "cap", color: o.cap } } : undefined,
  };
  return { ...spec, ...extra, face: { ...(spec.face ?? {}), ...(extra.face ?? {}) }, acc: { ...(spec.acc ?? {}), ...(extra.acc ?? {}) } };
}

/** --props='{"chars3d":"off"}' = every character back to cards; {"chars3d":{"mum":"card"}} = per character. Default "3d". */
export function chars3dMode(name?: string, fallback: "3d" | "card" = "3d"): "3d" | "card" {
  const ip = (getInputProps() as { chars3d?: unknown }).chars3d;
  if (ip === "off" || ip === false || ip === "card") return "card";
  if (ip === "on" || ip === true || ip === "3d") return "3d";
  if (ip && typeof ip === "object" && name && name in (ip as Record<string, unknown>)) return (ip as Record<string, string>)[name] === "card" ? "card" : "3d";
  return fallback;
}

export class Char3DPool {
  private rigs = new Map<string, Char3DRig>();
  private used = new Set<string>();
  readonly root = new THREE.Group();
  /** world colliders every rig of this pool collides with (colliders.ts). null until collideWith() or the lazy default */
  colliders: WorldColliders | null = null;
  private autoTried = false;
  constructor(parent?: THREE.Object3D, private layer?: number) { if (parent) parent.add(this.root); this.root.name = "chars3d"; }
  /** build the world colliders from `world` (call ONCE at the end of the world's constructor, so the result never
   *  depends on which frame renders first). Loose meshes are included; opt a subtree out with userData.noCollide.
   *  Without this call the pool builds a default on first use from Batch pieces + meshes with userData.collide only. */
  collideWith(world: THREE.Object3D, o: FromObjectOpts = {}) {
    const W = this.colliders ?? new WorldColliders();
    W.fromObject(world, { ...o, exclude: [this.root, ...(o.exclude ?? [])] });
    this.colliders = W; this.autoTried = true;
    for (const r of this.rigs.values()) r.world = W;
    return W;
  }
  /** no world collision for this pool */
  noCollide() { this.colliders = null; this.autoTried = true; for (const r of this.rigs.values()) r.world = null; }
  private autoColliders() {
    if (this.autoTried) return; this.autoTried = true;
    let top: THREE.Object3D = this.root; while (top.parent) top = top.parent;
    if (top === this.root) return;
    const W = new WorldColliders(); W.fromObject(top, { loose: false, exclude: [this.root] });
    if (W.size) { this.colliders = W; for (const r of this.rigs.values()) r.world = W; }
  }
  begin() { this.used.clear(); this.autoColliders(); this.colliders?.beginFrame(); }
  /** the rig for `key` (built once from `spec`); call rig.apply(...) right after */
  get(key: string, spec: CharSpec): Char3DRig {
    let r = this.rigs.get(key);
    if (!r) { r = new Char3DRig(spec); if (this.layer !== undefined) r.setLayer(this.layer); this.rigs.set(key, r); this.root.add(r.group); r.world = this.colliders; }
    this.used.add(key); r.group.visible = true;
    return r;
  }
  end() {
    for (const [k, r] of this.rigs) if (!this.used.has(k)) r.group.visible = false;
    if ((getInputProps() as { chars3dQA?: unknown }).chars3dQA) { try { for (const q of this.check()) console.warn(`[chars3dQA] ${q.key}: ${q.worst}`); } catch (e) { console.warn("[chars3dQA] check failed", e); } }
  }
  /** numeric QA of every rig used this frame (call after end()); see qa.ts */
  check() { return checkRigs([...this.rigs].filter(([k]) => this.used.has(k))); }
  /** camera-guard subjects (look/camguard.ts) of every rig used this frame */
  camSubjects() { const e = [...this.rigs].filter(([k]) => this.used.has(k)); return rigSubjects(e.map(([, r]) => r), e.map(([k]) => k)); }
  /** world-collision QA of every rig used this frame: deepest penetration per rig (world metres) */
  worldCheck() { return [...this.rigs].filter(([k, r]) => this.used.has(k) && r.group.visible).map(([k, r]) => ({ key: k, rig: r, hits: r.worldCheck() })); }
  /** rigs used this frame */
  usedRigs() { return [...this.rigs].filter(([k]) => this.used.has(k)).map(([, r]) => r); }
  dispose() { for (const r of this.rigs.values()) r.dispose(); this.rigs.clear(); }
}
