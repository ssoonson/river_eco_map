// Articulated models from blender/field-guide.blend. Blender local X maps to Three +Z.
window.WorldWildlife=(()=>{
  const T=THREE,cache=new Map();
  const swimmers=new Set(["huinbyam","cheongdung","keungoni","nutria"]);
  const sizes={
    pirami:.292,gaje:.44,sudal:1.16,gaegaebi:.319,
    beodeulchi:.15,galgyeoni:.19,mireo:.09,bungeo:.31,nuchi:.45,gangjunchi:.65,megi:.54,dongjagae:.24,
    baemjangeo:.68,bluegill:.23,bass:.46,huinbyam:.60,cheongdung:.60,keungireogi:.85,keungoni:1.40,
    waegari:.95,gamaugi:.85,mulchongsae:.17,norang:.20,galdae:1.65,eoksae:1.35,dalppuri:1.1,gomari:.55,
    gaetbeodeul:1.45,budeul:1.25,gasibak:1.15,daseulgi:.036,gangdorae:.032,haru:.022,nalodorae:.026,
    muljamjari:.083,silsamjari:.050,sogeumjaengi:.036,dorongnyong:.19,maengkkongi:.057,chamgaeguri:.093,
    hwangso:.19,redear:.25,gorani:1.03,nutria:.85
  };
  function geometry(name,count,encoded,precision=16000){
    if(cache.has(name))return cache.get(name);
    const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)),view=new DataView(bytes.buffer);
    const positions=new Float32Array(count*3),colors=new Float32Array(count*3);
    for(let j=0;j<count;j++)for(let k=0;k<3;k++){
      positions[j*3+k]=view.getInt16(j*9+k*2,true)/precision;
      colors[j*3+k]=(bytes[j*9+k+6]/255)**2.2;
    }
    const indices=new Uint16Array((bytes.length-count*9)/2);
    for(let j=0;j<indices.length;j++)indices[j]=view.getUint16(count*9+j*2,true);
    const shape=new T.BufferGeometry();
    shape.setIndex(new T.BufferAttribute(indices,1));
    shape.setAttribute("position",new T.BufferAttribute(positions,3));
    shape.setAttribute("color",new T.BufferAttribute(colors,3));
    shape.computeVertexNormals();shape.computeBoundingBox();shape.name=name;
    cache.set(name,shape);
    return shape;
  }

  // Measure before attaching to the scene so that the parent's transform cannot alter the size.
  function mount(parent,id,span=sizes[id],roughness=.64){
    const group=new T.Group(),parts={};
    group.name=id;
    const mat=new T.MeshStandardMaterial({vertexColors:true,roughness,side:T.DoubleSide});
    for(const [key,[pivot,count,encoded]] of Object.entries(FieldMeshes[id])){
      const item=new T.Mesh(geometry(id+"."+key,count,encoded),mat);
      item.name=key;item.position.fromArray(pivot);
      item.castShadow=item.receiveShadow=true;
      group.add(item);parts[key]=item;
    }
    const bounds=new T.Box3().setFromObject(group),size=bounds.getSize(new T.Vector3());
    const scale=span/Math.max(size.x,size.y,size.z);
    group.scale.setScalar(scale);parent.add(group);
    return {group,parts,sole:-bounds.min.y*scale};
  }

  // The first habitat is the discovery site in both 3D modes.
  const atSite=site=>SPECIES.filter(sp=>sp.places[0]===site);
  const trailSlots=[-3.6,5.4,-9.3,9.6,-13.6,14,-17.9,-22.2,-26.5];
  function create(parent,{id,cat}){
    const root=new T.Group();parent.add(root);
    const fish=cat==="fish",plant=cat==="plant",swim=swimmers.has(id)||fish;
    // Keep tiny animals legible at walking distance, then frame the moving body.
    const span=Math.max(sizes[id],fish?.44:cat==="bug"?.25:id==="dorongnyong"?.48:.34);
    const {group,parts,sole}=mount(root,id,span,fish?.38:cat==="frog"?.43:.72);
    const base=fish?-.105:sole-(swimmers.has(id)?.12*span:0);
    group.updateWorldMatrix(true,true);
    const center=new T.Box3().setFromObject(group).getCenter(new T.Vector3());
    group.worldToLocal(center);
    const point=new T.Vector3();
    return {root,span,focus:()=>group.localToWorld(point.copy(center)),heading:()=>group.rotation.y,animate(t){
      const pulse=Math.sin(t*1.56);
      if(parts.head)parts.head.rotation.y=(cat==="bird"?.23:.12)*pulse;
      if(parts.tail){
        if(fish)parts.tail.rotation.y=.41*Math.sin(7*t);
        else parts.tail.rotation.x=(id==="norang"?.28:.07)*Math.sin(t*3.4);
      }
      if(parts.wingL){
        const flap=.24+.47*Math.sin(t*36);
        parts.wingL.rotation.z=-flap;parts.wingR.rotation.z=flap;
      }
      group.position.y=base+(swim?.012*Math.sin(t*2):parts.wingL?.035*Math.sin(t*2):0);
      if(swim){
        const a=t*(fish?.38:.26);
        group.position.x=.40*Math.sin(a);group.position.z=.24*Math.cos(a);
        group.rotation.y=Math.atan2(.40*Math.cos(a),-.24*Math.sin(a));
      }else{
        group.rotation.y=1.05+(plant?0:.065*Math.sin(t*.82));
        group.rotation.z=plant?.033*Math.sin(t*1.1):0;
      }
    }};
  }
  function resident(scene,sp,h,stoneMap){
    const host=new T.Group();
    host.position.set(h.at[0],h.elevation,h.at[1]);scene.add(host);
    const animal=create(host,sp);
    if(h.stone){
      const radius=Math.max(.23,animal.span*.65),top=h.submerged?-.035:.13;
      const rock=new T.Mesh(new T.IcosahedronGeometry(1,2),new T.MeshStandardMaterial({map:stoneMap,color:"#a9a093",roughness:.90}));
      rock.scale.set(radius,.22,radius*.88);rock.position.y=top-.22;host.add(rock);animal.root.position.y=top;
    }
    if(h.perch){
      const branch=new T.Mesh(new T.CylinderGeometry(.017,.040,.86,9),new T.MeshStandardMaterial({color:"#776a53"}));
      branch.rotation.z=.25;branch.position.set(.10,.40,0);host.add(branch);animal.root.position.y=.81;
    }
    if(sp.id==="muljamjari"||sp.id==="silsamjari")animal.root.position.y=.43;
    animal.animate(0);return {host,animal};
  }

  // Frame the actual animated model, including the offset from its bank marker.
  function closeup(animal,sp,camera,eye,aim){
    aim.copy(animal.focus());
    const size=animal.span||({soebaengno:1.65,pirami:.42,gaje:.5,sudal:1.25,gaegaebi:.39,yeonkkot:.55,ingeo:1})[sp.id];
    const angle=animal.heading?.()||0;
    const low=sp.cat==="fish"||sp.cat==="frog"||sp.cat==="bug"||sp.id==="yeonkkot";
    const distance=size*.88/(Math.tan(T.MathUtils.degToRad(camera.fov/2))*Math.min(1,camera.aspect));
    eye.set(-.92,low?1.15:.46,.47).normalize().multiplyScalar(distance);
    eye.applyAxisAngle(up,angle).add(aim);
  }
  const up=new T.Vector3(0,1,0);
  return {mount,create,swimmers,geometry,atSite,trailSlots,resident,closeup};
})();
