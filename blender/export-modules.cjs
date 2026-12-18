// Run with Node 20+ from the project root. No network or npm packages required.
const fs=require('node:fs'),path=require('node:path');
global.window=global;
global.THREE=require('../js/vendor/three.min.js');
for(const file of ['blender-assets','field-meshes','world-wildlife','student-mesh','student','bridge-models','data']) require('../js/'+file+'.js');

const base=path.resolve(__dirname,'../model-library'),catalog=[];
const walk=require('./steps.json').walk;
const T=THREE;
function encode(root,student){
  const gltf={asset:{version:"2.0",generator:"River Eco Map"},scene:0,scenes:[{nodes:[0]}],
    nodes:[],meshes:[],materials:[],buffers:[],bufferViews:[],accessors:[]};
  const pieces=[],names=new Map();
  let offset=0;
  function append(buf){
    const padding=(4-buf.length%4)%4;
    pieces.push(buf,Buffer.alloc(padding));offset+=buf.length+padding;
  }
  function accessor(array,n,bounds=false,target){
    const view={buffer:0,byteOffset:offset,byteLength:array.byteLength,target};
    append(Buffer.from(array.buffer,array.byteOffset,array.byteLength));
    const a={bufferView:gltf.bufferViews.push(view)-1,type:n===1?"SCALAR":"VEC"+n,
      count:array.length/n,componentType:array instanceof Uint16Array?5123:5126};
    if(bounds){
      a.min=Array(n).fill(Infinity);a.max=Array(n).fill(-Infinity);
      array.forEach((v,i)=>{a.min[i%n]=Math.min(v,a.min[i%n]);a.max[i%n]=Math.max(v,a.max[i%n]);});
    }
    return gltf.accessors.push(a)-1;
  }
  function add(obj){
    const node={name:obj.name||obj.geometry?.name||"pivot",translation:obj.position.toArray(),
      rotation:obj.quaternion.toArray(),scale:obj.scale.toArray()};
    const id=gltf.nodes.push(node)-1;
    names.set(node.name,id);
    if(obj.isMesh){
      const g=obj.geometry,m=obj.material;
      const attr={POSITION:accessor(g.attributes.position.array,3,true,34962)};
      const normals=g.attributes.normal.array.slice();
      for(let i=0;i<normals.length;i+=3)if(!Math.hypot(normals[i],normals[i+1],normals[i+2]))normals[i+1]=1;
      attr.NORMAL=accessor(normals,3,false,34962);
      if(g.attributes.color)attr.COLOR_0=accessor(g.attributes.color.array,3,false,34962);
      const material=gltf.materials.push({doubleSided:true,pbrMetallicRoughness:{
        baseColorFactor:[...m.color.toArray(),1],metallicFactor:0,roughnessFactor:m.roughness}})-1;
      const indices=accessor(g.index.array,1,false,34963);
      node.mesh=gltf.meshes.push({name:node.name,primitives:[{attributes:attr,indices,material}]})-1;
    }
    const children=obj.children.filter(o=>o.visible);
    if(children.length)node.children=children.map(add);
    return id;
  }
  add(root);
  if(student){
    const anim={name:'Walk',channels:[],samplers:[]},frames=walk.concat(walk[0]);
    const input=accessor(Float32Array.from(frames,(_,i)=>i/28),1,true);
    for(const [key,[,,visible]] of Object.entries(walk[0])){
      if(!visible)continue;
      const node=names.get(key);
      for(const path of ['translation','rotation']){
        const values=frames.flatMap(f=>{
          const [[z,x,y],[w,qz,qx,qy]]=f[key];
          return path==='translation'?[x,y,z]:[qx,qy,qz,w];
        });
        const output=accessor(new Float32Array(values),path==='rotation'?4:3);
        const sampler=anim.samplers.push({input,output,interpolation:'LINEAR'})-1;
        anim.channels.push({sampler,target:{node,path}});
      }
    }
    gltf.animations=[anim];
  }
  gltf.buffers.push({byteLength:offset});
  const json=Buffer.from(JSON.stringify(gltf)),padded=Buffer.alloc(Math.ceil(json.length/4)*4,32);
  json.copy(padded);
  const uints=(...xs)=>{const b=Buffer.alloc(xs.length*4);xs.forEach((x,i)=>b.writeUInt32LE(x,i*4));return b;};
  return Buffer.concat([uints(0x46546c67,2,28+padded.length+offset,padded.length,0x4e4f534a),padded,uints(offset,0x004e4942),...pieces]);
}
function save(root,folder,id,name,source,preview){
  const file=folder+'/'+id+'.glb';
  root.name=id;
  fs.mkdirSync(path.join(base,folder),{recursive:true});
  fs.writeFileSync(path.join(base,file),encode(root,id==='student'));
  const entry={id,name,file,source:'sources/'+source+'.blend',animations:id==='student'?['Walk']:[]};
  if(preview){
    entry.preview='previews/'+id+'.webp';
    fs.mkdirSync(path.join(base,'previews'),{recursive:true});
    fs.copyFileSync(path.resolve(__dirname,'..',preview),path.join(base,entry.preview));
  }
  catalog.push(entry);
}
const student=StudentExplorer(new T.Group()).root;
student.getObjectByName('optics').visible=false;
save(student,'student','student','학생 탐험가','student','blender/student-front.webp');
const special={soebaengno:'egret',ingeo:'carp',yeonkkot:'lotus'};
for(const sp of SPECIES){
  const root=new T.Group(),key=special[sp.id];
  if(key)BridgeModels[key](root,0,0,{waterLevel:()=>0});
  else WorldWildlife.mount(root,sp.id);
  save(root,sp.cat==='plant'?'plants':'animals',sp.id,sp.name,key?'river-assets':'field-guide',
       key?'images/'+key+'-view.webp':sp.artwork);
}
for(const [id,name] of Object.entries({lotusLeaf:'연잎',lotusBed:'연꽃 군락용',stone:'물가 돌',reed:'갈대 줄기',sedge:'사초'})){
  save(new T.Mesh(RiverAssets.geometry(id),new T.MeshStandardMaterial({vertexColors:true})),'environment',id,name,'river-assets');
}
fs.mkdirSync(path.join(base,'sources'),{recursive:true});
for(const f of ['field-guide','river-assets','student'])fs.copyFileSync(path.join(__dirname,f+'.blend'),path.join(base,'sources',f+'.blend'));
fs.writeFileSync(path.join(base,'catalog.json'),JSON.stringify(catalog,null,2)+'\n');
fs.writeFileSync(path.join(base,'index.html'),`<!doctype html><html lang="ko"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>물길 탐험 모델 모음</title>
<style>body{max-width:1100px;margin:24px auto;padding:12px;color:#163933;font:16px/1.6 system-ui;background:#f7f8ef}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px}a{color:#14634c}main a{border-radius:16px;padding:12px;background:white;text-align:center;text-decoration:none}a:hover{text-decoration:underline}img{width:100%;height:135px;object-fit:contain}small{display:block;color:#526b66}</style>
<h1>물길 탐험 모델 모음</h1><p>그림을 누르면 GLB 파일을 저장할 수 있어요. 학생 모델에는 걷기 동작이 들어 있습니다.</p>
<p>Blender 원본 · <a href="sources/student.blend">학생</a> · <a href="sources/field-guide.blend">생물 44종</a> · <a href="sources/river-assets.blend">쇠백로, 잉어, 연꽃과 주변 환경</a></p>
<main>${catalog.map(e=>'<a download href="'+e.file+'">'+(e.preview?'<img src="'+e.preview+'" alt="">':'')+'<strong>'+e.name+'</strong><small>'+e.id+'.glb</small></a>').join('')}</main></html>`);
const guide=fs.readFileSync(path.join(__dirname,'../MODELS.md'),'utf8').split('## GitHub 앱 소스')[0];
fs.writeFileSync(path.join(base,'README.md'),guide);
console.log(catalog.length+' models exported.');

