// "Why London Took the Handle Off a Pump": the shot plan, anchored to script phrases.
// Real deaths: no bodies, no sick people, no child on screen. Deaths read as wreaths on doors,
// a chalk counter and marks on a map. The cesspool beat is told with objects only.
import React from "react";
import { Actor, FxCard, walk } from "../../engine/Actors";
import { CamKey, Pose } from "../../engine/camera";
import { Timeline, V3, easeOut, ramp } from "../../engine/timing";
import { ToonSpec } from "../../engine/toon";
import { BoardRoom, Brewery, Cutaway, Hampstead, MiasmaPuff, PumpSet, STREET_PUMP, Street, Study, Workhouse, at } from "./sets";

export type Shot = { id: string; set: PumpSet; from: number; render: (f: number) => React.ReactNode };
export type Plan = { shots: Shot[]; keys: CamKey[]; kicks: number[]; flashes: number[] };

const S = (p: V3) => at("street", p);
const ST = (p: V3) => at("study", p);
const B = (p: V3) => at("board", p);
const W = (p: V3) => at("workhouse", p);
const BR = (p: V3) => at("brewery", p);
const HM = (p: V3) => at("hampstead", p);
const C = (p: V3) => at("cutaway", p);
const pose = (pos: V3, look: V3, fov = 40, roll = 0): Pose => ({ pos, look, fov, roll });

const DOCTOR: ToonSpec = { costume: "doctor", hat: "tophat", hair: "whiskers" };
const GENTS: ToonSpec[] = [
  { costume: "gent", hat: "tophat", hair: "whiskers", color: "#3b2f2a" },
  { costume: "gent", hat: "tophat", hair: "none", color: "#2a3a2e" },
  { costume: "gent", hat: "tophat", hair: "tuft", color: "#3a2a3a" },
];
const FOLK: ToonSpec[] = [
  { costume: "worker", hat: "flatcap", color: "#7a5a3a" },
  { costume: "dress", hat: "bonnet", color: "#5a3a4a" },
  { costume: "worker", hat: "flatcap", color: "#4a5a3a" },
  { costume: "dress", hat: "bonnet", color: "#2f4a6a" },
  { costume: "worker", hat: "none", hair: "tuft", color: "#6a4a2a" },
  { costume: "dress", hat: "bonnet", color: "#6a5a3a" },
];

