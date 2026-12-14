import * as T from './vendor/three.module.min.js';
import { garageBays, serviceBayCount } from './config.mjs?v=0.26-560';
import { cutaway } from './camera.mjs?v=0.26-560';
import { mergeSpareProps } from './static-props.mjs?v=0.26-560';
import { brushedMetalMap, marbleSurface, sandstoneTileSurface, woodSlatsSurface } from './surfaces.mjs?v=0.26-560';

function signTexture(title, subtitle, bg='#181e26', accent='#d8a868') {
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=128;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle=bg;ctx.fillRect(0,0,512,128);
  ctx.fillStyle=accent;ctx.fillRect(0,0,512,6);ctx.fillRect(0,122,512,6);
  ctx.fillStyle='#f2f4f8';ctx.font='700 38px system-ui,sans-serif';ctx.textAlign='center';
  ctx.fillText(title,256,64);
  if (subtitle) {
    ctx.fillStyle=accent;ctx.font='600 21px system-ui,sans-serif';
    ctx.fillText(subtitle,256,98);
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}

export function buildPremiumGallery20(scene, detail=false) {
  const root=new T.Group();
  const geometries=[], materials=[], instances=[], signs=[];
  const geo=value=>{geometries.push(value);return value;};
  const mat=value=>{materials.push(value);return value;};
  const put=(mesh,x,y,z)=>{mesh.position.set(x,y,z);return mesh;};
  const box=(w,h,d)=>geo(new T.BoxGeometry(w,h,d));
  const cyl=(rt,rb,h,seg=16)=>geo(new T.CylinderGeometry(rt,rb,h,seg));

  const bays=garageBays(20);
  const serviceCount=serviceBayCount(20);
  const serviceBays=bays.slice(0,serviceCount);
  const showroomBays=bays.slice(serviceCount);

  let surfaceSize=detail?512:256;
  let sand=sandstoneTileSurface(surfaceSize,detail);
  let marble=marbleSurface(surfaceSize,detail);
  let wood=woodSlatsSurface(surfaceSize,detail);
  const metalMap=brushedMetalMap();

  const slabMat=mat(new T.MeshStandardMaterial({color:0x42474e,roughness:.88,metalness:.05}));
  const serviceFloorMat=mat(new T.MeshStandardMaterial({
    color:0xe5dfd4,roughness:.76,metalness:.03,
    map:sand.color,normalMap:sand.normal??null,roughnessMap:sand.roughness??null,
  }));
  const marbleMat=mat(new T.MeshStandardMaterial({
    color:0xf3eee6,roughness:.22,metalness:.04,
    map:marble.color,normalMap:marble.normal??null,roughnessMap:marble.roughness??null,
  }));
  const woodMat=mat(new T.MeshStandardMaterial({
    color:0xc99a6a,roughness:.58,metalness:.04,
    map:wood.color,normalMap:wood.normal??null,roughnessMap:wood.roughness??null,
  }));
  const wallMat=mat(new T.MeshStandardMaterial({color:0x32373e,roughness:.78,metalness:.08}));
  const plasterMat=mat(new T.MeshStandardMaterial({color:0xd8d2c8,roughness:.78,metalness:.02}));
  const darkMetalMat=mat(new T.MeshStandardMaterial({
    color:0x22272e,roughness:.42,metalness:.76,roughnessMap:metalMap,metalnessMap:metalMap,
  }));
  const steelMat=mat(new T.MeshStandardMaterial({
    color:0x919aa5,roughness:.35,metalness:.82,roughnessMap:metalMap,metalnessMap:metalMap,
  }));
  const shutterMat=mat(new T.MeshStandardMaterial({color:0x5f656d,roughness:.50,metalness:.45}));
  const hoseBlueMat=mat(new T.MeshStandardMaterial({color:0x2c6496,roughness:.44,metalness:.25}));
  const cardboardMat=mat(new T.MeshStandardMaterial({color:0xa8845a,roughness:.85,metalness:.02}));
  const leatherMat=mat(new T.MeshStandardMaterial({color:0x8a5c3c,roughness:.64,metalness:.04}));
  const deskMat=mat(new T.MeshStandardMaterial({color:0x2c3036,roughness:.48,metalness:.16}));
  const ledMat=mat(new T.MeshBasicMaterial({color:0xfaf3e4}));
  const warmCoveMat=mat(new T.MeshBasicMaterial({color:0xffca7a}));
  const glassMat=mat(new T.MeshPhysicalMaterial({
    color:0xd8ecf6,roughness:.08,metalness:0,transmission:.76,transparent:true,opacity:.23,depthWrite:false,
  }));

  // 1. Concrete Foundation Slab & Two Architectural Floors (700 m²: 28m x 25m)
  const slab=put(new T.Mesh(box(28.6,.46,25.6),slabMat),0,-.24,0);
  slab.receiveShadow=true;
  root.add(slab);

  const serviceFloor=put(new T.Mesh(box(28,.06,10.3),serviceFloorMat),0,0,-7.35);
  serviceFloor.receiveShadow=true;
  const showroomFloor=put(new T.Mesh(box(28,.06,14.7),marbleMat),0,0,5.15);
  showroomFloor.receiveShadow=true;
  root.add(serviceFloor,showroomFloor);

  const threshold=put(new T.Mesh(box(28,.016,.14),darkMetalMat),0,.035,-2.2);
  threshold.receiveShadow=true;
  root.add(threshold);

  // 2. Central Glass Partition + Flanking Walnut Wood-Slat Feature Walls (z = -2.2)
  const midPartition=new T.Group();
  // Left wood-slat accent wall (x: -13.9 to -9.3)
  midPartition.add(put(new T.Mesh(box(4.6,3.1,.16),woodMat),-11.6,1.55,-2.2));
  midPartition.add(put(new T.Mesh(box(.05,2.9,.05),warmCoveMat),-9.35,1.5,-2.10));
  // Right wood-slat accent wall (x: +5.2 to +7.9)
  midPartition.add(put(new T.Mesh(box(2.7,3.1,.16),woodMat),6.55,1.55,-2.2));
  midPartition.add(put(new T.Mesh(box(.05,2.9,.05),warmCoveMat),5.25,1.5,-2.10));
  // Glass curtain wall & central double doors (x: -9.3 to +5.2)
  for (const [cx,w] of [[-6.1,6.2],[2.7,4.8]]) {
    midPartition.add(put(new T.Mesh(box(w,.12,.10),darkMetalMat),cx,.08,-2.2));
    midPartition.add(put(new T.Mesh(box(w,.10,.10),darkMetalMat),cx,3.05,-2.2));
    midPartition.add(put(new T.Mesh(box(w-.1,2.85,.03),glassMat),cx,1.55,-2.2));
  }
  // Open central double-door frame (x: -3.0 to +0.3)
  midPartition.add(put(new T.Mesh(box(3.3,.10,.10),darkMetalMat),-1.35,3.05,-2.2));
  for (const mx of [-9.2,-6.1,-3.0,0.3,2.7,5.1]) {
    const post=put(new T.Mesh(box(.10,3.15,.12),darkMetalMat),mx,1.57,-2.2);
    post.castShadow=true;
    midPartition.add(post);
  }
  midPartition.add(put(new T.Mesh(box(14.3,.05,.06),darkMetalMat),-2.05,1.15,-2.2));
  midPartition.add(put(new T.Mesh(box(14.3,.05,.06),darkMetalMat),-2.05,2.15,-2.2));
  root.add(midPartition);

  // 3. Service Equipment & East Wing Architectural Rooms (matching workshop-20.webp)
  const props=new T.Group();

  // 3a. North Service Wall Workbenches, Corner Tall Cabinet, Tool Pegboards, Diagnostic Carts, Blue Air-Hose Reels
  for (const bx of [-10.6,-6.2,-1.6,2.8]) {
    props.add(put(new T.Mesh(box(2.1,.86,.62),darkMetalMat),bx,.45,-12.05));
    props.add(put(new T.Mesh(box(2.14,.05,.66),steelMat),bx,.90,-12.05));
    props.add(put(new T.Mesh(box(1.95,.68,.04),wallMat),bx,1.48,-12.35));
    // Rolling diagnostic cart with monitor beside workbench
    props.add(put(new T.Mesh(box(.56,.92,.46),darkMetalMat),bx+1.45,.48,-11.75));
    props.add(put(new T.Mesh(box(.42,.30,.04),steelMat),bx+1.45,1.12,-11.75));
  }
  // Corner tall cabinet (x: 6.4, z: -11.9)
  props.add(put(new T.Mesh(box(1.3,2.25,.82),darkMetalMat),6.4,1.15,-11.95));
  // 2 Blue wall-mounted air-hose reels on north wall
  for (const hx of [-8.4,0.6]) {
    const reel=put(new T.Mesh(cyl(.28,.28,.20,16),hoseBlueMat),hx,1.85,-12.25);
    reel.rotation.x=Math.PI/2;
    props.add(reel);
  }

  // 3b. Parts Storage / Depo (x: 8.2..13.6, z: -12.1..-6.8)
  const storageWall=put(new T.Mesh(box(5.8,2.9,.14),plasterMat),10.9,1.45,-6.7);
  storageWall.castShadow=storageWall.receiveShadow=true;
  props.add(storageWall);
  for (const rz of [-11.5,-9.5,-7.6]) {
    for (const rx of [9.6,12.1]) {
      for (const sy of [.55,1.25,1.95]) props.add(put(new T.Mesh(box(1.9,.05,.68),steelMat),rx,sy,rz));
      for (const px of [-.88,.88]) for (const pz of [-.3,.3]) {
        props.add(put(new T.Mesh(box(.05,2.2,.05),darkMetalMat),rx+px,1.1,rz+pz));
      }
      props.add(put(new T.Mesh(box(.52,.38,.44),cardboardMat),rx-.42,.76,rz));
      props.add(put(new T.Mesh(box(.48,.34,.44),cardboardMat),rx+.42,1.44,rz));
    }
  }

  // 3c. Executive Office / Yönetici Ofisi (x: 8.1..13.6, z: -6.4..-0.6)
  props.add(put(new T.Mesh(box(.04,2.8,5.6),glassMat),8.0,1.4,-3.5));
  props.add(put(new T.Mesh(box(5.8,2.8,.04),glassMat),10.9,1.4,-.6));
  for (const pz of [-6.3,-3.5,-.6]) props.add(put(new T.Mesh(box(.09,2.85,.09),darkMetalMat),8.0,1.42,pz));
  props.add(put(new T.Mesh(box(.10,2.8,5.6),woodMat),13.7,1.4,-3.5));
  // Dual executive desks & chairs
  props.add(put(new T.Mesh(box(2.3,.07,.95),woodMat),10.8,.78,-3.5));
  props.add(put(new T.Mesh(box(.10,1.4,.80),darkMetalMat),9.8,.40,-3.5));
  props.add(put(new T.Mesh(box(.52,.72,.80),darkMetalMat),11.6,.40,-3.5));
  props.add(put(new T.Mesh(box(.58,.46,.56),deskMat),10.8,.44,-4.35));
  props.add(put(new T.Mesh(box(.58,.46,.56),deskMat),10.8,.44,-2.65));

  // 3d. VIP Customer Lounge (x: 8.2..13.6, z: +0.2..+5.8) — 2 caramel leather sofas + coffee table
  const loungeWall=put(new T.Mesh(box(.14,2.95,5.4),woodMat),13.7,1.48,3.0);
  loungeWall.castShadow=loungeWall.receiveShadow=true;
  props.add(loungeWall);
  for (const [sx,sz,ry] of [[12.3,3.0,-Math.PI/2],[10.4,1.5,0]]) {
    const sofa=new T.Group();
    sofa.position.set(sx,0,sz);sofa.rotation.y=ry;
    sofa.add(put(new T.Mesh(box(2.2,.40,.88),leatherMat),0,.24,0));
    sofa.add(put(new T.Mesh(box(2.2,.52,.18),leatherMat),0,.56,-.35));
    sofa.add(put(new T.Mesh(box(.16,.38,.86),leatherMat),-1.02,.42,0));
    sofa.add(put(new T.Mesh(box(.16,.38,.86),leatherMat),1.02,.42,0));
    props.add(sofa);
  }
  props.add(put(new T.Mesh(box(1.15,.06,.72),marbleMat),10.4,.42,3.1));
  props.add(put(new T.Mesh(box(.88,.36,.52),darkMetalMat),10.4,.21,3.1));

  // 3e. Reception / Resepsiyon (x: 8.2..13.4, z: +6.5..+11.2)
  const recepBack=put(new T.Mesh(box(3.8,2.95,.14),plasterMat),10.8,1.48,6.5);
  recepBack.castShadow=recepBack.receiveShadow=true;
  props.add(recepBack);
  props.add(put(new T.Mesh(box(.05,2.75,.05),warmCoveMat),8.95,1.4,6.60));
  props.add(put(new T.Mesh(box(.05,2.75,.05),warmCoveMat),12.65,1.4,6.60));
  props.add(put(new T.Mesh(box(3.1,1.02,.68),deskMat),10.8,.53,8.5));
  props.add(put(new T.Mesh(box(3.16,.07,.74),marbleMat),10.8,1.07,8.5));
  props.add(put(new T.Mesh(box(.56,.52,.56),deskMat),10.8,.45,7.6));

  for (const item of props.children) {
    if (item.isMesh) item.castShadow=item.receiveShadow=true;
    else item.traverse?.(n=>{if(n.isMesh)n.castShadow=n.receiveShadow=true;});
  }
  mergeSpareProps(props);
  root.add(props);

  // 4. Suspended Showroom Track Spotlights & Service Shop Lights
  const lightsGroup=new T.Group();
  for (const [tx,tz,len] of [[-5.6,1.2,7.2],[0.8,1.2,7.2],[-11.5,-1.5,3.2],[6.5,-1.5,2.4]]) {
    lightsGroup.add(put(new T.Mesh(box(len,.05,.06),darkMetalMat),tx,3.45,tz));
    for (let dx=-len*.4;dx<=len*.4;dx+=1.4) {
      lightsGroup.add(put(new T.Mesh(cyl(.06,.06,.14,10),darkMetalMat),tx+dx,3.34,tz));
    }
  }
  for (const [lx,lz] of [...serviceBays.map(([x,z])=>[x,z])]) {
    lightsGroup.add(put(new T.Mesh(box(1.5,.04,.18),ledMat),lx,3.45,lz));
  }
  root.add(lightsGroup);

  // 5. Four Perimeter Walls (North/West solid industrial + shutter door; South/East low glass balustrade)
  const makeWall=(name,fn)=>{
    const g=new T.Group();fn(g);
    for (const c of g.children) if (!c.material?.transparent) c.receiveShadow=true;
    root.add(g);return [name,g];
  };

  const walls=Object.fromEntries([
    makeWall('north',g=>{
      g.add(put(new T.Mesh(box(28.2,3.4,.18),wallMat),0,1.7,-12.5));
      for (let cx=-13.6;cx<=13.6;cx+=4.5) g.add(put(new T.Mesh(box(.14,3.4,.22),darkMetalMat),cx,1.7,-12.44));
      const pipe=put(new T.Mesh(cyl(.03,.03,27.2,8),steelMat),0,2.95,-12.36);
      pipe.rotation.z=Math.PI/2;g.add(pipe);
      const serviceSignMap=signTexture('SERVİS ATÖLYESİ','8 HİDROLİK LİFT · EKSPRES BAKIM','#181e26','#d8a868');
      signs.push(serviceSignMap);
      g.add(put(new T.Mesh(box(4.2,.95,.05),mat(new T.MeshBasicMaterial({map:serviceSignMap}))),-3.5,2.45,-12.36));
    }),
    makeWall('west',g=>{
      g.add(put(new T.Mesh(box(.18,3.4,10.5),wallMat),-14,1.7,-7.3));
      // Large corrugated roll-up shutter door with motorized hood
      g.add(put(new T.Mesh(box(.10,2.55,3.4),shutterMat),-13.88,1.28,-7.3));
      const hood=put(new T.Mesh(cyl(.22,.22,3.5,12),darkMetalMat),-13.82,2.68,-7.3);
      hood.rotation.x=Math.PI/2;g.add(hood);
      // Front-west low glass balustrade
      g.add(put(new T.Mesh(box(.18,.24,14.6),slabMat),-14,.12,5.2));
      g.add(put(new T.Mesh(box(.04,.72,14.4),glassMat),-14,.60,5.2));
      g.add(put(new T.Mesh(box(.08,.06,14.6),steelMat),-14,.98,5.2));
      for (let bz=-2.0;bz<=12.4;bz+=2.88) g.add(put(new T.Mesh(box(.08,.88,.08),darkMetalMat),-14,.54,bz));
    }),
    makeWall('east',g=>{
      g.add(put(new T.Mesh(box(.18,3.4,10.5),wallMat),14,1.7,-7.3));
      g.add(put(new T.Mesh(box(.18,.24,14.6),slabMat),14,.12,5.2));
      g.add(put(new T.Mesh(box(.04,.72,14.4),glassMat),14,.60,5.2));
      g.add(put(new T.Mesh(box(.08,.06,14.6),steelMat),14,.98,5.2));
      for (let bz=-2.0;bz<=12.4;bz+=2.88) g.add(put(new T.Mesh(box(.08,.88,.08),darkMetalMat),14,.54,bz));
    }),
    makeWall('south',g=>{
      // Low glass balustrade matching workshop-20.webp
      g.add(put(new T.Mesh(box(28.2,.24,.18),slabMat),0,.12,12.5));
      g.add(put(new T.Mesh(box(27.8,.72,.04),glassMat),0,.60,12.5));
      g.add(put(new T.Mesh(box(28.2,.06,.08),steelMat),0,.98,12.5));
      for (let bx=-13.8;bx<=13.8;bx+=3.45) g.add(put(new T.Mesh(box(.08,.88,.08),darkMetalMat),bx,.54,12.5));
      const mainSignMap=signTexture('MOTOR EMPIRE','700 m² PREMIUM GALERİ','#161b24','#d8a868');
      signs.push(mainSignMap);
      g.add(put(new T.Mesh(box(3.4,.80,.05),mat(new T.MeshBasicMaterial({map:mainSignMap}))),10.8,2.2,6.60));
    }),
  ]);

  scene.add(root);

  return {
    textureSize:()=>surfaceSize,
    texture(size,nextDetail) {
      if (detail===nextDetail && surfaceSize===size) return;
      detail=nextDetail;surfaceSize=size;
      const old=[sand,marble,wood];
      sand=sandstoneTileSurface(size,detail);
      marble=marbleSurface(size,detail);
      wood=woodSlatsSurface(size,detail);
      serviceFloorMat.map=sand.color;serviceFloorMat.normalMap=sand.normal??null;serviceFloorMat.roughnessMap=sand.roughness??null;
      serviceFloorMat.needsUpdate=true;
      marbleMat.map=marble.color;marbleMat.normalMap=marble.normal??null;marbleMat.roughnessMap=marble.roughness??null;
      marbleMat.needsUpdate=true;
      woodMat.map=wood.color;woodMat.normalMap=wood.normal??null;woodMat.roughnessMap=wood.roughness??null;
      woodMat.needsUpdate=true;
      for (const s of old) for (const m of Object.values(s)) m?.dispose();
    },
    cutaway(eye,target) {
      for (const [name,group] of Object.entries(walls)) {
        const isFront=name==='south'||name==='east';
        group.visible=isFront ? eye.y>1.8 || !cutaway(name,eye,target,true,20) : !cutaway(name,eye,target,false,20);
      }
      midPartition.visible=!(eye.y<2.6 && eye.z>-2.2 && target.z<-2.2);
      lightsGroup.visible=eye.y<18;
    },
    hiddenWalls:()=>Object.entries(walls).filter(([,group])=>!group.visible).map(([name])=>name),
    dispose() {
      root.removeFromParent();
      for (const s of [sand,marble,wood]) for (const m of Object.values(s)) m?.dispose();
      metalMap?.dispose();
      for (const s of signs) s.dispose();
      for (const item of instances) item.dispose();
      for (const item of geometries) item.dispose();
      for (const item of materials) item.dispose();
    },
  };
}
