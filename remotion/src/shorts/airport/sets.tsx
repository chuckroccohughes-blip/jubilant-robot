// The three sets of the airport short, each in its own corner of one world:
//   apron  (origin)        terminal exterior, jet bridges, the plane that gets towed away
//   hall   (0,0,-1000)     the long corridor from the gate to baggage claim, carousel at the end
//   office (1000,0,0)      the bosses' office and the pile of complaint letters
// Game-engine look: PBR surfaces, a hard sun outside, warm practicals inside, emissive light strips.
import React, { useMemo } from "react";
import * as THREE from "three";
import { basic, color, liveText, std, tex } from "../../engine/paint";
import { V3 } from "../../engine/timing";

export const SET_ORIGIN: Record<string, V3> = { apron: [0, 0, 0], hall: [0, 0, -1000], office: [1000, 0, 0] };
export const at = (set: keyof typeof SET_ORIGIN, p: V3): V3 => {
  const o = SET_ORIGIN[set];
  return [p[0] + o[0], p[1] + o[1], p[2] + o[2]];
};

const emissive = (c: string, k: number) => {
  const m = basic(`em:${c}:${k}`, () => ({ color: c, toneMapped: false }));
  m.color.set(c).multiplyScalar(k);
  return m;
};

// ---------------------------------------------------------------- shared props
export const Box: React.FC<{ p: V3; s: V3; m: THREE.Material; r?: V3; cast?: boolean }> = ({ p, s, m, r, cast = true }) => (
  <mesh position={p} rotation={r} material={m} castShadow={cast} receiveShadow>
    <boxGeometry args={s} />
  </mesh>
);

export const Sky: React.FC<{ center: V3 }> = ({ center }) => {
  const m = useMemo(() => { const mm = new THREE.MeshBasicMaterial({ map: tex.sky(), side: THREE.BackSide, fog: false }); mm.color.setScalar(1.25); return mm; }, []);
  return <mesh position={center} material={m}><sphereGeometry args={[700, 32, 16]} /></mesh>;
};

/** wall clock facing +z in its local frame; minute angle in turns */
export const Clock: React.FC<{ p: V3; rotY?: number; turns: number; size?: number }> = ({ p, rotY = 0, turns, size = 0.7 }) => {
  const ticks = useMemo(() => Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2), []);
  return (
    <group position={p} rotation={[0, rotY, 0]} scale={size}>
      <mesh rotation={[Math.PI / 2, 0, 0]} material={color("#22262c", 0.4, 0.6)}><cylinderGeometry args={[0.55, 0.55, 0.08, 40]} /></mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.045]} material={emissive("#fffaf0", 1.3)}><cylinderGeometry args={[0.48, 0.48, 0.02, 40]} /></mesh>
      {ticks.map((a, i) => <Box key={i} p={[Math.sin(a) * 0.4, Math.cos(a) * 0.4, 0.06]} r={[0, 0, -a]} s={[0.03, i % 3 === 0 ? 0.11 : 0.06, 0.01]} m={color("#111")} cast={false} />)}
      <group position={[0, 0, 0.07]} rotation={[0, 0, -turns * Math.PI * 2]}><Box p={[0, 0.17, 0]} s={[0.035, 0.36, 0.015]} m={color("#111")} cast={false} /></group>
      <group position={[0, 0, 0.08]} rotation={[0, 0, -(turns / 12) * Math.PI * 2]}><Box p={[0, 0.11, 0]} s={[0.05, 0.24, 0.015]} m={color("#111")} cast={false} /></group>
      <mesh position={[0, 0, 0.09]} material={color("#c8312b")}><sphereGeometry args={[0.035, 12, 8]} /></mesh>
    </group>
  );
};

