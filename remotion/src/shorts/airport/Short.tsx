import "@fontsource/nunito/900.css";
import React, { useEffect, useMemo, useState } from "react";
import { AbsoluteFill, Audio, continueRender, delayRender, getStaticFiles, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { RenderLoop, DEFAULT_LOOK, Look } from "../../engine/Render";
import { Captions, Flash, captionChunks } from "../../engine/Overlay";
import { Timeline, Word } from "../../engine/timing";
import { SET_ORIGIN } from "./sets";
import { SetName, buildPlan } from "./story";
import words from "./words.json";

export const FPS = 30;
export const timeline = new Timeline(words as Word[], FPS);
export const AIRPORT_FRAMES = timeline.lastFrame;

export type AirportProps = { captions: boolean; motionBlur: boolean; look?: Partial<Look> };

// per-set lighting: hard sun outside, warm practicals and light strips inside
const Lights: React.FC<{ set: SetName }> = ({ set }) => {
  const o = SET_ORIGIN[set];
  const { scene } = useThree();
  scene.fog = set === "apron" ? new THREE.Fog("#d6e8f6", 140, 680) : null;
  if (set === "apron") {
    return <>
      <hemisphereLight args={["#cfe4ff", "#7a6a50", 1.1]} />
      <directionalLight position={[o[0] - 80, 120, o[2] + 90]} intensity={3.4} color="#fff1dc" castShadow
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-180} shadow-camera-right={260} shadow-camera-top={160} shadow-camera-bottom={-160}
        shadow-camera-far={500} shadow-bias={-0.0004} target-position={[o[0] + 60, 0, o[2] + 20]} />
    </>;
  }
  if (set === "hall") {
    return <>
      <hemisphereLight args={["#fff6e8", "#6a5f52", 0.75]} />
      {[10, 34, 58, 82, 106].map((x) => <pointLight key={x} position={[o[0] + x, o[1] + 4.4, o[2]]} intensity={40} distance={26} decay={2} color="#fff2dc" />)}
      {[-6, 6].map((z) => <pointLight key={z} position={[o[0] + 138, o[1] + 7, o[2] + z]} intensity={90} distance={30} decay={2} color="#fff6ea" />)}
      <directionalLight position={[o[0] + 60, 30, o[2] - 40]} intensity={1.4} color="#dcecff" target-position={[o[0] + 60, 0, o[2]]} />
    </>;
  }
  return <>
    <hemisphereLight args={["#ffeedd", "#5a4a3a", 0.9]} />
    <directionalLight position={[o[0] + 2, 3.5, o[2] - 9]} intensity={2.2} color="#cfe6ff" castShadow shadow-mapSize={[1024, 1024]}
      shadow-camera-left={-6} shadow-camera-right={6} shadow-camera-top={6} shadow-camera-bottom={-6} target-position={[o[0], 0, o[2]]} />
    <pointLight position={[o[0], o[1] + 3, o[2] + 1]} intensity={8} distance={10} decay={2} color="#ffe2b8" />
  </>;
};

export const AirportShort: React.FC<AirportProps> = ({ captions, motionBlur, look }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  // signs, boards and stopwatches are painted into canvases with Nunito: wait for the font so every
  // chunk of a distributed render paints identical lettering from its first frame
  const [fontReady, setFontReady] = useState(false);
  const [handle] = useState(() => delayRender("loading Nunito"));
  useEffect(() => {
    Promise.all([document.fonts.load('900 64px "Nunito"'), document.fonts.ready])
      .catch(() => undefined)
      .then(() => { setFontReady(true); continueRender(handle); });
  }, [handle]);
  const plan = useMemo(() => buildPlan(timeline), []);
  const chunks = useMemo(() => captionChunks(timeline), []);
  let si = 0;
  for (let i = 0; i < plan.shots.length; i++) if (plan.shots[i].from <= frame) si = i;
  const shot = plan.shots[si];
  const hasMix = getStaticFiles().some((f) => f.name === "airport/mix.wav");
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {fontReady && <ThreeCanvas width={width} height={height} shadows dpr={1} gl={{ antialias: false, preserveDrawingBuffer: true }} camera={{ fov: 40, near: 0.1, far: 2000 }}>
        <Lights set={shot.set} />
        {shot.render(frame)}
        <RenderLoop frame={frame} keys={plan.keys} kicks={plan.kicks} look={{ ...DEFAULT_LOOK, ...look }} blur={motionBlur} />
      </ThreeCanvas>}
      <Flash frame={frame} at={plan.flashes} />
      {captions && <Captions frame={frame} chunks={chunks} />}
      {hasMix && <Audio src={staticFile("airport/mix.wav")} />}
    </AbsoluteFill>
  );
};
