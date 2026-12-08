#!/usr/bin/env python3
"""Doc Zap Audio Engine v1.0: the validator. Every export must pass; any critical failure rejects it (exit 1).

  python3 scripts/audio_validator.py --film <name> --video <final.mp4> [--source <original>] [--json report.json]

Checks (critical unless noted):
 1 narration_preserved   the voice stem (out/<film>/audio/voice.wav) is the original, sample for sample (corr >= 0.999,
                         same length): nothing cut, sped up or faded
 2 words_in_final        the final file's audio is cross-correlated with the original narration in short windows over
                         all speech: every window must match at ~0 offset. Catches missing words or syllables,
                         duplicated segments (offset jumps), acceleration (offset drift) and A/V desync
 3 durations             audio covers the whole narration + tail (no premature ending); |video - audio| <= 50 ms;
                         audio starts at 0 (no clipped beginning)
 4 no_dropouts           no digital silence >= silence_run_ms inside the narration where the original has sound
 5 no_clicks             no sample discontinuities in the final mix beyond click_ratio x the local level
 6 no_clipping           true peak <= -1 dBTP (+0.1 dB tolerance); no samples at full scale
 7 loudness              integrated -14 LUFS +- 1 LU
 8 captions_sync         every word in words.json lands on audible speech in the original (>= 95%); the video's frame
                         count matches the timeline built from the same words.json
"""
import argparse, json, subprocess, sys
from pathlib import Path
import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
from audio_mixer import CFG, SR, load, lufs, true_peak_db  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
V = CFG['validation']


def probe(p, what):
    r = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', what, '-show_entries', 'stream=duration,start_time,nb_frames,r_frame_rate,sample_rate',
                        '-of', 'json', str(p)], capture_output=True, text=True).stdout
    s = json.loads(r).get('streams', [])
    return s[0] if s else {}


def window_match(ref, test, speech):
    """ref/test mono; for each speech window: best normalised correlation and its offset (ms)"""
    w, h, srch = int(V['window_s'] * SR), int(V['hop_s'] * SR), int(V['search_ms'] / 1000 * SR)
    res = []
    for i in range(srch, len(ref) - w - srch, h):
        if speech[i:i + w].mean() < 0.5: continue
        a = ref[i:i + w]
        if np.sqrt((a ** 2).mean()) < 1e-3: continue
        seg = test[i - srch:i + w + srch]
        if len(seg) < w + 2 * srch: res.append((i / SR, 0.0, 999)); continue
        # correlation over lags via FFT
        n = 1 << int(np.ceil(np.log2(len(seg) + w)))
        c = np.fft.irfft(np.fft.rfft(seg, n) * np.conj(np.fft.rfft(a, n)), n)[:2 * srch + 1]
        e = np.sqrt(np.convolve(seg ** 2, np.ones(w), 'valid')[:2 * srch + 1]) * np.sqrt((a ** 2).sum())
        r = c / np.maximum(e, 1e-12)
        k = int(np.argmax(r))
        res.append((i / SR, float(r[k]), (k - srch) / SR * 1000))
    return res


