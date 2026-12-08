"""Original game models, authored in Blender. Run: blender -b -t 4 -P tools/build_assets.py"""
import bpy, math, random, os
from mathutils import Vector
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
random.seed(2812)

def xyz(p): return Vector((p[0],-p[2],p[1]))
def material(name,color,metal=0,rough=.6,emission=0):
    m=bpy.data.materials.new(name); m.diffuse_color=(*color,1); m.use_nodes=True
    bs=next((n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None)
    if bs is None:
        bs=m.node_tree.nodes.new('ShaderNodeBsdfPrincipled')
        out=m.node_tree.nodes.new('ShaderNodeOutputMaterial');m.node_tree.links.new(bs.outputs['BSDF'],out.inputs['Surface'])
    bs.inputs['Base Color'].default_value=(*color,1)
    bs.inputs['Metallic'].default_value=metal; bs.inputs['Roughness'].default_value=rough
    if emission:
        bs.inputs['Emission Color'].default_value=(*color,1); bs.inputs['Emission Strength'].default_value=emission
    return m
def attach(o,name,mat,parent=None):
    o.name=name
    if mat: o.data.materials.append(mat)
    if parent:
        mx=o.matrix_world.copy(); o.parent=parent; o.matrix_world=mx
    return o
def box(name,p,size,mat,bevel=.07,parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1,location=xyz(p)); o=bpy.context.object
    o.dimensions=(size[0],size[2],size[1]); bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if bevel:
        mod=o.modifiers.new('Machined edges','BEVEL'); mod.width=bevel; mod.segments=2
        bpy.ops.object.modifier_apply(modifier=mod.name)
        mod=o.modifiers.new('Weighted normals','WEIGHTED_NORMAL'); bpy.ops.object.modifier_apply(modifier=mod.name)
    return attach(o,name,mat,parent)
def sphere(name,p,size,mat,parent=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=10,radius=1,location=xyz(p)); o=bpy.context.object
    o.scale=(size[0],size[2],size[1]); bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    for f in o.data.polygons:f.use_smooth=True
    return attach(o,name,mat,parent)
def tube(name,a,b,r,mat,r2=None,parent=None,verts=12):
    a,b=xyz(a),xyz(b); d=b-a
    bpy.ops.mesh.primitive_cone_add(vertices=verts,radius1=r,radius2=r if r2 is None else r2,depth=d.length,location=(a+b)/2)
    o=bpy.context.object; o.rotation_euler=d.to_track_quat('Z','Y').to_euler()
    for f in o.data.polygons:f.use_smooth=True
    return attach(o,name,mat,parent)
def curve(name,points,r,mat,parent=None):
    c=bpy.data.curves.new(name,'CURVE'); c.dimensions='3D'; c.resolution_u=5
    c.bevel_depth=r;c.bevel_resolution=1
    s=c.splines.new('BEZIER');s.bezier_points.add(len(points)-1)
    for i,(p,rad) in enumerate(points):
        q=s.bezier_points[i];q.co=xyz(p);q.radius=rad;q.handle_left_type='AUTO';q.handle_right_type='AUTO'
    o=bpy.data.objects.new(name,c);bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active=o;o.select_set(True)
    bpy.ops.object.convert(target='MESH');o=bpy.context.object;o.select_set(False)
    return attach(o,name,mat,parent)
def empty(name,p):
    o=bpy.data.objects.new(name,None);bpy.context.collection.objects.link(o);o.location=xyz(p);return o
def reset():
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def save(name):
    if name!='sentinel':
        groups={}
        for ob in list(bpy.context.scene.objects):
            if ob.type=='MESH': groups.setdefault(ob.data.materials[0].name if ob.data.materials else 'none',[]).append(ob)
        for matname,objects in groups.items():
            bpy.ops.object.select_all(action='DESELECT')
            for ob in objects: ob.select_set(True)
            bpy.context.view_layer.objects.active=objects[0]
            bpy.ops.object.convert(target='MESH');bpy.ops.object.join()
            bpy.context.object.name=name+'_'+matname
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT,'assets','blender',name+'.blend'))
    bpy.ops.export_scene.gltf(filepath=os.path.join(ROOT,'assets','models',name+'.glb'),export_format='GLB',export_apply=True,export_yup=True,export_cameras=False,export_lights=False)
    print('EXPORTED',name,flush=True)

reset()
armor=material('Ceramic titanium',(.24,.31,.32),.72,.28)
dark=material('Carbon composite',(.025,.037,.046),.48,.42)
edge=material('Exposed steel',(.48,.55,.56),.84,.2)
glow=material('Reactor emission',(.01,.75,.55),.25,.25,2.7)
warning=material('Identification ochre',(.85,.28,.045),.35,.4)
box('Thorax',(0,2.1,0),(1.25,1.08,.71),armor,.15)
box('Backpack',(0,2.17,-.48),(.88,.86,.35),dark,.08)
for s in [-1,1]:
    box('Chest plate',(s*.39,2.25,.39),(.42,.69,.16),armor,.065)
    box('Chest caution',(s*.39,2.36,.49),(.28,.09,.015),warning,.006)
    for i in range(4):box('Heat vent',(s*.39,2.06+i*.085,.49),(.29,.025,.03),dark,.005)
    tube('Spine conduit',(s*.3,2.6,-.45),(s*.3,1.7,-.45),.045,glow)
