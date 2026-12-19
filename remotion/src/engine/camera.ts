// Camera that never rests (Ricks breakdown): eased glides between keys, a creeping push-in on every
// hold, hard cuts only where a key says cut, and flip-sign impact kicks that decay over 7 frames.
import { V3, lerp, lerp3, smoother } from "./timing";

export type Pose = { pos: V3; look: V3; fov?: number; roll?: number };
export type CamKey = {
  f: number; // frame the key starts
  pose: Pose;
  glide?: number; // frames to travel from the previous pose (default 24). Ignored with cut.
  cut?: boolean; // jump straight here (save for the confrontation beat / place changes)
  creep?: number; // push-in per frame during the hold, fraction of distance (default .0025)
  linear?: boolean; // constant-speed glide (tracking a walker) instead of eased
};

const DEF_FOV = 40;

function creepPose(p: Pose, frames: number, rate: number): Pose {
  if (frames <= 0 || rate <= 0) return p;
  const k = Math.min(0.35, frames * rate); // never push more than 35 % of the way in
  return { ...p, pos: lerp3(p.pos, p.look, k) };
}

/** pose at (possibly fractional) frame f. Keys must be sorted by f. */
export function cameraAt(keys: CamKey[], f: number): Required<Pose> {
  let i = 0;
  while (i + 1 < keys.length && keys[i + 1].f <= f) i++;
  // walk forward computing the pose each key departs from
  let from: Pose = keys[0].pose;
  let out: Pose = keys[0].pose;
  for (let k = 0; k <= i; k++) {
    const key = keys[k];
    const glide = key.cut || k === 0 ? 0 : key.glide ?? 24;
    const until = k === i ? f : keys[k + 1].f; // evaluate this key up to f or the next key's start
    const local = until - key.f;
    let p: Pose;
    if (local < glide) {
      const t = key.linear ? local / glide : smoother(local / glide);
      p = {
        pos: lerp3(from.pos, key.pose.pos, t),
        look: lerp3(from.look, key.pose.look, t),
        fov: lerp(from.fov ?? DEF_FOV, key.pose.fov ?? DEF_FOV, t),
        roll: lerp(from.roll ?? 0, key.pose.roll ?? 0, t),
      };
    } else {
      p = creepPose(key.pose, local - glide, key.creep ?? 0.0025);
    }
    from = p;
    out = p;
  }
  return { pos: out.pos, look: out.look, fov: out.fov ?? DEF_FOV, roll: out.roll ?? 0 };
}

/** flip-sign shake: returns [dx, dy, droll] for impacts listed in kicks (frames). */
export function kickAt(kicks: number[], f: number, amp = 0.06): [number, number, number] {
  let dx = 0, dy = 0, dr = 0;
  for (const k of kicks) {
    const d = Math.floor(f) - k;
    if (d < 0 || d > 7) continue;
    const a = amp * Math.pow(0.62, d) * (d % 2 === 0 ? 1 : -1);
    dx += a; dy += a * 0.6; dr += a * 0.5;
  }
  return [dx, dy, dr];
}

/** true while a constant-speed tracking glide is running (subject moves with the camera: no blur) */
export function trackingAt(keys: CamKey[], f: number): boolean {
  let i = 0;
  while (i + 1 < keys.length && keys[i + 1].f <= f) i++;
  const k = keys[i];
  return !!k.linear && f - k.f < (k.glide ?? 24);
}

/** screen-space speed estimate (world units / frame) used to decide motion-blur samples */
export function camSpeed(keys: CamKey[], f: number): number {
  const a = cameraAt(keys, f - 0.5), b = cameraAt(keys, f + 0.5);
  const d = (u: V3, v: V3) => Math.hypot(u[0] - v[0], u[1] - v[1], u[2] - v[2]);
  // rotation matters as much as travel: measure look-point travel relative to distance
  const dist = Math.max(1, d(b.pos, b.look));
  return d(a.pos, b.pos) / dist + d(a.look, b.look) / dist;
}
