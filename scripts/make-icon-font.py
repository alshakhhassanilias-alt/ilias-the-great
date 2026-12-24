#!/usr/bin/env python3
"""The desktop's icons: every emoji the game uses, as line drawings in the colour of the text (src/fonts/icons.woff2).

The pictures come from Noto Emoji (monochrome, SIL Open Font License, src/fonts/OFL.txt). Run this after adding an emoji to
the game (the test "round 74" says when one is missing):
    pip install fonttools brotli; npm pack @fontsource/noto-emoji; tar xzf fontsource-noto-emoji-*.tgz
    python3 scripts/make-icon-font.py package/files
"""
import glob, re, sys
from fontTools import subset
from fontTools.merge import Merger
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables._c_m_a_p import CmapSubtable

EMOJI = re.compile('[\U0001F000-\U0001FAFF\u2600-\u27BF\u2B00-\u2BFF\u2300-\u23FF]')
# plain signs that the text typeface draws well, or that are only used by the phone
TEXT = set('✓✔✕✗✘★☆✎☰')

used = set()
for f in glob.glob('src/**/*.ts*', recursive=True):
    used |= set(EMOJI.findall(open(f, encoding='utf8').read()))
used -= TEXT

parts, left = [], {ord(c) for c in used}
for f in sorted(glob.glob(f'{sys.argv[1]}/noto-emoji-*-500-normal.woff2')):
    font = TTFont(f)
    take = left & set(font.getBestCmap())
    if not take:
        continue
    left -= take
    o = subset.Options(); o.layout_features = []; o.hinting = False; o.notdef_outline = True; o.drop_tables += ['GSUB', 'GPOS', 'GDEF', 'vhea', 'vmtx', 'STAT']
    s = subset.Subsetter(o); s.populate(unicodes=take); s.subset(font)
    font.flavor = None; parts.append(f'/tmp/icons-{len(parts)}.ttf'); font.save(parts[-1])
font = Merger().merge(parts)
# many emoji in the game are followed by U+FE0F ("as a picture"): say that this font has a drawing for that form too
cmap = font.getBestCmap()
t14 = CmapSubtable.newSubtable(14)
t14.platformID, t14.platEncID, t14.language, t14.cmap = 0, 5, 0, {}
t14.uvsDict = {0xFE0F: [(c, None) for c in sorted(cmap)]}
font['cmap'].tables.append(t14)
font['name'].names = [n for n in font['name'].names if n.nameID in (0, 13, 14)]
for i in (1, 4, 6):
    font['name'].setName('WOIcons', i, 3, 1, 0x409)
font.flavor = 'woff2'
font.save('src/fonts/icons.woff2')
have = sorted(c for c in used if ord(c) not in left)
open('src/fonts/icons.txt', 'w', encoding='utf8').write(''.join(have) + '\n')
print(len(have), 'icons; without a picture:', ''.join(chr(c) for c in sorted(left)) or 'none')
