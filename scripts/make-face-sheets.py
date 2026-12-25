"""The painted faces, twenty-five to a sheet: `python3 scripts/make-face-sheets.py` after any change in src/ui/art/faces.

Reads faces/<group>-<m|f|n|w>-<age>-<number>.webp (320 px) and faces/old/<number>.webp (the same person when old), and writes
  public/faces/now<n>.webp, old<n>.webp   the sheets, five by five; the same place on both is the same person
  public/faces/faces.css                  one class for each sheet
  src/ui/art/faces/index.json             the order on the sheets, and `like` (who looks like whom: kept as it is)
People of one part of the world are on the same sheets, because they are on the screen together.
"""
import glob, json, os
from PIL import Image
R = os.path.join(os.path.dirname(__file__), '..'); F = R + '/src/ui/art/faces/'; O = R + '/public/faces/'
names = sorted(os.path.basename(f)[:-5] for f in glob.glob(F + '*.webp'))
try: like = json.load(open(F + 'index.json'))['like']
except FileNotFoundError: like = {}
os.makedirs(O, exist_ok=True)
for f in glob.glob(O + '*'): os.remove(f)
css, total = [], 0
for n in range(0, len(names), 25):
    part = names[n:n + 25]
    for kind, size, q in (('now', 320, 74), ('old', 240, 68)):
        sheet = Image.new('RGB', (size * 5, size * 5), (16, 27, 38))
        for i, k in enumerate(part):
            im = Image.open(F + (k if kind == 'now' else 'old/' + k.split('-')[3]) + '.webp').convert('RGB')
            sheet.paste(im.resize((size, size), Image.LANCZOS) if im.width != size else im, (i % 5 * size, i // 5 * size))
        name = f'{kind}{n // 25}'
        sheet.save(f'{O}{name}.webp', quality=q, method=6); total += os.path.getsize(f'{O}{name}.webp')
        css.append(f'.face.{name}{{background-image:url({name}.webp)}}')
open(O + 'faces.css', 'w').write('\n'.join(css) + '\n')
numbers = {k.split('-')[3] for k in names}
json.dump({'faces': names, 'like': {k: [x for x in v if x in numbers] for k, v in like.items() if k in numbers}}, open(F + 'index.json', 'w'), separators=(',', ':'))
print(len(names), 'faces,', len(css), 'sheets,', round(total / 1e6, 2), 'MB')