box('Pelvis',(0,1.5,0),(.8,.38,.62),dark,.08)
tube('Neck',(0,2.55,0),(0,2.78,0),.2,edge)
box('Head',(0,2.96,.04),(.72,.55,.62),armor,.14)
box('Optic housing',(0,2.97,.38),(.57,.21,.09),dark,.04)
box('Optic_weakpoint',(0,2.98,.435),(.43,.08,.025),glow,.02)
tube('Antenna',(-.29,3.14,-.12),(-.29,3.55,-.12),.026,dark)
sphere('Reactor_weakpoint',(0,2.14,.44),(.17,.2,.1),glow)
for side,label in [(-1,'L'),(1,'R')]:
    leg=empty('Leg'+label,(side*.32,1.48,0))
    sphere('Hip',(side*.34,1.42,0),(.22,.22,.22),edge,leg)
    box('Thigh',(side*.36,1.09,0),(.38,.52,.38),armor,.065,leg)
    sphere('Knee',(side*.36,.75,.06),(.19,.19,.21),dark,leg)
    box('Kneepad',(side*.36,.77,.25),(.31,.25,.13),warning,.045,leg)
    box('Shin',(side*.36,.44,-.015),(.32,.52,.31),armor,.065,leg)
    tube('Hydraulic',(side*.56,.26,-.12),(side*.56,.86,-.12),.045,edge,parent=leg)
    box('Boot',(side*.36,.12,.16),(.46,.24,.65),dark,.06,leg)
    shoulder=empty('Arm'+label,(side*.79,2.47,0))
    sphere('Shoulder bearing',(side*.76,2.43,0),(.23,.24,.25),edge,shoulder)
    box('Shoulder armor',(side*.88,2.52,0),(.45,.37,.63),armor,.09,shoulder)
    tube('Upper arm',(side*.88,2.38,0),(side*.97,1.94,.12),.135,dark,parent=shoulder)
    box('Forearm blaster',(side*.97,1.85,.38),(.29,.32,.72),armor,.07,shoulder)
    tube('Gun barrel',(side*.97,1.86,.64),(side*.97,1.86,.94),.095,dark,parent=shoulder)
    tube('Muzzle emission',(side*.97,1.86,.94),(side*.97,1.86,.97),.061,glow,parent=shoulder)
save('sentinel')

reset()
bark=material('Petrified bark',(.105,.14,.12),0,.92)
leaf=material('Jade leaf membrane',(.035,.22,.14),.06,.6)
vein=material('Bioluminescent veins',(.025,.56,.31),0,.45,1.8)
rootPoints=[((0,0,0),1.6),((.2,2,.1),1.1),((-.35,4.6,.24),.85),((.3,7.3,-.2),.6),((.12,10,0),.12)]
curve('Ancient trunk',rootPoints,.64,bark)
for j in range(8):
    a=j*math.tau/8
    curve('Buttress root',[((0,2.2,0),.8),((math.cos(a)*.9,.55,math.sin(a)*.9),.65),((math.cos(a)*2.5,0,math.sin(a)*2.5),.08)],.36,bark)
for j in range(9):
    a=j*2.399; h=5.7+(j%3)*1.05; length=3.4+(j%3)*.4
    end=(math.cos(a)*length,h+1.4,math.sin(a)*length)
    curve('Crown limb',[((0,h-.7,0),1),((math.cos(a)*1.7,h+.65,math.sin(a)*1.7),.55),(end,.09)],.21,bark)
    # Curving leaf blades, organic silhouette instead of geometric cone canopies.
    for k in range(8):
        ang=a+(k-3.5)*.16; start=(math.cos(a)*1.2,h+.6,math.sin(a)*1.2)
        verts=[]; faces=[]
        for t in range(9):
            u=t/8;rad=1.2+u*(length+1.25); y=h+.6+math.sin(u*math.pi)*1.3-u*.8
            width=math.sin(u*math.pi)*.37
            for sg in [-1,1]:verts.append(tuple(xyz((math.cos(ang)*rad-math.sin(ang)*width*sg,y,math.sin(ang)*rad+math.cos(ang)*width*sg))))
        for t in range(8):faces.append((t*2,t*2+1,t*2+3,t*2+2))
        me=bpy.data.meshes.new('Blade');me.from_pydata(verts,[],faces);me.update()
        ob=bpy.data.objects.new('Crown blade',me);bpy.context.collection.objects.link(ob);ob.data.materials.append(leaf)
        sol=ob.modifiers.new('Membrane','SOLIDIFY');sol.thickness=.012
    if j%2==0:
        x,z=end[0]*.67,end[2]*.67
        curve('Hanging vine',[((x,h+.9,z),1),((x+.2,h-.3,z),.8),((x+.3,h-1.5,z+.1),.15)],.035,bark)
        sphere('Luminous seed',(x+.3,h-1.4,z+.1),(.16,.33,.16),vein)
