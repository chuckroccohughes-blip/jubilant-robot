// Flat 2D characters drawn with Canvas2D, Ricks style: big round white heads, dot or line eyes,
// simple brows, black stick limbs with ink-dot hands, a coloured torso that states the role.
// Characters are unlit cut-outs (MeshBasicMaterial) so they stay readable in any lighting.
import * as THREE from "three";

export const TOON_W = 400;
export const TOON_H = 800; // feet touch y = 790

export type Expr =
  | "neutral" | "happy" | "angry" | "smug" | "shocked" | "stare" | "bored" | "proud" | "idea" | "worried" | "blink";
export type Costume = "traveler" | "boss" | "manager" | "handler" | "doctor" | "gent" | "worker" | "dress" | "inmate";
export type Pose = "stand" | "walk" | "point" | "cross" | "up" | "hold" | "hips";
export type Prop = "none" | "stopwatch" | "letter" | "suitcase" | "phone" | "notebook" | "hanky" | "mug" | "bucket" | "wrench" | "bag";

export type ToonSpec = {
  costume: Costume;
  color?: string; // torso colour for travelers
  hair?: "none" | "tuft" | "bob" | "spikes" | "whiskers";
  hat?: "none" | "tophat" | "bonnet" | "flatcap";
  expr?: Expr;
  pose?: Pose;
  phase?: number; // walk phase 0..7
  prop?: Prop;
  sweat?: boolean;
  watchText?: string; // what the stopwatch shows
};

const INK = "#0c0c0f";
const LW = 9;

function line(g: CanvasRenderingContext2D, pts: number[][], w = LW, c = INK) {
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.lineWidth = w;
  g.strokeStyle = c;
  g.lineCap = "round";
  g.lineJoin = "round";
  g.stroke();
}
function dot(g: CanvasRenderingContext2D, x: number, y: number, r: number, c = INK) {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fillStyle = c;
  g.fill();
}
function rrect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
const deg = (d: number) => (d * Math.PI) / 180;
const limb = (x: number, y: number, len: number, angDeg: number): [number, number] => [
  x + Math.sin(deg(angDeg)) * len,
  y + Math.cos(deg(angDeg)) * len,
];

const HEAD = { x: 200, y: 150, r: 108 };
const TORSO = { x: 128, y: 262, w: 144, h: 250 };

