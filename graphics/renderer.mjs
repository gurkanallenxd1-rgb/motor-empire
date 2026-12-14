import { contactMap } from './surfaces.mjs?v=0.26-562';
import { garageCamera,tapGesture } from './camera.mjs?v=0.26-562';
import * as T from './vendor/three.module.min.js';
import { OrbitControls,RoomEnvironment } from './vendor/addons.mjs';
import { createAssets,DISPLAY_PLINTH,LIFT_10,LIFT_20,PAD_10,PAD_20,spriteTexture } from './assets.mjs?v=0.26-562';
import { garageBays,initialQuality,qualityProfile,serviceBayCount } from './config.mjs?v=0.26-562';
import { buildWorkshop } from './garage.mjs?v=0.26-562';
import { buildWorkshop as buildWorkshopLegacy } from './garage-v41.mjs?v=0.26-562';
import { motorcycleAsset } from './registry.mjs?v=0.26-562';
import { modelOf } from '../bikes.mjs?v=0.26-562';
import { watchSprite,spriteKey } from '../sprite-display.mjs?v=0.26-562';

const offset = new T.Vector3(15,17,21);
const inspectOffset = new T.Vector3(2.6,1.5,3.4);

export function createRenderer(canvas,settings,callbacks,{inspection=false,capacity=10,legacy3d=false}={}) {
  const cam=garageCamera(capacity);
  const bays=garageBays(capacity);
  const serviceCount=serviceBayCount(capacity);
  const context = canvas.getContext('webgl2',{alpha:false,antialias:settings.aa,powerPreference:'low-power'});
  if (!context || context.isContextLost()) throw new Error('WebGL 2 kullanılamıyor.');
  const renderer = new T.WebGLRenderer({canvas,context});
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=legacy3d?1.18:1.05;
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.shadowMap.autoUpdate=false;
  renderer.shadowMap.type=T.PCFShadowMap;
  const scene = new T.Scene();
  scene.background=new T.Color(0x171d25);
  const ambient = new T.HemisphereLight(0xf6eee0,0x454d56,legacy3d?1.18:.92);
  scene.add(ambient);
  const sun=new T.DirectionalLight(0xffe5c6,legacy3d?2.85:2.35);
  sun.position.set(-6,11,7);sun.castShadow=true;
  Object.assign(sun.shadow.camera,capacity===20?{left:-17,right:17,top:15,bottom:-15,near:1,far:55}:{left:-12,right:12,top:10,bottom:-11,near:1,far:40});
  sun.shadow.normalBias=.034;
  scene.add(sun);
  const cool=new T.DirectionalLight(0x9bc4eb,legacy3d?1.12:.85);
  cool.position.set(7,6,-6);scene.add(cool);
  const camera = new T.PerspectiveCamera(39,1,.07,110);
  const controls = new OrbitControls(camera,canvas);
  controls.enableDamping=!matchMedia('(prefers-reduced-motion: reduce)').matches;
  controls.minPolarAngle=inspection?.21:cam.minPolar;
  controls.maxPolarAngle=inspection?1.5:cam.maxPolar;
  controls.minDistance=inspection?1.35:cam.near;
  controls.maxDistance=inspection?8:cam.far;
  controls.dampingFactor=.14;
  controls.zoomToCursor=false;
  controls.rotateSpeed=.65;
  controls.panSpeed=.6;
  controls.zoomSpeed=.9;
  controls.enablePan=!inspection;
  const assets=createAssets(renderer);
  const workshop=inspection?null:(legacy3d?buildWorkshopLegacy(scene,capacity):buildWorkshop(scene,capacity));
  const stock=new T.Group();
  const rows=new Map();
  scene.add(stock);
  let envTarget;
  let envSize=0;
  let measureUntil=0;
  const garageBatches=[];
  const targetMin=new T.Vector3(inspection?-.4:-cam.targetX,inspection?0:.2,inspection?-.4:-cam.targetZ);
  const targetMax=new T.Vector3(inspection?.4:cam.targetX,inspection?1.4:1.2,inspection?.4:cam.targetZ);
  const clamped=new T.Vector3();
  const correction=new T.Vector3();
  let frame=0,lastFrame=-Infinity,alive=true,lost=false,active=true,intersecting=true;
  let automatic=initialQuality({memory:navigator.deviceMemory,cores:navigator.hardwareConcurrency});
  let profile;
  let missed=0;
  let measuring=false;
  let frameMillis=0;
  let frameCount=0;
  let targetAnimation;
  let lastMeasure=0,lastDrawMs=0;
  const gesture=tapGesture();
  const shadowGeometry=new T.PlaneGeometry(2.22,.92);
  const contact=contactMap();
  const shadowMaterial=new T.MeshBasicMaterial({map:contact,color:0x161a21,transparent:true,opacity:.55,depthWrite:false});

  function reflections(size) {
    if (!size) {
      scene.environment=null;
      envTarget?.dispose();
      envTarget=undefined;envSize=0;
      return;
    }
    if (size===envSize || lost) return;
    envTarget?.dispose();
    envSize=size;
    const room = new RoomEnvironment();
    const generator = new T.PMREMGenerator(renderer);
    envTarget = generator.fromScene(room,.06,.1,100,{size});
    scene.environment=envTarget.texture;
    generator.dispose();
    room.dispose();
  }

  function resize() {
    if (!alive || lost) return;
    const {clientWidth:w,clientHeight:h}=canvas;
    if (!w || !h) return;
    const ratio=Math.min(devicePixelRatio || 1,profile.dpr,Math.sqrt(1_750_000/(w*h)));
    renderer.setPixelRatio(ratio);
    renderer.setSize(w,h,false);
    camera.aspect=w/h;camera.updateProjectionMatrix();
    invalidate();
  }

  function updateOptions(value) {
    settings=value;
    const before=profile;
    profile=qualityProfile(settings,automatic);
    const environment=profile.reflection<=0 ? 0
      : profile.name==='ultra' && settings.reflections==='auto' ? 256
      : profile.name==='low' || settings.reflections==='low' ? 64 : 128;
    reflections(environment);
    scene.environmentIntensity=profile.reflection;
    renderer.shadowMap.enabled=Boolean(profile.shadow);
    sun.castShadow=Boolean(profile.shadow);
    if (before?.shadow!==profile.shadow) {
      sun.shadow.map?.dispose();
      sun.shadow.map=null;
      if (profile.shadow) sun.shadow.mapSize.set(profile.shadow,profile.shadow);
    }
    const detail=profile.name==='high' || profile.name==='ultra';
    workshop?.texture(profile.texture,detail);
    callbacks.profile?.({...profile,detail,environment,auto:settings.quality==='auto',fps:settings.fps,aa:settings.aa});
    for (const root of rows.values()) {
      const lod=root.userData.lod;
      if (lod) lod.levels[1].distance=profile.lod;
    }
    renderer.shadowMap.needsUpdate=true;
    canvas.dataset.quality=profile.name;
    if (!settings.meter) callbacks.measure?.(null);
    resize();
  }

  function invalidate() {
    if (alive && active && intersecting && !lost && !document.hidden && !frame) frame=requestAnimationFrame(draw);
  }

  function reset(animated=false) {
    if (inspection) moveTo(new T.Vector3(0,.7,0),inspectOffset,animated);
    else {
      const target=new T.Vector3(...cam.defaultTarget);
      const delta=new T.Vector3(...cam.defaultEye).sub(target);
      moveTo(target,delta,animated);
    }
  }

  function moveTo(point,delta,animated) {
    if (!animated || !controls.enableDamping) {
      controls.target.copy(point);
      camera.position.copy(point).add(delta);
      controls.update();
    } else targetAnimation={start:performance.now(),target:point,position:point.clone().add(delta),
      oldTarget:controls.target.clone(),oldPosition:camera.position.clone()};
    invalidate();
  }

  function focus(point) {
    moveTo(point.clone().add(new T.Vector3(0,.54,0)),new T.Vector3(5.7,6,8.2),true);
  }

  function draw(now) {
    frame=0;
    if (document.hidden || lost || !active || !intersecting || !alive) return;
    if (now-lastFrame<1000/settings.fps-2) {invalidate();return;}
    if (targetAnimation) {
      const a=targetAnimation,p=Math.min(1,(now-a.start)/340);
      const smooth=p*p*(3-2*p);
      controls.target.lerpVectors(a.oldTarget,a.target,smooth);
      camera.position.lerpVectors(a.oldPosition,a.position,smooth);
      if (p===1) targetAnimation=undefined;else invalidate();
    }
    controls.update();
    clamped.copy(controls.target).clamp(targetMin,targetMax);
    camera.position.add(correction.subVectors(clamped,controls.target));
    controls.target.copy(clamped);
    if (!inspection) camera.position.y=Math.max(cam.eyeY,camera.position.y);
    if (workshop?.cutaway(camera.position,controls.target)) renderer.shadowMap.needsUpdate=true;
    const drawStart=performance.now();
    for (const root of rows.values()) {
      const dist=camera.position.distanceTo(root.position);
      if (root.children[0]) root.children[0].visible=dist<profile.lod*3.2;
    }
    renderer.render(scene,camera);
    lastDrawMs=performance.now()-drawStart;
    const elapsed=now-lastFrame;
    if (elapsed>0 && Number.isFinite(elapsed) && (measuring || targetAnimation || now<measureUntil) && lastFrame>=lastMeasure) {
      frameMillis+=elapsed;frameCount++;
      if (settings.meter && (frameMillis>=350 || frameCount>=20)) {
        lastMeasure=now;
        callbacks.measure?.({fps:Math.round(1000*frameCount/frameMillis),triangles:renderer.info.render.triangles,
          textures:renderer.info.memory.textures,geometries:renderer.info.memory.geometries});
        frameMillis=0;frameCount=0;
      }
      missed=elapsed>1000/settings.fps*1.42 ? missed+1 : Math.max(0,missed-1);
      if (settings.quality==='auto' && automatic!=='low' && missed>=18) {
        missed=0;automatic='low';updateOptions(settings);
      }
    }
    lastFrame=now;
  }

  const spriteMaps=new Map();
  function fallback(bike,root) {
    root.userData.fallback=true;
    const key=spriteKey(bike);
    if (!key) return;
    let entry=spriteMaps.get(key);
    if (!entry) {
      const fresh = {refs:0,pending:null};
      let best;
      fresh.pending = Promise.resolve().then(()=>watchSprite(bike,asset=>{ if (asset) best = asset; },
        ()=>alive && spriteMaps.get(key)===fresh)).then(()=>{
        if ((!best || best.retry) && spriteMaps.get(key)===fresh) spriteMaps.delete(key);
        return best ? spriteTexture(best.image) : null;
      });
      entry = fresh;
      spriteMaps.set(key,entry);
    }
    entry.refs++;
    const previous=root.userData.release;
    root.userData.release=()=>{
      previous?.();
      if (--entry.refs===0) {
        if (spriteMaps.get(key)===entry) spriteMaps.delete(key);
        entry.pending.then(map=>map?.dispose(),()=>{});
      }
    };
    entry.pending.then(map=>{
      if (!map || !alive || !root.parent) return;
      const sprite=new T.Sprite(new T.SpriteMaterial({map,transparent:true,alphaTest:.17,depthWrite:false,toneMapped:false}));
      const width=2.24;
      const height=width*(map.image.naturalHeight ?? map.image.height)/(map.image.naturalWidth ?? map.image.width);
      sprite.scale.set(width,height,1);sprite.position.y=height*.49;
      root.add(sprite);
      countFallbacks();
      invalidate();
    },()=>{});
  }
  function countFallbacks() {
    const count=[...rows.values()].filter(row=>row.userData.fallback).length;
    canvas.dataset.fallbacks=String(count);
    callbacks.fallbacks?.(count);
  }

  function mountBike(bike,root) {
    const url=motorcycleAsset(modelOf(bike)?.id,bike.year,bike.color,bike.paintAccent);
    if (!url) {fallback(bike,root);return;}
    const handle=assets.acquire(new URL(url,import.meta.url).href);
    root.userData.release=handle.release;
    handle.model.then(model=>{
      if (!alive || !root.parent) return;
      model.traverse(node=>{if(node.isMesh) node.castShadow=node.receiveShadow=true;});
      const lod=new T.LOD();
      lod.addLevel(model,0);
      const distant=new T.Group();
      fallback(bike,distant);
      lod.addLevel(distant,profile.lod);
      root.userData.lod=lod;
      root.add(lod);
      if (inspection) callbacks.model?.();
      root.userData.release=()=>{handle.release();distant.userData.release?.();};
      renderer.shadowMap.needsUpdate=true;invalidate();
    },()=>{
      if (!alive || !root.parent) return;
      fallback(bike,root);countFallbacks();
      if (inspection) callbacks.modelFallback?.();
    });
  }

  function remove(root) {
    root.removeFromParent();
    root.userData.release?.();
    root.traverse(node=>{if(node.isSprite)node.material.dispose();});
  }

  function update(entries) {
    const incoming = new Set(entries.map(({bike})=>bike.id));
    for (const [id,root] of rows) if (!incoming.has(id)) {remove(root);rows.delete(id);}
    for (const {bike,bay,zone} of entries) {
      const [x,z]=inspection?[0,0]:bays[bay.index];
      const key=spriteKey(bike);
      let root=rows.get(bike.id);
      if (root && root.userData.sprite!==key) {remove(root);rows.delete(bike.id);root=null;}
      if (!root) {
        root=new T.Group();root.userData.sprite=key;
        stock.add(root);
        rows.set(bike.id,root);
        const shadow=new T.Mesh(shadowGeometry,shadowMaterial);
        shadow.position.y=.008;shadow.rotation.x=-Math.PI/2;
        root.add(shadow);
        mountBike(bike,root);
      }
      root.userData.bike=bike;
      root.userData.zone=zone;
      root.position.set(x,inspection?0:bay.index<serviceCount?(legacy3d?.466:.456):(legacy3d?.109:.116),z);
    }
    canvas.dataset.visibleBikes=String(rows.size);
    countFallbacks();
    renderer.shadowMap.needsUpdate=true;invalidate();
  }

  if (!inspection) {
    const instanceGlb=(url,positions,yOffset)=>{
      const handle=assets.acquire(url);
      return handle.model.then(template=>{
        if (!alive || !positions.length) return;
        const transform=new T.Matrix4();
        template.updateMatrixWorld(true);
        template.traverse(node=>{
          if (!node.isMesh) return;
          const batch=new T.InstancedMesh(node.geometry,node.material,positions.length);
          for (const [index,[x,z]] of positions.entries()) {
            transform.makeTranslation(x,yOffset,z).multiply(node.matrixWorld);
            batch.setMatrixAt(index,transform);
          }
          batch.castShadow=batch.receiveShadow=true;
          batch.computeBoundingSphere();
          scene.add(batch);
          garageBatches.push(batch);
        });
      });
    };
    const padUrl=legacy3d ? DISPLAY_PLINTH : (capacity===20 ? PAD_20 : PAD_10);
    const jobs=[instanceGlb(padUrl,bays.slice(serviceCount),legacy3d?.009:.03)];
    if (!legacy3d) {
      const liftUrl=capacity===20 ? LIFT_20 : LIFT_10;
      jobs.push(instanceGlb(liftUrl,bays.slice(0,serviceCount),.03));
    }
    Promise.all(jobs).then(()=>{
      if (!alive) return;
      canvas.dataset.glb='ready';
      renderer.shadowMap.needsUpdate=true;invalidate();
    },()=>{if(alive)canvas.dataset.glb='fallback';});
  }

  const raycaster=new T.Raycaster();
  const pointer=new T.Vector2();
  function up(event) {
    if (!gesture.up(event) || inspection) return;
    const rect=canvas.getBoundingClientRect();
    pointer.set((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1);
    raycaster.setFromCamera(pointer,camera);
    for (const hit of raycaster.intersectObjects(stock.children,true)) {
      let node=hit.object;
      while (node && !node.userData.bike) node=node.parent;
      if (node) { focus(node.position);callbacks.select?.(node.userData.bike);break; }
    }
  }

  function onLost(event) {
    event.preventDefault();lost=true;
    callbacks.status('lost');
    dispose();
    canvas.addEventListener('webglcontextrestored',()=>callbacks.status('restart'),{once:true});
  }
  const suppress=event=>event.preventDefault();
  const events={webglcontextlost:onLost,pointerdown:event=>gesture.down(event),
    pointermove:event=>gesture.move(event),pointerup:up,pointercancel:up,
    lostpointercapture:up,contextmenu:suppress,selectstart:suppress,dragstart:suppress};
  for (const [event,listener] of Object.entries(events)) canvas.addEventListener(event,listener);
  controls.addEventListener('change',invalidate);
  controls.addEventListener('start',()=>{measuring=true;lastMeasure=performance.now();frameMillis=0;frameCount=0;targetAnimation=undefined;invalidate();});
  controls.addEventListener('end',()=>{measuring=false;measureUntil=performance.now()+450;});
  const observer=new ResizeObserver(resize);observer.observe(canvas);
  const intersection=new IntersectionObserver(([entry])=>{intersecting=entry.isIntersecting;invalidate();});
  intersection.observe(canvas);
  document.addEventListener('visibilitychange',invalidate);
  updateOptions(settings);
  reset();
  function dispose() {
    if (!alive) return;
    alive=false;
    cancelAnimationFrame(frame);observer.disconnect();intersection.disconnect();
    document.removeEventListener('visibilitychange',invalidate);
    for (const [event,listener] of Object.entries(events)) canvas.removeEventListener(event,listener);
    controls.dispose();workshop?.dispose();
    for (const row of rows.values()) remove(row);
    rows.clear();
    for (const batch of garageBatches) {batch.removeFromParent();batch.dispose();}
    sun.shadow.map?.dispose();
    shadowGeometry.dispose();shadowMaterial.dispose();contact.dispose();assets.dispose();envTarget?.dispose();
    renderer.dispose();
    if (!context.isContextLost()) renderer.forceContextLoss();
  }
  return {
    update,updateOptions,
    cameraState:()=>({eye:camera.position.toArray(),target:controls.target.toArray(),distance:camera.position.distanceTo(controls.target),
      hidden:workshop?.hiddenWalls()??[]}),
    reset:()=>reset(true),
    metrics:()=>({capacity,drawMs:lastDrawMs,width:canvas.width,height:canvas.height,surface:workshop?.textureSize(),
      shadow:renderer.shadowMap.enabled?sun.shadow.mapSize.x:0,reflection:scene.environmentIntensity,
      environment:Boolean(scene.environment),environmentSize:envSize,
      detailedSurfaces:profile.name==='high'||profile.name==='ultra',aa:context.getContextAttributes()?.antialias,
      render:{...renderer.info.render},resources:{...renderer.info.memory}}),
    active(value){active=value;if(!value){cancelAnimationFrame(frame);frame=0;}invalidate();},
    dispose,
  };
}
