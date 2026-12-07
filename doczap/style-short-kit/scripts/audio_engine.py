#!/usr/bin/env python3
"""Doc Zap Audio Engine v1.0: the one entry point. Mandatory for every episode (CLAUDE.md, AUDIO_ENGINE.md).

  python3 scripts/audio_engine.py sync     --film <name> --source <original ElevenLabs file>
      -> public/<film>/voice.wav (48 kHz, untouched), words.json, sync.json. Run BEFORE building shots: the film's clock.
  python3 scripts/audio_engine.py export   --film <name> --video <silent or rough render.mp4> --out <final.mp4> [--fps 60]
      -> mixes the four stems (audio_mixer.py), encodes/muxes the picture with the mix, then validates
         (audio_validator.py). A failing export is renamed <final>.REJECTED.mp4 and the command exits 1:
         no export bypasses validation.
  python3 scripts/audio_engine.py validate --film <name> --video <final.mp4>
"""
import argparse, json, subprocess, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('cmd', choices=['sync', 'export', 'validate'])
    ap.add_argument('--film', required=True)
    ap.add_argument('--source'); ap.add_argument('--video'); ap.add_argument('--out')
    ap.add_argument('--fps', type=int, default=60); ap.add_argument('--crf', type=int, default=19)
    a = ap.parse_args()
    if a.cmd == 'sync':
        sys.exit(subprocess.run([sys.executable, str(HERE / 'audio_sync.py'), '--film', a.film, '--source', a.source]).returncode)
    from audio_validator import validate
    if a.cmd == 'validate':
        r = validate(a.film, a.video)
        for k, v in r.items():
            if isinstance(v, dict): print(f"  {'PASS' if v['ok'] else 'FAIL'}  {k:20s} {v['detail']}")
        print('VERDICT:', r['verdict']); sys.exit(0 if r['verdict'] == 'PASS' else 1)
    # export
    from audio_mixer import mix
    wav, rep = mix(a.film)
    out = Path(a.out)
    vf = f'fps={a.fps}' if a.fps else 'null'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', a.video, '-i', str(wav), '-map', '0:v:0', '-map', '1:a:0',
                    '-vf', vf, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', str(a.crf), '-maxrate', '16M', '-bufsize', '32M',
                    '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-t', str(rep['seconds']),
                    '-movflags', '+faststart', str(out)], check=True)
    r = validate(a.film, str(out))
    for k, v in r.items():
        if isinstance(v, dict): print(f"  {'PASS' if v['ok'] else 'FAIL'}  {k:20s} {v['detail']}")
    rp = out.with_suffix('.audio_report.json'); rp.write_text(json.dumps(r, indent=1))
    if r['verdict'] != 'PASS':
        rej = out.with_suffix('.REJECTED.mp4'); out.rename(rej)
        print(f'VERDICT: REJECT {r["failed"]}: export withheld as {rej.name}'); sys.exit(1)
    print(f'VERDICT: PASS: {out}')


if __name__ == '__main__':
    main()
