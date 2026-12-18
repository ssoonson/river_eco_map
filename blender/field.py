"""Rebuild the 44-species companion collection in Blender 4.5."""
import bpy, bmesh, random, math, sys, runpy, re
from math import pi, tau, sin, cos, sqrt, exp
from mathutils import Vector as V
from pathlib import Path
HERE=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
exec(compile((HERE/"geometry.py").read_text("utf8"),"geometry.py","exec"))
rand=random.uniform
C=rgb
dark=C('161719')
cream=C('f3e3bd')
skin=shader('Hide and shell',.47)[0]
fur=shader('Warm coat',.74)[0]
def part(key='body',pivot=(0,0,0)):
    global pts
    pts=[V(p)-V(pivot) for p in pts]
    ob=finish(ident+'.'+key,material,origin+V(pivot))
    ob["joint"]=key
    return ob
def sphere(x,y,z,w,h,d,c,n=10):
    ball((x,y,z),(w,h,d),c,n)
def line(c,*p,n=6,k=2):
    tube(p,c,n,k)
def eyes(x,y,z,r,iris=C('7f5625'),ratio=.72):
    for s in (-1,1):
        sphere(x,s*y,z,r*1.12,r*.70,r*1.12,dark,10)
        sphere(x,s*(y+r*.36),z,r,r*.5,r,iris,10)
        sphere(x+r*.08,s*(y+r*.67),z,r*ratio,r*.27,r*ratio,dark,10)
        sphere(x+r*.25,s*(y+r*.925),z+r*.32,r*.17,r*.09,r*.17,white,6)
def gradient(bottom,top):
    return lambda t,a,p:mix(bottom,top,.5+.55*sin(a))
def taper(c,*p):
    loft(p,c,16,3)
