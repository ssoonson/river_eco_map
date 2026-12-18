// Shared riparian trees, grass, wet stone and sky used on both walking maps.
window.RiverScenery=(()=>{
  const T=THREE;
  function willows(parent,sites,foliage,clock,detail="reference"){
    const full=detail==="reference",far=detail==="far";
    const barkPos=[],barkColor=[],indices=[],crowns=[],leaves=[];
    let seed=749137;
    const random=()=>((seed=seed*16807%2147483647)/2147483647);
    const color=new T.Color(),v=(x,y,z)=>new T.Vector3(x,y,z);
    function limb(points,radii,sides){
      const curve=new T.CatmullRomCurve3(points),steps=(points.length-1)*(full?3:1);
      if(!full)sides=Math.max(3,Math.ceil(sides*(far?.40:.72)));
      const frames=curve.computeFrenetFrames(steps,false),base=barkPos.length/3;
      for(let i=0;i<=steps;i++){
        const t=i/steps,c=curve.getPointAt(t),u=t*(radii.length-1),k=Math.min(Math.floor(u),radii.length-2);
        const radius=T.MathUtils.lerp(radii[k],radii[k+1],u-k);
        for(let j=0;j<sides;j++){
          const a=j*2*Math.PI/sides,r=radius*(1+.095*Math.sin(3*a+.5*t)+.045*Math.cos(5*a-t));
          const p=c.clone().addScaledVector(frames.normals[i],r*Math.cos(a)).addScaledVector(frames.binormals[i],r*Math.sin(a));
          barkPos.push(p.x,p.y,p.z);
          color.set("#928778").multiplyScalar(.83+.09*Math.cos(a*3+.5*t)+.08*Math.sin(a*5));
          barkColor.push(color.r,color.g,color.b);
          if(i){const n=base+(i-1)*sides+j,m=base+(i-1)*sides+(j+1)%sides;
            indices.push(n,m,n+sides,m,m+sides,n+sides);}
        }
      }
    }
    // Successive forks arise along the bough, with the lightest shoots bending down.
    for(const [x,y,z,size,angle] of sites){
      const at=(u,h,w)=>v(x+size*(u*Math.cos(angle)-w*Math.sin(angle)),y+h*size,z+size*(u*Math.sin(angle)+w*Math.cos(angle)));
      const trunk=new T.CubicBezierCurve3(at(0,-.24,0),at(-.23,.62,.10),at(.18,1.35,-.08),at(.31,2.39,.12));
      limb(trunk.getPoints(6),[.41,.32,.266,.232,.205,.18,.15].map(r=>r*size),14);
      for(let n=0;n<5;n++){
        const a=n*1.26+random()*.2;
        limb([at(0,.34,0),at(.34*Math.cos(a),.04,.34*Math.sin(a)),at(.84*Math.cos(a),-.17,.84*Math.sin(a))],[.13*size,.084*size,.012*size],7);
      }
      const sway=random()*6.28;
      for(let n=0;n<11;n++){
        const a=n*2.39996+sway+(random()-.5)*.28,ex=Math.cos(a+angle),ez=Math.sin(a+angle);
        const start=trunk.getPoint(.48+.048*n);
        const reach=(n<8?1.7+random()*.70:.65+random()*.65)*size;
        const rise=(n<8?1.95+random()*.58:2.8+random()*.42)*size;
        const point=(r,h,twist=0)=>start.clone().add(v(ex*r-ez*twist,h,ez*r+ex*twist));
        const bough=new T.CubicBezierCurve3(start,point(reach*.22,rise*.47),point(reach*.53,rise*.98,.17*size),point(reach,rise));
        if(!far||n%3!==1)limb(bough.getPoints(4),[.145,.118,.087,.053,.021].map(r=>r*size),8);
        for(let j=0;j<8;j++){
          const t=.38+j*.085,base=bough.getPoint(t),side=j%2?1:-1;
          const spread=a+angle+side*(.29+random()*.91),dx=Math.cos(spread),dz=Math.sin(spread);
          const length=size*(.63+random()*.58),lift=size*(.15+random()*.33);
          const cp=base.clone().add(v(dx*.35*length,lift,dz*.35*length));
          const end=base.clone().add(v(dx*length,-(.12+random()*.32)*size,dz*length));
          const spray=new T.QuadraticBezierCurve3(base,cp,end);
          const keepShoot=full||(far?j===2||j===7:j%2===0||j===7);
          if(keepShoot&&!far)limb(spray.getPoints(3),[.032,.023,.013,.004].map(r=>r*size),5);
          for(let k=0;k<3;k++){
            const tip=spray.getPoint(.12+.37*k+random()*.10);
            const h=size*(.62+.49*random()+.56*k),w=size*(.76+.55*random());
            // Attach the top of the textured twigs to the shoot, including its upper arc.
            const azimuth=spread+(random()-.5)*1.6;
            if(keepShoot&&(full||k!==1)){
              const width=w*(full?1:far?2.05:1.45),length=h*(far?1.14:1);
              crowns.push([tip.x,tip.y-length*.42,tip.z,width,length,azimuth]);
            }
          }
          // Individual leaves extend a fine hanging tip beyond the larger sprays.
          const strand=(.68+random()*.67)*size;
          for(let k=0;k<11;k++){
            const t=k/11,hand=k%2?1:-1,bend=.10*Math.sin(t*2.8)*size;
            const leafSize=(.40+random()*.34)*size;
            if(keepShoot&&(full||(!far&&k%3===0)))leaves.push([end.x+dx*bend-dz*hand*.025*size,end.y-t*strand,
              end.z+dz*bend+dx*hand*.025*size,leafSize,spread+hand*.8,t]);
          }
        }
      }
    }
    const bark=new T.BufferGeometry();bark.setAttribute("position",new T.Float32BufferAttribute(barkPos,3));
    bark.setAttribute("color",new T.Float32BufferAttribute(barkColor,3));bark.setIndex(indices);bark.computeVertexNormals();
    const barkMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.96});
    barkMat.onBeforeCompile=s=>{
      s.vertexShader="varying vec3 woodPoint;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nwoodPoint=position;");
      s.fragmentShader="varying vec3 woodPoint;\n"+s.fragmentShader.replace("#include <color_fragment>","#include <color_fragment>\nvec2 grainUV=vec2(woodPoint.x*.77+woodPoint.z*.52,woodPoint.y);float knot=sin(grainUV.x*31.+2.7*sin(grainUV.y*2.+grainUV.x*6.));float ridges=sin(grainUV.x*118.+3.7*knot+sin(grainUV.y*7.));diffuseColor.rgb*=.96+.045*knot+.075*ridges;");
    };
    const wood=new T.Mesh(bark,barkMat);wood.castShadow=wood.receiveShadow=true;parent.add(wood);
    const twigMat=new T.MeshLambertMaterial({map:foliage,side:T.DoubleSide,alphaTest:.4});
    const obj=new T.Object3D();
    const canopy=new T.InstancedMesh(new T.PlaneGeometry(1,1,full?3:2,full?4:far?1:2),twigMat,crowns.length);
    const axes=canopy.geometry.attributes.position;
    for(let i=0;i<axes.count;i++)axes.setZ(i,.18*(1.-4*axes.getX(i)**2)+.09*Math.sin(axes.getY(i)*3.3));
    canopy.geometry.computeVertexNormals();
    crowns.forEach(([x,y,z,w,h,angle],i)=>{
      obj.position.set(x,y,z);obj.rotation.set(-.12,angle,.06*Math.sin(i));obj.scale.set(w,h,1);obj.updateMatrix();
      canopy.setMatrixAt(i,obj.matrix);canopy.setColorAt(i,color.setRGB(.81+random()*.16,.84+random()*.15,.72+random()*.18));
    });
    twigMat.onBeforeCompile=s=>{
      s.uniforms.groveClock=clock;
      s.vertexShader="uniform float groveClock;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\ntransformed.x+=.041*pow(1.-uv.y,2.)*sin(groveClock*1.15+instanceMatrix[3].x*.37+instanceMatrix[3].z*.19);");
    };
    // Fade leaves that pass directly in front of the lens while walking under the canopy.
    function clearLens(shader){
      shader.vertexShader="varying float leafDistance;\n"+shader.vertexShader.replace("#include <project_vertex>","#include <project_vertex>\nleafDistance=length(mvPosition.xyz);");
      shader.fragmentShader="varying float leafDistance;\n"+shader.fragmentShader.replace("#include <alphatest_fragment>","#include <alphatest_fragment>\nif(leafDistance<1.25)discard;float coverage=smoothstep(1.25,2.15,leafDistance);if(coverage<fract(dot(mod(floor(gl_FragCoord.xy),4.),vec2(.25,.5625))))discard;");
    }
    const wind=twigMat.onBeforeCompile;
    twigMat.onBeforeCompile=s=>{wind(s);clearLens(s);};
    canopy.castShadow=canopy.receiveShadow=true; parent.add(canopy);
    if(!leaves.length)return wood;
    const blade=new T.BufferGeometry();
    blade.setAttribute("position",new T.Float32BufferAttribute([0,0,0,-.031,-.092,.024,0,-.10,.044,.032,-.091,.022,.016,-.244,.052],3));
    blade.setIndex([0,1,2,0,2,3,1,4,2,2,4,3]);blade.computeVertexNormals();
    const fronds=new T.InstancedMesh(blade,new T.MeshLambertMaterial({side:T.DoubleSide}),leaves.length);
    fronds.material.onBeforeCompile=clearLens;
    leaves.forEach(([x,y,z,k,a,t],i)=>{
      obj.position.set(x,y,z);obj.rotation.set(-.32+.20*t,a,(i%2?1:-1)*.38);obj.scale.setScalar(k);obj.updateMatrix();
      fronds.setMatrixAt(i,obj.matrix);fronds.setColorAt(i,color.setHSL(.198+.045*random(),.32+.18*random(),.24+.16*random()));
    });
    parent.add(fronds);
    return wood;
  }
  function wetStone(material,level,slope=0){
    material.onBeforeCompile=s=>{
      s.uniforms.waterLine={value:level};s.uniforms.waterSlope={value:slope};
      s.vertexShader="varying vec3 stoneWorld;\n"+s.vertexShader.replace("#include <project_vertex>",`vec4 stonePoint=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          stonePoint=instanceMatrix*stonePoint;
        #endif
        stoneWorld=(modelMatrix*stonePoint).xyz;
        #include <project_vertex>`);
      s.fragmentShader="varying vec3 stoneWorld;uniform float waterLine,waterSlope;\n"+s.fragmentShader
        .replace("#include <map_fragment>",`#ifdef USE_MAP
          vec3 n=normalize(cross(dFdx(stoneWorld),dFdy(stoneWorld)));
          vec3 w=pow(abs(n),vec3(4.));w/=max(.001,w.x+w.y+w.z);
          vec3 granite=w.x*texture2D(map,stoneWorld.zy*.66).rgb+w.y*texture2D(map,stoneWorld.xz*.66).rgb+w.z*texture2D(map,stoneWorld.xy*.66).rgb;
          float speckle=dot(granite,vec3(.24,.58,.18));
          diffuseColor.rgb*=mix(granite,vec3(speckle*.98,speckle*1.02,speckle*1.04),.67);
        #endif`)
        .replace("#include <color_fragment>","#include <color_fragment>\nfloat dry=smoothstep(.01,.14,stoneWorld.y-waterLine-waterSlope*stoneWorld.z);diffuseColor.rgb*=mix(vec3(.45,.53,.50),vec3(1.),dry);")
        .replace("#include <roughnessmap_fragment>","#include <roughnessmap_fragment>\nroughnessFactor=mix(.21,roughnessFactor,dry);");
    };return material;
  }
  const grassTuft=()=>RiverAssets.geometry("sedge");
  const reedClump=()=>RiverAssets.geometry("reed");
  const lotusLeaf=()=>RiverAssets.geometry("lotusLeaf");
  // Flatten the sprays of one willow once, then instance entire 3D trees across each bank.
  function bakeSprays(source){
    const base=source.geometry,vertices=base.attributes.position.count,count=source.count;
    const p=new Float32Array(vertices*count*3),n=new Float32Array(p.length),c=new Float32Array(p.length);
    const uv=base.attributes.uv?new Float32Array(vertices*count*2):null,idx=[];
    const matrix=new T.Matrix4(),normal=new T.Matrix3(),v=new T.Vector3(),tint=new T.Color();
    for(let i=0;i<count;i++){
      source.getMatrixAt(i,matrix);source.getColorAt(i,tint);normal.getNormalMatrix(matrix);
      const offset=i*vertices;
      for(let j=0;j<vertices;j++){
        const k=3*(offset+j);
        v.fromBufferAttribute(base.attributes.position,j).applyMatrix4(matrix).toArray(p,k);
        v.fromBufferAttribute(base.attributes.normal,j).applyNormalMatrix(normal).toArray(n,k);
        tint.toArray(c,k);
        if(uv){uv[2*(offset+j)]=base.attributes.uv.getX(j);uv[2*(offset+j)+1]=base.attributes.uv.getY(j);}
      }
      for(let j=0;j<base.index.count;j++)idx.push(offset+base.index.getX(j));
    }
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.BufferAttribute(p,3));g.setAttribute("normal",new T.BufferAttribute(n,3));
    g.setAttribute("color",new T.BufferAttribute(c,3));if(uv)g.setAttribute("uv",new T.BufferAttribute(uv,2));g.setIndex(idx);
    return g;
  }
  function woodland(scene,trees,foliage,clock){
    if(!trees.length)return;
    const templates=["reference","near","far"].map(detail=>{
      const prototype=new T.Group();willows(prototype,[[0,0,0,1,0]],foliage,clock,detail);
      return prototype.children.map(part=>{
        if(!part.isInstancedMesh)return {geometry:part.geometry,material:part.material};
        const geometry=bakeSprays(part);part.geometry.dispose();part.dispose();
        part.material.vertexColors=true;return {geometry,material:part.material};
      });
    });
    const cells=new Map(),tile=20;
    trees.forEach(([x,y,z,h],i)=>{
      const key=Math.floor(x/tile)+","+Math.floor(z/tile);
      if(!cells.has(key))cells.set(key,[]);
      cells.get(key).push({x,y,z,h,i});
    });
    const pose=new T.Object3D(),tint=new T.Color();
    for(const treesInCell of cells.values()){
      const lod=new T.LOD();lod.name="Willow grove";
      for(const {x,y,z} of treesInCell){lod.position.x+=x;lod.position.y+=y;lod.position.z+=z;}
      lod.position.divideScalar(treesInCell.length);
      templates.forEach((parts,level)=>{
        const group=new T.Group();
        for(const {geometry,material} of parts){
          const mesh=new T.InstancedMesh(geometry,material,treesInCell.length);
          treesInCell.forEach(({x,y,z,h,i},index)=>{
            const scale=h/5.45,width=scale*(.87+.12*Math.sin(i*3.17));
            pose.position.set(x-lod.position.x,y-lod.position.y,z-lod.position.z);
            pose.rotation.y=i*2.39996+.26*Math.sin(x+.17*z);pose.scale.set(width,scale,width*(1+.10*Math.cos(i)));
            pose.updateMatrix();mesh.setMatrixAt(index,pose.matrix);
            const light=.89+.09*Math.sin(i*1.73);mesh.setColorAt(index,tint.setRGB(light,light+.016,light-.018));
          });
          mesh.castShadow=level===0||(level===1&&!material.map);mesh.receiveShadow=true;group.add(mesh);
        }
        lod.addLevel(group,[0,24,50][level],.10);
      });
      scene.add(lod);
    }
  }
  // The landscape photograph covers the horizon. Use it only in that elevation band.
  const skyGLSL=`vec3 riverSky(sampler2D panorama,vec3 direction,float loaded){
    vec3 d=normalize(direction);
    float longitude=atan(d.z,d.x)/6.2831853+.5;
    float u=1.-abs(mod(4.*longitude+.34,2.)-1.);
    vec3 haze=vec3(.58,.75,.83),blue=vec3(.08,.34,.72);
    vec3 air=mix(haze,blue,smoothstep(-.10,.48,d.y));
    vec3 photo=texture2D(panorama,vec2(u,clamp(.48+1.62*d.y,.012,.985))).rgb;
    vec3 sky=mix(air,photo,loaded*(1.-smoothstep(.16,.317,d.y)));
    float sun=max(0.,dot(d,normalize(vec3(-.56,1.,.48))));
    return sky+vec3(.68,.50,.27)*(.15*pow(sun,38.)+.82*smoothstep(.99983,.99997,sun));
  }`;
  function skyDome(scene,map,radius){
    const mat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,toneMapped:false,
      uniforms:{pano:{value:map},loaded:{value:0}},vertexShader:`varying vec3 sight;
      void main(){
        sight=position;
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
      }`,
      fragmentShader:`uniform sampler2D pano;uniform float loaded;varying vec3 sight;
      ${skyGLSL}
      void main(){
        gl_FragColor=vec4(riverSky(pano,sight,loaded),1.);
        #include <colorspace_fragment>
      }`});
    const dome=new T.Mesh(new T.SphereGeometry(radius,64,32),mat);
    dome.onBeforeRender=()=>{mat.uniforms.loaded.value=map.image?.width?1:0;};
    dome.renderOrder=-100;dome.frustumCulled=false;scene.add(dome);return dome;
  }
  function clearance(solids,from,to,radius,bodyHeight){
    let nearest=1;
    for(const box of solids){
      let entry=0,exit=1;
      for(const axis of ["x","y","z"]){
        const lo=box.min[axis]-(axis==="y"?bodyHeight:radius);
        const hi=box.max[axis]+(axis==="y"?0:radius);
        const start=from[axis],delta=to[axis]-start;
        if(Math.abs(delta)<.000001){
          if(start<lo||start>hi){entry=2;break;}
        }else{
          const a=(lo-start)/delta,b=(hi-start)/delta;
          entry=Math.max(entry,Math.min(a,b));exit=Math.min(exit,Math.max(a,b));
          if(entry>exit)break;
        }
      }
      if(entry<=exit&&entry<nearest)nearest=entry;
    }
    return nearest;
  }
  // Keep the ground triangulation: interpolated waterDepth is exactly zero
  // where the rendered bank intersects the surface, including around islands.
  function waterSurface(ground,level,include=()=>true){
    const bed=ground.attributes.position,tri=ground.index.array;
    const indices=[],positions=[],depths=[],remap=new Int32Array(bed.count).fill(-1);
    const depth=new Float32Array(bed.count),wet=new Uint8Array(bed.count);
    for(let i=0;i<bed.count;i++){
      const x=bed.getX(i),z=bed.getZ(i);
      depth[i]=level(z)-bed.getY(i);
      wet[i]=depth[i]>0&&include(x,z);
    }
    for(let i=0;i<tri.length;i+=3){
      if(!wet[tri[i]]&&!wet[tri[i+1]]&&!wet[tri[i+2]])continue;
      for(let j=i;j<i+3;j++){
        const k=tri[j];
        if(remap[k]<0){
          remap[k]=depths.length;depths.push(depth[k]);
          positions.push(bed.getX(k),level(bed.getZ(k)),bed.getZ(k));
        }
        indices.push(remap[k]);
      }
    }
    const surface=new THREE.BufferGeometry();
    surface.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
    surface.setAttribute("waterDepth",new THREE.Float32BufferAttribute(depths,1));
    surface.setIndex(indices);return surface;
  }
  return {willows,wetStone,skyDome,skyGLSL,grassTuft,reedClump,lotusLeaf,woodland,clearance,waterSurface};
})();
