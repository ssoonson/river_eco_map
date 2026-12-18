"""Build the river field study in Blender 4.5. Local X points forward, Z points up."""
import bpy, bmesh, random, math, sys, runpy
from math import pi, tau, sin, cos, sqrt
from mathutils import Vector as V
from pathlib import Path
HERE = Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
random.seed(1245)
rand = random.uniform
assets = bpy.data.collections.new("River • game meshes")
stage = bpy.data.collections.new("Habitat • linked copies and light")
for collection in (assets,stage):
    scene.collection.children.link(collection)

exec(compile((HERE/"geometry.py").read_text("utf8"),"geometry.py","exec"))
def plumage(t,a,p):
    return mix(shade,white,.62+.38*sin(a))
loft([(-.48,0,.57,.012,.006),(-.39,0,.572,.069,.032),(-.29,0,.60,.096,.078),
      (-.12,0,.644,.134,.138),(.034,0,.644,.134,.152),(.149,0,.659,.097,.115),
      (.21,0,.68,.067,.083),(.241,0,.69,.006,.009)],plumage,24,4)
for s in (-1,1):
    loft([(-.43,s*.05,.59,.006,.007),(-.30,s*.087,.635,.035,.048),
          (-.135,s*.104,.66,.055,.108),(.018,s*.094,.673,.059,.105),(.10,s*.078,.681,.017,.02)],plumage,16,4)
    # Overlapping primary feathers and fine mantle streamers
    for j in range(10):
        t=j/9
        end=-.47+.235*t
        def vane(u,v):
            x=.035+(end-.035)*v
            z=.752-.168*t-(.118-.071*t)*v**1.6+.023*(2*u-1)*sin(pi*v)**.55
            y=.088+.045*sin(pi*t)+.044*sin(pi*v)**.6-.065*v*v+.006*sin(pi*u)
            return (x,s*y,z),mix(rgb('c1cbd0'),white,.35+.46*sin(pi*u)+.18*(1-t))
        grid(5,9,vane)
    for j in range(6):
        tube([(.08,s*.066,.732,.003),(-.12,s*(.073+j*.01),.782-.006*j,.004),
              (-.30,s*(.091+j*.01),.742-.008*j,.002),(-.45+j*.012,s*.118,.657-.012*j,.0005)],white,5,3)
    x=s*.052; y=s*.056
    tube([(.022,y,.583,.032),(.013,y,.495,.017),(x-.059,y,.306,.011),
          (x-.064,y,.285,.014),(x-.062,y,.268,.010),(x,y,.033,.0085)],ink,10)
    for a in (-.72,0,.68,3.3):
        length=.07 if a>2 else .126-.03*abs(a)
        tube([(x+length*cos(a)*t,y+length*sin(a)*t,.011+.020*(1-t)**3,r)
              for t,r in [(0,.009),(.46,.006),(.74,.007),(.93,.004),(1,.001)]],rgb('e5ae29'),7)
bird=finish('egret',satin)
loft([(-.05,0,-.05,.086,.076),(.035,0,.005,.095,.103),(.077,0,.08,.07,.074),
      (.049,0,.165,.049,.056),(-.026,0,.279,.039,.045),(-.044,0,.363,.033,.042),
      (-.01,0,.429,.035,.042),(.052,0,.466,.054,.059),(.113,0,.476,.062,.062),
      (.174,0,.47,.041,.039),(.206,0,.465,.016,.016)],plumage,20,5)
loft([(.148,0,.467,.039,.025),(.216,0,.465,.019,.017),(.30,0,.458,.011,.009),
      (.415,0,.446,.0006,.0007)],lambda t,a,p:mix(ink,rgb('465254'),max(0,sin(a))*.8),14,3)