# Body half-depth, lateral pigment, dorsal pigment, fin pigment and tail fork.
fishdata={
'beodeulchi':(.109,'b39e6b','545638','aa8b4b',.44),
'pirami':(.135,'95b9c2','354e55','ca7e55',.56),
'galgyeoni':(.132,'c2bc9f','676744','c39542',.50),
'mireo':(.091,'b09a72','66543b','796649',.08),
'bungeo':(.207,'c8a86d','6a623e','967444',.46),
'nuchi':(.139,'c5cfbe','506766','779590',.55),
'gangjunchi':(.134,'c7dae0','526e72','618b92',.6),
'megi':(.114,'6b745f','383b32','4c5143',.05),
'dongjagae':(.129,'dac06e','7c632f','ae914b',.38),
'baemjangeo':(.049,'999d83','434837','90895a',0),
'bluegill':(.223,'9aab60','384d42','7a7749',.21),
'bass':(.167,'9ea772','3f533f','76824a',.27)}
def fish(i):
    h,side,back,fin,fork=fishdata[i]
    side,back,fin=map(C,(side,back,fin))
    eel=i=='baemjangeo';cat=i in ('megi','dongjagae');flat=cat or i=='mireo'
    width=.053 if eel else .133 if flat else .083
    def radius(x):
        t=(x+.40)/.83
        a=max(.001,sin(pi*t))
        if eel:return (.58+.46*t)*min(1,(1-t)*10)**.48
        if flat:return (.21+.95*t**1.55)*min(1,(1-t)*6)**.42
        return .22*(1-t)+.88*a**.79*(.73+.54*t)+.12*t
    def mid(x):
        return (.055 if i=='gangjunchi' else -.044 if i=='nuchi' else -.012)*max(0,(x-.22)/.21)**1.75
    def curve(x):return .072*sin(x*10) if eel else 0
    for j in range(54):
        x=-.40+j*.83/53;r=radius(x);row=[]
        for k in range(48):
            a=tau*k/48;v=sin(a);u=cos(a)
            c=mix(side,back,max(0,v)**1.35)
            c=mix(c,cream if flat else C('f6f2dd'),max(0,-v)**1.5)
            if i=='bluegill':c=mix(c,C('ea8a36'),max(0,-v)*max(0,1-abs(x-.15)*4))
            if i in ('bass','galgyeoni','beodeulchi') and x<.285:
                c=mix(c,C('172326'),(.99 if i!='beodeulchi' else .49)*exp(-((v-.07)/(.19 if i=='bass' else .164))**4))
            if i in ('pirami','bluegill','mireo','dongjagae','bass') and x<.236:
                stripe=max(0,cos(64*x+.5*sin(6*v)))**2
                c=mix(c,C('366884' if i=='pirami' else '423d25'),stripe*.61*max(0,1-abs(v-.18)))
            if i in ('mireo','dongjagae','megi','beodeulchi'):c*=rand(.62,1.23)
            elif not eel and x<.23:c*=.84+.19*((j+k)%2)
            row.append(vert((x,curve(x)+width*r*u,mid(x)+h*r*v),c))
        if j:bridge(prev,row)
        else:faces.append(tuple(reversed(row)))
        prev=row
    faces.append(tuple(row))
    ex=.348 if eel else .309
    er=.033 if i=='galgyeoni' else .012 if eel else .021 if flat else .026
    eyes(ex,width*radius(ex)*.90,h*.31+mid(ex),er,C('dac782'),.61)
    for s in [-1,1]:
        if i=='bluegill':sphere(.179,s*.078,.029,.044,.011,.036,C('143e66'))
        if cat or i=='nuchi':
            for j in range(3 if cat else 1):
                length=.275 if cat else .053
                line(back,(.397,s*.046,-.018,.005),(.453,s*.085,-.036,.003),(.417-length*.46,s*(.085+length*.36),-.06-j*.039,.0009))
        if not eel:
            line(back,(.417,s*.014,mid(.42),.003),(.363,s*width*radius(.363),mid(.363)-.014,.003),(.27 if i=='bass' else .34,s*width*radius(.32),-.021,.0015))
        for px,py in ([(.274,-.006)] if eel else [(.192,-h*.22),(-.05,-h*radius(-.05)*.48)]):
            grid(12,4,lambda u,t:((px+.042*(u-.5)-t*(.084+.083*sin(pi*u)**.55),curve(px)+s*(width*radius(px)*(.77 if px>0 else .42)+.052*t),py-t*(.027+u*(.043 if flat else .066))),fin*(.73+.36*cos(u*12*pi))))
    def dorsal(start,end,sign,height):
        def rib(u,t):
            x=start+(end-start)*u
            lift=height*sin(pi*u)**.55*(1.36-.8*u)
            if i in ('bluegill','bass'):lift*=.78+.22*cos(u*pi*18)
            return (x-t*.06,curve(x),mid(x)+sign*(radius(x)*h*.88+lift*t)),fin*(.78+.32*cos(u*pi*24))
        grid(36,4,rib)
    dorsal(.12,-.39 if eel else -.25 if i in ('bluegill','bass','bungeo') else -.12,1,.046 if eel else h*(.33 if i=='megi' else .83))
    dorsal(-.11,-.384 if eel or cat else -.265,-1,.035 if eel else h*.56)
    if i=='mireo':dorsal(-.126,-.32,1,.057)
    part()
    cut=curve(-.40)
    def caudal(u,t):
        v=2*u-1
        r=.047 if eel else max(.091,h*.81)
        l=(.109 if eel else .194)*(1-fork+fork*abs(v)**1.34)*(1-.22*v*v if fork<.15 else 1)
        return (-.382-l*t,cut-.036*t if eel else .009*sin(pi*t),v*(h*radius(-.393)*(1-t)+r*t)),fin*(.77+.27*cos(24*pi*u))
    grid(24,6,caudal)
    part('tail',(-.387,cut,0))