/** flat panel showing live text (counters, timers) */
export const Board: React.FC<{ p: V3; rotY?: number; w: number; h: number; text: string; fg?: string; bg?: string; id: string; glow?: number }> = ({ p, rotY = 0, w, h, text, fg, bg, id, glow = 1.6 }) => {
  const t = liveText(id, text, 512, Math.round((512 * h) / w), fg, bg);
  const m = useMemo(() => new THREE.MeshBasicMaterial({ toneMapped: false }), []);
  m.map = t; m.color.setScalar(glow); m.needsUpdate = true;
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <Box p={[0, 0, -0.06]} s={[w + 0.16, h + 0.16, 0.1]} m={color("#1a1d22", 0.5, 0.4)} />
      <mesh material={m}><planeGeometry args={[w, h]} /></mesh>
    </group>
  );
};

export const Sign: React.FC<{ p: V3; rotY?: number; w: number; h: number; text: string; fg?: string; bg?: string; hang?: number }> = ({ p, rotY = 0, w, h, text, fg, bg, hang = 0 }) => {
  const m = useMemo(() => { const mm = new THREE.MeshBasicMaterial({ map: tex.sign(text, { w: 1024, h: Math.round((1024 * h) / w), fg, bg }), toneMapped: false }); mm.color.setScalar(1.5); return mm; }, [text, w, h, fg, bg]);
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      {hang > 0 && <><Box p={[-w / 3, h / 2 + hang / 2, 0]} s={[0.04, hang, 0.04]} m={color("#333")} /><Box p={[w / 3, h / 2 + hang / 2, 0]} s={[0.04, hang, 0.04]} m={color("#333")} /></>}
      <Box p={[0, 0, 0]} s={[w + 0.1, h + 0.1, 0.12]} m={color("#15191f", 0.5, 0.3)} />
      <mesh material={m} position={[0, 0, 0.065]}><planeGeometry args={[w, h]} /></mesh>
      <mesh material={m} position={[0, 0, -0.065]} rotation={[0, Math.PI, 0]}><planeGeometry args={[w, h]} /></mesh>
    </group>
  );
};

// ---------------------------------------------------------------- the plane
const winTex = (() => {
  let t: THREE.CanvasTexture | null = null;
  return () => {
    if (t) return t;
    const c = document.createElement("canvas"); c.width = 1024; c.height = 64;
    const g = c.getContext("2d")!;
    g.fillStyle = "#f4f6f8"; g.fillRect(0, 0, 1024, 64);
    g.fillStyle = "#1f5fbf"; g.fillRect(0, 44, 1024, 12);
    g.fillStyle = "#1b2633";
    for (let i = 0; i < 40; i++) { g.beginPath(); g.ellipse(60 + i * 23, 26, 6, 9, 0, 0, Math.PI * 2); g.fill(); }
    t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  };
})();

/** airliner, nose along local +x, wheels on y = 0 */
export const Airliner: React.FC<{ p: V3; rotY: number; livery?: string }> = ({ p, rotY, livery = "#1f5fbf" }) => {
  const body = std("planebody", () => ({ color: "#f3f5f7", roughness: 0.32, metalness: 0.05 }));
  const tail = color(livery, 0.4);
  const side = useMemo(() => new THREE.MeshStandardMaterial({ map: winTex(), roughness: 0.35, transparent: true }), []);
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <group position={[0, 3.4, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]} material={body} castShadow receiveShadow><cylinderGeometry args={[2, 2, 26, 32]} /></mesh>
        <mesh position={[13, 0, 0]} scale={[2.6, 1, 1]} material={body} castShadow><sphereGeometry args={[2, 32, 16, 0, Math.PI * 2, 0, Math.PI]} /></mesh>
        <mesh position={[14.2, 0.55, 0]} scale={[1.2, 0.5, 1.7]} material={color("#1b2633", 0.2)}><sphereGeometry args={[0.8, 16, 8]} /></mesh>
        <mesh position={[-16.5, 0.5, 0]} rotation={[0, 0, Math.PI / 2 + 0.08]} material={body} castShadow><cylinderGeometry args={[0.6, 2, 7, 32]} /></mesh>
        {[1, -1].map((s) => <mesh key={s} position={[0, 0.3, s * 2.01]} rotation={[0, s > 0 ? 0 : Math.PI, 0]} material={side}><planeGeometry args={[24, 1.5]} /></mesh>)}
        {/* wings */}
        {[1, -1].map((s) => <Box key={"w" + s} p={[-1, -1.2, s * 8]} r={[0, -s * 0.45, 0]} s={[4.2, 0.35, 13]} m={body} />)}
        {[1, -1].map((s) => <mesh key={"e" + s} position={[1.2, -2.3, s * 6]} rotation={[0, 0, Math.PI / 2]} material={color("#c9ced4", 0.35, 0.4)} castShadow><cylinderGeometry args={[0.95, 0.85, 3.6, 24]} /></mesh>)}
        {/* tail */}
        <Box p={[-17, 3.6, 0]} r={[0, 0, -0.55]} s={[4.6, 5.6, 0.35]} m={tail} />
        {[1, -1].map((s) => <Box key={"h" + s} p={[-18, 0.9, s * 3.4]} r={[0, -s * 0.4, 0]} s={[2.4, 0.25, 5.4]} m={body} />)}
      </group>
      {/* gear */}
      {[[10, 0], [-1, 2.2], [-1, -2.2]].map(([x, z], i) => <Box key={i} p={[x, 0.7, z]} s={[0.5, 1.4, 0.5]} m={color("#222")} />)}
    </group>
  );
};

