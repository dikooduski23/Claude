# STYLE.md: targets from 3 Rick's Clips Shorts (Ancient Jar, Perfect Railroads, Grave Bell)
Measured with reverse-video (`teardown/work/*/summary.md`, `teardown/work/compare.md`) and seen on contact sheets. Rows marked STEADY appear in all three, so they're the style; VARIES rows are topic.

## Keep pile (their rules: the loop matches these)
- **Length:** 60-65 s (median 64.9) [measured, STEADY].
- **Narration:**
  - very fast: **201-225 wpm** while talking, median 218 [measured, STEADY]
  - talking 98-99.7% of the time; pauses ≤0.32 s; about 11 words a sentence; 1 question per film [measured]
  - about 12 words in the first 3 s [measured]
- **Story shape:**
  - an odd act in line 1 ("He put a bronze ball in a dragon's mouth…")
  - mockery that escalates, with short side-character lines
  - a low point, then the payoff
  - "You see," + the mechanism
  - a punchline [seen in the transcripts]
- **Camera:**
  - always moving, mostly slow push/pull drift (about 76%), push-ins and pull-outs, the odd snap zoom [measured]
  - long flowing shots with dissolve "transitions" and some cuts; cut rate varies by topic (5.5-15.7 a minute); 22-29% of shots under 1 s [measured]
- **Captions:**
  - **1 word at a time**, held about 0.25 s, centred at **y 70.5%** (about 1354 px)
  - text height about 4.4% of the frame (about 62 px caps), sentence case
  - white with a dark outline, about 0.15 s ahead of the voice [measured, STEADY]
- **Picture:**
  - brightness about 0.43, saturation about 0.47, warm-ish
  - dusky purple/plum shadows (#3C2D3D, #2F1D3D) with warm skin and wood tones and blue accents [measured]
- **Sound:**
  - -14 LUFS, a continuous music bed about 20 dB under the voice
  - 15-30 effect candidates a minute (pops, hits, whooshes) [measured]
- **World:**
  - flat 2D stick characters (paper-white heads, dark outlines, thin black limbs, expressive faces, hats, emotes like "!" and anger puffs) in fully built, colourful, stylised 3D sets
  - golden hour, snow nights, lamp-lit rooms, canyons, ships
  - in-world signs as the only text besides captions [seen]

## Yours pile (Doc Zap's own; never moved toward theirs)
- **Characters:**
  - Doc Zap cast: paper-white blob heads with a thick #241726 ink outline
  - Doc Zap faces, outfits and colours, built by Claude
  - never Rick's characters
- **World:** Doc Zap's own story locations and palette.
- **Font:** Poppins Bold captions (Doc Zap standard).
- **Voice:** Patrick (ElevenLabs v4), recorded by Diyar.
- **Music:** Doc Zap's own synth bed (doczap/tools/audio_lib.py) or tracks Diyar has the rights to.
- **Transitions:** Doc Zap rule: no fades or blended dissolves. Use camera flights, whip-pans and cuts instead. This is a deliberate difference from theirs.

## What the kit can and can't match
The kit's cast is flat 2D stick characters on a rig inside painted 3D sets, the same kind as theirs, so look, pace, captions and sound can all get close. Limits here:
- **No GPU:** this cloud workspace renders WebGL on the CPU (swangle), about 50 s for a still, so there are fewer loop rounds per hour than on a GPU.
- **Script length:** at their 218 wpm, a 62 s film needs about 220 words. Patrick normally reads about 170-180 wpm, so either the script runs about 180 words with a longer runtime, or Diyar asks for a faster take.
