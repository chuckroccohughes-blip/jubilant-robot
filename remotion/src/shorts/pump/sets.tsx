// "Why London Took the Handle Off a Pump": sets, each at its own world origin.
//   street    Broad Street, Soho, 1854 (and today, with modern=true)
//   study     the doctor's desk and the death map
//   board     the parish board room
//   workhouse the Poland Street workhouse yard with its own well
//   brewery   the brewery floor with its own well
//   hampstead the widow's cottage miles away
//   cutaway   cross-section under the street: well, cesspool, rotted bricks
import React, { useMemo } from "react";
import * as THREE from "three";
import { basic, color, liveText, rng, std } from "../../engine/paint";
import { V3 } from "../../engine/timing";
import { Board, Box, Sign } from "../airport/sets";

export const ORIGIN: Record<string, V3> = {
  street: [0, 0, 0], study: [1000, 0, 0], board: [2000, 0, 0], workhouse: [3000, 0, 0],
  brewery: [4000, 0, 0], hampstead: [5000, 0, 0], cutaway: [6000, 0, 0],
};
export type PumpSet = keyof typeof ORIGIN;
export const at = (s: PumpSet, p: V3): V3 => [p[0] + ORIGIN[s][0], p[1] + ORIGIN[s][1], p[2] + ORIGIN[s][2]];

// ---------------------------------------------------------------- textures
const cache = new Map<string, THREE.CanvasTexture>();
function ctex(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, rep?: [number, number]) {
  let t = cache.get(key);
  if (t) return t;
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d")!);
  t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  cache.set(key, t); return t;
}
function bricks(g: CanvasRenderingContext2D, w: number, h: number, base: string, seed: number) {
  const r = rng(seed);
  g.fillStyle = "#6f6a60"; g.fillRect(0, 0, w, h);
  const bw = 32, bh = 12;
  for (let y = 0; y < h; y += bh) for (let x = -(y / bh % 2) * bw / 2; x < w; x += bw) {
    const v = r() * 30 - 15;
    g.fillStyle = shade(base, v); g.fillRect(x + 1, y + 1, bw - 2, bh - 2);
  }
}
function shade(hex: string, d: number) {
  const n = parseInt(hex.slice(1), 16);
  const c = (s: number) => Math.max(0, Math.min(255, ((n >> s) & 255) + d));
  return `rgb(${c(16)},${c(8)},${c(0)})`;
}
/** a terrace house facade: brick, 4 floors of sash windows, a door. lit: which windows glow */
const facade = (seed: number, base: string, door: string, modern: boolean, num: string) =>
  ctex(`facade:${seed}:${base}:${modern}:${num}`, 512, 1024, (g) => {
    bricks(g, 512, 1024, base, seed);
    const r = rng(seed + 9);
    for (let fl = 0; fl < 4; fl++) for (let i = 0; i < 3; i++) {
      const x = 50 + i * 150, y = 60 + fl * 200;
      g.fillStyle = "#e9e2cf"; g.fillRect(x - 8, y - 8, 116, 156);
      const lit = r() < 0.2;
      g.fillStyle = lit ? "#ffd98a" : "#2b3440"; g.fillRect(x, y, 100, 140);
      g.strokeStyle = "#e9e2cf"; g.lineWidth = 6; g.beginPath(); g.moveTo(x, y + 70); g.lineTo(x + 100, y + 70); g.moveTo(x + 50, y); g.lineTo(x + 50, y + 140); g.stroke();
    }
    // ground floor
    if (modern) {
      g.fillStyle = ["#1f6f5c", "#8a1f2b", "#1d3d6e", "#c47a1a"][seed % 4]; g.fillRect(0, 820, 512, 204);
      g.fillStyle = "#cfe8f4"; g.fillRect(30, 860, 300, 150);
      g.fillStyle = "#fff"; g.font = "900 44px Nunito, sans-serif"; g.fillText(["CAFÉ", "PUB", "STUDIO", "BAKERY"][seed % 4], 34, 850);
    } else {
      g.fillStyle = "#2b3440"; g.fillRect(40, 880, 140, 144);
    }
    g.fillStyle = door; g.fillRect(340, 840, 110, 184);
    g.fillStyle = "#d8b45a"; g.beginPath(); g.arc(430, 935, 7, 0, 7); g.fill();
    g.fillStyle = "#fff"; g.font = "900 40px Nunito, sans-serif"; g.fillText(num, 372, 826);
  });
