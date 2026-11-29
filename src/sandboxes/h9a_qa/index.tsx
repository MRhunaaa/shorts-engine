// TEMP QA entry (horror9 shots A agent): registers only Horror9 so another video's WIP cannot break the bundle. Safe to delete.
import React from "react";
import { Composition, registerRoot } from "remotion";
import { Horror9, HORROR9_FRAMES } from "../../videos/horror9/Horror9";
const Root: React.FC = () => <Composition id="Horror9" component={Horror9} durationInFrames={HORROR9_FRAMES} fps={30} width={1080} height={1920} />;
registerRoot(Root);