# Distinct head, bill, leg and wing profiles for each bird.
birds={
# back, belly, wing, crown, beak, feet, base height, head x, head z, head size, beak length, tail tip 
'gaegaebi':('967047','eed5a5','684732','996e48','59432c','ad8061',.291,.251,.535,.153,.21,-.72),
'norang':('677478','ffdc40','29323a','7d8485','24292b','b28568',.29,.281,.476,.13,.176,-.92),
'mulchongsae':('148ead','d06723','105d78','107899','24212a','c84423',.238,.185,.512,.203,.416,-.46),
'huinbyam':('564332','aa977c','47382c','957d65','292a28','dd8238',.115,.336,.395,.14,.246,-.59),
'cheongdung':('918877','cdccc0','706150','12634c','edb738','d97c26',.115,.336,.404,.143,.237,-.59),
'keungireogi':('6a5542','cdbda3','49382c','544435','252623','de8837',.30,.353,.719,.127,.204,-.55),
'keungoni':('e7ecec','fffdf1','e0e6e4','fffdf7','24211a','29252a',.137,.38,.987,.107,.204,-.57),
'waegari':('7f8f9d','ebece6','576678','f2f1e8','e99a36','968451',.58,.341,1.125,.097,.331,-.54),
'gamaugi':('21272a','383c38','343b38','1f2626','92805f','3d3c32',.28,.38,.77,.102,.207,-.72)}
def bird(i):
    back,breast,wing,crown,bill,leg,b,x,z,r,beak,tail=birds[i]
    back,breast,wing,crown,bill,leg=map(C,(back,breast,wing,crown,bill,leg))
    duck=i in ('cheongdung','huinbyam','keungireogi','keungoni')
    standing=i not in ('cheongdung','huinbyam','keungoni')
    small=i in ('mulchongsae','norang','gaegaebi')
    w=.139 if small or i=='waegari' else .198
    h=.167 if small else .157 if i=='waegari' else .192
    def plumage(t,a,p):
        c=mix(breast,back,.5+.8*sin(a))
        if i=='cheongdung':c=mix(c,C('75432e'),(t-.58)*5)
        if i=='huinbyam':c*=.78+.22*cos(t*63+a*5)
        return c
    taper(plumage,(-.446,0,b-.066,.01,.011),(-.33,0,b-.032,w*.58,h*.45),(-.103,0,b,w,h),(.098,0,b+.02,w,h),(.265,0,b+.052,w*.68,h*.7),(.316,0,b+.071,.015,.021))
    for s in [-1,1]:
        taper(gradient(wing,back),(-.424,s*w*.39,b-.022,.004,.005),(-.218,s*w*.72,b+.042,.07,.087),(.004,s*w*.86,b+.053,.053,.108),(.15,s*w*.77,b+.055,.01,.01))
        for j in range(8):
            l=j/8
            def feather(u,v):
                wide=.024*sin(pi*v)**.58
                xx=.113-(.54-l*.14)*v
                yy=s*(w*(.87+.28*sin(pi*v)-.37*v**3)+.008*sin(pi*u))
                zz=b+.134-.154*l-.132*v**1.56+wide*(2*u-1)
                c=mix(wing,back,.45*sin(pi*u))
                if i in ('cheongdung','huinbyam') and .54<v<.85 and j in (3,4,5,6):
                    c=C('214ca1' if i=='cheongdung' else '146a57') if .63<v<.82 else white
                if i=='norang' and j in (2,5):c=white
                if i=='mulchongsae':c=mix(c,C('20cbe1'),.65*max(0,cos(28*v)))
                return (xx,yy,zz),c*(.72+.27*sin(pi*u))
            grid(4,11,feather)
        if standing:
            line(leg,(-.015,s*.066,b-.074,.024),(-.083,s*.073,b*.42,.014),(.005,s*.079,.023,.011))
            for angle in (-.68,0,.68,3.14):
                length=.142 if angle!=3.14 else .075
                line(leg,(.005,s*.079,.023,.011),(.048*cos(angle),s*.079+.05*sin(angle),.012,.009),(length*cos(angle),s*.079+length*sin(angle),.007,.002))
    if not small:
        if i=='waegari':
            taper(gradient(breast,back),(.126,0,b,.122,.108),(.274,0,b+.119,.087,.079),(.143,0,.94,.047,.059),(.178,0,1.046,.049,.052),(x,0,z,.062,.063))
        else:
            col=crown if i in ('cheongdung','gamaugi','keungireogi') else breast
            taper(col,(.144,0,b,.102,.099),(.219,0,b+.128,.101,.102),(.25,0,z-.109,.066,.08),(x,0,z,.074,.074))
            if i=='cheongdung':line(cream,(.222,0,.248,.101),(.226,0,.267,.096))
    part()
    for j in range(7):
        y=(j-3)*.025
        line(mix(wing,back,j%2*.26),(-.25,y*.64,b-.043,.017),((tail-.25)*.5,y,b-.09,.018),(tail+.009*abs(j-3),y,b-.14 if small else b-.057,.005))
    part('tail',(-.26,0,b-.038))
    sphere(x,0,z,r*1.19,r*.97,r,gradient(breast if small or i=='huinbyam' else crown,crown),18)
    for s in (-1,1):
        if i in ('huinbyam','norang','gaegaebi','waegari','mulchongsae'):
            stripe=C('252626') if i!='gaegaebi' else C('664936')
            line(stripe,(x-.94*r,s*.55*r,z+.28*r,.12*r),(x,s*.94*r,z+.155*r,.131*r),(x+.91*r,s*.55*r,z+.09*r,.078*r))
            line(cream,(x-.76*r,s*.56*r,z+.46*r,.066*r),(x+.16*r,s*.887*r,z+.38*r,.078*r),(x+.72*r,s*.64*r,z+.24*r,.05*r))
        if i=='huinbyam':sphere(x+.19*r,s*.86*r,z-.237*r,.68*r,.105*r,.243*r,cream)
        if i=='waegari':line(ink,(x,s*r*.8,z+.43*r,.013),(x-.102,s*.051,z+.046,.009),(x-.239,s*.04,z+.022,.001))
        if i=='mulchongsae':sphere(x-.035,s*.171,z-.034,.071,.024,.04,C('f6e4bc'))
        if i=='gamaugi':sphere(x+.075,s*.066,z-.026,.056,.02,.028,C('e4a638'))
    eyes(x+.397*r,.863*r,z+.164*r,r*(.169 if small else .132),C('eec96a') if i=='waegari' else C('54402e'),.8)
    thick=r*(.22 if duck else .163);bw=r*(.46 if duck else .155)
    def beakcolor(t,a,p):
        if i=='huinbyam' and t>.74 or i=='keungireogi' and .39<t<.8 or i=='keungoni' and t<.61:return C('ffbd27')
        return bill*(.7+.32*max(0,sin(a)))
    loft([(x+.81*r+beak*t,0,z-r*.075-r*.11*t,bw*(1-.26*t if duck else 1-t),thick*(1-.52*t if duck else 1-t)) for t in [j/15 for j in range(16)]],beakcolor,14)
    part('head',(x,0,z-.48*r))