const cobbles = (modern: boolean) => ctex(`cob:${modern}`, 512, 512, (g) => {
  if (modern) { g.fillStyle = "#3c3f44"; g.fillRect(0, 0, 512, 512); const r = rng(4); for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(255,255,255,${r() * 0.06})`; g.fillRect(r() * 512, r() * 512, 2, 2); } return; }
  g.fillStyle = "#3d3a35"; g.fillRect(0, 0, 512, 512);
  const r = rng(8);
  for (let y = 0; y < 512; y += 32) for (let x = (y / 32 % 2) * 20; x < 512; x += 40) {
    const v = 90 + r() * 40; g.fillStyle = `rgb(${v},${v - 6},${v - 14})`;
    g.beginPath(); g.ellipse(x + 20, y + 16, 17, 13, 0, 0, Math.PI * 2); g.fill();
  }
}, [12, 3]);
const overcast = () => ctex("overcast", 16, 512, (g) => {
  const grd = g.createLinearGradient(0, 0, 0, 512);
  grd.addColorStop(0, "#8e9aa6"); grd.addColorStop(0.45, "#c9c6b6"); grd.addColorStop(0.52, "#d8d2bd"); grd.addColorStop(1, "#d8d2bd");
  g.fillStyle = grd; g.fillRect(0, 0, 16, 512);
});
const bluesky = () => ctex("bluesky2", 16, 512, (g) => {
  const grd = g.createLinearGradient(0, 0, 0, 512);
  grd.addColorStop(0, "#1f5fc8"); grd.addColorStop(0.45, "#5f9ee6"); grd.addColorStop(0.52, "#cfe5f7"); grd.addColorStop(1, "#cfe5f7");
  g.fillStyle = grd; g.fillRect(0, 0, 16, 512);
});

/** Soho map: streets, the pump, and death marks clustered around it */
export const MAP_PUMP: [number, number] = [0.52, 0.5];
const deathMarks = (() => {
  const r = rng(1854); const out: [number, number][] = [];
  while (out.length < 300) {
    // most marks crowd the pump; spread falls off with distance
    const a = r() * Math.PI * 2, d = Math.pow(r(), 1.7) * 0.42;
    const x = MAP_PUMP[0] + Math.cos(a) * d, y = MAP_PUMP[1] + Math.sin(a) * d * 0.9;
    if (x > 0.05 && x < 0.95 && y > 0.05 && y < 0.95) out.push([x, y]);
  }
  return out;
})();
export const sohoMap = (marks: number, ring: number) => ctex(`map:${marks}:${Math.round(ring * 10)}`, 1024, 1024, (g) => {
  g.fillStyle = "#efe3c2"; g.fillRect(0, 0, 1024, 1024);
  const r = rng(3);
  for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(120,90,40,${r() * 0.05})`; g.fillRect(r() * 1024, r() * 1024, 3, 3); }
  g.fillStyle = "#d8c9a0";
  // blocks between streets
  const xs = [0, 140, 300, 470, 600, 760, 900, 1024], ys = [0, 160, 330, 470, 620, 780, 1024];
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) g.fillRect(xs[i] + 22, ys[j] + 22, xs[i + 1] - xs[i] - 44, ys[j + 1] - ys[j] - 44);
  g.fillStyle = "#3b2f20"; g.font = "italic 900 30px Georgia, serif";
  g.fillText("BROAD  ST.", 560, 500); g.fillText("POLAND ST.", 280, 210); g.fillText("CAMBRIDGE ST.", 640, 770);
  g.font = "italic 700 54px Georgia, serif"; g.fillText("SOHO — 1854", 40, 980);
  for (let k = 0; k < Math.min(marks, deathMarks.length); k++) {
    const [mx, my] = deathMarks[k];
    g.fillStyle = "#111"; g.fillRect(mx * 1024 - 9, my * 1024 - 4, 18, 8);
  }
  // the pump
  g.fillStyle = "#1d3d9e"; g.beginPath(); g.arc(MAP_PUMP[0] * 1024, MAP_PUMP[1] * 1024, 14, 0, 7); g.fill();
  g.font = "900 26px Nunito, sans-serif"; g.fillText("PUMP", MAP_PUMP[0] * 1024 + 18, MAP_PUMP[1] * 1024 - 14);
  if (ring > 0) {
    g.strokeStyle = "#d22"; g.lineWidth = 12; g.beginPath();
    g.arc(MAP_PUMP[0] * 1024, MAP_PUMP[1] * 1024, 150, -Math.PI / 2, -Math.PI / 2 + ring * Math.PI * 2); g.stroke();
  }
});

