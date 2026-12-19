// Everything is timed to words.json. Shots, camera keys, props and sound all ask the timeline
// "on which frame is this phrase spoken?" so a new voice take only means a new words.json.
export type Word = { w: string; start: number; end: number };

const norm = (s: string) => s.toLowerCase().replace(/[’]/g, "'").replace(/[^a-z0-9']/g, "");

export class Timeline {
  readonly words: Word[];
  readonly fps: number;
  private toks: string[];
  constructor(words: Word[], fps: number) {
    this.words = words;
    this.fps = fps;
    this.toks = words.map((w) => norm(w.w));
  }
  /** index of the first word of `phrase`. Add "#2" for the 2nd occurrence. Throws if missing. */
  idx(phrase: string): number {
    const [p, nth] = phrase.split("#");
    const want = p.split(/\s+/).map(norm).filter(Boolean);
    let seen = 0;
    for (let i = 0; i <= this.toks.length - want.length; i++) {
      if (want.every((t, k) => this.toks[i + k] === t)) {
        seen++;
        if (seen === (nth ? parseInt(nth, 10) : 1)) return i;
      }
    }
    throw new Error(`phrase not in words.json: "${phrase}"`);
  }
  /** frame where the phrase starts (rounded down). */
  at(phrase: string, offset = 0): number {
    return Math.floor(this.words[this.idx(phrase)].start * this.fps) + offset;
  }
  /** frame where the phrase's last word ends. */
  end(phrase: string, offset = 0): number {
    const [p] = phrase.split("#");
    const n = p.split(/\s+/).filter(Boolean).length;
    return Math.ceil(this.words[this.idx(phrase) + n - 1].end * this.fps) + offset;
  }
  /** index of the word being spoken at frame f (or the last one before it). */
  wordAt(f: number): number {
    const t = f / this.fps;
    let lo = 0;
    for (let i = 0; i < this.words.length; i++) if (this.words[i].start <= t) lo = i;
    return lo;
  }
  get lastFrame(): number {
    return Math.ceil(this.words[this.words.length - 1].end * this.fps) + 2;
  }
}

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const smoother = (x: number) => {
  const t = clamp01(x);
  return t * t * t * (t * (t * 6 - 15) + 10);
};
/** 0 before a, 1 after a+d, smootherstep between */
export const ramp = (f: number, a: number, d: number) => smoother((f - a) / Math.max(1, d));
/** ease-out burst like the reference: fast first frame, decays over d frames */
export const easeOut = (f: number, a: number, d: number) => {
  const t = clamp01((f - a) / Math.max(1, d));
  return 1 - Math.pow(1 - t, 3);
};
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export type V3 = [number, number, number];
export const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