const Tug: React.FC<{ p: V3; rotY: number }> = ({ p, rotY }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <Box p={[0, 0.6, 0]} s={[3, 1, 2]} m={color("#f2c12e", 0.5)} />
    <Box p={[-0.6, 1.4, 0]} s={[1, 0.8, 1.6]} m={color("#2a3a4a", 0.2)} />
    <Box p={[3, 0.5, 0]} s={[3.2, 0.15, 0.2]} m={color("#333")} />
  </group>
);

// ---------------------------------------------------------------- APRON
/** planeT: 0 = at the gate, 1 = parked at the far remote stand */
export function planePath(t: number): { p: V3; rotY: number } {
  const gate: V3 = [0, 0, 24];
  if (t <= 0.25) { const k = t / 0.25; return { p: [0, 0, gate[2] + k * 36], rotY: Math.PI / 2 }; }
  const k = (t - 0.25) / 0.75;
  const e = k * k * (3 - 2 * k);
  return { p: [e * 230, 0, 60 + Math.sin(e * Math.PI) * 6], rotY: Math.PI / 2 - Math.min(1, k * 3) * (Math.PI / 2) };
}

export const Apron: React.FC<{ planeT: number }> = ({ planeT }) => {
  const pp = planePath(planeT);
  const tower = color("#d9d4c8", 0.7);
  return (
    <group>
      <Sky center={[60, 0, 0]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={std("grass", () => ({ map: tex.grass([120, 120]), roughness: 0.95 }))}><planeGeometry args={[1400, 1400]} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[110, 0.02, 40]} receiveShadow material={std("tarmac", () => ({ map: tex.tarmac([40, 14]), roughness: 0.85 }))}><planeGeometry args={[420, 150]} /></mesh>
      {/* taxi lines and stand markings */}
      <Box p={[110, 0.04, 60]} s={[400, 0.02, 0.4]} m={emissive("#f2c230", 0.9)} cast={false} />
      {[0, 40, 80].map((x) => <Box key={x} p={[x, 0.04, 30]} s={[0.4, 0.02, 40]} m={emissive("#f2c230", 0.9)} cast={false} />)}
      <Box p={[230, 0.04, 75]} s={[0.4, 0.02, 30]} m={emissive("#f2c230", 0.9)} cast={false} />
      {/* terminal */}
      <Box p={[40, 7, -20]} s={[200, 14, 20]} m={color("#e4e0d6", 0.8)} />
      <mesh position={[40, 7.5, -9.94]} material={std("glass", () => ({ map: tex.glass(), roughness: 0.08, metalness: 0.3, emissive: new THREE.Color("#203850"), emissiveIntensity: 0.4 }))}><planeGeometry args={[196, 10]} /></mesh>
      <Box p={[40, 14.6, -18]} s={[206, 1.2, 26]} m={color("#f4f4f2", 0.6)} />
      <Box p={[40, 1, -9.6]} s={[200, 2, 1]} m={color("#9aa0a6", 0.8)} />
      <Sign p={[40, 18, -9]} w={30} h={4} text="HOUSTON" bg="#1d3d6e" fg="#ffffff" />
      {/* jet bridges */}
      {[0, 40, 80].map((x) => (
        <group key={x}>
          <Box p={[x, 5.2, -1]} s={[3, 3, 18]} m={color("#cfd3d8", 0.5, 0.3)} />
          <Box p={[x, 5.2, 8.6]} s={[4, 3.4, 2.4]} m={color("#b9bec4", 0.5, 0.3)} />
          <Box p={[x, 2, 7]} s={[0.6, 4, 0.6]} m={color("#555", 0.6)} />
        </group>
      ))}
      {/* remote stand far away: stairs + a lonely sign */}
      <Box p={[236, 1.6, 66]} r={[0, 0, 0]} s={[6, 0.4, 1.6]} m={color("#e9eaec", 0.5)} />
      <Sign p={[250, 3, 82]} w={7} h={2} text="STAND 59" />
      {/* background: control tower, hangars, trees */}
      <group position={[-40, 0, -120]}>
        <mesh position={[0, 20, 0]} material={tower} castShadow><cylinderGeometry args={[3, 4, 40, 20]} /></mesh>
        <mesh position={[0, 43, 0]} material={std("towerglass", () => ({ color: "#3d6d9a", roughness: 0.1, metalness: 0.4 }))}><cylinderGeometry args={[6, 5, 6, 12]} /></mesh>
        <mesh position={[0, 46.6, 0]} material={tower}><cylinderGeometry args={[6.5, 6.5, 1.2, 12]} /></mesh>
      </group>
      {[[140, -60], [200, -70], [260, -60]].map(([x, z], i) => <Box key={i} p={[x, 9, z]} s={[50, 18, 34]} m={color(i % 2 ? "#c9cdd2" : "#b8c2cc", 0.7, 0.2)} />)}
      {Array.from({ length: 40 }, (_, i) => {
        const x = -150 + i * 13 + ((i * 7) % 5), z = 170 + ((i * 29) % 40);
        return <mesh key={i} position={[x, 5, z]} material={color("#3f7f3a", 0.9)} castShadow><coneGeometry args={[3.4, 11, 8]} /></mesh>;
      })}
      <Airliner p={pp.p} rotY={pp.rotY} />
      {planeT > 0 && planeT < 1 && <Tug p={[pp.p[0] + Math.cos(pp.rotY) * 19, 0, pp.p[2] - Math.sin(pp.rotY) * 19]} rotY={pp.rotY} />}
    </group>
  );
};

