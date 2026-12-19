---
name: ricks-style-shorts
description: Make ~60 s vertical "why does this hidden thing work" story shorts in the Ricks Clips style (8-beat "You see," script, ~230 wpm narration, flat white-headed 2D characters in lit 3D sets, camera that never rests, one-word captions), rendered with three.js in Remotion plus a synthesised soundtrack. Use when asked for a short "like Ricks Clips", "in the You see style", or to script, animate or score one.
---

# Ricks-style story shorts (script → three.js/Remotion → sound)

This skill combines two sources:
- the **Ricks Clips style breakdown** (beat map, pacing, camera, grade and caption measurements: `references/style.md`), and
- the **Claude animated-shorts workflow** (word-timed story code, look-match loop, synthesised sound).

The working kit is in `kit/`. The proven example is **"Why Houston Made You Walk Farther"** (62 s, 1874 frames).

## Ground rules
- Borrow the structure, pacing, camera and grade. Never copy his scripts, characters or shots. Topics, scripts, characters, voice and caption look are always the user's own.
- Every fact in a script is real and sourced at the top of the script. Dialogue lines are dramatisation and get no factual claims. If the only source is thin, say so in the script notes and keep names vague (see the Houston caveat in `references/scripts.md`).
- No intro, outro or call to action. The first word is the story and the last word is an image that loops into the hook.
- Show nothing graphic for real tragedies: no bodies. Keep the tone deadpan and stay on the mechanism.

## Pipeline
1. **Topic.** A hidden mechanism with a sneaky human angle: someone outwits someone, or physics punishes a shortcut. Title it "Why/How/The [object] [twist]". It must be visual, with props that can carry the joke.
2. **Script: 220–245 words (~230 wpm, 55–65 s), the 8 beats:**
   1. Hook: one impossible claim, 10–16 words, no setup.
   2. "You see," plus the world and the problem (present tense, nameless roles, hard numbers).
   3. Failed tries, rule of three, escalating.
   4. "So one night / So one week," and the act.
   5. One doubter line of quoted dialogue.
   6. The mystery deepens, or the test.
   7. The second "You see," reveal at about 75 % of the runtime, explained through an everyday analogy.
   8. Concrete payoff image whose last clause repeats the hook, so the loop is seamless.

   Write facts and sources at the top. Count words with the snippet in `kit/tools/README.md`.
3. **Word timings.**
   - Before a voice exists: `python kit/tools/words.py fake script.txt words.json` (230 wpm placeholder).
   - After recording: `python kit/tools/words.py align script.txt voice.wav words.json` (faster-whisper; maps back onto the script's own words).

   Everything else keys off words.json, so a new take re-times the whole film.
4. **Shot plan: `src/shorts/<name>/story.tsx`.** Copy the airport folder. Each shot is anchored with `T.at("phrase")` and has a set, a render function (actors, props, fx) and camera keys `K(frame, pose(pos, look, fov, roll), {glide, cut, creep, linear})`.
   - A new framing about every 1.5 s. Eased glides of 12–44 frames link scenes; `cut: true` jumps to a new place (the motion blur hides the jump).
   - Every hold creeps in (`creep` .002–.01 per frame, more on punch words).
   - Hard cuts only for the confrontation beat: about 4 cuts in 5 s.
   - `linear: true` for tracking a walker. Lead them in 3/4, because side-on tracking is too narrow in 9:16.
   - Reactions land 0–3 frames before their word. Flash on the reveal word (`flashes`).
   - Lighting tells the time of day: hard sun outside, warm practicals inside, blue night for secret acts.
   - Prefer in-world props (boards, clocks, counters, signs) over graphics. Use a cross-section for hidden mechanisms.
5. **Sets: `sets.tsx`.** Each set lives at its own world origin (`SET_ORIGIN`); wrap its root group in that position. Use PBR standard materials, canvas-painted textures from `engine/paint.ts`, emissive light strips (bloom catches only values above 2.8), live text boards (`Board`, auto-fit) and `Clock`. Give interiors colour (a teal/orange split), because white rooms read flat and grey.
6. **Characters: `engine/toon.ts`.** Big round white heads, dot or line eyes, black stick limbs, ink-dot hands, a coloured torso that states the role. Costumes: traveler, boss, manager, handler; add more in `drawTorso`. There are 10 expressions plus blink, 7 poses, hand props, sweat drops and fx cards (bulb, cobweb, question, sparkle, check, speed, letter). They are unlit billboards that always face the camera. Check new art with the `ToonSheet` composition.
7. **Post: `engine/Render.tsx`.** Scene → bloom → motion-blur accumulation (3–10 sub-frames, only on camera moves, never during linear tracking) → ACES → grade. Grade targets: shadow floor ~35/255, highlights ~220/255, saturation ~0.33 measured, centre 15–20 % brighter than the edges. Tune with `look` props: lift, gain, saturation, vignette, warmth (war/prison stories lean warm).
8. **Captions: `engine/Overlay.tsx`.** One word at a time (short pairs together), lowercase with punctuation, heavy rounded sans (Nunito 900), white with a thick black stroke and a soft shadow, at 60 % height. Turn them off with `captions: false`.
9. **Sound: `kit/audio/`.** `cues_<name>.json` lists music sections, room-tone beds per location, one-shot SFX on phrases (whip on every cut, pops and sparkles on fx, a ding on wins, a flash shimmer on reveals) and loops (clock ticks, engines). Run:
   `python audio/mix.py --words .../words.json --cues audio/cues_<name>.json [--voice voice.wav] --out remotion/public/<name> --frames <N>`

   This writes mix.wav (48 kHz stereo, exact length, -14 LUFS), stems and cues.md. Music sits about 17 dB under the voice and is ducked from the voice envelope (or from words.json when no voice is given); SFX sit 6 dB under. Re-run it after any timing change.
10. **Check, then render.**
    - Stills: `CHROME=... GL=angle node scripts/stills.mjs out/x/ name:frame,... 0.5 [--no-blur]`, then `python scripts/sheet.py sheet.jpg out/x/*.jpg`.
    - Check each shot for: subject in frame, nothing huge and cut-off near the lens, readable boards, crowd not blocking the subject, faces not filling the frame unless it's a punch close-up.
    - Final: `npx remotion render src/index.ts AirportShort out/final.mp4 --codec h264 --crf 16` (add `--scale 1.3333` for 1440×2560). The composition picks up `public/<name>/mix.wav` automatically.

## Traps already hit
- A set without its origin group renders black, because the camera is looking at the other set's coordinates.
- Arm angles in `limb()` are measured from straight down toward +x. Left arms need negative angles or they fold into the torso.
- An eased camera outruns linearly walking actors. Use `linear: true` and lead the subject.
- Aim a moving-subject camera key at where the subject will be when the glide ends, not where it starts.
- Motion blur ghosts characters during tracking moves, because actors are positioned per frame. Blur is skipped automatically on linear keys.
- Letter piles and props near the lens become giant slabs. Keep anything within 2 m of the camera small, or drop it.
- Software WebGL (`--gl=swangle`, no GPU) renders about 10 s per frame. Use `angle` on a real GPU.
