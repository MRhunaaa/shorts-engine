// QA sheet for jaslinda() (composition H10Cast). TEMPORARY: the cast agent fills it.
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { PAL } from "../horror1/paint";
export const CastSheet: React.FC = () => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current!.getContext("2d")!; c.fillStyle = PAL.lit.wall; c.fillRect(0, 0, 1080, 1920); }, []);
  return <AbsoluteFill><canvas ref={ref} width={1080} height={1920} /></AbsoluteFill>;
};
