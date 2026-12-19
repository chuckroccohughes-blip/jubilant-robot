import "@fontsource/nunito/900.css";
import React, { useEffect, useMemo, useState } from "react";
import { AbsoluteFill, Audio, continueRender, delayRender, getStaticFiles, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { RenderLoop, DEFAULT_LOOK, Look } from "../../engine/Render";
import { Captions, Flash, captionChunks } from "../../engine/Overlay";
import { Timeline, Word } from "../../engine/timing";
import { ORIGIN, PumpSet } from "./sets";
import { buildPlan } from "./story";
import words from "./words.json";

export const FPS = 30;
export const timeline = new Timeline(words as Word[], FPS);
export const PUMP_FRAMES = timeline.lastFrame;

// 1854 London: overcast, smoky and warm-leaning; interiors by candle and window light. Today: blue sky.
const PUMP_LOOK: Partial<Look> = { warmth: 0.02, saturation: 1.05 };

const Lights: React.FC<{ set: PumpSet; modern: boolean; aerial: boolean }> = ({ set, modern, aerial }) => {
  const o = ORIGIN[set];
  const { scene } = useThree();
  scene.fog = set === "street" ? new THREE.Fog(modern ? "#cfe0ee" : "#b9b39a", modern ? 60 : aerial ? 35 : 10, modern ? 260 : aerial ? 150 : 70)
    : set === "workhouse" ? new THREE.Fog("#c9c2ae", 45, 220) : set === "hampstead" ? new THREE.Fog("#d6e8f6", 60, 380) : null;
  const sun = (pos: [number, number, number], i: number, c = "#fff1dc", shadowSize = 40) => (
    <directionalLight position={[o[0] + pos[0], pos[1], o[2] + pos[2]]} intensity={i} color={c} castShadow shadow-mapSize={[2048, 2048]}
      shadow-camera-left={-shadowSize} shadow-camera-right={shadowSize} shadow-camera-top={shadowSize} shadow-camera-bottom={-shadowSize} shadow-camera-far={300}
      shadow-bias={-0.0004} target-position={[o[0], 0, o[2]]} />
  );
  switch (set) {
    case "street":
      return modern
        ? <><hemisphereLight args={["#cfe4ff", "#7a6a50", 1.1]} />{sun([-30, 60, 40], 3.2)}</>
        : <><hemisphereLight args={["#d8d2bd", "#4a4236", 1.0]} />{sun([-30, 50, 30], 1.3, "#ffe2b8")}</>;
    case "study":
      return <><hemisphereLight args={["#3a4a6a", "#2a1a10", 0.35]} /><pointLight position={[o[0] - 1, 2.6, o[2] + 1.4]} intensity={3} distance={8} decay={2} color="#ffc98a" /></>;
    case "board":
      return <><hemisphereLight args={["#fff0dc", "#4a3020", 0.9]} />{sun([0, 6, 8], 1.6, "#ffe9cc", 10)}<pointLight position={[o[0], 3.2, o[2]]} intensity={14} distance={12} decay={2} color="#ffd9a0" /></>;
    case "workhouse":
      return <><hemisphereLight args={["#e8e2cd", "#6a6050", 1.6]} />{sun([-20, 40, 30], 2.2, "#ffe9cc")}</>;
    case "brewery":
      return <hemisphereLight args={["#ffe2c0", "#3a2a1a", 0.6]} />;
    case "hampstead":
      return <><hemisphereLight args={["#cfe4ff", "#6a7a40", 1.1]} />{sun([-30, 50, 40], 3.2)}</>;
    case "cutaway":
      return <><hemisphereLight args={["#f2eee2", "#6a5a4a", 1.8]} /><directionalLight position={[o[0] + 4, 10, o[2] + 12]} intensity={1.6} color="#fff4e0" /></>;
  }
  return null;
};

export const PumpShort: React.FC<{ captions: boolean; motionBlur: boolean; look?: Partial<Look> }> = ({ captions, motionBlur, look }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const [fontReady, setFontReady] = useState(false);
  const [handle] = useState(() => delayRender("loading Nunito"));
  useEffect(() => {
    Promise.all([document.fonts.load('900 64px "Nunito"'), document.fonts.ready]).catch(() => undefined)
      .then(() => { setFontReady(true); continueRender(handle); });
  }, [handle]);
  const plan = useMemo(() => buildPlan(timeline), []);
  const chunks = useMemo(() => captionChunks(timeline), []);
  let si = 0;
  for (let i = 0; i < plan.shots.length; i++) if (plan.shots[i].from <= frame) si = i;
  const shot = plan.shots[si];
  const hasMix = getStaticFiles().some((f) => f.name === "pump/mix.wav");
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {fontReady && <ThreeCanvas width={width} height={height} shadows dpr={1} gl={{ antialias: false, preserveDrawingBuffer: true }} camera={{ fov: 40, near: 0.05, far: 2000 }}>
        <Lights set={shot.set} modern={shot.id === "today"} aerial={shot.id === "soho"} />
        {shot.render(frame)}
        <RenderLoop frame={frame} keys={plan.keys} kicks={plan.kicks} look={{ ...DEFAULT_LOOK, ...PUMP_LOOK, ...look }} blur={motionBlur} />
      </ThreeCanvas>}
      <Flash frame={frame} at={plan.flashes} />
      {captions && <Captions frame={frame} chunks={chunks} />}
      {hasMix && <Audio src={staticFile("pump/mix.wav")} />}
    </AbsoluteFill>
  );
};
