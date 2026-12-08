# Doc Zap lessons log

Newest first. Each entry: what went wrong, what changed, what to do next time. Engine decisions are recorded as short ADRs (decision, why, trade-off).

## Blender studio: Fram hook rebuilt in our style (Nov 29 2026, Diyar's PC)
**What went wrong**
- hook_v1–v5 used a new 3D sphere-head captain, which broke the "never change the designs" rule (BLENDER_HANDOFF §4).
- A world-volume haze in EEVEE blacked out the whole frame: v3b, and the first style still too.
- AgX tone mapping greyed the painted card: face 173/255 measured.
- Big reared ice slabs swallowed the camera and hid the round bow, the very thing the hook is about.

**What changed** (style_v1 → v5, stills in `doczap/work/fram/`)
- Cards are painted by the real rig: `engine/web/cardpaint.html` + `engine/tools/paint_cards.mjs` (system Edge via Playwright, no browser download), 1200×2000 transparent PNGs.
- Blender stands them as emission + alpha planes (`blender/cards.py`).
- `cards.modern_world()` removes the world ink and turns the toon materials into lit PBR materials, keeping their colours and textures.
- `cards.frame_check()` checks the caption band and the top edge before every render.
- Fram set: broken ice floes (`slab`, `ice_mat` with subsurface), cloth sails that billow, a haze box instead of a world volume, no bowsprit in the hook.

### ADR-003: Blender view transform "Standard", cards unshaded (Nov 29 2026)
- **Decision:** render with the Standard view transform. Grade the world with its lights and materials, not a filmic curve. Cards are emission (1.0) + alpha with no shadow casting, plus a soft contact-shadow decal.
- **Why:** AgX put faces at 173/255; Standard gives 246/255, so faces stay paper-white (the ADR-002 rule) and the ink stays black.
- **Trade-off:** highlights clip sooner without a filmic shoulder, so keep the light energies moderate and let bloom handle the sun.

## Captain Cook's cabbage trick (Nov 26-27 2026)
**What went well**
- The story came from `idea-refine` and was fact-checked from Cook's own journal. A fresh-context doubt review caught six overstatements before voicing.
- The voice was generated with Diyar's ElevenLabs (Patrick, Eleven v4). The script had to be trimmed to 656 characters to fit his last credits; `creative_get_generations` gave a signed MP3 URL that curl could download once Diyar allowed it.
- The look was measured before rendering, v1 → v5:
  - brightness 26 → 40 (refs 48)
  - shadow 69 % → 54 % (refs 38 %)
  - saturation 61 % → 48 % (refs 42 %)
  - a* 8.5 (refs 8.7)
  - Warm wood-and-red sets closed the colour gap the Crystal Palace greens couldn't.
- The face-tint balance in dark interiors: a pure white tint pushed burnt highlights to 4.6 %; a warm `#ffeee0` card tint gives faces at L* 92-100 and burnt 1.7 %.

**What went wrong**
- A handwritten label ("the boss likes it") landed on the caption line in the scale cutaway. It was only caught by the whole-video watch, and cost an 80-frame re-render plus a second compose (about 25 min).
- The render ran at about 14 s per frame (about 4.5 h for 2,262 frames). Hiding off-screen sets made no real difference: the cost is per-pixel post, not other sets' lights.
- The two fixed lanes finished unevenly (the hold and cabin shots are slow); splitting the remaining frames evenly near the end saved about 20 min.

**Diyar's feedback (Nov 27 2026): the character movement.** He called the episode the best Rick's Clips replica yet, but the characters barely move. They are cut-out cards that only blink, bob and swap expressions and arm poses, and the swaps pop from one frame to the next. Rick's Clips characters walk, gesture on the words, react with their whole body and turn their heads.

**Next time**
- **Character movement: built Nov 27 2026 (`web/kit/act.js`, see STYLE.md, demo `DocZap_CharacterMovement_before_after.mp4`).** Rules for using it:
  - Arm poses blend over about 8 frames with a small overshoot, instead of switching (the rig needs numeric arm angles or a blend between two poses).
  - Every expression change gets a body reaction: a squash-stretch bounce (0.92 → 1.06 → 1) and a small hop on big reactions (shock, cheer), with a lean toward what they react to.
  - Head turns (`look`) ease over about 10 frames instead of jumping.
  - Characters walk on and off and between marks with `step` plus position paths (the steward walks in with the plate; sailors shuffle forward in the queue).
  - Gestures land on the narration word (point on "officers", hands up on "cheered", arms cross on "grumble").
  - Secondary motion: hats wobble on hops, small idle weight shifts, and occasional mouth movement on reactions.
  - Check it on a contact strip of 10 consecutive frames per shot (at least one character visibly moving in every strip), plus a 3-second preview clip in the preview gate.
