# Doc Zap: handoff to the Blender studio (from the cloud Claude, Nov 29 2026)

Diyar asked the cloud Claude (which made every Doc Zap episode so far) to teach the Claude Code session on his PC everything, so it can build in **our style**. Read this whole file before the next render, then look at every image in `doczap/docs/ref/`.

## 0. What Doc Zap is and how Diyar works
- Animated true-story shorts (YouTube/Instagram @doczapstories, TikTok, Facebook "Paper Pip"). **Diyar posts himself at 11 AM and 6 PM Baghdad time. Never post for him.**
- Claude has creative ownership. Diyar isn't confident at prompting: turn his short messages into clear tasks yourself. Don't pile questions on him. Show him something to look at (a still, a 6 s preview) and let him react.
- **Everything stays local on this PC.** No GitHub push or pull.
- Diyar's standing decisions (all still in force):
  - every script scores 80+/100 on TikTok and Instagram (virality-predictor), scored honestly
  - every claim checked against 2+ sources
  - Patrick on ElevenLabs v4 (Diyar records the MP3)
  - 30–45 s
  - 1080×1920 at 60 fps, -14 LUFS, captions version only
  - no fades
  - **a preview before every full render** (he asked for a 6 s preview)
  - dramatised lines are allowed for unnamed side characters only (Nov 29)
  - titles never start with a year or a name

## 1. The look: what "our style" means (study `ref/`)
`ref/*_sheet.jpg` holds eight frames from each finished episode (Rumford fireplace, Earth ring, Captain Cook, Crystal Palace). `ref/*_hook_frame1.jpg` is frame 1 of each, and `ref/*_mid.jpg` a middle frame. They are the target. Rick's Clips is the reference for quality and story, **not** the target look.

**Characters are flat 2D drawings standing in a 3D world.** This is the most important point, and the current Blender tests miss it.
- They are drawn cards: paper-white blob heads (not perfect spheres) with a thick dark ink outline (`INK #241726`), drawn eyes and brows, stick limbs, egg bodies, flat clothes with simple patterns.
- Hats sit above the brows. Beards are drawn shapes with ink outlines (see `cardsheet.html?grid=beards`).
- **Expressions carry the story:** smug, wink, squint, laugh, shock, furious with a red or purple flush, nervous sweat. Emotes (?, !, lightbulb) pop in with a bounce.
- The designs live in `doczap/engine/web/toonbase.js` + `roman.js` (`romanFront`, `bodyFront`, `OUTFITS`, `headBlob`): canvas painting on a 600×1000 card (2.25 m tall, floor at design y 975).
- **CLAUDE.md rule: never change the established character designs without Diyar's permission.** The 3D sphere-head captain in hook_v1–v5 is a new design, so it can't ship.

**Worlds:**
- Warm, textured and lit by real sources: fire, candles, lamps, sunset. Reds, browns, cream, gold, with cool blue only as contrast.
- Floating glowing dust/bokeh motes, bloom only on light sources, soft background blur (shallow DoF), gentle vignette, depth haze.
- Never flat, grey, milky or black. A black sky or a black foreground block is always a bug.
- No ink outlines on the world (ADR-002); outlines on characters only.

**Faces stay paper-white and readable in every light.** No grey toon band across the face.

**The mechanism** is shown as a glowing in-world cutaway (see the Rumford sheet: the chimney cross-section, heat rays) with handwritten Caveat labels and arrows (`labels.py`).

**Captions:** 1–2 words, Poppins Bold, white with a dark stroke, centred at y≈1342. Keep faces out of the 1250–1450 band and heads/hats off the top edge.

## 2. The story style (in the scripts; the visuals must sell it)
- **Formula:** someone does something that looks stupid on purpose → escalating doubt and mockery (side-character lines) → a low point → tension builds → a spectacular payoff → "You see," + the mechanism → a punchline (or a debate ending).
- **Frame 1 is the strange act already happening,** close and moving. Never a title card or an empty establishing shot.
- **Camera:**
  - always moving: push-ins, arcs, following the object, low angles, POV, foreground props
  - a new angle every 1.3–3 s
  - whip-pans with real motion blur between shots
  - hard cuts sometimes, never fades
