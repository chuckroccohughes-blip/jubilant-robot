// "Why Houston Made You Walk Farther": the shot plan.
// Every shot and camera key is anchored to a phrase of the script (words.json), so a new voice take
// re-times the whole film. Rules from the Ricks breakdown:
//   new framing every ~1.5 s · scenes linked by 0.4-1.5 s eased moves · holds always creep in ·
//   hard cuts only in the confrontation beat · lighting says the time of day · flash on reveals ·
//   in-world props instead of graphics · last frame loops back into the first.
import React from "react";
import { Actor, FxCard, walk } from "../../engine/Actors";
import { CamKey, Pose } from "../../engine/camera";
import { Timeline, V3, easeOut, ramp } from "../../engine/timing";
import { ToonSpec } from "../../engine/toon";
import { Apron, CAROUSEL, Hall, Office, at, planePath } from "./sets";

export type SetName = "apron" | "hall" | "office";
export type Shot = { id: string; set: SetName; from: number; render: (f: number) => React.ReactNode };
export type Plan = { shots: Shot[]; keys: CamKey[]; kicks: number[]; flashes: number[] };

const TRAVELER_COLORS = ["#e0702e", "#3d8fd6", "#2e9e6a", "#c94f7c", "#f0b429", "#7a5cc7", "#d9472f", "#2bb3a6"];
const HAIRS: ToonSpec["hair"][] = ["tuft", "bob", "none", "spikes", "bob", "tuft", "none", "bob"];
const trav = (i: number, extra: Partial<ToonSpec> = {}): ToonSpec => ({ costume: "traveler", color: TRAVELER_COLORS[i % 8], hair: HAIRS[i % 8], ...extra });

const H = (p: V3) => at("hall", p);
const O = (p: V3) => at("office", p);
const A = (p: V3) => at("apron", p);
const pose = (pos: V3, look: V3, fov = 40, roll = 0): Pose => ({ pos, look, fov, roll });

