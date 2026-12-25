import glob
js=open(glob.glob('dist/assets/*.js')[0]).read().replace('</script','<\\/script')
css=open(glob.glob('dist/assets/*.css')[0]).read()
import re, base64, gzip, hashlib, io, os, shutil, subprocess
from PIL import Image
css=re.sub(r',\s*url\(data:font/woff;base64,[^)]*\)\s*format\("woff"\)','',css) # every browser that runs the game reads woff2
# what the first screen can do without comes after the game (src/late.ts waits for it): the picture of the land, and the typefaces of papers and of rare letters
def move(pattern,text,to):
    found=re.findall(pattern,text)
    if not found: raise SystemExit('nothing to put last: '+pattern)
    return re.sub(pattern,to,text),found
js,[land]=move(r'data:image/webp;base64,[A-Za-z0-9+/=]{100000,}',js,'#wo-land')
css,rare=move(r'@font-face\s*\{font-family:(?:Literata|Archivo(?=;[^}]*unicode-range:U\+100-))[^}]*\}',css,'')
if len(rare)!=5: raise SystemExit(f'{len(rare)} typefaces to put last instead of 5')
last=f'<style id="wo-late">{"".join(rare)}</style><script type="text/plain" id="wo-land">{land}</script>'
# until the game is there: its name, on the desktop
wait='<style>@media(min-width:901px){#root:empty{position:fixed;left:30px;top:24px;color:#eef2f6;font:600 34px/1.3 system-ui,sans-serif}#root:empty::before{content:"World Order"}#root:empty::after{content:"The map is on its way.";display:block;font-weight:400;font-size:15px;color:#93a4b5}}</style>'
# the painted faces come last in the file: the game starts while they are still on their way (they are only in styles)
face_css=open('public/faces/faces.css').read()
from concurrent.futures import ThreadPoolExecutor
CACHE='node_modules/.cache/faces/'
os.makedirs(CACHE,exist_ok=True)
def avif(name): # a quarter smaller than WebP at the same quality; every browser since 2024 reads it, and only the desktop shows faces
    raw=open('public/faces/'+name,'rb').read(); quality=50 if name.startswith('now') else 46
    kept=f'{CACHE}{hashlib.md5(raw).hexdigest()}-{quality}.avif' # making them takes a minute or two: only a sheet that has changed is made again
    if not os.path.exists(kept):
        b=io.BytesIO(); Image.open(io.BytesIO(raw)).convert('RGB').save(b,'AVIF',quality=quality,speed=6,max_threads=1)
        with open(kept+'.new','wb') as f: f.write(b.getvalue())
        os.replace(kept+'.new',kept)
    return open(kept,'rb').read()
sheets=re.findall(r'url\((\w+\.webp)\)',face_css)
with ThreadPoolExecutor(4) as pool: small=dict(zip(sheets,pool.map(avif,sheets)))
faces=re.sub(r'url\((\w+\.webp)\)',lambda m:'url(data:image/avif;base64,'+base64.b64encode(small[m[1]]).decode()+')',face_css)
about='<meta name="claude:search" content="World Order, a real-time grand-strategy game on a world map. Lead any country: give orders in your own words, telephone other leaders, run the economy and the army, and jump ahead in time while other governments act on their own. A world map at night, with your own country in daylight. In the spirit of Hearts of Iron and geopolitical simulators.">'
top=f'<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,maximum-scale=1"><title>World Order</title>{about}'
music="window.WO_LATE=1;window.WO_AVIF=1;window.WO_MUSIC_BASE='https://raw.githubusercontent.com/alshakhhassanilias-alt/ilias-the-great/claude/jolly-pascal-bfgefn/public/music/'"
# the code, the styles and the map are packed (gzip); scripts/unpack.js unpacks them. A font that is used twice is there once.
fonts=[]
def once(m):
    if m[0] not in fonts: fonts.append(m[0])
    return f'@@{fonts.index(m[0])}@@'
short=re.sub(r'data:font/woff2;base64,[A-Za-z0-9+/=]+',once,css)
pack=lambda text:base64.b64encode(gzip.compress(text.encode(),9,mtime=0)).decode()
start=re.sub(r'^\s*/\*.*?\*/\s*','',open('scripts/unpack.js').read(),flags=re.S)
start=re.sub(r'\n\s*','\n',start)
raw_js=js.replace('<\\/script','</script') # (it travels packed, so nothing in it can end the page)
open('play/world-order.html','w').write(f'''{top}<style>html{{background:#07111b}}</style>{wait}</head><body><div id="root"></div><script>{music}</script><script type="text/plain" id="wo-css">{pack(chr(1).join([short,*fonts]))}</script><script type="text/plain" id="wo-js">{pack(raw_js)}</script><script>{start}</script>{last}<style id="faces">{faces}</style></body></html>''')

# the main version: the same game as a hosted page with the live AI (publish the folder dist-page, see HANDOVER.md).
# That page may not load anything from other sites, so it carries its own music, as MP3, and the faces as files beside it: a page
# with hundreds of pictures written into it cannot be reviewed, and then nobody outside the owner's organization may open it.
os.makedirs('dist-page/music',exist_ok=True)
shutil.rmtree('dist-page/faces',ignore_errors=True); shutil.copytree('public/faces','dist-page/faces')
# its code is written out plainly, so that it can be reviewed (a server sends it compressed anyway)
open('dist-page/index.html','w').write(f'''{top}<style>{css}</style>{wait}</head><body><div id="root"></div><script>window.WO_LATE=1;window.WO_MUSIC_BASE='music/';window.WO_MUSIC_EXT='.mp3'</script><script type="module" async>{js}</script>{last}<link rel="stylesheet" href="faces/faces.css"></body></html>''')
jobs=[]
for f in sorted(glob.glob('public/music/*.ogg')):
    out='dist-page/music/'+os.path.basename(f)[:-4]+'.mp3'
    if os.path.exists(out) and os.path.getmtime(out)>os.path.getmtime(f): continue
    try: jobs.append(subprocess.Popen(['ffmpeg','-v','error','-y','-i',f,'-b:a','128k',out]))
    except FileNotFoundError: print('no ffmpeg: the hosted page would have no music'); break
for j in jobs:
    if j.wait(): raise SystemExit('a track could not be converted')
