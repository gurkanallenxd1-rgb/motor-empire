import {gzip,ungzip} from './vendor/pako/pako.mjs?v=0.21.1-stage1';

const PREFIX='motor:gzip:1:';
const CHUNK=16384;

export function checksumString(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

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

export function decodeSave(raw) {
  try {
    if (typeof raw !== 'string' || !raw.length) throw new Error('Boş kayıt.');
    if (!raw.startsWith(PREFIX)) return JSON.parse(raw);
    const binary = atob(raw.slice(PREFIX.length));
    const bytes = new Uint8Array(binary.length);
    for (let index=0;index<binary.length;index++) bytes[index]=binary.charCodeAt(index);
    return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(ungzip(bytes)));
  } catch (cause) {
    throw new Error('Kayıt okunamadı. Mevcut kayıt korunuyor.',{cause});
  }
}

export function encodeArchiveChunk(chunk) {
  const payload = encodeSave(chunk, { force: true });
  return {
    id: chunk.id,
    minDay: chunk.minDay,
    maxDay: chunk.maxDay,
    checksum: checksumString(payload),
    payload,
  };
}

export function decodeArchiveChunk(record) {
  if (!record || typeof record.payload !== 'string' || typeof record.checksum !== 'string') {
    throw new Error('Arşiv parçası bozuk veya eksik.');
  }
  if (checksumString(record.payload) !== record.checksum) {
    throw new Error('Arşiv parçası bütünlük doğrulamasından geçemedi.');
  }
  return decodeSave(record.payload);
}

export class SaveWriteError extends Error {
  constructor(cause) {
    super(cause?.name==='QuotaExceededError'
      ? 'Tarayıcı depolama kotası doldu. Son sağlam kayıt korunuyor.'
      : 'Kayıt yazılamadı. Son sağlam kayıt korunuyor.',{cause});
  }
}