def mammal(i):
    deer=i=='gorani';otter=i=='sudal'
    back=C('96603a' if deer else '624537' if otter else '61412e')
    light=C('dcc399' if deer else 'bc9775' if otter else 'af855d')
    chin=C('f2d9b4')
    h=.68 if deer else 0
    w=.144 if otter else .18 if deer else .213
    def coat(t,a,p):
        return mix(back,light,max(0,-sin(a))**2*.86)*rand(.76,1.13)
    taper(coat,(-.405,0,h,.032,.032),(-.30,0,h+.01,w*.97,w*1.05),(-.065,0,h,w,w*1.15),(.19,0,h,w*.84,w*.95),(.31,0,h+.035,w*.62,w*.72))
    for s in (-1,1):
        for k in (-1,1):
            x=.223*k
            if deer:
                taper(coat,(x,s*.09,.724,.079,.109),(x-.024,s*.102,.52,.052,.058),(x-.096 if k<0 else x+.019,s*.13,.30,.026,.029),(x+.01,s*.134,.064,.015,.019))
                line(dark,(x+.01,s*.134,.079,.022),(x+.023,s*.135,.031,.026),(x+.067,s*.135,.018,.012))
            else:
                taper(gradient(back,light*.39),(x,s*.062,.004,.051,.057),(x-.04,s*.132,-.09,.056,.055),(x-.11,s*.174,-.151,.045,.031),(x-.144,s*.174,-.161,.018,.012))
                for j in range(5):
                    y=s*(.138+.018*j)
                    line(back,(x-.082,y,-.136,.016),(x-.147,y,-.166,.014),(x-.184+.007*abs(j-2),y,-.173,.007))
    if deer:
        taper(gradient(light,back),(.135,0,.672,.14,.14),(.276,0,.839,.11,.123),(.415,0,1.04,.084,.079))
    part()
    if deer:
        line(light,(-.326,0,.72,.046),(-.424,0,.672,.025),(-.446,0,.63,.007))
    else:
        line(back,(-.265,0,.021,.097 if otter else .038),(-.443,0,-.023,.071 if otter else .027),(-.644,.069,-.04,.046 if otter else .019),(-.824,.088,-.079,.006),n=14,k=4)
    part('tail',(-.303,0,h))
    x=.429 if deer else .333;z=1.054 if deer else .103
    r=.102 if deer else .134 if otter else .154
    def headcoat(t,a,p):return mix(chin,back,.58+.67*sin(a))*rand(.94,1.04)
    taper(headcoat,(x-r,0,z,.023,.029),(x-.021,0,z+.008,r,r*.89),(x+.062,0,z-.006,r*.86,r*.72),(x+.154,0,z-.049 if deer else z-.014,.052,.05),(x+.176,0,z-.046 if deer else z-.015,.026,.029))
    snout=z-(.045 if deer else .009)
    sphere(x+.17,0,snout+.013,.022,.039,.019,dark)
    eyes(x+.062,r*.81,z+.03,.018,C('563421'),.84)
    for s in (-1,1):
        if deer:
            line(back,(x-.037,s*.052,z+.051,.027),(x-.084,s*.101,z+.133,.049),(x-.117,s*.15,z+.217,.002),n=10,k=4)
            line(light,(x-.015,s*.061,z+.074,.009),(x-.049,s*.114,z+.139,.025),(x-.111,s*.15,z+.211,.001))
            line(cream,(x+.109,s*.045,snout-.021,.009),(x+.113,s*.049,snout-.048,.007),(x+.105,s*.046,snout-.078,.0008))
        else:
            sphere(x-.049,s*.098,z+.077,.031,.023,.038,back)
            sphere(x-.04,s*.113,z+.08,.017,.012,.024,C('926751'))
            sphere(x+.122,s*.037,z-.019,.054,.051,.037,chin)
            for j in range(8):
                line(cream,(x+.155,s*.056,z-.024,.0019),(x+.171,s*.104,z-.035+j*.004,.0012),(x+.121+j*.009,s*rand(.155,.21),z-.08+j*.014,.0003),n=4)
            if not otter:sphere(x+.164,s*.012,z-.055,.012,.011,.027,C('f58123'))
    part('head',(x-.046,0,z-.03))

