# Furniture, fittings and surfaces for the enterable rooms, from Poly Haven models and materials (CC0)
# -> assets/rooms.bin + tex/rooms_c.webp, tex/rooms_n.webp (normal xy, roughness, alpha).
# Run from the folder holding v5/ph/src/<name>/m.gltf and v5/tx/<name>_{c,n,r}.jpg
import sys,re,numpy as np
sys.path.insert(0,'/home/user/ilias-the-great/tools')
import props as A
from PIL import Image
TS=A.TS;NA=[]
SURF=['diagonal_parquet','herringbone_parquet','laminate_floor_02','marble_tiles','granite_tile','floor_tiles_06','floor_tiles_02','concrete_floor_worn_001','dirty_carpet','old_linoleum_flooring_01','marble_mosaic_tiles',
 'beige_wall_001','painted_plaster_wall','white_plaster_02','floral_jacquard','decrepit_wallpaper','dark_paneled_wood','wooden_panels','painted_brick','white_bricks','long_white_tiles','blue_plaster_weathered','concrete_wall_008','brick_wall_003','velour_velvet','ceiling_interior','rough_pine_door','metal_plate','marble_01','black_painted_planks','peeling_painted_wall','green_metal_rust','quatrefoil_jacquard_fabric']
# name: source, near/far triangle budgets, s scale, only/ex, em {material: class}, base 'top' = hangs from y=0 downwards, 'mid' = on a wall
P={
'armchair':dict(ph='ArmChair_01',t=(3200,500)),'barber':dict(ph='BarberShopChair_01',t=(3600,500)),'till':dict(ph='CashRegister_01',ex='glass',t=(3200,300)),
'chand':dict(ph='Chandelier_01',t=(6500,900),base='top',em={'lamps':6}),'chand2':dict(ph='Chandelier_03',t=(6500,900),base='top',ex='glass'),
'console':dict(ph='ClassicConsole_01',t=(3000,300)),'coffee':dict(ph='CoffeeCart_01',t=(8500,1200)),'wardrobe':dict(ph='GothicCabinet_01',t=(4200,500)),'chair2':dict(ph='GreenChair_01',t=(2600,400)),
'sofa1':dict(ph='Sofa_01',t=(2800,400)),'sofa2':dict(ph='sofa_02',t=(2400,300)),'sofa3':dict(ph='sofa_03',ex='fringe',t=(4200,600)),
'tv':dict(ph='Television_01',t=(1500,200)),'tvs':dict(ph='television_02',t=(1700,250)),'bench':dict(ph='WoodenTable_01',t=(500,100)),
'barstool':dict(ph='bar_chair_round_01',t=(2400,350)),'fruit':dict(ph='bananas',t=(1500,150)),'boombox':dict(ph='boombox',t=(2200,200)),
'cake':dict(ph='carrot_cake',t=(1000,120)),'cake2':dict(ph='strawberry_chocolate_cake',t=(1300,120)),'croissant':dict(ph='croissant',t=(700,80)),
'cage':dict(ph='caged_hanging_light',t=(3600,400),base='top'),'fan':dict(ph='ceiling_fan',t=(3000,400),base='top'),
'laptop':dict(ph='classic_laptop',t=(2600,250),em={'screen':2}),'table_r':dict(ph='coffee_table_round_01',t=(2200,300)),'darts':dict(ph='dartboard',t=(1200,100),base='mid'),
'desklamp':dict(ph='desk_lamp_arm_01',t=(2600,300),em={'light':6}),'chair':dict(ph='dining_chair_02',t=(2400,350)),'table':dict(ph='dining_table',t=(1100,150)),
'drawers':dict(ph='drawer_cabinet',t=(3600,400)),'stove':dict(ph='electric_stove',ex='glass',t=(3000,300)),
'pic1':dict(ph='fancy_picture_frame_01',t=(260,60),base='mid'),'pic2':dict(ph='fancy_picture_frame_02',t=(2600,150),base='mid'),'pic3':dict(ph='hanging_picture_frame_01',ex='glass',t=(500,60),base='mid'),'pic4':dict(ph='hanging_picture_frame_02',ex='glass',t=(500,60),base='mid'),'pic5':dict(ph='hanging_picture_frame_03',ex='glass',t=(1200,80),base='mid'),
'pend':dict(ph='hanging_industrial_lamp',t=(2400,300),base='top',em={'glass':6}),'tablelamp':dict(ph='industrial_pipe_lamp',ex='glass',t=(1800,200)),'cart':dict(ph='industrial_storage_cart',t=(3000,400)),
'exting':dict(ph='korean_fire_extinguisher_01',ex='glass|paper',t=(1700,200)),'clock':dict(ph='mantel_clock_01',ex='glass',t=(1500,120)),'bust':dict(ph='marble_bust_01',t=(2200,250)),
'medbox':dict(ph='medical_box',t=(900,120)),'desk':dict(ph='metal_office_desk',t=(2600,300)),'stool':dict(ph='metal_stool_01',t=(1800,250)),'chest':dict(ph='metal_tool_chest',t=(2600,300)),'toolbox':dict(ph='metal_toolbox',t=(2200,200)),
'armchair2':dict(ph='modern_arm_chair_01',t=(3000,400)),'ceil':dict(ph='modern_ceiling_lamp_01',t=(1500,200),base='top',em={'globe|glass':6}),'coffee_t':dict(ph='modern_coffee_table_01',t=(1200,150)),
'counter':dict(ph='modern_wooden_cabinet',t=(3400,400)),'fluo':dict(ph='mounted_fluorescent_lights',only='.',t=(2600,200),base='top',em={'glass':6}),
'bed':dict(ph='GothicBed_01',t=(5000,700)),'cot':dict(ph='old_bed_frame',t=(6000,800)),'tyre':dict(ph='old_tyre',t=(900,150)),'mirror':dict(ph='ornate_mirror_01',t=(2000,150),base='mid'),
'cupboard':dict(ph='painted_wooden_cabinet',t=(1500,200)),'shelf':dict(ph='painted_wooden_shelves',t=(400,120)),'jerry':dict(ph='plastic_jerrycan',t=(1300,150)),'plastic':dict(ph='plastic_monobloc_chair_01',t=(1600,250)),
'plant':dict(ph='potted_plant_01',t=(9000,1600)),'plant2':dict(ph='potted_plant_02',t=(7000,1400)),'plant3':dict(ph='potted_plant_04',t=(1800,250)),
'roundtable':dict(ph='round_wooden_table_01',t=(2400,350)),'cans':dict(ph='russian_food_cans_01',t=(700,90)),'cctv':dict(ph='security_camera_01',ex='glass',t=(1500,150),base='mid'),
'side':dict(ph='side_table_01',t=(1000,150)),'lowtable':dict(ph='small_wooden_table_01',t=(1200,150)),'rack':dict(ph='steel_frame_shelves_01',s=.1,t=(2200,300)),'rack2':dict(ph='steel_frame_shelves_02',t=(1800,300)),'rack3':dict(ph='steel_frame_shelves_03',t=(3400,500)),
'pillows':dict(ph='throw_pillows_01',t=(1200,150)),'toolcart':dict(ph='tool_cart',t=(4200,500)),'vitrine':dict(ph='vintage_cabinet_01',ex='glass',t=(7000,900)),'daybed':dict(ph='vintage_day_bed',t=(1800,250)),
'kettle':dict(ph='vintage_electric_kettle',ex='glass',t=(1600,150)),'micro':dict(ph='vintage_microwave',ex='glass',t=(1800,150)),'grandclock':dict(ph='vintage_grandfather_clock_01',ex='glass',t=(3000,350)),
'suitcase':dict(ph='vintage_suitcase',only='01',t=(2400,250)),'wallphone':dict(ph='vintage_telephone_wall_clock',ex='glass',t=(1500,120),base='mid'),'wclock':dict(ph='wall_clock',ex='glass',t=(900,90),base='mid'),
'basket':dict(ph='wicker_basket_01',t=(1500,150)),'bottles':dict(ph='wine_bottles_01',t=(3200,350)),'barrel':dict(ph='wine_barrel_01',t=(2200,300)),'bookshelf':dict(ph='wooden_bookshelf_worn',t=(3000,400)),
'crate':dict(ph='wooden_crate_01',t=(1500,150)),'display':dict(ph='wooden_display_shelves_01',t=(1500,250)),'table2':dict(ph='wooden_table_02',t=(500,100)),'metalrack':dict(ph='worn_metal_rack',t=(1800,300)),
'roller':dict(ph='rollershutter_door',only='graffiti',t=(900,100)),'books':dict(ph='book_encyclopedia_set_01',t=(1800,180)),'binder':dict(ph='binder_notebook',t=(600,80)),'chess':dict(ph='chess_set',t=(5200,400)),
'food':dict(ph='long_life_food',t=(1500,150)),'spray':dict(ph='multi_cleaner_bottle',t=(700,90)),'apple':dict(ph='food_apple_01',t=(260,60)),'lemon':dict(ph='lemon',t=(220,50)),'screen':dict(ph='chinese_screen_panels',t=(300,80)),
'vase':dict(ph='brass_vase_01',t=(1200,150)),'console_g':dict(ph='gaming_console',t=(1400,120)),'proj':dict(ph='projector_screen',t=(1600,150),em={'^projector_screen$':2}),
}
def alpha(k,m,ly):
    while len(NA)<len(A.L): NA.append(np.ones((TS,TS),np.float32))
    if ly<255 and m.get('alphaMode')=='MASK' and 'g' in cur: 
        im=cur['g'].img(m['pbrMetallicRoughness']['baseColorTexture']['index'])
        if im.mode=='RGBA': NA[ly]=np.asarray(im.resize((TS,TS),Image.LANCZOS)).astype(np.float32)[...,3]/255
