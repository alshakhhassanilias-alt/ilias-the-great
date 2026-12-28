# Packs Unity Labs' CC0 flipbooks (https://unity.com/blog/engine-platform/free-vfx-image-sequences-flipbooks) into assets/fx.webp
# python tools/fxsheet.py <folder with the unpacked zips>
import sys, os, numpy as np
from PIL import Image
D = sys.argv[1]; O = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/assets/fx.webp'
get = lambda n: Image.open(f'{D}/{n}.tga').convert('RGBA')
out = Image.new('RGBA', (2048, 2048))
def grid(i, cols, rows, pick, cw, ch, X, Y, C):
    w, h = i.size[0] / cols, i.size[1] / rows
    for j, f in enumerate(pick):
        x, y = f % cols * w, f // cols * h; out.paste(i.crop((round(x), round(y), round(x + w), round(y + h))).resize((cw, ch), Image.LANCZOS), (X + j % C * cw, Y + j // C * ch))
for k, n in enumerate(['Explosion00/Explosion00_5x5', 'Explosion02/Explosion02_5x5']): out.paste(get(n), (k * 1024, 0))
f = np.array(get('SmallFlame01-smaller-temperature/SmallFlame01-smaller_16x4')); f[..., 3] = np.clip(f[..., :3].max(2).astype(int) * 2, 0, 255); grid(Image.fromarray(f), 16, 4, range(0, 64, 2), 128, 256, 0, 1024, 16)
for k, n in enumerate(['WispySmoke03/WispySmoke03_8x8', 'WispySmoke01/WispySmoke01_8x8']): grid(get(n), 8, 8, range(0, 64, 2), 128, 128, k * 1024, 1536, 8)
out.save(O, quality=72, alpha_quality=70, method=6); print(os.path.getsize(O))
