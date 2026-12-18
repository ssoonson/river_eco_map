"""River explorer. Blender coordinates are forward, lateral, vertical in scene units."""
import bpy, math, random, runpy
from pathlib import Path
from math import sin,cos,pi,tau,sqrt
from mathutils import Vector as V
HERE=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
assets=bpy.data.collections.new("Explorer")
scene.collection.children.link(assets)
exec(compile((HERE/"geometry.py").read_text("utf8"),"geometry.py","exec"))
C=rgb
skin=C('e5a57b');cheek=C('df8a6c');ear=C('be6b50')
hair=C('30221e');hair2=C('49302a');hair3=C('24191b')
shirt=C('faf3dd');trim=C('c3bc9c');green=C('28635b');edge=C('3c796b');shadow=C('1c4441')
cap=C('e7b364');brim=C('b1773c');stitch=C('ffdc95')
navy=C('1b334d');canvas=C('305572');pocket=C('426b82');piping=C('122a40');orange=C('ff983b')
leather=C('99603d');tan=C('c68a53');rubber=C('3c3732');ivory=C('fff1c9');teal=C('40ab9a')
cloth=shader('Washed cotton',.78)[0]
complexion=shader('Skin and hair',.58)[0]
kit=shader('Field gear',.49)[0]
rub=shader('Rubber',.64)[0]
objects={}
def joint(name,parent,pivot,mat=cloth):
    global pts
    pts=[V(p)-V(pivot) for p in pts]
    obj=finish(name,mat)
    obj['bind']=pivot
    if parent:obj.parent=objects[parent]
    obj.location=V(pivot)-(V(obj.parent['bind']) if obj.parent else V((0,0,0)))
    objects[name]=obj
    return obj
def dot(p,r,c,n=10):
    ball(p,(r,r,r) if type(r) in [float,int] else r,c,n)
def path(c,r,*args,n=6,s=3):
    tube([(*p,r) if len(p)==3 else p for p in args],c,n,s)
def sp(x,p):return math.copysign(abs(x)**p,x)
# Horizontal superellipses with alternating seam tension and cloth folds.
def band(col,rows,y=0,power=1,n=32,wrinkle=0):
    for i,row in enumerate(rows):
        z,w,d,x,*rest=row
        circle=[]
        for j in range(n):
            a=j*tau/n
            u=sp(cos(a),power);v=sp(sin(a),power)
            fold=wrinkle*(.51*sin(12*a+6*z)+.49*sin(7*a-11*z))
            pos=(x+u*(d+fold),y+v*(w+fold),z+(rest[0]*cos(a) if rest else 0))
            c=col(a,i,pos) if callable(col) else col
            circle.append(vert(pos,c*(1+fold*16)))
        if i:bridge(last,circle)
        else:faces.append(tuple(reversed(circle)))
        last=circle
    faces.append(tuple(circle))
def hoop(c,x,y,z,w,d,t,power=1):
    path(c,t,*[(x+d*sp(cos(a),power),y+w*sp(sin(a),power),z) for a in [tau*k/32 for k in range(33)]],n=5,s=1)
def patch(x,y,z,r):
    # Round embroidered badge with a seedling.
    dot((x,y,z),(.005,r,r),ivory,18)
    for a in [-1,1]:
        path(teal if a==1 else green,.003,(x-.006,y,z-r*.42),(x-.006,y+a*r*.22,z+r*.03,r*.165),(x-.006,y+a*r*.51,z+r*(.62 if a>0 else .32),.0005))
    path(green,.002,(x-.007,y,z-r*.58),(x-.007,y,z+r*.1))