- Preview gate: check every `annotAt` label's screen position is clear of the caption band (y 1250-1450 on 1920) before the full render.
- Render with balanced lanes from the start: split the *missing* frames in half every chunk, not fixed ranges.
- Budget 4-5 h for a 38 s episode with many interiors; start the render as soon as the preview is approved.
- Keep ElevenLabs scripts ≤ the remaining credits (1 credit per character on Eleven v4) and check `account_get_usage` before writing the final script.

## Version 6 kit study + measured look upgrade (Nov 26 2026)
Diyar sent the Version 6 master prompt and animated-shorts-kit and asked to learn from them and apply them to Doc Zap.

**What the numbers said** (Crystal Palace as posted vs his 9 reference reels, `doczap/tools/measure.py`):
- Saturation 66 % vs 42 % (the biggest gap), white balance b* 29 vs 7 (yellow), a* -6 vs +9 (green instead of warm red).
- The reference faces are pure white (L* about 100); ours topped out at 88-96 because the grade dulled the cards.
- Outline pixels 0.6 % vs 1.6 %: the references outline every prop, and my modern look had switched world outlines off.
- The references are darker with much more shadow (L* 48 vs 59, shadow 38 % vs 17 %). Most of that is set design, not a global setting.

**What changed** (v1 → v6, measured each step on the same 13 stills):
- v2: saturation × 0.74 plus a neutral white balance → 52 %.
- v3: exposure. It didn't move until the cause was found: a duplicate `expo` key later in the same object.
- v4: faces kept paper-white (burnt-highlight gap 2.1 → 0.5).
- v5: warm brown-black world outlines back on (`inkA` 0.75).
- v6: saturation × 0.64 → 47.5 %, b* 13.

**Also:** the repo engine was missing `web/kit/` and newer web files, so a fresh session couldn't render. It's synced now and renders the same frame as the working engine.

**Next time**
- Run `measure.py` on the stills before the preview gate and include the table for Diyar.
- Design sets warm (wood, brick, red), with shadowed corners.
- Shadow area is the largest gap left: low sun, darker fills in interiors, and bigger occluders (roofs, walls) casting shade across the bottom of the frame.

### ADR-002: measured grade + white faces + warm outlines (Nov 26 2026)
- **Decision:**
  - Modern lights use saturation × 0.64, gain `#faf4f6`, shadows `#f5f0ff`, highlights `#fff5f0`, exposure 0.84, fill `hemiK` 0.2, shadow box × 2.2, vignette ≥ 0.38 and world ink 0.75 (warm brown-black).
  - Character cards skip ACES and take only 20 % of the grade.
- **Why:** every change moved a measured gap toward Diyar's reference reels (`doczap/docs/reference_metrics.json`).
- **Trade-off:** green-heavy stories will always read less warm-red than the references; that gap is content, not grade.

## Crystal Palace / Paxton lily leaf (Nov 26 2026)
**What went wrong**
- Diyar: the render looked "like 2018". The causes were flat toon bands, black outlines on the whole world, blocky low-poly trees, plain flat backgrounds, and a milky glow from the bloom plus a heavy compose glow.
- The voice was 45.9 s after trimming pauses, over the 45 s cap. Fixed with `atempo 1.06` (43.3 s).
- A transparent glass vault plus light-shaft cones in front of the camera put a hazy band over the nave tree. The lower canopy went black under a high sun.
- A one-word caption ("it.") flashed for 0.07 s.

**What changed**
- New `LOOK = 'modern'` (ADR below). Tropical planting ring, natural pond water, a leaf texture showing the ribs and cross-ribs, smooth noise-displaced tree canopies, grass tufts and wildflowers, a far tree line.
- Captions merge any chunk shorter than 0.2 s.
- Light-shaft cones are never placed between the camera and the subject; glass in front of a subject gets low reflectivity (`envK` 0.25).

