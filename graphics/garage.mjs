import { mergeSpareProps } from './static-props.mjs?v=0.26-562';
import { brushedMetalMap, concreteSurface, slateTileSurface, woodSlatsSurface } from './surfaces.mjs?v=0.26-562';
import { cutaway } from './camera.mjs?v=0.26-562';
import * as T from './vendor/three.module.min.js';
import { buildPremiumGallery20 } from './gallery20.mjs?v=0.26-562';

function makeSign(title, subtitle, bg='#181d24', accent='#d8a868') {
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=128;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle=bg;ctx.fillRect(0,0,512,128);
  ctx.fillStyle=accent;ctx.fillRect(0,0,512,6);ctx.fillRect(0,122,512,6);
  ctx.fillStyle='#eef2f7';ctx.font='700 38px system-ui,sans-serif';ctx.textAlign='center';
  ctx.fillText(title,256,64);
  if (subtitle) {
    ctx.fillStyle=accent;ctx.font='600 21px system-ui,sans-serif';
    ctx.fillText(subtitle,256,98);
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}

export function buildWorkshop(scene, capacity=10) {
  if (capacity===20) return buildPremiumGallery20(scene);

  const root=new T.Group();
  scene.add(root);

  const geometries=[], materials=[], instances=[], signs=[];
  const geo=g=>{geometries.push(g);return g;};
  const mat=m=>{materials.push(m);return m;};
  const box=(w,h,d)=>geo(new T.BoxGeometry(w,h,d));
  const cyl=(rt,rb,h,seg=14)=>geo(new T.CylinderGeometry(rt,rb,h,seg));

  let surfaceSize=256, detail=false;
  let conc=concreteSurface(surfaceSize,detail);
  let slate=slateTileSurface(surfaceSize,detail);
  let wood=woodSlatsSurface(surfaceSize,detail);
  const metalMap=brushedMetalMap();

  const slabMat=mat(new T.MeshStandardMaterial({color:0x3f444a,roughness:.88,metalness:.05}));
  const concreteMat=mat(new T.MeshStandardMaterial({
    color:0xd8d2c8,roughness:.82,metalness:.04,
    map:conc.color,normalMap:conc.normal??null,roughnessMap:conc.roughness??null,
  }));
  const slateMat=mat(new T.MeshStandardMaterial({
    color:0xd4d8de,roughness:.30,metalness:.08,
    map:slate.color,normalMap:slate.normal??null,roughnessMap:slate.roughness??null,
  }));
  const woodMat=mat(new T.MeshStandardMaterial({
    color:0xc89a6a,roughness:.58,metalness:.04,
    map:wood.color,normalMap:wood.normal??null,roughnessMap:wood.roughness??null,
  }));
  const darkWallMat=mat(new T.MeshStandardMaterial({color:0x2b3036,roughness:.76,metalness:.14}));
  const drywallMat=mat(new T.MeshStandardMaterial({color:0xd8d5ce,roughness:.78,metalness:.02}));
  const steelMat=mat(new T.MeshStandardMaterial({
    color:0x22272d,roughness:.42,metalness:.76,roughnessMap:metalMap,metalnessMap:metalMap,
  }));
  const aluMat=mat(new T.MeshStandardMaterial({
    color:0x98a2ad,roughness:.34,metalness:.84,roughnessMap:metalMap,metalnessMap:metalMap,
  }));
  const shutterMat=mat(new T.MeshStandardMaterial({color:0x6d737a,roughness:.52,metalness:.42}));
  const redMat=mat(new T.MeshStandardMaterial({color:0x9c2c2a,roughness:.44,metalness:.34}));
  const cardboardMat=mat(new T.MeshStandardMaterial({color:0xa68259,roughness:.85,metalness:.02}));
  const leatherMat=mat(new T.MeshStandardMaterial({color:0x8e6443,roughness:.66,metalness:.04}));
  const darkDeskMat=mat(new T.MeshStandardMaterial({color:0x2a2d31,roughness:.48,metalness:.18}));
  const ledMat=mat(new T.MeshBasicMaterial({color:0xf8f3e8}));
  const warmCoveMat=mat(new T.MeshBasicMaterial({color:0xffca7a}));
  const exitMat=mat(new T.MeshBasicMaterial({color:0xe83b35}));
  const glassMat=mat(new T.MeshPhysicalMaterial({
    color:0xd8ecf6,roughness:.08,metalness:0,transmission:.76,transparent:true,opacity:.24,depthWrite:false,
  }));

  const put=(mesh,x,y,z)=>{mesh.position.set(x,y,z);return mesh;};
  const matrix=new T.Matrix4();
  const inst=(g,m,items,shadow=true)=>{
    if (!items.length) return;
    const mesh=new T.InstancedMesh(g,m,items.length);
    for (const [i,[x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1]] of items.entries()) {
      matrix.makeRotationFromEuler(new T.Euler(rx,ry,rz));
      matrix.scale(new T.Vector3(sx,sy,sz));
      matrix.setPosition(x,y,z);
      mesh.setMatrixAt(i,matrix);
    }
    mesh.castShadow=shadow;mesh.receiveShadow=true;
    mesh.computeBoundingSphere();
    root.add(mesh);
    instances.push(mesh);
  };

  // 1. Concrete Foundation Slab & Floors (16.4m x 13.0m)
  const slab=put(new T.Mesh(box(16.4,.42,13.0),slabMat),-.1,-.22,-.3);
  slab.receiveShadow=true;
  root.add(slab);

  const serviceFloor=put(new T.Mesh(box(6.1,.04,12.2),concreteMat),-4.95,.01,-.3);
  serviceFloor.receiveShadow=true;
  const showroomFloor=put(new T.Mesh(box(9.8,.04,12.2),slateMat),3.0,.01,-.3);
  showroomFloor.receiveShadow=true;
  root.add(serviceFloor,showroomFloor);

  // 2. Central Industrial Glass Curtain Wall (x = -1.95) separating Service & Showroom
  const midGlass=new T.Group();
  for (const [gz,w] of [[-4.4,3.8],[3.8,4.0]]) {
    midGlass.add(put(new T.Mesh(box(.12,.14,w),steelMat),-1.95,.07,gz));
    midGlass.add(put(new T.Mesh(box(.10,.10,w),steelMat),-1.95,3.25,gz));
    midGlass.add(put(new T.Mesh(box(.03,3.05,w-.1),glassMat),-1.95,1.65,gz));
  }
  // Double glass doors in center (z: -2.4..+1.8)
  midGlass.add(put(new T.Mesh(box(.10,.10,4.4),steelMat),-1.95,3.25,-.3));
  midGlass.add(put(new T.Mesh(box(.03,2.55,2.0),glassMat),-1.95,1.3,-.3));
  for (const mz of [-6.3,-4.4,-2.5,-0.3,1.8,3.8,5.75]) {
    const post=put(new T.Mesh(box(.12,3.35,.12),steelMat),-1.95,1.67,mz);
    post.castShadow=true;
    midGlass.add(post);
  }
  for (const h of [1.1,2.2]) {
    midGlass.add(put(new T.Mesh(box(.06,.05,12.1),steelMat),-1.95,h,-.3));
  }
  root.add(midGlass);

  // 3. Service Workshop Props (matching workshop-10.webp)
  const props=new T.Group();
  // Workbenches + tool pegboards along north wall (z = -6.0)
  for (const bx of [-6.8,-5.4]) {
    props.add(put(new T.Mesh(box(1.2,.86,.58),steelMat),bx,.43,-5.95));
    props.add(put(new T.Mesh(box(1.24,.05,.62),aluMat),bx,.88,-5.95));
    props.add(put(new T.Mesh(box(1.15,.65,.04),darkWallMat),bx,1.45,-6.22));
    props.add(put(new T.Mesh(box(.45,.42,.50),redMat),bx+.35,.22,-5.90));
  }
  // Service diagnostic desk at front-left (x: -7.1, z: +3.8)
  props.add(put(new T.Mesh(box(1.35,.92,.62),darkDeskMat),-6.8,.46,3.9));
  props.add(put(new T.Mesh(box(.50,.34,.04),steelMat),-6.8,1.10,3.88));
  // Parts shelving racks with cardboard boxes (west wall & east service side)
  for (const [rx,rz,ry] of [[-7.45,-4.6,0],[-7.45,1.8,0],[-3.2,4.6,Math.PI/2]]) {
    const rack=new T.Group();
    rack.position.set(rx,0,rz);rack.rotation.y=ry;
    for (const sy of [.45,1.05,1.65,2.2]) rack.add(put(new T.Mesh(box(.56,.04,1.65),aluMat),0,sy,0));
    for (const pz of [-.78,.78]) for (const px of [-.24,.24]) {
      rack.add(put(new T.Mesh(box(.05,2.3,.05),steelMat),px,1.15,pz));
    }
    rack.add(put(new T.Mesh(box(.42,.36,.52),cardboardMat),0,1.85,-.35));
    rack.add(put(new T.Mesh(box(.42,.32,.46),cardboardMat),0,1.25,.35));
    rack.add(put(new T.Mesh(box(.42,.34,.48),redMat),0,.65,0));
    props.add(rack);
  }

  // 4. Back-Right Rooms, HVAC Ducts, Wood-Slat Wall, Reception & VIP Lounge
  // Enclosed utility/restroom box (x: 1.8..5.0, z: -6.2..-2.7)
  props.add(put(new T.Mesh(box(3.4,2.85,.14),drywallMat),3.4,1.42,-2.7));
  props.add(put(new T.Mesh(box(.14,2.85,3.5),drywallMat),1.75,1.42,-4.45));
  props.add(put(new T.Mesh(box(.14,2.85,3.5),drywallMat),3.4,1.42,-4.45));
  props.add(put(new T.Mesh(box(.14,2.85,3.5),drywallMat),5.05,1.42,-4.45));
  // Exposed galvanized HVAC ducts inside utility room top
  props.add(put(new T.Mesh(box(2.9,.28,.32),aluMat),3.4,2.65,-4.45));
  props.add(put(new T.Mesh(box(.32,.28,3.1),aluMat),3.4,2.65,-4.45));

  // Warm vertical walnut wood-slat accent wall + cove LED + framed art (x: 5.15..7.55, z: -2.7)
  const woodWall=put(new T.Mesh(box(4.6,3.2,.12),woodMat),5.3,1.6,-2.68);
  woodWall.castShadow=woodWall.receiveShadow=true;
  props.add(woodWall);
  props.add(put(new T.Mesh(box(.05,3.0,.05),warmCoveMat),6.8,1.5,-2.60));
  props.add(put(new T.Mesh(box(.05,3.0,.05),warmCoveMat),4.1,1.5,-2.60));
  // Espresso counter & framed art
  props.add(put(new T.Mesh(box(1.5,.88,.55),darkDeskMat),2.9,.44,-2.25));
  props.add(put(new T.Mesh(box(1.1,.72,.04),steelMat),2.9,1.72,-2.58));

  // Curved/beveled Reception Desk (x: 5.6, z: -0.9)
  props.add(put(new T.Mesh(box(2.1,.98,.64),darkDeskMat),5.7,.49,-.9));
  props.add(put(new T.Mesh(box(2.16,.06,.70),woodMat),5.7,1.0,-.9));
  props.add(put(new T.Mesh(box(.56,.52,.56),darkDeskMat),5.7,.45,-1.65));

  // VIP Customer Lounge (4 caramel leather armchairs + 2 round tables at x: 4.5..6.8, z: +2.0..+4.4)
  for (const [cx,cz,ry] of [[4.6,3.4,.4],[5.3,4.2,0],[6.4,2.2,-.6],[7.0,3.1,-1.57]]) {
    const chair=new T.Group();
    chair.position.set(cx,0,cz);chair.rotation.y=ry;
    chair.add(put(new T.Mesh(box(.72,.38,.70),leatherMat),0,.22,0));
    chair.add(put(new T.Mesh(box(.72,.46,.16),leatherMat),0,.52,-.28));
    chair.add(put(new T.Mesh(box(.14,.32,.66),leatherMat),-.30,.38,0));
    chair.add(put(new T.Mesh(box(.14,.32,.66),leatherMat),.30,.38,0));
    props.add(chair);
  }
  for (const [tx,tz] of [[5.5,3.2],[6.2,2.9]]) {
    props.add(put(new T.Mesh(cyl(.36,.36,.04,16),woodMat),tx,.44,tz));
    props.add(put(new T.Mesh(cyl(.06,.16,.42,12),steelMat),tx,.21,tz));
  }

  for (const item of props.children) {
    if (item.isMesh) item.castShadow=item.receiveShadow=true;
    else item.traverse?.(n=>{if(n.isMesh)n.castShadow=n.receiveShadow=true;});
  }
  mergeSpareProps(props);
  root.add(props);

  // 5. Suspended Shop Lights & Showroom Track Spotlights
  const lightsGroup=new T.Group();
  for (const [lx,lz] of [[-6.0,-4.3],[-6.0,-1.2],[-6.0,2.0],[-3.8,-3.5],[-3.8,0.5]]) {
    lightsGroup.add(put(new T.Mesh(box(.16,.05,1.55),ledMat),lx,3.45,lz));
    lightsGroup.add(put(new T.Mesh(box(.20,.04,1.60),aluMat),lx,3.49,lz));
  }
  for (const tx of [0.2,2.9]) {
    lightsGroup.add(put(new T.Mesh(box(.06,.05,8.2),steelMat),tx,3.45,-.3));
    for (let sz=-3.8;sz<=3.2;sz+=1.7) {
      lightsGroup.add(put(new T.Mesh(cyl(.06,.06,.14,10),steelMat),tx,3.34,sz));
    }
  }
  root.add(lightsGroup);

  // 6. Four Perimeter Walls (North & West: Industrial Panels + Roll-up Door; South & East: Low Glass Balustrade)
  const makeWall=(name,fn)=>{
    const g=new T.Group();fn(g);
    for (const c of g.children) if (!c.material?.transparent) c.receiveShadow=true;
    root.add(g);return [name,g];
  };
  const walls=Object.fromEntries([
    makeWall('north',g=>{
      g.add(put(new T.Mesh(box(16.2,3.5,.18),darkWallMat),-.1,1.75,-6.42));
      // Structural steel columns + conduit pipe
      for (let cx=-7.8;cx<=7.6;cx+=2.55) g.add(put(new T.Mesh(box(.14,3.5,.22),steelMat),cx,1.75,-6.36));
      const pipe=put(new T.Mesh(cyl(.025,.025,15.6,8),aluMat),-.1,2.95,-6.30);pipe.rotation.z=Math.PI/2;g.add(pipe);
      // Sectional overhead roll-up garage door in service bay
      g.add(put(new T.Mesh(box(2.8,2.55,.08),shutterMat),-3.7,1.28,-6.32));
      g.add(put(new T.Mesh(box(2.9,.18,.18),steelMat),-3.7,2.62,-6.30));
      for (const wx of [-4.5,-3.7,-2.9]) g.add(put(new T.Mesh(box(.56,.28,.10),glassMat),wx,1.85,-6.31));
      // Exit sign & showroom wall sign
      g.add(put(new T.Mesh(box(.32,.14,.04),exitMat),-6.6,2.85,-6.30));
      const brandMap=makeSign('MOTOR EMPIRE','SERVİS & SHOWROOM','#171b22','#d8a868');
      signs.push(brandMap);
      g.add(put(new T.Mesh(box(2.4,.55,.05),mat(new T.MeshBasicMaterial({map:brandMap}))),6.2,2.2,-2.60));
    }),
    makeWall('west',g=>{
      g.add(put(new T.Mesh(box(.18,3.5,12.8),darkWallMat),-8.1,1.75,-.3));
      for (let cz=-6.0;cz<=5.5;cz+=2.85) g.add(put(new T.Mesh(box(.22,3.5,.14),steelMat),-8.04,1.75,cz));
    }),
    makeWall('east',g=>{
      // Low glass balustrade on front-east + solid rear section
      g.add(put(new T.Mesh(box(.18,3.5,3.8),darkWallMat),7.9,1.75,-4.5));
      g.add(put(new T.Mesh(box(.18,.24,8.6),slabMat),7.9,.12,1.6));
      g.add(put(new T.Mesh(box(.04,.72,8.4),glassMat),7.9,.60,1.6));
      g.add(put(new T.Mesh(box(.08,.06,8.6),aluMat),7.9,.98,1.6));
      for (let bz=-2.4;bz<=5.8;bz+=2.05) g.add(put(new T.Mesh(box(.08,.88,.08),steelMat),7.9,.54,bz));
    }),
    makeWall('south',g=>{
      // Low glass balustrade matching workshop-10.webp
      g.add(put(new T.Mesh(box(16.0,.24,.18),slabMat),-.1,.12,5.9));
      g.add(put(new T.Mesh(box(15.6,.72,.04),glassMat),-.1,.60,5.9));
      g.add(put(new T.Mesh(box(16.0,.06,.08),aluMat),-.1,.98,5.9));
      for (let bx=-7.9;bx<=7.9;bx+=2.6) g.add(put(new T.Mesh(box(.08,.88,.08),steelMat),bx,.54,5.9));
    }),
  ]);

  return {
    texture(size,nextDetail) {
      if (conc?.color.image.width===size && detail===nextDetail) return;
      detail=nextDetail;surfaceSize=size;
      const old=[conc,slate,wood];
      conc=concreteSurface(size,detail);
      slate=slateTileSurface(size,detail);
      wood=woodSlatsSurface(size,detail);
      concreteMat.map=conc.color;concreteMat.normalMap=conc.normal??null;concreteMat.roughnessMap=conc.roughness??null;
      concreteMat.needsUpdate=true;
      slateMat.map=slate.color;slateMat.normalMap=slate.normal??null;slateMat.roughnessMap=slate.roughness??null;
      slateMat.needsUpdate=true;
      woodMat.map=wood.color;woodMat.normalMap=wood.normal??null;woodMat.roughnessMap=wood.roughness??null;
      woodMat.needsUpdate=true;
      for (const s of old) for (const m of Object.values(s)) m?.dispose();
    },
    textureSize:()=>surfaceSize,
    cutaway(eye,target) {
      for (const [name,group] of Object.entries(walls)) {
        const isFront=name==='south'||name==='east';
        group.visible=isFront ? eye.y>1.8 || !cutaway(name,eye,target,true,10) : !cutaway(name,eye,target,false,10);
      }
      lightsGroup.visible=eye.y<16;
    },
    hiddenWalls:()=>Object.entries(walls).filter(([,group])=>!group.visible).map(([name])=>name),
    dispose() {
      root.removeFromParent();
      for (const s of [conc,slate,wood]) for (const m of Object.values(s)) m?.dispose();
      metalMap?.dispose();
      for (const s of signs) s.dispose();
      for (const i of instances) i.dispose();
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
    },
  };
}
