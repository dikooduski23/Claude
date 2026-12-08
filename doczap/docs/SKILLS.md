# Doc Zap skill registry
Discovered on Dec 8 2026 by listing `.claude/skills/` (repo), `/root/.claude/skills/` and the synced account skills, and by reading each production skill's SKILL.md. "Applied" means it is actually run at that phase. Update this file when a skill is added.

## Production skills and where they apply
| Skill | Phase | What it does for Doc Zap | Applied |
|---|---|---|---|
| doczap-next-video (repo) | all | The episode procedure (DEFINE → BUILD → VERIFY → SHIP → LEARN) | yes, every episode |
| idea-refine | 1 story | 5 candidates, converge, a "Not doing" list | yes |
| vidIQ (connector) | 1 story, music | Outlier demand check; original music (generate_music) | yes |
| content-principles | 1 script | Line 1 sells line 2, curiosity loops, specificity | yes (silently) |
| virality-predictor | 1 script | TikTok/IG score, 80+ gate | yes |
| doubt-driven-development | 1 facts | A fresh-context reviewer attacks the claims table | yes (a separate agent) |
| factcheck | 1 facts | Claim-by-claim web verification | used through the doubt agent |
| style-short (repo) | 3-4 build/loop | The kit (Remotion + three.js cartoon cards in 3D sets), the build and the loop | yes |
| reverse-video (repo) | 4 references | Measure and teardown of Rick's references | yes (teardowns; measurements reused) |
| reanimate (repo) | 4 loop, camera | Frame-by-frame compare sheets, easing fits | yes (`pair.py --sheet`, camera study) |
| rea-video (repo) | 4 references | Shot-by-shot breakdown incl. SFX timing | available; not run on new refs yet (pending since Dec 4) |
| video-making (synced) | 5 render | Full-size frames before the full render; one file per scene, concat | yes |
| incremental-implementation | 3 build | One slice at a time, checked | yes |
| spec-driven-development | 3 manifest | SPEC / scene manifest before animating | yes (scene manifest) |
| debugging-and-error-recovery | 3-5 | One change, one re-render, find the cause | yes |
| shipping-and-launch | 6 ship | The pre-launch checklist (CONSTRAINTS rows) | yes |
| documentation-and-adrs | 7 learn | LESSONS / MISTAKES / engine docs | yes |
| ig-caption, ig-human, youtube-agent | 7 post kit | Caption, de-slop, title linter | yes |
| doczap-edit-reviewer (agent) | 6 review | Independent review of the finished MP4 | yes (Directive §12) |
| doczap-story-scout, doczap-tiktok-strategist, doczap-instagram-curator, doczap-youtube-optimizer (agents) | 1 / 7 | Story options; platform reviews | when they add a real check |
| doczap-blender-studio (repo) | Blender only | GPU pipeline on Diyar's PC | not applicable in the cloud (no GPU) |
| hyperframes and gsap-* | — | HTML video graphics | not used (the kit already draws captions and labels) |
| faceless-shorts-scriptwriter | 1 | Topic and script flow | overlaps idea-refine + content-principles; not needed |

## Conflicts and gaps
- **CINEMATIC_ENGINE_4_1 / doczap-blender-studio** assume Blender on Diyar's GPU PC. Cloud episodes use the style-short kit. That's documented, not a conflict.
- **CLAUDE.md "DocZap Motion Engine"** (web/kit/act.js, motion_qc.mjs) belongs to the old three.js engine in `doczap/engine`. The style-short kit's equivalent is `cast.ts` (rig channels: arms, walk, lean, squash, bob, talk, blink) plus `scripts/camqc.py`, and from Dec 8 the scene QA. The rule ("no whole-card rotation to act") is applied there too: leans ≤ 0.3 except crawl and fall.
- **Missing capability:** true IK or bone rigs. The characters are 2D canvas cards with preset arm poses. Contact realism comes from new poses (carry) and prop attachment points, not from IK. Stated honestly in reports.
