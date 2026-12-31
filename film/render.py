"""python render.py s07 [--still 1,60,120] [--pct 40] [--spp 8] [--threads 4] [--step 2]
Renders EXR plates (12 fps by default; in-betweens are synthesised later) plus camera data for the compositor."""
import sys, os, json, argparse, time, importlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
p = argparse.ArgumentParser(); p.add_argument('shot'); p.add_argument('--still'); p.add_argument('--pct', type=int); p.add_argument('--spp', type=int)
p.add_argument('--threads', type=int, default=4); p.add_argument('--step', type=int, default=0); p.add_argument('--part', default='0/1'); p.add_argument('--out'); p.add_argument('--patch', help='folder of finished plates: render only the shot\'s own region again and lay it into them'); p.add_argument('--quality', type=float, default=1., help='multiplies the samples of the shot')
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
def lay_in(old, path, box):
    """the new piece over the old plate, feathered at its edge"""
    import OpenEXR
    A_, B_ = OpenEXR.File(old), OpenEXR.File(path); h, w = A_.parts[0].channels['ViewLayer.Combined'].pixels.shape[:2]; x0, x1, y0, y1 = box; X, Y = (np.arange(w) + .5) / w, 1 - (np.arange(h) + .5) / h
    g = lambda v, a_, b_, n_: np.clip(np.minimum((v - a_) * n_, (b_ - v) * n_) / 14 - .2, 0, 1); m = (g(Y, y0, y1, h)[:, None] * g(X, x0, x1, w)[None]).astype(np.float32)
    for P_, Q_ in zip(A_.parts, B_.parts):
        for k, c in P_.channels.items():
            v, q = c.pixels, Q_.channels[k].pixels; m_ = m if v.ndim == 2 else m[..., None]; v[...] = np.where(m_ > .5, q, v) if 'Depth' in k or 'Mist' in k else v * (1 - m_) + q * m_
    A_.write(path)
json.dump(dict(frames=N, step=step, mist=MD), open(f'{out}/meta.json', 'w'))
for f in fr:
    path = f'{out}/{f:04d}.exr'
    if not a.still and os.path.exists(path): continue
    t = time.time(); sc.frame_set(f)
    if upd: upd(f); bpy.context.view_layer.update()
    c = sc.camera; cd = c.data
    json.dump(dict(m=[list(r) for r in c.matrix_world], lens=cd.lens, sensor=cd.sensor_width), open(f'{out}/{f:04d}.json', 'w'))
    if a.patch:
        from bpy_extras.object_utils import world_to_camera_view as wv
        q = np.array([wv(sc, c, Vector(v))[:2] for v in (info['region']() if callable(info['region']) else info['region'])]); (x0, y0), (x1, y1) = np.clip(q.min(0), 0, 1), np.clip(q.max(0), 0, 1); R_ = sc.render; R_.use_border, R_.use_crop_to_border = True, False; R_.border_min_x, R_.border_max_x, R_.border_min_y, R_.border_max_y = x0, x1, y0, y1
    sc.render.filepath = path + '.tmp.exr'; bpy.ops.render.render(write_still=True); a.patch and lay_in(f'{a.patch}/{f:04d}.exr', path + '.tmp.exr', (x0, x1, y0, y1)); os.replace(path + '.tmp.exr', path)
    print(f'FRAME {a.shot} {f}/{N} {time.time() - t:.1f}s', flush=True)
