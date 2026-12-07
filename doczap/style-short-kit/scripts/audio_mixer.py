#!/usr/bin/env python3
"""Doc Zap Audio Engine v1.0: the mixer. Four independent stems, mixed at 48 kHz, mastered to -14 LUFS / -1 dBTP.

  python3 scripts/audio_mixer.py --film <name> [--seconds <film length>]

Stems (written to out/<film>/audio/): voice.wav, music.wav, sfx.wav, ambience.wav, then mix.wav (+ mix.json).
- voice: public/<film>/voice.wav exactly as audio_sync.py decoded it: placed at head_seconds, never cut, sped up or
  faded; padded with silence to the film's length.
- music (sound.json "music", "music_start"): sits under_voice_lu under the voice (measured, not guessed), ducks by duck_db
  wherever words are spoken (attack/release envelope from words.json), fades in/out at the very start/end only.
- sfx (sound.json "events": [{file, t, gain_db}]): each gets a few-ms fade-in and a short fade-out at its natural end
  (the file's own decay is kept; nothing is chopped at a cut), capped max_over_voice_lu relative to the voice.
- ambience (sound.json "ambience": [{file, a, b, gain_db}]): crossfaded beds under_voice_lu under the voice.
Master: the sum is scaled to the integrated target, then a look-ahead true-peak limiter (4x oversampled) holds -1 dBTP.
Speech is never faded; the limiter only shaves peaks.
"""
import argparse, json, subprocess
from pathlib import Path
import numpy as np
import pyloudnorm as pyln
from scipy.signal import resample_poly
from scipy.ndimage import maximum_filter1d, uniform_filter1d

ROOT = Path(__file__).resolve().parent.parent
CFG = json.loads((Path(__file__).parent / 'audio_config.json').read_text())
SR, CH = CFG['sample_rate'], CFG['channels']


def load(p):
    pcm = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(p), '-ac', str(CH), '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(pcm, np.float32).reshape(-1, CH).astype(np.float64)


def save(p, x):
    p.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f64le', '-ar', str(SR), '-ac', str(CH), '-i', '-', '-c:a', 'pcm_s24le', str(p)],
                   input=np.ascontiguousarray(x, np.float64).tobytes(), check=True)


def lufs(x):
    m = pyln.Meter(SR)
    v = m.integrated_loudness(x) if np.abs(x).max() > 1e-6 else -120.0
    return v if np.isfinite(v) else -120.0


def true_peak_db(x):
    up = resample_poly(x, 4, 1, axis=0)
    return 20 * np.log10(max(np.abs(up).max(), 1e-12))


def limiter(x, ceiling_db, look_ms=1.5, release_ms=120):
    """look-ahead brickwall on the 4x-oversampled peak: gain only goes down where a peak would pass the ceiling"""
    ceil = 10 ** (ceiling_db / 20)
    peak = np.abs(resample_poly(x, 4, 1, axis=0)).max(axis=1).reshape(-1, 4).max(axis=1)[:len(x)]
    peak = np.pad(peak, (0, len(x) - len(peak)), mode='edge')
    need = np.minimum(1.0, ceil / np.maximum(peak, 1e-12))
    la = max(1, int(look_ms / 1000 * SR))
    g = -maximum_filter1d(-need, size=2 * la + 1)  # min over the look-ahead window
    rel = np.exp(-1 / (release_ms / 1000 * SR))
    out = np.empty_like(g); cur = 1.0
    for i in range(len(g)):  # instant attack (already looked ahead), smooth release
        cur = g[i] if g[i] < cur else g[i] + (cur - g[i]) * rel
        out[i] = cur
    return x * out[:, None]


def place(dst, src, at):
    i = int(round(at * SR))
    if i >= len(dst): return
    n = min(len(src), len(dst) - i)
    dst[i:i + n] += src[:n]


def fade(x, fin, fout):
    x = x.copy(); a, b = int(fin * SR), int(fout * SR)
    if a: x[:a] *= np.linspace(0, 1, a)[:, None]
    if b: x[-b:] *= np.linspace(1, 0, b)[:, None]
    return x


