// Connected walkable observation sites share one renderer, explorer and set of controls.
(() => {
  const T=THREE, {$,openSpecies}=App, land=BridgeLand, stage=$("#bridgeStage");
  const exitPanel=() => !$("#tab-bridge3d").classList.contains("active");
  const person={x:-3.8,z:8.3,yaw:-.23,pitch:0};
  const sites={
    bridge:{name:"화명교",species:"soebaengno",far:"바위 위의 하얀 새를 찾아봐요.",walk:"새에게 걸어가기",guide:"물가의 바위로 걸어가요.",near:"쇠백로가 보이나요?",watch:"쇠백로의 긴 목과 부리를 살펴봐요."},
    midstream:{name:"대천천 산책길",species:"pirami",far:"얕은 물에서 헤엄치는 피라미 떼를 찾아봐요.",walk:"여울로 걸어가기",guide:"물고기가 모인 여울로 걸어가요.",near:"은빛 물고기가 보이나요?",watch:"피라미가 꼬리를 흔드는 모습을 살펴봐요."},
    valley:{name:"금정산 계곡",species:"gaje",far:"계곡의 넓적한 돌 위에서 가재를 찾아봐요.",walk:"계곡 돌로 걸어가기",guide:"가재가 사는 얕은 물가로 걸어가요.",near:"돌 위의 집게발이 보이나요?",watch:"가재의 더듬이와 집게발을 살펴봐요."},
    mouth:{name:"두 물길 합류점",species:"sudal",far:"두 물길이 만나는 곳에 동그란 귀가 보여요.",walk:"수달에게 걸어가기",guide:"두 물길이 만나는 물가로 걸어가요.",near:"수면 위로 얼굴이 보이나요?",watch:"수달이 긴 꼬리를 저으며 헤엄쳐요."},
    reeds:{name:"갈대숲",species:"gaegaebi",far:"갈대 줄기에 앉은 작은 새를 찾아봐요.",walk:"갈대 곁으로 걷기",guide:"작은 새가 앉은 갈대로 걸어가요.",near:"갈대 사이에 부리가 보이나요?",watch:"개개비가 갈대를 잡고 몸을 흔들어요."},
    wetland:{name:"연못과 습지",species:"yeonkkot",far:"둥근 잎 사이에서 분홍 꽃잎을 찾아봐요.",walk:"연꽃에게 걸어가기",guide:"꽃이 핀 연못 가장자리로 걸어가요.",near:"연잎 위로 솟은 꽃이 보이나요?",watch:"연꽃의 분홍 꽃잎 안에 노란 꽃술이 있어요."},
    nakdong:{name:"낙동강 강가",species:"ingeo",far:"넓은 강가에서 커다란 물고기를 찾아봐요.",walk:"잉어에게 걸어가기",guide:"잉어가 노니는 물가로 걸어가요.",near:"물속에서 비늘이 반짝이나요?",watch:"잉어의 입가에 난 수염을 찾아봐요."}
  };
  const route=Array.from($("#riverSite").options,o=>o.value);
  const north=-29,south=20;
  const neighbor=dir=>route[(route.indexOf(site)+dir+route.length)%route.length];
  const sceneCache=new Map();
  const dissolve=$("#trailDissolve");
  let arrival=null,blendOnFrame=false;
  let site=$("#riverSite").value,loaded=null,request=0,anchor;
  const keys=new Set(), stick={x:0,y:0};
  const ray=new T.Raycaster(), cursor=new T.Vector2();
  const aim=new T.Vector3(), eye=new T.Vector3(), focus=new T.Vector3();
  let renderer,world,camera,terrain,explorer,subject,ready=false;
  let frameId=0,previous=0,elapsed=0,auto=null,drag=null,first=false;
  let slowFrames=0;
  let observeStart=null, watching=0, lastUI="", stickPointer=null;
  const observe=$("#bridgeObserve"),hint=$("#bridgeHint"),pad=$("#bridgePad"),knob=pad.querySelector(".knob");
  const picker=$("#trailSpecies");
  let residents=[],selected;
  function choose(item){
    selected=item;subject=item.animal;anchor=item.anchor;picker.value=item.sp.id;lastUI="";
  }
  function refreshPicker(){
    picker.replaceChildren(...residents.map(({sp})=>new Option((App.met.has(sp.id)?"✓ ":"")+sp.name,sp.id)));
    if(selected)picker.value=selected.sp.id;
  }
  picker.onchange=()=>{
    if(!ready||observeStart!==null)return;
    const target=residents.find(item=>item.sp.id===picker.value);
    if(!target)return;
    stopInput();choose(target);
    if(near())observeSubject();else approach();
  };
  document.addEventListener("found-changed",refreshPicker);
  const near=()=>Math.hypot(person.x-anchor.x,person.z-anchor.z)<=3.45;
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
  const mapCanvas=$("#bridgeMap"), mapCtx=mapCanvas.getContext("2d");
  let mapBase;
  function buildMap(){
    mapBase=document.createElement("canvas");mapBase.width=160;mapBase.height=128;
    const c=mapBase.getContext("2d");c.fillStyle="#86b875";c.fillRect(0,0,160,128);
    const line=(f,color,width)=>{
      c.beginPath();
      for(let i=0;i<=128;i+=2){const z=(i-76)/2.4;const x=59+f(z)*3.65;if(!i)c.moveTo(x,i);else c.lineTo(x,i);}
      c.lineWidth=width;c.strokeStyle=color;c.stroke();
    };
    c.beginPath();
    for(let y=0;y<=128;y+=2)c.lineTo(59+terrain.shore((y-76)/2.4)*3.65,y);
    for(let y=128;y>=0;y-=2)c.lineTo(59+terrain.farBank((y-76)/2.4)*3.65,y);
    c.closePath();c.fillStyle="#80c6cf";c.fill();
    line(terrain.pathX,"#e3cc97",10);
    if(site==="bridge"){c.fillStyle="#bbc4bf";c.fillRect(0,18,160,10);c.fillStyle="#788e81";c.fillRect(0,18,160,1);}
    for(let i=0;i<74;i++){
      const x=(i*47)%160,y=(i*73)%128,z=(y-76)/2.4,wx=(x-59)/3.65;
      if((wx>terrain.pathX(z)-3&&wx<terrain.farBank(z)+1)||(site==="bridge"&&Math.abs(y-23)<8))continue;
      c.fillStyle=site==="valley"&&i%3===0?"#9da69b":i%2?"#508457":"#679957";c.beginPath();c.arc(x,y,3+i%3,0,7);c.fill();
    }
  }
  function drawMap(){
    const c=mapCtx;c.drawImage(mapBase,0,0);
    for(const item of residents){
      const active=item===selected;
      c.fillStyle=active?"#ffb329":App.met.has(item.sp.id)?"#38815b":"#fff9ce";
      c.strokeStyle=active?"#773816":"#4c735b";c.lineWidth=1.5;c.beginPath();
      c.arc(59+item.anchor.x*3.65,76+item.anchor.z*2.4,active?4.6:3,0,7);c.fill();c.stroke();
    }
    c.save();c.translate(59+person.x*3.65,76+person.z*2.4);c.rotate(-person.yaw);c.beginPath();c.moveTo(0,-8);c.lineTo(5,5);c.lineTo(0,2);c.lineTo(-5,5);c.closePath();c.fillStyle="#28583b";c.strokeStyle="#fff";c.lineWidth=2;c.fill();c.stroke();c.restore();
  }
  function setUI(){
    const state=observeStart!==null?"watch":auto?.exit?"journey":near()?"near":auto?.guide?"approach":"far";
    if(lastUI===state)return;lastUI=state;
    const {sp}=selected;
    const location=selected.main?sites[site]:{
      far:sp.name+" 관찰 지점은 지도의 주황색 점이에요.",walk:"관찰 지점까지 걷기",
      guide:sp.name+" 관찰 지점까지 걸어가요.",near:sp.name+" 가까이에 왔어요.",watch:sp.short
    };
    picker.disabled=state==="watch";
    const copy={journey:[auto?.exit?sites[neighbor(auto.exit)].name+"로 이어지는 길을 따라가요.":"","멈추기"],far:[location.far,location.walk],approach:[location.guide,"멈추기"],near:[location.near,"🔍 살펴보기"],watch:[location.watch,"관찰 중…"]};
    hint.textContent=copy[state][0];observe.textContent=copy[state][1];observe.disabled=state==="watch";
  }
  function clearStick(){
    stick.x=stick.y=0;stickPointer=null;knob.style.transform="";
  }
  function stopInput(){keys.clear();clearStick();drag=null;auto=null;}
  function observeSubject(){
    if(!near()||observeStart!==null||$("#speciesDialog").open)return;
    stopInput();observeStart=performance.now();person.pitch=0;person.yaw=Math.atan2(person.x-anchor.x,person.z-anchor.z);setUI();
  }
  function approach(){
    const destination={x:terrain.shore(anchor.z)-.68,z:anchor.z+.35,guide:true};
    if(site==="bridge"&&person.z<-20&&anchor.z>-19){
      walkTo({x:-.62,z:-25.2,guide:true,next:{x:-.62,z:-18.7,guide:true,next:destination}});
    }else walkTo(destination);
  }
  function walkTo(destination){
    auto=destination;
    if(!canStep(person.x,person.z,destination)){
      // Walk along the same side of a pier until clear before turning toward the bank.
      const obstacleZ=site==="bridge"?-22:-6;
      const half=site==="bridge"?3.1:1.95;
      const outside=person.z<obstacleZ?-half:half;
      const staging={x:person.x,z:obstacleZ+outside,guide:destination.guide,exit:destination.exit};
      const bank={x:terrain.shore(staging.z)-.85,z:staging.z,guide:destination.guide,exit:destination.exit,next:destination};
      staging.next=bank;
      auto=canStep(person.x,person.z,bank)?bank:staging;
    }
    setUI();
  }
  function followTrail(dir){
    if(!ready||observeStart!==null||$("#speciesDialog").open)return;
    lastUI="";
    const z=dir>0?north:south;
    // Approach the bridge through the open strip on the river side of its pier.
    const target={x:terrain.shore(z)-.82,z,exit:dir};
    if(site==="bridge"&&Math.min(z,person.z)<-24&&Math.max(z,person.z)>-20){
      const entry=z<person.z?-18.7:-25.2,exit=z<person.z?-25.2:-18.7;
      walkTo({x:-.62,z:entry,exit:dir,next:{x:-.62,z:exit,exit:dir,next:target}});
    }else walkTo(target);
  }
  $("#walkPrev").onclick=()=>followTrail(-1);
  $("#walkNext").onclick=()=>followTrail(1);
  function insidePath(x,z){
    const nz=T.MathUtils.clamp(z,north,south);
    return {x:T.MathUtils.clamp(x,terrain.pathX(nz)-2.25,terrain.shore(nz)-.25),z:nz};
  }
  function canStep(x,z,next){
    const from={x,z,y:terrain.height(x,z)},to={...next,y:terrain.height(next.x,next.z)};
    return land.clearance(terrain.solids,from,to,.32,1.80)===1;
  }
  function move(dt){
    let forward=(keys.has("ArrowUp")||keys.has("w")?1:0)-(keys.has("ArrowDown")||keys.has("s")?1:0)-stick.y;
    const turn=(keys.has("ArrowLeft")||keys.has("a")?1:0)-(keys.has("ArrowRight")||keys.has("d")?1:0)-stick.x;
    if(forward||turn)auto=null;
    person.yaw=wrap(person.yaw+turn*dt*1.85);
    let stride=T.MathUtils.clamp(forward,-1,1)*dt*(forward<0?1.04:1.72);
    if(auto){
      const dx=auto.x-person.x,dz=auto.z-person.z,dist=Math.hypot(dx,dz);
      if(dist<.24){
        if(auto.guide&&!auto.next){
          person.yaw=Math.atan2(person.x-anchor.x,person.z-anchor.z);person.pitch=-.21;
        }
        auto=auto.next||null;stride=0;
      }
      else{
        const diff=wrap(Math.atan2(-dx,-dz)-person.yaw);
        person.yaw+=T.MathUtils.clamp(diff,-3.5*dt,3.5*dt);
        stride=Math.min(dt*1.72,dist)*Math.max(0,Math.cos(diff));
      }
    }
    const oldZ=person.z;
    let next=insidePath(person.x-Math.sin(person.yaw)*stride,person.z-Math.cos(person.yaw)*stride);
    if(!canStep(person.x,person.z,next)){
      const alongX=insidePath(next.x,person.z),alongZ=insidePath(person.x,next.z);
      if(Math.abs(next.x-person.x)>.0001&&canStep(person.x,person.z,alongX))next=alongX;
      else if(canStep(person.x,person.z,alongZ))next=alongZ;
      else next={x:person.x,z:person.z};
    }
    const travel=Math.hypot(next.x-person.x,next.z-person.z);
    if(auto&&Math.abs(stride)>.005&&travel<.0001)auto=null;
    person.x=next.x;person.z=next.z;
    if(!auto&&travel>0){
      const nearest=residents.reduce((best,r)=>Math.abs(r.anchor.z-person.z)<Math.abs(best.anchor.z-person.z)?r:best,selected);
      if(nearest!==selected&&Math.abs(nearest.anchor.z-person.z)<1.85)choose(nearest);
    }
    const dir=next.z<oldZ&&next.z<=north+.28?1:next.z>oldZ&&next.z>=south-.28?-1:0;
    if(dir){
      if(!matchMedia("(prefers-reduced-motion: reduce)").matches){
        const source=renderer.domElement;
        dissolve.width=source.width;dissolve.height=source.height;
        renderer.render(world,camera);
        dissolve.getContext("2d").drawImage(source,0,0);
        dissolve.style.opacity="1";blendOnFrame=true;
      }
      arrival={dir,offset:person.x-terrain.pathX(person.z)};
      site=neighbor(dir);$("#riverSite").value=site;start();
    }else if((next.z<north+6&&next.z<oldZ)||(next.z>south-6&&next.z>oldZ)){
      const id=neighbor(next.z<oldZ?1:-1);
      if(!sceneCache.has(id))getSite(id).catch(()=>{});
    }
  }
  function updateCamera(dt,snap=false){
    const narrow=camera.aspect<.95;
    const dx=-Math.sin(person.yaw),dz=-Math.cos(person.yaw),rx=-dz,rz=dx;
    const y=terrain.height(person.x,person.z),side=narrow?.36:.80,dist=narrow?4.1:3.53;
    if(first){
      eye.set(person.x+.07*dx,y+1.45,person.z+.07*dz);
      aim.set(eye.x+dx*6,eye.y+person.pitch*5-.1,eye.z+dz*6);
    }else{
      eye.set(person.x-dx*dist+rx*side,y+1.85-person.pitch*1.7,person.z-dz*dist+rz*side);
      aim.set(person.x+dx*4.3+rx*side,y+.88+person.pitch*3.3,person.z+dz*4.3+rz*side);
    }
    eye.y=Math.max(eye.y,terrain.height(eye.x,eye.z)+.36);
    const closeup=observeStart!==null&&(site!=="bridge"||!selected.main||performance.now()-observeStart>650);
    if(closeup&&!selected.main){
      WorldWildlife.closeup(subject,selected.sp,camera,eye,aim);
    }else if(closeup){
      const point=subject.focus();
      aim.copy(point);aim.y+=site==="valley"?.055:site==="reeds"?.085:.004;
      eye.copy(aim);
      const offset={bridge:[-.28,.28,2.16],valley:[-.27,.38,.49],reeds:[-.33,.13,.19],wetland:[-.37,.34,.44],mouth:[-1.02,.48,.70],nakdong:[-.87,.56,.45]};
      const view=offset[site]||[-.48,.42,.48];
      const angle=subject.heading?.()||0;
      eye.x+=view[0]*Math.cos(angle)+view[2]*Math.sin(angle);
      eye.y+=view[1];
      eye.z+=view[2]*Math.cos(angle)-view[0]*Math.sin(angle);
    }
    terrain.waterOpacity.value=closeup?.23:1;
    if(snap){camera.position.copy(eye);focus.copy(aim);}
    else{const k=1-Math.exp(-10*dt);camera.position.lerp(eye,k);focus.lerp(aim,k);}
    const head=new T.Vector3(person.x,y+1.50,person.z);
    const fraction=land.clearance(terrain.solids,head,camera.position,.17,.2);
    if(fraction<1)camera.position.lerpVectors(head,camera.position,Math.max(0,fraction-.025));
    camera.lookAt(focus);explorer.root.visible=!first&&!closeup;
  }
  function resize(){
    if(!renderer||!stage.clientWidth||exitPanel())return;
    const w=stage.clientWidth,h=stage.clientHeight;renderer.setSize(w,h,false);
    camera.aspect=w/h;camera.fov=w<h?65:50;camera.updateProjectionMatrix();
  }
  function frame(now){
    frameId=0;if(exitPanel()||document.hidden||!ready)return;
    const interval=previous?(now-previous)/1000:0;
    slowFrames=interval>.05?slowFrames+1:Math.max(0,slowFrames-1);
    if(slowFrames>=12&&renderer.getPixelRatio()>.72){
      renderer.setPixelRatio(Math.max(.72,renderer.getPixelRatio()*.82));resize();slowFrames=0;
    }
    const dt=Math.min(.12,interval);previous=now;elapsed+=dt;
    const dialog=$("#speciesDialog").open;
    if(!dialog&&observeStart===null){move(dt);if(!ready)return;}
    watching=T.MathUtils.damp(watching,observeStart!==null?1:0,7,dt);
    explorer.root.position.set(person.x,terrain.height(person.x,person.z),person.z);explorer.root.rotation.y=person.yaw+Math.PI;
    explorer.pose(watching,terrain.height,dt);
    for(const item of residents){
      item.animal.animate(elapsed);
      item.ring.visible=observeStart===null;
      item.ring.material.color.set(item===selected?"#ffbe32":App.met.has(item.sp.id)?"#89eab2":"#fff3ae");
    }
    terrain.update(elapsed,explorer.contacts);
    updateCamera(dt,!camera.userData.placed);camera.userData.placed=true;
    setUI();drawMap();renderer.render(world,camera);
    if(blendOnFrame){
      blendOnFrame=false;dissolve.style.opacity="0";
      dissolve.animate([{opacity:1},{opacity:0}],{duration:420,easing:"ease-out"});
    }
    if(observeStart!==null&&watching>.9&&now-observeStart>(site==="bridge"?2950:2400)){
      observeStart=null;openSpecies(selected.sp.id,{discover:true});setUI();
    }
    if(!$("#speciesDialog").open)frameId=requestAnimationFrame(frame);
  }
  function pause(){
    cancelAnimationFrame(frameId);frameId=0;previous=0;observeStart=null;watching=0;lastUI="";stopInput();
  }
  function onInput(){
    const canvas=renderer.domElement;
    const locked=()=>exitPanel()||!ready||observeStart!==null||$("#speciesDialog").open;
    observe.onclick=()=>{
      if(locked())return;
      if(auto?.exit){auto=null;setUI();}else if(near())observeSubject();else if(auto?.guide){auto=null;setUI();}else approach();
    };
    $("#bridgeView").onclick=()=>{
      if(locked())return;first=!first;
      $("#bridgeView").textContent=first?"3인칭으로 보기":"1인칭으로 보기";updateCamera(0,true);
    };
    const motionKeys=["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","w","s","a","d"];
    window.addEventListener("keydown",e=>{
      if(locked()||e.target.closest?.("select,option")||e.altKey||e.ctrlKey||e.metaKey)return;
      const key=e.key.length===1?e.key.toLowerCase():e.key;
      if(motionKeys.includes(key)){e.preventDefault();keys.add(key);}
      else if((key==="Enter"||key===" ")&&!e.repeat&&!e.target.closest("button")){e.preventDefault();observeSubject();}
      else if(key==="v"&&!e.repeat)$("#bridgeView").click();
    });
    window.addEventListener("keyup",e=>keys.delete(e.key.length===1?e.key.toLowerCase():e.key));
    window.addEventListener("blur",stopInput);
    canvas.addEventListener("pointerdown",e=>{
      if(locked()||drag)return;canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,moved:false};
    });
    canvas.addEventListener("pointermove",e=>{
      if(!drag||drag.id!==e.pointerId)return;
      if(Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>5)drag.moved=true;
      if(drag.moved){auto=null;person.yaw-=.005*(e.clientX-drag.x);person.pitch=T.MathUtils.clamp(person.pitch-(e.clientY-drag.y)*.003,-.32,.36);}
      drag.x=e.clientX;drag.y=e.clientY;
    });
    canvas.addEventListener("pointerup",e=>{
      if(!drag||drag.id!==e.pointerId)return;const tap=!drag.moved;drag=null;if(!tap||locked())return;
      const b=canvas.getBoundingClientRect();cursor.set((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2);
      ray.setFromCamera(cursor,camera);
      const hit=ray.intersectObjects([terrain.ground,...terrain.solidMeshes],false)[0];
      let target=null,distance=hit?.distance??Infinity;
      for(const item of residents){
        const part=ray.intersectObjects([item.animal.root,item.ring],true)[0];
        if(part&&part.distance<distance){target=item;distance=part.distance;}
      }
      if(target){stopInput();choose(target);if(near())observeSubject();else approach();return;}
      if(hit?.object===terrain.ground)auto=insidePath(hit.point.x,hit.point.z);
    });
    canvas.addEventListener("lostpointercapture",()=>{drag=null;});
    const adjust=e=>{
      if(e.pointerId!==stickPointer)return;
      const b=pad.getBoundingClientRect();let x=(e.clientX-b.left)/b.width*2-1,y=(e.clientY-b.top)/b.height*2-1;
      const l=Math.max(1,Math.hypot(x,y));x/=l;y/=l;
      stick.x=Math.abs(x)>.13?x:0;stick.y=Math.abs(y)>.13?y:0;
      knob.style.transform="translate("+x*b.width*.26+"px,"+y*b.height*.26+"px)";
    };
    pad.addEventListener("pointerdown",e=>{if(locked())return;e.preventDefault();pad.setPointerCapture(e.pointerId);stickPointer=e.pointerId;auto=null;adjust(e);});
    pad.addEventListener("pointermove",adjust);
    for(const ev of ["pointerup","pointercancel","lostpointercapture"])pad.addEventListener(ev,e=>{if(e.pointerId===stickPointer)clearStick();});
  }
  function init(){
    renderer=new T.WebGLRenderer({antialias:true,powerPreference:"high-performance"});
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=T.SRGBColorSpace;
    renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.98;
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
    camera=new T.PerspectiveCamera(50,1,.035,200);
    const canvas=renderer.domElement;canvas.className="view3d";canvas.tabIndex=0;
    stage.prepend(canvas);onInput();new ResizeObserver(resize).observe(stage);
  }
  async function createSite(id){
    const scene=new T.Scene(),ground=await land.build(scene,renderer,id);
    const {x,z}=ground.anchor;
    let animal;
    if(id==="bridge"){
      animal=BridgeModels.egret(scene);animal.root.position.set(x,.50,z);animal.root.rotation.y=-.96;
    }else{
      const make={midstream:BridgeModels.chubs,valley:BridgeModels.crayfish,mouth:BridgeModels.otter,reeds:BridgeModels.warbler,wetland:BridgeModels.lotus,nakdong:BridgeModels.carp};
      animal=make[id](scene,x,z,ground);
    }
    const list=WorldWildlife.atSite(id),main=sites[id].species;
    const items=[{sp:App.byId[main],animal,anchor:ground.anchor,main:true}];
    list.filter(sp=>sp.id!==main).forEach((sp,i)=>{
      const z=WorldWildlife.trailSlots[i],edge=ground.shore(z);
      const swimming=sp.cat==="fish"||WorldWildlife.swimmers.has(sp.id);
      const stone=["daseulgi","gangdorae","haru","nalodorae","dorongnyong","norang","waegari","gamaugi","redear"].includes(sp.id);
      const wet=swimming||sp.id==="sogeumjaengi"||stone&&sp.cat==="bug";
      const x=edge+(swimming?1.62:wet?.91:-.08);
      const habitat={at:[x,z],elevation:wet?ground.waterLevel(z):ground.height(x,z),stone,
        submerged:stone&&wet,perch:sp.id==="mulchongsae"};
      const {animal}=WorldWildlife.resident(scene,sp,habitat,ground.stoneMap);
      items.push({sp,animal,anchor:{x,z}});
    });
    const ringShape=new T.RingGeometry(.29,.34,40);
    for(const item of items){
      const {x,z}=item.anchor;
      const ring=new T.Mesh(ringShape,new T.MeshBasicMaterial({side:T.DoubleSide}));
      ring.position.set(x,Math.max(ground.waterLevel(z),ground.height(x,z))+.09,z);
      ring.rotation.x=-Math.PI/2;scene.add(ring);item.ring=ring;
    }
    return {scene,ground,items};
  }
  function getSite(id){
    if(!sceneCache.has(id)){
      const pending=createSite(id).catch(err=>{if(sceneCache.get(id)===pending)sceneCache.delete(id);throw err;});
      sceneCache.set(id,pending);
    }
    return sceneCache.get(id);
  }
  function keepNeighbors(){
    const keep=new Set([site,neighbor(-1),neighbor(1)]);
    for(const [id,pending] of sceneCache){
      if(keep.has(id))continue;
      sceneCache.delete(id);
      pending.then(({scene})=>{
        const geometry=new Set(),materials=new Set();
        scene.traverse(obj=>{
          if(obj.geometry)geometry.add(obj.geometry);
          if(obj.material)materials.add(obj.material);
          if(obj.isInstancedMesh)obj.dispose();
          if(obj.shadow)obj.shadow.dispose();
        });
        geometry.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
      }).catch(()=>{});
    }
  }
  async function start(){
    if(exitPanel()||document.hidden)return;
    const id=site,token=++request,loading=$("#bridgeLoad");
    try{
      if(!renderer)init();
      if(loaded!==id||!ready){
        if(arrival){
          cancelAnimationFrame(frameId);frameId=0;auto=null;drag=null;
          loading.hidden=true;
        }else{pause();loading.hidden=false;}
        ready=false;observe.disabled=picker.disabled=true;
        loading.textContent=sites[id].name+" 풍경을 준비하고 있어요…";
        const data=await getSite(id);
        if(token!==request||exitPanel()||document.hidden)return;
        world=data.scene;terrain=data.ground;residents=data.items;choose(residents[0]);refreshPicker();
        if(!explorer)explorer=BridgeModels.explorer(world);
        else world.add(explorer.root);
        const spawnZ=id==="bridge"?11.1:id==="midstream"?7.6:6.8;
        if(!arrival)explorer.reset();
        if(arrival){
          const z=arrival.dir>0?south-1:north+1;
          Object.assign(person,insidePath(terrain.pathX(z)+arrival.offset,z));
          arrival=null;
        }else Object.assign(person,{x:terrain.pathX(spawnZ),z:spawnZ,yaw:id==="bridge"?-.32:-.48,pitch:0});
        camera.userData.placed=false;elapsed=0;lastUI="";loaded=id;ready=true;buildMap();setUI();
        $("#riverSiteName").textContent=sites[id].name;
        renderer.domElement.setAttribute("aria-label",sites[id].name+" 산책길. 방향키로 걷고 화면을 끌어 둘러보세요.");
        $("#walkPrev").textContent="← "+sites[neighbor(-1)].name;
        $("#walkNext").textContent=sites[neighbor(1)].name+" →";
        loading.hidden=true;keepNeighbors();
      }
      if(!frameId){resize();previous=0;frameId=requestAnimationFrame(frame);}
    }catch(err){
      if(token!==request)return;
      console.error(err);arrival=null;blendOnFrame=false;dissolve.style.opacity="0";ready=false;loading.hidden=false;
      loading.textContent="3D 장면을 열지 못했어요. 그림 탐험으로 돌아간 뒤 다시 열어 주세요.";
    }
  }
  $("#riverSite").onchange=e=>{arrival=null;blendOnFrame=false;dissolve.style.opacity="0";site=e.target.value;start();renderer?.domElement.focus({preventScroll:true});};
  document.addEventListener("tab-shown",e=>{if(e.detail==="bridge3d")start();else pause();});
  $("#speciesDialog").addEventListener("close",()=>{if(!exitPanel())start();});
  document.addEventListener("visibilitychange",()=>{if(document.hidden)pause();else start();});
  start();
})();