// ---------------------------------------------------------------- shared props
export const SkyDome: React.FC<{ center: V3; blue?: boolean; k?: number }> = ({ center, blue, k = 1.2 }) => {
  const m = useMemo(() => { const mm = new THREE.MeshBasicMaterial({ map: blue ? bluesky() : overcast(), side: THREE.BackSide, fog: false }); mm.color.setScalar(k); return mm; }, [blue, k]);
  return <mesh position={center} material={m}><sphereGeometry args={[500, 32, 16]} /></mesh>;
};

/** the Broad Street pump: cast-iron column, spout, and (optional) handle; handleLift moves it up and away */
export const Pump: React.FC<{ p: V3; handle: boolean; handleLift?: number; handleAngle?: number; replica?: boolean }> = ({ p, handle, handleLift = 0, handleAngle = 0, replica }) => {
  const iron = color(replica ? "#1f2a33" : "#2a2c30", 0.45, 0.7);
  return (
    <group position={p}>
      <mesh position={[0, 1.1, 0]} material={iron} castShadow><cylinderGeometry args={[0.2, 0.26, 2.2, 16]} /></mesh>
      <mesh position={[0, 2.3, 0]} material={iron} castShadow><sphereGeometry args={[0.26, 16, 12]} /></mesh>
      <mesh position={[0, 0.06, 0]} material={color("#5d5a54", 0.8)} receiveShadow><cylinderGeometry args={[0.55, 0.6, 0.12, 20]} /></mesh>
      <mesh position={[0, 1.0, 0.32]} rotation={[0.5, 0, 0]} material={iron}><cylinderGeometry args={[0.05, 0.07, 0.5, 10]} /></mesh>
      {handle && (
        <group position={[0, 1.9 + handleLift * 2.2, -0.22 - handleLift * 0.8]} rotation={[handleAngle + handleLift * 0.8, 0, 0]}>
          <mesh position={[0, 0, -0.45]} rotation={[Math.PI / 2, 0, 0]} material={iron} castShadow><cylinderGeometry args={[0.045, 0.045, 0.95, 10]} /></mesh>
          <mesh position={[0, 0, -0.92]} material={iron}><sphereGeometry args={[0.07, 10, 8]} /></mesh>
        </group>
      )}
      {!handle && !replica && <mesh position={[0, 1.9, -0.22]} material={iron}><boxGeometry args={[0.12, 0.12, 0.12]} /></mesh>}
    </group>
  );
};

const Lamp: React.FC<{ p: V3; on?: boolean }> = ({ p, on }) => (
  <group position={p}>
    <mesh position={[0, 1.7, 0]} material={color("#1b1d20", 0.5, 0.6)}><cylinderGeometry args={[0.06, 0.09, 3.4, 8]} /></mesh>
    <mesh position={[0, 3.55, 0]} material={on ? (basic("lampon", () => ({ color: new THREE.Color("#ffd98a").multiplyScalar(3), toneMapped: false }))) : color("#e8e0c8", 0.2)}><boxGeometry args={[0.32, 0.42, 0.32]} /></mesh>
    <mesh position={[0, 3.85, 0]} material={color("#1b1d20", 0.5, 0.6)}><coneGeometry args={[0.28, 0.25, 4]} /></mesh>
  </group>
);

/** black mourning wreath on a door */
const Wreath: React.FC<{ p: V3 }> = ({ p }) => (
  <mesh position={p} material={color("#111", 0.7)}><torusGeometry args={[0.28, 0.08, 8, 20]} /></mesh>
);

// ---------------------------------------------------------------- STREET
const HOUSE_W = 6;
export const HOUSE_40_X = 6; // the house next to the pump (north side)
export const STREET_PUMP: V3 = [2.5, 0, -5.4];

