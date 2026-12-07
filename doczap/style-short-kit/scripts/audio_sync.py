#!/usr/bin/env python3
"""Doc Zap Audio Engine v1.0: synchronisation (the voice is the master timeline).

  python3 scripts/audio_sync.py --film <name> --source <original ElevenLabs file>

1. Decodes the ORIGINAL narration to public/<film>/voice.wav at 48 kHz stereo. Nothing else is done to it: no pause
   trimming, no tempo change, no fades, no normalisation (scripts/tighten.py is retired for this reason).
2. Times every word with faster-whisper on that exact file and aligns it to src/films/<film>/script.txt. A script
   word Whisper drops or mishears (e.g. a fast "seventy" heard as "six") is NOT dropped: it gets the time span of the
   misheard word, or an interpolated slot in the gap, so the captions never skip narration.
3. Writes src/films/<film>/words.json ([{w,s,e,p}], the film's clock: shots are anchored on these words, so the scenes
   stretch or shrink with the real narration) and src/films/<film>/sync.json (sentences, natural pauses, coverage,
   the source's checksum). The film's length = last word end + tail_seconds (audio_config.json).
Caption merges (several spoken words shown as one caption, e.g. "seventy million dollars" -> "$70 million") come from
sound.json "caption_merges" or audio_config.json sync.caption_merges; merged tokens keep the first word's start and the
last word's end, so timing is unchanged.
"""
import argparse, difflib, hashlib, json, re, subprocess, sys
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
CFG = json.loads((Path(__file__).parent / 'audio_config.json').read_text())


def decode(src, sr, ch):
    pcm = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(src), '-ac', str(ch), '-ar', str(sr), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(pcm, np.float32).reshape(-1, ch)