for s in (-1,1):
    tube([(.136,s*.055,.483,.009),(.17,s*.04,.48,.013),(.214,s*.019,.468,.003)],rgb('a7ac7a'),8)
    ball((.137,s*.056,.484),(.014,.008,.014),ink,14)
    ball((.137,s*.061,.484),(.012,.005,.012),rgb('e9c94c'),14)
    ball((.139,s*.065,.484),(.0075,.003,.0075),rgb('11131a'),12)
    ball((.141,s*.068,.487),(.0018,.001,.0018),white,6)
    tube([(.095,s*.014,.527,.004),(.02,s*.022,.527,.004),(-.083,s*.032,.494,.0027),
          (-.173,s*.049,.413,.0006)],white,6,4)
head=finish('egretNeck',satin,(.13,0,.66))
# Lotus. Each whorl rises at a different angle.
petal_seed=random.getstate()
for distant in (True,False):
    random.setstate(petal_seed)
    for layer,count in enumerate((11,9,7)):
        for j in range(count):
            a=tau*j/count+layer*.34
            length=(.212-.049*layer)*rand(.88,1.11)
            h=(.067+.047*layer)*rand(.83,1.13)
            def petal(u,v):
                w=2*u-1
                width=.069*(1-.10*layer)*sin(pi*v**1.17)**.79+.00025
                r=.008+length*v+.025*sin(pi*v)
                z=h*v**1.67+.024*w*w*sin(pi*v)+.008*layer+.006*v*(1-v)*sin(5*u)
                c=mix(rgb('fff4df'),rgb('e43170'),.83*v**3+.14*abs(w)+.055*cos(36*u)*v)
                c=mix(c,rgb('ffe7a9'),.72*(1-v)**5)
                return (r*cos(a)-width*w*sin(a),r*sin(a)+width*w*cos(a),z),c
            grid(4,4,petal) if distant else grid(10,10,petal)
    for i in range(0 if distant else 56):
        a=i*2.4;r=rand(.045,.063);z=rand(.07,.091)
        tube([(.023*cos(a),.023*sin(a),.015,.0016),(r*cos(a),r*sin(a),z,.0013)],rgb('fab124'),4)
        ball((r*cos(a),r*sin(a),z),(.0028,.0028,.006),rgb('ffcf39'),5)
    tube([(0,0,.007,.013),(0,0,.061,.033),(0,0,.077,.036),(0,0,.079,.033)],rgb('efba2d'),24)
    for j in range(0 if distant else 18):
        a=j*2.4;r=.007*sqrt(j)
        ball((r*cos(a),r*sin(a),.079),(.003,.003,.0019),rgb('af811e'),6)
    if distant:
        small=finish('lotusBed',silk,(5,0,.32))
        small.hide_render=True
        small.hide_set(True)
    else:
        flower=finish('lotus',silk,(5,0,.32))
def pad(u,t):
    a=tau*u
    vein=max(0,cos(a*18))**7
    r=(.002+t)*(1+.042*sin(5*a)+.023*sin(9*a+.75))
    z=t**2*(.15+.079*sin(5*a)+.02*sin(11*a))+.012*vein*t
    c=mix(rgb('326e49'),rgb('85ac54'),.25+.48*t+.16*cos(3*a))
    return (r*cos(a),r*sin(a),z),mix(c,rgb('bfd37e'),vein*.49)
grid(108,6,pad)
leaf=finish('lotusLeaf',leafMat,(4.88,.18,.033),(.235,.235,.235))

# Reed sprays and short riparian sedge. Keep repeated vegetation light.
def blade(x,y,z,a,length,h,w,drop,base,tip,n):
    def fn(u,t):
        k=2*u-1
        r=length*t**1.56
        b=w*(1-t**1.8)*(.52+.64*sin(t*pi))+.0003
        return (x+r*cos(a)-b*k*sin(a),y+r*sin(a)+b*k*cos(a),z+h*t-drop*t*t+b*.37*abs(k)),mix(base,tip,t)*(.8+.38*u)
    grid(1,n,fn)
for i in range(20):
    a=i*2.4;r=rand(.02,.155)
    blade(r*cos(a),r*sin(a),-.014,a,rand(.10,.43),rand(.52,.95),rand(.013,.024),rand(.17,.47),rgb('304728'),rgb(random.choice(['aabc61','c5c37b','8daf49'])),3)
