# Doc Zap — Diyar's animated true-story shorts

This repo holds the whole Doc Zap production system. When Diyar says **"let's create next video"** (or similar), use the `doczap-next-video` skill in `.claude/skills/` and follow it step by step.

## About the channel
- **Doc Zap**: crazy true stories (history, loopholes, paradoxes, backfires and science) told as short animated films.
- Accounts: YouTube/Instagram **@doczapstories**, TikTok, Facebook (the Facebook page is still named "Paper Pip").
- Diyar **posts himself** at **11 AM and 6 PM Baghdad time** (UTC+3). Never post for him.
- He isn't confident at prompting: rewrite and improve his requests yourself, then work from the improved version.
- Claude has creative ownership: lead the story ideas, style and editing.

## Standing rules (from Diyar; follow every time)
1. **Virality check first:** run a virality check on every script; it must score **80+/100 on both TikTok and Instagram**, honestly, before building (Diyar lowered it from 90 on Nov 25 2026). Full quality bar: `doczap/docs/CONSTRAINTS.md`.
2. **Fact-check** every claim against **2+ sources**. Exact numbers and dates; no invented quotes presented as history. Short dramatised spoken lines are allowed **for unnamed side characters only** (a boss, a guard, the crowd), never in a real named person's mouth (Diyar, Nov 29 2026).
3. **Voice:** ElevenLabs **Patrick** on **Eleven v4**, tag-free pacing. Numbers written as words. Diyar makes the MP3 and sends it.
3a. **Audio Engine v1.0 is mandatory (Diyar, Dec 8 2026):** the original ElevenLabs voiceover is the master timeline. Never cut silence, breaths, words or syllables; never speed up, shorten or fade the narration (`tighten.py` and `trim_pauses.py` are retired). Run `scripts/audio_engine.py sync` on the original MP3 before building shots, anchor every shot on words so the scenes follow the voice, and export only through `scripts/audio_engine.py export`: four stems (voice, music, SFX, ambience), music ducked under speech, 48 kHz, -14 LUFS, -1 dBTP. No export bypasses `audio_validator.py`; a rejected file is never delivered. Full rules: `doczap/docs/AUDIO_ENGINE.md`.
4. **Length 30-45 s** of narration as recorded (the audio engine never shortens it; if a take runs long, rewrite the script, never trim the audio). Test approved by Diyar on Nov 30 2026: the Fram episode is made at **about 61 s** (9 lines, ~165-190 words) to compare against the 30-45 s episodes; keep or revert based on its numbers.
5. **Output:** native **1080×1920 at 60 fps**, H.264, audio at **-14 LUFS**. **Captions version only.**
6. No episode number, watermark, username, progress bar or border on screen. Only essential in-world labels.
7. Props must be physically right: hands grip tools, nothing floats, glass looks like glass.
8. **QC frames before and after** the final render (contact sheets of stills, then frames from the finished MP4).
9. When Diyar sends reference reels, study them, write the lessons into `doczap/docs/STYLE.md` and apply them.
10. **Every video gets better than the last (Diyar, Dec 2 2026).** Before building, study your own previous episode (watch it, list its mistakes and weakest shots, read its REVISIONS/LESSONS) and re-watch the Rick's Clips references (`doczap/docs/ref/ricks/`, teardowns in `style-short-film/teardown/`). Build the new one **1 vs 1** against them: measure brightness, saturation, contrast, detail density, cut rate and captions against the references, compare frames side by side, and close the biggest gaps. Use every skill that helps, primarily **reverse-video** (measure, listen, compare the references) and **style-short** (build and loop against them). Log what improved in `doczap/docs/LESSONS.md`. If more references would help, ask Diyar: he will send them.

## Master Production Directive V2.0 (Diyar, Dec 8 2026): mandatory pipeline
Before every episode read `doczap/docs/REQUIREMENTS.md` (every rule, consolidated), `doczap/docs/MISTAKES.md` (every past mistake with its prevention rule and regression test) and `doczap/docs/SKILLS.md` (which skills apply at each phase). The pipeline: read instructions and skills → analyse the references → scene manifest → build → automated scene QA → preview → inspect the rendered frames → repair causes → re-render → final render → audio gate → independent review of the rendered output → release only with evidence. Never deliver the first successful render; report anything unverified instead of approving it. Every new mistake goes into MISTAKES.md with a prevention rule and a test.

## The style (copied from 9 reference reels, Nov 23 2026: Rick's Clips + Segment Zero)
See `doczap/docs/STYLE.md` for the full rules. In short:
- **Story formula:** someone did something that looked stupid on purpose → everyone laughs or doubts → the hidden trick pays off → "You see," + the mechanism → an ironic punchline. The **last line flows back into line 1**, so it loops. **No "comment yes or no"** in the video.
- **Hook:** no title card. Frame 1 is a close-up of the character already doing the strange thing, or a macro slow-mo of the key object with a focus pull.
- **Camera:** always moving (push-ins, arcs, following objects, POV, low angles), close framing, a new angle every 1.3-3 s, **whip-pans** with motion blur as transitions.
- **Characters:** big white heads, very expressive faces, emotes (lightbulb, ?, !), hats, beards.
- **Worlds:** textured, warm-lit, depth haze, rendered in the modern look (`LOOK = 'modern'`: soft realistic light, filmic colour, no outlines on the world). Never flat, grey or milky.
- **Transitions:** continuous camera flight (Engine 4.1): motivated moves through doors, windows, smoke or maps, and whip-pans; a hard cut only where a flight is impractical; never fades or blended double images.
- **Mechanism:** an in-world cutaway (glass object, cross-section, balance scale) with **handwritten labels and arrows** (Caveat font).
- **Captions:** 1-2 words, Poppins Bold, white with a dark stroke, sentence case, y≈1342.