def mix(film, seconds=None):
    src = ROOT / 'src' / 'films' / film
    pub = ROOT / 'public' / film
    out = ROOT / 'out' / film / 'audio'
    S = json.loads((src / 'sound.json').read_text()) if (src / 'sound.json').exists() else {}
    words = json.loads((src / 'words.json').read_text())
    sync = json.loads((src / 'sync.json').read_text())
    head, tail = CFG['head_seconds'], CFG['tail_seconds']
    voice_src = load(pub / 'voice.wav')
    L = seconds or max(sync['film_seconds'], head + len(voice_src) / SR, words[-1]['e'] + head + tail)
    N = int(round(L * SR))
    voice = np.zeros((N, CH)); place(voice, voice_src, head)
    v_l = lufs(voice)
    # speech mask (for ducking) from the word timings, joined across short gaps
    speech = np.zeros(N)
    for w in words:
        speech[int((w['s'] + head) * SR):int((w['e'] + head) * SR)] = 1
    speech = maximum_filter1d(speech, size=int(0.25 * SR))
    # music
    music = np.zeros((N, CH))
    if S.get('music') and (pub / S['music']).exists():
        m = load(pub / S['music'])[int(S.get('music_start', 0) * SR):]
        while len(m) < N: m = np.concatenate([m, m])  # loop if short (rare)
        m = m[:N]
        mc = CFG['music']
        under = S.get('bed_under', mc['under_voice_lu'])
        m *= 10 ** ((v_l - under - lufs(m)) / 20)
        # duck: envelope from the speech mask with attack/release
        tgt = 1 - speech * (1 - 10 ** (-mc['duck_db'] / 20))
        a, r = np.exp(-1 / (mc['attack_ms'] / 1000 * SR)), np.exp(-1 / (mc['release_ms'] / 1000 * SR))
        env = np.empty(N); cur = 1.0
        for i in range(N):
            k = a if tgt[i] < cur else r
            cur = tgt[i] + (cur - tgt[i]) * k
            env[i] = cur
        music = fade(m * env[:, None], mc['fade_in'], mc['fade_out'])
    # sfx
    sfx = np.zeros((N, CH)); sc = CFG['sfx']
    for e in S.get('events', []):
        p = pub / e['file'] if not str(e['file']).startswith('/') else Path(e['file'])
        if not p.exists(): continue
        x = fade(load(p), sc['fade_in_ms'] / 1000, sc['fade_out_ms'] / 1000) * 10 ** (e.get('gain_db', 0) / 20)
        cap = v_l + sc['max_over_voice_lu']
        xl = lufs(x)
        if xl > cap: x *= 10 ** ((cap - xl) / 20)
        place(sfx, x, e['t'] + head)
    # ambience
    amb = np.zeros((N, CH)); ac = CFG['ambience']
    for e in S.get('ambience', []):
        p = pub / e['file']
        if not p.exists(): continue
        x = load(p); n = int((e['b'] - e['a']) * SR)
        while len(x) < n: x = np.concatenate([x, x])
        x = fade(x[:n], ac['crossfade'], ac['crossfade'])
        x *= 10 ** ((v_l - ac['under_voice_lu'] - lufs(x) + e.get('gain_db', 0)) / 20)
        place(amb, x, e['a'] + head)
    # master: integrated target, then true-peak limit; one correction pass for the limiter's loss
    tgt_l, tp = CFG['loudness']['integrated_lufs'], CFG['loudness']['true_peak_dbtp']
    total = voice + music + sfx + amb
    g = 10 ** ((tgt_l - lufs(total)) / 20)
    for _ in range(3):
        mixed = limiter(total * g, tp - CFG['loudness'].get('codec_headroom_db', 0.6))  # AAC adds ~0.3-0.5 dB of overshoot
        miss = tgt_l - lufs(mixed)
        if abs(miss) < 0.2: break
        g *= 10 ** (miss / 20)
    for name, x in (('voice', voice * g), ('music', music * g), ('sfx', sfx * g), ('ambience', amb * g), ('mix', mixed)):
        save(out / f'{name}.wav', x)
    rep = {'seconds': round(N / SR, 4), 'head': head, 'voice_lufs_in': round(v_l, 2), 'gain_db': round(20 * np.log10(g), 2),
           'mix_lufs': round(lufs(mixed), 2), 'mix_true_peak_dbtp': round(true_peak_db(mixed), 2),
           'music_lufs': round(lufs(music * g), 2) if music.any() else None, 'events': len(S.get('events', [])), 'ambience': len(S.get('ambience', []))}
    (out / 'mix.json').write_text(json.dumps(rep, indent=1))
    print('mix', rep)
    return out / 'mix.wav', rep


if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--film', required=True); ap.add_argument('--seconds', type=float)
    a = ap.parse_args(); mix(a.film, a.seconds)