// ---------------------------------------------------------------- HALL (corridor + baggage claim)
export const CAROUSEL: V3 = [138, 0, 0]; // local to hall
const BELT_L = 7, BELT_R = 1.25;
export function beltPoint(s: number): { x: number; z: number; a: number } {
  const P = 2 * BELT_L + 2 * Math.PI * BELT_R;
  let d = ((s % P) + P) % P;
  if (d < BELT_L) return { x: BELT_R, z: -BELT_L / 2 + d, a: 0 };
  d -= BELT_L;
  if (d < Math.PI * BELT_R) { const a = d / BELT_R; return { x: Math.cos(a) * BELT_R, z: BELT_L / 2 + Math.sin(a) * BELT_R, a }; }
  d -= Math.PI * BELT_R;
  if (d < BELT_L) return { x: -BELT_R, z: BELT_L / 2 - d, a: Math.PI };
  d -= BELT_L;
  const a = Math.PI + d / BELT_R;
  return { x: Math.cos(a) * BELT_R, z: -BELT_L / 2 + Math.sin(a) * BELT_R, a };
}
export const BELT_PERIM = 2 * BELT_L + 2 * Math.PI * BELT_R;

const BAG_COLORS = ["#d9472f", "#2f6fb5", "#2e9e6a", "#f0b429", "#6b4fb5", "#222831", "#e86fa1", "#7a8a99"];

