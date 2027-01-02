"""The final assembly: finished clips, dissolves, captions, end card, credits, sound. python edit.py [--proxy] [--still 243,250]"""
import numpy as np, subprocess, os, sys, cv2, argparse, itertools, functools
from PIL import Image, ImageDraw, ImageFont
from timeline import *; from conform import W, H, FPS, WORK, CLIPS, frames_of
import comp as C, shots_const as K
FT = lambda n, s: ImageFont.truetype(f'{WORK}/dl/fonts/{n}.ttf', s)
@functools.lru_cache
def COVER(n): from fontTools.ttLib import TTFont; return set(TTFont(f'{WORK}/dl/fonts/{n}.ttf').getBestCmap())
def text(lines, W=W, H=H):
    """lines: (string, font, size, x anchor, x, y, tracking) -> coverage map"""
    im = Image.new('L', (W * 2, H * 2), 0); d = ImageDraw.Draw(im)
    for s, f, sz, an, x, y, tr in lines:
        F = FT(f, int(sz * 2)); w = [d.textlength(c, font=F) + tr * 2 for c in s] if tr else None; tw = sum(w) - tr * 2 if tr else d.textlength(s, font=F); X = x * 2 - (tw / 2 if an == 'm' else tw if an == 'r' else 0)
        if tr:
            for c, k in zip(s, w): d.text((X, y * 2), c, font=F, fill=255, anchor='ls'); X += k
        else:
            cm = COVER(f); E = FT('garamond-ext', int(sz * 2)) if f == 'garamond' and any(ord(c) not in cm for c in s) else None      # letters the plain file lacks come from its extension
            if E is None: d.text((X, y * 2), s, font=F, fill=255, anchor='ls')
            else:
                R = [(G, ''.join(q)) for G, q in itertools.groupby(s, key=lambda c: E if ord(c) not in cm else F)]; X = x * 2 - sum(d.textlength(q, font=G) for G, q in R) * (.5 if an == 'm' else 1 if an == 'r' else 0)
                for G, q in R: d.text((X, y * 2), q, font=G, fill=255, anchor='ls'); X += d.textlength(q, font=G)
    return np.asarray(im.resize((W, H), Image.LANCZOS)).astype(np.float32) / 255
ss = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))
CAP = {}
for shot, a, b, place, date in [('s06', 1.4, 6.6, 'Tibur', 'AD 72'), ('s08', .9, 5.4, 'Rome', 'AD 80'), ('s17', .8, 4.6, 'Rome', 'about 1600')]:
    CAP[shot] = (a, b, text([(place, 'garamond-i', 46, 'l', 118, H - 104, 0), (date, 'garamond', 25, 'l', 121, H - 68, 3.2)]))
def caption(o, m, k):
    sh = cv2.GaussianBlur(m, (0, 0), 7) * .55 + cv2.GaussianBlur(m, (0, 0), 2) * .25; o = o * (1 - np.clip(sh * k, 0, .8)[..., None]); return o * (1 - (m * k)[..., None]) + np.array([.965, .94, .89], np.float32) * (m * k)[..., None]
yy, xx = np.mgrid[-1:1:H * 1j, -1:1:W * 1j].astype(np.float32); GLOW = (np.exp(-(xx ** 2 * 1.2 + yy ** 2 * 1.6)))[..., None] * np.array([.030, .027, .022], np.float32) + np.array([.018, .017, .016], np.float32)
INK = np.array([.93, .89, .81], np.float32)
E1 = text([('spolia', 'garamond-i', 74, 'm', W / 2, H / 2 - 62, 0)]); E2 = text([('Latin, plural noun', 'garamond', 25, 'm', W / 2, H / 2 - 16, 2.4)]); E3 = text([('stones taken from one building', 'garamond', 40, 'm', W / 2, H / 2 + 62, 0), ('to make another', 'garamond', 40, 'm', W / 2, H / 2 + 114, 0)])
CR = text([('SPOLIA', 'cinzel', 46, 'm', W / 2, 212, 16), ('Written, modelled, lit, scored and cut by Claude', 'garamond', 29, 'm', W / 2, 288, 0), ('The voice is synthesised. The block, its mark and its fountain are invented.', 'garamond-i', 27, 'm', W / 2, 334, 0),
           ('Made with Blender. Scanned materials, skies and models from Poly Haven, ambientCG, OpenGameArt, Blender Studio and museum collections (CC0).', 'garamond', 21, 'm', W / 2, 424, 0), ('Voice: Qwen3-TTS.  Instruments: MuseScore General.  Lettering: Cinzel, EB Garamond.', 'garamond', 21, 'm', W / 2, 456, 0), ('Movement recorded from real people: mocap.cs.cmu.edu, created with funding from NSF EIA-0196217.', 'garamond', 21, 'm', W / 2, 488, 0), ('Heads after "Bearded Man" by Kaitlyn Andrus and "Realistic Human Eye" by Dessen (CC BY 4.0, altered).  Hair and the child\'s arm: MakeHuman (CC0).', 'garamond', 21, 'm', W / 2, 520, 0), ('Sounds recorded by contributors to Freesound (CC0), from the FSD50K collection.', 'garamond', 21, 'm', W / 2, 552, 0), ('The fire was filmed by zfootage.com and NatureClip (CC BY 3.0, altered).', 'garamond', 21, 'm', W / 2, 584, 0),
           ('Shadows of the square after models by Andy Woodhead, Janovich, Cingerle Massimo, Avmifi, Graham, Warloo, SANYABEAST,', 'garamond', 21, 'm', W / 2, 616, 0),
           ('graphix, Alex_Z, DineshThennarasan, Michal Cavrnoch and Ali Şahan Yalçın (CC BY 4.0, altered).', 'garamond', 21, 'm', W / 2, 648, 0)])
