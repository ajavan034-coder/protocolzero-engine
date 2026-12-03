// chars3d: true 3D chibi "bean-head" characters for the shorts engine. Guide: docs/CHARS3D_GUIDE.md
export * from "./types";
export { resolveDims, BUILDS } from "./dims";
export { Char3DRig, headSize, ease, trackAt, type CharState, type HandTarget, type HoldSpec, type PoseKey, type Ease, type WorldCollideOpts, type WalkPath } from "./rig";
export { WorldColliders, setWorldCollideGlobal, worldCollideGlobal, signedDist, partHits, resolveParts, freeSpot, type Collider, type ColliderPiece, type BodyPart, type FromObjectOpts } from "./colliders";
export { LIM, solvePose, applyLimits, collide, measure, ik2, type GuardHit, type Solved } from "./solve";
export { checkRig, checkRigs, type QAResult, type QAOpts } from "./qa";
export { Char3D, type Char3DProps } from "./Char3D";
export { poseAt, walkPath, strideOf, legReach, mixPoseNumbers, STANCE, type PoseOpts } from "./poses";
export { EXPR, blinkAt, faceTexture } from "./face";
export { C3U, setChars3DViewport, toonMat, hullMats } from "./mat";
export { specFromOutfit, chars3dMode, Char3DPool, type OutfitLike } from "./cast";
export * from "./presets";
export { applyIdle, idleOffsets, idleGlobal, setIdleGlobal, IDLE, IDLE_POSE, type IdleIn } from "./idle";
