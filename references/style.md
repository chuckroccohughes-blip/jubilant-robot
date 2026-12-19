# Ricks Clips style: the measured targets

Condensed from "Ricks Clips style breakdown". Spike was measured on every frame; Tree, Prisoner and
Astronaut on fewer frames. Use these numbers as targets, never as content to copy.

## Format
- 55–67 s vertical 9:16 at 30 fps, served up to 1080×1920. Voice from the first frame to the last, with no dead air.
- One warm, casual male narrator at 220–240 wpm (a word about every 0.26 s), almost no pauses.
  Dialogue gets a quick character voice, not a new actor.
- Music sits under the voice and never competes (estimated 15–20 dB under).

## Why it hooks
1. An impossible claim in the first 2 seconds.
2. The explanation held back to about 75 % of the runtime (second "You see," at 41.6/60 s, 47.4/67 s, 42.5/55 s).
3. Something new to look at every ~1.5 s.
4. The camera never rests: median frame-to-frame change 9–11/255, and fully static stretches last under 1 s.
5. One caption word at a time keeps the eyes centred.
6. Endings loop: the last line is an image that runs back into the first.
7. The real concept is never named (no jargon), so it feels discovered rather than taught.

## Script skeleton (all four studied scripts)
| Beat | Time (60 s) | Job |
|---|---|---|
| 1 Hook | 0–2 s | One impossible claim or action |
| 2 "You see," setup | 2–8 s | World + problem |
| 3 Failed tries | 8–18 s | Rule of three, escalation |
| 4 "So one night," | 12–24 s | The crazy act |
| 5 Doubter | 24–30 s | One quoted line |
| 6 Mystery / test | 30–45 s | Evidence something's off |
| 7 Second "You see," | ~75 % | The mechanism |
| 8 Payoff + loop | end | Vivid image, back to the hook |

Writing rules:
- Present tense, gossip voice ("he goes", "he just says").
- No names, only roles.
- Hard numbers.
- Transitions push time forward: So, But, And, Then one morning, By morning, From that day on.
- The answer is always clever and sneaky, never merely scientific.
- Variants: "But why?" can replace the first hinge, and "Well," the second.

## Picture
- Flat, unlit 2D characters inside realistically lit 3D sets. Characters have round white heads, dot or line eyes and simple brows, stick limbs and a coloured torso; the costume states the role. Emotion comes from cartoon marks (sweat drops, half-lids, glances). They are mostly posed, and the camera supplies the energy. They sit in 3D like cut-outs, so the camera can orbit them.
- Sets have a stylised game-engine look: clean PBR, soft GI, bloom on highlights, shallow DOF in close-ups.
  - Day exteriors: hard sun, crisp shadows, saturated blue sky. The top third is brighter than the bottom third.
  - Night and interiors: deep blue with warm practicals. In Spike, brightness drops from ~145 to 44–53 during "one night" and comes back for "by morning".
  - Motivated light shafts, a hard top light on key close-ups, and cross-section cutaways for hidden mechanisms.
- Tone (0–255):
  - Mean brightness 112–125, std. dev. 53–64.
  - 5th percentile 34–42, 95th percentile 211–227.
  - Under 3 % of pixels near black; highlights clip only in sky and bloom.
  - Centre 15–20 % brighter than the edges.
  - Saturation 0.32–0.35 with a teal/orange split. The grade follows the story: near-neutral by default, warm for war and prison stories.

## Camera and cuts
- Spike has 6 hard cuts in 60 s, 4 of them in the confrontation (27–32 s). Tree and Prisoner have 3–8.
- 19 fast camera-move transitions of 12–44 frames, with heavy motion blur and eased in and out.
- Near-still holds last about 0.8 s, just long enough for a punchline word.
- Vocabulary:
  - push-ins on emotional words
  - fly-throughs from one space to the next
  - over-the-shoulder and POV inserts
  - top-down or wide moves when a place or number is introduced
  - cross-section pans down through the ground
- Effects:
  - Motion blur is the main effect.
  - Brightness flashes (+35) mark reveals.
  - In-world props (counters, signs, debris) replace motion graphics.

## Captions
- One word at a time (two for short pairs), timed to the voice.
- Heavy rounded sans, white with a thick black outline and a soft drop shadow, lowercase as spoken, punctuation kept.
- Centred, just below the middle, clear of the platform's bottom bar and right-hand buttons. About 8–10 % of the frame width.
- No other graphics. Any text the story needs lives in the 3D set.
