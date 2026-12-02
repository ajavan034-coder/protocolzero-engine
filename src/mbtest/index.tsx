// Scratch entry for the motion-blur capture test (not part of any short). Safe to delete.
import React from "react";
import { Composition, registerRoot, useCurrentFrame, getInputProps, AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { HtmlInCanvasMotionBlur, CameraMotionBlur } from "@remotion/motion-blur";
import { BerserkShort } from "../videos/berserk/Berserk";

const Cube: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <ThreeCanvas width={1080} height={1920} camera={{ fov: 40, position: [0, 0, 10] }}>
      <ambientLight intensity={1} />
      <mesh position={[-3 + (f % 30) * 0.4, 0, 0]} rotation={[0, f * 0.3, 0]}><boxGeometry args={[1.5, 1.5, 1.5]} /><meshBasicMaterial color="orange" /></mesh>
    </ThreeCanvas>
  );
};
const ip = getInputProps() as { mode?: string; samples?: number };
const Wrap: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const s = ip.samples ?? 8;
  if (ip.mode === "html") return <HtmlInCanvasMotionBlur width={1080} height={1920} samples={s} shutterAngle={180}>{children}</HtmlInCanvasMotionBlur>;
  if (ip.mode === "camera") return <CameraMotionBlur samples={s} shutterAngle={180}>{children}</CameraMotionBlur>;
  return <>{children}</>;
};
const Root: React.FC = () => <>
  <Composition id="MbCube" component={() => <AbsoluteFill style={{ background: "#226" }}><Wrap><Cube /></Wrap></AbsoluteFill>} durationInFrames={60} fps={30} width={1080} height={1920} />
  <Composition id="MbBerserk" component={() => <AbsoluteFill style={{ background: "#000" }}><Wrap><BerserkShort /></Wrap></AbsoluteFill>} durationInFrames={2350} fps={30} width={1080} height={1920} />
</>;
registerRoot(Root);
