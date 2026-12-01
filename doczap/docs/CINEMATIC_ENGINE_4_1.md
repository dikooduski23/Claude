# DOC ZAP: CINEMATIC ENGINE 4.1 (permanent standard, Diyar, Dec 1 2026; replaces 4.0)

## Doc Zap house rules that sit on top of this spec (Claude Code: read these first)
1. **Phase 0: finish the Fram episode first.**
   - Fix the 3 remaining shots: the seed/fingers, the mast through the captain's face, and a strong final image that loops.
   - Recompose the final at 1080×1920. Diyar posts it himself.
2. **Never post. Never push to or pull from GitHub.** Commit locally, and update `doczap/work/<episode>/STATUS.md` after every phase so the work survives a usage limit or a shutdown.
3. **Keep the existing systems:**
   - Motion Engine (`web/kit/act.js`, `tools/motion_qc.mjs`, which must pass)
   - characters painted by the engine with about 45% scene light; faces stay paper-white
   - captions at y≈1342 (keep faces out of y 1250–1450, and heads and hats off the top edge)
   - brightness L* about 50–55
   - -14 LUFS, 1080×1920 at 60 fps
4. **Pacing inside the continuous flight:**
   - a new angle, reveal or visual idea every 1.5–3 s
   - whip-pans with motion blur are allowed as part of the flight
   - a hard cut only where a flight would be impractical
   - never fades, black frames or slideshow cuts
5. **PC limits (RTX 2060, 6 GB VRAM):** no huge textures; instance repeated objects; preview before every expensive render.
6. **Assets:** prefer free CC0 assets (Poly Haven, ambientCG). Ask Diyar before each download batch and log the sources in `doczap/blender/assets/SOURCES.md`.
7. **Save Diyar's Claude usage:**
   - reuse tested modules; never regenerate working code
   - review images as contact sheets
   - render in the background
8. **The Rick's references** are in `doczap/docs/ref/ricks/`, and your earlier study of them is in `doczap/docs/STYLE.md`.
9. **Facts stay verified;** never invent history for looks.

---

DOC ZAP — CINEMATIC ENGINE 4.1

1. PRIMARY OBJECTIVE

Permanently upgrade the Doc Zap Blender production engine to achieve comparable visual and cinematic quality to the supplied Rick’s Clips reference videos.

Study the following references thoroughly:

* Why Sailors Carried Storm Oil
* Why Perfect Railroads Don’t Work
* The Ancient Jar That Warned an Empire

Analyze their environment construction, character design, camera movement, lighting, colors, bloom, textures, animation timing, physical interactions and educational storytelling.

Target at least 90% of their perceived production quality while maintaining Doc Zap’s original artistic identity.

Do not directly copy their characters, assets or compositions.

Our visual identity must be:

Expressive flat 2D cartoon characters inside beautiful, colorful, stylized 3D worlds.

Everything must be produced using our existing Claude Code and Blender workflow.

2. STYLIZED 3D WORLD ENGINE

Do not aim for photorealism or unnecessarily complex AAA environments.

The supplied Rick’s Clips videos are the primary visual benchmark.

Build environments featuring:

* Clean stylized 3D geometry.
* Colorful and moderately detailed textures.
* Rounded and beveled edges.
* Attractive architectural details.
* Rich environmental composition.
* Believable spatial depth.
* Soft shadows.
* Stylized natural landscapes.
* Detailed story-relevant objects.
* Beautiful atmospheric lighting.

Construct complete locations that support camera movement from multiple angles.

Every environment must contain a foreground, middle ground and background.

For ships, create wooden planks, railings, stairs, ropes, masts, sails, cabins, barrels, windows and surrounding animated water.

For palaces, create decorative columns, arches, patterned floors, curtains, furniture, ornamental walls, chandeliers and windows.

For landscapes, create stylized terrain, hills, mountains, trees, vegetation, pathways and distant structures.

For historical cities, create buildings, streets, markets, doors, windows, rooftops and background activity.

Use reusable modular assets and procedural variation.

Avoid overly realistic textures, unnecessary microscopic details, excessive geometry and expensive effects that do not noticeably improve the final animation.

The world should look like a beautifully designed animated film, not a photograph.

3. STRICT 2D CHARACTER SYSTEM

All Doc Zap characters must remain genuine flat 2D cartoons inside the 3D world.

Preserve:

* Large paper-white rounded heads.
* Thick dark ink outlines.
* Simple dot or oval eyes.
* Highly expressive eyebrows.
* Animated cartoon mouths.
* Thin black stick arms and legs.
* Simple rounded bodies.
* Flat-colored historical clothing.

Do not create sculpted 3D characters, realistic human models or Pixar-style figures.

Improve facial appeal, outfit designs, silhouettes, emotional expressions and character personalities.

Use separate articulated components for the head, face, torso, clothing, arms, legs, hands and accessories.

Use character sheets that Claude builds in the Doc Zap engine and Diyar approves (ChatGPT only gives written suggestions through the shared workspace).

Characters must remain recognizable from episode to episode.

4. 2D CHARACTERS INSIDE 3D SPACE

Position the 2D characters directly inside the Blender world using articulated planar rigs or controlled camera-facing systems.

Maintain:

* Correct world-space positions.
* Accurate perspective scaling.
* Ground contact.
* Correct depth occlusion.
* Contact shadows.
* Physical interaction with 3D objects.
* Stable facial readability.
* Subtle environmental color influence.

Characters must never appear as floating stickers.

A character behind a table must be correctly obscured by the table.

A character pulling a rope must maintain believable hand-to-rope contact.

A character walking on stairs must remain connected to the stair surfaces.

Preserve the flat 2D appearance regardless of camera movement.

5. PROFESSIONAL CHARACTER ANIMATION

Characters must feel alive throughout every scene.

Implement permanent reusable animation systems for:

* Walking and running.
* Natural idle movement.
* Breathing.
* Blinking.
* Eye direction.
* Head tilting.
* Weight shifting.
* Pointing and gesturing.
* Talking and laughing.
* Thinking.
* Holding objects.
* Pulling and pushing.
* Emotional reactions.
* Character-to-character interactions.

Apply anticipation, follow-through, acceleration, impact, recovery and secondary movement.

Characters should react naturally to events rather than standing motionless during narration.

Background characters must have independent movement and reaction timing.

Eliminate foot sliding, floating limbs, detached hands, unnatural stretching, robotic movement and frozen expressions.

Use believable physical movement while preserving exaggerated cartoon personality.

6. FACIAL EXPRESSION ENGINE

Develop a reusable expression library including:

* Confident grin.
* Smug smirk.
* Neutral.
* Happy.
* Laughing.
* Shocked.
* Angry.
* Worried.
* Thinking.
* Confused.
* Determined.
* Terrified.
* Annoyed.
* Suspicious.
* Exhausted.
* Triumphant.

Use separately animated eyes, eyebrows and mouths.

Expressions must be highly readable on mobile screens.

Animate emotional reactions with appropriate timing and smooth changes.

Characters must communicate personality and emotion even without narration.

7. CONTINUOUS CINEMATIC CAMERA ENGINE

Camera movement is one of our highest priorities.

The camera must feel alive from the beginning of the video until the final frame.

Create the illusion of one continuous cinematic journey.

Do not keep the camera completely stationary during ordinary scenes.

Use subtle movement during dialogue and more dynamic movement during action, discovery and environmental reveals.

Implement:

* Smooth dolly movements.
* Cinematic tracking.
* Crane movements.
* Controlled camera orbits.
* Aerial flyovers.
* Ground-level gliding.
* Object-following cameras.
* Cinematic push-ins and pullbacks.
* Foreground parallax.
* Smooth focus changes.
* Continuous spline-based camera paths.
* Controlled acceleration and deceleration.
* Stable camera orientation.

The camera must actively communicate the story.

Follow moving objects.

Reveal important details progressively.

Travel around characters.

Explore the environment.

Move inside scientific mechanisms.

Show the scale of buildings, landscapes, ships and structures.

Avoid random camera motion, excessive shaking, uncontrolled spinning and sudden direction changes.

Never sacrifice storytelling clarity merely to keep the camera moving.

8. SEAMLESS SCENE-TO-SCENE CAMERA FLIGHT

When the story changes scenes, create the feeling that the camera is traveling into the next location.

Use cinematic movements such as:

* Flying through windows.
* Traveling through doorways.
* Gliding past foreground objects.
* Flying above rooftops.
* Following characters.
* Following moving objects.
* Traveling across landscapes.
* Moving through smoke or clouds.
* Diving into water.
* Entering a map.
* Moving inside a mechanical object.

For geographically disconnected locations, conceal scene changes behind foreground objects, smoke, darkness or other motivated visual elements.

Maintain consistent apparent movement, direction and framing.

