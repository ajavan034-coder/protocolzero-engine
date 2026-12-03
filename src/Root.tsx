import React from "react";
import { Composition } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { EffectComposer } from "@react-three/postprocessing";
import { ToneMappingEffect, ToneMappingMode } from "postprocessing";
const tone = new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL });
import { BridgeShort, BRIDGE_FRAMES } from "./videos/bridge/Bridge";
import { AotShort, AOT_FRAMES } from "./videos/aot/Aot";
import { BerserkShort, BERSERK_FRAMES } from "./videos/berserk/Berserk";
import { QuarryShort, QUARRY_FRAMES } from "./videos/quarry/Quarry";
import { DeathNoteShort, DEATHNOTE_FRAMES } from "./videos/deathnote/DeathNote";
import { JonSnowSheet, JONSNOW_FRAMES } from "./videos/jonsnow/JonSnow";
import { DragonShort, DRAGON_FRAMES } from "./videos/dragon/Dragon";
import { DragonLookShort } from "./videos/dragonlook/DragonLook";
import { FutureShort, FUTURE_FRAMES } from "./videos/future/Future";
import { MoonShort, MOON_FRAMES } from "./videos/moon/Moon";
import { ParasiteShort, PARASITE_FRAMES } from "./videos/parasite/Parasite";
import { HakemShort, HAKEM_FRAMES } from "./videos/hakem/Hakem";
import { HeadphoneShort, HEADPHONE_FRAMES } from "./videos/headphone/Headphone";
import { BlinkLong, BLINK_FRAMES } from "./videos/blink/Blink";
import { BearShort, BEAR_FRAMES } from "./videos/bear/Bear";
import { Chars3DSheet, CHARS3D_SHEET_FRAMES } from "./chars3d/Sheet";
import { Chars3DQA, CHARS3D_QA_FRAMES } from "./chars3d/QASheet";
import { CleanLookTest, CLEAN_TEST_FRAMES } from "./videos/cleanlook/CleanLookTest";
const BoxTest: React.FC = () => (
  <div style={{ width: 1080, height: 1920, background: "#222" }}>
    <ThreeCanvas width={1080} height={1920} camera={{ position: [0, 0, 5], fov: 40 }}>
      <ambientLight intensity={1} />
      <mesh rotation={[0.5, 0.5, 0]}><boxGeometry args={[1.5, 1.5, 1.5]} /><meshBasicMaterial color="red" /></mesh>
      <EffectComposer multisampling={0}><primitive object={tone} /></EffectComposer>
    </ThreeCanvas>
  </div>
);
export const Root: React.FC = () => <>
  <Composition id="BridgeShort" component={BridgeShort} durationInFrames={BRIDGE_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="AotShort" component={AotShort} durationInFrames={AOT_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="BerserkShort" component={BerserkShort} durationInFrames={BERSERK_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="QuarryShort" component={QuarryShort} durationInFrames={QUARRY_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="DeathNoteShort" component={DeathNoteShort} durationInFrames={DEATHNOTE_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="JonSnowSheet" component={JonSnowSheet} durationInFrames={JONSNOW_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="DragonShort" component={DragonShort} durationInFrames={DRAGON_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="DragonLook" component={DragonLookShort} durationInFrames={DRAGON_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="FutureShort" component={FutureShort} durationInFrames={FUTURE_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="MoonShort" component={MoonShort} durationInFrames={MOON_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="HakemShort" component={HakemShort} durationInFrames={HAKEM_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="HeadphoneShort" component={HeadphoneShort} durationInFrames={HEADPHONE_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="ParasiteShort" component={ParasiteShort} durationInFrames={PARASITE_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="BlinkLong" component={BlinkLong} durationInFrames={BLINK_FRAMES} fps={30} width={1920} height={1080} />
  <Composition id="BearShort" component={BearShort} durationInFrames={BEAR_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="Chars3DSheet" component={Chars3DSheet} durationInFrames={CHARS3D_SHEET_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="Chars3DQA" component={Chars3DQA} durationInFrames={CHARS3D_QA_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="CleanLookTest" component={CleanLookTest} durationInFrames={CLEAN_TEST_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="BoxTest" component={BoxTest} durationInFrames={30} fps={30} width={1080} height={1920} />
</>;