function drawFace(g: CanvasRenderingContext2D, expr: Expr) {
  const { x, y } = HEAD;
  const ex = 34, ey = y - 6;
  const brow = (l: number[], r: number[]) => {
    line(g, [[x - ex - 16, ey - 34 + l[0]], [x - ex + 16, ey - 34 + l[1]]], 7);
    line(g, [[x + ex - 16, ey - 34 + r[0]], [x + ex + 16, ey - 34 + r[1]]], 7);
  };
  const arcEye = (cx: number, up: boolean) => {
    g.beginPath();
    g.arc(cx, ey + (up ? 6 : -4), 13, up ? Math.PI * 1.1 : Math.PI * 0.1, up ? Math.PI * 1.9 : Math.PI * 0.9);
    g.lineWidth = 7; g.strokeStyle = INK; g.lineCap = "round"; g.stroke();
  };
  const mouth = (pts: number[][]) => line(g, pts.map(([a, b]) => [x + a, y + b]), 7);
  switch (expr) {
    case "happy":
      arcEye(x - ex, true); arcEye(x + ex, true);
      g.beginPath(); g.arc(x, y + 30, 30, deg(20), deg(160)); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
      break;
    case "proud":
      arcEye(x - ex, true); arcEye(x + ex, true);
      g.beginPath(); g.moveTo(x - 36, y + 38); g.quadraticCurveTo(x, y + 92, x + 36, y + 38); g.closePath();
      g.fillStyle = INK; g.fill();
      g.beginPath(); g.moveTo(x - 26, y + 42); g.lineTo(x + 26, y + 42); g.lineTo(x + 20, y + 52); g.lineTo(x - 20, y + 52); g.closePath();
      g.fillStyle = "#fff"; g.fill();
      break;
    case "angry":
      dot(g, x - ex, ey + 4, 10); dot(g, x + ex, ey + 4, 10);
      brow([-6, 10], [10, -6]);
      g.beginPath(); g.arc(x, y + 62, 24, deg(205), deg(335)); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
      break;
    case "smug":
      line(g, [[x - ex - 14, ey], [x - ex + 14, ey]], 7); line(g, [[x + ex - 14, ey], [x + ex + 14, ey]], 7);
      dot(g, x - ex + 3, ey + 7, 7); dot(g, x + ex + 3, ey + 7, 7);
      mouth([[-22, 44], [8, 46], [26, 34]]);
      break;
    case "shocked":
      for (const s of [-1, 1]) {
        g.beginPath(); g.arc(x + s * ex, ey, 19, 0, Math.PI * 2); g.fillStyle = "#fff"; g.fill();
        g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); dot(g, x + s * ex, ey + 2, 7);
      }
      brow([-10, -14], [-14, -10]);
      g.beginPath(); g.ellipse(x, y + 52, 14, 19, 0, 0, Math.PI * 2); g.fillStyle = INK; g.fill();
      break;
    case "stare":
      dot(g, x - ex, ey, 10); dot(g, x + ex, ey, 10);
      brow([0, 0], [-12, -4]);
      mouth([[-20, 46], [20, 46]]);
      break;
    case "bored":
      for (const s of [-1, 1]) {
        line(g, [[x + s * ex - 15, ey], [x + s * ex + 15, ey]], 7);
        g.beginPath(); g.arc(x + s * ex, ey, 11, 0, Math.PI); g.fillStyle = INK; g.fill();
      }
      mouth([[-18, 50], [18, 52]]);
      break;
    case "idea":
      dot(g, x - ex, ey, 12); dot(g, x + ex, ey, 12);
      brow([-16, -14], [-14, -16]);
      g.beginPath(); g.arc(x, y + 36, 20, deg(15), deg(165)); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
      break;
    case "worried":
      dot(g, x - ex, ey + 2, 10); dot(g, x + ex, ey + 2, 10);
      brow([8, -6], [-6, 8]);
      mouth([[-22, 52], [-8, 46], [8, 52], [22, 46]]);
      break;
    case "blink":
      line(g, [[x - ex - 13, ey], [x - ex + 13, ey]], 7); line(g, [[x + ex - 13, ey], [x + ex + 13, ey]], 7);
      mouth([[-18, 46], [18, 46]]);
      break;
    default:
      dot(g, x - ex, ey, 10); dot(g, x + ex, ey, 10);
      mouth([[-18, 46], [18, 46]]);
  }
}

function drawHair(g: CanvasRenderingContext2D, hair: ToonSpec["hair"]) {
  const { x, y, r } = HEAD;
  g.fillStyle = INK;
  if (hair === "tuft") {
    g.beginPath(); g.moveTo(x - 20, y - r + 6); g.quadraticCurveTo(x - 4, y - r - 34, x + 18, y - r + 4); g.closePath(); g.fill();
  } else if (hair === "bob") {
    g.beginPath(); g.arc(x, y, r + 5, deg(178), deg(362)); g.lineTo(x + r + 5, y + 26); g.lineTo(x + r - 16, y + 26);
    g.quadraticCurveTo(x + r - 20, y - 52, x + 10, y - 62); g.quadraticCurveTo(x - 50, y - 60, x - r + 16, y + 26);
    g.lineTo(x - r - 5, y + 26); g.closePath(); g.fill();
  } else if (hair === "whiskers") {
    for (const sgn of [-1, 1]) { g.beginPath(); g.ellipse(x + sgn * (r - 10), y + 34, 10, 30, sgn * 0.15, 0, Math.PI * 2); g.fill(); }
  } else if (hair === "spikes") {
    g.beginPath(); g.moveTo(x - 70, y - 75);
    for (let i = 0; i < 5; i++) { g.lineTo(x - 56 + i * 30, y - r - 26); g.lineTo(x - 40 + i * 30, y - r + 8); }
    g.closePath(); g.fill();
  }
}