export const Street: React.FC<{ modern?: boolean; handle?: boolean; handleLift?: number; wreaths?: number; deaths?: number | null; miasma?: number; f: number }> = ({ modern = false, handle = true, handleLift = 0, wreaths = 0, deaths = null, miasma = 0, f }) => {
  const road = std(`road:${modern}`, () => ({ map: cobbles(modern), roughness: modern ? 0.7 : 0.55, metalness: 0.05 }));
  const pave = color(modern ? "#a7a49c" : "#8b857a", 0.85);
  const houses = useMemo(() => {
    const out: { x: number; z: number; side: 1 | -1; seed: number; base: string; door: string; num: string }[] = [];
    const bases = ["#8a4b36", "#7d5a43", "#9a6648", "#6e4a3a", "#86573f"];
    const doors = ["#1d3d2e", "#5a1d1d", "#1d2a4a", "#3a2a1a"];
    for (let i = -6; i <= 8; i++) for (const side of [-1, 1] as const) {
      const seed = (i + 20) * 3 + (side > 0 ? 1 : 0);
      out.push({ x: i * HOUSE_W, z: side * 7.5, side, seed, base: bases[seed % 5], door: doors[seed % 4], num: String(side < 0 ? 40 + i * 2 : 41 + i * 2) });
    }
    return out;
  }, []);
  return (
    <group position={ORIGIN.street}>
      <SkyDome center={[0, 0, 0]} blue={modern} k={modern ? 1.25 : 1.15} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[6, 0, 0]} material={road} receiveShadow><planeGeometry args={[100, 10]} /></mesh>
      {[-1, 1].map((s) => <Box key={s} p={[6, 0.1, s * 6.2]} s={[100, 0.2, 2.6]} m={pave} cast={false} />)}
      {/* gutters */}
      {[-1, 1].map((s) => <Box key={"g" + s} p={[6, 0.02, s * 4.85]} s={[100, 0.04, 0.3]} m={color("#2c3026", 0.3)} cast={false} />)}
      {houses.map((h, i) => {
        const fm = std(`fac:${h.seed}:${modern}`, () => ({ map: facade(h.seed, h.base, h.door, modern, h.num), roughness: 0.85 }));
        return (
          <group key={i} position={[h.x, 0, h.z]}>
            <Box p={[0, 6.5, h.side * 4]} s={[HOUSE_W, 13, 8]} m={color(h.base, 0.9)} cast={false} />
            <mesh position={[0, 6.5, -h.side * 0.01]} rotation={[0, h.side > 0 ? Math.PI : 0, 0]} material={fm}><planeGeometry args={[HOUSE_W - 0.05, 13]} /></mesh>
            <Box p={[0, 13.3, h.side * 3.6]} s={[HOUSE_W + 0.1, 0.6, 8.6]} m={color("#4a4642", 0.8)} cast={false} />
            {[-1.6, 1.2].map((cx) => <Box key={cx} p={[cx, 14.4, h.side * 6.5]} s={[0.9, 1.6, 0.9]} m={color("#6e4a3a", 0.9)} cast={false} />)}
            {!modern && i % 2 === 0 && wreaths > Math.floor(i / 2) && <Wreath p={[1.6, 1.8, -h.side * 0.08]} />}
          </group>
        );
      })}
      {[-14, 2, 18, 34].map((x) => <Lamp key={x} p={[x, 0.2, 5.8]} on={false} />)}
      <Pump p={STREET_PUMP} handle={handle && !modern} handleLift={handleLift} replica={modern} />
      {modern && <Sign p={[3.6, 0.35, -5.4]} rotY={-0.3} w={1.1} h={0.3} text="JOHN SNOW · 1854" bg="#1d3d6e" fg="#fff" />}
      {deaths !== null && <Board id="deaths" p={[-3.2, 3.0, -7.35]} w={2.6} h={1.5} text={`DEATHS: ${deaths}`} fg="#f4efe2" bg="#1e2a22" glow={1.3} />}
      {miasma > 0 && Array.from({ length: 8 }, (_, i) => {
        const t = ((f * 0.012 + i / 8) % 1);
        const x = -10 + i * 3.2, z = (i % 2 ? 1 : -1) * 4.8;
        if (z < 0 && Math.abs(x - STREET_PUMP[0]) < 2.2) return null; // keep the pump clear
        return <MiasmaPuff key={i} p={[x, 0.3 + t * 3.2, z]} s={(0.5 + t * 1.1) * Math.min(1, miasma)} o={Math.sin(t * Math.PI) * miasma} />;
      })}
    </group>
  );
};

const miasmaMat = new Map<number, THREE.MeshBasicMaterial>();
export const MiasmaPuff: React.FC<{ p: V3; s: number; o: number }> = ({ p, s, o }) => {
  const key = Math.round(o * 20);
  let m = miasmaMat.get(key);
  if (!m) { m = new THREE.MeshBasicMaterial({ color: new THREE.Color("#9fc070").multiplyScalar(1.4), transparent: true, opacity: key / 20 * 0.38, depthWrite: false }); miasmaMat.set(key, m); }
  return <mesh position={p} material={m} userData={{ billboard: true }}><circleGeometry args={[s, 20]} /></mesh>;
};