export const Carousel: React.FC<{ f: number; running: boolean; bags: number; number: string }> = ({ f, running, bags, number }) => {
  const slats = 64;
  const off = running ? f * 0.045 : 0;
  return (
    <group position={CAROUSEL}>
      {/* base */}
      <mesh position={[0, 0.25, 0]} material={color("#8d949c", 0.4, 0.6)} castShadow receiveShadow>
        <boxGeometry args={[BELT_R * 2 + 1.1, 0.5, BELT_L + BELT_R * 2 + 1.1]} />
      </mesh>
      <mesh position={[0, 0.62, 0]} material={color("#596069", 0.5, 0.4)}><boxGeometry args={[BELT_R * 2 - 0.9, 0.3, BELT_L]} /></mesh>
      {Array.from({ length: slats }, (_, i) => {
        const p = beltPoint((i / slats) * BELT_PERIM + off);
        return <Box key={i} p={[p.x, 0.53, p.z]} r={[0, -p.a, 0]} s={[0.9, 0.06, 0.34]} m={color(i % 2 ? "#2a2e33" : "#33383e", 0.5, 0.3)} cast={false} />;
      })}
      {Array.from({ length: bags }, (_, i) => {
        const p = beltPoint(i * 1.7 + off);
        const big = i % 3 === 0;
        return <Box key={"b" + i} p={[p.x, big ? 0.85 : 0.75, p.z]} r={[0, -p.a + (i % 2) * 0.4, 0]} s={big ? [0.55, 0.6, 0.8] : [0.45, 0.4, 0.65]} m={color(BAG_COLORS[i % BAG_COLORS.length], 0.55)} />;
      })}
      {/* the chute where bags come out */}
      <Box p={[0, 1.6, -BELT_L / 2 - BELT_R - 0.3]} s={[2.4, 3.2, 0.9]} m={color("#4c535b", 0.6, 0.3)} />
      <Box p={[0, 0.95, -BELT_L / 2 - BELT_R + 0.16]} s={[1.6, 0.9, 0.05]} m={color("#1b1e22", 0.9)} />
      <Board id="carnum" p={[0, 4.6, -BELT_L / 2 - BELT_R - 0.3]} w={2.2} h={1.3} text={number} fg="#ffd22e" />
    </group>
  );
};

