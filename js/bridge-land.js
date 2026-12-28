window.BridgeLand = (() => {
  const T = THREE;
  const perch={x:1.53,z:1};
  let textureSet;
  function loadTextures(renderer){
    if(!textureSet)textureSet=Promise.all(Object.entries(BridgeArt).map(async ([key,src])=>{
      const tex=await new T.TextureLoader().loadAsync(src);
      tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
      if(["dirt","grass","pebbles","stone"].includes(key))tex.wrapS=tex.wrapT=T.MirroredRepeatWrapping;
      return [key,tex];
    })).then(Object.fromEntries).catch(err=>{textureSet=null;throw err;});
    return textureSet;
  }
  async function build(scene,renderer,site="bridge") {
    const bridge=site==="bridge",valley=site==="valley",stream=site==="midstream";
    const mouth=site==="mouth",reeds=site==="reeds",pond=site==="wetland",river=site==="nakdong";
    const widths={bridge:24,midstream:10.8,valley:7.5,mouth:37,reeds:15,wetland:13,nakdong:49};
    const shore=z=>bridge?.6+.7*Math.sin(z*.12)+.32*Math.sin(z*.41)
      +1.65*Math.exp(-((z-9)**2)/12)-.86*Math.exp(-((z-3)**2)/7)+.42*Math.sin(z*.69)*Math.exp(-((z-7)**2)/64):
      (valley?1.05:pond?1.7:.8)*Math.sin(z*(valley?.19:.14))+.33*Math.sin(z*.43);
    const farBank=z=>pond?shore(z)+3.6+12*Math.exp(-((z+2)**2)/210)+5*Math.exp(-((z-27)**2)/115):
      widths[site]+1.5*Math.sin(z*.14);
    // Across the confluence a low tongue of land divides the tributary from the larger river.
    const island=(x,z)=>Math.max(0,1-((x-13+.13*z)/4.6)**2-((z+18)/24)**2);
    const pathX=z=>shore(z)-(valley?2.65:3.65)+.45*Math.sin(z*.18)
      -(bridge?1.35*Math.exp(-((z-9)**2)/20):0);
    const waterLevel=z=>valley?.06+.034*(22-z):.06;
    function height(x,z){
      const bank=Math.min(x-shore(z),farBank(z)-x);
      const rough=.07*Math.sin(.67*x+.47*z)+.035*Math.cos(1.12*z-.5*x);
      const base=waterLevel(z)+.14;
      if(bridge&&bank>=0){
        const shelf=.34*Math.exp(-((z-2)**2)/90)*Math.exp(-((bank-1.9)**2)/2.9);
        return base-Math.min(1.72,.50*bank)+rough+shelf;
      }
      if(bank>=0)return base-Math.min(bridge||river?1.72:valley?.72:.88,.57*bank)+rough+(mouth?1.65*island(x,z):0);
      const abutment=bridge?(1-T.MathUtils.smoothstep(Math.abs(z+22),1,8))*
        Math.max(1-T.MathUtils.smoothstep(x,-18,-8),T.MathUtils.smoothstep(x,25,35)):0;
      const rise=valley?Math.min(7,-bank*.32+Math.max(0,-bank-5)*.3):Math.min(1.65,-bank*.19);
      return base+rise+rough+abutment*2.18;
    }
    const textures=await loadTextures(renderer);
    const time={value:0}, rnd=T.MathUtils.seededRandom; rnd({bridge:812,valley:1831,midstream:1329,mouth:8541,reeds:321,wetland:6521,nakdong:429}[site]);
    const feet=[new T.Vector2(200,200),new T.Vector2(200,200)];
    const rough=(color,map)=>new T.MeshStandardMaterial({color,map:map||null,roughness:.94});
    function add(shape,mat,x=0,y=0,z=0){
      const m=new T.Mesh(shape,mat);m.position.set(x,y,z);m.receiveShadow=true;scene.add(m);return m;
    }
    function instances(geom,mat,items,shadow=false){
      const mesh=new T.InstancedMesh(geom,mat,items.length),obj=new T.Object3D();
      items.forEach(([x,y,z,w,h,d,rx,ry,rz],i)=>{
        obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(rx||0,ry||0,rz||0);
        obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix);
      });
      mesh.castShadow=shadow;mesh.receiveShadow=true;scene.add(mesh);return mesh;
    }
    scene.background=new T.Color("#a8d7eb");scene.fog=new T.FogExp2("#bbd7d4",.009);
    const sky=textures.sky;
    RiverScenery.skyDome(scene,sky,108);
    scene.add(new T.HemisphereLight("#dcedfb","#a59c75",1.6));
    const sun=new T.DirectionalLight("#fff0d3",2.45);sun.position.set(-17,26,13);sun.target.position.set(-2,0,-1);
    sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-22,right:22,top:24,bottom:-20,near:1,far:75});sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.bias=-.00045;sun.shadow.normalBias=.033;scene.add(sun,sun.target);

    const terrain=new T.PlaneGeometry(130,152,180,196);terrain.rotateX(-Math.PI/2);
    const pos=terrain.attributes.position, blends=[];
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),z=pos.getZ(i);
      pos.setY(i,height(x,z));
      const jitter=.16*Math.sin(z*1.8+x)+.19*Math.sin(z*.74);
      const dirt=1-T.MathUtils.smoothstep(Math.abs(x-pathX(z))+jitter,1.35,2.55);
      const stones=T.MathUtils.smoothstep(x-shore(z)+jitter,-.75,.58)*(1-T.MathUtils.smoothstep(x,farBank(z)-1,farBank(z)+2));
      blends.push(dirt,stones,pos.getY(i)-waterLevel(z));
    }
    terrain.setAttribute("groundMix",new T.Float32BufferAttribute(blends,3));terrain.computeVertexNormals();
    const soil=rough("#ffffff");
    soil.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{dirtMap:{value:textures.dirt},grassMap:{value:textures.grass},bedMap:{value:textures.pebbles}});
      shader.vertexShader="attribute vec3 groundMix; varying vec2 vGround; varying vec3 vMix;\n"+shader.vertexShader;
      shader.vertexShader=shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvGround=position.xz;vMix=groundMix;");
      shader.fragmentShader="uniform sampler2D dirtMap,grassMap,bedMap; varying vec2 vGround; varying vec3 vMix;\n"+shader.fragmentShader;
      shader.fragmentShader=shader.fragmentShader.replace("#include <color_fragment>",`
        #include <color_fragment>
        vec2 q=vGround*.44; float breakup=.07*sin(vGround.x*2.3)*sin(vGround.y*1.75);
        vec3 base=mix(texture2D(grassMap,q*.63).rgb*vec3(.86,1.23,.82), texture2D(dirtMap,q*.66).rgb,clamp(vMix.x+breakup,0.,1.));
        float moisture=1.-smoothstep(.015,.27,vMix.z+breakup*.36);
        vec3 bed=texture2D(bedMap,q*.71).rgb;
        vec3 shore=mix(base,bed,clamp(vMix.y+breakup,0.,1.));
        diffuseColor.rgb*=shore*mix(vec3(1.),vec3(.57,.65,.61),moisture);`);
    };
    if(bridge){
      const compileGround=soil.onBeforeCompile;
      soil.customProgramCacheKey=()=>"bridge-gravel-and-shallows";
      soil.onBeforeCompile=sh=>{
        compileGround(sh);sh.uniforms.bankClock=time;sh.uniforms.shoeXZ={value:feet};
        sh.vertexShader="varying float bedY;\n"+sh.vertexShader.replace("vGround=position.xz;","bedY=position.y;vGround=position.xz;");
        sh.fragmentShader="varying float bedY;uniform float bankClock;uniform vec2 shoeXZ[2];\n"+sh.fragmentShader;
        sh.fragmentShader=sh.fragmentShader.replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
          float dry=smoothstep(.05,.26,bedY);
          float bands=sin(vGround.x*13.+1.4*sin(vGround.y*4.+bankClock)+bankClock*.9)+sin(vGround.y*12.+1.7*sin(vGround.x*3.-bankClock*.6));
          diffuseColor.rgb+=vec3(.06,.052,.028)*smoothstep(.96,1.32,bands)*(1.-dry)*smoothstep(-1.,-.23,bedY);
          vec2 d0=(vGround-shoeXZ[0])*vec2(6.5,5.5),d1=(vGround-shoeXZ[1])*vec2(6.5,5.5);
          diffuseColor.rgb*=1.-.32*exp(-min(dot(d0,d0),dot(d1,d1)));
          roughnessFactor=mix(.42,roughnessFactor,dry);`);
      };
    }
    const ground=add(terrain,soil);

    // Water is transparent near the banks. Moving normals pick up the panorama and sunlight.
    const rippleStones=[[perch.x,perch.z,.76],[shore(4.4)+1.17,4.4,.40],[shore(-2.1)+1.45,-2.1,.55],[shore(6.8)+.99,6.8,.30]];
    const waterMat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uTime:time,waterOpacity:{value:1},bankView:{value:null},probeAt:{value:new T.Vector3()},wakeRocks:{value:rippleStones.map(([x,z,r])=>new T.Vector3(x,z,r))}},
      vertexShader:`attribute float waterDepth; varying float column; varying vec3 wp; void main(){column=waterDepth;wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
      fragmentShader:`uniform float waterOpacity; uniform float uTime; uniform samplerCube bankView;uniform vec3 probeAt; uniform vec3 wakeRocks[4]; varying float column; varying vec3 wp;
        void main(){if(column<=0.)discard;float depth=1.-exp(-column*1.25);vec2 p=wp.xz,flow=p;
          float footprint=max(length(dFdx(p)),length(dFdy(p)));
          float detail=1.-smoothstep(.035,.16,footprint);
          float wake=0.;
          #ifdef BRIDGE_RIPPLES
          for(int i=0;i<4;i++){
            vec2 d=p-wakeRocks[i].xy;float radius=wakeRocks[i].z;
            float arc=length(vec2(d.x,d.y*.77))-radius;
            float ratio=radius*radius/max(dot(d,d),radius*radius+.0001);
            flow+=vec2(-d.x,d.y)*ratio*(1.-smoothstep(radius,3.5*radius,length(d)));
            float mask=smoothstep(-.035,.12,arc)*(1.-smoothstep(.14,1.15,arc))*smoothstep(-.68,.16,d.y);
            wake+=mask*pow(.5+.5*cos(arc*25.-uTime*2.1),5.);
          }
          #endif
          float a=dot(flow,vec2(1.3,3.4))-uTime*1.8,b=dot(flow,vec2(-2.1,5.7))-uTime*2.1;
          float c=12.*flow.y+sin(5.*flow.x)-uTime*3.;
          vec2 slope=.014*cos(a)*vec2(1.3,3.4)+.008*cos(b)*vec2(-2.1,5.7)+detail*.0028*cos(c)*vec2(5.*cos(5.*flow.x),12.);
          vec3 n=normalize(vec3(-slope.x,1.,-slope.y)),v=normalize(cameraPosition-wp);
          #ifdef RIFFLE
          float reach=1.-smoothstep(0.,4.3,abs(p.y+7.4));
          wake+=reach*pow(clamp(.48+.27*sin(flow.y*11.-uTime*3.+sin(p.x*4.))+.25*sin(p.x*6.-p.y*8.),0.,1.),6.)*.72;
          #endif
          #ifdef LOTUS_POND
          float dist=length(p-vec2(wakeRocks[0].x,wakeRocks[0].y));
          wake=.28*smoothstep(.16,.26,dist)*(1.-smoothstep(.3,1.40,dist))*pow(.5+.5*cos(dist*21.-uTime*1.25),5.);
          n=normalize(vec3(n.x*.23,1.,n.z*.23));
          #endif
          vec3 reflected=reflect(-v,n);reflected.y=max(.006,reflected.y);
          // Project the view ray towards the bank before sampling the local water-level probe.
          vec3 direction=normalize(reflected+clamp((wp-probeAt)/34.,vec3(-.52),vec3(.52)));
          vec3 env=textureCube(bankView,direction).rgb;
          float f=.02+.98*pow(1.-clamp(dot(v,n),0.,1.),5.);
          vec3 body=mix(vec3(.075,.27,.21),vec3(.018,.13,.14),depth);
          float absorption=1.-exp(-column*.86/max(.47,dot(v,n)));
          float alpha=f+(1.-f)*absorption;
          float glint=pow(max(0.,dot(reflect(-normalize(vec3(-.56,1.,.48)),n),v)),94.);
          vec3 col=mix(body,env,f/max(.001,alpha));
          col+=vec3(.26,.29,.23)*wake*detail+vec3(.96,.83,.61)*glint;
          gl_FragColor=vec4(col,alpha*waterOpacity*smoothstep(0.,max(.075,fwidth(column)),column));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`});
    if(bridge)waterMat.defines={BRIDGE_RIPPLES:1};
    if(valley||stream)waterMat.defines={RIFFLE:1};
    if(pond){
      waterMat.defines={LOTUS_POND:1};
      waterMat.uniforms.wakeRocks.value[0].set(shore(1)+1.25,1,0);
    }
    const water=RiverScenery.waterSurface(terrain,waterLevel);
    const waterMesh=add(water,waterMat);

    const unitBox=new T.BoxGeometry(1,1,1),concrete=rough("#c9c6b9",textures.stone),rail=rough("#a4b3af");
    const solids=[], solidMeshes=[];
    function beam(mat,x,y,z,w,h,d){
      const m=add(unitBox,mat,x,y,z);m.scale.set(w,h,d);m.castShadow=true;
      solids.push(new T.Box3(new T.Vector3(x-w/2,y-h/2,z-d/2),new T.Vector3(x+w/2,y+h/2,z+d/2)));
      solidMeshes.push(m);
    }
    if(bridge){
      const deckZ=-22, deckBottom=3.14, deckTop=3.84;
      beam(concrete,10,3.46,deckZ,60,.64,4.32);
      beam(rough("#757b76"),10,3.76,deckZ,60,.16,4.12);
      for(const x of [-13,-3,7,17,27,36]){
        const bottom=height(x,deckZ)-.8, capitalBase=2.53;
        beam(concrete,x,(bottom+capitalBase+.12)/2,deckZ,1.25,capitalBase+.12-bottom,2.7);
        beam(concrete,x,(capitalBase+deckBottom+.12)/2,deckZ,2.48,deckBottom+.12-capitalBase,3.83);
      }
      for(const x of [-19,39])beam(concrete,x,1.44,deckZ,2.2,3.8,4.4);
      const posts=[];
      for(const z of [deckZ-2.03,deckZ+2.03]){
        beam(concrete,10,deckTop+.07,z,60,.19,.18);
        beam(rail,10,4.67,z,60,.08,.085);beam(rail,10,4.30,z,60,.06,.06);
        for(let i=0;i<=75;i++)posts.push([-20+i*.8,4.28,z,.055,.85,.055,0,0,0]);
        solids.push(new T.Box3(new T.Vector3(-20,deckTop,z-.09),new T.Vector3(40,4.71,z+.09)));
      }
      instances(unitBox,rail,posts,true);

    }else if(stream){
      // A short timber bench faces the riffle from the landward edge of the gravel path.
      const z=-6,x=pathX(z)-1.7,y=height(x,z),wood=rough("#906443");
      beam(wood,x,y+.43,z,.55,.14,2.5);
      beam(wood,x-.24,y+.81,z,.11,.44,2.5);
      for(const dz of [-.90,.90])beam(wood,x,y+.21,z+dz,.36,.47,.14);
    }

    const boulder=RiverAssets.geometry("stone");
    const rocks=rough("#d5cfc0",textures.stone);
    RiverScenery.wetStone(rocks,waterLevel(0),valley?-.034:0);
    if(bridge){
      for(const [x,z,r] of rippleStones.slice(1)){
        const rock=add(boulder,rocks,x,waterLevel(z)-r*.13,z);
        rock.scale.set(r,r*.55,r*.76);rock.rotation.y=z;rock.castShadow=true;
      }
      const perchRock=add(boulder,rocks,perch.x,.035,perch.z);perchRock.scale.set(.92,.53,.74);perchRock.castShadow=true;
    }
    const anchor=bridge?perch:valley?{x:shore(.3)+.78,z:.3}:{x:shore(1)+(reeds?.18:pond?1.25:1.65),z:1};
    const ledgeY=waterLevel(anchor.z)-.16;
    if(valley){
      const ledge=add(boulder,rocks,anchor.x,ledgeY-.88*.24,anchor.z);
      ledge.scale.set(.94,.24,.89);
    }
    // Leave a clear view from the path to each observation point.
    const slots=WorldWildlife.trailSlots.slice(0,WorldWildlife.atSite(site).length-1);
    const reserved=(x,z)=>Math.abs(x-shore(z)-.8)<2.15&&slots.some(p=>Math.abs(z-p)<1.35);
    const stones=[];
    for(let i=0;i<900;i++){
      const z=rnd()*102-53,x=shore(z)-.7+rnd()*8,r=.045+Math.pow(rnd(),3)*.38;
      if(Math.hypot(x-anchor.x,z-anchor.z)<1.1)continue;
      stones.push([x,height(x,z)+r*.15,z,r,r*(.43+.27*rnd()),r*(.65+.57*rnd()),0,rnd()*6,0]);
    }
    if(river||mouth){
      const sandZ=river?-9:-13;
      for(let i=0;i<100;i++){
        const z=sandZ+(rnd()-.5)*19,x=shore(z)+.75+rnd()*1.8,r=.09+rnd()*.26;
        stones.push([x,height(x,z)+r*.18,z,r*1.25,r*.48,r,0,rnd()*6,0]);
      }
    }
    if(valley||stream){
      // Midstream gravel bars break the current; the upper valley is cut into granite ledges.
      for(let i=0;i<(valley?390:100);i++){
        const z=rnd()*92-50, edge=shore(z), width=farBank(z)-edge;
        let x=edge+1.4+rnd()*width,r=.2+rnd()*.52;
        if(valley){
          x=i%2?farBank(z)+rnd()*6:pathX(z)-3-rnd()*4;r=.6+rnd()*2.0;
        }
        if(Math.abs(z)<4&&x<edge+4)continue;
        stones.push([x,height(x,z)+r*.16,z,r,r*(valley?.43+.26*rnd():.46),r*(.72+rnd()*.46),.13,rnd()*6,.1]);
      }
      if(valley)for(let i=0;i<16;i++){
        const z=-8+i%3*.52,x=shore(z)+1+i*.40;
        stones.push([x,height(x,z)+.2,z,.62,.52,.74,.05,i,.12]);
      }
    }
    instances(boulder,rocks,stones.filter(([x,,z])=>!reserved(x,z)));
    const borders=[],reedBeds=[];
    const nearby=bridge?[[-6.8,9.2,1.53,-.2],[-8,-6.5,1.28,-.85],[shore(11.9)+.11,11.9,.95,.14]]:
      [[pathX(-4)-4.4,-4,valley?1.25:1.05,.45]];
    solidMeshes.push(RiverScenery.willows(scene,nearby.map(([x,z,size,a])=>[x,height(x,z),z,size,a]),textures.willow,time));
    for(const [x,z,size] of nearby){
      const y=height(x,z),r=.42*size;
      solids.push(new T.Box3(new T.Vector3(x-r,y-.1,z-r),new T.Vector3(x+r,y+1.85*size,z+r)));
    }
    const woodland=[];
    for(let i=0;i<(valley?124:88);i++){
      const z=-63+rnd()*119,edge=farBank(z),x=i%3?edge+1.6+rnd()*15:pathX(z)-8-rnd()*12;
      if(river&&Math.abs(z)<14&&i%3===0)continue;
      woodland.push([x,height(x,z),z,(valley?3.5:3.7)+rnd()*5.8]);
    }
    if(mouth)for(const z of [-24,-17,-11]){const x=13-.13*z;woodland.push([x,height(x,z),z,3.4]);}
    RiverScenery.woodland(scene,woodland,textures.willow,time);
    if(mouth){
      for(let i=0;i<115;i++){
        const z=-35+rnd()*35,x=13-.13*z+(rnd()-.5)*6;
        if(height(x,z)>waterLevel(z)+.03)reedBeds.push([x,height(x,z),z,.7,.68,.7,0,rnd()*3,0]);
      }
    }
    for(let i=0;i<830;i++){
      const z=rnd()*106-54, side=rnd(), x=side<.48?shore(z)-rnd()*1.4:side<.78?pathX(z)-2.6-rnd()*5:farBank(z)+rnd()*3;
      if(Math.hypot(x-anchor.x,z-anchor.z)<1.6)continue;
      if(bridge&&z>-1&&z<6&&x>pathX(z)&&x<shore(z)+.6)continue;
      const h=.22+Math.pow(rnd(),1.4)*.53, w=h*(.65+rnd()*.38);
      const angle=rnd()*Math.PI;
      borders.push([x,height(x,z),z,w*1.6,h*1.28,w*1.6,0,angle,0]);
    }
    if(reeds){

      for(let i=0;i<720;i++){
        const z=rnd()*75-40,edge=shore(z),x=i%3?edge+.1+rnd()*1.55:farBank(z)-rnd()*1.5;
        if(Math.hypot(x-anchor.x,z-anchor.z)<1.05)continue;
        const h=.84+rnd()*.53;
        reedBeds.push([x,height(x,z),z,.84,h,.84,0,rnd()*6.28,0]);
      }
    }
    if(reedBeds.length)instances(RiverScenery.reedClump(),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),reedBeds.filter(([x,,z])=>!reserved(x,z)));
    if(pond){
      const leaves=[],buds=[],stems=[];
      for(let i=0;i<190;i++){
        const z=rnd()*58-32,x=shore(z)+1+rnd()*Math.max(.5,farBank(z)-shore(z)-1.7);
        if(reserved(x,z)||Math.hypot(x-anchor.x,z-anchor.z)<.48)continue;
        const y=waterLevel(z),r=.15+rnd()*.32,tilt=rnd()*.16;
        leaves.push([x,y+.045,z,r,r,r*.93,tilt,rnd()*6,tilt]);
        if(i%5===0){stems.push([x,y+.14,z,.009,.40,.009,0,0,0]);const size=.6+.22*Math.cos(i);buds.push([x,y+.34,z,size,size,size,.09,i,0]);}
      }
      instances(RiverScenery.lotusLeaf(),new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.52}),leaves);
      instances(new T.CylinderGeometry(1,1,1,6),rough("#818e4c"),stems);
      instances(RiverAssets.geometry("lotusBed"),new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.49}),buds);
    }
    if(bridge){
      // Fallen willow leaves collect along the grass verge and in small hollows.
      const litter=[],blade=new T.BufferGeometry();
      blade.setAttribute("position",new T.Float32BufferAttribute([0,.012,-.11,-.026,.016,-.025,.004,.027,-.01,.032,.013,-.012,.014,.01,.11],3));
      blade.setIndex([0,1,2,0,2,3,1,4,2,2,4,3]);blade.computeVertexNormals();
      for(let i=0;i<235;i++){
        const z=-9+rnd()*26,outer=pathX(z)+(i%3?1:-1)*(1.18+rnd()*.89),r=.59+rnd()*.56;
        litter.push([outer,height(outer,z)+.014,z,r,r,r,0,rnd()*6.28,0]);
      }
      const fallen=instances(blade,new T.MeshLambertMaterial({side:T.DoubleSide}),litter);
      const gold=new T.Color();
      litter.forEach((_,i)=>fallen.setColorAt(i,gold.setHSL(.093+.087*rnd(),.32+.18*rnd(),.25+.14*rnd())));
    }
    const card=new T.PlaneGeometry(1,1,2,4);
    function vegetation(map,items,isBranch){
      const mat=new T.MeshLambertMaterial({map,side:T.DoubleSide,alphaTest:.36});
      mat.onBeforeCompile=sh=>{
        sh.uniforms.windClock=time;
        sh.vertexShader="uniform float windClock;\n"+sh.vertexShader;
        sh.vertexShader=sh.vertexShader.replace("#include <begin_vertex>",`
          #include <begin_vertex>
          transformed.x+=sin(windClock*1.25+instanceMatrix[3].z*.32+uv.y)*.035*${isBranch?"(1.-uv.y)":"uv.y"};`);
      };
      mat.customProgramCacheKey=()=>isBranch?"willow":"grass";
      instances(card,mat,items,isBranch);
    }
    const shrubs=[],meadow=[],blossoms=[];
    function cluster(list,x,z,w,h,angle){
      for(let j=0;j<3;j++)list.push([x,height(x,z)+h*.47,z,w,h,1,.03,angle+j*1.05,0]);
    }
    for(let i=0;i<520;i++){
      const z=rnd()*113-63;
      const x=i%2?farBank(z)+2+rnd()*11:pathX(z)-4.5-rnd()*10;
      const h=.54+rnd()*1.85;cluster(shrubs,x,z,h*(1.26+rnd()*.46),h,rnd()*3);
    }
    for(let i=0;i<215;i++){
      const z=rnd()*78-43;
      const x=i%2?pathX(z)-2-rnd()*1.55:shore(z)-.75-rnd()*.9;
      const h=.13+rnd()*.23;
      cluster(meadow,x,z,.23+rnd()*.30,h,rnd()*3);
      if(i%3===0)for(let j=0;j<4;j++){
        const a=rnd()*6.28,px=x+.12*Math.sin(a),pz=z+.14*Math.cos(a);
        blossoms.push([px,height(px,pz)+h*.8,pz,.023,.011,.023,0,a,0]);
      }
    }
    // Soft masses of far-bank shrubs also hide the mesh boundary at eye level.
    for(let i=0;i<70;i++){
      const x=rnd()*80-32,z=-53-rnd()*7;cluster(shrubs,x,z,2+rnd()*4,1.6+rnd()*2,rnd()*3);
    }
    vegetation(textures.shrub,shrubs,false);
    const tussocks=meadow.filter((_,i)=>i%3===0).map(([x,y,z,w,h,,,angle])=>[x,y-h*.47,z,w*1.45,h*1.8,w*1.45,0,angle,0]);
    instances(RiverScenery.grassTuft(),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),tussocks.concat(borders).filter(([x,,z])=>!reserved(x,z)));
    instances(new T.IcosahedronGeometry(1,0),rough("#ffdb74"),blossoms);

    // Capture only stationary scenery, once per site. Six small faces serve every walking frame.
    const target=new T.WebGLCubeRenderTarget(128,{minFilter:T.LinearFilter,magFilter:T.LinearFilter});
    const probe=new T.CubeCamera(.15,180,target);
    probe.position.set(shore(1)+Math.min(widths[site]*.43,7),waterLevel(1)+.15,1);
    waterMesh.visible=false;
    try{probe.update(renderer,scene);}finally{waterMesh.visible=true;}
    waterMat.uniforms.bankView.value=target.texture;
    waterMat.uniforms.probeAt.value.copy(probe.position);
    waterMat.addEventListener("dispose",()=>target.dispose());
    return {ground,stoneMap:textures.stone,waterOpacity:waterMat.uniforms.waterOpacity, solids, solidMeshes, shore, farBank, pathX, height, waterLevel, anchor, ledgeY, update(t,contacts){time.value=t;if(bridge&&contacts){feet[0].copy(contacts[0]);feet[1].copy(contacts[1]);}}};
  }
  return {build,perch,clearance:RiverScenery.clearance};
})();