# Pelvis and loose, curved shirt.
band(green,[(.697,.103,.085,-.012),(.742,.178,.127,-.016),(.805,.189,.131,-.006),(.865,.168,.112,0)],power=.82)
joint('hips',None,(0,0,.786))
band(shirt,[(.803,.193,.133,0),(.813,.203,.145,0),(.838,.204,.144,0),(.873,.195,.135,.004),(.915,.188,.129,0),(.972,.181,.127,0),(1.088,.186,.131,.004),(1.17,.207,.131,0),(1.22,.210,.118,0),(1.263,.158,.098,0),(1.285,.102,.081,0)],power=.91,wrinkle=.004)
hoop(trim,0,0,.823,.204,.145,.0026,.91)
band(skin,[(1.226,.073,.063,0),(1.299,.069,.066,0),(1.393,.083,.079,.012)])
hoop(trim,0,0,1.27,.107,.088,.012)
hoop(shirt,0,0,1.282,.102,.082,.008)
# Patch pocket, folded field map and pen.
band(C('ece5cc'),[(1.026,.026,.006,.13),(1.044,.046,.009,.13),(1.118,.046,.008,.13)],-.063,.49)
path(trim,.002,(.136,-.106,1.102),(.143,-.064,1.096),(.136,-.02,1.102))
path(teal,.006,(.135,-.09,1.097),(.134,-.09,1.144))
for side in [-1,1]:
    def harness(u,t):
        a=pi*t
        v=side*(.132+.024*sin(a)+.028*(1-t)**4)
        x=.163*cos(a)
        z=1.046+.246*sin(a)**.7
        return (x,v+(u-.5)*.055,z+.005*sin(pi*u)),mix(piping,canvas,sin(u*pi)*.79)
    grid(6,24,harness)
    path(navy,.017,(.163,side*.16,1.054),(.118,side*.19,.967),(-.021,side*.196,.919),(-.174,side*.156,.906))
    path(orange,.004,(.162,side*.159,1.066),(.167,side*.145,1.117),(.150,side*.149,1.158))
    dot((.16,side*.158,1.061),(.011,.036,.015),piping)
joint('chest','hips',(0,0,.845))
# Face, jaw, natural hairline, wisps and warm cheek colour.
def face(a,i,p):
    t=math.exp(-((p[2]-1.412)/.032)**2-((abs(p[1])-.084)/.032)**2)
    return mix(skin,cheek,.76*t*max(0,cos(a)))
band(face,[(1.309,.022,.035,.065),(1.316,.054,.065,.046),(1.334,.082,.091,.035),(1.364,.114,.115,.022),(1.394,.138,.133,.016),(1.419,.146,.138,.012),(1.451,.149,.14,.01),(1.48,.151,.139,.006),(1.531,.146,.135,.002),(1.59,.12,.111,0),(1.62,.06,.065,0)],n=48)
dot((.146,0,1.414),(.014,.017,.024),skin,14)
path(C('a95343'),.0028,(.141,-.032,1.382),(.148,0,1.375),(.141,.032,1.382))
for s in [-1,1]:
    dot((-.008,s*.146,1.428),(.027,.025,.042),skin,12)
    dot((.005,s*.161,1.429),(.012,.009,.024),ear)
    dot((.139,s*.057,1.454),(.009,.026,.014),C('fff7eb'),14)
    dot((.146,s*.057,1.454),(.006,.014,.015),C('70402a'),12)
    dot((.15,s*.057,1.455),(.004,.009,.012),hair3)
    dot((.154,s*.053,1.461),.0036,white,7)
    path(hair,.003,(.142,s*.031,1.461,.001),(.147,s*.059,1.468),(.13,s*.085,1.461,.002))
    path(hair2,.004,(.141,s*.032,1.488),(.134,s*.06,1.495,.005),(.119,s*.087,1.49,.0015))
# Hair surface falls below the ears and tapers at the nape.
def haircut(u,t):
    a=tau*u
    bottom=1.347+.182*max(0,cos(a))**1.25+.006*cos(13*a)
    z=bottom+(1.60-bottom)*t
    curve=(1-.16*(1-t)**5-.21*t**5)
    r=curve*(.169+.003*sin(27*a+3*t))
    return (-.012+r*cos(a),r*sin(a),z),mix(hair3,hair2,.4+.22*cos(31*a+2*t))
