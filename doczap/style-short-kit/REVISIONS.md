
## Round 1 (while the v1 draft renders)
- Gap: the sultan and officers wore a beanie as a stand-in; nothing said "Ottoman, 1453".
- Fix: a new `turban` hat in `src/engine/cast.ts` (big round wrap, diagonal folds, red cap at the crown, gold jewel), given to the sultan and both officers. Checked on a still: it reads as a turban at phone size.
- Lands in v2 (the v1 draft was bundled before the change).

## Round 2 (stopped the v1 draft at 45% to fix a bug that broke every ship shot)
- Bug found by measuring the mechanism stills: `shipOnRoad` pitched the galleys the wrong way, so every bow was buried in the hill and the stern stuck in the air (that is why the hull "read weakly" in v1). Fixed the sign in `world.ts`.
- Hulls: tapered to bow, stern and keel (vertex shaping in `galley()`), so they read as galleys, not crates.
- The line of ships on the road overlapped (5.2 m apart for 14 m hulls): now 4 ships, one hull length apart.
- Hook and loop camera: low three-quarter from up the slope, the bow climbing on the logs.
- Mechanism shot: a side view travelling with the hull on its log rollers, plus Doc Zap's handwritten labels with arrows (new `src/Labels.tsx`, Caveat Bold, fed by `FilmDef.labels`): "grease!", "hull", "slippery logs", each on the word.
- Re-render started as v2_draft.

## v2 draft delivered (62.9 s, -13.9 LUFS, 1080x1920 preview at half render scale, 30 fps)
QC sheet (every 2 s) findings for round 3, biggest first:
1. Hook frame 1: two thirds of the frame is grass and sky; the climbing bow needs to fill the frame (Rick's opens on the strange act, close).
2. The "hull" label is small and fades quickly; "grease!" lands between samples, so check it on a frame.
3. The museum shot is very dark next to the warm sets (brightness gap against the reference 0.43).
4. The year shot (1453): the sultan and officers are tiny at the bottom; the city fills the frame instead.
5. Final delivery still needs the full-quality 60 fps render (quality 1, scale 1).

## Round 4 (Diyar: "1 vs 1 with Rick's": lighting, environments, characters, sound)
Measured gap (v2 vs Rick's avg): saturation 0.33 vs 0.47, detail (edge density) 0.043 vs 0.085, contrast 0.19 vs 0.22.
- Core: screen-space ambient occlusion in the ink pass (`ViewOpts.ao`, `aoRadius`), contact shading in every crease.
- Light: GOLD rebuilt as Rick's daylight: deep blue sky with white clouds, key 3.4 warm-white, fill 0.55 (was 1.0, flat), AO 0.85, grade sat 1.26, contrast 1.06, gamma 0.92.
- Set dressing (`dress.ts`, instanced): 5,200 grass tufts, 1,400 flowers, 320 stones, 140 smooth bushes, cypresses and umbrella pines, barrels, crates and rope coils along a dirt track; kept clear of every camera path.
- City: arrow slits, purple and red banners, timber hoardings, coloured houses with windows and chimneys, garden cypresses, wall-walk props and torches.
- Museum: warm red gallery with gold-framed paintings, lamps, a lit plinth (was a dark box).
- After: saturation 0.44, contrast 0.25, edges 0.064 (stills). Still to close: edges, characters' costume detail.
- Sound: 20 ElevenLabs prompts sent to Diyar (story/SFX_PROMPTS.md); waiting for the files and a faster voice take (speed ~1.15, target 52-55 s raw).

## v3 draft (Dec 2): take 3 voice (natural pace, 45.4 s, 180 wpm), new script, 4 new angles, AI sound
- Sound: 19 effects generated locally with AudioLDM (best of 4 takes, picked by CLAP match to the prompt); gasp and grease dropped (failed the check), 26 events on words. Music: MusicGen-small, Ottoman adventure (oud, ney, frame drums), 30 s + 26 s continuation.
- Render now runs in restart-safe chunks (scripts/chunks.sh): the cloud workspace restarted twice mid-render.
- Fixed: a timber hoarding put the "Nobody's laughing" camera inside a wooden wall.
Still to fix next round: in "Five weeks later" the sultan stands on the water; the April defender is half off the left edge; the grease close-up is weak; final 60 fps full-quality render.
