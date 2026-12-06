# Grass Shop: where the build stands (Dec 6 2026, 20:30 Baghdad)
Diyar's weekly limit was at 95%; this is the pickup point for the next session.

Done:
- Script approved and recorded (Patrick's MP3 is in the chat uploads of Dec 6, 16:49). The tightened voice is 46.97 s. words.json is fixed ("$70 million": Whisper misheard "seventy" as "six"; the syllable count confirms Patrick says "seventy").
- Film `Grass` in the style-short kit: world.ts (street, shop room, bank, CUT cross-section with the tunnel, VAULT, car LOT), film.ts (20 shots + 1 whip join, easeCam cameras), labels in index.ts. The music reuses the Wooden Horse track (music_start 5.0, bed 15 LU under).
- cast.ts: the lean now turns the whole card about the feet (fixes the head clipped off the card on leaning poses). It also lets the digger crawl (lean 1.32).
- Render timeouts raised to 400 s (the world takes about 2 min to build on the CPU).

To do:
1. Stills check (one per shot) and fix framing.
2. Full render at 30 fps: scripts/chunks_from.sh Grass grass_final 1409 0 56 --scale 1 (frame-double to 60 at delivery, as Wooden Horse).
3. Mix: scripts/mix.py --film grass; captions are in the render; camqc.py must pass; cover; post.md.

To restore the voice in a fresh kit copy: put the MP3 at public/grass/voice_raw.mp3, run `python3 scripts/words.py --film grass public/grass/voice_raw.mp3`, then `python3 scripts/tighten.py --film grass --close --max 1.08 --keep 0.14 --gap 0.07 --apply`, then re-apply the $70 million fix (or use the words.json saved here).