def amphibian(i):
    turtle=i=='redear';newt=i=='dorongnyong';roundbody=i=='maengkkongi'
    green=C(dict(redear='525e35',dorongnyong='5e4832',maengkkongi='a58950',chamgaeguri='64923c',hwangso='718436')[i])
    pale=C('e8d796');stripe=C('c8ce68');brown=C('3c3924')
    w=.103 if newt else .304 if turtle or roundbody else .22
    h=.089 if newt else .201
    def skinpaint(t,a,p):
        m=sin(a);c=mix(pale,green,.67+1.33*m)
        if not turtle:
            c=mix(c,brown,.62*max(0,cos(29*t+sin(a*6))*cos(a*14+t*18))**3)
            if i=='chamgaeguri' and m>.56 and (abs(cos(a))<.066 or abs(abs(cos(a))-.67)<.048):c=stripe
        return c*rand(.88,1.1)
    loft([(-.42,0,h,.012,.01),(-.32,0,h,w*.76,h*.74),(-.074,0,h,w,h),(.179,0,h,w*.81,h*.77),(.293,0,h,.031,.024)],skinpaint,40,9)
    if turtle:
        def shell(u,v):
            a=u*tau;r=.002+v
            scale=abs(sin((v*4+.15)*pi))
            groove=min(scale,abs(sin(a*(4 if v<.49 else 10)+int(v*4)*1.4)))
            c=mix(C('282921'),C('847739'),.88*groove)
            return (-.062+.418*r*cos(a),.346*r*sin(a),.203+.239*sqrt(max(0,1-r*r))+.009*groove),c
        grid(92,21,shell)
    for s in (-1,1):
        for k in (-1,1):
            x=.146*k;hind=k<0 and not turtle and not newt
            knee=x+(.175 if hind else -.115 if k>0 else -.166)
            reach=x+(.032 if k>0 else -.227)
            y=w*(1.52 if not newt else 2.05)
            joint=(knee,s*y*.82,h*.72)
            thick=.034 if newt else .077 if hind else .05
            line(green,(x,s*w*.46,h,.052 if newt else .095),(*joint,thick),n=12,k=3)
            sphere(*joint,thick,thick,thick,green)
            line(green,(*joint,thick),(reach,s*y,.05,.015 if newt else .033),n=12,k=3)
            sphere(reach,s*y,.046,.046,.042,.029,green)
            for j in range(4):
                line(green,(reach,s*y,.053,.019),(reach+.056,s*(y+.026*(j-1)),.022,.012),(reach+.116-.016*abs(j-1),s*(y+.049*(j-1)),.009,.004))
    if newt:
        line(skinpaint,(-.256,0,h,.085),(-.51,.014,.067,.062),(-.814,.102,.05,.037),(-1.16,-.017,.043,.003),n=12,k=5)
    part()
    x=.36 if turtle else .229
    y=.105 if turtle or newt else .212
    z=h*1.19
    if turtle:line(green,(.193,0,h,.09),(.352,0,z,.087))
    taper(gradient(pale,green),(x-.128,0,z,.058,.062),(x,0,z,y,y*.66),(x+.116,0,z-.011,y*.72,y*.44),(x+.16,0,z-.018,.014,.008))
    for s in (-1,1):
        if turtle:
            line(C('e74b26'),(.246,s*.081,z+.013,.005),(.318,s*.098,z+.019,.027),(.385,s*.10,z+.025,.014))
            for j in range(3):line(stripe,(.19,s*.088,z-.054+j*.017,.005),(.33,s*.091,z-.039+j*.012,.006),(.46,s*.068,z-.024+j*.008,.004))
        elif not newt:
            sphere(x+.025,s*y*.65,z+y*.42,.074,.063,.077,green)
            sphere(x-.068,s*y*.927,z+.009,.045,.016,.045,brown)
            sphere(x-.068,s*y*.951,z+.009,.036,.015,.036,green)
        line(brown,(x-.032,s*y,z-.016,.004),(x+.11,s*y*.75,z-.031,.004),(x+.155,0,z-.031,.003))
    eyes(x+.058,y*.78,z+y*(.31 if newt or turtle else .526),.023 if newt or turtle else .044,C('d1ac4e'),.63)
    part('head',(x-.084,0,z))