grid(88,12,haircut)
for k in range(26):
    a=.89+4.5*k/25
    z=1.342+.16*max(0,cos(a))**1.6+.011*cos(13*a)
    path(hair if k%3 else hair2,.011,(-.012+.158*cos(a),.158*sin(a),1.533),(-.013+.168*cos(a+.08),.166*sin(a+.08),.48*(z+1.5)+.066,.014),(-.017+.151*cos(a+.17),.15*sin(a+.17),z-.008,.001),n=6,s=4)
for j in range(7):
    y=(j-3)*.032
    x=sqrt(.161**2-y*y)
    path(hair,.014,(x-.018,y-.023,1.57),(x-.005,y,1.532,.021),(x-.004,y+.029,1.504+.007*cos(3*j),.001))
# Six-panel baseball cap with shaped visor, closure and embroidered vents.
band(cap,[(1.509,.179,.186,-.004,.018),(1.531,.185,.188,-.005,.013),(1.563,.185,.185,-.004),(1.611,.170,.166,-.006),(1.652,.126,.125,-.005),(1.677,.066,.066,-.005),(1.683,.017,.017,-.005)],n=48)
for j in range(6):
    a=pi*(j+.5)/3
    path(brim,.0017,*[(-.005+cos(a)*r,sin(a)*r,z) for r,z in [(.184,1.513+.017*cos(a)),(.188,1.55),(.182,1.586),(.168,1.613),(.126,1.652),(.065,1.678),(.012,1.684)]],s=2)
    b=a+pi/6
    dot((-.005+.169*cos(b),.169*sin(b),1.613),.007,brim,7)
    dot((-.005+.173*cos(b),.173*sin(b),1.613),.004,hair,6)
dot((-.006,0,1.685),(.02,.02,.01),brim)
path(brim,.005,*[(-.004+.185*cos(a),.179*sin(a),1.51+.018*cos(a)) for a in [tau*k/40 for k in range(41)]],s=1)
for side in [-1,1]:
    def visor(u,t):
        a=(u-.5)*2.51
        return (.166*cos(a)+.135*t*cos(a*1.19),.173*sin(a),1.541-.022*t-.037*sin(a)**2+.006*side),cap if side==1 else brim
    grid(32,5,visor)
for t in (.93,1):
    path(brim if t==1 else stitch,.005 if t==1 else .0015,*[visor(j/32,t)[0] for j in range(33)],s=1)
dot((-.188,0,1.511),(.012,.064,.024),hair3)
path(brim,.011,(-.18,-.07,1.503),(-.201,0,1.497),(-.181,.071,1.503))
dot((-.201,.03,1.501),(.006,.015,.014),stitch)
joint('head','chest',(0,0,1.326),complexion)
# Birdwatching binoculars and glass.
for s in [-1,1]:
    loft([(.155,s*.055,1.45,.03,.03),(.19,s*.055,1.45,.04,.039),(.26,s*.055,1.45,.045,.045),(.3,s*.055,1.45,.047,.047)],shadow)
    dot((.302,s*.055,1.45),(.005,.038,.038),C('356679'))
path(piping,.018,(.231,-.064,1.45),(.23,.064,1.45))
joint('optics','head',(.155,0,1.45),kit)
# Canvas hiking pack. Contrast binding, brass zip tabs, side flask and stitched front panel.
band(navy,[(.789,.098,.058,-.20),(.811,.158,.092,-.209),(.873,.178,.114,-.213),(1.085,.175,.109,-.20),(1.175,.155,.088,-.192),(1.219,.117,.063,-.18),(1.238,.069,.04,-.178)],power=.72)
band(canvas,[(.833,.111,.058,-.256),(.855,.153,.068,-.256),(.949,.155,.072,-.255),(1.107,.142,.059,-.255),(1.155,.109,.047,-.246),(1.18,.052,.019,-.246)],power=.73)
path(pocket,.012,(-.171,-.066,1.217),(-.173,-.042,1.272),(-.175,.041,1.272),(-.172,.066,1.217))
band(pocket,[(.812,.095,.045,-.29),(.835,.14,.061,-.29),(.88,.148,.066,-.291),(.953,.143,.064,-.287),(.982,.105,.044,-.283)],power=.59)
for s in [-1,1]:
    path(piping,.006,(-.29,s*.141,.859),(-.292,s*.151,1.05),(-.276,s*.137,1.142),(-.262,s*.089,1.185),(-.258,0,1.202))
    path(orange,.006,(-.292,s*.139,1.115),(-.302,s*.147,1.075),(-.296,s*.147,1.066))
    if s>0:
        band(teal,[(.901,.035,.039,-.193),(1.034,.037,.039,-.193),(1.051,.025,.026,-.193)],s*.175)
        band(ivory,[(1.046,.027,.027,-.193),(1.074,.028,.028,-.193)],s*.175)
    else:
        band(tan,[(.885,.016,.052,-.194),(1.043,.016,.052,-.194)],s*.172,.24)
        band(ivory,[(1.04,.012,.049,-.194),(1.05,.012,.049,-.194)],s*.172,.28)
    band(canvas,[(.824,.023,.037,-.194),(.862,.047,.062,-.194),(.963,.05,.059,-.194)],s*.166,.78)
    hoop(piping,-.194,s*.166,.961,.049,.06,.004,.78)
