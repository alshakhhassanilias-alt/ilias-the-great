"""The score: one eleven-note theme that ages with the stone. Written in seconds, played by a General MIDI orchestra, one stem per family."""
import numpy as np, os, subprocess, struct, sys
from timeline import T, LEN, TOTAL
WORK = os.environ.get('SPOLIA_WORK', '/tmp/claude-0/s/085673141659/scratchpad'); SF = f'{WORK}/dl/MuseScore_General.sf3'
N = {n: i for i, n in enumerate(['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'])}
def p(s): o = int(s[-1]); return N[s[:-1]] + 12 * (o + 1)
PROG = dict(piano=0, celesta=8, musicbox=10, bells=14, organ=19, reedorgan=20, accordion=21, harpsi=6, guitar=24, nylon=24, bass=43, violin=40, viola=41, cello=42, trem=44, pizz=45, harp=46, timp=47, strings=48, slow=49, choir=52, voice=53,
            trumpet=56, trombone=57, tuba=58, horn=60, brass=61, oboe=68, corang=69, bassoon=70, clar=71, piccolo=72, flute=73, pan=75, pad=89, padchoir=91, taiko=116, mandolin=25, dulcimer=15)
STEM = {}                                         # stem -> [(t, dur, pitch, vel, prog, pan)]; cc: (t, chan prog, cc, val)
CC = {}
def n(stem, inst, t, d, pitch, v=70, pan=64): STEM.setdefault(stem, []).append((t, d, p(pitch) if isinstance(pitch, str) else pitch, int(max(1, min(127, v))), inst, pan))
def ch(stem, inst, t, d, ps, v=60, pan=64, roll=0.):
    for i, q in enumerate(ps.split()): n(stem, inst, t + i * roll, d - i * roll, q, v, pan)
def swell(stem, inst, pts):                        # expression curve: [(t, 0..127)]
    for (a, x), (b, y) in zip(pts, pts[1:]):
        k = max(2, int((b - a) * 12))
        for i in range(k): CC.setdefault(stem, []).append((a + (b - a) * i / k, inst, 11, int(x + (y - x) * i / k)))
r = np.random.default_rng(5)
# the theme, as (beats, pitch) : it climbs like the two arms of the reed, then comes down to stand on its bar
TH = [(1.5, 'D4'), (.5, 'E4'), (2, 'A4'), (1, 'G4'), (1, 'F4'), (1.5, 'E4'), (.5, 'F4'), (2, 'D4'), (1, 'C4'), (1, 'E4'), (4, 'D4')]
TM = [(1.5, 'D4'), (.5, 'E4'), (2, 'A4'), (1, 'G4'), (1, 'F#4'), (1.5, 'E4'), (.5, 'F#4'), (2, 'D4'), (1, 'E4'), (1, 'A4'), (4, 'F#4')]
def theme(stem, inst, t, beat, v=70, oct_=0, th=TH, upto=99, legato=1.04, pan=64, hum=.012):
    for i, (b, q) in enumerate(th[:upto]): n(stem, inst, t + r.normal(0, hum), b * beat * legato, p(q) + 12 * oct_, v + r.normal(0, 3) + (6 if b >= 2 else 0), pan); t += b * beat
    return t