def invert(i):
    shell=C('6c5f34');gold=C('ae8641');umber=C('432c1f')
    if i=='gaje':
        taper(gradient(gold,shell),(-.15,0,.154,.09,.086),(-.036,0,.18,.156,.14),(.195,0,.177,.143,.135),(.324,0,.208,.038,.042))
        for j in range(6):
            sphere(-.113-.066*j,0,.16-.012*j,.079,.143-.009*j,.108-.009*j,gradient(gold,shell if j%2 else C('78552e')))
        for j in range(-2,3):
            line(shell,(-.417,0,.09,.037),(-.55,j*.045,.051,.041),(-.628+.02*abs(j),j*.069,.043,.017))
        for s in (-1,1):
            for j in range(4):
                x=.122-j*.079
                line(gold,(x,s*.101,.148,.026),(x+.073,s*.22,.149,.021),(x+.056,s*.287,.063,.016),(x-.03,s*.31,.004,.004))
            for j in range(2):
                line(umber,(.26,s*.023,.226,.009),(.387,s*(.073+.04*j),.276,.006),(.772-.125*j,s*(.206+.113*j),.182,.002))
            sphere(.264,s*.098,.259,.031,.031,.034,dark)
        part()
        for s in (-1,1):
            line(gold,(.104,s*.105,.136,.053),(.186,s*.243,.126,.047),(.343,s*.291,.174,.043))
            taper(gradient(gold,shell),(.29,s*.285,.161,.032,.03),(.409,s*.279,.167,.096,.073),(.486,s*.27,.172,.083,.05),(.609,s*.22,.184,.005,.006))
            line(C('995127'),(.423,s*.211,.163,.038),(.534,s*.167,.172,.026),(.623,s*.18,.172,.003))
            part('clawL' if s<0 else 'clawR',(.104,s*.105,.136))
        return
    if i=='daseulgi':
        sphere(0,0,.073,.39,.159,.078,C('453c23'))
        for j in range(7):
            k=.82**j
            sphere(-.12+.182*k,0,1.193-1.03*k,.316*k,.293*k,.241*k,lambda t,a,p:mix(C('282815'),C('83743b'),.42+.23*cos(97*t)+.23*cos(15*a)),20)
        for s in (-1,1):line(shell,(.28,s*.06,.073,.016),(.48,s*.122,.176,.004))
        part();return
    fly=i in ('silsamjari','muljamjari')
    strider=i=='sogeumjaengi'
    may=i=='haru';caddis=i=='nalodorae'
    color=C('116567' if i=='muljamjari' else 'f6c146' if fly else '2b2821' if strider else '948747' if may or caddis else '73512e')
    w=.036 if fly else .05 if strider else .103
    z=.147 if fly else .064 if strider else .095
    for j in range(10):
        r=w*(1-.061*j)
        sphere(.096-.066*j,.035*sin(j*.44) if caddis else 0,z,.054,r,r*.83,gradient(gold if not fly else color,color if j%2 else color*.54))
        if may and j in range(2,8):
            for s in (-1,1):sphere(.096-.066*j,s*r,z,.038,.029,.023,C('baa776'),6)
    sphere(.21,0,z,.136,w*1.25,w*1.09,color)
    sphere(.34,0,z,.074,w*1.13,w*.96,dark if caddis else color)
    for s in (-1,1):
        sphere(.36,s*w*.92,z+.02,.038 if fly else .019,.026,.029,dark)
        for j in range(3):
            a=.255-.064*j
            length=(.15,.501,.418)[j] if strider else .104 if fly else .265
            end=a+(.124-.12*j)*(1.85 if strider else 1)
            line(umber,(a,s*w*.49,z,.011),(a+.033,s*length*.62,z*1.31,.012),(end,s*length,.027,.008),(end-.065,s*length*1.13,.004,.002))
        if not fly and not strider:line(umber,(.346,s*.043,z,.007),(.473,s*.12,z+.024,.004),(.584,s*.16,z,.001))
    if not fly and not strider and not caddis:
        for s in ([-1,0,1] if may else [-1,1]):line(umber,(-.487,0,z,.012),(-.66,s*.055,z,.008),(-.868,s*.123,z+.028,.001))
    part()
    if fly:
        for s in (-1,1):
            for j in (0,1):
                def wing(u,t):
                    b=(u-.5)*(.126 if i=='muljamjari' else .077)*sin(pi*t**1.43)**.58
                    c=mix(C('142532') if i=='muljamjari' else C('b1c4bf'),color,.25*sin(pi*u))
                    return (.233-j*.065+t*(.053-.224*j)+b,s*(.018+t*.481),z+.031+.064*t+.012*sin(pi*u)),c*(.63+.37*sin(9*pi*u)**2)
                grid(9,14,wing)
            part('wingL' if s<0 else 'wingR',(.19,s*.02,z+.026))

