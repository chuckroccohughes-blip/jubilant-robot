// 2D layers over the 3D render: one-word captions and reveal flashes.
// Captions (Ricks style): one word at a time (two for short pairs like "a pair"), lowercase as spoken,
// punctuation kept, heavy rounded sans, white with a thick black outline and soft drop shadow,
// centred just below the middle, clear of the platform's bottom bar and right-hand buttons.
import React from "react";
import { AbsoluteFill } from "remotion";
import { Timeline } from "./timing";

export type CaptionStyle = { fontSize: number; y: number; font: string; stroke: number };
export const DEFAULT_CAPTION: CaptionStyle = { fontSize: 104, y: 0.6, font: '"Nunito", "Arial Rounded MT Bold", "Arial Black", sans-serif', stroke: 16 };

const core = (w: string) => w.replace(/[^A-Za-z0-9']/g, "");

/** build caption chunks: [startFrame, endFrame, text] */
export function captionChunks(T: Timeline): [number, number, string][] {
  const out: [number, number, string][] = [];
  const W = T.words;
  for (let i = 0; i < W.length; i++) {
    let text = W[i].w;
    let j = i;
    if (core(W[i].w).length <= 2 && i + 1 < W.length && !/[.,!?…:;]$/.test(W[i].w)) { text += " " + W[i + 1].w; j = i + 1; }
    const next = W[j + 1];
    const start = Math.round(W[i].start * T.fps);
    const end = next ? Math.round(next.start * T.fps) : Math.round(W[j].end * T.fps) + 6;
    out.push([start, end, text.toLowerCase().replace(/"/g, "")]);
    i = j;
  }
  return out;
}

export const Captions: React.FC<{ frame: number; chunks: [number, number, string][]; style?: CaptionStyle }> = ({ frame, chunks, style = DEFAULT_CAPTION }) => {
  const c = chunks.find(([a, b]) => frame >= a && frame < b);
  if (!c) return null;
  const s = style;
  return (
    <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center" }}>
      <div style={{
        position: "absolute", top: `${s.y * 100}%`, transform: "translateY(-50%)",
        fontFamily: s.font, fontWeight: 900, fontSize: s.fontSize, color: "#fff", letterSpacing: 1,
        WebkitTextStroke: `${s.stroke}px #000`, paintOrder: "stroke fill",
        textShadow: "0 8px 14px rgba(0,0,0,.45)", whiteSpace: "nowrap", lineHeight: 1,
      }}>{c[2]}</div>
    </AbsoluteFill>
  );
};

/** brightness flash on reveal words: +35 points, decaying over ~8 frames */
export const Flash: React.FC<{ frame: number; at: number[] }> = ({ frame, at }) => {
  let o = 0;
  for (const a of at) { const d = frame - a; if (d >= 0 && d < 9) o = Math.max(o, 0.55 * Math.pow(0.68, d)); }
  return o > 0 ? <AbsoluteFill style={{ background: "#fff", opacity: o }} /> : null;
};
