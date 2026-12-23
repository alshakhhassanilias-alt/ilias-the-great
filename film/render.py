"""python render.py s07 [--still 1,60,120] [--pct 40] [--spp 8] [--threads 4] [--step 2]
Renders EXR plates (12 fps by default; in-betweens are synthesised later) plus camera data for the compositor."""
import sys, os, json, argparse, time, importlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
p = argparse.ArgumentParser(); p.add_argument('shot'); p.add_argument('--still'); p.add_argument('--pct', type=int); p.add_argument('--spp', type=int)
p.add_argument('--threads', type=int, default=4); p.add_argument('--step', type=int, default=0); p.add_argument('--part', default='0/1'); p.add_argument('--out'); p.add_argument('--quality', type=float, default=1., help='multiplies the samples of the shot')
a = p.parse_args()
import lib; from lib import *
import shots
fn = getattr(shots, a.shot); sc = reset()
sc.render.threads_mode = 'FIXED'; sc.render.threads = a.threads
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1600, 670, 100
info = fn() or {}
import shots_const as K_; MD = K_.MIST.get(a.shot, 60); ms = sc.world.mist_settings; ms.start = 0; ms.depth = MD; ms.falloff = 'INVERSE_QUADRATIC'
N = sc.frame_end; upd = info.get('update'); step = (2 if a.shot in K_.FULL2 else 1) if a.step < 0 else a.step or K_.STEP.get(a.shot, 2)
if a.pct: sc.render.resolution_percentage = a.pct
sc.cycles.samples = a.spp or max(4, round(info.get('spp', 14) * a.quality))
out = a.out or os.environ.get('SPOLIA_FRAMES', f'{A.WORK}/frames') + f'/{a.shot}' + ('_prev' if a.still else ''); os.makedirs(out, exist_ok=True)
if a.still:
    fr = [int(x) if '.' not in x else max(1, int(float(x) * N)) for x in a.still.split(',')]
else:
    fr = list(range(1, N + 2, step))                 # one past the end so the last in-between has a partner
    i, n = map(int, a.part.split('/')); fr = fr[i::n]
json.dump(dict(frames=N, step=step, mist=MD), open(f'{out}/meta.json', 'w'))
for f in fr:
    path = f'{out}/{f:04d}.exr'
    if not a.still and os.path.exists(path): continue
    t = time.time(); sc.frame_set(f)
    if upd: upd(f); bpy.context.view_layer.update()
    c = sc.camera; cd = c.data
    json.dump(dict(m=[list(r) for r in c.matrix_world], lens=cd.lens, sensor=cd.sensor_width), open(f'{out}/{f:04d}.json', 'w'))
    sc.render.filepath = path + '.tmp.exr'; bpy.ops.render.render(write_still=True); os.replace(path + '.tmp.exr', path)
    print(f'FRAME {a.shot} {f}/{N} {time.time() - t:.1f}s', flush=True)
