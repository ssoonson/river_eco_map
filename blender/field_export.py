"""Export one offline model pack and transparent Blender portraits."""
import bpy,struct,base64,json,sys
from mathutils import Vector as V
from pathlib import Path
root=Path(__file__).resolve().parent.parent
scene=bpy.context.scene
out=root/'images'/'field'
out.mkdir(exist_ok=True)
collections=[c for c in scene.collection.children if 'species' in c]
payload={}
deps=bpy.context.evaluated_depsgraph_get()
def byte(x):return min(255,round(max(x,0)**(1/2.2)*255))
def xyz(v):return [round(f,6) for f in (v.y,v.z,v.x)]
for col in collections:
    keys=payload[col['species']]={}
    for o in col.objects:
        if o.type!='MESH':continue
        target=o.evaluated_get(deps)
        mesh=target.to_mesh()
        mesh.calc_loop_triangles()
        pigment=mesh.color_attributes['Pigment'].data
        packed=bytearray()
        for j,v in enumerate(mesh.vertices):
            p=target.matrix_world.to_3x3()@v.co
            packed.extend(struct.pack('<hhhBBB',*(round(f*16000) for f in xyz(p)),*(byte(c) for c in pigment[j].color[:3])))
        for face in mesh.loop_triangles:packed.extend(struct.pack('<HHH',*face.vertices))
        keys[o['joint']]=[xyz(target.matrix_world.translation-V(col['origin'])),len(mesh.vertices),base64.b64encode(packed).decode()]
        target.to_mesh_clear()
(root/'js'/'field-meshes.js').write_text('// Blender • field-guide.blend / field_export.py\nwindow.FieldMeshes='+json.dumps(payload,indent=1)+';\n',encoding='utf8')
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
cam=scene.camera
for c in collections:c.hide_render=True
for c in collections:
    i=c['species']
    if args and i not in args and c['category'] not in args:continue
    c.hide_render=False
    view={'bird':(.32,-1,.21),'fish':(.2,-1,.145),'frog':(.72,-1,.69),'mammal':(.57,-1,.32),'plant':(.43,-1,.24),'bug':(.43,-1,1.32)}[c['category']]
    if i in ('sogeumjaengi','muljamjari','silsamjari','haru','gangdorae','gaje'):view=(.23,-.45,1)
    if i=='daseulgi':view=(.36,-1,.29)
    if i=='gorani':view=(.28,-1,.15)
    q=(-V(view)).to_track_quat('-Z','Y')
    proj=[q.inverted()@(o.matrix_world@v.co) for o in c.objects if o.type=='MESH' for v in o.data.vertices]
    lo=V([min(p[j] for p in proj) for j in range(3)])
    hi=V([max(p[j] for p in proj) for j in range(3)])
    cam.rotation_euler=q.to_euler()
    cam.location=q@((lo+hi)*.5+V((0,0,4)))
    cam.data.ortho_scale=max(hi.x-lo.x,(hi.y-lo.y)*560/432)*1.114
    scene.render.filepath=str(out/(i+'.webp'))
    bpy.ops.render.render(write_still=True)
    c.hide_render=True

