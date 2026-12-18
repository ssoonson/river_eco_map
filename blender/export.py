"""Export edited local meshes and camera studies. No network or browser imports."""
import bpy, base64, struct, json, sys
from pathlib import Path
root=Path(__file__).resolve().parent.parent
data={}
for name in ('egret','egretNeck','carp','carpTail','lotus','lotusBed','lotusLeaf','stone','sedge','reed'):
    ob=bpy.data.objects[name].evaluated_get(bpy.context.evaluated_depsgraph_get())
    m=ob.to_mesh()
    m.calc_loop_triangles()
    col=m.color_attributes['Pigment'].data
    def byte(x):return max(0,min(255,round(x**(1/2.2)*255)))
    raw=bytearray()
    for v in m.vertices:
        x,y,z=v.co
        raw.extend(struct.pack('<hhhBBB',round(y*24000),round(z*24000),round(x*24000),*(byte(f) for f in col[v.index].color[:3])))
    for tri in m.loop_triangles:raw.extend(struct.pack('<HHH',*tri.vertices))
    data[name]=[len(m.vertices),base64.b64encode(raw).decode('ascii')]
    print(name,len(m.vertices),len(m.loop_triangles))
    ob.to_mesh_clear()
app="""// Generated from blender/river-assets.blend by blender/export.py
window.RiverAssets=(()=>{
  const packed=DATA;
  const cached=new Map();
  function geometry(name){
    if(cached.has(name))return cached.get(name);
    const [count,b64]=packed[name],raw=atob(b64);
    const view=new DataView(Uint8Array.from(raw,ch=>ch.charCodeAt(0)).buffer);
    const pos=new Float32Array(3*count),pigment=new Float32Array(3*count);
    for(let i=0;i<count;i++)for(let j=0;j<3;j++){
      pos[3*i+j]=view.getInt16(9*i+j*2,true)/24000;
      pigment[3*i+j]=(view.getUint8(9*i+6+j)/255)**2.2;
    }
    const index=new Uint16Array((raw.length-count*9)/2);
    for(let k=0;k<index.length;k++)index[k]=view.getUint16(count*9+k*2,true);
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
    geo.setAttribute('color',new THREE.BufferAttribute(pigment,3));
    geo.setIndex(new THREE.BufferAttribute(index,1));
    geo.computeVertexNormals();
    geo.name=name;
    cached.set(name,geo);
    return geo;
  }
  return {geometry};
})();
"""
(root/'js/blender-assets.js').write_text(app.replace("DATA",json.dumps(data,indent=2)),encoding='utf8')
scene=bpy.context.scene
for name in ('egret-view','lotus-view','carp-view'):
    if '--' in sys.argv and name not in sys.argv[sys.argv.index('--')+1:]:continue
    scene.camera=bpy.data.objects[name]
    scene.render.filepath=str(root/'images'/(name+'.webp'))
    bpy.ops.render.render(write_still=True)

