# Doc Zap production requirements registry
Consolidated on Dec 8 2026 from the actual files: CLAUDE.md, doczap/docs/{CONSTRAINTS, STYLE, LESSONS, ENGINE, AUDIO_ENGINE, CINEMATIC_ENGINE_4_1}.md, the doczap-next-video skill, the memory file (/preferences.md) and Diyar's **Master Production Directive V2.0** (Dec 8 2026). Every episode is checked against this list. Never weaken a line without Diyar's permission. Where lines conflict, the latest explicit instruction wins, and the conflict is noted.

## Story and script
| # | Requirement | Source |
|---|---|---|
| S1 | Formula: a stupid-looking act on purpose → doubt → the trick pays off → "You see," + the mechanism → an ironic punchline that loops into line 1. No comment call-to-action. | CLAUDE.md, STYLE |
| S2 | Fact-check every claim against 2+ sources; exact numbers; no invented quotes for real named people. Dramatised lines only for unnamed side characters. A fresh-context doubt review of the claims. | CLAUDE.md rule 2, skill |
| S3 | Virality-predictor 80+ on TikTok **and** Instagram, scored honestly, never rounded up. | CLAUDE.md rule 1, memory |
| S4 | 30-45 s of narration as recorded (about 110-135 words). Never trim the audio to fit. | CLAUDE.md rule 4, AUDIO_ENGINE |
| S5 | Every sentence has an intentional visual. A **scene manifest** before animation (segment, duration, objective, actions, expressions, environment, props, camera, lighting, SFX, transition, skills). | Directive V2.0 §9 |
| S6 | Mass-relatable topics, unnamed heroes, little-known; never a repeat; check demand (vidIQ). | skill, STYLE |

## Audio (Audio Engine v1.0)
| # | Requirement | Source |
|---|---|---|
| A1 | The original ElevenLabs voice is the master timeline: never cut, sped up, shortened, faded or interrupted. | CLAUDE.md 3a, Directive §10 |
| A2 | `audio_engine.py sync` before building shots; every shot anchored on words. | AUDIO_ENGINE |
| A3 | Four stems (voice, music, SFX, ambience), music ducked under speech, 48 kHz, -14 LUFS, ≤ -1 dBTP. | AUDIO_ENGINE. *Conflict:* CONSTRAINTS says TP ≤ -1.5 and music 20 dB under. The engine (Dec 8) is later: -1 dBTP and 15 LU, but exports currently land at -1.45 dBTP, which satisfies both. |
| A4 | Export only through `audio_engine.py export`; a rejected file is never delivered. | CLAUDE.md 3a |
| A5 | No sound effects by default; the music bed under the voice. | Diyar, Dec 2 (STYLE) |

## Picture and style
| # | Requirement | Source |
|---|---|---|
| P1 | 1080×1920, 60 fps, H.264, captions version only. No episode number, watermark, username, progress bar or border. | CLAUDE.md 5-6 |
| P2 | Hook: frame 1 is the strange act in close-up; the whole premise is on screen within about 1.5 s. | STYLE (round 4) |
| P3 | Captions: 1-2 words, Poppins Bold, white with a dark stroke, sentence case, no caption under 0.2 s. Numbers merged ("2005", "$70 million"). | CLAUDE.md, CONSTRAINTS |
| P4 | 2D white-headed characters in warm, stylised, dense 3D worlds: 3+ depth layers, props that do something, motivated light, contact shadows, no black voids, no missing surfaces, no placeholder props, **signs readable when their text matters**. | CLAUDE.md, STYLE, Directive §7 |
| P5 | Look against Rick's: lifted blacks ~0.08, contrast 0.2-0.26, saturation rich but not neon, detail density close to the references. **No excessive bloom or vignette.** | STYLE, Directive §7. *Conflict:* v2 used vignette 0.85 to match Rick's corner falloff; the directive bans extreme vignetting. The directive is later: cap the vignette at ~0.5 and get the falloff from motivated light instead. |
| P6 | Mechanism shown as an in-world cutaway with handwritten Caveat labels and arrows; a label never cut off. | CLAUDE.md, LESSONS |
| P7 | Every video better than the last: study the previous episode, run the 1-vs-1 loop against Rick's (measure plus side-by-side), and log it in LESSONS.md. | CLAUDE.md rule 10 |

## Characters and interaction
| # | Requirement | Source |
|---|---|---|
| C1 | Never change established designs without permission; consistent identity, face, proportions, clothes, palette, outline and height per character (asset registry in the episode's film.ts cast block). | CLAUDE.md, Directive §8 |
| C2 | Alive: breathing, blinking, weight shift, anticipation, follow-through, eye tracking, motivated expressions, eased pose changes (no pops). | CONSTRAINTS, Directive §4 |
| C3 | Prohibited: unnatural leaning, floating, sliding feet, detached limbs, frozen poses, passing through objects, whole-card rotation as acting. | CLAUDE.md Motion Engine 5, Directive §4 |
| C4 | Props: hands grip or support the object; it follows the hand's attachment point; posture shows weight; no penetration (e.g. a sack through a head), no floating props, contact shadows. | CLAUDE.md rule 7, Directive §5 |

## Camera
| # | Requirement | Source |
|---|---|---|
| K1 | Always moving with purpose: front-loaded moves (easeCam), about every other move lands with a small overshoot, travel ~20 % of the frame width a second, a new angle every 1.3-3 s, sine whips with the length from the swing, and `turn` on swings > 100°. | STYLE (reanimate), LESSONS |
| K2 | Prohibited: camera inside geometry, foreground blocking the action, accidental cropping, excessive close-ups or zoom, random shake, excessive blur. Every important action clearly visible. | Directive §6, LESSONS |
| K3 | Continuous camera flight between connected scenes where it fits (doors, windows, smoke, maps). | CINEMATIC_ENGINE_4_1 |

## Process and QA gates
| # | Requirement | Source |
|---|---|---|
| Q1 | Read all instructions and skills first; document the skills applied (SKILLS.md). | Directive §1-2 |
| Q2 | QC frames before and after the render; scan every frame (black, white, jumps); watch the whole video. | CLAUDE.md rule 8, LESSONS |
| Q3 | Automated scene QA (camera collision, subject visibility, cropping, floating, prop intersections) before the full render. | Directive §6, §11 |
| Q4 | Independent review of the rendered output (a separate agent or pass), not of the code. | Directive §12 |
| Q5 | Every mistake goes into MISTAKES.md with root cause, prevention rule, regression test and status. | Directive §13 |
| Q6 | Scores (9/10 targets; 10/10 for continuity, narration, sync and compliance) only with evidence; any unresolved critical defect blocks release. | Directive §14 |
| Q7 | Never post for Diyar; he posts at 11 AM and 6 PM Baghdad. | CLAUDE.md |
| Q8 | Commit the episode and engine changes; check `git log`, never an echo. | CLAUDE.md, LESSONS |
