"""Render front and rear walk references from the keyed student scene."""
import bpy
from mathutils import Vector
from pathlib import Path
scene=bpy.context.scene
src=bpy.data.collections['Explorer']
other={}
for o in src.objects:
    other[o]=o.copy()
    scene.collection.objects.link(other[o])
for o in src.objects:
    if o.parent:other[o].parent=other[o.parent]
for ob,x,turn in [(src.objects["hips"],-.68,-.82),(other[src.objects["hips"]],.68,1.05)]:
    pivot=bpy.data.objects.new("Turn",None);scene.collection.objects.link(pivot)
    pivot.location.x=x;pivot.rotation_euler.z=turn
    ob.parent=pivot
bpy.ops.mesh.primitive_plane_add(size=60,location=(0,0,-.003))
mat=bpy.data.materials.new("Studio floor")
mat.diffuse_color=(.52,.67,.60,1)
bpy.context.object.data.materials.append(mat)
camera=scene.camera
camera.location=(0,-8,2.21)
camera.rotation_euler=(Vector((0,0,.805))-camera.location).to_track_quat('-Z','Y').to_euler()
camera.data.ortho_scale=2.96
scene.cycles.samples=4
scene.render.resolution_x=548;scene.render.resolution_y=360
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGB'
scene.render.filepath=str(Path(__file__).resolve().parent.parent/'student-frames'/'step')
bpy.ops.render.render(animation=True)
