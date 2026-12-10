import * as T from './vendor/three.module.min.js';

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
  function texture(data,isColor=false) {
    const result=new T.DataTexture(data,size,size);
    if(isColor)result.colorSpace=T.SRGBColorSpace;
    result.generateMipmaps=true;
    result.minFilter=T.LinearMipmapLinearFilter;
    result.magFilter=T.LinearFilter;
    result.wrapS=result.wrapT=T.RepeatWrapping;
    result.repeat.set(3,4);
    result.needsUpdate=true;
    return result;
  }
  return detail ? {color:texture(color,true),normal:texture(normal),roughness:texture(rough)}
    : {color:texture(color,true)};
}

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
    const vein=Math.sin((nx*8+ny*5)+Math.sin(nx*14-ny*9)*.7)*.5+.5;
    const fine=Math.sin((nx*21-ny*16)+vein*2.2)*.5+.5;
    const slab=((Math.floor(x/tile)*13+Math.floor(y/tile)*29)%11)-5;
    const base=joint?128:(214+slab-Math.round(vein*22)-Math.round(fine*8));
    color[i]=Math.min(255,base);
    color[i+1]=Math.min(255,Math.round(base*.97));
    color[i+2]=Math.min(255,Math.round(base*.92));
    color[i+3]=255;
    if (detail) {
      normal[i]=u===grout?112:u===tile-1?144:128;
      normal[i+1]=v===grout?112:v===tile-1?144:128;
      normal[i+2]=252;normal[i+3]=255;
      rough[i+1]=joint?195:48+Math.round(vein*26);
      rough[i+3]=255;
    }
  }
  function texture(data,isColor=false) {
    const result=new T.DataTexture(data,size,size);
    if(isColor)result.colorSpace=T.SRGBColorSpace;
    result.generateMipmaps=true;
    result.minFilter=T.LinearMipmapLinearFilter;
    result.magFilter=T.LinearFilter;
    result.wrapS=result.wrapT=T.RepeatWrapping;
    result.repeat.set(6,5);
    result.needsUpdate=true;
    return result;
  }
  return detail ? {color:texture(color,true),normal:texture(normal),roughness:texture(rough)}
    : {color:texture(color,true)};
}

export function woodSurface(size=128) {
  const data=new Uint8Array(size*size*4);
  for (let y=0;y<size;y++) for (let x=0;x<size;x++) {
    const i=(y*size+x)*4;
    const grain=Math.sin(x*.42+Math.sin(y*.08)*2.5)*.5+.5;
    const plank=((Math.floor(x/(size/4))*19)%17)-8;
    const r=Math.max(40,Math.min(200,126+plank+Math.round(grain*26)));
    const g=Math.max(28,Math.min(160,84+Math.round(plank*.7)+Math.round(grain*18)));
    const b=Math.max(18,Math.min(120,52+Math.round(plank*.5)+Math.round(grain*11)));
    data[i]=r;data[i+1]=g;data[i+2]=b;data[i+3]=255;
  }
  const map=new T.DataTexture(data,size,size);
  map.colorSpace=T.SRGBColorSpace;
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  map.generateMipmaps=true;
  map.repeat.set(3,2);
  map.needsUpdate=true;
  return map;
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
