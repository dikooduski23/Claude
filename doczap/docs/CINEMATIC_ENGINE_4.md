# DOC ZAP: CINEMATIC ENGINE 4.0, LIVING WORLDS
Permanent production standard for every Doc Zap episode (Diyar, Dec 1 2026). Claude Code on Diyar's PC builds it in Blender, step by step. Read with CLAUDE.md, STYLE.md, ENGINE.md, BLENDER_HANDOFF.md and LESSONS.md; where this file is more specific, it wins.

## 0. First, finish the Fram episode
Before any Engine 4.0 work:
1. Fix the 3 remaining shots (seed/fingers, the mast through the captain's face, the weak last shot).
2. Recompose the final at 1080×1920 and save it.
Diyar posts it himself. Then start Engine 4.0 Phase 1.

## 1. Goal
Act as an elite Blender technical director, environment artist, cinematographer, character animator, lighting artist and documentary filmmaker. Turn the existing Doc Zap engine into a cinematic system whose output reaches **at least 90% of the perceived production quality of the Rick's Clips references** in `doczap/docs/ref/ricks/`:
- environments
- camera
- character animation
- light and colour
- effects
- storytelling

Use Unreal Engine 5-level environment fidelity as the artistic target, rendered in Blender. Learn from Rick's; never copy his characters, assets, scenes or compositions. Doc Zap keeps its own identity.

## 2. The identity that never changes
**Strictly 2D cartoon characters inside rich, realistic 3D worlds.**
- **Characters:** flat 2D drawings painted by our engine:
  - paper-white blob heads with a thick ink outline (#241726)
  - dot or oval eyes, very expressive brows, small mouths
  - thin black stick limbs, egg-shaped bodies
  - flat historical clothes, minimal cel shading
  Never sculpted 3D heads, Pixar-style figures, realistic skin, hair or muscles. Head and body proportions stay as approved unless Diyar says otherwise.
- **Worlds:** fully built 3D:
  - real geometry
  - PBR materials
  - motivated light and atmosphere
  - things that move
  Never static AI-generated backgrounds.

## 3. World-first environments
Build each episode's world as a connected 3D place before animating, so the camera can travel through it without exposing unfinished geometry.

For example, a ship has:
- the full hull and a planked deck
- masts, sails, rigging, ropes, pulleys and an anchor
- rails, stairs, a cabin and crew quarters
- windows, doors, barrels, crates and cargo
- an animated ocean, with distant ships or coast

Build a reusable library of worlds:
- historical cities, palaces, castles, villages, forests, mountains, canyons
- ships, harbours, oceans
- labs, workshops, mechanisms

Prefer properly licensed CC0 assets and textures (Poly Haven, ambientCG) over primitive cubes. **Ask Diyar before each download batch** and log the sources in `doczap/blender/assets/SOURCES.md`.

## 4. Materials (AAA look, cinematic finish)
PBR materials with:
- base colour, roughness, normal or bump maps, and metallic values
- displacement where it pays off
- ambient occlusion
- wear: scratches, dirt, cracks, moss, dust, stains, chipped paint, worn edges

Wood looks like wood, stone has joints, metal reacts to light, water reflects, fabric looks like fabric. Build depth with foreground, mid and background.

Avoid:
- empty rooms, featureless walls, flat terrain
- repeated identical objects, plastic surfaces, low-poly vegetation
- spotless historical places
- glowing ice blocks

## 5. Characters inside the world
Characters are articulated planar rigs or controlled camera-facing cards, placed **in the Blender scene**, never pasted over the render. They need:
- correct world position and scale, feet on the ground, contact shadows
- depth occlusion: a table hides the legs behind it
- hands attached to the ropes and tools they hold, feet locked on stairs
- scene light on them at about 45%: they warm up by a fire, but faces stay paper-white and outlines stay crisp
- no billboard spin, stretch, edge-on vanishing or wrong depth order

## 6. Movement engine (extend `web/kit/act.js`; never rebuild it per episode)
**Principles:**
- anticipation, follow-through, overlap, slow-in/slow-out
- weight, secondary action, strong poses
- squash and stretch only without breaking the design

**Reusable actions:**
- walk, run, jump, sit, stand, turn
- point, talk, laugh, think, read
- carry, pull a rope, push, climb
- stumble, fall, react to danger, interact

**Always on:**
- breathing, blinking, eye tracking, weight shifts
- background characters move on their own offsets, never in sync

IK for limbs. Motion QC (`tools/motion_qc.mjs`) must pass:
- no foot slide, floating, detached limbs or broken joints
- no hand-object gaps, clipping, teleports or frozen characters

Heavy objects show resistance and effort.

## 7. Faces
An expression library of at least 16:
- neutral, confident grin, smug, happy
- laughing, shocked, terrified, angry
- worried, confused, thinking, determined
- annoyed, suspicious, exhausted, triumphant

Swappable eyes, brows and mouths. Gaze and blinks are controlled. Expressions blend into each other and stay readable on a phone, even in wide shots.

## 8. Camera director (top priority)
The camera is alive from the first frame to the last: spline/Bézier paths, smooth speed curves, animated focus targets, foreground parallax, focus pulls, no collisions.

**Moves:**
- dolly, track, crane, orbit, aerial
- ground-level follow, over-the-shoulder, follow the object
- push-in and pull-back, close-up to wide

During explanations, keep a very subtle drift. Never random shake or spin.

**Transitions (Doc Zap rule):** make the film feel like one journey, using motivated moves:
- through doors and windows, over rooftops
- behind foreground objects, following a character or a falling object
- through clouds, smoke or darkness, underwater and back up
- into a mechanism, or diving into a map

Hide location switches behind natural occlusion, matching direction, speed, lens, exposure and motion blur. **Keep the Doc Zap pacing:**
- a new angle or a new visual idea every 1.5–3 s
- whip-pans with motion blur, and sharp hard cuts on story beats
- never fades, dissolves, black frames or slideshow cuts
- never waste seconds flying through empty space

## 9. Cinematography
Pick each angle for its story purpose:
- low for power, high for vulnerability, extreme wide for scale
- close-ups for emotion, macro for mechanisms, aerial for geography

Lenses: about 20–28 mm for scale, 35–50 mm for characters, 70–85 mm for emotion and key objects (starting points, not rules). Compose every frame for vertical 9:16:
- faces in the upper-middle
- nothing important in the caption band (y 1250–1450)
- no heads or hats touching the top edge

## 10. Light
Reusable presets:
- sunrise, golden hour, daylight, blue hour, storm, moonlight
- candlelit and firelit interiors, palace interiors
- forest, underwater, mechanism close-up

**Use:**
- GI or bounce, contact shadows, a sun lamp, HDRI where useful
- volumetric god rays, atmosphere, reflections
- warm/cool separation, a subtle rim, natural exposure, soft highlight roll-off

Every light has a source: sun, moon, candle, lantern, fire, window. Nights stay readable; sunsets are warm with cool shadows. Target brightness L* of about 50–55.

## 11. Post and colour
**Compositor:**
- bloom only on true light sources
- haze and fog, motion blur, depth of field
- a subtle vignette, filmic contrast

Never make everything glow. Never use bloom to hide weak geometry. No heavy flares or chromatic aberration, no oversaturation.

**Colour:**
- AgX or the best view transform for this Blender version
- per-location grading presets
- warm highlights and cool shadows, detailed blacks, no clipping
- **faces stay paper-white** (no yellowing), no neon, no grey worlds
- never orange-and-teal by default

## 12. Living world and physics
Animate what belongs in the scene:
- trees, grass, clouds, waves, currents, foam and splashes
- rain, snow, wind, dust, smoke, fire, sparks
- flags, curtains, sails, ropes, lanterns, doors, machines, background crowds

Respect gravity, wind and weight:
- ships ride the waves
- ropes pull tight
- dust kicks up under feet and impacts

Use deterministic procedural motion or cached simulations. Movement never steals focus from the story.

## 13. Explaining visually
Reusable tools:
- animated 3D maps, cross-sections, exploded views
- transparent reveals, force arrows, before/after
- scale comparisons, reconstructions

All of them sit inside the camera journey, never as static slides. The viewer understands the mechanism with the sound off. Facts stay verified: never invent history for looks.

## 14. Retention
Every second has a purpose. The first 0–2 s show the strange act or object, close and moving; no slow intros or empty flyovers.

Keep adding:
- new information, reactions, action, escalation
- discoveries, a changed perspective, a mechanism, a surprise

Characters act the story out. Reveals land on the exact narration word. The ending is memorable and loops back to the first frame.

## 15. Sound
A reusable mix (`audio/mix`):
- footsteps, cloth, creaking wood, ropes, wind, rain
- water and waves, fire, machines, crowds, doors, impacts, echo

Sound follows the actions and the camera (inside vs outside). Use silence just before reveals. The narration is always clear and dominant. The final mix is -14 LUFS.

## 16. Architecture and usage
1. **Audit first.** Keep everything that works; take a local git checkpoint before big changes.
2. **Build permanent modules:**
   - worlds, assets, materials
   - 2D rigs, faces, motion, interactions
   - camera director, transitions
   - light presets, effects, water and weather
   - explainers, grading, post, sound
   - rendering, automatic QC
3. **Keep episode content separate from the core engine.** Document it in ENGINE.md, BLENDER_HANDOFF.md and LESSONS.md.
4. **Save Diyar's Claude usage:**
   - reuse tested modules; never regenerate working code
   - review images as contact sheets, not one by one
   - render in the background (rendering is free)
5. **Never post. Never push to GitHub.** Commit locally.

## 17. Rendering on this PC (RTX 2060, 6 GB VRAM)
1. Check the real hardware and Blender version first.
2. Choose EEVEE or Cycles per shot.
3. **Use:**
   - GPU (OptiX), adaptive sampling, denoising
   - instancing, LOD, texture size limits
   - cached sims, efficient volumetrics, render checkpoints
4. **Watch VRAM:** no 8K textures; instance everything repeated.
5. **Output:** 1080×1920, 9:16, 60 fps, good antialiasing, controlled motion blur, H.264.
6. **Low-res preview before every expensive render.** No blind maximum settings. If an effect is too heavy, use the closest convincing alternative and write down the limitation.

## 18. The 10-second benchmark (before the next full episode)
One original 10 s shot in a richly detailed historical harbour: wooden ships, textured buildings, an animated sea, ropes, barrels, docks, plants, atmospheric light and expressive Doc Zap characters.
- **0–2 s:** start extremely close on a meaningful object by the water (real materials, reflections, movement). The camera is already gliding.
- **2–4 s:** track along the harbour, passing close foreground objects for parallax, and reveal the scale.
- **4–7 s:** rise to a 2D Doc Zap character doing a clear physical action with a readable emotion, interacting with a 3D object (correct shadows and contact).
- **7–10 s:** glide past them through an architectural opening into a second rich location, keeping continuous motion and steady exposure, and end on a strong visual reveal.

A real rendered animation: check its playback, not four still scenes.

## 19. Acceptance
1. Compare the benchmark side by side with the Rick's references, frame by frame and in motion.
2. Score each category 0–10:
   - world 20%
   - camera and continuity 20%
   - 2D characters and animation 15%
   - light and atmosphere 15%
   - materials 10%
   - grade, bloom and effects 10%
   - storytelling and clarity 10%
3. **The target is a weighted score of 9/10 or more,** scored honestly. Code that runs is not a score.
4. Fix every weak category before asking Diyar. **Diyar gives the final approval.**

## 20. QC before any approval
Check rendered frames and motion for:
- character consistency, any accidental 3D look, wrong proportions
- billboard distortion, readable faces
- foot slide, floating, detached limbs, hand-object gaps
- clipping, camera collisions, speed jumps, sudden turns
- visible switches, unfinished sets, broken materials
- too much bloom, wrong light, overexposure, wrong depth order
- narration sync, clarity

Write a short report: works / weak / fix. Never call an upgrade done without rendering and looking at it.

## 21. ChatGPT
Only when it helps, through the Drive workspace (REQ/REP files):
- **written** suggestions and adjustments for characters and clothes
- visual critique
- hook and title ideas
- an occasional environment mood reference

Claude builds every character, outfit and asset itself. Concept art never overrides the approved 2D designs.

## 22. Order
| Phase | Step |
|---|---|
| 0 | Finish the Fram fixes |
| 1 | Audit and checkpoint |
| 2 | Worlds, assets and materials |
| 3 | Camera director and transitions |
| 4 | 2D rigs, faces and motion |
| 5 | Light, colour, bloom and atmosphere |
| 6 | Living world and physics |
| 7 | Render optimisation and QC |
| 8 | The 10 s benchmark |
| 9 | Compare with the references and fix |
| 10 | Diyar approves, then it's used for every episode |

Work incrementally. Don't rebuild everything at once. No full-episode render before the benchmark is approved. Update STATUS.md and commit locally after each phase, so work survives a usage limit or shutdown.

**Doc Zap is not a slideshow and not Pixar-style 3D. It is a cinematic animated documentary: genuine, expressive 2D cartoon characters living inside immersive, realistic 3D worlds.**