grass=finish('sedge',leafMat,(-.64,1,-.16))
for i in range(4):
    a=i*2.4;r=.074+.054*i;h=rand(.69,.854)
    x=r*cos(a);y=r*sin(a)
    def stalk(t):
        return (x+.09*t*t*cos(a),y+.09*t*t*sin(a),h*t)
    tube([(*stalk(t),.006-.003*t) for t in (0,.57,1,1.15)],rgb('96a25a'),4)
    for j in range(6):
        blade(*stalk(.13+j*.123),a+2.77*j,.32-.023*j,.32,.024,.38-.031*j,
            rgb('516728'),rgb(random.choice(['b4b858','90a63f','c3b757'])),4)
    for j in range(11):
        b=a+2.4*j
        blade(*stalk(.94+.018*j),b,.068-.004*j,.104-.005*j,.009,.03,rgb('937347'),rgb('edd5a3'),2)
reed=finish('reed',leafMat,(.64,1,-.16))
# Rounded river cobble, level crown for perching.
bm=bmesh.new()
bmesh.ops.create_icosphere(bm,subdivisions=3,radius=1)
for v in bm.verts:
    x,y,z=v.co
    f=1+.09*sin(5*x+2*y)*cos(4*z)+.043*cos(8*y-3*z)
    vert((x*f,y*f,min(.88,z*f)),mix(rgb('585544'),rgb('a5957e'),.51+.26*z+.18*sin(7*x-6*z)))
bm.verts.index_update()
faces.extend(tuple(v.index for v in f.verts) for f in bm.faces)
bm.free()
stoneMat,nt,bs=shader('Granite • weathered',.65)
def noise(nt,bs,scale,strength,distance):
    tex=nt.nodes.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=scale
    tex.inputs['Detail'].default_value=5;tex.location=(-620,-170)
    bump=nt.nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=strength;bump.inputs['Distance'].default_value=distance
    bump.location=(-270,-160)
    nt.links.new(tex.outputs[0],bump.inputs['Height']);nt.links.new(bump.outputs[0],bs.inputs['Normal'])
    return tex
noise(nt,bs,65,.52,.006)
stone=finish('stone',stoneMat,(0,0,-.88*.35),(.66,.48,.35))

# Carp. Staggered rows of bronze scales follow the taper of the body.
def girth(x):
    return .027+.102*max(0,1-((x-.029)/.27)**2)**.89
def bronze(t,a,p):
    return mix(rgb('ead79e'),rgb('524c31'),.52+.52*sin(a))
for i,x in enumerate([-.24+i*.01 for i in range(45)]+[.214,.23,.246,.26,.273,.282,.29]):
    ring=[]
    for k in range(40):
        a=tau*k/40
        u=max(0,(x-.20)/.09)
        h=girth(x) if x<=.20 else (1-u**1.6)*girth(.20)+u**1.6*.014
        point=(x,.67*h*cos(a),h*sin(a)-.033*u*u)
        ring.append(vert(point,bronze(0,a,point)))
    if i:bridge(prev,ring)
    else:faces.append(tuple(reversed(ring)))
    prev=ring
faces.append(tuple(ring))
for j in (-1,1):
    ball((.289,0,-.034+.006*j),(.008,.018,.0056),rgb('b1865a'),10)
for side in (-1,1):
    for j in range(-5,6):
        for k in range(14):
            x=.15-.026*k+(j%2)*.013-.024*(j/5)**2
            def scale(u,t):
                a=(j+(u-.5)*1.32)*.229
                p=x-(.017+.011*sin(pi*u))*t
                radius=girth(p)+.00045+.0016*sin(pi*u)*sin(pi*t)-.0025*(1-t)**4
                c=mix(rgb('f0ce85'),rgb('655e39'),.46+.5*sin(a))
                return (p,side*radius*.67*cos(a),radius*sin(a)),mix(c,rgb('453e28'),.67*t**6)
            grid(4,3,scale)
    for r,d,c in [(.019,.055,'322d1e'),(.016,.059,'edc976'),(.010,.063,'13181c'),(.002,.066,'ffffff')]:
        ball((.212,side*d,.021),(r,.005,r),rgb(c),10)
    tube([(.269,side*.017,-.027,.004),(.28,side*.03,-.042,.003),(.262,side*.049,-.074,.0005)],rgb('b39a6e'),6,3)
    tube([(.281,side*.012,-.028,.0025),(.292,side*.017,-.036,.002),(.294,side*.026,-.057,.0005)],rgb('d0b382'),6,3)
    for x,z,l in ((.141,-.029,.124),(-.051,-.071,.089)):
        grid(12,4,lambda u,t:((x-t*l*(.62+.38*sin(pi*u)**.6),side*((.045 if x>0 else .012)+t*(.022+.04*u)),z-t*(.095-.064*u)),rgb('9f6839')*(.67+.34*cos(12*pi*u))))