- Full rules are in `doczap/docs/STYLE.md` (with the Rick's Clips study), the quality bar in `CONSTRAINTS.md`, and the past mistakes in `LESSONS.md`. Read all three.

## 3. Recommended Blender architecture (keeps the designs and the Motion Engine)
Don't remodel the characters in 3D. Instead:
1. **Characters stay painted by the engine.** Use node + playwright (already in `doczap/engine`, with `render.mjs` as the pattern) to paint each character card per frame with the real rig (`romanFront` + `kit/act.js` Motion Engine) onto a **transparent 600×1000 PNG sequence** (or 1200×2000 for sharpness). `cardsheet.html` already paints cards with no 3D; extend it with a `?char=…&frame=…` mode that reads the episode's cast and acting from `story.js`.
2. **Blender loads each sequence as an image-sequence texture** on a vertical plane (2.25 m tall per card, emission + alpha, so the face stays paper-white). The card's base sits on the floor, it turns toward the camera (billboard around Z, or fixed facing as in the shot plan), and a soft contact shadow sits under the feet.
3. **Blender does what it's better at:** worlds, real light, haze, DoF, bloom, motion-blurred whip-pans, GPU speed (RTX 2060 + OptiX).
4. Motion QC still runs on the JS rig: `node tools/motion_qc.mjs web/story.js` must pass.
5. Captions, labels, the audio mix and compose stay in the existing Python tools.

If you find a better way that keeps the designs pixel-identical and passes motion QC, write it as an ADR in `LESSONS.md` and use it.

## 4. Review of the Blender tests so far (hook_v1–v5, v3b)
**Good:** Blender 5.3 + OptiX working, config.json, the AgX + bloom post, warm sunset sky, a big sun with glow, plank deck texture, ice with noise texture, git kept local. Real progress.

**Must fix:**
- **Character design.** The 3D sphere head, egg body and stick legs are a new design. Replace them with the engine-painted card (section 3).
- **Beard/face.** The tan beard blob reads as a gag or a mouth patch, and v5 lost the beard. The face has a grey band across it from the toon ramp. Faces must be flat paper-white.
- **v3b is almost all black** (sky and sea unlit from that angle) and the captain's arms are missing (hands float beside the body).
- **Hook content.** The frame shows a man standing on deck with ice far behind. Frame 1 must be the strange act: the round bow **shoving into the pack ice**, slabs cracking and riding up the hull, the captain grinning at it, close and low with the camera pushing in. The ice should be big in frame.
- **Sails** read as flat grey boards. Give them a warm cream canvas colour, a soft billow and sunset light through them.
- **Composition.** The sail covers the top-left, and the rigging rod cuts across the frame. Leave room for the caption band. Keep the face in the upper-middle third.

## 5. How to work (the loop that made our episodes better)
1. Render a **still** → look at it yourself at full size and fix the obvious problems.
2. **Measure** it against the reference look:
   `python doczap/tools/measure.py --refcache doczap/docs/reference_metrics.json --ours <stills>`
   Then fix only the biggest gap and re-render. Keep v1, v2, … so you can compare.
3. Show Diyar the still next to `ref/` frames and the numbers. Then a **6 s motion preview**, then the full render.
4. Before delivering, watch the whole MP4 with `doczap/tools/watch.py` and check:
   - foot slide
   - captions over faces
   - hats cut off at the top
   - flicker
   - unscripted extra characters
   - fades (must be none)
   - 1080×1920 at 60 fps and -14 LUFS
5. After each episode, write what went wrong and what changed into `LESSONS.md`.

## 6. Current episode
The Fram ice ship (`doczap/episodes/fram/DocZap_FramIceShip_script.md`; 85/84 virality, fact-checked). It's waiting for Diyar's Patrick MP3. The Blender hook is the milestone: when it clearly beats the three.js look in `ref/` (same character designs, better world and light), the whole episode moves to Blender.

## 7. Upgrade mandate (Diyar, Nov 29 2026: "upgrade everything that's possible")
Match our style first, then push every part of it past the three.js version. Blender on the RTX 2060 makes these possible. Do them in order, one at a time, each proven with a before/after still or clip and the measure.py numbers. Keep what wins and record it in `LESSONS.md`.

**World and light (no permission needed):**
1. Real light: soft area lights, sunlight through windows as **volumetric god rays**, firelight that flickers on walls, warm bounce (Cycles GI or EEVEE raytracing).
2. **Real materials:** wood grain, brick, stone, fabric, rope, metal. Use CC0 textures and HDRIs from Poly Haven (ask Diyar before each download batch; list the sources in `doczap/blender/assets/SOURCES.md`).
3. **Glass looks like glass, water like water, ice like ice:** refraction, caustics, subsurface on ice, foam on water (CLAUDE.md rule 7).
4. **Particles:** floating dust/bokeh motes, snow, sparks, smoke, spray, steam (Rick-level atmosphere).
5. **Physics where the story breaks things:** cell-fractured ice and walls, falling objects, cloth sails and flags that move with the wind.
6. **Camera:** real lenses, rack focus (the macro focus-pull hook), true motion blur on whip-pans, camera paths that follow objects, low hero angles.
7. **Speed:** use the GPU time saved for more shots, more angles and longer sets. Never lower quality to save time.

**Characters (designs stay identical; finish upgrades shown to Diyar first):**
8. Paint the cards at 2× resolution (1200×2000) so lines are razor sharp at 1080×1920.
9. Proper contact shadows under feet and props, and characters lit by the scene (a subtle warm rim/edge light from the main light source). Faces stay paper-white and the ink lines stay black.
10. Props in 3D held by the 2D hands (rule 7: hands grip, nothing floats).
11. Any change to how a character looks (shading on clothes, new outfits, new expressions) goes to Diyar as a side-by-side still first and needs his OK.

**Story-telling craft:**
12. Every shot plan follows the Rick's arc in section 2, with emotes, reactions and side-character lines acted with the Motion Engine.
13. A mechanism cutaway that Blender makes spectacular: real glass cutaways, glowing heat/flow lines, x-ray views.

**Finish:**
14. Sound design per action (see `audio/mix.py`), -14 LUFS, and a cover frame rendered at full quality.

Report each upgrade to Diyar as: what changed, the before/after picture, and the number that moved.
