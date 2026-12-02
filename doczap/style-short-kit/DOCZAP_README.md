# Doc Zap's copy of the style-short kit (Dec 2026)
The kit from github.com/kelano86/style-short, with Doc Zap's changes. Films: src/films/ottoman (the Ottoman ships), src/films/otis (the elevator).
Doc Zap additions: screen-space AO (engine/core.ts), handwritten labels (src/Labels.tsx, Caveat), turban/bonnet hats, beard, dress, axe and emotes (engine/cast.ts), per-film fps (Root.tsx, FilmDef.fps), restart-safe chunked renders (scripts/chunks.sh), GL=swangle for CPU-only machines.
Setup: `npm install`, then copy the voice/music/sfx into public/<film>/ (not committed). Render: `GL=swangle scripts/chunks.sh Otis final60 2732 300 --quality 0 --scale 1`, then `scripts/mix.py --film otis`.
