// Both trail cameras share the same local +Z facing rig. Distances are in world units.
window.StudentExplorer = parent => {
  const T=THREE, {clamp,damp,lerp,smoothstep}=T.MathUtils;
  const root=new T.Group(),joints={};
  root.name="Student";parent.add(root);
  const materials=new Map();
  for(const [name,[,offset,roughness,count,encoded]] of Object.entries(StudentMesh)){
    if(!materials.has(roughness))materials.set(roughness,new T.MeshStandardMaterial({
      vertexColors:true,side:T.DoubleSide,roughness
    }));
    const shape=WorldWildlife.geometry("student."+name,count,encoded,30000);
    const joint=new T.Mesh(shape,materials.get(roughness));
    joint.position.fromArray(offset);
    joint.name=name;joint.castShadow=joint.receiveShadow=true;
    joints[name]=joint;
  }
  for(const [name,[owner]] of Object.entries(StudentMesh))(joints[owner]||root).add(joints[name]);
  const {hips,chest,head,pack,optics}=joints;
  const contacts=[new T.Vector2(),new T.Vector2()];
  const legs=["L","R"].map((id,i)=>({
    side:i?-1:1, thigh:joints["thigh"+id], shin:joints["shin"+id], shoe:joints["shoe"+id],
    arm:joints["arm"+id], forearm:joints["forearm"+id], pin:null,
    start:new T.Vector3(), goal:new T.Vector3()
  }));
  const tau=Math.PI*2, turn=new T.Quaternion(), rot=new T.Euler();
  const prev=new T.Vector3();
  let phase=.265,seconds=0,motion=0,jog=0,back=0,prevYaw=0,initialized=false;
  let bag=0,velocity=0;
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
  const frac=x=>x-Math.floor(x);
  function reset(){
    initialized=false;motion=jog=back=velocity=bag=0;phase=.265;
    for(const leg of legs)leg.pin=null;
  }
  // A stance has constant ground speed. During recovery the knee leads the heel.
  function pose(watch,ground,dt){
    const yaw=root.rotation.y,c=Math.cos(yaw),s=Math.sin(yaw),p=root.position;
    const dx=p.x-prev.x,dz=p.z-prev.z;
    const moved=initialized&&dt>0&&Math.hypot(dx,dz)<.85;
    const distance=moved?Math.hypot(dx,dz):0;
    const deltaYaw=moved?wrap(yaw-prevYaw):0;
    const reverse=dx*s+dz*c<0;
    prev.copy(p);prevYaw=yaw;initialized=true;
    seconds+=dt;
    const speed=dt>0?distance/dt:0;
    const pivot=dt>0?Math.min(1,Math.abs(deltaYaw)/dt/1.8):0;
    jog=damp(jog,smoothstep(speed,2.05,3.08),12,dt);
    if(distance>.00001)back=damp(back,reverse?1:0,16,dt);
    const oldMotion=motion;
    motion=damp(motion,Math.min(1,speed/.92+.31*pivot),speed>.1?19:12,dt);
    const stride=lerp(1.222,2.04,jog)-.29*back;
    const duty=lerp(.55,.365,jog);
    phase=frac(phase+(distance>.00001?(reverse?-distance:distance)/stride:Math.min(.07,Math.abs(deltaYaw)*.37)));
    const theta=tau*phase,weight=Math.sin(theta),reach=Math.cos(theta);
    const breathe=Math.sin(seconds*2.4);
    const travel=motion*(1-.84*pivot*(speed<.1?1:0));
    hips.position.x=.023*weight*motion;
    hips.position.z=0;
    hips.rotation.set(0,-.084*reach*travel,-.027*weight*motion);
    chest.rotation.set(.019+.06*travel+.112*jog-.061*back*travel+.007*breathe,
      .193*Math.cos(theta-.12)*travel,.048*weight*motion);
    head.rotation.set(-.014-.046*travel-.075*jog+.016*Math.sin(2*theta-.42)*motion-.008*breathe,
      -.087*reach*travel+.042*(1-motion)*Math.sin(seconds*1.14),-.021*weight*motion);
    let height=lerp(.78+.0024*breathe,.735-.031*Math.cos(theta*2-.32),motion);
    for(let i=0;i<2;i++){
      const leg=legs[i],side=leg.side,u=frac(phase+i*.5);
      const down=u<duty,cycle=down?u/duty:(u-duty)/(1-duty);
      const recover=down?0:Math.sin(Math.PI*cycle);
      const offset=down?.5-cycle:smoothstep(cycle,0,1)-.5-.085*Math.sin(tau*cycle);
      const spread=.098-.014*motion+.011*recover;
      let x=side*spread,z=offset*duty*stride*travel;
      // Hold the sole in world space until toe-off, including on a curving path.
      if(down&&speed>.55&&motion>.82){
        if(!leg.pin)leg.pin=contacts[i].set(p.x+c*x+s*z,p.z-s*x+c*z).clone();
        const wx=leg.pin.x-p.x,wz=leg.pin.y-p.z;
        x=clamp(c*wx-s*wz,x-.045,x+.045);
        z=clamp(s*wx+c*wz,z-.054,z+.054);
      }else leg.pin=null;
      const wx=p.x+c*x+s*z,wz=p.z-s*x+c*z;
      contacts[i].set(wx,wz);
      const heel=ground(wx-s*.083,wz-c*.083)-p.y;
      const toe=ground(wx+s*.172,wz+c*.172)-p.y;
      const slope=clamp(-Math.atan2(toe-heel,.255),-.48,.48);
      const roll=down?-.19*(1-smoothstep(cycle,0,.24))+.45*smoothstep(cycle,.69,1):
        .45-.64*smoothstep(cycle,.19,.93)+.21*Math.sin(tau*cycle);
      const angle=slope+roll*travel;
      const lift=(.067+jog*.135)*motion*recover**1.6;
      const anchor=roll>0?.172:-.083;
      const floor=clamp(lerp(heel,toe,(anchor+.083)/.255),-.21,.25);
      leg.goal.set(x,floor+.102*Math.cos(angle)+anchor*Math.sin(angle)+lift,
        z+anchor*(1-Math.cos(angle))+.102*Math.sin(angle));
      leg.pitch=angle;
      leg.start.copy(leg.thigh.position).applyQuaternion(hips.quaternion);
      leg.start.x+=hips.position.x;
      const reach2=(leg.goal.z-leg.start.z)**2+(leg.goal.x-leg.start.x)**2;
      height=Math.min(height,leg.goal.y-leg.start.y+Math.sqrt(Math.max(.15,.683**2-reach2)));
    }
    hips.position.y=height;
    for(const leg of legs){
      // Two-link inverse kinematics; the shoe rotates independently of the shin.
      const side=leg.side,d=leg.goal.sub(leg.start);d.y-=height;
      const knee=2*Math.acos(clamp(d.length()/.684,.26,.99999));
      const swing=-Math.atan2(d.z,Math.hypot(d.x,d.y))-.5*knee;
      turn.setFromEuler(rot.set(swing,0,Math.atan2(d.x,-d.y),"ZXY"));
      leg.thigh.quaternion.copy(hips.quaternion).invert().multiply(turn);
      leg.shin.rotation.x=knee;
      turn.multiply(leg.shin.quaternion).invert();
      leg.shoe.quaternion.setFromEuler(rot.set(leg.pitch,.045*side,0,"YXZ")).premultiply(turn);
      const armSwing=side*Math.cos(theta-.21)*travel;
      leg.arm.rotation.set(lerp(.112+(.358+.24*jog)*armSwing+.2*jog,-1.72,watch),
        side*.027,side*lerp(.176,.003,watch));
      leg.forearm.rotation.set(lerp(-.233-.144*Math.max(0,-armSwing)-.78*jog,-1.485,watch),
        0,-side*lerp(.033,.482,watch));
    }
    // Damped strap response, with substeps for slower classroom devices.
    velocity+=.43*(oldMotion-motion);
    for(let left=dt;left>0;left-=.012){
      const step=Math.min(left,.012);
      velocity+=(132*(.051*Math.sin(theta*2-.33)*motion-bag)-13*velocity)*step;
      bag+=velocity*step;
    }
    pack.rotation.set(bag,.017*Math.cos(theta-.6)*motion,-.026*Math.sin(theta-.18)*motion);
    pack.position.y=.322+.007*motion*Math.cos(theta*2-.78);
    optics.visible=watch>.69;
  }
  reset();
  return {root,contacts,pose,reset};
};
