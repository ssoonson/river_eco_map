// =============================================================
// 탐험 모드 (3D): 3인칭 / 1인칭 시점으로 낙동강·대천천을 걸어 다니며 생물 찾기
// three.js 사용
// =============================================================
(function () {
const THREE = window.THREE;

const { $, found, byId, openSpecies, esc } = window.App;


// North is -Z and east is +X in both views.
const geoMap=window.RiverGeography;
const {width:WX,depth:WZ,creek:STREAM,eastBank:riverEdge,pier:PIER,pond:POND,reeds:REEDS,trailPoints,trailLines}=geoMap;
const [bridgeX,bridgeZ]=geoMap.bridge;
const bridgeAngle=0;
const channel=new THREE.CatmullRomCurve3(STREAM.map(([x,z])=>new THREE.Vector3(x,0,z))).getPoints(180);
const railWay=geoMap.ways.find(way=>way.kind==="rail");
function railX(z){
  const pts=railWay.points;
  for(let i=1;i<pts.length;i++)if(z<pts[i][1]){
    const [ax,az]=pts[i-1],[bx,bz]=pts[i];return ax+(bx-ax)*(z-az)/(bz-az);
  }
  return pts[pts.length-1][0];
}
const NEAR = 3.6, SPEED = 1.86, GUIDE_SPEED = 3.45, TURN = 2.2;

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function height(x, z) {
  const bumps = .19*Math.sin(x*.11)*Math.cos(z*.09);
  return bumps*(1-smooth(railX(z)-5,railX(z),x));
}
function distToStream(x, z) {
  let best = 1e9;
  for (let i = 0; i < STREAM.length - 1; i++) {
    const [ax, az] = STREAM[i], [bx, bz] = STREAM[i + 1];
    const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - ax - t * dx, z - az - t * dz));
  }
  return best;
}
const inCity = (x,z) => x > railX(z) && distToStream(x,z)>8.0;
const inPond = (x, z) => ((x - POND.x) / POND.rx) ** 2 + ((z - POND.z) / POND.rz) ** 2 < 1;

let seed = 11;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// ---------- 캔버스 그림 도우미 ----------
function canvasTex(w, h, draw) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
// Canvas names use a complete local Korean font even while the page's web font loads.
const koreanType='"Malgun Gothic","Apple SD Gothic Neo","Noto Sans CJK KR","Noto Sans KR",sans-serif';
function labelTex(text,{size=48,bg="#fffcf3",color="#29382e",border="#819581"}={}){
  const ctx=document.createElement("canvas").getContext("2d");
  const font="600 "+size+"px "+koreanType;
  ctx.font=font;
  const metrics=ctx.measureText(text);
  const w=Math.ceil(metrics.width+size*.96),h=Math.ceil(size*1.62);
  const tex=canvasTex(w,h,pen=>{
    pen.fillStyle=bg;pen.strokeStyle=border;pen.lineWidth=2.5;
    pen.beginPath();pen.roundRect(2,2,w-4,h-4,h*.32);pen.fill();pen.stroke();
    pen.font=font;pen.textAlign="center";pen.textBaseline="alphabetic";pen.fillStyle=color;
    pen.fillText(text,w/2,(h+metrics.actualBoundingBoxAscent-metrics.actualBoundingBoxDescent)/2);
  });
  tex.userData.aspect=w/h;return tex;
}
function markerLabel(map){
  const label=new THREE.Sprite(new THREE.SpriteMaterial({map,transparent:true,depthWrite:false,depthTest:false,toneMapped:false}));
  label.renderOrder=20;return label;
}

// ---------- 전역 상태 ----------
let renderer, scene, camera, clock, wrap, inited = false, running = false;
let sun;
const waterTime={value:0},waterOpacity={value:1};
let observing=null;
const gateDialog=$("#gateDialog");
let reflectBank;
const painted={};
const player = { x: 134, z: 108, y: 0, yaw: 0.25, pitch: -0.05 };
let explorer;
let frameId=0, mapOrigin=null, blockedGate=null, journey=null;
let view = "third";
const keys = new Set();
const joy = { x: 0, y: 0, active: false };
let spots = [], nearSpot = null, currentZone = null;
let miniBase = null, mapExpanded=false, lastMiniState="";
window.__explorePlayer = player; // 시험용

