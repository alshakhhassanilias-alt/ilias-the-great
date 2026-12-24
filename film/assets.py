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

OBJV = dict(beardedman='60947a18', eye='417cbd1a', calcite='858c88', sword='5ac9bf', sallet='c1d459', yetholm='4de8ad', guncarriage='f9038ced', capital='1b61fd19', javelin='727cd01b', boss='6f5b9cf1')          # Objaverse, CC0 only: Digital Atlas of Ancient Life; Wirtualne Muzea Malopolski and others
def objaverse(key):
    """A CC0 museum scan from the Objaverse set on Hugging Face."""
    import gzip
    u = OBJV[key]; z = _get('https://huggingface.co/datasets/allenai/objaverse/resolve/main/object-paths.json.gz', f'{CACHE}/objaverse/paths.json.gz'); P = json.loads(gzip.open(z).read()); k = [q for q in P if q.startswith(u)]
    assert len(k) == 1, (key, len(k)); return _get('https://huggingface.co/datasets/allenai/objaverse/resolve/main/' + P[k[0]], f'{CACHE}/objaverse/{key}.glb')
