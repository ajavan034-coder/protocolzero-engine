// Shared cinematic 2.5D look. See docs/LOOK_GUIDE.md (copy in src/look/LOOK_GUIDE.md).
export * from "./preset";
export * from "./post";
export * from "./outline";
export * from "./toon";
export * from "./light";
export * from "./camera";
export * from "./face";
export { LookFX } from "./fx";
export { LensBlur, GrainEffect } from "./lensblur";
export * from "./camguard";
export * from "./shadows";
// CLEAN look (2026-12-03): PBR world light, soft shadows, AO, palette fog, practical bloom, AgX, procedural world
// materials, deterministic particles, hero framing. Guide: CLEAN_LOOK_GUIDE.md. Characters are never touched.
export * from "./palettes";
export * from "./clean";
export * from "./sky";
export * from "./worldrig";
export * from "./cleanpost";
export { CleanFX } from "./cleanfx";
export * from "./pbr";
export * from "./particles";
export * from "./framing";