def card(s, t, gf):
    o = GLOW.copy(); P = [(E1, .8, 1.6), (E2, 1.9, 1.4), (E3, 3.4, 1.8)] if s == 'end' else [(CR, .5, 1.2)]; L = LEN[s]
    for m, a, d in P: k = ss((t - a) / d) * (1 - ss((t - (L - 1.3)) / 1.1)); o = o * (1 - (m * k)[..., None]) + INK * (m * k)[..., None]
    if s == 'end': o = o * ss(t / 1.2)
    if s == 'credits': o = o * (1 - ss((t - L + .7) / .6))
    return C.grain(o.astype(np.float32), gf, .016)
class Clip:
    def __init__(s, n, d): s.n = n; s.p = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', f'{d}/{n}.mkv', '-vf', 'scale=in_color_matrix=bt709:in_range=tv', '-f', 'rawvideo', '-pix_fmt', 'rgb48le', '-'], stdout=subprocess.PIPE, bufsize=1 << 24); s.last = None
    def next(s):
        b = s.p.stdout.read(W * H * 6)
        if len(b) == W * H * 6: s.last = np.frombuffer(b, '<u2').reshape(H, W, 3).astype(np.float32) / 65535
        return s.last
    def close(s): s.p.stdout.close(); s.p.kill(); s.p.wait()
def blend(a, b, k): g = 2.2; return (np.maximum(a, 0) ** g * (1 - k) + np.maximum(b, 0) ** g * k) ** (1 / g)
def frames(only=None, clips=CLIPS):
    prev = None; gi = 0
    for n, d in SHOTS:
        N = int(round((T[n] + d) * FPS)) - int(round(T[n] * FPS)); c = None if n in ('end', 'credits') else Clip(n, clips); D = DISSOLVE.get(n, 0)
        for i in range(N):
            t = i / FPS; o = card(n, t, gi) if c is None else c.next()
            if n == 'end' and prev is not None and t < 1.5: p = prev.next(); o = np.maximum(o, 0) + p * (1 - ss(t / 1.5))
            elif prev is not None and t < D: o = blend(prev.next(), o, ss((i + 1) / (D * FPS + 1)))
            elif prev is not None: prev.close(); prev = None
            if n in CAP: a, b, m = CAP[n]; k = ss((t - a) / .9) * (1 - ss((t - b) / .9)); o = caption(o, m, k) if k > 0 else o
            if n == 's01': o = o * ss((t + .1) / 1.8)
            yield gi, np.clip(o, 0, 1); gi += 1
        if prev is not None: prev.close()
        prev = c
if __name__ == '__main__':
    p = argparse.ArgumentParser(); p.add_argument('--out', default=f'{WORK}/SPOLIA.mp4'); p.add_argument('--crf', default='17'); p.add_argument('--preset', default='slow'); p.add_argument('--maxrate', default='14M'); p.add_argument('--cards', action='store_true'); a = p.parse_args()
    if a.cards:
        b = np.tile(np.linspace(.25, .7, W, dtype=np.float32)[None, :, None], (H, 1, 3)); Image.fromarray((np.vstack([card('end', 7, 1), card('credits', 3, 2), caption(b, CAP['s06'][2], 1)]) * 255).astype('uint8')).save(f'{WORK}/test/cards.png'); sys.exit()
    ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb48le', '-s', f'{W}x{H}', '-r', '24', '-i', '-', '-i', f'{WORK}/audio/mix.wav', '-map', '0:v', '-map', '1:a', '-vf', 'scale=out_color_matrix=bt709:out_range=tv:flags=lanczos+accurate_rnd', '-c:v', 'libx264', '-preset', a.preset, '-tune', 'grain', '-crf', a.crf, '-maxrate', a.maxrate, '-bufsize', '28M', '-pix_fmt', 'yuv420p', '-profile:v', 'high',
                           '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '256k', '-t', str(TOTAL), '-movflags', '+faststart', '-metadata', 'title=SPOLIA', a.out], stdin=subprocess.PIPE)
    for i, o in frames():
        ff.stdin.write((o * 65535 + .5).astype('<u2').tobytes())
        if i % 240 == 0: print('EDIT', i, flush=True)
    ff.stdin.close(); print('done', ff.wait(), i + 1, os.path.getsize(a.out) / 1e6, 'MB')