// ---------- 하늘·빛 ----------
function makeSky() {
  RiverScenery.skyDome(scene,painted.sky,720);
  scene.background = new THREE.Color("#a9d7eb");
  scene.add(new THREE.HemisphereLight("#cfe9ff", "#5f8a3a", 1.15));
  sun = new THREE.DirectionalLight("#fff2d8", 2.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera; sc.left = -45; sc.right = 45; sc.top = 45; sc.bottom = -45; sc.near = 1; sc.far = 260;
  sun.shadow.bias = -0.00008; sun.shadow.normalBias = 0.015;
  scene.add(sun, sun.target);
}

// ---------- 땅·물 ----------
const WATER_LEVEL=-.35;
const cols=260,rows=182,sub=3,cellX=(WX+220)/cols,cellZ=(WZ+160)/rows;
let terrainGrid;
function bankDistances(x,z){
  const ripple=.49*Math.sin(.47*z)+.23*Math.sin(1.37*z+.4)+.56*Math.sin(.11*z);
  const east=riverEdge(z)+ripple,west=-40+2.5*Math.sin(.078*z)+.55*Math.sin(.49*z);
  const river=Math.max(x-east,west-x);
  const creek=distToStream(x,z)-geoMap.creekWidth(x)-.24*Math.sin(x*.61+z*.44)-.13*Math.sin(1.28*x-z*.68);
  return {river,creek};
}
function bedSample(x,z){
  const {river,creek}=bankDistances(x,z);
  const land=height(x,z)+(x< -42?Math.max(0,(-45-x)*.019):0);
  // The main river has a long silty shelf; the smaller channel cuts into coarser gravel.
  function profile(d,slope,depth,reach){
    if(d<=0)return WATER_LEVEL-depth*(1-Math.exp(d*slope/depth));
    return THREE.MathUtils.lerp(WATER_LEVEL+d*slope,land,smooth(0,reach,d));
  }
  let y=Math.min(profile(river,.18,2.65,4.5),profile(creek,.51,1.3,2.6));
  const d=Math.min(river,creek),patch=.5*Math.sin(x*.69+z*.32)+.3*Math.sin(z*.88-x*.21);
  let shore=1-smooth(.35+patch,3.4+patch,d);
  if(inPond(x,z)){
    y-=1.4*(1-((x-POND.x)/POND.rx)**2-((z-POND.z)/POND.rz)**2);
    shore=1;
  }
  return {y,shore,silt:(1-smooth(-2,3,river-creek))*(.62+.16*patch)};
}
function terrainY(x,z){
  const {positions,patches}=terrainGrid;
  const gx=THREE.MathUtils.clamp((x+120)/cellX,0,cols),gz=THREE.MathUtils.clamp((z+80)/cellZ,0,rows);
  const i=Math.min(cols-1,Math.floor(gx)),j=Math.min(rows-1,Math.floor(gz)),patch=patches[j*cols+i];
  const n=patch?sub:1,fx=(gx-i)*n,fz=(gz-j)*n,ix=Math.min(n-1,Math.floor(fx)),iz=Math.min(n-1,Math.floor(fz));
  const u=fx-ix,v=fz-iz;
  const a=patch?patch[iz*(n+1)+ix]:j*(cols+1)+i;
  const b=patch?patch[(iz+1)*(n+1)+ix]:a+cols+1;
  const c=patch?patch[(iz+1)*(n+1)+ix+1]:b+1;
  const d=patch?patch[iz*(n+1)+ix+1]:a+1;
  const ya=positions.getY(a),yb=positions.getY(b),yc=positions.getY(c),yd=positions.getY(d);
  return u+v<=1?ya+u*(yd-ya)+v*(yb-ya):yc+(1-u)*(yb-yc)+(1-v)*(yd-yc);
}
function bridgeTop(span){
  return .6*Math.min(1,Math.max(0,(12-span)/5));
}
function bankReflection(material,waterMeshes){
  const target=new THREE.WebGLRenderTarget(320,180);
  const mirror=new THREE.PerspectiveCamera(),normal=new THREE.Vector3(0,1,0);
  const look=new THREE.Vector3(),clip=new THREE.Plane(),plane=new THREE.Vector4(),corner=new THREE.Vector4();
  const lastEye=new THREE.Vector3(Infinity,0,0),lastRotation=new THREE.Quaternion();
  let last=-Infinity;
  material.uniforms.bankImage.value=target.texture;
  return t=>{
    const w=Math.min(352,Math.ceil(renderer.domElement.width/3)),h=Math.max(1,Math.round(w/camera.aspect));
    const resized=w!==target.width||h!==target.height;
    const moved=lastEye.distanceToSquared(camera.position)>.003||lastRotation.angleTo(camera.quaternion)>.012;
    if(!resized&&t-last<(moved ? .11 : 2.5))return;
    if(resized)target.setSize(w,h);
    last=t;lastEye.copy(camera.position);lastRotation.copy(camera.quaternion);
    mirror.position.copy(camera.position);mirror.position.y=2*WATER_LEVEL-camera.position.y;
    mirror.up.set(0,1,0).applyQuaternion(camera.quaternion).reflect(normal);
    camera.getWorldDirection(look).reflect(normal).add(mirror.position);
    mirror.lookAt(look);mirror.updateMatrixWorld();
    mirror.projectionMatrix.copy(camera.projectionMatrix);
    // Clip the reflection at the water plane so the submerged bed cannot appear as the bank.
    clip.set(normal,-WATER_LEVEL).applyMatrix4(mirror.matrixWorldInverse);
    plane.set(clip.normal.x,clip.normal.y,clip.normal.z,clip.constant);
    const m=mirror.projectionMatrix.elements;
    corner.set((Math.sign(plane.x)+m[8])/m[0],(Math.sign(plane.y)+m[9])/m[5],-1,(1+m[10])/m[14]);
    plane.multiplyScalar(2/plane.dot(corner));m[2]=plane.x;m[6]=plane.y;m[10]=plane.z+1;m[14]=plane.w;
    material.uniforms.bankProjection.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
    const oldTarget=renderer.getRenderTarget(),shadows=renderer.shadowMap.autoUpdate;
    const hidden=[...waterMeshes,...spots.map(s=>s.g)].filter(o=>o.visible);
    try{
      hidden.forEach(o=>o.visible=false);renderer.shadowMap.autoUpdate=false;
      renderer.setRenderTarget(target);renderer.clear();renderer.render(scene,mirror);
    }finally{
      renderer.setRenderTarget(oldTarget);renderer.shadowMap.autoUpdate=shadows;hidden.forEach(o=>o.visible=true);
    }
  };
}
function makeGround() {
  const coordinates=[],groundMix=[],indices=[],patches=new Array(cols*rows);
  const detailed=new Uint8Array(cols*rows),extra=new Map();
  function vertex(x,z,seam){
    const {y,shore,silt}=bedSample(x,z),idx=coordinates.length/3;
    coordinates.push(x,seam??y,z);
    groundMix.push(1-smooth(1.05,2.85,distanceToTrail(x,z)),shore,silt);
    return idx;
  }
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const x=-120+i*cellX,z=-80+j*cellZ;
    vertex(x,z);
    if(i<cols&&j<rows){
      const {river,creek}=bankDistances(x+cellX/2,z+cellZ/2);
      detailed[j*cols+i]=Math.abs(river)<6||Math.abs(creek)<5;
    }
  }
  const yAt=id=>coordinates[id*3+1];
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const a=j*(cols+1)+i,b=a+cols+1,cell=j*cols+i;
    if(!detailed[cell]){indices.push(a,b,a+1,b,b+1,a+1);continue;}
    const ids=[];patches[cell]=ids;
    for(let v=0;v<=sub;v++)for(let u=0;u<=sub;u++){
      if(u%sub===0&&v%sub===0){ids.push(a+(v/sub)*(cols+1)+u/sub);continue;}
      const gx=i*sub+u,gz=j*sub+v,key=gz*(cols*sub+1)+gx;
      if(!extra.has(key)){
        let seam;
        // Fine edges adjoining a coarse cell must follow its straight triangle edge.
        if(v===0&&!detailed[cell-cols])seam=THREE.MathUtils.lerp(yAt(a),yAt(a+1),u/sub);
        if(v===sub&&!detailed[cell+cols])seam=THREE.MathUtils.lerp(yAt(b),yAt(b+1),u/sub);
        if(u===0&&(i===0||!detailed[cell-1]))seam=THREE.MathUtils.lerp(yAt(a),yAt(b),v/sub);
        if(u===sub&&(i===cols-1||!detailed[cell+1]))seam=THREE.MathUtils.lerp(yAt(a+1),yAt(b+1),v/sub);
        extra.set(key,vertex(-120+gx*cellX/sub,-80+gz*cellZ/sub,seam));
      }
      ids.push(extra.get(key));
    }
    for(let v=0;v<sub;v++)for(let u=0;u<sub;u++){
      const k=v*(sub+1)+u,l=k+sub+1;
      indices.push(ids[k],ids[l],ids[k+1],ids[l],ids[l+1],ids[k+1]);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.Float32BufferAttribute(coordinates,3));
  geo.setAttribute("groundMix",new THREE.Float32BufferAttribute(groundMix,3));
  geo.setIndex(indices);geo.computeVertexNormals();terrainGrid={positions:geo.attributes.position,patches};
  const groundMat=new THREE.MeshLambertMaterial();
  groundMat.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,{grassMap:{value:painted.grass},soilMap:{value:painted.dirt},stoneMap:{value:painted.pebbles},waterLine:{value:WATER_LEVEL}});
    sh.vertexShader="attribute vec3 groundMix; varying vec3 bankMix; varying vec3 bedPoint;\n"+sh.vertexShader;
    sh.vertexShader=sh.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nbankMix=groundMix;bedPoint=position;");
    sh.fragmentShader="uniform sampler2D grassMap,soilMap,stoneMap; uniform float waterLine; varying vec3 bankMix; varying vec3 bedPoint;\n"+sh.fragmentShader;
    sh.fragmentShader=sh.fragmentShader.replace("#include <color_fragment>",`
      #include <color_fragment>
      vec2 p=bedPoint.xz;
      vec3 grass=texture2D(grassMap,p*.21).rgb;
      vec3 soil=texture2D(soilMap,p*.18).rgb;
      vec3 pebbles=texture2D(stoneMap,p*.37).rgb;
      float grain=texture2D(soilMap,vec2(-p.y,p.x)*.41).g;
      float cover=clamp(bankMix.y+(grain-.32)*.20,0.,1.);
      vec3 sediment=mix(pebbles,soil,clamp(bankMix.z+.20*grain,0.,.9));
      float damp=cover*(1.-smoothstep(.02,.25,bedPoint.y-waterLine+(grain-.32)*.065));
      diffuseColor.rgb=mix(mix(grass,soil,bankMix.x),sediment,cover)*mix(vec3(1.),vec3(.55,.62,.60),damp);`);
  };
  const ground = new THREE.Mesh(geo,groundMat);
  ground.receiveShadow = true;
  scene.add(ground);

  const [sx,sz]=habitats.soebaengno.at;
  const shoal=[[sx,sz,.66],[sx-1.3,creekLocation(sx-1.3).z,.42],[sx+2,creekLocation(sx+2).z,.34]];
  const waterMat=new THREE.ShaderMaterial({
    uniforms:{waterOpacity,clockTime:waterTime,panorama:{value:painted.sky},bankImage:{value:null},bankProjection:{value:new THREE.Matrix4()},shoal:{value:shoal.map(([x,z,r])=>new THREE.Vector3(x,z,r))}},
    transparent:true,depthWrite:false,side:THREE.DoubleSide,
    vertexShader:`
      #ifndef POND_SURFACE
        attribute float waterDepth;
      #endif
      varying float waterColumn; varying vec3 wp;
      void main(){
        wp=(modelMatrix*vec4(position,1.)).xyz;
        #ifdef POND_SURFACE
          waterColumn=.65;
        #else
          waterColumn=waterDepth;
        #endif
        gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
      }`,
    fragmentShader:`
      uniform float waterOpacity;uniform float clockTime;uniform sampler2D panorama;uniform sampler2D bankImage;uniform mat4 bankProjection;uniform vec3 shoal[3];varying float waterColumn;varying vec3 wp;
      ${RiverScenery.skyGLSL}
      void main(){
        float depth=waterColumn;
        if(depth<=0.)discard;
        vec2 p=wp.xz;float t=clockTime;
        float footprint=max(length(dFdx(p)),length(dFdy(p)));
        float detail=1.-smoothstep(.04,.23,footprint);
        float a=dot(p,vec2(1.92,.74))+t*1.3+.55*sin(p.y*.65);
        float b=dot(p,vec2(3.4,-2.1))+t*1.75+.7*sin(p.x*.57);
        vec2 slope=(.024*cos(a)*vec2(.94,.35)+.016*cos(b)*vec2(.85,-.53))*smoothstep(.005,.32,depth);
        slope+=detail*.012*cos(dot(p,vec2(8.4,4.3))+t*2.7+sin(b))*vec2(.9,.44);
        float wake=0.;
        #ifdef POND_SURFACE
          slope*=.35;
          float dist=distance(p,vec2(${habitats.yeonkkot.at.map(n=>n.toFixed(3)).join(",")}));
          wake=.12*(1.-smoothstep(.24,1.6,dist))*smoothstep(.15,.28,dist)*pow(.5+.5*cos(dist*19.-t*1.4),5.);
        #else
          for(int i=0;i<3;i++){
            vec2 d=p-shoal[i].xy;float arc=length(vec2(d.x*.72,d.y))-shoal[i].z;
            wake+=.48*smoothstep(0.,.1,arc)*(1.-smoothstep(.12,1.3,arc))*smoothstep(-.45,.1,-d.x)*pow(.5+.5*cos(arc*21.-t*2.),5.);
          }
        #endif
        slope*=1.-smoothstep(.15,1.1,footprint);
        vec3 n=normalize(vec3(slope.x,1.,slope.y)),v=normalize(cameraPosition-wp),r=reflect(-v,n);
        r.y=max(.012,r.y);vec3 env=riverSky(panorama,r,.54);
        #ifndef POND_SURFACE
          vec4 projected=bankProjection*vec4(wp,1.);
          vec2 at=projected.xy/max(projected.w,.001)*.5+.5+slope*.22;
          vec2 frame=min(at,1.-at);
          float valid=smoothstep(0.,.055,min(frame.x,frame.y))*step(.01,projected.w);
          env=mix(env,texture2D(bankImage,clamp(at,.001,.999)).rgb,valid*.91);
        #endif
        float nv=clamp(dot(v,n),0.,1.),f=.02+.98*pow(1.-nv,5.);
        float absorption=1.-exp(-depth*.78/max(.40,nv));
        float alpha=f+(1.-f)*absorption;
        vec3 body=mix(vec3(.13,.19,.14),vec3(.035,.095,.085),smoothstep(.2,1.9,depth));
        vec3 col=mix(body,env,f/max(.001,alpha));
        col+=wake*detail*vec3(.30,.33,.27);
        col+=vec3(.82,.75,.59)*pow(max(dot(reflect(-normalize(vec3(-.56,1.,.48)),n),v),0.),96.);
        gl_FragColor=vec4(col,alpha*waterOpacity*smoothstep(0.,max(.075,fwidth(depth)),depth));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const riverWater=RiverScenery.waterSurface(geo,()=>WATER_LEVEL,(x,z)=>!inPond(x,z));
  const riverMesh=new THREE.Mesh(riverWater,waterMat);scene.add(riverMesh);
  const curve=new THREE.CatmullRomCurve3(STREAM.map(([x,z])=>new THREE.Vector3(x,0,z)));
  const shoreStone=RiverScenery.wetStone(new THREE.MeshStandardMaterial({map:painted.stone,color:"#cabfa6",roughness:.91}),WATER_LEVEL);
  const stoneShape=RiverAssets.geometry("stone");
  for(const [x,z,r] of shoal.slice(1)){
    const rock=new THREE.Mesh(stoneShape,shoreStone);
    rock.position.set(x,-.32,z);rock.scale.set(r,.57*r,.83*r);rock.castShadow=rock.receiveShadow=true;scene.add(rock);
  }

  const gravel=new THREE.InstancedMesh(stoneShape,shoreStone,120),pebble=new THREE.Object3D();
  let gravelSeed=625;
  const grain=()=>((gravelSeed=gravelSeed*16807%2147483647)/2147483647);
  for(let i=0;i<gravel.count;i++){
    const x=bridgeX-18+grain()*15,c=creekLocation(x);
    const z=c.z+(i%3?-1:1)*geoMap.creekWidth(x)*(.55+.65*grain());
    const r=.085+.21*grain()**2;
    pebble.position.set(x,groundY(x,z)+.045,z);pebble.rotation.set(0,grain()*6,.16*grain());
    pebble.scale.set(r,.57*r,r*(.68+.32*grain()));pebble.updateMatrix();gravel.setMatrixAt(i,pebble.matrix);
  }
  gravel.receiveShadow=true;scene.add(gravel);
  // Pockets of shingle straddle the wet line; the broad river leaves longer exposed bars.
  const bankStones=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),shoreStone,560);
  let count=0;
  for(let group=0;group<70;group++){
    const main=group%3===0;
    let x,z,nx,nz;
    if(main){
      z=grain()*WZ;x=riverEdge(z);nx=1;nz=0;
    }else{
      const c=creekLocation(54+grain()*261),side=grain()<.5?-1:1;
      nx=side*c.nx;nz=side*c.nz;x=c.x+nx*geoMap.creekWidth(c.x);z=c.z+nz*geoMap.creekWidth(c.x);
    }
    for(let j=0;j<8;j++){
      const along=(grain()-.5)*(main?6:3.2),across=(grain()-.35)*(main?2.7:1.65);
      const px=x+nx*across-nz*along,pz=z+nz*across+nx*along,y=terrainY(px,pz);
      if(y<WATER_LEVEL-.48||y>WATER_LEVEL+.38||distanceToTrail(px,pz)<1.3)continue;
      const r=.045+.18*grain()**2;
      pebble.position.set(px,y+.09*r,pz);pebble.scale.set(r*1.16,r*.43,r*.81);
      pebble.rotation.set(grain()*.2,grain()*6,grain()*.17);pebble.updateMatrix();
      bankStones.setMatrixAt(count++,pebble.matrix);
    }
  }
  bankStones.count=count;bankStones.receiveShadow=true;scene.add(bankStones);
  // 계곡 바위
  const upperRocks=new THREE.InstancedMesh(stoneShape,shoreStone,60);
  const clearings=SPECIES.filter(sp=>streamX[sp.id]).map(sp=>wildlifeSite(sp).at);
  clearings.push(habitats.pirami.at,habitats.gaje.at);
  let rockCount=0;
  for (let i = 0; i < 60; i++) {
    const t = .08+rnd() * 0.31, pt = curve.getPoint(t), side = rnd() < 0.5 ? -1 : 1, tg = curve.getTangent(t);
    const r = .24 + rnd() * .58, off = geoMap.creekWidth(pt.x)*(.45+rnd()*.84);
    const x = pt.x - tg.z * off * side, z = pt.z + tg.x * off * side;
    if(clearings.some(([px,pz])=>Math.hypot(px-x,pz-z)<r+1.05))continue;
    pebble.position.set(x,terrainY(x,z)+.17*r,z);pebble.rotation.set(rnd()*.23,rnd()*6,0);
    pebble.scale.set(r,.46*r,r*(.62+.09*(i%5)));pebble.updateMatrix();upperRocks.setMatrixAt(rockCount++,pebble.matrix);
  }
  upperRocks.count=rockCount;
  upperRocks.castShadow=upperRocks.receiveShadow=true;scene.add(upperRocks);

  // 연못
  const pondMat=waterMat.clone();pondMat.uniforms=waterMat.uniforms;pondMat.defines={POND_SURFACE:1};
  const pond = new THREE.Mesh(new THREE.CircleGeometry(1, 48),pondMat);
  pond.rotation.x = -Math.PI / 2; pond.scale.set(POND.rx - 1, POND.rz - 1, 1); pond.position.set(POND.x, -0.55, POND.z);
  scene.add(pond);
  reflectBank=bankReflection(waterMat,[riverMesh,pond]);
  const pads=new THREE.InstancedMesh(RiverScenery.lotusLeaf(),new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.52}),68);
  const petals=new THREE.InstancedMesh(RiverAssets.geometry("lotusBed"),new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.49}),9);
  const stems=new THREE.InstancedMesh(new THREE.CylinderGeometry(.012,.013,1,7),new THREE.MeshStandardMaterial({color:"#798652"}),9);
  const place=new THREE.Object3D();
  for (let i=0;i<pads.count;i++){
    const a=rnd()*Math.PI*2,r=Math.sqrt(rnd())*.83;
    const x=POND.x+Math.cos(a)*r*POND.rx,z=POND.z+Math.sin(a)*r*POND.rz,size=.24+rnd()*.38;
    place.position.set(x,-.52,z);place.rotation.set(rnd()*.1,rnd()*6,.03);place.scale.set(size,size,size*.96);place.updateMatrix();pads.setMatrixAt(i,place.matrix);
    if(i%8)continue;
    const f=i/8,stemH=.32+.14*rnd(),top=-.55+stemH;
    place.position.set(x,-.55+stemH*.5,z);place.rotation.set(0,0,0);place.scale.set(1,stemH,1);place.updateMatrix();stems.setMatrixAt(f,place.matrix);
    place.position.set(x,top,z);place.rotation.set(.08,a,.05);place.scale.setScalar(.62+.28*size);
    place.updateMatrix();petals.setMatrixAt(f,place.matrix);
  }
  scene.add(pads,petals,stems);

  // 데크 (낙동강 관찰 데크)
  const planks=canvasTex(256,256,(ctx,w,h)=>{
    for(let row=0;row<8;row++){
      const t=105+row*37%24;ctx.fillStyle="rgb("+t+","+(t-15)+","+(t-32)+")";ctx.fillRect(0,row*32,w,32);
      for(let i=0;i<25;i++){
        const y=row*32+1+(i*47%29);ctx.strokeStyle=i%3?"rgba(62,44,33,.19)":"rgba(219,196,153,.22)";
        ctx.beginPath();ctx.moveTo(0,y);ctx.bezierCurveTo(79,y+Math.sin(i)*4,140,y-2,256,y);ctx.stroke();
      }
      ctx.fillStyle="#625441";ctx.fillRect(0,row*32,w,1.4);
      for(const x of [8,248]){ctx.fillStyle="#514d43";ctx.fillRect(x,row*32+7,2,2);ctx.fillRect(x,row*32+24,2,2);}
    }
  });planks.wrapS=planks.wrapT=THREE.RepeatWrapping;planks.repeat.set(2,4);
  const wood = new THREE.MeshStandardMaterial({color:"#ad896d",roughness:.89});
  const decking=new THREE.MeshStandardMaterial({map:planks,roughness:.93});
  const deck = new THREE.Mesh(new THREE.BoxGeometry(PIER.x1 - PIER.x0, 0.35, PIER.hw * 2), [wood,wood,decking,wood,wood,wood]);
  deck.position.set((PIER.x0 + PIER.x1) / 2, 0.15, PIER.z); deck.castShadow = deck.receiveShadow = true; scene.add(deck);
  for (let x = PIER.x0; x <= PIER.x1; x += 4) for (const s of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.2), wood);
    post.position.set(x, 0.75, PIER.z + s * PIER.hw); scene.add(post);
  }
  for (const s of [-1, 1]) { const rail = new THREE.Mesh(new THREE.BoxGeometry(PIER.x1 - PIER.x0, 0.12, 0.12), wood); rail.position.set((PIER.x0 + PIER.x1) / 2, 1.3, PIER.z + s * PIER.hw); scene.add(rail); }

  // 화명교
  const aggregate=canvasTex(256,256,(ctx,w,h)=>{
    ctx.fillStyle="#b6b4a9";ctx.fillRect(0,0,w,h);
    let seed=5131;const noise=()=>((seed=seed*16807%2147483647)/2147483647);
    for(let i=0;i<13000;i++){
      const gray=110+Math.floor(noise()*90);ctx.fillStyle="rgba("+gray+","+gray+","+(gray-7)+",.68)";
      ctx.fillRect(noise()*w,noise()*h,1+noise()*2,.7+noise());
    }
    ctx.fillStyle="rgba(70,72,67,.38)";ctx.fillRect(0,0,w,1);
  });aggregate.wrapS=aggregate.wrapT=THREE.RepeatWrapping;aggregate.repeat.set(2,6);
  const deckConcrete=new THREE.MeshStandardMaterial({map:aggregate,roughness:.91});
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(5, 0.6, 14),deckConcrete);
  bridge.position.set(bridgeX, 0.3, bridgeZ); bridge.rotation.y = bridgeAngle; bridge.castShadow = bridge.receiveShadow = true; scene.add(bridge);
  const railMat=new THREE.MeshLambertMaterial({color:"#8d9d91"});
  for(const side of [-1,1]){
    const curb=new THREE.Mesh(new THREE.BoxGeometry(.22,.22,14),bridge.material);
    curb.position.set(side*2.42,.40,0);bridge.add(curb);
    for(const h of [.78,1.11]){
      const rail=new THREE.Mesh(new THREE.BoxGeometry(.075,.07,14),railMat);
      rail.position.set(side*2.42,h,0);rail.castShadow=true;bridge.add(rail);
    }
  }
  const uprights=new THREE.InstancedMesh(new THREE.BoxGeometry(.085,.66,.085),railMat,22);
  const postMatrix=new THREE.Matrix4();
  for(let i=0;i<22;i++)uprights.setMatrixAt(i,postMatrix.makeTranslation(i<11?-2.42:2.42,.805,-6.93+(i%11)*1.386));
  uprights.castShadow=true;bridge.add(uprights);
  for(const side of [-1,1]){
    // Both approaches meet the full-width deck and taper into the level bank.
    const a=bridgeZ+side*7,b=bridgeZ+side*12,l=bridgeX-2.5,r=bridgeX+2.5;
    const ramp=new THREE.BufferGeometry();
    ramp.setAttribute("position",new THREE.Float32BufferAttribute([
      l,bridgeTop(7),a,r,bridgeTop(7),a,r,bridgeTop(12),b,l,bridgeTop(12),b,
      l,-.16,a,r,-.16,a,r,-.16,b,l,-.16,b
    ],3));
    const indices=[0,1,2,0,2,3,0,3,7,0,7,4,1,5,6,1,6,2];
    if(side>0)indices.reverse();
    ramp.setIndex(indices);ramp.computeVertexNormals();
    const approach=new THREE.Mesh(ramp,new THREE.MeshStandardMaterial({color:"#a09885",roughness:.98,side:THREE.DoubleSide}));
    approach.receiveShadow=true;scene.add(approach);
    const z=bridgeZ+side*6.65;
    const bottom=Math.min(terrainY(bridgeX-2.5,z),terrainY(bridgeX+2.5,z))-.35;
    const abutment=new THREE.Mesh(new THREE.BoxGeometry(5,.17-bottom,.72),deckConcrete);
    abutment.position.set(bridgeX,(.17+bottom)/2,z);abutment.receiveShadow=true;scene.add(abutment);
  }
}

// ---------- 나무·풀 ----------
function makeVegetation() {
  const treePos = [];
  const bridgeWillows=[[-15,8,1.38,2.1],[12,-10,1.20,-.55],[-10,-9,1.18,.75],[29,-26,1.30,1.65]]
    .map(([dx,dz,s,a])=>[bridgeX+dx,bridgeZ+dz,s,a])
    .filter(([x,z])=>distanceToTrail(x,z)>3&&distToStream(x,z)>3.2&&Math.abs(x-bridgeX)>3);
  RiverScenery.willows(scene,bridgeWillows.map(([x,z,size,a])=>[x,terrainY(x,z),z,size,a]),painted.willow,waterTime);
  for(const [x,z,size] of bridgeWillows)TREES.push([x,z,size,terrainY(x,z)]);

  const tryTree = (x,z,s,streetTree=false) => {
    if (x < riverEdge(z) + 5 && x > -40) return;
    if (distanceToTrail(x,z)<3.4||bridgeWillows.some(([tx,tz])=>Math.hypot(tx-x,tz-z)<5.8)) return;
    if (distToStream(x,z)<geoMap.creekWidth(x)+1.1 || (!streetTree&&inCity(x,z)) || inPond(x,z)) return;
    if (x > REEDS.x0 && x < REEDS.x1 && z > REEDS.z0 && z < REEDS.z1) return;
    if (stations.some(g=>Math.hypot(g.x-x,g.z-z)<5)) return;
    if (spots.some((sp) => Math.hypot(sp.x - x, sp.z - z) < 3.8)) return;
    if (Math.hypot(player.x - x, player.z - z) < 6) return;
    if(BLOCKERS.some(b=>insideBuilding(b,x,z,1.2))||geoMap.fields.some(ring=>insideRing(ring,x,z,1.0)))return;
    if(treePos.some(([tx,tz])=>Math.hypot(tx-x,tz-z)<3.2))return;
    treePos.push([x, z, s]);
  };
  for(let i=0;i<460;i++){
    const z=rnd()*WZ,x=riverEdge(z)+rnd()*(railX(z)-riverEdge(z));
    tryTree(x,z,.80+rnd()*.58);
  }
  for(let i=0;i<155;i++){
    const x=54+rnd()*260,c=creekLocation(x),side=i%2?1:-1;
    tryTree(x+c.nx*side*4.9,c.z+c.nz*side*4.9,.70+rnd()*.38);
  }
  for(const school of geoMap.schools){
    const ring=school.campus;
    for(let i=0;i<ring.length;i++){
      const [ax,az]=ring[i],[bx,bz]=ring[(i+1)%ring.length],len=Math.hypot(bx-ax,bz-az);
      for(let d=2;d<len;d+=5.2)tryTree(ax+(bx-ax)*d/len,az+(bz-az)*d/len,.58+rnd()*.22,true);
    }
  }
  for(const block of geoMap.buildings.filter(b=>b.kind==="tower")){
    // A planted verge outside the longest façade leaves the shared courts open.
    const ring=block.ring;
    let longest=0,edge;
    for(let i=0;i<ring.length;i++){
      const a=ring[i],b=ring[(i+1)%ring.length],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
      if(len>longest){longest=len;edge=[a,b];}
    }
    if(longest<4)continue;
    const [a,b]=edge,dx=(b[0]-a[0])/longest,dz=(b[1]-a[1])/longest;
    for(const side of [-1,1])tryTree((a[0]+b[0])/2+side*dz*2.2,(a[1]+b[1])/2-side*dx*2.2,.68+rnd()*.18,true);
  }
  for(let i=0;i<110;i++)tryTree(-120+rnd()*70,-40+rnd()*(WZ+80),1+rnd()*.6);
  const forest=treePos.map(([x,z,s],i)=>{
    const y=terrainY(x,z);TREES.push([x,z,s,y]);
    return [x,y,z,s*(4.8+1.35*(.5+.5*Math.sin(i*13.2)))];
  });
  RiverScenery.woodland(scene,forest,painted.willow,waterTime);
  const pose=new THREE.Object3D();
  const meadowMat=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
  function scatter(geo,count,range,place){
    const cells=new Map(),tile=24;
    let placed=0;
    for(let i=0;i<count*4&&placed<count;i++){
      const sample=place();if(!sample)continue;
      const [x,z,height,width]=sample,trail=distanceToTrail(x,z);
      if(terrainY(x,z)<WATER_LEVEL+.055||inPond(x,z)||trail<2.25||spots.some(sp=>Math.hypot(sp.x-x,sp.z-z)<1.55))continue;
      const tx=Math.floor(x/tile),tz=Math.floor(z/tile),key=tx+","+tz;
      if(!cells.has(key))cells.set(key,{x:(tx+.5)*tile,z:(tz+.5)*tile,matrices:[]});
      const cell=cells.get(key),verge=.60+.40*smooth(2.25,7,trail);
      pose.position.set(x-cell.x,groundY(x,z)-.018,z-cell.z);pose.rotation.y=rnd()*Math.PI*2;
      pose.scale.set(width,height*verge,width);pose.updateMatrix();cell.matrices.push(pose.matrix.clone());placed++;
    }
    for(const cell of cells.values()){
      const lod=new THREE.LOD(),mesh=new THREE.InstancedMesh(geo,meadowMat,cell.matrices.length);
      lod.position.set(cell.x,0,cell.z);cell.matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));
      mesh.receiveShadow=true;lod.addLevel(mesh,0);lod.addLevel(new THREE.Group(),range,.10);scene.add(lod);
    }
  }
  const reeds=RiverScenery.reedClump();
  scatter(reeds,900,112,()=>{
    const x=REEDS.x0+rnd()*(REEDS.x1-REEDS.x0),z=REEDS.z0+rnd()*(REEDS.z1-REEDS.z0);
    const edge=Math.min(x-REEDS.x0,REEDS.x1-x,z-REEDS.z0,REEDS.z1-z);
    return [x,z,.72+.45*smooth(0,7,edge)+rnd()*.30,.88+rnd()*.40];
  });
  scatter(reeds,260,112,()=>{const z=rnd()*WZ,x=riverEdge(z)+4+rnd()*5;return Math.abs(z-PIER.z)<6?null:[x,z,.67+rnd()*.56,.78+rnd()*.3];});
  scatter(reeds,160,112,()=>{const a=rnd()*6.28;return [POND.x+Math.cos(a)*(POND.rx+1),POND.z+Math.sin(a)*(POND.rz+1),.61+rnd()*.46,.72+rnd()*.30];});
  const grass=RiverScenery.grassTuft();
  scatter(grass,3100,55,()=>{
    const x=rnd()*WX,z=rnd()*WZ;
    if(inCity(x,z)||inPond(x,z)||distToStream(x,z)<3.5||x<riverEdge(z)+3)return null;
    return [x,z,.23+rnd()*.32,.48+rnd()*.38];
  });
  // Low clumps take root in pockets of damp sediment with open gravel between them.
  scatter(grass,420,65,()=>{
    const alongRiver=rnd()<.46;
    const t=rnd()*(alongRiver?WZ:259);
    const pocket=Math.sin(t*.19+.8*Math.sin(t*.06))+.52*Math.cos(t*.37);
    if(pocket<.27)return null;
    let x,z;
    if(alongRiver){z=t;x=riverEdge(z)+.45+2.3*rnd();}
    else{
      const c=creekLocation(55+t),side=Math.sin(t*.14)>0?1:-1,offset=side*(geoMap.creekWidth(c.x)+.42+1.5*rnd());
      x=c.x+c.nx*offset;z=c.z+c.nz*offset;
    }
    if(terrainY(x,z)>WATER_LEVEL+.37||Math.abs(x-bridgeX)<2.7||Math.abs(z-PIER.z)<PIER.hw+1&&x<PIER.x1+1)return null;
    return [x,z,.19+.19*rnd(),.36+.30*rnd()];
  });
}

// ---------- 도시·학교 ----------
const schoolKinds=new Set(["elementary","high","middle","school"]);
const BLOCKERS=[],walls=[];
function insideBuilding(b,x,z,margin){
  if(x<b.x0-margin||x>b.x1+margin||z<b.z0-margin||z>b.z1+margin)return false;
  return insideRing(b.ring,x,z,margin);
}
function insideRing(ring,x,z,margin){
  let inside=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [ax,az]=ring[j],[bx,bz]=ring[i],dx=bx-ax,dz=bz-az;
    const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));
    if((x-ax-t*dx)**2+(z-az-t*dz)**2<=margin*margin)return true;
    if((az>z)!==(bz>z)&&x<ax+(z-az)*dx/dz)inside=!inside;
  }
  return inside;
}
function facadeTexture(kind){
  const base={tower:"#e3e3da",towerBase:"#a49e9b",gable:"#d4d5cd",elementary:"#e2dfcf",middle:"#d2cfc1",high:"#995e54",school:"#cead8e",town:"#d1c7b3"}[kind];
  const tex=canvasTex(512,256,(ctx,w,h)=>{
    if(kind==="glazing"){
      const light=ctx.createLinearGradient(0,0,0,h);
      light.addColorStop(0,"#91aeb7");light.addColorStop(1,"#52717a");ctx.fillStyle=light;ctx.fillRect(0,0,w,h);
      ctx.fillStyle="#dce2df";for(let x=0;x<w;x+=128)ctx.fillRect(x,0,5,h);
      for(let y=0;y<h;y+=64)ctx.fillRect(0,y,w,3);return;
    }
    ctx.fillStyle=base;ctx.fillRect(0,0,w,h);
    if(kind==="high"||kind==="elementary"){
      for(let y=0;y<h;y+=5){
        ctx.fillStyle=kind==="high"?"#ae7a6a":"#d8d3c6";ctx.fillRect(0,y,w,1);
        for(let x=-10+(y%10?10:0);x<w;x+=20)ctx.fillRect(x,y,1,5);
      }
    }
    for(let i=0;i<8;i++)for(let j=0;j<2;j++){
      const x=i*64,y=j*128,apt=kind==="tower"||kind==="towerBase",glassBay=kind==="middle"&&i===4;
      if(kind==="gable"&&i%4!==1)continue;
      if(kind==="elementary"&&i>=5){ctx.fillStyle="#9e6659";ctx.fillRect(x,y,64,128);}
      const wide=apt&&i%4===0?22:51,top=glassBay?0:24,hh=glassBay?128:apt?84:68;
      ctx.fillStyle="#e7e3d8";ctx.fillRect(x+5,y+top-3,wide+5,hh+6);
      const g=ctx.createLinearGradient(0,y+top,0,y+top+hh);g.addColorStop(0,"#637e88");g.addColorStop(.55,"#a4bac2");g.addColorStop(1,"#728186");
      ctx.fillStyle=g;ctx.fillRect(x+8,y+top,wide,hh);
      if((i+2*j)%3===0){ctx.fillStyle="#b7b5a7";ctx.fillRect(x+9,y+top+3,wide*.40,hh*.64);}
      ctx.fillStyle="#e3e3d8";ctx.fillRect(x+7+wide*.51,y+top,2,hh);ctx.fillRect(x+8,y+top+hh*.48,wide,2);
      if(apt){
        ctx.fillStyle="#9aa7a8";ctx.fillRect(x+6,y+72,wide+3,4);ctx.fillRect(x,y+108,64,4);
        ctx.fillStyle="#e6e6dc";ctx.fillRect(x+6,y+77,wide+3,2);
        for(let bar=10;bar<wide+5;bar+=7)ctx.fillRect(x+bar,y+79,1,23);
      }
    }
  });
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;return tex;
}
function makeTown(){
  // Batch the surveyed rings by finish, retaining their setbacks and inner corners.
  const batches=new Map(),schoolByMain=new Map(geoMap.schools.map(s=>[s.main,s]));
  function batch(style){
    if(!batches.has(style))batches.set(style,{vertices:[],uv:[]});
    return batches.get(style);
  }
  function wall(style,a,b,bottom,top,repeats,rows){
    const out=batch(style),[x,z]=a,[u,v]=b;
    out.vertices.push(x,bottom,z,x,top,z,u,bottom,v,u,bottom,v,x,top,z,u,top,v);
    out.uv.push(0,0,0,rows,repeats,0,repeats,0,0,rows,repeats,rows);
  }
  function horizontal(style,ring,elevation){
    const out=batch(style),vectors=ring.map(([x,z])=>new THREE.Vector2(x,z));
    for(const [a,b,c] of THREE.ShapeUtils.triangulateShape(vectors,[]))for(const i of [c,b,a]){
      const [x,z]=ring[i];out.vertices.push(x,elevation(x,z),z);out.uv.push(x,z);
    }
  }
  for(const field of geoMap.fields){
    const faces=THREE.ShapeUtils.triangulateShape(field.map(p=>new THREE.Vector2(...p)),[]);
    function patch(a,b,c){
      const mid=(p,q)=>[(p[0]+q[0])/2,(p[1]+q[1])/2];
      if(Math.max(Math.hypot(a[0]-b[0],a[1]-b[1]),Math.hypot(a[0]-c[0],a[1]-c[1]),Math.hypot(b[0]-c[0],b[1]-c[1]))>1.7){
        const ab=mid(a,b),bc=mid(b,c),ca=mid(c,a);
        patch(a,ab,ca);patch(ab,b,bc);patch(ca,bc,c);patch(ab,bc,ca);return;
      }
      const out=batch("field");
      for(const [x,z] of [a,c,b]){out.vertices.push(x,terrainY(x,z)+.035,z);out.uv.push(x*.19,z*.19);}
    }
    for(const [a,b,c] of faces)patch(field[a],field[b],field[c]);
  }
  for(const building of geoMap.buildings){
    const {kind,floors}=building,ring=building.ring.slice();
    let winding=0;
    for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length];winding+=a[0]*b[1]-a[1]*b[0];}
    if(winding<0)ring.reverse();
    const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
    const x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs);
    const base=Math.max(...ring.map(([x,z])=>terrainY(x,z))),top=base+floors*(schoolKinds.has(kind)?1.12:.90);
    const plinth=Math.min(...ring.map(([x,z])=>terrainY(x,z)))-.12;
    const campus=schoolByMain.get(building.id);
    let sign=null,best=-Infinity,roofSide=null;
    for(let i=0;i<ring.length;i++){
      const a=ring[i],b=ring[(i+1)%ring.length],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
      if(len<.001)continue;
      if(!roofSide||len>roofSide.len)roofSide={a,dx:dx/len,dz:dz/len,len};
      wall("base",a,b,plinth,base+.20,1,1);
      const repeats=Math.max(.125,Math.round(len/.9)/8);
      if(kind==="tower"&&floors>4){
        const split=base+(top-base)*3/floors;
        wall("towerBase",a,b,base+.20,split,repeats,1.5);
        wall(len<2.5?"gable":"tower",a,b,split,top,repeats,(floors-3)/2);
      }else wall(kind,a,b,base+.20,top,repeats,floors/2);
      wall("edge",a,b,top,top+.10,1,1);
      if(campus&&len>1.6){
        const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,nx=dz/len,nz=-dx/len;
        const vx=campus.viewer[0]-x,vz=campus.viewer[1]-z;
        const score=(vx*nx+vz*nz)/Math.max(.1,Math.hypot(vx,vz))+Math.min(len,6)*.065;
        if([.10,.28,.55,.80].some(t=>insideRing(ring,x+t*vx,z+t*vz,0)))continue;
        if(score>best){sign={x,z,nx,nz,len};best=score;}
      }
    }
    horizontal("roof",ring,()=>top+.10);
    if(kind==="tower"&&floors>=15&&roofSide?.len>4){
      const {a,dx,dz,len}=roofSide;
      const ringOnRoof=[[.42,.36],[.66,.36],[.66,1.08],[.42,1.08]].map(([t,d])=>[a[0]+t*len*dx-d*dz,a[1]+t*len*dz+d*dx]);
      if(ringOnRoof.every(([x,z])=>insideRing(ring,x,z,0))){
        for(let i=0;i<4;i++)wall("edge",ringOnRoof[i],ringOnRoof[(i+1)%4],top+.1,top+.77,1,1);
        horizontal("roof",ringOnRoof,()=>top+.77);
      }
    }
    if(sign){
      const {x,z,nx,nz,len}=sign;
      if(kind==="middle"){
        const half=Math.min(.94,len*.21);
        wall("glazing",[x-nz*half+nx*.04,z+nx*half+nz*.04],[x+nz*half+nx*.04,z-nx*half+nz*.04],base+.32,top-.80,1,2);
      }
      const label=labelTex(campus.name,{size:46,bg:kind==="high"?"#85564f":"#636964",color:"#fffdee",border:"#aaa99e"});
      const w=Math.min(len*.88,3.6);
      const plaque=new THREE.Mesh(new THREE.PlaneGeometry(w,w*label.image.height/label.image.width),new THREE.MeshBasicMaterial({map:label,transparent:true}));
      plaque.position.set(x+nx*.035,top-.39,z+nz*.035);plaque.rotation.y=Math.atan2(nx,nz);scene.add(plaque);
    }
    BLOCKERS.push({ring,x0,x1,z0,z1});
    walls.push(new THREE.Box3(new THREE.Vector3(x0,plinth,z0),new THREE.Vector3(x1,top+.1,z1)));
  }
  const colors={base:"#a8a697",edge:"#d4d3c7",roof:"#a3aba4",field:"#c1a47a"};
  for(const [style,parts] of batches){
    const geo=new THREE.BufferGeometry();
    geo.setAttribute("position",new THREE.Float32BufferAttribute(parts.vertices,3));
    geo.setAttribute("uv",new THREE.Float32BufferAttribute(parts.uv,2));geo.computeVertexNormals();
    const mat=new THREE.MeshStandardMaterial({color:colors[style]||"#ffffff",roughness:.88,side:THREE.DoubleSide});
    if(style==="field")mat.map=painted.dirt;
    else if(!colors[style])mat.map=facadeTexture(style);
    const mesh=new THREE.Mesh(geo,mat);mesh.receiveShadow=true;mesh.castShadow=style!=="field";
    scene.add(mesh);
  }
}
const TREES = []; // [x, z, scale, baseY]

// The painted footpaths, minimap, guide and entrances all use these same points.
const edges=trailLines.flatMap(line=>line.slice(1).map((id,i)=>[line[i],id]));
const stations=Array.from($("#riverSite").options,o=>({id:o.value,name:o.textContent.replace(/^\d+\.\s*/,""),x:trailPoints[o.value][0],z:trailPoints[o.value][1]}));
const signs=[];
function projection(x,z,a,b){
  const dx=b[0]-a[0],dz=b[1]-a[1];
  const t=THREE.MathUtils.clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1);
  return {x:a[0]+t*dx,z:a[1]+t*dz};
}
function distanceToTrail(x,z){
  let d=Infinity;
  for(const [a,b] of edges){
    const p=projection(x,z,trailPoints[a],trailPoints[b]);
    d=Math.min(d,Math.hypot(x-p.x,z-p.z));
  }
  return d;
}
function graphPath(from,to){
  const queue=[from],prev=new Map([[from,null]]);
  for(const node of queue){
    if(node===to)break;
    for(const [a,b] of edges){
      const next=a===node?b:b===node?a:null;
      if(next&&!prev.has(next)){prev.set(next,node);queue.push(next);}
    }
  }
  const route=[];
  for(let node=to;node!==null;node=prev.get(node))route.unshift({x:trailPoints[node][0],z:trailPoints[node][1]});
  return route;
}
function makeSigns(){
  const wood=new THREE.MeshStandardMaterial({color:"#806951",roughness:.96});
  const rim=new THREE.MeshStandardMaterial({color:"#d1bb87",roughness:.84,side:THREE.DoubleSide});
  for(const gate of stations){
    const y=groundY(gate.x,gate.z);
    const ring=new THREE.Mesh(new THREE.RingGeometry(1.79,1.85,64),rim);
    ring.rotation.x=-Math.PI/2;ring.position.set(gate.x,y+.10,gate.z);scene.add(ring);
    const sign=new THREE.Group(),x=gate.x+2.55,z=gate.z-.85;
    sign.position.set(x,groundY(x,z),z);sign.rotation.y=-2.15;scene.add(sign);
    const face=canvasTex(640,192,(ctx,w,h)=>{
      ctx.fillStyle="#304f45";ctx.fillRect(0,0,w,h);
      ctx.strokeStyle="#a4ae94";ctx.lineWidth=3;ctx.strokeRect(10,10,w-20,h-20);
      ctx.fillStyle="#f5f0da";ctx.font="600 56px "+koreanType;ctx.textAlign="center";ctx.textBaseline="middle";
      ctx.fillText(gate.name+" 입구",w/2,h*.51,w-72);
      for(const px of [23,w-23])for(const py of [24,h-24]){
        ctx.beginPath();ctx.arc(px,py,3,0,2*Math.PI);ctx.fillStyle="#bbb6a4";ctx.fill();
      }
    });
    for(const side of [-1,1]){
      const post=new THREE.Mesh(new THREE.BoxGeometry(.12,1.53,.14),wood);
      post.position.set(side*.76,.75,0);post.castShadow=true;sign.add(post);
    }
    const board=new THREE.Mesh(new THREE.BoxGeometry(2.18,.69,.11),wood);
    board.position.y=1.49;board.castShadow=board.receiveShadow=true;sign.add(board);
    const enamel=new THREE.MeshStandardMaterial({map:face,roughness:.78});
    for(const side of [-1,1]){
      const plate=new THREE.Mesh(new THREE.PlaneGeometry(2.08,.616),enamel);
      plate.position.set(0,1.49,side*.058);if(side<0)plate.rotation.y=Math.PI;sign.add(plate);
    }
    for(const mesh of [ring,...sign.children]){mesh.userData.gate=gate;signs.push(mesh);}
  }
}
function clearJourney(){
  journey=null;$("#worldGuide").textContent="표지판까지 걷기";$("#worldStatus").hidden=true;
}
function clearInput(){
  keys.clear();joy.x=joy.y=0;joy.active=false;$("#joystick .knob").style.transform="";clearJourney();
}
function enterTrail(gate){
  if(gateDialog.open||observing)return;
  blockedGate=gate.id;clearInput();
  $("#gateQuestion").textContent=gate.name+" 3D 산책길로 이동할까요?";
  gateDialog.returnValue="stay";
  gateDialog.addEventListener("close",()=>{
    if(!running||gateDialog.returnValue!=="enter")return;
    mapOrigin=gate.id;
    switchToTrail(gate);
  },{once:true});
  gateDialog.showModal();
}
function switchToTrail(gate){
  const select=$("#riverSite");
  if(select.value!==gate.id){select.value=gate.id;select.dispatchEvent(new Event("change"));}
  App.switchTab("bridge3d");
}
function syncEntry(){
  const id=$("#riverSite").value;
  if(id===mapOrigin){$("#worldDestination").value="";return;}
  const gate=stations.find(s=>s.id===id);
  const edge=edges.find(pair=>pair.includes(id));
  const other=trailPoints[edge.find(n=>n!==id)];
  const dx=other[0]-gate.x,dz=other[1]-gate.z,len=Math.hypot(dx,dz);
  const distance=Math.min(7,len*.7);
  if(id==="bridge"){[player.x,player.z]=trailPoints.school;}
  else {player.x=gate.x+dx/len*distance;player.z=gate.z+dz/len*distance;}
  player.y=groundY(player.x,player.z);
  player.yaw=id==="bridge"?Math.atan2(player.x-trailPoints.schoolPath[0],player.z-trailPoints.schoolPath[1]):Math.atan2(-dx,-dz);explorer?.reset();
  mapOrigin=id;blockedGate=null;currentZone=undefined;nearSpot=undefined;
  $("#worldDestination").value="";updateCamera(0,true);
}
function clearLine(from,to){
  const steps=Math.max(1,Math.ceil(Math.hypot(from.x-to.x,from.z-to.z)/.65));
  for(let i=1;i<=steps;i++){
    const x=from.x+(to.x-from.x)*i/steps,z=from.z+(to.z-from.z)*i/steps;
    if(!walkable(x,z))return false;
  }
  return true;
}
function detour(from,finish){
  const start={x:from.x,z:from.z,prev:null},queue=[start],seen=new Set(["0,0"]);
  for(const node of queue){
    if(finish(node)){
      const path=[];
      for(let p=node;p.prev;p=p.prev)path.unshift({x:p.x,z:p.z});
      return path;
    }
    for(const [dx,dz] of [[2,0],[-2,0],[0,2],[0,-2]]){
      const next={x:node.x+dx,z:node.z+dz,prev:node};
      const key=Math.round((next.x-start.x)/2)+","+Math.round((next.z-start.z)/2);
      if(seen.has(key)||!clearLine(node,next))continue;
      seen.add(key);queue.push(next);
    }
  }
  return null;
}
function guideTo(gate){
  if(!gate||gateDialog.open||observing)return;
  $("#exStart").classList.remove("show");
  clearInput();
  $("#worldDestination").value=gate.id;
  if(Math.hypot(player.x-gate.x,player.z-gate.z)<2.1){enterTrail(gate);return;}
  const joins=edges.map(([a,b])=>{
    const join=projection(player.x,player.z,trailPoints[a],trailPoints[b]);
    return {a,b,join,d:Math.hypot(player.x-join.x,player.z-join.z)};
  }).sort((a,b)=>a.d-b.d);
  let entry=joins.find(({join})=>clearLine(player,join)),approach=[];
  if(!entry){
    // Around buildings or dense trees, find a walkable connection to the trail.
    approach=detour(player,node=>{
      entry=joins.find(({join})=>Math.hypot(node.x-join.x,node.z-join.z)<18&&clearLine(node,join));
      return !!entry;
    });
  }
  if(!entry){App.toast("가까운 흙길로 조금 이동한 뒤 다시 눌러 주세요.");return;}
  const length=pts=>pts.reduce((sum,p,i)=>sum+Math.hypot(p.x-(pts[i-1]||entry.join).x,p.z-(pts[i-1]||entry.join).z),0);
  const routes=[graphPath(entry.a,gate.id),graphPath(entry.b,gate.id)];
  const points=[...approach,entry.join,...(length(routes[0])<=length(routes[1])?routes[0]:routes[1])];
  journey={gate,points};$("#worldGuide").textContent="멈추기";
  $("#worldStatus").textContent=gate.name+" 입구까지 걸어가요.";$("#worldStatus").hidden=false;
}
function approachSpot(spot){
  clearInput();
  if(Math.hypot(spot.x-player.x,spot.z-player.z)<NEAR){look(spot);return;}
  const banks=[];
  if(walkable(spot.x,spot.z))banks.push({x:spot.x,z:spot.z});
  for(let i=0;i<16;i++){
    const x=spot.x+2.9*Math.cos(i*Math.PI/8),z=spot.z+2.9*Math.sin(i*Math.PI/8);
    if(walkable(x,z))banks.push({x,z});
  }
  banks.sort((a,b)=>Math.hypot(player.x-a.x,player.z-a.z)-Math.hypot(player.x-b.x,player.z-b.z));
  let bank=banks.find(point=>clearLine(player,point)),path=[];
  if(!bank&&banks.length)path=detour(player,node=>{
    bank=banks.find(point=>Math.hypot(node.x-point.x,node.z-point.z)<14&&clearLine(node,point));
    return !!bank;
  });
  if(!bank){App.toast("다른 쪽 물가로 가서 흔적을 살펴봐요.");return;}
  journey={spot,points:[...path,bank]};
  $("#worldGuide").textContent="멈추기";$("#worldStatus").textContent="생물의 흔적까지 걸어가요.";$("#worldStatus").hidden=false;
}
function stepJourney(dt){
  const target=journey.points[0],dx=target.x-player.x,dz=target.z-player.z,d=Math.hypot(dx,dz);
  if(d<.12){journey.points.shift();if(!journey.points.length){if(journey.spot)look(journey.spot);else enterTrail(journey.gate);}return;}
  const step=Math.min(d,GUIDE_SPEED*dt);
  const nx=player.x+dx*step/d,nz=player.z+dz*step/d;
  if(!walkable(nx,nz)){clearJourney();App.toast("길이 막혔어요. 목적지를 다시 눌러 주세요.");return;}
  player.x=nx;player.z=nz;
  const want=Math.atan2(-dx,-dz);
  player.yaw+=Math.atan2(Math.sin(want-player.yaw),Math.cos(want-player.yaw))*Math.min(1,dt*10);
}
// ---------- 생물 자리 ----------
// Model origins and bank-side observation points are distinct at the water's edge.
function creekHabitat(model,x,offset=.65){
  const c=creekLocation(x),at=[x+c.nx*offset,c.z+c.nz*offset];
  return {model,at,bank:[x+c.nx*(geoMap.creekWidth(x)+1),c.z+c.nz*(geoMap.creekWidth(x)+1)]};
}
const reedsAt=geoMap.point(144,176);
const habitats={
  soebaengno:{...creekHabitat("egret",bridgeX-10),elevation:.05},
  pirami:creekHabitat("chubs",trailPoints.midstream[0],0),
  gaje:creekHabitat("crayfish",trailPoints.valley[0]),
  sudal:creekHabitat("otter",trailPoints.mouth[0]),
  gaegaebi:{model:"warbler",at:reedsAt,bank:reedsAt,elevation:height(...reedsAt)},
  yeonkkot:{model:"lotus",at:[POND.x,POND.z-POND.rz*.82],bank:[POND.x,POND.z-POND.rz-.65],elevation:-.55},
  ingeo:{model:"carp",at:[PIER.x0+4,PIER.z+PIER.hw+1],bank:[PIER.x0+4,PIER.z+PIER.hw-.8],elevation:WATER_LEVEL}
};
function makeResident(h){
  const [x,z]=h.at,y=h.elevation??WATER_LEVEL;
  const host=new THREE.Group();host.position.set(x,y,z);scene.add(host);
  const terrain={waterLevel:()=>0,height:()=>groundY(x,z)-y,ledgeY:-.06};
  if(h.model==="crayfish"||h.model==="egret"){
    const mat=new THREE.MeshStandardMaterial({color:"#c5beab",map:painted.stone,roughness:.89});
    RiverScenery.wetStone(mat,WATER_LEVEL);
    const stone=new THREE.Mesh(RiverAssets.geometry("stone"),mat);
    stone.castShadow=stone.receiveShadow=true;
    stone.scale.set(.76,.29,.61);stone.position.y=h.model==="egret"?-.26:-.33;host.add(stone);
  }
  const animal=BridgeModels[h.model](host,0,0,terrain);
  // Bridge models report their focus in host coordinates except those using getWorldPosition.
  if(!["egret","lotus","warbler"].includes(h.model)){
    const local=animal.focus,point=new THREE.Vector3();
    animal.focus=()=>host.localToWorld(point.copy(local()));
  }
  animal.animate(0);return {host,animal};
}
// Along the creek, place the animal relative to the same curved centreline as the water mesh.
const streamX={beodeulchi:286,gaetbeodeul:264,daseulgi:278.5,gangdorae:291,dorongnyong:270,norang:281,
  galgyeoni:204,mireo:222,dalppuri:198,haru:217,nalodorae:232,muljamjari:208,
  waegari:172,huinbyam:163,mulchongsae:179,gomari:193,sogeumjaengi:188.8,nuchi:63,baemjangeo:73,gamaugi:59};
function creekLocation(x){
  const i=channel.findIndex(p=>p.x<=x),a=channel[i-1],b=channel[i];
  const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);
  const z=a.z+(x-a.x)*dz/dx;
  return {x,z,nx:dz/d,nz:-dx/d,level:WATER_LEVEL};
}
function wildlifeSite(sp,zone,i){
  const id=sp.id;
  if(streamX[id]){
    const c=creekLocation(streamX[id]);
    const wet=sp.cat==="fish"||WorldWildlife.swimmers.has(id)||["sogeumjaengi","haru","gangdorae","nalodorae","daseulgi","waegari"].includes(id);
    const bank=[c.x+c.nx*4.4,c.z+c.nz*4.4],off=sp.cat==="fish"?.08:wet?.45:3.7;
    const at=[c.x+c.nx*off,c.z+c.nz*off];
    const stone=["daseulgi","gangdorae","nalodorae","haru","waegari","dorongnyong","norang","gamaugi"].includes(id);
    const perch=id==="mulchongsae";
    return {at,bank,elevation:wet?c.level:groundY(...at),stone,perch,submerged:wet&&sp.cat==="bug"&&id!=="sogeumjaengi"};
  }
  if(zone==="nakdong"){
    // Spread both rows along the submerged end of the pier, leaving the carp its own spot.
    const side=i%2?1:-1,row=Math.floor((i-1)/2);
    const x=PIER.x0+1.15+row*2.27+(side===1&&row>0?2.27:0);
    return {at:[x,PIER.z+side*(PIER.hw+1.15)],bank:[x,PIER.z+side*(PIER.hw-.9)],elevation:WATER_LEVEL};
  }
  if(zone==="wetland"){
    const angle=-2.30+i*.49,c=Math.cos(angle),d=Math.sin(angle);
    const bank=[POND.x+c*(POND.rx+1.4),POND.z+d*(POND.rz+1.4)];
    const at=sp.id==="budeul"?[POND.x+c*POND.rx*.83,POND.z+d*POND.rz*.83]:bank;
    return {at,bank,elevation:at===bank?groundY(...at):-.55};
  }
  const at=({galdae:[122,183],eoksae:[154,165],gasibak:[146,207],gorani:[163,191],keungireogi:[124,210]})[id];
  const position=geoMap.point(...at);
  return {at:position,bank:position,elevation:groundY(...position)};
}
const tracks={fish:"물결",bird:"깃털",bug:"작은 자국",frog:"물가 흔적",mammal:"발자국",plant:"잎사귀"};
function makeSpots(){
  const clues=Object.fromEntries(Object.entries(tracks).map(([cat,hint])=>[cat,labelTex(hint,{bg:"#f2f5dc",border:"#71866e"})]));
  const feather=canvasTex(128,256,ctx=>{
    ctx.strokeStyle="#857969";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(43,245);ctx.quadraticCurveTo(68,127,80,10);ctx.stroke();
    for(let j=0;j<92;j++){
      const t=j/92,y=232-219*t,x=46+35*t,w=32*Math.sin(Math.PI*t)**.65;
      for(const side of [-1,1]){
        ctx.strokeStyle=j%5===0?"#887f71":side===1?"#c1b5a0":"#e0d8ca";ctx.lineWidth=3.4;
        ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+side*w*.7,y-7,x+side*w*(side===1?.64:1),y-19);ctx.stroke();
      }
    }
  });
  const plume=new THREE.Mesh(new THREE.PlaneGeometry(.33,.62),new THREE.MeshStandardMaterial({map:feather,alphaTest:.25,roughness:.9,side:THREE.DoubleSide}));
  plume.rotation.set(-1.42,.12,-.41);plume.position.y=.08;
  const prints=new THREE.Group(),printShape=new THREE.SphereGeometry(1,9,6),mud=new THREE.MeshStandardMaterial({color:"#716550",roughness:.98});
  for(let j=0;j<6;j++){
    const mark=new THREE.Mesh(printShape,mud);mark.scale.set(.053,.009,.081);
    mark.position.set((j%2-.5)*.16,.019,j*.103-.26);mark.rotation.y=.25*(j%2?1:-1);prints.add(mark);
  }
  const tuft=new THREE.Mesh(RiverScenery.grassTuft(),new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}));tuft.scale.setScalar(.52);
  const signsOfLife={bird:plume,mammal:prints,bug:prints,frog:prints,plant:tuft};
  const ringShape=new THREE.RingGeometry(.57,.60,40),ringMat=new THREE.MeshBasicMaterial({color:"#ffe066",transparent:true,opacity:.53,depthWrite:false});
  for(const zone of ZONES){
    WorldWildlife.atSite(zone.id).forEach((sp,i)=>{
      const original=habitats[sp.id],h=original||wildlifeSite(sp,zone.id,i);
      const resident=original?makeResident(h):WorldWildlife.resident(scene,sp,h,painted.stone);
      let [x,z]=h.bank;
      if(!walkable(x,z)){
        let bank;
        for(let r=.4;r<=6&&!bank;r+=.4)for(let j=0;j<20&&!bank;j++){
          const angle=j*Math.PI/10,px=x+r*Math.cos(angle),pz=z+r*Math.sin(angle);
          if(walkable(px,pz))bank=[px,pz];
        }
        if(bank)[x,z]=bank;
      }
      const g=new THREE.Group();g.position.set(x,groundY(x,z),z);
      const ring=new THREE.Mesh(ringShape,ringMat.clone());ring.rotation.x=-Math.PI/2;ring.position.y=.04;g.add(ring);
      const nameMap=labelTex(sp.name,{border:CATEGORIES[sp.cat].color}),label=markerLabel(clues[sp.cat]);
      const bounds=new THREE.Box3().setFromObject(resident.animal.root);
      const anchor=new THREE.Vector3(h.at[0]-x,Math.max(.42,bounds.max.y+.25-g.position.y),h.at[1]-z);
      const clue=signsOfLife[sp.cat]?.clone();if(clue)g.add(clue);
      g.add(label);scene.add(g);
      spots.push({resident,sp:sp.id,zone:zone.id,x,z,g,ring,clue,label,nameMap,hintMap:clues[sp.cat],anchor,phase:i*2.4});
    });
  }
  refreshSpots();
}
function refreshSpots() {
  spots.forEach((s) => {
    const got = found.has(s.sp);
    if(s.clue)s.clue.visible=!got;
    s.label.material.map=got?s.nameMap:s.hintMap;
    s.ring.material.color.set(got ? "#9be08a" : "#ffe066");
  });
}

// ---------- 미니맵 ----------
function drawMiniBase() {
  const c=document.createElement("canvas");c.width=810;c.height=608;
  const ctx=c.getContext("2d"),scale=c.width/WX;
  ctx.scale(scale,scale);
  const path=pts=>{ctx.beginPath();pts.forEach(([x,z],i)=>i?ctx.lineTo(x,z):ctx.moveTo(x,z));};
  function stroke(pts,color,width){path(pts);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();}
  ctx.lineJoin="round";ctx.lineCap="round";ctx.fillStyle="#f2efe8";ctx.fillRect(0,0,WX,WZ);
  path([[0,0],...railWay.points,[0,WZ]]);ctx.fillStyle="#dcebc9";ctx.fill();
  path([[0,-10],...geoMap.shore,[0,WZ+18]]);ctx.fillStyle="#91c9e6";ctx.fill();
  ctx.save();path([[WX,-10],...geoMap.shore,[WX,WZ+18]]);ctx.clip();
  const bankA=[],bankB=[];
  channel.forEach((p,i)=>{
    const a=channel[Math.max(0,i-1)],b=channel[Math.min(channel.length-1,i+1)],d=Math.hypot(b.x-a.x,b.z-a.z),w=geoMap.creekWidth(p.x);
    const dx=(b.z-a.z)*w/d,dz=(a.x-b.x)*w/d;bankA.push([p.x+dx,p.z+dz]);bankB.push([p.x-dx,p.z-dz]);
  });
  const creekPoints=channel.map(p=>[p.x,p.z]);
  stroke(creekPoints,"#c3deaf",7.7);path([...bankA,...bankB.reverse()]);ctx.fillStyle="#91c9e6";ctx.fill();ctx.restore();
  ctx.beginPath();ctx.ellipse(POND.x,POND.z,POND.rx,POND.rz,0,0,7);ctx.fill();
  ctx.fillStyle="#c29970";ctx.fillRect(PIER.x0,PIER.z-PIER.hw,PIER.x1-PIER.x0,PIER.hw*2);
  function area(ring,color){path(ring);ctx.closePath();ctx.fillStyle=color;ctx.fill();}
  for(const school of geoMap.schools)area(school.campus,"#dee8e8");
  for(const field of geoMap.fields)area(field,"#d9c8a9");
  for(const building of geoMap.buildings){
    area(building.ring,schoolKinds.has(building.kind)?"#97abb7":building.kind==="tower"?"#c9c4b8":"#d9d2c6");
  }
  for(const {points,kind,width} of [...geoMap.ways].sort((a,b)=>(a.kind==="viaduct")-(b.kind==="viaduct"))){
    stroke(points,kind==="rail"?"#868680":"#cfcabf",width+.5);
    stroke(points,kind==="avenue"?"#ffdf87":kind==="rail"?"#f8f6ee":"#fffefa",width-.25);
    if(kind==="rail"){ctx.setLineDash([2.3,1.6]);stroke(points,"#8b8983",1.2);ctx.setLineDash([]);}
  }
  for(const line of trailLines)stroke(line.map(id=>trailPoints[id]),"#ad8446",.9);
  for(const stop of geoMap.transit){
    const [x,z]=stop.loc;ctx.beginPath();ctx.arc(x,z,1.65,0,Math.PI*2);ctx.fillStyle=stop.kind==="rail"?"#677c8c":"#539957";ctx.fill();
  }
  miniBase=c;
}
function drawMini() {
  const mm=$("#minimap"),ctx=mm.getContext("2d"),W=mm.width,H=mm.height;
  const state=[player.x,player.z,player.yaw,journey?.gate?.id,found.size,mapExpanded,mm.clientWidth].join("|");
  if(state===lastMiniState)return;
  lastMiniState=state;
  ctx.drawImage(miniBase,0,0,W,H);
  // Draw symbols in display pixels so the map can expand without ballooning the markers.
  const unit=W/(mm.clientWidth||200),sx=W/WX/unit,sz=H/WZ/unit;
  ctx.save();ctx.scale(unit,unit);
  function caption(text,px,py,size,color){
    const [x,z]=geoMap.point(px,py);
    ctx.font="600 "+size+"px "+koreanType;ctx.textAlign="center";ctx.lineWidth=3;
    ctx.strokeStyle="#fffdf3";ctx.strokeText(text,x*sx,z*sz);ctx.fillStyle=color;ctx.fillText(text,x*sx,z*sz);
  }
  if(mapExpanded){
    spots.forEach(s=>{ctx.fillStyle=found.has(s.sp)?"#33855a":"#dfaf45";ctx.beginPath();ctx.arc(s.x*sx,s.z*sz,1.5,0,7);ctx.fill();});
    const size=Math.min(13,Math.max(9,mm.clientWidth/38));
    for(const school of geoMap.schools){
      const [x,z]=school.loc;caption(school.name,x/WX*810+(school===geoMap.schools[2]?20:0),z/WZ*608+(school===geoMap.schools[2]?29:-14),size,"#36546d");
    }
    for(const stop of geoMap.transit){
      const [x,z]=stop.loc;caption(stop.name,x/WX*810+22,z/WZ*608+22,size-1,"#526555");
    }
    caption("화명생태공원",123,365,size,"#476747");
    caption("철도",236,375,size,"#5c5b56");caption("화명고가교",388,447,size,"#686558");
    caption("대천천",356,165,size,"#246377");
  }else caption("대천천",355,168,9,"#246377");
  caption("낙동강",53,152,mapExpanded?13:9,"#246377");
  caption("북 ↑",760,48,mapExpanded?12:9,"#324943");
  for(const [i,gate] of stations.entries()){
    ctx.beginPath();ctx.arc(gate.x*sx,gate.z*sz,mapExpanded?7:2.65,0,2*Math.PI);
    ctx.fillStyle=journey?.gate===gate?"#a85622":"#326650";ctx.strokeStyle="#fffdf2";ctx.lineWidth=1.1;ctx.fill();ctx.stroke();
    if(mapExpanded){
      ctx.font="bold 10px sans-serif";ctx.textAlign="center";ctx.fillStyle="white";ctx.fillText(String(i+1),gate.x*sx,gate.z*sz+3.4);
    }
  }
  ctx.translate(player.x*sx,player.z*sz);ctx.rotate(-player.yaw);
  ctx.fillStyle="#e7672a";ctx.strokeStyle="#fff";ctx.lineWidth=1.5;
  ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(4.6,4.3);ctx.lineTo(0,2);ctx.lineTo(-4.6,4.3);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
}

// ---------- 이동 ----------
function bridgeCoords(x,z){
  const dx=x-bridgeX,dz=z-bridgeZ,c=Math.cos(bridgeAngle),s=Math.sin(bridgeAngle);
  return {x:c*dx-s*dz,z:s*dx+c*dz};
}
function walkable(x, z) {
  if (z < 2 || z > WZ - 2 || x > WX - 2) return false;
  const local=bridgeCoords(x,z);
  if(Math.abs(local.z)<7.25&&Math.abs(Math.abs(local.x)-2.42)<.46)return false;
  const onPier = x > PIER.x0 && x < PIER.x1 + 2 && Math.abs(z - PIER.z) < PIER.hw - 0.4;
  if (x < riverEdge(z) - 2 && !onPier) return false;
  const onBridge=Math.abs(local.x)<2.1&&Math.abs(local.z)<10;
  if(!onBridge&&!onPier&&(inPond(x,z)||terrainY(x,z)<WATER_LEVEL+.025))return false;
  for (const b of BLOCKERS) if (insideBuilding(b,x,z,.32)) return false;
  for (const t of TREES) if (Math.abs(t[0] - x) < 1.2 && Math.abs(t[1] - z) < 1.2 && Math.hypot(t[0] - x, t[1] - z) < 0.55 * t[2] + 0.35) return false;
  return true;
}
function groundY(x, z) {
  const onPier=x>=PIER.x0&&x<=PIER.x1&&Math.abs(z-PIER.z)<=PIER.hw;
  const pier=onPier ? .325 : -Infinity;
  const span=Math.abs(z-bridgeZ);
  if(Math.abs(x-bridgeX)<=2.5&&span<=12){
    return Math.max(terrainY(x,z),bridgeTop(span));
  }
  const field=geoMap.fields.some(ring=>insideRing(ring,x,z,0));
  return Math.max(terrainY(x,z)+(field ? .035 : 0),pier);
}

function update(dt) {
  let fwd = 0, turn = 0;
  if (keys.has("f")) fwd += 1;
  if (keys.has("b")) fwd -= 1;
  if (keys.has("l")) turn += 1;
  if (keys.has("r")) turn -= 1;
  if (joy.active) { fwd += -joy.y; turn += -joy.x * 0.9; }
  if ((fwd || turn)&&journey)clearJourney();
  if(journey){stepJourney(dt);if(!running)return;}
  player.yaw += turn * TURN * dt;
  const speed = SPEED * THREE.MathUtils.clamp(fwd,-1,1) * (fwd < 0 ? 0.6 : 1);
  if (speed) {
    const nx = player.x - Math.sin(player.yaw) * speed * dt, nz = player.z - Math.cos(player.yaw) * speed * dt;
    if (walkable(nx, nz)) { player.x = nx; player.z = nz; }
    else if (walkable(nx, player.z)) player.x = nx;
    else if (walkable(player.x, nz)) player.z = nz;
  }
  player.y = groundY(player.x, player.z);

  const student=explorer.root;
  student.position.set(player.x, player.y, player.z);
  student.rotation.y = player.yaw + Math.PI;
  explorer.pose(0,groundY,dt);

  const portal=stations.find(g=>Math.hypot(g.x-player.x,g.z-player.z)<1.9);
  if(blockedGate&&!stations.some(g=>g.id===blockedGate&&Math.hypot(g.x-player.x,g.z-player.z)<3.5))blockedGate=null;
  if(speed&&!journey&&portal&&portal.id!==blockedGate&&!$("#speciesDialog").open){enterTrail(portal);return;}

  // 가까운 생물
  let best = null, bd = NEAR;
  spots.forEach((s) => { const d = Math.hypot(s.x - player.x, s.z - player.z); if (d < bd) { bd = d; best = s; } });
  if (best !== nearSpot) {
    nearSpot = best;
    const btn = $("#lookBtn");
    btn.hidden = !best;
    if (best) btn.textContent = found.has(best.sp) ? `🔍 ${byId[best.sp].name} 다시 보기` : "🔍 살펴보기";
  }

  // 지금 있는 장소
  let zone = null, zd = 34;
  ZONES.forEach((z) => { const [zx,zz]=trailPoints[z.id]; const d = Math.hypot(zx - player.x, zz - player.z); if (d < zd) { zd = d; zone = z; } });
  const atSchool=Math.hypot(player.x-trailPoints.school[0],player.z-trailPoints.school[1])<9;
  if(atSchool){
    if(currentZone!=="school"){
      currentZone="school";const banner=$("#zoneBanner");
      banner.innerHTML="<b>화명초등학교 앞</b><span>대천천을 따라 화명교 쪽으로 걸어가요.</span>";
      banner.style.setProperty("--r","#55745d");banner.classList.add("show");
    }
    return;
  }
  if (zone !== currentZone) {
    currentZone = zone;
    const b = $("#zoneBanner");
    if (zone) {
      const list = WorldWildlife.atSite(zone.id);
      const got = list.filter((s) => found.has(s.id)).length;
      b.innerHTML = `<b>${zone.icon} ${esc(zone.name)}</b><span>${esc(zone.intro)}</span><em>찾은 생물 ${got} / ${list.length}</em>`;
      b.style.setProperty("--r", RIVERS[zone.river].color);
      b.classList.add("show");
    } else b.classList.remove("show");
  }
}

const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
function updateCamera(dt, snap = false) {
  const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw);
  let tp, tl;
  if (view === "first") {
    const eyeY = player.y + 1.45;
    tp = new THREE.Vector3(player.x + fx * 0.3, eyeY, player.z + fz * 0.3);
    const cp = Math.cos(player.pitch);
    tl = new THREE.Vector3(tp.x + fx * cp * 10, eyeY + Math.sin(player.pitch) * 10, tp.z + fz * cp * 10);
    explorer.root.visible = false;
  } else {
    const dist = 4.25, h = 2.12 - player.pitch * 4;
    tp = new THREE.Vector3(player.x - fx * dist + Math.cos(player.yaw) * 0.6, player.y + h, player.z - fz * dist - Math.sin(player.yaw) * 0.6);
    // 나무에 가리지 않게 카메라를 앞으로 당기기
    const hx = player.x, hy = player.y + 1.7, hz = player.z;
    let tMin = 1;
    for (const [x, z, s, y] of TREES) {
      if (Math.abs(x - hx) > 9 || Math.abs(z - hz) > 9) continue;
      const cx = x, cy = y + 4 * s, cz = z, r = 2.6 * s;
      const dx = tp.x - hx, dy = tp.y - hy, dz = tp.z - hz;
      const fx2 = hx - cx, fy2 = hy - cy, fz2 = hz - cz;
      const a = dx * dx + dy * dy + dz * dz, b = 2 * (fx2 * dx + fy2 * dy + fz2 * dz), c = fx2 * fx2 + fy2 * fy2 + fz2 * fz2 - r * r;
      const disc = b * b - 4 * a * c;
      if (disc > 0) { const t1 = (-b - Math.sqrt(disc)) / (2 * a); if (t1 > 0 && t1 < tMin) tMin = t1; else if (c < 0) tMin = Math.min(tMin, 0.25); }
    }
    tMin=Math.min(tMin,RiverScenery.clearance(walls,new THREE.Vector3(hx,hy,hz),tp,.12,.15));
    if (tMin < 1) { const k2 = Math.max(.02, tMin - .06); tp.set(hx + (tp.x - hx) * k2, hy + (tp.y - hy) * k2, hz + (tp.z - hz) * k2); }
    const ground = groundY(tp.x, tp.z) + 0.8; if (tp.y < ground) tp.y = ground;
    tl = new THREE.Vector3(player.x + fx * 3, player.y + 1.5 + player.pitch * 3, player.z + fz * 3);
    explorer.root.visible = true;
  }
  const k = snap ? 1 : Math.min(1, dt * (view === "first" ? 20 : 6));
  camPos.lerp(tp, k); camLook.lerp(tl, k);
  if (snap) { camPos.copy(tp); camLook.copy(tl); }
  camera.position.copy(camPos); camera.lookAt(camLook);
  sun.position.set(player.x - 60, 110, player.z + 50); sun.target.position.set(player.x, 0, player.z);
}

function look(s) {
  clearInput();
  if(observing||gateDialog.open||$("#speciesDialog").open)return;
  observing={spot:s,start:clock.elapsedTime};
  $("#lookBtn").hidden=true;
  $("#worldStatus").textContent=byId[s.sp].name+" 관찰 중…";$("#worldStatus").hidden=false;
  nearSpot = undefined; currentZone = undefined;
}

// ---------- 루프 ----------
function frame() {
  frameId=0;if (!running||document.hidden) return;
  const dt = Math.min(0.05, clock.getDelta()), t = clock.elapsedTime;
  if (!observing&&!gateDialog.open&&!$("#speciesDialog").open && !$("#exStart").classList.contains("show")) update(dt);
  if(!running)return;
  if(!observing)updateCamera(dt);
  waterTime.value=t;
  spots.forEach((s) => {
    const d=Math.hypot(s.x-player.x,s.z-player.z);
    s.resident.host.visible=d<48;
    if(s.resident.host.visible)s.resident.animal.animate(t);
    s.g.visible=!observing&&d<28;
    s.ring.scale.setScalar(1 + Math.sin(t * 3 + s.phase) * 0.08);

  });
  waterOpacity.value=observing?.23:1;
  if(observing){
    const {spot}=observing;
    explorer.root.visible=false;
    WorldWildlife.closeup(spot.resident.animal,byId[spot.sp],camera,camera.position,observationPoint);
    camera.lookAt(observationPoint);
  }else{
    positionLabels();reflectBank(t);
  }
  renderer.render(scene, camera);
  drawMini();
  if(observing&&t-observing.start>=2.6){
    const id=observing.spot.sp;
    observing=null;$("#worldStatus").hidden=true;nearSpot=undefined;
    openSpecies(id,{discover:true});
  }
  frameId=requestAnimationFrame(frame);
}

// Label sizes and collision tests use CSS pixels, including on a high-DPI tablet.
const observationPoint=new THREE.Vector3(),labelPoint=new THREE.Vector3(),labelUp=new THREE.Vector3(),headPixel=new THREE.Vector3(),footPixel=new THREE.Vector3(),labelCandidates=[];
function positionLabels(){
  const w=renderer.domElement.clientWidth,h=renderer.domElement.clientHeight;
  if(!w||!h)return;
  camera.updateMatrixWorld();labelCandidates.length=0;
  const worldPerPixel=2*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))/h;
  let characterBox=null;
  if(view==="third"){
    explorer.root.getWorldPosition(footPixel);headPixel.copy(footPixel);headPixel.y+=1.70;
    const distance=-headPixel.clone().applyMatrix4(camera.matrixWorldInverse).z;
    if(distance>.25){
      headPixel.project(camera);footPixel.project(camera);
      const x=(1+headPixel.x)*w/2,r=.33/(distance*worldPerPixel)+3;
      characterBox={left:x-r,right:x+r,top:(1-headPixel.y)*h/2-4,bottom:(1-footPixel.y)*h/2};
    }
  }
  labelUp.set(0,1,0).applyQuaternion(camera.quaternion);
  for(const spot of spots){
    const label=spot.label;label.visible=false;
    if(!spot.g.visible)continue;
    if(found.has(spot.sp))label.position.copy(spot.anchor);else label.position.set(0,.85,0);
    label.getWorldPosition(labelPoint);
    if(RiverScenery.clearance(walls,camera.position,labelPoint,0,0)<1)continue;
    labelPoint.applyMatrix4(camera.matrixWorldInverse);
    const depth=-labelPoint.z;
    if(depth<.6||depth>29)continue;
    const aspect=label.material.map.userData.aspect;
    const px=Math.min(30-7*smooth(6,24,depth),(w-16)/aspect);
    label.scale.set(px*aspect*depth*worldPerPixel,px*depth*worldPerPixel,1);
    labelPoint.applyMatrix4(camera.projectionMatrix);
    const x=(labelPoint.x+1)*w/2,y=(1-labelPoint.y)*h/2;
    const left=x-px*aspect/2,right=x+px*aspect/2;
    let top=y-px/2,bottom=y+px/2;
    if(characterBox&&left<characterBox.right&&right>characterBox.left&&top<characterBox.bottom&&bottom>characterBox.top){
      const lift=bottom-characterBox.top+3;label.position.addScaledVector(labelUp,lift*depth*worldPerPixel);top-=lift;bottom-=lift;
    }
    if(left<2||top<2||right>w-2||bottom>h-2)continue;
    labelCandidates.push({label,depth,left,top,right,bottom,near:spot===nearSpot});
  }
  labelCandidates.sort((a,b)=>Number(b.near)-Number(a.near)||a.depth-b.depth);
  const occupied=[];
  for(const item of labelCandidates){
    if(occupied.some(b=>item.left<b.right+5&&item.right>b.left-5&&item.top<b.bottom+4&&item.bottom>b.top-4))continue;
    item.label.visible=true;occupied.push(item);
  }
}

function resize() {
  const r = wrap.getBoundingClientRect();
  if(!r.width||!r.height)return;
  renderer.setSize(r.width, r.height);
  camera.aspect = r.width / r.height; camera.updateProjectionMatrix();
  camera.fov = r.width < r.height ? 70 : 60; camera.updateProjectionMatrix();
}

// ---------- 입력 ----------
const KEYMAP = { ArrowUp: "f", w: "f", W: "f", ArrowDown: "b", s: "b", S: "b", ArrowLeft: "l", a: "l", A: "l", ArrowRight: "r", d: "r", D: "r" };
function setView(v) {
  view = v;
  $("#viewBtn").textContent = v === "first" ? "🧍 3인칭으로 보기" : "👀 1인칭으로 보기";
  try { localStorage.setItem("ecomap.view", v); } catch {}
}
function bindInput() {
  window.addEventListener("keydown", (e) => {
    if (!running || observing || gateDialog.open || $("#speciesDialog").open || $("#exStart").classList.contains("show") || e.target.closest("input, textarea, select")) return;
    const k = KEYMAP[e.key];
    if (k) { e.preventDefault();if(journey)clearJourney();keys.add(k); }
    if ((e.key === "Enter" || e.key === " " || e.key === "e" || e.key === "E") && nearSpot && !e.target.closest("button")) { e.preventDefault(); look(nearSpot); }
    if (e.key === "v" || e.key === "V") setView(view === "first" ? "third" : "first");
  });
  window.addEventListener("keyup", (e) => { const k = KEYMAP[e.key]; if (k) keys.delete(k); });
  window.addEventListener("blur", clearInput);

  // 끌어서 둘러보기 / 눌러서 이동
  const cv = renderer.domElement;
  let drag = null;
  const ray = new THREE.Raycaster();
  cv.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, id: e.pointerId }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener("pointermove", (e) => {
    if (observing||gateDialog.open||!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
    player.yaw -= dx * 0.006;
    player.pitch = Math.max(-0.6, Math.min(0.5, player.pitch - dy * 0.004));
  });
  cv.addEventListener("pointerup", (e) => {
    if (!drag||observing||gateDialog.open) {drag=null;return;}
    const moved = Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy);
    drag = null;
    if (moved > 8) return;
    const r = cv.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
    const targets = spots.filter(s=>s.g.visible).flatMap((s) => [s.label,s.ring,...(s.clue?.visible?(s.clue.isMesh?[s.clue]:s.clue.children):[])].map((o) => (o.userData.spot = s, o))).filter((o) => o.visible !== false);
    const hit = ray.intersectObjects([...targets,...signs.filter(s=>s.visible)], false)[0];
    let resident=null,nearest=hit?.distance??Infinity;
    for(const s of spots){
      if(!s.resident.host.visible)continue;
      const part=ray.intersectObject(s.resident.animal.root,true)[0];
      if(part&&part.distance<nearest){nearest=part.distance;resident=s;}
    }
    if(resident){approachSpot(resident);return;}
    if (hit) {
      if(hit.object.userData.gate){guideTo(hit.object.userData.gate);return;}
      approachSpot(hit.object.userData.spot);
    }
  });

  // 조이스틱 (휴대폰·태블릿)
  const pad = $("#joystick"), knob = pad.querySelector(".knob");
  const setJoy = (e) => {
    const r = pad.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let dx = (e.clientX - cx) / (r.width / 2), dy = (e.clientY - cy) / (r.height / 2);
    const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
    joy.x = Math.abs(dx) < 0.15 ? 0 : dx; joy.y = Math.abs(dy) < 0.15 ? 0 : dy;
    knob.style.transform = `translate(${dx * 34}px, ${dy * 34}px)`;
  };
  pad.addEventListener("pointerdown", (e) => { e.preventDefault(); pad.setPointerCapture(e.pointerId); joy.active = true;if(journey)clearJourney();setJoy(e); });
  pad.addEventListener("pointermove", (e) => joy.active && setJoy(e));
  const end = () => { joy.active = false; joy.x = joy.y = 0; knob.style.transform = ""; };
  ["pointerup", "pointercancel", "lostpointercapture"].forEach((ev) => pad.addEventListener(ev, end));

  $("#worldDestination").replaceChildren(new Option("장소 고르기",""),...stations.map((g,i)=>new Option((i+1)+". "+g.name,g.id)));
  const destination=$("#worldDestination");
  destination.options[0].disabled=true;
  destination.onchange=()=>{
    guideTo(stations.find(g=>g.id===destination.value));
    if(running)cv.focus({preventScroll:true});
  };
  $("#worldGuide").onclick=()=>{
    if(journey)clearJourney();
    else if(destination.value)guideTo(stations.find(g=>g.id===destination.value));
    else {destination.focus();App.toast("먼저 가고 싶은 장소를 골라 주세요.");return;}
    cv.focus({preventScroll:true});
  };
  cv.tabIndex=0;cv.setAttribute("aria-label","물길 전체 탐험. 방향키로 걷고 표지판에 다가가세요.");
  $("#worldMapSize").onclick=()=>{
    mapExpanded=!mapExpanded;
    $("#minimap").parentElement.classList.toggle("map-open",mapExpanded);
    $("#worldMapSize").setAttribute("aria-expanded",String(mapExpanded));
    $("#worldMapSize").textContent=mapExpanded?"지도 접기":"지도 크게 보기";
    drawMini();
  };
  $("#minimap").onclick=e=>{
    const r=e.currentTarget.getBoundingClientRect();
    const nearest=stations.map(g=>({gate:g,d:Math.hypot(g.x/WX*r.width+r.left-e.clientX,g.z/WZ*r.height+r.top-e.clientY)})).sort((a,b)=>a.d-b.d)[0];
    if(nearest.d<=15){guideTo(nearest.gate);cv.focus({preventScroll:true});}
  };
  $("#lookBtn").addEventListener("click", () => nearSpot && look(nearSpot));
  $("#viewBtn").addEventListener("click", () => setView(view === "first" ? "third" : "first"));
  $("#exGo").addEventListener("click", () => { $("#exStart").classList.remove("show");cv.focus({preventScroll:true}); });
  $("#exHelp").addEventListener("click", () => {if(observing)return;clearInput();$("#exStart").classList.add("show");});
}

function init() {
  if (inited) return;
  inited = true;
  wrap = $("#explore3d");
  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  wrap.appendChild(renderer.domElement);
  scene = new THREE.Scene();
  scene.fog = new THREE.Fog("#dcecf6", 140, 820);
  camera = new THREE.PerspectiveCamera(60, 1, 0.1, 2000);
  clock = new THREE.Clock();
  const loader=new THREE.TextureLoader();
  for(const [key,url] of Object.entries(BridgeArt)){
    const texture=loader.load(url);texture.colorSpace=THREE.SRGBColorSpace;
    texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
    if(["grass","dirt","pebbles","stone","sky"].includes(key))texture.wrapS=texture.wrapT=THREE.MirroredRepeatWrapping;
    painted[key]=texture;
  }
  makeSky(); makeGround(); makeTown(); makeSpots(); makeVegetation(); makeSigns();
  explorer=BridgeModels.explorer(scene);
  drawMiniBase();
  bindInput();
  try { setView(localStorage.getItem("ecomap.view") || "third"); } catch { setView("third"); }
  player.y = groundY(player.x, player.z);
  resize();
  updateCamera(0, true);
  window.addEventListener("resize", () => running && resize());
  $("#exLoading").remove();
}

document.addEventListener("tab-shown", (e) => {
  if (e.detail === "walk") {
    try { init(); } catch (err) { inited = false; console.error(err); $("#exLoading").textContent = "3D 탐험을 열 수 없어요. 다른 브라우저(크롬·엣지·사파리 최신)로 열어 주세요."; return; }
    resize();syncEntry();
    if (!running&&!document.hidden) {running=true;clock.getDelta();frameId=requestAnimationFrame(frame);}
  } else if(inited){running=false;observing=null;if(gateDialog.open)gateDialog.close("stay");cancelAnimationFrame(frameId);frameId=0;clearInput();}
});
document.addEventListener("visibilitychange",()=>{
  if(!inited||!$("#tab-walk").classList.contains("active"))return;
  if(document.hidden){running=false;cancelAnimationFrame(frameId);frameId=0;clearInput();}
  else if(!running){running=true;clock.getDelta();frameId=requestAnimationFrame(frame);}
});
document.addEventListener("found-changed", () => { if (inited) { refreshSpots(); currentZone = undefined; } });
// 모듈은 다른 스크립트보다 늦게 실행될 수 있어서, 이미 탐험 탭이면 바로 시작
if (document.querySelector("#tab-walk.active")) document.dispatchEvent(new CustomEvent("tab-shown", { detail: "walk" }));

})();