Avoid visible hard cuts, black screens and ordinary slideshow transitions wherever practical.

Unlike the references, which sometimes use conventional cuts, Doc Zap should establish continuous camera flight as its own signature.

Do not make transitions unnecessarily long.

9. CINEMATIC CAMERA ANGLES

Select camera angles according to the story.

Use low angles for powerful characters and enormous objects.

Use high angles to reveal danger, geography and scale.

Use close-ups for emotional reactions.

Use macro shots for important mechanisms.

Use wide shots to reveal detailed environments.

Use aerial perspectives to explain movement across large locations.

Use foreground objects to create depth and cinematic framing.

Apply depth of field carefully.

Important characters and objects must remain clearly readable.

Every camera angle must be intentionally composed for vertical short-form videos.

10. STYLIZED CINEMATIC LIGHTING

Match the beautiful lighting quality of the supplied reference videos.

Create reusable lighting presets for:

* Bright colorful daylight.
* Warm golden sunsets.
* Pink and orange skies.
* Blue nighttime environments.
* Stormy oceans.
* Candlelit interiors.
* Warm historical palaces.
* Forests and landscapes.
* Scientific close-ups.

Implement:

* Soft shadows.
* Warm highlights.
* Cool environmental shadows.
* Directional sunlight.
* Ambient illumination.
* Subtle rim lighting.
* Volumetric light rays.
* Atmospheric haze.
* Reflections.
* Soft environmental lighting.
* Motivated lantern and candlelight.

Lighting should create depth and atmosphere without making the environment look photorealistic.

Preserve bright, readable cartoon faces.

Avoid dark empty scenes, flat lighting, overexposed highlights and unnatural glowing materials.

11. BLOOM, GLOW AND ATMOSPHERIC EFFECTS

Develop a permanent cinematic compositor.

Include:

* Soft bloom around bright light sources.
* Warm candle and lantern glow.
* Sunlight glare.
* Atmospheric haze.
* Floating dust particles.
* Volumetric light shafts.
* Subtle motion blur.
* Controlled depth of field.
* Smoke and mist.
* Beautiful sunset gradients.

Bloom should resemble the soft cinematic glow seen in the supplied reference videos.

Do not make the entire scene blurry or excessively bright.

Maintain sharp character outlines and clear environmental details.

Effects should improve atmosphere, not hide poor environment construction.

12. COLOR DIRECTION

Use rich, beautiful, stylized colors.

Create distinct color palettes for each environment and emotional situation.

Examples:

Daylight: bright blue skies, vibrant vegetation, warm natural surfaces.

Sunset: orange, pink, purple and golden highlights.

Night: deep blue and purple shadows with warm lanterns.

Palace interiors: gold, burgundy, warm brown and cream.

Ocean scenes: rich blue, turquoise, white foam and colorful wooden ships.

Historical landscapes: colorful terrain with atmospheric distance.

Avoid washed-out gray colors, unrealistic neon saturation and excessive orange grading.

The colors should feel artistic, energetic and cinematic.

13. LIVING WORLD ANIMATION

Environments must not remain completely static.

Animate appropriate environmental elements:

* Ocean waves.
* Water reflections.
* Foam and splashes.
* Trees and grass.
* Clouds.
* Flags and sails.
* Curtains.
* Ropes.
* Lanterns.
* Smoke.
* Fire.
* Rain.
* Snow.
* Dust particles.
* Background crowds.
* Machinery.
* Moving vehicles and ships.

Use stylized visual effects rather than unnecessarily expensive photorealistic simulations.

The movement must be convincing, visually pleasing and appropriate to the environment.

14. EDUCATIONAL VISUALIZATION SYSTEM

Study how the references explain scientific and historical mechanisms visually.

Build reusable systems for:

* Animated 3D maps.
* Internal mechanical demonstrations.
* Cross-sections.
* Transparent object reveals.
* Animated force arrows.
* Moving mechanisms.
* Scale comparisons.
* Scientific experiments.
* Historical reconstructions.
* Before-and-after visualizations.

Integrate these explanations into cinematic camera movement.

For example, move the camera toward an object, reveal its internal mechanism, follow the moving components and then glide back into the environment.

Avoid static diagrams whenever an animated demonstration would explain the concept better.

Ensure scientific and historical accuracy.

15. VISUAL STORYTELLING

Every second must contribute to the story.

Start immediately with an unusual event, interesting character, dangerous situation or mysterious object.

Reveal information through camera movement, character reactions, environmental changes and physical actions.

