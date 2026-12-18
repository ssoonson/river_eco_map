// Run from project root with node blender/steps.js to sample one complete left/right stride.
global.window=global;
global.THREE=require("../js/vendor/three.min.js");
require("../js/world-wildlife.js");
require("../js/student-mesh.js");
require("../js/student.js");
const scene=new THREE.Scene(), avatar=StudentExplorer(scene);
const n=20,dt=1.222/1.72/n;
function sample(){
  const state={};
  avatar.root.traverse(o=>{
    if(!o.isMesh)return;
    const {x,y,z}=o.position,q=o.quaternion;
    state[o.name]=[[z,x,y],[q.w,q.z,q.x,q.y],o.visible];
  });
  return state;
}
const flat=()=>0;
avatar.pose(0,flat,0);
const walk=[];
for(let j=0;j<4*n;j++){
  avatar.root.position.z+=1.222/n;
  avatar.pose(0,flat,dt);
  if(j>=3*n)walk.push(sample());
}
for(let j=0;j<80;j++)avatar.pose(1,flat,dt);
const look=sample();
require('fs').writeFileSync(__dirname+'/steps.json',JSON.stringify({walk,look},(_,v)=>typeof v==='number'?+v.toFixed(7):v));

