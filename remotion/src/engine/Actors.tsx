// Cut-out characters and 2D effect cards placed in the 3D world. They always face the camera
// (cylindrical billboards, flagged with userData.billboard and turned by the render loop).
import React, { useMemo } from "react";
import * as THREE from "three";
import { Fx, ToonSpec, fxTexture, toonTexture } from "./toon";
import { V3 } from "./timing";

const plane = new THREE.PlaneGeometry(1, 1);
const blobGeo = new THREE.CircleGeometry(0.5, 24);
const blobMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.32, depthWrite: false });
// characters are unlit but pushed above 1.0 so they come out near-white after the tone map;
// the bloom threshold (2.8) sits just above, so they never glow.
const CARD_BRIGHT = 2.6;

const matCache = new Map<THREE.Texture, THREE.MeshBasicMaterial>();
function cardMat(t: THREE.Texture) {
  let m = matCache.get(t);
  if (!m) {
    m = new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide });
    m.color.setScalar(CARD_BRIGHT);
    matCache.set(t, m);
  }
  return m;
}

export type ActorProps = {
  spec: ToonSpec;
  pos: V3; // feet position
  height?: number; // metres (default 1.8)
  flip?: boolean; // mirror (walking left)
  blink?: { frame: number; seed: number }; // auto-blink every 0.5-2.3 s for 4 frames
  shadow?: boolean;
  tilt?: number; // lean in degrees
};

const BLINKABLE = new Set(["neutral", "stare", "angry", "worried", "idea", undefined]);

export const Actor: React.FC<ActorProps> = ({ spec, pos, height = 1.8, flip, blink, shadow = true, tilt = 0 }) => {
  let s = spec;
  if (blink && BLINKABLE.has(spec.expr)) {
    // deterministic blink schedule from the seed
    const period = 15 + ((blink.seed * 37) % 54); // 0.5–2.3 s at 30 fps
    if ((blink.frame + blink.seed * 11) % period < 4) s = { ...spec, expr: "blink" };
  }
  const tex = toonTexture(s);
  const w = height / 2;
  return (
    <group position={pos}>
      <group userData={{ billboard: true }}>
        <mesh geometry={plane} material={cardMat(tex)} position={[0, height / 2, 0]} scale={[flip ? -w : w, height, 1]} rotation={[0, 0, (tilt * Math.PI) / 180]} />
      </group>
      {shadow && <mesh geometry={blobGeo} material={blobMat} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} scale={[height * 0.42, height * 0.22, 1]} />}
    </group>
  );
};

/** a flat effect sprite (bulb, cobweb, sparkle, letter...). pop: 0..1 scale-in */
export const FxCard: React.FC<{ kind: Fx; pos: V3; size?: number; pop?: number; spin?: number; opacity?: number }> = ({ kind, pos, size = 0.6, pop = 1, spin = 0, opacity = 1 }) => {
  const mat = useMemo(() => {
    const m = cardMat(fxTexture(kind)).clone();
    return m;
  }, [kind]);
  mat.opacity = opacity;
  if (pop <= 0.001) return null;
  const k = pop < 1 ? 1 + Math.sin(pop * Math.PI) * 0.25 : 1; // overshoot pop
  return (
    <group position={pos} userData={{ billboard: true }}>
      <mesh geometry={plane} material={mat} scale={[size * pop * k, size * pop * k, 1]} rotation={[0, 0, spin]} />
    </group>
  );
};

/** walk position helper: from a to b between frames f0..f1 (linear, the camera supplies the energy) */
export function walk(f: number, f0: number, f1: number, a: V3, b: V3): { pos: V3; phase: number; moving: boolean } {
  const t = Math.min(1, Math.max(0, (f - f0) / Math.max(1, f1 - f0)));
  const moving = f > f0 && f < f1;
  return {
    pos: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
    phase: moving ? Math.floor(f / 2.5) % 8 : 0,
    moving,
  };
}
