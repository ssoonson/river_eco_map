"""Shared mesh and pigment helpers for Blender scenes."""
def rgb(hexcode):
    return V(tuple((int(hexcode[i:i+2],16)/255)**2.2 for i in (0,2,4)))
def mix(a,b,t):
    return a.lerp(b,max(0,min(1,t)))
def shader(name,rough=.55):
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    nt=mat.node_tree
    bs=nt.nodes.get('Principled BSDF')
    bs.inputs['Roughness'].default_value=rough
    col=nt.nodes.new('ShaderNodeVertexColor')
    col.layer_name='Pigment'
    col.location=(-550,240)
    nt.links.new(col.outputs[0],bs.inputs[0])
    return mat,nt,bs
satin=shader('Plumage • satin',.57)[0]
silk,nt,bs=shader('Lotus • silk',.41)
bs.inputs['Subsurface Weight'].default_value=.09
bs.inputs['Subsurface Radius'].default_value=(.021,.007,.003)
scaleMat=shader('Carp • bronze',.29)[0]
leafMat=shader('Reeds • wax',.53)[0]
def reset():
    global pts,faces,colors
    pts=[];faces=[];colors=[]
def vert(p,c):
    pts.append(tuple(p));colors.append((*c,1))
    return len(pts)-1
def bridge(a,b,loop=True):
    for j in range(len(a) if loop else len(a)-1):
        k=(j+1)%len(a)
        faces.append((a[j],a[k],b[k],b[j]))
def finish(name,mat,at=(0,0,0),scale=(1,1,1)):
    m=bpy.data.meshes.new(name)
    m.from_pydata(pts,[],faces)
    m.update()
    attr=m.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
    attr.data.foreach_set('color',[f for c in colors for f in c])
    m.polygons.foreach_set('use_smooth',[True]*len(faces))
    ob=bpy.data.objects.new(name,m)
    assets.objects.link(ob)
    ob.location=at;ob.scale=scale
    m.materials.append(mat)
    reset()
    return ob
def dup(o,p,s=(1,1,1),angle=0):
    d=bpy.data.objects.new('bank • '+o.name,o.data);stage.objects.link(d)
    d.location=p;d.scale=s;d.rotation_euler.z=angle
    return d

# Loft successive cross sections in the moving normal plane.
def loft(sections,paint,n=12,steps=1):
    rings=[]
    for i in range(len(sections)-1):
        a,b,c,d=[V(sections[max(0,min(len(sections)-1,i+j))]) for j in (-1,0,1,2)]
        for k in range(steps):
            t=k/steps
            rings.append(b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*b-3*c+d-a))))
    rings.append(V(sections[-1]))
    for i,r in enumerate(rings):
        tangent=V((rings[min(len(rings)-1,i+1)]-rings[max(0,i-1)])[:3]).normalized()
        ref=V((1,0,0)) if abs(tangent.y)>.9999 else V((0,1,0))
        up=tangent.cross(ref).normalized()
        side=up.cross(tangent)
        row=[]
        for j in range(n):
            angle=tau*j/n
            p=V(r[:3])+side*(cos(angle)*max(.0001,r[3]))+up*(sin(angle)*max(.0001,r[4]))
            row.append(vert(p,paint(i/(len(rings)-1),angle,p) if callable(paint) else paint))
        if i: bridge(last,row)
        else: faces.append(tuple(reversed(row)))
        last=row
    faces.append(tuple(row))
def ball(p,r,c,n=10):
    loft([(p[0]+r[0]*sin(a),p[1],p[2],r[1]*cos(a),r[2]*cos(a)) for a in [pi*(j/n-.5) for j in range(n+1)]],c,n)
def tube(line,c,n=7,steps=1):
    loft([(*q,q[3]) for q in line],c,n,steps)
def grid(cols,rows,fn):
    for i in range(rows+1):
        row=[vert(*fn(j/cols,i/rows)) for j in range(cols+1)]
        if i:bridge(last,row,False)
        last=row

reset()
white=rgb('fffef4'); shade=rgb('bdcbd2');ink=rgb('202226')
