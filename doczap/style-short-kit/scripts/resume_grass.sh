#!/bin/bash
# Grass Shop v2 render (motion blur on): restarts a half if it died; safe to run any time
cd /home/claude/style-short-film
pgrep -f "chunks_par.sh Grass grass_v2 709 0 54 --quality" >/dev/null || nohup bash scripts/chunks_par.sh Grass grass_v2 709 0 54 --quality 0 > /tmp/vA.log 2>&1 &
sleep 2
pgrep -f "chunks_par.sh Grass grass_v2 1417 709" >/dev/null || { sleep 70; nohup bash scripts/chunks_par.sh Grass grass_v2 1417 709 54 > /tmp/vB.log 2>&1 & }