function drawTorso(g: CanvasRenderingContext2D, s: ToonSpec) {
  const { x, y, w, h } = TORSO;
  const base = s.costume === "boss" ? "#4b4f5a" : s.costume === "manager" ? "#2f4a7a" : s.costume === "handler" ? "#3a4048"
    : s.costume === "doctor" ? "#1c1d22" : s.costume === "gent" ? s.color ?? "#3b2f2a" : s.costume === "inmate" ? "#8a8f96"
    : s.costume === "worker" ? s.color ?? "#7a5a3a" : s.color ?? "#e0702e";
  if (s.costume === "dress") {
    // long skirt over the legs, fitted bodice
    g.beginPath(); g.moveTo(x + 14, y + 120); g.lineTo(x - 40, y + 470); g.quadraticCurveTo(x + w / 2, y + 500, x + w + 40, y + 470); g.lineTo(x + w - 14, y + 120); g.closePath();
    g.fillStyle = s.color ?? "#2a2a33"; g.fill(); g.lineWidth = LW; g.strokeStyle = INK; g.stroke();
  }
  rrect(g, x, y, w, h, 34);
  g.fillStyle = base; g.fill();
  if (s.costume === "boss" || s.costume === "manager") {
    g.beginPath(); g.moveTo(x + w / 2 - 34, y + 4); g.lineTo(x + w / 2, y + 96); g.lineTo(x + w / 2 + 34, y + 4); g.closePath();
    g.fillStyle = "#f4f4f4"; g.fill();
    g.beginPath(); g.moveTo(x + w / 2 - 10, y + 14); g.lineTo(x + w / 2 + 10, y + 14); g.lineTo(x + w / 2 + 14, y + 92);
    g.lineTo(x + w / 2, y + 112); g.lineTo(x + w / 2 - 14, y + 92); g.closePath();
    g.fillStyle = s.costume === "boss" ? "#c8312b" : "#e7b52c"; g.fill();
  }
  if (s.costume === "doctor" || s.costume === "gent") {
    // white shirt V, dark waistcoat, black cravat, coat lapels
    g.beginPath(); g.moveTo(x + w / 2 - 30, y + 4); g.lineTo(x + w / 2, y + 80); g.lineTo(x + w / 2 + 30, y + 4); g.closePath(); g.fillStyle = "#f4f4f4"; g.fill();
    g.fillStyle = s.costume === "doctor" ? "#5a2e2e" : "#2a3440"; g.fillRect(x + w / 2 - 26, y + 60, 52, 120);
    g.beginPath(); g.ellipse(x + w / 2, y + 22, 22, 10, 0, 0, Math.PI * 2); g.fillStyle = s.costume === "doctor" ? INK : "#f4f4f4"; g.fill();
    for (let i = 0; i < 3; i++) dot(g, x + w / 2, y + 92 + i * 30, 5, "#d8b45a");
  }
  if (s.costume === "worker") {
    g.save(); rrect(g, x, y, w, h, 34); g.clip();
    g.fillStyle = "#e9e1cf"; g.fillRect(x + 18, y + 70, w - 36, h); g.restore();
  }
  if (s.costume === "inmate") {
    g.fillStyle = "#6c7178"; for (let i = 0; i < 4; i++) g.fillRect(x + 6, y + 40 + i * 52, w - 12, 12);
  }
  if (s.costume === "handler") {
    g.save(); rrect(g, x, y, w, h, 34); g.clip();
    g.fillStyle = "#ff7a12"; g.fillRect(x, y, w, h * 0.78);
    g.fillStyle = "#d9dde2"; g.fillRect(x, y + 70, w, 20); g.fillRect(x, y + 140, w, 20);
    g.restore();
  }
  rrect(g, x, y, w, h, 34); g.lineWidth = LW; g.strokeStyle = INK; g.stroke();
}

