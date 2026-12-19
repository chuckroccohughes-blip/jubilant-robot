# Ricks-style shorts kit

Original vertical story shorts in the Ricks Clips format: an 8-beat "You see," script, flat
white-headed characters in lit 3D sets, a camera that never rests, one-word captions and a
synthesised soundtrack. It is all code; no AI video generator is involved.

| Folder | What it is |
|---|---|
| `scripts/SCRIPTS.md` | 3 original, fact-checked scripts (Houston baggage claim, Hanoi rat tails, Comet windows) with sources |
| `remotion/` | Remotion + three.js project; the airport short is built end to end |
| `remotion/src/engine/` | Reusable engine: word timeline, camera, toon characters, textures, render/grade loop, captions |
| `remotion/src/shorts/airport/` | The example: script, words.json, sets, shot plan |
| `remotion/scripts/` | `stills.mjs` (batch stills after one bundle) and `sheet.py` (contact sheets) |
| `audio/` | `synth.py` (SFX), `music.py` (original score), `mix.py` (ducked -14 LUFS mix), `cues_airport.json` |
| `tools/words.py` | Placeholder word timings, or real ones aligned from your voice recording |
| `SKILL.md` + `references/` | The Claude skill version of the whole workflow |

## Quick start
```bash
cd remotion && npm install
npx remotion studio src/index.ts                 # preview and scrub the airport short
```

1. Record the script (`src/shorts/airport/script.txt`) at about 230 wpm, saved as `voice.wav`.
2. Re-time everything to your voice:
   ```bash
   pip install faster-whisper scipy numpy
   python ../tools/words.py align src/shorts/airport/script.txt voice.wav src/shorts/airport/words.json
   ```
3. Remix the sound:
   ```bash
   python ../audio/mix.py --words src/shorts/airport/words.json --cues ../audio/cues_airport.json \
          --voice voice.wav --out public/airport
   ```
4. Render:
   ```bash
   npx remotion render src/index.ts AirportShort out/final.mp4 --codec h264 --crf 16
   ```

Without a voice, the included `public/airport/mix.wav` is a guide mix (music, SFX and room tone,
ducked where the words will be).

`remotion.config.ts` uses `angle` (your GPU). On a machine without a GPU, pass `--gl=swangle`,
which is slow (about 10 s per frame).

Props: `captions` (true/false), `motionBlur` (true/false), and `look` overrides
(`lift, gain, saturation, vignette, warmth, exposure, bloom`).
