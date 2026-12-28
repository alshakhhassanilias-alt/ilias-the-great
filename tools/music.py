#!/usr/bin/env python3
"""Turns chosen recordings into the game's music: assets/music/<id>.ogg (Opus in Ogg) and js/tracks.js.

usage: music.py picks.json folder-of-recordings
picks.json: [{"id","file","title","by","lic","src","in":[stations and moods],"from":s,"max":s,"cue":s}]
Every track gets the same loudness; the cue is the second where the track first hits hard, so a chase starts with the drop."""
import json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = os.path.join(HERE, 'assets', 'music'); TARGET = -15.5
def run(*a): return subprocess.run(a, capture_output=True)
def pcm(p, sr=11025): return np.frombuffer(run('ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(sr), '-f', 'f32le', '-').stdout, np.float32)
def loud(p, af='anull'):
    e = run('ffmpeg', '-hide_banner', '-nostats', '-i', p, '-af', af + ',ebur128', '-f', 'null', '-').stderr.decode('utf8', 'replace'); return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', e)[-1])
def level(x, sr=11025, h=.1):
    n = int(sr * h); m = len(x) // n; return 10 * np.log10((x[:m * n].reshape(m, n) ** 2).mean(1) + 1e-9)
def cue(L, h=.1):
    """first moment from which three seconds stay near the loud part of the song, moved to the sharpest rise around it"""
    k = 30
    if len(L) < 3 * k: return 0.
    top = np.percentile(L, 75); av = np.convolve(L, np.ones(k) / k, 'valid'); w = np.where(av > top - 1.6)[0]; i = int(w[0]) if len(w) else 0
    a = max(1, i - 12); b = min(len(L) - 1, i + 14); j = a + int(np.argmax(L[a:b] - L[a - 1:b - 1])); return 0. if j * h < 1.2 else round(max(0, j * h - .12), 2)
def beat(x, bpm, sr=11025, h=64):
    """where the kicks of a machine-steady record at this tempo fall, in seconds from its start"""
    n = len(x) // h; X = np.abs(np.fft.rfft(np.lib.stride_tricks.sliding_window_view(np.pad(x[:n * h], (256, 256)), 512)[::h][:n] * np.hanning(512), axis=1))[:, 1:8].sum(1); o = np.maximum(0, np.diff(np.log1p(X), prepend=0)); t = np.arange(len(o)) * h / sr
    f = bpm / 60; return round(float((-np.angle((o * np.exp(-2j * np.pi * t * f)).sum()) / (2 * np.pi) / f) % (1 / f)), 3)
def make(p, root):
    src = os.path.join(root, p['file']); dst = os.path.join(OUT, p['id'] + '.ogg'); x = pcm(src); L = level(x); live = np.where(L > -50)[0]
    a = max(float(p.get('from', 0)), max(0, live[0] * .1 - .05)); e = min(len(x) / 11025, live[-1] * .1 + .4); d = e - a; cap = p.get('max', 200)
    fade = .4
    if d > cap and cap < 30: d, fade = cap, 2.5
    elif d > cap:  # long tracks stop after a quiet moment near the limit, not in the middle of a bar
        lo, hi = int((a + cap - 22) * 10), int((a + cap) * 10); s = np.convolve(L, np.ones(6) / 6, 'same')[lo:hi]; d = (lo + int(np.argmin(s))) * .1 - a; fade = 4
    cut = f'atrim={a:.3f}:{a + d:.3f},asetpts=PTS-STARTPTS'; I = loud(src, cut); t = TARGET + p.get('gain', 0)
    af = f'{cut},volume={t - I:.2f}dB,alimiter=limit=0.89:attack=4:release=80:level=0,afade=t=out:st={d - fade:.2f}:d={fade}'
    r = run('ffmpeg', '-y', '-v', 'error', '-i', src, '-map', '0:a:0', '-map_metadata', '-1', '-af', af, '-ac', '2', '-ar', '48000', '-c:a', 'libopus', '-b:a', '72k', '-vbr', 'on', '-f', 'ogg', dst)
    if r.returncode: raise SystemExit(p['id'] + r.stderr.decode())
    y = pcm(dst); d = round(len(y) / 11025, 2); q = dict(id=p['id'], t=p['title'], by=p['by'], d=d, cue=p.get('cue', cue(level(y))), **{'in': p['in']}, lic=p['lic'], src=p['src'])
    if 'bpm' in p: q.update(bpm=p['bpm'], beat=beat(y[:11025 * 60], p['bpm']))
    assert re.search(r'/(by/[34]\.0|zero/1\.0)', p['lic']), p['lic']
    print(f"{p['id']:24} {d:6.1f}s cue {q['cue']:5.1f} was {I:6.1f} is {loud(dst):6.1f} LUFS {os.path.getsize(dst) / 1e6:.2f} MB", flush=True); return q
if __name__ == '__main__':
    P = json.load(open(sys.argv[1])); os.makedirs(OUT, exist_ok=True); keep = {p['id'] + '.ogg' for p in P}
    for f in os.listdir(OUT):
        if f not in keep: os.remove(os.path.join(OUT, f))
    with ThreadPoolExecutor(4) as X: T = list(X.map(lambda p: make(p, sys.argv[2]), P))
    with open(os.path.join(HERE, 'js', 'tracks.js'), 'w') as f:
        f.write('// made by tools/music.py. t title, by musician, d seconds, cue where it kicks in, in stations and moods, lic licence, src where it comes from\nexport const TRACKS = [\n' + ',\n'.join(json.dumps(t, ensure_ascii=False, separators=(',', ':')) for t in T) + '\n];\n')