def compose():
    # 01 lake
    t = T['s01']; ch('str', 'slow', t + .3, 12, 'D2 A2', 46); n('str', 'bass', t + .3, 12, 'D1', 50); swell('str', 'slow', [(t, 0), (t + 5, 80), (t + 10, 96)]); swell('str', 'bass', [(t, 0), (t + 5, 90), (t + 12, 90)])
    ch('pad', 'padchoir', t + 2, 11, 'D3 A3 E4', 48); swell('pad', 'padchoir', [(t, 0), (t + 6, 70), (t + 12, 90)])
    for dt, q, v in ((1.8, 'D5', 40), (2.9, 'A5', 34), (4.1, 'E5', 32), (8.6, 'F5', 36), (9.3, 'A5', 40), (10., 'D6', 38)): n('kbd', 'harp', t + dt, 4, q, v, 50)
    theme('wood', 'corang', t + 1.6, .62, 52, 0, upto=3); 
    # 02 under
    t = T['s02']; ch('pad', 'choir', t, 5.2, 'D3 A3 E4 F4', 44); ch('pad', 'choir', t + 5, 5.4, 'Bb2 F3 D4 A4', 46); ch('str', 'slow', t, 5.2, 'D2 A2 F3', 44); ch('str', 'slow', t + 5, 5.2, 'Bb1 F2 D3', 46); swell('str', 'slow', [(t, 90), (t + 9.4, 86)]); swell('pad', 'choir', [(t, 30), (t + 3, 90), (t + 9.4, 84)])
    for i in range(34): q = ['D4', 'A4', 'E5', 'F5', 'A5', 'E5', 'D5', 'A4'] if i < 18 else ['Bb3', 'F4', 'D5', 'A5', 'F5', 'D5', 'C5', 'F4']; n('kbd', 'harp', t + .2 + i * .275 + r.normal(0, .012), 2.4, q[i % 8], 34 + 10 * (i % 4 == 0) + r.normal(0, 3), 44 + (i % 8) * 5)
    n('kbd', 'celesta', t + 6.0, 3, 'A5', 44); n('kbd', 'celesta', t + 7.0, 3, 'F6', 40); n('kbd', 'celesta', t + 8.1, 3, 'D6', 44)
    # 03 strata: the chord is deposited one note at a time
    t = T['s03']; st = 'D2 A2 D3 F3 A3 C4 E4 G4 A4 C5 E5 G5'.split()
    for i, q in enumerate(st): n('str', 'strings', t + i * .56, 8 - i * .56 - .06, q, 44 + i * 4, 30 + (i * 23) % 70); n('kbd', 'harp', t + i * .56, 2, p(q) + 12, 38 + 2 * i, 60)
    swell('str', 'strings', [(t, 60), (t + 5, 92), (t + 7.95, 125), (t + 8.0, 0)]); ch('brass', 'horn', t + 4.6, 3.35, 'D3 A3 E4', 48); swell('brass', 'horn', [(t + 4.6, 10), (t + 7.9, 118), (t + 8, 0)]); n('perc', 'timp', t + 6.6, 1.3, 'D2', 30)
    # 04 the dark: nothing but iron; then a brightness that is almost a chord
    t = T['s04']; n('str', 'bass', t + 2.0, 4.6, 'D1', 40); swell('str', 'bass', [(t + 2, 10), (t + 6.4, 110)]); ch('str', 'trem', t + 4.2, 2.8, 'A4 D5 E5 A5', 46); swell('str', 'trem', [(t + 4.2, 0), (t + 6.9, 127), (t + 7.05, 40)]); ch('pad', 'choir', t + 5.4, 1.7, 'D4 A4 E5', 60)
    # 05 title
    t = T['s05']; ch('str', 'strings', t - .05, 5.4, 'D2 A2 D3 A3 D4 F#4 A4', 74); swell('str', 'strings', [(t - .1, 118), (t + 2, 96), (t + 5.3, 40), (t + 5.5, 90)]); ch('pad', 'choir', t, 5.2, 'D3 A3 D4 A4', 66); ch('brass', 'horn', t, 4.6, 'D3 A3', 62); swell('brass', 'horn', [(t, 100), (t + 4.6, 30)]); n('bell', 'bells', t, 6, 'D4', 78); n('perc', 'timp', t, 2, 'D2', 84)
    theme('str', 'cello', t + .5, .52, 78, -1, TM, 8); 
    # 06 quarry - the pulse is the mason's: one blow every .47 s
    b = .47; g = T['s07'] + 1.0; t = T['s06']; k0 = int((g - t) / b)
    for k in range(k0 + 45):
        s = g - (k0 - k) * b
        if s < t + .4 or s > T['s08a'] + 6.2: continue
        i = k - k0; bar = i % 8; q = ['D3', 'A3', 'D4', 'A3', 'C3', 'G3', 'D4', 'G3'][bar] if (i // 8) % 2 == 0 else ['Bb2', 'F3', 'D4', 'F3', 'C3', 'G3', 'E4', 'G3'][bar]; n('pluck', 'pizz', s, .3, q, 50 + 14 * (bar in (0, 4)), 52); 
        if bar in (0, 3, 6): n('perc', 'taiko', s, .5, 'D2' if bar == 0 else 'A2', 34 + 12 * (bar == 0), 70)
        if bar % 2 == 0 and s < T['s07']: n('pluck', 'dulcimer', s + b / 2, .5, p(q) + 24, 34, 84)
    e = theme('wood', 'oboe', g - 14 * b, b * 1.0, 62, 1, upto=8); theme('wood', 'oboe', g + 2 * b, b * 1.5, 0 + 50, 0, upto=0)
    ch('str', 'slow', t + .3, 9, 'D2 A2 D3', 46); swell('str', 'slow', [(t, 50), (t + 4, 86), (t + 9, 70), (T['s07'] + 10.5, 60), (T['s07'] + 11.5, 80)]); ch('str', 'slow', T['s07'], 5.6, 'D2 A2 F3', 42); ch('str', 'slow', T['s07'] + 5.6, 6, 'Bb1 F2 D3 A3', 44)
    theme('str', 'viola', T['s07'] + 5.8, .56, 58, 0, upto=9)
    # 08a / 08 the wall goes up
    t = T['s08a']; ch('str', 'slow', t, 6.5, 'G1 D2 Bb2 F3', 48); swell('str', 'slow', [(t, 60), (t + 6.4, 100)]); ch('brass', 'horn', t + 4.3, 2.2, 'D3 A3', 60); swell('brass', 'horn', [(t + 4.3, 90), (t + 6.5, 50)]); n('perc', 'timp', t + 4.3, 1.5, 'D2', 90); n('perc', 'taiko', t + 4.3, 1.5, 'D2', 90)
    t = T['s08']; H = [('D2 A2', 'D3 F3 A3 D4'), ('Bb1 F2', 'D3 F3 Bb3 D4'), ('F2 C3', 'C3 F3 A3 C4'), ('C2 G2', 'E3 G3 C4 E4'), ('G1 D2', 'D3 G3 Bb3 D4'), ('A1 E2', 'E3 A3 C#4 E4'), ('D2 A2', 'F#3 A3 D4 F#4')]; bl = 11 / 7
    for i, (lo, up) in enumerate(H):
        s = t + i * bl; ch('str', 'strings', s, bl * 1.02, lo, 66 + 7 * i); ch('brass', 'horn' if i < 4 else 'brass', s, bl * 1.0, up, 44 + 8 * i); n('perc', 'timp', s, 1.2, lo.split()[0], 60 + 8 * i); n('perc', 'taiko', s, 1., 'D2', 62 + 8 * i); ch('pad', 'choir', s, bl, up, 40 + 8 * i) if i > 1 else None
        a = up.split(); 
        for j in range(12): n('ost', 'strings', s + j * bl / 12, bl / 12 * .9, p(a[[0, 2, 1, 3, 2, 1, 0, 2, 3, 1, 2, 3][j]]) + 12, 52 + 5 * i + 14 * (j % 3 == 0), 80)
        [n('perc', 'taiko', s + j * bl / 12, .3, 'A2', 34 + 7 * i, 50) for j in (3, 6, 8, 9, 10, 11) if i > 1]
    theme('brass', 'trumpet', t + 2 * bl, bl * .40, 84, 0, TM, 8); theme('brass', 'trombone', t + 2 * bl, bl * .40, 80, -1, TM, 8); swell('str', 'strings', [(t, 80), (t + 10.8, 127)])
    # 09 the bowl: horns of the arena
    t = T['s09']
    for dt, q, d in ((.1, 'D3 A3 D4', 1.1), (1.3, 'D3 A3 D4', .35), (1.7, 'E3 B3 E4', .35), (2.1, 'F3 C4 F4', 1.6)): ch('brass', 'trombone', t + dt, d, q, 92); ch('brass', 'horn', t + dt, d, q, 88)
    for dt in (.1, 1.3, 1.7, 2.1, 3.4, 3.7, 4.0, 4.6, 5.8, 6.4): n('perc', 'taiko', t + dt, 1.2, 'D2', 92 if dt < 3 else 66); 
    ch('str', 'trem', t + 3.6, 3.5, 'D3 Eb3 A3', 44); swell('str', 'trem', [(t + 3.6, 20), (t + 7, 90), (t + 7.1, 0)])
    # 10 two shadows: a heart
    t = T['s10']; 
    for i in range(16): s = t + .1 + i * .53; n('perc', 'taiko', s, .8, 'D2', 70 + 1.5 * i); n('perc', 'taiko', s + .17, .8, 'D2', 44 + i)
    n('str', 'cello', t, 6.4, 'D2', 60); n('str', 'bass', t, 6.5, 'D1', 64); ch('str', 'trem', t + 3, 3.45, 'Eb4 E4 A4', 40); swell('str', 'trem', [(t + 3, 0), (t + 6.4, 120), (t + 6.5, 0)]); n('brass', 'tuba', t + 5.3, 1.2, 'D1', 80)
    # 10b one shadow
    t = T['s10b']; n('str', 'cello', t + .6, 3.0, 'A2', 52); n('str', 'cello', t + 3.6, 3.2, 'G2', 48); n('pad', 'voice', t + 1.2, 5.6, 'D4', 40); swell('pad', 'voice', [(t + 1, 0), (t + 3, 60), (t + 6.8, 10)]); n('perc', 'taiko', t + .2, 2, 'D2', 60)
    # 11 nobody came
    t = T['s11']
    for i, (dt, q, v) in enumerate([(1.0, 'D5', 42), (1.7, 'E5', 36), (2.1, 'A5', 46), (3.6, 'G5', 38), (4.3, 'F5', 38), (5.0, 'E5', 40), (5.9, 'F5', 34), (6.4, 'D5', 42), (7.7, 'C5', 34), (8.4, 'E5', 36), (9.3, 'D5', 44), (10.4, 'A5', 34), (11.0, 'D6', 32)]): n('kbd', 'piano', t + dt, 4, q, v + 6, 60)
    for dt, q in ((1.0, 'D3 A3'), (3.6, 'Bb2 F3'), (5.9, 'G2 D3'), (7.7, 'A2 E3'), (9.3, 'D3 A3'), (11., 'D2 A2')): ch('kbd', 'piano', t + dt, 4.5, q, 38, 60, .06)
    ch('str', 'slow', t + 4.5, 8.4, 'D4 A4', 34); ch('str', 'slow', t + 8.8, 4.2, 'E5 A5', 30); swell('str', 'slow', [(t, 0), (t + 8, 76), (t + 13, 10)])
    # 12 for the iron
    t = T['s12']
    for i in range(14): n('pluck', 'pizz', t + .3 + i * .55 + r.normal(0, .01), .3, ['D2', 'D2', 'Eb2', 'D2', 'A1', 'D2', 'F2', 'Eb2'][i % 8], 54 + 2 * i)
    ch('str', 'trem', t + 2, 6, 'A3 Bb3', 34); swell('str', 'trem', [(t + 2, 0), (t + 5.1, 100), (t + 5.3, 30), (t + 8, 110)]); n('wood', 'bassoon', t + 1.2, 2.2, 'D2', 50); n('wood', 'bassoon', t + 3.5, 1.5, 'Eb2', 54)
    # 13 the ground
    t = T['s13']; ch('brass', 'trombone', t + 1.5, 5, 'D2 Eb2 A2', 92); ch('brass', 'tuba', t + 1.5, 6, 'D1', 100); ch('str', 'trem', t + 1.4, 6.2, 'D3 Eb3 G#3 A3 D4 Eb4', 80); swell('str', 'trem', [(t, 40), (t + 1.5, 127), (t + 4, 120), (t + 7.8, 0)]); swell('brass', 'trombone', [(t + 1.5, 60), (t + 3, 127), (t + 6.5, 10)])
    for i in range(40): n('perc', 'timp', t + 1.5 + i * .09, .3, 'D2', 110 - i * 1.4 + r.normal(0, 5))
    for dt in (1.5, 2.6, 3.1, 3.9, 4.4, 5.2): n('perc', 'taiko', t + dt, 2, 'D2', 120 - dt * 6)
    # 14 part of a hill
    t = T['s14']; theme('str', 'cello', t + .7, .60, 70, -1); ch('str', 'slow', t + .4, 4.8, 'D2 A2 F3', 40); ch('str', 'slow', t + 5.2, 4.6, 'Bb1 F2 D3', 40); swell('str', 'slow', [(t, 0), (t + 3, 70), (t + 9.5, 60)])
    # 15 the kiln : a lament on a falling bass
    t = T['s15']
    for i, (lo, up) in enumerate((('D2', 'D4 F4 A4'), ('C#2', 'C#4 E4 A4'), ('C2', 'C4 F4 A4'), ('B1', 'D4 F4 G4'), ('Bb1', 'D4 F4 G4'), ('A1', 'C#4 E4 G4'))): s = t + .3 + i * 1.95; n('str', 'bass', s, 2., p(lo) , 64); n('str', 'cello', s, 2., p(lo) + 12, 58); ch('pad', 'choir', s, 2.05, up, 54)
    swell('pad', 'choir', [(t, 20), (t + 5, 90), (t + 9, 112), (t + 12, 20)]); theme('str', 'violin', t + 1.2, .74, 56, 0, upto=9)
    # 16 the road
    t = T['s16']
    for i in range(14): s = t + .15 + i * .48; n('pluck', 'pizz', s, .3, ['D3', 'A2', 'F3', 'A2', 'C3', 'G2', 'E3', 'G2'][i % 8], 60 if i % 2 == 0 else 48); n('pluck', 'nylon', s + .24, .5, ['A4', 'D5', 'A4', 'F4', 'G4', 'C5', 'G4', 'E4'][i % 8], 40, 84)
    theme('wood', 'clar', t + .6, .40, 58, 0, upto=9)
    # 17 the workshop, some time after 1600: a ground bass
    t = T['s17']; q8 = .22; bs = 'D3 A2 Bb2 F2 G2 D2 G2 A2'.split(); hh = ['D F A', 'C# E A', 'D F Bb', 'C F A', 'D G Bb', 'D F A', 'D G Bb', 'C# E A']
    for i in range(11):
        s = t + .2 + i * q8 * 4; 
        if s > t + 10.0: break
        b_ = bs[i % 8]; n('pluck', 'harpsi', s, q8 * 3.6, b_, 74); n('str', 'cello', s, q8 * 3.7, b_, 56); a = hh[i % 8].split(); 
        for j in range(8): z = a[[0, 1, 2, 1, 2, 1, 0, 1][j]]; n('pluck', 'harpsi', s + j * q8 / 2, q8 * .55, p(z + '5') - (12 if i < 3 and j % 2 else 0), 58 + 8 * (j == 0), 74)
    theme('str', 'violin', t + .2 + 2 * q8 * 4, q8 * 2, 74, 1, upto=11, legato=.92); theme('str', 'violin', t + .2 + 4 * q8 * 4, q8 * 2, 62, 0, upto=9, legato=.92, pan=90); ch('pluck', 'harpsi', t + 10.1, 1.4, 'D3 A3 D4 F4 A4', 66, 64, .035)
    # 18 water
    t = T['s18']; ch('str', 'slow', t + 5.0, 4.6, 'D3 A3', 36); 
    for i in range(30): n('kbd', 'harp', t + 4.4 + i * .19 + r.normal(0, .01), 2.2, ['D4', 'A4', 'D5', 'E5', 'F#5', 'A5', 'D6', 'A5', 'F#5', 'E5', 'D5', 'A4'][i % 12], 32 + i * .8, 44 + (i % 12) * 4)
    ch('str', 'strings', t + 9.0, 4.4, 'D2 A2 D3 F#3 A3 D4', 56); ch('str', 'strings', t + 9.4, 4.0, 'E4 A4 D5', 50); swell('str', 'strings', [(t + 9, 20), (t + 11, 104), (t + 13.2, 60)]); swell('str', 'slow', [(t + 5, 10), (t + 9, 90)]); ch('pad', 'choir', t + 9.2, 4.2, 'D4 F#4 A4', 44); swell('pad', 'choir', [(t + 9.2, 20), (t + 11, 90), (t + 13.4, 30)]); theme('wood', 'corang', t + 8.8, .46, 60, 0, TM, 8); n('bell', 'celesta', t + 9.5, 3, 'A5', 50)
    # 19 the same tune, worn by four centuries
    t = T['s19']; bt = .30; theme('q19', 'organ', t + .1, bt, 70, 0, upto=9); 
    for i, c in enumerate(('D3 A3 D4 F4', 'F3 A3 C4', 'A2 E3 A3 C#4', 'Bb2 F3 Bb3 D4', 'A2 E3 A3')): ch('q19', 'organ', t + .1 + i * .62, .62, c, 58)
    ch('q19', 'choir', t + .1, 3.1, 'D4 A4', 50); t2 = t + 3.35; n('bell', 'bells', t2 + .2, 3, 'D3', 86); n('q19', 'viola', t2 + .2, 2.6, 'D3', 56); theme('q19', 'viola', t2 + .4, .42, 60, 0, upto=5); n('q19', 'bass', t2, 2.9, 'D1', 60)
    t3 = t + 6.15; bt = .2375; theme('q19', 'piccolo', t3 + .1, bt, 74, 1, TM, 10, legato=.8); theme('q19', 'flute', t3 + .1, bt, 66, 1, TM, 10, legato=.8); [ch('q19', 'horn', t3 + .1 + i * bt * 2, .2, 'D3 A3' if i % 4 < 2 else 'A2 E3', 50) for i in range(6)]
    t4 = t + 9.1; bt = .25; theme('q19', 'accordion', t4 + .05, bt, 66, 1, TM, 11, legato=.95)
    for i in range(7): s = t4 + .05 + i * bt * 2; n('q19', 'bass', s, .3, ['D2', 'A1', 'G1', 'A1', 'D2', 'A1', 'D2'][i], 70); ch('q19', 'mandolin', s + bt, .18, ['F#4 A4 D5', 'E4 A4 C#5', 'D4 G4 B4', 'E4 G4 C#5', 'F#4 A4 D5', 'E4 G4 C#5', 'F#4 A4 D5'][i], 56, 84, .012)
    # 20 a child
    t = T['s20']; theme('kbd', 'musicbox', t + .8, .52, 62, 1, TM); theme('wood', 'flute', t + 4.9, .42, 44, 1, TM, 6); ch('str', 'slow', t + .4, 4.4, 'D3 F#3 A3', 34); ch('str', 'slow', t + 4.8, 4.4, 'G2 D3 B3', 36); swell('str', 'slow', [(t, 0), (t + 3, 70), (t + 9, 90)])
    # 21 the city
    t = T['s21']; H = [('D2 A2', 'D3 F#3 A3'), ('G1 D2', 'D3 G3 B3'), ('B1 F#2', 'D3 F#3 B3'), ('G1 D2', 'D3 G3 B3'), ('D2 A2', 'F#3 A3 D4'), ('A1 E2', 'E3 A3 C#4'), ('B1 F#2', 'F#3 B3 D4'), ('G1 D2', 'G3 B3 D4'), ('D2 A2', 'F#3 A3 D4')]; bl = 1.72
    for i, (lo, up) in enumerate(H):
        s = t + i * bl; L = min(1, i / 4.) if i < 7 else (.7 if i == 7 else .5); ch('str', 'strings', s, bl * 1.04, lo + ' ' + up, 40 + 44 * L); ch('pad', 'choir', s, bl * 1.04, up, 30 + 44 * L) if i > 1 else None; ch('brass', 'horn', s, bl, up, 26 + 48 * L) if i > 2 else None
        if i in (3, 4, 5, 6): n('perc', 'timp', s, 1.2, lo.split()[0], 60 + 30 * L)
        a = (up + ' ' + up).split(); [n('kbd', 'harp', s + j * bl / 8, 1.6, p(a[[0, 1, 2, 4, 5, 4, 2, 1][j] % len(a)]) + (12 if j < 3 or j > 5 else 24), 40 + 22 * L, 40 + j * 6) for j in range(8)]
    theme('str', 'violin', t + 1.72, .60, 62, 1, TM, 5); u = t + 4 * bl; theme('str', 'violin', u, .52, 92, 1, TM); theme('ost', 'strings', u, .52, 84, 1, TM); theme('brass', 'horn', u, .52, 70, 0, TM); swell('str', 'strings', [(t, 60), (t + 6.9, 122), (t + 11, 118), (t + 15.5, 50)]); n('perc', 'taiko', u, 2, 'D2', 84)
    # 22 / 23 back to water
    t = T['s22']; ch('pad', 'choir', t, 5.6, 'D3 A3 E4 F#4', 40); ch('pad', 'choir', t + 5.6, 5.6, 'Bb2 F3 D4 A4', 42); ch('str', 'slow', t, 5.6, 'D2 A2 F#3', 40); ch('str', 'slow', t + 5.6, 5.6, 'Bb1 F2 D3', 42); swell('pad', 'choir', [(t, 60), (t + 6, 90), (T['s23'] + 11, 40)]); swell('str', 'slow', [(t, 70), (T['s23'] + 6, 80), (T['s23'] + 11, 20)])
    for i in range(36): q = ['D4', 'A4', 'E5', 'F#5', 'A5', 'E5', 'D5', 'A4'] if i < 19 else ['Bb3', 'F4', 'D5', 'A5', 'F5', 'D5', 'C5', 'F4']; n('kbd', 'harp', t + .2 + i * .295 + r.normal(0, .012), 2.4, q[i % 8], 36 - i * .3 + 8 * (i % 4 == 0), 44 + (i % 8) * 5)
    n('kbd', 'celesta', t + 5.6, 4, 'D6', 60)
    t = T['s23']; ch('pad', 'padchoir', t, 11, 'D3 A3 E4', 42); ch('str', 'slow', t, 11, 'D2 A2', 40); n('str', 'bass', t, 11, 'D1', 44); theme('wood', 'corang', t + 4.6, .60, 50, 0, upto=3); n('kbd', 'celesta', t + 7.7, 5, 'A5', 52); n('kbd', 'harp', t + 7.7, 5, 'D3', 60); n('bell', 'bells', t + 7.72, 6, 'D4', 40)
    # end
    t = T['end']; e = theme('kbd', 'piano', t + 1.2, .74, 56, 0); [ch('kbd', 'piano', t + 1.2 + dt, 4, q, 40, 60, .05) for dt, q in ((0, 'D2 A2 F3'), (2.96, 'Bb1 F2 D3'), (5.9, 'G2 D3 Bb3'), (8.1, 'A1 E2 C#3'), (9.6, 'D2 A2 D3'))]
    ch('str', 'slow', t + 8.6, 7.6, 'D2 A2 D3 F#3 A3', 40); swell('str', 'slow', [(t + 8.6, 0), (t + 11.5, 84), (t + 16.6, 0)]); n('kbd', 'celesta', t + 12.6, 4, 'F#5', 44); n('kbd', 'celesta', t + 13.4, 4, 'A5', 38); n('kbd', 'celesta', t + 14.4, 4, 'D6', 36)

def midi(stem, path):
    TPS = 960; insts = sorted({e[4] for e in STEM[stem]}); chan = {k: (i if i < 9 else i + 1) for i, k in enumerate(insts)}; ev = []
    for k, c in chan.items(): ev += [(0, 0, bytes([0xC0 | c, PROG[k]])), (0, 0, bytes([0xB0 | c, 7, 110])), (0, 0, bytes([0xB0 | c, 11, 100])), (0, 0, bytes([0xB0 | c, 91, 0])), (0, 0, bytes([0xB0 | c, 93, 0]))]
    for t, d, q, v, k, pan in STEM[stem]: c = chan[k]; a = int(max(0, t) * TPS); ev += [(a, 1, bytes([0xB0 | c, 10, pan])), (a, 2, bytes([0x90 | c, q, v])), (int(max(0, t + d) * TPS), 0, bytes([0x80 | c, q, 0]))]
    for t, k, cc, val in CC.get(stem, []):
        if k in chan: ev.append((int(max(0, t) * TPS), 1, bytes([0xB0 | chan[k], cc, max(0, min(127, val))])))
    ev.sort(key=lambda e: (e[0], e[1])); out = bytearray(b'\x00\xff\x51\x03' + (1000000).to_bytes(3, 'big')); last = 0
    def vlq(x): b = [x & 127]; x >>= 7; 
    def var(x):
        b = [x & 127]; x >>= 7
        while x: b.append((x & 127) | 128); x >>= 7
        return bytes(b[::-1])
    for a, _, m in ev: out += var(a - last) + m; last = a
    out += var(TPS * 4) + b'\xff\x2f\x00'; open(path, 'wb').write(b'MThd' + struct.pack('>IHHH', 6, 0, 1, TPS) + b'MTrk' + struct.pack('>I', len(out)) + bytes(out))
if __name__ == '__main__':
    compose(); d = f'{WORK}/audio/score'; os.makedirs(d, exist_ok=True); only = sys.argv[1:] or list(STEM); ps = []
    for s in only: midi(s, f'{d}/{s}.mid'); ps.append(subprocess.Popen(['fluidsynth', '-ni', '-g', '.7', '-r', '48000', '-R', '0', '-C', '0', '-O', 'float', '-T', 'wav', '-F', f'{d}/{s}.wav', SF, f'{d}/{s}.mid'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)); (len(ps) % 3 == 0) and [q.wait() for q in ps]
    [q.wait() for q in ps]; import soundfile as sf
    for s in only: a, sr = sf.read(f'{d}/{s}.wav'); print(s, len(STEM[s]), 'notes', round(len(a) / sr, 1), 's peak', round(float(abs(a).max()), 3))