grid(22,4,lambda u,t:((.093-.26*u-.043*t,.003*sin(pi*u),girth(.093-.26*u)*.85+t*(.056+.042*(1-u)**4)*sin(pi*u)**.38),rgb('72603c')*(.72+.28*cos(22*pi*u))))
carp=finish('carp',scaleMat,(10,0,.41))
grid(26,6,lambda u,t:((-.153*t*(.44+.56*abs(2*u-1)**1.4),.01*sin(t*pi),(.03+.079*t)*(2*u-1)),mix(rgb('64533b'),rgb('c16c36'),t)*(.77+.23*cos(26*pi*u))))
tail=finish('carpTail',scaleMat,(9.775,0,.41))

# Natural daylight study. The three cameras are editable and share linked meshes.
pads=[(4.88,.18,.235)]
for i in range(390):
    a=rand(-pi,pi);r=rand(.35,2.25)
    x=5+r*cos(a);y=r*sin(a)
    if y<-.22 and abs(x-5)<.36:continue
    size=rand(.10,.32)
    if any(math.hypot(x-X,y-Y)<(size+R)*1.015 for X,Y,R in pads):continue
    pads.append((x,y,size))
    dup(leaf,(x,y,.014),(size,size,size),a)
    
tube([(5.03,0,-.23,.011),(5.01,0,.15,.01),(5,0,.325,.008)],rgb('61843d'),12)
finish('petiole',leafMat)
for center in (0,5,10):
    for i in range(130):
        x=center+rand(-2.8,2.8);y=rand(1.15,3.3)
        r=rand(.09,.66)
        dup(stone,(x,y,-.17 if center!=10 else -.036),(r,r*.71,r*.54),rand(0,tau))
        s=rand(.69,1.86)
        if center!=10:dup(reed if i%2 else grass,(x,y,-.14),(s,s,s),rand(0,tau))
    for i in range(55):
        x=center+rand(-2.4,2.4);y=rand(-1.7,1)
        if abs(x-center)<(.76 if center!=10 else .45):continue
        r=rand(.152,.55)
        dup(stone,(x,y,-.20 if center!=10 else -.077),(r,r*.71,r*.5),rand(0,tau))
    if center!=10:
        bpy.ops.mesh.primitive_plane_add(size=7,location=(center,0,-.127 if center==0 else .005))
        water=bpy.context.object;water.name="Water • ripples"
        wm,nt,bs=shader('Shallows',.135)
        tex=noise(nt,bs,24,.36,.017)
        ramp=nt.nodes.new('ShaderNodeValToRGB');ramp.location=(-310,240)
        ramp.color_ramp.elements[0].color=(*rgb('153834'),1)
        ramp.color_ramp.elements[1].color=(*rgb('55969c'),1)
        nt.links.new(tex.outputs[0],ramp.inputs[0]);nt.links.new(ramp.outputs[0],bs.inputs[0])
        bs.inputs['Specular IOR Level'].default_value=.94
        water.data.materials.append(wm)
    else:
        bpy.ops.mesh.primitive_plane_add(size=6,location=(10,0,-.055))
        floor=bpy.context.object
        sand,nt,bs=shader('River bed',.8)
        bs.inputs[0].default_value=(.119,.153,.108,1)
        nt.links.remove(bs.inputs[0].links[0])
        noise(nt,bs,88,.8,.019)
        floor.data.materials.append(sand)