cur={}
def load(k,c):
    d=dict(c);d['ph']='../../../v5/ph/src/'+c['ph'];g=A.GLTF('v5/ph/src/'+c['ph']);cur['g']=g;v=np.vstack([p['p'] for p in g.prims() if not('ex' in c and re.search(c['ex'],p['name']+'|'+p['mat'].get('name',''))) and ('only' not in c or re.search(c['only'],p['name']+'|'+p['mat'].get('name','')))])
    lo,hi=v.min(0),v.max(0);d['h']=(hi[1]-lo[1])*c.get('s',1);d.pop('base',None);m=list(A.load(k,d))
    for p in g.prims():
        nm=p['name']+'|'+p['mat'].get('name','')
        if not('ex' in c and re.search(c['ex'],nm)) and ('only' not in c or re.search(c['only'],nm)): alpha(k,p['mat'],A.layer(g,k,p['mat'])[0])
    if c.get('base')=='top': m[0][:,1]-=d['h']
    if c.get('base')=='mid': m[0][:,1]-=d['h']/2; m[0][:,2]-=m[0][:,2].min()
    return m
if __name__=='__main__':
    for n in SURF:
        im=lambda s,mode='RGB':A.rs(Image.open(f'v5/tx/{n}_{s}.jpg'),mode)
        c=im('c');q=np.zeros((TS,TS,3),np.float32);q[...,:2]=im('n')[...,:2];q[...,2]=im('r')[...,0];A.L.append(c);A.LN.append(q)
    it=[]
    for k,c in P.items():
        m=load(k,c);T=c['t'];a=A.simp(*m,T[0],.006);it.append((k,[a,A.simp(*a,T[1],.08)]))
    A.write('rooms.bin',it);alpha('',{},255)
    n=len(A.L);W=8;h=(n+W-1)//W;a=np.zeros((h*TS,W*TS,3),np.uint8);b=np.zeros((h*TS//2,W*TS//2,4),np.uint8);b[...,3]=255;H=TS//2
    for i in range(n):
        y,x=i//W,i%W;a[y*TS:y*TS+TS,x*TS:x*TS+TS]=(A.L[i]*255).round();z=np.dstack([A.LN[i].clip(0,1),NA[i]]);b[y*H:y*H+H,x*H:x*H+H]=(z.reshape(H,2,H,2,4).mean((1,3))*255).round()
    Image.fromarray(a).save(A.OUT+'tex/rooms_c.webp',quality=80,method=5);Image.fromarray(b).save(A.OUT+'tex/rooms_n.webp',quality=84,method=5,exact=True);print(n,'layers',[A.os.path.getsize(A.OUT+f'tex/rooms_{s}.webp')//1024 for s in 'cn'])