export const Hall: React.FC<{ f: number; clockTurns: (i: number) => number; running: boolean; bags: number; carNumber: string; waitText: string; waitColor?: string }> = ({ f, clockTurns, running, bags, carNumber, waitText, waitColor }) => {
  const wallM = std("hallwall", () => ({ map: tex.wall("#2f8f96", [30, 1]), roughness: 0.85 }));
  const floorM = std("hallfloor", () => ({ map: tex.tiles([60, 4]), roughness: 0.22, metalness: 0.05 }));
  const claimFloor = std("claimfloor", () => ({ map: tex.tiles([16, 12]), roughness: 0.25 }));
  const winM = useMemo(() => { const m = new THREE.MeshBasicMaterial({ map: tex.windowView(), toneMapped: false }); m.color.setScalar(1.3); return m; }, []);
  return (
    <group position={SET_ORIGIN.hall}>
      {/* corridor x 0..120, z -4..4, height 5 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[60, 0, 0]} material={floorM} receiveShadow><planeGeometry args={[120, 8]} /></mesh>
      <Box p={[60, 5.1, 0]} s={[120, 0.2, 8]} m={color("#f2f0ea", 0.9)} cast={false} />
      {[-2.2, 2.2].map((z) => <Box key={z} p={[60, 4.95, z]} s={[118, 0.08, 0.5]} m={emissive("#fff4e0", 4.5)} cast={false} />)}
      <Box p={[60, 2.5, 4.1]} s={[120, 5, 0.2]} m={std("hallwallR", () => ({ map: tex.wall("#e9dcc4", [30, 1]), roughness: 0.85 }))} cast={false} />
      {/* window wall: piers between big windows */}
      {Array.from({ length: 10 }, (_, i) => (
        <group key={i}>
          <mesh position={[6 + i * 12, 2.8, -4.05]} material={winM}><planeGeometry args={[9.6, 3.8]} /></mesh>
          <Box p={[i * 12, 2.5, -4.1]} s={[2.4, 5, 0.3]} m={wallM} cast={false} />
        </group>
      ))}
      <Box p={[60, 0.45, -4.1]} s={[120, 0.9, 0.3]} m={wallM} cast={false} />
      <Box p={[60, 4.85, -4.1]} s={[120, 0.3, 0.3]} m={wallM} cast={false} />
      {/* wall clocks on the right wall, facing into the corridor */}
      {Array.from({ length: 5 }, (_, i) => <Clock key={i} p={[12 + i * 24, 3.6, 3.95]} rotY={Math.PI} turns={clockTurns(i)} size={1.1} />)}
      {/* ads on the right wall */}
      {Array.from({ length: 5 }, (_, i) => <Box key={"ad" + i} p={[24 + i * 24, 2.2, 3.95]} s={[4, 2.4, 0.06]} m={emissive(["#ff9a3c", "#3cc3ff", "#ffd23c", "#7ad35a", "#ff6aa8"][i], 1.2)} cast={false} />)}
      <Sign p={[3, 4.2, 0]} rotY={Math.PI / 2} w={3.2} h={0.8} text="GATE B4" />
      {[20, 50, 80, 110].map((x) => <Sign key={x} p={[x, 4.2, 0]} rotY={-Math.PI / 2} w={4.4} h={0.8} text="BAGGAGE CLAIM →" hang={0.3} />)}
      {/* gate door at the start */}
      <Box p={[-0.1, 2.5, 0]} s={[0.2, 5, 8]} m={color("#d7d2c6", 0.8)} cast={false} />
      <Box p={[0.05, 1.3, 0]} s={[0.1, 2.6, 2.2]} m={color("#3b4652", 0.3, 0.5)} cast={false} />

      {/* baggage claim hall x 120..156, z -12..12, height 8 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[138, 0, 0]} material={claimFloor} receiveShadow><planeGeometry args={[36, 24]} /></mesh>
      <Box p={[156.1, 4, 0]} s={[0.2, 8, 24]} m={std("claimwall", () => ({ map: tex.wall("#2b7f9e", [6, 1]), roughness: 0.85 }))} cast={false} />
      <Box p={[138, 4, -12.1]} s={[36, 8, 0.2]} m={std("claimwall", () => ({}))} cast={false} />
      <Box p={[138, 4, 12.1]} s={[36, 8, 0.2]} m={std("claimwall", () => ({}))} cast={false} />
      <Box p={[120, 6.5, -8]} s={[0.2, 3, 8]} m={std("claimwall", () => ({}))} cast={false} />
      <Box p={[120, 6.5, 8]} s={[0.2, 3, 8]} m={std("claimwall", () => ({}))} cast={false} />
      <Box p={[138, 8.1, 0]} s={[36, 0.2, 24]} m={color("#eef0f2", 0.9)} cast={false} />
      {[-6, 0, 6].map((z) => <Box key={z} p={[138, 7.95, z]} s={[30, 0.08, 0.6]} m={emissive("#fff4e0", 4.5)} cast={false} />)}
      <Sign p={[121, 6.3, 0]} rotY={-Math.PI / 2} w={6} h={1.1} text="BAGGAGE CLAIM" bg="#1d3d6e" fg="#ffffff" />
      <Board id="wait" p={[155.9, 4.8, 0]} rotY={-Math.PI / 2} w={5} h={2.4} text={waitText} fg={waitColor ?? "#ff4b3a"} />
      <Carousel f={f} running={running} bags={bags} number={carNumber} />
      <Clock p={[155.9, 4.8, 6]} rotY={-Math.PI / 2} turns={clockTurns(9)} size={1.6} />
    </group>
  );
};

// ---------------------------------------------------------------- OFFICE
export const Office: React.FC<{ letters: number; pour: number; f: number }> = ({ letters, pour, f }) => {
  const winM = useMemo(() => { const m = new THREE.MeshBasicMaterial({ map: tex.windowView(), toneMapped: false }); m.color.setScalar(1.5); return m; }, []);
  const wall = std("officewall", () => ({ map: tex.wall("#d8c7a6", [4, 1]), roughness: 0.9 }));
  const wood = std("desk", () => ({ map: tex.wood([1, 1]), roughness: 0.45 }));
  const letterGeo = useMemo(() => new THREE.BoxGeometry(0.24, 0.01, 0.16), []);
  const letterM = std("letter", () => ({ color: "#ffffff", roughness: 0.7, emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.25 }));
  const pile = useMemo(() => Array.from({ length: 220 }, (_, i) => {
    const r1 = Math.sin(i * 12.9898) * 43758.5453, r2 = Math.sin(i * 78.233) * 12345.678;
    const fx = r1 - Math.floor(r1), fz = r2 - Math.floor(r2);
    const layer = Math.floor(i / 12);
    return { x: (fx - 0.5) * (2.0 - layer * 0.06), z: (fz - 0.5) * (0.95 - layer * 0.03), y: 0.81 + layer * 0.014 + (i % 12) * 0.001, r: (fx - 0.5) * 1.4 };
  }), []);
  return (
    <group position={SET_ORIGIN.office}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={std("carpet", () => ({ map: tex.carpet([6, 5]), roughness: 0.95 }))} receiveShadow><planeGeometry args={[12, 10]} /></mesh>
      <Box p={[0, 1.6, -4.1]} s={[12, 3.2, 0.2]} m={wall} cast={false} />
      <Box p={[-5.1, 1.6, 0]} s={[0.2, 3.2, 10]} m={wall} cast={false} />
      <Box p={[5.1, 1.6, 0]} s={[0.2, 3.2, 10]} m={wall} cast={false} />
      <Box p={[0, 3.25, 0]} s={[12, 0.1, 10]} m={color("#f1eee6", 0.9)} cast={false} />
      <mesh position={[1.6, 1.85, -3.98]} material={winM}><planeGeometry args={[3.6, 1.8]} /></mesh>
      <Box p={[1.6, 1.85, -3.97]} s={[0.08, 1.8, 0.04]} m={color("#eee")} cast={false} />
      {/* plane poster */}
      <Box p={[-2.6, 1.9, -3.98]} s={[1.6, 1.1, 0.04]} m={color("#1f5fbf", 0.6)} cast={false} />
      <Box p={[-2.6, 1.9, -3.95]} s={[1.1, 0.14, 0.02]} m={color("#fff")} cast={false} />
      {/* desk */}
      <Box p={[0, 0.76, -1.3]} s={[2.6, 0.08, 1.2]} m={wood} />
      {[[-1.2, -0.75], [1.2, -0.75], [-1.2, -1.85], [1.2, -1.85]].map(([x, z], i) => <Box key={i} p={[x, 0.37, z]} s={[0.08, 0.74, 0.08]} m={wood} />)}
      {/* lamp */}
      <Box p={[1.05, 0.95, -1.6]} s={[0.05, 0.3, 0.05]} m={color("#222")} />
      <mesh position={[1.05, 1.15, -1.6]} rotation={[0.4, 0, 0]} material={color("#2e7d4f", 0.4)}><coneGeometry args={[0.18, 0.22, 16, 1, true]} /></mesh>
      <pointLight position={[1.05, 1.05, -1.45]} color="#ffcf8a" intensity={1.2} distance={4} decay={2} />
      {/* letter pile */}
      {pile.slice(0, letters).map((l, i) => <mesh key={i} geometry={letterGeo} material={letterM} position={[l.x, l.y, -1.3 + l.z]} rotation={[0, l.r, 0]} castShadow />)}
      {/* letters pouring from the ceiling vent */}
      <Box p={[0, 3.18, -1.3]} s={[1, 0.06, 0.5]} m={color("#9aa0a6", 0.5, 0.4)} cast={false} />
      {pour > 0 && Array.from({ length: 10 }, (_, i) => {
        const t = ((f * 0.06 + i / 10) % 1);
        return <mesh key={"p" + i} geometry={letterGeo} material={letterM} position={[Math.sin(i * 3.1) * 0.4, 3.1 - t * 2.3, -1.3 + Math.cos(i * 1.7) * 0.2]} rotation={[t * 6 + i, i, t * 4]} />;
      })}
    </group>
  );
};
