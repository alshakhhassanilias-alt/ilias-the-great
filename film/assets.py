"""Downloads and caches the CC0 source assets (Poly Haven, ambientCG)."""
import json, os, subprocess, zipfile, glob
WORK = os.environ.get('SPOLIA_WORK', '/tmp/claude-0/s/085673141659/scratchpad')
CACHE = f'{WORK}/assets'
os.makedirs(CACHE, exist_ok=True)

def _get(url, dst):
    if os.path.exists(dst) and os.path.getsize(dst) > 0: return dst
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    subprocess.run(['curl', '-sSfL', '--retry', '4', '-A', 'asset-fetch/1.0', '-o', dst + '.part', url], check=True)
    os.rename(dst + '.part', dst)
    return dst

def _files(aid):
    p = f'{CACHE}/_meta/{aid}.json'
    _get(f'https://api.polyhaven.com/files/{aid}', p)
    return json.load(open(p))

def hdri(aid, res='2k'):
    return _get(_files(aid)['hdri'][res]['hdr']['url'], f'{CACHE}/hdri/{aid}_{res}.hdr')

def ph_tex(aid, res='2k'):
    """-> dict(diff, rough, nor, disp) of file paths"""
    f = _files(aid); out = {}
    for key, names in dict(diff=['Diffuse', 'diff', 'Color', 'diffuse', 'col_01', 'col_1', 'coll1', 'col1'], rough=['Rough', 'rough'],
                           nor=['nor_gl'], disp=['Displacement', 'disp'], ao=['AO']).items():
        for n in names:
            if n in f:
                r = f[n].get(res) or f[n][sorted(f[n])[0]]
                fmt = 'jpg' if 'jpg' in r else 'png' if 'png' in r else list(r)[0]
                u = r[fmt]['url']
                out[key] = _get(u, f'{CACHE}/tex/{aid}/{os.path.basename(u)}')
                break
    return out

def ph_model(aid, res='1k'):
    b = _files(aid)['blend']
    r = b.get(res) or b[sorted(b)[0]]
    d = r['blend']; root = f'{CACHE}/models/{aid}'
    for rel, inc in d.get('include', {}).items():
        _get(inc['url'], f'{root}/{rel}')
    return _get(d['url'], f'{root}/{os.path.basename(d["url"])}')

def acg(aid, res='2K'):
    d = f'{CACHE}/tex/{aid}'
    if not glob.glob(d + '/*Color*'):
        z = _get(f'https://ambientcg.com/get?file={aid}_{res}-JPG.zip', f'{CACHE}/zip/{aid}.zip')
        zipfile.ZipFile(z).extractall(d)
    g = lambda s: (glob.glob(f'{d}/*_{s}.*') or [None])[0]
    return {k: v for k, v in dict(diff=g('Color'), rough=g('Roughness'), nor=g('NormalGL'), disp=g('Displacement'), ao=g('AmbientOcclusion')).items() if v}

def oga(page, fn):
    """A CC0 model from opengameart.org/content/<page>."""
    return _get('https://opengameart.org/sites/default/files/' + fn, f'{CACHE}/oga/{fn}')

OBJV = dict(beardedman='60947a18', eye='417cbd1a', calcite='858c88', sword='5ac9bf', sallet='c1d459', yetholm='4de8ad', guncarriage='f9038ced', capital='1b61fd19', javelin='727cd01b', boss='6f5b9cf1', kiln='423e15a1', pickaxe='b1a48313', scallop='cc6dd7a1')          # Objaverse.  beardedman and eye are CC BY 4.0, the rest CC0 (see CREDITS.md): Digital Atlas of Ancient Life; Wirtualne Muzea Malopolski and others
def objaverse(key):
    """A CC0 museum scan from the Objaverse set on Hugging Face."""
    import gzip
    u = OBJV[key]; z = _get('https://huggingface.co/datasets/allenai/objaverse/resolve/main/object-paths.json.gz', f'{CACHE}/objaverse/paths.json.gz'); P = json.loads(gzip.open(z).read()); k = [q for q in P if q.startswith(u)]
    assert len(k) == 1, (key, len(k)); return _get('https://huggingface.co/datasets/allenai/objaverse/resolve/main/' + P[k[0]], f'{CACHE}/objaverse/{key}.glb')

def fire(which):
    """Fire that really burned, filmed: 'pile' (a burning slash pile, zfootage.com) and 'embers' (NatureClip), both CC BY 3.0 and named in the credits.
    -> (list of pictures, how bright each one is, where its light sits from left to right).  Kept: only what glows; smoke, trees and snow go black"""
    import cv2, numpy as np
    d = f'{CACHE}/fire'; src, box, fps = dict(pile=(_get('https://archive.org/download/hugeflames/hugeflames.mp4', f'{d}/slash.mp4'), (236, 100, 780, 690), 25), embers=(_get('https://archive.org/download/youtube-_0rc3VrsSQg/_0rc3VrsSQg.mp4', f'{d}/embers.mp4'), (0, 0, 1920, 1080), 30))[which]
    o = f'{d}/{which}'
    if not os.path.exists(o + '.json'):
        os.makedirs(o, exist_ok=True); c = cv2.VideoCapture(src); L = []; i = 0
        if which == 'embers': [c.read() for _ in range(26 * 30)]
        while True:
            k, f = c.read()
            if not k or which == 'embers' and i >= 12 * 30: break
            f = f[box[1]:box[3], box[0]:box[2]].astype(np.float32) / 255; b, g, r = f[..., 0], f[..., 1], f[..., 2]; w = np.clip((r - b * .92 - .10) / .28, 0, 1); w = w * w * (3 - 2 * w); hot = np.clip((np.minimum(r, g) - .72) / .25, 0, 1); w = np.maximum(w, hot * np.clip((r - .8) / .15, 0, 1) if which == 'pile' else 0)
            v = np.clip((cv2.GaussianBlur(r, (0, 0), 2.) - .50) / .25, 0, 1) if which == 'pile' else 1.; w = cv2.GaussianBlur((w * v * v * (3 - 2 * v) if which == 'pile' else w), (0, 0), 1.2); n_ = np.linspace(0, 1, w.shape[1]); n_ = np.clip(np.minimum(n_, 1 - n_) / .14, 0, 1); w = w * (n_ * n_ * (3 - 2 * n_) if which == 'pile' else 1.); x = np.stack([np.minimum(b, g * .55), g, r], -1) * w[..., None]; q = x[..., 2] ** 2.2 + x[..., 1] ** 2.2; cv2.imwrite(f'{o}/{i:04d}.jpg', (np.clip(x, 0, 1) * 255 + .5).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 96]); L.append((float(q.mean()), float((q.sum(0) * np.linspace(-1, 1, q.shape[1])).sum() / max(q.sum(), 1e-6)))); i += 1
        json.dump(L, open(o + '.json', 'w'))
    L = json.load(open(o + '.json')); return [f'{o}/{i:04d}.jpg' for i in range(len(L))], [a for a, _ in L], [b for _, b in L]
