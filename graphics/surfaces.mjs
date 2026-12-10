import * as T from './vendor/three.module.min.js';

function makeTex(data,size,isColor=false,rx=3,ry=4) {
  const result=new T.DataTexture(data,size,size);
  if (isColor) result.colorSpace=T.SRGBColorSpace;
  result.generateMipmaps=true;
  result.minFilter=T.LinearMipmapLinearFilter;
  result.magFilter=T.LinearFilter;
  result.wrapS=result.wrapT=T.RepeatWrapping;
  result.repeat.set(rx,ry);
  result.needsUpdate=true;
  return result;
}

// Tile channels are authored locally. The green channels store scalar roughness.
export function tiledSurface(size,detail) {
  const color=new Uint8Array(size*size*4);
  const normal=detail?new Uint8Array(color.length):null;
  const rough=detail?new Uint8Array(color.length):null;
  const tile=size/4, grout=Math.max(1,size/256);
  let seed=539;
  for (let y=0;y<size;y++) for (let x=0;x<size;x++) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const i=(y*size+x)*4;
    const u=x%tile,v=y%tile;
    const joint=u<grout||v<grout;
    const shade=joint?82:166+((seed>>>28)*2)+((Math.floor(x/tile)*17+Math.floor(y/tile)*31)%27);
    color[i]=shade;color[i+1]=shade*.97;color[i+2]=shade*.92;color[i+3]=255;
    if (detail) {
      normal[i]=u===grout?101:u===tile-1?155:128;
      normal[i+1]=v===grout?101:v===tile-1?155:128;
      normal[i+2]=250;normal[i+3]=255;
      rough[i+1]=joint?224:122+(seed>>>27);rough[i+3]=255;
    }
  }
  return detail ? {color:makeTex(color,size,true),normal:makeTex(normal,size),roughness:makeTex(rough,size)}
    : {color:makeTex(color,size,true)};
}

// Weathered industrial concrete (10-cap workshop floor)
export function concreteSurface(size,detail) {
  const color=new Uint8Array(size*size*4);
  const normal=detail?new Uint8Array(color.length):null;
  const rough=detail?new Uint8Array(color.length):null;
  const slab=size/2, jointW=Math.max(1,size/256);
  let seed=917;
  for (let y=0;y<size;y++) for (let x=0;x<size;x++) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const i=(y*size+x)*4;
    const u=x%slab, v=y%slab;
    const seam=u<jointW||v<jointW;
    const nx=x/size, ny=y/size;
    const patch=Math.sin(nx*9+Math.cos(ny*7)*1.2)*10 + Math.cos(nx*21-ny*17)*5;
    const grit=((seed>>>27)-16)*.7;
    const base=seam?74:Math.max(96,Math.min(182,148+patch+grit));
    color[i]=base;color[i+1]=base*.98;color[i+2]=base*.94;color[i+3]=255;
    if (detail) {
      normal[i]=u<jointW?106:128+((seed>>>28)-8);
      normal[i+1]=v<jointW?106:128+((seed>>>29)-4);
      normal[i+2]=248;normal[i+3]=255;
      rough[i+1]=seam?236:Math.max(145,Math.min(240,190-Math.round(patch)));
      rough[i+3]=255;
    }
  }
  return detail ? {color:makeTex(color,size,true,3,3),normal:makeTex(normal,size,false,3,3),roughness:makeTex(rough,size,false,3,3)}
    : {color:makeTex(color,size,true,3,3)};
}

// Dark charcoal slate tiles (10-cap showroom floor)
export function slateTileSurface(size,detail) {
  const color=new Uint8Array(size*size*4);
  const normal=detail?new Uint8Array(color.length):null;
  const rough=detail?new Uint8Array(color.length):null;
  const tile=size/4, grout=Math.max(1,size/256);
  let seed=313;
  for (let y=0;y<size;y++) for (let x=0;x<size;x++) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const i=(y*size+x)*4;
    const u=x%tile, v=y%tile;
    const joint=u<grout||v<grout;
    const cell=((Math.floor(x/tile)*19+Math.floor(y/tile)*37)%13)-6;
    const speckle=(seed>>>29)-3;
    const base=joint?42:Math.max(54,Math.min(108,76+cell+speckle));
    color[i]=base;color[i+1]=base*1.01;color[i+2]=base*1.03;color[i+3]=255;
    if (detail) {
      normal[i]=u===grout?104:u===tile-1?152:128;
      normal[i+1]=v===grout?104:v===tile-1?152:128;
      normal[i+2]=250;normal[i+3]=255;
      rough[i+1]=joint?210:64+((seed>>>28)&15);
      rough[i+3]=255;
    }
  }
  return detail ? {color:makeTex(color,size,true,5,5),normal:makeTex(normal,size,false,5,5),roughness:makeTex(rough,size,false,5,5)}
    : {color:makeTex(color,size,true,5,5)};
}

