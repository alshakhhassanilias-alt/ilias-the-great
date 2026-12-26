import struct,json,re,glob,html,sys
R=sys.argv[1] if len(sys.argv)>1 else '/home/user/ilias-the-great/'
t=open('tools/veh.py').read();rows=[];md=[]
t+=open('tools/props.py').read()+"".join(f"'{k}':dict(f='{f}'" for k,f in dict(maple='4b27adcf',linden='caf08182',poplar='ec7c1d30',twigs='d841c3bc',birch='de6263e5',basil='33fea90e',spasskaya='0f1aaa45',beklemishev='ddb6f1d3',pigeon='5884a0f5',crow='d5a9b0df',parrot='0bb61160',ushanka='1046cd56',beanie='3724de1e',knit='25cb3b05',tape='11c329b7',payphone='f5ba356c',matryoshka='1db8dacf',cat='f668e55f',snowman='1390c6ca',newyear='f1c1e890').items());seen=set()
for k,f in re.findall(r"'(\w+)':dict\(f='(\w+)'",t):
    if f in seen: continue
    seen.add(f)
    p=glob.glob(f'glb/{f}*.glb')[0];b=open(p,'rb').read(20);n=struct.unpack('<I',b[12:16])[0]
    a=json.loads(open(p,'rb').read(20+n)[20:])['asset']['extras'];au=a['author'].split(' (')[0]
    rows.append(f'<a href="{a["source"]}" target="_blank" rel="noopener">{html.escape(a["title"].replace("*",""))}</a> by {html.escape(au)}');md.append(f'| `{k}` | [{a["title"].replace("|","/")}]({a["source"]}) | {au} |')
h=f'''<p>Sadovoye is a technology showcase set in a stylised central Moscow. All people, companies and events in it are fictional.</p>
<h3>Map</h3><p>Streets, buildings, trees, lamps, crossings and shop types: © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>, Open Database Licence. Terrain heights: Terrain Tiles on AWS (Mapzen, with SRTM and other public elevation data).</p>
<h3>People</h3><p>Characters and motion capture from the <a href="https://github.com/microsoft/Microsoft-Rocketbox" target="_blank" rel="noopener">Microsoft Rocketbox Avatar Library</a>, © 2020 Microsoft, MIT Licence. The full licence text ships with the game in <code>licenses/</code>. Fighting, falling and vehicle moves: <a href="https://quaternius.com" target="_blank" rel="noopener">Quaternius</a> Universal Animation Library, CC0, and the CMU Graphics Lab Motion Capture Database. The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.</p>
<h3>Vehicles, trees, landmarks, street furniture, animals, hats and keepsakes</h3><p>Used under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>, converted, simplified and re-materialised for this game: {"; ".join(rows)}.</p>
<h3>Surface materials, grass, firs, benches, bins, lamps and planters</h3><p><a href="https://polyhaven.com" target="_blank" rel="noopener">Poly Haven</a> and <a href="https://ambientcg.com" target="_blank" rel="noopener">ambientCG</a>, CC0.</p>
<h3>Voices</h3><p>Synthetic speech made with Chatterbox by Resemble AI (MIT) from samples that people gave for this purpose: <a href="https://huggingface.co/kyutai/tts-voices" target="_blank" rel="noopener">Kyutai voice donations</a>, CC0, and the <a href="https://datashare.ed.ac.uk/handle/10283/3443" target="_blank" rel="noopener">CSTR VCTK Corpus</a>, University of Edinburgh, CC BY 4.0. No real person said these lines.</p>
<h3>Code and type</h3><p>Polygon triangulation: earcut by Mapbox, ISC Licence. Typefaces: Golos Text and Unbounded, SIL Open Font Licence.</p>'''
open(R+'js/credits.js','w').write("// Generated from the source models' own metadata by tools/credits.py\nexport const CREDITS = "+json.dumps(h,ensure_ascii=False)+';\n')
open(R+'licenses/VEHICLES.md','w').write('# Vehicle, tree, landmark, prop, animal and clothing models\n\nAll under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changes: converted, decimated into levels of detail, re-materialised.\n\n| File id | Model | Author |\n| --- | --- | --- |\n'+'\n'.join(md)+'\n')
