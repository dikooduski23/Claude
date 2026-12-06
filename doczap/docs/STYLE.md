# Doc Zap style guide

Current style: the **reference style**, from 9 reels Diyar sent on Nov 23 2026. They were Rick's Clips (mason's crooked stairs, sheriff's sixth bullet, the flying-thunder samurai bomb, the candlemaker's forever candle, the prisoner pouring water on a wall, the chickens rich/poor parable) and Segment Zero (the Russian guard of the snowdrop, Simo Häyhä the no-scope sniper), plus a flat-2D brain-upload reel. He wants Doc Zap to be **exactly** that style: camera movement, story idea, everything. Approved test: the Lottery Man rebuild (`doczap/episodes/lottery-man`).

## Story
- **Formula:** someone did something that looked stupid or crazy **on purpose** → everyone laughs or doubts → time passes, a crisis → the hidden trick pays off → **"You see,"** + the mechanism shown in a cutaway → an ironic punchline.
- History legends, loopholes, paradoxes, backfires and "what if" science all fit. It must be **true, little-known** and fact-checked (2+ sources). It must not repeat an earlier episode (check `doczap/episodes/`).
- The **spoken first line names the strange act** ("He built the king's stairs crooked on purpose.").
- Third-person storyteller, short punchy sentences, 1-2 dialogue lines for humour ("Son, real snipers use a scope.").
- Link beats with **But / So**, never "and then". Rehook at the halfway point.
- **30-45 s** (Diyar confirmed this; the references run 50-70 s, but don't use that).
- **No "comment yes or no" CTA.** The last line flows straight into line 1, so the video loops.

## Hook (first 1-3 s)
- **No title-text card.** Frame 1 shows the real thing already in motion: a close-up of the character doing the strange act, or a **macro slow-mo** of the key object passing the lens (shallow depth of field) with a focus pull to the character.
- The text, spoken and visual hooks must agree. Show proof or stakes early (big numbers).

## Camera
- **Always moving:** push-ins, slow arcs/orbits, the camera **following the object** (a rolling bomb, a poured cup, a falling ticket), **POV** shots (sights, scope), low angles, top-down reveals, over-the-shoulder foreground props.
- **Close/medium framing:** the face about half the frame height, the full head in frame, faces above the caption line.
- **A new angle every ~1.3-3 s.**
- **Whip-pans** (fast ~55° yaw over ~8 units at 30 fps, alternating direction) are the main transition, blurred in post with `tmix=frames=7`. Use hard cuts rarely.
- Never shake, punch-in zoom or handheld sway.
- **Depth of field:** close-ups cinf ~11-13, macro ~30+.

## Characters
- Big **white round heads**, black outlines, stick limbs, bright clothes, egg-shaped bodies.
- **Very expressive faces:** smug, wink, eureka, laugh, grin, shock, nervous with sweat, sick, stern, toothy anger. The face turns red/purple when angry.
- **Emotes** pop in with a bounce: a lightbulb, ?, !, heart, Zzz.
- Hats, helmets, crowns, moustaches and beards are welcome. Hats must sit above the brows.
- Characters act and react (pointing, laughing at the hero, shrugging, jumping). Show time passing with beard growth, tally marks, sun/moon icons or seasons.

## Worlds and light
- **Textured, detailed sets:** stone, brick, planks, rugs (canvas textures `P.stone`, `P.planks`), real props, foreground depth.
- **Warm motivated light:** torches, lamps, candles, sunbeams through windows. Moonlit night windows, sunsets, snow, depth haze.
- **Selective HDR bloom** only on real light sources. Faces and outlines stay sharp.

## Mechanism / reveal
- An **in-world cutaway:** a transparent/glass object, a cross-section, a simple diagram with arrows, a chalkboard, a balance scale.
- **Handwritten labels** (Caveat 700, white with a dark outline) with a hand-drawn arrow or red circle. Keep them few.

## Captions and on-screen text
- 1-2 words (≤12 characters), **Poppins Bold ~60 px**, white with a thin dark stroke and a soft shadow, **sentence case with punctuation** (not ALL CAPS), centred at y≈1342.
- Years and money as digits ("1992," "$27 million.").
- No watermark, username, episode number, progress bar, border, counters, stamps or pills. Only essential in-world signs (a newspaper, a jackpot board).

## Sound
- A distinct SFX on every action, a whoosh on each whip-pan, a music bed that dips on the shock beat, the voice on top, loudnorm to **-14 LUFS**.

## Posting kit
- Title, caption (a share ask), pinned comment (a save ask), YouTube description, tags and sources.
- Cover: a clean frame with the face visible, text off the face.

## Older lessons Diyar asked to keep
- Triple hook (context, lean-in, contrarian snapback). Stakes early; rehook every ~8-10 s; minimal pauses.
- Hooks need a clear topic, a reason to care and a curiosity gap in 1-2 s. Speak to the viewer; 6th-grade reading level; active voice.
- The idea is ~95% of performance: judge topic and angle before writing.
- Consistent format beats volume: treat the channel like a TV show.
- Shares get views, saves get followers.
- First frame matters more than words: show the real thing happening live, never a blank title card.

## Lessons from the Version 6 animated-shorts kit (studied Nov 26 2026)
Diyar sent the kit's master prompt and skill. It was built by copying the same channel (Ricks Clips), so its measured rules apply to us directly. Where it disagrees with Diyar's own rules, his rules win (no dissolves; music about 20 dB under the voice).
- **Don't ask, measure.** Never judge the look by opinion. Measure our frames against the reference frames with `doczap/tools/measure.py` (brightness, shadow area, saturation, white balance, outlines, sharpness, cuts, camera motion, loudness). Fix only the biggest gap, then measure again. Keep every version (v1, v2 …) and compare the same moment before and after.
- **Find the cause, not just a fix.** When a fix doesn't move the number, something else is overriding it. (Nov 26: a second `expo` later in the same light object cancelled the exposure change.)
- **Story details:** a one-sentence hook built on a contradiction (strange action, paradox fact, or conditional promise). Small exact numbers ("every 12 feet", "three years"), never statistics. Grow things in threes ("One dropped. Then another. Then all eight."). Show the result first, then the reason, with an everyday analogy. End 0.1-0.5 s after the last word.
- **Camera grammar (measured on Ricks Clips):**
  - The camera moves about 77 % of the time and drifts almost always (10-40 % of the frame per second). Pure holds last about 0.4 s and still creep in.
  - **Push-in is the default move** (53 %) and lands ON the narration word (its noun or verb). A pull-back is the reveal (22 %).
  - Travel from subject to subject inside one take (push/pull plus arc or pan) instead of cutting.
  - Moves are 0.6-1.3 s with an ease: speed peaks at about 40 % of the move and settles more slowly. No linear moves, no hard stops.
  - Edits only at a location or time change or a punchline. We use whip-pans or hard cuts there (Diyar bans dissolves).
- **Faces stay paper-white in every light** (the brightest pixels in the references are faces at L* about 100). The world gets graded; the character cards don't.
- **Everything has an outline,** including props and sets, in a warm brown-black ink, heavier on the lower/shadow side.
- **Shapes:** heads are an egg with a jaw, not a perfect circle. Brows are heavy wedges that taper to a point (the angle carries the mood). Mouths are small and slightly off-level. Hats sit askew with pointed brim tips. Posts taper and bases flare. Change a part's silhouette instead of adding parts.
- **Palette:** the references average about 42 % saturation, a near-neutral white balance (b* about 7) and lean warm-red (a* about +9: wood, brick, red rugs). They are darker than us (L* about 48) with much more shadow (about 38 % of the frame). Prefer warm wood, brick and red sets with real shadowed corners over bright all-green or all-white sets.
- **Checks with numbers before every render:** no face cut by the frame edge, no camera inside geometry, no subject hidden, nothing floating or sinking. Before saying "done", watch the WHOLE video as contact sheets every 0.5 s (`doczap/tools/watch.py`).

## Character acting (engine kit, Nov 27 2026, after Diyar's "the character movement" feedback)
Use `web/kit/act.js` in every episode's `actorsAt`. Nobody stands frozen, and nothing pops in one frame:
- `arms(f, [[frame,'pose'],...], 'R'|'L')`: arm poses blend over about 9 frames with a small overshoot. Key a gesture to the narration word (point on the noun, hands up on the cheer, arms cross on "grumble").
- `react(f, t, strength, hop)` / `reacts(...)`: a squash-and-stretch bounce on every expression change, plus a hop (0.04-0.09 m) on big reactions. Pass it as `extra.r` to `card()`.
- `ease(f, keys, dur)`: head turns (`look`), leans (`tilt`) and anything numeric, eased instead of jumping.
- `walk(f, [[frame,[x,y,z]],...])`: characters walk between marks with a step cycle and bob. Positions are WORLD coordinates (wrap set-local points with the set's offset helper, e.g. `A(...p)`).
- `sway(f, seed)` is added to the idle tilt automatically, a slow weight shift.
- Time reactions to when the camera actually shows the character, not before.
- Frame the walks: a walk that happens off-screen is wasted (the Cook demo's steward walk-in fell outside the table shot).

### Version 2: "make the movement real" (Nov 27 2026, Rumford episode)
Diyar found v1 still stiff. Characters held a pose, then swapped to the next one. The fix is that **every part moves on every frame**, and actions follow the classic principles:
- **Life layer, always on:** `alive(f, seed, energy)` handles breathing (the card stretches about 1.4 %), weight shift (sideways drift of about 1 cm), body and head sway, and slowly drifting hands (`Ld`/`Rd` offsets work on any arm pose). `card()` applies it to everyone automatically. No more stepping on twos (`u = f/2` is gone).
- **Free arms:** the `ik` arm pose takes a hand target `Lh`/`Rh = [out, down]` and solves the elbow. Hands can rub together, warm at a fire, point and pull back, or reach, all as continuous paths.
- **Anticipation → action → follow-through:** with `strike(f, t0, period, n)`, a tool blow winds up slowly while the body leans back, strikes fast while the body lunges forward, then rebounds. Each hit frame drives a squash (`reacts`).
- **Physical states:** `shiver()` is a fast small sideways shake plus tilt jitter (cold). `cough()` makes the body double forward with three barks and the hand flying to the mouth. `shake()`/`nod()` are head no/yes.
- **Story beats are acted, not posed:** the doubters cross their arms and shake their heads; the warm lord rubs his hands; Jane's quill travels along the line while her head follows; the kid bounces; Rumford points, winks and nods.

## Reference study: "the dopamine addiction loop" (Nov 28 2026, sent by Diyar)
A 108 s storytelling-psychology reel. Neon motion graphics: a kinetic two-line title at the top, word-by-word captions with the **active word highlighted in a box**, and an infinity-loop diagram that builds step by step. Its lesson for Doc Zap scripts is a four-step loop, the same psychology casinos use:
1. **Stakes:** a character to root for + something at risk + urgency. The stakes don't have to be life or death, only personally relevant to the viewer. In a Doc Zap script the risk must be clear inside the first 5 s ("your friends think you're never coming back").
2. **The big question:** give just enough context that a question pops up in the viewer's head (will he come back? why would that work?).
3. **The head fake:** set the viewer up to expect A, then snap to B. Contrast is what makes a story hard to stop watching. Our "looked stupid → pays off" formula is a head fake; aim for **two per video** (the payoff, then a twist on the payoff).
4. **The re-hook:** open the next loop as soon as one closes ("But here's the catch…"). Good stories have one loop; great ones have **cascading loops**.
Apply it to every script along with content-principles. Visual idea to test later: a highlighted active word inside our 1–2-word captions (not adopted yet; the captions stay white with a dark stroke).

## Rick's Clips frame-by-frame study (Nov 29 2026; 5 videos Diyar sent, `docs/ref/ricks/`)
598 stills at 0.5 s (`tools/study_ref.py`; sheets in `work/ricks/`). Quality reference only: never copy his characters, scenes or designs. These are the craft lessons, in Doc Zap terms.

**Measured (mean of the 5 videos, frames at 135 px, caption band excluded):**
- L* 46, shadow area 38 %, saturation 51 %, a* +17, b* −4.
- So: darker than you'd think, a third of the frame in real shadow, rich colour, warm-red, and **not yellow**. Sunsets lean pink-magenta; nights are deep blue with warm practical lights.
- The camera moves in **97–100 % of frames**. Almost nothing is a locked shot.

**Light**
- Every beat has its own time of day and palette (a colour script). High-key sun on the railroad, golden magic hour, a pink-purple dusk, a deep-blue night, a candle-lit interior.
- **Motivated sources everywhere:** lanterns, candles, windows, a train headlight, the sun in frame. Each one blooms and throws light onto what's near it.
- **Light shafts** come through windows and from the low sun (visible beams in haze).
- Interiors have warm pools of light and dark corners.
- At night, contrast comes from warm windows against blue surroundings.
- Faces catch the scene light. A window stripe across a face, a blue night tint, a warm rim. **Doc Zap keeps faces paper-white** (ADR-002/003); a subtle rim from the key light is upgrade 9 and needs Diyar's OK first.

**Textures and sets**
- Stylised but dense, with no empty surface:
  - planks with seams, nails and grain
  - stone and brick with mortar
  - gravel and pebbles as individual stones
  - patterned carpets, tapestries, wallpaper
  - painted skies with soft clouds
- Strong local colour (red hull, cream band, teal rail, gold trim, purple house).
- Props are chunky, slightly toy-like, and outlined in a thin dark line.
- Water is a saturated cyan-to-deep-blue with painted white foam shapes and splash particles.
- Rock and canyon walls have bold painted strata.

**Haze and particles**
- Strong depth haze: far objects go pale toward the sky colour (aerial perspective).
- Particles in most shots:
  - floating motes and bokeh in interiors
  - snow, rain streaks, sparks, smoke plumes, splash droplets
  - glowing dust in sun shafts
- Shallow depth of field on close-ups: the background is a soft blur of shapes and light bokeh. Foreground props stay big and out of focus.

**Camera and shots**
- A new angle about every 1.5–3 s. Dialogue holds run 2–4 s but still drift.
- Moves:
  - push-ins on the key word
  - low ground-level angles (on the rails, at the waterline)
  - top-down reveals
  - Dutch tilts in action (storm, chaos)
  - the camera **follows the object** (the poured oil down the hull to the sea, the ball dropping into the frog)
- Big reveals use wide establishing shots with tiny figures and deep perspective.
- Transitions are mostly whip-pans with motion streaks. He also uses dissolves and double exposures: **Doc Zap does not** (no fades, CONSTRAINTS floor).

**How the 2D characters sit in the 3D world**
- Framed close: the head is about ⅓ of the frame width, 2–3 characters per shot, faces in the upper-middle.
- Feet are planted, with **soft contact shadows and real cast shadows** on floors.
- Props are held in the hands (a pot, a shovel, a newspaper) and sit in the same space as the character.
- Characters stand among set dressing at sensible scale (door height, railing at the waist).
- Characters are seen from below on hero beats and from above when small and doubted.

**Mechanism**
- **Cross-sections and cutaways in the world:** ground layers under a grave, the inside of a jar lit warmly, a side view with a string or rod shown through the soil.
- **Colour as data:** rails glow purple → pink → yellow as they heat and expand.
- Macro close-ups of the key part (a caliper in the gap, the ball in the dragon's mouth).
- Time passing shown with a calendar or a season change.
- The payoff is spectacular and physical: sparks, rails snaking sideways, an explosion, rubble, a wave lifting the ship.

**What this means for the Blender look (to-do, in order):**
1. More real shadow: lower the fill, give the key direction and contrast, darken the corners (vignette).
2. Richer, warmer-magenta colour.
3. Closer framing (head about ⅓ of the frame width) with a foreground prop.
4. Particles in every shot.
5. Light shafts through the haze.
6. Dense textured surfaces.
7. Bloom only on practicals and the sun.
8. The camera always moving and following the object.

## Rick's Clips channel study (Nov 29 2026, vidIQ data + 3 top Shorts watched)
**The channel:** @ricksclips3000 has 216k subscribers and 477M views. It switched from 10-second joke voiceovers to animated story Shorts in October 2026 and got 161M views in 30 days. Its top stories: "The Ancient Jar That Warned an Empire" (35.8M), "Why Perfect Railroads Don't Work" (32.2M), "The Job Nobody Wants in Japan" (19.2M, 11.7k comments), "Why Sailors Carried Storm Oil" (17.2M), "Your Brain's Secret Idea Zone" (16.8M), "The Window That Breaks Japan's Gambling Law" (16.5M).

**What Doc Zap has been doing differently (our mistakes):**
1. **Too short, too thin.** His hits are **57–67 s with ~175–186 words** at 2.7–2.9 words/s, and his 31–35 s explainers flopped (161k–335k). Ours are 35–44 s with ~105–115 words and spend most of the time on the mechanism. The 30–45 s limit cut the drama, not the boredom. **Diyar's decision (Nov 29 2026): keep 30–45 s.** So pack Rick's full arc into 45 s: cut explanation words, not drama.
2. **The doubt is one line; his is half the video.** He escalates the mockery 3–4 times: the boss's face goes purple, the newspapers call it "The Clickety-Clack Line", "the world's most expensive toy", the hero thrown out of the city, a false alarm where nothing happens and they laugh harder. Then comes a **low point** (the hero is losing), then **time passing with tension building** (May: a coin fits in the gap; July: barely a sheet of paper; one ball drops, then another, then all eight), then a **spectacular payoff for the doubters** (the palace in rubble, the bridge kicking sideways under a train). Our payoffs are gentle and come too early.
3. **No dialogue.** He gives side characters short spoken lines ("You're wrecking my railroad!", "Hey, it's the toy guy. Did your frogs get hungry again?", "See? Even your gaps know you were wrong."). The characters come alive and the mockery stings. **Diyar's decision (Nov 29 2026): allowed for unnamed side characters only, never in a real named person's mouth.**
4. **Present tense, scene by scene, often second person** ("Imagine your boss walks you past your desk…"). Ours read like a narrated fact sheet with dates and numbers.
5. **Titles:** never a year or a name first. They are object/mystery curiosity lines: "The Ancient Jar That Warned an Empire", "Why Perfect Railroads Don't Work", "This Shape Saved Roller Coasters", "How One Cart Stopped an Entire Army". Our "1796: The Smaller Fireplace…" and "1768: How Cook…" read like a history class. Our own breakout title ("This Glass Survives a Hammer… But Snap Its Tail") already followed his pattern.
6. **Topics:** mass-relatable worlds (money, lottery and gambling loopholes, jobs, Japan, heists and crime, psychology, everyday engineering, "why X" about ordinary things), mostly told through an unnamed everyman hero. Ours lean on named historical figures most people don't care about yet.
7. **Debate triggers make comments:** "would you take the job?", "would you upload your brain?" (2.5k comments). End on a line that challenges the viewer ("Because nobody can do nothing forever").
8. **Hook = the strange act + a warning or stakes word:** "He put a bronze ball in a dragon's mouth and told the emperor: if this ever falls out, RUN." "It's impossible to get fired in Japan, but companies found something way worse."
9. **Same as ours (keep it):** a new shot every ~2.5–3.2 s; 2D characters in 3D sets; a 3D cutaway for the mechanism; bold white 1–3-word captions (his highlight the active word); "You see," as the turn.
10. **Sound:** an upbeat, jaunty storytelling score (mystery tone for dark stories), plus a sound effect on every gag (steam whistle when the boss boils, clickety-clack against a smooth hum).
11. **Endings:** a punchline or a chilling truth, not a forced loop line. Use a loop only when it's natural.

## Faceless-shorts video study (Nov 30 2026, Diyar sent youtu.be/GrFez9F0TF4 + the faceless-shorts-scriptwriter skill)
- Three visual styles keep hitting 10M+ views: full 3D, 8-bit, and **2D characters inside a 3D world** (ours).
- Winning topics are evergreen: history, science/psychology (a real experiment or a what-if), how everyday things work.
- Style rules for 2D-in-3D: characters stay flat and always face the camera; everything else is real 3D; **the scene's light, shadows and depth-of-field blur also hit the characters**, which is what makes them sit in the world; the camera never stops moving.
- Their pipeline: Higgsfield for 3D assets and GPT Image for costumes, hats, wigs and papers; heads, hands and 14 expressions drawn in code; Claude animates characters and camera in code. Doc Zap already has the code-drawn characters and the camera engine; ChatGPT images (Drive workspace) can replace GPT Image, Blender replaces the 3D assets.
- Their claim: every viral Short on the channels they studied ran 61 s or longer, the flops about 30 s; a rehook about every 10 s. (Rick's hits also run 57-67 s.) Doc Zap's length is Diyar's call (currently 30-45 s).
- Script structure in the skill: Hook (0-5 s) → Build (one person/object, a new question each line) → Explain (one visible step per line) → Payoff (close, then point at the viewer's life). The answer lands in the last third.


## Rick's Clips study, round 2 (Dec 2 2026): "Storm Oil" and "The Window" (Japan)
Measured (frames every 3 s, 540x960): Storm Oil brightness 0.66, saturation 0.63, contrast 0.25, detail 0.068; The Window 0.47 / 0.52 / 0.22 / 0.069. With the first three (Jar, Railroads, Grave Bell: saturation ~0.47, detail ~0.085), the target is now **saturation 0.50-0.60** and **detail 0.07-0.085**. Ottoman reached 0.44 and 0.064.
Lessons to apply in every episode:
1. **The light tells the story.** Storm Oil goes from bright day to a deep-blue storm night with god rays, rim light and foam; the mood flips when the story flips. Plan a light change at the twist, not one look for the whole film.
2. **Warm pools in cool worlds.** The Window is blue and purple night with warm practical lights (shop windows, neon, fluorescent strips, a lit service hatch). Every night or indoor shot needs at least one warm practical light the characters stand in.
3. **Very close, cropped framing.** Faces fill half the frame and are cut by the edges; over-the-shoulder shots with a blurred foreground head or prop give depth. Ottoman framed characters too small and too centred.
4. **Macro hero objects.** The key object (the bowl of broth, the pot of oil) gets a full-frame close-up with a glow. Do the same for each episode's mechanism object.
5. **Dense, readable worlds.** Every surface carries props and in-world signs (PRIZE HALL, THANK YOU, STORM OIL tin). Signs are allowed when they are in the world, not overlays.
6. **Costume props make characters.** Chef hat, bicorne with a badge, parrot, sunglasses, uniform buttons: each character has one strong silhouette prop and a clear colour.
7. **Stylized water.** Deep saturated blue, big curling waves, white foam lines; never a flat plane.

reverse-video compare across all 5 references (teardown/work/compare5.md): STEADY = 1-word captions at y 70.5 %, height ~4.4 %, 0.14 s ahead of the voice; 221 wpm while talking, talking 99 % of the time; brightness ~0.40 (skill's measure); camera always drifting. VARIES = cut rate 5.5-18.6 a minute (the newest two: 14.6-18.6), median shot 1.3-3.9 s. Ottoman ran 180 wpm at Patrick's natural pace: write tighter lines rather than speeding him up.

## The modern story arc (reel sent by Diyar, Dec 2 2026: "the reason your videos don't hold attention")
The school arc (conflict, rising action, climax, falling action, resolution) is too slow for Shorts: people swipe before the rising action. Use the modern arc instead:
1. **Start at 70/100.** The hook drops the viewer halfway into a story that has already started (the strange act already happening, no setup).
2. **Spike to 90 within 5-10 s:** the first peak is a contrast, a contrarian take or a shocking stat (one hit of dopamine).
3. **Peak, release, peak, release** to the end: stack small peaks instead of one climax in the middle, and re-hook every time. The reel's spacing is a peak every 20-30 s for longer videos; in our 30-45 s Shorts that means a peak every 6-10 s.
4. **The climax is no longer in the middle.** Plan the script as a list of peaks with their times, and check that no stretch of more than ~8 s has no peak.
5. Hook templates named in the reel: the proof hook, the case hook, the path hook, the restart hook, the turnaround hook. Doc Zap mostly uses the case hook (a specific person mid-act); test the others.
How the elevator episode maps onto it: 0 s already up on the platform ordering the rope cut (70) → 7-9 s an old hoist's rope snaps and the platform crashes (90) → 17 s "Don't do it!" → 21-24 s the rope is cut, the drop, the stop (the biggest peak) → 33 s the spring snaps open → 40 s every elevator's brakes grab → loop.

## Rick's round 3: 6 new references and a 13-round stills loop (Dec 3 2026)
Measured on 6 new Rick's Shorts (Diyar, Dec 3), top 62 % of the frame, 2 fps:
- **Black floor 0.09–0.17** (lifted, never crushed) and **contrast ~0.17–0.21** (soft). Ours were 0.05 and 0.27.
- **Vignette:** corners sit at 0.64–0.82 of the centre's brightness (median ~0.73); ours were 1.07 (brighter corners). The engine now has `Grade.vignette` (default 0.4 in the prop film).
- **Brightness 0.40–0.55, saturation 0.39–0.55, edge detail 3.4–6.6 %.**
- **Grass is a vivid lime lawn.** Painted grass has no ink outline on each blade (`userData.noInk`) and its normals point up, so it lights like the ground.
- **Skies:** deep saturated blue with puffy white clouds, not pale haze.
- **Flying shots fly low** over rolling hills, woods and hedgerows, never empty sky (the camera altitude was 300 m and is now 70 m).
- **Close shots:** a long lens on the face (hooks at fov ~29), the background softened (aperture 3.6), faces pop.
- **Outlines:** the set ink is thicker (`inkWidth` 1.7, about 3.4 px at 1080 wide).
- **Every background has things to read:** bunting, signs, parked vehicles, props, window panes with a view outside.
- **Stills loop:** render 5 key frames at half size (~2.5 min), set each beside a matched Rick's frame (`out/loop/compare.py`), measure, and fix the biggest gap. 13 rounds took the honest score from 6.7 to about 8.5. The gap left to 9.5 is hand-built environment density (rock walls, shelves full of props) and acting with props.

## Rick's camera, measured (Dec 6 2026, reanimate skill)
Measured with the reanimate skill's easing fitter plus a per-frame camera tracker (`scripts/camqc.py` in the kit) on 5 Rick's videos vs Wooden Horse and Propeller. Stills can't show this, which is why the stills loop never caught it.

| | Rick's (5 videos, median) | Wooden Horse | Propeller |
|---|---|---|---|
| Pan speed (% of frame width a second) | 24 (10–26) | 10 | 9 |
| Zoom speed (% a second) | 8 (5–13) | 6 | 4 |
| Share of each move done in its first quarter | 50% (39–67) | 13% | 23% |
| Moves that overshoot and settle | about half | 1 in 16 | 5 in 14 |
| Whip peak speed (% width a second, phase correlation) | ~290 (170–430) | 427 | 376 |
| Whip length | ~180 ms (67–267) | 133 ms | 133 ms |
| Whips per 10 s | 0.8–1.9 | 2.7 | 1.7 |

Rules from it:
- A shot's move **leaves the cut fast and glides in** (`easeCam` = ease-out cubic). Never ease-in-out on a move that starts on a cut: ours crept out of every cut.
- About every other shot, **land on the subject with a small overshoot** (`easeCamSettle`, ~5%).
- Travel **about 2x further** than we did: ~20% of the frame width a second, zoom ~8%/s.
- **Whips are already close** to his, a little fast and short: easeInOutSine (`easeWhip`) with the length from the aim's swing (`whipBlend`) brings the peak down (test: ~300 → ~200% width/s). Don't add more whips: we already use more than he does.
- Measuring note: the feature tracker loses its grip inside a whip's blur and misreads frame-doubled 60 fps, so whips are measured with phase correlation (camqc does this).
- **Gate:** `python3 scripts/camqc.py <render>.mp4` must pass before delivery (targets in the script).

## Rick's round 4: "The Strangest Tree of World War I" (Dec 6 2026, sent by Diyar)
66.7 s, 30 fps. Measured: brightness 0.49, saturation 0.39, contrast 0.26, edge detail 9.9% (dense: more than any earlier reference; Wooden Horse 5.1%). Camera QC passes ours (front-loaded 56%, zoom 7.9%/s, whips 360%/s × 117 ms, 2.7/10 s); pan 13%/s.
Lessons:
- **The whole premise in the first 3 s:** frame 1 is the strange act in close-up (a soldier chopping a tree), and by 1.5 s the absurd follow-up is already on screen (an airship lowering a fake tree into the stump). Show the payoff object before you explain anything.
- **The secret stays hidden on screen until "You see":** the fake tree looks exactly like the real one in every shot, so the viewer is fooled along with the enemy. The cutaway at the reveal (bark peeling open → steel tube → tunnel to the trench) is the payoff shot and gets 6-8 s.
- **Escalating doubt in three steps, each its own set:** the enemy stares at it and notices nothing; their general plans in an underground bunker and is still beaten; a patrol finds no footprints; a sniper puts 20 rounds into the trunk and "nothing happens". Each step adds a new place and new props.
- **Props everywhere, all doing something:** zeppelin, saws, lanterns, cannons, map table with pieces, mugs, periscope, ladders, sandbags. Every frame has 3+ depth layers.
- **Night = deep blue moonlight with warm lantern pools;** day = orange mud vs deep blue sky. Strong warm/cool contrast in both.
- **Special shots he uses:** a slow-motion bullet across the frame, a binocular POV (circular vignette), macro close-ups on the bark texture, the camera sinking through the ground into a lit cutaway of the tunnel.
- **Expressions:** sweat drops, X eyes for "shot", steam puffs over an angry general. A villain-side figure (pickelhaube general) reacts at the end.
