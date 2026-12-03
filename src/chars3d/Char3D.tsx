// <Char3D>: declarative drop-in for @remotion/three scenes. Builds the rig once per spec, poses it on every render
// from the Remotion frame (t = frame / fps unless `t` is given). Use inside <ThreeCanvas>.
//   <Char3D spec={BLONDE_BOY_PJ} pose="walk" expr="happy" position={[0,0,0]} yaw={0.4} lookAt={[0,1,3]} />
import React, { useEffect, useMemo } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import type { CharSpec } from "./types";
import { Char3DRig, type CharState } from "./rig";
import type { WorldColliders } from "./colliders";

export type Char3DProps = Omit<CharState, "t"> & {
  spec: CharSpec;
  /** seconds; default frame / fps */
  t?: number;
  /** render layer (e.g. NOINK = 3 in the moon/future worlds) */
  layer?: number;
  castShadow?: boolean;
  /** get the rig (for DOF focus: rig.headWorld()) */
  onRig?: (r: Char3DRig) => void;
  /** world colliders (colliders.ts): the character is kept out of walls / props, its hands off them */
  colliders?: WorldColliders | null;
};

export const Char3D: React.FC<Char3DProps> = ({ spec, t, layer, castShadow, onRig, colliders, ...state }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const key = JSON.stringify(spec);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const rig = useMemo(() => new Char3DRig(spec), [key]);
  useMemo(() => { if (layer !== undefined) rig.setLayer(layer); if (castShadow !== undefined) rig.setShadows(castShadow); }, [rig, layer, castShadow]);
  useEffect(() => () => rig.dispose(), [rig]);
  rig.world = colliders ?? null;
  rig.apply({ ...state, t: t ?? frame / fps });
  onRig?.(rig);
  return <primitive object={rig.group} dispose={null} />;
};
