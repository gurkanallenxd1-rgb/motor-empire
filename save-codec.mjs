import {gzip,ungzip,Inflate} from './vendor/pako/pako.mjs?v=0.21.1-stage1';

const PREFIX='motor:gzip:1:';
const CHUNK=16384;
export function encodeSave(state,{force=false}={}) {
  const json=JSON.stringify(state);
  if (!force && json.length<1_500_000) return json;
  const packed=gzip(new TextEncoder().encode(json),{level:1});
  let bytes='';
  for(let index=0;index<packed.length;index+=CHUNK) {
    bytes+=String.fromCharCode(...packed.subarray(index,index+CHUNK));
  }
  const value=PREFIX+btoa(bytes);
  return value.length<json.length?value:json;
}

export const MAX_SAVE_FILE = 48 * 1024 * 1024;
const MAX_EXPANDED_SAVE = 128 * 1024 * 1024;

export function decodeSave(raw,{imported=false}={}) {
  try {
    if(imported && raw.length>MAX_SAVE_FILE) throw new Error('Kayıt dosyası çok büyük.');
    if(!raw.startsWith(PREFIX))return JSON.parse(raw);
    const binary=atob(raw.slice(PREFIX.length));
    const bytes=new Uint8Array(binary.length);
    for(let index=0;index<binary.length;index++)bytes[index]=binary.charCodeAt(index);
    const decoder = new TextDecoder('utf-8',{fatal:true});
    if (!imported) return JSON.parse(decoder.decode(ungzip(bytes)));
    const inflate = new Inflate();
    let size = 0;
    const chunks = [];
    inflate.onData = chunk=>{
      size += chunk.length;
      if (size>MAX_EXPANDED_SAVE) throw new Error('Kayıt dosyası çok büyük.');
      chunks.push(decoder.decode(chunk,{stream:true}));
    };
    if (!inflate.push(bytes,true) || inflate.err || !inflate.ended) throw new Error('Eksik kayıt.');
    return JSON.parse(chunks.join('')+decoder.decode());
  } catch (cause) {
    throw new Error('Kayıt okunamadı. Mevcut kayıt korunuyor.',{cause});
  }
}

export class SaveWriteError extends Error {
  constructor(cause) {
    super(cause?.name==='QuotaExceededError'
      ? 'Tarayıcı depolama kotası doldu. Son sağlam kayıt korunuyor.'
      : 'Kayıt yazılamadı. Son sağlam kayıt korunuyor.',{cause});
  }
}
