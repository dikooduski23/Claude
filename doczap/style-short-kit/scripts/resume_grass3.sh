#!/bin/bash
# Grass Shop v3 (Audio Engine v1.0, 1538 frames): hook + second half with motion blur, the street half without
cd /home/claude/style-short-film
if ! pgrep -f "grass_v3 (108|769) 0" >/dev/null && ! pgrep -f "grass_v3 769 108" >/dev/null; then
  nohup bash -c "bash scripts/chunks_par.sh Grass grass_v3 108 0 54; bash scripts/chunks_par.sh Grass grass_v3 769 108 54 --quality 0" > /tmp/g3A.log 2>&1 &
fi
if ! pgrep -f "grass_v3 1538 769" >/dev/null; then
  sleep 75; nohup bash scripts/chunks_par.sh Grass grass_v3 1538 769 54 > /tmp/g3B.log 2>&1 &
fi
