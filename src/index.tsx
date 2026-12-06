import React from "react";
import { Composition, registerRoot } from "remotion";
import { BridgeShort, BRIDGE_FRAMES } from "./videos/ice/Bridge";
import { BridgeShort as WrightShort, BRIDGE_FRAMES as WRIGHT_FRAMES } from "./videos/wright/Bridge";
import { BridgeShort as DinoShort, BRIDGE_FRAMES as DINO_FRAMES } from "./videos/dino/Bridge";
import { BridgeShort as FlopShort, BRIDGE_FRAMES as FLOP_FRAMES } from "./videos/flop/Bridge";
import { CastSheet, CAST_FRAMES } from "./videos/ward/CastSheet";
import { WardShort, WARD_FRAMES } from "./videos/ward/Ward";
import { Horror1, HORROR1_FRAMES } from "./videos/horror1/Horror1";
import { RigSheet } from "./videos/horror2/RigSheet";
import { Horror2, HORROR2_FRAMES } from "./videos/horror2/Horror2";
import { Horror3, HORROR3_FRAMES } from "./videos/horror3/Horror3";
import { CastSheet as H3CastSheet } from "./videos/horror3/CastSheet";
import { Horror4, HORROR4_FRAMES } from "./videos/horror4/Horror4";
import { CastSheet as H4CastSheet } from "./videos/horror4/CastSheet";
import { Horror5, HORROR5_FRAMES } from "./videos/horror5/Horror5";
import { CastSheet as H5CastSheet } from "./videos/horror5/CastSheet";
import { Horror6, HORROR6_FRAMES } from "./videos/horror6/Horror6";
import { Rig4Sheet } from "./videos/shared/Rig4Sheet";
import { TypeSheet } from "./videos/shared/TypeSheet";
import { Horror7, HORROR7_FRAMES } from "./videos/horror7/Horror7";
import { CastSheet as H7CastSheet } from "./videos/horror7/CastSheet";
import { Horror8, HORROR8_FRAMES } from "./videos/horror8/Horror8";
import { CastSheet as H8CastSheet } from "./videos/horror8/CastSheet";
import { Horror9, HORROR9_FRAMES } from "./videos/horror9/Horror9";
import { Horror10, HORROR10_FRAMES } from "./videos/horror10/Horror10";
import { CastSheet as H10CastSheet } from "./videos/horror10/CastSheet";
import { Horror11, HORROR11_FRAMES } from "./videos/horror11/Horror11";
import { CastSheet as H11CastSheet } from "./videos/horror11/CastSheet";
import { Horror12, HORROR12_FRAMES } from "./videos/horror12/Horror12";
import { CastSheet as H12CastSheet } from "./videos/horror12/CastSheet";
import { Horror14, HORROR14_FRAMES } from "./videos/horror14/Horror14";
import { CastSheet as H14CastSheet } from "./videos/horror14/CastSheet";
import { Horror15, HORROR15_FRAMES } from "./videos/horror15/Horror15";
import { Horror16, HORROR16_FRAMES } from "./videos/horror16/Horror16";
import { Horror17, HORROR17_FRAMES } from "./videos/horror17/Horror17";
import { Horror18, HORROR18_FRAMES } from "./videos/horror18/Horror18";
import { Horror19, HORROR19_FRAMES } from "./videos/horror19/Horror19";
import { Horror20, HORROR20_FRAMES } from "./videos/horror20/Horror20";
import { Horror21, HORROR21_FRAMES } from "./videos/horror21/Horror21";
import { Horror22, HORROR22_FRAMES } from "./videos/horror22/Horror22";
import { Horror23, HORROR23_FRAMES } from "./videos/horror23/Horror23";
import { Horror24, HORROR24_FRAMES } from "./videos/horror24/Horror24";
import { Horror13, HORROR13_FRAMES } from "./videos/horror13/Horror13";
const Root: React.FC = () => (<>
  <Composition id="BridgeShort" component={BridgeShort} durationInFrames={BRIDGE_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="FlopShort" component={FlopShort} durationInFrames={FLOP_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="WrightShort" component={WrightShort} durationInFrames={WRIGHT_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="DinoShort" component={DinoShort} durationInFrames={DINO_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="WardShort" component={WardShort} durationInFrames={WARD_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="Horror2" component={Horror2} durationInFrames={HORROR2_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="H2Rig" component={RigSheet} durationInFrames={1} fps={30} width={1080} height={1920} />
  <Composition id="Horror3" component={Horror3} durationInFrames={HORROR3_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="Horror4" component={Horror4} durationInFrames={HORROR4_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="Horror5" component={Horror5} durationInFrames={HORROR5_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="H5Cast" component={H5CastSheet} durationInFrames={1} fps={30} width={1080} height={1920} />
  <Composition id="Horror6" component={Horror6} durationInFrames={HORROR6_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="Horror7" component={Horror7} durationInFrames={HORROR7_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="H7Cast" component={H7CastSheet} durationInFrames={1} fps={30} width={1080} height={1920} />
  <Composition id="Horror8" component={Horror8} durationInFrames={HORROR8_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="Horror9" component={Horror9} durationInFrames={HORROR9_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="Horror10" component={Horror10} durationInFrames={HORROR10_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="H10Cast" component={H10CastSheet} durationInFrames={1} fps={30} width={1080} height={1920} />
  <Composition id="Horror11" component={Horror11} durationInFrames={HORROR11_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="H11Cast" component={H11CastSheet} durationInFrames={1} fps={30} width={1080} height={1920} />
  <Composition id="Horror12" component={Horror12} durationInFrames={HORROR12_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="H12Cast" component={H12CastSheet} durationInFrames={1} fps={30} width={1080} height={1920} />
  <Composition id="Horror14" component={Horror14} durationInFrames={HORROR14_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="H14Cast" component={H14CastSheet} durationInFrames={1} fps={30} width={1080} height={1920} />
  <Composition id="Horror15" component={Horror15} durationInFrames={HORROR15_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="Horror16" component={Horror16} durationInFrames={HORROR16_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="Horror17" component={Horror17} durationInFrames={HORROR17_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="Horror18" component={Horror18} durationInFrames={HORROR18_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="Horror19" component={Horror19} durationInFrames={HORROR19_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="Horror20" component={Horror20} durationInFrames={HORROR20_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="Horror21" component={Horror21} durationInFrames={HORROR21_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="Horror22" component={Horror22} durationInFrames={HORROR22_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="Horror23" component={Horror23} durationInFrames={HORROR23_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="Horror24" component={Horror24} durationInFrames={HORROR24_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="Horror13" component={Horror13} durationInFrames={HORROR13_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="H8Cast" component={H8CastSheet} durationInFrames={1} fps={30} width={1080} height={1920} />
  <Composition id="TypeSheet" component={TypeSheet} durationInFrames={1} fps={30} width={1080} height={1920} />
  <Composition id="H4Cast" component={H4CastSheet} durationInFrames={1} fps={30} width={1080} height={1920} />
  <Composition id="H3Cast" component={H3CastSheet} durationInFrames={1} fps={30} width={1080} height={1920} />
  <Composition id="Horror1"component={Horror1} durationInFrames={HORROR1_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="WardCast" component={CastSheet} durationInFrames={CAST_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="Rig4Sheet" component={Rig4Sheet} durationInFrames={90} fps={30} width={1080} height={1920} />
</>);
registerRoot(Root);