- Background jobs in this workspace are stopped at 2 h, and a stopped job shouldn't just be restarted. Rendering moved to foreground chunks (`chunk.sh` / `chunk2.sh` in the episode folder): two RESUME lanes for about 9 minutes per call, with the newest frames checked after each call.
- The railway room wall (HSL 95/30/62) turned lime green under the modern grade. Changed to warm amber (22/26/54) and re-rendered that shot (306 frames, about 20 min).
- The compose at CRF 14 with film grain made a 206 MB file (38 Mbps). The delivery file is re-encoded at CRF 19 with a 16 Mbps cap (72 MB).
- Merging captions under 0.2 s produced a few 3-4 word captions ("Critics said it would").
- The roof shot (glowing rib pattern) still looks pale and washed out.

**Next time**
- Merge a short caption into its neighbour only while the result stays ≤ 2 words; otherwise lengthen the short one.
- Keep wall and set colours muted (saturation ≤ 30, hue in warm/neutral ranges) because the filmic grade boosts saturation.
- Always encode delivery files at CRF ~19 with a bitrate cap.
- Give glowing overlay shots a darker backdrop so the glow reads.
- Build sets with modern materials from the start, so the preview gate isn't spent on look fixes.
- With 2 cores, run 2 render ranges (not 3); budget about 11 s per frame, so a 43 s episode takes about 4 h.
- Keep the voice ≤ 43 s before alignment, so `atempo` isn't needed.

### ADR-001: modern render look (Nov 26 2026)
- **Decision:** toon materials become MeshStandardMaterial at load time. Image-based light comes from a prefiltered sky dome with a sun glow, cached per lighting set. Low-poly primitives are rebuilt with more segments (skipped if the geometry was transformed). Post: ACES filmic tone mapping, split-tone grade, world outlines off, light grain and lens fringe, bloom only on real highlights (`bthr ≥ 1.55`), compose glow 0.35.
- **Why:** Diyar asked for modern-quality lighting and colour.
- **Trade-off:** about 10-12 s per frame vs about 5 s for toon. RS=1.5 supersampling was tested at about 3-4× slower and rejected; sharpness comes from the compose unsharp pass instead.

