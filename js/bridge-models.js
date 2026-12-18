// Articulated figures for the riverside trails. Each faces its local +Z.
window.BridgeModels = (() => {
  const T = THREE;
  const ball = new T.SphereGeometry(1, 24, 16);
  const material = color => new T.MeshStandardMaterial({color, roughness:.84});
  function group(parent, x=0, y=0, z=0) {
    const g = new T.Group(); g.position.set(x,y,z); parent.add(g); return g;
  }
  function mesh(parent, shape, mat, x=0, y=0, z=0) {
    const obj = new T.Mesh(shape,mat); obj.position.set(x,y,z);
    obj.castShadow = obj.receiveShadow = true; parent.add(obj); return obj;
  }
  function oval(parent,mat,x,y,z,rx,ry,rz) {
    const obj=mesh(parent,ball,mat,x,y,z); obj.scale.set(rx,ry,rz); return obj;
  }
  function tube(parent,mat,points,radius) {
    const curve=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)));
    return mesh(parent,new T.TubeGeometry(curve,Math.max(6,points.length*3),radius,7,false),mat);
  }
  function explorer(parent){return StudentExplorer(parent);}
  function egret(parent){
    const root=group(parent),neck=group(root,0,.66,.13);
    const plumage=new T.MeshStandardMaterial({vertexColors:true,roughness:.68,side:T.DoubleSide});
    mesh(root,RiverAssets.geometry("egret"),plumage);
    mesh(neck,RiverAssets.geometry("egretNeck"),plumage);
    const eyeLevel=new T.Vector3();
    return {root,focus:()=>root.localToWorld(eyeLevel.set(0,.82,.055)),animate(t){
      const cycle=t%10.6,turn=T.MathUtils.smoothstep(cycle,2.9,3.7)-T.MathUtils.smoothstep(cycle,5.8,6.55);
      const dip=T.MathUtils.smoothstep(cycle,7.4,8.12)-T.MathUtils.smoothstep(cycle,8.5,9.65);
      neck.rotation.y=-.13+.59*turn;
      neck.rotation.x=.075+.49*dip+.009*Math.sin(2*t);
    }};
  }
  function chubs(parent,x,z,terrain){
    const root=group(parent),school=[];
    for(let i=0;i<5;i++){
      const {group:body,parts}=WorldWildlife.mount(root,"pirami",.292*(.72+i*.08),.38);
      school.push({body,tail:parts.tail});
    }
    function animate(t){
      school.forEach(({body,tail},i)=>{
        const a=t*.65+i*1.31,b=t*.38+i;
        body.position.set(x+.51*Math.sin(a)+i*.065,terrain.waterLevel(z)-.16+.024*Math.sin(b),z+.83*Math.cos(a)+.15*Math.sin(b));
        body.rotation.y=Math.atan2(.51*.65*Math.cos(a),-.83*.65*Math.sin(a)+.15*.38*Math.cos(b));
        tail.rotation.y=.51*Math.sin(t*10+i);body.rotation.z=.08*Math.cos(a);
      });
    }
    animate(0);
    return {root,animate,focus:()=>school[0].body.position};
  }
  function crayfish(parent,x,z,terrain){
    const root=group(parent);
    const {group:animal,parts,sole}=WorldWildlife.mount(root,"gaje",.44,.47);
    function animate(t){
      const a=t*.46,px=x+.18*Math.sin(a),pz=z+.16*Math.cos(a);
      animal.position.set(px,terrain.ledgeY+sole+.004,pz);
      animal.rotation.y=.48+.30*Math.sin(a);
      parts.clawL.rotation.x=-.17-.13*Math.sin(t*1.7);
      parts.clawR.rotation.x=-.17-.13*Math.sin(t*1.7+1);
    }
    animate(0);
    return {root,animate,focus:()=>animal.position};
  }
  function otter(parent,x,z,terrain){
    const root=group(parent),{group:body,parts}=WorldWildlife.mount(root,"sudal",1.16,.62);
    return {root,focus:()=>body.position,heading:()=>body.rotation.y,animate(t){
      const a=t*.42;body.position.set(x+.36*Math.sin(a),terrain.waterLevel(z)+.035+.025*Math.sin(2*a),z+.65*Math.cos(a));
      body.rotation.y=Math.atan2(.36*Math.cos(a),-.65*Math.sin(a));
      parts.tail.rotation.y=.26*Math.sin(t*3);
      parts.head.rotation.x=-.12+.11*Math.cos(t*.9);
    }};
  }
  function warbler(parent,x,z,terrain){
    const root=group(parent),perched=group(root,x,terrain.height(x,z),z);
    const straw=material("#a39655");
    tube(perched,straw,[[0,0,0],[.018,.59,-.014],[0,1.28,0],[-.045,1.60,.04]],.008);
    oval(perched,straw,-.06,1.66,.045,.035,.12,.027).rotation.z=.25;
    const {group:bird,parts,sole}=WorldWildlife.mount(perched,"gaegaebi",.319,.78);
    bird.position.y=1.28+sole;
    const point=new T.Vector3();
    return {root,focus:()=>bird.getWorldPosition(point),heading:()=>bird.rotation.y,animate(t){
      perched.rotation.z=.029*Math.sin(t*1.4);bird.rotation.y=-.74+.18*Math.sin(t*.94);
      parts.head.rotation.y=.36*Math.sin(t*1.6);parts.tail.rotation.x=.15*Math.sin(t*2.4);
    }};
  }
  function lotus(parent,x,z,terrain){
    const root=group(parent,x,terrain.waterLevel(z),z),flower=group(root,0,.39,0);
    tube(root,material("#708a4d"),[[.03,-.65,0],[.018,.06,0],[0,.39,0]],.009);
    mesh(flower,RiverAssets.geometry("lotus"),new T.MeshStandardMaterial({vertexColors:true,roughness:.49,side:T.DoubleSide}));
    const point=new T.Vector3();
    return {root,focus:()=>flower.getWorldPosition(point),animate(t){root.rotation.z=.037*Math.sin(t*.98);root.rotation.x=.018*Math.sin(t*.72);}};
  }
  function carp(parent,x,z,terrain){
    const root=group(parent),body=group(root),tail=group(body,0,0,-.225);
    const scales=new T.MeshStandardMaterial({vertexColors:true,roughness:.36,side:T.DoubleSide});
    mesh(body,RiverAssets.geometry("carp"),scales);
    mesh(tail,RiverAssets.geometry("carpTail"),scales);
    return {root,focus:()=>body.position,heading:()=>body.rotation.y,animate(t){
      const a=t*.4;body.position.set(x+.38*Math.sin(a),terrain.waterLevel(z)-.245+.025*Math.cos(a),z+.86*Math.cos(a));
      body.rotation.y=Math.atan2(.38*Math.cos(a),-.86*Math.sin(a));tail.rotation.y=.37*Math.sin(t*4.4);
    }};
  }
  return {explorer,egret,chubs,crayfish,otter,warbler,lotus,carp};
})();