export function buildPlan(T: Timeline): Plan {
  const keys: CamKey[] = [];
  const shots: Shot[] = [];
  const K = (f: number, p: Pose, o: Partial<CamKey> = {}) => keys.push({ f, pose: p, ...o });
  const a = (p: string, o = 0) => T.at(p, o);
  const END = T.lastFrame;

  const PUMP_CU = pose(S([0.1, 1.6, -0.9]), S([2.5, 1.45, -5.4]), 36);
  const WIDE = pose(S([-14, 1.5, 2.5]), S([2.5, 1.6, -5.4]), 44);

  // 1 ── hook: a foggy street of wreathed doors, a doctor pointing at the pump
  K(0, WIDE, { creep: 0.003 });
  K(a("and one doctor"), pose(S([-4, 1.6, 0.5]), S([1.5, 1.5, -5]), 38), { glide: 26 });
  K(a("inside a water pump"), PUMP_CU, { glide: 14, creep: 0.006 });
  shots.push({ id: "hook", set: "street", from: 0, render: (f) => <>
    <Street f={f} wreaths={8} miasma={0.6} />
    <Actor spec={{ ...DOCTOR, expr: f > a("killer") ? "stare" : "neutral", pose: f > a("one doctor said") ? "point" : "stand" }} pos={S([0.4, 0, -4.4])} blink={{ frame: f, seed: 1 }} />
    <FxCard kind="exclaim" pos={S([2.5, 2.9, -5.4])} size={0.7} pop={ramp(f, a("water pump") - 2, 6)} />
  </> });

  // 2 ── 1854, Soho; 500 dead in ten days; everybody blames the air
  K(a("You see"), pose(S([-34, 24, 0]), S([8, 0, 0]), 46), { cut: true });
  K(a("You see", 2), pose(S([-14, 13, 0.5]), S([12, 0.5, -0.5]), 44), { glide: a("In ten days") - a("You see") - 2 });
  shots.push({ id: "soho", set: "street", from: a("You see"), render: (f) => <>
    <Street f={f} wreaths={8} miasma={1} />
    {Array.from({ length: 8 }, (_, i) => {
      const w = walk(f, a("You see") - 20, a("In ten days") + 20, S([-6 + i * 3.4, 0, (i % 2 ? 3 : -3.4)]), S([-6 + i * 3.4 + (i % 2 ? 6 : -6), 0, (i % 2 ? 3 : -3.4)]));
      return <Actor key={i} spec={{ ...FOLK[i % 6], pose: "walk", phase: (w.phase + i * 3) % 8, expr: "worried", prop: i % 3 === 0 ? "hanky" : "none" }} pos={w.pos} flip={i % 2 === 0} />;
    })}
    {Array.from({ length: 10 }, (_, i) => {
      const t = ((f * 0.01 + i / 10) % 1);
      return <MiasmaPuff key={"m" + i} p={S([-12 + i * 3.6, 0.4 + t * 5, (i % 2 ? 4.4 : -4.4)])} s={0.8 + t * 1.5} o={Math.sin(t * Math.PI)} />;
    })}
  </> });
  K(a("In ten days"), pose(S([-3.2, 2.6, 2.2]), S([-3.2, 2.9, -7.35]), 36), { cut: true, creep: 0.004 });
  shots.push({ id: "count", set: "street", from: a("In ten days"), render: (f) => {
    const n = Math.round(500 * ramp(f, a("ten days") + 2, a("are dead") - a("ten days")));
    return <Street f={f} wreaths={8} miasma={0} deaths={n} />;
  } });
  K(a("Everybody knows"), pose(S([7.5, 1.4, -1.2]), S([10.8, 1.3, -6]), 38), { cut: true, creep: 0.004 });
  K(a("bad air"), pose(S([6.4, 0.45, -2.6]), S([9.5, 1.1, -4.85]), 40, -3), { glide: 12, creep: 0.004 });
  shots.push({ id: "air", set: "street", from: a("Everybody knows"), render: (f) => <>
    <Street f={f} wreaths={8} miasma={f >= a("bad air") ? 1.2 : 0.6} />
    {GENTS.slice(0, 2).map((g, i) => <Actor key={i} spec={{ ...g, expr: "worried", pose: "hold", prop: "hanky" }} pos={S([10 + i * 1.3, 0, -6.0])} blink={{ frame: f, seed: 10 + i }} />)}
  </> });

  // 3 ── thousands run; those who stay keep dying (more wreaths)
  K(a("So thousands run"), pose(S([-7, 1.6, 0.4]), S([20, 1.3, 0]), 42), { cut: true, creep: 0.002 });
  shots.push({ id: "run", set: "street", from: a("So thousands run"), render: (f) => <>
    <Street f={f} wreaths={8} miasma={0.7} />
    {Array.from({ length: 9 }, (_, i) => {
      const w = walk(f, a("So thousands run") - 6, a("But the people") + 6, S([-4 + (i % 3) * 1.2, 0, -2.4 + (i % 4) * 1.4]), S([22 + (i % 3) * 1.2, 0, -2.4 + (i % 4) * 1.4]));
      return <Actor key={i} spec={{ ...FOLK[i % 6], pose: "walk", phase: (w.phase + i * 2) % 8, expr: "worried", prop: i % 2 ? "bag" : "none" }} pos={w.pos} />;
    })}
  </> });
  K(a("But the people"), pose(S([-9, 1.9, 2.6]), S([-2, 1.9, -7.5]), 40), { cut: true });
  K(a("But the people", 2), pose(S([7, 1.9, 2.6]), S([14, 1.9, -7.5]), 40), { glide: a("So one doctor") - a("But the people") - 2, linear: true, creep: 0 });
  shots.push({ id: "stay", set: "street", from: a("But the people"), render: (f) => <Street f={f} wreaths={8 + Math.floor(7 * ramp(f, a("keep dying") - 4, 16))} miasma={0.7} /> });

  // 4 ── the doctor knocks on doors and asks about water; the map fills around the pump
  K(a("So one doctor"), pose(S([10.2, 1.7, -0.8]), S([13.3, 1.4, -6.8]), 40), { cut: true, creep: 0.004 });
  K(a("where did you"), pose(S([11.2, 1.65, -2.0]), S([13.3, 1.4, -6.8]), 40, 3), { glide: 10, creep: 0.005 });
  shots.push({ id: "knock", set: "street", from: a("So one doctor"), render: (f) => <>
    <Street f={f} wreaths={15} miasma={0.5} />
    <Actor spec={{ ...DOCTOR, expr: "neutral", pose: f >= a("and asks") ? "hold" : "point", prop: f >= a("and asks") ? "notebook" : "none" }} pos={S([12.7, 0, -6.4])} blink={{ frame: f, seed: 1 }} />
    <Actor spec={{ ...FOLK[1], expr: f >= a("your water") ? "idea" : "worried", pose: f >= a("your water") ? "point" : "stand" }} pos={S([14.0, 0, -7.05])} blink={{ frame: f, seed: 3 }} flip />
  </> });
  K(a("He marks"), pose(ST([0, 5.4, 0.25]), ST([0, 0.78, 0.0]), 40), { cut: true, creep: 0.002 });
  K(a("and the dots"), pose(ST([0.03, 3.0, 0.12]), ST([0.03, 0.78, 0.0]), 38), { glide: 22, creep: 0.003 });
  shots.push({ id: "map", set: "study", from: a("He marks"), render: (f) => {
    const marks = Math.round(300 * ramp(f, a("He marks"), a("Broad Street") - a("He marks")));
    return <Study marks={marks} ring={ramp(f, a("one pump"), 14)} />;
  } });

  // 5 ── the parish board laughs it off (the confrontation: quick hard cuts)
  K(a("He takes his map"), pose(B([0.6, 1.9, 4.6]), B([0.4, 1.3, -1.4]), 46), { cut: true, creep: 0.003 });
  K(a("Water? one says"), pose(B([-0.3, 1.7, 1.6]), B([0, 1.5, -2.4]), 32, -3), { cut: true, creep: 0.006 });
  K(a("Everyone knows"), pose(B([0.7, 1.6, 2.8]), B([-0.6, 1.35, -2.4]), 38, 2), { cut: true, creep: 0.005 });
  K(a("the air"), pose(B([0.6, 1.75, 4.0]), B([2.4, 1.5, 0.5]), 32, 0), { cut: true, creep: 0.006 });
  const gents = (f: number, ex: ToonSpec["expr"][], sweat = false) => GENTS.map((g, i) => <Actor key={i} spec={{ ...g, expr: ex[i], pose: i === 1 ? "cross" : "stand", sweat }} pos={B([-1.2 + i * 1.2, 0, -2.4])} blink={{ frame: f, seed: 20 + i }} />);
  shots.push({ id: "board", set: "board", from: a("He takes his map"), render: (f) => {
    const laugh = f >= a("Everyone knows");
    return <>
      <BoardRoom marks={300} />
      {gents(f, laugh ? ["happy", "proud", "happy"] : f >= a("Water? one") ? ["smug", "stare", "stare"] : ["stare", "stare", "bored"])}
      <Actor spec={{ ...DOCTOR, expr: f >= a("the air") ? "stare" : "neutral", pose: "point" }} pos={B([2.3, 0, 0.5])} blink={{ frame: f, seed: 1 }} />
    </>;
  } });

  // 6 ── the strange clues: workhouse, brewery, the Hampstead widow
  K(a("But the clues"), pose(ST([0.5, 2.4, 1.3]), ST([0.05, 0.78, -0.05]), 36, 8), { cut: true, creep: 0.004 });
  shots.push({ id: "clues", set: "study", from: a("But the clues"), render: () => <>
    <Study marks={300} ring={1} />
    <FxCard kind="question" pos={ST([0.0, 1.25, 0.0])} size={0.4} pop={1} />
  </> });
  K(a("A nearby workhouse"), pose(W([0, 3.0, 9]), W([0, 4.4, -8]), 48), { cut: true });
  K(a("A nearby workhouse", 2), pose(W([-1.5, 2.2, 5.5]), W([-2, 2.8, -8]), 44), { glide: a("Only five") - a("A nearby workhouse") - 2 });
  K(a("Only five die"), pose(W([-5.5, 2.5, 1.0]), W([-5.5, 2.5, -7.9]), 36), { cut: true, creep: 0.005 });
  K(a("It has its own well"), pose(W([2.2, 1.7, 1.6]), W([4.5, 1.3, -3]), 38), { glide: 12, creep: 0.006 });
  shots.push({ id: "workhouse", set: "workhouse", from: a("A nearby workhouse"), render: (f) => <>
    <Workhouse inmates={f >= a("five hundred#2") ? "535 INMATES" : "INMATES"} deaths={f >= a("Only five") ? "5 DEATHS" : "DEATHS"} />
    {Array.from({ length: 12 }, (_, i) => <Actor key={i} spec={{ costume: "inmate", hair: (["none", "tuft", "bob"] as const)[i % 3], expr: i % 4 ? "neutral" : "happy" }} pos={W([-8 + (i % 6) * 2.6 + (i > 5 ? 1.3 : 0), 0, -4 + (i > 5 ? 3 : 0)])} blink={{ frame: f, seed: 40 + i }} />)}
    <FxCard kind="sparkle" pos={W([4.5, 3.0, -3])} size={1.0} pop={ramp(f, a("own well") - 2, 6)} />
  </> });
  K(a("The brewery"), pose(BR([0, 2.4, 9]), BR([0, 2.2, -4]), 46), { cut: true, creep: 0.003 });
  K(a("They drink"), pose(BR([0.5, 1.8, 6.4]), BR([0, 1.5, -1]), 40, 3), { glide: 12, creep: 0.004 });
  shots.push({ id: "brewery", set: "brewery", from: a("The brewery"), render: (f) => {
    const cheers = f >= a("free beer");
    return <>
      <Brewery />
      {Array.from({ length: 7 }, (_, i) => <Actor key={i} spec={{ costume: "worker", hat: "flatcap", color: ["#7a5a3a", "#4a5a3a", "#6a4a2a"][i % 3], expr: cheers ? "proud" : "happy", pose: cheers ? "up" : "hold", prop: "mug" }} pos={BR([-4.2 + i * 1.4, 0, -0.5 + (i % 2) * 0.9])} blink={{ frame: f, seed: 50 + i }} />)}
      <FxCard kind="sparkle" pos={BR([0, 3.0, 0])} size={1.4} pop={ramp(f, a("free beer") - 2, 6)} />
    </>;
  } });
  K(a("Then, miles away"), pose(HM([6, 16, 44]), HM([0, 2, -2]), 44), { cut: true });
  K(a("Then, miles away", 2), pose(HM([2, 4, 15]), HM([0, 1.8, -2]), 40), { glide: a("She loved") - a("Then, miles away") - 2 });
  shots.push({ id: "widow", set: "hampstead", from: a("Then, miles away"), render: () => <Hampstead dark cartT={0} /> });
  K(a("She loved"), pose(HM([-12, 2.4, 20]), HM([-10, 1.4, 5]), 44), { cut: true });
  K(a("She loved", 2), pose(HM([-2, 2.4, 19]), HM([-1, 1.4, 3]), 44), { glide: a("The board gives") - a("She loved") - 2, linear: true, creep: 0 });
  shots.push({ id: "cart", set: "hampstead", from: a("She loved"), render: (f) => {
    const t = ramp(f, a("She loved"), a("The board gives") - a("She loved") - 10);
    return <>
      <Hampstead dark={false} cartT={t} />
      <Actor spec={{ costume: "worker", hat: "flatcap", color: "#6a4a2a", pose: t < 1 ? "walk" : "stand", phase: Math.floor(f / 2.5) % 8 }} pos={HM([-30 + t * 30 + 1.8, 0, 6])} />
      <Actor spec={{ costume: "dress", hat: "bonnet", color: "#2a2a33", expr: t > 0.6 ? "happy" : "neutral", pose: t > 0.85 ? "up" : "stand" }} pos={HM([0.9, 0, 0.9])} blink={{ frame: f, seed: 60 }} />
    </>;
  } });

  // the board gives in; next day the handle comes off
  K(a("The board gives"), pose(B([0, 1.7, 2.8]), B([0, 1.5, -2.4]), 38), { cut: true, creep: 0.005 });
  shots.push({ id: "givesin", set: "board", from: a("The board gives"), render: (f) => <>
    <BoardRoom marks={300} />
    {gents(f, ["worried", "shocked", "worried"], true)}
  </> });
  K(a("The next day"), pose(S([0.2, 1.8, -0.6]), S([2.7, 1.6, -5.4]), 38), { cut: true, creep: 0.005 });
  shots.push({ id: "handle", set: "street", from: a("The next day"), render: (f) => <>
    <Street f={f} wreaths={15} miasma={0.4} handleLift={easeOut(f, a("comes off") - 2, 12)} />
    <Actor spec={{ costume: "worker", hat: "flatcap", color: "#4a5a3a", expr: f >= a("comes off") ? "proud" : "neutral", pose: f >= a("comes off") ? "up" : "hold", prop: "wrench" }} pos={S([3.6, 0, -5.9])} blink={{ frame: f, seed: 70 }} />
  </> });

  // 7 ── reveal: cholera doesn't float, it swims
  K(a("You see#2"), pose(S([6.2, 1.6, 0.8]), S([10.6, 1.5, -5.4]), 40), { cut: true, creep: 0.005 });
  shots.push({ id: "float", set: "street", from: a("You see#2"), render: (f) => {
    const fade = 1 - ramp(f, a("float") + 3, 8);
    return <>
      <Street f={f} wreaths={15} miasma={0} handle={false} />
      {GENTS.slice(0, 2).map((g, i) => <Actor key={i} spec={{ ...g, expr: f >= a("float") + 3 ? "shocked" : "worried", pose: "hold", prop: "hanky" }} pos={S([10 + i * 1.3, 0, -6.0])} blink={{ frame: f, seed: 10 + i }} />)}
      {fade > 0.02 && Array.from({ length: 7 }, (_, i) => {
        const t = ((f * 0.012 + i / 7) % 1);
        return <MiasmaPuff key={i} p={S([9.2 + (i % 4) * 0.9, 0.3 + t * 2.6, -4.9 - (i % 3) * 0.3])} s={(0.5 + t * 0.9)} o={Math.sin(t * Math.PI) * fade} />;
      })}
      <FxCard kind="cross" pos={S([10.6, 1.6, -4.6])} size={1.7} pop={ramp(f, a("doesn't float"), 5)} />
    </>;
  } });
  K(a("It swims"), pose(C([2.5, -5.6, 4.2]), C([2.5, -6.0, 0]), 36), { cut: true, creep: 0.005 });
  shots.push({ id: "swims", set: "cutaway", from: a("It swims"), render: (f) => <>
    <Cutaway f={f} seep={0} pump={0} tip={0} rot={0} showFeet={false} />
    {[0, 1, 2].map((i) => <FxCard key={i} kind="microbe" pos={C([2.1 + i * 0.35 + Math.sin(f * 0.2 + i) * 0.1, -6.2 + i * 0.35 + Math.sin(f * 0.15 + i * 2) * 0.12, 0.3])} size={0.32} pop={ramp(f, a("It swims") + i * 3, 6)} spin={Math.sin(f * 0.25 + i) * 0.3} />)}
  </> });
  K(a("A sick baby"), pose(S([-1.4, 1.7, -1.2]), S([1.6, 2.6, -7.5]), 38), { cut: true, creep: 0.004 });
  shots.push({ id: "house40", set: "street", from: a("A sick baby"), render: (f) => <Street f={f} wreaths={15} miasma={0.2} handle={false} /> });
  K(a("and her mother"), pose(C([0.4, -2.2, 14]), C([0.4, -2.4, 0]), 44), { cut: true, creep: 0.003 });
  K(a("three feet"), pose(C([0.5, -1.4, 8.5]), C([0.5, -1.6, 0]), 42), { glide: 12, creep: 0.004 });
  shots.push({ id: "tip", set: "cutaway", from: a("and her mother"), render: (f) => <>
    <Cutaway f={f} seep={0} pump={0} tip={ramp(f, a("tips") - 2, 10)} rot={0} showFeet={f >= a("three feet")} />
    <Actor spec={{ costume: "dress", hair: "bob", color: "#2f4a6a", expr: "neutral" }} pos={C([-2.2, 0, -0.5])} blink={{ frame: f, seed: 80 }} />
  </> });
  K(a("The bricks"), pose(C([0.05, -2.45, 2.0]), C([-0.2, -2.55, 0]), 36), { cut: true, creep: 0.005 });
  K(a("so every pull"), pose(C([0.8, -2.4, 14]), C([0.8, -2.6, 0]), 44), { cut: true });
  K(a("so every pull", 2), pose(C([1.4, -1.2, 11.5]), C([1.6, -1.6, 0]), 44), { glide: a("So today") - a("so every pull") - 2 });
  shots.push({ id: "seep", set: "cutaway", from: a("The bricks"), render: (f) => {
    const pulling = f >= a("so every pull");
    const seep = ramp(f, a("The bricks") + 6, 30);
    return <>
      <Cutaway f={f} seep={seep} pump={pulling ? ramp(f, a("pull") , 20) : 0} tip={0} rot={1} showFeet />
      {pulling && <Actor spec={{ costume: "dress", hat: "bonnet", color: "#5a3a4a", pose: "hold", expr: "neutral" }} pos={C([3.4, 0, -0.6])} />}
      {pulling && [0, 1, 2, 3].map((i) => <FxCard key={i} kind="microbe" pos={C([2.5 + Math.sin(f * 0.2 + i) * 0.05, -5 + ((f - a("pull")) * 0.06 + i * 1.2) % 5.2, 0.3])} size={0.24} pop={1} />)}
    </>;
  } });

  // 8 ── today: a pump with no handle; loop back into the hook line
  K(a("So today"), WIDE, { cut: true, creep: 0.003 });
  K(a("all because"), pose(S([-4, 1.6, 0.5]), S([1.5, 1.5, -5]), 38), { glide: 26 });
  K(a("inside a water pump#2"), PUMP_CU, { glide: Math.max(8, END - a("inside a water pump#2") - 4), creep: 0.006 });
  shots.push({ id: "today", set: "street", from: a("So today"), render: (f) => <>
    <Street f={f} modern handle={false} />
    {Array.from({ length: 5 }, (_, i) => {
      const w = walk(f, a("So today") - 30, END + 20, S([-12 + i * 3, 0, 2 - (i % 2) * 3]), S([14 + i * 3, 0, 2 - (i % 2) * 3]));
      return <Actor key={i} spec={{ costume: "traveler", color: ["#e0702e", "#3d8fd6", "#2e9e6a", "#c94f7c", "#f0b429"][i], hair: (["tuft", "bob", "none", "spikes", "bob"] as const)[i], pose: "walk", phase: (w.phase + i * 3) % 8, prop: i === 2 ? "phone" : "none" }} pos={w.pos} />;
    })}
  </> });

  keys.sort((x, y) => x.f - y.f);
  return { shots, keys, kicks: [], flashes: [a("comes off"), a("You see#2")] };
}

export const PUMP_AT = STREET_PUMP;