def plant(i):
    green=C('608637');lime=C('a9bc5a');wood=C('715035')
    def leaf(p,a,l,w,h,shape='blade'):
        def surface(u,t):
            k=2*u-1
            r=l*t
            b=w*sin(pi*t**.82)**.77
            if shape=='vine':
                b*=1+.19*cos(5*pi*t)
                r+=.14*l*abs(k)*sin(pi*4*t)
            elif shape=='heart':
                b*=1+.58*cos(2*pi*t)
            v=b*k
            point=(p[0]+r*cos(a)-v*sin(a),p[1]+r*sin(a)+v*cos(a),p[2]+h*t+.34*l*sin(pi*t)-.24*abs(v))
            return point,mix(green,lime,.08+.48*t+.37*(abs(k)<.05)+.09*sin(32*t-abs(k)*5))
        grid(6,10,surface)
    if i in ('gaetbeodeul','gasibak','gomari'):
        willow=i=='gaetbeodeul';vine=i=='gasibak'
        for j in range(4):
            a=2.4*j
            def stem(t):
                d=.44*t
                return (d*cos(a)+.08*sin(8*t+j),d*sin(a),(.82+.079*j)*t if not vine else .36*t+.078*sin(6*t))
            line(wood if willow else green,*[(*stem(k/8),.011-.007*k/8) for k in range(9)])
            for k in range(7):
                angle=k*2.4+j;x,y,z=stem(.22+k*.111)
                if willow:
                    sphere(x+.014*cos(angle),y+.014*sin(angle),z,.028,.028,.061,gradient(C('b3a99b'),white))
                    for l in range(15):
                        b=2.4*l
                        line(cream,(x,y,z,.002),(x+.038*cos(b),y+.038*sin(b),z+.053*(l/8-1),.0007),n=3,k=1)
                else:leaf((x,y,z),angle,.27 if vine else .187,.141 if vine else .066,.066,'vine' if vine else 'heart')
            if i=='gomari':
                x,y,z=stem(1)
                for k in range(14):
                    a=k*2.4
                    sphere(x+.032*cos(a),y+.032*sin(a),z+.006*k,.018,.018,.026,gradient(white,C('e44e71')),7)
            if vine:
                x,y,z=stem(.84)
                sphere(x,y,z,.054,.052,.072,lime)
                for t in range(24):
                    a=t*2.4
                    line(lime,(x,y,z,.006),(x+.076*cos(a),y+.076*sin(a),z+.067*sin(a*3),.001),n=4,k=1)
    else:
        cattail=i=='budeul';miscanthus=i=='eoksae'
        for j in range(6):
            a=j*2.4
            x=.162*cos(a);y=.162*sin(a);h=rand(.72,1.11)
            line(green,(x*.62,y*.62,0,.009),(x,y,h*.72,.006),(x*1.27,y*1.27,h,.004))
            for k in range(5):
                t=.03+.142*k
                leaf((x*(.62+.57*t),y*(.62+.57*t),h*t),a+2.81*k,.129 if cattail else .394-k*.032,.029 if cattail else .023,.63 if cattail else .12)
            x*=1.27;y*=1.27
            if cattail:
                line(C('72361e'),(x,y,h-.054,.015),(x,y,h,.034),(x,y,h+.207,.031),(x,y,h+.233,.006),n=12,k=4)
            elif i!='dalppuri':
                for k in range(18):
                    b=k*2.4
                    l=.122-.003*k
                    line(cream if miscanthus else C('c19c5e'),(x,y,h-.14+.016*k,.004),(x+l*cos(b)*.57,y+l*sin(b)*.57,h-.052+.016*k,.009),(x+l*cos(b),y+l*sin(b),h+.016*k,.001),n=4)
            else:line(C('997442'),(x*.62,y*.62,.008,.009),(x*1.41,y*1.41,.012,.007),(x*2,y*2,.055,.004))
    part()