// ---------------------------------------------------------------- STUDY (map on desk)
export const Study: React.FC<{ marks: number; ring: number }> = ({ marks, ring }) => {
  const mapM = useMemo(() => new THREE.MeshStandardMaterial({ roughness: 0.9 }), []);
  mapM.map = sohoMap(marks, ring); mapM.needsUpdate = true;
  const wood = color("#5a3820", 0.5);
  return (
    <group position={ORIGIN.study}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={color("#3a2a20", 0.9)} receiveShadow><planeGeometry args={[12, 10]} /></mesh>
      <Box p={[0, 1.6, -3]} s={[12, 3.2, 0.2]} m={color("#2f3a2e", 0.9)} cast={false} />
      <mesh position={[2, 1.9, -2.88]} material={basic("nightwin", () => ({ color: new THREE.Color("#2b4a7a").multiplyScalar(1.2), toneMapped: false }))}><planeGeometry args={[1.6, 1.6]} /></mesh>
      <Box p={[0, 0.74, 0]} s={[2.6, 0.08, 1.8]} m={wood} />
      {[[-1.2, -0.8], [1.2, -0.8], [-1.2, 0.8], [1.2, 0.8]].map(([x, z], i) => <Box key={i} p={[x, 0.37, z]} s={[0.08, 0.74, 0.08]} m={wood} />)}
      <mesh position={[0, 0.785, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mapM} receiveShadow><planeGeometry args={[1.6, 1.6]} /></mesh>
      {/* candle, ink pot, quill */}
      <mesh position={[1.0, 0.86, -0.5]} material={color("#f4ecd6", 0.6)}><cylinderGeometry args={[0.03, 0.03, 0.16, 10]} /></mesh>
      <mesh position={[1.0, 0.97, -0.5]} material={basic("flame", () => ({ color: new THREE.Color("#ffb648").multiplyScalar(4), toneMapped: false }))}><sphereGeometry args={[0.022, 8, 6]} /></mesh>
      <pointLight position={[1.0, 1.05, -0.5]} intensity={2.2} distance={5} decay={2} color="#ffb85c" castShadow />
      <mesh position={[-0.95, 0.82, 0.45]} material={color("#111", 0.2, 0.3)}><cylinderGeometry args={[0.06, 0.07, 0.1, 12]} /></mesh>
    </group>
  );
};

// ---------------------------------------------------------------- BOARD ROOM
export const BoardRoom: React.FC<{ marks: number }> = ({ marks }) => {
  const mapM = useMemo(() => new THREE.MeshStandardMaterial({ roughness: 0.9 }), []);
  mapM.map = sohoMap(marks, 1); mapM.needsUpdate = true;
  return (
    <group position={ORIGIN.board}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={color("#5a3b26", 0.7)} receiveShadow><planeGeometry args={[14, 12]} /></mesh>
      <Box p={[0, 2, -4]} s={[14, 4, 0.2]} m={color("#5d2f2f", 0.9)} cast={false} />
      <Box p={[-5, 2, 0]} s={[0.2, 4, 10]} m={color("#5d2f2f", 0.9)} cast={false} />
      <Box p={[0, 0.78, -1.6]} s={[5, 0.1, 1.3]} m={color("#3f2716", 0.45)} />
      <Box p={[0, 0.38, -1.6]} s={[4.6, 0.7, 1.0]} m={color("#3f2716", 0.6)} />
      {[-1.4, 1.4].map((x) => <mesh key={x} position={[x, 3.4, -3.85]} material={basic("boardwin" + x, () => ({ color: new THREE.Color("#d9e4ee").multiplyScalar(1.4), toneMapped: false }))}><planeGeometry args={[1.2, 1.8]} /></mesh>)}
      <Sign p={[0, 3.6, -3.85]} w={2.8} h={0.5} text="ST JAMES'S PARISH" bg="#2b1d14" fg="#e8d48a" />
      {/* easel with the map */}
      <group position={[2.9, 0, 0.6]} rotation={[0, -0.5, 0]}>
        <Box p={[0, 0.9, -0.1]} s={[0.08, 1.8, 0.08]} m={color("#4a3020")} />
        <mesh position={[0, 1.55, 0]} rotation={[-0.12, 0, 0]} material={mapM}><planeGeometry args={[1.2, 1.2]} /></mesh>
      </group>
    </group>
  );
};

// ---------------------------------------------------------------- WORKHOUSE YARD
export const Workhouse: React.FC<{ inmates: string; deaths: string }> = ({ inmates, deaths }) => {
  const wall = std("whwall", () => ({ map: facade(77, "#7a7468", "#2a2a2a", false, ""), roughness: 0.9 }));
  return (
    <group position={ORIGIN.workhouse}>
      <SkyDome center={[0, 0, 0]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={color("#857d6c", 0.95)} receiveShadow><planeGeometry args={[60, 60]} /></mesh>
      {[-9, -3, 3, 9].map((x) => <mesh key={x} position={[x, 6.5, -8]} material={wall}><planeGeometry args={[6, 13]} /></mesh>)}
      <Box p={[0, 6.5, -12]} s={[24, 13, 8]} m={color("#7a7468", 0.9)} cast={false} />
      <Box p={[0, 13.4, -11.6]} s={[24.4, 0.8, 8.8]} m={color("#4a4642", 0.8)} cast={false} />
      <Sign p={[0, 10.6, -7.9]} w={8} h={1.1} text="POLAND ST. WORKHOUSE" bg="#2b2b2b" fg="#e8e0c8" />
      {[-1, 1].map((s) => <Box key={s} p={[s * 12, 2, 2]} s={[0.4, 4, 20]} m={color("#6e665a", 0.9)} cast={false} />)}
      <Pump p={[4.5, 0, -3]} handle />
      <mesh position={[4.5, 0.4, -3]} material={color("#6e665a", 0.9)}><cylinderGeometry args={[0.9, 0.9, 0.8, 20, 1, true]} /></mesh>
      <Board id="wh-in" p={[-5.5, 3.2, -7.9]} w={3.2} h={1.1} text={inmates} fg="#f4efe2" bg="#1e2a22" glow={1.3} />
      <Board id="wh-de" p={[-5.5, 1.8, -7.9]} w={3.2} h={1.1} text={deaths} fg="#9dff7a" bg="#1e2a22" glow={1.3} />
    </group>
  );
};

// ---------------------------------------------------------------- BREWERY
export const Brewery: React.FC = () => {
  const barrel = color("#7a4a26", 0.6);
  const hoop = color("#2a2a2a", 0.4, 0.6);
  return (
    <group position={ORIGIN.brewery}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={color("#6a5a48", 0.85)} receiveShadow><planeGeometry args={[30, 20]} /></mesh>
      <Box p={[0, 3.5, -5]} s={[30, 7, 0.3]} m={std("brewwall", () => ({ map: ctex("brewbricks", 512, 512, (g) => bricks(g, 512, 512, "#8a4b36", 21), [4, 2]), roughness: 0.9 }))} cast={false} />
      <Box p={[0, 7, 0]} s={[30, 0.3, 12]} m={color("#3a2a1c", 0.8)} cast={false} />
      {[-4.5, -1.5, 1.5, 4.5].map((x) => <Box key={x} p={[x, 6.6, 0]} s={[0.3, 0.5, 12]} m={color("#4a3020", 0.8)} cast={false} />)}
      {Array.from({ length: 10 }, (_, i) => {
        const x = -7 + (i % 5) * 1.3, y = 0.55 + Math.floor(i / 5) * 1.05;
        return <group key={i} position={[x, y, -4]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} material={barrel} castShadow><cylinderGeometry args={[0.52, 0.52, 1.1, 18]} /></mesh>
          {[-0.35, 0.35].map((z) => <mesh key={z} position={[0, 0, z]} rotation={[Math.PI / 2, 0, 0]} material={hoop}><torusGeometry args={[0.53, 0.03, 6, 20]} /></mesh>)}
        </group>;
      })}
      <mesh position={[5, 1.6, -3.4]} material={color("#b07a3a", 0.35, 0.6)} castShadow><cylinderGeometry args={[1.2, 1.2, 3.2, 24]} /></mesh>
      <Sign p={[0, 5.4, -4.8]} w={5} h={0.9} text="BROAD ST. BREWERY" bg="#2b1d14" fg="#e8d48a" />
      <group position={[7.5, 0, -1.5]}>
        <mesh position={[0, 0.45, 0]} material={color("#6e665a", 0.9)}><cylinderGeometry args={[0.8, 0.8, 0.9, 20]} /></mesh>
        <Box p={[0, 1.6, 0]} s={[1.9, 0.12, 0.12]} m={color("#4a3020")} />
        <Box p={[-0.9, 1.0, 0]} s={[0.12, 1.3, 0.12]} m={color("#4a3020")} />
        <Box p={[0.9, 1.0, 0]} s={[0.12, 1.3, 0.12]} m={color("#4a3020")} />
        <Sign p={[0, 2.1, 0]} w={1.5} h={0.4} text="OWN WELL" bg="#2b1d14" fg="#9dff7a" />
      </group>
      {[-6, 0, 6].map((x) => <pointLight key={x} position={[x, 5.5, 1]} intensity={22} distance={14} decay={2} color="#ffc98a" />)}
    </group>
  );
};

// ---------------------------------------------------------------- HAMPSTEAD COTTAGE
export const Hampstead: React.FC<{ dark: boolean; cartT: number }> = ({ dark, cartT }) => {
  const grass = color("#5f9a46", 0.95);
  return (
    <group position={ORIGIN.hampstead}>
      <SkyDome center={[0, 0, 0]} blue k={1.25} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={grass} receiveShadow><planeGeometry args={[400, 400]} /></mesh>
      {[[-60, -120, 40], [40, -140, 55], [140, -110, 35]].map(([x, z, r], i) => <mesh key={i} position={[x, -r * 0.6, z]} material={color("#6aa84e", 0.95)}><sphereGeometry args={[r, 24, 12]} /></mesh>)}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 6]} material={color("#a89070", 0.95)}><planeGeometry args={[200, 3]} /></mesh>
      {/* cottage */}
      <group position={[0, 0, -2]}>
        <Box p={[0, 1.6, 0]} s={[6, 3.2, 4.5]} m={color("#efe6d2", 0.9)} />
        <mesh position={[0, 4.0, 0]} rotation={[0, Math.PI / 4, 0]} material={color("#7a4a2a", 0.8)} castShadow><coneGeometry args={[4.6, 2.2, 4]} /></mesh>
        <Box p={[0.9, 1.1, 2.27]} s={[1, 2.1, 0.06]} m={color("#2a4a3a", 0.6)} />
        {[-1.6].map((x) => <mesh key={x} position={[x, 1.8, 2.27]} material={dark ? color("#1a1f26", 0.4) : basic("cotwin", () => ({ color: new THREE.Color("#ffd98a").multiplyScalar(1.6), toneMapped: false }))}><planeGeometry args={[1.1, 1.0]} /></mesh>)}
        {dark && <mesh position={[0.9, 1.7, 2.32]} material={color("#111", 0.7)}><torusGeometry args={[0.22, 0.07, 8, 20]} /></mesh>}
        <Box p={[0, 0.5, 3.2]} s={[7, 1, 0.12]} m={color("#d8d0bc", 0.8)} />
      </group>
      {Array.from({ length: 16 }, (_, i) => <mesh key={i} position={[-40 + i * 6 + (i % 3), 4, -20 - (i % 4) * 6]} material={color("#3f7f3a", 0.9)} castShadow><sphereGeometry args={[2.6 + (i % 3), 12, 8]} /></mesh>)}
      {/* the water cart and its big Broad Street bottle */}
      <group position={[-30 + cartT * 30, 0, 6]}>
        <Box p={[0, 0.9, 0]} s={[2.2, 0.15, 1.3]} m={color("#6b4a2a", 0.8)} />
        {[-0.75, 0.75].map((z) => <mesh key={z} position={[0, 0.5, z]} rotation={[Math.PI / 2, 0, 0]} material={color("#3a2a1a", 0.8)}><torusGeometry args={[0.45, 0.06, 6, 16]} /></mesh>)}
        <mesh position={[0, 1.55, 0]} material={std("bottle", () => ({ color: "#7fb7c9", roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.85 }))}><cylinderGeometry args={[0.45, 0.5, 1.2, 20]} /></mesh>
        <mesh position={[0, 2.35, 0]} material={std("bottle", () => ({}))}><cylinderGeometry args={[0.15, 0.4, 0.4, 16]} /></mesh>
        <Sign p={[0, 1.55, 0.55]} w={0.9} h={0.3} text="BROAD ST." bg="#efe3c2" fg="#3b2f20" />
      </group>
    </group>
  );
};

