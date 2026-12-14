import * as T from './vendor/three.module.min.js';
import { garageBays, serviceBayCount } from './config.mjs?v=0.26-560';
import { cutaway } from './camera.mjs?v=0.26-560';
import { mergeSpareProps } from './static-props.mjs?v=0.26-560';
import { brushedMetalMap, marbleSurface, tiledSurface, woodSurface } from './surfaces.mjs?v=0.26-560';

function signTexture(title, subtitle, bg='#18202a', accent='#ffb569') {
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=128;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle=bg;
  ctx.fillRect(0,0,512,128);
  ctx.fillStyle=accent;
  ctx.fillRect(0,0,512,8);
  ctx.fillRect(0,120,512,8);
  ctx.fillStyle='#f4f7fb';
  ctx.font='700 40px system-ui, sans-serif';
  ctx.textAlign='center';
  ctx.fillText(title,256,64);
  if (subtitle) {
    ctx.fillStyle=accent;
    ctx.font='600 22px system-ui, sans-serif';
    ctx.fillText(subtitle,256,100);
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}

export function buildPremiumGallery20(scene, detail=false) {
  const root=new T.Group();
  const geometries=[];
  const materials=[];
  const instances=[];
  const signs=[];
  const geometry=value=>{geometries.push(value);return value;};
  const material=value=>{materials.push(value);return value;};
  const placed=(mesh,x,y,z)=>{mesh.position.set(x,y,z);return mesh;};
  const box=(w,h,d)=>geometry(new T.BoxGeometry(w,h,d));
  const cyl=(rt,rb,h,seg=16)=>geometry(new T.CylinderGeometry(rt,rb,h,seg));

  const bays=garageBays(20);
  const serviceCount=serviceBayCount(20);
  const serviceBays=bays.slice(0,serviceCount);
  const showroomBays=bays.slice(serviceCount);

  let surfaceSize=detail?512:256;
  let surface=tiledSurface(surfaceSize,detail);
  let marble=marbleSurface(surfaceSize,detail);
  let woodMap=woodSurface(128);
  const metalMap=brushedMetalMap();

  const epoxyMat=material(new T.MeshStandardMaterial({
    color:0x404954,roughness:.58,metalness:.06,
    map:surface.color,normalMap:surface.normal??null,roughnessMap:surface.roughness??null,
  }));
  const marbleMat=material(new T.MeshStandardMaterial({
    color:0xf3eee6,roughness:.24,metalness:.04,
    map:marble.color,normalMap:marble.normal??null,roughnessMap:marble.roughness??null,
  }));
  const woodMat=material(new T.MeshStandardMaterial({
    color:0xb88656,roughness:.62,metalness:.04,map:woodMap,
  }));
  const darkMetalMat=material(new T.MeshStandardMaterial({
    color:0x232933,roughness:.44,metalness:.74,roughnessMap:metalMap,metalnessMap:metalMap,
  }));
  const steelMat=material(new T.MeshStandardMaterial({
    color:0x949eaa,roughness:.36,metalness:.82,roughnessMap:metalMap,metalnessMap:metalMap,
  }));
  const liftDeckMat=material(new T.MeshStandardMaterial({
    color:0x2d3540,roughness:.48,metalness:.68,roughnessMap:metalMap,
  }));
  const accentMat=material(new T.MeshStandardMaterial({
    color:0xe58a34,roughness:.42,metalness:.28,
  }));
  const yellowMat=material(new T.MeshStandardMaterial({
    color:0xd8a838,roughness:.55,metalness:.1,
  }));
  const wallMat=material(new T.MeshStandardMaterial({
    color:0x2e3540,roughness:.82,metalness:.04,
  }));
  const plasterMat=material(new T.MeshStandardMaterial({
    color:0xdad5cc,roughness:.76,metalness:.02,
  }));
  const redCabinetMat=material(new T.MeshStandardMaterial({
    color:0x9f2d2d,roughness:.46,metalness:.36,
  }));
  const leatherMat=material(new T.MeshStandardMaterial({
    color:0x362a24,roughness:.68,metalness:.05,
  }));
  const cushionMat=material(new T.MeshStandardMaterial({
    color:0x4a3b33,roughness:.74,metalness:.03,
  }));
  const ledMat=material(new T.MeshBasicMaterial({color:0xfff4e0}));
  const warmLedMat=material(new T.MeshBasicMaterial({color:0xffcf88}));
  const glassMat=material(new T.MeshPhysicalMaterial({
    color:0xd8eef8,roughness:.08,metalness:0,transmission:.78,transparent:true,opacity:.24,depthWrite:false,
  }));

  // 1. Floors: 700 m² (28m x 25m) — Service Epoxy (North) + Polished Marble Showroom (South)
  const serviceFloor=new T.Mesh(box(28,.12,10.3),epoxyMat);
  serviceFloor.position.set(0,-.06,-7.35);
  serviceFloor.receiveShadow=true;
  root.add(serviceFloor);

  const showroomFloor=new T.Mesh(box(28,.12,14.7),marbleMat);
  showroomFloor.position.set(0,-.06,5.15);
  showroomFloor.receiveShadow=true;
  root.add(showroomFloor);

  // Subtle threshold strip & safety walkways
  const threshold=new T.Mesh(box(28,.014,.14),darkMetalMat);
  threshold.position.set(0,.007,-2.2);
  threshold.receiveShadow=true;
  root.add(threshold);

  const aisleLine=new T.Mesh(box(.08,.006,23.2),yellowMat);
  aisleLine.position.set(6.2,.004,0);
  root.add(aisleLine);

  const serviceLine=new T.Mesh(box(19.2,.006,.08),yellowMat);
  serviceLine.position.set(-3.8,.004,-2.65);
  root.add(serviceLine);

  // 2. Instanced Helper
  const matrix=new T.Matrix4();
  const instance=(geo,mat,positions,shadow=true)=>{
    if (!positions.length) return;
    const mesh=new T.InstancedMesh(geo,mat,positions.length);
    for (const [i,[x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1]] of positions.entries()) {
      matrix.makeRotationFromEuler(new T.Euler(rx,ry,rz));
      matrix.scale(new T.Vector3(sx,sy,sz));
      matrix.setPosition(x,y,z);
      mesh.setMatrixAt(i,matrix);
    }
    mesh.castShadow=shadow;
    mesh.receiveShadow=true;
    mesh.computeBoundingSphere();
    root.add(mesh);
    instances.push(mesh);
  };

  // 3. 8 Hydraulic Service Lifts (Instanced)
  instance(box(2.55,.04,1.25),darkMetalMat,serviceBays.map(([x,z])=>[x,.02,z]));
  instance(box(.14,.38,.72),accentMat,serviceBays.map(([x,z])=>[x-.35,.21,z,0,0,.48]));
  instance(box(.14,.38,.72),accentMat,serviceBays.map(([x,z])=>[x+.35,.21,z,0,0,-.48]));
  instance(box(2.45,.07,1.18),liftDeckMat,serviceBays.map(([x,z])=>[x,.43,z]));
  instance(box(2.48,.025,.05),yellowMat,serviceBays.map(([x,z])=>[x,.43,z+.6]));
  instance(box(2.48,.025,.05),yellowMat,serviceBays.map(([x,z])=>[x,.43,z-.6]));
  instance(box(.24,.32,.38),darkMetalMat,serviceBays.map(([x,z])=>[x-.95,.62,z]));
  instance(box(.55,.04,1.02),steelMat,serviceBays.map(([x,z])=>[x+1.45,.21,z,0,0,-.34]));

  // 8 Tool Cabinets & Diagnostic Stations along service bays
  instance(box(.92,.88,.52),redCabinetMat,serviceBays.map(([x,z])=>[x-1.75,.44,z-.35]));
  instance(box(.94,.04,.54),steelMat,serviceBays.map(([x,z])=>[x-1.75,.9,z-.35]));

  // 4. 12 Showroom Platform Base Pads & Warm LED Rings (Plinth GLB sits on top via renderer.mjs)
  instance(box(2.7,.035,1.65),darkMetalMat,showroomBays.map(([x,z])=>[x,.018,z]));
  instance(box(2.74,.012,1.69),warmLedMat,showroomBays.map(([x,z])=>[x,.008,z]),false);

  // 5. Central Glass Partition separating Service & Showroom (with open central & east aisles)
  const midPartition=new T.Group();
  for (const [cx,w] of [[-7.6,9.2],[3.9,2.8]]) {
    const frameBot=new T.Mesh(box(w,.12,.1),darkMetalMat);
    frameBot.position.set(cx,.06,-2.2);
    const frameTop=new T.Mesh(box(w,.1,.1),darkMetalMat);
    frameTop.position.set(cx,2.75,-2.2);
    const pane=new T.Mesh(box(w-.1,2.55,.03),glassMat);
    pane.position.set(cx,1.4,-2.2);
    midPartition.add(frameBot,frameTop,pane);
  }
  for (const mx of [-12.2,-7.6,-3.0,2.5,5.3]) {
    const post=new T.Mesh(box(.08,2.8,.1),darkMetalMat);
    post.position.set(mx,1.4,-2.2);
    post.castShadow=true;
    midPartition.add(post);
  }
  root.add(midPartition);

  // 6. East Wing Rooms (x: +7.8 to +13.6) — Storage, Executive Office, VIP Lounge, Reception
  const props=new T.Group();

  // 6a. Parts Storage / Depo (x: 8.2..13.5, z: -12.0..-7.0)
  for (const rz of [-11.4,-9.6]) {
    for (const rx of [9.4,11.8]) {
      props.add(placed(new T.Mesh(box(1.9,.05,.7),darkMetalMat),rx,.65,rz));
      props.add(placed(new T.Mesh(box(1.9,.05,.7),darkMetalMat),rx,1.35,rz));
      props.add(placed(new T.Mesh(box(1.9,.05,.7),darkMetalMat),rx,2.05,rz));
      for (const px of [-.9,.9]) for (const pz of [-.3,.3]) {
        props.add(placed(new T.Mesh(box(.06,2.2,.06),steelMat),rx+px,1.1,rz+pz));
      }
      props.add(placed(new T.Mesh(box(.65,.42,.48),accentMat),rx-.4,.88,rz));
      props.add(placed(new T.Mesh(box(.55,.38,.45),redCabinetMat),rx+.4,1.56,rz));
    }
  }
  const storageDivider=new T.Mesh(box(5.8,2.6,.12),wallMat);
  storageDivider.position.set(10.9,1.3,-6.7);
  storageDivider.castShadow=storageDivider.receiveShadow=true;
  props.add(storageDivider);

  // 6b. Executive Office / Yönetici Ofisi (x: 8.2..13.5, z: -6.3..-0.6)
  const officeGlassWest=new T.Mesh(box(.04,2.6,3.4),glassMat);
  officeGlassWest.position.set(7.9,1.3,-3.6);
  const officeGlassSouth=new T.Mesh(box(5.6,2.6,.04),glassMat);
  officeGlassSouth.position.set(10.8,1.3,-.5);
  props.add(officeGlassWest,officeGlassSouth);
  props.add(placed(new T.Mesh(box(.08,2.7,.08),darkMetalMat),7.9,1.35,-5.3));
  props.add(placed(new T.Mesh(box(.08,2.7,.08),darkMetalMat),7.9,1.35,-1.9));
  props.add(placed(new T.Mesh(box(.08,2.7,.08),darkMetalMat),7.9,1.35,-.5));
  // Executive desk & chair
  props.add(placed(new T.Mesh(box(2.2,.08,1.0),woodMat),10.8,.76,-3.5));
  props.add(placed(new T.Mesh(box(.1,1.4,.85),darkMetalMat),9.8,.38,-3.5));
  props.add(placed(new T.Mesh(box(.55,.72,.85),darkMetalMat),11.55,.38,-3.5));
  props.add(placed(new T.Mesh(box(.65,.12,.62),leatherMat),10.8,.48,-4.35));
  props.add(placed(new T.Mesh(box(.6,.75,.1),leatherMat),10.8,.9,-4.62));
  const officeSignMap=signTexture('YÖNETİCİ OFİSİ','Executive Suite','#1d242e','#d8a868');
  signs.push(officeSignMap);
  const officeSign=new T.Mesh(box(1.6,.4,.04),material(new T.MeshBasicMaterial({map:officeSignMap})));
  officeSign.position.set(10.8,2.35,-.52);
  props.add(officeSign);

  // 6c. VIP Customer Lounge (x: 8.2..13.5, z: +0.2..+5.8)
  const loungeBack=new T.Mesh(box(.14,2.8,5.4),woodMat);
  loungeBack.position.set(13.6,1.4,3.0);
  loungeBack.castShadow=loungeBack.receiveShadow=true;
  props.add(loungeBack);
  // L-shaped sofa + marble coffee table + espresso bar
  props.add(placed(new T.Mesh(box(.95,.42,3.1),leatherMat),12.5,.25,3.0));
  props.add(placed(new T.Mesh(box(.24,.78,3.1),cushionMat),12.92,.58,3.0));
  props.add(placed(new T.Mesh(box(1.9,.42,.95),leatherMat),11.6,.25,1.8));
  props.add(placed(new T.Mesh(box(1.2,.06,.75),marbleMat),10.9,.42,3.3));
  props.add(placed(new T.Mesh(box(.9,.36,.55),darkMetalMat),10.9,.21,3.3));
  props.add(placed(new T.Mesh(box(.85,.95,1.9),woodMat),9.0,.48,4.9));
  props.add(placed(new T.Mesh(box(.9,.06,1.95),marbleMat),9.0,.97,4.9));
  const vipSignMap=signTexture('VIP MÜŞTERİ ALANI','Lounge & Espresso','#241e1b','#e5a858');
  signs.push(vipSignMap);
  const vipSign=new T.Mesh(box(1.8,.45,.04),material(new T.MeshBasicMaterial({map:vipSignMap})));
  vipSign.position.set(13.48,2.25,3.0);
  vipSign.rotation.y=-Math.PI/2;
  props.add(vipSign);

  // 6d. Reception / Resepsiyon (x: 8.0..13.2, z: +6.5..+11.4)
  props.add(placed(new T.Mesh(box(3.4,1.05,.72),woodMat),10.5,.53,8.6));
  props.add(placed(new T.Mesh(box(3.48,.07,.78),marbleMat),10.5,1.08,8.6));
  props.add(placed(new T.Mesh(box(.52,.34,.04),darkMetalMat),9.8,1.28,8.55));
  props.add(placed(new T.Mesh(box(.52,.34,.04),darkMetalMat),11.2,1.28,8.55));
  const mainSignMap=signTexture('MOTOR EMPIRE','700 m² PREMIUM GALERİ','#161b24','#ffb569');
  signs.push(mainSignMap);
  const mainSign=new T.Mesh(box(3.6,.9,.06),material(new T.MeshBasicMaterial({map:mainSignMap})));
  mainSign.position.set(10.5,2.25,6.8);
  props.add(mainSign);

  // Decorative architectural planters
  for (const [px,pz] of [[7.6,7.2],[7.6,10.6],[-12.8,11.2]]) {
    props.add(placed(new T.Mesh(cyl(.28,.22,.48,12),darkMetalMat),px,.24,pz));
    const foliage=new T.Mesh(geometry(new T.SphereGeometry(.38,10,8)),
      material(new T.MeshStandardMaterial({color:0x3a643d,roughness:.78})));
    foliage.position.set(px,.72,pz);
    props.add(foliage);
  }

  for (const item of props.children) {
    if (item.isMesh) item.castShadow=item.receiveShadow=true;
  }
  mergeSpareProps(props);
  root.add(props);

  // 7. Overhead Lighting Fixtures & Timber Ceiling Baffles (hidden on cutaway)
  const ceilingGroup=new T.Group();
  const beamMat=woodMat;
  for (let bx=-11;bx<=5;bx+=4) {
    const beam=new T.Mesh(box(.16,.24,14.2),beamMat);
    beam.position.set(bx,4.65,5.0);
    ceilingGroup.add(beam);
  }
  for (const [lx,lz] of [...serviceBays,...showroomBays]) {
    const lamp=new T.Mesh(box(1.55,.04,.22),ledMat);
    lamp.position.set(lx,4.42,lz);
    ceilingGroup.add(lamp);
  }
  root.add(ceilingGroup);

  // 8. Four Perimeter Walls (Cutaway-aware)
  const makeWall=(name,build)=>{
    const group=new T.Group();
    build(group);
    for (const item of group.children) if (!item.material?.transparent) item.receiveShadow=true;
    root.add(group);
    return [name,group];
  };

  const walls=Object.fromEntries([
    makeWall('north',g=>{
      const back=new T.Mesh(box(28.2,4.8,.18),wallMat);
      back.position.set(0,2.4,-12.5);
      const serviceSignMap=signTexture('SERVİS ATÖLYESİ','8 HİDROLİK LİFT · EKSPRES BAKIM','#18202a','#ffb569');
      signs.push(serviceSignMap);
      const serviceSign=new T.Mesh(box(4.4,1.0,.06),material(new T.MeshBasicMaterial({map:serviceSignMap})));
      serviceSign.position.set(-3.3,3.3,-12.35);
      g.add(back,serviceSign);
    }),
    makeWall('west',g=>{
      const serviceSide=new T.Mesh(box(.18,4.8,10.5),wallMat);
      serviceSide.position.set(-14,2.4,-7.3);
      const showroomSide=new T.Mesh(box(.18,4.8,14.7),plasterMat);
      showroomSide.position.set(-14,2.4,5.15);
      const woodAccent=new T.Mesh(box(.08,3.6,8.0),woodMat);
      woodAccent.position.set(-13.86,1.8,4.8);
      g.add(serviceSide,showroomSide,woodAccent);
    }),
    makeWall('east',g=>{
      const backWall=new T.Mesh(box(.18,4.8,10.5),wallMat);
      backWall.position.set(14,2.4,-7.3);
      const glassFacade=new T.Mesh(box(.05,3.8,14.5),glassMat);
      glassFacade.position.set(14,2.1,5.1);
      g.add(backWall,glassFacade);
      for (let gz=-1.5;gz<=12.0;gz+=3.4) {
        const mullion=new T.Mesh(box(.12,4.4,.12),darkMetalMat);
        mullion.position.set(14,2.2,gz);
        g.add(mullion);
      }
    }),
    makeWall('south',g=>{
      for (const [sx,w] of [[-9.2,9.4],[9.2,9.4]]) {
        const glass=new T.Mesh(box(w,3.8,.05),glassMat);
        glass.position.set(sx,2.1,12.5);
        g.add(glass);
      }
      const lintel=new T.Mesh(box(28.2,.75,.2),darkMetalMat);
      lintel.position.set(0,4.4,12.5);
      g.add(lintel);
      for (const mx of [-13.8,-9.2,-4.5,4.5,9.2,13.8]) {
        const mullion=new T.Mesh(box(.12,4.4,.12),darkMetalMat);
        mullion.position.set(mx,2.2,12.5);
        g.add(mullion);
      }
    }),
  ]);

  scene.add(root);

  return {
    textureSize:()=>surfaceSize,
    texture(size,nextDetail) {
      if (detail===nextDetail && surfaceSize===size) return;
      detail=nextDetail;surfaceSize=size;
      const prevS=surface,prevM=marble;
      surface=tiledSurface(size,detail);
      marble=marbleSurface(size,detail);
      epoxyMat.map=surface.color;epoxyMat.normalMap=surface.normal??null;epoxyMat.roughnessMap=surface.roughness??null;
      epoxyMat.needsUpdate=true;
      marbleMat.map=marble.color;marbleMat.normalMap=marble.normal??null;marbleMat.roughnessMap=marble.roughness??null;
      marbleMat.needsUpdate=true;
      for (const map of [prevS.color,prevS.normal,prevS.roughness,prevM.color,prevM.normal,prevM.roughness]) map?.dispose();
    },
    cutaway(eye,target) {
      for (const [name,group] of Object.entries(walls)) {
        group.visible=!cutaway(name,eye,target,name==='south'||name==='east',20);
      }
      // Keep central partition clear when camera is looking from south/low angles across it
      midPartition.visible=!(eye.y<3.2 && eye.z>-2.2 && target.z<-2.2);
      ceilingGroup.visible=eye.y<4.2;
    },
    hiddenWalls:()=>Object.entries(walls).filter(([,group])=>!group.visible).map(([name])=>name),
    dispose() {
      root.removeFromParent();
      for (const map of [surface.color,surface.normal,surface.roughness,marble.color,marble.normal,marble.roughness,woodMap,metalMap,...signs]) {
        map?.dispose();
      }
      for (const item of instances) item.dispose();
      for (const item of geometries) item.dispose();
      for (const item of materials) item.dispose();
    },
  };
}