path(piping,.006,(-.324,-.134,.926),(-.352,-.084,.942),(-.356,0,.945),(-.352,.084,.942),(-.324,.134,.926))
path(orange,.004,(-.325,-.134,.934),(-.354,-.084,.95),(-.359,0,.953),(-.354,.084,.95),(-.325,.134,.934))
path(orange,.009,(-.354,.087,.938),(-.364,.092,.899))
patch(-.328,0,1.055,.046)
joint('pack','chest',(-.17,0,1.167),kit)

for side,s in [('L',1),('R',-1)]:
    y=.099*s
    band(skin,[(.401,.039,.042,.009),(.431,.065,.067,.005),(.487,.074,.073,.004),(.656,.084,.086,0)],y)
    dot((0,y,.444),(.068,.067,.069),skin,14)
    band(green,[(.515,.092,.101,.006),(.546,.095,.106,.004),(.64,.094,.105,0),(.734,.10,.12,-.002),(.788,.09,.113,-.006),(.828,.077,.087,0)],y,.86,wrinkle=.002)
    band(edge,[(.522,.096,.105,.006),(.545,.097,.108,.004)],y,.86)
    hoop(shadow,.006,y,.528,.096,.106,.002,.86)
    path(edge,.003,(0,y+s*.095,.546),(-.009,y+s*.099,.696),(-.029,y+s*.095,.757))
    band(edge,[(.587,.011,.052,0),(.604,.018,.062,.001),(.685,.017,.064,.005)],y+.091*s,.49)
    path(shadow,.003,(-.062,y+s*.1,.667),(0,y+s*.111,.659),(.064,y+s*.1,.669))
    joint('thigh'+side,'hips',(0,y,.786))
    band(skin,[(.104,.039,.04,0),(.176,.041,.047,-.002),(.262,.051,.056,-.008),(.318,.059,.064,-.012),(.369,.058,.058,-.006),(.416,.062,.062,0),(.45,.063,.064,0)],y)
    band(shirt,[(.09,.047,.051,0),(.181,.051,.055,-.004),(.201,.049,.052,-.004),(.208,.048,.051,-.004)],y)
    for z,c in [(.19,edge),(.199,orange),(.207,shirt)]:hoop(c,-.004,y,z,.05,.053,.0036)
    joint('shin'+side,'thigh'+side,(0,y,.444))
    # Contoured trainer, curved toe box and laces.
    band(rubber,[(.001,.062,.125,.044,-.001),(.008,.07,.137,.046,.006),(.022,.071,.138,.046,.006)],y,.70)
    band(ivory,[(.019,.071,.14,.046,.006),(.044,.07,.139,.046,.008)],y,.70)
    band(leather,[(.041,.071,.139,.046,.007),(.066,.069,.135,.046,.005),(.085,.066,.127,.041,-.004),(.096,.062,.113,.031,-.012),(.119,.059,.085,.011,-.012),(.135,.054,.063,-.006,0)],y,.72)
    hoop(tan,-.005,y,.132,.055,.065,.008,.74)
    path(orange,.008,(-.079,y,.073),(-.079,y,.123),(-.068,y,.15),(-.055,y,.128))
    for k in range(4):
        x=.059+k*.022;z=.116-k*.009
        path(ivory,.0042,(x-.005,y-.044,z-.015),(x,y,z+.001),(x+.005,y+.044,z-.015))
    for t in [-1,1]:
        path(tan,.008,(.012,y+t*.065,.09),(.059,y+t*.071,.062),(.112,y+t*.063,.087))
    joint('shoe'+side,'shin'+side,(0,y,.102),rub)
    y=s*.211
    band(skin,[(.921,.044,.043,0),(.971,.052,.054,0),(1.065,.06,.061,0),(1.146,.064,.066,0)],y)
    dot((0,y,.942),(.05,.049,.05),skin)
    band(shirt,[(1.055,.071,.076,0),(1.075,.077,.082,0),(1.116,.078,.084,0),(1.2,.076,.088,0),(1.23,.063,.073,0),(1.25,.046,.048,-.005),(1.257,.023,.028,-.01)],y,wrinkle=.002)
    hoop(trim,0,y,1.069,.077,.082,.0024)
    joint('arm'+side,'chest',(0,y,1.197))
    band(skin,[(.732,.03,.035,0),(.785,.034,.036,0),(.855,.044,.049,.004),(.908,.048,.052,.004),(.947,.046,.046,0)],y)
    dot((.003,y,.712),(.043,.031,.055),skin)
    for f in range(4):
        x=.032-f*.019
        path(skin,.010,(x,y,.708),(x,y,.666+.004*abs(1-f)),(x+.003,y-s*.014,.647+.006*abs(f-1),.008),(x+.007,y-s*.022,.65+.006*abs(f-1),.005))
    path(skin,.015,(.029,y,.73),(.051,y-s*.01,.704),(.048,y-s*.024,.68,.009))
    if side=='L':
        band(shadow,[(.762,.037,.04,0),(.787,.037,.04,0)],y)
        dot((0,y+s*.036,.774),(.022,.009,.022),orange)
        dot((0,y+s*.042,.774),(.019,.005,.019),navy)
    joint('forearm'+side,'arm'+side,(0,y,.942),complexion)

