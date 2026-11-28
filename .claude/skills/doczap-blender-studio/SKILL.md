---
name: doczap-blender-studio
description: Use when Diyar says "set up the Doc Zap Blender studio" (or similar), or when building a Doc Zap episode in Blender on his Windows PC: install and verify Blender, build the 2D-in-3D pipeline, port the characters and Motion Engine, render on the GPU, QC and deliver.
---

# Doc Zap Blender Studio (Doc Zap 2.0)

Goal: move Doc Zap's worlds, characters and camera from the CPU three.js engine into Blender on Diyar's PC, so episodes render on the graphics card in minutes, with real lighting, haze, depth of field, motion blur, rigged 2D-in-3D characters and rich textured sets, much closer to the Rick's Clips reference *quality* while keeping Doc Zap's own identity (see `doczap/docs/STYLE.md`, LESSONS.md and "use Rick as a reference, not a target").

**Run this from Claude Code on Diyar's PC** (Windows, PowerShell), in the folder `C:\Users\Administrator\claude blender\DocZap` ("a new start", Diyar Nov 29 2026). **The environment lives on his PC, not on GitHub** (Diyar, Nov 29 2026): the project files were copied straight into that folder; work, renders and history all stay local. Use a local git repo only for history (`git init` once, commit after each phase); never push, pull or clone from GitHub unless Diyar asks. Every Doc Zap rule still applies: `CLAUDE.md`, `doczap/docs/CONSTRAINTS.md`, the Motion Engine rules (`doczap/docs/ENGINE.md`), never post for Diyar. Ask before installing anything that isn't listed here. Show Diyar a still before any long render.

## Phase 0: the machine (report to Diyar before installing)
```powershell
Get-CimInstance Win32_VideoController | Select Name,AdapterRAM,DriverVersion
nvidia-smi                      # if NVIDIA: VRAM, driver, CUDA version
Get-CimInstance Win32_Processor | Select Name,NumberOfCores
(Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory/1GB
Get-PSDrive -PSProvider FileSystem
```
Needs: about 20 GB free; any NVIDIA RTX / AMD RX 6000+ / Intel Arc is fine (Cycles: OptiX/CUDA/HIP/oneAPI; EEVEE: any modern GPU). Tell Diyar the card and free space in one short message.

## Phase 1: install (after Diyar says yes)
```powershell
winget install --id BlenderFoundation.Blender -e      # latest stable Blender
winget install --id Gyan.FFmpeg -e                    # if ffmpeg is missing
winget install --id Python.Python.3.12 -e             # if python is missing (for the tools)
winget install --id Git.Git -e                        # only for local history (no GitHub)
cd "$env:USERPROFILE\claude blender\DocZap"; pip install -r doczap\requirements.txt
git init; git add -A; git commit -m "Doc Zap 2.0 start"   # local only, never push
```
Verify: `blender -b --factory-startup --python-expr "import bpy; print(bpy.app.version_string)"`. Find blender.exe under `C:\Program Files\Blender Foundation\` if it isn't on PATH, and save that path in `doczap/blender/config.json`. The old Nov 26 folder `claude blender\Claude` stays untouched (a backup).

## Phase 2: the pipeline (`doczap/blender/`)
- `dz.py`: the kit (from Nov 26: toon/ink materials, primitives, world, sun, camera, render). Upgrade it to the **modern look** (STYLE.md, ADR-002): Filmic/AgX view transform tuned to the measured grade, soft shadows, volumetric haze, bloom/glare, DoF, motion blur. Keep the ink outline on characters only, not on the world.
- One scene script per shot is built from a shot table (`episodes/<slug>/shots.py`): set, cast, camera path (keyframed, eased, always moving; whip-pans with real motion blur), lights, labels.
- Render: `blender -b scene.blend --python build.py -- --frames a-b --out plates/` with EEVEE for previews and Cycles (GPU, denoised) for finals. Use 1080×1920, 60 fps.
- Captions, handwritten labels, voice, music and compose stay in the existing Python tools (`caps`, `labels.py`, `audio/mix`, `compose_final.py`).

## Phase 3: characters (2D in 3D)
- Rebuild the cast style (big white heads, thin black limbs, flat clothes, thick ink) as **Grease Pencil** characters on a billboard rig, or as flat mesh cards with armatures. Pick whichever passes the QC better in a one-shot test.
- Armature: pelvis, spine, neck/head, two-bone arms and legs with IK, hand and foot targets; the bone lengths are fixed.
- **Port the Motion Engine** (`web/kit/act.js` → `doczap/blender/motion.py`): idle3 (breathing, weight shifts), strike3, cough3, shiver3, rubHands3, lookSeq, walk3 (foot lock), driving bone channels with the same names. Face expressions are a library of drawings switched per frame.
- Props parent to hand bones (grip constraint). Feet use IK targets locked to the floor during stance.

## Phase 4: worlds
- A reusable set kit (rooms, streets, ships, ice, shore, lab, space) with free CC0 textures and HDRIs (Poly Haven). Ask Diyar before each download batch and record the source in `doczap/blender/assets/SOURCES.md`.
- Lighting presets measured against `doczap/docs/reference_metrics.json` with `tools/measure.py` (render stills → measure → fix the biggest gap → repeat, keeping v1…vN).

## Phase 5: QC (automatic, before every full render)
- Motion QC on the bone data: foot slide, bone length, reversed joints, snaps, collisions, floating (same thresholds as `tools/motion_qc.mjs`).
- Frame checks: project head bones to screen → **no caption over a face** (y 1250–1450 band) and **no hat/head touching the top edge**; detect texture flicker (frame-to-frame diff spikes in static areas); flag unscripted extras.
- Look: measure.py on the stills; watch.py on the final MP4; a short motion preview clip to Diyar before the full render.

## First milestone (do this before converting anything else)
Rebuild the **hook shot of the Fram episode** (`/doczap/episodes/fram` script: a round-hulled ship sailing into pack ice at sunset, the captain at the bow) in Blender. Render one still + a 3 s clip and send Diyar three images side by side: three.js version, Blender version, a Rick's Clips reference frame, plus the measure.py table. Only move the whole pipeline when the Blender one is clearly better.

## Record everything
Engine decisions go in `doczap/docs/LESSONS.md` (short ADRs). Update `doczap/docs/ENGINE.md` when the Blender rig replaces the three.js rig. Commit locally after each phase (never push; never frames, MP4s, WAVs or downloaded asset packs).