def validate(film, video, source=None):
    src = ROOT / 'src' / 'films' / film
    words = json.loads((src / 'words.json').read_text())
    sync = json.loads((src / 'sync.json').read_text())
    source = source or sync['source']
    head, tail = CFG['head_seconds'], CFG['tail_seconds']
    R, crit = {}, []

    def check(name, ok, detail, critical=True):
        R[name] = {'ok': bool(ok), 'detail': detail}
        if critical and not ok: crit.append(name)

    orig = load(source)  # 48 kHz stereo float
    om = orig.mean(axis=1)
    final = load(video)
    fm = final.mean(axis=1)
    # 1 the voice stem is the original
    stem_p = ROOT / 'out' / film / 'audio' / 'voice.wav'
    if stem_p.exists():
        st = load(stem_p).mean(axis=1)[int(head * SR):][:len(om)]
        n = min(len(st), len(om))
        corr = float(np.dot(st[:n], om[:n]) / (np.linalg.norm(st[:n]) * np.linalg.norm(om[:n]) + 1e-12))
        check('narration_preserved', corr >= V['voice_stem_min_corr'] and n >= len(om) - 2,
              f'voice stem vs original: corr {corr:.5f}, {n / SR:.3f} of {len(om) / SR:.3f} s')
    else:
        check('narration_preserved', False, 'no voice stem (run audio_mixer.py)')
    # speech mask from the original's energy (independent of words.json)
    fr = int(0.02 * SR)
    rms = np.sqrt(np.convolve(om ** 2, np.ones(fr) / fr, 'same'))
    speech = (rms > max(0.01, 0.08 * np.percentile(rms, 95))).astype(float)
    # 2 every word in the final, at offset ~0
    ref = np.zeros(len(fm)); ref[int(head * SR):int(head * SR) + len(om)] = om[:max(0, len(fm) - int(head * SR))]
    sp = np.zeros(len(fm)); sp[int(head * SR):int(head * SR) + len(speech)] = speech[:max(0, len(fm) - int(head * SR))]
    wm = window_match(ref, fm, sp)
    bad = [(round(t, 2), round(c, 2), round(o, 1)) for t, c, o in wm if c < V['min_window_corr'] or abs(o) > V['max_offset_ms']]
    offs = [o for t, c, o in wm]
    check('words_in_final', len(wm) > 0 and not bad,
          f'{len(wm)} speech windows; median corr {np.median([c for _, c, _ in wm]):.3f}; offset {np.median(offs):+.1f} ms (spread {np.ptp(offs):.1f}); failing: {bad[:8]}{" ..." if len(bad) > 8 else ""}')
    # 3 durations
    va, vv = probe(video, 'a:0'), probe(video, 'v:0')
    adur, vdur = float(va.get('duration', 0)), float(vv.get('duration', 0))
    need = head + max(len(om) / SR, words[-1]['e'] + tail)
    check('durations', adur >= need - 0.02 and abs(adur - vdur) <= V['max_av_mismatch_s'] and float(va.get('start_time', 1)) == 0.0,
          f'audio {adur:.3f} s, video {vdur:.3f} s, narration+tail needs {need:.3f} s, audio starts {va.get("start_time")}')
    # 4 dropouts: where the original speaks, the final must not fall > 20 dB under its usual level against the original
    blk = int(0.01 * SR)
    nb = min(len(fm), len(ref)) // blk
    ef = np.sqrt((fm[:nb * blk].reshape(nb, blk) ** 2).mean(1)) + 1e-9
    er = np.sqrt((ref[:nb * blk].reshape(nb, blk) ** 2).mean(1)) + 1e-9
    spb = sp[:nb * blk].reshape(nb, blk).mean(1) > 0.5
    rel = 20 * np.log10(ef / er)
    base = np.median(rel[spb]) if spb.any() else 0
    low = spb & (rel < base - 20)
    run = max(1, int(V['silence_run_ms'] / 10))
    holes, k = [], 0
    while k < nb:
        if low[k]:
            j = k
            while j < nb and low[j]: j += 1
            if j - k >= run: holes.append(round(k * blk / SR, 2))
            k = j
        else: k += 1
    check('no_dropouts', not holes, f'speech missing or > 20 dB down at {holes[:8]}' if holes else 'none')
    # 5 clicks: a 2 ms high-frequency burst in the final that the original narration doesn't have there
    def hf_ratio(x):
        d = np.abs(np.diff(x))[:nb * blk - 1]
        b = int(0.002 * SR); m = len(d) // b
        pk = d[:m * b].reshape(m, b).max(1)
        rm = np.sqrt((d[:m * b].reshape(m, b) ** 2).mean(1))
        from scipy.ndimage import uniform_filter1d
        loc = np.sqrt(np.maximum(uniform_filter1d(rm ** 2, size=15), 0)) + 1e-6
        return pk / loc
    rf, ro = hf_ratio(fm), hf_ratio(ref)
    n = min(len(rf), len(ro))
    cl = np.where((rf[:n] > V['click_ratio'] / 3) & (rf[:n] > 2.5 * ro[:n]))[0]
    clicks = sorted(set(round(float(i) * 0.002, 2) for i in cl))
    check('no_clicks', len(clicks) <= V['max_clicks'], f'{len(clicks)} discontinuities {clicks[:8]}')
    # 6 clipping / true peak
    tp = true_peak_db(final); full = int((np.abs(final) >= 0.9999).sum())
    check('no_clipping', tp <= CFG['loudness']['true_peak_dbtp'] + 0.1 and full == 0, f'true peak {tp:.2f} dBTP, full-scale samples {full}')
    # 7 loudness
    L = lufs(final)
    check('loudness', abs(L - CFG['loudness']['integrated_lufs']) <= CFG['loudness']['tolerance_lu'], f'{L:.2f} LUFS integrated')
    # 8 captions on speech + frame count from the same timeline
    on = 0
    for w in words:
        s, e = int(w['s'] * SR), int(w['e'] * SR)
        on += speech[s:max(e, s + 1)].mean() > 0.25
    fps = eval(vv.get('r_frame_rate', '30/1'))
    frames = int(vv.get('nb_frames', 0) or 0)
    film_frames = round(sync['film_seconds'] * fps)
    check('captions_sync', on / len(words) >= V['min_word_energy_ratio'] and abs(frames - film_frames) <= max(2, fps // 15),
          f'{on}/{len(words)} words on audible speech; video {frames} frames vs timeline {film_frames} at {fps:g} fps')
    R['verdict'] = 'PASS' if not crit else 'REJECT'
    R['failed'] = crit
    return R


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--film', required=True); ap.add_argument('--video', required=True); ap.add_argument('--source'); ap.add_argument('--json')
    a = ap.parse_args()
    r = validate(a.film, a.video, a.source)
    for k, v in r.items():
        if isinstance(v, dict): print(f"  {'PASS' if v['ok'] else 'FAIL'}  {k:20s} {v['detail']}")
    print('VERDICT:', r['verdict'], r['failed'] or '')
    if a.json: Path(a.json).write_text(json.dumps(r, indent=1))
    sys.exit(0 if r['verdict'] == 'PASS' else 1)