scene.world=bpy.data.worlds.new('Sky')
scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.69,.81,1,1)
scene.world.node_tree.nodes['Background'].inputs[1].default_value=.74
for vec,power,color in [((-.56,.73,-1),2.66,(1,.88,.72)),((.61,-.56,-.63),2.25,(1,.93,.8)),((.77,.55,-.6),1.19,(.68,.87,1))]:
    bpy.ops.object.light_add(type='SUN',location=(0,0,5))
    lamp=bpy.context.object;lamp.rotation_euler=V(vec).to_track_quat('-Z','Y').to_euler()
    lamp.data.energy=power;lamp.data.angle=.33;lamp.data.color=color
bpy.ops.object.camera_add(location=(4,-2.2,1.59))
scene.camera=bpy.context.object
cam=scene.camera
cam.rotation_euler=(V((0,0,.836))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.type='ORTHO';cam.data.ortho_scale=1.84
scene.render.engine='CYCLES';scene.cycles.samples=6
scene.cycles.max_bounces=2;scene.cycles.use_denoising=True
scene.render.resolution_x=520;scene.render.resolution_y=720;scene.render.resolution_percentage=100
scene.render.film_transparent=True
scene.render.image_settings.file_format='WEBP'
scene.render.image_settings.color_mode='RGBA';scene.render.image_settings.quality=95
scene.view_settings.look='AgX - Medium High Contrast'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.object.select_all(action='DESELECT')
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        area.spaces.active.shading.color_type='VERTEX'
        area.spaces.active.region_3d.view_distance=3
        area.spaces.active.region_3d.view_location=(0,0,.85)
        area.spaces.active.overlay.show_floor=False
objects['optics'].hide_render=True
objects['optics'].hide_set(True)
bpy.ops.wm.save_as_mainfile(filepath=str(HERE/'student.blend'),compress=True)
runpy.run_path(str(HERE/'student_export.py'))