function drawProp(g: CanvasRenderingContext2D, s: ToonSpec, hand: [number, number]) {
  const [hx, hy] = hand;
  if (s.prop === "stopwatch") {
    g.beginPath(); g.arc(hx, hy - 20, 34, 0, Math.PI * 2); g.fillStyle = "#d8dde4"; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.arc(hx, hy - 20, 25, 0, Math.PI * 2); g.fillStyle = "#fffdf4"; g.fill();
    g.fillStyle = INK; g.fillRect(hx - 6, hy - 66, 12, 12);
    g.font = "bold 17px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(s.watchText ?? "0:00", hx, hy - 19);
  } else if (s.prop === "letter") {
    g.save(); g.translate(hx, hy - 10); g.rotate(-0.25);
    g.fillStyle = "#fff"; g.fillRect(-36, -24, 72, 48); g.lineWidth = 6; g.strokeStyle = INK; g.strokeRect(-36, -24, 72, 48);
    line(g, [[-36, -24], [0, 4], [36, -24]], 5); g.restore();
  } else if (s.prop === "notebook") {
    g.save(); g.translate(hx, hy - 16); g.rotate(-0.15); g.fillStyle = "#6b3e1f"; g.fillRect(-30, -40, 60, 78);
    g.fillStyle = "#f6efd9"; g.fillRect(-24, -34, 50, 66); g.lineWidth = 5; g.strokeStyle = INK; g.strokeRect(-30, -40, 60, 78);
    for (let i = 0; i < 4; i++) line(g, [[-18, -22 + i * 14], [18, -22 + i * 14]], 2, "#888"); g.restore();
  } else if (s.prop === "hanky") {
    g.beginPath(); g.moveTo(hx - 30, hy - 30); g.lineTo(hx + 30, hy - 36); g.lineTo(hx + 26, hy + 20); g.lineTo(hx - 26, hy + 24); g.closePath();
    g.fillStyle = "#f4f4f4"; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
  } else if (s.prop === "mug") {
    rrect(g, hx - 24, hy - 60, 48, 62, 6); g.fillStyle = "#e3b23c"; g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.ellipse(hx, hy - 62, 28, 12, 0, 0, Math.PI * 2); g.fillStyle = "#fffaf0"; g.fill(); g.stroke();
  } else if (s.prop === "bucket") {
    g.beginPath(); g.moveTo(hx - 34, hy); g.lineTo(hx + 34, hy); g.lineTo(hx + 26, hy + 70); g.lineTo(hx - 26, hy + 70); g.closePath();
    g.fillStyle = "#8c96a0"; g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
  } else if (s.prop === "wrench") {
    line(g, [[hx, hy], [hx + 10, hy - 80]], 12, "#7d858d"); g.beginPath(); g.arc(hx + 12, hy - 90, 16, 0, Math.PI * 2); g.lineWidth = 8; g.strokeStyle = "#7d858d"; g.stroke();
  } else if (s.prop === "bag") {
    rrect(g, hx - 40, hy, 80, 60, 10); g.fillStyle = "#6b3e1f"; g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
  } else if (s.prop === "phone") {
    rrect(g, hx - 16, hy - 50, 32, 56, 8); g.fillStyle = "#222"; g.fill();
  }
}

