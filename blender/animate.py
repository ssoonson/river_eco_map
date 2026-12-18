"""Bake the same walk as the app and render transparent sprites with Blender Cycles."""
import bpy, json, sys
from pathlib import Path
from mathutils import Vector as V
HERE=Path(__file__).resolve().parent
scene=bpy.context.scene
objects={o.name:o for o in bpy.data.collections['Explorer'].objects}
samples=json.loads((HERE/'steps.json').read_text('utf-8'))
walk=samples['walk']
cam=scene.camera
bpy.context.preferences.filepaths.save_version=0
def apply(rig,pose,frame=None):
    for k,(p,q,visible) in pose.items():
        o=rig[k];o.location=p;o.rotation_mode='QUATERNION';o.rotation_quaternion=q
        o.hide_render=not visible
        if frame:
            o.keyframe_insert(data_path='location',frame=frame)
            o.keyframe_insert(data_path='rotation_quaternion',frame=frame)
def camera(eye,center,width,height,scale):
    cam.location=eye
    cam.rotation_euler=(V(center)-V(eye)).to_track_quat('-Z','Y').to_euler()
    cam.data.ortho_scale=scale
    scene.render.resolution_x=width;scene.render.resolution_y=height
def render(path):
    scene.render.filepath=str(path)
    bpy.ops.render.render(write_still=True)
for o in objects.values():o.animation_data_clear()
scene.frame_start=1;scene.frame_end=len(walk);scene.render.fps=28
for frame,pose in enumerate(walk+[walk[0]],1):apply(objects,pose,frame)
scene.frame_set(1)
camera((2.3,-4,1.3),(0,0,.839),520,720,1.84)
bpy.ops.wm.save_as_mainfile(filepath=str(HERE/'student.blend'),compress=True)
if '--motion-only' in sys.argv:sys.exit(0)
for o in objects.values():o.animation_data_clear()
def copy_rig():
    copies={}
    for k,o in objects.items():
        a=o.copy();scene.collection.objects.link(a)
        copies[k]=a
    for k,o in objects.items():
        if o.parent:copies[k].parent=copies[o.parent.name]
    return copies
def place(rig,x,z):
    rig['hips'].location+=V((x,0,z))
pictures=HERE.parent/'images'
camera((0,-4,.825),(0,0,.825),246,300,1.78)
apply(objects,samples['look'])
objects['optics'].hide_set(False)
render(pictures/'student-look.webp')
if '--look-only' in sys.argv:sys.exit(0)
# Render the 5 x 4 sheet together. The orthographic projection prevents parallax across frames.
scene.cycles.samples=4
w=1.78*.82
camera((2*w,-10,.825-1.78*1.5),(2*w,0,.825-1.78*1.5),1230,1200,5*w)
for j,pose in enumerate(walk):
    rig=objects if j==0 else copy_rig()
    apply(rig,pose);place(rig,j%5*w,-(j//5)*1.78)
render(pictures/'student-walk.webp')

