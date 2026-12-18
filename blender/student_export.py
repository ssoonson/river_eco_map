"""Pack local joint geometry and rest offsets for offline Three.js."""
import bpy,base64,struct,json,sys
from pathlib import Path
from mathutils import Vector as V
HERE=Path(__file__).resolve().parent
root=HERE.parent
scene=bpy.context.scene
objects={o.name:o for o in bpy.data.collections['Explorer'].objects}
def xyz(p):return [round(f,6) for f in (p.y,p.z,p.x)]
def byte(x):return min(255,round(max(x,0)**(1/2.2)*255))
out={}
for name,obj in objects.items():
    mesh=obj.data
    mesh.calc_loop_triangles()
    col=mesh.color_attributes['Pigment'].data
    packed=bytearray()
    for j,v in enumerate(mesh.vertices):
        packed.extend(struct.pack('<hhhBBB',*(round(f*30000) for f in xyz(v.co)),*(byte(c) for c in col[j].color[:3])))
    for tri in mesh.loop_triangles:packed.extend(struct.pack('<HHH',*tri.vertices))
    pivot=V(obj['bind'])-(V(obj.parent['bind']) if obj.parent else V((0,0,0)))
    out[name]=[obj.parent.name if obj.parent else None,xyz(pivot),round(mesh.materials[0].node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value,2),len(mesh.vertices),base64.b64encode(packed).decode()]
(root/'js/student-mesh.js').write_text('// Generated from blender/student.blend by student_export.py\nwindow.StudentMesh='+json.dumps(out,indent=1)+';\n',encoding='utf8')
print('Student',len(out),'joints',sum(len(o.data.loop_triangles) for o in objects.values()),'triangles')
if '--preview' in sys.argv:
    for f,eye in [('front',(4,-2.2,1.59)),('back',(-4,-1.5,1.97))]:
        cam=scene.camera;cam.location=eye
        cam.rotation_euler=(V((0,0,.836))-cam.location).to_track_quat('-Z','Y').to_euler()
        scene.render.filepath=str(HERE/('student-'+f+'.webp'))
        bpy.ops.render.render(write_still=True)