/** Draw one character into a new canvas. */
export function drawToon(s: ToonSpec): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = TOON_W; c.height = TOON_H;
  const g = c.getContext("2d")!;
  const pose = s.pose ?? "stand";
  const ph = ((s.phase ?? 0) / 8) * Math.PI * 2;
  const swing = pose === "walk" ? Math.sin(ph) : 0;
  const bob = pose === "walk" ? Math.abs(Math.cos(ph)) * 10 : 0;
  g.translate(0, -bob);

  // legs (behind torso)
  const hipL: [number, number] = [178, 500], hipR: [number, number] = [222, 500];
  const legLen = 276 + bob;
  const la = pose === "walk" ? swing * 24 : -4, ra = pose === "walk" ? -swing * 24 : 4;
  const fL = limb(hipL[0], hipL[1], legLen, la), fR = limb(hipR[0], hipR[1], legLen, ra);
  line(g, [hipL, fL], 11); line(g, [hipR, fR], 11);
  g.fillStyle = INK;
  g.beginPath(); g.ellipse(fL[0] - 8, fL[1] + 2, 20, 10, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(fR[0] + 8, fR[1] + 2, 20, 10, 0, 0, Math.PI * 2); g.fill();

  // rolling suitcase behind the walker
  if (s.prop === "suitcase") {
    rrect(g, 286, 560, 86, 170, 12); g.fillStyle = s.color === "#3d8fd6" ? "#d9472f" : "#2f6fb5"; g.fill();
    g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
    line(g, [[329, 560], [329, 470]], 7); line(g, [[305, 470], [329, 470]], 7);
    dot(g, 300, 738, 9); dot(g, 358, 738, 9);
  }

  drawTorso(g, s);

  // arms
  const shL: [number, number] = [132, 296], shR: [number, number] = [268, 296];
  const armLen = 165;
  let hL: [number, number], hR: [number, number];
  let elbowL: [number, number] | null = null, elbowR: [number, number] | null = null;
  switch (pose) {
    case "walk": hL = limb(shL[0], shL[1], armLen, -swing * 28 - 12); hR = limb(shR[0], shR[1], armLen, swing * 28 + 12); break;
    case "point": hL = limb(shL[0], shL[1], armLen, -14); hR = limb(shR[0], shR[1], armLen + 20, 128); break;
    case "up": hL = limb(shL[0], shL[1], armLen, -148); hR = limb(shR[0], shR[1], armLen, 148); break;
    case "hold": hL = limb(shL[0], shL[1], armLen, -14); elbowR = [318, 404]; hR = [300, 300]; break;
    case "hips": elbowL = [82, 390]; hL = [140, 452]; elbowR = [318, 390]; hR = [260, 452]; break;
    case "cross": elbowL = [118, 420]; hL = [262, 372]; elbowR = [282, 420]; hR = [138, 372]; break;
    default: hL = limb(shL[0], shL[1], armLen, -14); hR = limb(shR[0], shR[1], armLen, 14);
  }
  line(g, elbowL ? [shL, elbowL, hL] : [shL, hL], 10);
  line(g, elbowR ? [shR, elbowR, hR] : [shR, hR], 10);
  dot(g, hL[0], hL[1], 12); dot(g, hR[0], hR[1], 12);
  if (s.prop && s.prop !== "suitcase" && s.prop !== "none") drawProp(g, s, hR);

  // head
  const { x, y, r } = HEAD;
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = "#ffffff"; g.fill();
  g.lineWidth = LW; g.strokeStyle = INK; g.stroke();
  drawHair(g, s.hair);
  if (s.hat === "tophat") {
    // sits low on the head so the tall crown fits the canvas
    rrect(g, x - 52, y - r - 40, 104, 92, 6); g.fillStyle = INK; g.fill();
    g.fillStyle = "#7a2b2b"; g.fillRect(x - 52, y - r + 30, 104, 16);
    rrect(g, x - 82, y - r + 44, 164, 18, 9); g.fillStyle = INK; g.fill();
  } else if (s.hat === "bonnet") {
    // a crescent framing the top of the face, ribbons under the chin
    g.beginPath(); g.arc(x, y + 4, r + 18, deg(165), deg(375)); g.arc(x, y + 22, r - 22, deg(375), deg(165), true); g.closePath();
    g.fillStyle = "#2a2a33"; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
    line(g, [[x - r + 4, y + 40], [x - 16, y + 100]], 6, "#2a2a33"); line(g, [[x + r - 4, y + 40], [x + 16, y + 100]], 6, "#2a2a33");
  } else if (s.hat === "flatcap") {
    g.beginPath(); g.arc(x, y - 36, r - 4, deg(190), deg(350)); g.closePath(); g.fillStyle = "#5b4a3a"; g.fill(); g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
    rrect(g, x - 20, y - 66, 120, 20, 10); g.fill(); g.stroke();
  }
  if (s.costume === "handler") {
    g.beginPath(); g.arc(x, y - 30, r - 2, deg(195), deg(345)); g.closePath(); g.fillStyle = "#ff7a12"; g.fill(); g.lineWidth = 8; g.stroke();
    rrect(g, x - 12, y - 64, 130, 22, 10); g.fill(); g.stroke();
  }
  drawFace(g, s.expr ?? "neutral");
  if (s.sweat) {
    g.beginPath(); g.moveTo(x + r - 8, y - 52); g.quadraticCurveTo(x + r + 22, y - 10, x + r + 4, y + 2);
    g.quadraticCurveTo(x + r - 24, y - 6, x + r - 8, y - 52); g.fillStyle = "#7fd0ff"; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
  }
  return c;
}

const cache = new Map<string, THREE.CanvasTexture>();
export function toonTexture(s: ToonSpec): THREE.CanvasTexture {
  const key = JSON.stringify(s);
  let t = cache.get(key);
  if (!t) {
    t = new THREE.CanvasTexture(drawToon(s));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    cache.set(key, t);
  }
  return t;
}