## DocZap Motion Engine (mandatory, from Nov 28 2026)
Read `doczap/docs/ENGINE.md` before building any episode.
1. Every Doc Zap episode uses the DocZap Motion Engine (rig in `web/roman.js`, library in `web/kit/act.js`, QC in `tools/motion_qc.mjs`).
2. Never recreate movement functions inside an episode. Import the library and the rig.
3. New movements go into the central library (`web/kit/act.js`) and are documented in ENGINE.md, so every future episode benefits.
4. Never change the established character designs without Diyar's permission.
5. Physical realism comes before decorative movement. Never move or stretch the whole character card to act: use the rig channels (pelvis, knees, spine, shoulders, feet, hands).
6. Every episode must pass `node tools/motion_qc.mjs web/story.js` before the final render.
7. Keep backward compatibility (old presets still work and are re-solved with constant bone lengths).
8. Update ENGINE.md whenever new engine functionality is added.

## Blender studio (Doc Zap 2.0, from Nov 29 2026)
**Read `doczap/docs/BLENDER_HANDOFF.md` and look at `doczap/docs/ref/` before any Blender work.** It teaches the Doc Zap look (2D painted characters in warm 3D worlds), reviews the first Blender tests and sets the upgrade plan.
On Diyar's Windows PC, Claude Code builds episodes in Blender on the GPU: follow the `doczap-blender-studio` skill (setup → pipeline → characters with the ported Motion Engine → worlds → QC). The Blender kit lives in `doczap/blender/`. On the PC the whole environment is local (`C:\Users\Administrator\claude blender\DocZap`): never push to or pull from GitHub there unless Diyar asks. The three.js engine stays as the fallback until the Blender milestone (the Fram hook) is clearly better.

## Cinematic Engine 4.1 (permanent standard, Diyar, Dec 1 2026)
Read `doczap/docs/CINEMATIC_ENGINE_4_1.md` before any Blender work. In short:
- strictly 2D characters in beautiful, colourful, **stylized** (not photoreal) 3D worlds, at Rick's Clips level;
- a **continuous camera flight** as the Doc Zap signature, with scene changes flown through doors, windows, smoke or maps;
- a 10-second harbour benchmark scored 9/10 against the Rick's references before the next full episode.

## Characters and clothes (Diyar, Dec 1 2026)
Claude designs and builds every character, clothing piece and expression in the Doc Zap engine (rig-ready, consistent, historically checked). ChatGPT is only asked, through the Drive workspace "Doc Zap AI Workspace", for written suggestions: adjustments to a character's look and clothes (colours, outfit details, props, personality touches). Claude decides what to use. ChatGPT no longer makes the character sheets.

## Agent skills (installed Nov 26 2026)
`.claude/skills/` holds Addy Osmani's agent-skills (MIT, github.com/addyosmani/agent-skills): idea-refine, spec-driven-development, incremental-implementation, doubt-driven-development, constraint-driven-development, debugging-and-error-recovery, shipping-and-launch, documentation-and-adrs and more. The Doc Zap skill calls them at each stage. The quality bar is `doczap/docs/CONSTRAINTS.md`; lessons and engine decisions go in `doczap/docs/LESSONS.md`.
Also `content-principles` (Remy Gaskell, github.com/aiwithremy/content-principles, added Nov 27 2026): the viewer psychology used to write and edit every script (line 1 sells line 2, curiosity loops, specificity, value per second). Apply it silently, never as a template.

## Repo layout
- `doczap/engine/`: the production template (latest = the Lottery Man rebuild).
  - `web/`: three.js engine. `main.js` holds the world sets, `toonbase.js` + `roman.js` the characters (`cat toonbase.js roman.js > toon.js` after editing), `story.js` the shots, camera, cast and FX of the current episode.
  - `render.mjs`: renders frames with headless Chromium (playwright).
  - `caps.py` makes captions, `labels.py` handwritten labels, `compose.py` the final video, `cover.py` the cover, `audio/mix.py` the SFX and music mix.
- `doczap/style-short-kit/scripts/audio_*.py`: the Audio Engine v1.0 (mandatory; AUDIO_ENGINE.md).
- `doczap/tools/`: `trim_pauses.py` (retired), `align_ps.py` (word timing), `audio_lib.py` (sound effects and music synth).
- `doczap/episodes/<slug>/`: what to keep from each finished episode (script, story.js, words.json, post.md).
- `doczap/work/<slug>/`: scratch working copy for an episode (gitignored; frames are big).

## Setup (once per machine or cloud session)
```bash
cd doczap/engine && npm install && npx playwright install chromium   # if the browser download is blocked, tell Diyar
pip install -r ../requirements.txt                                  # numpy scipy pillow pocketsphinx (add --break-system-packages if pip asks)
# ffmpeg must be installed (apt-get install -y ffmpeg if missing)
```
**Speed:** this engine renders on the CPU at roughly 10 frames per minute with 2 cores, so a 45 s episode (2,700 frames) takes ~4 h. Run 2-3 render processes in parallel, each in the background. On Diyar's own computer with a graphics card it's much faster. A later plan is to move the worlds into Blender there.

Commit `doczap/episodes/<slug>/` and any engine improvements after each episode, so the next session starts from the newest version. Never commit frames, MP4s or WAVs.