makers={'fish':fish,'bird':bird,'mammal':mammal,'bug':invert,'frog':amphibian,'plant':plant}

catalog=re.findall(r'id: "([^"]+)", artwork: .*?name: "([^"]+)", cat: "([^"]+)"',(HERE.parent/'js/data.js').read_text('utf8'))
for idx,(ident,label,category) in enumerate(catalog):
    if ident in ('soebaengno','yeonkkot','ingeo'):continue
    if category not in makers:continue
    random.seed(ident)
    assets=bpy.data.collections.new(ident+' • '+label)
    scene.collection.children.link(assets)
    assets['species']=ident
    assets['category']=category
    origin=V(((idx%7-3)*3,(idx//7-3)*3,0))
    assets['origin']=list(origin)
    material=dict(fish=scaleMat,bird=satin,plant=leafMat,bug=skin,frog=skin,mammal=fur)[category]
    makers[category](ident)
    assert not pts
    print('Built',ident,flush=True)

scene.world=bpy.data.worlds.new('Soft sky')
scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.72,.83,1.,1)
scene.world.node_tree.nodes['Background'].inputs[1].default_value=.68
for vec,power,color in [((-.6,.77,-1),2.48,(1.,.91,.79)),((.25,-.66,-.5),1.8,(.85,.94,1))]:
    bpy.ops.object.light_add(type='SUN',location=(0,0,5))
    lamp=bpy.context.object;lamp.rotation_euler=V(vec).to_track_quat('-Z','Y').to_euler()
    lamp.data.energy=power;lamp.data.angle=.38;lamp.data.color=color
bpy.ops.object.camera_add(location=(1,-3,1))
scene.camera=bpy.context.object
scene.camera.data.type='ORTHO'
scene.render.engine='CYCLES'
scene.cycles.samples=5;scene.cycles.max_bounces=2;scene.cycles.use_denoising=True
scene.render.resolution_x=560;scene.render.resolution_y=432;scene.render.resolution_percentage=100
scene.render.film_transparent=True
scene.render.image_settings.file_format='WEBP'
scene.render.image_settings.color_mode='RGBA'
scene.render.image_settings.quality=94
scene.view_settings.look='AgX - Medium High Contrast'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.object.select_all(action='DESELECT')
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        area.spaces.active.shading.color_type='VERTEX'
        area.spaces.active.region_3d.view_distance=26
        area.spaces.active.overlay.show_floor=False
bpy.ops.wm.save_as_mainfile(filepath=str(HERE/'field-guide.blend'),compress=True)
runpy.run_path(str(HERE/'field_export.py'))