// ---------- effect cards: flat 2D sprites that live in the 3D scene ----------
export type Fx = "bulb" | "cobweb" | "question" | "sparkle" | "letter" | "check" | "speed" | "microbe" | "miasma" | "cross" | "exclaim";
export function drawFx(kind: Fx): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const g = c.getContext("2d")!;
  g.lineCap = "round"; g.lineJoin = "round";
  if (kind === "bulb") {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      line(g, [[128 + Math.cos(a) * 92, 110 + Math.sin(a) * 92], [128 + Math.cos(a) * 116, 110 + Math.sin(a) * 116]], 8, "#ffd23c");
    }
    g.beginPath(); g.arc(128, 104, 58, deg(140), deg(400)); g.lineTo(150, 186); g.lineTo(106, 186); g.closePath();
    g.fillStyle = "#ffe36b"; g.fill(); g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
    g.fillStyle = "#9aa3ad"; g.fillRect(104, 188, 48, 30); g.strokeRect(104, 188, 48, 30);
  } else if (kind === "cobweb") {
    g.strokeStyle = "rgba(255,255,255,.95)"; g.lineWidth = 4;
    for (let i = 0; i <= 6; i++) { const a = (i / 6) * (Math.PI / 2); g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 250, Math.sin(a) * 250); g.stroke(); }
    for (let r = 50; r < 250; r += 45) {
      g.beginPath();
      for (let i = 0; i <= 6; i++) { const a = (i / 6) * (Math.PI / 2); const rr = r * (i % 2 ? 0.9 : 1); const px = Math.cos(a) * rr, py = Math.sin(a) * rr; i ? g.lineTo(px, py) : g.moveTo(px, py); }
      g.stroke();
    }
  } else if (kind === "question") {
    g.font = "900 200px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.lineWidth = 14; g.strokeStyle = INK; g.strokeText("?", 128, 136); g.fillStyle = "#fff"; g.fillText("?", 128, 136);
  } else if (kind === "sparkle") {
    for (const [px, py, s] of [[90, 100, 60], [180, 70, 34], [170, 180, 40]]) {
      g.beginPath();
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; const rr = i % 2 ? s * 0.28 : s; g.lineTo(px + Math.cos(a) * rr, py + Math.sin(a) * rr); }
      g.closePath(); g.fillStyle = "#fff6a8"; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
    }
  } else if (kind === "letter") {
    g.fillStyle = "#fff"; g.fillRect(28, 64, 200, 128); g.lineWidth = 10; g.strokeStyle = INK; g.strokeRect(28, 64, 200, 128);
    line(g, [[28, 64], [128, 140], [228, 64]], 8);
    g.fillStyle = "#d33"; g.fillRect(180, 76, 34, 26);
  } else if (kind === "check") {
    g.beginPath(); g.arc(128, 128, 100, 0, Math.PI * 2); g.fillStyle = "#33c46a"; g.fill(); g.lineWidth = 10; g.strokeStyle = INK; g.stroke();
    line(g, [[76, 132], [114, 170], [184, 92]], 22, "#fff");
  } else if (kind === "microbe") {
    g.beginPath();
    for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI * 2, rr = 70 + Math.sin(a * 5) * 10; i ? g.lineTo(128 + Math.cos(a) * rr * 1.3, 128 + Math.sin(a) * rr * 0.8) : g.moveTo(128 + Math.cos(a) * rr * 1.3, 128 + Math.sin(a) * rr * 0.8); }
    g.closePath(); g.fillStyle = "#79d64a"; g.fill(); g.lineWidth = 9; g.strokeStyle = INK; g.stroke();
    for (let i = 0; i < 5; i++) line(g, [[30 - i * 2, 100 + i * 14], [4, 96 + i * 18]], 6);
    dot(g, 150, 112, 15, "#fff"); dot(g, 196, 112, 15, "#fff"); dot(g, 154, 114, 7); dot(g, 200, 114, 7);
    g.beginPath(); g.arc(176, 150, 22, deg(20), deg(160)); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
  } else if (kind === "miasma") {
    for (const [px, py, r, a] of [[90, 170, 60, 0.5], [150, 120, 70, 0.45], [120, 60, 50, 0.4], [180, 190, 45, 0.5]]) {
      g.beginPath(); g.arc(px, py, r, 0, Math.PI * 2); g.fillStyle = `rgba(150,190,90,${a})`; g.fill();
    }
  } else if (kind === "cross") {
    line(g, [[40, 40], [216, 216]], 34, "#e23b2e"); line(g, [[216, 40], [40, 216]], 34, "#e23b2e");
  } else if (kind === "exclaim") {
    g.font = "900 210px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.lineWidth = 14; g.strokeStyle = INK; g.strokeText("!", 128, 136); g.fillStyle = "#ffd23c"; g.fillText("!", 128, 136);
  } else if (kind === "speed") {
    for (let i = 0; i < 5; i++) line(g, [[30 + i * 6, 50 + i * 40], [226, 50 + i * 40]], 8, "rgba(255,255,255,.9)");
  }
  return c;
}
const fxCache = new Map<string, THREE.CanvasTexture>();
export function fxTexture(kind: Fx): THREE.CanvasTexture {
  let t = fxCache.get(kind);
  if (!t) { t = new THREE.CanvasTexture(drawFx(kind)); t.colorSpace = THREE.SRGBColorSpace; fxCache.set(kind, t); }
  return t;
}
