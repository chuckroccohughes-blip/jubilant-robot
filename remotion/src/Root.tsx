import React from "react";
import { AbsoluteFill, Composition } from "remotion";
import { AIRPORT_FRAMES, AirportShort, FPS } from "./shorts/airport/Short";
import { drawToon, ToonSpec } from "./engine/toon";
import { PUMP_FRAMES, PumpShort } from "./shorts/pump/Short";

// QA sheet: every costume and expression on one page, to check the character style at a glance
const ToonSheet: React.FC = () => {
  const exprs: ToonSpec["expr"][] = ["neutral", "happy", "angry", "smug", "shocked", "stare", "bored", "proud", "idea", "worried"];
  const specs: ToonSpec[] = [
    ...exprs.map((e, i) => ({ costume: "traveler" as const, color: ["#e0702e", "#3d8fd6", "#2e9e6a", "#c94f7c", "#f0b429"][i % 5], hair: (["tuft", "bob", "none", "spikes"] as const)[i % 4], expr: e })),
    { costume: "boss", expr: "stare", pose: "hold", prop: "stopwatch", watchText: "7:00" },
    { costume: "boss", hair: "tuft", expr: "worried", pose: "cross", sweat: true },
    { costume: "manager", hair: "spikes", expr: "idea", pose: "point" },
    { costume: "handler", expr: "happy", pose: "up" },
    { costume: "traveler", color: "#3d8fd6", pose: "walk", phase: 2, prop: "suitcase", expr: "proud" },
    { costume: "traveler", color: "#7a5cc7", pose: "hips", expr: "angry", hair: "bob" },
    { costume: "doctor", hat: "tophat", hair: "whiskers", pose: "hold", prop: "notebook" },
    { costume: "gent", hat: "tophat", hair: "whiskers", expr: "smug", pose: "hold", prop: "hanky" },
    { costume: "dress", hat: "bonnet", color: "#2a2a33", expr: "happy", pose: "up" },
    { costume: "worker", hat: "flatcap", expr: "proud", pose: "up", prop: "mug" },
    { costume: "inmate", hair: "tuft", expr: "neutral" },
    { costume: "worker", hat: "flatcap", color: "#4a5a3a", pose: "hold", prop: "wrench" },
  ];
  return (
    <AbsoluteFill style={{ background: "#7fa7c9", flexDirection: "row", flexWrap: "wrap", alignContent: "flex-start", padding: 20 }}>
      {specs.map((s, i) => <img key={i} src={drawToon(s).toDataURL()} style={{ width: 200, height: 400 }} />)}
    </AbsoluteFill>
  );
};

export const Root: React.FC = () => (
  <>
    <Composition id="AirportShort" component={AirportShort} durationInFrames={AIRPORT_FRAMES} fps={FPS} width={1080} height={1920}
      defaultProps={{ captions: true, motionBlur: true }} />
    <Composition id="PumpShort" component={PumpShort} durationInFrames={PUMP_FRAMES} fps={30} width={1080} height={1920}
      defaultProps={{ captions: true, motionBlur: true }} />
    <Composition id="ToonSheet" component={ToonSheet} durationInFrames={1} fps={30} width={1080} height={1900} />
  </>
);
