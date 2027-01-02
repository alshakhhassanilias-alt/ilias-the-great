"""The country round Rome, far off: real slopes with spurs, gullies and woods, and dry fields, in place of flat cut-out ridges."""
import bpy, math, numpy as np
from lib import *; from shots_const import np_fbm
from shots_a import gridfaces, update_mesh

def groundmat(name, dry, wood, patch, mixed=.5, tone=1.):
    """dry grass and dark scrub in patches of every size; 'gully' (per vertex) gathers the woods where water runs"""
    m, nt, b, _ = material(name); co = coords(nt, 'World'); g = nt.add('ShaderNodeAttribute', attribute_name='gully').outputs['Fac']
    k = nt.math('ADD', nt.math('ADD', nt.noise(co, 1 / patch, 12, .68), nt.math('MULTIPLY', g, .55)), mixed - .5); w = nt.maprange(k, .47, .60, 0, 1, True)
    d = nt.mix(nt.noise(co, 2.7 / patch, 9, .7), tuple(c * .62 * tone for c in dry) + (1,), tuple(c * 1.38 * tone for c in dry) + (1,)); v = nt.mix(nt.noise(co, 14 / patch, 6, .7), tuple(c * .5 * tone for c in wood) + (1,), tuple(c * 1.5 * tone for c in wood) + (1,))
    nt.set(b, 'Base Color', nt.mix(w, d, v)); nt.set(b, 'Roughness', .95); nt.set(b, 'Specular IOR Level', .1)
    nt.set(b, 'Normal', nt.add('ShaderNodeBump', {'Height': nt.math('ADD', nt.noise(co, 9 / patch, 8, .7), nt.math('MULTIPLY', w, .5)), 'Strength': .6, 'Distance': patch * .05}).outputs[0]); return m

def hills(layers, at=(0., 0.), a0=-60, a1=60, z0=-3., na=900, nr=150):
    """layers of (distance, height, seed, peak angle, its width, dry, wood): each a massif seen from 'at', angles by compass from +y to +x"""
    for k, (R, h, sd, pk, wd, dry, wood) in enumerate(layers):
        th = np.radians(np.linspace(a0, a1, na))[:, None]; s = np.linspace(0, 1, nr)[None]; r = R * (.72 + .55 * s); x = at[0] + np.sin(th) * r; y = at[1] + np.cos(th) * r
        env = .34 + .42 * np_fbm(th * 5. + 3 * k, 0 * th, sd, 5, 1.) + .55 * np.exp(-((np.degrees(th) - pk) / wd) ** 2); crest = .60 + .10 * np_fbm(th * 9., 0 * th, sd + 20, 4, 1.)
        u = np.where(s < crest, s / crest, (1 - s) / (1 - crest)); body = np.clip(u, 0, 1) ** 1.25 * (1.9 - .9 * np.clip(u, 0, 1) ** 1.25)
        L = 2.6 * h + 60; n = np_fbm(x / L, y / L, sd + 40, 7, 1.); spur = 1 - np.abs(n) * 1.5; fine = np_fbm(x / L * 6, y / L * 6, sd + 60, 5, 1.)
        z = z0 + h * np.maximum(env, .06) * body * (.74 + .34 * spur + .05 * fine); gully = np.clip(.5 - spur, 0, 1) + .35 * np.clip(.6 - body, 0, 1)
        o = mesh(f'hills{k}', [(0, 0, 0)], [], groundmat(f'hills{k}', dry, wood, .55 * L)); update_mesh(o, np.stack([x, y, z], -1).reshape(-1, 3), gridfaces(na, nr, True)); o.data.attributes.new('gully', 'FLOAT', 'POINT').data.foreach_set('value', gully.astype(np.float32).ravel()); o.data.shade_smooth()