## Rumford's fireplace + What if… Earth had a ring (Nov 28 2026)
- **Motion Engine v1** first used on Rumford: the rig channels (pelvis, knees, spine, shoulders, feet, hands), `idle3`, `strike3`, `cough3`, `shiver3`, `walk3`, and `tools/motion_qc.mjs` (PASS on every frame before rendering). The QC found real bugs before any render: stretched legs when feet stepped out of reach (fixed by lowering the pelvis automatically), preset arms with different bone lengths (fixed by re-solving every arm as two bones), and snapping value noise (keep `vnoise` rates ≤ 0.1 per frame for anything visible).
- **New format: "What if…"** (Diyar's request). Pick the *least known* real science, and look for a "what if" that turns out to be real. Run a fresh-context doubt review: it caught "It probably did" (the authors say "may have"). Honesty cost 1 virality point (91 → 90). Never overstate science to hit a score.
- **Story loop from Diyar's reference reel:** stakes → big question → head fake → re-hook, with cascading loops. Put two head fakes in each script.
- **Space shots:** in portrait, the Earth plus its ring needs the camera about 10× the Earth radius away (at fov 40), or the planet fills the frame. Give the space set its own sun light, or the day side faces away. A huge additive sprite turns into a brown disc after the grade, so avoid it. A sky "arch" in portrait reads best tilted diagonally.
- **Loop frame:** run the hook's acting backwards in the loop shot (`ff = S.b - f`), so the very last frame matches frame 0 (face, arms and camera).
- **Speed:** about 13–17 frames/min on 2 cores once warm (space shots are cheaper). A 41 s episode renders in about 2.5 h. The voice needed `atempo 1.08` to stay under 42 s.

## YouTube analytics check (Nov 29 2026, vidIQ, Oct 1 – Nov 28)
- **Floor:** almost every Short gets 1.2–1.4k views (the algorithm's test batch) and stops there. The median is about 1.3k.
- **The one breakout:** Prince Rupert's drop ("This Glass Survives a Hammer… But Snap Its Tail") with 15.7k views, 80 % average viewed, 438 likes and 11 subscribers, about 12× the median. Its hook is a physical object doing something impossible, which you can see in frame 1. Make more object-paradox topics.
- **The new reference style works:** Lily leaf 3.6k and Cook 3.3k (in 1.5 days), about 2.5× the old median. Rumford was at 1.4k after 16 h.
- **Retention:** 35–45 s Shorts keep 67–80 % (Pisa 113 %, so people rewatch the loop). 55–76 s Shorts drop to about 50–60 %. Keep episodes ≤ 45 s with a loop.
- **The weakness is shares:** almost zero (3 on the breakout). Every script needs a send-to-a-friend trigger (a "you won't believe this" object, a debate, or a "tag someone who…" moment in the caption).
- **Long-form isn't working yet:** "What if you were born as Genghis Khan?" (8 min) got 123 views.

## "Everyone Wants to Be Ricks Clips. Nobody Has Cracked It." (Lumenstick Studio, Nov 28 2026; sent by Diyar)
A creator built a Rick's Clips clone with Claude after studying 23 of his Shorts, then listed honestly why it fell short. Take the lessons and leave the costume.
- **His bugs** (each one is now a rule for us): hands passing through props; props floating beside a hand instead of in the grip; hats cut off by the top of the frame; characters sliding sideways "like on ice"; flickering textures; captions over faces; extra background characters who aren't in the script.
  - Already covered: foot-lock + motion QC (no sliding), the "hands grip tools" rule, and the label/caption band check.
  - New: check every still and the final sheets for **hats/heads touching the top edge, texture flicker between neighbouring frames, and unscripted extras**.
- **Reason 1, "the AI can't watch":** it writes code and never sees the motion. Our answer: measure.py, motion_qc.mjs, watch.py contact sheets every 0.5 s, and a short motion preview clip before every full render (keep doing all of them; never skip the motion preview).
- **Reason 2, 2D-in-3D seams:** any interaction (touching a wall, sitting, holding) shows the seam. Keep contact shadows, foot contact and grip points exact, and avoid shots where a flat card has to pass through 3D geometry.
- **Reason 3, nowhere to hide:** long, gliding camera moves expose every stiff arm and empty corner. When a shot glides longer than ~3 s, the acting and the set dressing must hold up the whole way (idle3 is always on; dress the corners).
- **Reason 4, six crafts, not one:** script, voice, world-building, character acting, camera and sound. The Doc Zap pipeline covers all six; audit the weakest each episode (right now: character acting and sound design).
- **Reason 5, 150 iterations:** quality comes from fixing bugs one by one and turning each into a rule (our LESSONS/CONSTRAINTS loop). Expect weeks, not afternoons.
- **The real lesson:** use Rick as a reference, not a target. Doc Zap should grow its own signature: the warm, measured look; the "What if…" series; a recurring explorer character; honest science with a fact-check; and our cutaway style.

## Ottoman ships (Dec 2 2026): lessons for the next episode
- Built with the style-short kit (Remotion + three.js). Measured against 3 Rick's videos: saturation 0.33 -> 0.44 (Rick's 0.47), detail density 0.043 -> 0.064 (0.085), contrast 0.19 -> 0.25 (0.22). Next: more surface detail (walls, costumes), brightness up (0.53 vs 0.60).
- What closed the gap: a strong warm sun with low flat fill, screen-space AO, a saturated grade, and dense instanced set dressing (tufts, flowers, stones, bushes, cypresses, props) kept clear of camera paths.
- Bugs to check every time: ships pitched the wrong way (bow buried); props or galleries placed where a camera stands; characters standing at a shore edge read as standing on water.
- Voice: write ~135 words for a ~46 s take at Patrick's natural pace, with no "..." (each one is a long pause). Diyar cannot change the speed in Eleven v4.
- Sound: AudioLDM effects (best of 4 takes, chosen by CLAP match) and MusicGen-small music, made locally; reject takes CLAP scores near zero (gasp, grease, oxen were weak).
- Render in restart-safe chunks (scripts/chunks.sh): the cloud workspace restarts mid-render.

## Elevator / "He Ordered Them to Cut His Rope" (Dec 2 2026)
- **Story:** chosen for proven demand (vidIQ: 1.9M and 749K-view Shorts on the topic in the last two months) and an object-paradox hook. Fresh-context fact review changed the wording: no spoken "axe" (single source), no "only rope", "almost every elevator" (hydraulic lifts have no rail brakes), no claim an assistant cut the rope (the 1854 Tribune says he sometimes cut it himself).
- **Voice length:** two takes of a 154-word script both ran 59.8 s; Patrick reads short-sentence scripts at ~155 wpm. Budget **~120 words for 45 s**. The trimmed take: 45.2 s.
- **Modern story arc** (STYLE.md): peaks at 0, 8, 17, 21-24, 33 and 40 s; nothing flat for more than ~8 s.
- **Character kit:** new beard, bonnet, long dress, axe, and comic emotes (!, ?, bulb) with a pop-in. A cycling viseme on a shouting face read as a zipper: use the open 'shock' mouth plus a shake for shouts.
- **Close-ups need their own light:** the DRAMA look made the cut/stop/teeth macros unreadable; a hand-placed lamp light (World.lampLight, positioned per shot, strength from Look.lamp) fixed them. Macro cameras looking at a box face read as nothing: frame the profile (the teeth's sawtooth seen front-on, the spring end, the rail).
- **Kit changes:** FilmDef.fps (Root.tsx) so a film renders natively at 60 fps; chunks.sh clears Remotion's ~90 MB bundle per chunk (the disk is small); the last chunk must stop at durationInFrames-1.
- **Speed (cloud CPU):** half-res drafts ~2.5 s/frame at 30 fps; final 1080x1920 at 60 fps, quality 0: ~5.2 s/frame, about 4 h for 45 s. Music generation alongside a render stalls both: run them one after the other.
- **Sound:** AudioLDM is weak at crowds and voices with long prompts; short plain prompts ("a crowd cheering and clapping", "a woman screaming") scored far better on CLAP. Drop a take CLAP scores near zero.
- **Shipped (Dec 2, 18:00):** 1080x1920, 60 fps, 45.5 s, -14.0 LUFS, peak -1.3 dBFS. The full-res 60 fps render took 3 h 53 min (10 chunks of ~25 min). QC after render: the weakest shots are still the mechanism close-ups (the spring reads as rings, the tooth as a box), the axe at the moment of the cut (out of frame), and the plain modern lift. Next episode: build the mechanism as a proper cutaway (Rick's glass/cross-section look) and stage tool actions so the tool stays in frame.
- **Diyar's feedback after delivery (Dec 2):** the AI sound effects were badly timed and didn't sound good: the final has **no sound effects**, and the music sits **15 LU under the voice** (was 20; he wanted it a little louder). Until the effects are clearly good (real recorded sounds, timed to the action on screen, not just to words), ship with voice plus music only.
- **Diyar's frame QC (Dec 2, v2 → v3):** (1) 4.5-5.4 s: the axe never touched the rope, and there was a hard cut to the wide. Fixed: the cutter stands beside the taut rope, winds up, lays the blade on the rope on "rope", and holds it high on "up". A crane flight into the wide follows, with nobody popping in or out during the move. (2) 34.75-37 s: the box pawl penetrated the rail's iron strip and z-fought (flickering stripes). Fixed with a real dog-shaped pawl, finer teeth (0.12 m pitch = the few-inch drop) and exact clearances (5 mm above a flat top, never touching the strip). The lock is animated (out on "jamming", a one-tooth drop on "teeth"), framed front-on. (3) 37-39 s: the lift looked like a placeholder. Rebuilt with doors, a button panel, steel panels, a lobby and a display rolling 1854→2026, the passenger in full view with his feet on the floor, and a whip-pan in.
- **Rules from it:** check every join's camera path for passing through geometry (one flew through the rail beam). Keep the same cast placed in both halves of a join. Labels end before a whip. Never let two solids share a face plane (z-fighting). Re-render everything when a shared asset changes, so shots stay consistent.

## Propeller / "He Shot His Own Propeller on Purpose" (Dec 3 2026)
- **Story:** the Garros deflector-wedge story, picked from a 30M-view vidIQ outlier topic. Honest virality 87/85 (Diyar asked for 95; we didn't inflate it). The fresh-context review changed six lines (no pistols, "other pilots" laugh, Fokker's engineers "build something better", "it started with", "own the sky").
- **Voice:** 127 words, 48.1 s after trimming (158 wpm). Patrick still reads ~155-160 wpm; budget ~120 words for 45 s.
- **Characters (engine, all episodes):** the head is lit from the upper front with a soft core shadow low on the far side and a faint warm ground bounce, so it reads as a ball, not a disc. The head casts a soft shadow on the collar and chest (drawn source-atop, only on painted pixels). Eyes get a catchlight, and the contact shadow is stronger. New hats: an aviator helmet with goggles and a pickelhaube with an eagle plate and chin-scale studs. A plain triangle plate read as a warning sign. New pose option: a wind-blown scarf tail.
- **1 vs 1 against Rick's (5 refs, same metrics, top 62 % of the frame).** First draft vs Rick's: brightness 0.68 vs 0.39, saturation 0.33 vs 0.50, edge detail 2.6 % vs 5.5-8.8 %. The skies were milky (blacks 0.4-0.5).
  - **Fixes:** a deep blue sky and less haze, exposure 0.86-0.95, saturation x1.5, contrast 1.12, and ink 0.8. Doped-linen fabric with rib tapes, stitching and oil streaks. Dense dressing: crates with stencils, tool chests, ladders, sandbags, an instanced meadow of flowers and blades, workshop shelves, spare propellers, a pegboard and a poster.
  - **Framing:** characters fill the frame the way Rick's do, not tiny in wide shots.
  - **Result:** brightness 0.58, saturation 0.57, edge 3.1 % (half-res stills). Detail is still the biggest gap. The sky shots are smooth by nature, so the next sky episode needs drawn cloud edges or more ground in frame.
- **Bugs caught on stills and drafts (each a rule now):**
  - A countryside plane at y = 0.5 sat over every set's ground and turned the airfield yellow over time. A far-away backdrop must sit below every set's own floor.
  - A half-cylinder hangar was see-through from the open door. The open side of a single-sided mesh shows nothing: make it double-sided and close the end.
  - The wedge sat on the back of the blade, but the camera looked from the front. Check which side the hero detail faces.
  - The cockpit opening was a dark slab that read as a table: use a rim.
  - Transparent smoke spheres read as blue bubbles: use solid cartoon puffs, small and trailing.
  - Crosses as kill marks read as German insignia: use stars.
  - A camera that tracks a falling plane exactly makes it look still: let the camera lag.
  - Soldiers walked in out of frame: check that every character ends up inside the portrait frame (about ±13° horizontally at 46° vertical fov).
- **Process:** a 0.35-scale quality-0 motion draft (about 1.5 s/frame, about 75 min) before the full render caught five problems the stills missed.
- **Music:** an original instrumental from vidIQ generate_music (25 credits, 58 s). Local MusicGen needs 2.4 GB that the disk doesn't have.
- **Shipped (Dec 3, for the 18:00 slot):** 1080x1920, 60 fps, 48.4 s, -14.1 LUFS, peak -1.4 dBFS. The full render took about 3.8 h (10 chunks). Four shot ranges were patched afterwards, because watching each finished chunk showed weak shots:
  - the enemy smoke trail was off-frame;
  - the crash smoke was a stack of balls;
  - the workshop acting was static;
  - the cam cutaway was small and flat (now a three-quarter view).
  The patches were spliced on cuts. Measured on the finished MP4 against Rick's oil reference: saturation 0.57 vs 0.58 (closed), contrast 0.24 vs 0.26, brightness 0.57 vs 0.38 (this episode is mostly sky), edge detail 3.2 % vs 5.5 %.
- **Next episode:** detail is the biggest gap left. Pick sets with more surfaces than open sky, or add drawn cloud edges and ground in frame. Keep the motion draft, and QC each chunk as it finishes.

## Wooden Horse / "Why Prisoners Did Gymnastics in Front of the Guards" (Dec 4 2026)
- **Story:** picked from a vidIQ outlier (the same topic got 3.9M views). Honest score 83/83. A fresh-context fact review caught two problems: "right next to the fence" was wrong (the horse stood about 25 m inside it) and "one grain" was hyperbole.
- **Voice:** 125 words came out at 43.9 s after tightening (171 wpm). Patrick ran faster on this take than on the Propeller (158 wpm).
- **words.py bug:** transcribing a 48 kHz WAV returned only the first 8 words, and tighten then cut the voice file to 2.4 s. Always transcribe from the original MP3, then rebuild voice.wav (44.1 kHz) before running tighten.
- **Render time:** this camp cost 8–13 s a frame at 1080×1920 on 2 CPU cores, against the Propeller's ~6.5.
  - **What I tested:** merging 2,000 static meshes, removing the forest's shadows, cheaper forest material, AO off, scale 0.8 and fewer actors per shot. Each changed little.
  - **What did help:** depth of field with a far background was the one clear cost; a tower close-up dropped from about 22 s to about 12 s a frame when its aperture went from 1.6 to 0.5.
  - **Delivery:** with the slot at 11 AM, the film was rendered at 30 fps and motion-interpolated to a 60 fps file.
  - **Next time:** time 10 frames of the heaviest shot *before* committing to the full render, and keep apertures at 0.8 or below on shots with far backgrounds.
- **Cloud restarts:** the environment restarted about every 30–60 minutes during the night.
  - Each restart cost a whole chunk, until I switched to `scripts/chunks_from.sh`: 50–56-frame parts, each checked for its frame count (a part cut off mid-render is deleted and rendered again).
  - `scripts/resume_horse.sh` restarts the render if a restart killed it; I ran it on every poll.
- **A white veil:** in the motion draft, a white haze covered the frame whenever the camera flew above about 10 m over the camp. I never found the cause, so I kept every camera below about 7 m. Draft any high crane before trusting it.
- **Scale:** a three-foot vaulting horse is only 0.95 m tall next to our 1.5 m characters. The first version at 1.25 m looked like a wardrobe.
- **Cutaways:** a character "inside" a cut-open block of ground has to stand just in front of the cut face, over the dark painted void. Placed inside the block, it is hidden.
- **1 vs 1 against the 6 new Rick's references (stills):** brightness 0.47 vs 0.40–0.47, black floor 0.11, contrast 0.19 and vignette 0.75 all match. Saturation (0.47 vs 0.56) and detail (5.1 % vs 6.4 %) still trail, because the camp's large sandy ground is less colourful than his green and colourful sets.
- **Delivered (Dec 4, 08:50):** 1080×1920, 44.1 s, -14.0 LUFS. Rendered at 30 fps and frame-doubled into a 60 fps file.
  - **Motion interpolation (minterpolate, mci) was rejected:** it smeared the fast camera moves and blended the caption changes. Don't use it on these films.
  - **Bug to fix in cast.ts before the next episode:** a leaning actor's head is cut off flat at the edge of its card (the canvas bounds clip it). It shows on the vaulters mid-jump and on the cover.
  - **chunks_from.sh bug:** ffprobe's csv output ends with a comma ("56,"), so the frame-count check failed and a finished part was deleted. The script now strips the comma.
- **Order of work for the next episode:** time 10 frames of the heaviest shot first. If the projected full render plus 2 h of margin misses the slot, cut cost (aperture, set size) before rendering. Don't fall back to 30 fps at the last minute.

## 48-hour check: elevator vs Ottoman (Dec 5 2026, YouTube via vidIQ)
**Numbers.** Only YouTube could be read. Instagram is a manual link in vidIQ (no insights) and TikTok isn't connected. Retention, skip rate, shares and saves weren't available for any platform.

| Short | Age at check | Views | Likes | Like rate |
|---|---|---|---|---|
| He Ordered Them to Cut His Rope (elevator) | ~56 h | 1,321 | 38 | 2.9 % |
| 1453: He Made His Warships Climb a Hill (Ottoman) | ~71 h | 1,143 | 7 | 0.6 % |
| He Shot His Own Propeller on Purpose | ~40 h | 2,404 | 41 | 1.7 % |
| The Ship Built to Get Trapped in Ice (Fram, 59 s test) | ~4 days | 3,044 | 33 | 1.1 % |
| 1768: How Cook Made Sailors Eat Cabbage (best so far) | ~8 days | 4,485 | 45 | 1.0 % |

**Reading it:**
- The elevator's like rate is about 5x the Ottoman's. The quality upgrades (Rick's 1 vs 1, fixed QC issues) land with the viewers who watch.
- Reach is flat, though: every Short sits at 1–4.5K, so YouTube isn't pushing any of them past the first test audiences. That points at the first 1–2 seconds and the swipe-away rate, which we can't see without retention data.
- The Fram's 59-second test (3,044 views) does no better than the 38–46 s episodes. Keep about 45 s.

**The one change:** connect Instagram properly (vidIQ "connect" with insights permission) and TikTok in vidIQ, so the next check can read skip rate and watch percentage. Until then, every hook decision is a guess.

## Reanimate pass on Rick's camera (Dec 6 2026)
**What:** installed the reanimate skill (github.com/niazmorshed2007/reanimate; it clones web animations by filming, fitting easings and comparing frame by frame). Used its easing fitter and comparison sheets on camera motion: a per-frame camera tracker on 5 Rick's videos vs our Wooden Horse and Propeller.
**What went wrong (all invisible on stills):** our camera crept out of every cut (13–23% of the move done in the first quarter vs his 50%), travelled half as far (pan 10 vs 24% width/s), and our whips run a little fast and short (peak ~400% width/s for 133 ms vs his ~290% for ~180 ms). A first reading said 974% (4x his): that was the tracker losing its grip in the blur plus our frame-doubled 60 fps; phase correlation corrected it. Check a surprising number with a second method before acting on it.
**What changed:** `engine/util.ts` gained `easeCam`, `easeCamSettle`, `easeWhip`, `whipBlend`. `join()` in the starter and horse films sets its length from the aim's swing and uses the whip curve; the starter's `move()` defaults to `easeCam`. New gate `scripts/camqc.py` (6 checks against Rick's ranges; whips by phase correlation).
**Next time:** write every shot's camera with easeCam/easeCamSettle and ~2x the travel; run camqc.py on the first preview render, not only at the end.

## Grass Shop (Dec 7 2026)
- **Better:** front-loaded camera moves (camqc "front" 56%, Wooden Horse 13%); a crawling digger with lean 1.32 now that the lean turns the whole card (no clipped heads); every claim double-sourced and checked by a fresh reviewer, which caught an unsourced hook ("never sold grass").
- **Mistakes found in QC:** (1) cameras inside the van and through a power pole (white and black frames); (2) the 180° whip to the bank slid its aim under the lens (black and white frames): use join `turn` for any swing over ~100°; (3) four black frames at 5.1 s, cause unknown, patched with a frame hold; (4) two parallel chunk renders delete each other's webpack bundle: use scripts/chunks_par.sh and start the renders a minute apart; (5) startup timeouts while two processes build the world at once (raised to 400 s).
- **Still short of Rick (camqc):** pan 10%/s vs 14+; the one big whip is too fast and long; too few whips. Detail density is still below his.
- **Render cost:** quality 0 barely helped (CPU-bound on the passes); 1,416 frames took about 2.5 h on 2 cores.
- **Next time:** a camera collision check (no camera inside any mesh's bounds) before stills; more travel per shot; 2-3 short whips.

## Grass Shop v2: reanimate combined with the 1v1 loop (Dec 7 2026)
Diyar: v1 "just used the skill without anything else". v2 combined reanimate's frame-by-frame compare sheets (sheet.ts compare) with our look metrics, on 8 shot pairs matched to Rick's shots (Window: hook, shop front, shop inside; Grave Bell: neighbours, cutaway, tunnel, vault, sunny lot). Tool: /home/claude/refs/pair.py (copied to the kit as scripts/pair.py).
| Gap (ours minus Rick's), mean of 8 pairs | r0 | r1 | r2 |
|---|---|---|---|
| brightness | -0.103 | -0.028 | -0.023 |
| saturation | +0.134 | +0.032 | +0.069 |
| detail (edge %) | -5.5 | -2.7 | -2.1 |
| corners vs centre | +0.23 | +0.04 | -0.05 |
What moved it: a warm point light that follows the camera's target (pools light on the subject; Rick's corners are dark); grade sat 2.2 → 1.55 and vignette 0.42 → 0.85; muted greens; a layered cutaway texture (blue rock, red clay, orange soil, pebbles) with UVs per metre (the texture must span the 6.5 m depth, or it stripes); shelves packed with goods, books, a warm vault with cabinets and a lamp; new original music (vidIQ, bossa-nova heist).
QC still caught: the parked van in front of the wide street shot and a power pole mid-frame: next time check every camera's line of sight against big props before the full render.
Render: motion blur at 1080p ~46 min per 54-frame chunk on the street (palms, cables, traffic) vs ~24 min elsewhere; the street half was rendered without blur to finish the same night.
Still short of Rick: pan speed 10 vs 14+ %/s; whips 0.6 per 10 s (his 0.8-3); detail still ~2 points lower.

## Audio Engine v1.0 + Grass Shop v3 (Dec 8 2026)
- **Root cause of the v2 audio loss:** tighten.py cut every sentence pause (0.40-0.58 s → 0.18 s, 4.5 s in total) and atempo re-timed each phrase by a different amount: the 51.07 s take became 47.0 s, with drift that differed from sentence to sentence. tighten.py and trim_pauses.py are retired.
- **v3** is rebuilt on the untouched narration: 51.27 s, 1,538 frames, every shot anchored on its word, so the scenes stretched with the real pauses. The export passed all 8 validator checks: voice corr 0.99987 over the full 51.04 s, 178 speech windows at 0.0 ms offset, -14.2 LUFS, -1.45 dBTP, 3,076 frames = the timeline.
- **The validator caught its own bug:** a tiny negative value under a square root could produce NaN and silently hide clicks; it is now clamped (the click test still rejects).
- **Process lesson:** a long `&&` chain with a failing `sed` skipped the commit while a trailing `echo` still printed "committed". Check `git log` after committing, never an echo.