def norm_token(s):
    from num2words import num2words
    s = s.lower().replace('’', "'")
    s = re.sub(r'\$(\d+)', lambda m: m.group(1) + ' dollars', s)
    out = []
    for p in re.findall(r"[\w']+", s):
        if p.isdigit():
            n = int(p)
            out += re.findall(r"[a-z]+", num2words(n, to='year') if 1100 <= n <= 2099 else num2words(n))
        else:
            out.append(re.sub(r"[^a-z0-9]", '', p))
    return [o for o in out if o]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--film', required=True)
    ap.add_argument('--source', required=True, help='the original ElevenLabs file (mp3/wav), untouched')
    a = ap.parse_args()
    src_dir = ROOT / 'src' / 'films' / a.film
    pub = ROOT / 'public' / a.film
    pub.mkdir(parents=True, exist_ok=True)
    sr, ch = CFG['sample_rate'], CFG['channels']
    # 1. the master voice: decode only
    voice = decode(a.source, sr, ch)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(a.source), '-ac', str(ch), '-ar', str(sr), '-c:a', 'pcm_s24le',
                    str(pub / 'voice.wav')], check=True)
    dur = len(voice) / sr
    sha = hashlib.sha256(Path(a.source).read_bytes()).hexdigest()
    # 2. word timing on the same samples
    from faster_whisper import WhisperModel
    mono16 = decode(a.source, 16000, 1)[:, 0]
    model = WhisperModel(CFG['sync']['whisper_model'], device='cpu', compute_type='int8')
    segs, _ = model.transcribe(mono16, word_timestamps=True, vad_filter=False, language='en')
    heard = []
    for sgm in segs:
        for w in sgm.words:
            for k, t in enumerate(norm_token(w.word) or ['']):
                heard.append({'t': t, 's': w.start, 'e': w.end, 'raw': w.word, 'part': k})
    # split a multi-token heard word ("2005" -> two thousand five) evenly over its span
    i = 0
    while i < len(heard):
        j = i
        while j + 1 < len(heard) and heard[j + 1]['part'] > 0: j += 1
        n = j - i + 1
        if n > 1:
            s, e = heard[i]['s'], heard[i]['e']
            for k in range(n): heard[i + k]['s'], heard[i + k]['e'] = s + (e - s) * k / n, s + (e - s) * (k + 1) / n
        i = j + 1
    script = (src_dir / 'script.txt').read_text(encoding='utf-8')
    toks = re.findall(r"([\w'’$-]+)([^\w\s'’$-]*)", script)
    stoks = [(norm_token(t[0]) or [t[0].lower()])[0] for t in toks]
    sm = difflib.SequenceMatcher(a=[h['t'] for h in heard], b=stoks, autojunk=False)
    times = [None] * len(toks)
    for tag, a0, a1, b0, b1 in sm.get_opcodes():
        if tag == 'equal':
            for k in range(b1 - b0): times[b0 + k] = (heard[a0 + k]['s'], heard[a0 + k]['e'])
        elif tag == 'replace' and a1 > a0:  # misheard: spread the script words over the heard span
            s, e = heard[a0]['s'], heard[a1 - 1]['e']
            n = b1 - b0
            for k in range(n): times[b0 + k] = (s + (e - s) * k / n, s + (e - s) * (k + 1) / n)
    # words Whisper never heard: interpolate inside the gap between their neighbours (by letter count)
    missing = [k for k, t in enumerate(times) if t is None]
    k = 0
    while k < len(toks):
        if times[k] is not None: k += 1; continue
        j = k
        while j < len(toks) and times[j] is None: j += 1
        lo = times[k - 1][1] if k > 0 else 0.0
        hi = times[j][0] if j < len(toks) else dur
        if hi - lo < 0.05 * (j - k):  # no gap: share the neighbours' time instead
            lo = times[k - 1][0] if k > 0 else lo
        lens = [max(1, len(toks[q][0])) for q in range(k, j)]
        tot, acc = sum(lens), 0
        for q, L in zip(range(k, j), lens):
            times[q] = (lo + (hi - lo) * acc / tot, lo + (hi - lo) * (acc + L) / tot); acc += L
        k = j
    words = [{'w': toks[q][0], 's': round(times[q][0], 3), 'e': round(max(times[q][1], times[q][0] + 0.04), 3), 'p': toks[q][1]} for q in range(len(toks))]
    # caption merges (display only; timing kept)
    merges = dict(CFG['sync'].get('caption_merges', {}))
    sj = src_dir / 'sound.json'
    if sj.exists(): merges.update(json.loads(sj.read_text()).get('caption_merges', {}))
    for phrase, shown in merges.items():
        p = phrase.lower().split()
        q = 0
        while q <= len(words) - len(p):
            if [w['w'].lower().strip(",.") for w in words[q:q + len(p)]] == p:
                e = words[q + len(p) - 1]['e']
                nxt = words[q + len(p)]['s'] if q + len(p) < len(words) else e
                if nxt - e < 0.6: e = nxt  # a misheard fast phrase: hold the caption until the next word
                words[q:q + len(p)] = [{'w': shown, 's': words[q]['s'], 'e': e, 'p': words[q + len(p) - 1]['p']}]
            q += 1
    # monotonic, no overlaps
    for q in range(1, len(words)):
        if words[q]['s'] < words[q - 1]['s']: words[q]['s'] = words[q - 1]['s']
        if words[q - 1]['e'] > words[q]['s']: words[q - 1]['e'] = words[q]['s']
    # 3. sentences and pauses
    sents, cur = [], []
    for w in words:
        cur.append(w)
        if w['p'] and w['p'][-1] in CFG['sync']['sentence_end']:
            sents.append({'text': ' '.join(x['w'] for x in cur), 's': cur[0]['s'], 'e': cur[-1]['e']}); cur = []
    if cur: sents.append({'text': ' '.join(x['w'] for x in cur), 's': cur[0]['s'], 'e': cur[-1]['e']})
    pauses = [{'after': words[q]['w'], 's': words[q]['e'], 'e': words[q + 1]['s'], 'd': round(words[q + 1]['s'] - words[q]['e'], 3)}
              for q in range(len(words) - 1) if words[q + 1]['s'] - words[q]['e'] >= CFG['sync']['pause_min_s']]
    (src_dir / 'words.json').write_text(json.dumps(words, indent=0))
    film_len = words[-1]['e'] + CFG['tail_seconds']
    info = {'source': str(a.source), 'source_sha256': sha, 'voice_seconds': round(dur, 4), 'sample_rate': sr,
            'words': len(words), 'script_tokens': len(toks), 'interpolated_words': [toks[q][0] for q in missing],
            'first_word_s': words[0]['s'], 'last_word_e': words[-1]['e'], 'film_seconds': round(max(film_len, dur), 4),
            'sentences': sents, 'pauses': pauses}
    (src_dir / 'sync.json').write_text(json.dumps(info, indent=1))
    print(f"voice {dur:.3f} s (untouched, {sr} Hz) | {len(words)} words, {len(missing)} interpolated {info['interpolated_words']} | "
          f"{len(sents)} sentences, {len(pauses)} pauses | film {info['film_seconds']:.3f} s")
    if film_len < dur - 0.01:
        print(f"note: the file runs {dur - words[-1]['e']:.2f} s past the last word; the film keeps it all ({dur:.3f} s)")


if __name__ == '__main__':
    main()