for j in range(3):
    a=j*2.1
    curve('Living vein',[((math.cos(a)*.65,.2,math.sin(a)*.65),1),((math.cos(a+.5)*.4,3,math.sin(a+.5)*.4),.7),((math.cos(a)*.3,6.4,math.sin(a)*.3),.08)],.035,vein)
save('sporetree')

reset()
fernmat=material('Fern',(.05,.24,.13),0,.75)
fernedge=material('Fern tips',(.075,.51,.32),0,.55,.45)
for j in range(7):
    a=j*2.399; length=.9+(j%3)*.26
    points=[]
    for t in range(6):
        u=t/5;points.append(((math.cos(a)*length*u,.08+math.sin(u*math.pi*.75)*.9,math.sin(a)*length*u),1-u*.9))
    curve('Frond stem',points,.018,fernmat)
    verts=[]; faces=[]
    for k in range(1,11):
        u=k/12; r=length*u; y=.08+math.sin(u*math.pi*.75)*.9
        w=math.sin(u*math.pi)*.32
        for s in [-1,1]:
            cx,cz=math.cos(a)*r,math.sin(a)*r
            v=[(cx,y,cz),(cx+math.cos(a)*.11-math.sin(a)*s*w*.5,y+.02,cz+math.sin(a)*.11+math.cos(a)*s*w*.5),(cx+math.cos(a)*.16-math.sin(a)*s*w,y+.07,cz+math.sin(a)*.16+math.cos(a)*s*w),(cx+math.cos(a)*.03-math.sin(a)*s*w*.5,y-.015,cz+math.sin(a)*.03+math.cos(a)*s*w*.5)]
            start=len(verts);verts.extend(tuple(xyz(p)) for p in v);faces.append(tuple(range(start,start+4)))
    me=bpy.data.meshes.new('Leaflets');me.from_pydata(verts,[],faces);me.update();ob=bpy.data.objects.new('Frond',me);bpy.context.collection.objects.link(ob);ob.data.materials.append(fernedge if j%3==0 else fernmat)
save('fern')

reset()
stone=material('Basalt',(.13,.16,.18),.1,.94)
for j in range(3):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1,location=xyz((j*.6-.5,.4,0)))
    ob=bpy.context.object;ob.name='Weathered basalt';ob.scale=(1+j*.18,.8,.55+j*.1)
    for v in ob.data.vertices:v.co*=random.uniform(.83,1.18)
    ob.data.materials.append(stone)
save('basalt')

reset()
metal=material('Rifle anodized alloy',(.11,.15,.17),.76,.26)
rubber=material('Rifle rubber',(.018,.025,.03),.1,.8)
steel=material('Rifle steel',(.33,.38,.4),.87,.25)
energy=material('Rifle power cell',(.01,.67,.75),.3,.24,2.4)
box('Receiver',(0,0,-.08),(.15,.18,.62),metal,.022)
box('Stock',(0,-.02,.31),(.13,.2,.22),rubber,.025)
box('Grip',(0,-.17,.12),(.09,.23,.13),rubber,.018)
box('Magazine',(0,-.19,-.11),(.1,.24,.19),metal,.022)
tube('Barrel',(0,.025,-.36),(0,.025,-.79),.033,steel)
tube('Muzzle',(0,.025,-.75),(0,.025,-.87),.045,rubber)
for s in [-1,1]:
    box('Power rail',(s*.078,.025,-.1),(.012,.035,.39),energy,.004)
    for j in range(6):box('Cooling fin',(s*.083,.04,-.28+j*.055),(.009,.09,.018),rubber,.003)
box('Optic saddle',(0,.105,.02),(.09,.055,.18),rubber,.007)
tube('Scope',(0,.16,.15),(0,.16,-.12),.039,metal)
tube('Scope glass',(0,.16,.152),(0,.16,.156),.033,energy)
# Space marine gloves and forearm plates, all attached to the weapon view model.
for s in [-1,1]:
    x=s*.1;y=-.16 if s==1 else -.12;z=.12 if s==1 else -.24
    sphere('Marine glove',(x,y,z),(.075,.078,.1),rubber)
    tube('Armored forearm',(x,y-.02,z+.06),(s*.24,-.33,.35),.085,metal,r2=.11)
    box('Forearm light',(s*.2,-.27,.27),(.04,.025,.13),energy,.005)
save('rifle')
print('All five original Blender assets completed.',flush=True)