export function buildPlan(T: Timeline): Plan {
  const keys: CamKey[] = [];
  const shots: Shot[] = [];
  const K = (f: number, p: Pose, o: Partial<CamKey> = {}) => keys.push({ f, pose: p, ...o });

  // ---------------- anchors ----------------
  const fYouSee = T.at("You see");
  const fBaggage = T.at("the wait at baggage claim");
  const fBosses = T.at("So the bosses do");
  const fHire = T.at("They hire");
  const fWorks = T.at("It works");
  const fEight = T.at("eight minutes");
  const fWell = T.at("well inside");
  const fBut = T.at("But the complaints");
  const fStop = T.at("So the bosses stop");
  const fTime = T.at("They time everything");
  const fWalking = T.at("Walking from the plane");
  const fThen = T.at("Then everybody stands");
  const fSeven = T.at("for seven more");
  const fManager = T.at("One manager");
  const fMove = T.at("Move the planes");
  const fStare = T.at("The others just stare");
  const fYouWant = T.at("You want");
  const fLonger = T.at("trip longer");
  const fAnyway = T.at("But they do it anyway");
  const fArriving = T.at("Arriving flights");
  const fBags = T.at("and the bags go");
  const fVeryEnd = T.at("at the very end");
  const fNow = T.at("Now the walk");
  const fShowUp = T.at("and the bags show up");
  const fZero = T.at("And the complaints drop");
  const fReveal = T.at("You see#2");
  const fStanding = T.at("Standing still was");
  const fWhenWalk = T.at("When you're walking");
  const fFlies = T.at("time flies");
  const fStaring = T.at("When you're staring");
  const fTen = T.at("like ten");
  const fToday = T.at("So today");
  const fArrive = T.at("and arrive right");
  const fAll = T.at("all because");
  const END = T.lastFrame;

  // ---------------- 1. hook: the long corridor, travellers walking toward us ----------------
  const OPEN = pose(H([64, 1.3, 2.2]), H([30, 1.6, -0.6]), 38, 0);
  K(0, OPEN, { creep: 0.003 });
  K(T.at("and suddenly"), pose(H([52, 1.55, 0.9]), H([44, 1.5, 0]), 34, -3), { glide: 20 });
  const walkers = (f: number, f0: number, f1: number, proud = false) =>
    [0, 1, 2, 3, 4].map((i) => {
      const w = walk(f, f0 - 40, f1, H([6 + i * 2.2, 0, -2 + (i % 3) * 1.6]), H([44 - i * 2.6, 0, -2 + (i % 3) * 1.6]));
      return <Actor key={i} spec={trav(i, { pose: "walk", phase: w.phase, expr: proud ? "proud" : f > T.at("happy") - 2 ? "happy" : "neutral", prop: i % 2 ? "suitcase" : "none" })} pos={w.pos} blink={{ frame: f, seed: i + 1 }} />;
    });
  shots.push({ id: "hook", set: "hall", from: 0, render: (f) => <>
    {walkers(f, 0, fYouSee)}
    <FxCard kind="sparkle" pos={H([45, 2.3, 0.4])} size={0.8} pop={ramp(f, T.at("happy") - 2, 6)} />
  </> });

  // ---------------- 2. establishing: a Houston airport ----------------
  K(fYouSee, pose(A([95, 30, 95]), A([30, 6, -5]), 46, 0), { cut: true });
  K(fYouSee + 4, pose(A([70, 11, 62]), A([36, 12, -9]), 42, 0), { glide: 34 });
  K(T.at("one complaint"), pose(A([40, 7, 28]), A([40, 7, -10]), 40, 0), { glide: 30, creep: 0.004 });
  shots.push({ id: "houston", set: "apron", from: fYouSee, render: () => <Apron planeT={0} /> });

  // ---------------- 3. the wait at baggage claim ----------------
  const crowd = (f: number, mood: (i: number) => ToonSpec["expr"], extra: (i: number) => Partial<ToonSpec> = () => ({})) =>
    [[-1.2, -3.4], [-1.2, -2.3], [-1.25, 2.2], [-1.2, 3.3], [1.3, -2.2], [1.3, 1.6]].map(([dx, dz], i) => (
      <Actor key={"c" + i} spec={trav(i + 2, { expr: mood(i), pose: i === 1 ? "cross" : i === 4 ? "hips" : "stand", ...extra(i) })} pos={H([CAROUSEL[0] + dx * 1.9 - 0.2 * Math.sign(dx), 0, dz])} blink={{ frame: f, seed: i + 7 }} />
    ));
  K(fBaggage, pose(H([129.5, 1.9, 5.6]), H([137, 1.0, -0.6]), 42, 3), { cut: true, creep: 0.003 });
  K(fBosses - 14, pose(H([131, 1.5, 3.2]), H([136.6, 1.4, -1.2]), 36, 0), { glide: 16 });
  shots.push({ id: "claim", set: "hall", from: fBaggage, render: (f) => <>
    <Hall f={f} clockTurns={(i) => f / 900 + i * 0.13} running={false} bags={0} carNumber="1" waitText="WAITING…" />
    {crowd(f, (i) => (i % 3 === 0 ? "angry" : i % 3 === 1 ? "bored" : "stare"))}
  </> });

  // ---------------- 4. the bosses ----------------
  const bosses = (f: number, expr: [ToonSpec["expr"], ToonSpec["expr"]], extra: [Partial<ToonSpec>, Partial<ToonSpec>] = [{}, {}]) => <>
    <Actor spec={{ costume: "boss", hair: "none", expr: expr[0], ...extra[0] }} pos={O([-0.7, 0, -2.4])} blink={{ frame: f, seed: 21 }} />
    <Actor spec={{ costume: "boss", hair: "tuft", expr: expr[1], ...extra[1] }} pos={O([0.7, 0, -2.4])} blink={{ frame: f, seed: 22 }} />
  </>;
  K(fBosses, pose(O([3.0, 2.5, 3.4]), O([0, 1.2, -1.8]), 42, 0), { cut: true });
  K(fBosses + 3, pose(O([0.9, 1.75, 2.8]), O([0, 1.3, -1.9]), 42, 0), { glide: 22, creep: 0.004 });
  shots.push({ id: "office1", set: "office", from: fBosses, render: (f) => <>
    <Office letters={150} pour={0} f={f} />
    {bosses(f, ["stare", "worried"], [{ pose: "hips" }, { pose: "cross" }])}
  </> });

  // ---------------- 5. more baggage handlers pop in ----------------
  K(fHire, pose(H([147, 2.0, 6.5]), H([140, 1.1, -1]), 42, 0), { cut: true, creep: 0.003 });
  shots.push({ id: "handlers", set: "hall", from: fHire, render: (f) => <>
    <Hall f={f} clockTurns={(i) => f / 900 + i * 0.13} running={false} bags={0} carNumber="1" waitText="WAITING…" />
    {[0, 1, 2, 3, 4].map((i) => {
      const t0 = T.at("baggage handlers") - 6 + i * 4;
      const k = easeOut(f, t0, 6);
      return k > 0 ? <group key={i} scale={[1, k, 1]} position={H([CAROUSEL[0] + 2.4, 0, -3.4 + i * 1.5])}>
        <Actor spec={{ costume: "handler", expr: i % 2 ? "happy" : "neutral", pose: i === 2 ? "up" : "stand" }} pos={[0, 0, 0]} blink={{ frame: f, seed: 30 + i }} />
      </group> : null;
    })}
    <FxCard kind="sparkle" pos={H([140.6, 2.6, 0.2])} size={1.2} pop={ramp(f, T.at("handlers") - 2, 6)} />
  </> });

  // ---------------- 6. it works: the wait board counts down to 8 ----------------
  K(fWorks, pose(H([140, 3.0, 5.0]), H([155.9, 4.4, 0]), 42, 0), { glide: 18, creep: 0.004 });
  K(fWell, pose(H([146, 4.0, 3.4]), H([156, 4.7, -0.6]), 40, 2), { glide: 14 });
  shots.push({ id: "board", set: "hall", from: fWorks, render: (f) => {
    const n = Math.round(20 - 12 * ramp(f, T.at("average") - 4, fEight - T.at("average") + 8));
    const ok = f >= fWell;
    return <>
      <Hall f={f} clockTurns={(i) => f / 900 + i * 0.13} running bags={6} carNumber="1" waitText={`AVG WAIT ${n} MIN`} waitColor={ok ? "#3cff7a" : n > 10 ? "#ff4b3a" : "#ffd22e"} />
      {crowd(f, () => "stare")}
      <FxCard kind="check" pos={H([155.2, 6.6, -2.8])} size={1.4} pop={ramp(f, fWell, 6)} />
    </>;
  } });

  // ---------------- 7. but the complaints keep pouring in ----------------
  K(fBut, pose(O([0, 2.6, 2.4]), O([0, 1.2, -1.6]), 44, -4), { cut: true });
  K(fBut + 2, pose(O([-0.6, 1.8, 2.6]), O([0, 1.5, -1.9]), 42, -2), { glide: 26, creep: 0.005 });
  shots.push({ id: "pour", set: "office", from: fBut, render: (f) => <>
    <Office letters={Math.round(150 + 70 * ramp(f, fBut, fStop - fBut))} pour={1} f={f} />
    {bosses(f, ["shocked", "worried"], [{ sweat: true, pose: "up" }, { sweat: true }])}
  </> });

  // ---------------- 8. they go stand at the carousel, stopwatches out ----------------
  K(fStop, pose(H([112, 1.7, 3]), H([124, 1.4, 0]), 42, 0), { cut: true });
  K(fStop + 4, pose(H([128, 1.8, 5.2]), H([134, 1.3, 0]), 40, 0), { glide: 34 });
  K(fTime, pose(H([130.4, 1.5, 3.8]), H([133.6, 1.3, 0.0]), 32, 3), { glide: 12, creep: 0.004 });
  shots.push({ id: "gostand", set: "hall", from: fStop, render: (f) => {
    const a = walk(f, fStop, fTime - 4, H([116, 0, 0.8]), H([133.2, 0, 0.4]));
    const b = walk(f, fStop + 6, fTime, H([114, 0, -0.8]), H([134, 0, -1.4]));
    const watch = f >= fTime;
    return <>
      <Hall f={f} clockTurns={(i) => f / 900 + i * 0.13} running bags={0} carNumber="1" waitText="AVG WAIT 8 MIN" waitColor="#3cff7a" />
      {crowd(f, () => "bored")}
      <Actor spec={{ costume: "boss", hair: "none", expr: watch ? "stare" : "neutral", pose: watch ? "hold" : a.moving ? "walk" : "stand", phase: a.phase, prop: watch ? "stopwatch" : "none", watchText: "0:00" }} pos={a.pos} blink={{ frame: f, seed: 21 }} />
      <Actor spec={{ costume: "boss", hair: "tuft", expr: "stare", pose: b.moving ? "walk" : "hold", phase: b.phase, prop: b.moving ? "none" : "stopwatch", watchText: "0:00" }} pos={b.pos} blink={{ frame: f, seed: 22 }} />
    </>;
  } });

  // ---------------- 9. one minute of walking ----------------
  K(fWalking, pose(H([18.5, 1.5, 2.6]), H([12.5, 1.2, 0]), 46, 0), { cut: true });
  K(fWalking + 1, pose(H([32.5, 1.5, 2.6]), H([26.5, 1.2, 0]), 46, 0), { glide: fThen - fWalking - 1, creep: 0, linear: true });
  shots.push({ id: "oneminute", set: "hall", from: fWalking, render: (f) => {
    const sec = Math.min(60, Math.round(60 * ramp(f, fWalking, fThen - fWalking)));
    const boss = walk(f, fWalking, fThen, H([13, 0, 0.9]), H([27, 0, 0.9]));
    return <>
      <Hall f={f} clockTurns={(i) => f / 900 + i * 0.13} running={false} bags={0} carNumber="1" waitText="AVG WAIT 8 MIN" waitColor="#3cff7a" />
      {[0, 1, 2].map((i) => { const w = walk(f, fWalking, fThen, H([12 - i * 1.5, 0, -1.4 + i * 0.5]), H([26 - i * 1.5, 0, -1.4 + i * 0.5])); return <Actor key={i} spec={trav(i + 3, { pose: "walk", phase: (w.phase + i * 3) % 8, prop: i === 1 ? "suitcase" : "none" })} pos={w.pos} blink={{ frame: f, seed: i + 40 }} />; })}
      <Actor spec={{ costume: "boss", hair: "none", expr: "stare", pose: boss.moving ? "walk" : "hold", phase: boss.phase, prop: "stopwatch", watchText: `0:${String(sec).padStart(2, "0")}`.replace("0:60", "1:00") }} pos={boss.pos} />
    </>;
  } });

  // ---------------- 10. seven minutes staring at an empty belt ----------------
  K(fThen, pose(H([127, 1.4, 6.2]), H([137, 1.0, 0]), 38, 0), { cut: true, creep: 0.002 });
  K(fSeven, pose(H([130.8, 1.5, 3.4]), H([133.7, 1.35, -0.1]), 30, -3), { glide: 10, creep: 0.006 });
  shots.push({ id: "staring", set: "hall", from: fThen, render: (f) => {
    const mins = 1 + Math.min(7, Math.floor(7 * ramp(f, fThen, fManager - fThen - 6)));
    return <>
      <Hall f={f} clockTurns={(i) => f / 140 + i * 0.13} running bags={0} carNumber="1" waitText="AVG WAIT 8 MIN" waitColor="#3cff7a" />
      {crowd(f, () => "bored")}
      <Actor spec={{ costume: "boss", hair: "none", expr: "bored", pose: "hold", prop: "stopwatch", watchText: `${mins}:00` }} pos={H([133.4, 0, 0.4])} />
      <Actor spec={{ costume: "boss", hair: "tuft", expr: "bored", pose: "hold", prop: "stopwatch", watchText: `${mins}:00` }} pos={H([134.2, 0, -1.4])} />
    </>;
  } });

  // ---------------- 11. one manager has an idea ----------------
  const trio = (f: number, ex: [ToonSpec["expr"], ToonSpec["expr"], ToonSpec["expr"]], mPose: ToonSpec["pose"] = "stand") => <>
    <Actor spec={{ costume: "boss", hair: "none", expr: ex[0], pose: "stand" }} pos={H([131, 0, -1.6])} blink={{ frame: f, seed: 21 }} />
    <Actor spec={{ costume: "boss", hair: "tuft", expr: ex[1], pose: "cross" }} pos={H([131.6, 0, 0.3])} blink={{ frame: f, seed: 22 }} />
    <Actor spec={{ costume: "manager", hair: "spikes", expr: ex[2], pose: mPose }} pos={H([129.6, 0, 1.6])} blink={{ frame: f, seed: 23 }} />
  </>;
  K(fManager, pose(H([123.4, 1.7, 5.6]), H([130.2, 1.3, 0.4]), 40, 0), { cut: true, creep: 0.004 });
  K(fMove, pose(H([125.4, 1.65, 4.4]), H([129.8, 1.45, 1.4]), 36, 4), { glide: 8, creep: 0.005 });
  shots.push({ id: "idea", set: "hall", from: fManager, render: (f) => <>
    <Hall f={f} clockTurns={(i) => f / 900 + i * 0.13} running bags={0} carNumber="1" waitText="AVG WAIT 8 MIN" waitColor="#3cff7a" />
    {trio(f, ["bored", "bored", f >= T.at("idea") ? "idea" : "neutral"], f >= fMove ? "point" : "stand")}
    <FxCard kind="bulb" pos={H([129.6, 2.35, 1.6])} size={0.45} pop={ramp(f, T.at("idea") - 2, 6)} />
  </> });

  // ---------------- 12. confrontation: the only fast cutting in the film ----------------
  K(fStare, pose(H([126.4, 1.6, 3.6]), H([131.2, 1.35, -1.0]), 34, 0), { cut: true, creep: 0.005 });
  K(fYouWant, pose(H([128.6, 1.55, 3.2]), H([131.6, 1.45, 0.3]), 30, -4), { cut: true, creep: 0.007 });
  K(T.at("make the trip"), pose(H([126.6, 1.6, 5.0]), H([131, 1.3, -0.3]), 38, 0), { cut: true, creep: 0.005 });
  K(fLonger, pose(H([127.2, 1.6, 3.6]), H([129.6, 1.5, 1.6]), 30, 5), { cut: true, creep: 0.008 });
  shots.push({ id: "confront", set: "hall", from: fStare, render: (f) => <>
    <Hall f={f} clockTurns={(i) => f / 900 + i * 0.13} running bags={0} carNumber="1" waitText="AVG WAIT 8 MIN" waitColor="#3cff7a" />
    {trio(f, ["stare", f >= fYouWant ? "shocked" : "stare", f >= fLonger ? "smug" : "idea"], f >= fLonger ? "hips" : "point")}
    <FxCard kind="question" pos={H([131.4, 2.5, 0.2])} size={0.7} pop={ramp(f, fYouWant, 5)} />
  </> });

  // ---------------- 13. the tow: planes park far from the terminal ----------------
  const tow = (f: number) => ramp(f, fAnyway, fBags - fAnyway);
  // aerial that follows the towed plane: a key every 10 frames aimed at where the plane is
  for (let f = fAnyway; f < fBags; f += 10) {
    const p = planePath(tow(f === fAnyway ? f : f + 10)).p; // a glide arrives 10 frames later: aim ahead
    const k = (f - fAnyway) / (fBags - fAnyway);
    K(f, pose(A([p[0] + 8, 30 + k * 6, p[2] + 62]), A([p[0] - 4, 2, p[2]]), 50, -2 * k), f === fAnyway ? { cut: true } : { glide: 10, linear: true, creep: 0 });
  }
  shots.push({ id: "tow", set: "apron", from: fAnyway, render: (f) => <Apron planeT={tow(f)} /> });

  // ---------------- 14. fly the whole corridor to carousel 9 ----------------
  K(fBags, pose(H([4, 2.2, 1]), H([30, 1.8, 0]), 44, 0), { cut: true });
  K(fBags + 2, pose(H([118, 2.6, 1]), H([140, 2.2, -3]), 46, 0), { glide: fVeryEnd - fBags + 6, creep: 0 });
  K(fVeryEnd + 8, pose(H([130, 2.4, 3.4]), H([138, 4.0, -5.4]), 38, 0), { glide: 14, creep: 0.004 });
  shots.push({ id: "flythrough", set: "hall", from: fBags, render: (f) => <>
    <Hall f={f} clockTurns={(i) => f / 900 + i * 0.13} running={false} bags={0} carNumber="9" waitText="AVG WAIT 8 MIN" waitColor="#3cff7a" />
    <FxCard kind="sparkle" pos={H([138, 5.4, -5.2])} size={1.4} pop={ramp(f, fVeryEnd, 6)} />
  </> });

  // ---------------- 15. a walk six times longer; bags arrive on time ----------------
  K(fNow, pose(H([22, 1.5, 2.8]), H([15, 1.2, -0.4]), 48, 0), { cut: true });
  K(fNow + 1, pose(H([51, 1.5, 2.8]), H([44, 1.2, -0.4]), 48, 0), { glide: fShowUp - fNow - 1, creep: 0, linear: true });
  shots.push({ id: "longwalk", set: "hall", from: fNow, render: (f) => <>
    <Hall f={f} clockTurns={(i) => f / 200 + i * 0.13} running={false} bags={0} carNumber="9" waitText="AVG WAIT 8 MIN" waitColor="#3cff7a" />
    {[0, 1, 2, 3].map((i) => { const w = walk(f, fNow, fShowUp, H([16 - i * 1.6, 0, -1.4 + (i % 2) * 1.2]), H([45 - i * 1.6, 0, -1.4 + (i % 2) * 1.2])); return <Actor key={i} spec={trav(i, { pose: "walk", phase: (w.phase + i * 2) % 8, expr: "neutral", prop: i % 2 ? "suitcase" : "none" })} pos={w.pos} blink={{ frame: f, seed: i + 50 }} />; })}
  </> });
  K(fShowUp, pose(H([128, 1.7, 6.5]), H([138, 0.9, -2.5]), 40, 0), { cut: true });
  K(fShowUp + 3, pose(H([133, 1.4, 3.2]), H([138, 0.9, -3.8]), 36, 2), { glide: 30, creep: 0.004 });
  shots.push({ id: "bagsarrive", set: "hall", from: fShowUp, render: (f) => {
    const bags = Math.floor(9 * ramp(f, fShowUp + 6, fZero - fShowUp - 6));
    return <>
      <Hall f={f} clockTurns={(i) => f / 900 + i * 0.13} running bags={bags} carNumber="9" waitText="AVG WAIT 8 MIN" waitColor="#3cff7a" />
      {[0, 1, 2, 3].map((i) => { const w = walk(f, fShowUp - 20, fShowUp + 26, H([122 + i, 0, 3 - i * 1.2]), H([135.6, 0, 2.8 - i * 1.8])); return <Actor key={i} spec={trav(i, { pose: w.moving ? "walk" : "stand", phase: w.phase, expr: w.moving ? "neutral" : "happy" })} pos={w.pos} blink={{ frame: f, seed: i + 50 }} />; })}
    </>;
  } });

  // ---------------- 16. complaints drop to almost zero ----------------
  K(fZero, pose(O([0, 1.6, 2.4]), O([0, 1.2, -1.6]), 40, 0), { cut: true, creep: 0.004 });
  K(fReveal - 10, pose(O([0, 1.25, 0.6]), O([0, 0.9, -1.3]), 34, 0), { glide: 12 });
  shots.push({ id: "zero", set: "office", from: fZero, render: (f) => <>
    <Office letters={Math.max(1, Math.round(220 * (1 - ramp(f, fZero + 4, 22))))} pour={0} f={f} />
    {bosses(f, ["proud", "happy"], [{ pose: "up" }, { pose: "hips" }])}
    <FxCard kind="sparkle" pos={O([0, 1.3, -1.3])} size={0.7} pop={ramp(f, T.at("almost zero"), 6)} />
  </> });

  // ---------------- 17. reveal: the clock was never the problem ----------------
  K(fReveal, pose(H([148, 4.6, 6.0]), H([155.9, 4.8, 6]), 32, 0), { cut: true, creep: 0.006 });
  K(fStanding, pose(H([131.4, 1.5, 3.0]), H([133.4, 1.3, 0.4]), 30, -3), { cut: true, creep: 0.006 });
  shots.push({ id: "reveal", set: "hall", from: fReveal, render: (f) => <>
    <Hall f={f} clockTurns={(i) => (i === 9 ? 0.42 + (f - fReveal) / 2400 : 0.2)} running bags={0} carNumber="9" waitText="AVG WAIT 8 MIN" waitColor="#3cff7a" />
    <Actor spec={trav(5, { expr: "bored" })} pos={H([133.4, 0, 0.4])} blink={{ frame: f, seed: 60 }} />
    {crowd(f, () => "bored")}
  </> });
  // walking = time flies: clocks spin while the camera tracks a walker
  K(fWhenWalk, pose(H([35.5, 1.2, -2.6]), H([41, 2.2, 3.9]), 56, 0), { cut: true });
  K(fWhenWalk + 1, pose(H([53.5, 1.2, -2.6]), H([59, 2.2, 3.9]), 56, 3), { glide: fStaring - fWhenWalk - 1, creep: 0, linear: true });
  shots.push({ id: "flies", set: "hall", from: fWhenWalk, render: (f) => {
    const w = walk(f, fWhenWalk, fStaring, H([39, 0, 1.0]), H([57, 0, 1.0]));
    return <>
      <Hall f={f} clockTurns={(i) => (f - fWhenWalk) * 0.02 * ramp(f, fFlies - 6, 8) * 6 + i * 0.13} running={false} bags={0} carNumber="9" waitText="AVG WAIT 8 MIN" waitColor="#3cff7a" />
      <Actor spec={trav(5, { pose: "walk", phase: w.phase, expr: "happy", prop: "suitcase" })} pos={w.pos} />
      <FxCard kind="speed" pos={[w.pos[0] - 0.9, 1.0, w.pos[2]]} size={0.9} pop={ramp(f, fFlies - 4, 4)} />
    </>;
  } });
  // staring = every minute feels like ten: clock crawls, cobweb grows
  K(fStaring, pose(H([129.4, 1.6, 4.6]), H([133.4, 1.3, 0.4]), 34, 0), { cut: true, creep: 0.004 });
  K(fTen, pose(H([131.4, 1.5, 2.9]), H([133.4, 1.4, 0.4]), 32, -4), { glide: 8, creep: 0.006 });
  shots.push({ id: "ten", set: "hall", from: fStaring, render: (f) => <>
    <Hall f={f} clockTurns={(i) => 0.2 + i * 0.13 + (f - fStaring) / 20000} running bags={0} carNumber="9" waitText="AVG WAIT 8 MIN" waitColor="#3cff7a" />
    <Actor spec={trav(5, { expr: "bored" })} pos={H([133.4, 0, 0.4])} />
    <FxCard kind="cobweb" pos={H([133.0, 1.95, 0.55])} size={0.9} pop={ramp(f, fTen - 4, 8)} />
  </> });

  // ---------------- 18. payoff and loop ----------------
  K(fToday, pose(H([25, 0.8, 2.4]), H([18, 1.5, -0.4]), 50, 0), { cut: true });
  K(fToday + 1, pose(H([51, 0.8, 2.4]), H([44, 1.5, -0.4]), 50, 3), { glide: fArrive - fToday - 1, creep: 0, linear: true });
  shots.push({ id: "march", set: "hall", from: fToday, render: (f) => <>
    <Hall f={f} clockTurns={(i) => f / 300 + i * 0.13} running={false} bags={0} carNumber="9" waitText="AVG WAIT 8 MIN" waitColor="#3cff7a" />
    {[0, 1, 2, 3, 4].map((i) => { const w = walk(f, fToday, fArrive, H([18 + i * 2, 0, -1.6 + (i % 3) * 1.3]), H([44 + i * 2, 0, -1.6 + (i % 3) * 1.3])); return <Actor key={i} spec={trav(i, { pose: "walk", phase: (w.phase + i * 2) % 8, expr: "proud", prop: i % 2 ? "suitcase" : "none" })} pos={w.pos} tilt={-4} />; })}
  </> });
  K(fArrive, pose(H([131, 1.5, 4.8]), H([137, 1.0, -2.8]), 38, 0), { cut: true });
  K(fAll - 4, pose(H([132.5, 1.4, 3.2]), H([137.6, 1.0, -3.6]), 34, 0), { glide: 14, creep: 0.003 });
  shots.push({ id: "arrive", set: "hall", from: fArrive, render: (f) => {
    const bag = ramp(f, T.at("their bags") - 4, 8);
    return <>
      <Hall f={f} clockTurns={(i) => f / 900 + i * 0.13} running bags={Math.round(3 + 5 * bag)} carNumber="9" waitText="AVG WAIT 8 MIN" waitColor="#3cff7a" />
      {[0, 1, 2].map((i) => { const w = walk(f, fArrive - 20, T.at("their bags"), H([126 + i, 0, 3.2 - i * 1.4]), H([135.6, 0, 2.8 - i * 1.8])); return <Actor key={i} spec={trav(i, { pose: w.moving ? "walk" : "up", phase: w.phase, expr: "proud" })} pos={w.pos} />; })}
    </>;
  } });
  // back to the opening frame so the loop is seamless
  K(fAll, pose(H([70, 1.6, 2.6]), H([40, 1.5, -0.4]), 40, 0), { cut: true });
  K(fAll + 2, OPEN, { glide: END - fAll - 2, creep: 0 });
  shots.push({ id: "loop", set: "hall", from: fAll, render: (f) => <>
    <Hall f={f} clockTurns={(i) => f / 900 + i * 0.13} running={false} bags={0} carNumber="9" waitText="AVG WAIT 8 MIN" waitColor="#3cff7a" />
    {walkers(f - END, 0, fYouSee)}
  </> });

  // hall shots without an explicit Hall (hook) still need the set
  shots[0].render = ((orig) => (f: number) => <>
    <Hall f={f} clockTurns={(i) => f / 900 + i * 0.13} running={false} bags={0} carNumber="9" waitText="AVG WAIT 8 MIN" waitColor="#3cff7a" />
    {orig(f)}
  </>)(shots[0].render);

  keys.sort((a, b) => a.f - b.f);
  const kicks: number[] = []; // impact frames for flip-shakes (none in this story)
  return { shots, keys, kicks, flashes: [fReveal, T.at("almost zero")] };
}