# Light caustics from refracted sunlight in the submerged camera.
        for mat in (stoneMat,sand,scaleMat):
            nt=mat.node_tree
            def node(kind,x,y):
                o=nt.nodes.new('ShaderNode'+kind);o.location=(x,y);return o
            def connect(a,b,j=0):nt.links.new(a.outputs[0],b.inputs[j])
            pos=node('NewGeometry',-1680,780)
            vor=node('TexVoronoi',-1260,780);vor.feature='DISTANCE_TO_EDGE'
            vor.inputs['Scale'].default_value=5.7
            connect(pos,vor)
            rim=node('ValToRGB',-970,810)
            rim.color_ramp.elements[0].color=(1,1,1,1)
            rim.color_ramp.elements[1].position=.068
            rim.color_ramp.elements[1].color=(0,0,0,1)
            connect(vor,rim)
            sep=node('SeparateXYZ',-1260,410);connect(pos,sep)
            mask=node('Math',-880,460);mask.operation='GREATER_THAN';mask.inputs[1].default_value=8;connect(sep,mask)
            light=node('Math',-600,630);light.operation='MULTIPLY';connect(mask,light);connect(rim,light,1)
            b=nt.nodes['Principled BSDF']
            b.inputs['Emission Color'].default_value=(.056,.101,.092,1)
            nt.links.new(light.outputs[0],b.inputs['Emission Strength'])
        bpy.ops.mesh.primitive_cube_add(location=(10,0,.55),scale=(1.98,2.4,1.05))
        volume=bpy.context.object;volume.name='Water • submerged view';volume.display_type='WIRE'
        haze=bpy.data.materials.new('Water • scattering');haze.use_nodes=True
        nt=haze.node_tree
        nt.nodes.remove(nt.nodes['Principled BSDF'])
        absorption=node('VolumeAbsorption',-590,0)
        absorption.inputs[0].default_value=(.14,.84,.91,1);absorption.inputs[1].default_value=.26
        scatter=node('VolumeScatter',-590,320)
        scatter.inputs[0].default_value=(.16,.65,.65,1);scatter.inputs[1].default_value=.13
        combined=node('AddShader',-210,0);connect(absorption,combined);connect(scatter,combined,1)
        connect(combined,nt.nodes['Material Output'],1)
        volume.data.materials.append(haze)
scene.world=bpy.data.worlds.new('Sky')
scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.48,.72,1.0,1)
scene.world.node_tree.nodes['Background'].inputs[1].default_value=.58
bpy.ops.object.light_add(type='SUN',location=(2,2,5))
sun=bpy.context.object;sun.rotation_euler=V((-1,-.6,-1.2)).to_track_quat('-Z','Y').to_euler()
sun.data.energy=3.7;sun.data.angle=.12;sun.data.color=(1,.86,.65)
def lens(name,eye,aim,fstop):
    bpy.ops.object.camera_add(location=eye)
    cam=bpy.context.object;cam.name=name
    cam.rotation_euler=(V(aim)-V(eye)).to_track_quat('-Z','Y').to_euler()
    cam.data.lens=59
    cam.data.dof.use_dof=True;cam.data.dof.focus_distance=(V(aim)-V(eye)).length
    cam.data.dof.aperture_fstop=fstop
lens('egret-view',(.73,-3.09,1.03),(.045,0,.545),3.2)
lens('lotus-view',(5.36,-.77,.96),(5,0,.374),5.6)
lens('carp-view',(10.30,-1.29,.855),(9.96,0,.416),4.3)
scene.camera=bpy.data.objects['egret-view']
scene.render.engine='CYCLES'
scene.cycles.samples=16;scene.cycles.use_denoising=True
scene.cycles.max_bounces=4
scene.render.resolution_x=900;scene.render.resolution_y=680
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='WEBP';scene.render.image_settings.quality=93
scene.view_settings.look='AgX - Medium High Contrast'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(HERE/'river-assets.blend'),compress=True)
runpy.run_path(str(HERE/'export.py'))