Synchronize important visual events with narration.

Avoid characters simply standing while the narrator explains everything.

Make every scene visually engaging.

Maintain curiosity until the final revelation.

The viewer should understand the basic story even without sound.

16. REUSABLE ENGINE ARCHITECTURE

Upgrade our existing engine instead of rebuilding everything for every episode.

Create permanent reusable modules for:

* Stylized 3D environments.
* Modular environment assets.
* 2D character rigs.
* Character clothing.
* Facial expressions.
* Character movements.
* Physical interactions.
* Camera choreography.
* Seamless camera transitions.
* Lighting presets.
* Bloom and compositing.
* Environmental effects.
* Educational visualizations.
* Rendering and quality control.

Maintain a reusable asset library.

Separate episode-specific content from the core engine.

Preserve all working features and previous episodes.

Create a backup or version-control checkpoint before major modifications.

Document permanent production standards in CLAUDE.md.

Optimize Claude token consumption through reuse of existing tested systems.

17. RENDERING OPTIMIZATION

Inspect my actual PC hardware and Blender installation.

Choose Eevee or Cycles according to the visual requirements and available performance.

Do not use computationally expensive photorealistic rendering when stylized materials and lighting can achieve the desired result.

Prioritize artistic quality, smooth animation and efficient rendering.

Use:

* GPU rendering where supported.
* Asset instancing.
* Optimized geometry.
* Reusable materials.
* Texture caching.
* Efficient shadows.
* Appropriate sampling.
* Cached simulations.
* Optimized volumetric effects.

Final delivery target:

* 1080 × 1920.
* Vertical 9:16.
* 60 FPS.
* Clean antialiasing.
* High-quality video encoding.
* Consistent lighting and colors.

Create low-resolution previews before final rendering.

18. MANDATORY 10-SECOND BENCHMARK

Before producing the next full episode, create an original 10-second test animation.

Use a beautiful stylized historical harbor environment.

Include detailed wooden ships, colorful architecture, animated water, barrels, ropes, docks, warm sunset lighting and expressive flat 2D characters.

Begin with the camera gliding close to the water.

Move alongside the harbor and reveal the environment.

Rise toward a Doc Zap character performing an expressive physical action.

Continue gliding past the character and through a doorway into a beautifully lit interior.

Finish with an interesting visual revelation.

The test must demonstrate:

* Stylized 3D world construction.
* Genuine flat 2D characters.
* Continuous camera movement.
* Seamless scene-to-scene flight.
* Natural character animation.
* Physical interaction.
* Beautiful colors.
* Cinematic lighting.
* Soft bloom.
* Atmospheric depth.
* Environmental movement.

This must be a real Blender-rendered animation, not generated concept images or separate static frames.

19. QUALITY ACCEPTANCE

Compare the rendered benchmark with the supplied Rick’s Clips videos.

Evaluate:

* Environment construction and detail: 20%.
* Camera choreography: 20%.
* Character design and animation: 15%.
* Lighting and atmosphere: 15%.
* Materials and textures: 10%.
* Colors, bloom and visual effects: 10%.
* Visual storytelling: 10%.

Target a subjective weighted quality score of at least 9/10 relative to the references.

Do not claim success based only on working code.

Inspect actual rendered frames and continuous playback.

Identify and correct obvious artistic and technical weaknesses.

Final approval belongs to the project owner.

20. IMPLEMENTATION PRIORITIES

First, audit the existing engine.

Then prioritize improvements in this order:

1. Stylized 3D environment construction.
2. Continuous cinematic camera choreography.
3. Seamless scene-to-scene flight.
4. Expressive 2D character design.
5. Natural character movement.
6. Lighting, colors and bloom.
7. Environmental animation.
8. Educational visualizations.
9. Rendering optimization.
10. Benchmark validation.

Do not begin rendering the next complete episode until the benchmark has been inspected and approved.

FINAL DIRECTIVE

We do not need photorealistic AAA environments.

We need beautifully constructed, colorful, stylized 3D worlds with the artistic depth, environmental detail, camera choreography and cinematic atmosphere demonstrated in the supplied Rick’s Clips references.

Keep our characters strictly 2D.

Make the world alive.

Make the characters expressive.

Make the camera glide continuously.

Make the lighting beautiful.

Make every scene visually interesting.

Achieve comparable professional quality while establishing Doc Zap’s own artistic identity.

This is our permanent production standard:

DOC ZAP — CINEMATIC ENGINE 4.1.