// Procedural Canvas2D textures and shared materials for a stylised game-engine look:
// clean PBR surfaces, painted detail, saturated sky. Everything is cached.
import * as THREE from "three";

const texCache = new Map<string, THREE.Texture>();
function canvasTex(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat?: [number, number], srgb = true) {
  const k = key + (repeat ? repeat.join("x") : "");
  let t = texCache.get(k) as THREE.CanvasTexture | undefined;
  if (t) return t;
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d")!);
  t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  texCache.set(k, t);
  return t;
}

// deterministic noise so renders are identical frame to frame and machine to machine
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

export const tex = {
  tiles: (rep: [number, number]) => canvasTex("tiles", 512, 512, (g) => {
    const r = rng(3);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const v = 188 + Math.floor(r() * 16);
      g.fillStyle = `rgb(${v},${v - 6},${v - 16})`; g.fillRect(x * 128, y * 128, 128, 128);
    }
    g.strokeStyle = "rgba(60,60,70,.35)"; g.lineWidth = 3;
    for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 512); g.moveTo(0, i * 128); g.lineTo(512, i * 128); g.stroke(); }
  }, rep),
  carpet: (rep: [number, number]) => canvasTex("carpet", 256, 256, (g) => {
    g.fillStyle = "#2f5f8f"; g.fillRect(0, 0, 256, 256);
    const r = rng(9);
    for (let i = 0; i < 1800; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,.05)" : "rgba(0,0,0,.08)"; g.fillRect(r() * 256, r() * 256, 2, 2); }
    g.strokeStyle = "rgba(255,200,80,.35)"; g.lineWidth = 4;
    for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(64 + (i % 2) * 128, 64 + Math.floor(i / 2) * 128, 30, 0, Math.PI * 2); g.stroke(); }
  }, rep),
  tarmac: (rep: [number, number]) => canvasTex("tarmac", 512, 512, (g) => {
    g.fillStyle = "#6b7077"; g.fillRect(0, 0, 512, 512);
    const r = rng(5);
    for (let i = 0; i < 5000; i++) { const v = 90 + r() * 40; g.fillStyle = `rgba(${v},${v},${v + 4},.5)`; g.fillRect(r() * 512, r() * 512, 2, 2); }
    g.strokeStyle = "rgba(40,40,45,.35)"; g.lineWidth = 2; g.strokeRect(0, 0, 512, 512);
  }, rep),
  grass: (rep: [number, number]) => canvasTex("grass", 256, 256, (g) => {
    g.fillStyle = "#5fa046"; g.fillRect(0, 0, 256, 256);
    const r = rng(11);
    for (let i = 0; i < 3000; i++) { g.fillStyle = r() > 0.5 ? "rgba(120,190,80,.5)" : "rgba(40,100,40,.4)"; g.fillRect(r() * 256, r() * 256, 2, 3); }
  }, rep),
  wall: (color: string, rep: [number, number]) => canvasTex("wall" + color, 256, 256, (g) => {
    g.fillStyle = color; g.fillRect(0, 0, 256, 256);
    const r = rng(2);
    for (let i = 0; i < 1200; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.04})`; g.fillRect(r() * 256, r() * 256, 3, 3); }
    g.fillStyle = "rgba(0,0,0,.18)"; g.fillRect(0, 236, 256, 20); // skirting
  }, rep),
  wood: (rep: [number, number]) => canvasTex("wood", 512, 256, (g) => {
    g.fillStyle = "#8a5a34"; g.fillRect(0, 0, 512, 256);
    const r = rng(4);
    for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(60,30,10,${0.15 + r() * 0.2})`; g.lineWidth = 1 + r() * 3; g.beginPath(); const y = r() * 256; g.moveTo(0, y); g.bezierCurveTo(170, y + r() * 20 - 10, 340, y + r() * 20 - 10, 512, y); g.stroke(); }
  }, rep),
  glass: () => canvasTex("glass", 512, 512, (g) => {
    const grd = g.createLinearGradient(0, 0, 512, 512);
    grd.addColorStop(0, "#9fd6f5"); grd.addColorStop(0.5, "#4f8fc4"); grd.addColorStop(1, "#2c5f93");
    g.fillStyle = grd; g.fillRect(0, 0, 512, 512);
    g.strokeStyle = "#2b3036"; g.lineWidth = 10;
    for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 512); g.stroke(); }
    g.beginPath(); g.moveTo(0, 256); g.lineTo(512, 256); g.stroke();
    g.fillStyle = "rgba(255,255,255,.22)";
    for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(i * 128 + 20, 0); g.lineTo(i * 128 + 60, 0); g.lineTo(i * 128 + 10, 240); g.lineTo(i * 128 - 30, 240); g.fill(); }
  }, [8, 1]),
  sky: () => canvasTex("sky", 16, 512, (g) => {
    const grd = g.createLinearGradient(0, 0, 0, 512);
    grd.addColorStop(0, "#1f5fc8"); grd.addColorStop(0.4, "#3f86e0"); grd.addColorStop(0.49, "#9cc8f0"); grd.addColorStop(0.52, "#cfe5f7"); grd.addColorStop(1, "#cfe5f7");
    g.fillStyle = grd; g.fillRect(0, 0, 16, 512);
  }),
  windowView: () => canvasTex("winview", 512, 256, (g) => {
    const grd = g.createLinearGradient(0, 0, 0, 256);
    grd.addColorStop(0, "#3e86de"); grd.addColorStop(0.7, "#bfe0f7"); grd.addColorStop(0.71, "#7d858d"); grd.addColorStop(1, "#666c73");
    g.fillStyle = grd; g.fillRect(0, 0, 512, 256);
    g.fillStyle = "rgba(255,255,255,.85)";
    for (const [x, y, s] of [[80, 60, 1], [300, 40, 1.4], [440, 90, 0.8]]) { g.beginPath(); g.ellipse(x, y, 40 * s, 14 * s, 0, 0, Math.PI * 2); g.ellipse(x + 26 * s, y - 8 * s, 26 * s, 14 * s, 0, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = "#4d5a6a";
    for (let i = 0; i < 18; i++) { const h = 20 + ((i * 37) % 50); g.fillRect(i * 30, 180 - h, 24, h); }
  }),
  /** a sign: dark panel, bold white or yellow text */
  sign: (text: string, opts: { w?: number; h?: number; bg?: string; fg?: string; font?: number } = {}) => {
    const w = opts.w ?? 1024, h = opts.h ?? 256;
    return canvasTex(`sign:${text}:${w}:${h}:${opts.bg}:${opts.fg}`, w, h, (g) => {
      g.fillStyle = opts.bg ?? "#1d2530"; g.fillRect(0, 0, w, h);
      g.fillStyle = opts.fg ?? "#ffd22e";
      g.font = `900 ${opts.font ?? Math.floor(h * 0.6)}px "Nunito", "Arial Black", sans-serif`;
      g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText(text, w / 2, h / 2 + 4);
    });
  },
};

const matCache = new Map<string, THREE.Material>();
export function std(key: string, make: () => THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial {
  let m = matCache.get(key) as THREE.MeshStandardMaterial | undefined;
  if (!m) { m = new THREE.MeshStandardMaterial(make()); matCache.set(key, m); }
  return m;
}
export function basic(key: string, make: () => THREE.MeshBasicMaterialParameters): THREE.MeshBasicMaterial {
  let m = matCache.get(key) as THREE.MeshBasicMaterial | undefined;
  if (!m) { m = new THREE.MeshBasicMaterial(make()); matCache.set(key, m); }
  return m;
}
export const color = (c: string, rough = 0.6, metal = 0) => std(`c:${c}:${rough}:${metal}`, () => ({ color: c, roughness: rough, metalness: metal }));

/** dynamic text panel (counters, timers): redraws only when the text changes */
export function liveText(key: string, text: string, w = 512, h = 256, fg = "#ff4b3a", bg = "#111418") {
  return canvasTex(`live:${key}:${text}`, w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = fg; g.shadowColor = fg; g.shadowBlur = 18;
    let size = Math.floor(h * 0.55);
    g.font = `900 ${size}px "Nunito", "Arial Black", monospace`;
    const tw = g.measureText(text).width;
    if (tw > w * 0.86) { size = Math.floor((size * w * 0.86) / tw); g.font = `900 ${size}px "Nunito", "Arial Black", monospace`; }
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, w / 2, h / 2 + 4);
  });
}