// ---------------------------------------------------------------- CUTAWAY under the street
/** water rises in the pump while the handle is worked; seep (0..1) shows the leak from the cesspool */
export const Cutaway: React.FC<{ f: number; seep: number; pump: number; tip: number; rot: number; showFeet: boolean }> = ({ f, seep, pump, tip, rot, showFeet }) => {
  const soil = color("#9a7550", 0.95);
  const soil2 = color("#87643f", 0.95);
  const water = std("wellwater", () => ({ color: "#3d6f8f", roughness: 0.1, metalness: 0.1, emissive: new THREE.Color("#0f2a40"), emissiveIntensity: 0.5 }));
  const sewage = color("#5a5220", 0.4);
  const brick = std("cutbrick", () => ({ map: ctex("cutbricks", 256, 256, (g) => bricks(g, 256, 256, "#8a4b36", 5), [2, 3]), roughness: 0.9 }));
  const seepDots = useMemo(() => Array.from({ length: 70 }, (_, i) => i), []);
  return (
    <group position={ORIGIN.cutaway}>
      <SkyDome center={[0, 0, 0]} />
      {/* earth block cut open toward the camera (+z face) */}
      <Box p={[0, -4, -2]} s={[24, 8, 4]} m={soil} cast={false} />
      <Box p={[0, -6.5, -2.02]} s={[24, 3, 4]} m={soil2} cast={false} />
      <Box p={[0, 0.05, -2]} s={[24, 0.1, 4]} m={std("cutcob", () => ({ map: cobbles(false), roughness: 0.6 }))} cast={false} />
      {/* the well shaft and water */}
      <mesh position={[2.5, -3.5, 0.02]} material={color("#2a2018", 0.9)}><boxGeometry args={[1.3, 7, 0.02]} /></mesh>
      <mesh position={[2.5, -6.0, 0.04]} material={water}><boxGeometry args={[1.1, 2, 0.02]} /></mesh>
      <mesh position={[2.5, -2.2 + pump * 1.4, 0.06]} material={water}><boxGeometry args={[0.12, Math.max(0.01, 5 * pump + 0.6), 0.02]} /></mesh>
      <Pump p={[2.5, 0, -0.6]} handle handleAngle={Math.sin(f * 0.35) * 0.35 * (pump > 0 ? 1 : 0)} />
      {/* house 40 cellar and the cesspool, 3 ft from the well */}
      <Box p={[-3.2, 3, -2]} s={[6, 6, 4]} m={color("#86573f", 0.9)} cast={false} />
      <mesh position={[-1.2, -1.8, 0.02]} material={color("#2a2018", 0.9)}><boxGeometry args={[1.8, 3.4, 0.02]} /></mesh>
      <mesh position={[-1.2, -2.6, 0.04]} material={sewage}><boxGeometry args={[1.6, 1.6, 0.02]} /></mesh>
      {/* brick lining seen in cross-section: two columns of small bricks per wall, rotted gaps on the well side */}
      {Array.from({ length: 2 * 2 * 50 }, (_, i) => {
        const side = i < 100 ? -1 : 1, col = Math.floor((i % 100) / 50), row = i % 50;
        const y = -3.45 + row * 0.058, x = -1.2 + side * (0.86 + col * 0.095) + (row % 2 ? 0.02 : 0);
        const hr = Math.abs(Math.sin(i * 12.9898) * 43758.5) % 1;
        if (side === 1 && rot > 0 && y < -1.6 && hr < 0.38) return null; // rotted out
        return <mesh key={i} position={[x, y, 0.06]} rotation={[0, 0, side === 1 && rot > 0 ? (hr - 0.5) * 0.25 : 0]} material={brick}><boxGeometry args={[0.088, 0.05, 0.04]} /></mesh>;
      })}
      {/* the seep: dots creeping from cesspool to well */}
      {seep > 0 && seepDots.map((i) => {
        const t = (i / 70 + f * 0.004) % 1;
        if (t > seep) return null;
        const lane = (i % 5) * 0.22;
        const x = -0.34 + t * 2.75, y = -2.4 - lane - Math.sin(t * Math.PI) * 0.4 - t * 2.6;
        return <mesh key={i} position={[x, y, 0.09]} material={sewage}><sphereGeometry args={[0.022 + (i % 3) * 0.006, 6, 4]} /></mesh>;
      })}
      {/* 3 ft marker */}
      {showFeet && <>
        <Box p={[0.65, -1.0, 0.1]} s={[2.4, 0.05, 0.02]} m={basic("chalk", () => ({ color: new THREE.Color("#ffffff").multiplyScalar(1.5), toneMapped: false }))} cast={false} />
        <Sign p={[0.65, -0.6, 0.12]} w={1.1} h={0.42} text="3 FT" bg="#1e2a22" fg="#f4efe2" />
      </>}
      {/* the bucket tipping at the cellar opening */}
      <group position={[-1.2, 0.6, -0.4]} rotation={[0, 0, -tip * 1.9]}>
        <mesh material={color("#8c96a0", 0.4, 0.6)} castShadow><cylinderGeometry args={[0.28, 0.22, 0.45, 16, 1, true]} /></mesh>
      </group>
      {tip > 0.5 && Array.from({ length: 10 }, (_, i) => <mesh key={"d" + i} position={[-1.35 + Math.sin(i) * 0.1, 0.4 - ((f * 0.15 + i * 0.13) % 1) * 2.8, 0.06]} material={sewage}><sphereGeometry args={[0.06, 6, 4]} /></mesh>)}
      <Sign p={[-3.2, 4.2, 0.02]} w={1.0} h={0.5} text="No. 40" bg="#2b1d14" fg="#e8d48a" />
    </group>
  );
};

export const liveTex = liveText;