// Warm sandstone industrial tiles (20-cap workshop floor)
export function sandstoneTileSurface(size,detail) {
  const color=new Uint8Array(size*size*4);
  const normal=detail?new Uint8Array(color.length):null;
  const rough=detail?new Uint8Array(color.length):null;
  const tile=size/4, grout=Math.max(1,size/256);
  let seed=709;
  for (let y=0;y<size;y++) for (let x=0;x<size;x++) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const i=(y*size+x)*4;
    const u=x%tile, v=y%tile;
    const joint=u<grout||v<grout;
    const nx=x/size, ny=y/size;
    const wear=Math.sin(nx*10+ny*6)*7;
    const cell=((Math.floor(x/tile)*17+Math.floor(y/tile)*29)%15)-7;
    const base=joint?92:Math.max(124,Math.min(186,162+cell+wear+((seed>>>29)-3)));
    color[i]=base;color[i+1]=Math.round(base*.95);color[i+2]=Math.round(base*.87);color[i+3]=255;
    if (detail) {
      normal[i]=u===grout?104:u===tile-1?152:128;
      normal[i+1]=v===grout?104:v===tile-1?152:128;
      normal[i+2]=250;normal[i+3]=255;
      rough[i+1]=joint?226:145+((seed>>>27)&31);
      rough[i+3]=255;
    }
  }
  return detail ? {color:makeTex(color,size,true,5,3),normal:makeTex(normal,size,false,5,3),roughness:makeTex(rough,size,false,5,3)}
    : {color:makeTex(color,size,true,5,3)};
}

// Cream veined polished marble (20-cap showroom floor)
export function marbleSurface(size,detail) {
  const color=new Uint8Array(size*size*4);
  const normal=detail?new Uint8Array(color.length):null;
  const rough=detail?new Uint8Array(color.length):null;
  const tile=size/4, grout=Math.max(1,size/256);
  for (let y=0;y<size;y++) for (let x=0;x<size;x++) {
    const i=(y*size+x)*4;
    const u=x%tile,v=y%tile;
    const joint=u<grout||v<grout;
    const nx=x/size, ny=y/size;
    const vein=Math.sin((nx*9+ny*6)+Math.sin(nx*15-ny*11)*.8)*.5+.5;
    const fine=Math.sin((nx*24-ny*18)+vein*2.4)*.5+.5;
    const streak=Math.pow(1-Math.abs(vein*2-1),4.2)*.7+Math.pow(1-Math.abs(fine*2-1),5.5)*.4;
    const slab=((Math.floor(x/tile)*13+Math.floor(y/tile)*29)%9)-4;
    const base=joint?146:Math.max(150,Math.min(232,220+slab-Math.round(streak*44)));
    color[i]=base;
    color[i+1]=Math.round(base*.97);
    color[i+2]=Math.round(base*.91);
    color[i+3]=255;
    if (detail) {
      normal[i]=u===grout?112:u===tile-1?144:128;
      normal[i+1]=v===grout?112:v===tile-1?144:128;
      normal[i+2]=252;normal[i+3]=255;
      rough[i+1]=joint?195:36+Math.round(streak*28);
      rough[i+3]=255;
    }
  }
  return detail ? {color:makeTex(color,size,true,6,4),normal:makeTex(normal,size,false,6,4),roughness:makeTex(rough,size,false,6,4)}
    : {color:makeTex(color,size,true,6,4)};
}

// Vertical walnut wood slats with recessed dark shadow grooves
export function woodSlatsSurface(size=256,detail=false) {
  const color=new Uint8Array(size*size*4);
  const normal=detail?new Uint8Array(color.length):null;
  const rough=detail?new Uint8Array(color.length):null;
  const slats=16, sw=size/slats;
  for (let y=0;y<size;y++) for (let x=0;x<size;x++) {
    const i=(y*size+x)*4;
    const u=(x%sw)/sw;
    const gap=u<.16;
    const grain=Math.sin(y*.16+Math.sin(x*.42)*1.8)*.5+.5;
    const r=gap?30:Math.min(200,118+Math.round(grain*34));
    const g=gap?22:Math.min(155,76+Math.round(grain*22));
    const b=gap?17:Math.min(110,46+Math.round(grain*14));
    color[i]=r;color[i+1]=g;color[i+2]=b;color[i+3]=255;
    if (detail) {
      normal[i]=u<.08?88:u>.16&&u<.24?168:128;
      normal[i+1]=128;normal[i+2]=248;normal[i+3]=255;
      rough[i+1]=gap?225:142+Math.round(grain*26);
      rough[i+3]=255;
    }
  }
  return detail ? {color:makeTex(color,size,true,3,1),normal:makeTex(normal,size,false,3,1),roughness:makeTex(rough,size,false,3,1)}
    : {color:makeTex(color,size,true,3,1)};
}

export function woodSurface(size=128) {
  return woodSlatsSurface(size,false).color;
}

export function contactMap() {
  const size=32;
  const data=new Uint8Array(size*size*4);
  for (let y=0;y<size;y++) for (let x=0;x<size;x++) {
    const r=Math.hypot((x+.5)/size*2-1,(y+.5)/size*2-1);
    const i=(y*size+x)*4;
    data[i]=data[i+1]=data[i+2]=255;
    data[i+3]=Math.round(255*Math.max(0,1-r*r)**2);
  }
  const map=new T.DataTexture(data,size,size);
  map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}

export function brushedMetalMap() {
  const size=64,data=new Uint8Array(size*size*4);
  for (let y=0;y<size;y++) for (let x=0;x<size;x++) {
    const i=(y*size+x)*4;
    const grain=(y*73+x*5)%23;
    data[i+1]=135+grain;data[i+2]=229+grain;data[i+3]=255;
  }
  const map=new T.DataTexture(data,size,size);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  map.generateMipmaps=true;
  map.needsUpdate=true;
  return map;
}
