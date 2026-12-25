import glob
js=open(glob.glob('dist/assets/*.js')[0]).read().replace('</script','<\\/script')
css=open(glob.glob('dist/assets/*.css')[0]).read()
import re, base64
css=re.sub(r',\s*url\(data:font/woff;base64,[^)]*\)\s*format\("woff"\)','',css) # every browser that runs the game reads woff2
# the painted faces come last in the file: the game starts while they are still on their way (they are only in styles)
faces=re.sub(r'url\((\w+\.webp)\)',lambda m:'url(data:image/webp;base64,'+base64.b64encode(open('public/faces/'+m[1],'rb').read()).decode()+')',open('public/faces/faces.css').read())
about='<meta name="claude:search" content="World Order, a real-time grand-strategy game on a world map. Lead any country: give orders in your own words, telephone other leaders, run the economy and the army, and jump ahead in time while other governments act on their own. A world map at night, with your own country in daylight. In the spirit of Hearts of Iron and geopolitical simulators.">'
open('play/world-order.html','w').write(f'''<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,maximum-scale=1"><title>World Order</title>{about}<style>{css}</style></head><body><div id="root"></div><script>window.WO_MUSIC_BASE='https://raw.githubusercontent.com/alshakhhassanilias-alt/ilias-the-great/claude/jolly-pascal-bfgefn/public/music/'</script><script type="module" async>{js}</script><style id="faces">{faces}</style></body></html>''')

# the main version: the same game as a hosted page with the live AI (publish the folder dist-page, see HANDOVER.md).
# That page may not load anything from other sites, so it carries its own music, as MP3, and the faces as files beside it: a page
# with hundreds of pictures written into it cannot be reviewed, and then nobody outside the owner's organization may open it.
import os, shutil, subprocess
os.makedirs('dist-page/music',exist_ok=True)
shutil.rmtree('dist-page/faces',ignore_errors=True); shutil.copytree('public/faces','dist-page/faces')
page=open('play/world-order.html').read()
a=page.index('<style id="faces">'); page=page[:a]+'<link rel="stylesheet" href="faces/faces.css">'+page[page.index('</style>',a)+8:]
head,rest=page.split("<script>window.WO_MUSIC_BASE='",1)
open('dist-page/index.html','w').write(head+"<script>window.WO_MUSIC_BASE='music/';window.WO_MUSIC_EXT='.mp3'"+rest.split("'",1)[1])
jobs=[]
for f in sorted(glob.glob('public/music/*.ogg')):
    out='dist-page/music/'+os.path.basename(f)[:-4]+'.mp3'
    if os.path.exists(out) and os.path.getmtime(out)>os.path.getmtime(f): continue
    try: jobs.append(subprocess.Popen(['ffmpeg','-v','error','-y','-i',f,'-b:a','128k',out]))
    except FileNotFoundError: print('no ffmpeg: the hosted page would have no music'); break
for j in jobs:
    if j.wait(): raise SystemExit('a track could not be converted')
