// chars3d QA: cheap numeric checks of posed rigs (no rendering). After rig.apply(...):
//   checkRig(rig)              -> { bad, fixed, left }: what the guards had to correct this frame and what is still wrong
//   checkRigs(pool or rigs)    -> the same for every visible rig of a cast
// A frame is "bad" when a hand / forearm is still inside the body or head, a hand covers the face, or a guard had to
// correct something hard (a big push or a limit hit by more than `hard` radians): that is where the pose itself needs fixing.
// In a render, pass --props='{"chars3dQA":true}' and Char3DPool.end() logs these as browser warnings (see cast.ts).
import type { Char3DRig } from "./rig";
import type { GuardHit } from "./solve";

export type QAOpts = { /** metres (in body units, i.e. before the rig's scale) a push may be before it is "hard" */ push?: number; /** radians */ hard?: number };
export type QAResult = { name: string; bad: boolean; fixed: GuardHit[]; left: GuardHit[]; worst: string };

export function checkRig(r: Char3DRig, o: QAOpts = {}): QAResult {
  const push = (o.push ?? 0.03) * r.dims.scale, hard = o.hard ?? 0.35;
  const { fixed, left } = r.check();
  const isAngle = (h: GuardHit) => h.kind === "bend" || h.kind === "flip" || h.kind === "shoulder" || h.kind === "hip" || h.kind === "neck";
  const hardFix = fixed.filter((h) => (isAngle(h) ? h.amount > hard : h.kind === "reach" ? h.amount > push * 1.5 : h.amount > push));
  const realLeft = left.filter((h) => h.amount > r.dims.limbR * 0.5);
  const all = [...realLeft.map((h) => ({ ...h, tag: "LEFT" })), ...hardFix.map((h) => ({ ...h, tag: "fixed" }))];
  all.sort((a, b) => b.amount - a.amount);
  return { name: r.spec.name ?? "char", bad: all.length > 0, fixed, left, worst: all.slice(0, 3).map((h) => `${h.tag}:${h.kind}${h.limb ? "@" + h.limb : ""}=${h.amount.toFixed(3)}`).join(" ") };
}

export function checkRigs(rigs: Iterable<[string, Char3DRig]> | Char3DRig[], o: QAOpts = {}) {
  const out: (QAResult & { key: string })[] = [];
  const arr = [...(rigs as Iterable<[string, Char3DRig] | Char3DRig>)];
  const list: [string, Char3DRig][] = arr.map((e, i) => (Array.isArray(e) ? e : [e.spec.name ?? String(i), e]));
  for (const [k, r] of list) if (r.group.visible) { const q = checkRig(r, o); if (q.bad) out.push({ ...q, key: k }); }
  return out;
}
