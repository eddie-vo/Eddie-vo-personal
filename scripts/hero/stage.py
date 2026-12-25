"""Hero stage for eddievo.com. usage: scene.py outprefix width spp group[,group] ; groups core,cool,warm,depth"""
import bpy, math, sys, random
from mathutils import Vector
out,W,spp,groups=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4].split(',')
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene
def mat(n,col,metal,rough,aniso=0):
    m=bpy.data.materials.new(n); m.use_nodes=True; b=next(x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value=(*col,1); b.inputs['Metallic'].default_value=metal; b.inputs['Roughness'].default_value=rough
    return m,b
obs,_=mat('obsidian',(.018,.018,.021),0,.22)
fin,fb=mat('fin',(.055,.053,.052),.75,.38)
brass,bb=mat('brass',(.86,.60,.33),1,.24)
flo,fl=mat('floor',(.012,.012,.013),0,.11)
# worn floor and brushed fins: roughness from noise
for m,b,sc,lo,hi in((flo,fl,(.5,.5,.5),.06,.2),(fin,fb,(30,30,.6),.26,.5),(brass,bb,(14,14,14),.16,.32)):
    nt=m.node_tree; tc=nt.nodes.new('ShaderNodeTexCoord'); mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=sc
    n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Detail'].default_value=5; r=nt.nodes.new('ShaderNodeMapRange')
    r.inputs['From Min'].default_value=.3; r.inputs['From Max'].default_value=.7; r.inputs['To Min'].default_value=lo; r.inputs['To Max'].default_value=hi
    nt.links.new(tc.outputs['Object'],mp.inputs[0]); nt.links.new(mp.outputs[0],n.inputs['Vector'])
    nt.links.new(n.outputs[0],r.inputs['Value']); nt.links.new(r.outputs[0],b.inputs['Roughness'])
def arc(name,R,w,d,a0,a1,y,m,z=.12,bev=.006,seg=220):
    """rectangular-section arc in the XZ plane"""
    v=[];f=[];n=max(12,int(seg*(a1-a0)/6.2832)); closed=(a1-a0)>6.28
    k=n if closed else n+1
    for i in range(k):
        a=a0+(a1-a0)*i/n
        for r,yy in((R-w/2,-d/2),(R+w/2,-d/2),(R+w/2,d/2),(R-w/2,d/2)): v.append((math.cos(a)*r,yy,math.sin(a)*r))
    for i in range(n):
        j=(i+1)%k
        for q in range(4): f.append((i*4+q,i*4+(q+1)%4,j*4+(q+1)%4,j*4+q))
    if not closed: f+= [(3,2,1,0),((k-1)*4,(k-1)*4+1,(k-1)*4+2,(k-1)*4+3)]
    me=bpy.data.meshes.new(name); me.from_pydata(v,[],f); me.update(); o=bpy.data.objects.new(name,me); S.collection.objects.link(o)
    o.location=(0,y,z); me.materials.append(m)
    b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=3; b.limit_method='ANGLE'
    return o
random.seed(8)
T=2*math.pi
# receding aperture: heavy black rings, each edged by a fine brass line, with cuts
for i in range(6):
    y=1.5+i*.95; R=1.0+i*.085
    g=.16+.05*(i%3); st=random.uniform(0,T) if i else .95
    arc(f'o{i}',R+.13,.24,.20,st,st+T-g,y,obs,bev=.012)
    arc(f'b{i}',R,.013+.002*i,.05,st+.0,st+T*.999 if i%2==0 else st+T*.72,y-.09,brass,bev=.002)
arc('hair',.84,.006,.006,0,T,1.2,brass,bev=.001,seg=400)
# fin colonnade
bpy.ops.mesh.primitive_cube_add(size=1); cube=bpy.context.object; me=cube.data; me.materials.append(fin)
for side in(-1,1):
    for i in range(30):
        t=i/29; x=side*(5.0-2.35*t**1.2); y=-.6+t*11
        o=bpy.data.objects.new(f'f{side}{i}',me); S.collection.objects.link(o)
        o.scale=(.62,.07,9); o.location=(x,y,2.5); o.rotation_euler=(0,0,side*(-.38))
        b=o.modifiers.new('b','BEVEL'); b.width=.012; b.segments=2
bpy.data.objects.remove(cube)
bpy.ops.mesh.primitive_plane_add(size=40,location=(0,5,-1.33)); bpy.context.object.data.materials.append(flo)
bpy.ops.mesh.primitive_plane_add(size=40,location=(0,11.5,0),rotation=(math.pi/2,0,0)); bpy.context.object.data.materials.append(obs)
lights={}
def area(g,loc,tgt,sx,sy,p,col,vis=False):
    l=bpy.data.lights.new(g,'AREA'); l.shape='RECTANGLE'; l.size=sx; l.size_y=sy; l.energy=p; l.color=col
    o=bpy.data.objects.new(g,l); S.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); o.visible_camera=vis
    lights.setdefault(g,[]).append(o)
W1=(1,.93,.84)
area('core',(0,9.5,.5),(0,0,.1),1.7,1.7,34,(1,.80,.56))
area('core',(0,8.2,-1.2),(0,11.4,.7),1.6,.4,150,(1,.86,.68))
area('core',(0,3.6,4.6),(0,3.6,0),1.2,6,110,W1)
area('core',(0,-1.5,3.6),(0,3,.3),2.2,.5,34,W1)
area('cool',(-4.6,-2.6,2.2),(-1.2,3,.2),.5,4,260,(.66,.80,1))
area('warm',(4.6,-2.6,2.2),(1.2,3,.2),.5,4,260,(1,.64,.32))
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True
bg=next(x for x in w.node_tree.nodes if x.type=='BACKGROUND'); bg.inputs[0].default_value=(0,0,0,1)
c=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',c); S.collection.objects.link(co); S.camera=co
co.location=(0,-5.2,0); co.rotation_euler=(math.pi/2,0,0)
A=2.3; OV=1.12   # plate aspect, overscan
S.render.resolution_x=W; S.render.resolution_y=int(W/A); c.sensor_fit='VERTICAL'; c.angle=2*math.atan(OV/5.2)
S.render.engine='CYCLES'; S.cycles.device='CPU'; S.cycles.samples=spp; S.cycles.use_denoising=True; S.cycles.denoiser='OPENIMAGEDENOISE'
S.cycles.max_bounces=6; S.cycles.sample_clamp_indirect=4; S.render.use_persistent_data=True; S.cycles.adaptive_threshold=.02
S.view_settings.view_transform='Raw'; S.render.image_settings.file_format='OPEN_EXR'; S.render.image_settings.color_depth='16'
for g in groups:
    for k,v in lights.items():
        for o in v:o.hide_render=(k!=g)
    if g=='depth':
        dm=bpy.data.materials.new('d'); dm.use_nodes=True; nt=dm.node_tree; nt.nodes.clear()
        cd=nt.nodes.new('ShaderNodeCameraData'); em=nt.nodes.new('ShaderNodeEmission'); om=nt.nodes.new('ShaderNodeOutputMaterial')
        nt.links.new(cd.outputs['View Z Depth'],em.inputs[0]); nt.links.new(em.outputs[0],om.inputs[0])
        S.view_layers[0].material_override=dm; S.cycles.samples=16; S.cycles.use_denoising=False; S.cycles.sample_clamp_indirect=0
    S.render.filepath=f'{out}_{g}.exr'; bpy.ops.render.render(write_still=True)
if '--blend' in sys.argv: bpy.ops.wm.save_as_mainfile(filepath=out+'.blend')
