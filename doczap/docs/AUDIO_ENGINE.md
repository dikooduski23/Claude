# Doc Zap Audio Engine v1.0 (mandatory for every episode, from Dec 8 2026)

**The ElevenLabs voiceover is the master timeline.** Animation, captions, camera moves and scene lengths follow it. Nothing ever cuts, speeds up, shortens or fades the narration.

## Why it exists
Every episode up to the Grass Shop v2 ran the voice through `tighten.py` (and earlier `trim_pauses.py` + `atempo`). On the Grass Shop that removed **4.5 s of pauses**: every sentence pause went from 0.40-0.58 s to 0.18 s. On top of that, atempo re-timed each phrase by a different amount, so the drift between voice and picture differed from sentence to sentence. The 51.07 s take became 47.0 s. Both tools are now retired: they exit with an error unless forced with `--legacy-i-know`.

## The modules (style-short kit, `scripts/`)
| File | Job |
|---|---|
| `audio_config.json` | Every number: 48 kHz stereo, -14 LUFS ±1, -1 dBTP (+0.6 dB codec headroom), music 15 LU under the voice with a 6 dB duck under words, SFX fades, ambience levels, validation thresholds. |
| `audio_sync.py` | Decodes the **original** file to `public/<film>/voice.wav` (48 kHz, nothing else done to it). Times every word with faster-whisper, aligns it to `script.txt` (numbers normalised), and fills in words Whisper drops or mishears instead of losing them. Writes `words.json` (the film's clock) and `sync.json` (sentences, natural pauses, the source checksum, film length = max(voice, last word + 0.45 s)). Caption merges such as "seventy million dollars" → "$70 million" come from `sound.json`. |
| `audio_mixer.py` | Four independent stems: voice (original samples, untouched), music (measured to sit 15 LU under, ducked under every word), SFX (`sound.json` events: short fades, natural decay, capped under the voice) and ambience (crossfaded beds). Masters to -14 LUFS with a 4x-oversampled look-ahead true-peak limiter. Writes `out/<film>/audio/{voice,music,sfx,ambience,mix}.wav` and `mix.json`. |
| `audio_validator.py` | The gate (see below). Exit 1 = rejected. |
| `audio_engine.py` | The one entry point: `sync`, `export` (mix → encode/mux → validate; a failing file is renamed `*.REJECTED.mp4`) and `validate`. |

## The workflow
1. Diyar sends the MP3. Run `python3 scripts/audio_engine.py sync --film <slug> --source <the MP3>` **before** writing any shot.
2. Anchor every shot on words (`at('word')` in film.ts). The film's length is `sync.json` `film_seconds`, so the scenes stretch with the real narration. Never hard-code durations.
3. Render the picture (`chunks_par.sh`). The render's own audio is ignored.
4. Run `python3 scripts/audio_engine.py export --film <slug> --video out/<slug>/raw30.mp4 --out out/<slug>/DocZap_<Name>.mp4`. Only a PASS is delivered.

## What the validator checks (any failure rejects the export)
1. **narration_preserved**: the voice stem equals the original, sample for sample (corr ≥ 0.999, full length).
2. **words_in_final**: the final file's audio is cross-correlated with the original narration in 0.4 s windows over all speech. Every window must match at ~0 ms offset. This catches missing words or syllables, duplicated narration, acceleration, drift and A/V desync.
3. **durations**: the audio covers the narration plus the tail, so nothing ends early. Video and audio lengths agree within 50 ms, and the audio starts at 0, so the opening isn't clipped.
4. **no_dropouts**: wherever the original speaks, the final never falls more than 20 dB under its usual level for 60 ms or longer.
5. **no_clicks**: no sudden peaks in the final that the original doesn't have at the same moment.
6. **no_clipping**: true peak ≤ -1 dBTP and no full-scale samples.
7. **loudness**: -14 LUFS ±1 integrated.
8. **captions_sync**: ≥ 95 % of caption words sit on audible speech, and the video's frame count matches the timeline built from the same `words.json`.

### Tested (Dec 8 2026)
- **A correct build** passed: corr 0.9999 over the full 51.04 s, every window at 0.0 ms, -14.2 LUFS, -1.45 dBTP.
- **Six damaged copies were all rejected:** a 0.3 s cut, a 2 % speed-up, a duplicated 0.5 s phrase, a single-sample click, a 0.2 s dropout inside a word, and an ending 1.8 s early.
- **The old v2** was rejected for `narration_preserved`, `words_in_final`, `durations` and `captions_sync`.
