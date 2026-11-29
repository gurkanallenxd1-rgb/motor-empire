// SPDX-License-Identifier: MIT
// Original geometry authored for MOTOR EMPIRE. Dimensions are illustrative metres.
import * as T from './vendor/three.module.min.js';
import { BIKE_GEOMETRIES } from './motorcycle-specs.mjs?v=0.21';

const metals = {
  tire:[0x222429,.02,.96], black:[0x272a31,.24,.66], engine:[0x4a4d50,.54,.55],
  steel:[0xb4bcc4,.78,.31], darkMetal:[0x535e6d,.7,.39], seat:[0x26272d,.04,.92],
  lamp:[0xd8f7ff,.15,.2], glass:[0x263744,.38,.2], tail:[0xba142b,.22,.35],
  signal:[0xffa623,.23,.32], scratch:[0xc1b6ab,.14,.78],
};

function paint(value, fallback) {
  return /^#[0-9a-f]{6}$/i.test(value ?? '') ? value : fallback;
}

const spread = value=>[value,-value];
const vectors = coordinates=>coordinates.map(value=>new T.Vector3(...value));

function shell(sections) {
  const positions=[];
  for (const [x,y,halfHeight,halfWidth] of sections) {
    for(let i=0;i<8;i++){
      const angle=i*Math.PI/4;
      positions.push(x,y+Math.sin(angle)*halfHeight,Math.cos(angle)*halfWidth);
    }
  }
  const indices=[];
  for(let ring=0;ring<sections.length-1;ring++){
    for(let i=0;i<8;i++){
      const a=ring*8+i,b=ring*8+(i+1)%8;
      indices.push(a,a+8,b,b,a+8,b+8);
    }
  }
  const end=positions.length/3-8;
  for(let i=1;i<7;i++)indices.push(0,i,i+1,end,end+i+1,end+i);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function bundle(parts) {
  const positions=[], normals=[], indices=[];
  let offset=0;
  for (const {geometry,matrix} of parts) {
    geometry.applyMatrix4(matrix);
    positions.push(...geometry.attributes.position.array);
    normals.push(...geometry.attributes.normal.array);
    if (geometry.index) for (const index of geometry.index.array) indices.push(index+offset);
    else for(let index=0;index<geometry.attributes.position.count;index++)indices.push(index+offset);
    offset+=geometry.attributes.position.count;
    geometry.dispose();
  }
  const output=new T.BufferGeometry();
  output.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  output.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  output.setIndex(indices);
  output.computeBoundingSphere();
  return output;
}

function buildGeometry(model) {
  const batches=new Map();
  const revision=new T.Matrix4();
  const quaternion=new T.Quaternion();
  const up=new T.Vector3(0,1,0);
  const scale=new T.Vector3(1,1,1);
  function add(kind,geometry,position=[0,0,0],rotation=[0,0,0],tag='body') {
    const key=`${kind}:${tag}`;
    const parts=batches.get(key) ?? [];
    quaternion.setFromEuler(new T.Euler(...rotation));
    parts.push({geometry,matrix:revision.compose(new T.Vector3(...position),quaternion,scale).clone()});
    batches.set(key,parts);
  }
  function block(kind,xyz,size,tag='body',rotation=[0,0,0]) {
    add(kind,new T.BoxGeometry(...size),xyz,rotation,tag);
  }
  function rod(kind,a,b,r1,r2=r1,tag='body',sections=8) {
    const [start,end]=vectors([a,b]);
    const axis=end.clone().sub(start);
    const geometry=new T.CylinderGeometry(r2,r1,axis.length(),sections);
    quaternion.setFromUnitVectors(up,axis.normalize());
    const rotation=new T.Euler().setFromQuaternion(quaternion);
    add(kind,geometry,start.lerp(end,.5).toArray(),rotation.toArray().slice(0,3),tag);
  }
  const x=model.wheelbase/2;
  for (const [axle,radius,width] of [[x,model.front,.115],[-x,model.rear,.185]]) {
    const tire=[
      [.71,-.32],[.84,-.49],[.94,-.42],[.986,-.28],[1,0],[.986,.28],[.94,.42],[.84,.49],[.71,.32],[.71,-.32],
    ].map(([r,w])=>new T.Vector2(r*radius,w*width));
    add('tire',new T.LatheGeometry(tire,32),[axle,radius,0],[Math.PI/2,0,0]);
    const rim=radius*.73;
    for (const z of spread(width*.44)) {
      add('black',new T.TorusGeometry(rim,.012,6,30),[axle,radius,z]);
      rod('darkMetal',[axle,radius,z-.024],[axle,radius,z+.024],.062);
      for(let i=0;i<7;i++){
        const angle=(i/7)*2*Math.PI;
        rod('black',[axle+Math.cos(angle)*.045,radius+Math.sin(angle)*.045,z],
          [axle+Math.cos(angle+.28)*rim,radius+Math.sin(angle+.28)*rim,z],.016,.013);
      }
      add('steel',new T.RingGeometry(radius*.32,radius*.53,28),[axle,radius,z*1.3]);
      block('engine',[axle+.105,radius+.1,z*1.46],[.046,.071,.037]);
    }
  }

  const scooter=model.type==='scooter';
  const fairing=model.type==='sport';
  const width=model.width;
  const center=model.tank;
  // Rear subframe, saddle, sculpted tank and forward cowl.
  add('paint',shell([[-1.05,model.tail,.022,.025],[-.8,model.tail-.022,.072,.112*width],
    [-.57,model.tail-.09,.092,.145*width],[-.32,model.tail-.13,.06,.126*width]]));
  add('seat',shell([[-.98,model.tail+.022,.012,.077],[-.66,model.tail+.004,.035,.13*width],
    [-.26,model.tail-.086,.04,.152*width],[.01,model.tail-.065,.012,.105*width]]));
  if (!scooter) {
    add('paint',shell([[-.35,center-.16,.04,.13*width],[-.18,center-.09,.12,.193*width],
      [.12,center-.035,.164,.224*width],[.4,center-.105,.11,.148*width],[.48,center-.18,.055,.105*width]]));
    block('darkMetal',[.05,center+.125,0],[.097,.013,.094]);
  } else {
    add('paint',shell([[-.8,.56,.105,.116],[-.52,.53,.23,.235],[.13,.42,.11,.226],[.49,.49,.19,.171]]));
    block('seat',[.06,.446,0],[.48,.04,.337]);
  }

  const rounded=model.body==='rounded';
  const compact=model.body==='compact';
  add('paint',shell([[.34,model.nose-.146,.07,.09],[.49,model.nose-.07,.094,.18*width],
    [.69,model.nose,.10,(fairing || scooter ? .215 : compact ? .091 : .107)*width],
    [.817,model.nose-.026,rounded?.092:.05,rounded?.104:.07]]));
  add('glass',shell([[.51,model.nose+(fairing||scooter?.123:.06),.026,.096],
    [.63,model.nose+.066,.065,.133],[.76,model.nose+.046,.036,.094]]));

  for (const side of [1,-1]) {
    const z=.15*side;
    if(!fairing && !scooter) {
      for (const [a,b] of [
        [[-.41,.48,z],[.35,.86,z]],[[.35,.86,z],[-.2,.73,z]], [[-.2,.73,z],[.13,.43,z]],
        [[.13,.43,z],[-.41,.48,z]],[[-.41,.48,z],[-.21,.79,z]],[[-.21,.79,z],[-.78,.84,z*.65]],
      ]) rod('frame',a,b,.022);
    }
    // Machined forks and cast swingarm.
    rod('darkMetal',[x,model.front,z*.68],[.56,.63,z*.72],.03);
    rod('steel',[.56,.62,z*.72],[.428,model.nose+.05,z*.74],.028);
    rod('darkMetal',[-x,model.rear,z*.8],[-.21,.47,z],.032,.051);
    rod('steel',[.32,model.nose+.07,0],[.27,model.nose+.18,z*1.8],.017);
    rod('black',[.27,model.nose+.18,z*1.47],[.23,model.nose+.16,z*2.02],.022);
    rod('steel',[.25,model.nose+.16,z*1.7],[.34,model.nose+.14,z*2],.008,.006,'lever-'+side);
    rod('darkMetal',[.29,model.nose+.17,z*1.55],[.27,model.nose+.33,z*2.55],.009,.007,'mirror-'+side);
    block('black',[.25,model.nose+.33,z*2.56],[.106,.049,.128],'mirror-'+side,[0,-side*.21,0]);
    block('steel',[.203,model.nose+.33,z*2.56],[.011,.034,.105],'mirror-'+side);
    block('signal',[.65,model.nose-.06,z*1.18],[.043,.022,.041],'signal-'+side);

    if (fairing || scooter) {
      const sideBody=shell([[-.27,.65,.086,.033],[.04,.65,.213,.078],[.34,.72,.259,.082],[.59,model.nose-.065,.127,.049],[.7,model.nose,.064,.024]]);
      add('paint',sideBody,[0,0,z*1.11]);
      block('black',[.15,.728,z*1.63],[.212,.085,.018],'body',[0,0,-.45]);
      if(model.body==='wings') {
        add('black',shell([[.48,.812,.018,.06],[.59,.845,.026,.142],[.68,.848,.017,.072]]),[0,0,z*1.62]);
      }
      if(model.body==='intake')block('black',[.811,model.nose+.039,0],[.023,.035,.091]);
    } else {
      const flank=shell([[-.12,center-.13,.054,.054],[.22,center-.18,.115,.061],[.41,center-.214,.091,.05],[.51,center-.27,.031,.03]]);
      add('paint',flank,[0,0,z*1.23]);
      block('black',[.32,.663,z*1.49],[.145,.105,.039],'body',[0,0,-.36]);
      if(model.body==='angular')block('darkMetal',[.44,.724,z*1.19],[.126,.039,.047],'body',[0,0,-.52]);
    }
    for (let i=0;i<3;i++){
      const coverY=scooter?.565:center-.11;
      rod('scratch',[.088+i*.061,coverY,z*(scooter?1.65:1.51)],[.154+i*.061,coverY+.042,z*(scooter?1.65:1.51)],.0035,.0035,'scratch-'+side,5);
    }
  }

  const engineY=scooter?.375:.515;
  add('engine',shell([[-.37,engineY-.033,.086,.12],[-.24,engineY-.018,.133,.161],[.06,engineY+.026,.153,.161],
    [.24,engineY+.05,.106,.13],[.3,engineY+.021,.056,.087]]));
  const cylinders=model.engine==='twin'?2:model.engine==='triple'?3:model.engine==='single'?1:4;
  for(let i=0;i<cylinders;i++){
    const z=(i-(cylinders-1)/2)*.073;
    const lean=model.engine==='twin'? (i===0?-.03:.23):.14;
    rod('engine',[.03,engineY+.047,z],[lean,engineY+.238,z],.048,.053);
    for(let j=0;j<4;j++)block('darkMetal',[lean,engineY+.13+j*.023,z],[.084,.009,.10]);
    const pipe=new T.CatmullRomCurve3(vectors([[lean+.077,engineY+.162,z],[.333,engineY+.075,z],
      [.27,.354,z*1.03],[.043,.286,z*1.04],[-.265,.298,z*1.17]]));
    add('steel',new T.TubeGeometry(pipe,12,.013,6,false));
  }
  for (const z of spread(.169)) {
    rod('darkMetal',[-.092,engineY,z*.8],[-.092,engineY,z*1.16],.094);
    rod('steel',[-.092,engineY,z*1.16],[-.092,engineY,z*1.20],.062);
  }
  const high=model.exhaust==='high';
  for(const z of model.exhaust==='dual'?spread(.204):[.212]) {
    if(model.exhaust==='stub') {
      rod('darkMetal',[-.28,.303,z],[-.59,.381,z],.043,.061);
      continue;
    }
    rod('steel',[-.34,high?.58:.357,z],[-.845,high?.765:.514,z],.049,.077);
    rod('darkMetal',[-.845,high?.765:.514,z],[-.868,high?.774:.524,z],.055);
  }

  const face=model.face;
  if(face==='split' || face==='twin') {
    for(const z of spread(face==='split'?.061:.104)) {
      block('lamp',[.789,model.nose-.012,z],[.047,.061,.055],'headlight',[0,0,-.18]);
      block('lamp',[.762,model.nose+.034,z*1.1],[.062,.018,.068],'headlight',[0,0,-.25]);
    }
  } else {
    block('lamp',[.798,model.nose-.011,0],[.041,.057,face==='wide'?.22:.119],'headlight',[0,0,-.19]);
  }
  block('tail',[-1.038,model.tail-.013,0],[.027,.037,.116]);
  add('black',shell([[x-.31,model.front*1.73,.026,.058],[x-.13,model.front*1.97,.023,.073],
    [x+.079,model.front*2.03,.018,.071],[x+.235,model.front*1.86,.014,.050]]));
  return [...batches].map(([key,parts])=>({key,geometry:bundle(parts)}));
}

export function createMotorcycles() {
  const geometryCache=new Map();
  const materialCache=new Map();
  function take(cache,key,factory,dispose) {
    let entry=cache.get(key);
    if (!entry) {entry={value:factory(),refs:0};cache.set(key,entry);}
    entry.refs++;
    return {value:entry.value,release(){
      if (--entry.refs) return;
      cache.delete(key);dispose(entry.value);
    }};
  }
  return { acquire(id,bike) {
    const model=BIKE_GEOMETRIES[id];
    if (!model || bike.year!==model.year) return null;
    const geometry=take(geometryCache,id,()=>buildGeometry(model),parts=>parts.forEach(part=>part.geometry.dispose()));
    const root=new T.Group();
    const handles=[];
    for (const part of geometry.value) {
      const [category,tag]=part.key.split(':');
      const values=category==='paint'?[paint(bike.color,'#e86920'),.20,.32]:
        category==='frame'?[model.frame,.26,.43]:metals[category];
      const material=take(materialCache,values.join(':'),()=>new T.MeshStandardMaterial({
        color:values[0],metalness:values[1],roughness:values[2],
        side:category==='steel'?T.DoubleSide:T.FrontSide,
      }),value=>value.dispose());
      handles.push(material.release);
      const mesh=new T.Mesh(part.geometry,material.value);
      mesh.name=tag;
      mesh.castShadow=mesh.receiveShadow=true;
      root.add(mesh);
    }
    let released=false;
    return {root,release(){
      if(released)return;
      released=true;
      handles.forEach(release=>release());
      geometry.release();
    }};
  }};
}
